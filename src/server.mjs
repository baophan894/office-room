import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyAction, createCompany, requireRule, restoreGame, RuleError, viewGame } from './game.mjs';
import { handleRoom, roomFor } from './rooms.mjs';
import { saveSessions } from './saves.mjs';

import { mongoStore, sqliteStore } from './storage.mjs';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const engine = fileURLToPath(new URL('../node_modules/three/build/', import.meta.url));
const engineFiles = new Set(['engine/three.module.js', 'engine/three.core.js']);
const envFile = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);
const uri = process.env.KHOIPHO_MONGODB_URI;
const databasePath = process.env.KHOIPHO_DB || fileURLToPath(new URL('../data/game.sqlite', import.meta.url));
const secureCookies = process.env.KHOIPHO_SECURE_COOKIE === '1';
let storage;
try {
  storage = uri ? await mongoStore(uri, process.env.KHOIPHO_MONGODB_DB || 'office_simulator') : sqliteStore(databasePath);
} catch (error) {
  console.error('Không thể mở cơ sở dữ liệu.', error.name, error.code ?? '');
  process.exit(1);
}

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
};
async function loadGame(db, id) {
  const data = await db.companies.read(id);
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

async function responseState(db, game, id) {
  return {
    scope: saveScope(id),
    revision: game?.revision ?? 0,
    game: game ? viewGame(game) : null,
    room: await roomFor(db, game?.roomCode, id),
  };
}

async function mutate(db, sessions, session, input, path) {
  const { id } = session;
  let game = await loadGame(db, id);
  if (
    (typeof input.scope === 'string' && saveScope(id) !== input.scope) ||
    (game?.revision ?? 0) !== input.revision
  ) return { conflict: true, ...await responseState(db, game, id) };

  if (path === '/api/save') {
    if (input.type === 'issue') {
      requireRule(game, 'Hãy lập công ty trước khi tạo mã lưu.');
      return { ...await responseState(db, game, id), code: await sessions.issue(id) };
    }
    requireRule(input.type === 'restore', 'Hành động lưu không hợp lệ.');
    const destination = await sessions.target(input.code);
    const restored = await loadGame(db, destination);
    requireRule(restored, 'Bản lưu hiện chưa có công ty.');
    const established = game && (!game.demo || game.revision > 0);
    requireRule(
      id === destination || !established || input.switch === true,
      'Xác nhận chuyển sang bản lưu đã chọn.',
    );
    return {
      ...await responseState(db, restored, destination),
      cookie: await sessions.switchTo(session, destination),
    };
  }
  if (path === '/api/company') {
    requireRule(
      !game || (game.demo && game.revision === 0) || input.replace === 'on',
      'Xác nhận thay thế công ty đang chơi.',
    );
    requireRule(!game?.roomCode, 'Hãy rời phòng co-op trước khi lập công ty mới.');
    requireRule(typeof input.specialty === 'string', 'Chọn ngách kinh doanh cho công ty.');
    const next = createCompany({
      name: input.name,
      founder: input.founder,
      sector: input.sector,
      model: input.model,
      specialty: input.specialty,
      launchMode: input.launchMode,
      color: input.color,
    });
    next.revision = (game?.revision ?? 0) + 1;
    game = next;
  } else {
    requireRule(game, 'Hãy lập công ty trước khi chơi.');
    if (path === '/api/room') {
      await handleRoom(db, id, game, input, async (removedId) => {
        const removed = await loadGame(db, removedId);
        if (!removed || removed.roomCode !== game.roomCode) return;
        removed.roomCode = null;
        removed.revision++;
        await db.companies.write(removedId, removed);
      });
      game.revision++;
    } else {
      applyAction(game, input);
    }
  }
  await db.companies.write(id, game);
  return responseState(db, game, id);
}

async function apiState(request, response, path, input) {
  const { cookie, ...result } = await storage.transact(async (db) => {
    const sessions = saveSessions(db, secureCookies);
    const session = await sessions.identify(request.headers.cookie);
    const state = input
      ? await mutate(db, sessions, session, input, path)
      : await responseState(db, await loadGame(db, session.id), session.id);
    return { ...state, cookie: state.cookie ?? session.cookie };
  });
  if (cookie) response.setHeader('Set-Cookie', cookie);
  return send(response, result.conflict ? 409 : 200, result);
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
        return await apiState(request, response, path);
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
        return await apiState(request, response, path, input);
      }
      return send(response, 404, { error: 'Không tìm thấy đường dẫn.' });
    }
    if (!['GET', 'HEAD'].includes(request.method))
      return send(response, 405, { error: 'Phương thức không hỗ trợ.' });

    const relative = path === '/' ? 'index.html' : path.slice(1);
    if (!/^[a-zA-Z0-9_./-]+$/.test(relative) || relative.split('/').some((part) => part.startsWith('.'))) {
      return send(response, 404, { error: 'Không tìm thấy tệp.' });
    }
    const file = engineFiles.has(relative) ? join(engine, relative.slice(7)) : join(root, relative);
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
    console.error('Lỗi xử lý yêu cầu.', error.name, error.code ?? '');
    return send(response, 500, { error: 'Máy chủ gặp sự cố. Vui lòng thử lại.' });
  }
});

const host = process.env.KHOIPHO_HOST || '127.0.0.1';
const port = Number(process.env.PORT ?? 4173);
server.listen(port, host, () =>
  console.log(`Khởi Phố đang chạy tại http://${host}:${server.address().port} · ${uri ? 'MongoDB' : 'SQLite'}`),
);
