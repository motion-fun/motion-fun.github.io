// 길가 응원단과 급수대
import * as THREE from './lib/three.module.min.js';
import { Builder, G, bendy, TILE } from './world.js';

const SHIRT = ['#ff4d2e', '#1d7fe0', '#ffd21f', '#17a673', '#ff6fa3', '#8a5cf0'], SKIN = ['#f5c9a0', '#e3a878', '#f8d9b8'], HAIR = ['#2a211d', '#5b3a24', '#1d2433'], PANTS = ['#2f4a6b', '#6b5a49', '#3a3f4b'];
const SIGNS = ['화이팅!', '힘내요!', '달려!'], MAX = 46;

// 앞은 +z 방향. 0~2 응원 팻말, 3 풍선, 4 응원 수술, 5 깃발
function person(v) {
  const b = new Builder(), s = SHIRT[v], k = SKIN[v % 3], h = HAIR[(v + 1) % 3], p = PANTS[v % 3];
  for (const q of [-1, 1]) { b.add(G.box, p, q * .13, .38, 0, .2, .76, .22); b.add(G.box, '#ffffff', q * .13, .05, .06, .22, .1, .34); }
  b.add(G.trunk, s, 0, 1.05, 0, .34, .75, .24, Math.PI); b.add(G.leaf, k, 0, 1.68, 0, .27, .29, .27); b.add(G.leaf, h, 0, 1.79, -.05, .3, .24, .28);
  if (v % 2) b.add(G.leaf, h, 0, 1.55, -.2, .24, .34, .14);
  for (const q of [-1, 1]) { b.add(G.ball, '#1c2030', q * .1, 1.69, .25, .035); b.add(G.box, s, q * .4, 1.52, .02, .14, .5, .15, 0, 0, -q * .5); b.add(G.box, k, q * .5, 1.9, .04, .11, .42, .12, 0, 0, -q * .05); b.add(G.leaf, k, q * .5, 2.13, .04, .1); }
  b.add(G.box, '#c8402e', 0, 1.56, .25, .12, .05, .03);
  if (v < 3) for (const q of [-1, 1]) b.add(G.box, '#a9743f', q * .5, 2.25, .06, .05, .5, .05), v < 3 && q > 0 && b.add(G.box, '#e9dcc6', 0, 2.72, .07, 1.5, .68, .04);
  if (v === 3) [['#ff4d2e', -.3, 3.3], ['#ffd21f', .05, 3.65], ['#1d9bf0', .4, 3.25]].forEach(([c, x, y]) => { b.add(G.ball, c, .5 + x, y, 0, .3, .36, .3); b.add(G.box, '#ffffff', .5 + x * .5, (y + 1.9) / 2, .02, .02, y - 2.1, .02, 0, 0, -x * .3); });
  if (v === 4) for (const q of [-1, 1]) for (let i = 0; i < 5; i++) b.add(G.rock, i % 2 ? '#ffffff' : '#ff4d2e', q * .5 + Math.cos(i * 1.3) * .13, 2.24 + Math.sin(i * 1.3) * .13, .06, .17);
  if (v === 5) { b.add(G.box, '#ffffff', .5, 2.6, .04, .05, 1.3, .05); b.add(G.box, '#ffd21f', .95, 2.98, .04, .9, .5, .03); b.add(G.box, '#ff4d2e', .95, 2.98, .06, .9, .16, .03); }
  return b.build();
}
function label(t, bg, fg, w, h, px) {
  const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.scale(2, 2); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 8; x.strokeRect(6, 6, w - 12, h - 12);
  x.fillStyle = fg; x.font = px + 'px "Black Han Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2 + 5); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
}

export class Crowd {
  constructor(scene) {
    const mat = bendy(new THREE.MeshLambertMaterial({ vertexColors: true })), inst = (g, m) => { const o = new THREE.InstancedMesh(g, m, MAX); o.frustumCulled = false; o.count = 0; scene.add(o); return o; };
    this.kinds = SHIRT.map((_, v) => inst(person(v), mat));
    const sg = new THREE.PlaneGeometry(1.5, .68).translate(0, 2.72, .1); this.signs = SIGNS.map((t, i) => inst(sg, bendy(new THREE.MeshBasicMaterial({ map: label(t, ['#ffffff', '#ffd21f', '#ffffff'][i], ['#ff4d2e', '#12303a', '#1d7fe0'][i], 256, 116, 62) }))));
    // 급수대: 탁자, 물컵, 물통, 자원봉사자, 간판
    const b = new Builder(); b.add(G.box, '#ffffff', 0, .95, 0, 1.1, .1, 6.4); b.add(G.box, '#1d7fe0', -.54, .62, 0, .04, .6, 6.4); b.add(G.box, '#1d7fe0', 0, .62, 3.2, 1.1, .6, .04); b.add(G.box, '#ffffff', -.57, .62, 0, .03, .14, 6.4);
    for (const x of [-.45, .45]) for (const z of [-3, 3]) b.add(G.box, '#6d7883', x, .45, z, .08, .9, .08);
    for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) { b.add(G.trunk, '#ffffff', -.32 + j * .3, 1.12, -2.7 + i * .42, .1, .24, .1, Math.PI); b.add(G.cyl, '#4fc3f7', -.32 + j * .3, 1.235, -2.7 + i * .42, .08, .02, .08); }
    for (const z of [2.2, 2.75]) { b.add(G.cyl, '#6fd0f7', .15, 1.4, z, .22, .75, .22); b.add(G.cyl, '#1d7fe0', .15, 1.82, z, .13, .1, .13); }
    for (const z of [-3.4, 3.4]) b.add(G.cyl, '#ffffff', .9, 1.8, z, .07, 3.6, .07);
    this.stand = new THREE.Group(); const body = new THREE.Mesh(b.build(), mat); body.frustumCulled = false; this.stand.add(body);
    const sm = bendy(new THREE.MeshBasicMaterial({ map: label('시원한 물', '#1d7fe0', '#ffffff', 512, 128, 84), side: THREE.DoubleSide })), a = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1), sm); a.position.set(.9, 3.3, 0); a.rotation.y = -Math.PI / 2; a.frustumCulled = false;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.5, .72), sm); f.position.set(.1, 3.15, 3.5); f.frustumCulled = false; this.stand.add(a, f); scene.add(this.stand);
    this.o = new THREE.Object3D(); this.list = []; this.water = []; this.near = 0;
  }
  // len: 코스 길이(칸), gates: 관문 위치들, count: 급수대 수
  course(len, gates, count) {
    let s = 77; const rnd = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; }, L = [];
    const put = (d, side) => L.push({ d, x: side * rnd(5.35, 6.35), v: Math.floor(rnd(0, 6)), p: rnd(0, 6), s: rnd(1.02, 1.3), y: 0 });
    const line = (a, b, step) => { for (let d = a; d < b; d += step) for (const q of [-1, 1]) put(d + rnd(-.4, .4), q); };
    this.water = [...Array(count)].map((_, i) => Math.floor(len * (i + 1) / (count + 1) / TILE) * TILE + 16);
    line(3, 34, 1.9); line(len - 62, len + 16, 1.7); for (const g of gates) line(g - 9, g + 9, 2.1);
    for (let d = 52; d < len - 75; d += rnd(24, 44)) { const q = rnd(0, 1) < .5 ? -1 : 1, n = Math.floor(rnd(3, 8)); for (let i = 0; i < n; i++) put(d + i * 1.35, q); if (rnd(0, 1) < .35) for (let i = 0; i < 3; i++) put(d + i * 1.5, -q); }
    // 급수대 자리는 비우고 자원봉사자를 세웁니다.
    this.list = L.filter(p => !(p.x > 0 && this.water.some(w => Math.abs(p.d - w) < 4.6)));
    for (const w of this.water) { for (const z of [-2.2, .2, 2.4]) this.list.push({ d: w + z, x: 7, v: 4, p: z, s: 1.15 }); for (let i = 0; i < 6; i++) this.list.push({ d: w - 4 + i * 1.7, x: -5.8, v: i, p: i, s: 1.15 }); }
    this.list.sort((a, b) => a.d - b.d); this.i0 = 0; this.last = -1;
  }
  update(d, t) {
    if (d < this.last - 1) this.i0 = 0; this.last = d; const L = this.list, n = Array(6).fill(0), o = this.o; let near = 0;
    while (this.i0 < L.length && L[this.i0].d < d - 15) this.i0++;
    for (let i = this.i0; i < L.length && L[i].d < d + 135; i++) {
      const p = L[i], k = n[p.v]; if (k >= MAX) continue; n[p.v]++; const z = d - p.d, hop = Math.abs(Math.sin(t * 5.2 + p.p)); if (Math.abs(z) < 16) near++;
      o.position.set(p.x, hop * .26, z); o.rotation.set(0, (p.x > 0 ? -1 : 1) * .8, Math.sin(t * 5.2 + p.p) * .07); o.scale.setScalar(p.s); o.updateMatrix(); this.kinds[p.v].setMatrixAt(k, o.matrix); if (p.v < 3) this.signs[p.v].setMatrixAt(k, o.matrix);
    }
    this.kinds.forEach((m, v) => { m.count = n[v]; m.instanceMatrix.needsUpdate = true; if (v < 3) { this.signs[v].count = n[v]; this.signs[v].instanceMatrix.needsUpdate = true; } });
    this.near += (near - this.near) * .06;
    const w = this.water.find(w => w > d - 12); this.stand.visible = w !== undefined && w < d + 200; if (this.stand.visible) this.stand.position.set(5.65, 0, d - w);
  }
}
