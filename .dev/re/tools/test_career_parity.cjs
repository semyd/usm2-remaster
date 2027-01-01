// Build 263 career snapshots with the English release assets.
const assert = require("node:assert/strict");
const path = require("node:path");
const {createHash} = require("node:crypto");
global.window = {};
for (const file of ["assets/data.js", "assets/ground_data.js", "engine.js"])
  require(path.resolve(process.argv[2] || ".", file));
const E = window.USM2Engine;
const hash = createHash("sha256");
function record(value) { hash.update(JSON.stringify(value) + "\n"); }
const divisions = E.createGame(1).divisions;
for (const [index, clubs] of divisions.entries()) {
  const g = E.createGame(clubs[0], 123 + index);
  const meetings = new Set();
  for (const fixture of g.fixtures) {
    assert.equal(new Set(fixture.pairs.flatMap(p => [p.home, p.away])).size, clubs.length);
    for (const {home, away} of fixture.pairs) meetings.add([home, away].join("/"));
  }
  assert.equal(meetings.size, clubs.length * (clubs.length - 1));
  record([g.fixtures, g.cups]);
}
let game = E.createGame(1, 19960817);
const players = E.getSquad(1, 0, game).map(p => p.id);
while (game.currentRound < game.fixtures.length || E.nextCup(game)) {
  E.advanceRound(game);
  record(E.serializeGame(game));
  game = E.deserializeGame(E.serializeGame(game));
}
for (const key in game.confidence) game.confidence[key] = 100;
for (const years of [1, 3]) {
  for (let seed = 0; seed < 100; seed++)
    record(E.managerReview({...game, seed, manager: {...game.manager, years}}));
}
game = E.decideManager(game, "stay");
record(E.serializeGame(game));
record(players.map(id => E.playerHistory(game, id)));
assert.equal(hash.digest("hex"), "f8e7951f1712c218b72da96b835e7e118046041277ef3df2afc3b450b0826d22");
console.log("Five divisions, full season, 200 reviews and player history matched Build 263");
