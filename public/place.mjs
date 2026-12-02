import { CITY, OFFICES, PARTNERS, companyFocus } from './catalog.mjs';
import { button, esc, icon, money, num, progress, shortMoney } from './ui.mjs';

const stat = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
const stats = (...rows) => `<dl class="quick-stats">${rows.join('')}</dl>`;
const actions = (...buttons) => `<div class="context-actions">${buttons.join('')}</div>`;
const job = (title, symbol = 'briefcase') =>
  `<div class="context-job">${icon(symbol)}<b>${esc(title)}</b></div>`;

export function placePanel(key, game) {
  if (key === 'home') {
    const office = OFFICES[game.office];
    const operating = game.ledger
      .filter(({ kind, day }) => kind !== 'capital' && day >= game.day - 6)
      .reduce((balance, { value }) => balance + value, 0);
    const focus = companyFocus(game.sector, game.specialty);
    return {
      title: game.name,
      context: `${game.domain ?? office.area} · Cấp ${game.office + 1}`,
      body:
        job(focus.name, 'building') +
        stats(
          stat('Ngân quỹ', money(game.cash)),
          stat('Đội ngũ', game.staff.length + 1),
          stat('Thu chi 7 ngày', shortMoney(operating)),
          stat('Danh tiếng', game.reputation),
        ) +
        actions(
          `<button class="button primary" type="button" data-view="office">${icon('building')}Vào văn phòng</button>`,
        ),
    };
  }
  if (key.startsWith('partner-')) {
    const id = key.slice(8);
    const partner = PARTNERS[id];
    if (!partner) return null;
    const active = game.projects.find((item) => item.partner === id && item.status === 'active');
    const offer = game.market.find((item) => item.partner === id && !item.locked);
    let body;
    if (offer) {
      const forecast = offer.forecast === null ? 'Chưa có người rảnh' : `Khoảng ${offer.forecast} ngày`;
      body =
        job(offer.title) +
        stats(
          stat('Giá trị', money(offer.reward)),
          stat('Tạm ứng', money(offer.deposit)),
          stat('Hạn', `${offer.days} ngày`),
          stat('Khối lượng', `${num(offer.work)} điểm`),
        ) +
        `<p class="context-note">${forecast}${offer.forecast === null ? '' : ' nếu giao cho đội đang rảnh.'}</p>` +
        actions(button('Nhận hợp đồng', { action: 'accept', variant: 'primary', data: { id: offer.id } }));
    } else if (active) {
      body =
        job(active.title) +
        progress(active.progress, active.work) +
        stats(
          stat('Tiến độ', `${num(active.progress)} / ${num(active.work)} điểm`),
          stat('Hạn giao', `Ngày ${active.deadline}`),
        ) +
        actions(button('Phân công', { panel: 'team', icon: 'users', variant: 'primary' }));
    } else {
      body =
        `<p class="context-note">${partner.detail}</p>` +
        stats(stat('Quan hệ', game.partnerTrust[id] ?? 0)) +
        `<p class="context-note">${game.reputation < partner.reputation ? `Cần ${partner.reputation} danh tiếng để hợp tác.` : 'Đối tác đang chuẩn bị hồ sơ mới.'}</p>`;
    }
    return { title: partner.name, context: partner.tier, body };
  }
  const id = Number(key.slice(9));
  const district = CITY[id];
  if (!district) return null;
  const unlocked = game.reputation >= district.unlock;
  return {
    title: district.name,
    context: unlocked ? 'Đã mở khóa' : `Cần ${district.unlock} danh tiếng`,
    body:
      `<p class="context-note">${district.description}</p>${job(district.perk, district.icon)}` +
      actions(
        `<button type="button" class="button secondary" data-panel="district" data-index="${id}">${icon('map')}Chi tiết khu vực</button>`,
      ),
  };
}
