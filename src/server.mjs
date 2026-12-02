import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { createReadStream, mkdirSync, statSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { applyAction, createCompany, requireRule, restoreGame, RuleError, viewGame } from './game.mjs';
import { handleRoom, roomFor } from './rooms.mjs';
import { saveSessions } from './saves.mjs';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const databasePath = process.env.KHOIPHO_DB || fileURLToPath(new URL('../data/game.sqlite', import.meta.url));
if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true });
const db = new DatabaseSync(databasePath);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 3000;
  CREATE TABLE IF NOT EXISTS companies (id TEXT PRIMARY KEY, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL);
`);

const sessions = saveSessions(db, process.env.KHOIPHO_SECURE_COOKIE === '1');
const readCompany = db.prepare('SELECT data FROM companies WHERE id = ?');
const storeCompany = db.prepare(
  'INSERT INTO companies (id, data) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET data=excluded.data',
);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
};
function loadGame(id) {
  const data = JSON.parse(readCompany.get(id).data);
  return data ? restoreGame(data) : null;
}

function send(response, code, data) {
  response.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(data));
}

async function readBody(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    requireRule(size <= 8192, 'Dữ liệu quá lớn.');
    chunks.push(chunk);
  }
  try {
    const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (input && typeof input === 'object' && !Array.isArray(input)) return input;
  } catch {
    // Invalid JSON and invalid input shape share the same response.
  }
  throw new RuleError('Dữ liệu gửi lên không hợp lệ.');
}

const saveScope = (id) => createHash('sha256').update(`khoipho-state:${id}`).digest('hex').slice(0, 24);

function responseState(game, id) {
  return {
    scope: saveScope(id),
    revision: game?.revision ?? 0,
    game: game ? viewGame(game) : null,
    room: roomFor(db, game?.roomCode, id),
  };
}

function mutate(session, input, path, response) {
  const { id } = session;
  db.exec('BEGIN IMMEDIATE');
  try {
    let game = loadGame(id);
    if (
      (typeof input.scope === 'string' && saveScope(id) !== input.scope) ||
      (game?.revision ?? 0) !== input.revision
    ) {
      db.exec('ROLLBACK');
      return { conflict: true, ...responseState(game, id) };
    }
    if (path === '/api/save') {
      if (input.type === 'issue') {
        requireRule(game, 'Hãy lập công ty trước khi tạo mã lưu.');
        const code = sessions.issue(id);
        const result = responseState(game, id);
        db.exec('COMMIT');
        return { ...result, code };
      }
      requireRule(input.type === 'restore', 'Hành động lưu không hợp lệ.');
      const destination = sessions.target(input.code);
      const restored = loadGame(destination);
      requireRule(restored, 'Bản lưu hiện chưa có công ty.');
      const established = game && (!game.demo || game.revision > 0);
      requireRule(
        id === destination || !established || input.switch === true,
        'Xác nhận chuyển sang bản lưu đã chọn.',
      );
      const next = sessions.switchTo(session, destination);
      const result = responseState(restored, destination);
      db.exec('COMMIT');
      if (next) response.setHeader('Set-Cookie', next);
      return result;
    }
    if (path === '/api/company') {
      requireRule(
        !game || (game.demo && game.revision === 0) || input.replace === 'on',
        'Xác nhận thay thế công ty đang chơi.',
      );
      requireRule(!game?.roomCode, 'Hãy rời phòng co-op trước khi lập công ty mới.');
      requireRule(
        typeof input.specialty === 'string' && typeof input.webName === 'string',
        'Chọn ngách và tên miền cho công ty.',
      );
      const next = createCompany({
        name: input.name,
        founder: input.founder,
        sector: input.sector,
        model: input.model,
        specialty: input.specialty,
        webName: input.webName,
        suffix: input.suffix,
        color: input.color,
      });
      next.revision = (game?.revision ?? 0) + 1;
      game = next;
    } else {
      requireRule(game, 'Hãy lập công ty trước khi chơi.');
      if (path === '/api/room') {
        handleRoom(db, id, game, input, (removedId) => {
          const removed = loadGame(removedId);
          if (!removed || removed.roomCode !== game.roomCode) return;
          removed.roomCode = null;
          removed.revision++;
          storeCompany.run(removedId, JSON.stringify(removed));
        });
        game.revision++;
      } else {
        applyAction(game, input);
      }
    }
    storeCompany.run(id, JSON.stringify(game));
    const result = responseState(game, id);
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

const server = createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'same-origin');
  response.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'",
  );
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (path.startsWith('/api/')) {
      if (path === '/api/state' && request.method === 'GET') {
        const { id } = sessions.identify(request.headers.cookie, response);
        return send(response, 200, responseState(loadGame(id), id));
      }
      if (
        request.method === 'POST' &&
        ['/api/action', '/api/company', '/api/room', '/api/save'].includes(path)
      ) {
        const origin = request.headers.origin;
        requireRule(
          !origin ||
            origin === `http://${request.headers.host}` ||
            origin === `https://${request.headers.host}`,
          'Nguồn gửi yêu cầu không hợp lệ.',
        );
        requireRule(
          request.headers['content-type']?.split(';')[0] === 'application/json',
          'Yêu cầu cần có định dạng JSON.',
        );
        const input = await readBody(request);
        const session = sessions.identify(request.headers.cookie, response);
        const result = mutate(session, input, path, response);
        return send(response, result.conflict ? 409 : 200, result);
      }
      return send(response, 404, { error: 'Không tìm thấy đường dẫn.' });
    }
    if (!['GET', 'HEAD'].includes(request.method))
      return send(response, 405, { error: 'Phương thức không hỗ trợ.' });

    const relative = path === '/' ? 'index.html' : path.slice(1);
    if (!/^[a-zA-Z0-9_./-]+$/.test(relative) || relative.split('/').some((part) => part.startsWith('.'))) {
      return send(response, 404, { error: 'Không tìm thấy tệp.' });
    }
    const file = join(root, relative);
    const type = mime[extname(file)];
    const stats = type && statSync(file, { throwIfNoEntry: false });
    if (!stats?.isFile()) return send(response, 404, { error: 'Không tìm thấy tệp.' });
    response.writeHead(200, {
      'Content-Type': type,
      'Content-Length': stats.size,
      'Cache-Control': 'no-cache',
    });
    if (request.method === 'HEAD') return response.end();
    createReadStream(file)
      .on('error', () => response.destroy())
      .pipe(response);
  } catch (error) {
    if (error instanceof RuleError) return send(response, 422, { error: error.message });
    console.error(error);
    return send(response, 500, { error: 'Máy chủ gặp sự cố. Vui lòng thử lại.' });
  }
});

const host = process.env.KHOIPHO_HOST || '127.0.0.1';
const port = Number(process.env.PORT ?? 4173);
server.listen(port, host, () =>
  console.log(`Khởi Phố đang chạy tại http://${host}:${server.address().port}`),
);
