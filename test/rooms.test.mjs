import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { applyAction, demoCompany, RuleError } from '../src/game.mjs';
import { handleRoom, roomFor } from '../src/rooms.mjs';

function setup(context) {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  db.exec('CREATE TABLE rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL)');
  const host = demoCompany();
  const guest = demoCompany();
  for (let index = 0; index < 3; index++) {
    applyAction(host, { type: 'advance' });
    applyAction(guest, { type: 'advance' });
  }
  const act = (company, type, data) =>
    handleRoom(db, company === host ? 'host' : 'guest', company, { type, ...data });
  act(host, 'create');
  act(guest, 'join', { code: host.roomCode });
  return { db, host, guest, act, code: host.roomCode };
}

test('independent companies contribute to the same project and receive each payment exactly once', (context) => {
  const { db, host, guest, act, code } = setup(context);
  act(host, 'contribute');
  assert.throws(() => act(host, 'contribute'), RuleError);
  act(guest, 'contribute');
  const get = () => roomFor(db, code, 'guest');
  assert.equal(get().members.length, 2);
  assert.ok(!('id' in get().members[0]));
  while (get().progress < get().work) {
    for (const game of [host, guest]) {
      if (get().progress >= get().work) break;
      applyAction(game, { type: 'advance' });
      act(game, 'contribute');
    }
  }
  const previous = host.cash + guest.cash;
  act(host, 'claim');
  act(guest, 'claim');
  assert.equal(host.cash + guest.cash - previous, get().reward);
  assert.throws(() => act(host, 'claim'), RuleError);
});

test('leaving an active room withdraws only the departing contribution and transfers host', (context) => {
  const { db, host, guest, act, code } = setup(context);
  act(host, 'contribute');
  act(guest, 'contribute');
  const get = () => roomFor(db, code, 'guest');
  assert.throws(() => act(host, 'leave'), RuleError);
  act(host, 'leave', { confirmLeave: true });
  assert.equal(host.roomCode, null);
  assert.equal(get().progress, get().members[0].contribution);
  assert.ok(get().members[0].host);
});

test('room host owns admission and can remove a guest without consuming another slot', (context) => {
  const { db, host, guest, act, code } = setup(context);
  const third = demoCompany();
  third.reputation = 19;
  assert.throws(() => act(guest, 'setJoining', { open: false }), RuleError);
  act(host, 'setJoining', { open: false });
  assert.throws(() => handleRoom(db, 'third', third, { type: 'join', code }), RuleError);
  act(guest, 'contribute');
  const before = roomFor(db, code, 'host');
  const slot = before.members.find((worker) => !worker.host).slot;
  assert.throws(() => act(host, 'remove', { slot }), RuleError);
  handleRoom(db, 'host', host, { type: 'remove', slot, confirmRemove: true }, (removed) => {
    assert.equal(removed, 'guest');
    guest.roomCode = null;
  });
  const after = roomFor(db, code, 'host');
  assert.equal(after.progress, 0);
  assert.equal(after.members.length, 1);
  assert.equal(guest.roomCode, null);
  act(host, 'setJoining', { open: true });
  handleRoom(db, 'third', third, { type: 'join', code });
  assert.notEqual(roomFor(db, code, 'third').members.find((item) => item.you).slot, slot);
});

test('advanced city projects require district reputation on creation and admission', (context) => {
  const { db } = setup(context);
  const owner = demoCompany();
  const visitor = demoCompany();
  owner.reputation = 19;
  visitor.reputation = 19;
  const create = () => handleRoom(db, 'central-owner', owner, { type: 'create', project: 'central' });
  assert.throws(create, RuleError);
  owner.reputation = 40;
  create();
  const enter = () => handleRoom(db, 'central-visitor', visitor, { type: 'join', code: owner.roomCode });
  assert.throws(enter, RuleError);
  visitor.reputation = 40;
  enter();
  assert.equal(roomFor(db, owner.roomCode, 'central-visitor').work, 84);
});
