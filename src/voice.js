// 寵物叫聲：全部用程式算，沒有錄音檔。鋸齒波當聲帶，幾個會移動的共鳴峰當嘴巴
const curve = (p, t, d, pts, k = 1) => { p.setValueAtTime(pts[0][1] * k, t); for (const [at, v] of pts.slice(1)) p.linearRampToValueAtTime(v * k, t + d * at); };
function mouth(ac, out, t, d, { f0, amp, forms, wave = 'sawtooth', breath = 0, vib = 0 }, k, v) {
  const o = ac.createOscillator(), env = ac.createGain(), src = ac.createGain(); o.type = wave; curve(o.frequency, t, d, f0, k); curve(env.gain, t, d, amp, v); o.connect(src);
  if (vib) { const l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = 7; g.gain.value = vib; l.connect(g).connect(o.detune); l.start(t); l.stop(t + d); }
  if (breath) { const n = Math.ceil(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = breath; s.connect(g).connect(src); s.start(t); }
  if (forms) for (const [pts, q, g] of forms) { const f = ac.createBiquadFilter(), h = ac.createGain(); f.type = 'bandpass'; f.Q.value = q; curve(f.frequency, t, d, pts); h.gain.value = g; src.connect(f).connect(h).connect(env); } else src.connect(env);
  env.connect(out); o.start(t); o.stop(t + d + .02);
}
const CRY = {
  // 喵！小貓的嘴很小，共鳴和音高都要比人高很多，不然會像米奇
  cat(ac, out, t, k, s, v) { mouth(ac, out, t, .5 * s, { breath: .04, f0: [[0, 760], [.18, 1120], [.45, 1060], [1, 700]], amp: [[0, 0], [.07, .3], [.28, .8], [.6, .55], [1, 0]],
    forms: [[[[0, 800], [.2, 1150], [.45, 1750], [1, 950]], 3.5, 1], [[[0, 3000], [.2, 3500], [.5, 2900], [1, 2000]], 6, .9], [[[0, 5200], [1, 4700]], 8, .4]] }, k, v); return .5 * s; },
  // 汪汪：很短、往下掉
  dog(ac, out, t, k, s, v) { for (const [at, m] of [[0, 1], [.24 * s, .92]]) mouth(ac, out, t + at, .15 * s, { breath: .35, f0: [[0, 300], [.2, 480], [1, 210]], amp: [[0, 0], [.1, .6], [.45, .45], [1, 0]], forms: [[[[0, 550], [.3, 900], [1, 480]], 3, 1], [[[0, 1300], [.3, 1700], [1, 1100]], 5, .6]] }, k * m, v); return .4 * s; },
  // 噗、噗：兔子不太叫，用鼻子小小聲
  rabbit(ac, out, t, k, s, v) { for (const [at, m] of [[0, 1], [.15 * s, 1.12], [.3 * s, 1.05]]) mouth(ac, out, t + at, .09 * s, { breath: .5, wave: 'triangle', f0: [[0, 250], [.4, 340], [1, 260]], amp: [[0, 0], [.25, .7], [1, 0]], forms: [[[[0, 420], [.4, 640], [1, 420]], 2.5, 1.3], [[[0, 1500], [1, 1300]], 4, .4]] }, k * m, v * .8); return .4 * s; },
  // 吱吱：又高又短
  mouse(ac, out, t, k, s, v) { for (const [at, m] of [[0, 1], [.12 * s, 1.1], [.27 * s, .97]]) mouth(ac, out, t + at, .085 * s, { wave: 'sine', f0: [[0, 1900], [.35, 2700], [1, 2100]], amp: [[0, 0], [.2, .22], [.6, .17], [1, 0]] }, k * m, v); return .36 * s; } };
// 貓睡著、吃飽：呼嚕呼嚕
function purr(ac, out, t, v) { for (let i = 0; i < 2; i++) for (let j = 0; j < 14; j++) mouth(ac, out, t + i * .62 + j * .036, .034, { breath: .6, f0: [[0, i ? 95 : 110], [1, 80]], amp: [[0, 0], [.3, .75 * Math.sin((j + 1) / 15 * Math.PI)], [1, 0]], forms: [[[[0, 260], [1, 200]], 1.2, 1.6], [[[0, 620], [1, 520]], 2, .8]] }, 1, v); return 1.2; }
export function voice(ac, out, kind, mood = 'happy', t = ac.currentTime) { if (!CRY[kind]) return 0; const k = .95 + Math.random() * .1;
  if (kind === 'cat' && (mood === 'sleep' || mood === 'full')) return purr(ac, out, t, .2);
  const [p, s, v] = { weak: [.82, 1.35, .32], sleep: [.85, 1.1, .2], full: [.95, 1, .45], hungry: [1.06, 1.15, .6] }[mood] || [1, 1, .55]; return CRY[kind](ac, out, t, k * p, s, v); }
