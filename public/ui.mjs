export const esc = (value = '') =>
  String(value).replace(
    /[&<>"']/g,
    (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character],
  );
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 });
export const num = (value) => number.format(value);
export const money = (value) =>
  Math.abs(value) >= 1000 ? `${num(value / 1000)} tr ₫` : `${num(value * 1000)} ₫`;
export const shortMoney = (value) => (value < 0 ? `−₫${num(-value / 1000)} tr` : `₫${num(value / 1000)} tr`);
export const pad = (value) => String(value).padStart(2, '0');
export const icon = (name) =>
  `<svg class="ui-icon" aria-hidden="true"><use href="/vendor/icons.svg#${name}"></use></svg>`;
export const ik = (name, cls = '') => `<span class="${cls}" aria-hidden="true">${icon(name)}</span>`;
export const label = (text, style = '') => `<span class="label ${style}">${text}</span>`;

export function button(text, options = {}) {
  const { action, panel, room, icon: symbol, variant = 'secondary', disabled, data } = options;
  return `<button type="button" class="button ${variant}" ${action ? `data-action="${action}"` : ''} ${panel ? `data-panel="${panel}"` : ''} ${room ? `data-room="${room}"` : ''} ${data ? `data-args="${esc(JSON.stringify(data))}"` : ''}${disabled ? ' disabled' : ''}>${symbol ? icon(symbol) : ''}${text}</button>`;
}

export function progress(value, max, description = 'Tiến độ') {
  return `<progress value="${value}" max="${max}" aria-label="${description}">${Math.round((value / max) * 100)}%</progress>`;
}
export function avatar(name, color = '#c0a7e7') {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toUpperCase();
  return `<span class="avatar" style="--avatar-tint:${color}">${esc(letters)}</span>`;
}

export function eventsMarkup(events) {
  const symbols = { milestone: 'flag', warning: 'warning', info: 'activity' };
  return events
    .map(
      ({ kind, text, day }) =>
        `<article class="event"><span class="event-icon ${kind}">${icon(symbols[kind] || 'activity')}</span><div><b>${esc(text)}</b><small>Ngày ${pad(day)}</small></div></article>`,
    )
    .join('');
}
