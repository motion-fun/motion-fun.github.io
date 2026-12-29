// 콤보: 비슷한 박자로 계속 밟으면 쌓입니다. 카메라가 한 걸음 놓친 정도는 봐줍니다.
export const TIERS = [[500, 7], [400, 6], [300, 5], [200, 4], [100, 3], [50, 2], [20, 1]];
export class Combo {
  constructor() { this.reset(); }
  reset() { this.n = 0; this.max = 0; this.last = 0; this.avg = 0; this.miss = 0; }
  // 걸음마다 부릅니다. 콤보가 이어지면 지금 콤보 수를 돌려줍니다.
  step(t) {
    const iv = t - this.last; this.last = t;
    if (!this.avg || iv > 1600) { this.n = 1; this.avg = iv > 0 && iv < 1600 ? iv : 0; this.miss = 0; if (!this.avg) this.avg = 500; return this.n; }
    const q = iv / this.avg;
    if (q > .5 && q < 1.65) { this.n++; this.miss = Math.max(0, this.miss - .1); this.avg += (iv - this.avg) * .25; }
    else if (++this.miss > 2) { this.n = 1; this.miss = 0; this.avg = Math.min(1100, Math.max(250, iv)); }
    this.max = Math.max(this.max, this.n); return this.n;
  }
  // 오래 멈추면 끊깁니다. 끊긴 순간에만 끊기기 전 콤보 수를 돌려줍니다.
  check(t) { if (this.n && t - this.last > Math.max(1200, this.avg * 2.4)) { const n = this.n; this.n = 0; this.avg = 0; return n; } return 0; }
  get tier() { return TIERS.find(([n]) => this.n >= n)?.[1] || 0; }
}
