// 동물 선수: 도형을 조립한 캐릭터. 다리는 걸음 위상(phase)에 맞춰 움직입니다.
import * as THREE from './lib/three.module.min.js';
import { bendy } from './world.js';

export const ANIMALS = [
  { id: 'dog', kind: '강아지', name: '강아지', fur: '#f0b465', belly: '#fff3dc', ear: '#b97838', shirt: '#ff4d2e' },
  { id: 'cat', kind: '고양이', name: '고양이', fur: '#ff9d42', belly: '#fff3dc', ear: '#ff9d42', shirt: '#1d7fe0' },
  { id: 'rabbit', kind: '토끼', name: '토끼', fur: '#fbf6f2', belly: '#ffffff', ear: '#fbf6f2', shirt: '#ff6fa3' },
  { id: 'bear', kind: '곰', name: '곰', fur: '#9a6238', belly: '#e9c79c', ear: '#9a6238', shirt: '#ffd21f' },
  { id: 'fox', kind: '여우', name: '여우', fur: '#e8622a', belly: '#fff6ea', ear: '#e8622a', shirt: '#17a673' },
  { id: 'panda', kind: '판다', name: '판다', fur: '#ffffff', belly: '#ffffff', ear: '#2a2d38', shirt: '#8a5cf0', limb: '#2a2d38' },
];
const mats = {}, M = c => mats[c] ||= bendy(new THREE.MeshStandardMaterial({ color: c, roughness: .55 }));
const SPH = new THREE.SphereGeometry(1, 36, 26), CAP = new THREE.CapsuleGeometry(1, 1.6, 10, 22), CON = new THREE.ConeGeometry(1, 1, 24), TOR = new THREE.TorusGeometry(1, .16, 12, 48);
const m = (g, c, x, y, z, sx, sy = sx, sz = sx) => { const o = new THREE.Mesh(g, M(c)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.frustumCulled = false; return o; };
const FIRE = [['#ff4d1f', '#ff9f1c', '#ffe98a'], ['#1d5cff', '#36b6ff', '#e2f8ff'], ['#ffb300', '#ffe14d', '#ffffff']];
const CUP = new THREE.CylinderGeometry(.13, .1, .26, 12);
const piv = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

function tag(text, me) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 288; const x = c.getContext('2d'); x.scale(3, 3);
  x.fillStyle = me ? '#ff4d2e' : '#12303a'; x.beginPath(); x.roundRect(28, 8, 200, 62, 31); x.fill(); if (me) { x.beginPath(); x.moveTo(108, 66); x.lineTo(148, 66); x.lineTo(128, 92); x.fill(); }
  x.fillStyle = '#fff'; x.font = '42px "Black Han Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 42, 184);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const s = new THREE.Sprite(bendy(new THREE.SpriteMaterial({ map: t, depthTest: !me, fog: false }))); s.scale.set(.96, .36, 1); s.position.y = 2.95; return s;
}
function bib(n) {
  const c = document.createElement('canvas'); c.width = c.height = 384; const x = c.getContext('2d'); x.scale(3, 3); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#12303a'; x.font = '92px "Black Han Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return bendy(new THREE.MeshLambertMaterial({ map: t }));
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
    const sh = new THREE.Mesh(new THREE.CircleGeometry(.6, 40).rotateX(-Math.PI / 2), bendy(new THREE.MeshBasicMaterial({ color: '#2c2418', transparent: true, opacity: .3, depthWrite: false }))); sh.position.set(.12, .04, 0); this.g.add(this.shade = sh);
    this.g.add(this.tag = tag(me ? '나' : a.name, me)); this.tag.renderOrder = me ? 20 : 0; this.cheer = 0; this.run = 0; this.drink = 0; this.fall = 0; this.jump = 0; this.lean = 0; this.long = this.fly = this.lift = 0; this.tall = false; this.air = false;
    const cup = this.cup = new THREE.Group(); cup.position.set(0, -.36, -.06); cup.add(m(CUP, '#ffffff', 0, 0, 0, 1), m(SPH, '#4fc3f7', 0, .12, 0, .1, .02, .1)); cup.visible = false; this.arms[1].l.add(cup);
  }
  // 콤보 불꽃: 1 발(주황), 2 발과 손(파랑), 3 발과 손과 머리(황금), 4부터 무지개
  flame(tier, t) {
    if (tier && !this.fire) {
      const cone = (p, from, o) => [0, 1, 2].map(i => { const f = new THREE.Mesh(CON, bendy(new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false }))); f.frustumCulled = false; f.renderOrder = 5 + i; p.add(f); return Object.assign(f, { i, from }, o); });
      const hand = this.arms.map(A => { const g = new THREE.Group(); g.position.set(0, -.3, 0); A.l.add(g); return Object.assign(g, { A }); }); this.hands = hand;
      this.fire = [...this.legs.flatMap(L => cone(L.l, 1, { k: 1, rx: Math.PI / 2 - .35, y: -.3, z: .1, dy: .16, dz: .46 })), ...hand.flatMap(g => cone(g, 2, { k: .95, rx: .45, y: .02, z: .02, dy: .42, dz: .2 })),
        ...[[0, 1.35, 0], [-.24, .95, .3], [.24, .95, -.3]].flatMap(([x, k, rz]) => cone(this.head, 3, { k, rx: .3, rz, x, y: .42, z: .08, dy: .45, dz: .14 }))];
    }
    this.hands?.forEach(g => g.quaternion.copy(g.A.u.quaternion).multiply(g.A.l.quaternion).invert());   // 손 불꽃은 팔이 흔들려도 위로 타오릅니다.
    this.tag.position.y = (tier >= 3 ? 3.6 : 2.95) + this.lift; this.upWas = 0;
    this.fire?.forEach((o, n) => {
      o.visible = tier >= o.from; if (!o.visible) return; const s = [1, .72, .42][o.i] * (.8 + Math.min(tier, 4) * .14) * o.k, h = .85 * s * (1 + Math.sin(t * 31 + n * 2.1) * .22);
      if (tier > 3) o.material.color.setHSL((t * .7 + n * .045) % 1, 1, [.52, .66, .9][o.i]); else o.material.color.set(FIRE[tier - 1][o.i]); o.scale.set(.2 * s, h, .2 * s); o.rotation.set(o.rx, 0, o.rz || 0); o.position.set((o.x || 0) - Math.sin(o.rz || 0) * h * .45, o.y * (o.from === 1 ? 1 + this.long * 1.1 : 1) + h * o.dy, o.z + h * o.dz);
    });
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
    this.body.position.y = 1.02 + Math.abs(Math.cos(p)) * .13 * on + Math.sin(t * 2.2 + this.g.position.x) * .015 * (1 - on) + hop; this.body.rotation.x = (-.16 * r + this.lean) * (1 - this.cheer);
    // 400콤보: 긴 다리, 500콤보: 공중에 떠서 달리기
    this.long += ((this.tall ? 1 : 0) - this.long) * Math.min(1, dt * 3.5); this.fly += ((this.air ? 1 : 0) - this.fly) * Math.min(1, dt * 2.5); const f = 1 + this.long * 1.1; this.lift = .79 * (f - 1) + this.fly * (.75 + Math.sin(t * 2.6) * .14);
    if (this.long > .002 || this.was) { this.was = this.long > .002; this.legs.forEach(({ u, l }) => { const [c] = u.children, [k, s, w] = l.children; c.scale.y = .13 * f; c.position.y = -.17 * f; l.position.y = -.38 * f; k.scale.y = .11 * f; k.position.y = -.13 * f; s.position.y = -.34 * f; w.position.y = -.41 * f; }); }
    this.body.position.y += this.lift; this.shade.scale.setScalar(1 - this.fly * .3);
    // 장애물 뛰어넘기
    let up = 0; if (this.jump > 0) { this.jump -= dt; const k = Math.min(1, Math.max(0, 1 - this.jump / .8)), a = Math.sin(Math.PI * k); up = a * 1.35; this.body.rotation.x -= a * .14; const [A, B] = this.legs; A.u.rotation.x += (1.35 - A.u.rotation.x) * a; A.l.rotation.x += (-.35 - A.l.rotation.x) * a; B.u.rotation.x += (-1 - B.u.rotation.x) * a; B.l.rotation.x += (-1 - B.l.rotation.x) * a; this.arms.forEach((L, i) => { L.u.rotation.z += ((i ? 1 : -1) * 2.1 - L.u.rotation.z) * a; }); }
    this.body.position.y += up; this.tag.position.y += up - (this.upWas || 0); this.upWas = up;
    // 장애물에 걸려 엉덩방아
    if (this.fall > 0) { this.fall -= dt; const k = Math.min(1, (2.3 - this.fall) * 5, Math.max(0, this.fall) * 2.6); this.body.rotation.x += (1.25 - this.body.rotation.x) * k; this.body.position.y += (.46 - this.body.position.y) * k; this.legs.forEach((L, i) => { L.u.rotation.x += (.35 + Math.sin(t * 13 + i * 3) * .45 - L.u.rotation.x) * k; L.l.rotation.x += (-.35 - L.l.rotation.x) * k; }); this.arms.forEach((L, i) => { L.u.rotation.z += ((i ? 1 : -1) * (1.7 + Math.sin(t * 15 + i) * .35) - L.u.rotation.z) * k; }); this.head.rotation.x = -.7 * k; } this.body.rotation.y = Math.sin(p) * .1 * on;
    if (!(this.fall > 0)) this.head.rotation.x = .1 * r; this.tail.rotation.y = Math.sin(t * 8 + p) * .35;
  }
}
