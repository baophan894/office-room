import { createHash, randomBytes } from 'node:crypto';
import { requireRule } from './game.mjs';

const token = () => randomBytes(24).toString('hex');
const digest = (value) => createHash('sha256').update(value).digest('hex');
const cookieName = 'khoipho_sid';

export function saveSessions(db, secure = false) {
  function transaction(run) {
    db.exec('BEGIN IMMEDIATE');
    try {
      run();
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  transaction(() => {
    const legacy = !db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='sessions'").get();
    db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        company_id TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS save_keys (
        company_id TEXT PRIMARY KEY,
        digest TEXT NOT NULL UNIQUE
      );
    `);
    if (legacy) db.exec('INSERT INTO sessions SELECT id, id FROM companies');
  });

  const find = db.prepare('SELECT company_id FROM sessions WHERE token = ?');
  const bind = db.prepare('INSERT INTO sessions (token,company_id) VALUES (?,?)');
  const create = db.prepare("INSERT INTO companies (id,data) VALUES (?,'null')");
  const unlink = db.prepare('DELETE FROM sessions WHERE token = ?');
  const lookupKey = db.prepare('SELECT company_id FROM save_keys WHERE digest = ?');
  const setKey = db.prepare(
    'INSERT INTO save_keys (company_id,digest) VALUES (?,?) ON CONFLICT(company_id) DO UPDATE SET digest=excluded.digest',
  );

  function cookie(value) {
    return `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure ? '; Secure' : ''}`;
  }

  return {
    identify(cookies, response) {
      const value = cookies
        ?.split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(cookieName + '='))
        ?.slice(cookieName.length + 1);
      const known = /^[a-f0-9]{48}$/.test(value ?? '') ? find.get(value) : null;
      if (known) return { token: value, id: known.company_id };
      const id = token();
      const next = token();
      transaction(() => {
        create.run(id);
        bind.run(next, id);
      });
      response.setHeader('Set-Cookie', cookie(next));
      return { token: next, id };
    },

    issue(id) {
      const value = randomBytes(20).toString('hex');
      setKey.run(id, digest(value));
      return `KP-${value.match(/.{8}/g).join('-')}`;
    },

    target(input) {
      requireRule(typeof input === 'string' && input.length <= 55, 'Mã lưu không hợp lệ.');
      const normalized = input.trim().toLowerCase().replace(/^kp-/, '').replaceAll('-', '');
      requireRule(/^[a-f0-9]{40}$/.test(normalized), 'Mã lưu không hợp lệ.');
      const result = lookupKey.get(digest(normalized));
      requireRule(result, 'Không tìm thấy bản lưu hoặc mã đã được đổi.');
      return result.company_id;
    },

    switchTo(session, id) {
      if (session.id === id) return null;
      const next = token();
      bind.run(next, id);
      unlink.run(session.token);
      return cookie(next);
    },
  };
}
