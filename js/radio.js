import { decks } from "./comments.js";

// Only cooldowns keyed by line ID. No player, shot, date, board or score.
export function openRadioStore() {
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open("rnb-radio", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("lines");
      request.onerror = request.onblocked = () => resolve();
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => db.close();
        const read = db
          .transaction("lines")
          .objectStore("lines")
          .get("cooldown");
        read.onerror = () => resolve();
        read.onsuccess = () =>
          resolve({
            initial: read.result,
            save: (state) =>
              db
                .transaction("lines", "readwrite")
                .objectStore("lines")
                .put(state, "cooldown"),
          });
      };
      // A blocked private database must not block the title screen.
      setTimeout(resolve, 1500);
    } catch {
      resolve();
    }
  });
}
const horizon = 20;
// Do not rotate an unrecorded script into a match. Both clients use the
// manifest shipped with their copy of the game.
export function broadcastPool(comments, assets) {
  const available = new Set(assets.availableCommentAudio);
  return Object.fromEntries(
    Object.entries(comments).map(([k, lines]) => [
      k,
      lines.filter(
        (c) =>
          k !== "breaking_news" &&
          (!assets.useExternalCommentAudio || available.has(c.id)),
      ),
    ]),
  );
}
export function radio(pool, storage) {
  const all = Object.values(pool).flat();
  const index = new Map(all.map((c, i) => [c.id, i]));
  const ages = Uint8Array.from(all, (c) =>
    Math.min(horizon + 1, storage?.initial?.[c.id] || 0),
  );
  let shared,
    draw,
    quota = {},
    counts = {};
  const save = () => {
    if (!storage) return;
    const state = {};
    ages.forEach((v, i) => {
      if (v) state[all[i].id] = v;
    });
    try {
      storage.save(state);
    } catch {}
  };
  function sync(remote, seed) {
    shared = ages.slice();
    if (remote && remote.length === 4 * Math.ceil(ages.length / 3)) {
      try {
        const bytes = atob(remote);
        if (bytes.length === ages.length)
          shared.forEach(
            (v, i) =>
              (shared[i] = Math.max(
                v,
                Math.min(horizon + 1, bytes.charCodeAt(i)),
              )),
          );
      } catch {}
    }
    draw = decks(pool, seed);
  }
  function begin() {
    for (let a of [ages, shared])
      for (let i = 0; i < a.length; i++) if (a[i]) a[i]--;
    save();
    counts = {};
    quota = {};
    for (let [k, lines] of Object.entries(pool)) {
      const remaining = lines.filter((x) => !shared[index.get(x.id)]).length;
      // Pace the pool over twenty matches, with room for a partial deck.
      const base = Math.floor(lines.length / horizon);
      quota[k] = Math.min(
        remaining,
        Math.max(1, base + (remaining > base * horizon ? 1 : 0)),
      );
    }
  }
  function note(id) {
    const i = index.get(id);
    if (i === undefined || shared[i]) return;
    shared[i] = ages[i] = horizon + 1;
    const key = id.replace(/_\d+$/, "");
    if (quota[key]) quota[key]--;
    save();
  }
  function story() {
    if (!pool.plot?.length || quota.plot < 3) return [];
    // Refuse to play an orphaned episode if a pack is incomplete.
    const options = [];
    for (let i = 0; i < pool.plot.length; i++) {
      const group = pool.plot.slice(i, i + 3);
      const n = Number(group[0].id.slice(5));
      if (
        n % 3 === 1 &&
        group.length === 3 &&
        group.every(
          (line, j) =>
            Number(line.id.slice(5)) === n + j && !shared[index.get(line.id)],
        )
      )
        options.push(group);
    }
    const selected = options[Math.floor(Math.random() * options.length)] || [];
    selected.forEach((c) => note(c.id));
    return selected;
  }
  function next(k, allowed) {
    if (!quota[k]) return;
    counts[k] = (counts[k] || 0) + 1;
    // Leave room for reactions in the final turns as well.
    if (k === "miss" && counts[k] > 3 && counts[k] % 4 !== 0) return;
    if (
      k === "hit" &&
      counts[k] > 2 &&
      (pool.hit.length < 200 ? counts[k] % 3 !== 0 : counts[k] % 3 === 1)
    )
      return;
    if (
      k === "sink" &&
      pool.sink.length < 100 &&
      ![1, 6, 12].includes(counts[k])
    )
      return;
    // A partially used stack can reshuffle once during this search.
    for (let n = 0; n < pool[k].length * 2; n++) {
      const x = draw(k),
        i = index.get(x.id);
      if (shared[i] || (allowed && !allowed(x.text))) continue;
      note(x.id);
      return x;
    }
  }
  sync();
  return {
    story,
    sync,
    begin,
    next,
    note,
    packet: () => btoa(String.fromCharCode(...ages)),
  };
}
