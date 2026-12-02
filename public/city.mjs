import { COMPANY_COLORS, PARTNERS } from './catalog.mjs';

const PLOT = 70;
const PITCH = 90;
const BLOCKS = 6;
const LIMIT = BLOCKS * PITCH;
const SITES = [
  [2, 1],
  [4, 2],
  [2, 4],
  [5, 4],
];
const PARTNER_SITES = [
  [1, 2],
  [2, 2],
  [3, 1],
  [5, 1],
  [2, 3],
  [1, 5],
];
const LANDMARKS = [
  { tile: [1, 1], name: 'Công viên Gió Mới' },
  { tile: [4, 1], name: 'Ga Sáng Tạo' },
  { tile: [1, 4], name: 'Thư viện Trung Tâm' },
  { tile: [4, 5], name: 'Bến Vịnh Mây' },
];
const MATERIAL = {
  rose: ['#f7e6df', '#ddc0cb', '#c6a9be', '#b57f8d', '#eee4ed'],
  lilac: ['#f3e6ed', '#d8bdd9', '#bda6cc', '#8c75a2', '#cfcce0'],
  blue: ['#eef0ee', '#c6cfdf', '#a7b5d0', '#7e8cb1', '#d7e5ef'],
  clay: ['#ffecd9', '#e2c7bd', '#c6a9ad', '#c08a7f', '#f8e6d9'],
  sage: ['#ecebdc', '#c8d4be', '#aabda8', '#839b8c', '#e1e7dc'],
};
const THEME = [
  { paving: '#ecddd9', path: '#e8d9d6', lawn: '#c5cdb1', accent: '#c58d8c' },
  { paving: '#e6d7e8', path: '#e9dbea', lawn: '#c2c9b9', accent: '#a389bd' },
  { paving: '#e3ddea', path: '#e9e2e8', lawn: '#c7cebd', accent: '#8b9cba' },
  { paving: '#dedde8', path: '#eadfdf', lawn: '#bfcec2', accent: '#86a5b1' },
];
const PARTNER_KEYS = Object.keys(PARTNERS);
const PARTNER_DESIGN = [
  { tone: 'rose', height: 18, roof: 'flat', awning: true },
  { tone: 'clay', height: 12, roof: 'gable', awning: true },
  { tone: 'blue', height: 28, roof: 'flat' },
  { tone: 'sage', height: 22, roof: 'shed' },
  { tone: 'lilac', height: 47, roof: 'roofGarden' },
  { tone: 'blue', height: 53, roof: 'flat' },
];

export function cityDistrictCenter(level = 0) {
  return LANDMARKS[level].tile.map((coordinate) => coordinate * PITCH + PLOT / 2);
}

export function drawCity({ box, oval, poly, line, iso, scale, width, height, game, selected }) {
  const markers = [];
  const road = '#9d8ba8';
  const roadLine = '#ede1e8bc';
  const water = '#8babc6';
  const edge = -13;
  const sidewalk = LIMIT - 10;

  function slab(x, y, w, d, color, z = 0) {
    poly(
      [
        [x, y, z],
        [x + w, y, z],
        [x + w, y + d, z],
        [x, y + d, z],
      ],
      color,
    );
  }

  function block(x, y, z, w, d, h, top, front, side) {
    box(x, y, z, w, d, h, [top, front, side]);
  }

  function tree(x, y, size = 1, pink = false) {
    oval(x + 3, y + 1.7, 2.3, 6.4 * size, 3 * size, '#5c546e3a');
    block(x - 0.8, y - 0.8, 2, 1.6, 1.6, 6 * size, '#aa9297', '#8f7682', '#795f72');
    const [shade, light, leaf] = pink ? ['#ad869e', '#cb9db5', '#ddbbc9'] : ['#748f81', '#91a68a', '#acb998'];
    oval(x, y, 8.7 * size, 4.5 * size, 5.2 * size, shade);
    oval(x - 0.7, y, 10.1 * size, 3.6 * size, 4.1 * size, light, -0.27);
    oval(x - 1.2, y, 11.5 * size, 2.2 * size, 2.3 * size, leaf);
  }

  function lamp(x, y) {
    block(x - 0.6, y - 0.6, 1.8, 1.2, 1.2, 9, '#93849b', '#84728f', '#6b5b78');
    block(x - 1.3, y - 1.3, 9.1, 2.6, 2.6, 2.2, '#f8e7d1', '#edc7b8', '#cba9b7');
  }

  function bench(x, y) {
    block(x, y, 2, 8, 2.5, 1.2, '#e7b794', '#b98d81', '#af8491');
    block(x, y + 0.2, 3.2, 8, 0.9, 1.7, '#f4c4a0', '#bc8d87', '#a47c8c');
  }

  function fountain(x, y, size = 1) {
    oval(x, y, 2, 12 * size, 6 * size, '#b7a8bd');
    oval(x, y, 3, 10 * size, 5 * size, '#a4bccc');
    oval(x, y, 4, 8 * size, 3.9 * size, '#bdd4dd');
    oval(x, y, 6, 3 * size, 1.8 * size, '#e6eced');
  }

  function garden(x, y, theme, style = 'park') {
    slab(x + 5, y + 5, 59, 59, theme.lawn, 1.8);
    slab(x + 28, y + 5, 13, 59, theme.path, 1.85);
    slab(x + 5, y + 28, 59, 13, theme.path, 1.9);
    if (style === 'plaza') fountain(x + 34, y + 34);
    else {
      oval(x + 34, y + 34, 2.2, 9, 4.6, '#d9beb7');
      oval(x + 34, y + 34, 2.6, 7, 3.2, '#aeb69c');
      tree(x + 34, y + 34, 1.08);
    }
    for (const [u, v] of [
      [12, 12],
      [51, 12],
      [14, 51],
      [52, 51],
    ])
      tree(x + u, y + v, 0.83, style === 'plaza' && u === 51);
    bench(x + 18, y + 37);
    bench(x + 47, y + 29);
    lamp(x + 8, y + 32);
    lamp(x + 58, y + 32);
  }

  function sidePanel(x, y, z, w, h, trim, glass, axis) {
    if (axis === 'front') {
      poly(
        [
          [x, y, z],
          [x + w, y, z],
          [x + w, y, z + h],
          [x, y, z + h],
        ],
        trim,
      );
      poly(
        [
          [x + 1, y + 0.04, z + 1],
          [x + w - 1, y + 0.04, z + 1],
          [x + w - 1, y + 0.04, z + h - 1],
          [x + 1, y + 0.04, z + h - 1],
        ],
        glass,
      );
      line(
        [
          [x + w / 2, y + 0.09, z + 1],
          [x + w / 2, y + 0.09, z + h - 1],
        ],
        trim,
        0.8,
      );
    } else {
      poly(
        [
          [x, y, z],
          [x, y + w, z],
          [x, y + w, z + h],
          [x, y, z + h],
        ],
        trim,
      );
      poly(
        [
          [x + 0.04, y + 1, z + 1],
          [x + 0.04, y + w - 1, z + 1],
          [x + 0.04, y + w - 1, z + h - 1],
          [x + 0.04, y + 1, z + h - 1],
        ],
        glass,
      );
      line(
        [
          [x + 0.09, y + w / 2, z + 1],
          [x + 0.09, y + w / 2, z + h - 1],
        ],
        trim,
        0.8,
      );
    }
  }

  function awning(x, y, z, width, trim) {
    for (let i = 0; i < 6; i++) {
      const x0 = x + (width * i) / 6;
      const x1 = x + (width * (i + 1)) / 6;
      const color = i % 2 === 0 ? trim : '#ead4d4';
      poly(
        [
          [x0, y, z],
          [x1, y, z],
          [x1, y + 4, z - 2.3],
          [x0, y + 4, z - 2.3],
        ],
        color,
      );
    }
  }

  function building(x, y, spec) {
    const { tone = 'rose', height: h = 18, roof = 'flat', w = 38, d = 32, canopy, awning: hasAwning } = spec;
    const [top, face, side, trim, glass] = MATERIAL[tone];
    const bx = x + (PLOT - w) / 2;
    const by = y + (PLOT - d) / 2;
    const z = 1.8;
    slab(bx + 3, by + 4, w + 5, d + 6, '#71608327', 1.65);
    block(bx, by, z, w, d, h, top, face, side);

    for (let floor = z + 10; floor + 4 <= h + z; floor += 9) {
      for (let dx = 4; dx < w - 10; dx += 12)
        sidePanel(bx + dx, by + d + 0.08, floor, 8, 5.4, trim, glass, 'front');
      for (let dy = 4; dy < d - 10; dy += 12)
        sidePanel(bx + w + 0.08, by + dy, floor, 8, 5.4, trim, glass, 'side');
    }
    sidePanel(bx + 3, by + d + 0.1, z + 1, w * 0.3, 7, trim, glass, 'front');
    sidePanel(bx + w * 0.61, by + d + 0.1, z + 1, w * 0.3, 7, trim, glass, 'front');
    sidePanel(bx + w * 0.41, by + d + 0.13, z + 0.2, 6, 8, trim, '#d5ccde', 'front');
    sidePanel(bx + w + 0.1, by + 5, z + 3, d * 0.6, 7, trim, glass, 'side');
    if (hasAwning) awning(bx + 1, by + d + 0.2, z + 10, w - 2, canopy ?? trim);

    const ridge = z + h + 2.3;
    block(bx - 0.6, by - 0.6, z + h, w + 1.2, d + 1.2, 2.3, canopy ?? top, trim, side);
    if (roof === 'gable' || roof === 'shed') {
      const r = bx + (roof === 'gable' ? w / 2 : w * 0.22);
      poly(
        [
          [bx, by + d, ridge],
          [bx + w, by + d, ridge],
          [r, by + d, ridge + 7],
        ],
        face,
      );
      poly(
        [
          [r, by, ridge + 7],
          [r, by + d, ridge + 7],
          [bx + w, by + d, ridge],
          [bx + w, by, ridge],
        ],
        canopy ?? trim,
      );
      poly(
        [
          [bx, by, ridge],
          [r, by, ridge + 7],
          [r, by + d, ridge + 7],
          [bx, by + d, ridge],
        ],
        side,
      );
    } else {
      slab(bx + 2, by + 2, w - 4, d - 4, '#b5a5bf', ridge + 0.1);
      block(bx + 4, by + 4, ridge + 0.13, w * 0.33, d * 0.31, h > 32 ? 4 : 2, top, face, side);
      if (roof === 'roofGarden') {
        block(bx + w - 13, by + 7, ridge + 0.15, 9, 13, 1.1, '#adb8a2', '#9ba59d', '#87928b');
      }
    }
    tree(x + 8, y + 57, 0.62);
    if (h < 33) tree(x + 60, y + 53, 0.64);
    return ridge + (roof === 'gable' || roof === 'shed' ? 7 : 3);
  }

  function smallOffice(x, y, color) {
    const u = x + 11,
      v = y + 12;
    block(u, v, 1.7, 49, 43, 1.5, '#efcba9', '#ceaaa3', '#c3a4b1');
    block(u, v, 3.2, 2, 43, 22, '#f6e7e3', '#c3acd2', '#d3bddb');
    block(u, v, 3.2, 49, 2, 22, '#fff0e8', '#ead9e0', '#dbbfd0');
    sidePanel(u + 2.05, v + 8, 11, 24, 9, '#977fa4', '#c9c7de', 'side');
    sidePanel(u + 34, v + 2.05, 10.3, 11, 8.6, '#937d9f', '#ddd5de', 'front');
    slab(u + 30, v + 26, 13, 10, '#c4a0c3', 3.3);
    block(u + 31, v + 27, 3.4, 12, 5.5, 5.4, '#a58dba', '#7d6797', '#6f5f8a');
    for (const a of [13, 31]) {
      block(u + a, v + 11, 3.3, 12, 7, 4.4, '#f1c99c', '#cfa789', '#b78e87');
      block(u + a + 3, v + 12, 7.8, 5, 1.2, 4, '#847597', '#655577', '#534464');
      block(u + a + 4, v + 22, 3.4, 6, 4, 3.3, color, '#8e7ca5', '#796590');
    }
    tree(x + 6, y + 62, 0.72);
    tree(x + 57, y + 58, 0.56);
    return 26;
  }

  function station(x, y, theme) {
    slab(x + 5, y + 15, 60, 41, theme.path, 1.8);
    for (let i = 0; i < 11; i++) slab(x + 7 + i * 5, y + 38, 2.5, 13, '#baa9bd', 1.9);
    for (const d of [41, 48])
      line(
        [
          [x + 5, y + d, 2],
          [x + 64, y + d, 2],
        ],
        '#907d99',
        1,
      );
    block(x + 13, y + 35, 2, 44, 18, 8, '#dfcbe7', '#c7accf', '#ad92bc');
    block(x + 14, y + 35, 10, 42, 18, 2, '#b497c8', '#9d82b0', '#887699');
    for (let i = 0; i < 5; i++)
      sidePanel(x + 17 + i * 7, y + 53.08, 4.5, 5, 4, '#9276a3', '#d7d1e2', 'front');
    block(x + 10, y + 14, 2, 47, 8, 2, '#d8b8ce', '#bc9cb5', '#a887ab');
    for (const dx of [10, 34, 53]) lamp(x + dx, y + 15);
    for (const dx of [13, 53]) block(x + dx, y + 21, 2, 2, 2, 10, '#b39abb', '#9c82a8', '#877190');
    block(x + 10, y + 19, 11, 47, 7, 2, '#f3dedf', '#caadc5', '#a993b7');
    tree(x + 6, y + 61, 0.62, true);
    tree(x + 61, y + 58, 0.7, true);
    return 14;
  }

  function wharf(x, y, theme) {
    slab(x + 9, y + 8, 53, 54, theme.path, 1.7);
    slab(x + 12, y + 44, 47, 24, '#bec9d5', 1.9);
    block(x + 25, y + 42, 2, 11, 63, 1.4, '#e4c1a8', '#c3a0a5', '#aa899f');
    block(x + 25, y + 92, 2, 28, 7, 1.4, '#dec0b2', '#be9da8', '#ab8d9d');
    for (let offset = 45; offset < 103; offset += 5) {
      line(
        [
          [x + 25, y + offset, 3.45],
          [x + 36, y + offset, 3.45],
        ],
        '#a685984c',
        0.5,
      );
    }
    block(x + 7, y + 14, 2, 18, 20, 6, '#f6e4dd', '#cfbac7', '#aa95b3');
    block(x + 6, y + 13, 8, 20, 22, 1.8, '#9badba', '#8b9eb1', '#7e8e9f');
    bench(x + 41, y + 29);
    for (const [u, v] of [
      [9, 9],
      [55, 12],
      [15, 61],
      [57, 62],
    ])
      tree(x + u, y + v, 0.71);
    for (const [u, v] of [
      [17, 41],
      [47, 41],
      [31, 68],
      [31, 99],
    ])
      lamp(x + u, y + v);
    return 12;
  }

  function civicLibrary(x, y, theme) {
    slab(x + 7, y + 7, 55, 55, theme.path, 1.6);
    block(x + 10, y + 10, 1.7, 50, 38, 2.4, '#f1e4e4', '#d3c3d4', '#beaeca');
    block(x + 12, y + 11, 4.1, 46, 34, 21, '#f3e9eb', '#d6ccdd', '#b7b1ca');
    block(x + 16, y + 13, 25.1, 38, 30, 6, '#e7ddec', '#cbbdd7', '#aaaac4');
    for (const offset of [15, 25, 35, 45, 53]) {
      block(x + offset, y + 44, 4.1, 2.5, 2.5, 18, '#faece8', '#e7d8e6', '#c6b8cd');
    }
    sidePanel(x + 29, y + 44.1, 4.2, 10, 9, '#9187ab', '#d1cce0', 'front');
    sidePanel(x + 58.1, y + 20, 13, 15, 8, '#9187ab', '#d1cce0', 'side');
    fountain(x + 35, y + 56, 0.64);
    tree(x + 8, y + 58, 0.7, true);
    tree(x + 60, y + 57, 0.71);
    return 31;
  }

  function market(x, y, theme) {
    slab(x + 6, y + 6, 58, 58, theme.path, 1.6);
    for (const [u, v, tone] of [
      [14, 15, '#b89cc8'],
      [42, 15, '#d3a3ad'],
      [14, 42, '#d9b39a'],
      [42, 42, '#a5b7bd'],
    ]) {
      block(x + u, y + v, 2, 14, 10, 5, '#ebd6d6', '#cbb5c4', '#b8a2bb');
      awning(x + u - 1, y + v + 6, 11, 16, tone);
    }
    lamp(x + 34, y + 35);
    tree(x + 7, y + 62, 0.7, true);
    tree(x + 62, y + 61, 0.7);
  }

  function promenade(x, y, theme) {
    slab(x + 6, y + 6, 58, 58, theme.lawn, 1.7);
    slab(x + 6, y + 34, 58, 25, '#e5cbbd', 1.8);
    for (const [u, v] of [[13, 12], [34, 12], [55, 12]]) tree(x + u, y + v, 0.9);
    for (const u of [12, 53]) {
      for (const v of [35, 55]) block(x + u, y + v, 1.8, 2, 2, 12, '#e4c8bd', '#b597a3', '#9a8198');
      block(x + u, y + 34, 13.5, 2.3, 24, 1.6, '#f4dbcc', '#c4a5a6', '#ac929e');
      lamp(x + u, y + 62);
    }
    for (let u = 12; u <= 54; u += 6) {
      block(x + u, y + 34, 15, 1.7, 24, 0.9, '#e9ccc5', '#c8aab0', '#ad929f');
    }
    bench(x + 21, y + 43);
    bench(x + 40, y + 43);
  }

  function walker(x, y, color) {
    oval(x + 2, y + 1, 0.26, 2.8, 1.2, '#6a536941');
    block(x - 1, y - 0.7, 0.2, 2, 1.5, 3.1, '#94869d', '#78647c', '#635166');
    block(x - 1.2, y - 0.9, 3.25, 2.4, 1.8, 2.9, color, color, '#9c7e99');
    oval(x, y, 6.5, 1.35, 1.55, '#d8af9f');
    oval(x, y, 7.25, 1.25, 0.9, '#69526c');
  }

  function emphasize(x, y) {
    for (const [u, v, dx, dy] of [
      [2, 2, 1, 1],
      [68, 2, -1, 1],
      [2, 68, 1, -1],
      [68, 68, -1, -1],
    ]) {
      line(
        [
          [x + u + dx * 11, y + v, 2.05],
          [x + u, y + v, 2.05],
          [x + u, y + v + dy * 11, 2.05],
        ],
        '#f0aa98',
        2.2,
      );
    }
  }

  function mark(x, y, h, key, label, type) {
    const [left, top] = iso(x + PLOT / 2, y + PLOT / 2, h + 6);
    const [u, v] = iso(x + PLOT / 2, y + PLOT / 2, h * 0.53);
    markers.push({ left, top, u, v, radius: 26 * scale, key, label, type, selected: key === selected });
    if (key === selected) emphasize(x, y);
  }

  function parcel(i, j) {
    const x = i * PITCH,
      y = j * PITCH;
    const [u, v] = iso(x + PLOT / 2, y + PLOT / 2);
    if (u < -105 * scale || u > width + 105 * scale || v < -85 * scale || v > height + 115 * scale) return;
    const region = (j >= 3 ? 2 : 0) + (i >= 3 ? 1 : 0);
    const theme = THEME[region];
    block(x + 1, y + 1, 0, 68, 68, 1.55, theme.paving, '#c6b3c6', '#b49fb9');
    slab(x + 5, y + 5, 60, 60, theme.path, 1.59);

    const here = ([a, b]) => a === i && b === j;
    const site = SITES.findIndex(here);
    const landmark = LANDMARKS.findIndex(({ tile }) => here(tile));
    const partner = PARTNER_SITES.findIndex(here);
    if (site === (game?.office ?? 0)) {
      const brand = COMPANY_COLORS[game?.color]?.hex ?? '#a48abd';
      const h =
        site === 0
          ? smallOffice(x, y, brand)
          : building(x, y, {
              tone: site === 1 ? 'lilac' : 'blue',
              height: 18 + site * 10,
              w: 43,
              d: 37,
              roof: 'roofGarden',
              canopy: brand,
            });
      if (game) mark(x, y, h, 'home', game.name, 'home');
    } else if (landmark >= 0) {
      const draw = [
        () => {
          garden(x, y, theme);
          return 11;
        },
        () => station(x, y, theme),
        () => civicLibrary(x, y, theme),
        () => wharf(x, y, theme),
      ][landmark];
      const h = draw();
      if (game) mark(x, y, h, `district-${landmark}`, LANDMARKS[landmark].name, 'district');
    } else if (partner >= 0) {
      const key = PARTNER_KEYS[partner];
      const h = building(x, y, PARTNER_DESIGN[partner]);
      if (game) mark(x, y, h, `partner-${key}`, PARTNERS[key].name, 'partner');
    } else if (site >= 0) {
      building(x, y, { tone: 'lilac', height: 14 + site * 9, w: 41, d: 32, roof: 'roofGarden' });
    } else if ((i === 5 && j === 0) || (i === 0 && j === 1)) {
      market(x, y, theme);
    } else if (region === 3 && j === 5) {
      promenade(x, y, theme);
    } else if ((i * 3 + j * 5 + 2) % 9 === 0) {
      garden(x, y, theme, region >= 2 ? 'plaza' : 'park');
    } else {
      const tones = [
        ['rose', 'clay', 'lilac'],
        ['lilac', 'sage', 'rose'],
        ['blue', 'lilac', 'blue'],
        ['blue', 'sage', 'rose'],
      ][region];
      const h = (region === 2 ? 24 : 12) + ((i * 13 + j * 7) % 18);
      building(x, y, {
        tone: tones[(i + j) % 3],
        height: h,
        w: 28 + ((i + j) % 3) * 6,
        d: 32,
        roof: region === 1 ? 'shed' : h < 20 ? 'gable' : 'flat',
        awning: h < 23,
      });
    }
  }

  function streets() {
    slab(edge, edge, sidewalk - edge, sidewalk - edge, road, -0.2);
    for (let i = 0; i < BLOCKS - 1; i++) {
      const n = i * PITCH + PLOT;
      for (const offset of [1, 19]) {
        line(
          [
            [n + offset, 0, 0.2],
            [n + offset, sidewalk, 0.2],
          ],
          '#b9a8c267',
          0.65,
        );
        line(
          [
            [0, n + offset, 0.2],
            [sidewalk, n + offset, 0.2],
          ],
          '#b9a8c267',
          0.65,
        );
      }
      for (let j = 0; j < BLOCKS; j++) {
        const m = j * PITCH;
        for (const o of [10, 25, 40, 55]) {
          slab(n + 10, m + o, 0.82, 7, roadLine, 0.25);
          slab(m + o, n + 10, 7, 0.82, roadLine, 0.25);
        }
        if ((i + j) % 2 !== 0) continue;
        for (let tile = 0; tile < 4; tile++) {
          slab(n + 4 + 3.6 * tile, m + 65, 2.05, 4, roadLine, 0.31);
          slab(m + 65, n + 4 + 3.6 * tile, 4, 2.05, roadLine, 0.31);
        }
      }
    }
  }

  function waterfront() {
    const start = LIMIT - 12;
    slab(start, edge, 155, LIMIT + 160, water, -2.1);
    slab(edge, start, LIMIT + 160, 155, water, -2.05);
    block(start - 11, edge, -1.7, 11, sidewalk - edge, 2.9, '#ddced9', '#b6aac1', '#a398b6');
    block(edge, start - 11, -1.7, sidewalk - edge, 11, 2.9, '#e2d2d8', '#b6aac1', '#a398b6');
    for (let i = 0; i < 18; i++) {
      const p = i * 28;
      line(
        [
          [start + 15, p + 5, -1.7],
          [start + 29, p + 5, -1.7],
        ],
        '#bfcedda9',
        0.7,
      );
      line(
        [
          [p + 7, start + 20, -1.7],
          [p + 21, start + 20, -1.7],
        ],
        '#bfcedda9',
        0.7,
      );
      if (i % 3 !== 0) continue;
      block(p + 3, start - 5, 1.25, 2.5, 2.2, 3.6, '#cbb2c4', '#a695aa', '#8f7b9b');
      block(start - 5, p + 20, 1.25, 2.5, 2.2, 3.6, '#cbb2c4', '#a695aa', '#8f7b9b');
    }
    const bx = LIMIT - 222;
    const by = start + 26;
    block(bx, by, -1.65, 22, 6, 1.8, '#d4ad99', '#ba929c', '#a0819b');
    block(bx + 5, by + 0.65, 0.15, 10, 4.7, 1.8, '#f7e5d8', '#d9bec6', '#bba4bb');
    block(bx + 8, by + 1.2, 2, 6.1, 3.6, 1.4, '#a1a5bd', '#8f91ac', '#8387a1');
    const sailX = LIMIT - 112;
    const sailY = start + 45;
    oval(sailX + 6, sailY + 3, -1.8, 21, 3.7, '#bcd5de7a');
    block(sailX, sailY, -1.65, 20, 5.5, 1.6, '#d8a2a5', '#b77f95', '#99738e');
    line([[sailX + 10, sailY + 2, 0], [sailX + 10, sailY + 2, 17]], '#876f91', 0.9);
    poly([[sailX + 11, sailY + 2, 16], [sailX + 11, sailY + 2, 2], [sailX + 19, sailY + 2, 2]], '#f5e8df');
    poly([[sailX + 9, sailY + 2, 12], [sailX + 9, sailY + 2, 2], [sailX + 3, sailY + 2, 2]], '#c8b1d2');
  }

  function scooters() {
    for (const [x, y, color] of [
      [105, 79, '#be8d98'],
      [215, 257, '#a8b2c6'],
      [344, 169, '#c794a5'],
      [444, 348, '#e3b19c'],
      [227, 523, '#a99bbf'],
    ]) {
      oval(x + 1.7, y + 1, 0.27, 5, 2.2, '#51425c38');
      block(x, y, 0.35, 7, 2.25, 2.15, color, '#927692', '#746078');
      block(x + 2.5, y + 0.3, 2.5, 3, 1.8, 1.45, '#e3d3dd', '#c6b3c4', '#a28fab');
    }
  }

  waterfront();
  streets();
  scooters();
  for (const [x, y, tone] of [
    [81, 45, '#b99ec6'],
    [76, 154, '#cb9ca8'],
    [262, 217, '#a0b3c4'],
    [433, 254, '#d5b3a4'],
    [532, 338, '#9cb0ad'],
  ]) {
    walker(x, y, tone);
  }
  for (let depth = 0; depth <= (BLOCKS - 1) * 2; depth++) {
    for (let j = 0; j < BLOCKS; j++) {
      const i = depth - j;
      if (i >= 0 && i < BLOCKS) parcel(i, j);
    }
  }
  return markers;
}
