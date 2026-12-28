export function decks(pool) {
  const stacks = {},
    last = {};
  return (key, prefer) => {
    if (!stacks[key]?.length) {
      const a = (stacks[key] = pool[key].slice());
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      if (a.at(-1) === last[key]) a.unshift(a.pop());
    }
    const a = stacks[key],
      i = prefer ? a.findIndex((x) => prefer(x.text) && x !== last[key]) : -1;
    return (last[key] = a.splice(i, 1)[0]);
  };
}
