export const cells = Array.from({ length: 100 }, (_, i) => i),
  letters = "ABCDEFGHIJ";
export const coord = (i) => letters[i % 10] + (1 + Math.floor(i / 10));
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const near = (a, b) =>
  Math.abs((a % 10) - (b % 10)) <= 1 &&
  Math.abs(Math.floor(a / 10) - Math.floor(b / 10)) <= 1;
export const line = (i, n, v) =>
  Array.from({ length: n }, (_, k) => i + k * (v ? 10 : 1));
export function valid(board, id, parts) {
  return (
    parts.every((i) => Number.isInteger(i) && i >= 0 && i < 100) &&
    (parts[1] !== parts[0] + 1 || (parts[0] % 10) + parts.length <= 10) &&
    Object.entries(board).every(
      ([key, arr]) =>
        key === id || arr.every((i) => parts.every((j) => !near(i, j))),
    )
  );
}
export function complete(board, ships) {
  return (
    board &&
    Object.keys(board).length === ships.length &&
    ships.every(({ id, size }) => {
      const a = board[id];
      return (
        Array.isArray(a) &&
        a.length === size &&
        valid(board, id, a) &&
        [true, false].some((v) =>
          line(a[0], size, v).every((p, i) => p === a[i]),
        )
      );
    })
  );
}
export function scatter(ships) {
  for (;;) {
    const board = {};
    for (const { id, size } of ships) {
      for (let t = 0; t < 200; t++) {
        const a = line(pick(cells), size, Math.random() < 0.5);
        if (valid(board, id, a)) {
          board[id] = a;
          break;
        }
      }
    }
    if (complete(board, ships)) return board;
  }
}
export const empty = () => ({ marks: {}, sunk: {}, hits: 0, misses: 0 });
export const left = (b) => 10 - Object.keys(b.sunk).length;
export const randomTarget = (b) => pick(cells.filter((i) => !b.marks[i]));
export function resolve(board, b, i) {
  if (!cells.includes(i) || b.marks[i]) return null;
  const ship = Object.keys(board).find((k) => board[k].includes(i));
  if (!ship) return { i, kind: "miss" };
  if (board[ship].every((j) => j === i || b.marks[j] === "hit"))
    return { i, kind: "sink", ship, parts: board[ship] };
  return { i, kind: "hit" };
}
// Both players use the same public projection, with no intact enemy hulls.
export function apply(b, r, ships) {
  const { i, kind, ship, parts } = r;
  if (
    !cells.includes(i) ||
    b.marks[i] ||
    !["hit", "miss", "sink"].includes(kind)
  )
    return false;
  if (kind === "sink") {
    const s = ships.find((x) => x.id === ship);
    if (
      !s ||
      b.sunk[ship] ||
      !complete({ [ship]: parts }, [s]) ||
      !valid(b.sunk, ship, parts) ||
      !parts.includes(i) ||
      !parts.every((j) => j === i || b.marks[j] === "hit")
    )
      return false;
    b.sunk[ship] = parts;
    for (const j of cells)
      if (parts.includes(j)) b.marks[j] = "sink";
      else if (!b.marks[j] && parts.some((k) => near(j, k)))
        b.marks[j] = "water";
  }
  b.marks[i] = kind;
  b.hits = kind === "miss" ? 0 : b.hits + 1;
  b.misses = kind === "miss" ? b.misses + 1 : 0;
  b.last = i;
  return true;
}
export function category(b, kind) {
  if (kind === "sink") return left(b) === 1 ? "last_ship" : "sink";
  if (b.misses && b.misses % 5 === 0) return "streak_miss_5";
  if (b.hits && b.hits % 3 === 0) return "streak_hit_3";
  return kind;
}
export function tension(boards) {
  const n = 20 - left(boards[0]) - left(boards[1]),
    alarm = boards.some((b) => left(b) <= 1);
  const levels = [
    "Spokój na wydmie",
    "Parawan rozłożony",
    "Ktoś zajął miejsce",
    "Awantura o frytki",
    "Wojna o leżak",
    "Grażyna dzwoni na policję",
    "Interwencja bosmana",
    "Szwagier przejął dowodzenie",
    "Ewakuacja Mielna",
    "TOTALNY ROZPIERDOL",
  ];
  return {
    alarm,
    label: levels[alarm ? 9 : Math.ceil(n / 2)],
    percent: Math.round((n / 19) * 100),
  };
}
export class Clock {
  start(seconds) {
    this.duration = seconds * 1000;
    this.elapsed = 0;
    this.since = performance.now();
    this.idleAt = 15000 + Math.random() * 4900;
  }
  tick(paused) {
    const now = performance.now();
    if (!paused) this.elapsed += now - this.since;
    this.since = now;
    const idle = this.elapsed >= this.idleAt;
    if (idle) this.idleAt = this.elapsed + 18000;
    return {
      idle,
      remaining: Math.max(0, Math.ceil((this.duration - this.elapsed) / 1000)),
      timeout: this.duration > 0 && this.elapsed >= this.duration,
    };
  }
}
