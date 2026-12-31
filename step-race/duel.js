// 가족 대결: 기록 하나를 링크에 담아 보내고, 받은 링크를 다시 기록으로 풉니다. 서버를 거치지 않습니다.
const N = 40;
export function pack(r, name, courses, animals) {
  const step = r.step || 2, at = t => { const i = t / step, k = Math.floor(i), p = r.path; if (k >= p.length - 1) { const t0 = (p.length - 1) * step, a = p.at(-1); return a + (r.dist - a) * Math.min(1, (t - t0) / Math.max(.1, r.time - t0)); } return p[k] + (p[k + 1] - p[k]) * (i - k); };
  const pts = Array.from({ length: N + 1 }, (_, i) => Math.round(at(r.time * i / N))), d = pts.slice(1).map((v, i) => Math.max(0, v - pts[i]));
  const s = JSON.stringify([1, name, courses.indexOf(r.course), r.dist, r.mode === 'cam' ? 1 : 0, r.time, animals.indexOf(r.animal), r.steps, r.stride, d]); let b = ''; for (const c of new TextEncoder().encode(s)) b += String.fromCharCode(c); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unpack(code, courses, dists, animals) {
  try {
    if (typeof code !== 'string' || code.length > 1200) return null; const b = atob(code.replace(/-/g, '+').replace(/_/g, '/')), a = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0)))), num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
    const [ver, name, c, dist, cam, time, an, steps, stride, d] = a; if (ver !== 1 || !courses[c] || !dists.includes(dist) || !num(time, 20, 20000) || !num(steps, 1, 50000) || !num(stride, .1, 5) || !Array.isArray(d) || d.length !== N || !d.every(v => num(v, 0, dist))) return null;
    let s = 0; const path = [0, ...d.map(v => s = Math.min(dist, s + v))]; if (s < dist * .9) return null;
    return { name: clean(name) || '도전자', course: courses[c], dist, mode: cam ? 'cam' : 'tap', time, animal: animals[an] || animals[0], steps, stride, path, step: time / N };
  } catch { return null; }
}
export const clean = s => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 6);
