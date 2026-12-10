import assert from 'node:assert/strict';
import test from 'node:test';
import { generatePack } from '../src/cards.ts';
import { createMatch, legalActions, play } from '../src/match.ts';

test('a seed reproduces exactly five individually identified creatures', () => {
  const pack = generatePack(42);
  assert.deepEqual(pack, generatePack(42));
  assert.notDeepEqual(pack, generatePack(43));
  assert.equal(new Set(pack.map(card => card.id)).size, 5);
  assert.ok(pack.every(card => card.name && card.attack >= 2 && card.defense >= 3));
});

const creature = (name, attack, defense) => ({ id: name, name, attack, defense, hue: 0 });

test('replacement keeps damage and returns the active creature to hand', () => {
  const first = creature('First', 2, 8);
  const next = creature('Next', 5, 5);
  const match = createMatch([first, next], [creature('Rival', 3, 3)]);
  assert.equal(play(match, { type: 'attack' }), false);
  play(match, { type: 'deploy', index: 0 });
  play(match, legalActions(match)[0]);
  play(match, legalActions(match)[0]);
  assert.deepEqual(legalActions(match)[0], { type: 'attack' });
  play(match, legalActions(match)[0]);
  assert.equal(match.player.active.health, 5);
  play(match, { type: 'replace', index: 0 });
  assert.deepEqual(match.player.hand, [{ card: first, health: 5 }]);
  assert.equal(match.player.active.card, next);
});

test('excess damage reaches life and an empty slot takes full damage', () => {
  const match = createMatch([creature('Striker', 6, 8)], [creature('Guard', 2, 3)]);
  play(match, legalActions(match)[0]);
  play(match, legalActions(match)[0]);
  play(match, legalActions(match)[0]);
  assert.equal(match.rival.active, null);
  assert.equal(match.rival.life, 17);
  assert.deepEqual(legalActions(match), [{ type: 'pass' }]);
  while (!match.winner) play(match, legalActions(match)[0]);
  assert.equal(match.winner, 'player');
  assert.equal(match.rival.life, 0);
  assert.deepEqual(legalActions(match), []);
});

test('first legal actions finish generated matches across many seeds', () => {
  for (let seed = 0; seed < 250; seed++) {
    const match = createMatch(generatePack(seed), generatePack(seed + 1000));
    for (let turn = 0; !match.winner && turn < 120; turn++) {
      assert.ok(play(match, legalActions(match)[0]));
    }
    assert.ok(match.winner, `Match with seed ${seed} should finish`);
  }
});
