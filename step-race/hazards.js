// 돌발 변수: 눈(모두 미끄덩), 앞바람(느려짐), 뒷바람(빨라짐), 번개 신발(상대 한 명이 빨라짐)
import * as THREE from './lib/three.module.min.js';
const ga = n => n + ((n.charCodeAt(n.length - 1) - 0xAC00) % 28 ? '이' : '가'), KINDS = ['snow', 'head', 'tail', 'dash'];
const ramp = (t, a, b, c) => Math.min(1, Math.max(0, t / a), Math.max(0, (b - t) / c));

export class Hazards {
  constructor(scene, world) {
    this.world = world; const n = 460, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 4, 32, 32, 30); q.addColorStop(0, '#fff'); q.addColorStop(.6, '#fffc'); q.addColorStop(1, '#fff0'); x.fillStyle = q; x.fillRect(0, 0, 64, 64);
    this.snow = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: .3, transparent: true, depthWrite: false, fog: false })); this.flakes = [...Array(n)].map(() => [(Math.random() - .5) * 26, Math.random() * 15, 7 - Math.random() * 36, 2.2 + Math.random() * 2, Math.random() * 6]);
    // 바람 줄기: 길이 방향으로 흐르는 얇은 띠
    const m = 80, w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m * 18), 3)); this.wind = new THREE.Mesh(w, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    this.gusts = [...Array(m)].map(() => [(Math.random() - .5) * 15, .5 + Math.random() * 6.5, 8 - Math.random() * 40, 2.5 + Math.random() * 4, .7 + Math.random() * .6]);
    for (const o of [this.snow, this.wind]) { o.frustumCulled = false; o.visible = false; scene.add(o); } this.reset([]);
  }
  reset(at) {
    const bag = []; while (bag.length < at.length) { const k = [...KINDS].sort(() => Math.random() - .5); if (k[0] === bag.at(-1)) k.reverse(); bag.push(...k); }
    this.plan = at.map((d, i) => ({ d, k: bag[i] })); this.next = 0; this.t = 99; this.k = null; this.push = 1; this.lean = 0; this.blow = 0; this.world.mood.snow = 0; this.snow.visible = this.wind.visible = false;
  }
  // push: 한 걸음이 나아가는 비율. 모든 선수에게 똑같이 적용됩니다.
  update(d, dt, clock, run, racers, camX, say) {
    if (run && this.next < this.plan.length && d >= this.plan[this.next].d) {
      this.k = this.plan[this.next++].k; this.t = 0; this.fell = false;
      if (this.k === 'dash') { const c = racers.slice(1).filter(r => !r.end), r = c[Math.floor(Math.random() * c.length)]; if (r) { r.mod = 1.65; r.modT = 6; say(ga(r.a.name) + ' 번개처럼 빨라져요!'); } }
      else say({ snow: '눈이 와요, 조심!', head: '앞바람! 느려져요', tail: '뒷바람! 빨라져요' }[this.k]);
    }
    this.t += dt; const t = this.t, k = this.k, s = k === 'snow' ? ramp(t, 1.2, 12, 3) : 0, w = k === 'head' || k === 'tail' ? ramp(t, .8, 9, 1.2) : 0, dir = k === 'tail' ? -1 : 1;
    if (k === 'snow' && t > 2.6 && !this.fell && run) { this.fell = true; racers.forEach(r => r.fall = 2.3); say('미끄덩! 모두 넘어졌어요'); }
    this.push = w > .3 ? (k === 'head' ? .7 : 1.3) : 1; this.lean = -w * dir * .22; this.blow = w; this.world.mood.snow = s;
    this.snow.visible = s > .02; if (this.snow.visible) { const p = this.snow.geometry.attributes.position; this.snow.material.opacity = s; this.flakes.forEach((f, i) => { f[1] -= f[3] * dt; if (f[1] < 0) f[1] += 15; p.setXYZ(i, f[0] + camX + Math.sin(clock * 1.4 + f[4]) * .6, f[1], f[2]); }); p.needsUpdate = true; }
    this.wind.visible = w > .02; if (this.wind.visible) {
      const a = this.wind.geometry.attributes.position; this.wind.material.opacity = w * .8; this.gusts.forEach((q, i) => { q[2] += dir * 34 * q[4] * dt; if (q[2] > 9) q[2] -= 42; if (q[2] < -33) q[2] += 42; const x = q[0] + camX, y = q[1] + Math.sin(clock * 3 + i) * .15, z = q[2], l = q[3], h = .06, j = i * 6;
        a.setXYZ(j, x - h, y, z); a.setXYZ(j + 1, x + h, y, z); a.setXYZ(j + 2, x, y + .1, z - l); a.setXYZ(j + 3, x, y - h, z); a.setXYZ(j + 4, x, y + h, z); a.setXYZ(j + 5, x, y + .1, z - l); }); a.needsUpdate = true;
    }
  }
}
