export const sheetSize = 1.7;
export type Point = [x: number, y: number];

const divisions = 72;
const nodesPerSide = divisions + 1;
const span = sheetSize / divisions;
const origin = (1 - sheetSize) / 2;
const fixedStep = 1 / 240;
const wobble = 2.3 * 2 * Math.PI;
const coupling = 0.085 * wobble / span;
const drag = 2 * 0.14 * wobble;
const viscosity = 0.2 * coupling;
const minimumGap = span * 0.34;
const pullLimit = 0.265;

const vertexShader = `
  attribute vec2 uv, shift;
  attribute float shade;
  uniform vec2 lean, tilt;
  varying vec2 vUv;
  varying float vShade;
  void main() {
    vUv = uv;
    vShade = shade;
    vec2 local = uv - vec2(.5);
    float depth = max(0.0, 1.0 - dot(local, local) * 4.0) * .055;
    vec2 p = local + shift + lean + tilt * depth;
    float perspective = 1.0 - dot(tilt, local) * .12;
    gl_Position = vec4(p.x * 2.0 / 1.7, -p.y * 2.0 / 1.7, 0.0, perspective);
  }
`;

const fragmentShader = `
  precision mediump float;
  uniform sampler2D previousFrame, currentFrame;
  uniform float fade;
  varying vec2 vUv;
  varying float vShade;
  void main() {
    if (vUv.x < 0.0 || vUv.x > 1.0 || vUv.y < 0.0 || vUv.y > 1.0) {
      gl_FragColor = vec4(0.0);
      return;
    }
    vec4 photo = mix(texture2D(previousFrame, vUv), texture2D(currentFrame, vUv), fade);
    gl_FragColor = vec4(photo.rgb * vShade, photo.a);
  }
`;

function makeProgram(gl: WebGLRenderingContext) {
  function compile(type: number, source: string) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Could not allocate portrait shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      throw new Error('Could not compile portrait shader');
    }
    return shader;
  }

  const vertex = compile(gl.VERTEX_SHADER, vertexShader);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentShader);
  const program = gl.createProgram();
  if (!program) throw new Error('Could not allocate portrait program');
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    throw new Error('Could not link portrait program');
  }
  gl.useProgram(program);
  return program;
}

type HeldNode = { index: number; weight: number; baseX: number; baseY: number };
type Grip = { u: number; v: number; nodes: HeldNode[]; x: number; y: number };

export function createSheet(gl: WebGLRenderingContext) {
  const program = makeProgram(gl);
  const fadeUniform = gl.getUniformLocation(program, 'fade');
  const leanUniform = gl.getUniformLocation(program, 'lean');
  const tiltUniform = gl.getUniformLocation(program, 'tilt');
  gl.uniform1i(gl.getUniformLocation(program, 'previousFrame'), 0);
  gl.uniform1i(gl.getUniformLocation(program, 'currentFrame'), 1);
  gl.clearColor(0, 0, 0, 0);

  const count = nodesPerSide * nodesPerSide;
  const uvs = new Float32Array(count * 2);
  const restX = new Float32Array(count);
  const restY = new Float32Array(count);
  const x = new Float32Array(count);
  const y = new Float32Array(count);
  const vx = new Float32Array(count);
  const vy = new Float32Array(count);
  const smoothX = new Float32Array(count);
  const smoothY = new Float32Array(count);
  const vertices = new Float32Array(count * 3);
  const indices = new Uint16Array(divisions * divisions * 6);

  for (let row = 0, node = 0; row <= divisions; row++) {
    for (let col = 0; col <= divisions; col++, node++) {
      uvs[node * 2] = restX[node] = origin + col * span;
      uvs[node * 2 + 1] = restY[node] = origin + row * span;
    }
  }
  for (let row = 0, index = 0; row < divisions; row++) {
    for (let col = 0; col < divisions; col++) {
      const corner = row * nodesPerSide + col;
      indices[index++] = corner;
      indices[index++] = corner + nodesPerSide;
      indices[index++] = corner + 1;
      indices[index++] = corner + 1;
      indices[index++] = corner + nodesPerSide;
      indices[index++] = corner + nodesPerSide + 1;
    }
  }

  const uvBuffer = gl.createBuffer();
  const motionBuffer = gl.createBuffer();
  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
  const uvAttribute = gl.getAttribLocation(program, 'uv');
  gl.enableVertexAttribArray(uvAttribute);
  gl.vertexAttribPointer(uvAttribute, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, motionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
  const shiftAttribute = gl.getAttribLocation(program, 'shift');
  const shadeAttribute = gl.getAttribLocation(program, 'shade');
  gl.enableVertexAttribArray(shiftAttribute);
  gl.enableVertexAttribArray(shadeAttribute);
  gl.vertexAttribPointer(shiftAttribute, 2, gl.FLOAT, false, 12, 0);
  gl.vertexAttribPointer(shadeAttribute, 1, gl.FLOAT, false, 12, 8);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  const forward = new Float32Array(nodesPerSide);
  const backward = new Float32Array(nodesPerSide);
  let grip: Grip | null = null;
  let remaining = 0;

  function orderLine(start: number, stride: number, displacement: Float32Array, base: Float32Array) {
    forward[0] = displacement[start] + base[start];
    for (let i = 1; i <= divisions; i++) {
      const node = start + i * stride;
      forward[i] = Math.max(displacement[node] + base[node], forward[i - 1] + minimumGap);
    }
    const end = start + divisions * stride;
    backward[divisions] = displacement[end] + base[end];
    for (let i = divisions - 1; i >= 0; i--) {
      const node = start + i * stride;
      backward[i] = Math.min(displacement[node] + base[node], backward[i + 1] - minimumGap);
    }
    for (let i = 0; i <= divisions; i++) {
      const node = start + i * stride;
      displacement[node] = (forward[i] + backward[i]) * 0.5 - base[node];
    }
  }

  function step() {
    for (let j = 1; j < divisions; j++) {
      for (let i = 1; i < divisions; i++) {
        const k = j * nodesPerSide + i;
        const a = k - 1, b = k + 1, c = k - nodesPerSide, d = k + nodesPerSide;
        const bendX = x[a] + x[b] + x[c] + x[d] - 4 * x[k];
        const bendY = y[a] + y[b] + y[c] + y[d] - 4 * y[k];
        const flowX = vx[a] + vx[b] + vx[c] + vx[d] - 4 * vx[k];
        const flowY = vy[a] + vy[b] + vy[c] + vy[d] - 4 * vy[k];
        vx[k] += (coupling ** 2 * bendX - wobble ** 2 * x[k] - drag * vx[k] + viscosity * flowX) * fixedStep;
        vy[k] += (coupling ** 2 * bendY - wobble ** 2 * y[k] - drag * vy[k] + viscosity * flowY) * fixedStep;
      }
    }
    if (grip) {
      for (const { index, weight, baseX, baseY } of grip.nodes) {
        const spring = 3000 * weight;
        const damping = 90 * weight;
        vx[index] += ((baseX + grip.x * weight - x[index]) * spring - damping * vx[index]) * fixedStep;
        vy[index] += ((baseY + grip.y * weight - y[index]) * spring - damping * vy[index]) * fixedStep;
      }
    }
    for (let k = 0; k < count; k++) {
      x[k] += vx[k] * fixedStep;
      y[k] += vy[k] * fixedStep;
    }
  }

  function updateVertices() {
    smoothX.set(x);
    smoothY.set(y);
    for (let j = 1; j < divisions; j++) {
      for (let i = 1; i < divisions; i++) {
        const k = j * nodesPerSide + i;
        smoothX[k] = (4 * x[k] + x[k - 1] + x[k + 1] + x[k - nodesPerSide] + x[k + nodesPerSide]) / 8;
        smoothY[k] = (4 * y[k] + y[k - 1] + y[k + 1] + y[k - nodesPerSide] + y[k + nodesPerSide]) / 8;
      }
    }
    for (let i = 0; i <= divisions; i++) {
      orderLine(i * nodesPerSide, 1, smoothX, restX);
      orderLine(i, nodesPerSide, smoothY, restY);
    }

    // Bound the displacement gradient as well as the row and column order.
    // This keeps the triangles facing forward even during diagonal pulls.
    let largestSlopeSquared = 0;
    for (let j = 0, k = 0; j <= divisions; j++) {
      for (let i = 0; i <= divisions; i++, k++) {
        if (i < divisions) largestSlopeSquared = Math.max(largestSlopeSquared, (smoothX[k + 1] - smoothX[k]) ** 2 + (smoothY[k + 1] - smoothY[k]) ** 2);
        if (j < divisions) largestSlopeSquared = Math.max(largestSlopeSquared, (smoothX[k + nodesPerSide] - smoothX[k]) ** 2 + (smoothY[k + nodesPerSide] - smoothY[k]) ** 2);
      }
    }
    const stretch = Math.min(1, span * 0.62 / Math.sqrt(largestSlopeSquared));
    for (let k = 0; k < count; k++) {
      const j = Math.floor(k / nodesPerSide), i = k % nodesPerSide;
      const across = i > 0 && i < divisions ? smoothX[k + 1] - smoothX[k - 1] : 0;
      const down = j > 0 && j < divisions ? smoothY[k + nodesPerSide] - smoothY[k - nodesPerSide] : 0;
      vertices[k * 3] = smoothX[k] * stretch;
      vertices[k * 3 + 1] = smoothY[k] * stretch;
      vertices[k * 3 + 2] = Math.max(0.86, Math.min(1.16, 1 - (across + down) * 1.8 * stretch));
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, motionBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices);
  }

  return {
    tick(elapsed: number) {
      remaining += Math.min(0.05, elapsed);
      while (remaining >= fixedStep) {
        step();
        remaining -= fixedStep;
      }
      updateVertices();
    },
    hold(u: number, v: number, radius = 0.25) {
      const nodes: HeldNode[] = [];
      for (let k = 0; k < count; k++) {
        const dx = restX[k] + smoothX[k] - u, dy = restY[k] + smoothY[k] - v;
        const weight = Math.exp(-(dx * dx + dy * dy) / (radius * radius));
        if (weight > 0.03) nodes.push({ index: k, weight, baseX: smoothX[k], baseY: smoothY[k] });
      }
      grip = { u, v, nodes, x: 0, y: 0 };
    },
    pull(u: number, v: number) {
      if (!grip) return 0;
      const dx = u - grip.u, dy = v - grip.v;
      const distance = Math.hypot(dx, dy);
      const scale = distance ? pullLimit * Math.tanh(distance / pullLimit) / distance : 0;
      grip.x = dx * scale;
      grip.y = dy * scale;
      return distance * scale;
    },
    release() { grip = null; },
    poke(u: number, v: number, dx: number, dy: number, radius = 0.09) {
      for (let k = 0; k < count; k++) {
        const ax = restX[k] - u, ay = restY[k] - v;
        const weight = Math.exp(-(ax * ax + ay * ay) / (radius * radius));
        vx[k] += dx * weight;
        vy[k] += dy * weight;
      }
    },
    reset() {
      grip = null;
      remaining = 0;
      for (const buffer of [x, y, vx, vy, smoothX, smoothY]) buffer.fill(0);
    },
    draw(from: WebGLTexture, to: WebGLTexture, fade: number, lean: Point, tilt: Point) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, from);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, to);
      gl.uniform1f(fadeUniform, fade);
      gl.uniform2fv(leanUniform, lean);
      gl.uniform2fv(tiltUniform, tilt);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      gl.deleteBuffer(uvBuffer);
      gl.deleteBuffer(motionBuffer);
      gl.deleteBuffer(indexBuffer);
      gl.deleteProgram(program);
    },
  };
}
