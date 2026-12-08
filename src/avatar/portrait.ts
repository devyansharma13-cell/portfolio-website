import * as THREE from 'three';
import { makeAvatar } from './model';

function directional(color: string, intensity: number, position: [number, number, number]) {
  const light = new THREE.DirectionalLight(color, intensity);
  light.position.set(...position);
  return light;
}

function studioReflections() {
  const width = 256;
  const height = 128;
  const pixels = new Uint16Array(width * height * 4);
  const { toHalfFloat } = THREE.DataUtils;
  const { smoothstep } = THREE.MathUtils;

  const panel = (angle: number, elevation: number, pan: number, tilt: number, span: number, height: number) => {
    const offset = Math.abs(Math.atan2(Math.sin(angle - pan), Math.cos(angle - pan)));
    return (1 - smoothstep(offset, span * 0.74, span))
      * (1 - smoothstep(Math.abs(elevation - tilt), height * 0.74, height));
  };

  for (let row = 0; row < height; row++) {
    const elevation = Math.PI * (row / height - 0.5);
    for (let column = 0; column < width; column++) {
      const angle = column / width * Math.PI * 2;
      const broad = panel(angle, elevation, 1.1, 0.55, 0.46, 0.39);
      const rim = panel(angle, elevation, 4.58, 0.34, 0.38, 0.58);
      const top = panel(angle, elevation, 2.84, 0.91, 0.98, 0.091);
      const strip = panel(angle, elevation, 2.2, 0.03, 0.215, 0.057);
      const room = 0.013 + Math.max(0, Math.sin(elevation)) * 0.057;
      const pixel = (row * width + column) * 4;
      pixels[pixel] = toHalfFloat(room + 3.7 * broad + 0.82 * rim + 1.95 * top + 1.22 * strip);
      pixels[pixel + 1] = toHalfFloat(room + 2.93 * broad + 1.53 * rim + 2.05 * top + 1.17 * strip);
      pixels[pixel + 2] = toHalfFloat(room * 1.16 + 2.43 * broad + 3.5 * rim + 2.52 * top + 1.04 * strip);
      pixels[pixel + 3] = toHalfFloat(1);
    }
  }

  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createPortrait(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!context) return null;

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.15, 24);
  camera.position.set(0.038, 1.615, 8);
  camera.lookAt(0, 1.565, 0);

  const scene = new THREE.Scene();
  const reflections = studioReflections();
  scene.environment = reflections;
  scene.environmentIntensity = 0.81;
  const key = directional('#ffe2c6', 3.14, [4.1, 5.9, 6.1]);
  key.target.position.y = 1.53;
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -2.8;
  key.shadow.camera.right = key.shadow.camera.top = 2.8;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 13;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.019;
  key.shadow.radius = 3.1;
  key.shadow.intensity = 0.75;
  scene.add(
    key,
    key.target,
    new THREE.HemisphereLight('#ced1e6', '#51313b', 1.16),
    directional('#839bcc', 0.64, [-5.1, 1.4, 4.3]),
    directional('#9dc1ff', 3.9, [-3.6, 4.7, -4.4]),
    directional('#f7be96', 1.4, [4.2, 2.7, -3.7]),
    directional('#f3bfa5', 0.24, [-0.9, -3.6, 5.0]),
  );

  const avatar = makeAvatar();
  scene.add(avatar.body);

  return {
    avatar,
    resize(width: number, height: number, pixelRatio: number) {
      const aspect = width / height;
      const viewHeight = Math.max(3.9, 3.17 / aspect);
      camera.left = -viewHeight * aspect * 0.5;
      camera.right = -camera.left;
      camera.top = viewHeight * 0.5;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
    },
    render() {
      renderer.render(scene, camera);
    },
    dispose() {
      const materials = new Set<THREE.Material>();
      scene.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        child.geometry.dispose();
        if (child.material instanceof THREE.Material) materials.add(child.material);
      });
      materials.forEach((surface) => {
        if (surface instanceof THREE.MeshStandardMaterial) surface.map?.dispose();
        surface.dispose();
      });
      key.shadow.dispose();
      reflections.dispose();
      renderer.dispose();
    },
  };
}

const maxTurn = 0.88;
const limit = (value: number, range: number) => Math.max(-range, Math.min(value, range));

export function mountPortrait(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  onAvailable: (available: boolean) => void,
) {
  let portrait: ReturnType<typeof createPortrait>;
  try {
    portrait = createPortrait(canvas);
  } catch {
    onAvailable(false);
    return null;
  }
  if (!portrait) {
    onAvailable(false);
    return null;
  }

  const { avatar, render } = portrait;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let inView = true;
  let available = true;
  let paused = false;
  let turn = 0;
  let x = 0;
  let y = 0;
  let time = 0;
  let lastFrame = 0;
  let frame = 0;
  let settleUntil = 0;
  let activePointer: number | null = null;
  let previousX = 0;

  const shouldRender = () => available && inView && !document.hidden;
  const shouldAnimate = () => !paused && !reducedMotion.matches;

  function animate(now: number) {
    frame = 0;
    if (!shouldRender()) {
      lastFrame = 0;
      return;
    }

    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.06) : 1 / 60;
    const moving = shouldAnimate();
    lastFrame = now;
    if (moving) time += dt;
    avatar.pose(time, dt, turn, x, y, moving, reducedMotion.matches);
    render();

    if (moving || now < settleUntil) frame = requestAnimationFrame(animate);
    else lastFrame = 0;
  }

  function update(settle = false) {
    if (settle) settleUntil = performance.now() + (reducedMotion.matches ? 0 : 550);
    if (shouldRender() && !frame) frame = requestAnimationFrame(animate);
  }

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    portrait?.resize(clientWidth, clientHeight, Math.min(window.devicePixelRatio || 1, 1.65));
    update();
  }

  function release(event: PointerEvent) {
    if (event.pointerId !== activePointer) return;
    activePointer = null;
    stage.removeAttribute('data-grabbing');
    update(true);
  }

  function down(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || !available) return;
    activePointer = event.pointerId;
    previousX = event.clientX;
    stage.setPointerCapture(event.pointerId);
    stage.setAttribute('data-grabbing', '');
    x = y = 0;
  }

  function move(event: PointerEvent) {
    if (event.pointerId === activePointer) {
      turn = limit(turn + (event.clientX - previousX) * 0.0075, maxTurn);
      previousX = event.clientX;
      update(true);
      return;
    }
    if (event.pointerType !== 'mouse' || !shouldAnimate()) return;
    const box = stage.getBoundingClientRect();
    x = limit(((event.clientX - box.left) / box.width - 0.5) * 2, 1);
    y = limit((0.5 - (event.clientY - box.top) / box.height) * 2, 1);
  }

  function leave() {
    x = y = 0;
  }

  function reset() {
    turn = x = y = 0;
    update(true);
  }

  function keyboard(event: KeyboardEvent) {
    if (event.key === 'Home') {
      event.preventDefault();
      reset();
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    turn = limit(turn + (event.key === 'ArrowRight' ? 0.24 : -0.24), maxTurn);
    x = y = 0;
    update(true);
  }

  function onMotionPreference() {
    x = y = 0;
    update(true);
  }

  function lost(event: Event) {
    event.preventDefault();
    available = false;
    onAvailable(false);
  }

  function restored() {
    available = true;
    resize();
    onAvailable(true);
  }

  const sizeObserver = new ResizeObserver(resize);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    update();
  });
  sizeObserver.observe(canvas);
  visibilityObserver.observe(stage);
  reducedMotion.addEventListener('change', onMotionPreference);
  document.addEventListener('visibilitychange', resize);
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  stage.addEventListener('pointerdown', down);
  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerleave', leave);
  stage.addEventListener('lostpointercapture', release);
  stage.addEventListener('keydown', keyboard);

  resize();
  avatar.pose(0, 0, 0, 0, 0, false, true);
  render();
  onAvailable(true);

  return {
    reset,
    pause(value: boolean) {
      paused = value;
      x = y = 0;
      update(true);
    },
    dispose() {
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      visibilityObserver.disconnect();
      reducedMotion.removeEventListener('change', onMotionPreference);
      document.removeEventListener('visibilitychange', resize);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      stage.removeEventListener('pointerdown', down);
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerleave', leave);
      stage.removeEventListener('lostpointercapture', release);
      stage.removeEventListener('keydown', keyboard);
      portrait?.dispose();
    },
  };
}
