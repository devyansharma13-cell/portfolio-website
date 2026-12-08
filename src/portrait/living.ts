import { acts, gazeFrames, hairFrames, hoverFrames, portraitFrames, tapFrames, zoneAt, type Cue, type Zone } from './frames';
import { createSheet, sheetSize, type Point } from './sheet';

const center: Point = [0.52, 0.473];
const guideActs = ['tug', 'fly'];
const idleOrder = Object.keys(acts).filter((name) => !guideActs.includes(name));
const guideDelay = 2_500;
const guideInterval = 7_500;
const cap = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));
const idleDelay = () => 30_000 + Math.random() * 15_000;
const blinkDelay = () => 2_200 + Math.random() * 3_400;

type Pull = { id: number; u: number; v: number; x: number; y: number; distance: number; start: number };
type Playing = { cues: Cue[]; idle: boolean; next: number; until: number; frame: string; lean: Point };
type Prop = { element: SVGSVGElement; home: Point; from: Point; to: Point; current: Point; start: number; duration: number };

function makeProp(element: SVGSVGElement, home: Point): Prop {
  return { element, home, from: home, to: home, current: home, start: 0, duration: 1 };
}

function positionProp(prop: Prop, now: number) {
  const time = Math.min(1, (now - prop.start) / prop.duration);
  const ease = time * time * (3 - 2 * time);
  prop.current = [
    prop.from[0] + (prop.to[0] - prop.from[0]) * ease,
    prop.from[1] + (prop.to[1] - prop.from[1]) * ease,
  ];
  prop.element.style.left = prop.current[0] * 100 + '%';
  prop.element.style.top = prop.current[1] * 100 + '%';
}

export function mountPortrait(
  wrap: HTMLDivElement,
  canvas: HTMLCanvasElement,
  flyElement: SVGSVGElement,
  handElement: SVGSVGElement,
  onLive: (live: boolean) => void,
) {
  const context = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!context) return;
  const gl = context;

  let sheet: ReturnType<typeof createSheet>;
  try {
    sheet = createSheet(gl);
  } catch {
    return;
  }

  const abort = new AbortController();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const textures = new Map<string, WebGLTexture>();
  const fly = makeProp(flyElement, [1.35, 0.02]);
  const hand = makeProp(handElement, [1.33, 0.86]);
  const sampleSize = 128;
  let alpha: Uint8ClampedArray | null = null;
  let disposed = false;
  let visible = true;
  let live = false;
  let raf = 0;
  let lastFrame = 0;
  let cursor: Point = center;
  let previousPointer: Point | null = null;
  let zone: Zone | null = null;
  let zoneSince = 0;
  let grip: Pull | null = null;
  let pulls: number[] = [];
  let lean: Point = [0, 0];
  let tilt: Point = [0, 0];
  let speed = 0;
  let shake = 0;
  let lastHairRipple = 0;
  let nextIdle = performance.now() + idleDelay();
  let idleIndex = 0;
  let nextGuide = performance.now() + guideDelay;
  let guideIndex = 0;
  let awakeAt: number | null = null;
  let nextBlink = 0;
  let blinkStart = -Infinity;
  let scrollLook = 0;
  let hair = -1;
  let contact = false;
  let mood: { frame: string; until: number } | null = null;
  let playing: Playing | null = null;
  let grabbingProp = false;
  let flyVisible = false;
  let handVisible = false;
  let fromFrame = portraitFrames.has('closed') ? 'closed' : 'rest';
  let currentFrame = fromFrame;
  let frameChanged = -Infinity;
  let fadeTime = 1;

  function hideProp(prop: Prop) {
    prop.element.style.opacity = '0';
    prop.element.dataset.active = 'false';
    prop.from = prop.to = prop.current = prop.home;
  }

  function stopAct() {
    if (!playing) return;
    playing = null;
    if (flyVisible) hideProp(fly);
    if (handVisible) hideProp(hand);
    flyVisible = handVisible = false;
    if (grabbingProp) sheet.release();
    grabbingProp = false;
    hand.element.classList.remove('shut');
  }

  function moveProp(prop: Prop, destination: Point, now: number, duration: number) {
    prop.from = prop.current;
    prop.to = destination;
    prop.start = now;
    prop.duration = Math.max(1, duration);
    prop.element.style.opacity = '1';
    prop.element.dataset.active = 'true';
  }

  function advanceAct(now: number) {
    if (!playing || now < playing.until) return;
    const cue = playing.cues[playing.next++];
    if (!cue) {
      stopAct();
      return;
    }

    const [frame, hold, pose] = cue;
    playing.frame = frame;
    playing.until = now + hold;
    playing.lean = pose?.lean ?? [0, 0];
    if (pose?.jolt) sheet.poke(...pose.jolt);
    if (pose?.fly) {
      flyVisible = true;
      moveProp(fly, pose.fly, now, hold * 0.9);
    }
    if (pose?.hand) {
      handVisible = true;
      moveProp(hand, pose.hand, now, hold * 0.8);
    }
    if (pose?.grip === 'hold') {
      sheet.hold(...hand.current);
      grabbingProp = true;
      hand.element.classList.add('shut');
    }
    if (pose?.grip === 'release') {
      sheet.release();
      grabbingProp = false;
      hand.element.classList.remove('shut');
    }
  }

  function startAct(name: string, now: number, idle: boolean) {
    const cues = acts[name];
    const usesProps = guideActs.includes(name);
    if (!cues || (!usesProps && !cues.every(([frame]) => textures.has(frame)))) return false;
    stopAct();
    playing = { cues, idle, next: 0, until: now, frame: 'rest', lean: [0, 0] };
    advanceAct(now);
    return true;
  }

  function activity(now: number, wake = false) {
    nextIdle = now + idleDelay();
    nextGuide = now + guideDelay;
    if (playing?.idle) stopAct();
    if (wake && awakeAt === null) {
      awakeAt = now;
      nextBlink = now + blinkDelay();
    }
  }

  function chooseGaze(now: number) {
    if (awakeAt === null) return 'closed';
    if (now - awakeAt < 110) return 'half';
    if (!reduced.matches) {
      if (now > nextBlink) {
        blinkStart = now;
        nextBlink = now + blinkDelay();
      }
      const blinkPhase = (now - blinkStart) / 62;
      if (blinkPhase < 3) return blinkPhase < 1 || blinkPhase >= 2 ? 'half' : 'closed';
    }

    const look = flyVisible ? fly.current : cursor;
    const dx = now < scrollLook ? 0 : look[0] - center[0];
    const dy = now < scrollLook ? 1 : look[1] - center[1];
    if (Math.hypot(dx, dy) < 0.13) return 'rest';
    const index = (Math.round(Math.atan2(-dy, dx) / (Math.PI / 8)) + 16) % 16;
    const frame = gazeFrames[index];
    return frame === 'upleft' && !textures.has(frame) ? 'wnw' : frame;
  }

  function chooseFrame(now: number) {
    if (playing && playing.frame !== 'rest' && textures.has(playing.frame)) return playing.frame;
    if (grip && grip.distance > 0.02) {
      const reaction = grip.distance > 0.2 ? 'scared' : grip.distance > 0.1 ? 'ouch' : 'shock';
      if (textures.has(reaction)) return reaction;
    }
    if (contact && textures.has('hearts')) return 'hearts';
    if (mood && now < mood.until && textures.has(mood.frame)) return mood.frame;
    const wind = shake > 0.9 ? 'sick' : 'wind';
    if (shake > 0.48 && textures.has(wind)) return wind;

    const hover = zone && !grip && now - zoneSince >= 80 ? hoverFrames[zone] : undefined;
    if (hover && textures.has(hover)) return hover;
    const color = hairFrames[hair];
    if (color && textures.has(color) && !playing) return color;
    const gaze = chooseGaze(now);
    return textures.has(gaze) ? gaze : 'rest';
  }

  function requestFrame() {
    if (!raf && !disposed && visible && !document.hidden && textures.has('rest')) raf = requestAnimationFrame(render);
  }

  function render(now: number) {
    raf = 0;
    if (disposed || !visible || document.hidden) {
      lastFrame = 0;
      return;
    }

    const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 1 / 60;
    lastFrame = now;
    const motion = !reduced.matches;
    const soft = 1 - Math.exp(-dt * 10);
    speed *= Math.exp(-dt * 6);
    shake += ((speed > 1.65 ? 1 : 0) - shake) * (1 - Math.exp(-dt * (speed > 1.65 ? 1.9 : 1.1)));
    if (motion && shake > 0.35 && now - lastHairRipple > 115) {
      lastHairRipple = now;
      sheet.poke(0.52, 0.23, Math.sin(now * 0.023) * shake * 0.45, -shake * 0.18, 0.2);
    }

    if (playing) advanceAct(now);
    else if (motion && !grip && !contact) {
      if (now >= nextIdle) {
        nextIdle = now + idleDelay();
        for (let i = 0; i < idleOrder.length; i++) {
          const act = idleOrder[idleIndex];
          idleIndex = (idleIndex + 1) % idleOrder.length;
          if (startAct(act, now, true)) break;
        }
      }
      if (!playing && now >= nextGuide) {
        startAct(guideActs[guideIndex], now, true);
        guideIndex = (guideIndex + 1) % guideActs.length;
        nextGuide = now + guideInterval;
      }
    }

    if (flyVisible) positionProp(fly, now);
    if (handVisible) positionProp(hand, now);
    if (grabbingProp) sheet.pull(...hand.current);

    const target = chooseFrame(now);
    if (target !== currentFrame) {
      fromFrame = now - frameChanged > fadeTime * 0.5 ? currentFrame : fromFrame;
      currentFrame = target;
      frameChanged = now;
      fadeTime = motion ? (target === 'half' || target === 'closed' ? 35 : 65) : 1;
    }

    if (motion) {
      const targetX = cap(cursor[0] - center[0], 1.15);
      const targetY = cap(cursor[1] - center[1], 1.15);
      const actLean = playing?.lean;
      const awake = awakeAt !== null;
      const pullX = grip ? cap(cursor[0] - grip.u, 0.24) : 0;
      const pullY = grip ? cap(cursor[1] - grip.v, 0.24) : 0;
      const desiredX = (awake ? targetX * 0.017 : 0) + pullX * 0.16 + (actLean?.[0] ?? 0);
      const desiredY = (awake ? targetY * 0.014 : 0) + pullY * 0.16 + (actLean?.[1] ?? 0) + Math.sin(now * 0.0013) * 0.002 - (contact ? 0.008 : 0);
      lean[0] += (desiredX - lean[0]) * soft;
      lean[1] += (desiredY - lean[1]) * soft;
      tilt[0] += ((awake ? targetX * 0.27 : 0) - tilt[0]) * soft;
      tilt[1] += ((awake ? targetY * 0.25 : 0) - tilt[1]) * soft;
    }

    const base = textures.get('rest')!;
    sheet.tick(motion ? dt : 0);
    sheet.draw(
      textures.get(fromFrame) ?? base,
      textures.get(currentFrame) ?? base,
      Math.min(1, (now - frameChanged) / fadeTime),
      lean,
      tilt,
    );

    if (!live) {
      live = true;
      onLive(true);
    }

    if (motion || now - frameChanged < fadeTime || (mood && now < mood.until && textures.has(mood.frame))) requestFrame();
  }

  function toUV(x: number, y: number): Point {
    const rect = canvas.getBoundingClientRect();
    return [
      ((x - rect.left) / rect.width - 0.5) * sheetSize + 0.5,
      ((y - rect.top) / rect.height - 0.5) * sheetSize + 0.5,
    ];
  }

  function hit([x, y]: Point) {
    const u = x - lean[0], v = y - lean[1];
    if (!alpha || !(u >= 0 && u < 1 && v >= 0 && v < 1)) return false;
    return alpha[(Math.floor(v * sampleSize) * sampleSize + Math.floor(u * sampleSize)) * 4 + 3] > 40;
  }

  function cycleColor() {
    hair = hair === hairFrames.length - 1 ? -1 : hair + 1;
  }

  function move(event: PointerEvent) {
    if (!visible || (grip && grip.id !== event.pointerId)) return;
    const now = performance.now();
    activity(now, true);

    const dx = previousPointer ? event.clientX - previousPointer[0] : 0;
    const dy = previousPointer ? event.clientY - previousPointer[1] : 0;
    previousPointer = [event.clientX, event.clientY];
    cursor = toUV(event.clientX, event.clientY);
    speed += Math.min(1.3, Math.hypot(dx, dy) * 0.007);

    const onFace = hit(cursor);
    const nextZone = onFace && event.pointerType !== 'touch' ? zoneAt(...cursor) : null;
    if (nextZone !== zone) {
      zone = nextZone;
      zoneSince = now;
    }
    wrap.style.cursor = grip ? 'grabbing' : onFace ? 'grab' : '';

    if (grip) {
      grip.distance = Math.hypot(cursor[0] - grip.u, cursor[1] - grip.v);
      if (!reduced.matches) grip.distance = sheet.pull(...cursor);
    } else if (onFace && !reduced.matches) {
      sheet.poke(...cursor, cap(dx * 0.0004, 0.036), cap(dy * 0.0004, 0.036), 0.07);
    }
    requestFrame();
  }

  function press(event: PointerEvent) {
    if (event.button !== 0 || grip || !live) return;
    const point = toUV(event.clientX, event.clientY);
    if (!hit(point)) return;
    const now = performance.now();
    activity(now, true);
    stopAct();
    mood = null;
    cursor = point;
    const [u, v] = point;
    grip = { id: event.pointerId, u, v, x: event.clientX, y: event.clientY, distance: 0, start: now };
    if (!reduced.matches) sheet.hold(u, v);
    wrap.setPointerCapture(event.pointerId);
    wrap.style.cursor = 'grabbing';
    requestFrame();
  }

  function release(event: PointerEvent, cancelled = false) {
    if (!grip || grip.id !== event.pointerId) return;
    const down = grip;
    const now = performance.now();
    activity(now);
    grip = null;
    sheet.release();
    if (wrap.hasPointerCapture(event.pointerId)) wrap.releasePointerCapture(event.pointerId);
    wrap.style.cursor = hit(cursor) ? 'grab' : '';
    if (cancelled) return;

    if (Math.hypot(event.clientX - down.x, event.clientY - down.y) < 13 && down.distance < 0.03 && now - down.start < 380) {
      const tapped = zoneAt(down.u, down.v);
      if (tapped === 'hair') cycleColor();
      else if (tapped === 'nose') {
        if (!reduced.matches && !startAct('sneeze', now, false)) sheet.poke(down.u, down.v, 0, 0.55, 0.08);
      } else {
        const frame = tapFrames[tapped];
        if (frame) mood = { frame, until: now + 1_100 };
        if (!reduced.matches) sheet.poke(down.u, down.v, 0, 0.38, 0.06);
      }
    } else if (down.distance >= 0.03) {
      pulls = pulls.filter((time) => now - time < 14_000);
      pulls.push(now);
      const count = pulls.length;
      const frame = count >= 8 ? 'cry' : count >= 5 ? 'angry' : down.distance > 0.18 ? 'dizzy' : down.distance > 0.09 ? 'scrunch' : 'deadpan';
      mood = { frame, until: now + (count >= 5 ? 2_600 : 700 + down.distance * 2_800) };
    }
    requestFrame();
  }

  function key(event: KeyboardEvent) {
    const now = performance.now();
    activity(now, event.target === wrap);
    if (event.target !== wrap || !live) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      cycleColor();
    } else if (event.key === 'Escape') {
      hair = -1;
      mood = null;
      lean = tilt = [0, 0];
      sheet.reset();
    }
    requestFrame();
  }

  function visibility() {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
      lastFrame = 0;
    } else {
      activity(performance.now());
      requestFrame();
    }
  }

  const resizing = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(clientWidth * ratio);
    canvas.height = Math.round(clientHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    requestFrame();
  });
  resizing.observe(canvas);

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) requestFrame();
  });
  intersection.observe(wrap);

  function shutdown() {
    disposed = true;
    abort.abort();
    resizing.disconnect();
    intersection.disconnect();
    cancelAnimationFrame(raf);
    sheet.dispose();
    for (const texture of textures.values()) gl.deleteTexture(texture);
    textures.clear();
  }

  const events = { signal: abort.signal };
  window.addEventListener('pointermove', move, { passive: true, ...events });
  window.addEventListener('pointerdown', () => activity(performance.now()), { passive: true, ...events });
  window.addEventListener('keydown', key, events);
  window.addEventListener('scroll', () => {
    const now = performance.now();
    scrollLook = now + 500;
    activity(now);
    requestFrame();
  }, { passive: true, ...events });
  window.addEventListener('blur', () => {
    stopAct();
    zone = null;
    previousPointer = null;
    if (grip) {
      const id = grip.id;
      grip = null;
      sheet.release();
      if (wrap.hasPointerCapture(id)) wrap.releasePointerCapture(id);
    }
  }, events);
  wrap.addEventListener('pointerdown', press, events);
  wrap.addEventListener('pointerup', (event) => release(event), events);
  wrap.addEventListener('pointercancel', (event) => release(event, true), events);
  wrap.addEventListener('lostpointercapture', (event) => release(event, true), events);
  document.documentElement.addEventListener('pointerleave', () => {
    zone = null;
    previousPointer = null;
  }, events);
  document.addEventListener('visibilitychange', visibility, events);
  reduced.addEventListener('change', () => {
    stopAct();
    lean = [0, 0];
    tilt = [0, 0];
    sheet.reset();
    requestFrame();
  }, events);
  canvas.addEventListener('webglcontextlost', () => {
    onLive(false);
    shutdown();
  }, { once: true, ...events });

  for (const button of document.querySelectorAll('.contact-btn[href="#contact"]')) {
    function engage() {
      activity(performance.now());
      contact = true;
      requestFrame();
    }
    function leave() {
      contact = false;
      mood = { frame: 'grin', until: performance.now() + 700 };
      requestFrame();
    }
    button.addEventListener('pointerenter', engage, events);
    button.addEventListener('pointerleave', leave, events);
    button.addEventListener('focusin', engage, events);
    button.addEventListener('focusout', leave, events);
  }

  async function load(name: string, source: string) {
    const picture = new Image();
    picture.src = source;
    try {
      await picture.decode();
    } catch {
      return;
    }
    if (disposed) return;

    const texture = gl.createTexture();
    if (!texture) return;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    textures.set(name, texture);

    if (name === 'rest') {
      const bounds = document.createElement('canvas');
      bounds.width = bounds.height = sampleSize;
      const context = bounds.getContext('2d');
      if (context) {
        context.drawImage(picture, 0, 0, sampleSize, sampleSize);
        alpha = context.getImageData(0, 0, sampleSize, sampleSize).data;
      }
    }
  }

  void (async () => {
    const firstFrames = ['rest', 'closed', 'half', ...hairFrames];
    await Promise.all(firstFrames.map((name) => {
      const source = portraitFrames.get(name);
      return source ? load(name, source) : Promise.resolve();
    }));
    requestFrame();

    const remaining = [...portraitFrames.entries()].filter(([name]) => !firstFrames.includes(name));
    for (let index = 0; index < remaining.length && !disposed; index += 4) {
      await Promise.all(remaining.slice(index, index + 4).map(([name, source]) => load(name, source)));
    }
  })();

  return () => {
    if (!disposed) shutdown();
  };
}
