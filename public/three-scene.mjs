import * as THREE from '/engine/three.module.js';

const tilt = 0.51;
const cosTilt = Math.sqrt(1 - tilt * tilt);
const diagonal = Math.SQRT1_2;
const verticalScale = diagonal / cosTilt;
const level = cosTilt * diagonal;
const rise = tilt * diagonal;

export function createMeshPainter(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 5000);
  camera.position.set(level * 2000, tilt * 2000, level * 2000);
  camera.lookAt(0, 0, 0);
  const scene = new THREE.Scene();
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    forceSinglePass: true,
  });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  // Submit faces in the room's authored overlap order, including the painted shadows and glass.
  mesh.frustumCulled = false;
  scene.add(mesh);

  const colors = new Map();
  const colorFor = (css) => {
    if (!colors.has(css)) {
      const alpha = /^#[0-9a-f]{8}$/i.test(css) ? parseInt(css.slice(7), 16) / 255 : 1;
      const color = new THREE.Color(alpha < 1 || css.length === 9 && css[0] === '#' ? css.slice(0, 7) : css);
      colors.set(css, [color.r, color.g, color.b, alpha]);
    }
    return colors.get(css);
  };
  let capacity = 0;
  let count, positions, pigments, width, height, scale, ox, oy, pixel;

  function allocate(size) {
    const geometry = new THREE.BufferGeometry();
    for (const [name, sizePerVertex] of [['position', 3], ['color', 4]]) {
      const data = new Float32Array(size * sizePerVertex);
      geometry.setAttribute(name, new THREE.BufferAttribute(data, sizePerVertex).setUsage(THREE.DynamicDrawUsage));
      if (mesh.geometry.hasAttribute(name)) data.set(mesh.geometry.getAttribute(name).array);
    }
    mesh.geometry.dispose();
    mesh.geometry = geometry;
    positions = geometry.getAttribute('position').array;
    pigments = geometry.getAttribute('color').array;
    capacity = size;
  }
  allocate(8192);

  function triangle(a, b, c, ca, cb = ca, cc = ca) {
    if (count + 3 > capacity) allocate(capacity * 2);
    positions.set(a, count * 3);
    positions.set(b, (count + 1) * 3);
    positions.set(c, (count + 2) * 3);
    pigments.set(ca, count * 4);
    pigments.set(cb, (count + 1) * 4);
    pigments.set(cc, (count + 2) * 4);
    count += 3;
  }

  const world = ([x, y, z = 0]) => [x, z * verticalScale, y];
  const shift = ([x, y, z], dx, dy) => [
    x + dx * diagonal + dy * rise,
    y - dy * cosTilt,
    z - dx * diagonal + dy * rise,
  ];

  function stroke(points, css, weight) {
    const color = colorFor(css);
    for (let index = 1; index < points.length; index++) {
      const a = points[index - 1];
      const b = points[index];
      const dx = (b[0] - a[0] - b[2] + a[2]) * diagonal;
      const dy = (b[0] - a[0] + b[2] - a[2]) * rise - (b[1] - a[1]) * cosTilt;
      const length = Math.hypot(dx, dy);
      if (length < 0.0001) continue;
      const offsetX = -dy * weight * pixel * 0.5 / length;
      const offsetY = dx * weight * pixel * 0.5 / length;
      const p = shift(a, offsetX, offsetY);
      const q = shift(a, -offsetX, -offsetY);
      const r = shift(b, -offsetX, -offsetY);
      const s = shift(b, offsetX, offsetY);
      triangle(p, q, r, color);
      triangle(p, r, s, color);
    }
  }

  return {
    resize(w, h, density) {
      width = w;
      height = h;
      renderer.setPixelRatio(density);
      renderer.setSize(w, h, false);
    },
    begin(nextScale, x, y) {
      scale = nextScale;
      ox = x;
      oy = y;
      pixel = diagonal / scale;
      camera.left = -ox * pixel;
      camera.right = (width - ox) * pixel;
      camera.top = oy * pixel;
      camera.bottom = (oy - height) * pixel;
      camera.updateProjectionMatrix();
      count = 0;
    },
    poly(points, fill, edge) {
      const vertices = points.map(world);
      if (fill) {
        const palette = Array.isArray(fill) ? fill.map(colorFor) : vertices.map(() => colorFor(fill));
        if (vertices.length > 4) {
          const outline = points.map(([x, y, z = 0]) => new THREE.Vector2(x - y, (x + y) * tilt - z));
          for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outline, [])) {
            triangle(vertices[a], vertices[b], vertices[c], palette[a], palette[b], palette[c]);
          }
        } else {
          for (let index = 2; index < vertices.length; index++) {
            triangle(vertices[0], vertices[index - 1], vertices[index], palette[0], palette[index - 1], palette[index]);
          }
        }
      }
      if (edge) stroke([...vertices, vertices[0]], edge, 1);
    },
    line: (points, color, weight = 1) => stroke(points.map(world), color, weight * scale),
    screenLine: (points, color, weight) =>
      stroke(points.map(([x, y]) => shift([0, 0, 0], (x - ox) * pixel, (y - oy) * pixel)), color, weight),
    oval(x, y, z, rx, ry, css, angle = 0) {
      const center = world([x, y, z]);
      const color = colorFor(css);
      const a = Math.cos(angle);
      const b = Math.sin(angle);
      const point = (fraction) => {
        const px = rx * Math.cos(fraction) * diagonal;
        const py = ry * Math.sin(fraction) * diagonal;
        return shift(center, px * a - py * b, px * b + py * a);
      };
      let previous = point(0);
      const segments = rx * scale > 20 ? 24 : 12;
      for (let index = 1; index <= segments; index++) {
        const next = point(index * Math.PI * 2 / segments);
        triangle(center, previous, next, color);
        previous = next;
      }
    },
    render() {
      for (const name of ['position', 'color']) {
        const attribute = mesh.geometry.getAttribute(name);
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, count * attribute.itemSize);
        attribute.needsUpdate = true;
      }
      mesh.geometry.setDrawRange(0, count);
      renderer.render(scene, camera);
    },
  };
}
