import { cityDistrictCenter, drawCity } from './city.mjs';

const palette = {
  oak: ['#f2c394', '#c79072', '#ae735b'],
  light: ['#fff0d6', '#dbbba4', '#c09a8f'],
  plum: ['#786589', '#524361', '#44334f'],
  lilac: ['#aa96d0', '#8373ac', '#6b568c'],
  cream: ['#fff4ea', '#decada', '#c1aabc'],
  green: ['#92af85', '#63876d', '#50735f'],
  coral: ['#e8a297', '#bf756f', '#a65e6b'],
};

export function createScene(canvas, activate, showMarkers) {
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0,
    height = 0,
    scale = 1,
    zoom = 1,
    ox = 0,
    oy = 0;
  let cameraX = 0,
    cameraY = 0,
    drag = null,
    dragged = false;
  let game,
    options = {},
    view = 'office',
    time = 0,
    hit = [],
    hover = null,
    pending = 0,
    lastFrame = 0;
  const iso = (x, y, z = 0) => [ox + (x - y) * scale, oy + ((x + y) * 0.51 - z) * scale];
  const surface = (points, fill, stroke) => {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  };
  const poly = (points, fill, stroke) =>
    surface(
      points.map((point) => iso(...point)),
      fill,
      stroke,
    );

  function box(x, y, z, w, d, h, colors, stroke) {
    const a = [x, y, z],
      b = [x + w, y, z],
      c = [x + w, y + d, z],
      e = [x, y + d, z];
    const top = ([u, v]) => [u, v, z + h];
    poly([e, c, top(c), top(e)], colors[1], stroke);
    poly([b, c, top(c), top(b)], colors[2], stroke);
    poly([top(a), top(b), top(c), top(e)], colors[0], stroke);
  }

  function line(points, color, weight = 1) {
    ctx.beginPath();
    points.forEach((point, index) => {
      const [x, y] = iso(...point);
      index ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = weight * scale;
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  function oval(x, y, z, rx, ry, color, angle = 0) {
    const [u, v] = iso(x, y, z);
    ctx.beginPath();
    ctx.ellipse(u, v, rx * scale, ry * scale, angle, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function rug(x, y, w, d, color) {
    box(x, y, 0.2, w, d, 0.9, [color, '#a87e91', '#a87e91']);
    for (const i of [3, 7, w - 7, w - 3])
      line(
        [
          [x + i, y + 2, 1.2],
          [x + i, y + d - 2, 1.2],
        ],
        '#fff2e876',
        0.75,
      );
  }

  function plant(x, y, size = 1) {
    oval(x, y, 0, 9 * size, 4 * size, '#543e6622');
    box(x - 4.5 * size, y - 4.5 * size, 0, 9 * size, 9 * size, 10 * size, palette.coral);
    oval(x, y, 10 * size, 5.5 * size, 3 * size, '#695265');
    line(
      [
        [x, y, 11 * size],
        [x, y, 30 * size],
      ],
      '#56795f',
      1.3 * size,
    );
    const leaves = [
      [-5, 1, 16, -0.64],
      [2, -4, 18, 0.65],
      [-3, 3, 23, -0.72],
      [5, -1, 27, 0.55],
      [-2, 0, 33, -1],
    ];
    for (const [u, v, h, a] of leaves)
      oval(x + u * size, y + v * size, h * size, 5.7 * size, 2.8 * size, h > 24 ? '#91ad87' : '#6f967d', a);
  }

  function windowOnX(y, width, high) {
    poly(
      [
        [0.2, y, 29],
        [0.2, y + width, 29],
        [0.2, y + width, high],
        [0.2, y, high],
      ],
      '#8b748f',
    );
    const gradient = ctx.createLinearGradient(0, oy - 210 * scale, 0, oy + 30 * scale);
    gradient.addColorStop(0, '#fff2df');
    gradient.addColorStop(1, '#b8b5dc');
    poly(
      [
        [0.5, y + 2.5, 32],
        [0.5, y + width - 2.5, 32],
        [0.5, y + width - 2.5, high - 3],
        [0.5, y + 2.5, high - 3],
      ],
      gradient,
    );
    for (let i = 5; i < width - 5; i += 7) {
      const top = 40 + ((i * 9) % 16);
      poly(
        [
          [0.9, y + i, 32],
          [0.9, y + i + 4, 32],
          [0.9, y + i + 4, top],
          [0.9, y + i, top],
        ],
        '#9a94bd47',
      );
    }
    for (const d of [0.33, 0.66])
      line(
        [
          [1, y + width * d, 31],
          [1, y + width * d, high - 2],
        ],
        '#897386',
        1.5,
      );
    poly(
      [
        [1, y + 4, 34],
        [1, y + 8, 34],
        [1, y + 22, high - 3],
        [1, y + 16, high - 3],
      ],
      '#fffcf45c',
    );
    box(0, y - 1, 27, 3.8, width + 2, 2.6, palette.light);
  }

  function windowOnY(x, width, high) {
    poly(
      [
        [x, 0.3, 28],
        [x + width, 0.3, 28],
        [x + width, 0.3, high],
        [x, 0.3, high],
      ],
      '#86728d',
    );
    poly(
      [
        [x + 2.5, 0.6, 31],
        [x + width - 2.5, 0.6, 31],
        [x + width - 2.5, 0.6, high - 3],
        [x + 2.5, 0.6, high - 3],
      ],
      '#cad1e1',
    );
    const mid = x + width * 0.5;
    line(
      [
        [mid, 1, 30],
        [mid, 1, high - 2],
      ],
      '#87728d',
      1.7,
    );
    poly(
      [
        [x + 3, 0.9, 33],
        [x + 14, 0.9, 33],
        [x + width - 4, 0.9, high - 4],
        [x + width - 14, 0.9, high - 4],
      ],
      '#fef2dd80',
    );
    box(x - 1, 0, 26, width + 2, 3.8, 2.6, palette.light);
  }

  function person(x, y, z, worker, working) {
    const bob = reduce.matches ? 0 : Math.sin(time * 2 + x / 8) * 0.7;
    const color = worker.color ?? '#aa8ce2';
    oval(x, y, 0, 7.4, 3.5, '#4b3a5424');
    if (!working) {
      box(x - 3, y - 2, 0, 2.5, 3.2, 7, palette.plum);
      box(x + 0.7, y - 2, 0, 2.5, 3.2, 7, palette.plum);
    }
    box(x - 3.9, y - 2.6, z, 7.8, 6.5, 8 + bob, [color, color, '#826690']);
    oval(x, y, z + 12 + bob, 5.4, 5.4, '#533c57');
    oval(x - 0.2, y + 0.5, z + 11 + bob, 4.24, 3.8, '#ecc0a1');
    oval(x - 0.5, y - 0.65, z + 15 + bob, 4.75, 2.3, '#5e4457', -0.18);
    if (working) {
      line(
        [
          [x - 4, y - 1, z + 6],
          [x - 5, y - 6, z + 4],
          [x - 3, y - 9, z + 4 + bob],
        ],
        '#d7a28e',
        1.7,
      );
      line(
        [
          [x + 3, y - 1, z + 6],
          [x + 4, y - 6, z + 4],
          [x + 3, y - 8, z + 4 - bob],
        ],
        '#d7a28e',
        1.7,
      );
    }
  }

  function desk(x, y, index, worker) {
    const working = Boolean(worker?.assignment) && worker.restDay !== game.day;
    const hw = game?.equipment ?? 0;
    const legs = [
      [2, 2],
      [30, 2],
      [2, 18],
      [30, 18],
    ];
    for (const [u, v] of legs) box(x + u, y + v, 0, 2, 2, 13, palette.plum);
    box(x, y, 12, 34, 22, 2.6, palette.oak);
    line(
      [
        [x + 2, y + 20, 14.8],
        [x + 32, y + 20, 14.8],
      ],
      '#ffe0a981',
      0.65,
    );
    box(x + 10, y + 4, 14.4, 8, 5, 1, palette.plum);
    box(x + 13, y + 5, 15, 2, 2, 4, palette.plum);
    box(x + 7, y + 4, 18, 15, 2, 10, palette.plum);
    poly(
      [
        [x + 8, y + 6.1, 19.5],
        [x + 21, y + 6.1, 19.5],
        [x + 21, y + 6.1, 26.6],
        [x + 8, y + 6.1, 26.6],
      ],
      worker ? '#a5b8e1' : '#b2a7c1',
    );
    for (let i = 0; i < 3; i++)
      line(
        [
          [x + 10, y + 6.3, 25 - i * 1.7],
          [x + 14 + i * 2, y + 6.3, 25 - i * 1.7],
        ],
        i === 1 ? '#f1acac' : '#f1f1f6',
        0.65,
      );
    if (hw) {
      box(x + 23, y + 6, 18, 8, 2, 8, palette.plum);
      poly(
        [
          [x + 24, y + 8.1, 19.4],
          [x + 30, y + 8.1, 19.4],
          [x + 30, y + 8.1, 24.8],
          [x + 24, y + 8.1, 24.8],
        ],
        '#c2b6eb',
      );
    }
    box(x + 10, y + 12, 14.6, 11, 4, 1, ['#f5e6db', '#b7a0ad', '#997888']);
    if (!hw) box(x + 26, y + 6, 14.7, 3.7, 3.8, 4.3, palette.coral);
    box(x + 3, y + 10, 14.6, 4, 7, 0.5, ['#f0ddd5', '#d8adb7', '#bd869e']);
    box(x + 13, y + 26, 1, 8, 7, 4, palette.plum);
    box(x + 11, y + 23, 6, 12, 11, 2, palette.lilac);
    if (worker) person(x + 17, y + 28, 7, worker, working);
    box(x + 11, y + 33, 7, 12, 2, 8, palette.lilac);
    if (options.mode === 'founding') return;
    const label = worker ? (worker.id === 'ceo' ? `${worker.name} · CEO` : worker.name) : 'Bàn trống';
    const selected = worker && worker.id === options.selectedWorker;
    const location = spot(x + 17, y + 22, 12, 23);
    const [left, top] = iso(x + 17, y + 27, worker ? 34 : 26);
    hit.push({
      ...location,
      action: worker ? 'worker' : 'vacant',
      id: worker?.id ?? String(index),
      key: worker?.id ?? `seat-${index}`,
      type: worker ? 'worker' : 'recruit',
      selected,
      label,
      left,
      top,
    });
    if (selected) {
      const [cx, cy] = iso(x + 17, y + 28, 10);
      selectionCorners(cx, cy, 14 * scale, 13 * scale);
    }
  }

  function couch(x, y, size = 1) {
    box(x, y, 0, 39 * size, 16 * size, 5 * size, palette.lilac);
    for (const n of [3, 14, 25])
      box(x + n * size, y + 4 * size, 5 * size, 10 * size, 10 * size, 2 * size, [
        '#ad96cc',
        '#8c6caa',
        '#795d93',
      ]);
    box(x, y, 5 * size, 39 * size, 3.5 * size, 9 * size, palette.lilac);
    for (const n of [0, 35])
      box(x + n * size, y + 2 * size, 5 * size, 4 * size, 13.5 * size, 6 * size, palette.lilac);
    box(x + 30 * size, y + 5 * size, 7 * size, 4.2 * size, 5 * size, 2.6 * size, palette.coral);
  }

  function bookcase(x, y) {
    box(x, y, 0, 26, 10, 3, palette.oak);
    for (let level = 0; level < 3; level++) {
      const z = 3 + level * 9;
      for (let j = 0; j < 5; j++) {
        const options = [palette.coral, palette.lilac, palette.green, palette.light];
        box(
          x + 2 + j * 4.5,
          y + 4,
          z,
          3.1,
          5,
          4 + ((level + j * 3) % 4),
          options[(j + level) % options.length],
        );
      }
      box(x, y, z + 7.5, 26, 10, 1.5, palette.oak);
    }
    for (const i of [0, 24.5]) box(x + i, y, 1, 1.5, 10, 29, palette.oak);
  }

  function print(x, y, z, k = 0) {
    poly(
      [
        [x, y, z],
        [x + 11, y, z],
        [x + 11, y, z + 14],
        [x, y, z + 14],
      ],
      '#ae829b',
    );
    poly(
      [
        [x + 1, y + 0.25, z + 1],
        [x + 10, y + 0.25, z + 1],
        [x + 10, y + 0.25, z + 13],
        [x + 1, y + 0.25, z + 13],
      ],
      '#f5e0d3',
    );
    poly(
      [
        [x + 2, y + 0.5, z + 3],
        [x + 6, y + 0.5, z + 9],
        [x + 9, y + 0.5, z + 3],
      ],
      k ? '#ad9bc5' : '#d99882',
    );
    oval(x + 7, y + 0.45, z + 10, 1.1, 1.1, k ? '#dc9d8e' : '#b39ac5');
  }

  function spot(x, y, z, r) {
    const [u, v] = iso(x, y, z);
    return { u, v, radius: r * scale };
  }

  function streetTree(x, y, size = 1) {
    oval(x + 3, y + 3, -20, 15 * size, 6 * size, '#59496138');
    box(x - 1.5, y - 1.5, -20, 3, 3, 16 * size, ['#a28488', '#775d78', '#694f69']);
    oval(x, y, 9 * size - 10, 8 * size, 10 * size, '#668879', -0.12);
    oval(x - 3, y - 1, 11 * size - 10, 6 * size, 7 * size, '#85a78a', -0.22);
    oval(x - 5, y - 1, 14 * size - 10, 3 * size, 4 * size, '#aac196', -0.25);
  }

  function selectionCorners(x, y, width, height) {
    ctx.beginPath();
    for (const [sx, sy] of [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ]) {
      const px = x + sx * width,
        py = y + sy * height;
      ctx.moveTo(px - sx * Math.min(10, width * 0.43), py);
      ctx.lineTo(px, py);
      ctx.lineTo(px, py - sy * Math.min(10, height * 0.43));
    }
    ctx.strokeStyle = '#e98177';
    ctx.lineWidth = Math.max(1.6, scale * 0.87);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.lineCap = 'butt';
  }

  function starterDoor(x, y) {
    const inner = [
      [x + 1, y, 1],
      [x + 1, y + 12, 1],
      [x + 1, y + 12, 28],
      [x + 1, y, 28],
    ];
    poly(
      [
        [x + 2, y - 1, 0],
        [x + 2, y + 13, 0],
        [x + 2, y + 13, 30],
        [x + 2, y - 1, 30],
      ],
      '#917c9f',
    );
    poly(inner, '#c0c6da');
    line(
      [
        [x + 2, y + 1, 7],
        [x + 2, y + 11, 17],
      ],
      '#eee0dc',
      2.2,
    );
    poly(
      [
        [x + 2.2, y + 14, 13],
        [x + 2.2, y + 30, 13],
        [x + 2.2, y + 30, 20],
        [x + 2.2, y + 14, 20],
      ],
      '#857197',
    );
    const [px, py] = iso(x + 2.3, y + 22, 16.3);
    ctx.save();
    ctx.translate(px, py);
    ctx.transform(1, -0.51, 0, 1, 0, 0);
    ctx.font = `700 ${4.1 * scale}px Be, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff0e9';
    ctx.fillText('28 m²', 0, 0);
    ctx.restore();
    poly(
      [
        [x + 10, y + 1, -18.7],
        [x + 10, y + 5, -18.7],
        [x + 15, y + 5, -18.7],
        [x + 15, y + 9, -18.7],
        [x + 10, y + 9, -18.7],
        [x + 10, y + 13, -18.7],
        [x + 3, y + 7, -18.7],
      ],
      '#eeaf9b',
      '#fff0e4',
    );
  }

  function office() {
    const founding = options.mode === 'founding';
    const level = game?.office ?? 0;
    const sx = 160 + level * 30,
      sy = 127 + level * 24,
      wall = 65;
    box(-25, -25, -25, sx + 51, sy + 50, 5, ['#b7a1bc', '#92779e', '#846b90']);
    box(-17, -17, -20, sx + 34, sy + 34, 1, ['#ccbac7', '#a489a5', '#927c9a']);
    for (let i = 1; i < 6; i++) {
      const x = (sx / 6) * i;
      const y = (sy / 6) * i;
      line(
        [
          [x, sy + 3, -18.8],
          [x, sy + 17, -18.8],
        ],
        '#aa91ad88',
        0.55,
      );
      line(
        [
          [sx + 3, y, -18.8],
          [sx + 17, y, -18.8],
        ],
        '#aa91ad88',
        0.55,
      );
    }
    streetTree(-13, 38, 1.1);
    streetTree(42, -15, 0.93);
    box(-8, -8, -15, sx + 16, sy + 16, 4, ['#d8c6da', '#bbaac7', '#a498bc']);
    box(-5, -5, -11, sx + 10, sy + 10, 9, ['#f1d9df', '#c9a8bd', '#b69cb8']);
    box(0, 0, -3, sx, sy, 3, ['#f3d7b9', '#ca9d93', '#b88d96']);

    const floor = ['#edcaac', '#f4d5b6', '#efd0ae', '#f6d7b8', '#eecbac'];
    for (let u = 0; u < sx; u += 7) {
      let offset = (u % 3) * 9 + 16;
      for (let v = 0; v < sy;) {
        const d = Math.min(v === 0 ? offset : 29, sy - v);
        box(
          u,
          v,
          0,
          Math.min(7, sx - u),
          d,
          0.05,
          [floor[(u + v * 3) % floor.length], floor[0], floor[0]],
          '#bb8c782d',
        );
        v += d;
      }
    }
    const sunlight = ctx.createLinearGradient(ox - 105 * scale, oy, ox + 90 * scale, oy + 110 * scale);
    sunlight.addColorStop(0, '#fff9deaa');
    sunlight.addColorStop(1, '#f9b79a05');
    poly(
      [
        [0, 7, 0.1],
        [0, 61, 0.1],
        [71, 116, 0.1],
        [94, 84, 0.1],
      ],
      sunlight,
    );
    for (const pos of [16, 33, 50])
      line(
        [
          [0, pos, 0.12],
          [76, pos + 53, 0.12],
        ],
        '#b28caa23',
        1.1,
      );

    box(-4, 0, 0, 4, sy, wall, ['#f9e5e2', '#c8a8bc', '#dac5df']);
    box(-4, -4, 0, sx + 4, 4, wall, ['#fff2ea', '#eedbda', '#e1c6cb']);
    box(-3, 0, 0, 4, sy, 3, palette.cream);
    box(0, -3, 0, sx, 4, 3, palette.light);

    windowOnX(10, 65, 56);
    windowOnX(84, sy - 96, 56);
    print(17, 1, 34);
    print(31, 1, 30, 1);
    windowOnY(sx - 63, 41, 54);
    poly(
      [
        [47, 0.6, 45],
        [86, 0.6, 45],
        [86, 0.6, 57],
        [47, 0.6, 57],
      ],
      '#9177a6',
    );
    const logoPoint = iso(65, 1, 51);
    ctx.save();
    ctx.translate(...logoPoint);
    ctx.transform(1, 0.51, 0, 1, 0, 0);
    ctx.font = `700 ${4.8 * scale}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff1e7';
    ctx.fillText((game?.name || options.previewName || 'Xưởng Mây').toUpperCase().slice(0, 13), 0, 0);
    ctx.restore();

    const objects = [];
    const add = (order, draw) => objects.push({ order, draw });
    if (!founding) {
      rug(sx - 72, 77, 58, 36, '#b08bb4');
      rug(12, sy - 29, 49, 22, '#dfabac');
    }
    add(19, () => plant(9, 11, 0.9));
    if (!founding) {
      add(127, () => plant(8, sy - 11, 1.04));
      add(sx - 10, () => plant(sx - 13, 7, 1.05));
      add(sx + sy - 16, () => plant(sx - 8, sy - 8, 0.83));
      add(62, () => bookcase(40, 10));
      add(sx - 14 + 78, () => couch(sx - 69, 79, 1.12));
      add(sx - 41 + 104, () => {
        box(sx - 57, 102, 0, 24, 9, 7, palette.light);
        box(sx - 54, 104, 7, 9, 4, 0.9, palette.coral);
        box(sx - 39, 104, 7, 3, 3, 3, palette.cream);
      });
      add(37 + sy - 11, () => {
        box(17, sy - 23, 0, 37, 13, 10, palette.cream);
        box(17, sy - 23, 10, 37, 13, 2, palette.oak);
        box(23, sy - 19, 12, 7, 6, 11, palette.plum);
        box(24, sy - 18, 22, 5, 2, 1, palette.light);
        box(34, sy - 19, 12, 3, 3, 3, palette.coral);
        box(40, sy - 19, 12, 3, 3, 3, palette.lilac);
        plant(49, sy - 18, 0.32);
      });
    }

    const workers = game ? [game.ceo, ...game.staff] : [];
    const desks = [
      [53, 43],
      [106, 28],
      [25, 66],
      [139, 15],
      [92, 55],
      [53, 83],
      [177, 29],
      [137, 55],
      [104, 91],
      [22, 116],
      [197, 60],
      [161, 89],
      [112, 121],
      [55, 132],
    ];
    const visible = [3, 6, 10, 14][level];
    if (founding) add(98, () => desk(73, 26, 0));
    for (const [index, [x, y]] of desks.slice(0, founding ? 0 : visible).entries())
      add(x + y + 27, () => desk(x, y, index, workers[index]));
    objects.sort((a, b) => a.order - b.order).forEach(({ draw }) => draw());

    poly(
      [
        [0, sy, -0.7],
        [sx, sy, -0.7],
        [sx, sy, 1.5],
        [0, sy, 1.5],
      ],
      '#ffdfd3',
    );
    poly(
      [
        [sx, 0, -0.7],
        [sx, sy, -0.7],
        [sx, sy, 1.5],
        [sx, 0, 1.5],
      ],
      '#e6babe',
    );
    if (founding) starterDoor(sx, 58);
    streetTree(12, sy + 16, 0.8);
    streetTree(sx - 15, sy + 17, 1.05);
    streetTree(sx + 17, sy - 18, 0.7);
  }

  function draw(now) {
    pending = 0;
    if (!width || !height) return;
    time = now / 1000;
    ctx.clearRect(0, 0, width, height);
    hit = [];
    const level = game?.office ?? 0;
    const isFounding = options.mode === 'founding';
    const open = options.panelOpen;
    const narrow = width <= 570 && height >= width;
    const fittedPanel = isFounding
      ? Math.min(445, Math.max(345, width * 0.28))
      : open
        ? Math.min(410, Math.max(286, width * 0.23))
        : 0;
    const reserve = narrow ? 0 : width <= 760 ? Math.min(fittedPanel, width * 0.46) : fittedPanel;
    const fieldWidth = width - reserve;
    const upper = narrow && isFounding ? 5 : 68;
    const lower =
      narrow && isFounding ? Math.min(168, height * 0.23) : narrow && open ? height * 0.53 : height - 59;
    const fieldHeight = Math.max(125, lower - upper);
    if (view === 'office') {
      const spanX = 338 + level * 54;
      const spanY = 263 + level * 27;
      scale = Math.min((fieldWidth * 0.94) / spanX, fieldHeight / spanY) * zoom;
      ox = fieldWidth * 0.5 - (33 + level * 6) * scale * 0.5;
      oy = upper + (fieldHeight - spanY * scale) / 2 + 69 * scale;
      oval(92 + level * 15, 73 + level * 12, -24, 128 + level * 24, 43, '#3f315553');
      office();
      const staffCount = game?.staff.length ?? 0;
      const labels = hit.filter(
        ({ type, id, selected }) =>
          (type === 'worker' && (id === 'ceo' || selected || staffCount < 3)) || hover === id,
      );
      showMarkers(labels);
    } else {
      scale =
        (narrow ? Math.min(1.02, width / 365) : Math.min(1.95, Math.min(fieldWidth / 680, height / 430))) *
        zoom;
      const [centerX, centerY] = cityDistrictCenter(options.district ?? level);
      ox = fieldWidth * 0.5 - (centerX - centerY) * scale + cameraX;
      oy =
        height * (narrow && open ? 0.34 : (options.district ?? level) === 0 ? 0.42 : 0.49) -
        ((centerX + centerY) * 0.51 - 18) * scale +
        cameraY;
      hit = drawCity({
        box,
        oval,
        poly,
        line,
        iso,
        scale,
        width,
        height,
        game,
        selected: options.selectedPlace,
        district: options.district,
      }).map((marker) => ({ ...marker, action: 'building', id: marker.key }));
      showMarkers(hit);
    }
  }

  function requestDraw() {
    if (!pending) pending = requestAnimationFrame(draw);
  }
  function resize() {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    width = w;
    height = h;
    const density = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * density);
    canvas.height = Math.round(h * density);
    ctx.setTransform(density, 0, 0, density, 0, 0);
    requestDraw();
  }
  function targetAt(event) {
    const rect = canvas.getBoundingClientRect();
    let closest,
      distance = Infinity;
    for (const item of hit) {
      const d = Math.hypot(event.clientX - rect.x - item.u, event.clientY - rect.y - item.v);
      if (d <= item.radius && d < distance) {
        distance = d;
        closest = item;
      }
    }
    return closest;
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (view !== 'city' || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: cameraX, startY: cameraY };
    dragged = false;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (drag?.id === event.pointerId) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (dragged || Math.hypot(dx, dy) > 7) {
        dragged = true;
        cameraX = Math.max(-535 * scale, Math.min(535 * scale, drag.startX + dx));
        cameraY = Math.max(-220 * scale, Math.min(275 * scale, drag.startY + dy));
        canvas.style.cursor = 'grabbing';
        requestDraw();
      }
      return;
    }
    const target = targetAt(event);
    hover = view === 'office' ? target?.id : null;
    canvas.style.cursor = target ? 'pointer' : view === 'city' ? 'grab' : 'default';
    if (view === 'office') requestDraw();
  });
  canvas.addEventListener('pointerleave', () => {
    hover = null;
    if (view === 'office') requestDraw();
  });
  const stopDrag = () => {
    drag = null;
    canvas.style.cursor = view === 'city' ? 'grab' : 'default';
  };
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);
  canvas.addEventListener('click', (event) => {
    if (dragged) {
      dragged = false;
      return;
    }
    const target = targetAt(event);
    if (target) activate(target.action, target.id);
  });
  new ResizeObserver(resize).observe(canvas);
  function animate(now) {
    if (!reduce.matches && view === 'office' && !document.hidden && now - lastFrame > 105) {
      requestDraw();
      lastFrame = now;
    }
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
  return {
    update(next, nextView, nextOptions = {}) {
      if (
        nextView !== view ||
        next?.office !== game?.office ||
        nextOptions.district !== options.district ||
        nextOptions.mode !== options.mode
      ) {
        zoom = 1;
        cameraX = 0;
        cameraY = 0;
        dragged = false;
      }
      game = next;
      view = nextView;
      options = nextOptions;
      hover = null;
      requestDraw();
    },
    zoom(step) {
      if (step === 0) {
        zoom = 1;
        cameraX = 0;
        cameraY = 0;
      } else zoom = Math.max(0.68, Math.min(1.75, zoom + step));
      requestDraw();
    },
  };
}
