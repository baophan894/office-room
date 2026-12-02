import { CANDIDATES, OFFICES, ROLES } from './catalog.mjs';
import { avatar, button, esc, icon, money, progress } from './ui.mjs';

function taskOptions(game) {
  const projects = game.projects.filter(({ status }) => status === 'active');
  if (game.product?.status === 'development') return [...projects, { ...game.product, id: 'product' }];
  return projects;
}

const profile = (game, id) => [game.ceo, ...game.staff].find((worker) => worker.id === id);
const gauge = (name, value) =>
  `<div class="gauge"><div><span>${name}</span><strong>${value}%</strong></div>${progress(value, 100, name)}</div>`;

export function deskPanel(name, game, id) {
  const person = profile(game, id);
  if (!person) return null;
  const isCeo = id === 'ceo';
  const title = isCeo ? `${person.name} · CEO` : person.name;
  const job = taskOptions(game).find(({ id }) => id === person.assignment);
  const hours = Math.max(0, 8 - game.founderHours);
  if (name === 'assign') {
    const tasks = taskOptions(game);
    return {
      title: 'Giao việc',
      context: title,
      body: tasks.length
        ? `<div class="assignment-list">${tasks
            .map(
              (task) =>
                `<button type="button" class="button ${job?.id === task.id ? 'primary' : 'secondary'}" data-action="assign"
        data-args="${esc(JSON.stringify({ workerId: id, targetId: task.id }))}">${icon('briefcase')}<strong>${esc(task.title)}</strong>${job?.id === task.id ? icon('check') : ''}</button>`,
            )
            .join(
              '',
            )}${job ? button('Bỏ phân công', { action: 'assign', data: { workerId: id, targetId: null }, variant: 'subtle' }) : ''}</div>`
        : `<p class="context-note">Chưa có việc để giao. Nhận hợp đồng hoặc khởi động sản phẩm.</p><div class="context-actions">${button('Mở hợp đồng', { panel: 'contracts', icon: 'briefcase' })}</div>`,
    };
  }

  const talent = isCeo
    ? ''
    : ` · ${person.trait || CANDIDATES.find((candidate) => candidate.id === id)?.trait || ''}`;
  return {
    title,
    context: isCeo
      ? `Còn ${hours} giờ hôm nay`
      : `${ROLES[person.role]}${talent} · ${money(person.salary)}/tuần`,
    body: `<div class="person-line">${avatar(person.name, person.color)}<div class="context-job">${icon(job ? 'briefcase' : 'clock')}${esc(job?.title ?? 'Chưa được giao việc')}</div></div>
      ${gauge('Năng lượng', person.energy)}${!isCeo ? gauge('Tinh thần', person.morale) : ''}
      <div class="context-actions">
        <button type="button" class="button primary" data-panel="assign" data-index="${id}">Giao việc</button>
        ${button('Nghỉ 4 giờ', { action: 'rest', data: { workerId: id }, icon: 'coffee', disabled: (isCeo && hours < 4) || person.restDay === game.day || person.energy >= 100 })}
      </div>`,
  };
}

export function vacantDesk(game) {
  const empty = OFFICES[game.office].capacity - game.staff.length - 1;
  return {
    title: 'Bàn trống',
    context: 'Văn phòng',
    body: `<p class="context-note">Còn ${empty} chỗ trong văn phòng. Đăng tin tuyển và xem CV ở bảng tuyển dụng.</p>
      <div class="context-actions">${button('Mở tuyển dụng', { panel: 'recruit', icon: 'user-add', variant: 'primary' })}</div>`,
  };
}
