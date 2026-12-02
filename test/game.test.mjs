import assert from 'node:assert/strict';
import test from 'node:test';
import { SECTORS } from '../public/catalog.mjs';
import { applyAction, createCompany, demoCompany, getMarket, RuleError, viewGame } from '../src/game.mjs';

const action = (game, type, args) => applyAction(game, { type, ...args });
function days(game, count) {
  for (let index = 0; index < count; index++) action(game, 'advance');
}
function hire(game, id) {
  action(game, 'interview', { id });
  action(game, 'hire', { id });
}
function start(sector = 'tech', model = 'service') {
  return createCompany({ name: 'Xưởng Nắng', founder: 'Hà My', sector, model });
}

test('company sector and model determine capital, skills and opportunities', () => {
  const names = new Set();
  for (const sector of Object.keys(SECTORS)) {
    const game = start(sector, 'product');
    const [offer] = getMarket(game);
    assert.equal(game.cash, 105_000);
    assert.equal(game.ceo.skills[offer.skill], 78);
    assert.equal(offer.skill, SECTORS[sector].skill);
    names.add(offer.title);
    action(game, 'accept', { id: offer.id });
    assert.equal(game.cash, 111_000);
    assert.equal(game.ceo.assignment, offer.id);
  }
  assert.equal(names.size, 5);
});

test('the demo delivers on time, unlocks the district and can move and upgrade', () => {
  const game = demoCompany();
  assert.equal(game.reputation, 14);
  days(game, 3);
  assert.equal(game.projects[0].status, 'delivered');
  assert.equal(game.reputation, 19);
  assert.equal(game.cash, 142_500);
  action(game, 'move');
  action(game, 'upgrade');
  assert.equal(game.office, 1);
  assert.equal(game.equipment, 1);
  assert.equal(game.cash, 77_500);
});

test('networking costs founder hours and a client cannot create duplicate active projects', () => {
  const game = start();
  action(game, 'network');
  assert.equal(game.founderHours, 2);
  assert.throws(() => action(game, 'network'), RuleError);
  const [intro, listed] = getMarket(game);
  assert.equal(intro.partner, listed.partner);
  action(game, 'accept', { id: intro.id });
  assert.throws(() => action(game, 'accept', { id: listed.id }), RuleError);
});

test('HR interviews, the lead assigns available workers and employee pay accrues by day', () => {
  const game = demoCompany();
  days(game, 3);
  action(game, 'move');
  hire(game, 'p3');
  hire(game, 'p4');
  action(game, 'policy', { hrAuto: true, leadAuto: true });
  const offer = getMarket(game).find(({ locked }) => !locked);
  action(game, 'accept', { id: offer.id });
  days(game, 1);
  assert.ok(game.interviews.includes('p0'));
  assert.equal(game.staff.find(({ role }) => role === 'lead').assignment, offer.id);
  assert.equal(game.staff.find(({ role }) => role === 'hr').hours, 2);
  assert.equal(viewGame(game).nextWages, 11_029);
  days(game, 3);
  const descriptions = game.ledger.map(({ description }) => description);
  assert.ok(descriptions.includes('Lương tuần · Tuệ Nhi · 4 ngày'));
  assert.ok(descriptions.includes('Lương tuần · Quang Minh · 4 ngày'));
});

test('unpaid overtime reduces energy, morale and compliance, and gets fined at payroll', () => {
  const game = start();
  const offer = getMarket(game).find(({ id }) => id === '1-0');
  action(game, 'accept', { id: offer.id });
  action(game, 'assign', { workerId: 'ceo', targetId: null });
  hire(game, 'p0');
  action(game, 'assign', { workerId: 'p0', targetId: offer.id });
  action(game, 'policy', { overtime: 4, paid: false });
  days(game, 2);
  assert.ok(game.staff[0].morale < 75);
  assert.ok(game.staff[0].energy < 85);
  assert.equal(game.compliance, 86);
  days(game, 5);
  assert.ok(game.ledger.some(({ description }) => description === 'Phạt kiểm tra lao động'));
});

test('work completed before joining the next week earns salary even if the employee leaves', () => {
  const game = start();
  const offer = getMarket(game)[1];
  action(game, 'accept', { id: offer.id });
  action(game, 'assign', { workerId: 'ceo', targetId: null });
  hire(game, 'p0');
  action(game, 'assign', { workerId: 'p0', targetId: offer.id });
  game.staff[0].morale = 16;
  action(game, 'policy', { overtime: 4, paid: false });
  days(game, 1);
  assert.equal(game.staff.length, 0);
  days(game, 6);
  assert.ok(game.ledger.some(({ description }) => description === 'Lương tuần · Minh Anh · 1 ngày'));
});

test('late contracts are canceled with deposit refunded and reputation lost', () => {
  const game = start();
  const offer = getMarket(game)[0];
  action(game, 'accept', { id: offer.id });
  action(game, 'assign', { workerId: 'ceo', targetId: null });
  days(game, 10);
  assert.equal(game.projects[0].status, 'failed');
  assert.equal(game.reputation, 4);
  assert.ok(game.ledger.some(({ description }) => description.startsWith('Hoàn tạm ứng')));
});

test('released products continue to generate sales while the next release is developed', () => {
  const game = start('banking', 'product');
  action(game, 'product');
  days(game, 6);
  assert.equal(game.product.status, 'live');
  action(game, 'product');
  days(game, 1);
  assert.equal(game.product.status, 'development');
  assert.equal(game.product.liveLevel, 1);
  assert.ok(game.ledger.some(({ kind, day }) => kind === 'income' && day === 7));
});

test('founding specialty sets the first brief, and the preview uses the same deposit as acceptance', () => {
  const game = createCompany({
    name: 'Xưởng Mây',
    founder: 'Ánh An',
    sector: 'banking',
    specialty: 'payment',
    model: 'service',
    webName: 'xuongmay',
    suffix: '.io',
  });
  const starter = viewGame(game).market.find((offer) => offer.partner === 'paper');
  assert.equal(game.domain, 'xuongmay.io');
  assert.equal(game.ceo.skills.tech, 78);
  assert.equal(starter.title, 'Tích hợp thanh toán tại quầy');
  assert.equal(starter.forecast, 3);
  const cash = game.cash;
  action(game, 'accept', { id: starter.id });
  assert.equal(game.cash - cash, starter.deposit);
  assert.equal(game.projects[0].skill, 'tech');
  assert.throws(
    () =>
      createCompany({
        name: 'Xưởng Mây',
        founder: 'Ánh An',
        sector: 'banking',
        model: 'service',
        specialty: 'robotics',
      }),
    RuleError,
  );
  assert.throws(
    () =>
      createCompany({
        name: 'Xưởng Mây',
        founder: 'Ánh An',
        sector: 'banking',
        model: 'service',
        webName: '-xuong',
      }),
    RuleError,
  );
});

test('paid time off restores energy, reduces assigned hours and suppresses overtime for the day', () => {
  const game = start();
  const bid = getMarket(game).find((offer) => offer.partner === 'bloom');
  action(game, 'accept', { id: bid.id });
  action(game, 'assign', { workerId: 'ceo', targetId: null });
  hire(game, 'p0');
  const worker = game.staff[0];
  worker.energy = 61;
  action(game, 'assign', { workerId: worker.id, targetId: bid.id });
  action(game, 'policy', { overtime: 3, paid: true });
  action(game, 'rest', { workerId: worker.id });
  assert.equal(worker.energy, 86);
  assert.throws(() => action(game, 'rest', { workerId: worker.id }), RuleError);
  days(game, 1);
  assert.equal(worker.hours, 4);
  assert.equal(worker.weeklyOvertime, 0);
});
