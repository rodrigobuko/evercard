import assert from 'node:assert/strict';
import test from 'node:test';
import { hashPassword, hashToken, verifyPassword } from '../src/credentials.ts';

test('password hashes are salted and verify only the original password', async () => {
  const password = 'correct test password';
  const hash = await hashPassword(password);
  assert.notEqual(hash, await hashPassword(password));
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword('wrong test password', hash), false);
  assert.equal(await verifyPassword(password, 'invalid hash'), false);
});

test('session tokens are hashed deterministically for lookup', () => {
  const hash = hashToken('sample token');
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.equal(hash, hashToken('sample token'));
  assert.notEqual(hash, hashToken('different token'));
});
