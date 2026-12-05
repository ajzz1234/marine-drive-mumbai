// DECEMBER PATCH (remove in January):
// - Cinema Snowfall (3D volumetric bokeh snow) + Tire Snow Splash (powder plumes & icy chunks while driving)
// - Indestructible Lit Christmas Trees along the Marine Drive pathway (glowing fairy lights, ornaments & star topper)
// - New Year Aerial Fireworks over Back Bay & Marine Drive skyline in Night mode
import { Program } from './glx.js';
import { HEAD, COMMON } from './sh_common.js';
import { JCT, LOOP, GATE } from './world.js';

const TREE_SP = 58.0;
const MAX_TREES = 40;
const MAX_FLAKES = 2400;
const MAX_SPRAY = 900;
const MAX_FW = 2400;
let decEnabled = true;

function treeAllowed(s) {
  if (s < 16) return false;
  if (s > 400 && Math.abs(((s + 480) % JCT + JCT) % JCT - 480) < 16) return false;
  const zs = ((s % LOOP) + LOOP) % LOOP;
  if (Math.abs(zs - GATE) < 66) return false;
  return true;
}

// Solid collision check called by world.mur(s, d): makes Christmas trees 100% indestructible when active!
export function decemberTreeMur(s, d) {
  if (!decEnabled || d < 8.4 || d > 16.0) return 0;
  const k = Math.round((s - 24) / TREE_SP);
  if (k < 0) return 0;
  const sT = k * TREE_SP + 24;
  const dT = (k & 1) === 0 ? 9.65 : 14.8;
  if (treeAllowed(sT) && Math.hypot(s - sT, d - dT) < 0.90) return 5.8;
  return 0;
}

// ---------------- 3D Procedural Christmas Tree Mesh ----------------
function buildXmasTreeMesh() {
  const pos = [], nrm = [], uv = [], kind = [], idx = [];
  let vCount = 0;
  const pushV = (px, py, pz, nx, ny, nz, u, v, k) => {
    pos.push(px, py, pz); nrm.push(nx, ny, nz); uv.push(u, v); kind.push(k);
    return vCount++;
  };
  const quad = (a, b, c, d) => { idx.push(a, b, c, a, c, d); };

  // 1) Festive octagonal planter box + trunk (kind = 0)
  const N8 = 8, rP = 0.62, hP = 0.48;
  for (let i = 0; i < N8; i++) {
    const a0 = (i / N8) * Math.PI * 2, a1 = ((i + 1) / N8) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const nx = Math.cos((a0 + a1) * 0.5), nz = Math.sin((a0 + a1) * 0.5);
    const v0 = pushV(c0 * rP * 0.88, 0, s0 * rP * 0.88, nx, 0.1, nz, i / N8, 0.0, 0);
    const v1 = pushV(c1 * rP * 0.88, 0, s1 * rP * 0.88, nx, 0.1, nz, (i + 1) / N8, 0.0, 0);
    const v2 = pushV(c1 * rP, hP, s1 * rP, nx, 0.1, nz, (i + 1) / N8, 0.5, 0);
    const v3 = pushV(c0 * rP, hP, s0 * rP, nx, 0.1, nz, i / N8, 0.5, 0);
    quad(v0, v1, v2, v3);
    // Planter top soil/snow rim
    const t0 = pushV(0, hP, 0, 0, 1, 0, 0.5, 0.6, 0);
    const t1 = pushV(c0 * rP, hP, s0 * rP, 0, 1, 0, 0.2, 0.6, 0);
    const t2 = pushV(c1 * rP, hP, s1 * rP, 0, 1, 0, 0.8, 0.6, 0);
    idx.push(t0, t2, t1);
  }
  // Trunk
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * Math.PI * 2, a1 = ((i + 1) / 6) * Math.PI * 2;
    const c0 = Math.cos(a0) * 0.16, s0 = Math.sin(a0) * 0.16, c1 = Math.cos(a1) * 0.16, s1 = Math.sin(a1) * 0.16;
    const v0 = pushV(c0, hP, s0, c0, 0, s0, 0, 0.8, 0);
    const v1 = pushV(c1, hP, s1, c1, 0, s1, 1, 0.8, 0);
    const v2 = pushV(c1 * 0.5, 1.35, s1 * 0.5, c1, 0, s1, 1, 1.0, 0);
    const v3 = pushV(c0 * 0.5, 1.35, s0 * 0.5, c0, 0, s0, 0, 1.0, 0);
    quad(v0, v1, v2, v3);
  }

  // 2) 6 Lush Conical Pine Tiers with scalloped boughs (kind = 1)
  const TIERS = [
    { y0: 0.78, y1: 1.95, r0: 1.58, r1: 0.82 },
    { y0: 1.52, y1: 2.68, r0: 1.34, r1: 0.66 },
    { y0: 2.22, y1: 3.35, r0: 1.10, r1: 0.50 },
    { y0: 2.88, y1: 3.95, r0: 0.86, r1: 0.35 },
    { y0: 3.50, y1: 4.46, r0: 0.62, r1: 0.18 },
    { y0: 4.05, y1: 4.92, r0: 0.38, r1: 0.02 },
  ];
  const SEG = 20;
  for (let t = 0; t < TIERS.length; t++) {
    const T = TIERS[t], ph = t * 0.7;
    for (let i = 0; i < SEG; i++) {
      const a0 = (i / SEG) * Math.PI * 2, a1 = ((i + 1) / SEG) * Math.PI * 2;
      const sc0 = 0.84 + 0.16 * Math.cos(a0 * 7 + ph), sc1 = 0.84 + 0.16 * Math.cos(a1 * 7 + ph);
      const dr0 = -0.07 * Math.cos(a0 * 7 + ph), dr1 = -0.07 * Math.cos(a1 * 7 + ph);
      const x0 = Math.cos(a0) * T.r0 * sc0, z0 = Math.sin(a0) * T.r0 * sc0;
      const x1 = Math.cos(a1) * T.r0 * sc1, z1 = Math.sin(a1) * T.r0 * sc1;
      const xt0 = Math.cos(a0) * T.r1, zt0 = Math.sin(a0) * T.r1;
      const xt1 = Math.cos(a1) * T.r1, zt1 = Math.sin(a1) * T.r1;
      const slope = (T.r0 - T.r1) / (T.y1 - T.y0);
      const nL0 = Math.hypot(1, slope), ny = slope / nL0, nr = 1 / nL0;
      const v0 = pushV(x0, T.y0 + dr0, z0, Math.cos(a0) * nr, ny, Math.sin(a0) * nr, i / SEG, 0, 1);
      const v1 = pushV(x1, T.y0 + dr1, z1, Math.cos(a1) * nr, ny, Math.sin(a1) * nr, (i + 1) / SEG, 0, 1);
      const v2 = pushV(xt1, T.y1, zt1, Math.cos(a1) * nr, ny * 1.15, Math.sin(a1) * nr, (i + 1) / SEG, 1, 1);
      const v3 = pushV(xt0, T.y1, zt0, Math.cos(a0) * nr, ny * 1.15, Math.sin(a0) * nr, i / SEG, 1, 1);
      quad(v0, v1, v2, v3);
      // Dark underside of bough overhang
      const b0 = pushV(x0, T.y0 + dr0, z0, 0, -1, 0, 0, 0, 1);
      const b1 = pushV(x1, T.y0 + dr1, z1, 0, -1, 0, 1, 0, 1);
      const bc = pushV(0, T.y0 + 0.14, 0, 0, -1, 0, 0.5, 0.2, 1);
      idx.push(b0, bc, b1);
    }
  }

  // 3) Spiral Fairy Lights & Glossy Ornaments (kind = 2)
  // Small octahedra nestled along the pine cone surface
  const addBulb = (cx, cy, cz, rad, id, isOrnament) => {
    const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const vs = dirs.map(([dx, dy, dz]) => pushV(cx + dx * rad, cy + dy * rad, cz + dz * rad, dx, dy, dz, id, isOrnament ? 1 : 0, 2));
    const faces = [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]];
    for (const [a, b, c] of faces) idx.push(vs[a], vs[b], vs[c]);
  };
  const NBULB = 148;
  for (let i = 0; i < NBULB; i++) {
    const u = i / (NBULB - 1);
    const y = 0.84 + u * 3.96;
    const coneR = (1.54 * (1 - u * 0.91)) * (0.93 + 0.07 * Math.sin(u * 44.0));
    const ang = u * Math.PI * 2 * 9.5;
    const orn = (i % 4 === 2);
    const rad = orn ? 0.082 : 0.058;
    addBulb(Math.cos(ang) * coneR, y, Math.sin(ang) * coneR, rad, i / NBULB, orn);
  }

  // 4) Glowing 3D Bethlehem Star Topper at y = 5.06 (kind = 3)
  const sy = 5.06, rOut = 0.30, rIn = 0.11, thk = 0.075;
  const fC = pushV(0, sy, thk, 0, 0, 1, 0.5, 1, 3);
  const bC = pushV(0, sy, -thk, 0, 0, -1, 0.5, 1, 3);
  const ring = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    const r = i % 2 === 0 ? rOut * (i % 4 === 0 ? 1.18 : 0.92) : rIn;
    ring.push(pushV(Math.cos(a) * r, sy + Math.sin(a) * r, 0, Math.cos(a), Math.sin(a), 0, (i % 2 === 0) ? 1 : 0.3, 0.8, 3));
  }
  for (let i = 0; i < 16; i++) {
    const a = ring[i], b = ring[(i + 1) % 16];
    idx.push(fC, a, b, bC, b, a);
  }

  return {
    pos: new Float32Array(pos),
    nrm: new Float32Array(nrm),
    uv: new Float32Array(uv),
    kind: new Float32Array(kind),
    idx: new Uint16Array(idx),
  };
}

// ---------------- Shaders ----------------
const XMAS_VS = HEAD + `
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
layout(location=2) in vec2 aUV;
layout(location=3) in float aKind;
layout(location=4) in vec4 iPosScale;   // xyz world pos, w scale
layout(location=5) in vec4 iRotSeed;    // x rot, y seed, z treeIdx, w 0
uniform mat4 uViewProj;
uniform float uTime;
out vec3 vPos;
out vec3 vN;
out vec2 vUV;
flat out float vKind;
flat out float vSeed;
void main(){
  float rot = iRotSeed.x, sc = iPosScale.w;
  float c = cos(rot), s = sin(rot);
  vec3 p = aPos * sc;
  // Gentle winter breeze sway on upper branches
  float sway = sin(uTime * 1.7 + iRotSeed.y * 25.0 + aPos.y * 0.7) * 0.025 * max(aPos.y - 0.6, 0.0) * sc;
  p.x += sway;
  vec3 wp = iPosScale.xyz + vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
  vPos = wp;
  vN = normalize(vec3(aNrm.x * c - aNrm.z * s, aNrm.y, aNrm.x * s + aNrm.z * c));
  vUV = aUV;
  vKind = aKind;
  vSeed = iRotSeed.y;
  gl_Position = uViewProj * vec4(wp, 1.0);
}
`;

const XMAS_FS = HEAD + COMMON + `
in vec3 vPos;
in vec3 vN;
in vec2 vUV;
flat in float vKind;
flat in float vSeed;
out vec4 o;

vec3 fairyPalette(float h){
  float k = mod(floor(h * 6.0), 6.0);
  if (k < 1.0) return vec3(1.00, 0.74, 0.24);   // Warm champagne gold
  if (k < 2.0) return vec3(1.00, 0.14, 0.12);   // Ruby Christmas red
  if (k < 3.0) return vec3(0.12, 0.95, 0.34);   // Emerald green
  if (k < 4.0) return vec3(1.00, 0.82, 0.36);   // Warm fairy white-gold
  if (k < 5.0) return vec3(0.20, 0.62, 1.00);   // Ice sapphire blue
  return vec3(1.00, 0.38, 0.08);                // Festive amber-orange
}

void main(){
  vec3 toF = vPos - uCam;
  float dist = length(toF);
  vec3 I = toF / dist;
  vec3 V = -I;
  vec3 N = normalize(vN);
  float night = uAtmo.y;
  float snow = uDec.x;
  vec3 col;

  if (vKind < 0.5) {
    // Festive planter & trunk
    if (vUV.y < 0.55) {
      vec3 redWood = vec3(0.36, 0.045, 0.035) * (0.85 + 0.3 * vnoise(vec2(vUV.x * 24.0, vUV.y * 12.0)));
      float goldTrim = step(0.42, vUV.y) + (1.0 - step(0.08, vUV.y));
      vec3 alb = mix(redWood, vec3(0.75, 0.55, 0.14), sat(goldTrim));
      col = alb * (SUN_E * max(dot(N, uSunDir), 0.0) + ambient(N));
    } else if (vUV.y < 0.7) {
      // Planter top (soil or snow cap)
      vec3 alb = mix(vec3(0.09, 0.06, 0.04), vec3(0.92, 0.95, 1.0), sat(snow * 1.25));
      col = alb * (SUN_E * max(dot(N, uSunDir), 0.0) + ambient(N));
    } else {
      vec3 bark = vec3(0.12, 0.07, 0.04) * (0.8 + 0.4 * vnoise(vPos.xy * 18.0));
      col = bark * (SUN_E * max(dot(N, uSunDir), 0.0) + ambient(N));
    }
  } else if (vKind < 1.5) {
    // Rich deep forest-green pine needles + subtle warm fairy-light scatter + snow on bough tips!
    float needle = vnoise(vec2(vUV.x * 95.0, vUV.y * 42.0 + vSeed * 17.0));
    vec3 pine = mix(vec3(0.010, 0.048, 0.018), vec3(0.032, 0.105, 0.034), needle) * (0.65 + 0.55 * (1.0 - vUV.y * 0.35));
    if (dot(N, V) < 0.0) N = -N;
    float ndl = max(dot(N, uSunDir), 0.0);
    // Subtle warm fairy-light scatter near spiral bands so needles stay deep lush evergreen at night
    float band = pow(0.5 + 0.5 * sin(vUV.x * 18.85 + vUV.y * 14.0 + vSeed * 31.0), 2.0);
    vec3 treeBounce = vec3(1.0, 0.64, 0.22) * (0.08 + 0.34 * night) * band * (1.0 - vUV.y * 0.35);
    col = pine * (SUN_E * ndl * 0.85 + ambient(N) * 0.95) + pine * treeBounce * 1.65;

    // Snow piled along outer pine boughs
    if (snow > 0.01 && N.y > 0.15) {
      float tip = smoothstep(0.55, 0.10, vUV.y) * smoothstep(0.15, 0.55, N.y);
      float snMask = sat((tip * 1.15 + (needle - 0.42) * 0.55) * snow * 1.35);
      vec3 snCol = vec3(0.92, 0.95, 1.0) * (SUN_E * ndl + ambient(vec3(0.0, 1.0, 0.0)) * 1.25) + treeBounce * 0.22;
      float glit = step(0.93, ntex(vPos.xz * 48.0 + vPos.y * 31.0).b);
      snCol += (SUN_E + vec3(1.0, 0.8, 0.5) * night) * glit * 0.85;
      col = mix(col, snCol, snMask);
    }
  } else if (vKind < 2.5) {
    // Fairy lights (vUV.y < 0.5) vs glossy Christmas ornaments (vUV.y > 0.5)
    float bid = floor(vUV.x * 148.0 + 0.5);
    float h = fract(bid * 0.618034 + vSeed * 3.7);
    vec3 pal = fairyPalette(h);
    if (vUV.y < 0.5) {
      float tw = 0.62 + 0.38 * sin(uTime * (3.4 + 3.8 * fract(h * 13.0)) + bid * 2.1 + vSeed * 40.0);
      float boost = mix(2.6, 9.5, night) * tw;
      float core = pow(max(dot(N, V), 0.0), 1.4);
      col = pal * boost * (0.65 + 0.85 * core) + vec3(1.0, 0.96, 0.88) * boost * 0.35 * core;
    } else {
      // Metallic ornament bauble
      vec3 R = reflect(I, N);
      float spec = pow(max(dot(R, normalize(uSunDir + vec3(0.0, 0.4, 0.0))), 0.0), 42.0);
      float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      col = pal * 0.55 * (SUN_E * max(dot(N, uSunDir), 0.0) + ambient(N) * 1.4 + vec3(0.9, 0.65, 0.3) * (0.3 + 1.2 * night))
          + (SUN_E + vec3(1.5, 1.2, 0.7) * night) * spec * 1.8 + pal * rim * (0.25 + 0.8 * night);
    }
  } else {
    // 8-Point Bethlehem Star Topper — radiant golden cinema bloom!
    float pulse = 0.88 + 0.12 * sin(uTime * 2.8 + vSeed * 19.0);
    float boost = mix(3.4, 9.2, night) * pulse;
    float edge = vUV.x;
    col = mix(vec3(1.0, 0.68, 0.18), vec3(1.0, 0.96, 0.82), edge * 0.65) * boost;
  }

  o = enc(applyHaze(col, I, dist), 1.0);
}
`;

// 3D Volumetric Falling Snow Shader (cinema parallax + lens bokeh!)
const SNOW_VS = HEAD + `
layout(location=0) in vec2 aQ;
uniform mat4 uViewProj;
uniform vec3 uCam;
uniform vec3 uCamR;
uniform vec3 uCamU;
uniform vec3 uCamF;
uniform float uTime;
uniform float uSnow;
out vec2 vQ;
out float vBokeh;
out float vDist;
out vec3 vPos;

float h1(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }

void main(){
  float id = float(gl_InstanceID);
  float r1 = h1(id * 1.13 + 0.7), r2 = h1(id * 3.71 + 2.3), r3 = h1(id * 7.39 + 5.1), r4 = h1(id * 11.7 + 8.9);
  // 3D box centered ahead of camera so driving fast creates rich 3D snowfield parallax
  vec3 box = vec3(86.0, 30.0, 86.0);
  vec3 anchor = uCam + uCamF * 24.0 + vec3(0.0, 7.0, 0.0);
  float fall = uTime * (1.85 + 1.75 * r4);
  vec3 drift = vec3(
    uTime * 0.85 + sin(uTime * 0.9 + id * 0.7) * 1.8,
    -fall,
    uTime * 0.45 + cos(uTime * 0.8 + id * 1.1) * 1.8
  );
  vec3 base = vec3(r1, r2, r3) * box + drift;
  vec3 wp = anchor - box * 0.5 + mod(base - (anchor - box * 0.5), box);
  float dist = length(wp - uCam);
  // Cinema lens bokeh: flakes very close to the lens puff into soft out-of-focus bokeh circles
  float close = 1.0 - smoothstep(1.1, 4.2, dist);
  float sz = (0.026 + 0.036 * r4 + close * 0.085) * smoothstep(0.0, 0.25, uSnow);
  vec3 pos = wp + (uCamR * aQ.x + uCamU * aQ.y) * sz;
  vQ = aQ;
  vBokeh = close;
  vDist = dist;
  vPos = pos;
  gl_Position = uSnow > 0.01 && wp.y > -0.2 ? uViewProj * vec4(pos, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}
`;

const SNOW_FS = HEAD + COMMON + `
in vec2 vQ;
in float vBokeh;
in float vDist;
in vec3 vPos;
out vec4 o;
void main(){
  float r = length(vQ);
  if (r > 1.0) discard;
  // Crisp soft crystal far away, dreamy cinema bokeh disc with subtle rim up close
  float sharp = exp(-r * r * 3.8);
  float bok = (1.0 - smoothstep(0.72, 1.0, r)) * (0.55 + 0.45 * smoothstep(0.25, 0.82, r));
  float a = mix(sharp, bok * 0.42, vBokeh) * uDec.x * (1.0 - smoothstep(34.0, 52.0, vDist));
  if (a < 0.01) discard;
  vec3 lit = mix(vec3(0.88, 0.93, 1.0), vec3(0.42, 0.50, 0.68), uAtmo.y * 0.72) + uFwCol * 0.6;
  // Warm golden streetlight / headlight catch at night
  lit += vec3(0.55, 0.42, 0.24) * uAtmo.y * exp(-max(vPos.y - 1.2, 0.0) * 0.22);
  o = vec4(enc(lit, 1.0).rgb * a, a * 0.85);
}
`;

// Wheel Snow Splash & New Year Aerial Fireworks Shader
const DECFX_VS = HEAD + `
layout(location=0) in vec2 aQ;
layout(location=1) in vec4 iPosSize;    // xyz world pos, w size
layout(location=2) in vec4 iCol;        // rgba
layout(location=3) in vec4 iVelKind;    // xyz velocity/axis, w kind: 0 snow plume, 1 snow chunk, 2 firework streak, 3 firework flash/strobe
layout(location=4) in vec4 iExtra;      // x seed, y age (0..1), z twinkle, w 0
uniform mat4 uViewProj;
uniform vec3 uCam;
uniform vec3 uCamR;
uniform vec3 uCamU;
out vec2 vQ;
out vec4 vCol;
flat out float vKind;
flat out vec4 vEx;
out vec3 vPos;

void main(){
  vec3 c = iPosSize.xyz;
  float sz = iPosSize.w, kind = iVelKind.w;
  vec3 wp;
  if (kind > 1.5 && kind < 2.5) {
    // Stretched velocity ribbon for aerial firework trails & ascending rockets
    vec3 v = iVelKind.xyz;
    float L = length(v);
    vec3 dir = L > 1e-4 ? v / L : vec3(0.0, 1.0, 0.0);
    vec3 side = cross(dir, c - uCam);
    float sL = length(side);
    side = sL > 1e-5 ? side / sL : uCamR;
    float w = max(sz, 0.0011 * length(c - uCam));
    wp = c + dir * (aQ.y * (L * 0.5 + w)) + side * (aQ.x * w);
  } else {
    float a = iExtra.x * 6.283 + iExtra.y * 3.5;
    float ca = cos(a), sa = sin(a);
    vec2 q = kind < 0.5 ? aQ : vec2(aQ.x * ca - aQ.y * sa, aQ.x * sa + aQ.y * ca);
    if (kind > 2.5) sz = max(sz, 0.0014 * length(c - uCam));
    wp = c + (uCamR * q.x + uCamU * q.y) * sz;
  }
  vQ = aQ;
  vCol = iCol;
  vKind = kind;
  vEx = iExtra;
  vPos = wp;
  gl_Position = uViewProj * vec4(wp, 1.0);
}
`;

const DECFX_FS = HEAD + COMMON + `
in vec2 vQ;
in vec4 vCol;
flat in float vKind;
flat in vec4 vEx;
in vec3 vPos;
out vec4 o;

void main(){
  float r = length(vQ);
  if (vKind < 0.5) {
    // Billowing wheel snow powder plume
    if (r > 1.0) discard;
    float n = vnoise(vQ * 2.6 + vEx.x * 31.0 - vec2(0.0, vEx.y * 1.8)) * 0.65
            + vnoise(vQ * 6.2 - vEx.x * 17.0) * 0.35;
    float dens = (1.0 - smoothstep(0.15, 0.96, r + (n - 0.5) * 0.55)) * (1.0 - smoothstep(0.75, 1.0, r));
    float gFade = smoothstep(-0.05, 0.28, vPos.y);
    float a = dens * vCol.a * gFade;
    if (a < 0.01) discard;
    vec3 toF = vPos - uCam; float dist = length(toF); vec3 I = toF / dist;
    float sunK = 0.55 + 0.45 * vQ.y;
    vec3 lit = vCol.rgb * (SUN_E * (0.25 + 0.85 * sunK) + ambient(vec3(0.0, 1.0, 0.0)) * 1.35 + vec3(0.65, 0.48, 0.25) * uAtmo.y * 0.85);
    lit = applyHaze(lit, I, dist);
    o = vec4(enc(lit, 1.0).rgb * a, a);
  } else if (vKind < 1.5) {
    // Crisp flying snow/ice chunk from tires
    if (r > 0.92) discard;
    float edge = 1.0 - smoothstep(0.45, 0.92, r + (hash21(floor(vQ * 5.0 + vEx.x * 19.0)) - 0.5) * 0.28);
    float a = edge * vCol.a;
    if (a < 0.02) discard;
    vec3 lit = vCol.rgb * (SUN_E * 0.95 + ambient(vec3(0.0, 1.0, 0.0)) * 1.4 + vec3(0.75, 0.55, 0.30) * uAtmo.y);
    o = vec4(enc(lit, 1.0).rgb * a, a);
  } else if (vKind < 2.5) {
    // Aerial firework spark streak (bright white-hot head + glowing colored tail)
    float t = vQ.y * 0.5 + 0.5;
    float w = 1.0 - abs(vQ.x);
    float tw = vEx.z > 0.5 ? (0.45 + 0.55 * sin(uTime * 38.0 + vEx.x * 97.0)) : 1.0;
    float a = w * w * (0.12 + 0.88 * t * t) * (1.0 - smoothstep(0.84, 1.0, t)) * vCol.a * tw;
    if (a < 0.005) discard;
    vec3 c = vCol.rgb + vec3(1.8, 1.65, 1.4) * smoothstep(0.60, 0.95, t) * w;
    o = vec4(enc(c * a, 0.0).rgb, 0.0);
  } else {
    // Aerial firework core flash / crackling star burst
    if (r > 1.0) discard;
    float tw = vEx.z > 0.5 ? step(0.35, fract(sin(uTime * 29.0 + vEx.x * 113.0) * 43758.5)) : 1.0;
    float k = 1.0 - r;
    float a = (exp(-r * r * 14.0) * 1.5 + k * k * 0.22) * vCol.a * tw;
    if (a < 0.004) discard;
    o = vec4(enc(vCol.rgb * a, 0.0).rgb, 0.0);
  }
}
`;

const FW_PALETTES = [
  [[8.5, 5.8, 1.5], [9.2, 3.8, 0.75]],               // Champagne Gold & Brocade Amber
  [[9.2, 0.95, 2.3], [1.1, 6.4, 9.2]],               // Ruby Rose & Cyan Sapphire
  [[1.0, 8.5, 2.4], [8.8, 6.6, 1.3]],                // Emerald & Royal Gold
  [[6.4, 1.9, 9.5], [9.4, 2.8, 1.0]],                // Violet Orchid & Coral Gold
  [[8.6, 8.8, 9.6], [1.9, 5.0, 9.6]],                // Silver Diamond Strobe & Ice Blue
];

export class DecemberPatch {
  constructor({ gl, world, sound, crash }) {
    this.gl = gl;
    this.world = world;
    this.sound = sound;
    this.crash = crash;
    this.enabled = (() => {
      try { return localStorage.getItem('md_holiday') !== 'off'; } catch (_) { return true; }
    })();
    decEnabled = this.enabled;
    this.snow = 0;               // 0..1 smooth snow accumulation & snowfall
    this.fwCol = [0, 0, 0];      // HDR sky/ocean/ground tint from active fireworks
    this._a = {};
    this._b = {};
    this.spray = [];
    this.rockets = [];
    this.sparks = [];
    this.tNextFw = 0.6;
    this.tSalvo = 5.5;
    this.sprayAcc = 0;

    this.initGL();
  }

  initGL() {
    const gl = this.gl;
    // 1) Christmas Tree Mesh & Instanced VAO
    const mesh = buildXmasTreeMesh();
    this.pTree = new Program(gl, XMAS_VS, XMAS_FS);
    this.treeVao = gl.createVertexArray();
    gl.bindVertexArray(this.treeVao);
    const mkStatic = (loc, data, size) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };
    mkStatic(0, mesh.pos, 3);
    mkStatic(1, mesh.nrm, 3);
    mkStatic(2, mesh.uv, 2);
    mkStatic(3, mesh.kind, 1);
    const eb = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);
    this.treeIdxCount = mesh.idx.length;

    this.treeInstData = new Float32Array(MAX_TREES * 8);
    this.treeInstBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.treeInstBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.treeInstData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 32, 0);
    gl.vertexAttribDivisor(4, 1);
    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 32, 16);
    gl.vertexAttribDivisor(5, 1);

    // 2) Quad VBO shared by Snow & DecFX
    const quadData = new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]);
    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, quadData, gl.STATIC_DRAW);

    // Falling Snow VAO
    this.pSnow = new Program(gl, SNOW_VS, SNOW_FS);
    this.snowVao = gl.createVertexArray();
    gl.bindVertexArray(this.snowVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // Splash + Fireworks Instanced VAO (16 floats per instance)
    this.pFx = new Program(gl, DECFX_VS, DECFX_FS);
    this.fxVao = gl.createVertexArray();
    gl.bindVertexArray(this.fxVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    this.fxData = new Float32Array((MAX_SPRAY + MAX_FW) * 16);
    this.fxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fxBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.fxData.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(1 + i);
      gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 64, i * 16);
      gl.vertexAttribDivisor(1 + i, 1);
    }
    gl.bindVertexArray(null);
  }

  setEnabled(on) {
    this.enabled = !!on;
    decEnabled = this.enabled;
    try { localStorage.setItem('md_holiday', this.enabled ? 'on' : 'off'); } catch (_) {}
    if (!this.enabled) {
      this.snow = 0;
      this.fwCol[0] = 0; this.fwCol[1] = 0; this.fwCol[2] = 0;
      this.spray.length = 0;
      this.rockets.length = 0;
      this.sparks.length = 0;
    }
    dispatchEvent(new CustomEvent('holidaychange', { detail: { on: this.enabled } }));
  }

  communs(pr) {
    if (!this.enabled) {
      pr.set('uDec', 0.0, 0.0, 0.0, 0.0);
      pr.set('uFwCol', 0.0, 0.0, 0.0);
      return;
    }
    pr.set('uDec', this.snow, 1.0, 0.0, 0.0);
    pr.set('uFwCol', this.fwCol[0], this.fwCol[1], this.fwCol[2]);
  }

  playBoom(gainScale = 1) {
    const snd = this.sound, ctx = snd && snd.ctx;
    if (!ctx || !snd.master || snd.muted) return;
    try {
      const t = ctx.currentTime;
      const dur = 1.35, n = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, n, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const u = i / n;
        const env = (u < 0.015 ? u / 0.015 : Math.exp(-(u - 0.015) * 4.8));
        const crackle = u > 0.12 && Math.random() < 0.008 * (1 - u) ? (Math.random() * 2 - 1) * 0.7 : 0;
        lp = lp * 0.94 + (Math.random() * 2 - 1) * 0.22;
        d[i] = lp * env + crackle;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 340 + Math.random() * 240;
      const g = ctx.createGain();
      g.gain.value = 0.26 * gainScale;
      src.connect(flt); flt.connect(g); g.connect(snd.master);
      src.start(t);
    } catch (_) {}
  }

  spawnRocket(salvo = false) {
    const p = this.world.p;
    // Launch ahead of the player over Back Bay / Marine Drive skyline right in the cinema horizon!
    const ahead = 115 + Math.random() * 290;
    const r = Math.random();
    const d = r < 0.55 ? (22 + Math.random() * 92) : r < 0.82 ? (-18 + Math.random() * 40) : (-26 - Math.random() * 55);
    const targetY = (salvo ? 46 : 34) + Math.random() * 48;
    const vy = Math.sqrt(2 * 9.8 * targetY) * (0.96 + Math.random() * 0.08);
    const pal = FW_PALETTES[Math.floor(Math.random() * FW_PALETTES.length)];
    const style = Math.floor(Math.random() * 4);    // 0 peony, 1 golden willow, 2 double crown, 3 strobe finale
    this.rockets.push({
      s: p.s + ahead,
      d,
      y: 1.5,
      vs: (Math.random() - 0.5) * 5,
      vd: (Math.random() - 0.5) * 5,
      vy,
      life: 0,
      fuse: (vy / 9.8) * (0.88 + Math.random() * 0.10),
      pal,
      style,
      trailT: 0,
    });
  }

  burstRocket(r) {
    const [c1, c2] = r.pal;
    const willow = r.style === 1;
    const doubleRing = r.style === 2;
    const strobe = r.style === 3;
    const count = willow ? 145 : doubleRing ? 155 : 130;
    const speed = willow ? (24 + Math.random() * 9) : (28 + Math.random() * 13);

    // Soft atmospheric cinema burst glow + bright flash core
    if (this.sparks.length < MAX_FW - 2) {
      this.sparks.push({
        s: r.s, d: r.d, y: r.y, vs: 0, vd: 0, vy: 0,
        r: c1[0] * 1.4, g: c1[1] * 1.4, b: c1[2] * 1.4,
        size: 24 + Math.random() * 12, life: 0, max: 0.34, drag: 1, grav: 0, kind: 3, strobe: 0, seed: Math.random(),
      });
      this.sparks.push({
        s: r.s, d: r.d, y: r.y, vs: 0, vd: 0, vy: 0,
        r: c2[0] * 0.32, g: c2[1] * 0.32, b: c2[2] * 0.32,
        size: 46 + Math.random() * 18, life: 0, max: 0.95, drag: 1, grav: 0, kind: 3, strobe: 0, seed: Math.random(),
      });
    }

    // Add to sky/water/snow HDR illumination
    this.fwCol[0] = Math.min(0.85, this.fwCol[0] + c1[0] * 0.045);
    this.fwCol[1] = Math.min(0.85, this.fwCol[1] + c1[1] * 0.045);
    this.fwCol[2] = Math.min(0.85, this.fwCol[2] + c1[2] * 0.045);

    const dist = Math.hypot(r.s - this.world.p.s, r.d - this.world.p.d);
    if (dist < 460) this.playBoom(Math.max(0.2, 1 - dist / 520));

    for (let i = 0; i < count && this.sparks.length < MAX_FW; i++) {
      const u = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const rr = Math.sqrt(Math.max(0, 1 - u * u));
      const inner = doubleRing && (i % 3 === 0);
      const sp = speed * (inner ? 0.56 : (0.82 + Math.random() * 0.32));
      const col = (inner || (i % 2 === 0 && !willow)) ? c2 : c1;
      this.sparks.push({
        s: r.s,
        d: r.d,
        y: r.y,
        vs: Math.cos(th) * rr * sp + r.vs * 0.25,
        vd: Math.sin(th) * rr * sp + r.vd * 0.25,
        vy: u * sp + 2.5,
        r: col[0], g: col[1], b: col[2],
        size: willow ? 0.42 : 0.36,
        life: 0,
        max: willow ? (2.4 + Math.random() * 1.1) : (1.45 + Math.random() * 0.75),
        drag: willow ? 1.35 : 1.85,
        grav: willow ? 5.6 : 7.5,
        kind: 2,
        strobe: (strobe || (willow && i % 4 === 0)) ? 1 : 0,
        seed: Math.random(),
      });
    }
  }

  step(dt, targetSnow, nightLevel) {
    if (!this.enabled) {
      this.snow = 0;
      this.fwCol[0] = 0; this.fwCol[1] = 0; this.fwCol[2] = 0;
      return;
    }
    // Smooth snow accumulation / melt transition
    const rate = targetSnow > this.snow ? 0.55 : 0.75;
    this.snow += (targetSnow - this.snow) * (1 - Math.exp(-dt * rate));
    if (this.snow < 0.001 && targetSnow === 0) this.snow = 0;

    // Decay firework sky illumination
    const fk = Math.exp(-dt * 3.8);
    this.fwCol[0] *= fk; this.fwCol[1] *= fk; this.fwCol[2] *= fk;

    const w = this.world, p = w.p;
    const casse = w.casse;
    const carY = (casse && casse.y) || 0;
    const air = casse && casse.air;

    // ---- 1) Wheel Snow Splash while driving ----
    if (this.snow > 0.10 && !air) {
      const v = Math.abs(p.v || 0);
      const slip = Math.min(1.5, Math.abs(p.steer || 0) * 0.85 + Math.abs(p.yaw || 0) * 1.6 + (p.brake || 0) * 0.9);
      const offroad = Math.abs(p.d) > 7.5 ? 1.45 : 1.0;
      if (v > 2.2) {
        const rateSp = Math.min(180, (v * 2.4 + slip * 42) * offroad * this.snow);
        this.sprayAcc += rateSp * dt;
        const cy = Math.cos(p.yaw || 0), sy = Math.sin(p.yaw || 0);
        const wheels = [[-0.84, 1.38], [0.84, 1.38], [-0.84, -1.42], [0.84, -1.42]];
        while (this.sprayAcc >= 1 && this.spray.length < MAX_SPRAY) {
          this.sprayAcc -= 1;
          const wi = Math.floor(Math.random() * 4);
          const [wx, wz] = wheels[wi];
          // Convert wheel local (right wx, forward wz) into road (s, d)
          const ws = p.s + wz * cy - wx * sy;
          const wd = p.d + wx * cy + wz * sy;
          const outDir = wx < 0 ? -1 : 1;
          const kickOut = (1.4 + v * 0.14 + slip * 3.8) * outDir * (0.6 + Math.random() * 0.7);
          const kickBack = -v * (0.30 + Math.random() * 0.25);
          const isChunk = Math.random() < 0.36;
          this.spray.push({
            s: ws - cy * 0.25,
            d: wd + outDir * 0.08,
            y: carY + 0.14 + Math.random() * 0.12,
            vs: kickBack * cy - kickOut * sy + (Math.random() - 0.5) * 1.8,
            vd: kickOut * cy + kickBack * sy + (Math.random() - 0.5) * 1.8,
            vy: (isChunk ? 2.2 : 1.1) + Math.min(4.2, v * 0.085 + slip * 1.8) * (0.5 + Math.random() * 0.8),
            size: isChunk ? (0.055 + Math.random() * 0.055) : (0.28 + Math.random() * 0.22) * offroad,
            grow: isChunk ? 0 : (1.35 + v * 0.035),
            life: 0,
            max: isChunk ? (0.45 + Math.random() * 0.35) : (0.42 + Math.random() * 0.32),
            kind: isChunk ? 1 : 0,
            seed: Math.random(),
          });
        }
      }
      // Subtle tire spray behind fast nearby traffic cars
      if (Math.random() < Math.min(0.85, dt * 28 * this.snow)) {
        for (let i = 0; i < w.traffic.length && this.spray.length < MAX_SPRAY - 4; i++) {
          const tc = w.traffic[i];
          if (tc.s < p.s - 25 || tc.s > p.s + 115 || Math.abs(tc.cur) < 7) continue;
          if (Math.random() > 0.28) continue;
          const side = Math.random() < 0.5 ? -0.78 : 0.78;
          this.spray.push({
            s: tc.s - tc.dir * 1.9,
            d: tc.d + side,
            y: 0.16,
            vs: -tc.dir * tc.cur * 0.25,
            vd: side * (1.5 + Math.random() * 1.5),
            vy: 0.9 + Math.random() * 1.2,
            size: 0.26 + Math.random() * 0.18,
            grow: 1.2,
            life: 0,
            max: 0.38 + Math.random() * 0.22,
            kind: 0,
            seed: Math.random(),
          });
          break;
        }
      }
    }

    for (let i = this.spray.length - 1; i >= 0; i--) {
      const sp = this.spray[i];
      sp.life += dt;
      if (sp.life >= sp.max) { this.spray.splice(i, 1); continue; }
      sp.s += sp.vs * dt;
      sp.d += sp.vd * dt;
      sp.y += sp.vy * dt;
      if (sp.kind === 1) {
        sp.vy -= 9.8 * dt;
        if (sp.y < carY + 0.04) { sp.y = carY + 0.04; sp.vy *= -0.25; sp.vs *= 0.6; sp.vd *= 0.6; }
      } else {
        sp.vs *= Math.exp(-dt * 3.2);
        sp.vd *= Math.exp(-dt * 3.2);
        sp.vy -= 2.4 * dt;
        sp.size += sp.grow * dt;
      }
    }

    // ---- 2) New Year Aerial Fireworks in Night Mode ----
    if (nightLevel > 0.42) {
      this.tNextFw -= dt;
      this.tSalvo -= dt;
      if (this.tNextFw <= 0) {
        this.spawnRocket(false);
        this.tNextFw = 0.38 + Math.random() * 0.72;
      }
      if (this.tSalvo <= 0) {
        const nSalvo = 3 + Math.floor(Math.random() * 3);
        for (let k = 0; k < nSalvo; k++) this.spawnRocket(true);
        this.tSalvo = 3.2 + Math.random() * 3.6;
      }
    }

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.life += dt;
      r.s += r.vs * dt;
      r.d += r.vd * dt;
      r.y += r.vy * dt;
      r.vy -= 9.8 * dt;
      r.trailT += dt;
      if (r.trailT > 0.022 && this.sparks.length < MAX_FW) {
        r.trailT = 0;
        this.sparks.push({
          s: r.s, d: r.d, y: r.y,
          vs: (Math.random() - 0.5) * 1.8, vd: (Math.random() - 0.5) * 1.8, vy: -3.5 - Math.random() * 2.5,
          r: 4.5, g: 3.1, b: 1.1, size: 0.24, life: 0, max: 0.28, drag: 2.0, grav: 4.0, kind: 2, strobe: 0, seed: Math.random(),
        });
      }
      if (r.life >= r.fuse || r.vy <= 1.5) {
        this.burstRocket(r);
        this.rockets.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const k = this.sparks[i];
      k.life += dt;
      if (k.life >= k.max) { this.sparks.splice(i, 1); continue; }
      const damp = Math.exp(-dt * k.drag);
      k.vs *= damp; k.vd *= damp; k.vy = k.vy * damp - k.grav * dt;
      k.s += k.vs * dt; k.d += k.vd * dt; k.y += k.vy * dt;
    }
  }

  // Draw indestructible lit Christmas trees along the promenade (opaque pass)
  drawTrees(setCommon) {
    if (!this.enabled) return;
    const gl = this.gl, w = this.world, p = w.p;
    const ox = w.origin.x, oz = w.origin.z;
    const sMin = p.s - 95, sMax = p.s + 520;
    const D = this.treeInstData;
    let n = 0;

    const pushTree = (s, d, baseSc, seed) => {
      if (n >= MAX_TREES || !treeAllowed(s)) return;
      const a = w.road.at(s, this._a);
      const wx = a.x + Math.cos(a.th) * d - ox;
      const wz = a.z - Math.sin(a.th) * d - oz;
      const wy = w.sol(s, d);
      const o = n * 8;
      D[o] = wx; D[o + 1] = wy; D[o + 2] = wz; D[o + 3] = baseSc;
      D[o + 4] = seed * 6.283; D[o + 5] = seed; D[o + 6] = n; D[o + 7] = 0;
      n++;
    };

    const k0 = Math.max(0, Math.floor((sMin - 24) / TREE_SP)), k1 = Math.ceil((sMax - 24) / TREE_SP);
    for (let k = k0; k <= k1; k++) {
      const sT = k * TREE_SP + 24;
      const dT = (k & 1) === 0 ? 9.65 : 14.8;
      const h1 = Math.abs(Math.sin(k * 12.9898 + 4.1414) * 43758.5453) % 1;
      pushTree(sT, dT, ((k & 1) === 0 ? 0.94 : 1.08) + 0.24 * h1, h1);
    }
    if (!n) return;

    setCommon(this.pTree);
    gl.bindVertexArray(this.treeVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.treeInstBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, D.subarray(0, n * 8));
    gl.drawElementsInstanced(gl.TRIANGLES, this.treeIdxCount, gl.UNSIGNED_SHORT, 0, n);
  }

  // Draw 3D falling snow, wheel snow splash, and New Year aerial fireworks (inside HDR scene buffer before bloom!)
  drawFx(setCommon, gfxIdx = 0) {
    if (!this.enabled) return;
    const gl = this.gl, w = this.world;
    const ox = w.origin.x, oz = w.origin.z;

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.enable(gl.BLEND);

    // 1) Wheel Snow Splash (premultiplied alpha) + Aerial Fireworks (additive HDR)
    const F = this.fxData;
    let nSpray = 0;
    for (let i = 0; i < this.spray.length && nSpray < MAX_SPRAY; i++) {
      const sp = this.spray[i];
      const u = sp.life / sp.max;
      const a = w.road.at(sp.s, this._a);
      const wx = a.x + Math.cos(a.th) * sp.d - ox;
      const wz = a.z - Math.sin(a.th) * sp.d - oz;
      const alpha = (sp.kind === 1 ? (1 - u * u) * 0.92 : Math.sin(Math.min(1, u * 3.5) * Math.PI * 0.5) * (1 - u) * 0.62);
      const o = nSpray * 16;
      F[o] = wx; F[o + 1] = sp.y; F[o + 2] = wz; F[o + 3] = sp.size;
      F[o + 4] = 0.93; F[o + 5] = 0.96; F[o + 6] = 1.0; F[o + 7] = alpha;
      F[o + 8] = 0; F[o + 9] = 1; F[o + 10] = 0; F[o + 11] = sp.kind;
      F[o + 12] = sp.seed; F[o + 13] = u; F[o + 14] = 0; F[o + 15] = 0;
      nSpray++;
    }

    let nFw = 0;
    const fwStart = nSpray;
    // Ascending rocket heads
    for (let i = 0; i < this.rockets.length && nFw < MAX_FW; i++) {
      const r = this.rockets[i];
      const a = w.road.at(r.s, this._a);
      const sn = Math.sin(a.th), cs = Math.cos(a.th);
      const wx = a.x + cs * r.d - ox, wz = a.z - sn * r.d - oz;
      const vx = sn * r.vs + cs * r.vd, vz = cs * r.vs - sn * r.vd;
      const o = (fwStart + nFw) * 16;
      F[o] = wx; F[o + 1] = r.y; F[o + 2] = wz; F[o + 3] = 0.34;
      F[o + 4] = 5.5; F[o + 5] = 4.0; F[o + 6] = 1.6; F[o + 7] = 1.0;
      F[o + 8] = vx * 0.08; F[o + 9] = r.vy * 0.08; F[o + 10] = vz * 0.08; F[o + 11] = 2;
      F[o + 12] = 0.5; F[o + 13] = 0.2; F[o + 14] = 0; F[o + 15] = 0;
      nFw++;
    }
    // Burst sparks & core flashes
    for (let i = 0; i < this.sparks.length && nFw < MAX_FW; i++) {
      const k = this.sparks[i];
      const u = k.life / k.max;
      const a = w.road.at(k.s, this._a);
      const sn = Math.sin(a.th), cs = Math.cos(a.th);
      const wx = a.x + cs * k.d - ox, wz = a.z - sn * k.d - oz;
      const vx = sn * k.vs + cs * k.vd, vz = cs * k.vs - sn * k.vd;
      const fade = Math.pow(1 - u, k.kind === 3 ? 2.2 : 1.35);
      const tailDt = k.kind === 2 ? 0.155 : 0;
      const o = (fwStart + nFw) * 16;
      F[o] = wx; F[o + 1] = k.y; F[o + 2] = wz; F[o + 3] = k.size * (k.kind === 3 ? (0.5 + u * 1.2) : (1 - 0.35 * u));
      F[o + 4] = k.r; F[o + 5] = k.g; F[o + 6] = k.b; F[o + 7] = fade;
      F[o + 8] = vx * tailDt; F[o + 9] = k.vy * tailDt; F[o + 10] = vz * tailDt; F[o + 11] = k.kind;
      F[o + 12] = k.seed; F[o + 13] = u; F[o + 14] = k.strobe; F[o + 15] = 0;
      nFw++;
    }

    if (nSpray + nFw > 0) {
      setCommon(this.pFx);
      gl.bindVertexArray(this.fxVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.fxBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, F.subarray(0, (nSpray + nFw) * 16));
      if (nSpray > 0) {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArraysInstanced(gl.TRIANGLE_FAN, 0, 4, nSpray);
      }
      if (nFw > 0) {
        // Bind offset for fireworks instances or upload slice cleanly
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, F.subarray(fwStart * 16, (fwStart + nFw) * 16));
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.drawArraysInstanced(gl.TRIANGLE_FAN, 0, 4, nFw);
      }
    }

    // 2) 3D Volumetric Falling Cinema Snow
    if (this.snow > 0.01) {
      const counts = [2400, 1400, 750, 380];
      const nFlakes = counts[Math.min(3, gfxIdx | 0)] || MAX_FLAKES;
      setCommon(this.pSnow);
      this.pSnow.set('uSnow', this.snow);
      gl.bindVertexArray(this.snowVao);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLE_FAN, 0, 4, nFlakes);
    }

    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);
  }
}
