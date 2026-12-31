// 보스 추격전: 마지막 100m 동안 커다란 눈덩이가 뒤에서 쫓아옵니다.
import * as THREE from './lib/three.module.min.js';
import { bendy } from './world.js';
export const BOSS_LEN = 100;

export class Boss {
  constructor(scene) {
    const M = (c, r = .8) => bendy(new THREE.MeshStandardMaterial({ color: c, roughness: r })), S = new THREE.SphereGeometry(1, 40, 28), mk = (g, c, x, y, z, a, b = a, d = a, rz = 0) => { const o = new THREE.Mesh(g, M(c)); o.position.set(x, y, z); o.scale.set(a, b, d); o.rotation.z = rz; o.frustumCulled = false; return o; };
    this.g = new THREE.Group(); const ball = this.ball = new THREE.Group(); this.g.add(ball); ball.add(mk(S, '#eef6ff', 0, 0, 0, 2.1));
    for (let i = 0; i < 26; i++) { const y = 1 - 2 * (i + .5) / 26, r = Math.sqrt(1 - y * y), a = i * 2.4, k = .34 + (i % 4) * .1; ball.add(mk(S, i % 3 ? '#ffffff' : '#d5e6f7', Math.cos(a) * r * 1.86, y * 1.86, Math.sin(a) * r * 1.86, k)); }
    for (let i = 0; i < 5; i++) { const a = i * 1.3; const o = mk(new THREE.CylinderGeometry(.06, .09, 1.3, 8), '#8a5a35', Math.cos(a) * 2, Math.sin(a) * 2, (i % 2 ? .7 : -.7), 1, 1, 1, a - Math.PI / 2); ball.add(o); }
    // 얼굴은 선수 쪽(-z)을 보고, 몸만 구릅니다.
    const f = this.face = new THREE.Group(); f.position.set(0, .15, -2.02); this.g.add(f);
    for (const s of [-1, 1]) f.add(mk(S, '#ffffff', s * .62, .35, 0, .42, .46, .3), mk(S, '#1c2c44', s * .55, .3, -.24, .19, .23, .12), mk(new THREE.BoxGeometry(1, 1, 1), '#1c2c44', s * .64, .86, -.16, .82, .17, .2, s * .42));
    f.add(mk(S, '#1c2c44', 0, -.55, -.05, .68, .36, .22), mk(S, '#ff7b8c', 0, -.7, -.18, .36, .17, .14)); for (const s of [-1, 1]) f.add(mk(new THREE.BoxGeometry(1, 1, 1), '#ffffff', s * .24, -.32, -.24, .2, .22, .08));
    this.shade = new THREE.Mesh(new THREE.CircleGeometry(2, 36).rotateX(-Math.PI / 2), bendy(new THREE.MeshBasicMaterial({ color: '#1c2a3a', transparent: true, opacity: .32, depthWrite: false }))); this.shade.position.y = .06; this.shade.frustumCulled = false; this.g.add(this.shade); this.g.visible = false; scene.add(this.g); this.reset();
  }
  reset() { this.on = false; this.used = false; this.hit = 0; this.gap = 99; this.t = 0; this.g.visible = false; }
  // me: 내 선수, len: 코스 길이, pace: 이 경기의 내 평균 속도(m/s). 따라잡히면 true
  update(me, len, pace, push, dt, clock) {
    if (!this.used && len - me.d <= BOSS_LEN) { this.used = this.on = true; this.d = me.d - 10; this.t = 0; this.v = 0; this.intro = 2.8; }
    if (!this.on) return false; this.t += dt; if (this.intro > 0) this.intro -= dt; if (this.back > 0) this.back -= dt;
    const base = Math.min(3.4, Math.max(1, pace)) * push, want = this.back > 0 ? 0 : base * (this.gap > 13 ? 1.25 : 1) * (1 + .06 * Math.sin(this.t * .7));
    this.v += (want - this.v) * Math.min(1, dt * 2); this.d += this.v * dt; this.gap = me.d - this.d;
    if (this.gap < .7 && !(me.fall > 0)) { this.hit++; this.d = me.d - 8; this.gap = 8; this.v = 0; this.back = 2.5; return true; } return false;
  }
  // 간격을 눌러 담아 화면에 그립니다. 가까울수록 바로 뒤까지 다가옵니다.
  draw(meX, dt, show) {
    this.g.visible = this.on && show; if (!this.g.visible) return; const near = Math.min(1, Math.max(0, 1 - this.gap / 9)), x = meX + (this.intro > 0 ? .6 : 2.7 - near * 1.2);
    this.g.position.set(x, 2.1 + Math.abs(Math.sin(this.t * 5)) * .16, 3.6 + Math.max(0, this.gap) * 1.45); this.ball.rotation.x -= dt * (1.2 + this.v * 1.3); this.face.rotation.z = Math.sin(this.t * 6) * .1; this.shade.position.y = -this.g.position.y + .06;
  }
}
