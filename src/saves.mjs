import { createHash, randomBytes } from 'node:crypto';
import { requireRule } from './game.mjs';

const token = () => randomBytes(24).toString('hex');
const digest = (value) => createHash('sha256').update(value).digest('hex');
const cookieName = 'khoipho_sid';

export function saveSessions(store, secure = false) {
  const cookie = (value) =>
    `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure ? '; Secure' : ''}`;

  return {
    async identify(cookies) {
      const value = cookies
        ?.split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(cookieName + '='))
        ?.slice(cookieName.length + 1);
      const known = /^[a-f0-9]{48}$/.test(value ?? '') ? await store.sessions.read(value) : null;
      if (known) return { token: value, id: known };
      const id = token();
      const next = token();
      await store.companies.write(id, null);
      await store.sessions.write(next, id);
      return { token: next, id, cookie: cookie(next) };
    },

    async issue(id) {
      const value = randomBytes(20).toString('hex');
      await store.save_keys.write(id, digest(value));
      return `KP-${value.match(/.{8}/g).join('-')}`;
    },

    async target(input) {
      requireRule(typeof input === 'string' && input.length <= 55, 'Mã lưu không hợp lệ.');
      const normalized = input.trim().toLowerCase().replace(/^kp-/, '').replaceAll('-', '');
      requireRule(/^[a-f0-9]{40}$/.test(normalized), 'Mã lưu không hợp lệ.');
      const id = await store.findSave(digest(normalized));
      requireRule(id, 'Không tìm thấy bản lưu hoặc mã đã được đổi.');
      return id;
    },

    async switchTo(session, id) {
      if (session.id === id) return null;
      const next = token();
      await store.sessions.write(next, id);
      await store.sessions.remove(session.token);
      return cookie(next);
    },
  };
}
