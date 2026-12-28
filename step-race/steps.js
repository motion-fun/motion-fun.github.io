// 걸음 감지: 왼다리와 오른다리의 높이 차이가 번갈아 뒤집힐 때마다 한 걸음으로 셉니다.
// 스텝퍼는 발이 발판에서 떨어지지 않아 움직임이 작으므로, 몸통 길이로 나눈 비율을 쓰고 기준선을 계속 맞춥니다.
export const SENS = { low: .11, mid: .07, high: .045 };

export class StepMeter {
  constructor(minAmp = SENS.mid) { this.minAmp = minAmp; this.reset(); }
  reset() { this.f = null; this.hi = this.lo = 0; this.side = 0; this.times = []; this.count = 0; this.last = -1e9; this.t = 0; this.legs = false; }

  // lm: 관절 33개(0~1 좌표), t: 밀리초, ar: 영상 세로/가로 비율. 걸음이면 'L' 또는 'R'을 돌려줍니다.
  pose(lm, t, ar = 1) {
    const v = i => lm[i].visibility ?? 1, mid = (a, b) => [(lm[a].x + lm[b].x) / 2, (lm[a].y + lm[b].y) / 2 * ar];
    const s = mid(11, 12), h = mid(23, 24), torso = Math.hypot(s[0] - h[0], s[1] - h[1]);
    const inside = i => lm[i].y < 1.02 && lm[i].y > 0;
    const knee = Math.min(v(25), v(26)) > .45 && inside(25) && inside(26);
    const ankle = Math.min(v(27), v(28)) > .45 && inside(27) && inside(28);
    this.legs = torso > .04 && knee;
    if (!this.legs) { this.f = null; return null; }
    let d = (lm[25].y - lm[26].y) * ar;
    if (ankle) d = d * .5 + (lm[27].y - lm[28].y) * ar * .5;
    return this.signal(d / torso, t);
  }

  signal(x, t) {
    const dt = Math.min(200, Math.max(1, t - this.t)); this.t = t;
    if (this.f === null) { this.f = this.hi = this.lo = x; this.side = 0; return null; }
    this.f += (x - this.f) * (1 - Math.exp(-dt / 55));
    const f = this.f, k = 1 - Math.exp(-dt / 1500), m = (this.hi + this.lo) / 2;
    this.hi = f > this.hi ? f : this.hi + (m - this.hi) * k;
    this.lo = f < this.lo ? f : this.lo + (m - this.lo) * k;
    const amp = this.hi - this.lo, c = (this.hi + this.lo) / 2;
    if (amp < this.minAmp) return null;
    const side = f > c + amp * .17 ? 1 : f < c - amp * .17 ? -1 : 0;
    if (!side || side === this.side) return null;
    const first = this.side === 0; this.side = side;
    if (first || t - this.last < 170) return null;
    return this.step(side > 0 ? 'L' : 'R', t);
  }

  step(foot, t) {
    if (t - this.last > 2500) this.times = [];
    this.last = t; this.times.push(t); if (this.times.length > 5) this.times.shift();
    this.count++; return foot;
  }

  // 1초당 걸음 수. 발을 멈추면 바로 줄어듭니다.
  cadence(now) {
    const n = this.times.length, since = (now - this.last) / 1000;
    if (!n || since > 2) return 0;
    const iv = n > 1 ? Math.max(.17, (this.times[n - 1] - this.times[0]) / 1000 / (n - 1)) : 1.1;
    return 1 / Math.max(iv, since / 1.3);
  }
}
