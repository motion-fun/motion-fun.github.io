// 전국 여행: 울산에서 서울까지. 도시 사이 직선거리를 이어 계산하고, 한 걸음을 10m로 칩니다.
export const PER_STEP = 10;
const C = [['울산', 35.54, 129.31], ['경주', 35.86, 129.22], ['대구', 35.87, 128.60], ['구미', 36.12, 128.34], ['김천', 36.14, 128.11], ['대전', 36.35, 127.38], ['청주', 36.64, 127.49], ['천안', 36.82, 127.11], ['수원', 37.26, 127.03], ['서울', 37.57, 126.98]];
const rad = d => d * Math.PI / 180, dist = (a, b) => { const p = rad(b[1] - a[1]), q = rad(b[2] - a[2]), h = Math.sin(p / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(q / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
let s = 0; export const CITY = C.map((c, i) => { if (i) s += dist(C[i - 1], c); return { name: c[0], km: s, x: (c[2] - 126.98) * .8, y: 37.57 - c[1] }; });
export const TOTAL = s;
// 걸음 수로 지금 위치를 구합니다. 서울에 닿으면 다시 울산에서 출발합니다.
export function where(steps) {
  const all = steps * PER_STEP / 1000, laps = Math.floor(all / TOTAL), km = all - laps * TOTAL; let i = 0; while (i < CITY.length - 2 && km >= CITY[i + 1].km) i++;
  const a = CITY[i], b = CITY[i + 1], f = (km - a.km) / (b.km - a.km); return { all, laps, km, i, next: b, last: a, left: b.km - km, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}
export function arrived(before, after) { const a = where(before), b = where(after); if (b.laps > a.laps) return '서울'; return b.i > a.i ? b.last.name : ''; }
