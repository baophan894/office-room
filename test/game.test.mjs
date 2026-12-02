import assert from 'node:assert/strict';
import test from 'node:test';
import { CANDIDATES, SECTORS } from '../public/catalog.mjs';
import { applyAction, createCompany, demoCompany, getMarket, RuleError, viewGame } from '../src/game.mjs';

const action = (game, type, args) => applyAction(game, { type, ...args });
function days(game, count) {
  for (let index = 0; index < count; index++) action(game, 'advance');
}
function contact(game, id, channel = 'visit') {
  action(game, 'contact', { id, channel });
}
function sign(game, id) {
  contact(game, id);
  days(game, 1);
  action(game, 'accept', { id });
}
function postJob(game, role = 'specialist', salary = 11_000) {
  action(game, 'postJob', { role, salary, title: 'Đồng đội mới' });
}
function hire(game, id) {
  const { role } = CANDIDATES.find((person) => person.id === id);
  if (!game.applications.some((entry) => entry.id === id)) {
    postJob(game, role);
    days(game, 1);
  }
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
    sign(game, offer.id);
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
  sign(game, intro.id);
  assert.throws(() => action(game, 'accept', { id: listed.id }), RuleError);
});

test('HR interviews, the lead assigns available workers and employee pay accrues by day', () => {
  const game = demoCompany();
  days(game, 3);
  action(game, 'move');
  postJob(game, 'hr');
  postJob(game, 'lead');
  postJob(game);
  const offer = getMarket(game).find(({ locked }) => !locked);
  contact(game, offer.id);
  days(game, 1);
  hire(game, 'p3');
  hire(game, 'p4');
  action(game, 'policy', { hrAuto: true, leadAuto: true });
  action(game, 'accept', { id: offer.id });
  days(game, 1);
  assert.equal(game.applications.find(({ id }) => id === 'p0').status, 'interviewed');
  assert.equal(game.staff.find(({ role }) => role === 'lead').assignment, offer.id);
  assert.equal(game.staff.find(({ role }) => role === 'hr').hours, 2);
  assert.equal(viewGame(game).nextWages, 8271);
  days(game, 2);
  const descriptions = game.ledger.map(({ description }) => description);
  assert.ok(descriptions.includes('Lương tuần · Tuệ Nhi · 3 ngày'));
  assert.ok(descriptions.includes('Lương tuần · Quang Minh · 3 ngày'));
});

test('unpaid overtime reduces energy, morale and compliance, and gets fined at payroll', () => {
  const game = start();
  const offer = getMarket(game).find(({ id }) => id === '1-0');
  sign(game, offer.id);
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
  sign(game, offer.id);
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
  sign(game, offer.id);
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
    launchMode: 'team',
  });
  const starter = viewGame(game).market.find((offer) => offer.partner === 'paper');
  assert.equal(game.launchMode, 'team');
  assert.equal(game.ceo.skills.tech, 78);
  assert.equal(starter.title, 'Tích hợp thanh toán tại quầy');
  assert.equal(starter.forecast, 3);
  const cash = game.cash;
  sign(game, starter.id);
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
        launchMode: 'invalid',
      }),
    RuleError,
  );
});

test('paid time off restores energy, reduces assigned hours and suppresses overtime for the day', () => {
  const game = start();
  const bid = getMarket(game).find((offer) => offer.partner === 'bloom');
  sign(game, bid.id);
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


test('job applications need a posted listing, a matching salary and a new day', () => {
  const game = start();
  assert.throws(() => action(game, 'interview', { id: 'p0' }), RuleError);
  postJob(game, 'specialist', 6000);
  assert.throws(() => postJob(game), RuleError);
  assert.equal(game.applications.length, 0);
  days(game, 1);
  assert.deepEqual(game.applications.map(({ id }) => id), ['p1']);
  assert.throws(() => action(game, 'hire', { id: 'p1' }), RuleError);
  hire(game, 'p1');
  assert.equal(game.jobPosts[0].status, 'filled');
  days(game, 1);
  assert.equal(game.applications.length, 1);
});

test('email outreach delays signing until the reply and only pays one deposit', () => {
  const game = start();
  const [{ id }] = getMarket(game);
  const accept = () => action(game, 'accept', { id });
  assert.throws(accept, RuleError);
  contact(game, id, 'email');
  assert.equal(game.founderHours, 1);
  assert.throws(() => contact(game, id), RuleError);
  days(game, 1);
  assert.throws(accept, RuleError);
  days(game, 1);
  assert.equal(viewGame(game).market[0].contact.status, 'ready');
  accept();
  assert.throws(accept, RuleError);
  assert.equal(game.ledger.filter(({ kind }) => kind === 'income').length, 1);
});
