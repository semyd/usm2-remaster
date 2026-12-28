const assert = require('node:assert/strict');
const path = require('node:path');
global.window = {};
for (const name of ['assets/data.js','assets/ground_data.js','engine.js'])
  require(path.resolve(process.argv[2] || '.', name));
const E = window.USM2Engine;
const reload = g => E.deserializeGame(E.serializeGame(g));
const initial = E.createGame(0);
const control = reload(initial);
const baseline = E.computeRound(control);
E.applyRound(control, baseline);
for (const side of ['home','away']) {
  for (const played of [true,false]) {
    const game = reload(initial);
    const scout = game.staff.scouts[0];
    const expected = baseline.results.find(m => m.homeId !== game.teamId && m.awayId !== game.teamId);
    const row = expected.ratings[side][0];
    game.scouting = {[scout]: {playerId:row.id, watch:'1-0'}};
    const round = E.computeRound(game);
    const match = round.results.find(m => m.homeId === expected.homeId);
    assert.deepEqual(match, expected);
    assert.equal(game.scouting[scout].observations, undefined);
    // Simuleer een speler die deze wedstrijd op de bank bleef.
    if (!played) match.ratings[side].shift();
    E.applyRound(game, round);
    assert.deepEqual(game.table, control.table);
    const rows = reload(game).scouting[scout].observations || [];
    assert.equal(rows.length, played ? 1 : 0);
    if (!played) continue;
    const [record] = rows;
    const home = side === 'home';
    assert.equal(record.opponent, home ? match.awayId : match.homeId);
    assert.equal(record.score, home ? match.homeGoals+'-'+match.awayGoals : match.awayGoals+'-'+match.homeGoals);
    for (const key of ['rating','goals','assists','yellow','red','injured'])
      assert.equal(record[key], row[key]);
  }
}
console.log('Scouting thuis en uit, bankzitters, uitslagen en herladen geslaagd.');
