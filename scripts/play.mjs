import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

if (process.platform !== 'darwin') {
  console.error('Trình mở cửa sổ game đang hỗ trợ macOS. Hãy mở địa chỉ local do npm start in ra.');
  process.exit(1);
}

const url = `http://127.0.0.1:${Number(process.env.PORT ?? 4173)}/`;
try {
  const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
  if (!response.ok || !(await response.text()).includes('<title>Khởi Phố'))
    throw new Error('Không tìm thấy máy chủ game.');
} catch {
  console.error(`Hãy chạy npm start trước khi mở cửa sổ game tại ${url}.`);
  process.exit(1);
}

const profile = fileURLToPath(new URL('../data/chrome-game-profile', import.meta.url));
const launch = spawnSync(
  'open',
  [
    '-na',
    'Google Chrome',
    '--args',
    `--app=${url}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1440,900',
  ],
  { stdio: 'inherit' },
);
if (launch.error || launch.status !== 0) {
  console.error('Không mở được Google Chrome ở chế độ cửa sổ game.');
  process.exit(1);
}
