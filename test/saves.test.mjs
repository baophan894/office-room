import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { RuleError } from '../src/game.mjs';
import { saveSessions } from '../src/saves.mjs';
import { sqliteStore } from '../src/storage.mjs';

test('legacy saves migrate and a new session can bind to the same company using a private code', async (context) => {
  const directory = mkdtempSync(join(tmpdir(), 'khoipho-saves-'));
  const path = join(directory, 'legacy.sqlite');
  const old = new DatabaseSync(path);
  old.exec('CREATE TABLE companies (id TEXT PRIMARY KEY, data TEXT NOT NULL)');
  const legacy = '1'.repeat(48);
  old.prepare('INSERT INTO companies VALUES (?,?)').run(legacy, 'null');
  old.close();
  const store = sqliteStore(path);
  context.after(() => {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const use = (run) => store.transact((db) => run(saveSessions(db), db));
  const founder = await use((sessions) => sessions.identify('khoipho_sid=' + legacy));
  assert.equal(founder.id, legacy);
  const newcomer = await use((sessions) => sessions.identify(''));
  assert.notEqual(newcomer.id, founder.id);
  const accountCode = await use((sessions) => sessions.issue(founder.id));
  const target = await use((sessions) => sessions.target(accountCode));
  assert.equal(target, founder.id);
  const next = await use((sessions) => sessions.switchTo(newcomer, target));
  assert.equal((await use((sessions) => sessions.identify(next))).id, founder.id);
  assert.notEqual((await use((sessions) => sessions.identify(newcomer.cookie))).id, founder.id);
  assert.equal((await use((sessions) => sessions.identify('khoipho_sid=' + legacy))).id, founder.id);
  assert.notEqual(await use((_, db) => db.save_keys.read(founder.id)), accountCode);
  await use((sessions) => sessions.issue(founder.id));
  await assert.rejects(() => use((sessions) => sessions.target(accountCode)), RuleError);
});
