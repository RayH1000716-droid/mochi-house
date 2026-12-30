// 原創音樂盒小曲，用程式現場算出來，沒有音檔。白天輕快，晚上慢而低；刷題時自動變小聲
let ac; export const ctx = () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume?.().catch(() => {}); return ac; };
const SONG = [ // [和弦根音與三個音, 旋律 音:長度(八分音符)]
  ['C3 E4 G4 C5', 'G5:2 E5:1 G5:1 C6:4'], ['A2 E4 A4 C5', 'A5:2 C6:1 A5:1 E5:4'], ['F2 F4 A4 C5', 'F5:2 A5:1 F5:1 C5:2 F5:2'], ['G2 D4 G4 B4', 'G5:3 D5:1 G5:2 -:2'],
  ['C3 E4 G4 C5', 'G5:2 E5:1 G5:1 C6:3 D6:1'], ['E2 E4 G4 B4', 'E6:2 B5:2 G5:4'], ['F2 F4 A4 C5', 'A5:2 G5:1 F5:1 C5:2 F5:2'], ['G2 D4 G4 B4', 'D5:3 E5:1 D5:2 -:2'],
  ['A2 E4 A4 C5', 'C6:2 B5:1 A5:1 E5:2 A5:2'], ['E2 E4 G4 B4', 'B5:2 A5:1 G5:1 E5:4'], ['F2 F4 A4 C5', 'A5:2 G5:1 F5:1 A5:2 C6:2'], ['C3 E4 G4 C5', 'G5:4 E5:2 -:2'],
  ['D3 D4 F4 A4', 'F5:2 A5:2 D6:2 C6:2'], ['G2 D4 G4 B4', 'B5:2 D6:1 B5:1 G5:4'], ['C3 E4 G4 C5', 'E5:2 G5:1 E5:1 C5:2 E5:2'], ['C3 E4 G4 C5', 'C5:4 -:4']];
const hz = (n, up) => 440 * 2 ** (({ C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[n[0]] + (n[1] - 4) * 12 + up) / 12);
const SET = { day: { bpm: 96, up: 0 }, night: { bpm: 66, up: -5 } }, RATE = 32000, TAIL = 3;
export async function compose(kind) {
  const { bpm, up } = SET[kind], e = 30 / bpm, len = SONG.length * 8 * e, O = window.OfflineAudioContext || window.webkitOfflineAudioContext, off = new O(1, Math.ceil((len + TAIL) * RATE), RATE), day = kind === 'day';
  const out = off.createDynamicsCompressor(); out.threshold.value = -14; out.connect(off.destination); const dl = off.createDelay(1), fb = off.createGain(), wet = off.createGain(); dl.delayTime.value = e * 1.5; fb.gain.value = .25; wet.gain.value = day ? .16 : .28; wet.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(out);
  const pluck = (f, t, v, d, parts) => parts.forEach(([m, a, k]) => { const o = off.createOscillator(), g = off.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d * k); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + d * k + .02); });
  const BOX = [[1, 1, 1], [3, .16, .45], [5.4, .06, .2]], WOOD = [[1, 1, 1], [2, .22, .5]];
  SONG.forEach(([ch, mel], b) => { const t0 = b * 8 * e, [root, ...c] = ch.split(' ');
    pluck(hz(root, up), t0, .26, 1.5, WOOD); if (day) pluck(hz(root, up), t0 + 4 * e, .18, 1, WOOD);
    if (day) [2, 3, 6].forEach(i => c.forEach((n, j) => pluck(hz(n, up), t0 + i * e + j * .012, i === 3 ? .03 : .05, .45, WOOD))); else [0, 1, 2, 1, 2, 1, 0, 1].forEach((j, i) => pluck(hz(c[j], up), t0 + i * e, .06, 1.3, WOOD));
    let at = 0; for (const x of mel.split(' ')) { const [n, l] = x.split(':'); if (n !== '-') pluck(hz(n, up), t0 + at * e, at ? .2 : .24, day ? 1.2 : 2, BOX); at += +l; } if (at !== 8) throw Error('bar ' + b); });
  const src = (await off.startRendering()).getChannelData(0), n = Math.round(len * RATE), a = src.slice(0, n); for (let i = n; i < src.length; i++) a[i - n] += src[i]; return { a, rate: RATE }; } // 尾音疊回開頭，循環才沒有接縫
const raw = {}, buf = {}; let cur = null, want = null, live = false;
const kindNow = () => { if (globalThis.MOCHI_NIGHT !== undefined) return globalThis.MOCHI_NIGHT ? 'night' : 'day'; const h = new Date().getHours(); return h >= 18 || h < 6 ? 'night' : 'day'; };
function stop(p, d) { const t = ac.currentTime; p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(p.g.gain.value, t); p.g.gain.linearRampToValueAtTime(0, t + d); p.s.stop(t + d + .05); }
// on：要不要放；soft：刷題時小聲
export async function music(on = want?.on, soft = want?.soft) { want = { on, soft }; const k = kindNow(); if (on && !raw[k]) { raw[k] = compose(k); raw[k].catch(() => delete raw[k]); } if (!live) return;
  try { if (!on) { if (cur) stop(cur, .4); cur = null; return; }
    const c = ctx(); if (!buf[k]) { buf[k] = raw[k].then(({ a, rate }) => { const b = c.createBuffer(1, a.length, rate); b.copyToChannel(a, 0); return b; }); buf[k].catch(() => delete buf[k]); }
    const b = await buf[k]; if (!want.on || kindNow() !== k) return;
    if (cur?.k !== k) { if (cur) stop(cur, 2); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(c.destination); s.start(); cur = { s, g, k }; }
    cur.g.gain.cancelScheduledValues(c.currentTime); cur.g.gain.setTargetAtTime(want.soft ? .16 : .42, c.currentTime, .5); } catch { /* 沒音樂也能玩 */ } }
export const playing = () => cur && { k: cur.k, vol: cur.g.gain.value, state: ac.state };
// iPad 規定要先碰一下螢幕才能出聲；離開畫面就停
const wake = () => { if (!want?.on) return; ctx(); if (!live) { live = true; music(); } };
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wake, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else { ac.resume().catch(() => {}); music(); } });
setInterval(() => !document.hidden && cur && cur.k !== kindNow() && music(), 60000);
