// 박수 두 번 감지: 두 손목이 가슴 높이에서 벌어졌다가 모이면 한 번. 몸통 길이로 나눠서 거리와 상관없이 읽습니다.
export class ClapMeter {
  constructor() { this.reset(); }
  reset() { this.open = false; this.first = -1e9; this.rest = -1e9; }
  // 한 번이면 1, 두 번째면 2, 아니면 0
  pose(lm, t, ar = 1) {
    const v = i => lm[i].visibility ?? 1, P = i => [lm[i].x, lm[i].y * ar], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const hip = mid(P(23), P(24)), torso = D(mid(P(11), P(12)), hip), L = P(15), R = P(16);
    if (torso < .04 || Math.min(v(15), v(16)) < .3) return 0;
    const d = D(L, R) / torso, high = Math.max(L[1], R[1]) < hip[1] - torso * .12;   // 손을 내리고 있거나 손잡이를 잡은 자세는 제외
    if (d > .5) this.open = true;
    if (!(d < .32 && high && this.open)) return 0;
    this.open = false; if (t < this.rest) return 0;
    const gap = t - this.first; if (gap > 120 && gap < 1400) { this.first = -1e9; this.rest = t + 1200; return 2; }
    this.first = t; return 1;
  }
}
