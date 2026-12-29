// 200콤보: 별과 빛의 고리. 300콤보: 날개, 무지개 길, 하늘 폭죽
import * as THREE from './lib/three.module.min.js';
import { bendy } from './world.js';
const RAIN = ['#ff4d4d', '#ff9f43', '#ffe14d', '#4cd964', '#3aa0ff', '#8a5cf0'];
const mat = (c, o = 1, x = {}) => bendy(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, ...x }));
const mesh = (g, m, r = 4) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = r; return o; };

export class ComboFx {
  constructor(scene) {
    const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .075 : .17; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const sg = new THREE.ShapeGeometry(s); this.root = new THREE.Group(); this.back = new THREE.Group();
    this.stars = [...Array(7)].map((_, i) => mesh(sg, mat(i % 2 ? '#ffffff' : '#ffe14d'), 9)); this.ring = [.8, 1.02].map((r, i) => mesh(new THREE.RingGeometry(r, r + .1, 44).rotateX(-Math.PI / 2), mat('#fff', .85 - i * .35))); this.ring.forEach((o, i) => o.position.y = .07 + i * .01);
    // 길 위의 무지개: 발뒤에서 카메라 쪽으로 이어지며 옅어집니다.
    this.trail = RAIN.map((c, i) => { const g = new THREE.PlaneGeometry(.17, 9, 1, 12).rotateX(-Math.PI / 2).translate((i - 2.5) * .17, .05, 4.9), p = g.attributes.position, k = new THREE.Color(c), a = []; for (let j = 0; j < p.count; j++) a.push(k.r, k.g, k.b, Math.max(0, 1 - (p.getZ(j) - .4) / 8.6)); g.setAttribute('color', new THREE.Float32BufferAttribute(a, 4)); return mesh(g, mat('#fff', .85, { vertexColors: true }), 2); });
    // 날개
    const f = new THREE.SphereGeometry(1, 12, 8); this.wings = [-1, 1].map(q => { const w = new THREE.Group(); w.position.set(q * .16, .42, .34); for (let i = 0; i < 5; i++) for (const [k, c, o] of [[1, '#ffd34d', .75], [.72, '#ffffff', .95]]) { const l = (1.02 - i * .13) * k, a = .85 - i * .34, m = mesh(f, mat(c, o), 7 + (k < 1)); m.scale.set(l * .55, .12 * k, .035); m.position.set(q * Math.cos(a) * (1.02 - i * .13) * .58, Math.sin(a) * (1.02 - i * .13) * .58, k < 1 ? .03 : 0); m.rotation.z = q * a; w.add(m); } this.back.add(w); return w; });
    this.root.add(...this.stars, ...this.ring, ...this.trail);
    // 충격파와 폭죽
    this.wave = mesh(new THREE.RingGeometry(.82, 1, 56).rotateX(-Math.PI / 2), mat('#fff', 0)); this.wave.position.y = .09; this.root.add(this.wave); this.waveT = 9;
    this.fire = [...Array(6)].map(() => { const n = 70, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ size: .62, transparent: true, depthWrite: false, fog: false })); o.frustumCulled = false; o.visible = false; o.t = 9; o.dir = [...Array(n)].map(() => { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), k = .75 + Math.random() * .25; return [r * Math.cos(a) * k, u * k, r * Math.sin(a) * k]; }); scene.add(o); return o; });
  }
  attach(r) { r.g.add(this.root); r.body.add(this.back); this.waveT = 9; this.fire.forEach(o => { o.t = 9; o.visible = false; }); this.update(0, 0, 0, 0); }
  boom(big, tall) { this.waveT = 0; if (big) this.fire.forEach((o, i) => { o.t = -i * .38; const w = tall ? 7 : 20; o.at = [(i % 2 ? 1 : -1) * (.2 + Math.random() * .8) * w, 11 + Math.random() * 6, -36 - Math.random() * 8]; o.material.color.set(RAIN[i]); }); }
  update(tier, t, dt, camX) {
    const a = tier >= 4, b = tier >= 5, hue = k => new THREE.Color().setHSL(((t * .5 + k) % 1 + 1) % 1, 1, .6);
    this.stars.forEach((o, i) => { o.visible = a; if (!a) return; const q = t * 2.6 + i / 7 * 6.283; o.position.set(Math.cos(q) * 1.02, 1.25 + (this.lift || 0) + Math.sin(t * 2 + i * 1.9) * .55, Math.sin(q) * .75); o.rotation.z = t * 3 + i; o.scale.setScalar(1 + Math.sin(t * 7 + i * 2) * .3); });
    this.ring.forEach((o, i) => { o.visible = a; if (a) { o.material.color.copy(hue(i * .3)); o.scale.setScalar(1 + Math.sin(t * 6 + i * 1.5) * .09); } });
    this.trail.forEach(o => o.visible = b); this.back.visible = b; if (b) this.wings.forEach((w, i) => { const q = i ? 1 : -1; w.rotation.y = q * (.2 + Math.sin(t * 9) * .42); w.rotation.z = q * Math.sin(t * 9) * .16; });
    this.waveT += dt; const w = this.waveT / .9; this.wave.visible = w < 1; if (w < 1) { this.wave.scale.setScalar(.6 + w * 7); this.wave.material.opacity = (1 - w) * .9; this.wave.material.color.copy(hue(0)); }
    for (const o of this.fire) { o.t += dt; const k = o.t / 1.5; o.visible = k > 0 && k < 1; if (!o.visible) continue; const e = 1 - (1 - k) ** 3, p = o.geometry.attributes.position; o.dir.forEach((d, i) => p.setXYZ(i, d[0] * e * 5.5, d[1] * e * 5.5 - k * k * 2.2, d[2] * e * 5.5)); p.needsUpdate = true; o.position.set(o.at[0] + camX, o.at[1], o.at[2]); o.material.opacity = Math.min(1, (1 - k) * 2); }
  }
}
