import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { RuleError } from '../src/game.mjs';
import { saveSessions } from '../src/saves.mjs';

const cookie = { setHeader() {} };

test('legacy saves migrate and a new session can bind to the same company using a private code', (context) => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  db.exec('CREATE TABLE companies (id TEXT PRIMARY KEY, data TEXT)');
  const legacy = '1'.repeat(48);
  db.prepare('INSERT INTO companies VALUES (?,?)').run(legacy, 'null');
  const sessions = saveSessions(db);
  const founder = sessions.identify('khoipho_sid=' + legacy, cookie);
  assert.equal(founder.id, legacy);
  const newcomer = sessions.identify('', cookie);
  assert.notEqual(newcomer.id, founder.id);
  const accountCode = sessions.issue(founder.id);
  const target = sessions.target(accountCode);
  assert.equal(target, founder.id);
  const next = sessions.switchTo(newcomer, target);
  assert.equal(sessions.identify(next, cookie).id, founder.id);
  assert.notEqual(sessions.identify('khoipho_sid=' + newcomer.token, cookie).id, founder.id);
  assert.equal(sessions.identify('khoipho_sid=' + legacy, cookie).id, founder.id);
  assert.notEqual(db.prepare('SELECT digest FROM save_keys').get().digest, accountCode);
  sessions.issue(founder.id);
  assert.throws(() => sessions.target(accountCode), RuleError);
});
