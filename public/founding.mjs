import { DOMAIN_SUFFIXES, MODELS, SECTORS, SPECIALTIES, domainLabel } from './catalog.mjs';
import { esc, icon, money } from './ui.mjs';

export function createFounding(screen, { submit, cancel, changeName, restore }) {
  let sector = 'tech';
  let form;
  let submitting = false;
  let editedDomain = false;

  function selectSector(next) {
    sector = next;
    for (const button of form.querySelectorAll('[data-sector]')) {
      button.setAttribute('aria-pressed', String(button.dataset.sector === sector));
    }
    form.elements.specialty.innerHTML = SPECIALTIES[sector]
      .map(({ id, name }) => `<option value="${id}">${name}</option>`)
      .join('');
  }

  function showCapital() {
    form.querySelector('[data-capital]').textContent = money(MODELS[form.elements.model.value].cash);
  }

  function render(hasCompany) {
    const sectors = Object.entries(SECTORS)
      .map(
        ([id, item]) =>
          `<button type="button" data-sector="${id}" aria-pressed="false">${icon(item.icon)}${item.name}</button>`,
      )
      .join('');
    const models = Object.entries(MODELS)
      .map(([id, item]) => `<option value="${id}">${item.name}</option>`)
      .join('');
    screen.innerHTML = `<form class="founder-sheet">
      <div class="founder-body">
        <h1 tabindex="-1">Lập công ty</h1>
        <div class="sector-list" role="group" aria-label="Lĩnh vực kinh doanh">${sectors}</div>
        <div class="founder-fields">
          <label>Ngách<select name="specialty"></select></label>
          <label>Mô hình<select name="model">${models}</select></label>
          <label>CEO<input name="founder" autocomplete="given-name" minlength="2" maxlength="25" placeholder="Tên của bạn" required></label>
          <label>Công ty<input name="name" autocomplete="organization" minlength="2" maxlength="28" placeholder="Xưởng Mây" required></label>
          <label>Tên miền<span class="domain-input">
            <input aria-label="Tên miền trong game" name="webName" autocomplete="off" spellcheck="false" maxlength="32" placeholder="xuong-may" required>
            <select name="suffix" aria-label="Đuôi tên miền">${DOMAIN_SUFFIXES.map((value) => `<option>${value}</option>`).join('')}</select>
          </span></label>
        </div>
        ${hasCompany ? '<label class="replace-save"><input type="checkbox" name="replace" required>Thay thế công ty đang chơi</label>' : ''}
        <p class="form-error" data-found-error role="alert" hidden></p>
      </div>
      <div class="founder-controls">
        <div class="founder-capital"><span>Vốn ban đầu</span><b data-capital></b></div>
        <button class="button primary" type="submit">Bắt đầu ngày 1</button>
        ${
          hasCompany
            ? '<button class="button subtle founder-back" type="button" data-found-back><kbd>Esc</kbd> Quay lại</button>'
            : '<button class="button subtle founder-back" type="button" data-found-restore>Mở bản lưu có sẵn</button>'
        }
      </div>
    </form>`;
    form = screen.firstElementChild;
    selectSector('tech');
    showCapital();
    form.querySelector('h1').focus({ preventScroll: true });
  }

  screen.addEventListener('click', ({ target }) => {
    const button = target.closest('button');
    if (!button || submitting || !screen.contains(form)) return;
    if ('foundBack' in button.dataset) cancel();
    else if ('foundRestore' in button.dataset) restore();
    else if (button.dataset.sector && button.dataset.sector !== sector) selectSector(button.dataset.sector);
  });

  screen.addEventListener('input', ({ target }) => {
    if (target.form !== form) return;
    if (target.name === 'name') {
      if (!editedDomain) form.elements.webName.value = domainLabel(target.value);
      changeName(target.value.trim());
    }
    if (target.name === 'webName') editedDomain = true;
    if (target.name === 'model') showCapital();
  });

  screen.addEventListener('submit', async (event) => {
    if (event.target !== form) return;
    event.preventDefault();
    if (submitting) return;
    const message = form.querySelector('[data-found-error]');
    const action = form.querySelector('[type="submit"]');
    const fields = Object.fromEntries(new FormData(form));
    fields.webName = fields.webName.trim().toLowerCase();
    if (!/^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/.test(fields.webName)) {
      message.textContent = 'Dùng chữ thường, chữ số và dấu gạch ngang ở giữa.';
      message.hidden = false;
      form.elements.webName.focus();
      return;
    }
    submitting = true;
    action.disabled = true;
    message.hidden = true;
    const error = await submit({ ...fields, sector });
    if (error) {
      message.textContent = error;
      message.hidden = false;
    }
    submitting = false;
    action.disabled = false;
  });

  return {
    open(hasCompany) {
      editedDomain = false;
      render(hasCompany);
    },
  };
}
