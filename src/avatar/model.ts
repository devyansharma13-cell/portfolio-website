import * as THREE from 'three';

type Point = [x: number, y: number, z: number];
type Profile = [y: number, width: number, depth: number, centerZ: number];
type Surface = (point: Point, s: number, t: number) => THREE.Color;

const { clamp, damp, lerp, smoothstep } = THREE.MathUtils;
const tau = Math.PI * 2;
const bell = (value: number, width: number) => Math.exp(-((value / width) ** 2));

const skin = new THREE.Color('#bd7d58');
const blush = new THREE.Color('#d28662');
const shade = new THREE.Color('#94523f');
const mouthWidth = 0.326;
const mouthHeight = (t: number) => 0.448 + 0.008 * t - 0.006 * t * t + 0.004 * bell(Math.abs(t) - 0.32, 0.20);
const mouthTaper = (t: number) => Math.max(0, 1 - t * t) ** 0.71;
const skull: Profile[] = [
  [-0.012, 0.016, 0.021, 0.182],
  [0.032, 0.301, 0.252, 0.164],
  [0.126, 0.487, 0.362, 0.115],
  [0.244, 0.641, 0.454, 0.06],
  [0.39, 0.775, 0.519, 0.001],
  [0.503, 0.809, 0.561, -0.022],
  [0.661, 0.825, 0.609, -0.032],
  [0.82, 0.86, 0.651, -0.027],
  [1.041, 0.942, 0.699, -0.029],
  [1.277, 0.953, 0.712, -0.047],
  [1.511, 0.951, 0.72, -0.06],
  [1.741, 0.927, 0.741, -0.067],
  [1.989, 0.88, 0.739, -0.08],
  [2.222, 0.804, 0.686, -0.096],
  [2.45, 0.653, 0.553, -0.107],
  [2.638, 0.437, 0.38, -0.121],
  [2.738, 0.016, 0.025, -0.131],
];

function profileAt(y: number): Profile {
  const next = skull.findIndex(([height]) => height >= y);
  if (next < 0) return skull[skull.length - 1];
  if (next === 0) return skull[0];

  const a = skull[next - 1];
  const b = skull[next];
  const previous = skull[Math.max(0, next - 2)];
  const following = skull[Math.min(next + 1, skull.length - 1)];
  const length = b[0] - a[0];
  const t = (y - a[0]) / length;
  const curve = (axis: 1 | 2 | 3) => {
    const incoming = (b[axis] - previous[axis]) / (b[0] - previous[0]) * length;
    const outgoing = (following[axis] - a[axis]) / (following[0] - a[0]) * length;
    return lerp(a[axis], b[axis], t * t * (3 - 2 * t))
      + t * (1 - t) * ((1 - t) * incoming - t * outgoing);
  };
  return [y, Math.max(0.001, curve(1)), Math.max(0.001, curve(2)), curve(3)];
}

function faceDepth(x: number, y: number, angle: number, [, , depth, centerZ]: Profile) {
  const front = Math.cos(angle);
  if (front <= 0) return centerZ + depth * front * 1.13;

  const xAbs = Math.abs(x);
  const sockets = -0.123 * bell(xAbs - 0.385, 0.259) * bell(y - 1.208, 0.233);
  const brow = 0.068 * bell(xAbs - 0.362, 0.337) * bell(y - 1.531, 0.169);
  const cheek = 0.086 * bell(xAbs - 0.559, 0.213) * bell(y - 0.949, 0.21);
  const cheekHollow = -0.035 * bell(xAbs - 0.629, 0.21) * bell(y - 0.678, 0.168);
  const jawAngle = 0.055 * bell(xAbs - 0.683, 0.192) * bell(y - 0.404, 0.151);
  const bridge = 0.151 * bell(x, 0.126) * bell(y - 1.093, 0.291);
  const tip = 0.216 * bell(x, 0.171) * bell(y - 0.809, 0.132);
  const wings = 0.076 * bell(xAbs - 0.148, 0.089) * bell(y - 0.761, 0.075);
  const muzzle = 0.055 * bell(x, 0.386) * bell(y - 0.456, 0.169);
  const chin = 0.04 * bell(x, 0.329) * bell(y - 0.165, 0.168);
  const mouthX = x / mouthWidth;
  const lipHeight = y - mouthHeight(mouthX);
  const lips = mouthTaper(mouthX) * (0.027 * bell(lipHeight - 0.027, 0.03)
    + 0.026 * bell(lipHeight + 0.032, 0.041) - 0.014 * bell(lipHeight, 0.015));
  const facePlane = 0.64 - 0.082 * bell(y - 0.413, 0.32);
  return centerZ + depth * front ** facePlane
    + front * (sockets + brow + cheek + cheekHollow + jawAngle + bridge + tip + wings + muzzle + chin + lips);
}

function frontDepth(x: number, y: number, offset = 0) {
  const ring = profileAt(y);
  return faceDepth(x, y, Math.asin(clamp(x / ring[1], -0.999, 0.999)), ring) + offset;
}

function newGeometry(positions: number[], indices: number[], colors?: number[], uv?: number[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (colors) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  if (uv) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function lathe(sample: (angle: number, progress: number) => Point, color: Surface, rows: number, steps: number) {
  const positions = [];
  const indices = [];
  const colors = [];
  const uv = [];
  for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    for (let section = 0; section <= steps; section++) {
      const s = section / steps;
      const angle = s * tau - Math.PI;
      const point = sample(angle, t);
      positions.push(...point);
      const tint = color(point, angle, t);
      colors.push(tint.r, tint.g, tint.b);
      uv.push(s, t);
      if (row === rows || section === steps) continue;
      const a = row * (steps + 1) + section;
      const b = a + steps + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  return newGeometry(positions, indices, colors, uv);
}

function disc(sample: (angle: number, distance: number) => Point, color: Surface, rows: number, steps: number) {
  const positions = [...sample(0, 0)];
  const center = color(positions as Point, 0, 0);
  const colors = [center.r, center.g, center.b];
  const indices = [];
  for (let row = 1; row <= rows; row++) {
    const t = row / rows;
    for (let section = 0; section < steps; section++) {
      const angle = section / steps * tau;
      const point = sample(angle, t);
      positions.push(...point);
      const tint = color(point, angle, t);
      colors.push(tint.r, tint.g, tint.b);
      const a = 1 + (row - 1) * steps + section;
      const b = 1 + (row - 1) * steps + (section + 1) % steps;
      if (row === 1) indices.push(0, a, b);
      else indices.push(a - steps, a, b, a - steps, b, b - steps);
    }
  }
  return newGeometry(positions, indices, colors);
}

function attach(group: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material, shadows = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = shadows;
  group.add(mesh);
  return mesh;
}

function ellipsoid(group: THREE.Group, point: Point, size: Point, material: THREE.Material) {
  const mesh = attach(group, new THREE.SphereGeometry(1, 32, 20), material, false);
  mesh.position.set(...point);
  mesh.scale.set(...size);
  return mesh;
}

function pigmentTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 768;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.fillStyle = 'white';
  context.fillRect(0, 0, canvas.width, canvas.height);

  const yMin = skull[0][0];
  const yMax = skull[skull.length - 1][0];
  let seed = 353;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const pigmentLeft = Math.floor(canvas.width * 0.388);
  const pigmentTop = Math.floor((yMax - 0.56) / (yMax - yMin) * canvas.height);
  const lipPigment = context.getImageData(pigmentLeft, pigmentTop, Math.ceil(canvas.width * 0.224),
    Math.ceil(0.32 / (yMax - yMin) * canvas.height));
  for (let row = 0; row < lipPigment.height; row++) {
    const y = yMax - (pigmentTop + row + 0.5) / canvas.height * (yMax - yMin);
    const [, width] = profileAt(y);
    for (let col = 0; col < lipPigment.width; col++) {
      const theta = ((pigmentLeft + col + 0.5) / canvas.width - 0.5) * tau;
      const t = width * Math.sin(theta) / mouthWidth;
      if (Math.abs(t) >= 1) continue;
      const lip = y - mouthHeight(t);
      const taper = mouthTaper(t);
      const cupid = 0.006 * bell(Math.abs(t) - 0.29, 0.204);
      const tint = 0.165 * bell(lip - 0.02 - cupid, 0.02 * taper + 0.003) * taper
        + 0.084 * bell(lip + 0.029, 0.023 * taper + 0.004) * taper;
      const crease = 0.75 * bell(lip + 0.001, 0.0076 * taper + 0.0018) * taper;
      const offset = (row * lipPigment.width + col) * 4;
      lipPigment.data[offset] = Math.round(255 * (1 - 0.28 * tint - 0.48 * crease));
      lipPigment.data[offset + 1] = Math.round(255 * (1 - 0.68 * tint - 0.78 * crease));
      lipPigment.data[offset + 2] = Math.round(255 * (1 - 0.66 * tint - 0.82 * crease));
    }
  }
  context.putImageData(lipPigment, pigmentLeft, pigmentTop);

  function cluster(x: number, y: number, width: number, height: number, count: number) {
    for (let index = 0; index < count; index++) {
      const angle = random() * tau;
      const distance = Math.sqrt(random());
      const cx = x + Math.cos(angle) * distance * width;
      const cy = y + Math.sin(angle) * distance * height;
      const ring = profileAt(cy);
      const u = Math.asin(clamp(cx / ring[1], -1, 1)) / tau + 0.5;
      const v = (yMax - cy) / (yMax - yMin);
      const radius = (0.58 + random() ** 2 * 1.42) * (1 - 0.28 * distance);
      context!.fillStyle = 'rgba(115,61,36,' + (0.16 + random() * 0.40) * (1 - 0.48 * distance) + ')';
      context!.beginPath();
      context!.ellipse(u * canvas.width, v * canvas.height, radius, radius * (0.75 + random() * 0.55), angle, 0, tau);
      context!.fill();
    }
  }

  cluster(0, 0.995, 0.232, 0.265, 117);
  cluster(-0.445, 0.966, 0.266, 0.141, 82);
  cluster(0.467, 0.978, 0.27, 0.143, 77);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeFace(head: THREE.Group) {
  const yMin = skull[0][0];
  const yMax = skull[skull.length - 1][0];
  const flesh = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    map: pigmentTexture(),
    roughness: 0.64,
    clearcoat: 0.08,
    clearcoatRoughness: 0.7,
    envMapIntensity: 0.44,
  });
  const surface = lathe((angle, t) => {
    const y = lerp(yMin, yMax, t);
    const ring = profileAt(y);
    const x = ring[1] * Math.sin(angle);
    return [x, y, faceDepth(x, y, angle, ring)];
  }, ([x, y], angle) => {
    const front = Math.max(0, Math.cos(angle));
    const warmth = 0.57 * bell(Math.abs(x) - 0.51, 0.268) * bell(y - 0.918, 0.218)
      + 0.47 * bell(x, 0.224) * bell(y - 0.85, 0.183);
    const eyeTint = 0.29 * bell(Math.abs(x) - 0.389, 0.263) * bell(y - 1.211, 0.153);
    const underChin = 0.18 * (1 - smoothstep(y, 0.037, 0.292)) * (1 - 0.39 * front);
    const cheekPlane = 0.054 * bell(Math.abs(x) - 0.647, 0.203) * bell(y - 0.677, 0.179);
    const contour = underChin + (1 - front) * 0.17 + (eyeTint + cheekPlane) * front;
    return skin.clone().lerp(shade, contour).lerp(blush, warmth * front);
  }, 144, 160);
  attach(head, surface, flesh);
}

function makeEye(head: THREE.Group, side: number) {
  const x = side * 0.372;
  const y = 1.218 + side * 0.007;
  const eye = new THREE.Group();
  eye.position.set(x, y, 0);
  head.add(eye);
  const eyeScaleX = 0.315;
  const eyeTop = 0.165;
  const eyeBottom = 0.179;
  const flesh = new THREE.Color('#a86a52');
  const lid = new THREE.Color('#935946');
  const lash = new THREE.Color('#22161a');
  const eyeWhite = new THREE.Color('#f2e5d5');
  const eyeShade = new THREE.Color('#9e8588');

  function eyeDepth(u: number, v: number) {
    const radius = Math.hypot(u / eyeScaleX, v / 0.182);
    return frontDepth(x + u, y + v, 0.006 + 0.131 * Math.max(0, 1 - radius * radius) ** 1.6);
  }

  const globe = disc((angle, radius) => {
    const h = Math.cos(angle);
    const v = Math.sin(angle);
    const u = h * eyeScaleX * radius;
    const dy = v * (v >= 0 ? eyeTop : eyeBottom) * radius * (1 - 0.15 * Math.abs(h)) + u * side * 0.102;
    return [u, dy, eyeDepth(u, dy)];
  }, ([, dy], angle, distance) => {
    const up = smoothstep(Math.sin(angle), -0.23, 0.46);
    const white = eyeWhite.clone().lerp(eyeShade,
      smoothstep(distance, 0.51, 0.9) * (0.20 + 0.39 * up) + smoothstep(dy, 0.045, 0.169) * 0.21);
    const boundary = 0.889 - up * 0.025;
    if (distance < boundary) return white.lerp(lash, smoothstep(distance, boundary - 0.034, boundary));
    const crease = lash.clone().lerp(lid, (1 - up) * 0.30);
    const rim = skin.clone().lerp(flesh, (0.33 + up * 0.32) * Math.sin(distance * Math.PI * 0.7));
    return crease.lerp(rim, smoothstep(distance, 0.903, 0.968)).lerp(skin, smoothstep(distance, 0.965, 1));
  }, 46, 72);
  attach(eye, globe, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.56, envMapIntensity: 0.33 }), false)
    .receiveShadow = true;

  const iris = new THREE.Group();
  eye.add(iris);
  const irisDark = new THREE.Color('#1f1010');
  const irisAmber = new THREE.Color('#59301d');
  const irisAccent = new THREE.Color('#774626');
  const pupil = new THREE.Color('#0e0a0c');
  const irisSize = 0.136;
  const irisGeometry = disc((angle, distance) => [
    Math.cos(angle) * distance * irisSize,
    Math.sin(angle) * distance * irisSize * 0.95,
    0.009 + 0.025 * (1 - distance * distance),
  ], (_point, angle, distance) => {
    if (distance < 0.646) return pupil;
    const grain = Math.sin(angle * 29 + distance * 7) * Math.sin(angle * 17 - distance * 4)
      + 0.32 * Math.sin(angle * 51 + distance * 14);
    const amber = irisAmber.clone().lerp(irisAccent, clamp(0.24 + grain * 0.23, 0, 1));
    return irisDark.clone().lerp(amber,
      smoothstep(distance, 0.647, 0.719) * (1 - smoothstep(distance, 0.85, 1)) * (0.81 + 0.16 * Math.sin(angle)));
  }, 38, 96);
  attach(iris, irisGeometry, new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.4, clearcoat: 0.16, clearcoatRoughness: 0.35, envMapIntensity: 0.18,
    specularIntensity: 0.42,
  }), false).receiveShadow = true;

  const warmGlint = new THREE.MeshBasicMaterial({ color: '#fff6e9' });
  const blueGlint = new THREE.MeshBasicMaterial({ color: '#cacde4' });
  const glint = ellipsoid(iris, [0.041, 0.052, 0.034], [0.015, 0.011, 0.004], warmGlint);
  glint.rotation.z = -0.43;
  ellipsoid(iris, [0.053, 0.036, 0.033], [0.006, 0.006, 0.003], warmGlint);
  ellipsoid(iris, [-0.055, -0.047, 0.033], [0.015, 0.005, 0.003], blueGlint).rotation.z = 0.42;

  return {
    pose(gazeX: number, gazeY: number, open: number) {
      const u = -side * 0.015 + gazeX * 0.057;
      const v = 0.002 + gazeY * 0.015;
      eye.scale.y = open;
      eye.position.y = y + (1 - open) * -0.048;
      const localSlope = (eyeDepth(u + 0.014, v) - eyeDepth(u - 0.014, v)) / 0.028;
      iris.rotation.y = -Math.atan(localSlope) * 0.61;
      iris.position.set(u, v, eyeDepth(u, v) + 0.011);
    },
  };
}

function sculptStrand(points: Point[], width: number, depth: number, tint: THREE.Color, taper = 0.72, grooves = 0.095) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const positions = [];
  const colors = [];
  const indices = [];
  const rows = width < 0.035 ? 13 : 35;
  const steps = width < 0.035 ? 12 : width < 0.1 ? 32 : 56;
  const center = new THREE.Vector3(0, 1.54, -0.12);
  for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    const position = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const outward = position.clone().sub(center);
    outward.addScaledVector(tangent, -outward.dot(tangent)).normalize();
    const across = tangent.clone().cross(outward).normalize();
    const size = 0.02 + 0.98 * Math.sin(Math.PI * t ** taper) ** 0.59;

    for (let section = 0; section < steps; section++) {
      const angle = section / steps * tau;
      const out = Math.cos(angle);
      const cross = Math.sin(angle);
      const ripple = Math.sin(cross * 33 + 1.25 * Math.sin(t * 5.7) + t * 4.0)
        + Math.sin(cross * 67 - t * 2.1) * 0.32;
      const grain = 1 + grooves * ripple * smoothstep(out, 0, 0.73) * Math.sin(t * Math.PI);
      const surface = position.clone()
        .addScaledVector(outward, out * depth * size * grain * (out < 0 ? 0.7 : 1))
        .addScaledVector(across, cross * width * size);
      positions.push(surface.x, surface.y, surface.z);
      const visibility = 0.91 + Math.max(0, out) * (0.14 + ripple * 0.064);
      colors.push(tint.r * visibility, tint.g * visibility, tint.b * visibility);
      if (row === rows) continue;
      const a = row * steps + section;
      const b = row * steps + (section + 1) % steps;
      indices.push(a, b, a + steps, b, b + steps, a + steps);
    }
  }
  return newGeometry(positions, indices, colors);
}

function makeBrows(head: THREE.Group) {
  const browMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.77, envMapIntensity: 0.26,
  });
  const tint = new THREE.Color('#1b1315');
  for (const side of [-1, 1]) {
    const raise = side > 0 ? 0.012 : 0;
    const placement: Point[] = [
      [0.118, 1.498, 0.019],
      [0.198, 1.524, 0.032],
      [0.361, 1.551, 0.031],
      [0.51, 1.556, 0.029],
      [0.638, 1.521, 0.021],
      [0.722, 1.471, 0.008],
    ];
    const guides = placement.map(([u, v, offset]): Point => [
      side * u, v + raise, frontDepth(side * u, v + raise, offset),
    ]);
    attach(head, sculptStrand(guides, 0.085, 0.043, tint, 0.57, 0.24), browMaterial);

  }
}

function makeNostrils(head: THREE.Group) {
  const nostrilMaterial = new THREE.MeshStandardMaterial({ color: '#572e26', roughness: 0.96, envMapIntensity: 0.13 });
  for (const side of [-1, 1]) {
    const x = side * 0.135;
    const y = 0.752;
    const opening = ellipsoid(head, [x, y, frontDepth(x, y, -0.005)], [0.041, 0.015, 0.013], nostrilMaterial);
    opening.rotation.set(0.64, side * 0.55, side * 0.20);
  }
}

function makeEar(head: THREE.Group, side: number, silver: THREE.Material) {
  const ear = new THREE.Group();
  const originX = side * 0.987;
  const originY = 0.958;
  ear.position.set(originX, originY, -0.016);
  ear.rotation.set(0.04, side * 0.35, side * -0.23);
  head.add(ear);

  const flesh = new THREE.Color('#ba7856');
  const red = new THREE.Color('#d47a54');
  const inner = new THREE.Color('#9e533d');
  const skinMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.72, envMapIntensity: 0.32, clearcoat: 0.04,
  });
  const contour = (angle: number, distance: number): [number, number] => {
    const vertical = Math.sin(angle);
    return [0.231 * Math.cos(angle) * distance * (1 + vertical * 0.23) + side * 0.051 * vertical * distance,
      0.343 * vertical * distance];
  };
  const shape = disc((angle, distance) => {
    const [x, y] = contour(angle, distance);
    const rim = 0.085 * bell(distance - 0.76, 0.194);
    const fold = 0.056 * bell(x + side * 0.095 + y * side * 0.23, 0.053) * bell(y - 0.068, 0.155);
    const lobe = 0.074 * bell(y + 0.252, 0.104) * bell(x - side * 0.021, 0.137);
    return [x, y, -0.004 + 0.069 * (1 - distance * distance) + rim + fold + lobe];
  }, ([x, y], _angle, distance) => {
    const cavity = bell(x + side * 0.025, 0.149) * bell(y - 0.037, 0.183);
    const heat = 0.9 * bell(distance - 0.807, 0.26) * (0.70 + smoothstep(y, -0.17, 0.26) * 0.3);
    return flesh.clone().lerp(red, heat).lerp(inner, cavity * 0.79);
  }, 28, 72);
  attach(ear, shape, skinMat);
  const back = disc((angle, distance) => {
    const [x, y] = contour(-angle, distance);
    return [x, y, -0.155 * (1 - distance * distance) ** 0.7];
  }, ([, y], _angle, distance) => flesh.clone().lerp(red, 0.52 * distance + smoothstep(y, 0, 0.28) * 0.25), 16, 72);
  attach(ear, back, skinMat);
  const tragus = new THREE.MeshStandardMaterial({ color: '#bc805f', roughness: 0.68, envMapIntensity: 0.42 });
  ellipsoid(ear, [-side * 0.123, -0.08, 0.119], [0.059, 0.094, 0.044], tragus);

  const hoop = new THREE.Group();
  hoop.position.set(side * 1.041, 0.679, 0.177);
  hoop.rotation.y = side * -0.47;
  hoop.rotation.z = side * 0.163;
  head.add(hoop);
  const path = new THREE.CatmullRomCurve3(Array.from({ length: 56 }, (_, index) => {
    const t = index / 56 * tau;
    return new THREE.Vector3(0.153 * Math.sin(t), (Math.cos(t) - 1) * 0.225, Math.sin(t) * 0.018);
  }), true);
  attach(hoop, new THREE.TubeGeometry(path, 72, 0.014, 12, true), silver, false);
  ellipsoid(hoop, [0, -0.004, 0], [0.023, 0.024, 0.019], silver);

  return hoop;
}

function makeHair(head: THREE.Group) {
  const base = new THREE.Color('#18171e');
  const hairMaterial = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.39,
    clearcoat: 0.32,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.82,
    specularIntensity: 0.62,
  });

  const surface = lathe((angle, t) => {
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const front = Math.max(0, cos);
    const back = Math.max(0, -cos);
    const part = 0.039 * bell(angle - 0.65, 0.17);
    const temple = 0.127 * bell(Math.abs(angle) - 1.24, 0.163);
    const edge = 1.83 - 0.61 * front ** 0.89 + 0.27 * back + temple - part
      - 0.031 * Math.sin(angle * 5);
    const polar = lerp(edge, 0.019, t);
    const grain = 0.006 * Math.sin(angle * 43 - polar * 16 + 0.6 * Math.sin(angle * 4));
    const xRadius = Math.sin(polar) * (1.005 + 0.016 * Math.sin(angle * 8 - polar * 5) + grain);
    const y = 1.54 + 1.272 * Math.cos(polar);
    const ring = profileAt(y);
    const border = lerp(0.008, 0.054, smoothstep(t, 0, 0.33));
    const depth = faceDepth(ring[1] * sin, y, angle, ring) + border * cos;
    const swell = 0.215 * bell(y - 2.388, 0.44) * front ** 2.28 * smoothstep(t, 0, 0.36);
    const intended = -0.071 + 0.907 * (xRadius / 1.005) * cos + swell;
    const outside = cos > 0 ? Math.max(depth, intended) : Math.min(depth, intended);
    return [
      sin * lerp(ring[1] + border, Math.max(ring[1] + border, xRadius), smoothstep(t, 0, 0.24)),
      y,
      lerp(depth, outside, smoothstep(t, 0, 0.24)),
    ];
  }, (_point, angle, t) => {
    const taper = Math.sin(angle) ** 2 * (1 - smoothstep(t, 0.04, 0.35));
    return base.clone().multiplyScalar(0.86 + 0.22 * taper + 0.19 * smoothstep(t, 0.03, 0.45)
      + 0.037 * Math.sin(angle * 49 + t * 22));
  }, 52, 152);
  attach(head, surface, new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.57, clearcoat: 0.15, clearcoatRoughness: 0.52,
    envMapIntensity: 0.56, specularIntensity: 0.54,
  }));

  const tones = ['#17171e', '#1a161b', '#1c171b', '#14151d', '#1c1a22'].map((hex) => new THREE.Color(hex));
  const locks: [Point[], number, number][] = [
    [[[0.56, 2.19, -0.46], [0.5, 2.674, -0.512], [0.113, 2.91, -0.485], [-0.451, 2.871, -0.473], [-0.881, 2.59, -0.421], [-0.958, 2.13, -0.327]], 0.246, 0.12],
    [[[0.46, 2.426, -0.248], [0.302, 2.898, -0.286], [-0.076, 3.037, -0.296], [-0.559, 2.879, -0.24], [-0.873, 2.588, -0.201], [-1.014, 2.178, -0.226]], 0.191, 0.122],
    [[[0.596, 2.296, -0.008], [0.527, 2.731, -0.057], [0.237, 2.977, -0.095], [-0.238, 3.018, -0.022], [-0.63, 2.845, 0.033], [-0.915, 2.559, -0.015], [-1.034, 2.22, -0.105]], 0.226, 0.139],
    [[[0.667, 2.194, 0.198], [0.576, 2.599, 0.181], [0.299, 2.951, 0.172], [-0.171, 3.032, 0.278], [-0.651, 2.819, 0.304], [-0.942, 2.526, 0.228], [-1.014, 2.179, 0.092]], 0.208, 0.129],
    [[[0.726, 2.114, 0.352], [0.616, 2.536, 0.355], [0.305, 2.888, 0.426], [-0.093, 2.981, 0.478], [-0.592, 2.777, 0.547], [-0.916, 2.539, 0.455], [-1.04, 2.254, 0.359]], 0.23, 0.135],
    [[[0.758, 2.041, 0.485], [0.688, 2.435, 0.51], [0.414, 2.754, 0.636], [0.029, 2.89, 0.7], [-0.414, 2.764, 0.761], [-0.827, 2.494, 0.69], [-1.039, 2.222, 0.551], [-1.001, 2.044, 0.492]], 0.224, 0.145],
    [[[0.69, 2.041, 0.563], [0.576, 2.369, 0.705], [0.281, 2.654, 0.839], [-0.112, 2.735, 0.901], [-0.535, 2.561, 0.897], [-0.905, 2.303, 0.769], [-1.042, 2.106, 0.598], [-0.964, 1.975, 0.497]], 0.235, 0.134],
    [[[0.62, 1.998, 0.555], [0.513, 2.248, 0.732], [0.217, 2.468, 0.895], [-0.218, 2.506, 0.934], [-0.617, 2.346, 0.874], [-0.934, 2.121, 0.725], [-0.994, 1.919, 0.552]], 0.198, 0.129],
    [[[0.525, 2.0, 0.595], [0.358, 2.19, 0.813], [0.081, 2.282, 0.901], [-0.272, 2.293, 0.934], [-0.605, 2.195, 0.86], [-0.867, 1.996, 0.721], [-0.938, 1.801, 0.537]], 0.164, 0.104],
    [[[0.311, 2.036, 0.739], [0.053, 2.124, 0.853], [-0.248, 2.131, 0.88], [-0.548, 2.02, 0.817], [-0.766, 1.858, 0.676], [-0.819, 1.702, 0.526]], 0.112, 0.085],
    [[[0.688, 2.282, 0.24], [0.833, 2.314, 0.082], [0.935, 2.167, -0.143], [0.971, 1.96, -0.257], [0.897, 1.763, -0.388]], 0.124, 0.055],
    [[[0.751, 2.151, 0.365], [0.859, 2.145, 0.245], [0.952, 2.019, 0.054], [0.961, 1.831, -0.126], [0.918, 1.626, -0.254]], 0.094, 0.048],
    [[[0.773, 2.04, 0.443], [0.89, 1.996, 0.369], [0.935, 1.878, 0.29], [0.939, 1.688, 0.215], [0.915, 1.546, 0.164]], 0.082, 0.041],
    [[[-0.779, 2.345, 0.541], [-0.979, 2.2, 0.493], [-1.006, 2.02, 0.408], [-0.962, 1.823, 0.349], [-0.929, 1.565, 0.227]], 0.101, 0.072],
    [[[-0.818, 2.14, 0.634], [-0.958, 1.987, 0.529], [-0.967, 1.81, 0.406], [-0.923, 1.649, 0.324]], 0.063, 0.047],
    [[[0.275, 2.917, 0.235], [-0.005, 3.11, 0.242], [-0.298, 3.105, 0.284], [-0.522, 2.975, 0.39], [-0.715, 2.828, 0.478]], 0.062, 0.054],
    [[[-0.737, 2.591, 0.535], [-0.928, 2.496, 0.52], [-1.048, 2.408, 0.456], [-1.132, 2.302, 0.407], [-1.138, 2.2, 0.332]], 0.048, 0.042],
    [[[-0.562, 2.118, 0.896], [-0.712, 2.047, 0.849], [-0.813, 1.956, 0.784], [-0.863, 1.802, 0.648]], 0.057, 0.036],
  ];
  locks.forEach(([guide, width, depth], index) => {
    attach(head, sculptStrand(guide, width, depth, tones[index % tones.length], 0.73, 0.139), hairMaterial);
  });
}

export function makeAvatar() {
  const body = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.y = 1.56;
  body.add(pivot);
  const head = new THREE.Group();
  head.position.y = -1.56;
  pivot.add(head);

  makeFace(head);
  makeNostrils(head);
  const eyes = [-1, 1].map((side) => makeEye(head, side));
  makeBrows(head);
  makeHair(head);

  const silver = new THREE.MeshPhysicalMaterial({
    color: '#c8c4c5', metalness: 0.94, roughness: 0.19,
    clearcoat: 0.3, clearcoatRoughness: 0.21, envMapIntensity: 1.67,
  });
  const sides = [-1, 1];
  const earrings = sides.map((side) => makeEar(head, side, silver));

  return {
    body,
    pose(time: number, dt: number, turn: number, x: number, y: number, moving: boolean, snap = false) {
      const settle = (current: number, target: number) => snap ? target : damp(current, target, 7.8, dt);
      const bob = moving ? Math.sin(time * 1.47) * 0.047 : 0;
      const drift = moving ? Math.sin(time * 0.87) * 0.027 : 0;
      body.position.x = settle(body.position.x, x * 0.077 + drift);
      body.position.y = settle(body.position.y, y * 0.042 + bob);
      pivot.rotation.set(
        settle(pivot.rotation.x, -0.009 - y * 0.087 + (moving ? Math.sin(time * 1.21) * 0.021 : 0)),
        settle(pivot.rotation.y, -0.126 + turn + x * 0.13 + drift),
        settle(pivot.rotation.z, -0.012 - x * 0.034 + (moving ? Math.sin(time * 1.08) * 0.023 : 0)),
      );
      const sinceBlink = ((time + 1.04) % 4.73) - 4.31;
      const open = moving ? 1 - 0.97 * bell(sinceBlink, 0.083) : 1;
      eyes.forEach((eye) => eye.pose(x, y, open));
      earrings.forEach((hoop, index) => {
        const swing = moving ? Math.sin(time * 2.3 + index * 1.15) * 0.053 : 0;
        hoop.rotation.z = settle(hoop.rotation.z, sides[index] * 0.163 - pivot.rotation.z * 0.73 + swing);
      });
    },
  };
}
