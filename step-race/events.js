// 깜짝 이벤트: 소나기와 무지개, 노을, 함께 달리는 동물 떼
import * as THREE from './lib/three.module.min.js';
import { Builder, G, bendy } from './world.js';

const HERD = [['양 떼가 따라와요!', 'sheep'], ['강아지들이 따라와요!', 'puppy'], ['사슴이 따라와요!', 'deer'], ['갈매기 떼다!', 'gull']];
function beast(k) {   // 앞은 -z 방향
  const b = new Builder(), leg = (c, h, w, l, t) => { for (const x of [-w, w]) for (const z of [-l, l]) b.add(G.box, c, x, h / 2, z, t, h, t); };
  if (k === 'sheep') { leg('#39333f', .5, .22, .32, .13); b.add(G.leaf, '#ffffff', 0, .85, 0, .52, .46, .68); b.add(G.leaf, '#ffffff', 0, 1.2, -.5, .26, .2, .24); b.add(G.ball, '#39333f', 0, 1.05, -.72, .21, .24, .26); for (const s of [-1, 1]) { b.add(G.ball, '#39333f', s * .25, 1.1, -.62, .13, .06, .08); b.add(G.ball, '#ffffff', s * .1, 1.13, -.93, .05); } }
  if (k === 'puppy') { leg('#d99a55', .36, .15, .26, .12); b.add(G.leaf, '#f0b465', 0, .55, 0, .27, .26, .46); b.add(G.ball, '#f0b465', 0, .92, -.46, .28, .26, .27); b.add(G.ball, '#fff3dc', 0, .85, -.7, .13, .1, .12); b.add(G.ball, '#1c2030', 0, .9, -.81, .05); for (const s of [-1, 1]) { b.add(G.ball, '#b97838', s * .27, .92, -.42, .08, .2, .13); b.add(G.ball, '#1c2030', s * .11, 1, -.69, .04); } b.add(G.box, '#f0b465', 0, .8, .5, .08, .4, .08, .5); b.add(G.cyl, '#ff4d2e', 0, .72, -.32, .2, .08, .2, .9); }
  if (k === 'deer') { leg('#8c5a34', .95, .19, .42, .11); b.add(G.leaf, '#b9763f', 0, 1.2, 0, .34, .36, .72); b.add(G.box, '#b9763f', 0, 1.65, -.62, .22, .8, .24, -.45); b.add(G.ball, '#b9763f', 0, 2.05, -.86, .2, .2, .32); b.add(G.ball, '#1c2030', 0, 2.02, -1.17, .06); b.add(G.ball, '#ffffff', 0, 1.3, .68, .16, .18, .1); for (const s of [-1, 1]) { b.add(G.ball, '#b9763f', s * .22, 2.2, -.72, .14, .08, .06); b.add(G.box, '#6e4526', s * .2, 2.5, -.75, .06, .6, .06, 0, 0, -s * .4); b.add(G.box, '#6e4526', s * .38, 2.62, -.85, .05, .35, .05, .5, 0, -s * .7); } for (let i = 0; i < 6; i++) b.add(G.ball, '#fff3dc', (i % 2 ? 1 : -1) * .27, 1.36, -.35 + i * .13, .05); }
  if (k === 'gull') { b.add(G.leaf, '#ffffff', 0, 0, 0, .17, .15, .42); b.add(G.ball, '#ffffff', 0, .1, -.4, .14); b.add(G.cone, '#ff9f1c', 0, .08, -.58, .05, .18, .05, -Math.PI / 2); b.add(G.box, '#c9d3da', 0, .02, .48, .2, .03, .25); }
  return b.build();
}

export class Events {
  constructor(scene, world) {
    this.world = world; const mat = bendy(new THREE.MeshLambertMaterial({ vertexColors: true }));
    // 비
    const n = 420, p = new Float32Array(n * 6); this.drops = [...Array(n)].map(() => [(Math.random() - .5) * 26, Math.random() * 16, -Math.random() * 34 + 6, 15 + Math.random() * 8]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#eaf6ff', transparent: true, opacity: 0, fog: false })); this.rain.frustumCulled = false; this.rain.visible = false; scene.add(this.rain);
    // 무지개
    this.bow = new THREE.Group(); ['#ff4d4d', '#ff9f43', '#ffe14d', '#4cd964', '#3aa0ff', '#8a5cf0'].forEach((c, i) => this.bow.add(new THREE.Mesh(new THREE.RingGeometry(66 - i * 2.4, 68.4 - i * 2.4, 72, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, fog: false, depthWrite: false, side: THREE.DoubleSide })))); this.bow.visible = false; scene.add(this.bow);
    // 동물 떼
    const wing = s => { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.2, 0, 0, .25, s * 1.15, .08, .12, 0, 0, -.2, s * 1.15, .08, .12, s * .7, .08, -.18], 3)); t.computeVertexNormals(); return t; }, wm = bendy(new THREE.MeshLambertMaterial({ color: '#f4f8fa', side: THREE.DoubleSide }));
    this.herds = HERD.map(([, k]) => { const geo = beast(k), h = new THREE.Group(); h.kids = [...Array(k === 'gull' ? 8 : k === 'deer' ? 4 : 6)].map((_, i) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.o = i; if (k === 'gull') m.w = [-1, 1].map(s => { const w = new THREE.Mesh(wing(s), wm); w.frustumCulled = false; m.add(w); return w; }); h.add(m); return m; }); h.visible = false; scene.add(h); return h; });
    this.reset([]);
  }
  reset(at) {   // at: 이벤트가 일어나는 위치(m)
    const bag = []; while (bag.length < at.length) { const k = ['rain', 'herd', 'dusk'].sort(() => Math.random() - .5); if (k[0] === bag.at(-1)) k.reverse(); bag.push(...k); }
    this.plan = at.map((d, i) => ({ d, k: bag[i] })); this.next = 0; this.t = { rain: 99, bow: 99, dusk: 99, herd: 99 }; this.wet = this.world.mood.rain = this.world.mood.dusk = 0; this.herds.forEach(h => h.visible = false); this.bow.visible = this.rain.visible = false;
  }
  start(k, say) {
    if (k === 'rain') { this.t.rain = 0; say('소나기가 와요!'); } if (k === 'dusk') { this.t.dusk = 0; say('노을이 져요'); }
    if (k === 'herd') { this.t.herd = 0; const z = this.world.zone || 0; this.herd = this.herds[z]; say(HERD[z][0]); }
  }
  update(d, dt, clock, run, tall, camX, say) {
    if (run) while (this.next < this.plan.length && d >= this.plan[this.next].d) this.start(this.plan[this.next++].k, say);
    const T = this.t, M = this.world.mood, r0 = T.rain; for (const k in T) T[k] += dt;
    const ramp = (t, a, b, c) => Math.min(1, Math.max(0, t / a, 0), Math.max(0, (b - t) / c));
    M.rain = this.wet = ramp(T.rain, 1.5, 15, 3); M.dusk = ramp(T.dusk, 4, 30, 6);
    if (r0 < 13.5 && T.rain >= 13.5 && T.rain < 20) { T.bow = 0; if (run) say('무지개가 떴어요!'); }
    this.rain.visible = this.wet > .02; if (this.rain.visible) { const a = this.rain.geometry.attributes.position, p = a.array; this.rain.material.opacity = this.wet * .6; this.drops.forEach((q, i) => { q[1] -= q[3] * dt; if (q[1] < 0) q[1] += 16; const j = i * 6; p[j] = p[j + 3] = q[0] + camX; p[j + 1] = q[1]; p[j + 4] = q[1] + .55; p[j + 2] = q[2]; p[j + 5] = q[2] - .12; }); a.needsUpdate = true; }
    const b = ramp(T.bow, 2, 18, 4); this.bow.visible = b > .01; if (this.bow.visible) { this.bow.position.set(camX + (tall ? 8 : 25), -4, -195); this.bow.scale.setScalar(tall ? .72 : 1.25); this.bow.children.forEach(m => m.material.opacity = b * .62); }
    const h = this.herd; if (h) {
      const t = T.herd, on = t < 14; h.visible = on; if (!on) { this.herd = null; return; } const gull = h === this.herds[3], z0 = t < 4 ? 16 - t * 5.5 : t < 10 ? -6 - Math.sin((t - 4) * .7) * 1.5 : -6 - (t - 10) * 26;
      h.kids.forEach((m, i) => { const hop = Math.abs(Math.sin(clock * 9 + i * 1.7));
        if (gull) { m.position.set(-3.4 + (i % 4) * 2.3 + Math.sin(clock * 1.3 + i) * .4, 3.5 + (i % 3) * .5 + Math.sin(clock * 2 + i) * .25, z0 - 2 - Math.floor(i / 4) * 2.6 - (i % 2)); m.scale.setScalar(1.5); m.w.forEach((w, s) => w.rotation.z = (s ? 1 : -1) * Math.sin(clock * 10 + i) * .55); }
        else { m.position.set((i % 2 ? -4.75 : -3.95) - (i % 3) * .15, hop * .32, z0 + 1.5 - i * (h === this.herds[2] ? 2 : 1.25)); m.rotation.x = Math.cos(clock * 9 + i * 1.7) * .13; } });
    }
  }
}
