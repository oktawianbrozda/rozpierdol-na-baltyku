// Shared, non-secret seed keeps both displays on the same caption.
// Independent shuffles prevent an idle taunt from changing the next hit.
export function decks(pool, seed) {
  const streams = new Map();
  function random(key) {
    if (seed === undefined) return Math.random();
    let x =
      streams.get(key) ??
      ([...key].reduce(
        (v, c) => Math.imul(v ^ c.charCodeAt(0), 16777619),
        seed,
      ) ||
        1);
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    streams.set(key, x);
    return (x >>> 0) / 4294967296;
  }

  const stacks = {},
    last = {};
  return (key, prefer) => {
    if (!stacks[key]?.length) {
      const a = (stacks[key] = pool[key].slice());
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(random(key) * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      if (a.at(-1) === last[key]) a.unshift(a.pop());
    }
    const a = stacks[key],
      i = prefer ? a.findIndex((x) => prefer(x.text) && x !== last[key]) : -1;
    return (last[key] = a.splice(i, 1)[0]);
  };
}
