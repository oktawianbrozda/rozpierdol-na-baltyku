import assert from "node:assert/strict";
import { readFileSync as file } from "node:fs";
import {
  scatter,
  complete,
  valid,
  apply,
  near,
  empty,
  resolve,
  randomTarget,
  left,
  category,
  Clock,
} from "../js/game-engine.js";
import { decks } from "../js/comments.js";
const read = (k) =>
  JSON.parse(file(new URL("../data/" + k + ".json", import.meta.url)));
const ships = read("ships"),
  comments = read("comments"),
  draw = decks(comments);
assert.deepEqual(
  ships.map((x) => x.size),
  [4, 3, 3, 2, 2, 2, 1, 1, 1, 1],
);
assert.equal(
  ships.reduce((a, b) => a + b.priceGrosz, 0),
  48077145378,
);
assert.equal(read("admirals").length, 8);
const counts = {
  miss: 70,
  hit: 60,
  sink: 50,
  streak_miss_5: 20,
  streak_hit_3: 20,
  last_ship: 15,
  idle: 20,
  victory: 15,
  defeat_zero: 10,
  breaking_news: 20,
};
for (const [key, entries] of Object.entries(comments)) {
  const n = entries.length;
  const group = comments[key];
  assert(n >= (counts[key] || 1));
  group.forEach((v, i) => {
    assert.equal(v.id, key + "_" + String(i + 1).padStart(3, "0"));
    assert(v.text.trim());
  });
  let prev;
  for (let r = 0; r < 3; r++) {
    const deck = group.map(() => draw(key));
    assert.notEqual(prev, deck[0]);
    prev = deck.at(-1);
    assert.equal(new Set(deck).size, n);
  }
}
const all = Object.values(comments).flat();
assert.equal(all.length, 1674);
for (const field of ["text", "id"])
  assert.equal(
    new Set(all.map((c) => c[field].trim().toLowerCase())).size,
    all.length,
  );
assert.equal(valid({ a: [0] }, "b", [11]), false);
assert.equal(valid({}, "a", [9, 10]), false);
for (let n = 0; n < 10000; n++) {
  const fleet = scatter(ships);
  assert(complete(fleet, ships));
  const a = Object.values(fleet);
  assert.equal(new Set(a.flat()).size, 20);
  a.forEach((p, i) => {
    for (const q of a.slice(i + 1))
      for (const x of p) for (const y of q) assert(!near(x, y));
  });
  if (n >= 500) continue;
  const boards = [empty(), empty()],
    fleets = [fleet, scatter(ships)];
  let turn = n % 2;
  for (let j = 0; j < 200; j++) {
    const t = 1 - turn,
      b = boards[t],
      i = randomTarget(b);
    const r = resolve(fleets[t], b, i);
    assert(apply(b, r, ships));
    assert(!apply(b, r, ships));
    assert.equal(resolve(fleets[t], b, i), null);
    if (r.kind === "miss") turn = t;
    if (r.kind === "sink")
      for (const x of r.parts)
        for (let y = 0; y < 100; y++) if (near(x, y)) assert(b.marks[y]);
    if (!left(b)) break;
  }
  assert(boards.some((b) => !left(b)));
}
assert.equal(category({ misses: 5 }, "miss"), "streak_miss_5");
assert.equal(category({ hits: 3 }, "hit"), "streak_hit_3");
const c = new Clock();
c.start(20);
c.since -= 21000;
assert(c.tick(false).timeout);
c.start(0);
c.since -= 21000;
assert(!c.tick(false).timeout);
console.log("OK • 10 000 flot, 500 bitew, 1674 tekstów, ceny, serie, timer");

import { routeAudio } from "../js/battle-audio.js";
for (const shooter of [0, 1]) {
  const attacker = routeAudio(true, shooter, shooter);
  const defender = routeAudio(true, shooter, 1 - shooter);
  assert(attacker.fire && attacker.report && attacker.victory);
  assert(defender.impact && defender.receipt);
  for (const k of Object.keys(attacker)) {
    assert.notEqual(attacker[k], defender[k]);
    for (const me of [0, 1])
      assert.equal(routeAudio(false, shooter, me)[k], true);
  }
}

const host = decks(comments, 19365),
  guest = decks(comments, 19365);
for (let i = 0; i < 200; i++) {
  for (const key of ["miss", "hit", "sink", "victory"]) {
    if (i % 2 === 0) host("idle");
    assert.equal(host(key).id, guest(key).id);
  }
}
const assets = read("assets-manifest");
for (const id of assets.availableShipAudio) {
  assert(ships.some((ship) => ship.id === id));
  const mp3 = file(
    new URL("../" + assets.paths.shipAudio + id + ".mp3", import.meta.url),
  );
  assert(mp3.length > 1000);
}
for (const name of ["shot", "glass", "boom", "print", "splash", "waves"]) {
  assert(
    file(new URL("../assets/audio/sea/" + name + ".mp3", import.meta.url))
      .length > 1000,
  );
}
console.log("OK • podział dźwięków, zgodność meldunków, efekty MP3");
import { radio, broadcastPool } from "../js/radio.js";
const memory = () => ({
  save(state) {
    this.initial = state;
  },
});
const firstStore = memory(),
  secondStore = memory();
const onAir = broadcastPool(comments, assets);
const earlier = radio(onAir, secondStore);
earlier.begin();
const history = new Set([earlier.next("hit").id]);
for (let game = 0; game < 20; game++) {
  const a = radio(onAir, firstStore),
    b = radio(onAir, secondStore);
  const ap = a.packet(),
    bp = b.packet();
  assert(ap.length < 3000);
  a.sync(bp, game + 577);
  b.sync(ap, game + 577);
  a.begin();
  b.begin();
  for (let k of Object.keys(comments)) {
    if (k === "breaking_news") continue;
    let used = 0;
    for (let i = 0; i < 100; i++) {
      const line = a.next(k);
      if (["sabotage", "crack", "var", "idle", "repeat"].includes(k)) {
        if (i % 2) b.next(k);
      } else assert.equal(line?.id, b.next(k)?.id);
      if (!line) continue;
      assert(!history.has(line.id), line.id);
      history.add(line.id);
      used++;
    }
    if (onAir[k].length >= 20 && k !== "hit") assert(used > 0, k);
  }
}
console.log(
  "OK • pamięć po ponownym otwarciu, 2 urządzenia i 20 meczów bez duplikatów",
  history.size,
);
const spoken = all.filter((x) => !x.id.startsWith("breaking_news_"));
assert.equal(spoken.length, 1654);
const available = new Set(assets.availableCommentAudio);
assert.equal(available.size, assets.availableCommentAudio.length);
assert(available.size >= 1205);
assert(assets.useExternalCommentAudio);
assert.equal(Object.values(onAir).flat().length, available.size);
for (const [k, min] of Object.entries(counts))
  if (k !== "breaking_news") assert(onAir[k].length >= min);
let bytes = 0;
for (const id of available) {
  const data = file(
    new URL("../" + assets.paths.commentAudio + id + ".mp3", import.meta.url),
  );
  assert(data.length > 1000);
  bytes += data.length;
}
assert.equal(bytes, assets.voiceBytes);
console.log(
  "OK • nagrania Edmunda na antenie",
  available.size,
  "z",
  spoken.length,
);

import { studio } from "../js/studio.js";
import { shatteredGlass } from "../js/glass.js";
const scripts = memory(),
  episodeLog = new Set();
for (let round = 0; round < 20; round++) {
  const station = radio(onAir, scripts);
  station.begin();
  const presenter = studio(station, () => 0.5);
  presenter.reset(0);
  assert(!presenter.tick(4000));
  const blocks = [];
  for (let turn = 1; turn <= 8; turn++) {
    const clip = presenter.tick(turn * 21000);
    assert(clip && available.has(clip.id));
    assert(!episodeLog.has(clip.id));
    episodeLog.add(clip.id);
    blocks.push(clip.id);
  }
  for (const start of [0, 4]) {
    const first = Number(blocks[start].slice(5));
    assert.equal(first % 3, 1);
    for (let n = 0; n < 3; n++)
      assert.equal(
        blocks[start + n],
        "plot_" + String(first + n).padStart(3, "0"),
      );
    assert(blocks[start + 3].startsWith("air_"));
  }
  assert(!presenter.tick(240000));
  for (let n = 0; n < 3; n++) assert(!presenter.reaction({ kind: "miss" }));
  assert.equal(presenter.reaction({ kind: "miss" }), "live_drought");
  assert.equal(
    presenter.reaction({ kind: "hit", previousMisses: 3 }),
    "live_relief",
  );
  assert.equal(
    presenter.reaction({ kind: "sink", ship: "kaczucha" }),
    "live_duck",
  );
  assert.equal(presenter.reaction({ kind: "hit", fast: true }), "live_snap");
  assert.equal(presenter.reaction({ kind: "sink", lead: 4 }), "live_rout");
}
for (const [w, h] of [
  [320, 568],
  [390, 844],
  [1366, 768],
]) {
  const svg = shatteredGlass(w, h);
  assert(svg.includes('viewBox="0 0 ' + w + " " + h + '"'));
  assert(!/NaN|Infinity|scale\(/.test(svg));
}
console.log(
  "OK • 40 historii w kolejności, 40 dygresji, 20 meczów i szkło bez skalowania",
);
