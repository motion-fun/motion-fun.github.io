import * as THREE from './lib/three.module.min.js';
import { World, ZONES, TILE } from './world.js';
import { Runner, ANIMALS } from './runners.js';
import { StepMeter, SENS } from './steps.js';
import { Hazards } from './hazards.js';
import { Boss } from './boss.js';
import { where, arrived, CITY, TOTAL, PER_STEP } from './trip.js';
import { pack, unpack, clean } from './duel.js';
import { Obstacles } from './obstacles.js';
import { ClapMeter } from './clap.js';
import { Friends, FRIENDS } from './friends.js';
import { ComboFx } from './fx.js';
import { stepKcal } from './calories.js';
import { Combo } from './combo.js';
import { Events } from './events.js';
import { Crowd } from './crowd.js';
import { records } from './records.js';

const $ = i => document.getElementById(i), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const STRIDE = 1;       // 한 걸음에 나아가는 거리(m)
const K = STRIDE / 2.7, U = 1.6 / K;   // U: 1m를 화면에서 몇 칸으로 그릴지. 보폭이 바뀌어도 화면 속 속도감은 같습니다.
const COURSES = [['종주', 4], ['들판', 0], ['도심', 1], ['산', 2], ['바다', 3]];
const DISTS = [['800m', 800], ['1600m', 1600], ['3200m', 3200]];
const LEVELS = [['아마', 145], ['프로', 184]];   // 상대의 1분당 걸음 수
const LANES = [2, 3, 1, 4, 0, 5].map(i => (i - 2.5) * 1.5);

/* ---------- 설정 저장 ---------- */
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('steprace.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('steprace.' + k, JSON.stringify(v)); } catch { } } };
// 달리는 사람: 기록, 체중, 여행을 사람마다 따로 둡니다.
const ME = '나', people = { list: [ME, ...new Set((store.get('people', []) || []).map(clean).filter(n => n && n !== ME))], who: ME }; { const w = store.get('who', ME); if (people.list.includes(w)) people.who = w; }
const label = n => n === ME ? clean(store.get('nick', '')) || '첫 주자' : n;   // 다른 사람 차례일 때 '나'를 부르는 이름
const mine = (r, w = people.who) => (r.who || ME) === w, suf = () => people.who === ME ? '' : '_' + people.who;
const opt = Object.assign({ animal: 0, course: 0, dist: 0, level: 0, sens: 'mid' }, store.get('opt', {}));
// 예전 선택지로 저장된 설정을 지금 선택지로 옮깁니다.
if (opt.v !== 3) { if (opt.v !== 2) opt.level = Math.max(0, opt.level - 1); opt.level = Math.max(0, opt.level - 1); opt.dist = Math.max(0, opt.dist - 1); opt.v = 3; store.set('opt', opt); }
function seg(id, names, key, on) {
  $(id).replaceChildren(...names.map((n, i) => { const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-pressed', opt[key] === i); b.onclick = () => { opt[key] = i; store.set('opt', opt); [...$(id).children].forEach((o, j) => o.setAttribute('aria-pressed', i === j)); on?.(); }; return b; }));
}

/* ---------- 장면 ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('g'), antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 600);
const DPR = devicePixelRatio || 1, FLOOR = Math.min(DPR, 1.6); let ratio = Math.min(DPR, 2.5), poseGap = 33, W, H, world, crowd, events, fx, friends, haz, obs, boss, ghosts = [], racers = [];
function size() { W = innerWidth; H = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();

/* ---------- 소리 ---------- */
let ac; const audio = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } };
function tone(f, d = .12, v = .12, type = 'triangle', at = 0) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
// 응원 소리: 가까이 있는 응원단이 많을수록 커집니다.
let roar, drip; function cheerSound(m) {
  if (!ac) return;
  if (!roar) { const n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (.7 + .3 * Math.sin(i / n * Math.PI * 8)); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1050; f.Q.value = .9; g.gain.value = 0; s.connect(f).connect(g).connect(ac.destination); const h = ac.createBiquadFilter(), k = ac.createGain(); h.type = 'highpass'; h.frequency.value = 2600; k.gain.value = 0; s.connect(h).connect(k).connect(ac.destination); s.start(); roar = g; drip = k; }
  roar.gain.setTargetAtTime(m === 'run' || m === 'done' && R.fin < 6 ? Math.min(.1, crowd.near * .0055) : 0, ac.currentTime, .3); drip.gain.setTargetAtTime((m === 'run' ? Math.max(events.wet, haz.blow * 1.3) : 0) * .05, ac.currentTime, .3);
}
const tune = a => a.forEach((f, i) => tone(f, .28, .13, 'triangle', i * .13));

/* ---------- 경기 상태 ---------- */
const meter = new StepMeter(SENS[opt.sens]), combo = new Combo(), clap = new ClapMeter();
const R = { mode: 'menu', t: 0, len: 300, steps: 0, maxC: 0, rank: 6, msgT: 0, count: 0, demo: 0 };
function setup() {
  racers.forEach(r => scene.remove(r.g));
  const me = ANIMALS[opt.animal], rest = ANIMALS.filter(a => a !== me), pace = [1.05, 1.01, .97, .93, .88].sort(() => Math.random() - .5);
  racers = [me, ...rest].map((a, i) => { const r = new Runner(a, i + 1, !i); Object.assign(r, { d: 0, goal: 0, v: 0, end: 0, base: pace[i - 1], w: Math.random() * 9, x: LANES[i], target: r.phase }); r.g.position.x = r.x; scene.add(r.g); return r; });
  R.len = DISTS[opt.dist][1]; R.t = 0; R.steps = 0; R.maxC = 0; R.rank = 6; combo.reset(); fx.attach(racers[0]); R.kcal = 0; $('kc').textContent = P.on ? '0kcal' : ''; $('combo').hidden = true; const waters = Math.max(2, Math.round(R.len / 400)); $('rn').textContent = '–'; $('total').textContent = 0; world.course(COURSES[opt.course][1], R.len * U); crowd.course(R.len * U, COURSES[opt.course][1] === 4 ? [1, 2, 3].map(i => world.zl * i) : [], waters);
  R.sprints = [...Array(waters + 1)].map((_, i) => R.len * (i + .5) / (waters + 1)); R.si = 0; R.sp = null; R.stars = 0; $('sprint').hidden = true; R.path = [0];
  events.reset([...Array(waters + 1)].map((_, i) => R.len * (i + .2 + Math.random() * .04) / (waters + 1))); friends.reset(); R.have = 0; item();
  obs.course([...Array((waters + 1) * 4)].map((_, i) => R.len * ((i >> 2) + [.13, .3, .73, .88][i % 4] + (Math.random() - .5) * .03) / (waters + 1)), U); R.oi = 0; R.warn = 0; R.upAt = -9; R.hold = 0; R.over = 0; R.streak = 0; boss.reset(); $('boss').hidden = true; haz.reset([...Array((waters + 1) * 2)].map((_, i) => R.len * ((i >> 1) + (i % 2 ? .62 : .36) + Math.random() * .03) / (waters + 1))); setGhost();
  drawMap();
}
/* ---------- 요약 지도 ---------- */
const MAPC = ['#7fce52', '#ff9f43', '#8b95ab', '#3cc3e6'], NS = 'http://www.w3.org/2000/svg'; let way = [];
const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
function drawMap() {
  if (!way.length) { const p = $('road'), L = p.getTotalLength(); for (let i = 0; i <= 200; i++) { const q = p.getPointAtLength(L * i / 200); way.push([q.x, q.y]); } }
  // 코스 구역 색: 실제 코스의 구역 경계와 같은 자리에서 바뀝니다.
  const kind = COURSES[opt.course][1], len = R.len * U, cuts = kind === 4 ? [0, 1, 2, 3].map(i => [i, world.zl * i / len, i < 3 ? world.zl * (i + 1) / len : 1]) : [[kind, 0, 1]];
  $('rim').replaceChildren(...cuts.map(([z, a, b]) => el('polyline', { points: way.slice(Math.floor(a * 200), Math.ceil(b * 200) + 1).join(' '), stroke: MAPC[z] })));
  // 별표는 스퍼트, 물병은 급수대
  const star = [...Array(10)].map((_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 3.3 : 7.4; return (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); }).join('L');
  const icon = (x, y, ...p) => { const g = el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`, 'stroke-linejoin': 'round' }); g.append(...p.map(a => el('path', a))); return g; };
  $('land').replaceChildren(...R.sprints.map(d => { const [x, y] = way[Math.round(d / R.len * 200)]; return icon(x, y, { d: `M${star}Z`, fill: '#ffc400', stroke: '#12303a', 'stroke-width': 1.2 }); }), ...crowd.water.map(w => { const [x, y] = way[Math.round(w / len * 200)]; return icon(x, y, { d: 'M-1.7-5.2v1.6C-1.7-2.4-3.7-2-3.7 0v6.2q0 1.6 1.6 1.6h4.2q1.6 0 1.6-1.6V0C3.7-2 1.7-2.4 1.7-3.6v-1.6Z', fill: '#4fc3f7', stroke: '#12303a', 'stroke-width': 1.2 }, { d: 'M-2.3-8.2h4.6v2.8h-4.6Z', fill: '#1d7fe0', stroke: '#12303a', 'stroke-width': 1 }, { d: 'M-3.1 1.6h6.2v2.9h-6.2Z', fill: '#ffffff' }); }));
  const GO = { fill: '#ffffff', stroke: '#12303a', 'stroke-width': 1.6, 'stroke-dasharray': '2 1.6' }; ghosts.forEach(g => { g.dot = el('circle', { r: 4.2, ...GO, fill: g.hue }); g.zdot = el('circle', { cy: 138, r: 5, fill: 'none', stroke: g.hue, 'stroke-width': 1.8, 'stroke-dasharray': '2.5 1.8' }); });
  $('dots').replaceChildren(...ghosts.map(g => g.dot), ...[...racers].reverse().map(r => r.dot = el('circle', r.me ? { r: 5, fill: r.a.shirt, stroke: '#12303a', 'stroke-width': 2.2 } : { r: 3.6, fill: r.a.shirt, stroke: '#fff', 'stroke-width': 1.2 })));
  // 아래 띠는 내 앞뒤 20m를 확대한 모습입니다. 오른쪽이 앞이고, 더 먼 선수는 끝에 붙습니다.
  $('zoom').replaceChildren(...[...racers].reverse().map(r => r.zdot = el('circle', { cy: 138, r: r.me ? 6.5 : 5, fill: r.a.shirt, stroke: '#fff', 'stroke-width': r.me ? 2.5 : 1.2 }))); $('zoom').append(...ghosts.map(g => g.zdot)); $('zoom').append(R.bar = el('rect', { y: 131, width: 3.5, height: 14, rx: 1.5, fill: '#ffd21f' }));
  moveMap();
}
function moveMap() {
  [...racers, ...ghosts].forEach(r => {
    const q = clamp(r.d / R.len) * 200, i = Math.min(199, Math.floor(q)), f = q - i, [x0, y0] = way[i], [x1, y1] = way[i + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, o = (r.x || 0) * 2.5;
    r.dot.setAttribute('cx', (x0 + (x1 - x0) * f - (y1 - y0) / l * o).toFixed(1)); r.dot.setAttribute('cy', (y0 + (y1 - y0) * f + (x1 - x0) / l * o).toFixed(1));
    r.zdot.setAttribute('cx', (80 + clamp((r.d - racers[0].d) / 20, -1, 1) * 68).toFixed(1));
  });
  const ob = obs.at[R.oi], od = ob === undefined ? 99 : ob - racers[0].d; R.bar.setAttribute('visibility', od < 21 ? 'visible' : 'hidden'); R.bar.setAttribute('x', (78 + clamp(od / 20, -1, 1) * 68).toFixed(1));
  const me = racers[0], near = racers.slice(1).sort((a, b) => Math.abs(a.d - me.d) - Math.abs(b.d - me.d)), up = near.filter(r => r.d > me.d)[0], r = up || near[0];
  $('left').textContent = Math.max(0, Math.ceil(R.len - me.d)) + 'm 남음'; $('gap').textContent = (up ? '앞 ' : '뒤 ') + r.a.name + ' ' + Math.round(Math.abs(r.d - me.d)) + 'm';
}
/* ---------- 지난 나: 같은 코스·거리·방식에서 가장 빨랐던 달리기를 그대로 재생 ---------- */
const HUE = ['#ffffff', '#ffd21f', '#ff8fc4', '#8fe0ff'];
function rivalsOf(mode) {   // 가족 기록: 이 기기의 다른 사람 + 링크로 받은 도전장. 사람마다 가장 빠른 것 하나씩, 빠른 순서로 셋까지
  const fit = r => r.path && r.mode === mode && r.course === COURSES[opt.course][0] && r.dist === DISTS[opt.dist][1] && (r.stride || 1.5) === STRIDE, by = {};
  for (const r of [...records.list.filter(r => !mine(r)).map(r => ({ ...r, name: r.who || ME })), ...duels()]) if (fit(r) && r.name !== people.who && (!by[r.name] || r.time < by[r.name].time)) by[r.name] = r;
  return Object.values(by).sort((a, b) => a.time - b.time).slice(0, 3);
}
function setGhost() {
  ghosts.forEach(g => scene.remove(g.g)); ghosts = []; if (R.mode === 'menu' || R.mode === 'ready') return;
  const mode = P.on ? 'cam' : 'tap', b = records.list.filter(r => mine(r) && r.path && r.mode === mode && r.course === COURSES[opt.course][0] && r.dist === R.len && (r.stride || 1.5) === STRIDE).sort((a, b) => a.time - b.time)[0];
  [...(b ? [{ ...b, name: '지난 나' }] : []), ...rivalsOf(mode).map(r => ({ ...r, duel: true, name: label(r.name) }))].forEach((r, i) => {
    const g = new Runner({ ...(ANIMALS.find(a => a.kind === r.animal) || ANIMALS[0]), name: r.name }, i, false); g.fade(); Object.assign(g, { d: 0, v: 0, path: r.path, time: r.time, every: r.step || 2, duel: r.duel, x: [0, -1.5, 1.5, 3][i], hue: HUE[r.duel ? 1 + i % 3 : 0] }); g.g.position.x = g.x; scene.add(g.g); ghosts.push(g);
  });
}
function ghostAt(g, t) { const p = g.path, s = g.every, i = Math.floor(t / s); if (t >= g.time) return R.len; if (i + 1 >= p.length) { const t0 = (p.length - 1) * s, a = p.at(-1); return a + (R.len - a) * clamp((t - t0) / Math.max(.1, g.time - t0)); } return p[i] + (p[i + 1] - p[i]) * (t / s - i); }

/* ---------- 스퍼트: 10초 동안 내 평균보다 15% 빠르게 ---------- */
function sprint(dt) {
  const me = racers[0], s = R.sp;
  if (!s) { if (R.si < R.sprints.length && me.d >= R.sprints[R.si]) { R.si++; R.sp = { t: 10, from: R.steps, goal: clamp(Math.ceil(R.steps / Math.max(1, R.t) * 11.5), 10, 36) }; $('sprint').hidden = false; big('스퍼트!', 1.3); tune([523, 523, 784]); } return; }
  s.t -= dt; const n = R.steps - s.from; $('spN').textContent = `${Math.min(n, s.goal)} / ${s.goal}걸음`; $('spT').textContent = Math.max(0, Math.ceil(s.t)) + '초'; $('spB').style.width = clamp(n / s.goal) * 100 + '%';
  if (n >= s.goal) { R.stars++; R.have++; item(); big('별 획득! ' + (P.on ? '박수 짝짝' : '별을 눌러요'), 2); tune([659, 784, 988, 1319]); burst(); } else if (s.t > 0) return; else big('다음엔 꼭!', 1.3);
  R.sp = null; $('sprint').hidden = true;
}
// must: 장애물 안내처럼 다른 문구에 덮이면 안 되는 문구
function big(t, s = 1.4, must) {
  if (R.hold > 0 && !must) return; if (must) R.hold = s; const e = $('big'); e.textContent = t; e.classList.remove('pop'); void e.offsetWidth; if (t) e.classList.add('pop'); R.msgT = s; }
function show(m) {
  R.mode = m; $('menu').hidden = $('title').hidden = m !== 'menu'; $('ready').hidden = m !== 'ready'; $('hud').hidden = !(m === 'count' || m === 'run'); $('res').hidden = m !== 'done'; $('recs').hidden = $('help').hidden = $('trip').hidden = $('duel').hidden = true;
  $('pip').hidden = !P.on; $('pads').hidden = $('jump').hidden = P.on; $('warn').hidden = true; if (m === 'menu') { $('big').textContent = ''; stopCam(); }
}
function startCount() { R.mode = 'count'; setup(); meter.reset(); R.count = 3.6; R.last = 9; show('count'); big('준비', 1); nextPad = 'L'; pad(); lockScreen(); }
let wl; async function lockScreen() { try { wl = await navigator.wakeLock?.request('screen'); } catch { } }

function onStep(foot, t) {
  if (R.mode === 'ready') { P.ok++; dots(); tone(P.ok % 2 ? 520 : 660, .1); if (P.ok >= 6) startCount(); return; }
  if (R.mode !== 'run') return;
  R.steps++; if (P.on && combo.last) R.kcal += stepKcal(t - combo.last, kg()); const n = combo.step(t), up = 1 + Math.min(n, 100) / 180; tone((foot === 'L' ? 196 : 247) * up, .07, .07, 'sine');   // 콤보가 쌓일수록 발소리가 높아집니다.
  const cb = $('combo'); cb.hidden = n < 10; if (n >= 10) { $('cbN').textContent = n; $('cbN').style.color = n >= 200 ? `hsl(${n * 24 % 360} 100% 72%)` : ''; cb.dataset.tier = combo.tier; cb.classList.remove('hit'); void cb.offsetWidth; cb.classList.add('hit'); }
  if (n === 20 || n === 50 || n % 100 === 0 && n) { big(n + '콤보!' + (n === 200 ? ' 무지개 불꽃' : ({ 300: ' 날개 활짝', 400: ' 다리가 쭉쭉', 500: ' 둥실 떠올라요' })[n] || ''), n >= 200 ? 1.9 : 1.3); tune(n >= 200 ? [659, 880, 1109, 1319, 1760] : [659, 880, 1109]); if (n >= 200) fx.boom(n >= 300, tallView()); }
  const me = racers[0]; if (!(me.fall > 0)) me.goal += STRIDE * haz.push; me.target += Math.PI; if (me.target - me.phase > Math.PI * 2.2) me.phase = me.target - Math.PI * 2.2;
}

const fmt = s => { const m = Math.floor(s / 60); return (m ? m + '분 ' : '') + (s % 60).toFixed(1) + '초'; };
/* ---------- 점프: 언제든 바로 뜁니다. 장애물은 공중에 있거나 닿기 전 2.5초 안에 점프했으면 넘고, 아니면 넘어집니다 ---------- */
function jumpUp(hop = true) { if (R.mode !== 'run') return; R.upAt = R.clock; const me = racers[0]; if (hop && me.jump <= 0 && !(me.fall > 0)) { me.jump = .8; tone(440, .09, .09, 'sine'); tone(660, .1, .08, 'sine', .07); } }
function hurdles(me, t) {
  const at = obs.at, o = at[R.oi];
  if (o !== undefined && !(me.fall > 0)) {
    const eta = (o - .9 - me.d) / Math.max(.8, me.v), can = me.air || me.jump > 0 || t - R.upAt < 2.5;
    if (R.warn < 1 && eta < 4.2) { R.warn = 1; if (!me.air) { big('장애물이 와요!', 1.4, true); tone(330, .14, .12); tone(330, .14, .12, 'triangle', .2); } }
    if (R.warn < 2 && eta < 2.4) { R.warn = 2; if (!can) { big(P.on ? '손 번쩍!' : '점프!', 1.8, true); tone(660, .2, .14); } }
    if (me.d >= o - .9) { R.oi++; R.warn = 0; R.upAt = -9; if (can) { if (me.jump < .4) me.jump = .8 - Math.max(0, me.jump);   /* 내려오던 중이면 같은 높이에서 다시 떠오릅니다 */ R.over++; R.hold = 0; if (++R.streak % 3 === 0) { R.have++; item(); big('3연속 점프! 별 하나', 1.9, true); tune([659, 784, 988, 1319]); burst(); } else { big('훌쩍! ' + R.streak % 3 + '연속', .9); tune([587, 880]); } } else { R.streak = 0; me.fall = 2.3; big('꽈당! 넘어졌어요', 1.8, true); tone(150, .35, .16, 'sawtooth'); } }
  }
  for (const r of racers.slice(1)) { const q = at[r.oi || 0]; if (q !== undefined && r.d >= q - .9 && !(r.fall > 0)) { r.oi = (r.oi || 0) + 1; if (Math.random() < .84) r.jump = .8; else r.fall = 2.3; } }
}
/* ---------- 보스 추격전 ---------- */
function chase(me, dt, t) {
  const was = boss.on, hit = boss.update(me, R.len, me.goal / Math.max(1, R.t), haz.push, dt, t); if (!boss.on) return;
  if (!was) { big('눈덩이가 쫓아와요!', 2.4, true); tone(110, .8, .16, 'sawtooth'); tone(98, .8, .16, 'sawtooth', .4); $('boss').hidden = false; }
  if (hit) { me.fall = 2.3; R.streak = 0; big('잡혔어요! 다시 도망쳐요', 1.9, true); tone(90, .6, .18, 'sawtooth'); }
  const g = Math.max(0, boss.gap); $('bossT').textContent = Math.round(g) + 'm'; $('bossB').style.width = clamp(1 - g / 13) * 100 + '%'; $('boss').classList.toggle('near', g < 4);
  boss.beat = (boss.beat || 0) - dt; if (boss.beat <= 0) { boss.beat = .25 + clamp(g / 12) * .75; tone(62, .16, .2, 'sine'); }
}
/* ---------- 별 쓰기: 박수 두 번(카메라) 또는 별 버튼으로 돌발 친구를 부릅니다 ---------- */
const ICON = [
  '<path d="M9 25a6 6 0 0 1 .6-12A8.5 8.5 0 0 1 26 11.500a6.800 6.800 0 0 1 1.500 13.500z" fill="#cbb8ff"/><path d="M12 25h4v5h-4zM20 25h4v5h-4z" fill="#ffd21f"/><circle cx="14.500" cy="18" r="1.500"/><circle cx="21.500" cy="18" r="1.500"/>',
  '<circle cx="18" cy="19" r="11.500" fill="#4cc561"/><path d="M12 10q-4 9 0 18M18 7.500v23M24 10q4 9 0 18" stroke="#1f8a46" stroke-width="2" fill="none"/><circle cx="18" cy="20" r="7" fill="#ff6b78"/><circle cx="15.500" cy="19" r="1.300"/><circle cx="20.500" cy="19" r="1.300"/>',
  '<path d="M5 30q-1-9 5-9l16 5 5 4z" fill="#ffc98a"/><path d="M20 28q-10-4-8-13 5-5 9-2 5-3 9 2 1 9-10 13z" fill="#ff3f55"/><path d="M16 12q5-6 10 0-5 3-10 0z" fill="#43b85a"/><circle cx="8.500" cy="24" r="1.300"/><path d="M17 18v2M21 21v2M25 17v2" stroke="#ffe9a8" stroke-width="1.500"/>'];
function item() { const n = R.have, k = friends.next; $('item').dataset.on = n > 0 ? 1 : 0; $('itN').textContent = n; $('itI').innerHTML = ICON[k]; $('itT').textContent = n ? (P.on ? '박수 짝짝' : FRIENDS[k]) : '별 없음'; $('item').setAttribute('aria-label', `별 ${n}개, 다음 친구 ${FRIENDS[k]}`); }
function useStar() {
  if (R.mode !== 'run' || !R.have || friends.busy) { if (R.mode === 'run' && !R.have) tone(160, .15, .06); return; }
  if (friends.call(s => big(s, 1.7))) { R.have--; R.used = (R.used || 0) + 1; item(); tune([784, 1047, 1319]); }
}
// 돌발 친구가 상대 선수의 속도를 바꿀 때 씁니다. 내 거리(한 걸음에 STRIDE m)는 바뀌지 않습니다.
const rivals = () => racers.slice(1).filter(r => !r.end), helpers = {
  ahead: () => rivals().filter(r => r.d > racers[0].d).sort((a, b) => a.d - b.d)[0], behind: () => rivals().filter(r => r.d <= racers[0].d).sort((a, b) => b.d - a.d)[0],
  first: () => rivals().filter(r => r.d > racers[0].d).sort((a, b) => b.d - a.d)[0], slowAll: () => { rivals().forEach(r => { r.mod = .62; r.modT = 4.5; }); return '모두 느려져요!'; },
};
function finish(me) {
  const hard = LEVELS[opt.level][1]; for (const r of racers) if (!r.end) r.end = R.t + (R.len - r.d) / Math.max(1.5 * K, r.v || hard / 60 * STRIDE);
  const o = [...racers].sort((a, b) => a.end - b.end), rank = o.indexOf(me) + 1; show('done');
  const f = fmt;
  $('resH').textContent = rank === 1 ? '우승했어요!' : rank + '등으로 들어왔어요';
  $('list').replaceChildren(...o.map((r, i) => { const l = document.createElement('li'); if (r === me) l.className = 'me'; for (const [t, x] of [['b', i + 1], ['span', r === me ? '나 (' + r.a.kind + ')' : r.a.name], ['span', f(r.end)]]) { const e = document.createElement(t); e.textContent = x; l.append(e); } return l; }));
  $('stats').replaceChildren(...[[R.steps, '걸음'], [Math.round(R.steps / me.end * 60), '1분 평균'], [Math.round(R.maxC * 60), '1분 최고'], [R.stars + '/' + R.sprints.length, '스퍼트 별'], [combo.max, '최고 콤보'], ...(P.on ? [[Math.round(R.kcal), '추정 kcal']] : [])].map(([n, t]) => { const d = document.createElement('div'), a = document.createElement('div'), s = document.createElement('small'); a.className = 'num'; a.textContent = n; s.textContent = t; d.append(a, s); return d; }));
  R.cam = P.on; const mode = P.on ? 'cam' : 'tap', course = COURSES[opt.course][0], k = mode + opt.course + '_' + R.len + '_' + STRIDE + suf(), same = records.list.filter(r => mine(r) && r.mode === mode && r.course === course && r.dist === R.len && (r.stride || 1.5) === STRIDE).map(r => r.time), old = store.get(k, null), best = same.length || old !== null ? Math.min(...same, old ?? Infinity) : null, nu = best === null || me.end < best; if (nu) store.set(k, me.end);
  $('rec').textContent = (nu ? (best === null ? '첫 기록이에요!' : '최고 기록을 ' + (best - me.end).toFixed(1) + '초 줄였어요!') : '내 최고 기록 ' + f(best));
  const duelText = ghosts.filter(g => g.duel).map(g => { const d = g.time - me.end; return `${g.a.name}보다 ${Math.abs(d).toFixed(1)}초 ${d >= 0 ? '빨라요' : '늦어요'}`; }), chaseText = boss.used ? (boss.hit ? `눈덩이에 ${boss.hit}번 잡혔어요` : '눈덩이를 따돌렸어요') : '';
  $('extra').textContent = [chaseText, ...duelText].filter(Boolean).join(', '); $('boss').hidden = true;
  const saved = $('saved'), basis = P.on ? ` 칼로리는 체중 ${kg()}kg 기준이에요.` : ''; saved.textContent = '기록을 저장하는 중';
  const had = records.list.filter(r => mine(r) && r.path && r.mode === mode && r.course === course && r.dist === R.len && (r.stride || 1.5) === STRIDE).map(r => r.time), path = me.end < Math.min(Infinity, ...had) ? { path: R.path } : {};
  const before = tripSteps(); records.add({ ...path, ...(people.who === ME ? {} : { who: people.who }), stride: STRIDE, ...(P.on ? { kcal: +R.kcal.toFixed(1) } : {}), stars: R.stars, combo: combo.max, at: Date.now(), course, dist: R.len, level: LEVELS[opt.level][0], rank, time: +me.end.toFixed(1), steps: R.steps, mode, animal: me.a.kind }).then(w => { saved.textContent = { account: '기록을 저장했어요.', device: '기록을 이 기기에 저장했어요.', none: '이 브라우저에서는 기록을 저장할 수 없어요.' }[w] + basis; });
  const city = arrived(before, tripSteps()); if (city) $('extra').textContent += ` 여행 중 ${city}에 도착했어요!`;
  stopCam();
  tune(rank <= 3 ? [523, 659, 784, 1047] : [392, 494, 587]); R.fin = 0; if (rank <= 3) burst();
}

/* ---------- 체중: 칼로리 계산에만 쓰고 이 기기에만 저장 ---------- */
const kg = () => clamp(store.get('kg' + suf(), 60), 25, 200);
$('kg').value = kg(); $('kg').onchange = () => { const v = Math.round(+$('kg').value); store.set('kg' + suf(), v >= 25 && v <= 200 ? v : kg()); $('kg').value = kg(); };

/* ---------- 기록 보기 ---------- */
const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; e.textContent = x; return e; };
function drawRecs() {
  if ($('recs').hidden) return; const L = records.list.filter(r => mine(r)), sum = (k, a = L) => a.reduce((s, r) => s + (r[k] || 0), 0);
  $('recSum').replaceChildren(...[[L.length, '완주'], [sum('steps').toLocaleString(), '총 걸음'], [(sum('dist') / 1000).toFixed(1) + 'km', '달린 거리'], [Math.round(sum('kcal')).toLocaleString(), '추정 kcal']].map(([n, t]) => { const d = mk('div', '', ''); d.append(mk('div', 'num', n), mk('small', '', t)); return d; }));
  $('recBest').replaceChildren(...DISTS.map(([n, d]) => { const a = L.filter(r => r.dist === d && (r.stride || 1.5) === STRIDE).map(r => r.time), e = mk('div', '', ''); e.append(mk('b', '', n), mk('span', '', a.length ? fmt(Math.min(...a)) : '기록 없음')); return e; }));
  $('recList').replaceChildren(...L.map(r => {
    const e = mk('li', '', ''), d = new Date(r.at), w = mk('div', '', ''), x = mk('button', '', '지우기'), p = n => String(n).padStart(2, '0');
    w.append(mk('strong', '', `${r.course} ${r.dist}m, ${fmt(r.time)}`), mk('small', '', `${d.getMonth() + 1}월 ${d.getDate()}일 ${p(d.getHours())}:${p(d.getMinutes())}, ${r.steps}걸음, ${r.kcal ? `약 ${Math.round(r.kcal)}kcal, ` : ''}${r.level}${r.stars ? `, 별 ${r.stars}개` : ''}${r.combo >= 10 ? `, ${r.combo}콤보` : ''}${r.mode === 'tap' ? ', 버튼' : ''}${(r.stride || 1.5) !== STRIDE ? `, 한 걸음 ${r.stride || 1.5}m` : ''}`));
    x.onclick = () => { if (x.dataset.sure) return records.remove(r.id); x.dataset.sure = 1; x.textContent = '정말요?'; setTimeout(() => { delete x.dataset.sure; x.textContent = '지우기'; }, 3000); };
    e.append(mk('b', '', r.rank + '등'), w, x); return e;
  }));
  $('recNone').hidden = L.length > 0; $('recWhere').textContent = records.col ? '내 계정에 저장돼서 다른 기기에서도 보여요.' : '지금은 이 기기에만 저장돼요.';
}
/* ---------- 전국 여행: 카메라로 실제 밟은 걸음만 셉니다 ---------- */
function tripSteps() { return records.list.reduce((s, r) => s + (mine(r) && r.mode === 'cam' ? r.steps : 0), 0); }
function drawTrip() {
  if ($('trip').hidden) return; const n = tripSteps(), w = where(n), X = x => 40 + x / 1.87 * 200, Y = y => 24 + y / 2.03 * 206, P2 = c => [X(c.x), Y(c.y)], line = a => a.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
  const done = [...CITY.slice(0, w.i + 1).map(P2), P2(w)], side = { 울산: 'start', 경주: 'start', 대구: 'end', 구미: 'start', 김천: 'end', 대전: 'end', 청주: 'start', 천안: 'end', 수원: 'start', 서울: 'start' };
  const T = (x, y, s, a = {}) => { const e = el('text', { x, y, 'font-size': 12, 'font-weight': 600, fill: '#12303a', ...a }); e.textContent = s; return e; };
  $('tripMap').replaceChildren(el('path', { d: 'M' + line(CITY.map(P2)), fill: 'none', stroke: '#c5d8de', 'stroke-width': 9, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }), el('path', { d: 'M' + line(done), fill: 'none', stroke: '#ff4d2e', 'stroke-width': 9, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
    ...CITY.flatMap((c, i) => { const [x, y] = P2(c), on = w.laps > 0 && i === 0 || i <= w.i, r = side[c.name] === 'start'; return [el('circle', { cx: x, cy: y, r: i === 0 || i === CITY.length - 1 ? 7 : 5, fill: on ? '#ffd21f' : '#fff', stroke: '#12303a', 'stroke-width': 2 }), T(x + (r ? 11 : -11), y + 4, c.name, { 'text-anchor': r ? 'start' : 'end' })]; }),
    el('circle', { cx: P2(w)[0], cy: P2(w)[1], r: 8, fill: ANIMALS[opt.animal].shirt, stroke: '#fff', 'stroke-width': 2.5 }));
  $('tripH').textContent = people.who === ME ? '전국 여행' : people.who + '의 전국 여행'; $('tripN').textContent = `${w.last.name}에서 ${w.next.name}까지 ${w.left.toFixed(1)}km 남았어요`;
  $('tripB').style.width = w.km / TOTAL * 100 + '%'; $('tripS').textContent = `${n.toLocaleString()}걸음, ${w.km.toFixed(1)} / ${Math.round(TOTAL)}km${w.laps ? `, 서울 도착 ${w.laps}번` : ''}`;
}
/* ---------- 가족 대결 ---------- */
const duels = () => { const a = store.get('duels', []); return Array.isArray(a) ? a.filter(d => d && Array.isArray(d.path) && Number.isFinite(d.time)) : []; };
const sure = (b, t, f) => { b.onclick = () => { if (b.dataset.sure) return f(); const o = b.textContent; b.dataset.sure = 1; b.textContent = t; setTimeout(() => { delete b.dataset.sure; b.textContent = o; }, 3000); }; return b; };
function setWho(n) { people.who = n; store.set('who', n); store.set('people', people.list.filter(p => p !== ME)); $('kg').value = kg(); $('duelLink').hidden = true; $('duelMsg').textContent = ''; $('nick').value = store.get('nick' + suf(), n === ME ? '' : n); drawWho(); drawDuel(); }
function drawWho() { $('goDuel').textContent = people.who === ME ? '가족 대결' : people.who + ' 차례'; $('recH').textContent = people.who === ME ? '내 기록' : people.who + '의 기록'; }
function drawDuel() {
  if ($('duel').hidden) return; for (const r of records.list) { const n = clean(r.who); if (n && !people.list.includes(n)) people.list.push(n); }
  $('who').replaceChildren(...people.list.map(n => { const b = mk('button', '', n); b.setAttribute('aria-pressed', n === people.who); b.onclick = () => setWho(n); return b; }));
  const D = duels(), here = people.list.filter(n => n !== ME), rows = [...here.map(n => [n, '이 기기', () => { const k = records.list.filter(r => mine(r, n)).map(r => r.id); people.list = people.list.filter(p => p !== n); k.reduce((p, id) => p.then(() => records.remove(id)), Promise.resolve()); setWho(people.who === n ? ME : people.who); }, '기록도 지워요'])
    , ...D.map((d, i) => [d.name, `${d.course} ${d.dist}m, ${fmt(d.time)}${d.mode === 'tap' ? ', 버튼 기록' : ''}`, () => { store.set('duels', duels().filter((_, j) => j !== i)); drawDuel(); }, '정말요?'])];
  $('duelList').replaceChildren(...rows.map(([n, t, f, q]) => { const e = mk('li', '', ''), w = mk('div', '', ''); w.append(mk('strong', '', n), mk('small', '', t)); e.append(w, sure(mk('button', '', '지우기'), q, f)); return e; }));
  const c = `${COURSES[opt.course][0]} ${DISTS[opt.dist][1]}m`, v = [...rivalsOf('cam').map(r => label(r.name)), ...rivalsOf('tap').map(r => label(r.name) + ' (버튼)')]; $('duelNow').textContent = `지금 고른 ${c}에서 함께 달릴 가족: ${v.length ? v.join(', ') : '아직 없어요'}`;
}
function myBest() { return records.list.filter(r => mine(r) && r.path && r.course === COURSES[opt.course][0] && r.dist === DISTS[opt.dist][1] && (r.stride || 1.5) === STRIDE).sort((a, b) => (a.mode === 'cam' ? 0 : 1) - (b.mode === 'cam' ? 0 : 1) || a.time - b.time)[0]; }
async function sendDuel() {
  const r = myBest(), out = $('duelMsg'); $('duelLink').hidden = true; if (!r) { out.textContent = `먼저 ${COURSES[opt.course][0]} ${DISTS[opt.dist][1]}m를 완주해 주세요.`; return; }
  const name = clean($('nick').value) || (people.who === ME ? '' : people.who); if (!name) { out.textContent = '상대 화면에 보일 이름을 먼저 적어 주세요.'; $('nick').focus(); return; } store.set('nick' + suf(), name);
  const url = 'https://motion-fun.github.io/step-race/?duel=' + pack(r, name, COURSES.map(c => c[0]), ANIMALS.map(a => a.kind)); $('duelLink').value = url;
  try { await navigator.clipboard.writeText(url); out.textContent = '링크를 복사했어요. 가족에게 붙여 넣어 보내 주세요.'; } catch { $('duelLink').hidden = false; $('duelLink').select(); out.textContent = '아래 링크를 길게 눌러 복사해 주세요.'; }
}
function invite() {   // 링크로 받은 도전장
  let c; try { c = new URLSearchParams(location.search).get('duel'); } catch { } if (!c) return; const d = unpack(c, COURSES.map(x => x[0]), DISTS.map(x => x[1]), ANIMALS.map(a => a.kind));
  try { history.replaceState(null, '', location.pathname + location.hash); } catch { }
  $('menu').hidden = true; $('duel').hidden = false; if (!d) { drawDuel(); $('duelMsg').textContent = '도전장 링크를 읽지 못했어요. 링크를 끝까지 복사했는지 확인해 주세요.'; return; }
  const D = duels().filter(x => !(x.name === d.name && x.course === d.course && x.dist === d.dist && x.mode === d.mode)); D.unshift(d); store.set('duels', D.slice(0, 20));
  $('course').children[COURSES.findIndex(x => x[0] === d.course)].click(); $('dist').children[DISTS.findIndex(x => x[1] === d.dist)].click(); drawDuel(); $('duelMsg').textContent = `${d.name}의 도전장이 왔어요! ${d.course} ${d.dist}m, ${fmt(d.time)}. 처음으로 가서 바로 달려 보세요.`;
}
records.onchange = () => { drawRecs(); drawTrip(); };

/* ---------- 색종이 ---------- */
const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.16, .26), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 160); conf.frustumCulled = false; conf.visible = false; scene.add(conf);
const bits = [...Array(160)].map((_, i) => { conf.setColorAt(i, new THREE.Color(['#ff4d2e', '#ffd21f', '#1d7fe0', '#17a673', '#ff6fa3'][i % 5])); return {}; }), dm = new THREE.Object3D();
function burst() { conf.visible = true; bits.forEach(b => Object.assign(b, { x: racers[0].x + (Math.random() - .5) * 7, y: 4 + Math.random() * 7, z: (Math.random() - .5) * 6, s: 1 + Math.random() * 1.4, r: Math.random() * 6 })); }

/* ---------- 매 프레임 ---------- */
const tallView = () => cam.aspect < .9;
let prev = performance.now(), slow = 0; const look = new THREE.Vector3(), pos = new THREE.Vector3(0, 4, 9), aim = new THREE.Vector3(0, 1.5, -6);
function tick(dt, now) {
  const me = racers[0], m = R.mode; R.clock = (R.clock || 0) + dt; const t = R.clock;
  if (R.hold > 0) R.hold -= dt;
  if (R.msgT > 0 && (R.msgT -= dt) <= 0) $('big').textContent = '';
  if (m === 'count') { R.count -= dt; const n = Math.ceil(R.count - .6); if (n !== R.last && n <= 3) { R.last = n; if (n > 0) { big(String(n), 1); tone(440, .15, .15); } else { big('출발!', 1); tone(880, .5, .16); show('run'); meter.reset(); } } }
  if (m === 'run') {
    R.t += dt; const c = meter.cadence(now), v = me.goal >= R.len ? Math.max(STRIDE, c * STRIDE) : (me.goal - me.d) * 2.2 * (me.fall > 0 ? 0 : 1), lv = LEVELS[opt.level][1] / 60 * STRIDE; R.maxC = Math.max(R.maxC, meter.times.length > 4 ? c : 0);
    me.v += (v - me.v) * (1 - Math.exp(-dt * 5)); if (!v && me.v < .05) me.v = 0; me.d = Math.min(me.goal, me.d + me.v * dt);
    for (const r of racers.slice(1)) {
      const gap = r.d - me.d, band = gap > 12 * K ? -Math.min(.3, (gap / K - 12) / 110) : gap < -12 * K ? Math.min(.22, (-gap / K - 12) / 110) : 0;
      let g = lv * haz.push * r.base * (1 + band + .09 * Math.sin(R.t * .33 + r.w) + .04 * Math.sin(R.t * .9 + r.w * 2)); if (r.modT > 0) { r.modT -= dt; g *= r.mod; if (r.mod > 1) r.flame(r.modT > .05 ? 2 : 0, t); } if (r.fall > 0) g = 0; if (r.end) g = Math.max(0, r.v - dt * 2);
      r.v += (g - r.v) * (1 - Math.exp(-dt * (r.fall > 0 ? 8 : 1.6))); r.d += r.v * dt; r.phase += r.v / STRIDE * Math.PI * dt * 1.15; if (r.d >= R.len && !r.end) r.end = R.t;
    }
    for (const r of racers) while (crowd.water[r.wi || 0] !== undefined && r.d * U >= crowd.water[r.wi || 0]) { r.wi = (r.wi || 0) + 1; r.drink = 1.8; if (r === me) { big('물 한 컵!', 1.4); tone(988, .12, .1, 'sine'); tone(1319, .2, .1, 'sine', .1); } }
    if (R.t >= R.path.length * 2) R.path.push(+me.d.toFixed(1));
    for (const g of ghosts) { const d = ghostAt(g, R.t); g.v = dt ? (d - g.d) / dt : 0; g.d = d; g.phase += g.v / STRIDE * Math.PI * dt; }
    if (combo.check(now) >= 10) tone(180, .25, .06); if (combo.n < 10) $('combo').hidden = true; me.tall = combo.tier >= 6; me.air = combo.tier >= 7; fx.lift = me.lift; me.flame(combo.tier, t); fx.update(combo.tier, t, dt, cam.position.x);
    chase(me, dt, t); hurdles(me, t); sprint(dt); const pr = me.phase; me.phase += (me.target - me.phase) * (1 - Math.exp(-dt * 9)); if (!P.on && me.phase < pr) me.phase = pr;
    const rank = 1 + racers.filter(r => r !== me && r.d > me.d).length;
    if (rank !== R.rank && R.t > 2.5) { if (rank < R.rank) { const p = racers.filter(r => r !== me && r.d <= me.d).sort((a, b) => b.d - a.d)[0]; big(rank === 1 ? '1등이에요!' : p ? p.a.name + ' 추월!' : '', 1.5); tune([659, 880]); $('rank').classList.remove('up'); void $('rank').offsetWidth; $('rank').classList.add('up'); } }
    R.rank = rank; const z = world.zone; if (R.zone !== undefined && z !== R.zone && COURSES[opt.course][1] === 4) big(ZONES[z].name + ' 코스', 1.6); R.zone = z;
    $('rn').textContent = rank; $('total').textContent = R.steps; if (P.on) $('kc').textContent = R.kcal.toFixed(R.kcal < 10 ? 1 : 0) + 'kcal'; if (now - (R.mapT || 0) > 80 || now < R.mapT) { R.mapT = now; moveMap(); }
    if (P.on) { const bad = now - P.legsAt > 1300; $('pip').classList.toggle('bad', bad); $('warn').hidden = !bad; if (bad) $('warn').firstChild.textContent = P.hint; }
    if (me.d >= R.len) { me.end = R.t; me.d = R.len; finish(me); }
  } else R.zone = undefined;
  if (m === 'done') { me.tall = me.air = false; racers.forEach(r => r.flame(0, t)); fx.update(0, t, dt, cam.position.x); }
  if (m === 'done') { R.fin += dt; me.v *= Math.exp(-dt * 1.5); me.d += me.v * dt; me.phase += me.v / STRIDE * Math.PI * dt; for (const r of racers.slice(1)) { r.v *= Math.exp(-dt * .9); r.d += r.v * dt; r.phase += r.v / STRIDE * Math.PI * dt; } }
  if (m === 'menu' || m === 'ready') { R.demo += dt * 5 * K; racers.forEach((r, i) => { r.v = 5 * K; r.d = R.demo + ([1.6, -.4, 0, -1.4, .3, -2][i] + Math.sin(t * .5 + i) * .5) * K; r.phase += dt * 8.5; }); }
  const base = m === 'menu' || m === 'ready' ? R.demo : me.d;
  for (const r of racers) { const z = -(r.d - base) * U; r.g.position.z = z; r.g.visible = z < 14 && z > -190; if (r !== me) r.tag.visible = z < 1.5 && z > -45; const run = m === 'count' ? 0 : clamp(r.v / K / 6.5, 0, 1) * (r.v > .15 ? 1 : 0); r.cheer += ((m === 'done' && r === me && R.fin > .8 ? 1 : 0) - r.cheer) * Math.min(1, dt * 5); r.lean = haz.lean * run; r.pose(run, t, dt); }
  for (const g of ghosts) { const z = -(g.d - base) * U; g.g.position.z = z; g.g.visible = m !== 'done' && z < 14 && z > -190; g.pose(clamp(g.v / K / 6.5) * (g.v > .15 ? 1 : 0), t, dt); }
  if (conf.visible) { let live = false; bits.forEach((b, i) => { b.y -= b.s * dt; if (b.y > 0) live = true; dm.position.set(b.x + Math.sin(t * 2 + i) * .3, Math.max(-5, b.y), b.z); dm.rotation.set(t * 3 + i, t * 2 + b.r, 0); dm.updateMatrix(); conf.setMatrixAt(i, dm.matrix); }); conf.instanceMatrix.needsUpdate = true; conf.visible = live; }
  boss.draw(me.x, dt, m === 'run');
  // 카메라
  world.showGates = m === 'count' || m === 'run'; me.tag.visible = m !== 'done'; R.pan = (R.pan || 0) + ((!tallView() ? 0 : crowd.water.some(w => w - base * U < 34 && w - base * U > 0) ? 2.2 : world.zone === 3 ? -1.5 : 0) - (R.pan || 0)) * Math.min(1, dt * 1.6);
  const a = cam.aspect, tall = a < .9, far = clamp(2.9 / (Math.tan(Math.PI / 6) * a), 6.2, 11.6);
  if (m === 'menu' || m === 'ready') { pos.set(tall ? 1.9 : 3.4, 2.3, tall ? -11.6 : -9); aim.set(tall ? -.2 : -4.2, tall ? -.9 : 1.3, -1.5); }
  else if (m === 'done') { pos.set(me.x + 1.1, 2.2, tall ? -8.2 : -6); aim.set(me.x + (tall ? 0 : -3), tall ? -.95 : 1.4, 0); }
  else if (m === 'count' && R.count > 2.2) { pos.set(3.6, 2.7, -7.5); aim.set(-.2, 1.2, 0); }
  else if (m === 'run' && boss.intro > 0) { pos.set(me.x - 2.6, 3.4, tall ? -10.5 : -8.5); aim.set(me.x + .7, 1.9, 6); }
  else if (m === 'run' && boss.on) { const n = clamp(1 - boss.gap / 9); pos.set(me.x * .55, 6.2 + n * 1.4, far + 3.5 + n * 3); aim.set(me.x * .35 + n * .7, 1.3, -6 + n * 3); }
  else { const q = clamp(me.v / K / 7); pos.set(me.x * .55, 4.1 + far * .1 - q * .25 + me.lift * .3, far + q * .5); aim.set(me.x * .35 + R.pan, 1.5, -7); }
  const bi = m === 'run' && boss.intro > 0; if (bi !== !!R.bi) { cam.position.copy(pos); look.copy(aim); } R.bi = bi;
  const k = R.snap ? 1 : 1 - Math.exp(-dt * (m === 'count' ? 3.4 : 4)); if (m !== R.pm && (m === 'menu' || m === 'count' || m === 'done')) R.snap = 1, cam.position.copy(pos), look.copy(aim); R.pm = m; R.snap = 0;
  cam.position.lerp(pos, k); look.lerp(aim, k); cam.lookAt(look); world.update(Math.max(0, base * U), t, dt, cam); crowd.update(Math.max(0, base * U), t); events.update(base, dt, t, m === 'run', tallView(), cam.position.x, s => big(s, 1.7)); obs.update(base, m === 'run' || m === 'count' || m === 'done'); haz.update(base, dt, t, m === 'run', racers, cam.position.x, s => big(s, 1.7)); friends.update(dt, t, m === 'run', s => big(s, 1.7), helpers); cheerSound(m);
}
function loop(now) {
  const dt = Math.min(.08, (now - prev) / 1000); prev = now;
  if (R.mode !== 'ready' || !P.live) { tick(dt, now); renderer.render(scene, cam); }
  // 느린 기기에서는 먼저 다리 인식 간격을 조금 늘리고, 그래도 느리면 해상도를 선명함이 유지되는 선(FLOOR)까지만 낮춥니다.
  slow = slow * .98 + dt * .02; if (slow > .042 && R.mode === 'run') { if (P.on && poseGap < 45) { poseGap = 48; slow = .025; } else if (ratio > FLOOR) { ratio = Math.max(FLOOR, ratio * .88); slow = .025; size(); } }
  requestAnimationFrame(loop);
}

/* ---------- 카메라와 다리 인식 ---------- */
const P = { on: false, live: false, ok: 0, face: 'user', legsAt: 0, hint: '' }; let net, netP, stream, runId = 0;
const vid = $('vid'), sk = $('skel').getContext('2d'), pc = $('pc').getContext('2d');
const say = (h, p) => { $('rh').textContent = h; $('rp').textContent = p; };
const dots = () => $('pips').replaceChildren(...[...Array(6)].map((_, i) => { const e = document.createElement('i'); if (i < P.ok) e.className = 'on'; return e; }));
function loadNet() {
  return netP ||= (async () => {
    if (!window.Pose) throw new Error('pose');
    const n = new window.Pose({ locateFile: f => new URL('pose/' + f, document.baseURI).href });
    n.setOptions({ modelComplexity: 0, smoothLandmarks: true, minDetectionConfidence: .5, minTrackingConfidence: .5 }); n.onResults(seen); await n.initialize(); net = n;
  })().catch(e => { netP = null; throw e; });
}
function stopCam() { runId++; P.on = P.live = false; stream?.getTracks().forEach(t => t.stop()); stream = null; vid.srcObject = null; wl?.release?.().catch(() => { }); }
async function startCam() {
  stopCam(); const id = runId; P.on = true; P.ok = 0; dots(); show('ready'); $('stage').className = P.face === 'user' ? '' : 'back'; $('pip').className = $('stage').className;
  say('카메라를 켜는 중', '카메라 사용을 허용해 주세요.');
  let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: P.face, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } }); }
  catch (e) {
    if (id !== runId) return; P.on = false;
    return say('카메라를 쓸 수 없어요', e?.name === 'NotFoundError' ? '이 기기에서 카메라를 찾지 못했어요. 처음으로 돌아가 카메라 없이 해 볼 수 있어요.' : '앱 안에서는 카메라가 막혀요. 크롬이나 사파리에서 이 페이지를 열고 카메라를 허용해 주세요.');
  }
  if (id !== runId) return s.getTracks().forEach(t => t.stop()); stream = s; vid.srcObject = s; await vid.play().catch(() => { }); P.live = true;
  say('다리 인식을 준비하는 중', '처음 한 번은 몇 초 걸려요. 폰을 스텝퍼 앞 1.5~2m에 세워 두세요.');
  try { await loadNet(); } catch { if (id === runId) say('인식 기능을 불러오지 못했어요', '인터넷 연결을 확인하고 처음으로 돌아가 다시 눌러 주세요.'); return; }
  meter.reset();
  while (id === runId) { const t0 = performance.now(); if (vid.readyState >= 2 && !document.hidden) try { await net.send({ image: vid }); } catch (e) { console.warn(e); } await new Promise(r => setTimeout(r, Math.max(4, poseGap - (performance.now() - t0)))); }
}
const BONES = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16]], LEGS = [[23, 25], [25, 27], [24, 26], [26, 28]];
function draw(c, lm, w, h) {
  const line = (a, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; for (const [i, j] of a) { c.beginPath(); c.moveTo(lm[i].x * w, lm[i].y * h); c.lineTo(lm[j].x * w, lm[j].y * h); c.stroke(); } };
  line(BONES, '#ffffffcc', w * .012); line(LEGS, meter.legs ? '#ffd21f' : '#ff4d2e', w * .026); c.fillStyle = '#ff4d2e'; for (const i of [25, 26, 27, 28]) { c.beginPath(); c.arc(lm[i].x * w, lm[i].y * h, w * .02, 0, 7); c.fill(); }
}
function seen(r) {
  if (!P.on) return; const now = performance.now(), lm = r.poseLandmarks, w = vid.videoWidth || 480, h = vid.videoHeight || 640;
  const foot = lm ? meter.pose(lm, now, h / w) : (meter.legs = false, meter.f = null, null); if (meter.legs) P.legsAt = now;
  P.hint = !lm ? '몸이 안 보여요. 카메라 앞으로 와 주세요' : lm[25].y > .98 || lm[26].y > .98 ? '무릎이 안 보여요. 폰을 뒤로 옮겨 주세요' : '다리가 잘 안 보여요';
  if (R.mode === 'ready') {
    const c = sk.canvas; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } sk.clearRect(0, 0, w, h); if (lm) draw(sk, lm, w, h); $('stage').classList.toggle('ok', meter.legs);
    meter.legs ? say('스텝퍼를 밟아 보세요', '여섯 걸음이면 출발해요. 안 세지면 민감도를 높여 주세요.') : say(P.hint, '폰을 1.5~2m 앞에 세워 머리부터 발까지 나오게 해 주세요.');
  } else { const c = pc.canvas, cw = 200, ch = Math.round(200 * h / w); if (c.height !== ch || c.width !== cw) { c.width = cw; c.height = ch; } pc.drawImage(vid, 0, 0, cw, ch); if (lm) draw(pc, lm, cw, ch); }
  if (lm && [15, 16].some(i => (lm[i].visibility ?? 1) > .4 && lm[i].y < lm[0].y - .02)) { jumpUp(now - (P.handAt || 0) > 250); P.handAt = now; }   // 손을 새로 들 때마다 한 번 뜁니다.
  if (lm && R.mode === 'run') { const c = clap.pose(lm, now, h / w); if (c === 1 && R.have) { tone(1200, .06, .1); $('item').classList.add('one'); setTimeout(() => $('item').classList.remove('one'), 1300); } if (c === 2) useStar(); }
  if (foot) onStep(foot, now);
}

/* ---------- 카메라 없이: 왼발, 오른발 번갈아 누르기 ---------- */
let nextPad = 'L'; const pad = () => { $('pl').classList.toggle('next', nextPad === 'L'); $('pr').classList.toggle('next', nextPad === 'R'); };
function tap(f) { if (R.mode !== 'run' || P.on || f !== nextPad) return; nextPad = f === 'L' ? 'R' : 'L'; pad(); const t = performance.now(); if (t - meter.last < 130) return; onStep(meter.step(f, t), t); }
$('item').onclick = useStar; $('jump').onpointerdown = () => jumpUp(); $('pl').onpointerdown = () => tap('L'); $('pr').onpointerdown = () => tap('R');
addEventListener('keydown', e => { if (e.repeat) return; if (e.key === 'ArrowUp') { e.preventDefault(); jumpUp(); } if (e.key === ' ' && R.mode === 'run') { e.preventDefault(); useStar(); } if (e.key === 'ArrowLeft') tap('L'); if (e.key === 'ArrowRight') tap('R'); });

/* ---------- 버튼 ---------- */
$('goCam').onclick = () => { audio(); startCam(); }; $('goTap').onclick = () => { audio(); stopCam(); startCount(); };
$('back').onclick = $('quit').onclick = $('home').onclick = () => { show('menu'); setup(); }; $('again').onclick = () => { audio(); R.cam ? startCam() : startCount(); };
$('goHelp').onclick = () => { $('menu').hidden = true; $('help').hidden = false; $('help').scrollTop = 0; }; $('helpBack').onclick = () => show('menu');
const open = (id, f) => () => { $('menu').hidden = true; $(id).hidden = false; $(id).scrollTop = 0; f(); };
$('goTrip').onclick = open('trip', drawTrip); $('goDuel').onclick = open('duel', () => { $('duelMsg').textContent = ''; $('duelLink').hidden = true; $('nick').value = store.get('nick' + suf(), people.who === ME ? '' : people.who); drawDuel(); });
$('tripBack').onclick = $('duelBack').onclick = () => show('menu'); $('send').onclick = sendDuel;
$('add').onclick = () => { const n = clean($('newWho').value); if (!n) return; if (!people.list.includes(n)) people.list.push(n); $('newWho').value = ''; setWho(n); $('nick').value = n; };
$('goRec').onclick = () => { $('menu').hidden = true; $('recs').hidden = false; drawRecs(); }; $('recBack').onclick = () => show('menu');
$('flip').onclick = () => { P.face = P.face === 'user' ? 'environment' : 'user'; startCam(); };
const SN = { low: '낮음', mid: '보통', high: '높음' }; const sens = () => { $('sens').textContent = '민감도 ' + SN[opt.sens]; meter.minAmp = SENS[opt.sens]; };
$('sens').onclick = () => { const k = Object.keys(SN); opt.sens = k[(k.indexOf(opt.sens) + 1) % 3]; store.set('opt', opt); sens(); }; sens();
document.addEventListener('visibilitychange', () => { if (!document.hidden && (R.mode === 'run' || R.mode === 'count')) lockScreen(); });

/* ---------- 시작 ---------- */
await Promise.race([Promise.all(['가', '1'].map(t => document.fonts.load('40px "Black Han Sans"', t))).catch(() => { }), new Promise(r => setTimeout(r, 2500))]);
world = new World(scene); crowd = new Crowd(scene); events = new Events(scene, world); fx = new ComboFx(scene); friends = new Friends(scene); haz = new Hazards(scene, world); obs = new Obstacles(scene, world); boss = new Boss(scene); setup();
seg('animal', ANIMALS.map(a => a.kind), 'animal', setup); seg('course', COURSES.map(c => c[0]), 'course', setup); seg('dist', DISTS.map(d => d[0]), 'dist', setup); seg('level', LEVELS.map(l => l[0]), 'level');
records.sort(); records.connect().then(drawRecs); show('menu'); drawWho(); invite(); $('goCam').disabled = $('goTap').disabled = false; $('goCam').textContent = '스텝퍼로 달리기';
if (location.hash === '#test') window.__t = { R, P, world, events, combo, fx, friends, haz, obs, jumpUp, clap, useStar, boss, ghosts: () => ghosts, big, meter, tick, onStep, startCount, racers: () => racers, render: () => renderer.render(scene, cam), step(n, dt, spm) { let a = performance.now(), i = 0; for (; n--;) { a += dt * 1000; if (spm && a - meter.last > 60000 / spm) onStep(meter.step(i++ % 2 ? 'R' : 'L', a), a); tick(dt, a); } this.render(); } };
else { requestAnimationFrame(loop); let z = 0; const w = () => { world.warm(z++); if (z < 4) setTimeout(w, 300); }; setTimeout(w, 600); }
