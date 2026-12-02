import { CITY, OFFICES } from './catalog.mjs';
import { deskPanel, vacantDesk } from './context.mjs';
import { createDocuments } from './documents.mjs';
import { createFounding } from './founding.mjs';
import { getPanel } from './panels.mjs';
import { placePanel } from './place.mjs';
import { createScene } from './scene.mjs';
import { esc, icon, money, pad } from './ui.mjs';

const $ = (selector) => document.querySelector(selector);
const root = $('.game');
const markerLayer = $('#scene-markers');
const inspector = $('#inspector');
const content = $('#inspector-content');
const founderScreen = $('#founder-screen');
const compactPanels = new Set(['place', 'worker', 'assign', 'vacant', 'account']);
let game, room, saveCode, scope;
let revision = 0,
  mode = 'boot',
  view = 'office',
  district = 0,
  pane = null;
let busy = false,
  requestEpoch = 0,
  timer,
  speed = 0,
  toastTimer,
  focusReturn;
const scene = createScene($('#scene'), onEntity, positionMarkers);
const documentViewer = $('#document-viewer');
const documents = createDocuments(documentViewer, {
  getGame: () => game,
  commit: (fields) => post('action', fields),
  pause: () => setSpeed(0),
});

for (const element of document.querySelectorAll('[data-icon]'))
  element.innerHTML = icon(element.dataset.icon);

const founding = createFounding(founderScreen, {
  submit: async (fields) => {
    const error = await post('company', fields);
    if (!error) {
      enterOffice();
      if (fields.launchMode === 'team') openPanel('coop');
    }
    return error;
  },
  cancel: () => {
    if (hasSave()) enterOffice();
  },
  changeName: (previewName) => scene.update(null, 'office', { mode: 'founding', previewName }),
  restore: showRestore,
});

function hasSave() {
  return Boolean(game && (!game.demo || game.revision > 0));
}

function setMode(next) {
  mode = next;
  root.dataset.mode = next;
  root.dataset.view = next === 'play' ? view : 'office';
  $('#boot').hidden = next !== 'boot';
  $('#play').hidden = next !== 'play';
  founderScreen.hidden = next !== 'founding';
}

function enterOffice() {
  view = 'office';
  district = game.office;
  pane = { name: 'worker', id: 'ceo' };
  setMode('play');
  render();
}

function begin() {
  if (game?.roomCode) {
    toast('Rời phòng co-op trước khi lập công ty mới.', true);
    return;
  }
  setSpeed(0);
  setMode('founding');
  founding.open(hasSave());
  scene.update(null, 'office', { mode: 'founding' });
}

function onEntity(kind, id) {
  if (mode !== 'play') return;
  if (kind === 'building') openPanel('place', id, false);
  else if (kind === 'worker') openPanel('worker', id, false);
  else if (kind === 'vacant') openPanel('vacant', id, false);
}

function positionMarkers(points) {
  const width = root.clientWidth;
  const height = root.clientHeight;
  const right = pane && width > 570 ? inspector.offsetWidth + 22 : 12;
  const visible = points.filter(
    ({ left, top, type }) =>
      left >= 62 &&
      left <= width - Math.max(62, right + 52) &&
      top >= 87 &&
      top <= height - (width <= 570 ? 95 : 58) &&
      (type !== 'district' || view === 'city'),
  );
  const keys = new Set(visible.map(({ key }) => key));
  for (const element of [...markerLayer.children]) if (!keys.has(element.dataset.marker)) element.remove();
  const known = new Map([...markerLayer.children].map((element) => [element.dataset.marker, element]));
  for (const { key, id, action, label, left, top, type, selected } of visible) {
    let element = known.get(key);
    if (!element) {
      element = document.createElement('button');
      element.type = 'button';
      element.dataset.marker = key;
      element.className = `map-label ${type}`;
      markerLayer.append(element);
    }
    if (element.dataset.label !== label) {
      element.dataset.label = label;
      element.innerHTML = `${icon(type === 'district' ? 'pin' : type === 'worker' ? 'person' : type === 'recruit' ? 'plus' : 'building')}<b>${esc(label)}</b>`;
    }
    element.dataset.entity = action;
    element.dataset.index = id ?? '';
    element.style.setProperty('--marker-x', `${Math.round(left)}px`);
    element.style.setProperty('--marker-y', `${Math.round(top)}px`);
    element.classList.toggle('place-selected', selected);
    element.setAttribute('aria-pressed', String(Boolean(selected)));
  }
}

function panelModel() {
  if (!pane) return null;
  if (pane.name === 'place') return placePanel(pane.id, game);
  if (pane.name === 'worker' || pane.name === 'assign') return deskPanel(pane.name, game, pane.id);
  if (pane.name === 'vacant') return vacantDesk(game);
  if (pane.name === 'account') return savePanel();
  return getPanel(pane.name, game, room, pane.id);
}

function renderPanel() {
  const panel = panelModel();
  inspector.hidden = !panel;
  if (!panel) return;
  inspector.dataset.size = compactPanels.has(pane.name) ? 'context' : 'tool';
  $('#inspector-title').textContent = panel.title;
  $('#inspector-context').textContent = panel.context ?? '';
  $('#inspector-context').hidden = !panel.context;
  const scroll = content.scrollTop;
  const active = document.activeElement;
  const activeData = active && content.contains(active) ? JSON.stringify({ ...active.dataset }) : null;
  content.innerHTML = panel.body;
  content.scrollTop = scroll;
  if (activeData && activeData !== '{}') {
    [...content.querySelectorAll('button, select')]
      .find((element) => !element.disabled && JSON.stringify({ ...element.dataset }) === activeData)
      ?.focus({ preventScroll: true });
  }
}

function drawScene() {
  const selectedWorker = ['worker', 'assign'].includes(pane?.name) ? pane.id : null;
  const selectedPlace = pane?.name === 'place' ? pane.id : null;
  scene.update(game, view, {
    mode: 'play',
    selectedWorker,
    selectedPlace,
    district,
    panelOpen: Boolean(pane),
  });
}

function render() {
  if (mode !== 'play' || !game) return;
  root.dataset.view = view;
  $('#company-name').textContent = game.name;
  $('#cash').textContent = money(game.cash);
  $('#day').textContent = `Ngày ${pad(game.day)}`;
  $('#district-menu').hidden = view !== 'city';
  $('#camera-tools').hidden = view !== 'city';
  $('#district-name').textContent = CITY[district].name;
  $('#districts').innerHTML = CITY.map(
    (place, index) =>
      `<button type="button" data-city-district="${index}" aria-current="${String(index === district)}">${icon(place.icon)}${place.name}${game.reputation < place.unlock ? '<small>' + place.unlock + '</small>' : ''}</button>`,
  ).join('');
  const offerCount = game.market.filter(({ locked }) => !locked).length;
  $('#offer-count').hidden = !offerCount;
  $('#offer-count').textContent = String(offerCount);
  for (const control of document.querySelectorAll('.game-dock button')) {
    const active = control.dataset.panel
      ? control.dataset.panel === pane?.name
      : control.dataset.view === view && !['contracts', 'team'].includes(pane?.name);
    control.classList.toggle('active', active);
    control.setAttribute('aria-pressed', String(active));
  }
  $('#scene').setAttribute(
    'aria-label',
    view === 'office' ? 'Văn phòng isometric' : 'Bản đồ thành phố. Kéo để di chuyển.',
  );
  renderPanel();
  drawScene();
}

function openPanel(name, id = null, moveFocus = true) {
  if (!game || mode !== 'play') return;
  if (!pane) focusReturn = document.activeElement;
  if (pane?.name === 'account' && name !== 'account') saveCode = null;
  pane = { name, id };
  setSpeed(0);
  render();
  content.scrollTop = 0;
  if (moveFocus && !inspector.hidden) $('#inspector-title').focus({ preventScroll: true });
}

function closePanel() {
  if (pane?.name === 'account') saveCode = null;
  pane = null;
  render();
  if (focusReturn?.isConnected && !focusReturn.closest('details') && !focusReturn.closest('[hidden]'))
    focusReturn.focus({ preventScroll: true });
  focusReturn = null;
}

function switchView(next) {
  if (next !== view) {
    if (pane?.name === 'account') saveCode = null;
    view = next;
    if (next === 'city') district = game.office;
    pane = null;
    scene.zoom(0);
  } else if (next === 'office' && !pane) pane = { name: 'worker', id: 'ceo' };
  render();
}

function switchDistrict(id) {
  district = id;
  if (pane?.name === 'place') pane = null;
  scene.zoom(0);
  render();
}

function saved(text, error = false) {
  $('#saved').textContent = text;
  $('#save-state').classList.toggle('error', error);
}

function toast(message, error = false) {
  const item = $('#toast');
  item.innerHTML = `${icon(error ? 'warning' : 'circle-check')}<span>${esc(message)}</span>`;
  item.classList.toggle('error', error);
  item.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    item.hidden = true;
  }, 3800);
}

function applyState(data) {
  const switched = scope && data.scope !== scope;
  scope = data.scope;
  game = data.game;
  room = data.room;
  revision = data.revision;
  if (mode === 'boot') {
    if (hasSave()) enterOffice();
    else begin();
  } else if (switched && mode === 'play') {
    setSpeed(0);
    saveCode = null;
    if (hasSave()) enterOffice();
    else begin();
  } else render();
  saved('Đã lưu');
}

async function readState() {
  if (busy || mode === 'founding') return;
  const epoch = requestEpoch;
  try {
    const response = await fetch('/api/state');
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (busy || epoch !== requestEpoch || (data.scope === scope && data.revision < revision)) return;
    const changed =
      mode === 'boot' ||
      data.scope !== scope ||
      data.revision !== revision ||
      Boolean(data.game) !== Boolean(game);
    if (changed) applyState(data);
    else if (pane?.name === 'coop' && JSON.stringify(room) !== JSON.stringify(data.room)) {
      room = data.room;
      renderPanel();
    } else room = data.room;
    saved('Đã lưu');
  } catch {
    if (epoch !== requestEpoch) return;
    if (mode === 'boot') {
      $('#boot-message').textContent = 'Chưa kết nối được máy chủ.';
      $('[data-retry]').hidden = false;
    }
    setSpeed(0);
    saved('Mất kết nối', true);
  }
}

async function post(route, fields) {
  if (busy) return 'Đang lưu thao tác trước.';
  busy = true;
  requestEpoch++;
  saved('Đang lưu…');
  try {
    const response = await fetch(`/api/${route}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...fields, revision, scope }),
    });
    const data = await response.json();
    if (response.status === 409) {
      applyState(data);
      return 'Tiến độ đã đổi ở cửa sổ khác. Hãy thử lại.';
    }
    if (!response.ok) {
      saved('Đã lưu');
      return data.error ?? 'Thao tác thất bại.';
    }
    if (data.code) saveCode = data.code;
    applyState(data);
    return null;
  } catch {
    saved('Mất kết nối', true);
    setSpeed(0);
    return 'Mất kết nối. Kiểm tra máy chủ rồi thử lại.';
  } finally {
    busy = false;
  }
}

async function submitAction(route, fields, silent = false) {
  if (busy) return;
  const activePane = pane;
  const previousEvent = game.log[0]?.id;
  const error = await post(route, fields);
  if (error) {
    if (silent) setSpeed(0);
    toast(error, true);
    return;
  }
  if (route === 'action' && fields.type === 'assign' && pane === activePane && pane?.name === 'assign') {
    openPanel('worker', fields.workerId);
  }
  const latest = game.log[0];
  if (latest?.id !== previousEvent) toast(latest.text, latest.kind === 'warning');
  else if (!silent && fields.type !== 'advance')
    toast(fields.type === 'assign' ? 'Đã giao việc.' : 'Đã lưu thay đổi.');
}

function setSpeed(next) {
  speed = next;
  clearInterval(timer);
  for (const control of document.querySelectorAll('[data-speed]')) {
    control.classList.toggle('active', Number(control.dataset.speed) === speed);
    control.setAttribute('aria-pressed', String(Number(control.dataset.speed) === speed));
  }
  if (speed)
    timer = setInterval(
      () => {
        if (!document.hidden && mode === 'play') submitAction('action', { type: 'advance' }, true);
      },
      speed === 1 ? 6000 : 2500,
    );
}

function savePanel() {
  const body = `<p class="context-note">Mã lưu cho phép mở cùng công ty trên thiết bị khác kết nối vào máy chủ này. Giữ mã ở nơi riêng tư.</p>
    ${saveCode ? `<code class="account-code">${esc(saveCode)}</code><p class="context-note">Mã mới thay thế mã trước. Các thiết bị đã kết nối vẫn dùng được bản lưu.</p>` : ''}
    <div class="context-actions">
      <button type="button" class="button primary" ${saveCode ? 'data-save-copy' : 'data-save-issue'}>${saveCode ? 'Sao chép mã' : 'Tạo mã lưu'}</button>
      <button type="button" class="button secondary" data-save-restore>Mở bản lưu khác</button>
    </div>`;
  return { title: 'Lưu liên thiết bị', context: game.name, body };
}

function showRestore() {
  setSpeed(0);
  saveCode = null;
  setMode('founding');
  founderScreen.innerHTML = `<form class="founder-sheet" data-form="restore">
    <div class="founder-body"><h1 tabindex="-1">Mở bản lưu</h1>
      <p class="context-note">Nhập mã từ menu Lưu liên thiết bị trên thiết bị đang chơi.</p>
      <label>Mã lưu<input name="code" spellcheck="false" autocomplete="off" required maxlength="55"></label>
      ${hasSave() ? '<label class="replace-save"><input type="checkbox" name="switch" required>Chuyển cửa sổ này sang bản lưu đã chọn</label>' : ''}
      <p class="form-error" data-restore-error role="alert" hidden></p>
    </div>
    <div class="founder-controls"><button type="submit" class="button primary">Mở công ty</button>
      <button type="button" class="button subtle founder-back" data-restore-back>Quay lại</button></div>
  </form>`;
  founderScreen.querySelector('h1').focus({ preventScroll: true });
  scene.update(null, 'office', { mode: 'founding' });
}

async function refreshSaveCode() {
  const error = await post('save', { type: 'issue' });
  if (error) toast(error, true);
}

function closePopovers(target) {
  for (const item of document.querySelectorAll('.game-popover[open]')) {
    if (!item.contains(target) || target.closest('button')) item.open = false;
  }
}

document.addEventListener('click', async (event) => {
  closePopovers(event.target);
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const data = button.dataset;
  if ('retry' in data) return readState();
  if ('restoreBack' in data) return hasSave() ? enterOffice() : begin();
  if (mode !== 'play') return;
  if (data.cv) return documents.cv(data.cv, button);
  if (data.contact) return documents.contact(data.contact, button);
  if (data.sign) return documents.sign(data.sign, button);
  if (data.entity) return onEntity(data.entity, data.index);
  if (data.view) return switchView(data.view);
  if (data.panel) return openPanel(data.panel, data.index);
  if ('begin' in data) return begin();
  if ('close' in data) return closePanel();
  if ('zoom' in data) return scene.zoom(Number(data.zoom));
  if ('cityDistrict' in data) return switchDistrict(Number(data.cityDistrict));
  if ('speed' in data) return setSpeed(Number(data.speed));
  if ('saveIssue' in data) return refreshSaveCode();
  if ('saveRestore' in data) return showRestore();
  if ('saveCopy' in data || 'copy' in data) {
    const value = 'saveCopy' in data ? saveCode : room?.code;
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      toast('Đã sao chép mã.');
    } catch {
      toast('Hãy chọn mã và sao chép thủ công.', true);
    }
    return;
  }
  if ('fullscreen' in data) {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      toast('Cửa sổ này chưa hỗ trợ toàn màn hình.', true);
    }
    return;
  }
  const fields = JSON.parse(data.args ?? '{}');
  if (data.action) return submitAction('action', { type: data.action, ...fields });
  if (data.room) {
    if (fields.confirmLeave && !confirm('Rời phòng sẽ rút phần công đã góp. Bạn có muốn rời?')) return;
    if (fields.confirmRemove && !confirm('Mời thành viên này rời phòng và rút phần công của họ?')) return;
    return submitAction('room', { type: data.room, ...fields });
  }
});

document.addEventListener('submit', async (event) => {
  const form = event.target;
  if (!form.matches('[data-form]')) return;
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(form));
  if (form.dataset.form === 'restore') {
    if (busy) return;
    const error = await post('save', { type: 'restore', code: fields.code, switch: fields.switch === 'on' });
    if (!error) enterOffice();
    else {
      const message = form.querySelector('[data-restore-error]');
      message.textContent = error;
      message.hidden = false;
    }
  } else if (form.dataset.form === 'post-job') {
    if (busy) return;
    const submit = form.querySelector('button[type=submit]');
    submit.disabled = true;
    const error = await post('action', { type: 'postJob', ...fields, salary: Number(fields.salary) });
    submit.disabled = false;
    if (error && form.isConnected) {
      const message = form.querySelector('[data-form-error]');
      message.textContent = error;
      message.hidden = false;
    } else if (!error) toast(game.log[0].text);
  } else if (form.dataset.form === 'room') {
    await submitAction('room', { type: 'join', code: fields.code });
  } else if (form.dataset.form === 'room-create') {
    await submitAction('room', { type: 'create', project: fields.project });
  } else if (form.dataset.form === 'policy') {
    await submitAction('action', {
      type: 'policy',
      overtime: Number(fields.overtime),
      paid: fields.paid === 'on',
      hrAuto: fields.hrAuto === 'on',
      leadAuto: fields.leadAuto === 'on',
    });
  }
});
document.addEventListener('change', ({ target }) => {
  if (target.matches('select[data-worker]'))
    submitAction('action', {
      type: 'assign',
      workerId: target.dataset.worker,
      targetId: target.value || null,
    });
});
document.addEventListener('keydown', (event) => {
  if (documentViewer.open) return;
  if (event.key === 'Escape') {
    const popover = document.querySelector('.game-popover[open]');
    if (popover) {
      popover.open = false;
      popover.querySelector('summary').focus();
    } else if (mode === 'founding' && hasSave() && !busy) enterOffice();
    else if (mode === 'play' && pane) closePanel();
    return;
  }
  if (
    mode !== 'play' ||
    event.repeat ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.target.closest('input,select,textarea,[contenteditable="true"]')
  )
    return;
  if (event.key === '1') switchView('office');
  else if (event.key === '2') openPanel('contracts');
  else if (event.key === '3') openPanel('team');
  else if (event.key.toLowerCase() === 'm') switchView('city');
});
addEventListener('offline', () => {
  setSpeed(0);
  saved('Mất kết nối', true);
});
addEventListener('online', readState);
setSpeed(0);
scene.update(null, 'office', { mode: 'founding' });
readState();
setInterval(() => {
  if (!document.hidden) readState();
}, 3800);
