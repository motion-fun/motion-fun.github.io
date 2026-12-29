// 돌발 변수: 눈(모두 미끄덩), 앞바람(느려짐), 뒷바람(빨라짐), 번개 신발(상대 한 명이 빨라짐)
import * as THREE from './lib/three.module.min.js';
const ga = n => n + ((n.charCodeAt(n.length - 1) - 0xAC00) % 28 ? '이' : '가'), KINDS = ['snow', 'head', 'tail', 'dash'];
const ramp = (t, a, b, c) => Math.min(1, Math.max(0, t / a), Math.max(0, (b - t) / c));

export class Hazards {
  constructor(scene, world) {
    this.world = world; const n = 460, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 4, 32, 32, 30); q.addColorStop(0, '#fff'); q.addColorStop(.6, '#fffc'); q.addColorStop(1, '#fff0'); x.fillStyle = q; x.fillRect(0, 0, 64, 64);
    this.snow = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: .3, transparent: true, depthWrite: false, fog: false })); this.flakes = [...Array(n)].map(() => [(Math.random() - .5) * 26, Math.random() * 15, 7 - Math.random() * 36, 2.2 + Math.random() * 2, Math.random() * 6]);
    // 바람: 끝이 동그랗게 말리는 리본. 머리 쪽부터 그려졌다가 꼬리부터 사라집니다.
    const N = this.N = 72, m = 15, st = 2, pos = new Float32Array(m * st * (N + 1) * 6), col = new Float32Array(m * st * (N + 1) * 8).fill(1), idx = [];
    for (let r = 0; r < m * st; r++) for (let i = 0; i < N; i++) { const j = (r * (N + 1) + i) * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(pos, 3)); w.setAttribute('color', new THREE.BufferAttribute(col, 4)); w.setIndex(idx);
    this.wind = new THREE.Mesh(w, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    this.curls = [0, 1, 2].map(k => this.curl(k)); this.gusts = [...Array(m)].map((_, i) => this.gust({ t: Math.random() * 1.9 }, i));
    // 바람에 날리는 나뭇잎
    const lf = new THREE.Shape(); lf.moveTo(0, -.2); lf.quadraticCurveTo(.15, 0, 0, .22); lf.quadraticCurveTo(-.15, 0, 0, -.2); this.leaves = new THREE.InstancedMesh(new THREE.ShapeGeometry(lf, 6), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true }), 34);
    this.leaf = [...Array(34)].map((_, i) => { this.leaves.setColorAt(i, new THREE.Color(['#7ccf4a', '#ffc93c', '#4fae45', '#ff9a3c'][i % 4])); return [(Math.random() - .5) * 13, .8 + Math.random() * 5.5, 6 - Math.random() * 34, 6 + Math.random() * 7, Math.random() * 6]; }); this.o = new THREE.Object3D(); this.leaves.frustumCulled = false; this.leaves.visible = false; scene.add(this.leaves);
    for (const o of [this.snow, this.wind]) { o.frustumCulled = false; o.visible = false; scene.add(o); } this.reset([]);
  }
  // 중심선 모양 세 가지: 0 한 번 말림, 1 가운데서 고리를 돌고 말림, 2 크게 말림
  curl(k) {
    const p = [], N = this.N, R = [.8, .62, 1.05][k], turn = [1.7, 1.45, 1.95][k] * Math.PI * 2, cut = k === 1 ? .62 : .42;
    for (let i = 0; i <= N; i++) {
      const u = i / N; if (u < cut) { const v = u / cut, far = (1 - v) * (1 - v); let x = -3.3 * (1 - v), y = -R + far * Math.sin(v * 5) * .5; if (k === 1) { const q = Math.min(1, Math.max(0, (v - .3) / .4)), e = q * Math.PI * 2; x = -3.3 + 3.3 * v + Math.sin(e) * .55; y += (1 - Math.cos(e)) * .5; } p.push([x, y]); }
      else { const v = (u - cut) / (1 - cut), a = -Math.PI / 2 + v * turn, r = R * (1 - .78 * v); p.push([Math.cos(a) * r, Math.sin(a) * r]); }
    } return p;
  }
  gust(g, i) { const s = i % 2 ? 1 : -1; return Object.assign(g, { k: Math.floor(Math.random() * 3), x: s * (.6 + Math.random() * 3.6), y: 2.6 + Math.random() * 3.6, z: -7 - Math.random() * 13, s: 1 + Math.random() * .7, flip: Math.random() < .5 ? 1 : -1, tilt: (Math.random() - .5) * .5, v: .85 + Math.random() * .35 }); }
  reset(at) {
    const bag = []; while (bag.length < at.length) { const k = [...KINDS].sort(() => Math.random() - .5); if (k[0] === bag.at(-1)) k.reverse(); bag.push(...k); }
    this.plan = at.map((d, i) => ({ d, k: bag[i] })); this.next = 0; this.t = 99; this.k = null; this.push = 1; this.lean = 0; this.blow = 0; this.world.mood.snow = 0; this.snow.visible = this.wind.visible = this.leaves.visible = false;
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
    this.wind.visible = this.leaves.visible = w > .02; if (this.wind.visible) {
      const P = this.wind.geometry.attributes.position, C = this.wind.geometry.attributes.color, N = this.N; let j = 0;
      this.gusts.forEach((q, i) => {
        q.t += dt * q.v; if (q.t > 1.9) { q.t = 0; this.gust(q, i); } const head = q.t / 1.9 * 1.62, z = q.z + dir * q.t * 3.2, c = Math.cos(q.tilt), n = Math.sin(q.tilt), L = this.curls[q.k];
        for (let r = 0; r < 2; r++) for (let k = 0; k <= N; k++) {
          const u = k / N, a = L[Math.max(0, k - 1)], b = L[Math.min(N, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, off = r ? .2 : 0, h = (r ? .034 : .08) * Math.sin(Math.PI * Math.min(1, u * .94 + .06)) ** .6;
          const back = head - r * .08 - u, al = back < 0 ? 0 : Math.min(1, back * 9) * Math.max(0, 1 - back / .66) * w * (r ? .75 : 1);
          for (const e of [-h, h]) { const X = (L[k][0] + nx * (off + e)) * q.s * q.flip, Y = (L[k][1] + ny * (off + e)) * q.s; P.setXYZ(j, q.x + camX + X * c - Y * n, q.y + X * n + Y * c, z); C.setW(j, al); j++; }
        }
      }); P.needsUpdate = C.needsUpdate = true;
      this.leaves.material.opacity = w; this.leaf.forEach((f, i) => { f[2] += dir * f[3] * dt; if (f[2] > 7) f[2] -= 34; if (f[2] < -27) f[2] += 34; const o = this.o, e = clock * 2.6 + f[4]; o.position.set(f[0] + camX + Math.cos(e) * .7, f[1] + Math.sin(e) * .6, f[2]); o.rotation.set(e * 1.3, e, e * .7); o.updateMatrix(); this.leaves.setMatrixAt(i, o.matrix); }); this.leaves.instanceMatrix.needsUpdate = true;
    }
  }
}
