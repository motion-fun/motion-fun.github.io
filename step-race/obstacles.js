// 장애물: 길 전체를 막는 낮은 장애물. 코스마다 모양이 다릅니다.
import * as THREE from './lib/three.module.min.js';
import { Builder, G } from './world.js';

function model(zone) {
  const b = new Builder(), sh = z => b.add(G.box, '#6b4a2c', 0, .016, z, 9.7, .012, .9);
  if (zone === 0) {   // 들판: 꽃 달린 통나무 허들
    sh(.1); b.add(G.cyl, '#9a6236', 0, .56, 0, .24, 9.5, .24, 0, 0, Math.PI / 2); for (const x of [-4.6, -1.55, 1.55, 4.6]) { b.add(G.box, '#7a4a28', x, .3, .3, .16, .95, .16, .75); b.add(G.box, '#7a4a28', x, .3, -.3, .16, .95, .16, -.75); }
    for (const x of [-4.77, 4.77]) b.add(G.cyl, '#f0cf9a', x, .56, 0, .2, .03, .2, 0, 0, Math.PI / 2); for (let i = 0; i < 9; i++) { const x = -4 + i, c = ['#ff5a7a', '#ffd21f', '#ffffff'][i % 3]; b.add(G.rock, '#3c9a35', x, .8, .08, .2, .07, .14); b.add(G.rock, c, x, .88, .1, .15, .1, .15); }
  } else if (zone === 1) {   // 도심: 공사 가림대와 고깔
    sh(.1); for (let k = 0; k < 3; k++) { const x0 = -3.2 + k * 3.2; for (let i = 0; i < 6; i++) b.add(G.box, i % 2 ? '#ffffff' : '#ff6a1f', x0 - 1.12 + i * .45, .62, 0, .45, .34, .1); for (const q of [-1.2, 1.2]) { b.add(G.box, '#4a5560', x0 + q, .4, 0, .09, .8, .09); b.add(G.box, '#4a5560', x0 + q, .05, 0, .12, .1, .8); b.add(G.ball, '#ffd21f', x0 + q, .92, 0, .11); } }
    for (const x of [-4.75, -1.6, 1.6, 4.75]) { b.add(G.box, '#ff6a1f', x, .05, .5, .5, .08, .5); b.add(G.cone, '#ff6a1f', x, .4, .5, .2, .7, .2); b.add(G.trunk, '#ffffff', x, .42, .5, .13, .14, .13); }
  } else if (zone === 2) {   // 산: 쓰러진 나무와 바위
    sh(.1); b.add(G.cyl, '#6e4a30', 0, .42, 0, .34, 9.4, .34, 0, 0, Math.PI / 2); for (const x of [-4.72, 4.72]) b.add(G.cyl, '#e0b982', x, .42, 0, .28, .04, .28, 0, 0, Math.PI / 2);
    for (let i = 0; i < 8; i++) b.add(G.leaf, i % 2 ? '#4f9a45' : '#6fb653', -4 + i * 1.15, .73, .05, .32, .1, .22); for (const [x, s] of [[-3.5, .42], [-.6, .34], [2.4, .46], [4.2, .32]]) b.add(G.rock, '#9aa3ad', x, s * .5, .5, s, s * .8, s * .8, .3, x); b.add(G.trunk, '#6e4a30', 1.2, .85, 0, .09, .6, .09, 0, 0, -.5);
  } else {   // 바다: 모래성과 비치볼
    sh(.1); b.add(G.box, '#f3cd86', 0, .2, 0, 9.4, .4, .75); for (let i = 0; i < 7; i++) { const x = -4.2 + i * 1.4; b.add(G.trunk, '#eec077', x, .55, 0, .36, .5, .36); for (const [q, w] of [[.2, 0], [-.2, 0], [0, .2], [0, -.2]]) b.add(G.box, '#f7d997', x + q, .85, w, .13, .14, .13); if (i % 2) { b.add(G.box, '#ffffff', x, 1.1, 0, .03, .5, .03); b.add(G.box, ['#ff4d2e', '#1d9bf0', '#17a673'][i >> 1], x + .15, 1.26, 0, .28, .17, .02); } }
    for (const x of [-3.4, .7, 3.5]) { b.add(G.ball, '#ffffff', x, .3, .62, .29); b.add(G.ball, '#ff4d2e', x, .3, .62, .12, .295, .295); b.add(G.ball, '#1d9bf0', x, .3, .62, .295, .12, .295); }
  }
  return b.build();
}
export class Obstacles {
  constructor(scene, world) { this.world = world; this.pool = [0, 1, 2, 3].map(z => { const g = model(z); return [0, 1, 2].map(() => { const m = new THREE.Mesh(g, world.mat); m.frustumCulled = false; m.visible = false; scene.add(m); return m; }); }); this.at = []; }
  // at: 위치(m), u: 1m의 화면 칸 수
  course(at, u) { this.at = at; this.u = u; this.zone = at.map(d => this.world.zoneAt(d * u)); }
  update(d, on) { this.pool.flat().forEach(m => m.visible = false); if (on) this.at.forEach((o, i) => { const z = (d - o) * this.u; if (z < 12 && z > -150) { const m = this.pool[this.zone[i]][i % 3]; m.visible = true; m.position.set(0, 0, z); } }); }
}
