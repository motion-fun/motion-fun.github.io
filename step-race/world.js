// 코스: 들판, 도심, 산, 바다. 60칸 길이의 조각을 미리 만들어 이어 붙입니다.
import * as THREE from './lib/three.module.min.js';

export const TILE = 60, TRACK = 9.6;
export const bend = { value: new THREE.Vector2(0, .0009) };
export function bendy(m) {
  m.onBeforeCompile = s => {
    s.uniforms.uBend = bend;
    s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>',
      `#include <project_vertex>
       float bz=max(0.,-mvPosition.z-8.);mvPosition.x+=bz*bz*uBend.x;mvPosition.y-=bz*bz*uBend.y;gl_Position=projectionMatrix*mvPosition;`);
  };
  return m;
}
export const ZONES = [
  { name: '들판', sky: ['#1f86e8', '#bfe9ff'], fog: '#c9ecff', hill: '#5fae6e', hillY: .5, sun: 2.5 },
  { name: '도심', sky: ['#2787e6', '#ffe9d0'], fog: '#e3ecf2', hill: '#7fa0b4', hillY: .42, sun: 2.5 },
  { name: '산', sky: ['#2f63d6', '#d5e4ff'], fog: '#cfdcf7', hill: '#6f86b8', hillY: 1.5, sun: 2.5 },
  { name: '바다', sky: ['#0a86e6', '#d2f3ff'], fog: '#cfeffa', hill: '#58a7b5', hillY: .28, sun: 2.8 },
];

let seed = 7;
const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const pick = a => a[Math.floor(rnd(a.length))];

export const G = {
  ball: new THREE.IcosahedronGeometry(1, 2), rock: new THREE.IcosahedronGeometry(1, 0), leaf: new THREE.IcosahedronGeometry(1, 1), bush: new THREE.IcosahedronGeometry(1, 3),
  cone: new THREE.ConeGeometry(1, 1, 16), cyl: new THREE.CylinderGeometry(1, 1, 1, 18), trunk: new THREE.CylinderGeometry(.65, 1, 1, 12),
  box: new THREE.BoxGeometry(1, 1, 1), disc: new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), peak: new THREE.ConeGeometry(1, 1, 7, 4),
};
for (const k in G) { const g = G[k].index ? G[k].toNonIndexed() : G[k]; if (k === 'rock' || k === 'peak' || k === 'box') g.computeVertexNormals(); G[k] = g; }

const E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), M4 = new THREE.Matrix4(), N3 = new THREE.Matrix3(), C = new THREE.Color();
export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, color, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
    M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)); N3.getNormalMatrix(M4); C.set(color);
    const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      V.fromBufferAttribute(P, i).applyMatrix4(M4); this.p.push(V.x, V.y, V.z);
      V.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); this.n.push(V.x, V.y, V.z);
      this.c.push(C.r, C.g, C.b);
    }
  }
  tri(a, b, c, ca, cb = ca, cc = ca) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    V.set(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]).normalize();
    [[a, ca], [b, cb], [c, cc]].forEach(([p, k]) => { this.p.push(...p); this.n.push(V.x, V.y, V.z); this.c.push(k.r, k.g, k.b); });
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}

const ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// 땅 높이. 조각의 앞뒤 끝은 0으로 모여 이음매가 맞습니다.
function height(zone, x, z, ph) {
  const u = Math.sin(Math.PI * z / TILE), e = Math.pow(Math.max(0, u), .45), ax = Math.abs(x);
  if (zone === 0) return ease(9, 34, ax) * e * (2.6 + 2.2 * Math.sin(x * .09 + ph));
  if (zone === 1) return 0;
  if (zone === 2) return ease(7.5, 40, ax) * e * (13 + 5 * Math.sin(x * .13 + ph) + 2 * Math.sin(z * .4 + x));
  return x < 0 ? -ease(6.5, 11, ax) * .7 : ease(10, 34, ax) * e * 4;
}
const PAL = [
  { g: ['#58bf3f', '#7fd34b', '#46a83c'], t: ['#d9a566', '#cf9857'] },
  { g: ['#d9d5cc', '#d0ccc4', '#aeb1b3'], t: ['#d2694b', '#c96144'] },
  { g: ['#6fae54', '#8f9a8c', '#7b8a86'], t: ['#c2a88b', '#b59a7c'] },
  { g: ['#ffe0a0', '#fbd48a', '#f4ca7c'], t: ['#e9b777', '#dfaa68'] },
];

function buildTile(zone, variant) {
  seed = 991 * (zone + 1) + 77 * variant + 13; const b = new Builder(), ph = variant * 2.1 + zone, pal = PAL[zone];
  const H = (x, z) => height(zone, x, z, ph);
  // 땅
  const xs = [-90, -62, -44, -34, -26, -20, -15, -11, -8, -TRACK / 2, TRACK / 2, 9, 12, 15, 20, 26, 34, 44, 62, 90], nz = 12;
  const col = (x, z, y) => {
    if (zone === 3 && x < -8.4) return new THREE.Color(x < -34 ? '#0b74c4' : x < -16 ? '#1295d6' : '#2fc4dd');
    if (zone === 3 && x < -6.5) return new THREE.Color('#eec27c');
    if (zone === 1) return new THREE.Color(x > -15 && x < -8 ? '#59626d' : Math.round(z / 5) % 2 ? '#dcd8cf' : '#d2cec6');
    if (zone === 2 && y > 9) return new THREE.Color(y > 13.5 ? '#ffffff' : '#98a0ab');
    if (zone === 2 && y > 4) return new THREE.Color(pal.g[2]);
    if (zone === 3 && x > 18) return new THREE.Color('#79c65a');
    return new THREE.Color(pal.g[Math.floor(rnd(zone === 2 ? 1.4 : 3))]);
  };
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < nz; j++) {
    const x0 = xs[i], x1 = xs[i + 1], z0 = j * TILE / nz, z1 = (j + 1) * TILE / nz, track = x0 >= -TRACK / 2 - .01 && x1 <= TRACK / 2 + .01;
    const p = (x, z) => [x, H(x, z), -z], a = p(x0, z0), c = p(x1, z0), d = p(x1, z1), e = p(x0, z1);
    const k1 = track ? new THREE.Color(pal.t[j % 2]) : col((x0 + x1) / 2, z0, (a[1] + c[1] + d[1]) / 3), k2 = track ? k1 : col((x0 + x1) / 2, z0, (a[1] + d[1] + e[1]) / 3);
    b.tri(a, c, d, k1); b.tri(a, d, e, k2);
  }
  // 레인
  for (let i = 0; i <= 6; i++) for (let j = 0; j < 12; j++) b.add(G.box, i % 6 ? '#fff3dc' : '#ffffff', (i - 3) * 1.6, .03, -(j + .5) * 5, i % 6 ? .07 : .18, .02, 5);
  const shade = (x, y, z, r) => b.add(G.disc, new THREE.Color(pal.g[2]).multiplyScalar(.72), x + r * .35, y + .05, z - r * .1, r, 1, r * .8);
  const spot = (min, max, side) => { const s = side || (rnd() < .5 ? -1 : 1), x = s * rnd(min, max), z = rnd(1, TILE - 1); return [x, H(x, z), -z]; };

  const tree = (x, y, z, s, cs) => {
    shade(x, y, z, 1.7 * s); b.add(G.trunk, '#8a5a35', x, y + 1.1 * s, z, .28 * s, 2.4 * s, .28 * s);
    b.add(G.bush, cs[2], x, y + 2.8 * s, z, 1.55 * s, 1.35 * s, 1.55 * s, 0, rnd(6)); b.add(G.bush, cs[0], x + .5 * s, y + 3.6 * s, z + .3 * s, 1.15 * s, 1.05 * s, 1.15 * s, 0, rnd(6));
    b.add(G.bush, cs[1], x - .45 * s, y + 4.1 * s, z, .95 * s, .9 * s, .95 * s, 0, rnd(6));
  };
  const pine = (x, y, z, s, snow) => {
    shade(x, y, z, 1.3 * s); b.add(G.trunk, '#76492c', x, y + .6 * s, z, .2 * s, 1.4 * s, .2 * s);
    [[1.45, 1.8, 1.9], [1.15, 1.7, 2.9], [.8, 1.6, 3.9]].forEach(([r, h, yy], i) => b.add(G.cone, ['#1f7a50', '#27905a', '#35a865'][i], x, y + yy * s, z, r * s, h * s, r * s, 0, rnd(6)));
    if (snow) b.add(G.cone, '#ffffff', x, y + 4.35 * s, z, .42 * s, .8 * s, .42 * s);
  };
  const flower = (x, y, z, c, s = 1) => {
    b.add(G.box, '#2f8f3a', x, y + .25 * s, z, .06, .5 * s, .06); b.add(G.rock, c, x, y + .58 * s, z, .24 * s, .15 * s, .24 * s, 0, rnd(6)); b.add(G.rock, '#ffd21f', x, y + .68 * s, z, .1 * s);
  };
  const rock = (x, y, z, s, c = '#97a0a8') => { shade(x, y, z, s * 1.1); b.add(G.rock, c, x, y + s * .35, z, s, s * .75, s * .9, rnd(.4), rnd(6), 0); };
  const grass = (x, y, z, c) => { for (let i = 0; i < 3; i++) b.add(G.cone, c, x + rnd(-.2, .2), y + .25, z + rnd(-.2, .2), .08, rnd(.4, .75), .08, rnd(-.25, .25), 0, rnd(-.25, .25)); };

  if (zone === 0) {
    for (let i = 0; i < 9; i++) tree(...spot(13, 55), rnd(.8, 1.35), ['#4fb83f', '#8ada4c', '#379a3b']);
    for (let i = 0; i < 90; i++) flower(...spot(5.6, 20), pick(['#ff5a7a', '#ffffff', '#ff9f1c', '#b36bff', '#ff4d2e']), rnd(.8, 1.3));
    for (let i = 0; i < 50; i++) grass(...spot(5.3, 16), '#3c9a35');
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const z = i * 5 + 2.5; b.add(G.box, '#fff8ea', s * 7.4, .5, -z, .16, 1.1, .16); b.add(G.box, '#fff8ea', s * 7.4, .75, -z - 2.5, .08, .13, 5); b.add(G.box, '#fff8ea', s * 7.4, .4, -z - 2.5, .08, .13, 5); }
    for (let i = 0; i < 4; i++) { const [x, y, z] = spot(10, 22); shade(x, y, z, 1.2); b.add(G.cyl, '#f1c550', x, y + .85, z, .9, 1.3, .9, 0, rnd(3), Math.PI / 2); }
    for (let i = 0; i < 6; i++) { const [x, y, z] = spot(10, 26), r = rnd(6); shade(x, y, z, .9); b.add(G.leaf, '#ffffff', x, y + .85, z, .8, .6, .6, 0, r); b.add(G.ball, '#39333f', x + Math.cos(r) * .85, y + 1.05, z - Math.sin(r) * .85, .27); for (const [q, w] of [[.4, .25], [.4, -.25], [-.4, .25], [-.4, -.25]]) b.add(G.box, '#39333f', x + q, y + .25, z + w, .12, .55, .12); }
    { const x = variant ? 21 : -22, z = -30, y = H(x, 30); shade(x, y, z, 3); b.add(G.trunk, '#fff4e2', x, y + 3, z, 1.8, 7, 1.8); b.add(G.cone, '#e8452c', x, y + 7.4, z, 1.7, 2, 1.7); b.add(G.box, '#8a5a35', x, y + .9, z + 1.75, .9, 1.8, .2);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .5; b.add(G.box, '#ffffff', x + Math.cos(a) * 2.1, y + 6 + Math.sin(a) * 2.1, z + 1.9, 3.8, .7, .08, 0, 0, a); } b.add(G.ball, '#e8452c', x, y + 6, z + 1.95, .35); }
  } else if (zone === 1) {
    const quad = (p, q, r, t, c) => { const k = new THREE.Color(c); b.tri(p, q, r, k); b.tri(p, r, t, k); };
    // 건물: 길 쪽 면과 달려오는 쪽 면에 창문을 답니다.
    const building = (s, x0, z, w, d, h, c, glass) => {
      const cx = s * (x0 + w / 2), xl = s * (x0 - .04), zf = z + d / 2 + .04, win = glass ? ['#bfeaff', '#8fd3f5', '#e8f8ff'] : ['#35506b', '#ffe08a', '#4a6a88'], fh = 1.75;
      b.add(G.box, c, cx, h / 2, z, w, h, d); b.add(G.box, new THREE.Color(c).multiplyScalar(.7), cx, h + .15, z, w + .3, .35, d + .3);
      for (let y = 3.1; y < h - 1.3; y += fh) {
        const nd = Math.floor(d / 1.7), nw = Math.floor(w / 1.7);
        for (let i = 0; i < nd; i++) { const zz = z - d / 2 + (i + .5) * d / nd, k = pick(win), p = [xl, y, zz - .45], q = [xl, y, zz + .45], r = [xl, y + 1.05, zz + .45], t = [xl, y + 1.05, zz - .45]; s > 0 ? quad(p, q, r, t, k) : quad(q, p, t, r, k); }
        for (let i = 0; i < nw; i++) { const xx = cx - w / 2 + (i + .5) * w / nw; quad([xx - .45, y, zf], [xx + .45, y, zf], [xx + .45, y + 1.05, zf], [xx - .45, y + 1.05, zf], pick(win)); }
      }
      // 1층 가게: 유리창, 문, 차양
      const q0 = z - d / 2 + .4, q1 = z + d / 2 - .4; s > 0 ? quad([xl, .3, q0], [xl, .3, q1], [xl, 2, q1], [xl, 2, q0], '#cfeefa') : quad([xl, .3, q1], [xl, .3, q0], [xl, 2, q0], [xl, 2, q1], '#cfeefa');
      const aw = pick(['#ff4d2e', '#17a673', '#1d7fe0', '#ffd21f', '#ff6fa3']); for (let i = 0; i < 6; i++) b.add(G.box, i % 2 ? '#ffffff' : aw, s * (x0 - .5), 2.35, q0 + (i + .5) * (q1 - q0) / 6, 1.15, .1, (q1 - q0) / 6, 0, 0, s * .32);
      if (h > 12) { b.add(G.cyl, '#8a939c', cx, h + 1, z, .9, 1.6, .9); b.add(G.cone, '#c65a3c', cx, h + 2.1, z, 1.05, .7, 1.05); } else b.add(G.box, '#aeb6bd', cx, h + .7, z, 1.5, .9, 1.2);
    };
    const wall = ['#f6dcb4', '#ea7f5f', '#7db7dd', '#f4bf47', '#eef1f2', '#8fd0bd', '#d08d63', '#93a4d4'];
    for (const [s, x0] of [[1, 10.4], [-1, 17.5]]) for (let i = 0; i < 6; i++) building(s, x0 + rnd(.8), -(i * 10 + 5), rnd(6, 8.5), rnd(7.6, 9), rnd(7, 19), wall[(i * 3 + variant * 2 + (s > 0 ? 0 : 4)) % 8]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) building(s, rnd(27, 40), -(i * 15 + 7), rnd(8, 11), rnd(8, 11), rnd(22, 40), pick(['#3f8fc4', '#4d7fb5', '#5aa7c9', '#c8d3dc']), true);
    // 가로수, 가로등, 화분, 벤치
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -(i * 12 + 4), x = s * 7.1; b.add(G.box, '#8c6a4f', x, .06, z, 1.3, .12, 1.3); tree(x, 0, z, .82, i % 2 ? ['#4fb83f', '#8ada4c', '#379a3b'] : ['#3fae5a', '#7ed36a', '#2c8f4b']);
      const lz = z - 6; b.add(G.cyl, '#2f3d4a', s * 6.4, 2.6, lz, .08, 5.2, .08); b.add(G.box, '#2f3d4a', s * 5.8, 5.2, lz, 1.4, .1, .12); b.add(G.box, '#fff3b8', s * 5.3, 5.08, lz, .6, .14, .3);
      if (i % 2) { b.add(G.box, '#b9763f', s * 7.7, .55, lz + 1.6, .6, .12, 2.2); b.add(G.box, '#b9763f', s * 8, .95, lz + 1.6, .1, .55, 2.2); b.add(G.box, '#2f3d4a', s * 7.7, .27, lz + 1.6, .4, .5, 1.8); } else { b.add(G.box, '#e9e4da', s * 7.6, .35, lz + 1.4, .9, .7, .9); for (let k = 0; k < 5; k++) b.add(G.rock, pick(['#ff5a7a', '#ffd21f', '#ffffff', '#b36bff']), s * 7.6 + rnd(-.3, .3), .85, lz + 1.4 + rnd(-.3, .3), .2); } }
    // 왼쪽 찻길: 차선, 자동차, 버스
    for (let i = 0; i < 10; i++) b.add(G.box, '#ffffff', -11.5, .03, -(i * 6 + 3), .14, .02, 2.6);
    const wheel = (x, z, r) => b.add(G.cyl, '#22282f', x, r, z, r, .22, r, 0, 0, Math.PI / 2);
    const car = (x, z, c) => { b.add(G.disc, '#3f464f', x, .04, z, 1.35, 1, 2.3); b.add(G.box, c, x, .72, z, 1.75, .65, 3.7); b.add(G.box, '#cdeefb', x, 1.28, z + .15, 1.5, .55, 2); b.add(G.box, c, x, 1.6, z + .15, 1.55, .12, 2.05); b.add(G.box, '#ff3b2e', x - .6, .78, z + 1.87, .35, .18, .06); b.add(G.box, '#ff3b2e', x + .6, .78, z + 1.87, .35, .18, .06); for (const q of [-.85, .85]) for (const w of [-1.15, 1.15]) wheel(x + q, z + w, .36); };
    car(-9.8, -9, '#ffd21f'); car(-13.1, -20, '#ff4d2e'); car(-9.8, -36, '#ffffff'); car(-13.1, -52, '#1d7fe0');
    { const x = -13.1, z = variant ? -36 : -2; b.add(G.box, variant ? '#17a673' : '#1d7fe0', x, 1.6, z, 2.1, 2.4, 6.6); b.add(G.box, '#cdeefb', x, 2, z, 2.16, .85, 5.9); b.add(G.box, '#ffffff', x, 2.86, z, 2.1, .14, 6.6); for (const q of [-1, 1]) for (const w of [-2.1, 2.1]) wheel(x + q, z + w, .45); }
    // 횡단보도, 신호등
    for (let i = 0; i < 11; i++) b.add(G.box, '#ffffff', (i - 5) * .86, .045, -31, .46, .02, 2.8);
    for (const s of [-1, 1]) { b.add(G.cyl, '#2f3d4a', s * 5.5, 2, -33, .09, 4, .09); b.add(G.box, '#22282f', s * 5.5, 4.2, -33, .5, 1.3, .4); ['#ff4d2e', '#ffd21f', '#3ddc6a'].forEach((c, i) => b.add(G.ball, c, s * 5.5, 4.6 - i * .4, -32.78, .15)); }
  } else if (zone === 2) {
    for (let i = 0; i < 34; i++) { const p = spot(8.5, 36); pine(...p, rnd(.8, 1.6), p[1] > 5); }
    for (let i = 0; i < 26; i++) rock(...spot(5.9, 26), rnd(.35, 1.7), pick(['#8d96a3', '#a7adb6', '#7a8290']));
    for (let i = 0; i < 34; i++) flower(...spot(5.6, 10), pick(['#7a5cff', '#ffffff', '#ffcf3a']), .8);
    for (let i = 0; i < 30; i++) grass(...spot(5.3, 10), '#4d8f45');
    for (const [x, h, r] of [[-58, 40, 24], [56, 46, 26], [-74, 52, 26], [78, 38, 22]]) { const z = -rnd(14, 46); b.add(G.peak, '#6f7d97', x, h / 2 - 3, z, r, h, r, 0, rnd(6)); b.add(G.peak, '#ffffff', x, h * .86 - 3, z, r * .3, h * .3, r * .3, 0, rnd(6)); }
    { const x = variant ? -13 : 13, z = 30; b.add(G.box, '#dff6ff', x * 1.45, 4.5, -z, .5, 9, 2.2, 0, 0, x < 0 ? .5 : -.5); b.add(G.box, '#7fd6f5', x * 1.4, 4.4, -z, .5, 9, 1.3, 0, 0, x < 0 ? .5 : -.5); b.add(G.disc, '#46bfe6', x * .84, .12, -z, 2.6, 1, 3.2); for (let i = 0; i < 7; i++) rock(x * .84 + Math.cos(i) * 2.7, .1, -z + Math.sin(i) * 3.3, .5); }
  } else {
    const palm = (x, y, z, s) => {
      shade(x, y, z, 1.4 * s); const l = rnd(-.25, .25); for (let i = 0; i < 5; i++) b.add(G.trunk, i % 2 ? '#a9743f' : '#bd8750', x + l * i * i * .16 * s, y + (.5 + i) * s, z, .24 * s, 1.1 * s, .24 * s, 0, 0, -l * i * .18);
      const tx = x + l * 4 * s, ty = y + 5.1 * s; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b.add(G.rock, i % 2 ? '#2fa84f' : '#48c25a', tx + Math.cos(a) * 1.2 * s, ty - .1 * s, z + Math.sin(a) * 1.2 * s, 1.5 * s, .13 * s, .42 * s, 0, -a, -.38); }
      b.add(G.ball, '#7a4a28', tx + .2, ty - .3 * s, z + .2, .2 * s); b.add(G.ball, '#7a4a28', tx - .2, ty - .35 * s, z + .1, .2 * s);
    };
    for (let i = 0; i < 9; i++) palm(...spot(7.5, 26, 1), rnd(.95, 1.4));
    for (let i = 0; i < 5; i++) { const x = rnd(6.8, 9.2), z = -(6 + i * 11 + rnd(4)), c = pick(['#ff4d2e', '#ffd21f', '#ff6fa3', '#1d9bf0']); shade(x, 0, z, 1.6); b.add(G.cyl, '#ffffff', x, 1.2, z, .06, 2.4, .06); b.add(G.cone, c, x, 2.5, z, 1.6, .7, 1.6); b.add(G.cone, '#ffffff', x, 2.72, z, .7, .32, .7); b.add(G.box, pick(['#ffffff', '#ffe27a']), x + 1.1, .06, z + .4, .9, .08, 1.9); }
    for (let i = 0; i < 16; i++) { const [x, , z] = spot(5.1, 6.6); b.add(G.rock, pick(['#ff9a7a', '#ffffff', '#ffc2d4']), x, .08, z, .18, .1, .16, 0, rnd(6)); }
    for (let i = 0; i < 24; i++) grass(...spot(12, 26, 1), '#4fae45');
    for (let i = 0; i < 9; i++) rock(-rnd(11, 26), -.6, -rnd(2, 58), rnd(.6, 1.7), '#7f8b95');
    const boat = (x, z, c) => { b.add(G.box, c, x, -.3, z, 3, .8, 1.3); b.add(G.box, '#ffffff', x, .18, z, 3.1, .15, 1.4); b.add(G.cyl, '#8a5a35', x, 2.3, z, .07, 4.6, .07); b.tri([x + .15, .7, z], [x + 2.1, .8, z], [x + .15, 4.4, z], new THREE.Color('#ffffff')); b.tri([x + 2.1, .8, z], [x + .15, .7, z], [x + .15, 4.4, z], new THREE.Color('#ffffff')); b.tri([x - .15, .8, z], [x - .15, 3.8, z], [x - 1.4, .8, z], new THREE.Color(c)); b.tri([x - .15, 3.8, z], [x - .15, .8, z], [x - 1.4, .8, z], new THREE.Color(c)); };
    boat(-rnd(13, 17), -14, '#ff4d2e'); boat(-rnd(21, 28), -42, '#ffd21f');
    if (variant) { const x = -21, z = -28; for (let i = 0; i < 5; i++) b.add(G.trunk, i % 2 ? '#ffffff' : '#e8452c', x, 1 + i * 1.7, z, 1.5 - i * .17, 1.8, 1.5 - i * .17); b.add(G.cyl, '#ffe27a', x, 9.4, z, .65, .9, .65); b.add(G.cone, '#e8452c', x, 10.3, z, 1, 1, 1); for (let i = 0; i < 9; i++) b.add(G.rock, '#7f8b95', x + Math.cos(i * .7) * 2.6, -.5, z + Math.sin(i * .7) * 2.6, 1.3, .9, 1.2, 0, i); }
  }
  return b.build();
}

function textTex(t, bg, fg) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 1024, 160);
  for (let i = 0; i < 32; i++) for (let j = 0; j < 5; j++) if (i < 5 || i > 26) { x.fillStyle = (i + j) % 2 ? '#fff' : '#12303a'; x.fillRect(i * 32, j * 32, 32, 32); }
  x.fillStyle = fg; x.font = '110px "Black Han Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 512, 86);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
}

export class World {
  constructor(scene) {
    this.scene = scene; this.cache = {}; this.mat = bendy(new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.slots = [...Array(5)].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); m.frustumCulled = false; scene.add(m); return m; });
    // 파도 거품
    this.foam = []; const fm = bendy(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75 }));
    for (let i = 0; i < 3; i++) { const g = new THREE.PlaneGeometry(.55 - i * .12, TILE * 5, 1, 90).rotateX(-Math.PI / 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setX(k, p.getX(k) + Math.sin(p.getZ(k) * .4 + i * 2) * .5); const m = new THREE.Mesh(g, fm); m.frustumCulled = false; scene.add(m); this.foam.push(m); }
    // 하늘, 해, 먼 산, 구름
    this.skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform vec3 a,b;void main(){vec3 d=normalize(v);vec3 c=mix(b,a,smoothstep(-.04,.5,d.y));float s=dot(d,normalize(vec3(.42,.36,-.83)));c+=vec3(1.,.85,.5)*pow(max(s,0.),24.)*.35;c=mix(c,vec3(1.,.97,.82),smoothstep(.9945,.996,s));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` }));
    this.sky.renderOrder = -2; scene.add(this.sky);
    seed = 4242; const hb = new Builder(); for (let i = 0; i < 34; i++) { const a = -Math.PI * (i / 33), r = rnd(215, 265), h = rnd(26, 60); hb.add(G.peak, i % 2 ? '#ffffff' : '#d3dbe6', Math.cos(a) * r, h / 2 - 14, Math.sin(a) * r, rnd(26, 44), h, rnd(26, 44), 0, rnd(6)); }
    this.hillM = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }); this.hills = new THREE.Mesh(hb.build(), this.hillM); scene.add(this.hills);
    const cb = new Builder(); for (let i = 0; i < 13; i++) { const x = rnd(-170, 170), y = rnd(48, 105), z = -rnd(170, 230), s = rnd(5, 10); for (let k = 0; k < 5; k++) cb.add(G.ball, '#ffffff', x + (k - 2) * s * .85, y + rnd(s * .3), z, s * (1 - Math.abs(k - 2) * .24), s * .55 * (1 - Math.abs(k - 2) * .2), s * .6); }
    this.clouds = new THREE.Mesh(cb.build(), new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: '#e6f0fa', emissiveIntensity: .62 })); scene.add(this.clouds);
    // 새
    this.birds = [...Array(6)].map((_, i) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, fog: false }); g.w = [-1, 1].map(s => { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.3, 0, 0, .35, s * 1.5, .1, .15], 3)); const w = new THREE.Mesh(t, m); g.add(w); return w; }); g.o = i; scene.add(g); return g; });
    this.sun = new THREE.DirectionalLight('#fff1d0', 2.5); this.sun.position.set(-7, 12, 8); scene.add(this.sun);
    const fill = new THREE.DirectionalLight('#ffffff', 1.1); fill.position.set(5, 6, -10); scene.add(fill); this.hemi = new THREE.HemisphereLight('#dff1ff', '#8fb56a', 1.6); scene.add(this.hemi);
    scene.fog = new THREE.Fog('#ffffff', 70, 205);
    this.gates = ['#ff4d2e', '#ff4d2e', '#1f7a50', '#1f7a50', '#1f7a50'].map((c, i) => this.gate(i, c));
    this.now = { hillY: .5, a: new THREE.Color(), b: new THREE.Color(), f: new THREE.Color(), h: new THREE.Color() }; this.first = true; this.mood = { rain: 0, dusk: 0 }; this.fill = fill; this.course(0, 300);
  }
  gate(i, c) {
    const b = new Builder(), w = TRACK / 2 + .7; for (const s of [-1, 1]) { b.add(G.box, i < 2 ? '#ffffff' : '#a9743f', s * w, 2.7, 0, .42, 5.4, .42); b.add(G.box, c, s * w, .3, 0, .9, .6, .9); b.add(G.ball, '#ffd21f', s * w, 5.65, 0, .42); }
    const g = new THREE.Group(), m = new THREE.Mesh(b.build(), this.mat); m.frustumCulled = false; g.add(m);
    g.ban = new THREE.Mesh(new THREE.PlaneGeometry(TRACK + 1.4, 1.65, 8, 1), bendy(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))); g.ban.position.y = 4.75; g.ban.frustumCulled = false; g.add(g.ban); g.c = c; this.scene.add(g); return g;
  }
  // kind: 0~3은 한 곳, 4는 네 곳을 차례로. len은 화면 칸 단위 코스 길이
  course(kind, len) {
    this.kind = kind; this.len = len; this.zl = Math.max(1, Math.round(len / 4 / TILE)) * TILE; const set = (g, d, t) => { g.d = d; g.visible = d !== null; if (d === null) return; g.ban.material.map?.dispose(); g.ban.material.map = textTex(t, g.c, '#fff'); g.ban.material.needsUpdate = true; };
    set(this.gates[0], 14, '출발'); set(this.gates[1], len, '도착');
    for (let i = 1; i < 4; i++) set(this.gates[i + 1], kind === 4 ? this.zl * i : null, ZONES[i].name);
  }
  zoneAt(d) { return this.kind < 4 ? this.kind : Math.min(3, Math.max(0, Math.floor((Math.floor(d / TILE) * TILE + 1) / this.zl))); }
  geo(z, v) { return this.cache[z + '_' + v] ||= buildTile(z, v); }
  warm(z) { this.geo(z, 0); this.geo(z, 1); }
  update(d, t, dt, cam) {
    const k0 = Math.floor(d / TILE) - 1;
    this.slots.forEach((_, i) => { const k = k0 + i, m = this.slots[((k % 5) + 5) % 5], z = this.zoneAt(Math.max(0, k * TILE)), g = this.geo(z, ((k % 2) + 2) % 2); if (m.geometry !== g) m.geometry = g; m.position.z = d - k * TILE; });
    this.gates.forEach(g => { if (g.d !== null) { g.position.z = d - g.d; g.visible = g.position.z < 1.5 && this.showGates !== false && g.position.z > -210; } });
    const zi = this.zoneAt(d), Z = ZONES[zi], q = this.first ? 1 : 1 - Math.exp(-dt * 1.3), n = this.now, C2 = new THREE.Color(); this.first = false; this.zone = zi;
    n.a.lerp(C2.set(Z.sky[0]), q); n.b.lerp(C2.set(Z.sky[1]), q); n.f.lerp(C2.set(Z.fog), q); n.h.lerp(C2.set(Z.hill), q); n.hillY += (Z.hillY - n.hillY) * q;
    const { rain, dusk, snow = 0 } = this.mood, mix = (c, w, u) => c.lerp(C2.set(w), rain * .82).lerp(C2.set(u), dusk * .85).lerp(C2.set(w === '#647b92' ? '#8ea6c0' : '#e6eef5'), snow * .75), F = this.scene.fog.color;   // 비와 노을에 따른 하늘빛
    mix(this.skyU.a.value.copy(n.a), '#647b92', '#5a4aa8'); mix(this.skyU.b.value.copy(n.b), '#b4c4cf', '#ff9b63'); mix(F.copy(n.f), '#b3c1ca', '#f7ab86'); this.hillM.color.copy(n.h).lerp(F, .28 + dusk * .3);
    this.mat.emissive.setScalar(snow * .26); this.sun.color.set('#fff1d0').lerp(C2.set('#ff9a4d'), dusk * .8); this.hemi.intensity = 1.6 - rain * .5 - dusk * .45; this.fill.intensity = 1.1 - dusk * .4; this.hills.scale.y = n.hillY; this.sun.intensity += (Z.sun * (1 - rain * .6) - this.sun.intensity) * Math.max(q, .05);
    this.foam.forEach((m, i) => { const sea = zi === 3 || this.zoneAt(d + 150) === 3; m.visible = sea; if (sea) { const s0 = this.kind === 4 ? this.zl * 3 : -1e4; m.position.set(-8.6 - i * 1.7 + Math.sin(t * .9 + i) * .6, [-.2, -.5, -.62][i], Math.min(d - s0 - TILE * 2.5, -TILE * 2.5 + 30)); } });
    const far = Math.min(1, d / 60); bend.value.x = (Math.sin(d * .011) * .0012 + Math.sin(d * .0047 + 1) * .0007) * far; bend.value.y = .0009 + Math.sin(d * .0083) * .00075 * far;   // 굽이와 오르내림
    for (const o of [this.sky, this.hills, this.clouds]) o.position.set(cam.position.x, 0, 0); this.clouds.position.x += Math.sin(t * .01) * 30; this.hills.position.x += bend.value.x * 7000; this.hills.position.y = (.0009 - bend.value.y) * 9000;
    this.birds.forEach((g, i) => { const a = t * .25 + i * .22; g.position.set(Math.sin(a) * 26 + (i % 3) * 2, 15 + (i % 2) * 1.5 + Math.sin(t + i), -52 + Math.cos(a) * 14); g.rotation.y = Math.PI / 2 + a; const f = Math.sin(t * 7 + i) * .55; g.w[0].rotation.z = -f; g.w[1].rotation.z = f; });
  }
}
