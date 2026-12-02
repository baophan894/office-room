import { MODELS, SECTORS, SPECIALTIES } from './catalog.mjs';
import { icon, money } from './ui.mjs';

export function createFounding(screen, { submit, cancel, changeName, restore }) {
  let sector = 'tech';
  let form;
  let submitting = false;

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
        </div>
        <div class="founder-path" role="group" aria-label="Cách khởi nghiệp">
          <label><input type="radio" name="launchMode" value="solo" checked>${icon('person')}<span><b>Tự khởi nghiệp</b><small>Tự điều hành từ ngày đầu</small></span></label>
          <label><input type="radio" name="launchMode" value="team">${icon('users')}<span><b>Chơi cùng bạn bè</b><small>Tạo hoặc tham gia dự án chung</small></span></label>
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
    if (target.name === 'name') changeName(target.value.trim());
    if (target.name === 'model') showCapital();
  });

  screen.addEventListener('submit', async (event) => {
    if (event.target !== form) return;
    event.preventDefault();
    if (submitting) return;
    const message = form.querySelector('[data-found-error]');
    const action = form.querySelector('[type="submit"]');
    const fields = Object.fromEntries(new FormData(form));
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
      render(hasCompany);
    },
  };
}
