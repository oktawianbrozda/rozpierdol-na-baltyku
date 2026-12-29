// The host calls tick() in online games. The guest receives only a line ID.
// Story episodes are chosen as a unit so the punchline cannot precede the setup.
export function studio(channel, random = Math.random) {
  let script = [],
    count = 0,
    next = 0,
    blanks = 0,
    runaway = false,
    active = false;
  function reset(now) {
    script = [];
    count = blanks = 0;
    runaway = false;
    active = true;
    next = now + 8000 + random() * 2600;
  }
  function due(now) {
    return active && now >= next;
  }
  function tick(now) {
    if (!due(now)) return;
    if (count % 4 === 0) script = channel.story();
    const line = script.shift() || channel.next("air");
    if (!line) {
      active = false;
      return;
    }
    count++;
    next = now + (script.length ? 13300 : 10600) + random() * 5800;
    return line;
  }
  // These cues depend solely on facts known to both players.
  function reaction({ kind, ship, fast, previousMisses, lead }) {
    const miss = kind === "miss";
    blanks = miss ? blanks + 1 : 0;
    if (ship === "kaczucha") return "live_duck";
    if (!miss && previousMisses >= 3) return "live_relief";
    if (!runaway && lead >= 4) {
      runaway = true;
      return "live_rout";
    }
    if (blanks >= 4 && blanks % 4 === 0) return "live_drought";
    if (fast) return "live_snap";
    if (miss && previousMisses === 1) return "live_abuse";
  }
  return { reset, due, tick, reaction };
}
