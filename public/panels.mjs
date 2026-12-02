import {
  CANDIDATES,
  COOP_PROJECTS,
  CITY,
  EQUIPMENT,
  OFFICES,
  PARTNERS,
  ROLES,
  SKILLS,
  companyFocus,
} from './catalog.mjs';
import { offerControl } from './documents.mjs';
import { portrait } from './profiles.mjs';
import { avatar, button, esc, eventsMarkup, icon, ik, label, money, num, pad, progress } from './ui.mjs';

const partnerMark = (partner) =>
  `<span class="avatar partner-mark" style="--avatar-tint:${partner.color}">${partner.initials}</span>`;
const section = (title, body, control = '') =>
  `<section class="dialog-section"><div class="section-title"><h3>${title}</h3>${control}</div>${body}</section>`;
const empty = (body) => `<div class="empty-state">${body}</div>`;
const sub = (body) => `<p class="panel-copy">${body}</p>`;

function contracts(game, partner) {
  const belongs = (item) => !partner || item.partner === partner;
  const projects = game.projects.filter((item) => belongs(item) && item.status === 'active');
  const past = game.projects
    .filter(belongs)
    .filter(({ status }) => status !== 'active')
    .slice(-5)
    .reverse();
  const rows = game.market
    .filter(belongs)
    .sort((a, b) => Number(a.locked) - Number(b.locked))
    .map((offer) => {
      const partner = PARTNERS[offer.partner];
      return `<article class="offer-row ${offer.locked ? 'locked' : ''}">${partnerMark(partner)}<div class="row-content"><h4>${esc(offer.title)}</h4><p>${partner.name} · ${offer.source}</p><div class="tag-row">${label(`${offer.days} ngày`)}${label(`${num(offer.work)} điểm việc`)}${offer.locked ? label(`Cần ${offer.minimum} danh tiếng`) : ''}</div></div><div class="row-actions"><strong>${money(offer.reward)}</strong>${offerControl(offer)}</div></article>`;
    })
    .join('');
  const active = projects
    .map(
      (project) =>
        `<article class="project-row"><div><strong>${esc(project.title)}</strong><small>${PARTNERS[project.partner].name} · Hạn ngày ${pad(project.deadline)}</small></div><div><strong>${num(project.progress)} / ${num(project.work)}</strong>${progress(project.progress, project.work)}</div></article>`,
    )
    .join('');
  return `${section('Dự án đang làm', active || empty('Hãy ký hợp đồng bên dưới để bắt đầu.'), button('Phân công', { panel: 'team', icon: 'users' }))}
  ${section(partner ? PARTNERS[partner].name : 'Chợ hợp đồng', rows || empty('Chưa có hồ sơ hợp đồng mới.'), partner ? button('Tất cả hợp đồng', { panel: 'contracts' }) : button('Tìm mối quan hệ', { action: 'network', icon: 'network', disabled: game.lastNetwork === game.day || game.founderHours > 6 }))}
  ${past.length ? section('Đã xử lý', past.map((project) => `<article class="project-row"><div><strong>${esc(project.title)}</strong><small>Ngày ${pad(project.closedDay)}</small></div>${label(project.status === 'delivered' ? 'Đã bàn giao' : 'Đã hủy', project.status === 'delivered' ? 'success' : 'danger')}</article>`).join('')) : ''}`;
}

function team(game) {
  const tasks = game.projects
    .filter(({ status }) => status === 'active')
    .map(({ id, title }) => ({ id, title }));
  if (game.product?.status === 'development') tasks.push({ id: 'product', title: game.product.title });
  const workers = [game.ceo, ...game.staff];
  return (
    section(
      `Nhân sự · ${workers.length}/${OFFICES[game.office].capacity} chỗ`,
      workers
        .map(
          (person) => `
    <article class="worker-row"><div class="person-line">${avatar(person.name, person.color)}<div class="row-content"><h4>${esc(person.name)}</h4><p>${person.id === 'ceo' ? 'CEO · Nhà sáng lập' : `${ROLES[person.role]} · ${person.trait} · ${money(person.salary)}/tuần`}</p></div>
    ${person.id === 'ceo' ? button('Nghỉ 4 giờ', { action: 'rest', icon: 'coffee', disabled: game.founderHours > 4 || game.ceo.energy >= 100 }) : label(`${person.hours} giờ tích lũy`)}</div>
    <div class="worker-data"><span>${ik('lightning')} ${person.energy}% năng lượng</span><span>${ik('star')} ${person.morale}% tinh thần</span><span>${ik('target')} ${SKILLS[companyFocus(game.sector, game.specialty).skill]} ${person.skills[companyFocus(game.sector, game.specialty).skill]}</span></div>
    <label class="assign">Phân công<select data-worker="${person.id}" aria-label="Phân công cho ${esc(person.name)}"><option value="">${person.id !== 'ceo' && game.policy.leadAuto ? 'Tự động hoặc nghỉ' : 'Không phân công'}</option>${tasks.map(({ id, title }) => `<option value="${id}" ${person.assignment === id ? 'selected' : ''}>${esc(title)}</option>`).join('')}</select></label></article>`,
        )
        .join(''),
      button('Tuyển dụng', { panel: 'recruit', icon: 'user-add', variant: 'primary' }),
    ) +
    section(
      'Vận hành',
      sub('Xem giờ làm, phụ cấp OT và thiết lập phỏng vấn hoặc phân công tự động.'),
      button('Chính sách', { panel: 'policy', icon: 'shield' }),
    )
  );
}

function recruit(game) {
  const active = game.jobPosts.filter(({ status }) => status === 'open');
  const inbox = [...game.applications].reverse().map((application) => {
    const person = CANDIDATES.find(({ id }) => id === application.id);
    const job = game.jobPosts.find(({ id }) => id === application.jobId);
    if (!person) return '';
    const state = { applied: 'Hồ sơ mới', interviewed: 'Đã phỏng vấn', hired: 'Đã tuyển' }[application.status];
    return `<button type="button" class="application-row" data-cv="${person.id}">
      ${portrait(person)}<span class="application-person"><b>${person.name}</b><small>${esc(job?.title ?? ROLES[person.role])}</small>
      <small>${state} · Ngày ${application.day}</small></span><span class="application-view">Xem CV ${icon('caret-right')}</span></button>`;
  }).join('');
  const form = `<form class="recruit-form" data-form="post-job">
    <label>Tên vị trí<input name="title" maxlength="55" minlength="2" placeholder="VD Lập trình viên frontend" required></label>
    <div><label>Nhóm vị trí<select name="role">${Object.entries(ROLES).map(([value, name]) =>
      `<option value="${value}" ${active.some((job) => job.role === value) ? 'disabled' : ''}>${name}</option>`).join('')}</select></label>
    <label>Ngân sách / tuần<select name="salary">${[5000, 6000, 7500, 9000, 11_000, 15_000].map((salary) =>
      `<option value="${salary}" ${salary === 9000 ? 'selected' : ''}>${money(salary)}</option>`).join('')}</select></label></div>
    <p class="form-error" data-form-error role="alert" hidden></p>
    <button type="submit" class="button primary" ${active.length >= Object.keys(ROLES).length || game.founderHours >= 8 ? 'disabled' : ''}>${icon('plus')}Đăng tin · 1 giờ</button>
  </form>`;
  const jobs = active.map((job) => `<article class="job-entry"><div><b>${esc(job.title)}</b><small>${ROLES[job.role]} · Tối đa ${money(job.salary)}/tuần</small></div>${label(`Đến ngày ${job.closes}`, 'success')}</article>`).join('');
  return section('Bảng tuyển dụng', form + jobs, label(`${active.length} tin đang mở`)) +
    section('Hộp thư ứng viên', inbox || empty(active.length ? 'Đang chờ ứng viên. Qua ngày để kiểm tra hồ sơ mới.' : 'Đăng tin để ứng viên gửi CV.'), label(`${game.applications.filter(({ status }) => status === 'applied').length} hồ sơ mới`));
}

function policy(game) {
  const { policy } = game;
  const option = (name, enabled, checked, text, detail) =>
    `<label class="switch-row"><span><b>${text}</b><small>${detail}</small></span><input class="switch" type="checkbox" name="${name}" ${enabled ? '' : 'disabled'} ${checked && enabled ? 'checked' : ''}></label>`;
  return `<form data-form="policy"><div class="form-grid policy-summary"><div class="summary"><small>Tuân thủ</small><strong>${game.compliance}%</strong></div><div class="summary"><small>OT đội ngũ tuần này</small><strong>${game.weekOvertime} giờ</strong></div></div>
  ${sub('Một ngày làm việc tiêu chuẩn là 8 giờ. Trong game, OT cần phụ cấp 150% và mỗi người có giới hạn 8 giờ OT mỗi tuần. Vi phạm làm giảm tinh thần và có thể bị phạt cuối tuần.')}
  <label class="assign policy-select">Giờ OT mỗi ngày<select name="overtime">${[0, 1, 2, 3, 4].map((hours) => `<option value="${hours}" ${policy.overtime === hours ? 'selected' : ''}>${hours ? `${hours} giờ/ngày` : 'Không tăng ca'}</option>`).join('')}</select></label>
  ${option('paid', true, policy.paid, 'Trả phụ cấp OT', 'Chi trả tự động cho mỗi giờ tăng ca của nhân viên.')}
  ${option(
    'hrAuto',
    game.staff.some(({ role }) => role === 'hr'),
    policy.hrAuto,
    'HR tự phỏng vấn',
    'HR phỏng vấn một người mỗi ngày. CEO duyệt tuyển.',
  )}
  ${option(
    'leadAuto',
    game.staff.some(({ role }) => role === 'lead'),
    policy.leadAuto,
    'Trưởng nhóm tự phân công',
    'Giao việc cho người rảnh theo hạn và kỹ năng.',
  )}
  <p class="form-error" data-form-error hidden></p><div class="form-actions"><button type="submit" class="button primary">${icon('check')}Lưu chính sách</button></div></form>`;
}

function finance(game) {
  const income = game.ledger
    .filter(({ kind }) => kind === 'income')
    .reduce((sum, { value }) => sum + value, 0);
  const rows = game.ledger
    .map(
      ({ description, value, day, kind }) =>
        `<article class="project-row"><div><strong>${esc(description)}</strong><small>Ngày ${pad(day)} · ${kind === 'capital' ? 'Vốn' : value >= 0 ? 'Thu' : 'Chi'}</small></div><strong class="${value >= 0 ? 'income' : 'expense'}">${value >= 0 ? '+' : '−'}${money(Math.abs(value))}</strong></article>`,
    )
    .join('');
  return `<div class="form-grid three"><div class="summary"><small>Tiền mặt</small><strong>${money(game.cash)}</strong></div><div class="summary"><small>Thu từ hoạt động gần đây</small><strong>${money(income)}</strong></div><div class="summary"><small>Chi phí tuần</small><strong>${money(game.weekly)}</strong></div></div>
    ${section('Kỳ thanh toán kế tiếp', sub(`Cuối ngày ${Math.ceil(game.day / 7) * 7} dự kiến trả ${money(OFFICES[game.office].rent)} tiền thuê và ${money(game.nextWages)} tiền lương. Lương được tính theo số ngày làm việc trong tuần.${game.debt ? ` Công nợ hiện tại ${money(game.debt)}.` : ''}`), game.debt ? button('Thanh toán nợ', { action: 'repay', disabled: game.cash <= 0 }) : '')}
    ${section('Sổ giao dịch', rows)}`;
}

function upgrades(game) {
  const current = OFFICES[game.office];
  const next = OFFICES[game.office + 1];
  const hardware = EQUIPMENT[game.equipment];
  const nextHardware = EQUIPMENT[game.equipment + 1];
  return (
    section(
      'Thiết bị',
      `<div class="upgrade-row">${ik('lightning', 'quick-icon rep')}<div><strong>${hardware.name}</strong><p>Hiệu suất ${Math.round(hardware.multiplier * 100)}% · Cấp ${game.equipment + 1}</p></div></div>${nextHardware ? `<div class="upgrade-row next"><div><strong>${nextHardware.name}</strong><p>Hiệu suất ${Math.round(nextHardware.multiplier * 100)}%</p></div>${button(`Nâng cấp · ${money(nextHardware.cost)}`, { action: 'upgrade', disabled: game.cash - game.debt < nextHardware.cost })}</div>` : ''}`,
    ) +
    section(
      'Văn phòng',
      `<div class="upgrade-row">${ik('building', 'quick-icon people')}<div><strong>${current.name}</strong><p>${current.area} · ${current.capacity} chỗ · ${money(current.rent)}/tuần</p></div></div>
    ${next ? `<div class="upgrade-row next"><div><strong>${next.name}</strong><p>${next.capacity} chỗ · ${money(next.rent)}/tuần · Cần ${next.reputation} danh tiếng</p></div>${button(`Chuyển · ${money(next.cost)}`, { action: 'move', disabled: game.reputation < next.reputation || game.cash - game.debt < next.cost })}</div>` : ''}`,
    ) +
    section(
      'Sản phẩm',
      sub('Tạo thêm nguồn doanh thu hàng ngày từ sản phẩm của công ty.'),
      button('Xưởng sản phẩm', { panel: 'product', icon: 'box' }),
    )
  );
}

function product(game) {
  const { product: item } = game;
  const nextLevel = (item?.level || 0) + 1;
  const cost = (game.model === 'product' ? 16000 : 25000) * nextLevel;
  const on = item?.status === 'development';
  return (
    section(
      companyFocus(game.sector, game.specialty).product,
      item
        ? on
          ? sub(
              `Đang phát triển bản ${item.level}. Phân công người làm để hoàn thành ${num(item.work)} điểm việc.`,
            ) + progress(item.progress, item.work)
          : sub(`Phiên bản ${item.level} đã ra mắt. Doanh thu về tài khoản vào cuối mỗi ngày.`)
        : sub('Đầu tư làm phiên bản đầu tiên, phân công nhân sự và đưa sản phẩm ra thị trường.'),
      on
        ? button('Phân công', { panel: 'team', icon: 'users' })
        : nextLevel <= 3
          ? button(`Phát triển · ${money(cost)}`, {
              action: 'product',
              icon: 'box',
              variant: 'primary',
              disabled: game.cash - game.debt < cost || (game.model !== 'product' && game.reputation < 19),
            })
          : label('Cấp cao nhất'),
    ) +
    (game.model !== 'product' && game.reputation < 19
      ? sub('Mô hình dịch vụ mở xưởng sản phẩm khi đạt 19 điểm danh tiếng.')
      : '')
  );
}

function district(game, index) {
  const item = CITY[index] ?? CITY[0];
  const canAccess = game.reputation >= item.unlock;
  const neighborhood = (
    index === 0
      ? ['paper', 'bloom']
      : index === 1
        ? ['bridge', 'forge']
        : index === 2
          ? ['aurora', 'skyline']
          : []
  )
    .map((id) => {
      const partner = PARTNERS[id];
      return `<article class="offer-row">${partnerMark(partner)}<div class="row-content"><h4>${partner.name}</h4><p>${partner.detail}</p><div class="tag-row">${label(partner.tier)}${label(`${game.partnerTrust[id] ?? 0} điểm quan hệ`)}</div></div></article>`;
    })
    .join('');
  const nav = `<div class="district-nav">${CITY.map((place, i) => `<button type="button" class="button ${index === i ? 'primary' : 'secondary'}" data-panel="district" data-index="${i}">${icon(place.icon)}${place.name}</button>`).join('')}</div>`;
  return (
    nav +
    section(
      item.name,
      sub(item.description) + sub(item.perk),
      label(canAccess ? 'Đã mở' : `Cần ${item.unlock} danh tiếng`, canAccess ? 'success' : ''),
    ) +
    (neighborhood
      ? section('Đối tác', neighborhood, button('Xem hợp đồng', { panel: 'contracts', icon: 'briefcase' }))
      : '') +
    section('Liên minh startup', sub('Góp giờ làm cùng công ty khác để hoàn thành dự án chung.'),
      button('Vào Co-op', { panel: 'coop', icon: 'network' }),
    )
  );
}

function coop(game, room) {
  if (room) {
    const mine = room.members.find((person) => person.you);
    if (!mine) return empty('Phiên này đã rời phòng. Đợi tiến độ được tải lại.');
    const finished = room.progress >= room.work;
    const players = room.members
      .map(
        (person) => `<article class="project-row"><div><strong>${esc(person.name)}</strong>
      <small>${person.you ? 'Bạn · ' : ''}${person.host ? 'Chủ phòng' : 'Thành viên'}</small></div>
      <div>${label(`${person.contribution} điểm`)}${
        mine.host && !person.you && !finished
          ? button('Mời ra', {
              room: 'remove',
              data: { slot: person.slot, confirmRemove: true },
              variant: 'subtle',
            })
          : ''
      }</div></article>`,
      )
      .join('');
    const joinControl =
      mine.host && !finished
        ? button(room.open ? 'Khóa phòng' : 'Mở phòng', {
            room: 'setJoining',
            data: { open: !room.open },
            variant: 'subtle',
          })
        : '';
    const primary = finished
      ? button(mine.claimed ? 'Đã nhận thù lao' : 'Nhận thù lao', {
          room: 'claim',
          variant: 'primary',
          disabled: mine.claimed || !mine.contribution,
        })
      : button('Góp 4 giờ CEO', {
          room: 'contribute',
          variant: 'primary',
          disabled: room.members.length < 2 || mine.lastDay === game.day || game.founderHours > 4,
        });
    return `<div class="room-code"><div><small>Mã mời</small><strong>${room.code}</strong></div><button class="button secondary" type="button" data-copy>${icon('copy')}Sao chép</button></div>
      ${section(room.title, sub(`Thù lao ${money(room.reward)} · ${room.progress}/${room.work} điểm.`) + progress(room.progress, room.work))}
      ${section(`Công ty tham gia · ${room.members.length}/4`, players, joinControl)}
      <div class="cta-row">${primary}${button('Rời phòng', { room: 'leave', icon: 'sign-out', disabled: finished && mine.contribution > 0 && !mine.claimed, data: { confirmLeave: !finished && mine.contribution > 0 } })}</div>
      ${finished ? '' : sub(room.members.length < 2 ? 'Gửi mã mời cho công ty khác trên cùng máy chủ.' : room.open ? 'Mỗi công ty được góp một lần trong ngày.' : 'Phòng đã khóa, thành viên hiện tại vẫn có thể góp công.')}`;
  }
  const choices = Object.entries(COOP_PROJECTS)
    .map(([key, project]) => {
      const { unlock } = CITY[project.district];
      return `<option value="${key}" ${game.reputation < unlock ? 'disabled' : ''}>${project.title}${game.reputation < unlock ? ` · Cần ${unlock} danh tiếng` : ''}</option>`;
    })
    .join('');
  return (
    section(
      'Tạo phòng',
      `<form class="join-form" data-form="room-create"><label>Dự án<select name="project">${choices}</select></label><button class="button primary" type="submit">Tạo phòng</button></form>`,
    ) +
    section(
      'Tham gia bằng mã',
      `<form class="join-form" data-form="room"><label>Mã mời<input name="code" required minlength="8" maxlength="8" pattern="[A-Fa-f0-9]{8}" placeholder="VD 3A1CF680" autocomplete="off"></label><button class="button secondary" type="submit">Tham gia</button></form>`,
    )
  );
}

function guide() {
  return `<div class="guide-list">
    <article>${ik('briefcase', 'quick-icon money')}<div><h4>1. Kiếm hợp đồng</h4><p>Chọn cơ hội trong chợ, liên hệ đối tác rồi qua ngày để nhận phản hồi. Mở hợp đồng và ký khi hai bên đã sẵn sàng.</p></div></article>
    <article>${ik('sun', 'quick-icon rep')}<div><h4>2. Qua ngày mới để làm việc</h4><p>Trong Đội ngũ, chọn việc cho từng người. Mỗi lần qua ngày sẽ tính tiến độ, lương, năng lượng và tinh thần.</p></div></article>
    <article>${ik('users', 'quick-icon people')}<div><h4>3. Xây đội và nâng cấp</h4><p>Đăng tin, chờ hồ sơ, đọc CV rồi phỏng vấn. HR hỗ trợ phỏng vấn, trưởng nhóm hỗ trợ giao việc và máy tốt hơn tăng năng suất.</p></div></article>
    <article>${ik('city', 'quick-icon legal')}<div><h4>4. Ra thành phố</h4><p>Chơi co-op từ ngày đầu. Hoàn thành dự án đúng hạn để mở thêm đối tác, khu vực và dự án chung.</p></div></article>
  </div>`;
}

export function getPanel(name, game, room, index) {
  const names = {
    contracts: ['Hợp đồng', 'Công ty', () => contracts(game, Object.hasOwn(PARTNERS, index) ? index : null)],
    team: ['Đội ngũ', 'Công ty', () => team(game)],
    recruit: ['Tuyển dụng', 'Đội ngũ', () => recruit(game)],
    policy: ['Chính sách làm việc', 'Đội ngũ', () => policy(game)],
    finance: ['Tài chính', 'Công ty', () => finance(game)],
    upgrades: ['Nâng cấp công ty', 'Văn phòng', () => upgrades(game)],
    product: ['Xưởng sản phẩm', 'Công ty', () => product(game)],
    district: ['Khu vực thành phố', 'Thành phố', () => district(game, Number(index))],
    coop: ['Co-op', 'Dự án chung', () => coop(game, room)],
    log: ['Nhật ký công ty', 'Điều hành', () => eventsMarkup(game.log)],
    guide: ['Hướng dẫn chơi', 'Khởi Phố', guide],
  };
  const item = names[name];
  return item ? { title: item[0], context: item[1], body: item[2]() } : null;
}
