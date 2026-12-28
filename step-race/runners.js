// 동물 선수: 도형을 조립한 캐릭터. 다리는 걸음 위상(phase)에 맞춰 움직입니다.
import * as THREE from './lib/three.module.min.js';
import { bendy } from './world.js';

export const ANIMALS = [
  { id: 'dog', kind: '강아지', name: '몽이', fur: '#f0b465', belly: '#fff3dc', ear: '#b97838', shirt: '#ff4d2e' },
  { id: 'cat', kind: '고양이', name: '치즈', fur: '#ff9d42', belly: '#fff3dc', ear: '#ff9d42', shirt: '#1d7fe0' },
  { id: 'rabbit', kind: '토끼', name: '토리', fur: '#fbf6f2', belly: '#ffffff', ear: '#fbf6f2', shirt: '#ff6fa3' },
  { id: 'bear', kind: '곰', name: '웅이', fur: '#9a6238', belly: '#e9c79c', ear: '#9a6238', shirt: '#ffd21f' },
  { id: 'fox', kind: '여우', name: '여울', fur: '#e8622a', belly: '#fff6ea', ear: '#e8622a', shirt: '#17a673' },
  { id: 'panda', kind: '판다', name: '두부', fur: '#ffffff', belly: '#ffffff', ear: '#2a2d38', shirt: '#8a5cf0', limb: '#2a2d38' },
];
const mats = {}, M = c => mats[c] ||= bendy(new THREE.MeshStandardMaterial({ color: c, roughness: .55 }));
const SPH = new THREE.SphereGeometry(1, 22, 16), CAP = new THREE.CapsuleGeometry(1, 1.6, 6, 12), CON = new THREE.ConeGeometry(1, 1, 14), TOR = new THREE.TorusGeometry(1, .16, 8, 26);
const m = (g, c, x, y, z, sx, sy = sx, sz = sx) => { const o = new THREE.Mesh(g, M(c)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.frustumCulled = false; return o; };
const FIRE = [['#ff4d1f', '#ff9f1c', '#ffe98a'], ['#1d5cff', '#36b6ff', '#e2f8ff'], ['#ffb300', '#ffe14d', '#ffffff']];
const CUP = new THREE.CylinderGeometry(.13, .1, .26, 12);
const piv = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

function tag(text, me) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
  x.fillStyle = me ? '#ff4d2e' : '#12303a'; x.beginPath(); x.roundRect(28, 8, 200, 62, 31); x.fill(); if (me) { x.beginPath(); x.moveTo(108, 66); x.lineTo(148, 66); x.lineTo(128, 92); x.fill(); }
  x.fillStyle = '#fff'; x.font = '42px "Black Han Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 42);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(bendy(new THREE.SpriteMaterial({ map: t, depthTest: !me, fog: false }))); s.scale.set(1.5, .56, 1); s.position.y = 3.15; return s;
}
function bib(n) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#12303a'; x.font = '92px "Black Han Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return bendy(new THREE.MeshLambertMaterial({ map: t }));
}

export class Runner {
  constructor(a, num, me) {
    this.a = a; this.phase = num; this.g = new THREE.Group(); this.me = me; const limb = a.limb || a.fur, id = a.id;
    const b = this.body = piv(this.g, 0, 1.02, 0);
    b.add(m(SPH, a.shirt, 0, .22, 0, .43, .5, .36), m(SPH, '#12303a', 0, -.1, 0, .41, .3, .36));
    const bg = new THREE.PlaneGeometry(.4, .36), bm = bib(num); for (const s of [1, -1]) { const p = new THREE.Mesh(bg, bm); p.position.set(0, .26, s * .385); if (s < 0) p.rotation.y = Math.PI; p.frustumCulled = false; b.add(p); }
    const h = this.head = piv(b, 0, .98, -.02);
    h.add(m(SPH, a.fur, 0, .1, 0, .52, .47, .47));
    // 앞은 -z 방향
    h.add(m(SPH, a.belly, 0, -.06, -.36, id === 'fox' ? .2 : .25, .18, .2), m(SPH, id === 'cat' || id === 'rabbit' ? '#ff7f8e' : '#1c2030', 0, .02, -.56, .07, .055, .05));
    for (const s of [-1, 1]) {
      if (id === 'panda') h.add(m(SPH, '#2a2d38', s * .2, .15, -.37, .13, .15, .08));
      h.add(m(SPH, '#1c2030', s * .2, .16, -.42, .07, .09, .05), m(SPH, '#ffffff', s * .18, .2, -.465, .024), m(SPH, '#ff9aa2', s * .33, 0, -.33, .08, .05, .05));
      if (id === 'dog') { const e = m(SPH, a.ear, s * .5, .1, .02, .12, .32, .2); e.rotation.z = s * .25; h.add(e); }
      else if (id === 'rabbit') { const e = m(SPH, a.ear, s * .2, .82, .02, .12, .46, .09), i = m(SPH, '#ffb3c2', s * .2, .82, -.05, .065, .34, .05); e.rotation.z = i.rotation.z = -s * .15; h.add(e, i); }
      else if (id === 'bear' || id === 'panda') h.add(m(SPH, a.ear, s * .38, .46, 0, .17, .17, .1));
      else { const e = m(CON, a.ear, s * .3, .55, 0, .17, .36, .12), i = m(CON, id === 'fox' ? '#2a2d38' : '#ffb3c2', s * .3, .56, -.05, .1, .24, .08); e.rotation.z = i.rotation.z = -s * .22; h.add(e, i); }
    }
    const band = m(TOR, a.shirt, 0, .26, 0, .475, .43, .5); band.rotation.x = Math.PI / 2; h.add(band);
    // 꼬리
    const t = this.tail = piv(b, 0, -.05, .32);
    if (id === 'fox') { t.add(m(SPH, a.fur, 0, .12, .34, .2, .2, .42), m(SPH, '#ffffff', 0, .2, .7, .14, .14, .2)); t.rotation.x = -.3; }
    else if (id === 'cat') { const c = m(CAP, a.fur, 0, .28, .16, .065, .24, .065); c.rotation.x = .5; t.add(c, m(SPH, '#fff3dc', 0, .62, .34, .08)); }
    else if (id === 'dog') { const c = m(CAP, a.fur, 0, .18, .12, .08, .14, .08); c.rotation.x = .5; t.add(c); }
    else t.add(m(SPH, id === 'panda' ? '#2a2d38' : a.fur, 0, 0, .06, id === 'rabbit' ? .17 : .12));
    this.arms = [-1, 1].map(s => { const u = piv(b, s * .41, .45, 0); u.rotation.z = s * .28; u.add(m(CAP, limb, 0, -.16, 0, .1, .12, .1)); const l = piv(u, 0, -.32, 0); l.add(m(CAP, limb, 0, -.12, 0, .092, .1, .092), m(SPH, a.limb || a.belly, 0, -.3, 0, .12)); return { u, l }; });
    this.legs = [-1, 1].map(s => { const u = piv(b, s * .2, -.22, 0); u.add(m(CAP, limb, 0, -.17, 0, .13, .13, .13)); const l = piv(u, 0, -.38, 0); l.add(m(CAP, limb, 0, -.13, 0, .11, .11, .11), m(SPH, a.shirt, 0, -.34, -.08, .15, .11, .24), m(SPH, '#ffffff', 0, -.41, -.08, .155, .05, .245)); return { u, l }; });
    const sh = new THREE.Mesh(new THREE.CircleGeometry(.6, 20).rotateX(-Math.PI / 2), bendy(new THREE.MeshBasicMaterial({ color: '#2c2418', transparent: true, opacity: .3, depthWrite: false }))); sh.position.set(.12, .04, 0); this.g.add(sh);
    this.g.add(this.tag = tag(me ? '나' : a.name, me)); this.cheer = 0; this.run = 0; this.drink = 0;
    const cup = this.cup = new THREE.Group(); cup.position.set(0, -.36, -.06); cup.add(m(CUP, '#ffffff', 0, 0, 0, 1), m(SPH, '#4fc3f7', 0, .12, 0, .1, .02, .1)); cup.visible = false; this.arms[1].l.add(cup);
  }
  // 콤보 불꽃: 0 없음, 1 주황, 2 파랑, 3 황금
  flame(tier, t) {
    if (tier && !this.fire) this.fire = this.legs.flatMap(L => [0, 1, 2].map(i => { const o = new THREE.Mesh(CON, bendy(new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false }))); o.rotation.x = Math.PI / 2 - .35; o.frustumCulled = false; o.i = i; L.l.add(o); return o; }));
    this.fire?.forEach((o, k) => { o.visible = tier > 0; if (!tier) return; const f = 1 + Math.sin(t * 31 + k * 2.1) * .22, s = [1, .72, .42][o.i] * (.8 + tier * .22), h = .85 * s * f; o.material.color.set(FIRE[tier - 1][o.i]); o.scale.set(.2 * s, h, .2 * s); o.position.set(0, -.3 + h * .16, .1 + h * .46); });
  }
  // 반투명한 '지난 나'로 바꿉니다.
  fade() {
    this.g.traverse(o => { if (o.isMesh && o.material.transparent !== true) { const k = o.material.clone(); k.transparent = true; k.opacity = .42; k.color?.lerp(new THREE.Color('#dff6ff'), .55); o.material = bendy(k); } });
  }
  // run: 0 서기 ~ 1 전력
  pose(run, t, dt) {
    this.run += (run - this.run) * Math.min(1, dt * 6); const r = this.run, p = this.phase, A = .35 + r * .6, on = Math.min(1, r * 4);
    this.legs.forEach((L, i) => { const q = p + i * Math.PI, s = Math.sin(q); L.u.rotation.x = (s * A + .12) * on; L.l.rotation.x = -(Math.max(0, Math.cos(q)) * (.7 + r) + .15) * on; });
    this.arms.forEach((L, i) => { const s = Math.sin(p + i * Math.PI), c = this.cheer; L.u.rotation.x = -s * A * on * (1 - c); L.u.rotation.z = (i ? 1 : -1) * (.28 + c * (2.15 + Math.sin(t * 9) * .15)); L.l.rotation.x = (.9 * on) * (1 - c) + .1; });
    if (this.drink > 0) { this.drink -= dt; const L = this.arms[1], k = Math.min(1, this.drink * 4, (1.8 - this.drink) * 4); L.u.rotation.x += (1.5 - L.u.rotation.x) * k; L.u.rotation.z += (.75 - L.u.rotation.z) * k; L.l.rotation.x += (1.45 - L.l.rotation.x) * k; } this.cup.visible = this.drink > 0;
    const hop = this.cheer * Math.abs(Math.sin(t * 5)) * .3;
    this.body.position.y = 1.02 + Math.abs(Math.cos(p)) * .13 * on + Math.sin(t * 2.2 + this.g.position.x) * .015 * (1 - on) + hop; this.body.rotation.x = -.16 * r * (1 - this.cheer); this.body.rotation.y = Math.sin(p) * .1 * on;
    this.head.rotation.x = .1 * r; this.tail.rotation.y = Math.sin(t * 8 + p) * .35;
  }
}
