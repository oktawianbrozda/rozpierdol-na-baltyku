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
for (const [key, n] of Object.entries(counts)) {
  const group = comments[key];
  assert.equal(group.length, n);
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
assert.equal(all.length, 300);
for (const field of ["text", "id"])
  assert.equal(
    new Set(all.map((c) => c[field].trim().toLowerCase())).size,
    300,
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
console.log("OK • 10 000 flot, 500 bitew, 300 tekstów, ceny, serie, timer");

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
