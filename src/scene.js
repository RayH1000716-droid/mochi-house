import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FURNITURE } from './furniture.js';
import * as G from './game.js';
import * as A from './aqua.js';

const H = 3.6, V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });

// 一件家具合成一個模型，iPad 才不會喘
function bake(group) {
  group.updateMatrixWorld(true); const gs = [];
  group.traverse(m => { if (!m.isMesh) return;
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld), n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) m.material.color.toArray(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); gs.push(g); });
  return mergeGeometries(gs);
}
const geoCache = {};
const itemGeo = name => geoCache[name] || (geoCache[name] = bake(A.TANK_BASE[name] ? A.TANK_BASE[name]() : FURNITURE[name](THREE)));
const LAMP = { 星星檯燈: .92, 月亮吊燈: -.72 };
export function makeItem(name) {
  const m = new THREE.Mesh(itemGeo(name), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }));
  m.castShadow = m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); g.userData.mesh = m; const L = G.ITEM[name].layer; if (L === 'floor') g.add(blob(G.ITEM[name].w * 1.35));
  if (LAMP[name]) { m.castShadow = false; m.material.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1., .66, .27) * step(.85, vColor.r) * .62;'); }; m.material.customProgramCacheKey = () => 'lamp'; // 燈泡自己會發光，底座不會
    const b = new THREE.Mesh(new THREE.SphereGeometry(.34, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: .32, depthWrite: false })); b.position.y = LAMP[name]; g.add(b); }
  if (G.ITEM[name].tank) A.dressTank(g, name, R.night && mode === 'room');
  return g;
}

// 腳下的軟影子，沒有直射光也不會飄起來
let blobTex; function blob(s) { blobTex ||= canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(80,40,25,.85)'); g.addColorStop(.55, 'rgba(80,40,25,.4)'); g.addColorStop(1, 'rgba(80,40,25,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: .62, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .012; m.raycast = () => {}; return m; }
// 麻糬寵物
const PC = { cat: { body: 0xf4c58c, soft: 0xfff1dc, ear: 0xe39a5b }, dog: { body: 0xfff0dc, soft: 0xffffff, ear: 0xb9794a }, rabbit: { body: 0xfbeef0, soft: 0xffffff, ear: 0xf3b6c0 }, mouse: { body: 0xc3bcc9, soft: 0xf6f0f4, ear: 0xf0a9ae } };
export function makePet(kind) {
  const c = PC[kind], root = new THREE.Group(), squash = new THREE.Group(); root.add(squash); const bl = blob(1.15); root.add(bl);
  const mats = []; const mt = (col, o) => { const m = std(col, { roughness: .7, ...o }); m.userData.base = new THREE.Color(col); mats.push(m); return m; };
  const part = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1, par = squash) => { const p = new THREE.Mesh(geo, m); p.position.set(x, y, z); p.scale.set(sx, sy, sz); p.castShadow = true; par.add(p); return p; };
  const ball = new THREE.SphereGeometry(1, 24, 18), mBody = mt(c.body), mEar = mt(c.ear), mSoft = mt(c.soft), dark = std(0x43302f, { roughness: .35 }), pink = mt(0xf29a94);
  const bg = new THREE.SphereGeometry(.5, 32, 22), p = bg.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y < 0 ? y * .62 + .31 : y * .86 + .31); }
  bg.computeVertexNormals(); part(bg, mBody, 0, 0, 0).receiveShadow = true;
  const ears = [], earG = [];
  for (const s of [-1, 1]) { const e = new THREE.Group(); squash.add(e); ears.push(e); e.userData.s = s;
    if (kind === 'cat') { e.position.set(.25 * s, .64, 0); e.rotation.z = -.32 * s; part(new THREE.ConeGeometry(.15, .27, 14), mBody, 0, .08, 0, 1, 1, .7, e); part(new THREE.ConeGeometry(.09, .18, 12), mEar, 0, .07, .05, 1, 1, .6, e); }
    if (kind === 'dog') { e.position.set(.36 * s, .62, 0); e.rotation.z = .42 * s; part(ball, mEar, .05 * s, -.14, 0, .1, .22, .15, e); }
    if (kind === 'rabbit') { e.position.set(.16 * s, .68, -.02); e.rotation.z = -.14 * s; part(ball, mBody, 0, .24, 0, .09, .3, .07, e); part(ball, mEar, 0, .24, .045, .05, .22, .04, e); }
    if (kind === 'mouse') { e.position.set(.27 * s, .64, -.02); e.rotation.z = -.3 * s; part(ball, mBody, .03 * s, .16, 0, .215, .215, .06, e); part(ball, mEar, .03 * s, .16, .04, .155, .155, .035, e); }
    e.userData.rz = e.rotation.z; }
  if (kind === 'cat') for (const x of [-.09, 0, .09]) part(ball, mEar, x, .715 - Math.abs(x) * .25, .16, .022, .02, .09);
  if (kind === 'dog') part(ball, mEar, .17, .47, .36, .14, .15, .09);
  part(ball, mSoft, 0, .31, .445, .1, .07, .05);
  part(ball, kind === 'mouse' ? pink : dark, 0, kind === 'mouse' ? .35 : .345, .49, ...(kind === 'mouse' ? [.042, .034, .03] : [.032, .024, .02]));
  if (kind === 'mouse') { for (const s of [-1, 1]) { part(new THREE.BoxGeometry(.03, .045, .014), std(0xffffff), .016 * s, .262, .492); for (const r of [-.16, .14]) { const w = part(new THREE.CylinderGeometry(.006, .006, .2, 5), mt(0x8b8391), .235 * s, .335 + r * .22, .47); w.rotation.z = Math.PI / 2 + r * s; w.rotation.y = .5 * s; w.castShadow = false; } } }
  for (const s of [-1, 1]) part(ball, pink, .27 * s, .31, .39, .06, .035, .03);
  const open = new THREE.Group(), shut = new THREE.Group(), flat = new THREE.Group(); squash.add(open, shut, flat);
  const arc = new THREE.TorusGeometry(.045, .012, 6, 12, Math.PI);
  for (const s of [-1, 1]) {
    part(ball, dark, .165 * s, .41, .43, .048, .06, .03, open); part(ball, std(0xffffff), .165 * s + .015, .43, .456, .014, .016, .01, open);
    const a = part(arc, dark, .165 * s, .42, .455, 1, 1, 1, shut); a.rotation.z = Math.PI;
    part(new THREE.BoxGeometry(.11, .018, .02), dark, .165 * s, .41, .455, 1, 1, 1, flat);
  }
  const tail = new THREE.Group(); squash.add(tail); tail.position.set(0, .2, -.44);
  if (kind === 'cat') { const curve = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, .03, -.18), V(.03, .18, -.27), V(.08, .34, -.22)]); part(new THREE.TubeGeometry(curve, 14, .05, 8), mBody, 0, 0, 0, 1, 1, 1, tail); part(ball, mEar, .08, .35, -.22, .062, .062, .062, tail); }
  if (kind === 'dog') { part(ball, mEar, 0, .12, -.05, .06, .16, .06, tail); }
  if (kind === 'mouse') { const curve = new THREE.CatmullRomCurve3([V(0, -.06, .02), V(.06, -.1, -.2), V(.24, -.1, -.34), V(.4, -.02, -.3), V(.46, .12, -.2), V(.4, .22, -.14)]); part(new THREE.TubeGeometry(curve, 24, .026, 8), mEar, 0, 0, 0, 1, 1, 1, tail); part(ball, mEar, .4, .22, -.14, .027, .027, .027, tail); }
  if (kind === 'rabbit') part(ball, mSoft, 0, .02, -.02, .11, .11, .1, tail);
  const extra1 = new THREE.Group(), extra2 = new THREE.Group(); squash.add(extra1, extra2);
  const scarf = part(new THREE.TorusGeometry(.44, .045, 8, 28), mt(kind === 'dog' ? 0x6fa8a0 : kind === 'cat' ? 0xd9614c : kind === 'mouse' ? 0xe9b949 : 0x8d9fd0), 0, .17, 0, 1, 1, 1, extra1); scarf.rotation.x = Math.PI / 2;
  part(ball, mt(0xf3c14b, { metalness: .3, roughness: .4 }), 0, .14, .5, .055, .055, .055, extra1);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; part(ball, mt(0xffffff), Math.cos(a) * .062, .8, .1 + Math.sin(a) * .062, .045, .025, .045, extra2); } part(ball, mt(0xf3c14b), 0, .815, .1, .035, .025, .035, extra2);
  const grey = new THREE.Color(0xa9a29c); let cur = 'happy', st = 0, hop = 0, munch = 0, k = 1;
  let zt = 1, grow = 0; const api = { group: root, kind, grow() { grow = 1; }, zzz(dt) { if (cur !== 'sleep') return false; if ((zt -= dt) > 0) return false; zt = 1.5; return true; }, hop() { hop = 1; }, munch() { munch = 1; },
    set(m, stageN = 0) { cur = m; st = stageN; open.visible = m === 'happy' || m === 'hungry' || m === 'sit' || m === 'eat'; shut.visible = m === 'sleep' || m === 'full'; flat.visible = m === 'weak';
      extra1.visible = st >= 1; extra2.visible = st >= 2; ears.forEach(e => e.scale.setScalar(1 + st * .14)); tail.scale.setScalar(1 + st * .14);
      mats.forEach(x => x.color.copy(x.userData.base).lerp(grey, m === 'weak' ? .62 : 0)); },
    update(t, dt) {
      const sl = cur === 'sleep', wk = cur === 'weak'; const target = wk ? .5 : sl ? .74 : 1; k += (target - k) * Math.min(1, dt * 6);
      let b = Math.sin(t * (sl ? 1.6 : wk ? 1.2 : 2.6)) * (sl ? .035 : wk ? .012 : .022), y = 0;
      if (hop > 0) { hop = Math.max(0, hop - dt * 1.7); const h = 1 - hop; y = Math.abs(Math.sin(h * Math.PI * 2)) * .34 * (1 - h * .5); b += Math.cos(h * Math.PI * 4) * .1 * hop; }
      if (munch > 0) { munch = Math.max(0, munch - dt * .6); b += Math.sin(t * 22) * .05; } else if (cur === 'eat') b += Math.max(0, Math.sin(t * .8)) * Math.sin(t * 16) * .03;
      const sy = k + b; if (grow > 0) grow = Math.max(0, grow - dt * .8); const gs = grow > 0 ? 1 + Math.sin((1 - grow) * Math.PI) * .22 : 1; squash.scale.set((1 + (1 - sy) * .42) * gs, sy * gs, (1 + (1 - sy) * .42) * gs); squash.position.y = y; bl.position.y = .012 - root.position.y; bl.visible = root.position.y < .4; bl.material.opacity = .5 * (1 - Math.min(.7, y + root.position.y));
      squash.rotation.z = cur === 'happy' || cur === 'hungry' ? Math.sin(t * .9) * .045 : 0;
      ears.forEach(e => { const s = e.userData.s; e.rotation.z = e.userData.rz + (wk ? (kind === 'dog' ? .1 : -.9) * s : Math.sin(t * 2.1 + s) * .03 + (kind === 'rabbit' && sl ? -.8 * s : 0)); });
      tail.rotation.y = wk || sl ? 0 : Math.sin(t * (kind === 'dog' ? 13 : 2)) * (kind === 'dog' ? .55 : .3); if (kind === 'dog') tail.rotation.z = -tail.rotation.y;
    } };
  api.set('happy'); return api;
}
const foodModel = i => { const g = new THREE.Group(), b = new THREE.SphereGeometry(1, 16, 12), a = (geo, c, x, y, z, sx, sy, sz, rz = 0) => { const m = new THREE.Mesh(geo, std(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.z = rz; g.add(m); };
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 20), cone = new THREE.ConeGeometry(1, 1, 16), box = new THREE.BoxGeometry(1, 1, 1);
  if (i === 0) { a(b, 0x9dbccb, 0, .3, 0, .36, .18, .1); a(cone, 0x7fa3b5, -.4, .3, 0, .16, .22, .06, -Math.PI / 2); a(b, 0x43302f, .22, .34, .09, .025, .025, .02); }
  if (i === 1) { a(cyl, 0xf3dfc0, 0, .05, 0, .46, .06, .46); a(b, 0xa9694a, -.17, .2, .08, .17, .15, .17); a(b, 0xb87653, .17, .2, .06, .17, .15, .17); a(b, 0xa9694a, 0, .4, .02, .17, .15, .17); }
  if (i === 2) { a(cone, 0xf08a4b, .04, .28, 0, .15, .62, .15, Math.PI / 2 + .3); a(b, 0x7fb07a, -.36, .2, 0, .15, .06, .06, .5); a(b, 0x93c28a, -.36, .12, 0, .15, .05, .06, -.1); }
  if (i === 3) { a(cyl, 0x88b9a9, 0, .16, 0, .38, .3, .38); a(cyl, 0xf7d48a, 0, .315, 0, .33, .02, .33); [[.12, .08, 0xe4654f], [-.13, .05, 0x7fb07a], [0, -.14, 0xf08a4b], [.02, .17, 0x8d9fd0]].forEach(([x, z, c]) => a(b, c, x, .335, z, .07, .035, .07)); }
  if (i === 4) { for (let k = 0; k < 5; k++) { const t = k / 5 * 6.283 + 1.571; a(b, 0xe8b45c, Math.cos(t) * .23, .36 + Math.sin(t) * .23, 0, .15, .15, .08); } a(b, 0xf0c273, 0, .36, .02, .22, .22, .09); a(b, 0xfff3df, .06, .42, .11, .025, .025, .02); a(b, 0xfff3df, -.08, .33, .11, .025, .025, .02); }
  if (i === 5) { const sh = new THREE.Shape(); sh.moveTo(-.42, -.24); sh.lineTo(.42, -.24); sh.lineTo(-.42, .3); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .34, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 3 }), std(0xf6c955)); m.position.set(0, .3, -.17); g.add(m); [[-.24, .36, .1], [-.02, .2, .075], [-.28, .16, .06], [.2, .13, .045]].forEach(([x, y, r]) => a(b, 0xdba033, x, y, .2, r, r, .02)); }
  return g; };

// 壁紙、天空：都用程式畫
function canvasTex(w, h, draw, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; }
const dot = (x, X, Y, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
export const WALLPAPER = {
  'wp-cream': (x, w, h) => { x.fillStyle = '#f7e6cb'; x.fillRect(0, 0, w, h); },
  'wp-stripe': (x, w, h) => { x.fillStyle = '#f4e3cd'; x.fillRect(0, 0, w, h); x.fillStyle = '#c9dbd0'; for (let i = 0; i < 4; i++) x.fillRect(i * w / 4, 0, w / 8, h); },
  'wp-flower': (x, w, h) => { x.fillStyle = '#f8e4da'; x.fillRect(0, 0, w, h); [[.25, .25, '#e58f83'], [.75, .75, '#8fb3a5'], [.75, .22, '#efb95f'], [.25, .72, '#a9a3cf']].forEach(([a, b, c]) => { for (let i = 0; i < 5; i++) { const t = i / 5 * 6.283; dot(x, a * w + Math.cos(t) * 13, b * h + Math.sin(t) * 13, 9, c); } dot(x, a * w, b * h, 7, '#fff6e2'); }); },
  'wp-star': (x, w, h) => { x.fillStyle = '#4b5a86'; x.fillRect(0, 0, w, h); [[.2, .3, 7], [.7, .15, 4], [.5, .6, 5], [.85, .75, 8], [.12, .85, 4], [.4, .1, 3], [.9, .42, 3]].forEach(([a, b, r]) => { x.fillStyle = '#ffe6a3'; x.beginPath(); for (let i = 0; i < 10; i++) { const t = i / 10 * 6.283 - 1.571, q = i % 2 ? r : r * 2.1; x.lineTo(a * w + Math.cos(t) * q, b * h + Math.sin(t) * q); } x.fill(); }); },
};
export const busy = () => !!drag;
export const isNight = () => night();
const night = () => { if (globalThis.MOCHI_NIGHT !== undefined) return globalThis.MOCHI_NIGHT; const h = new Date().getHours(); return h >= 18 || h < 6; };
const sky = n => canvasTex(256, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h);
  if (n) { g.addColorStop(0, '#1d2a55'); g.addColorStop(1, '#4a5590'); } else { g.addColorStop(0, '#8fc9ea'); g.addColorStop(1, '#fbe9cf'); } x.fillStyle = g; x.fillRect(0, 0, w, h);
  if (n) { for (let i = 0; i < 46; i++) dot(x, (i * 97) % 251, (i * 61) % 240, i % 5 ? 1 : 2, '#fff3cf'); dot(x, 170, 70, 18, '#ffeeb8'); dot(x, 178, 64, 16, '#2a3767'); }
  else [[60, 110, 22], [84, 104, 28], [110, 112, 20], [180, 60, 16], [198, 56, 20]].forEach(([a, b, r]) => dot(x, a, b, r, 'rgba(255,255,255,.85)')); });

// 落地窗外的風景：天空加城市，照窗戶比例畫，月亮才不會被拉扁
const view = (dk, ratio) => { const h = 512, w = Math.round(h * ratio); return canvasTex(w, h, x => { const g = x.createLinearGradient(0, 0, 0, h * .8); (dk ? ['#18234c', '#5a639f'] : ['#86c5ea', '#fdebd0']).forEach((c, i) => g.addColorStop(i, c)); x.fillStyle = g; x.fillRect(0, 0, w, h);
  if (dk) { for (let i = 0; i < 90; i++) dot(x, (i * 197.3) % w, (i * 83.7) % (h * .66), i % 6 ? 1.4 : 2.8, '#fff3cf'); dot(x, w * .72, h * .2, 34, '#ffeeb8'); dot(x, w * .72 + 15, h * .2 - 11, 30, '#222f62'); }
  else for (const [a, b, k] of [[.2, .24, 1], [.56, .14, .7], [.82, .34, 1.15]]) for (const [dx, dy, q] of [[-46, 6, 26], [-14, -8, 36], [24, 0, 30], [54, 10, 20]]) dot(x, a * w + dx * k, b * h + dy * k, q * k, 'rgba(255,255,255,.92)');
  // 城市：遠山、遠中近三排大樓，晚上窗戶會亮
  x.fillStyle = dk ? '#3f4983' : '#bcdadb'; x.beginPath(); x.moveTo(0, h); for (let q = 0; q <= w; q += 8) x.lineTo(q, h * .6 + Math.sin(q / 130) * 24 + Math.sin(q / 51) * 7); x.lineTo(w, h); x.fill();
  if (dk) { const c = x.createLinearGradient(0, h * .45, 0, h); c.addColorStop(0, 'rgba(255,170,110,0)'); c.addColorStop(1, 'rgba(255,170,110,.55)'); x.fillStyle = c; x.fillRect(0, h * .45, w, h * .55); }
  let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const ROWS = dk ? [['#4d5590'], ['#3a4176', '#414880'], ['#262c56', '#2d3361', '#30305e']] : [['#b4d0de', '#c3d8e0'], ['#a9bfd6', '#e6c9b8', '#c9d3dc'], ['#f0d3bd', '#8fb0cc', '#f7e7d3', '#e3a992']];
  ROWS.forEach((cs, L) => { const u = [34, 50, 68][L], top = [.42, .5, .62][L], sp = [.2, .22, .2][L]; for (let q = -u * rnd(); q < w;) { const bw = u * (.75 + rnd() * .7), y = h * (top + rnd() * sp), c = cs[rnd() * cs.length | 0], t = rnd(); x.fillStyle = c; x.fillRect(q, y, bw, h - y);
    if (t < .25) x.fillRect(q + bw * .2, y - 14, bw * .6, 15); else if (t < .4) { x.fillRect(q + bw / 2 - 1.5, y - 34, 3, 35); if (dk) dot(x, q + bw / 2, y - 34, 3.2, '#ff8a7a'); } else if (t < .55) { x.beginPath(); x.moveTo(q, y + 1); x.lineTo(q + bw / 2, y - 20); x.lineTo(q + bw, y + 1); x.fill(); }
    x.fillStyle = dk ? 'rgba(10,14,40,.22)' : 'rgba(80,60,90,.09)'; x.fillRect(q + bw * .72, y, bw * .28, h - y);
    const g = [9, 12, 15][L], ww = g * .48, n = Math.max(2, Math.floor((bw - 8) / g)), pad = (bw - n * g + g - ww) / 2; for (let a = 0; a < n; a++) for (let b = y + 10; b < h; b += g * 1.25) { const on = rnd(); x.fillStyle = dk ? on < .42 ? ['#ffd68a', '#ffc169', '#fff0c4', '#bfe0ff'][on * 9.5 | 0] : 'rgba(150,165,225,.13)' : on < .3 ? 'rgba(255,255,255,.75)' : 'rgba(90,130,170,.35)'; x.fillRect(q + pad + a * g, b, ww, g * .66); }
    q += bw + (rnd() < .3 ? 5 : 0); } }); }); };
let renderer, cam, cv, room, stageS, mode = 'home', hooks = {}, homePet = null, need = true, W = 1, HH = 1;
const orbit = { yaw: .78, pitch: .62, zoom: 1, tz: 1 };
const R = { root: null, items: new Map(), pets: [], walls: {}, sel: null, lights: [], n: 6 };
const ray = new THREE.Raycaster(), floorPlane = new THREE.Plane(V(0, 1, 0), 0);

export function init(canvas, h) {
  cv = canvas; hooks = h;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  cam = new THREE.PerspectiveCamera(32, 1, .5, 400);
  // 首頁小舞台
  stageS = new THREE.Scene(); stageS.add(new THREE.HemisphereLight(0xfffaf2, 0xecc3a8, 2.2));
  const k = new THREE.DirectionalLight(0xffe2b8, 2.6); k.position.set(-3, 5, 4); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 }); k.shadow.radius = 4; k.shadow.bias = -.001; stageS.add(k);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.12, .2, 48), std(0xf8d9c4)); ped.position.y = -.1; ped.receiveShadow = true; stageS.add(ped);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.36, .12, 48), std(0xe9a98b)); rim.position.y = -.25; rim.receiveShadow = true; stageS.add(rim);
  buildRoom(); bind(); addEventListener('resize', resize); new ResizeObserver(resize).observe(cv); resize();
  let last = 0; const loop = now => { requestAnimationFrame(loop); if (mode === 'off' || document.hidden) return; const dt = (now - last) / 1000; if (dt < (drag || touches.size ? .012 : .03)) return; last = now; frame(now / 1000, Math.min(dt, .1)); }; requestAnimationFrame(loop);
}
export function resize() { W = cv.clientWidth || 1; HH = cv.clientHeight || 1; renderer.setSize(W, HH, false); cam.aspect = W / HH; shift(); }
// 下面有抽屜和按鈕，畫面往上讓
let area = null; // 商城櫥窗佔畫面的哪一塊
function shift() { if (area) cam.setViewOffset(W, HH, W / 2 - (area.x + area.w / 2), HH / 2 - (area.y + area.h / 2), W, HH); else cam.setViewOffset(W, HH, 0, Math.min(HH * .15, 130), W, HH); }
const fit = (rad) => { const h = Math.tan(cam.fov * Math.PI / 360); return rad / (h * Math.min(area.h, area.w) / HH); };
export function setArea(a) { area = a; if (cam) resize(); }

// ── 小特效：愛心、星星、Zzz、灰塵
const FX = []; const FXT = {}; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function fxTex(k) { return FXT[k] ||= canvasTex(64, 64, x => { x.translate(32, 32); if (k === 'heart') { x.fillStyle = '#ee7f78'; x.beginPath(); x.moveTo(0, 20); x.bezierCurveTo(-34, -4, -16, -28, 0, -10); x.bezierCurveTo(16, -28, 34, -4, 0, 20); x.fill(); } if (k === 'star') { x.fillStyle = '#f7c548'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.571, r = i % 2 ? 11 : 25; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); } if (k === 'z') { x.fillStyle = '#7f86b5'; x.font = '800 44px ui-rounded,system-ui'; x.textAlign = 'center'; x.fillText('z', 0, 14); } if (k === 'crumb') { x.fillStyle = '#c9763a'; x.beginPath(); x.arc(0, 0, 20, 0, 7); x.fill(); } if (k === 'puff') { const g = x.createRadialGradient(0, 0, 2, 0, 0, 28); g.addColorStop(0, 'rgba(255,248,236,.9)'); g.addColorStop(1, 'rgba(255,248,236,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); } }); }
function fx(scene, k, p, n = 1, o = {}) { if (calm && k !== 'z') return; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random(), s = o.s || .16; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: fxTex(k), transparent: true, depthWrite: false, toneMapped: false })); m.raycast = () => {}; m.position.copy(p); m.scale.setScalar(.001); scene.add(m); const v = k === 'puff' ? V(Math.cos(a) * .9, .25, Math.sin(a) * .9) : k === 'z' ? V(.12, .3, 0) : k === 'crumb' ? V(0, -.28, 0) : V(Math.cos(a) * (.35 + Math.random() * .4), .9 + Math.random() * .6, Math.sin(a) * .3); FX.push({ m, v, t: 0, d: o.d || (k === 'z' ? 2.2 : k === 'puff' ? .5 : 1.1), s: s * (.8 + Math.random() * .5), g: k === 'heart' || k === 'star' ? -1.1 : 0, scene }); } }
function fxStep(dt) { for (let i = FX.length; i--;) { const f = FX[i]; f.t += dt; const q = f.t / f.d; if (q >= 1) { f.scene.remove(f.m); f.m.material.dispose(); FX.splice(i, 1); continue; } f.v.y += f.g * dt; f.m.position.addScaledVector(f.v, dt); f.m.scale.setScalar(f.s * Math.min(1, q * 6)); f.m.material.opacity = q > .6 ? (1 - q) / .4 : 1; } }
const back = q => { const c = 1.9; q -= 1; return 1 + (c + 1) * q * q * q + c * q * q; };
export function setMode(m) { if (R.toy) endToy(); mode = m; select(null); if (m === 'home') refreshHome(); if (m !== 'off') area = null; if (m === 'room') { buildRoom(); intro = 1; R.pets.forEach((p, i) => { if (!p.data.on) setTimeout(() => p.hop(), 500 + i * 160); }); } if (m !== 'off') resize(); }
let intro = 0, show = null, showT = 0, falling = null;
// 商城櫥窗：家具、寵物、飼料放在轉盤上；裝潢直接套進自己的房間試看
export function showcase(kind, id) { if (homePet) { stageS.remove(homePet.group); homePet = null; } if (show) { stageS.remove(show.o); show = null; }
  if (kind === 'deco' || kind === 'expand') { buildRoom(kind === 'expand' ? { size: G.S.size + 1 } : { [id.startsWith('wp-') ? 'wall' : id.startsWith('aq-') ? 'aqua' : 'window']: id }); mode = 'peek'; showT = 0; return; }
  if (kind === 'fish') { const f = A.makeFish(id), o = new THREE.Group(); f.root.scale.setScalar(4.4); f.root.position.y = .72; f.root.rotation.y = -.5; o.add(f.root, blob(1.1)); show = { o, fish: f, h: .7 }; f.root.traverse(m => { m.castShadow = m.isMesh; }); stageS.add(o); mode = 'show'; showT = 0; return; }
  const pet = kind === 'pet' ? makePet(id) : null, inner = pet ? pet.group : kind === 'fishfood' ? A.foodCan() : kind === 'food' ? foodModel(G.FOODS.findIndex(f => f.name === id)) : makeItem(id); const o = new THREE.Group(); o.add(inner);
  inner.traverse(m => { if (m.isMesh && m.geometry.type !== 'PlaneGeometry') m.castShadow = true; });
  if (!pet) { inner.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(kind !== 'item' || G.ITEM[id].tank ? inner : inner.userData.mesh), s = b.getSize(V(0, 0, 0)), k = 1.35 / Math.max(s.x, s.y * .95, s.z); inner.scale.setScalar(k); inner.position.y = -b.min.y * k + .01; if (inner.children[1] && LAMP[id] === undefined && !(kind === 'item' && G.ITEM[id].tank)) inner.children.slice(1).forEach(c => { if (kind === 'item') c.visible = false; }); }
  else inner.scale.setScalar(1.15);
  show = { o, pet, h: pet ? .55 : .65 }; stageS.add(o); mode = 'show'; showT = 0; }
export function showBuy() { if (show) { fx(stageS, 'star', V(0, .9, .3), 10, { s: .2 }); show.pet?.hop(); showT = Math.min(showT, .0); } else if (mode === 'peek') fx(room, 'star', V(0, 2, 0), 16, { s: .4 }); }

export function refreshHome() {
  if (show) { stageS.remove(show.o); show = null; } if (falling) { stageS.remove(falling.o); falling = null; } if (homePet) stageS.remove(homePet.group); homePet = null; const p = G.S.pets[G.S.active]; if (!p) return;
  homePet = makePet(p.kind); homePet.set(G.mood(p), G.stage(p)); stageS.add(homePet.group);
}
export function petReact(kind) { if (!homePet) return; const p = G.S.pets[G.S.active]; homePet.set(kind === 'munch' ? 'happy' : G.mood(p), G.stage(p)); if (kind === 'munch') { homePet.munch(); return; } homePet.hop(); fx(stageS, 'heart', V(0, .95, .3), 5); }
// 飼料從上面掉到寵物面前，吃掉後冒愛心
export function dropFood(name, r) { if (!homePet) return; if (falling) stageS.remove(falling.o); const o = foodModel(G.FOODS.findIndex(f => f.name === name)); o.scale.setScalar(.42); o.position.set(0, 1.9, .72); o.traverse(m => { m.castShadow = true; }); stageS.add(o); falling = { o, t: 0, r, pet: homePet, bit: false }; }
function fallStep(dt) { const f = falling; if (!f) return; f.t += dt; const q = Math.min(1, f.t / .45); if (f.t < .45) f.o.position.y = 1.9 * (1 - q * q); else { const b = f.t - .45; f.o.position.y = b < .22 ? Math.sin(b / .22 * Math.PI) * .1 : 0; } if (f.t > .7 && !f.bit) { f.bit = true; f.pet.munch(); } if (f.t > .7) f.o.scale.setScalar(Math.max(.001, .42 * (1 - (f.t - .7) / .8)));
  if (f.t > 1.5) { stageS.remove(f.o); falling = null; if (homePet === f.pet) { const p = G.S.pets[G.S.active]; homePet.set(G.mood(p), G.stage(p)); homePet.hop(); fx(stageS, 'heart', V(0, .95, .3), 7); if (f.r.evolved || f.r.recovered) { homePet.grow(); fx(stageS, 'star', V(0, .7, .4), 16, { s: .2 }); } } } }

// ── 房間
const NORM = { W: V(1, 0, 0), E: V(-1, 0, 0), N: V(0, 0, 1), S: V(0, 0, -1) }, ROT = { W: Math.PI / 2, E: -Math.PI / 2, N: 0, S: Math.PI };
const wallPos = (w, a, y) => { const h = R.n / 2; return w === 'W' ? V(-h, y, a) : w === 'E' ? V(h, y, a) : w === 'N' ? V(a, y, -h) : V(a, y, h); };
const GE = .07, G0 = .07, G1 = H - .1; // 落地窗是一整面牆：左右、上下只留窗框
function windowPath(tall, n) { const p = new THREE.Path(); if (tall) { const a = n / 2 - GE; p.moveTo(-a, G0); p.lineTo(a, G0); p.lineTo(a, G1); p.lineTo(-a, G1); p.closePath(); } else p.absarc(0, 1.95, .85, 0, Math.PI * 2); return p; }
const SUN = V(-9, 6.6, 1.9);
// 牆角和地板邊緣的柔和陰影，房間才有深度
const shade = (geo, map, opacity) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false, toneMapped: false })); m.raycast = () => {}; m.renderOrder = 1; return m; };
const edge = (x, w, h, sides) => sides.forEach(([x0, y0, x1, y1, a]) => { const g = x.createLinearGradient(x0 * w, y0 * h, x1 * w, y1 * h); g.addColorStop(0, `rgba(74,34,40,${a})`); g.addColorStop(.35, `rgba(74,34,40,${a * .35})`); g.addColorStop(1, 'rgba(74,34,40,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
const edgeTex = () => canvasTex(128, 128, (x, w, h) => edge(x, w, h, [[0, 0, .24, 0, .8], [1, 0, .76, 0, .8], [0, 0, 0, .24, .8], [0, 1, 0, .76, .8]]));
const wallTex = () => canvasTex(128, 128, (x, w, h) => edge(x, w, h, [[0, 0, .2, 0, .75], [1, 0, .8, 0, .75], [0, 1, 0, .62, .8]]));
// 從窗戶斜斜灑進來的光束
function shafts(tall, n, dark) { const o = tall ? [[-n / 2 + GE, G0], [n / 2 - GE, G0], [n / 2 - GE, G1], [-n / 2 + GE, G1]] : Array.from({ length: 28 }, (_, i) => [Math.cos(i / 28 * 6.2832) * .85, 1.95 + Math.sin(i / 28 * 6.2832) * .85]);
  const d = SUN.clone().normalize().negate(), P = [], C = [], c = new THREE.Color(dark ? 0x7f9cff : 0xffd896), top = tall ? G1 : 2.8;
  const v = ([a, y], k) => { const q = wallPos('W', -a, y).addScaledVector(d, k * y / -d.y), f = k ? 0 : 1; P.push(q.x, Math.max(.02, q.y), q.z); C.push(c.r, c.g, c.b, f * (.35 + .65 * y / top)); };
  for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; v(a, 0); v(b, 0); v(b, 1); v(a, 0); v(b, 1); v(a, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: dark ? .07 : .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.raycast = () => {}; m.renderOrder = 3; room.add(m); R.shaft = m; }
export function buildRoom(over = {}) {
  R.lights.forEach(l => l.dispose()); R.sun?.dispose();
  for (let i = FX.length; i--;) if (FX[i].scene === room) { FX[i].m.material.dispose(); FX.splice(i, 1); }
  if (R.root) R.root.traverse(o => { if (o.isMesh) { if (!Object.values(geoCache).includes(o.geometry)) o.geometry.dispose(); [].concat(o.material).forEach(m => { if (m.map !== blobTex && !Object.values(FXT).includes(m.map)) m.map?.dispose(); m.dispose(); }); } });
  room = new THREE.Scene(); R.root = room; R.items.clear(); R.pets = []; R.walls = {}; R.lights = []; R.sel = null; R.sea = null; R.blue = []; R.toy = null;
  const S = { ...G.S, ...over }, n = R.n = G.SIZES[S.size].n, dark = R.night = night(), tall = S.window === 'win-tall';
  A.U.h.value = n / 2;
  room.add(R.hemi = new THREE.HemisphereLight(dark ? 0x9aa6ea : 0xfff6ea, dark ? 0x6a5080 : 0xf6cba8, (dark ? 1.5 : 1.6) + (tall && !dark ? .1 : 0)));
  const fill = new THREE.DirectionalLight(dark ? 0xffc48a : 0xffe8cc, dark ? .22 : .55); fill.position.set(5, 6, 6); room.add(fill);
  const sun = new THREE.DirectionalLight(dark ? 0x8fb0ff : 0xffd08c, dark ? 2.6 : 5); sun.position.copy(SUN); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const r = n * .78 + 1; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 30 }); sun.shadow.radius = 3.5; sun.shadow.bias = -.0008; sun.shadow.normalBias = .03; room.add(sun); R.sun = sun;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(n, n), std(0xffffff, { map: canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 4; i++) { x.fillStyle = ['#d9a878', '#d3a070', '#deb083', '#d6a474'][i]; x.fillRect(0, i * h / 4, w, h / 4); x.fillStyle = 'rgba(120,70,40,.28)'; x.fillRect(0, i * h / 4, w, 2); x.fillRect((i * 97 + 40) % w, i * h / 4, 2, h / 4); } }, n / 2, n / 2) }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; room.add(floor); const fa = shade(new THREE.PlaneGeometry(n, n), edgeTex(), dark ? .5 : .46); fa.rotation.x = -Math.PI / 2; fa.position.y = .004; room.add(fa);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(n + .3, .3, n + .3), std(0xb47a52)); slab.position.y = -.16; room.add(slab);
  const wpTex = () => canvasTex(256, 256, WALLPAPER[S.wall], .5, .5);
  for (const w of ['W', 'E', 'N', 'S']) {
    const g = new THREE.Group(), sh = new THREE.Shape([new THREE.Vector2(-n / 2, 0), new THREE.Vector2(n / 2, 0), new THREE.Vector2(n / 2, H), new THREE.Vector2(-n / 2, H)]);
    if (w === 'W') sh.holes.push(windowPath(tall, n)); const sea = w === 'N' && S.aqua === 'aq-wall'; if (sea) sh.holes.push(windowPath(true, n));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 32), std(0xffffff, { map: wpTex() })); m.receiveShadow = true; g.add(m);
    const wt = wallTex(); wt.repeat.set(1 / n, 1 / H); wt.offset.set(.5, 0); const wa = shade(m.geometry, wt, dark ? .5 : .36); wa.position.z = .006; g.add(wa);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(n + .3, .1, .16), std(0xfff6e6)); cap.position.set(0, H, -.07); g.add(cap);
    if (sea) { const t = A.wallTank(n, H, dark); g.add(t); R.sea = t; t.userData.swim.sync(Object.keys(over).length && !G.fishIn('wall').length ? [{ kind: 'gold', xp: 0 }, { kind: 'jelly', xp: 0 }, { kind: 'turtle', xp: 0 }, { kind: 'clown', xp: 0 }] : G.fishIn('wall'), G.tankWeak('wall')); const c = A.caustic(n * .98, 3, dark ? .34 : .13, false); c.rotation.x = -Math.PI / 2; c.position.set(0, .02, -n / 2 + 1.5); room.add(c); }
    if (!(w === 'W' && tall) && !sea) { const base = new THREE.Mesh(new THREE.BoxGeometry(n, .16, .05), std(0xfff6e6)); base.position.set(0, .08, .025); g.add(base); }
    if (w === 'W') { const fm = std(0xfff8ec);
      if (tall) { const a = n / 2 - GE, bar = (bw, bh, x, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, .12), fm); b.position.set(x, y, 0); b.castShadow = true; g.add(b); }; bar(n, .1, 0, G1); bar(n, .1, 0, G0); const c = n / 2; for (let i = 0; i <= c; i++) bar(i % c ? .07 : .12, G1 - G0, -a + 2 * a * i / c, (G0 + G1) / 2); }
      else { const f = new THREE.Mesh(new THREE.TorusGeometry(.87, .08, 10, 40), fm); f.position.y = 1.95; g.add(f); for (const z of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.7, .06, .06), fm); b.position.y = 1.95; b.rotation.z = z; b.castShadow = true; g.add(b); } }
      const s = new THREE.Mesh(new THREE.PlaneGeometry(tall ? n - .1 : 2.1, tall ? H - .1 : 2.1), new THREE.MeshBasicMaterial({ map: tall ? view(dark, n / H) : sky(dark), toneMapped: false })); s.position.set(0, tall ? H / 2 : 1.95, tall ? -.03 : -.12); g.add(s);
      // 看不見的牆，只負責擋光，陽光才會變成窗戶的形狀
      const bs = new THREE.Shape([new THREE.Vector2(-n, -.5), new THREE.Vector2(n, -.5), new THREE.Vector2(n, 14), new THREE.Vector2(-n, 14)]); bs.holes.push(windowPath(tall, n));
      const blk = new THREE.Mesh(new THREE.ShapeGeometry(bs, 32), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); blk.castShadow = true; blk.position.copy(wallPos('W', 0, 0)); blk.position.x -= .05; blk.rotation.y = ROT.W; room.add(blk); shafts(tall, n, dark); if (!dark) { const bn = new THREE.PointLight(0xffc489, tall ? 3 : 2, 6, 1.6); bn.position.set(-n / 2 + 2.4, .7, -.5); room.add(bn); } } // 陽光打到地板再反彈的暖光
    g.position.copy(wallPos(w, 0, 0)); g.rotation.y = ROT[w]; room.add(g); R.walls[w] = { g, m };
  }
  if (!Object.keys(over).length) { let mv = 0; for (const it of S.items) if (it.placed && onGlass(it, it)) { const q = spots(it).find(q => !blocked(it, q)); if (q) Object.assign(it, q); else it.placed = false; mv++; } if (mv) G.save(); } // 換成落地窗時，原本掛那面牆的畫搬到別面牆
  for (const it of S.items) if (it.placed && !onGlass(it, it, S)) addMesh(it);
  S.pets.forEach((p, i) => { const o = makePet(p.kind); o.data = p; o.i = i; o.wander = 2 + i * 1.7; o.tx = null; room.add(o.group); o.group.userData.pet = o; R.pets.push(o); seat(o); });
  R.ring = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 40), new THREE.MeshBasicMaterial({ color: 0xe8743b, transparent: true, opacity: .9, side: THREE.DoubleSide, depthTest: false })); R.ring.visible = false; R.ring.renderOrder = 5; room.add(R.ring);
  lamps();
}
function addMesh(it) { const o = makeItem(it.name); o.userData.item = it; if (LAMP[it.name]) glow(o, LAMP[it.name]); R.items.set(it.uid, o); room.add(o); place(o); if (G.ITEM[it.name].tank) { o.userData.swim.sync(G.fishIn(it.uid), G.tankWeak(it.uid)); const w = G.ITEM[it.name].w, c = A.caustic(w + 2, w + 2, R.night ? .42 : .12); c.rotation.x = -Math.PI / 2; c.position.y = .018; o.add(c); } return o; }
export function syncFish() { for (const [uid, o] of R.items) if (o.userData.swim) o.userData.swim.sync(G.fishIn(uid), G.tankWeak(uid)); R.sea?.userData.swim.sync(G.fishIn('wall'), G.tankWeak('wall')); }
export function feedFx(id, r) { syncFish(); const o = id === 'wall' ? R.sea : R.items.get(+id); if (!o) return; const v = o.userData.vol, p = id === 'wall' ? V(0, 2.6, -R.n / 2 + .15) : o.position.clone().add(V(0, v.b || .75, 0)), wide = id === 'wall' ? R.n * .35 : (v.x || .2); o.userData.swim.party(); for (let i = 0; i < 9; i++) fx(room, 'crumb', p.clone().add(V((Math.random() - .5) * 2 * wide, .25, id === 'wall' ? 0 : (Math.random() - .5) * 2 * (v.z || .2))), 1, { s: .07 }); setTimeout(() => { fx(room, 'heart', p, 6, { s: .24 }); if (r?.recovered) fx(room, 'star', p, 12, { s: .24 }); }, 800); }
// 魚缸的藍光，最多兩個，多的不另外算
function blues() { const at = [...R.items.values()].filter(o => o.userData.swim).sort((a, b) => G.ITEM[b.userData.item.name].tank - G.ITEM[a.userData.item.name].tank).map(o => ({ p: o.position.clone().setY(.75), k: G.ITEM[o.userData.item.name].w > 1 ? 1.5 : .8 })); if (R.sea) at.unshift({ p: V(0, 1.7, -R.n / 2 + .9), k: 3 }); const use = at.slice(0, 2); while (R.blue.length > use.length) room.remove(R.blue.pop()); use.forEach((u, i) => { let l = R.blue[i]; if (!l) { l = new THREE.PointLight(0x5fd3f2, 1, 7, 1.2); room.add(l); R.blue.push(l); } l.position.copy(u.p); l.intensity = u.k * (R.night ? 1.7 : .25); }); }
function place(o) { const it = o.userData.item, d = G.ITEM[it.name];
  if (d.layer === 'wall') { const p = wallPos(it.wall, it.wall === 'W' || it.wall === 'E' ? it.z : it.x, it.y).addScaledVector(NORM[it.wall], .02); o.position.copy(p); o.rotation.y = ROT[it.wall]; }
  else { o.position.set(it.x, d.layer === 'hang' ? H : d.layer === 'rug' ? .005 : 0, it.z); o.rotation.y = -it.rot * Math.PI / 2; } }
// 每盞燈都要亮：光暈每盞各一個；真的光源最多 6 個（iPad 才跑得動），超過的併進最近的那個
const MAXL = 6; let glowTex;
function glow(o, y) { if (!glowTex) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,205,125,1)'); g.addColorStop(.35, 'rgba(255,180,95,.38)'); g.addColorStop(1, 'rgba(255,165,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); glowTex = new THREE.CanvasTexture(c); glowTex.colorSpace = THREE.SRGBColorSpace; }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: R.night ? .3 : .12 })); s.material.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', 'gl_Position = projectionMatrix * mvPosition; vec4 q = projectionMatrix * (mvPosition + vec4(0., 0., 1.1, 0.)); gl_Position.z = q.z / q.w * gl_Position.w;'); }; // 深度往鏡頭挪一點，光暈才不會被牆切出直角
  s.scale.setScalar(R.night ? 1.8 : 1.3); s.position.y = y; s.raycast = () => {}; o.add(s); }
function lamps() { const L = [...R.items.values()].filter(o => LAMP[o.userData.item.name]).map(o => V(o.position.x, o.position.y + LAMP[o.userData.item.name], o.position.z));
  const pow = (R.night ? 6.5 : .8) / Math.max(1, (L.length / 2) ** .55), near = (g, p) => g.reduce((a, b) => b.at.distanceToSquared(p) < a.at.distanceToSquared(p) ? b : a), g = [];
  while (g.length < Math.min(MAXL, L.length)) { const p = g.length ? L.reduce((a, b) => near(g, b).at.distanceToSquared(b) > near(g, a).at.distanceToSquared(a) ? b : a) : L[0]; g.push({ at: p.clone(), sum: V(0, 0, 0), n: 0 }); }
  for (const p of L) { const c = near(g, p); c.sum.add(p); c.n++; } const use = g.filter(c => c.n);
  while (R.lights.length > use.length) { const l = R.lights.pop(); room.remove(l); l.dispose(); };
  use.forEach((c, i) => { let l = R.lights[i]; if (!l) { l = new THREE.PointLight(R.night ? 0xffa550 : 0xffdca0, 1, 10, 1.15); if (R.night && i < 2) { l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.camera.near = .47; l.shadow.camera.far = 9; l.shadow.radius = 4; l.shadow.bias = -.004; l.shadow.normalBias = .04; l.shadow.autoUpdate = false; } room.add(l); R.lights.push(l); }
    l.shadow.needsUpdate = true; l.position.copy(c.sum).divideScalar(c.n); const w = R.n / 2 - 1.15; l.position.x = Math.max(-w, Math.min(w, l.position.x)); l.position.z = Math.max(-w, Math.min(w, l.position.z)); l.intensity = pow * c.n; }); if (R.night) R.hemi.intensity = L.length ? 1.25 : 1.6; blues(); }
const lim = (v, half) => { const h = R.n / 2 - half; return Math.max(-h, Math.min(h, v)); };
const snap = (v, size) => lim(size % 2 ? Math.floor(v) + .5 : Math.round(v), size / 2);
const hits = (a, da, b, db) => Math.abs(a.x - b.x) < (da.w + db.w) / 2 - .01 && Math.abs(a.z - b.z) < (da.d + db.d) / 2 - .01;
const onGlass = (it, pos, S = G.S) => G.ITEM[it.name].layer === 'wall' && ((S.window === 'win-tall' && pos.wall === 'W' && it.name !== '圓形窗簾') || (S.aqua === 'aq-wall' && pos.wall === 'N'));
function blocked(it, pos = it) { const d = G.ITEM[it.name]; if (onGlass(it, pos)) return true; return G.S.items.some(o => { if (!o.placed || o.uid === it.uid) return false; const e = G.ITEM[o.name]; if (e.layer !== d.layer) return false;
  if (d.layer === 'wall') { if (o.wall !== pos.wall) return false; const k = pos.wall === 'W' || pos.wall === 'E' ? 'z' : 'x'; return Math.abs(o[k] - pos[k]) < .95 && Math.abs(o.y - pos.y) < 1; } return hits(pos, d, o, e); }); }
function spots(it) { const d = G.ITEM[it.name], out = [], n = R.n;
  if (it.name === '圓形窗簾') for (const z of [-1.4, 1.4]) out.push({ wall: 'W', x: 0, z, y: 1.1 });
  if (d.layer === 'wall') { for (const w of ['N', 'W', 'E', 'S']) for (let a = -n / 2 + 1; a <= n / 2 - 1; a += 1) if (!(w === 'W' && Math.abs(a) < 1.5)) out.push({ wall: w, x: w === 'N' || w === 'S' ? a : 0, z: w === 'W' || w === 'E' ? a : 0, y: 1.3 }); return out; }
  for (let x = -n / 2 + d.w / 2; x <= n / 2 - d.w / 2; x++) for (let z = -n / 2 + d.d / 2; z <= n / 2 - d.d / 2; z++) out.push({ x, z, y: 0, wall: 'N' }); return out; }
export const placedCount = () => G.S.items.filter(i => i.placed).length;
export const cap = () => G.SIZES[G.S.size].cap;
export function putItem(uid) { const it = G.S.items.find(i => i.uid === uid); if (!it || it.placed) return null; if (placedCount() >= cap()) return 'full';
  const s = spots(it).filter(p => !blocked(it, p)); if (!s.length) return 'full'; if (G.ITEM[it.name].layer !== 'wall') s.sort((a, b) => a.x * a.x + a.z * a.z - b.x * b.x - b.z * b.z);
  Object.assign(it, s[0], { placed: true }); G.holdTank(uid, false); const o = addMesh(it); o.userData.drop = 1; lamps(); G.save(); select(o); return o; }
export function storeSel() { const o = R.sel; if (!o) return; const it = o.userData.item; it.placed = false; G.holdTank(it.uid, true); free(it.uid); room.remove(o); R.items.delete(it.uid); lamps(); select(null); G.save(); }
export function rotateSel() { const o = R.sel; if (!o) return; const it = o.userData.item; if (G.ITEM[it.name].layer === 'wall') return; it.rot = (it.rot + 1) % 4; place(o); R.pets.forEach(p => p.data.on === it.uid && seat(p)); G.save(); }
export function tidy() { // 大的先靠牆，一件一件排整齊
  const list = G.S.items.filter(i => i.placed), order = [...list].sort((a, b) => G.ITEM[b.name].w - G.ITEM[a.name].w || a.name.localeCompare(b.name)); list.forEach(i => { i.placed = false; }); G.S.pets.forEach(p => { p.act = null; p.on = 0; });
  const e = R.n / 2;
  for (const it of order) { const d = G.ITEM[it.name], c = spots(it).filter(p => !blocked(it, p));
    if (d.layer === 'floor') c.sort((a, b) => Math.min(a.z + e, a.x + e) - Math.min(b.z + e, b.x + e) || a.x + a.z - b.x - b.z); else if (d.layer !== 'wall') c.sort((a, b) => a.x * a.x + a.z * a.z - b.x * b.x - b.z * b.z);
    if (!c.length) continue; Object.assign(it, c[0], { placed: true }); it.rot = d.layer === 'floor' && it.z + e > d.d / 2 + .1 && it.x + e < d.w / 2 + .1 ? 3 : 0; }
  G.save(); select(null); buildRoom(); }
function select(o) { R.sel = o; if (R.ring) { R.ring.visible = !!o; } hooks.onSelect?.(o ? o.userData.item : null); }

// 寵物和家具互動
const seats = { 雲朵小床: { act: 'sleep', y: .7, z: .25 }, 木頭小椅子: { act: 'sit', y: .5, z: .06 }, 搖搖椅: { act: 'sit', y: .62, z: .04 }, 陶瓷寵物碗: { act: 'eat', y: 0, z: .82 } };
function free(uid) { R.pets.forEach(p => { if (p.data.on === uid) { p.data.act = null; p.data.on = 0; seat(p); } }); }
function seat(o) { const p = o.data, f = p.on && R.items.get(p.on), s = f && seats[f.userData.item.name]; o.tx = null;
  if (!s) { p.act = null; p.on = 0; p.x = lim(p.x, .5); p.z = lim(p.z, .5); o.group.position.set(p.x, 0, p.z); o.group.rotation.y = orbit.yaw; }
  else { const a = f.rotation.y; o.group.position.set(f.position.x + Math.sin(a) * s.z, s.y, f.position.z + Math.cos(a) * s.z); if (s.act === 'eat') { o.group.position.x = lim(o.group.position.x, .4); o.group.position.z = lim(o.group.position.z, .4); } o.group.rotation.y = a + (s.act === 'eat' ? Math.PI : 0); p.act = s.act; p.x = o.group.position.x; p.z = o.group.position.z; }
  const m = G.mood(p); o.set(m === 'weak' ? 'weak' : p.act || (m === 'sleep' ? 'sleep' : m), G.stage(p)); }
const solid = (x, z) => G.S.items.some(i => i.placed && G.ITEM[i.name].layer === 'floor' && Math.abs(i.x - x) < G.ITEM[i.name].w / 2 + .3 && Math.abs(i.z - z) < G.ITEM[i.name].d / 2 + .3);
function dropPet(o) { const { x, z } = o.group.position, p = o.data; let best = null, bd = 1.15;
  for (const [uid, f] of R.items) { const s = seats[f.userData.item.name]; if (!s || R.pets.some(q => q !== o && q.data.on === uid)) continue; const d = Math.hypot(f.position.x - x, f.position.z - z) - (s.act === 'sleep' ? .4 : 0); if (d < bd) { bd = d; best = uid; } }
  p.on = best || 0;
  if (!best) { let q = [lim(x, .5), lim(z, .5)]; for (let r = .25; r < 7 && solid(...q); r += .25) for (let a = 0; a < 12; a++) { const c = [lim(x + Math.cos(a / 12 * 6.283) * r, .5), lim(z + Math.sin(a / 12 * 6.283) * r, .5)]; if (!solid(...c)) { q = c; break; } } p.x = q[0]; p.z = q[1]; }
  seat(o); o.hop(); o.wander = 5; G.save(); hooks.onPetAct?.(o.i, p.act); }
export function petMunch(i, r) { const o = R.pets[i]; if (o) { seat(o); o.munch(); const p = o.group.position.clone(); p.y += .9; setTimeout(() => { fx(room, 'heart', p, 6, { s: .24 }); if (r?.evolved || r?.recovered) { o.grow(); fx(room, 'star', p, 14, { s: .26 }); } }, 900); } }
export function petPoint(i) { const o = mode === 'home' ? homePet : R.pets[i]; if (!o) return null; const v = o.group.position.clone(); v.y += mode === 'home' ? 1.08 : 1.15; v.project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * HH }; }

// ── 逗貓棒：手指帶著羽毛跑，羽毛會晚一點跟上；貓追、壓低、撲
function makeWand() { const g = new THREE.Group(), tip = new THREE.Group(), b = new THREE.SphereGeometry(1, 14, 10); g.add(tip); const add = (geo, m, par) => { const x = new THREE.Mesh(geo, m); x.castShadow = true; par.add(x); return x; };
  [[0xe8743b, -.5, .17], [0xf3c14b, 0, .21], [0x5fb3a8, .5, .17]].forEach(([c, a, l]) => { const f = add(b, std(c), tip); f.scale.set(.05, l, .022); f.position.set(Math.sin(a) * .13, -.12 - Math.cos(a) * .07, 0); f.rotation.z = a; }); add(b, std(0xf3c14b, { metalness: .4, roughness: .35 }), tip).scale.setScalar(.055); tip.scale.setScalar(1.6);
  const cy = new THREE.CylinderGeometry(1, 1, 1, 8), rod = add(cy, std(0xb9794a), g), line = add(cy, std(0xfff6e6), g); line.castShadow = false; const up = V(0, 1, 0), d = V(0, 0, 0);
  const span = (m, a, c, w) => { d.copy(c).sub(a); const l = d.length() || .001; m.position.copy(a).addScaledVector(d, .5); m.scale.set(w, l, w); m.quaternion.setFromUnitVectors(up, d.divideScalar(l)); };
  g.traverse(m => { m.raycast = () => {}; }); return { g, tip, span: (end, hand) => { span(rod, end, hand, .022); span(line, tip.position, end, .006); } }; }
export function startToy(uid) { const f = R.items.get(uid); if (!f || R.toy) return; select(null); const w = makeWand(), at = V(lim(f.position.x, .4), .9, lim(f.position.z, .4)); room.add(w.g); w.tip.position.copy(at);
  R.toy = { ...w, aim: V(at.x * .4, .42, at.z * .4), v: V(0, 0, 0), n: 0, still: 0 }; fx(room, 'star', at, 6, { s: .22 });
  R.pets.forEach(o => { const p = o.data; if (p.on || solid(p.x, p.z)) { p.on = 0; p.act = null; o.group.position.y = 0; const q = openSpot(p.x, p.z); p.x = q[0]; p.z = q[1]; o.group.position.set(q[0], 0, q[1]); } o.play = { st: G.mood(p) === 'weak' ? 'out' : 'run', t: .2 + o.i * .2 }; if (o.play.st !== 'out') { o.set('happy', G.stage(p)); o.hop(); } }); }
export function endToy() { const T = R.toy; if (!T) return 0; R.toy = null; drag = null; room.remove(T.g); T.g.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); R.pets.forEach(o => { o.play = null; o.group.rotation.set(0, o.group.rotation.y, 0); o.group.scale.setScalar(1); const p = o.data; if (solid(p.x, p.z)) [p.x, p.z] = openSpot(p.x, p.z); seat(o); o.wander = 3 + o.i; }); G.save(); return T.n; }
function openSpot(x, z) { let q = [lim(x, .5), lim(z, .5)]; for (let r = .25; r < 7 && solid(...q); r += .25) for (let a = 0; a < 12; a++) { const c = [lim(x + Math.cos(a / 12 * 6.283) * r, .5), lim(z + Math.sin(a / 12 * 6.283) * r, .5)]; if (!solid(...c)) { q = c; break; } } return q; }
function toyTo(x, y) { setRay(x, y - 46); const p = ray.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), -.42), V(0, 0, 0)); if (p) R.toy.aim.set(lim(p.x, .35), .42, lim(p.z, .35)); } // 往上挪一點，才不會被手指蓋住
function toyStep(t, dt) { const T = R.toy, f = T.tip.position, h = Math.min(dt, .033), up = T.caught > 0 ? .1 : T.aim.y + Math.sin(t * 5) * .06; if (T.caught > 0) T.caught -= dt;
  if (!(T.caught > 0)) { T.v.x += ((T.aim.x - f.x) * 70 - T.v.x * 11) * h; T.v.z += ((T.aim.z - f.z) * 70 - T.v.z * 11) * h; f.x += T.v.x * h; f.z += T.v.z * h; } f.y += (up - f.y) * Math.min(1, dt * 9);
  T.tip.rotation.set(Math.max(-1, Math.min(1, T.v.z * .12)), t * 1.4, Math.max(-1, Math.min(1, -T.v.x * .12)));
  const s = Math.sin(orbit.yaw), c = Math.cos(orbit.yaw), a = V(T.aim.x + c * .3 + s * .25, 1.5, T.aim.z - s * .3 + c * .25); T.span(a, V(a.x + c * .6 + s * .6, 2.6, a.z - s * .6 + c * .6)); }
// 往目標走一步，前面有家具就沿著邊滑過去
function stepTo(o, x, z, v, dt) { const p = o.data, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < .02) return; const s = Math.min(d, v * dt), nx = lim(p.x + dx / d * s, .45), nz = lim(p.z + dz / d * s, .45); let ok = true;
  if (!solid(nx, nz)) { p.x = nx; p.z = nz; } else { const g = Math.sign(dz) || 1, k = Math.sign(dx) || 1, a = lim(p.x + k * s, .45), b = lim(p.z + g * s, .45); if (Math.abs(dx) > .05 && !solid(a, p.z)) p.x = a; else if (Math.abs(dz) > .05 && !solid(p.x, b)) p.z = b; else ok = false; }
  o.phase = (o.phase || 0) + dt * (6 + v * 4); o.group.position.set(p.x, ok ? Math.abs(Math.sin(o.phase)) * (o.kind === 'rabbit' ? .22 : .1) : 0, p.z); }
function playStep(o, t, dt) { const T = R.toy, P = o.play, p = o.data, f = T.tip.position, g = o.group; if (P.st === 'out') return; P.t -= dt; const dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz), face = (x, z) => { let a = Math.atan2(x, z) - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); g.rotation.y += a * Math.min(1, dt * 11); };
  const cat = R.pets.find(q => q.kind === 'cat' && q.play?.st !== 'out');
  if (o !== cat && cat) { const x = p.x - cat.data.x, z = p.z - cat.data.z, q = Math.hypot(x, z) || .01, lead = o.kind === 'mouse' ? 1.7 : .95; if (q < lead) { stepTo(o, p.x + x / q, p.z + z / q, o.kind === 'mouse' ? 2.2 : 1.4, dt); face(o.kind === 'mouse' ? x : dx, o.kind === 'mouse' ? z : dz); return; } } // 讓路給貓；老鼠看到貓就跑
  for (const q of R.pets) if (q !== o && q !== cat && q.i < o.i) { const x = p.x - q.data.x, z = p.z - q.data.z, l = Math.hypot(x, z); if (l < .95) { stepTo(o, p.x + (l > .01 ? x / l : 1), p.z + (l > .01 ? z / l : 0), 1.2, dt); face(dx, dz); return; } } // 不要疊在一起
  if (o.kind === 'dog') { face(dx, dz); if (d > 1.5) return stepTo(o, f.x, f.z, 1.7, dt); g.position.y = 0; if (P.t < 0) { o.hop(); P.t = 1.2 + Math.random() * 2; } return; }
  if (o.kind !== 'cat') { face(dx, dz); g.position.y = 0; if (d < 2 && P.t < 0) { o.hop(); P.t = 1.4 + Math.random() * 1.8; } return; }
  if (P.st === 'run') { face(dx, dz); if (d > .95 && !(P.stuck > .5)) { const x = p.x, z = p.z; stepTo(o, f.x, f.z, Math.min(3, 1.5 + d * .7), dt); P.stuck = Math.hypot(p.x - x, p.z - z) < dt * .3 ? (P.stuck || 0) + dt : 0; } else if (d < 2.6) { P.st = 'aim'; P.t = .4 + Math.random() * .45; P.stuck = 0; g.position.y = 0; } else P.stuck = 0; return; }
  if (P.st === 'aim') { face(dx, dz); if (d > 2.7) { P.st = 'run'; g.scale.setScalar(1); g.rotation.z = 0; return; } g.scale.set(1.06, .8, 1.06); g.rotation.z = Math.sin(t * 26) * .07; if (P.t > 0) return; // 壓低、扭屁股
    let x = f.x, z = f.z; for (let i = 0; i < 12 && solid(x, z); i++) { x += (p.x - x) * .15; z += (p.z - z) * .15; } if (solid(x, z)) { x = p.x; z = p.z; } Object.assign(P, { st: 'jump', q: 0, a: [p.x, p.z], b: [lim(x, .45), lim(z, .45)] }); g.scale.set(.94, 1.1, .94); g.rotation.z = 0; return; }
  if (P.st === 'jump') { P.q = Math.min(1, P.q + dt / .4); const e = P.q; p.x = P.a[0] + (P.b[0] - P.a[0]) * e; p.z = P.a[1] + (P.b[1] - P.a[1]) * e; g.position.set(p.x, Math.sin(e * Math.PI) * .62, p.z); if (e < 1) return; g.scale.setScalar(1); fx(room, 'puff', V(p.x, .1, p.z), 5, { s: .3 });
    if (Math.hypot(f.x - p.x, f.z - p.z) < .6 && T.v.lengthSq() < 9) { T.n++; T.caught = .9; T.v.set(0, 0, 0); P.st = 'rest'; P.t = 1.1; o.munch(); fx(room, 'heart', V(p.x, .95, p.z), 5, { s: .24 }); hooks.onCatch?.(o.i, T.n); } else { P.st = 'rest'; P.t = .4; } return; }
  if (P.t < 0) { P.st = 'run'; if (d < .8) o.hop(); } }

// ── 手指
const touches = new Map(); let drag = null, pinch = 0;
const setRay = (x, y) => { const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), cam); };
function pick(x, y) { setRay(x, y); const list = [...R.items.values(), ...R.pets.map(p => p.group)].filter(o => !hiddenWall(o)); if (R.sea && R.walls.N.g.visible) list.push(R.sea); const h = ray.intersectObjects(list, true)[0]; if (!h) return null; let o = h.object; for (let q = o; q; q = q.parent) if (q === R.sea) return { sea: true }; while (o && !o.userData.item && !o.userData.pet) o = o.parent; return o && { o, point: h.point }; }
const hiddenWall = o => { const it = o.userData.item; return it && G.ITEM[it.name].layer === 'wall' && !R.walls[it.wall].g.visible; };
function bind() {
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture?.(e.pointerId); touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (mode === 'home') { if (homePet && !falling) hooks.onTapPet?.(G.S.active); return; } if (mode !== 'room') return;
    if (touches.size === 2) { if (drag) endDrag(false); const [a, b] = [...touches.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); return; }
    if (R.toy) { drag = { id: e.pointerId, kind: 'toy' }; toyTo(e.clientX, e.clientY); return; }
    const h = pick(e.clientX, e.clientY); drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, ...(h && !h.sea ? startOf(h.o, h.point) : { kind: 'orbit', sea: !!h }) }; });
  cv.addEventListener('pointermove', e => { const t = touches.get(e.pointerId); if (!t || mode !== 'room') return; const dx = e.clientX - t.x, dy = e.clientY - t.y; t.x = e.clientX; t.y = e.clientY;
    if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch > 0) orbit.tz = Math.max(.6, Math.min(2, orbit.tz * d / pinch)); pinch = d; return; }
    if (drag && drag.id === e.pointerId) move(e.clientX, e.clientY, dx, dy); });
  const up = e => { if (!touches.delete(e.pointerId)) return; if (drag && drag.id === e.pointerId) endDrag(e.type === 'pointerup'); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'room') orbit.tz = Math.max(.6, Math.min(2, orbit.tz * (1 - e.deltaY * .001))); }, { passive: false });
}
function startOf(o, point) { if (o.userData.pet) return { kind: 'pet', o, pet: o.userData.pet, off: V(o.position.x - point.x, 0, o.position.z - point.z) };
  const it = o.userData.item; return { kind: 'item', o, it, from: { ...it }, h: G.ITEM[it.name].layer === 'hang' ? H - .7 : Math.min(point.y, 1), grab: null }; }
// 從下面的抽屜往上拖，直接接手
export function dragFromTray(uid, id, x, y) { const o = putItem(uid); if (!o || o === 'full') return o; touches.set(id, { x, y }); drag = { id, sx: x, sy: y, moved: true, ...startOf(o, V(o.position.x, 0, o.position.z)), fresh: true }; drag.grab = V(0, 0, 0); return o; }
export function trayMove(id, x, y) { const t = touches.get(id); if (drag && drag.id === id && t) { move(x, y, x - t.x, y - t.y); t.x = x; t.y = y; } }
export function trayUp(id) { touches.delete(id); if (drag && drag.id === id) endDrag(true); }
function move(x, y, dx, dy) { const D = drag; if (D.kind === 'toy') { if (R.toy) toyTo(x, y); return; } if (!D.moved && Math.hypot(x - D.sx, y - D.sy) < 7) return; const first = !D.moved; D.moved = true;
  if (D.kind === 'orbit') { orbit.yaw -= dx * .0075; orbit.pitch = Math.max(.3, Math.min(1.25, orbit.pitch + dy * .005)); return; }
  setRay(x, y);
  if (D.kind === 'pet') { const p = ray.ray.intersectPlane(floorPlane, V(0, 0, 0)); if (!p) return; if (first) { D.pet.data.on = 0; D.pet.data.act = null; D.pet.set(G.mood(D.pet.data) === 'weak' ? 'weak' : 'happy', G.stage(D.pet.data)); } D.o.position.set(lim(p.x, .4), .35, lim(p.z, .4)); D.o.rotation.y = orbit.yaw; return; }
  if (first || D.fresh) { D.fresh = false; select(D.o); }
  const d = G.ITEM[D.it.name];
  if (d.layer === 'wall') { const vis = Object.entries(R.walls).filter(([, w]) => w.g.visible); const h = ray.intersectObjects(vis.map(([, w]) => w.m))[0]; let best = h && { w: vis.find(([, w]) => w.m === h.object)[0], p: h.point };
    if (!best) for (const [w] of vis) { const p = ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(NORM[w], wallPos(w, 0, 0)), V(0, 0, 0)); if (p && p.y > -.5 && p.y < H + .8) { best = { w, p }; break; } }
    if (!best) return; const a = best.w === 'W' || best.w === 'E' ? best.p.z : best.p.x, s = lim(Math.round(a * 2) / 2, .5), top = D.it.name === '圓形窗簾' ? 1.8 : 1.1; D.it.wall = best.w; D.it.x = D.it.z = 0; D.it[best.w === 'W' || best.w === 'E' ? 'z' : 'x'] = s; D.it.y = Math.max(.4, Math.min(H - top - .1, Math.round((best.p.y - top / 2) * 4) / 4)); }
  else { const p = ray.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), -D.h), V(0, 0, 0)); if (!p) return; if (!D.grab) D.grab = V(D.it.x - p.x, 0, D.it.z - p.z); D.it.x = snap(p.x + D.grab.x, d.w); D.it.z = snap(p.z + D.grab.z, d.d); }
  place(D.o); if (LAMP[D.it.name] || d.tank) lamps();
  D.bad = blocked(D.it); D.o.userData.mesh.material.emissive.set(D.bad ? 0xc03a2a : 0); D.o.userData.mesh.material.emissiveIntensity = .5; R.ring.material.color.set(D.bad ? 0xc03a2a : 0xe8743b);
  R.pets.forEach(p => p.data.on === D.it.uid && seat(p)); }
function endDrag(ok) { const D = drag; drag = null; if (!D || D.kind === 'toy') return;
  if (D.kind === 'orbit') { if (ok && !D.moved) { select(null); if (D.sea) hooks.onSelect?.({ sea: true }); } return; }
  if (D.kind === 'pet') { if (D.moved) dropPet(D.pet); else if (ok) { D.pet.hop(); fx(room, 'heart', D.o.position.clone().add(V(0, .95, 0)), 4, { s: .22 }); hooks.onTapPet?.(D.pet.i); } return; }
  D.o.userData.mesh.material.emissive.set(0); R.ring.material.color.set(0xe8743b);
  if (!D.moved) { if (ok) select(R.sel === D.o ? null : D.o); return; }
  if (D.bad) { if (blocked(D.it, D.from)) { select(D.o); storeSel(); hooks.onBad?.(true); return; } Object.assign(D.it, { x: D.from.x, y: D.from.y, z: D.from.z, wall: D.from.wall }); place(D.o); hooks.onBad?.(false); }
  R.pets.forEach(p => p.data.on === D.it.uid && seat(p));
  for (const p of R.pets) if (!p.data.on && solid(p.data.x, p.data.z)) { p.group.position.set(p.data.x, 0, p.data.z); dropPet(p); }
  D.o.userData.drop = .45; if (G.ITEM[D.it.name].layer === 'floor') fx(room, 'puff', V(D.it.x, .12, D.it.z), 7, { s: .4 }); lamps(); G.save(); }

let tick = 0;
function frame(t, dt) { if (!(++tick % 3)) for (const l of R.lights) if (l.castShadow) l.shadow.needsUpdate = true; // 燈影每三格算一次，省電
  A.U.t.value = t % 1000; fxStep(dt); fallStep(dt); const wet = o => o.userData.swim?.step(t, dt); if (mode === 'room' || mode === 'peek') { for (const [, o] of R.items) wet(o); if (R.sea) wet(R.sea); } if (show?.fish) { show.fish.anim(t, .06); show.fish.root.position.y = .72 + Math.sin(t * 1.6) * .05; }  if (show && mode === 'show') show.o.children.forEach(wet);
  if (mode === 'show') { if (!area) return; showT += dt; const q = Math.min(1, showT / .5), d = fit(1.32), s = calm ? 1 : Math.max(.01, back(q)); show.o.scale.setScalar(s); show.o.rotation.y = show.pet || show.fish ? Math.sin(t * .8) * .5 : showT * .55 + .4; show.pet?.update(t, dt); cam.position.set(0, .55 + d * .24, d); cam.lookAt(0, .48, 0); renderer.render(stageS, cam); hooks.onFrame?.(); return; }
  if (mode === 'home') { if (homePet?.zzz(dt)) fx(stageS, 'z', V(.4, .75, .3), 1, { s: .24 }); const tall = HH > W; cam.position.set(0, 1.25, tall ? 7.4 : 6.8); cam.lookAt(0, tall ? .32 : .38, 0); homePet?.update(t, dt); renderer.render(stageS, cam); hooks.onFrame?.(); return; }
  if (mode === 'room' && night() !== R.night && !drag && !R.toy) buildRoom();
  orbit.zoom += (orbit.tz - orbit.zoom) * Math.min(1, dt * 12);
  const peek = mode === 'peek'; if (peek && !area) return; showT += dt; if (intro > 0) intro = calm ? 0 : Math.max(0, intro - dt * 1.3); const e = intro * intro * intro;
  const n = R.n, yaw = peek ? .95 + Math.sin(showT * .4) * .22 : orbit.yaw + e * .7, pit = peek ? .5 : orbit.pitch, dist = peek ? fit(n * .82) : n * 2.9 / Math.min(1, W / HH * 1.12) / orbit.zoom * (1 + e * .35), c = Math.cos(pit); cam.position.set(Math.sin(yaw) * c * dist, Math.sin(pit) * dist + 1, Math.cos(yaw) * c * dist); cam.lookAt(0, .75, 0);
  for (const w in R.walls) R.walls[w].g.visible = cam.position.clone().sub(wallPos(w, 0, 0)).dot(NORM[w]) > 0;
  for (const [, o] of R.items) { o.visible = !hiddenWall(o); const u = o.userData; if (u.drop > 0) { u.drop = calm ? 0 : Math.max(0, u.drop - dt * 2.4); const q = 1 - u.drop, w = Math.sin(q * Math.PI * 3) * u.drop * .22; o.scale.set(1 - w * .6, 1 + w, 1 - w * .6); } }
  if (R.toy) toyStep(t, dt);
  for (const p of R.pets) { if (R.toy) playStep(p, t, dt); else if (!(drag && drag.pet === p)) wander(p, dt); p.update(t, dt); if (!R.toy && p.zzz(dt)) fx(room, 'z', p.group.position.clone().add(V(.3, .75, .2)), 1, { s: .32 }); }
  if (R.sel) { const it = R.sel.userData.item, d = G.ITEM[it.name]; R.ring.visible = R.sel.visible; R.ring.scale.setScalar(d.layer === 'wall' ? .8 : d.w > 1 ? 1.35 : .72); if (d.layer === 'wall') { R.ring.position.copy(R.sel.position); R.ring.position.y += it.name === '圓形窗簾' ? .9 : .52; R.ring.rotation.set(0, ROT[it.wall], 0); } else { R.ring.position.set(it.x, .03, it.z); R.ring.rotation.set(-Math.PI / 2, 0, 0); } }
  renderer.render(room, cam); hooks.onFrame?.();
}
function wander(o, dt) { const p = o.data; if (p.on || G.mood(p) === 'weak' || G.mood(p) === 'sleep') return;
  if (o.tx) { const dx = o.tx.x - p.x, dz = o.tx.z - p.z, d = Math.hypot(dx, dz), s = Math.min(d, dt * .8); if (d < .04) { o.tx = null; o.wander = 3 + Math.random() * 5; o.group.position.y = 0; return; } p.x += dx / d * s; p.z += dz / d * s; o.phase = (o.phase || 0) + dt * 9; o.group.position.set(p.x, Math.abs(Math.sin(o.phase)) * (o.kind === 'rabbit' ? .22 : .08), p.z); o.group.rotation.y = Math.atan2(dx, dz); return; }
  if ((o.wander -= dt) > 0) return; const x = lim(p.x + (Math.random() - .5) * 4, .5), z = lim(p.z + (Math.random() - .5) * 4, .5);
  for (let i = 0; i <= 10; i++) if (solid(p.x + (x - p.x) * i / 10, p.z + (z - p.z) * i / 10)) { o.wander = .4; return; } o.tx = { x, z }; }

// 商城和抽屜的縮圖
export function thumbs() {
  const size = 220, out = {}, c = document.createElement('canvas'); c.width = c.height = size; const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(size, size, false); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1;
  const s = new THREE.Scene(); s.add(new THREE.HemisphereLight(0xfff4e4, 0xe0b090, 2)); const d = new THREE.DirectionalLight(0xffe6c4, 2.4); d.position.set(-2, 4, 3); s.add(d); const cm = new THREE.PerspectiveCamera(26, 1, .1, 50);
  const shot = (o, yaw = .55, pitch = .38) => { s.add(o); const b = new THREE.Box3().setFromObject(o), ct = b.getCenter(V(0, 0, 0)), rad = b.getSize(V(0, 0, 0)).length() / 2, l = rad / Math.sin(.227) * 1.03; cm.position.set(ct.x + Math.sin(yaw) * Math.cos(pitch) * l, ct.y + Math.sin(pitch) * l, ct.z + Math.cos(yaw) * Math.cos(pitch) * l); cm.lookAt(ct); r.render(s, cm); s.remove(o); return c.toDataURL(); };
  for (const i of G.ITEMS) { const o = makeItem(i.name); if (i.tank) o.userData.swim.sync([{ kind: 'gold', xp: 0 }, { kind: 'puffer', xp: 0 }, { kind: 'clown', xp: 0 }].slice(0, i.tank), false); o.children.slice(1).forEach(x => { if (!i.tank || x.geometry?.type === 'PlaneGeometry' && x.material.map) o.remove(x); }); out[i.name] = shot(o); }
  for (const k in G.PETS) { const p = makePet(k); p.set('happy'); p.update(0, .01); out[k] = shot(p.group, .35, .15); }
  for (const k in G.FISH) { const f = A.makeFish(k); out[k] = shot(f.root, .5, .2); } out.fishfood = shot(A.foodCan(), .3, .3);
  { const t = A.wallTank(6, H, false); t.userData.swim.sync(['gold', 'clown', 'jelly', 'turtle', 'puffer'].map(kind => ({ kind, xp: 0 })), false); out['aq-wall'] = shot(t, 0, .05); out['aq-none'] = null; }
  G.FOODS.forEach((f, i) => { out[f.name] = shot(foodModel(i), .3, .45); });
  for (const w in WALLPAPER) { const q = document.createElement('canvas'); q.width = q.height = 256; WALLPAPER[w](q.getContext('2d'), 256, 256); out[w] = q.toDataURL(); }
  const win = tall => { const q = document.createElement('canvas'); q.width = q.height = 220; const x = q.getContext('2d'); x.fillStyle = '#f7e6cb'; x.fillRect(0, 0, 220, 220); const g = x.createLinearGradient(0, 20, 0, 200); g.addColorStop(0, '#8fc9ea'); g.addColorStop(1, '#fbe9cf'); x.fillStyle = g; x.strokeStyle = '#fffaf0'; x.lineWidth = 10; x.beginPath(); if (tall) { x.rect(9, 9, 202, 202); x.fill(); x.stroke(); x.beginPath(); for (const a of [76, 144]) { x.moveTo(a, 9); x.lineTo(a, 211); } x.stroke(); } else { x.arc(110, 110, 70, 0, 7); x.fill(); x.stroke(); x.lineWidth = 7; x.beginPath(); x.moveTo(40, 110); x.lineTo(180, 110); x.moveTo(110, 40); x.lineTo(110, 180); x.stroke(); } return q.toDataURL(); };
  out['aq-none'] = out['wp-cream']; out['win-round'] = win(false); out['win-tall'] = win(true); const pl = document.createElement('canvas'); pl.width = pl.height = 220; const x = pl.getContext('2d'); x.fillStyle = '#f2dcc6'; x.fillRect(0, 0, 220, 220); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = i > 0 && i < 3 && j > 0 && j < 3; x.fillStyle = a ? '#d9a878' : '#efb98f'; x.globalAlpha = a ? 1 : .55; x.fillRect(38 + i * 37, 38 + j * 37, 33, 33); } out.expand = pl.toDataURL();
  r.dispose(); r.forceContextLoss?.(); return out;
}
export const debug = () => ({ R, orbit, renderer, cam });
