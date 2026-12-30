// 規則和存檔，不碰畫面
import TEXT from './text.json';
import FIGS from './figs.json';
export { FIGS };
export const LINES = TEXT.lines;
export const TRIAL = !!globalThis.MOCHI_TRIAL; // 試玩版：一萬塊、房間直接開，存檔和正式版分開
export const ADMIN = globalThis.MOCHI_TRIAL === 'admin', BUILD = globalThis.MOCHI_BUILD || ''; // 網站上的測試區
export const KEY = TRIAL ? 'mochi-quiz-trial' : 'mochi-quiz-v1', BANK_KEY = TRIAL ? 'mochi-quiz-bank-trial' : 'mochi-quiz-bank-v1';
const DAY = 864e5;
export const PETS = { cat: '貓', dog: '狗', rabbit: '兔子', mouse: '老鼠' };
export const PET_PRICE = 40, ROUND = 10, PAID_ROUNDS = 3, FULL = 3;
const desc = Object.fromEntries(TEXT.shop.map(s => [s.name, s.desc]));
export const FOODS = [['麻糬小魚乾', 8], ['活力肉肉丸', 8], ['甜甜胡蘿蔔脆片', 8], ['彩虹蔬菜湯', 10], ['星星營養餅', 12], ['洞洞起司塊', 8]]
  .map(([name, price]) => ({ name, price, desc: desc[name] }));
// w,d＝佔幾格；layer：rug 在地毯層、wall 掛牆、hang 吊著
export const ITEMS = [
  ['陶瓷寵物碗', 25], ['小盆栽', 30], ['木頭小椅子', 40], ['壁掛畫框', 45, 'wall'], ['麻糬地毯', 50, 'rug', 2],
  ['小木桌', 55], ['圓形窗簾', 60, 'wall'], ['玩具箱', 65], ['星星檯燈', 80], ['彩色書櫃', 90],
  ['搖搖椅', 100], ['小冰箱', 110], ['隧道小屋', 120], ['雲朵小床', 130, 'floor', 2], ['月亮吊燈', 150, 'hang'],
].map(([name, price, layer = 'floor', s = 1]) => ({ name, price, layer, w: s, d: s, desc: desc[name] })).concat([
  ['圓圓小魚缸', 90, 1, 1, '圓滾滾的，剛好住一隻。'], ['高高圓柱缸', 180, 1, 3, '像水柱一樣，住得下三隻。'], ['淺寬大魚缸', 320, 2, 6, '從上面看最漂亮，住得下六隻。'],
].map(([name, price, s, tank, desc]) => ({ name, price, layer: 'floor', w: s, d: s, tank, desc })));
export const ITEM = Object.fromEntries(ITEMS.map(i => [i.name, i]));
export const DECO = [
  { id: 'wp-cream', kind: 'wall', name: '奶油素色壁紙', price: 0, desc: '一開始就有。' },
  { id: 'wp-stripe', kind: 'wall', name: '直條紋壁紙', price: 120, desc: '房間看起來變高了。' },
  { id: 'wp-flower', kind: 'wall', name: '小碎花壁紙', price: 150, desc: '像住在花園裡。' },
  { id: 'wp-star', kind: 'wall', name: '星空壁紙', price: 220, desc: '配檯燈最好看。' },
  { id: 'win-round', kind: 'window', name: '圓窗', price: 0, desc: '一開始就有。' },
  { id: 'win-tall', kind: 'window', name: '落地窗', price: 500, desc: '一整面玻璃，看得到城市。' },
  { id: 'aq-none', kind: 'aqua', name: '一般牆壁', price: 0, desc: '把水族牆收起來，魚會乖乖等你。' },
  { id: 'aq-wall', kind: 'aqua', name: '整面水族牆', price: 900, desc: '一整面牆都是海，住得下十二隻。' },
];
export const SIZES = [{ n: 6, cap: 12 }, { n: 8, cap: 18, price: 250 }, { n: 10, cap: 26, price: 450 }];
export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const fresh = () => ({ v: 1, coins: TRIAL ? 10000 : 0, pets: [], active: 0, foods: {}, items: [], uid: 1, owned: ['wp-cream', 'win-round', 'aq-none'], aqua: 'aq-none', fish: [], tank: {}, fishfood: 0, fid: 1,
  wall: 'wp-cream', window: 'win-round', size: 0, goal: null, q: {}, rounds: 0, day: { key: dayKey(), rounds: 0 }, sound: true, music: true });
// 存錢目標：item:名字、deco:編號、pet:種類、expand
export function goalInfo(id, s = S) { const [k, v] = String(id).split(':');
  if (k === 'item' && Object.hasOwn(ITEM, v)) return { name: v, price: ITEM[v].price, tab: ITEM[v].tank ? 'aqua' : 'items', thumb: v };
  if (k === 'deco') { const d = DECO.find(d => d.id === v); return d && !s.owned.includes(v) ? { name: d.name, price: d.price, tab: d.kind === 'aqua' ? 'aqua' : 'deco', thumb: v } : null; }
  if (k === 'pet' && Object.hasOwn(PETS, v) && !s.pets.some(p => p.kind === v)) return { name: PETS[v], price: PET_PRICE, tab: 'pets', thumb: v };
  if (k === 'expand' && SIZES[s.size + 1]) return { name: '擴建房間', price: SIZES[s.size + 1].price, tab: 'deco', thumb: 'expand' };
  return null; }
export const setGoal = id => { S.goal = S.goal === id ? null : id; save(); };
export const gotGoal = id => { if (S.goal === id) { S.goal = null; save(); } };
const num = (v, d = 0, lo = 0, hi = 1e6) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
// 不管存檔或備份碼裡有什麼，都只留下看得懂的
export function clean(o) {
  const s = fresh(); if (!o || typeof o !== 'object' || o.v !== 1) return null;
  s.coins = Math.floor(num(o.coins)); s.rounds = Math.floor(num(o.rounds)); s.uid = Math.floor(num(o.uid, 1, 1)); s.sound = o.sound !== false; s.music = o.music !== false;
  s.pets = (Array.isArray(o.pets) ? o.pets : []).filter(p => p && Object.hasOwn(PETS, p.kind)).slice(0, 8).map(p => ({
    kind: p.kind, xp: Math.floor(num(p.xp)), lastFed: num(p.lastFed, Date.now(), 0, 1e14), fedKey: String(p.fedKey || '').slice(0, 12), fed: Math.floor(num(p.fed, 0, 0, FULL)),
    x: num(p.x, 0, -5, 5), z: num(p.z, 0, -5, 5), act: ['sleep', 'sit', 'eat'].includes(p.act) ? p.act : null, on: Math.floor(num(p.on)) }));
  s.active = Math.floor(num(o.active, 0, 0, Math.max(0, s.pets.length - 1)));
  for (const f of FOODS) { const n = Math.floor(num(o.foods?.[f.name], 0, 0, 999)); if (n) s.foods[f.name] = n; }
  const ids = new Set();
  s.items = (Array.isArray(o.items) ? o.items : []).filter(i => i && Object.hasOwn(ITEM, i.name) && Number.isInteger(i.uid) && !ids.has(i.uid) && ids.add(i.uid)).slice(0, 200).map(i => ({
    uid: i.uid, name: i.name, placed: !!i.placed, x: num(i.x, 0, -5, 5), y: num(i.y, 1, 0, 3), z: num(i.z, 0, -5, 5), rot: Math.floor(num(i.rot, 0, 0, 3)), wall: ['W', 'N', 'E', 'S'].includes(i.wall) ? i.wall : 'N' }));
  s.uid = Math.max(s.uid, 1 + Math.max(0, ...ids));
  s.owned = [...new Set([...s.owned, ...DECO.map(d => d.id).filter(id => Array.isArray(o.owned) && o.owned.includes(id))])];
  if (s.owned.includes(o.wall) && o.wall.startsWith('wp-')) s.wall = o.wall;
  if (s.owned.includes(o.window) && o.window.startsWith('win-')) s.window = o.window;
  if (s.owned.includes(o.aqua) && o.aqua.startsWith('aq-')) s.aqua = o.aqua;
  const cap = id => id === 'wall' ? (s.owned.includes('aq-wall') ? WALL_CAP : 0) : ITEM[s.items.find(i => String(i.uid) === id)?.name]?.tank || 0; s.fishfood = Math.floor(num(o.fishfood, 0, 0, 999));
  for (const f of (Array.isArray(o.fish) ? o.fish : []).slice(0, MAX_FISH)) { if (!f || !Object.hasOwn(FISH, f.kind)) continue; const t = String(f.tank); if (s.fish.filter(x => x.tank === t).length < cap(t)) s.fish.push({ id: s.fid++, kind: f.kind, tank: t, xp: Math.floor(num(f.xp)) }); }
  for (const t of new Set(s.fish.map(f => f.tank))) { const q = o.tank?.[t] || {}; s.tank[t] = { fed: num(q.fed, Date.now(), 0, 1e14), key: String(q.key || '').slice(0, 12), hold: Number.isFinite(q.hold) ? num(q.hold, 0, 0, 1e12) : null }; }
  s.size = Math.floor(num(o.size, 0, 0, 2));
  if (typeof o.goal === 'string' && goalInfo(o.goal, s)) s.goal = o.goal;
  if (o.q && typeof o.q === 'object') for (const [k, v] of Object.entries(o.q).slice(0, 5000)) if (v && typeof v === 'object')
    s.q[String(k).slice(0, 60)] = { r: Math.floor(num(v.r)), w: v.w ? 1 : 0, b: v.b ? 1 : 0, t: Math.floor(num(v.t)) };
  if (o.day && o.day.key === dayKey()) s.day = { ...s.day, rounds: Math.floor(num(o.day.rounds)), sec: Math.floor(num(o.day.sec ?? num(o.day.rounds) * 300, 0, 0, 86400)), used: Math.floor(num(o.day.used, 0, 0, 86400)), bought: Math.floor(num(o.day.bought, 0, 0, 99)) };
  return s;
}
export let S = fresh(), storageOK = true;
export function load() { try { const raw = localStorage.getItem(KEY); if (raw) S = clean(JSON.parse(raw)) || S; } catch { storageOK = false; } }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); storageOK = true; } catch { storageOK = false; } }
export function trialSkip(d = 3.1) { S.day.rounds = S.day.sec = S.day.used = S.day.bought = 0; for (const k in S.tank) { S.tank[k].fed -= d * DAY; S.tank[k].key = ''; } S.pets.forEach(p => { p.lastFed -= d * DAY; p.fedKey = ''; p.fed = 0; }); save(); }
export function trialGrow() { const top = S.pets.every(p => p.xp >= 18); S.pets.forEach(p => { p.xp = top ? 0 : p.xp >= 6 ? 18 : 6; }); save(); return top; }
export function trialFull() { const c = S.coins; S.coins = 1e6; for (const k in PETS) buyPet(k); useDeco(DECO.find(d => d.id === 'aq-wall')); useDeco(DECO.find(d => d.id === 'win-tall')); const ks = Object.keys(FISH); for (let i = 0; i < 12 && buyFish(ks[i % ks.length]); i++); S.coins = c; save(); }
export function reset() { S = fresh(); save(); }
const sum = str => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(36); };
export function backup() { const b = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(S)))); return `MOCHI.${sum(b)}.${b}`; }
export function restore(code) {
  const [m, h, b] = String(code).replace(/\s+/g, '').split('.');
  if (m !== 'MOCHI' || !b || sum(b) !== h) return false;
  try { const s = clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0))))); if (!s) return false; S = s; save(); return true; } catch { return false; }
}
export const today = () => { if (S.day.key !== dayKey()) S.day = { key: dayKey(), rounds: 0 }; return S.day; };
// 刷題換玩的時間：第一次就答對 30 秒，訂正後答對 15 秒，只有待在房間才會扣。管理員區是同學在玩，預設不限；要示範時從設定打開，重新整理就關
export let LIMIT = !TRIAL;
export const setLimit = v => { LIMIT = v; };
export const playLeft = () => { const d = today(); return Math.max(0, (d.sec || 0) - (d.used || 0)); };
export const addPlay = s => { const d = today(); d.sec = (d.sec || 0) + s; };
export function usePlay() { const d = today(); d.used = (d.used || 0) + 1; if (d.used % 5 === 0 || !playLeft()) save(); return playLeft(); }
export const TIME = { price: 50, sec: 300, max: 2 }; // 用錢買時間，一天有次數限制
export const timeLeft = () => TIME.max - (today().bought || 0);
export function buyTime() { if (!LIMIT || timeLeft() <= 0 || !pay(TIME.price)) return false; const d = today(); d.bought = (d.bought || 0) + 1; addPlay(TIME.sec); save(); return true; }
export const roomOpen = () => LIMIT ? playLeft() > 0 : TRIAL || today().rounds > 0;
// 題庫
export const isSample = () => BANK[0]?.unit === '示範';
export let BANK = [], bankIsDemo = true;
export function parseBank(text) {
  const m = String(text).match(/\[[\s\S]*\]/); let a; try { a = JSON.parse(m ? m[0] : ''); } catch { throw Error('看不懂這段題目，要貼整段 [ … ]'); }
  const out = [];
  a.forEach((q, i) => {
    const bad = r => { throw Error(`第 ${i + 1} 題有問題：${r}`); };
    if (!q || typeof q.q !== 'string' || !q.q.trim()) bad('沒有題目');
    if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 6) bad('選項數量不對');
    const options = q.options.map(o => String(o).trim());
    if (new Set(options).size !== options.length) bad('有兩個一樣的選項');
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= options.length) bad('答案不在選項裡');
    out.push({ key: sum(q.q.trim() + '|' + options[q.answer]), unit: String(q.unit || ''), q: q.q.trim(), options, answer: q.answer, explain: String(q.explain || ''), fig: Object.hasOwn(FIGS, q.fig) ? q.fig : '' });
  });
  if (!out.length) throw Error('裡面沒有題目');
  return out.filter((q, i) => out.findIndex(p => p.key === q.key) === i);
}
export function loadBank(demo) {
  BANK = parseBank(demo); bankIsDemo = true;
  try { const t = localStorage.getItem(BANK_KEY); if (t) { BANK = parseBank(t); bankIsDemo = false; } } catch {}
}
export function setBank(text) { const b = parseBank(text); localStorage.setItem(BANK_KEY, JSON.stringify(b)); BANK = b; bankIsDemo = false; return b.length; }
export function demoBank(demo) { try { localStorage.removeItem(BANK_KEY); } catch {} BANK = parseBank(demo); bankIsDemo = true; }
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function newRound() {
  const st = q => S.q[q.key] || { r: 0, w: 0, t: 0 };
  const wrong = shuffle(BANK.filter(q => st(q).w)).slice(0, 4);
  const rest = shuffle(BANK.filter(q => !wrong.includes(q))).sort((a, b) => st(a).t - st(b).t);
  const list = shuffle([...wrong, ...rest.slice(0, ROUND - wrong.length)]);
  return { list: list.map(q => ({ q, retry: false })), i: 0, right: 0, fixed: 0, earned: 0, paid: today().rounds < PAID_ROUNDS, total: list.length };
}
export const mixOptions = q => shuffle(q.options.map((text, i) => ({ text, ok: i === q.answer })));
export function answer(rd, ok) {
  const cur = rd.list[rd.i], rec = S.q[cur.q.key] || (S.q[cur.q.key] = { r: 0, w: 0, b: 0, t: 0 });
  let gain = 0, fixed = false; if (ok && LIMIT) addPlay(cur.retry ? 15 : 30);
  if (ok) {
    if (cur.retry) gain = 1;                                  // 同一回補答
    else if (rec.w) { fixed = true; rec.w = 0; gain = rec.b ? 3 : 6; rec.b = 1; rd.fixed++; } // 之前錯的弄懂了，大獎每題一次
    else gain = rec.r ? 2 : 3;
    if (!cur.retry) { rec.r++; rd.right++; }
  } else { rec.w = 1; if (!cur.retry) rd.list.push({ q: cur.q, retry: true }); }
  rec.t = S.rounds + 1;
  if (!rd.paid) gain = 0;
  rd.earned += gain; S.coins += gain; save();
  return { gain, fixed };
}
export function finish(rd) {
  const bonus = rd.paid ? (S.rounds === 0 ? PET_PRICE : 5) : 0; // 第一回保證買得起第一隻
  S.coins += bonus; rd.earned += bonus; S.rounds++; today().rounds++; save(); return bonus;
}
// 寵物
export const daysLeft = p => Math.max(0, 3 - Math.floor((Date.now() - p.lastFed) / DAY));
export const isWeak = p => Date.now() - p.lastFed > 3 * DAY;
export const fedToday = p => p.fedKey === dayKey() ? p.fed : 0;
export const stage = p => p.xp >= 18 ? 2 : p.xp >= 6 ? 1 : 0;
export const mood = p => isWeak(p) ? 'weak' : fedToday(p) >= FULL ? 'sleep' : Date.now() - p.lastFed > 2 * DAY || !fedToday(p) ? 'hungry' : 'happy';
export const line = (kind, m) => { const a = LINES[kind][m]; return a[Math.floor(Math.random() * a.length)]; };
export function feed(p, name) {
  if (!S.foods[name] || fedToday(p) >= FULL) return null;
  if (!--S.foods[name]) delete S.foods[name];
  const weak = isWeak(p), before = stage(p);
  p.fed = fedToday(p) + 1; p.fedKey = dayKey(); p.lastFed = Date.now(); if (!weak) p.xp++;
  save(); return { recovered: weak, evolved: stage(p) > before, full: p.fed >= FULL };
}
const pay = n => S.coins >= n && (S.coins -= n, true);
export function buyPet(kind) { if (S.pets.some(p => p.kind === kind) || !pay(PET_PRICE)) return false;
  if (!S.pets.length) S.foods[FOODS[0].name] = (S.foods[FOODS[0].name] || 0) + 1;
  S.pets.push({ kind, xp: 0, lastFed: Date.now(), fedKey: '', fed: 0, x: (S.pets.length - 1) * 1.4 - .7, z: 1.8, act: null, on: 0 }); S.active = S.pets.length - 1; save(); return true; }
export function buyFood(f) { if (!pay(f.price)) return false; S.foods[f.name] = (S.foods[f.name] || 0) + 1; save(); return true; }
export function buyItem(i) { if (S.items.length >= 200 || !pay(i.price)) return false; S.items.push({ uid: S.uid++, name: i.name, placed: false, x: 0, y: 1, z: 0, rot: 0, wall: 'N' }); save(); return true; }
export function useDeco(d) { if (!S.owned.includes(d.id)) { if (!pay(d.price)) return false; S.owned.push(d.id); } S[d.kind] = d.id; if (d.kind === 'aqua') holdTank('wall', d.id !== 'aq-wall'); save(); return true; }
export function expand() { const n = SIZES[S.size + 1]; if (!n || !pay(n.price)) return false; S.size++; save(); return true; }

// 水生寵物：先有魚缸才能養；一缸一起餵，一天一次；三天沒吃會沒力氣，餵一次就好；收進抽屜時時間暫停
export const FISH = { gold: { name: '金魚', price: 30, desc: '游來游去，尾巴很忙。' }, clown: { name: '小丑魚', price: 45, desc: '白條紋是牠的圍巾。' }, puffer: { name: '河豚', price: 60, desc: '沒有生氣，只是圓。' }, jelly: { name: '水母', price: 75, desc: '一張一合，慢慢飄。' }, turtle: { name: '小海龜', price: 100, desc: '游得慢，但不著急。' } };
export const WALL_CAP = 12, MAX_FISH = 60, FISHFOOD = { name: '魚飼料', price: 15, n: 5, desc: '一罐可以餵五次，一次餵一整缸。' };
export const tanks = () => [...S.items.filter(i => ITEM[i.name].tank).map(i => ({ id: String(i.uid), name: i.name, cap: ITEM[i.name].tank, on: i.placed })), ...(S.owned.includes('aq-wall') ? [{ id: 'wall', name: '整面水族牆', cap: WALL_CAP, on: S.aqua === 'aq-wall' }] : [])];
export const fishIn = id => S.fish.filter(f => f.tank === String(id));
export const roomyTank = () => S.fish.length < MAX_FISH ? tanks().sort((a, b) => b.on - a.on).find(t => fishIn(t.id).length < t.cap) : null;
const age = t => t ? (t.hold ?? Date.now() - t.fed) : 0;
export const tankWeak = id => age(S.tank[id]) > 3 * DAY, tankLeft = id => Math.max(0, 3 - Math.floor(age(S.tank[id]) / DAY)), tankFed = id => S.tank[id]?.key === dayKey();
export const hungryTanks = () => tanks().filter(t => t.on && fishIn(t.id).length && !tankFed(t.id));
export function holdTank(id, off) { const t = S.tank[id]; if (!t) return; if (off) t.hold ??= Date.now() - t.fed; else if (t.hold != null) { t.fed = Date.now() - t.hold; t.hold = null; } }
export function buyFish(kind) { const t = roomyTank(), f = FISH[kind]; if (!t || !f || !pay(f.price)) return null; if (!S.fish.length) S.fishfood += 2; if (!S.tank[t.id]) S.tank[t.id] = { fed: Date.now(), key: '', hold: t.on ? null : 0 }; S.fish.push({ id: S.fid++, kind, tank: t.id, xp: 0 }); save(); return t; }
export function buyFishFood() { if (S.fishfood > 990 || !pay(FISHFOOD.price)) return false; S.fishfood += FISHFOOD.n; save(); return true; }
export function feedTank(id) { id = String(id); const fs = fishIn(id), t = S.tank[id]; if (!fs.length || !t) return 'empty'; if (tankFed(id)) return 'full'; if (!S.fishfood) return 'none'; const weak = tankWeak(id); S.fishfood--; t.fed = Date.now(); t.key = dayKey(); if (t.hold != null) t.hold = 0; if (!weak) fs.forEach(f => f.xp++); save(); return { recovered: weak }; }
export const movable = id => S.fish.find(f => f.tank !== String(id)); // 從別缸搬一隻過來
export function moveFish(id) { id = String(id); const t = tanks().find(t => t.id === id), f = movable(id); if (!t || !f || fishIn(id).length >= t.cap) return null; const from = S.tank[f.tank]; if (!S.tank[id] || !fishIn(id).length) S.tank[id] = { fed: Date.now() - age(from), key: from?.key || '', hold: null }; f.tank = id; save(); return f; }
