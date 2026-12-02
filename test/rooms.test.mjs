import assert from 'node:assert/strict';
import test from 'node:test';
import { applyAction, createCompany, demoCompany, RuleError } from '../src/game.mjs';
import { handleRoom, roomFor } from '../src/rooms.mjs';

function store() {
  const rooms = new Map();
  return { rooms: {
    read: (id) => structuredClone(rooms.get(id)),
    write: (id, room) => rooms.set(id, structuredClone(room)),
    remove: (id) => rooms.delete(id),
  } };
}

async function setup() {
  const db = store();
  const host = demoCompany();
  const guest = demoCompany();
  for (let index = 0; index < 3; index++) {
    applyAction(host, { type: 'advance' });
    applyAction(guest, { type: 'advance' });
  }
  const act = (company, type, data) =>
    handleRoom(db, company === host ? 'host' : 'guest', company, { type, ...data });
  await act(host, 'create');
  await act(guest, 'join', { code: host.roomCode });
  return { db, host, guest, act, code: host.roomCode };
}

test('independent companies contribute to the same project and receive each payment exactly once', async () => {
  const { db, host, guest, act, code } = await setup();
  await act(host, 'contribute');
  await assert.rejects(() => act(host, 'contribute'), RuleError);
  await act(guest, 'contribute');
  const get = () => roomFor(db, code, 'guest');
  assert.equal((await get()).members.length, 2);
  assert.ok(!('id' in (await get()).members[0]));
  while ((await get()).progress < (await get()).work) {
    for (const game of [host, guest]) {
      if ((await get()).progress >= (await get()).work) break;
      applyAction(game, { type: 'advance' });
      await act(game, 'contribute');
    }
  }
  const previous = host.cash + guest.cash;
  await act(host, 'claim');
  await act(guest, 'claim');
  assert.equal(host.cash + guest.cash - previous, (await get()).reward);
  await assert.rejects(() => act(host, 'claim'), RuleError);
});

test('leaving an active room withdraws only the departing contribution and transfers host', async () => {
  const { db, host, guest, act, code } = await setup();
  await act(host, 'contribute');
  await act(guest, 'contribute');
  const get = () => roomFor(db, code, 'guest');
  await assert.rejects(() => act(host, 'leave'), RuleError);
  await act(host, 'leave', { confirmLeave: true });
  assert.equal(host.roomCode, null);
  assert.equal((await get()).progress, (await get()).members[0].contribution);
  assert.ok((await get()).members[0].host);
});

test('room host owns admission and can remove a guest without consuming another slot', async () => {
  const { db, host, guest, act, code } = await setup();
  const third = demoCompany();
  third.reputation = 19;
  await assert.rejects(() => act(guest, 'setJoining', { open: false }), RuleError);
  await act(host, 'setJoining', { open: false });
  await assert.rejects(() => handleRoom(db, 'third', third, { type: 'join', code }), RuleError);
  await act(guest, 'contribute');
  const before = await roomFor(db, code, 'host');
  const slot = before.members.find((worker) => !worker.host).slot;
  await assert.rejects(() => act(host, 'remove', { slot }), RuleError);
  await handleRoom(db, 'host', host, { type: 'remove', slot, confirmRemove: true }, (removed) => {
    assert.equal(removed, 'guest');
    guest.roomCode = null;
  });
  const after = await roomFor(db, code, 'host');
  assert.equal(after.progress, 0);
  assert.equal(after.members.length, 1);
  assert.equal(guest.roomCode, null);
  await act(host, 'setJoining', { open: true });
  await handleRoom(db, 'third', third, { type: 'join', code });
  assert.notEqual((await roomFor(db, code, 'third')).members.find((item) => item.you).slot, slot);
});

test('advanced city projects require district reputation on creation and admission', async () => {
  const { db } = await setup();
  const owner = demoCompany();
  const visitor = demoCompany();
  owner.reputation = 19;
  visitor.reputation = 19;
  const create = () => handleRoom(db, 'central-owner', owner, { type: 'create', project: 'central' });
  await assert.rejects(create, RuleError);
  owner.reputation = 40;
  await create();
  const enter = () => handleRoom(db, 'central-visitor', visitor, { type: 'join', code: owner.roomCode });
  await assert.rejects(enter, RuleError);
  visitor.reputation = 40;
  await enter();
  assert.equal((await roomFor(db, owner.roomCode, 'central-visitor')).work, 84);
});


test('two new founders can create and contribute to a starter room on day one', async () => {
  const db = store();
  const company = { name: 'Xưởng Việt', founder: 'Anh', sector: 'tech', model: 'service', launchMode: 'team' };
  const host = createCompany(company);
  const guest = createCompany({ ...company, name: 'Xưởng Mộc' });
  await handleRoom(db, 'host', host, { type: 'create' });
  await handleRoom(db, 'guest', guest, { type: 'join', code: host.roomCode });
  await handleRoom(db, 'guest', guest, { type: 'contribute' });
  const room = await roomFor(db, host.roomCode, 'host');
  assert.equal(room.project, 'starter');
  assert.ok(room.progress > 0);
  assert.equal(guest.founderHours, 4);
  assert.equal(guest.day, 1);
});
