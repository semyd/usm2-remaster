// Compare account and contract changes with the Build 264 browser engine.
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const path = require("node:path");
global.window = {};
for (const name of ["assets/data.js", "assets/ground_data.js", "engine.js"])
  require(path.resolve(process.argv[2] || ".", name));
const E = window.USM2Engine;
const hash = createHash("sha256");
function capture(data) { hash.update(JSON.stringify(data) + "\n"); }
for (const [index, clubs] of E.createGame(1).divisions.entries()) {
  let game = E.createGame(clubs[0], 1024 + index);
  const report = () => capture([game.finances, E.getAccountsLedger(game, "week"),
    E.getAccountsLedger(game, "season"), E.cashAvailable(game), E.interestRates(game)]);
  const opening = E.cashAvailable(game);
  assert.ok(E.borrowLoan(game, 10000000).ok);
  assert.ok(E.transferDeposit(game, "toDeposit", 123456).ok);
  assert.equal(E.cashAvailable(game), opening + 10000000);
  report();
  assert.ok(E.transferDeposit(game, "toCurrent", 123456).ok);
  assert.ok(E.repayLoan(game, 1000000).ok);
  assert.equal(E.repayLoan(game, 100000000).ok, false);
  assert.ok(E.setOverdraftLimit(game, E.maxOverdraftLimit(game)).ok);
  report();
  const [player] = E.getSquad(clubs[1], 0, game);
  const value = E.evaluatePlayer(player, game);
  game.finances.transferBudget = 10000000;
  const rejected = E.signPlayer(game, player.id, 0, {wages: 0});
  assert.ok(rejected.counter);
  capture(rejected);
  const signed = E.signPlayer(game, player.id, value.valuation, {games: 2, extra: 500});
  assert.ok(signed.ok);
  const id = signed.player.id;
  assert.ok(E.renewContract(game, id, 100000, 3).ok);
  assert.ok(E.setTransferListed(game, id, true));
  report();
  game = E.deserializeGame(E.serializeGame(game));
  capture([game.playerState[id], game.transferHistory, game.marketBalances]);
  report();
}
assert.equal(hash.digest("hex"), "7f60c312df9a8115249162e13bdc4896e412d7d7346a17674196db5472e5daf4");
console.log("Banking, contracts and transfers across five divisions matched Build 264");
