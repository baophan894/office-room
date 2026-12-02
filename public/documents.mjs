import { OFFICES, PARTNERS, ROLES, TALENTS } from './catalog.mjs';
import { portrait, resumeFor } from './profiles.mjs';
import { esc, icon, money } from './ui.mjs';

const documentButton = (copy, data, id, variant = 'secondary') =>
  `<button type="button" class="button ${variant}" data-${data}="${esc(id)}">${copy}</button>`;

export function offerControl(offer, primary = false) {
  if (offer.locked) return '<span class="label">Đã khóa</span>';
  if (offer.contact?.status === 'ready') return documentButton('Ký hợp đồng', 'sign', offer.id, 'primary');
  if (offer.contact) return `<span class="label">${icon('clock')} Chờ đến ngày ${offer.contact.replyDay}</span>`;
  return documentButton('Liên hệ đối tác', 'contact', offer.id, primary ? 'primary' : 'secondary');
}

const signaturePath = 'M8 54 C22 49 32 18 38 17 C44 16 26 57 23 62 C37 51 44 40 48 40 C54 39 44 54 47 55 C55 57 63 34 68 36 C75 39 59 58 63 57 C72 55 80 42 84 43 C91 45 81 54 84 55 C91 56 98 47 102 48 C108 49 107 57 114 54 C122 50 130 51 141 43';

export function createDocuments(dialog, { getGame, commit, pause }) {
  const viewport = dialog.querySelector('.document-viewport');
  const title = dialog.querySelector('#document-title');
  const footer = dialog.querySelector('.document-actions');
  const feedback = dialog.querySelector('.document-feedback');
  let source, current, active = false;

  function show(kind, id, caption, body, actions, trigger) {
    pause();
    current = { kind, id };
    source = trigger;
    dialog.dataset.kind = kind;
    title.textContent = caption;
    viewport.innerHTML = body;
    footer.innerHTML = actions;
    feedback.hidden = true;
    dialog.showModal();
    viewport.scrollTop = 0;
  }

  function cvActions(application, person, game) {
    const interviewed = application.status === 'interviewed';
    if (application.status === 'hired') return '<span class="document-status">Đã vào đội ngũ</span>';
    const noSeat = game.staff.length + 1 >= OFFICES[game.office].capacity;
    const noCash = game.cash - game.debt < Math.round(person.salary / 3);
    let reason = '';
    if (interviewed) reason = noSeat ? 'Văn phòng đã hết chỗ.' : noCash ? 'Chưa đủ chi phí tuyển.' : '';
    else if (game.founderHours > 6) reason = 'CEO cần thêm giờ trống.';
    return `<span class="document-status">${reason || (interviewed ? 'Đã phỏng vấn' : 'Đã nộp hồ sơ')}</span>
      <button type="button" class="button primary" data-doc-action="${interviewed ? 'hire' : 'interview'}" ${reason ? 'disabled' : ''}>${interviewed ? 'Tuyển vào công ty' : 'Phỏng vấn · 2 giờ'}</button>`;
  }

  function cv(id, trigger) {
    const game = getGame();
    const application = game.applications.find((entry) => entry.id === id);
    const resume = resumeFor(id);
    if (!application || !resume) return;
    const { person, title: role, employer, period, project, description, study, tools, skills } = resume;
    const job = game.jobPosts.find((entry) => entry.id === application.jobId);
    show('cv', id, 'Hồ sơ ứng viên', `
      <article class="paper resume-paper">
        <header class="resume-header">${portrait(person, true)}<div><h2>${person.name}</h2><p>${role}</p><small>${ROLES[person.role]} · Hồ sơ nhận ngày ${application.day}</small></div></header>
        <div class="resume-body">
          <div class="resume-aside">
            <section><h3>Kỹ năng</h3><dl class="resume-skills">${skills.map(([name, score]) => `<div><dt>${name}</dt><dd><meter min="0" max="100" value="${score}" aria-label="${name}">${score}</meter><span>${score}</span></dd></div>`).join('')}</dl></section>
            <section><h3>Phẩm chất</h3><p>${person.trait}</p><p data-resume-talent ${application.status === 'applied' ? 'hidden' : ''}>${TALENTS[person.talent].name}</p></section>
            <section><h3>Mức lương mong muốn</h3><p><b>${money(person.salary)}</b> / tuần</p></section>
          </div>
          <div>
            <section><h3>Kinh nghiệm làm việc</h3><h4>${role}</h4><small>${employer} · ${period}</small><p>${description}</p></section>
            <section><h3>Dự án tiêu biểu</h3><h4>${project}</h4><p>${tools}</p></section>
            <section><h3>Học vấn</h3><h4>${study}</h4><p>Học viện Thành phố Khởi Phố</p></section>
            ${job ? `<section><h3>Vị trí ứng tuyển</h3><p>${esc(job.title)} · Tin đăng ngày ${job.day}</p></section>` : ''}
          </div>
        </div>
      </article>`, cvActions(application, person, game), trigger);
  }

  function contact(id, trigger) {
    const offer = getGame().market.find((entry) => entry.id === id && !entry.locked && !entry.contact);
    if (!offer) return;
    const partner = PARTNERS[offer.partner];
    show('contact', id, 'Liên hệ đối tác', `
      <article class="paper contact-paper"><h2>${partner.name}</h2><p>${partner.detail}</p><h3>${esc(offer.title)}</h3><p>Ngân sách dự kiến <b>${money(offer.reward)}</b></p></article>`,
    `<button type="button" class="button secondary" data-doc-action="contact" data-channel="email">Gửi thư · 1 giờ · Chờ 2 ngày</button>
     <button type="button" class="button primary" data-doc-action="contact" data-channel="visit">Gặp trực tiếp · 2 giờ · Chờ 1 ngày</button>`, trigger);
    const hours = 8 - getGame().founderHours;
    footer.querySelector('[data-channel=email]').disabled = hours < 1;
    footer.querySelector('[data-channel=visit]').disabled = hours < 2;
    if (hours < 2) {
      feedback.textContent = `CEO còn ${hours} giờ hôm nay.`;
      feedback.hidden = false;
    }
  }

  function sign(id, trigger) {
    const game = getGame();
    const offer = game.market.find((entry) => entry.id === id && !entry.locked && entry.contact?.status === 'ready');
    if (!offer) return;
    const partner = PARTNERS[offer.partner];
    show('sign', id, 'Bản hợp đồng', `
      <article class="paper contract-paper">
        <header><small>${partner.name} / ${esc(game.name)}</small><h2>Hợp đồng dịch vụ</h2><p>${esc(offer.title)}</p></header>
        <dl class="contract-terms">
          <div><dt>Giá trị hợp đồng</dt><dd>${money(offer.reward)}</dd></div>
          <div><dt>Tạm ứng khi ký</dt><dd>${money(offer.deposit)}</dd></div>
          <div><dt>Khối lượng</dt><dd>${offer.work} điểm công việc</dd></div>
          <div><dt>Hạn bàn giao</dt><dd>Ngày ${game.day + offer.days - 1} · ${offer.days} ngày làm việc</dd></div>
        </dl>
        <p class="contract-clause">Bên thực hiện bàn giao công việc theo thời hạn. Bên đặt hàng thanh toán phần còn lại khi nghiệm thu. Giao trễ làm giảm khoản thanh toán cuối kỳ. Sau 5 ngày trễ, đối tác có thể hủy và yêu cầu hoàn tạm ứng.</p>
        <div class="contract-signatures">
          <div><small>Đại diện đặt hàng</small><b>${partner.name}</b><i>Đã xác nhận</i></div>
          <div class="signature"><small>Đại diện bên thực hiện</small>
            <div class="signature-mark" style="--pen-trail:path('${signaturePath}')" aria-hidden="true">
              <svg viewBox="0 0 160 68"><path pathLength="1" d="${signaturePath}" /></svg>
              <span class="signature-pen"></span>
            </div>
            <b>${esc(game.ceo.name)}</b><span class="signature-stamp" hidden>Đã ký</span>
          </div>
        </div>
      </article>`,
      `<span class="document-status">Tạm ứng ${money(offer.deposit)}</span>
       <button type="button" class="button primary" data-doc-action="accept">Ký &amp; nhận tạm ứng</button>`, trigger);
    current.preparedDay = game.day;
  }

  dialog.addEventListener('cancel', (event) => {
    if (active) event.preventDefault();
  });
  dialog.addEventListener('close', () => {
    const key = current?.kind === 'cv' ? 'cv' : current?.kind;
    const replacement = key && [...document.querySelectorAll(`[data-${key}]`)].find((button) => button.dataset[key] === current.id);
    (source?.isConnected ? source : replacement ?? document.querySelector('#inspector-title'))
      ?.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', async ({ target }) => {
    const button = target.closest('button');
    if (!button || active) return;
    if ('docClose' in button.dataset) return dialog.close();
    const type = button.dataset.docAction;
    if (!type) return;

    active = true;
    const controls = [...dialog.querySelectorAll('button:not(:disabled)')];
    controls.forEach((control) => { control.disabled = true; });
    feedback.hidden = true;
    const error = await commit({ type, id: current.id, channel: button.dataset.channel, preparedDay: current.preparedDay });
    active = false;
    controls.forEach((control) => { control.disabled = false; });
    const game = getGame();
    const signed = type === 'accept' && game?.projects.find(({ id }) => id === current.id);
    if (error && !signed) {
      feedback.textContent = error;
      feedback.hidden = false;
      button.focus();
      return;
    }
    if (signed) {
      viewport.querySelector('.signature').classList.add('signed');
      viewport.querySelector('.signature-stamp').hidden = false;
      viewport.scrollTop = viewport.scrollHeight;
      footer.innerHTML = `<span class="document-status" role="status">Đã nhận ${money(signed.deposit)} tạm ứng</span><button type="button" class="button primary" data-doc-close>Đóng hợp đồng</button>`;
      footer.querySelector('button').focus();
    } else if (current.kind === 'cv') {
      const application = game.applications.find(({ id }) => id === current.id);
      viewport.querySelector('[data-resume-talent]').hidden = application.status === 'applied';
      footer.innerHTML = cvActions(application, resumeFor(current.id).person, game);
      (footer.querySelector('button:enabled') ?? dialog.querySelector('[data-doc-close]')).focus();
    } else dialog.close();
  });

  return { cv, contact, sign };
}
