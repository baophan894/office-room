import {
  CANDIDATES,
  CITY,
  COMPANY_COLORS,
  EQUIPMENT,
  MODELS,
  OFFICES,
  PARTNERS,
  SECTORS,
  SPECIALTIES,
  TALENTS,
  companyFocus,
  contractFor,
  ROLES,
} from '../public/catalog.mjs';

export class RuleError extends Error {}
export const requireRule = (condition, message) => {
  if (!condition) throw new RuleError(message);
};
const bound = (n, min = 0, max = 100) => Math.min(max, Math.max(min, n));
const round1 = (value) => Math.round(value * 10) / 10;
const allWorkers = (game) => [game.ceo, ...game.staff];
const openProjects = (game) => game.projects.filter((project) => project.status === 'active');
const talentFor = (worker) => TALENTS[worker.talent ?? CANDIDATES.find(({ id }) => id === worker.id)?.talent];

function log(game, text, kind = 'info') {
  game.log.unshift({ id: game.nextEvent++, day: game.day, text, kind });
  game.log.length = Math.min(game.log.length, 75);
}

export function ledger(game, value, description, kind) {
  game.cash += value;
  game.ledger.unshift({ id: game.nextEvent++, day: game.day, value, description, kind });
  game.ledger.length = Math.min(game.ledger.length, 120);
}

export function createCompany({
  name,
  founder,
  sector,
  model,
  specialty = null,
  launchMode = 'solo',
  color = 'lilac',
  demo = false,
}) {
  requireRule(
    typeof name === 'string' && name.trim().length >= 2 && name.trim().length <= 28,
    'Tên công ty cần từ 2 đến 28 ký tự.',
  );
  requireRule(
    typeof founder === 'string' && founder.trim().length >= 2 && founder.trim().length <= 25,
    'Tên CEO cần từ 2 đến 25 ký tự.',
  );
  requireRule(
    Object.hasOwn(SECTORS, sector) && Object.hasOwn(MODELS, model),
    'Chọn ngành và mô hình kinh doanh hợp lệ.',
  );
  requireRule(
    specialty === null || SPECIALTIES[sector].some(({ id }) => id === specialty),
    'Chọn một ngách thuộc lĩnh vực đã chọn.',
  );
  requireRule(['solo', 'team'].includes(launchMode), 'Hãy chọn cách khởi nghiệp.');
  requireRule(Object.hasOwn(COMPANY_COLORS, color), 'Màu nhận diện không hợp lệ.');
  const focus = companyFocus(sector, specialty);
  const game = {
    version: 3,
    revision: 0,
    name: name.trim(),
    sector,
    model,
    specialty,
    launchMode,
    color,
    demo,
    day: 1,
    cash: 0,
    reputation: demo ? 14 : 10,
    compliance: 100,
    office: 0,
    equipment: 0,
    staff: [],
    ceo: {
      id: 'ceo',
      name: founder.trim(),
      energy: 100,
      morale: 100,
      role: 'ceo',
      assignment: null,
      color: COMPANY_COLORS[color].hex,
      skills: { tech: 61, design: 61, sales: 61, finance: 61, people: 61, [focus.skill]: 78 },
    },
    policy: { overtime: 0, paid: true, hrAuto: false, leadAuto: false },
    founderHours: 0,
    weekOvertime: 0,
    violations: 0,
    debt: 0,
    wagesAccrued: {},
    jobPosts: [],
    applications: [],
    outreach: {},
    projects: [],
    directOffers: [],
    lastNetwork: 0,
    completed: 0,
    product: null,
    roomCode: null,
    log: [],
    ledger: [],
    partnerTrust: {},
    nextEvent: 1,
  };
  ledger(game, demo ? 124_500 : MODELS[model].cash, 'Vốn sáng lập', 'capital');
  log(game, `${game.name} bắt đầu hoạt động tại ${OFFICES[0].area}.`, 'milestone');
  if (demo) {
    startProject(game, contractFor(sector, 0), { prefunded: true });
    game.projects[0].progress = 7;
  }
  return game;
}

export function demoCompany() {
  return createCompany({ name: 'Xưởng Mây', founder: 'An', sector: 'tech', model: 'service', demo: true });
}

export function restoreGame(game) {
  if (game.version === 1) {
    if (!game.wagesAccrued) {
      const weekStart = game.day - ((game.day - 1) % 7);
      game.wagesAccrued = {};
      for (const worker of game.staff) {
        const hired =
          game.log.find(({ text }) => text === `${worker.name} đã gia nhập công ty.`)?.day ?? weekStart;
        const days = Math.max(0, game.day - Math.max(hired, weekStart));
        if (days) game.wagesAccrued[worker.id] = { name: worker.name, salary: worker.salary, days };
      }
    }
    game.version = 2;
  }
  if (game.version === 2) {
    game.launchMode = 'solo';
    game.jobPosts = [];
    game.applications = (game.interviews ?? [])
      .filter((id) => !game.staff.some((worker) => worker.id === id))
      .map((id) => ({ id, jobId: null, day: game.day, status: 'interviewed' }));
    game.outreach = {};
    delete game.interviews;
    delete game.domain;
    game.version = 3;
  }
  return game;
}

export function getMarket(game) {
  const list = [];
  const busyPartners = new Set(openProjects(game).map(({ partner }) => partner));
  for (const [index, partner] of Object.values(PARTNERS).entries()) {
    const history = game.projects.filter(
      (project) => project.index === index && project.source === 'Chợ hợp đồng',
    );
    const latest = history.at(-1);
    const candidate = contractFor(game.sector, index, history.length, false, game.specialty);
    if (busyPartners.has(candidate.partner) || (latest?.closedDay && game.day < latest.closedDay + 2))
      continue;
    const minimum = partner.reputation + (game.model === 'product' && index === 1 ? 3 : 0);
    list.push({ ...candidate, locked: game.reputation < minimum, minimum });
  }
  return [...game.directOffers.filter(({ partner }) => !busyPartners.has(partner)), ...list];
}

export function weeklyCost(game) {
  return OFFICES[game.office].rent + game.staff.reduce((sum, employee) => sum + employee.salary, 0);
}

function startProject(game, offer, { prefunded = false } = {}) {
  const deposit = Math.round(offer.reward * 0.25);
  game.projects.push({
    ...offer,
    deposit,
    progress: 0,
    deadline: game.day + offer.days - 1,
    status: 'active',
  });
  if (!prefunded) ledger(game, deposit, `Tạm ứng · ${offer.title}`, 'income');
  if (!game.ceo.assignment) game.ceo.assignment = offer.id;
  log(game, `Đã ký hợp đồng với ${PARTNERS[offer.partner].name}.`, 'milestone');
}

function useFounderTime(game, hours) {
  requireRule(game.founderHours + hours <= 8, 'CEO đã hết giờ trong ngày.');
  game.founderHours += hours;
}

function recruit(game, person) {
  requireRule(!game.staff.some(({ id }) => id === person.id), 'Ứng viên này đã vào công ty.');
  requireRule(
    game.staff.length + 1 < OFFICES[game.office].capacity,
    'Văn phòng đã hết chỗ. Hãy chuyển văn phòng lớn hơn.',
  );
  const onboarding = Math.round(person.salary / 3);
  requireRule(game.cash >= onboarding + game.debt, 'Cần thêm tiền mặt để tuyển người.');
  ledger(game, -onboarding, `Chi phí tuyển · ${person.name}`, 'expense');
  game.staff.push({ ...person, energy: 100, morale: 85, assignment: null, weeklyOvertime: 0, hours: 0 });
  log(game, `${person.name} đã gia nhập công ty.`, 'milestone');
}

function chooseAssignment(game, worker) {
  const options = openProjects(game).sort((a, b) => a.deadline - b.deadline);
  if (game.product?.status === 'development' && !options.length) return 'product';
  return options.find((project) => worker.skills[project.skill] >= 65)?.id ?? options[0]?.id ?? null;
}

function workFor(game, worker, target, hours) {
  const skill = worker.skills[target.skill];
  const condition = 0.5 + worker.energy / 260 + worker.morale / 550;
  return round1(
    hours *
      (0.49 + skill / 104) *
      condition *
      EQUIPMENT[game.equipment].multiplier *
      (talentFor(worker)?.work ?? 1),
  );
}

export function workCapacity(game, worker, skill, hours = 8) {
  return workFor(game, worker, { skill }, hours);
}

function availableHours(game, worker, planningHours = 0) {
  const unavailable = worker.id === 'ceo' ? game.founderHours : worker.restDay === game.day ? 4 : 0;
  return Math.min(8 - unavailable - planningHours, Math.max(2, Math.ceil(worker.energy / 10)));
}

function offerForecast(game, offer) {
  const available = allWorkers(game).filter((worker) => !worker.assignment);
  const capacity = available.reduce(
    (sum, worker) => sum + workCapacity(game, worker, offer.skill, availableHours(game, worker)),
    0,
  );
  return {
    ...offer,
    deposit: Math.round(offer.reward / 4),
    contact: game.outreach[offer.id] ?? null,
    forecast: capacity > 0 ? Math.ceil(offer.work / capacity) : null,
  };
}

function closeProject(game, project) {
  project.status = 'delivered';
  project.closedDay = game.day;
  const lateDays = Math.max(0, game.day - project.deadline);
  const rest = Math.max(
    0,
    project.reward - project.deposit - Math.round(project.reward * Math.min(0.5, lateDays * 0.08)),
  );
  ledger(game, rest, `Nghiệm thu · ${project.title}`, 'income');
  game.reputation = bound(
    game.reputation + (lateDays ? Math.max(1, project.gain - lateDays * 2) : project.gain),
  );
  game.partnerTrust[project.partner] = bound(
    (game.partnerTrust[project.partner] ?? 10) + (lateDays ? -5 : 18),
  );
  game.completed++;
  log(
    game,
    lateDays ? `Đã giao ${project.title}, trễ ${lateDays} ngày.` : `Đã bàn giao đúng hạn: ${project.title}.`,
    lateDays ? 'warning' : 'milestone',
  );
}

function launchProduct(game) {
  game.product.status = 'live';
  game.product.launchDay = game.day;
  game.product.liveLevel = game.product.level;
  game.reputation = bound(game.reputation + 6);
  log(game, `Đã phát hành ${game.product.title}.`, 'milestone');
}

function runPayroll(game) {
  const rent = OFFICES[game.office].rent;
  const disburse = (amount, description) => {
    const payment = Math.min(Math.max(0, game.cash), amount);
    if (payment) ledger(game, -payment, description, 'expense');
    return amount - payment;
  };
  const previousDebt = disburse(game.debt, 'Thanh toán công nợ đầu kỳ');
  let outstanding = 0;
  for (const { name, salary, days } of Object.values(game.wagesAccrued)) {
    outstanding += disburse(Math.round((salary * days) / 7), `Lương tuần · ${name} · ${days} ngày`);
  }
  game.debt = previousDebt + outstanding + disburse(rent, 'Tiền thuê văn phòng tuần');
  game.wagesAccrued = {};
  if (game.debt) {
    game.reputation = bound(game.reputation - 4);
    for (const worker of game.staff) worker.morale = bound(worker.morale - 18);
    log(game, 'Chưa đủ tiền thanh toán cuối tuần. Phần thiếu được ghi vào công nợ.', 'warning');
  } else log(game, 'Đã thanh toán lương và tiền thuê tuần này.');
  if (game.violations) {
    const fine = game.violations * 1550;
    const paid = Math.min(Math.max(0, game.cash), fine);
    if (paid) ledger(game, -paid, 'Phạt kiểm tra lao động', 'expense');
    game.debt += fine - paid;
    log(game, `Kiểm tra lao động phát hiện ${game.violations} vi phạm OT.`, 'warning');
    game.violations = 0;
  }
  game.weekOvertime = 0;
  for (const worker of game.staff) worker.weeklyOvertime = 0;
}

const findCandidate = (id) => CANDIDATES.find((person) => person.id === id);
const applicationFor = (game, id) => game.applications.find((item) => item.id === id);

function interviewApplication(game, application, who) {
  application.status = 'interviewed';
  log(game, `${who} đã phỏng vấn ${findCandidate(application.id).name}.`);
}

function deliverReplies(game) {
  for (const offer of getMarket(game)) {
    const contact = game.outreach[offer.id];
    if (contact?.status !== 'pending' || game.day < contact.replyDay || offer.locked) continue;
    contact.status = 'ready';
    log(game, `${PARTNERS[offer.partner].name} đã gửi hợp đồng «${offer.title}» để ký.`);
  }
  for (const job of game.jobPosts) {
    if (job.status !== 'open' || game.day <= job.day) continue;
    if (game.day > job.closes) {
      job.status = 'closed';
      continue;
    }
    const candidate = CANDIDATES.find((person) =>
      person.role === job.role &&
      person.salary <= job.salary &&
      !game.staff.some(({ id }) => id === person.id) &&
      !applicationFor(game, person.id),
    );
    if (!candidate) continue;
    game.applications.push({ id: candidate.id, jobId: job.id, day: game.day, status: 'applied' });
    log(game, `${candidate.name} ứng tuyển vị trí ${job.title}.`);
  }
  const retained = new Set(game.applications.map(({ jobId }) => jobId));
  game.jobPosts = game.jobPosts.filter((job) =>
    job.status === 'open' || retained.has(job.id) || game.day - job.closes <= 7,
  );
}

function endDay(game) {
  const previous = game.reputation;
  const hasLead = game.staff.some((worker) => worker.role === 'lead');
  const hr = game.policy.hrAuto && game.staff.find((worker) => worker.role === 'hr');
  let interviewHours = 0;
  if (hr) {
    const application = game.applications.find(({ status }) => status === 'applied');
    if (application && hr.energy > 25 && hr.restDay !== game.day) {
      interviewHours = 2;
      interviewApplication(game, application, 'HR');
    }
  }

  const overtimeUsed = [];
  for (const worker of allWorkers(game)) {
    const ceo = worker.id === 'ceo';
    const talent = talentFor(worker);
    const adminHours = ceo ? game.founderHours : worker === hr ? interviewHours : 0;
    if (!ceo && hasLead && game.policy.leadAuto && !worker.assignment && worker !== hr)
      worker.assignment = chooseAssignment(game, worker);
    const target =
      worker.assignment === 'product'
        ? game.product?.status === 'development'
          ? game.product
          : null
        : openProjects(game).find(({ id }) => id === worker.assignment);
    const normalHours = availableHours(game, worker, ceo ? 0 : adminHours);
    const overtime =
      !ceo && target && worker.energy > 25 && worker.restDay !== game.day ? game.policy.overtime : 0;
    const hours = target ? normalHours + overtime : 0;

    if (!ceo) {
      worker.hours += hours + adminHours;
      const wages = (game.wagesAccrued[worker.id] ??= { name: worker.name, salary: worker.salary, days: 0 });
      wages.days++;
    }
    if (target && hours > 0) {
      target.progress = Math.min(target.work, round1(target.progress + workFor(game, worker, target, hours)));
      if (target.progress >= target.work) {
        if (target === game.product) launchProduct(game);
        else closeProject(game, target);
      }
    }

    if (overtime) {
      worker.weeklyOvertime += overtime;
      game.weekOvertime += overtime;
      const paid = game.policy.paid;
      const overtimePay = Math.round((worker.salary / 56) * overtime * 1.5);
      if (paid) {
        const payment = Math.min(Math.max(0, game.cash), overtimePay);
        if (payment) ledger(game, -payment, `Phụ cấp OT · ${worker.name}`, 'expense');
        game.debt += overtimePay - payment;
      }
      if (!paid || worker.weeklyOvertime > 8) {
        game.violations++;
        game.compliance = bound(game.compliance - (paid ? 3 : 7));
        game.reputation = bound(game.reputation - (paid ? 0 : 1));
      }
      worker.morale = bound(worker.morale - (paid ? 2 : 11) - (worker.weeklyOvertime > 8 ? 3 : 0));
      overtimeUsed.push(worker.name);
    } else if (!ceo) {
      worker.morale = bound(
        worker.morale + (hours ? 2 : 3) + OFFICES[game.office].comfort + (talent?.morale ?? 0),
      );
    }

    const refresh = 16 + OFFICES[game.office].comfort + (talent?.recovery ?? 0);
    worker.energy = bound(worker.energy + refresh - (hours + adminHours) * 2 - overtime * 4);
  }
  if (overtimeUsed.length && !game.policy.paid)
    log(game, `OT không lương làm giảm tinh thần của ${overtimeUsed.join(', ')}.`, 'warning');
  if (game.policy.overtime === 0) game.compliance = bound(game.compliance + 1);

  for (const worker of game.staff.filter((person) => person.morale <= 15)) {
    game.staff = game.staff.filter(({ id }) => id !== worker.id);
    log(game, `${worker.name} đã nghỉ việc vì tinh thần xuống thấp.`, 'warning');
  }
  if (!game.staff.some(({ role }) => role === 'hr')) game.policy.hrAuto = false;
  if (!game.staff.some(({ role }) => role === 'lead')) game.policy.leadAuto = false;
  for (const project of openProjects(game)) {
    if (game.day === project.deadline)
      log(game, `${project.title} đã quá hạn. Phí nghiệm thu sẽ giảm mỗi ngày trễ.`, 'warning');
    if (game.day >= project.deadline + 5) {
      project.status = 'failed';
      project.closedDay = game.day;
      const refund = Math.min(Math.max(0, game.cash), project.deposit);
      if (refund) ledger(game, -refund, `Hoàn tạm ứng · ${project.title}`, 'expense');
      game.debt += project.deposit - refund;
      game.reputation = bound(game.reputation - 6);
      game.partnerTrust[project.partner] = bound((game.partnerTrust[project.partner] ?? 10) - 9);
      log(game, `Khách hàng hủy hợp đồng ${project.title} do giao quá trễ.`, 'warning');
    }
  }
  for (const worker of allWorkers(game)) {
    if (
      worker.assignment === 'product'
        ? game.product?.status !== 'development'
        : !openProjects(game).some(({ id }) => id === worker.assignment)
    )
      worker.assignment = null;
  }

  const liveLevel = game.product?.liveLevel ?? (game.product?.status === 'live' ? game.product.level : 0);
  if (liveLevel && game.day > game.product.launchDay) {
    const sales = 1300 + liveLevel * 420 + game.reputation * 32;
    ledger(game, sales, `Doanh thu · ${game.product.title}`, 'income');
  }
  if (game.day % 7 === 0) runPayroll(game);
  for (const district of CITY.slice(1)) {
    if (previous < district.unlock && game.reputation >= district.unlock)
      log(game, `Đã mở khóa ${district.name}.`, 'milestone');
  }
  game.day++;
  game.founderHours = 0;
  deliverReplies(game);
}

const actions = {
  advance(game) {
    endDay(game);
  },
  contact(game, { id, channel }) {
    const offer = getMarket(game).find((item) => item.id === id);
    requireRule(offer && !offer.locked, 'Đối tác hiện chưa nhận liên hệ cho hồ sơ này.');
    requireRule(['email', 'visit'].includes(channel), 'Hãy chọn cách liên hệ.');
    requireRule(!game.outreach[id], 'Bạn đã liên hệ về hợp đồng này.');
    const visit = channel === 'visit';
    useFounderTime(game, visit ? 2 : 1);
    const replyDay = game.day + (visit ? 1 : 2);
    game.outreach[id] = { status: 'pending', channel, replyDay };
    log(game, `${visit ? 'Đã gặp' : 'Đã gửi thư cho'} ${PARTNERS[offer.partner].name}. Dự kiến có phản hồi ngày ${replyDay}.`);
  },
  accept(game, { id, preparedDay }) {
    const offer = getMarket(game).find((item) => item.id === id);
    requireRule(offer && !offer.locked, 'Hợp đồng này chưa thể ký.');
    requireRule(game.outreach[id]?.status === 'ready', 'Hãy liên hệ đối tác và chờ họ gửi hợp đồng.');
    requireRule(preparedDay === undefined || preparedDay === game.day, 'Ngày làm việc đã đổi. Hãy mở lại hợp đồng để kiểm tra hạn bàn giao.');
    requireRule(
      openProjects(game).length < OFFICES[game.office].capacity,
      'Đã đạt số dự án đồng thời của văn phòng.',
    );
    for (const related of getMarket(game).filter(({ partner }) => partner === offer.partner)) {
      delete game.outreach[related.id];
    }
    startProject(game, offer);
    game.directOffers = game.directOffers.filter((item) => item.partner !== offer.partner);
  },
  network(game) {
    requireRule(game.lastNetwork !== game.day, 'Hôm nay bạn đã đi tìm mối quan hệ.');
    const eligible = getMarket(game).filter((offer) => !offer.locked && offer.source !== 'Giới thiệu');
    const base = eligible.find(
      (offer) =>
        !game.directOffers.some((direct) => direct.index === offer.index) &&
        !openProjects(game).some((project) => project.index === offer.index),
    );
    requireRule(base, 'Các đối tác đang có hồ sơ hợp tác. Hãy hoàn thành dự án hoặc chờ họ mở hồ sơ mới.');
    useFounderTime(game, 2);
    const round = game.projects.filter(
      (project) => project.index === base.index && project.source === 'Giới thiệu',
    ).length;
    game.directOffers.push(contractFor(game.sector, base.index, round, true, game.specialty));
    game.lastNetwork = game.day;
    game.reputation = bound(game.reputation + 1);
    log(game, `${PARTNERS[base.partner].name} gửi một cơ hội hợp tác qua giới thiệu.`);
  },
  postJob(game, { role, salary, title }) {
    requireRule(Object.hasOwn(ROLES, role), 'Chọn vị trí tuyển dụng hợp lệ.');
    requireRule(Number.isInteger(salary) && salary >= 5000 && salary <= 30_000, 'Ngân sách lương cần từ 5 đến 30 triệu mỗi tuần.');
    requireRule(typeof title === 'string' && title.trim().length >= 2 && title.trim().length <= 55, 'Tên vị trí cần từ 2 đến 55 ký tự.');
    requireRule(!game.jobPosts.some((job) => job.role === role && job.status === 'open'), 'Đã có tin đang mở cho nhóm vị trí này.');
    useFounderTime(game, 1);
    game.jobPosts.unshift({ id: game.nextEvent, role, salary, title: title.trim(), day: game.day, closes: game.day + 4, status: 'open' });
    log(game, `Đã đăng tin tuyển ${title.trim()}. Hồ sơ có thể về từ ngày mai.`);
  },
  interview(game, { id }) {
    const application = applicationFor(game, id);
    requireRule(application?.status === 'applied', 'Ứng viên chưa nộp hồ sơ hoặc đã phỏng vấn.');
    useFounderTime(game, 2);
    interviewApplication(game, application, 'CEO');
  },
  hire(game, { id }) {
    const person = findCandidate(id);
    const application = applicationFor(game, id);
    requireRule(person && application?.status === 'interviewed', 'Cần hoàn thành phỏng vấn trước khi tuyển.');
    recruit(game, person);
    application.status = 'hired';
    const job = game.jobPosts.find(({ id }) => id === application.jobId);
    if (job?.status === 'open') job.status = 'filled';
  },
  assign(game, { workerId, targetId }) {
    const worker = allWorkers(game).find(({ id }) => id === workerId);
    requireRule(worker, 'Không tìm thấy thành viên.');
    const valid =
      targetId === null ||
      (targetId === 'product' && game.product?.status === 'development') ||
      openProjects(game).some(({ id }) => id === targetId);
    requireRule(valid, 'Công việc này hiện không khả dụng.');
    worker.assignment = targetId;
  },
  policy(game, change) {
    const { overtime, paid, hrAuto, leadAuto } = change;
    if (overtime !== undefined) {
      requireRule([0, 1, 2, 3, 4].includes(overtime), 'OT cần từ 0 đến 4 giờ.');
      game.policy.overtime = overtime;
    }
    for (const [key, value, role] of [
      ['paid', paid],
      ['hrAuto', hrAuto, 'hr'],
      ['leadAuto', leadAuto, 'lead'],
    ]) {
      if (value === undefined) continue;
      requireRule(typeof value === 'boolean', 'Giá trị chính sách không hợp lệ.');
      requireRule(
        !role || !value || game.staff.some((person) => person.role === role),
        'Hãy tuyển người phụ trách trước khi bật tự động hóa.',
      );
      game.policy[key] = value;
    }
  },
  upgrade(game) {
    const next = EQUIPMENT[game.equipment + 1];
    requireRule(next, 'Thiết bị đã ở cấp cao nhất.');
    requireRule(game.cash - game.debt >= next.cost, 'Tiền khả dụng chưa đủ để nâng cấp.');
    game.equipment++;
    ledger(game, -next.cost, next.name, 'expense');
    log(game, `Đã nâng cấp thiết bị lên ${next.name}.`, 'milestone');
  },
  move(game) {
    const next = OFFICES[game.office + 1];
    requireRule(next, 'Công ty đã ở văn phòng lớn nhất.');
    requireRule(
      game.reputation >= next.reputation,
      `Cần ${next.reputation} điểm danh tiếng để chuyển văn phòng.`,
    );
    requireRule(game.cash - game.debt >= next.cost, 'Tiền khả dụng chưa đủ để chuyển văn phòng.');
    game.office++;
    ledger(game, -next.cost, `Chuyển đến ${next.name}`, 'expense');
    log(game, `Công ty đã chuyển đến ${next.name}.`, 'milestone');
  },
  rest(game, { workerId = 'ceo' }) {
    const worker = allWorkers(game).find(({ id }) => id === workerId);
    requireRule(worker, 'Không tìm thấy thành viên.');
    if (worker.id === 'ceo') useFounderTime(game, 4);
    else {
      requireRule(worker.restDay !== game.day, 'Nhân viên đã nghỉ 4 giờ hôm nay.');
      worker.restDay = game.day;
      worker.morale = bound(worker.morale + 4);
    }
    worker.energy = bound(worker.energy + 25);
    log(game, `${worker.name} dành 4 giờ nghỉ phục hồi.`);
  },
  repay(game) {
    const payment = Math.min(game.debt, Math.max(0, game.cash));
    requireRule(payment > 0, 'Hiện không có khoản nợ có thể thanh toán.');
    ledger(game, -payment, 'Thanh toán công nợ', 'expense');
    game.debt -= payment;
  },
  product(game) {
    requireRule(!game.product || game.product.status === 'live', 'Sản phẩm đang được phát triển.');
    const level = (game.product?.level ?? 0) + 1;
    requireRule(level <= 3, 'Sản phẩm đã ở cấp cao nhất.');
    requireRule(
      game.model === 'product' || game.reputation >= 19,
      'Công ty dịch vụ cần 19 điểm danh tiếng để phát triển sản phẩm.',
    );
    const cost = (game.model === 'product' ? 16_000 : 25_000) * level;
    requireRule(game.cash - game.debt >= cost, 'Tiền khả dụng chưa đủ để đầu tư sản phẩm.');
    ledger(game, -cost, 'Đầu tư phát triển sản phẩm', 'expense');
    game.product = {
      title: companyFocus(game.sector, game.specialty).product,
      skill: companyFocus(game.sector, game.specialty).skill,
      progress: 0,
      work: 42 + 20 * (level - 1),
      level,
      status: 'development',
      liveLevel: game.product?.level ?? 0,
      launchDay: game.product?.launchDay ?? null,
    };
    if (!game.ceo.assignment) game.ceo.assignment = 'product';
    log(game, `Đã bắt đầu phát triển ${game.product.title}.`);
  },
};

export function applyAction(game, { type, ...args }) {
  requireRule(Object.hasOwn(actions, type), 'Hành động không tồn tại.');
  actions[type](game, args);
  game.revision++;
  return game;
}

export function viewGame(game) {
  const projected = new Map(Object.entries(game.wagesAccrued));
  const remaining = 7 - ((game.day - 1) % 7);
  for (const { id, salary } of game.staff) {
    projected.set(id, { salary, days: remaining + (projected.get(id)?.days ?? 0) });
  }
  const nextWages = [...projected.values()].reduce(
    (sum, { salary, days }) => sum + Math.round((salary * days) / 7),
    0,
  );
  return {
    ...game,
    market: getMarket(game).map((offer) => offerForecast(game, offer)),
    weekly: weeklyCost(game),
    nextWages,
  };
}
