// 칼로리 추정: 운동 강도(MET) × 체중(kg) × 시간(h).
// MET는 미니 스텝퍼의 가벼움 3.5, 보통 4.8, 힘참 6.5에 맞추고, 1분당 걸음 수에 따라 그 사이를 잇습니다(걸음 수 구간은 가정값).
const P = [[50, 3.5], [95, 4.8], [140, 6.5], [190, 8]];
export function met(spm) {
  if (spm <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (spm <= P[i][0]) { const [a, x] = P[i - 1], [b, y] = P[i]; return x + (y - x) * (spm - a) / (b - a); } return P.at(-1)[1];
}
// 한 걸음(간격 ms)에 쓴 kcal. 쉬는 시간은 넣지 않습니다.
export const stepKcal = (ms, kg) => ms > 0 && ms < 1600 ? met(60000 / ms) * kg * ms / 3.6e6 : 0;
