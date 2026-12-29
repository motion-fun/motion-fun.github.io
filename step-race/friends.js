// 돌발 친구들: 이 게임을 위해 새로 만든 캐릭터. 나타나면 상대 선수들의 속도가 달라집니다.
import * as THREE from './lib/three.module.min.js';
import { bendy } from './world.js';

const SPH = new THREE.SphereGeometry(1, 36, 26), CON = new THREE.ConeGeometry(1, 1, 28), CYL = new THREE.CylinderGeometry(1, 1, 1, 28), SMILE = new THREE.TorusGeometry(1, .2, 10, 26, Math.PI);
const mats = {}, M = c => mats[c] ||= bendy(new THREE.MeshStandardMaterial({ color: c, roughness: .42 }));
const m = (g, c, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, M(c)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.frustumCulled = false; return o; };
// 얼굴은 카메라 쪽(+z)을 봅니다.
function face(p, y, z, s, gap = .34) {
  for (const q of [-1, 1]) p.add(m(SPH, '#2a2140', q * gap * s, y, z, .11 * s, .15 * s, .06 * s), m(SPH, '#ffffff', q * gap * s - .03 * s, y + .06 * s, z + .05 * s, .042 * s), m(SPH, '#ff8fa3', q * gap * 1.65 * s, y - .17 * s, z - .05 * s, .12 * s, .075 * s, .05 * s));
  p.add(m(SMILE, '#2a2140', 0, y - .1 * s, z + .02 * s, .13 * s, .13 * s, .13 * s, 0, 0, Math.PI));
}
const G = () => new THREE.Group();
function cloud() {   // 뭉게: 장화 신은 연보라 구름
  const g = G(), b = G(); g.add(b); g.b = b; [[0, 0, .95, .82], [-.85, -.12, .62, .56], [.85, -.12, .62, .56], [-.42, .5, .6, .54], [.45, .46, .54, .5], [0, -.3, .9, .5]].forEach(([x, y, r, h]) => b.add(m(SPH, '#d8c9ff', x, y, 0, r, h, r * .8)));
  face(b, .08, .74, 1.05); g.feet = [-1, 1].map(q => { const f = G(); f.position.set(q * .36, -.72, 0); f.add(m(CYL, '#ffd21f', 0, -.12, 0, .17, .34, .17), m(SPH, '#ffd21f', 0, -.3, .08, .2, .13, .28)); b.add(f); return f; });
  g.hands = [-1, 1].map(q => { const h = m(SPH, '#c3aefc', q * 1.42, 0, .1, .2); b.add(h); return h; }); b.position.y = 1.9; return g;
}
function melon() {   // 떼구르: 데굴데굴 구르는 수박
  const g = G(), b = G(); g.add(b); g.b = b; b.add(m(SPH, '#4cc561', 0, 0, 0, 1.05));
  for (let i = 0; i < 7; i++) b.add(m(SPH, '#1f8a46', 0, 0, 0, 1.062, 1.062, .11, 0, i * Math.PI / 7, 0)); b.add(m(SPH, '#ff5d6c', 0, -.02, .5, .74, .66, .62), m(CYL, '#8a5a35', 0, 1.12, 0, .06, .3, .06, 0, 0, .3), m(SPH, '#7ddb5a', .2, 1.18, 0, .24, .07, .13, 0, 0, .3));
  for (const [x, y] of [[-.42, .36], [.42, .36], [0, .5], [-.3, -.42], [.3, -.42]]) b.add(m(SPH, '#2a2140', x, y, .93, .035, .055, .03)); face(b, .06, 1.08, .8); b.position.y = 1.05; return g;
}
function bean() {   // 별콩: 별 더듬이가 달린 민트색 콩
  const g = G(), b = G(); g.add(b); g.b = b; b.add(m(SPH, '#5fe0c0', 0, .95, 0, .72, .95, .62), m(SPH, '#d6fff2', 0, .62, .32, .45, .5, .36), m(CYL, '#ff8a3c', 0, .98, 0, .73, .17, .64), m(SPH, '#ff8a3c', .42, .74, .52, .13, .3, .08, 0, 0, .2)); face(b, 1.36, .5, .85, .3);
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .16 : .34; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const sg = new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 3 });
  for (const q of [-1, 1]) { const st = m(sg, '#ffd21f', q * .42, 2.42, 0, .8); b.add(m(CYL, '#36b899', q * .28, 2.02, 0, .035, .6, .035, 0, 0, -q * .4), st); }
  g.feet = [-1, 1].map(q => { const f = m(SPH, '#36b899', q * .32, .08, .08, .24, .14, .32); b.add(f); return f; }); g.hands = [-1, 1].map(q => { const h = m(SPH, '#5fe0c0', q * .84, 1.05, .1, .14, .28, .14, 0, 0, q * 1); b.add(h); return h; }); return g;
}
function snail() {   // 달달이: 딸기 집을 진 달팽이
  const g = G(), b = G(); g.add(b); g.b = b; b.add(m(SPH, '#ffc98a', 0, .3, .1, .68, .3, 1.25), m(SPH, '#ffc98a', 0, .98, .85, .56, .6, .5), m(CYL, '#ffc98a', 0, .62, .8, .4, .6, .36));
  b.add(m(SPH, '#ff3f55', 0, 1.35, -.45, 1, 1.02, .9), m(SPH, '#ff3f55', 0, .85, -.45, .72, .6, .66)); for (let i = 0; i < 22; i++) { const a = i * 2.4, y = -.75 + i * .07, r = Math.sqrt(Math.max(0, 1 - y * y)); b.add(m(SPH, '#ffe9a8', Math.cos(a) * r, 1.35 + y * 1.02, -.45 + Math.sin(a) * r * .9, .05, .08, .05)); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.add(m(SPH, '#43b85a', Math.cos(a) * .36, 2.33, -.45 + Math.sin(a) * .36, .34, .07, .15, 0, -a, 0)); }
  face(b, 1.05, 1.3, .85, .3); for (const q of [-1, 1]) b.add(m(CYL, '#f0ad66', q * .24, 1.7, .85, .05, .55, .05, 0, 0, -q * .3), m(SPH, '#fff3dc', q * .33, 2, .85, .13)); return g;
}
const ga = n => n + ((n.charCodeAt(n.length - 1) - 0xAC00) % 28 ? '이' : '가');
const CAST = [
  { make: cloud, hi: '뭉게가 놀러 왔어요!', act: r => { const a = r.ahead(); if (!a) return r.slowAll(); a.mod = .5; a.modT = 5; return ga(a.a.name) + ' 구경하느라 느려져요'; } },
  { make: melon, hi: '떼구르가 굴러와요!', act: r => r.slowAll() },
  { make: bean, hi: '별콩이 통통 튀어요!', act: r => { const a = r.behind(); if (!a) return '별콩이 힘껏 응원해요'; a.mod = 1.45; a.modT = 5; return '뒤에서 ' + ga(a.a.name) + ' 빨라져요!'; } },
  { make: snail, hi: '달달이가 길을 건너요!', act: r => { const a = r.first(); if (!a) return '달달이가 길을 비켜 줘요'; a.mod = .45; a.modT = 5; return '1등 ' + ga(a.a.name) + ' 멈칫해요'; } },
];
export class Friends {
  constructor(scene) { this.cast = CAST.map(c => { const g = c.make(); g.visible = false; scene.add(g); return g; }); this.reset([]); }
  reset(at) { const k = [0, 1, 2, 3].sort(() => Math.random() - .5); this.plan = at.map((d, i) => ({ d, k: k[i % 4] })); this.next = 0; this.t = 99; this.cast.forEach(g => g.visible = false); }
  // race: 상대 선수를 고르고 속도를 바꾸는 도우미
  update(d, dt, clock, run, say, race) {
    if (run && this.next < this.plan.length && d >= this.plan[this.next].d) { this.k = this.plan[this.next++].k; this.t = 0; this.said = false; say(CAST[this.k].hi); }
    this.t += dt; const t = this.t, g = this.cast[this.k]; if (!g) return; g.visible = t < 9 && run; if (!g.visible) return;
    if (t > 1.7 && !this.said) { this.said = true; say(CAST[this.k].act(race)); }
    const sm = (a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); }, into = sm(0, 1.3), out = sm(7.4, 9), side = -9 + into * 11.2 + out * 9;
    if (this.k === 0) { g.position.set(side, .7 + Math.sin(clock * 2.2) * .28, -9); g.b.rotation.z = Math.sin(clock * 2.2) * .08; }
    if (this.k === 1) { g.position.set(9 - into * 6.4 + out * 7 + Math.sin(t * 1.6) * .5, Math.abs(Math.sin(clock * 3)) * .25, -9 + Math.sin(t * 1.3) * 1.2); g.b.rotation.z = (1 - into) * -6.283 - out * 6.283 + (t > 1.3 && t < 7.4 ? Math.sin(clock * 5) * .22 : 0); }
    if (this.k === 2) { const h = Math.abs(Math.sin(clock * 5)); g.position.set(side + Math.sin(t * 1.8) * 1, h * 1.1, -8.5); g.b.scale.set(1.06 - h * .1, .9 + h * .16, 1.06 - h * .1); }
    if (this.k === 3) { g.position.set(8 - sm(0, 2) * 5.2 - sm(5.5, 9) * 13, 0, -9); g.rotation.y = -.45; g.b.scale.z = 1 + Math.sin(clock * 6) * .07; }
    g.feet?.forEach((f, i) => f.rotation.x = Math.sin(clock * 11 + i * Math.PI) * .6); g.hands?.forEach((h, i) => h.position.y += (((this.k ? 1.25 : .25) + Math.sin(clock * 9 + i) * .28) - h.position.y) * .3);
  }
}
