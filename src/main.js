import { voice } from './voice.js';
import * as M from './music.js';
import * as G from './game.js';
import * as R3 from './scene.js';
const $ = s => document.querySelector(s), ui = $('#ui'), DEMO = $('#question-bank').textContent;
// 文字一律用 textContent 放，題庫裡就算有奇怪符號也只是字
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k === 'on') e.addEventListener('click', v); else if (k === 'cls') e.className = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); } e.append(...kids.flat().filter(x => x != null && x !== false)); return e; };
const coin = () => el('i', { cls: 'coin' });
let view = 'home', shopTab = 'pets', shopSel = null, shown = 0, T = {}, rd = null, bubbleFor = null, bubbleT = 0, sel = null, pulling = false, timer = 0;

function beep(seq) { if (!G.S.sound) return; try { const ac = M.ctx(); seq.forEach(([f, at, d = .12]) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.14, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); }); } catch {} }
const SND = { ok: [[660, 0], [880, .09, .2]], no: [[300, 0, .18]], buy: [[520, 0], [700, .08], [1040, .16, .22]], pop: [[480, 0, .08]], up: [[523, 0], [659, .1], [784, .2], [1047, .3, .4]] };

let toastT; function toast(t) { const x = $('#toast'); x.textContent = t; x.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { x.hidden = true; }, 2600); }
function say(i, text) { bubbleFor = i; bubbleT = performance.now() + 3400; $('#bubble').textContent = text; }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let cT;
function coins() { const b = $('#coins b'), to = G.S.coins, from = shown; cancelAnimationFrame(cT); shown = to; if (calm || from === to) { b.textContent = to; return; } const t0 = performance.now(); const step = n => { const q = Math.min(1, (n - t0) / 600); b.textContent = Math.round(from + (to - from) * (1 - (1 - q) ** 3)); if (q < 1) cT = requestAnimationFrame(step); }; cT = requestAnimationFrame(step); }
// 金幣從答案飛到左上角
function flyCoins(src, n) { if (calm || !n) return; const a = src.getBoundingClientRect(), z = $('#coins .coin').getBoundingClientRect(), k = Math.min(7, Math.max(3, Math.round(n / 2)));
  for (let i = 0; i < k; i++) { const c = coin(); c.classList.add('fly'); document.body.append(c); const x = a.left + a.width / 2, y = a.top + a.height / 2, dx = (Math.random() - .5) * 130, dy = -30 - Math.random() * 70; c.animate([{ transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x + dx}px,${y + dy}px) scale(1.15)`, opacity: 1, offset: .35, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: `translate(${z.left}px,${z.top}px) scale(.8)`, opacity: 1 }], { duration: 760, delay: i * 55, fill: 'both', easing: 'ease-out' }).finished.then(() => { c.remove(); $('#coins').animate([{ transform: 'scale(1.08)' }, { transform: 'none' }], 160); }, () => c.remove()); } }
function onFrame() { const b = $('#bubble'); if (bubbleFor == null || performance.now() > bubbleT || (view !== 'home' && view !== 'room')) { b.hidden = true; bubbleFor = null; return; } const p = R3.petPoint(bubbleFor); if (!p) { b.hidden = true; return; } b.hidden = false; const x = Math.max(b.offsetWidth / 2 + 8, Math.min(innerWidth - b.offsetWidth / 2 - 8, p.x)); b.style.transform = `translate(${x}px,${Math.max(76, p.y - 12)}px) translate(-50%,-100%)`; }
let toy = false, toyN = 0, criedAt = 0; // 連點的時候不要疊成一團
function cry(kind, mood, wait = 0) { if (!G.S.sound || performance.now() - criedAt < 220) return; criedAt = performance.now(); try { const ac = M.ctx(); voice(ac, ac.destination, kind, mood, ac.currentTime + wait + .02); } catch {} }
// 彩蛋：晚上摸老鼠，每十次裡隨便挑一次，換成一段錄音
let eggBuf = null, eggN = 0, eggAt = Math.floor(Math.random() * 10);
function egg() { const raw = globalThis.MOCHI_EGG; if (!raw || !R3.isNight() || !G.S.sound || performance.now() < criedAt) return false; const hit = eggN === eggAt; if (++eggN === 10) { eggN = 0; eggAt = Math.floor(Math.random() * 10); }
  try { const ac = M.ctx(); eggBuf ||= new Promise((ok, no) => ac.decodeAudioData(Uint8Array.from(atob(raw), c => c.charCodeAt(0)).buffer, ok, no)); if (!hit) return false;
    criedAt = performance.now() + 1500; eggBuf.then(b => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = .6; s.connect(g).connect(ac.destination); s.start(); criedAt = performance.now() + b.duration * 1000; }).catch(() => { eggBuf = null; }); return true; } catch { return false; } }
const petLine = i => { const p = G.S.pets[i]; if (!p) return; const m = p.act === 'sleep' ? 'sleep' : G.mood(p); say(i, G.line(p.kind, m)); cry(p.kind, m); };

function go(v) { clearInterval(timer); pulling = false; view = v; sel = null; toy = false; $('#bubble').hidden = true; bubbleFor = null; render(); M.music(G.S.music, v === 'quiz'); }
function render() {
  coins(); const h = new Date().getHours(); document.body.classList.toggle('night', view === 'room' && (globalThis.MOCHI_NIGHT ?? (h >= 18 || h < 6)));
  $('#where').textContent = { home: G.ADMIN ? '測試區' : G.TRIAL ? '麻糬小屋（試玩）' : '麻糬小屋', quiz: '刷題', shop: '商城', room: '房間', set: '設定' }[view]; $('#where').className = view === 'room' ? 'on3d' : '';
  $('#tabs').hidden = view === 'quiz' && rd && rd.i < rd.list.length;
  $('#tabs').replaceChildren(...[['home', '我的家'], ['quiz', '刷題'], ['shop', '商城'], ['room', '房間']].map(([k, n]) => el('button', { on: () => { SNDpop(); if (k === 'quiz') rd = null; go(k); }, 'aria-current': view === k ? 'page' : null }, n)));
  const mode = view === 'home' ? 'home' : view === 'room' ? 'room' : 'off'; R3.setMode(mode); $('#cv').style.visibility = mode === 'off' && view !== 'shop' ? 'hidden' : 'visible'; $('#cv').style.pointerEvents = view === 'shop' ? 'none' : ''; document.body.dataset.view = view;
  ui.replaceChildren(); ({ home, quiz, shop, room, set: settings })[view]();
}
const SNDpop = () => beep(SND.pop);

function home() {
  const S = G.S, p = S.pets[S.active];
  if (!p) { const can = S.coins >= G.PET_PRICE; ui.append(el('div', { cls: 'homebox' }, el('h2', {}, can ? '錢夠了，去帶一隻回家！' : '這個位子在等一隻寵物'), el('p', {}, can ? '貓、狗、兔子、老鼠，選你最喜歡的。' : '練完第一回，就買得起第一隻。'), el('button', { cls: 'big', on: () => { shopTab = 'pets'; rd = null; go(can ? 'shop' : 'quiz'); } }, can ? '去商城' : '開始刷題'), fishBar())); return; }
  const goal = S.goal && G.goalInfo(S.goal), n = G.fedToday(p), full = n >= G.FULL, weak = G.isWeak(p), left = G.daysLeft(p), name = G.PETS[p.kind], next = [6, 18][G.stage(p)];
  const foods = G.FOODS.filter(f => S.foods[f.name]);
  const status = weak ? `${name}營養不良了，餵一次就會好` : full ? `${name}吃飽了，今天打烊` : n ? `${name}還吃得下` : `${name}在等飯吃`;
  const sub = weak ? '變扁的時候不會長大，但牠不會怪你。' : full ? '明天再來餵牠。' : left <= 1 ? '一天內要餵，不然會營養不良。' : `${left} 天內餵一次就好。`;
  if (goal) ui.append(el('button', { cls: 'goal', on: () => { shopTab = goal.tab; shopSel = S.goal; rd = null; go('shop'); } }, el('img', { src: T[goal.thumb], alt: '' }), el('span', {}, el('b', {}, S.coins >= goal.price ? `${goal.name}買得起了！` : `存錢買${goal.name}`), el('span', { cls: 'bar' }, el('i', { style: `width:${Math.min(100, S.coins / goal.price * 100)}%` })), el('small', {}, `${Math.min(S.coins, goal.price)}／${goal.price}`))));
  ui.append(el('div', { cls: 'homebox' },
    S.pets.length > 1 && el('div', { cls: 'pets' }, S.pets.map((q, i) => el('button', { 'aria-pressed': String(i === S.active), on: () => { S.active = i; G.save(); go('home'); petLine(i); } }, G.PETS[q.kind]))),
    el('h2', {}, status), el('div', { cls: 'dots', title: `今天吃了 ${n} 份` }, [0, 1, 2].map(i => el('i', { cls: i < n ? 'on' : '' }))),
    el('p', {}, sub + (next && !weak ? ` 再吃 ${next - p.xp} 份會長大。` : '')),
    !full && (foods.length ? el('div', { cls: 'row' }, foods.map(f => el('button', { cls: 'food', on: () => feed(f.name) }, el('img', { src: T[f.name], alt: '' }), `${f.name} ×${S.foods[f.name]}`))) : el('button', { cls: 'big', on: () => { const poor = S.coins < G.FOODS[0].price; shopTab = 'food'; rd = null; go(poor ? 'quiz' : 'shop'); } }, S.coins < G.FOODS[0].price ? '刷題賺飼料錢' : '去買飼料')),
    full && el('button', { cls: 'big', on: () => go('room') }, '去房間玩'), fishBar()));
}
// 首頁一次餵全部的魚缸
function fishBar() { const h = G.hungryTanks(); if (!h.length) return null; const weak = h.some(t => G.tankWeak(t.id)); return el('div', { cls: 'row fishbar' }, el('button', { cls: 'ghost', on: () => { let n = 0; for (const t of h) if (typeof G.feedTank(t.id) === 'object') n++; if (!n) { beep(SND.no); shopTab = 'aqua'; shopSel = 'fishfood'; const poor = G.S.coins < G.FISHFOOD.price; go(poor ? 'quiz' : 'shop'); return toast(poor ? '先刷題賺魚飼料錢' : '飼料沒了，先買一罐'); } beep(SND.pop); toast(n < h.length ? `餵了 ${n} 缸，飼料不夠了` : '每一缸都吃飽了'); go('home'); } }, weak ? '魚沒力氣了，快去餵魚' : `餵魚（${h.length} 缸還沒吃）`)); }
function feed(name, roomPet) { const i = roomPet ?? G.S.active, p = G.S.pets[i], r = G.feed(p, name); if (!r) return false; beep(r.evolved || r.recovered ? SND.up : SND.pop);
  if (view === 'home') { R3.dropFood(name, r); ui.replaceChildren(); home(); } else R3.petMunch(i, r);
  cry(p.kind, r.full ? 'full' : 'happy', view === 'home' ? 1.5 : .4); say(i, G.line(p.kind, r.full ? 'full' : 'happy')); if (r.recovered) toast(`${G.PETS[p.kind]}澎回來了！`); else if (r.evolved) toast(`${G.PETS[p.kind]}長大了！`); return true; }

// 題目裡的 {1/3} 排成直的分數；圖都是程式內建的，貼上來的題目只能點名用哪一張
const rich = t => String(t).split(/(\{[^{}/]+\/[^{}/]+\})/).map(p => { const m = p.match(/^\{(.+)\/(.+)\}$/); return m ? el('span', { cls: 'frac', role: 'img', 'aria-label': `${m[2]} 分之 ${m[1]}` }, el('i', {}, m[1]), el('i', {}, m[2])) : p; });
const figure = q => { if (!q.fig) return null; const d = el('div', { cls: 'fig' }); d.innerHTML = G.FIGS[q.fig]; return d; };
function quiz() {
  if (!rd) { const d = G.today(), wrong = G.BANK.filter(q => G.S.q[q.key]?.w).length, paid = d.rounds < G.PAID_ROUNDS;
    ui.append(el('section', { cls: 'sheet' }, el('div', { cls: 'wrap done' }, el('h1', {}, paid ? '來練一回吧' : '今天的錢賺滿了'), el('p', {}, paid ? `一回 ${Math.min(G.ROUND, G.BANK.length)} 題。今天練了 ${d.rounds} 回，前 ${G.PAID_ROUNDS} 回有錢拿。` : '還想練可以繼續，只是不會再發錢。去陪寵物也很好。'), wrong > 0 && el('p', {}, `有 ${wrong} 題之前答錯，這次弄懂會拿到比較多錢。`), G.isSample() && el('p', {}, '現在放的是示範題，課本題目可以從設定換上去。'), el('button', { cls: 'big', on: () => { rd = G.newRound(); render(); } }, '開始'))));
    return; }
  if (rd.i >= rd.list.length) return result();
  const cur = rd.list[rd.i], opts = G.mixOptions(cur.q), wrongBefore = !cur.retry && G.S.q[cur.q.key]?.w; let done = false;
  const after = el('div'), btns = opts.map(o => el('button', { cls: 'opt', on: () => pick(o) }, el('span', {}, rich(o.text))));
  ui.append(el('section', { cls: 'sheet' }, el('div', { cls: 'wrap' }, el('div', { cls: 'meta' }, el('span', { cls: cur.retry || wrongBefore ? 'tag' : '' }, cur.retry ? '再試一次剛剛錯的' : wrongBefore ? '之前答錯過，弄懂拿大獎' : cur.q.unit), el('span', {}, `${rd.i + 1}／${rd.list.length}`)), el('div', { cls: 'bar' }, el('i', { style: `width:${rd.i / rd.list.length * 100}%` })), el('h1', { cls: 'q' }, rich(cur.q.q)), figure(cur.q), el('div', { cls: 'opts' }, btns), after)));
  function pick(o) { if (done) return; done = true; const r = G.answer(rd, o.ok); coins(); beep(o.ok ? SND.ok : SND.no); if (r.gain) flyCoins(btns[opts.indexOf(o)], r.gain);
    btns.forEach((b, i) => { b.disabled = true; b.classList.add(opts[i].ok ? 'ok' : opts[i] === o ? 'no' : 'dim'); });
    const nx = el('button', { cls: 'big', on: () => { rd.i++; if (rd.i >= rd.list.length) rd.bonus = G.finish(rd); render(); } }, '下一題');
    after.className = 'after'; after.append(el('div', {}, el('b', {}, o.ok ? (r.fixed ? '你把它弄懂了！' : '答對了') : '差一點，看一下為什麼', r.gain ? el('span', {}, `　+${r.gain} `, coin()) : null), el('span', {}, rich(cur.q.explain))), nx);
    if (!o.ok) { let s = 3; nx.disabled = true; nx.textContent = `看一下 ${s}`; timer = setInterval(() => { if (--s) nx.textContent = `看一下 ${s}`; else { clearInterval(timer); nx.disabled = false; nx.textContent = '下一題'; } }, 1000); }
    after.scrollIntoView({ block: 'end', behavior: 'smooth' }); }
}
function result() { const first = G.S.pets.length === 0; beep(SND.up); if (rd.bonus && !rd.shown) { rd.shown = true; setTimeout(() => { const s = ui.querySelector('.sum'); if (s) flyCoins(s, 14); }, 250); }
  ui.append(el('section', { cls: 'sheet' }, el('div', { cls: 'wrap done' }, el('h1', {}, rd.fixed ? `弄懂了 ${rd.fixed} 題以前不會的！` : '練完一回了！'), el('div', { cls: 'sum' }, coin(), `+${rd.earned}`), el('p', {}, `第一次就答對 ${rd.right} 題，共 ${rd.total} 題。${rd.bonus ? `練完獎金 ${rd.bonus} 已經算進去。` : ''}${G.LIMIT ? `房間可以玩 ${mmss(G.playLeft())}。` : G.today().rounds === 1 ? '今天的房間開門了。' : ''}`),
    el('div', { cls: 'row' }, el('button', { cls: 'big', on: () => { shopTab = 'pets'; rd = null; go(first ? 'shop' : 'room'); } }, first ? '去選第一隻寵物' : '去房間'), el('button', { cls: 'ghost', on: () => { rd = null; go('quiz'); } }, '再練一回'))))); }

const NOTE = { cat: '愛理不理，其實很黏。', dog: '看到你就搖尾巴。', rabbit: '有點害羞，用跳的。', mouse: '小小一隻，什麼都想囤。' };
const PLAY = { 玩具箱: '擺進房間點它，可以拿逗貓棒', 雲朵小床: '寵物拖上去會睡覺', 木頭小椅子: '寵物拖上去會坐好', 搖搖椅: '寵物拖上去會坐好', 陶瓷寵物碗: '寵物拖過來會吃飼料', 星星檯燈: '會發光，晚上更亮', 月亮吊燈: '會發光，晚上更亮', 圓圓小魚缸: '晚上會發藍光', 高高圓柱缸: '晚上會發藍光', 淺寬大魚缸: '晚上會發藍光' };
const itemGood = i => ({ id: 'item:' + i.name, kind: 'item', key: i.name, name: i.name, desc: i.desc, play: PLAY[i.name], price: i.price, n: G.S.items.filter(x => x.name === i.name).length, unit: '件' });
const fishGoods = () => { const have = G.tanks().length, space = G.roomyTank(); return Object.entries(G.FISH).map(([k, f]) => ({ id: 'fish:' + k, kind: 'fish', key: k, name: f.name, desc: f.desc, price: f.price, n: G.S.fish.filter(x => x.kind === k).length, unit: '隻', noGoal: true, state: space ? '' : have ? '魚缸住滿了' : '先買魚缸' })); };
const decoGood = d => ({ id: 'deco:' + d.id, kind: 'deco', key: d.id, d, name: d.name, desc: d.desc, price: d.price, state: G.S[d.kind] === d.id ? '使用中' : '', owned: G.S.owned.includes(d.id) });
// 把四個櫃子的東西變成同一種格式
function goods() { const S = G.S;
  if (shopTab === 'pets') return [...Object.keys(G.PETS).map(k => ({ id: 'pet:' + k, kind: 'pet', key: k, name: G.PETS[k], desc: NOTE[k], price: G.PET_PRICE, state: S.pets.some(p => p.kind === k) ? '已經在家了' : '' })), ...fishGoods()];
  if (shopTab === 'food') return G.FOODS.map(f => ({ id: 'food:' + f.name, kind: 'food', key: f.name, name: f.name, desc: f.desc, price: f.price, n: S.foods[f.name] || 0, unit: '份', noGoal: true }));
  if (shopTab === 'items') return G.ITEMS.filter(i => !i.tank).map(itemGood);
  if (shopTab === 'aqua') { return [...G.ITEMS.filter(i => i.tank).map(itemGood), ...G.DECO.filter(d => d.kind === 'aqua' && (d.price || S.owned.includes('aq-wall'))).map(decoGood), ...fishGoods(), { id: 'fishfood', kind: 'fishfood', key: 'fishfood', name: G.FISHFOOD.name, desc: G.FISHFOOD.desc, price: G.FISHFOOD.price, n: S.fishfood, unit: '次份', noGoal: true }]; }
  const nx = G.SIZES[S.size + 1]; return [...(nx ? [{ id: 'expand', kind: 'expand', key: 'expand', name: `擴建到 ${nx.n}×${nx.n}`, desc: `家具可以放到 ${nx.cap} 件。`, price: nx.price }] : []), ...G.DECO.filter(d => d.kind !== 'aqua').map(decoGood)]; }
function buy(g, btn) { const S = G.S;
  if (!g.owned && S.coins < g.price) { beep(SND.no); btn.animate?.([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 180); return toast(`還差 ${g.price - S.coins}，再練一下就有了`); }
  if (g.kind === 'pet') { const first = !S.pets.length; if (!G.buyPet(g.key)) return; G.gotGoal(g.id); beep(SND.up); shopSel = null; go('home'); R3.petReact(); say(S.active, G.line(g.key, 'happy')); cry(g.key, 'happy', .75); toast(first ? '歡迎回家！送你一份飼料' : '歡迎回家！'); return; }
  if (g.kind === 'fish') { const first = !S.fish.length, t = G.buyFish(g.key); if (!t) return; coins(); beep(SND.up); toast(`${g.name}住進${t.name}了${first ? '，送你兩次份的飼料' : ''}`); drawShop(true); R3.showBuy(); return; }
  const was = g.owned, ok = g.kind === 'fishfood' ? G.buyFishFood() : g.kind === 'food' ? G.buyFood(G.FOODS.find(f => f.name === g.key)) : g.kind === 'item' ? G.buyItem(G.ITEM[g.key]) : g.kind === 'expand' ? G.expand() : G.useDeco(g.d); if (!ok) { beep(SND.no); return toast('抽屜塞滿 200 件了，買不下囉'); }
  G.gotGoal(g.id); coins(); beep(SND.buy); toast(g.kind === 'food' || g.kind === 'fishfood' ? `${g.name}買好了` : g.kind === 'item' && G.ITEM[g.key].tank ? '魚缸買好了，往下滑就能挑魚' : g.kind === 'item' ? `${g.name}放進房間的抽屜了` : g.kind === 'expand' ? '房間變大了！' : was ? `換成${g.name}了` : `${g.name}裝好了！`);
  if (g.kind === 'expand') shopSel = null; drawShop(g.kind !== 'expand'); R3.showBuy(); }
function shop() { ui.append(el('section', { cls: 'window' }), el('section', { cls: 'sheet shelf' })); drawShop(); }
function drawShop(keep) { const S = G.S, list = goods(), g = list.find(x => x.id === shopSel) || list.find(x => !x.state) || list[0]; shopSel = g.id; const win = ui.querySelector('.window'), shelf = ui.querySelector('.shelf'), top = shelf.scrollTop, poor = !g.owned && S.coins < g.price, goal = S.goal === g.id;
  const b = g.kind === 'fish' && g.state ? el('button', { cls: 'big', on: () => { SNDpop(); shopTab = 'aqua'; shopSel = 'item:圓圓小魚缸'; drawShop(); ui.querySelector('.shelf').scrollTop = 0; } }, g.state === '先買魚缸' ? '先去買魚缸' : '住滿了，再買一個缸') : g.state ? el('button', { cls: 'big have', disabled: true }, g.state) : el('button', { cls: 'big' + (poor ? ' short' : ''), style: poor ? `--p:${S.coins / g.price * 100}%` : null, on: () => buy(g, b) }, el('span', {}, g.owned ? '換上' : [coin(), ` ${g.price}`, poor ? '' : '　買下']));
  win.replaceChildren(el('div', { cls: 'info' }, el('h2', {}, g.name), el('p', {}, g.desc + (g.play ? ` ${g.play}。` : '') + (g.n ? ` 你有 ${g.n} ${g.unit}。` : '') + (g.kind === 'deco' || g.kind === 'expand' ? ' 現在看到的是你的房間裝上去的樣子。' : '')), el('div', { cls: 'row' }, b, !g.state && !g.owned && !g.noGoal && poor && el('button', { cls: 'ghost', 'aria-pressed': String(goal), on: () => { SNDpop(); G.setGoal(g.id); toast(goal ? '取消目標了' : `目標：${g.name}，首頁看得到進度`); drawShop(true); } }, goal ? '目標中 ✓' : '設為目標'))));
  shelf.replaceChildren(el('div', { cls: 'shoptabs' }, [['pets', '寵物'], ['food', '飼料'], ['items', '家具'], ['deco', '裝潢'], ['aqua', '水族']].map(([k, n]) => el('button', { 'aria-pressed': String(shopTab === k), on: () => { SNDpop(); shopTab = k; shopSel = null; drawShop(); ui.querySelector('.shelf').scrollTop = 0; } }, n))),
    el('div', { cls: 'grid' }, list.map((x, i) => { const cant = !x.owned && !x.state && S.coins < x.price; return el('button', { cls: 'card' + (x.id === g.id ? ' on' : ''), style: `--i:${keep ? 0 : Math.min(i, 9)}`, 'aria-pressed': String(x.id === g.id), on: () => { if (x.id === shopSel) return; SNDpop(); shopSel = x.id; drawShop(true); } }, el('img', { src: T[x.key], alt: '', cls: x.kind === 'deco' || x.kind === 'expand' ? 'fill' : '' }), el('b', {}, x.name), el('span', { cls: 'price' + (cant ? ' cant' : '') }, x.state || (x.owned ? '有了' : [coin(), ` ${x.price}`])), x.n ? el('em', {}, `${x.n}`) : null, S.goal === x.id && el('em', { cls: 'aim' }, '目標')); })));
  shelf.classList.toggle('still', !!keep); shelf.scrollTop = top; const r = win.getBoundingClientRect(), f = win.querySelector('.info').getBoundingClientRect(); R3.setArea({ x: r.left, y: r.top + 60, w: r.width, h: Math.max(120, f.top - r.top - 66) }); R3.showcase(g.kind, g.key); }
addEventListener('resize', () => { if (view === 'shop') drawShop(true); });

function room() {
  if (!G.roomOpen()) { ui.append(el('div', { cls: 'lock' }, el('div', {}, el('h2', {}, G.LIMIT && G.today().used ? '寵物們去休息了' : '房間還沒開門'), el('p', {}, G.LIMIT ? '答對一題，房間開 30 秒。一回全對就是 5 分鐘。' : '今天先練完一回，就可以進去佈置。'), el('button', { cls: 'big', on: () => { rd = null; go('quiz'); } }, '去刷題'),
    G.LIMIT && (G.timeLeft() > 0 ? el('button', { cls: 'ghost', style: 'margin-top:10px', on: () => { if (G.buyTime()) { beep(SND.buy); go('room'); toast(`多玩 ${G.TIME.sec / 60} 分鐘，今天還能買 ${G.timeLeft()} 次`); } else { beep(SND.no); toast(`錢不夠，還差 ${G.TIME.price - G.S.coins} 元`); } } }, `花 ${G.TIME.price} 元玩 ${G.TIME.sec / 60} 分鐘（今天剩 ${G.timeLeft()} 次）`) : el('p', { style: 'margin-top:10px' }, '今天買時間的次數用完了，刷題還可以再玩。'))))); $('#cv').style.pointerEvents = 'none'; return; }
  $('#cv').style.pointerEvents = ''; tray(); if (G.LIMIT) clock();
}
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function clock() { const show = () => { $('#where').textContent = `房間　還能玩 ${mmss(G.playLeft())}`; }; let late = 0; show(); clearInterval(timer);
  timer = setInterval(() => { if (document.hidden) return; const left = G.usePlay(); show(); if (left === 60) toast('再一分鐘，寵物們就要休息了'); if (left > 0) return; if ((pulling || R3.busy()) && ++late < 8) return; go('room'); }, 1000); } // 手上還拿著東西就等她放下
function tray() {
  if (pulling) return; // 正在拖的時候不能拆掉抽屜，手指會斷掉
  if (view !== 'room' || !G.roomOpen()) return; ui.querySelector('.tray')?.remove(); const S = G.S; let box;
  if (sel && (sel.sea || G.ITEM[sel.name].tank)) { const id = sel.sea ? 'wall' : String(sel.uid), t = G.tanks().find(t => t.id === id), fs = G.fishIn(id), fed = G.tankFed(id), act = (r, id) => { if (r === 'none') { beep(SND.no); shopTab = 'aqua'; shopSel = 'fishfood'; go('shop'); toast('飼料沒了，先買一罐'); return; } if (typeof r !== 'object') return; beep(r.recovered ? SND.up : SND.pop); R3.feedFx(id, r); toast(r.recovered ? '大家又有力氣游了！' : '整缸都吃到了'); tray(); };
    box = el('div', { cls: 'tray' }, el('header', {}, el('span', {}, `${t.name}　${fs.length}／${t.cap} 隻`), el('span', {}, !fs.length ? '還沒有住戶' : G.tankWeak(id) ? '沒力氣了，餵一次就好' : fed ? '今天吃飽了' : `${Math.max(1, G.tankLeft(id))} 天內要餵`)), el('div', { cls: 'row', style: 'padding:8px 0' },
      fs.length > 0 && !fed && el('button', { cls: 'ghost', on: () => act(G.feedTank(id), id) }, `餵魚（剩 ${G.S.fishfood} 次）`), fs.length < t.cap && el('button', { cls: 'ghost', on: () => { SNDpop(); shopTab = 'aqua'; shopSel = 'fish:gold'; go('shop'); } }, '買魚'), fs.length < t.cap && G.movable(id) && el('button', { cls: 'ghost', on: () => { const f = G.moveFish(id); if (!f) return; SNDpop(); R3.syncFish(); toast(`${G.FISH[f.kind].name}搬過來了`); tray(); } }, '從別缸搬一隻'), !sel.sea && el('button', { cls: 'ghost', on: () => { SNDpop(); R3.storeSel(); } }, '收進抽屜'))); }
  else if (toy) { const cat = S.pets.find(p => p.kind === 'cat'); box = el('div', { cls: 'tray' }, el('header', {}, el('span', {}, !cat ? '貓還沒來，先陪其他寵物玩' : G.isWeak(cat) ? '貓沒力氣玩，先餵牠一次' : '手指拖著羽毛跑'), el('span', { id: 'caught' }, toyN ? `撲到 ${toyN} 次` : '兩隻手指可以縮放')), el('div', { cls: 'row', style: 'padding:8px 0' }, el('button', { cls: 'ghost', on: () => { SNDpop(); toy = false; const n = R3.endToy(); if (n) toast(`今天玩得好開心，撲到 ${n} 次`); tray(); } }, '放回玩具箱'))); }
  else if (sel) { const wall = G.ITEM[sel.name].layer === 'wall'; box = el('div', { cls: 'tray' }, el('header', {}, el('span', {}, sel.name), el('span', {}, wall ? '可以拖到別面牆' : '拖著走就能搬家')), el('div', { cls: 'row', style: 'padding:8px 0' }, sel.name === '玩具箱' && el('button', { cls: 'ghost', on: () => { SNDpop(); const id = sel.uid; toy = true; toyN = 0; R3.startToy(id); tray(); } }, '拿逗貓棒'), !wall && el('button', { cls: 'ghost', on: () => { SNDpop(); R3.rotateSel(); } }, '轉一下'), el('button', { cls: 'ghost', on: () => { SNDpop(); R3.storeSel(); } }, '收進抽屜'))); }
  else { const g = {}; S.items.filter(i => !i.placed).forEach(i => (g[i.name] ||= []).push(i.uid)); const names = Object.keys(g);
    box = el('div', { cls: 'tray' }, el('header', {}, el('span', {}, `擺了 ${R3.placedCount()}／${R3.cap()} 件`), R3.placedCount() > 1 && el('button', { on: () => { SNDpop(); R3.tidy(); tray(); toast('排整齊了'); } }, '一鍵整理')), el('div', { cls: 'chips' }, names.length ? names.map(n => chip(n, g[n])) : el('span', { cls: 'empty' }, S.items.length ? '抽屜空了，東西都在房間裡。' : '抽屜是空的，去商城買第一件家具吧。'))); }
  ui.append(box);
}
function chip(name, uids) { const b = el('button', { cls: 'chip', 'aria-label': `放 ${name}` }, el('img', { src: T[name], alt: '', draggable: false }), uids.length > 1 ? el('em', {}, `${uids.length}`) : null); let s = null;
  const full = o => { if (o === 'full') { beep(SND.no); toast('放不下了，先收幾件或擴建'); } };
  b.addEventListener('pointerdown', e => { s = { id: e.pointerId, x: e.clientX, y: e.clientY, d: false }; try { b.setPointerCapture(e.pointerId); } catch {} });
  // 往上拖就把家具拉出來；左右滑還是捲動抽屜
  b.addEventListener('pointermove', e => { if (!s || s.d || s.id !== e.pointerId) return; if (s.y - e.clientY > 16) { s.d = true; pulling = true; const id = e.pointerId; const mv = v => v.pointerId === id && R3.trayMove(id, v.clientX, v.clientY), up = v => { if (v.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); R3.trayUp(id); pulling = false; tray(); }; const o = R3.dragFromTray(uids[0], id, e.clientX, e.clientY); if (!o || o === 'full') { pulling = false; return full(o); } addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); } });
  b.addEventListener('pointercancel', () => { s = null; }); b.addEventListener('click', () => { if (s?.d) return; SNDpop(); full(R3.putItem(uids[0])); }); return b; }

// 管理員入口：只存密碼的指紋。這只是門簾，不是保險箱，測試區裡沒有祕密
const PASS = '0790e757f640108f0a7c3cd9671adba4709028ea230a83fce74dc7544db9771b';
async function passOK(t) { const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(t), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('mochi-house'), iterations: 300000 }, k, 256); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') === PASS; }
function adminBox(box) { const i = el('input', { type: 'password', placeholder: '密碼', 'aria-label': '管理員密碼', autocomplete: 'off', autocapitalize: 'none', enterkeyhint: 'go' }); let busy = false;
  const enter = async () => { if (busy || !i.value.trim()) return; busy = true; let ok = false; try { ok = await passOK(i.value.trim().toLowerCase()); } catch {} busy = false; if (!ok) { beep(SND.no); i.value = ''; return toast('密碼不對'); } try { localStorage.setItem('mochi-admin', PASS); } catch {} location.href = 'test/'; };
  i.addEventListener('keydown', e => { if (e.key === 'Enter') enter(); }); const b = box('管理員', '', i, el('div', { cls: 'row' }, el('button', { cls: 'ghost', on: enter }, '進入測試區'))); b.id = 'admin'; return b; }
function trialBox(box) { const b = (t, on) => el('button', { cls: 'ghost', on }, t), need = fn => () => G.S.pets.length || G.S.fish.length ? fn() : toast('先買一隻寵物');
  return [box(G.ADMIN ? '測試工具' : '試玩工具', '正式版沒有這些按鈕，在這裡怎麼玩都不會動到正式版的存檔。' + (G.BUILD ? `版本 ${G.BUILD}` : ''), el('div', { cls: 'row' },
      b('加一萬塊', () => { G.S.coins += 10000; G.save(); coins(); toast('加了一萬'); }), b('錢歸零', () => { G.S.coins = 0; G.save(); coins(); toast('現在是 0 元'); }),
      b('寵物和魚全搬進來', () => { G.trialFull(); go('room'); toast('全員到齊'); }),
      b('過一天', need(() => { G.trialSkip(1); go('home'); toast('過了一天'); })), b('假裝三天沒餵', need(() => { G.trialSkip(); go('home'); })),
      b('寵物長大一階', () => { if (!G.S.pets.length) return toast('先買一隻寵物'); const r = G.trialGrow(); go('home'); toast(r ? '變回小時候了' : '長大一階'); }),
      G.ADMIN && b(G.LIMIT ? '關掉時間限制' : '示範時間限制', () => { G.setLimit(!G.LIMIT); go('room'); }), G.LIMIT && b('多玩 5 分鐘', () => { G.addPlay(300); G.save(); go('room'); }), G.LIMIT && b('只剩 10 秒', () => { const d = G.today(); d.sec = (d.used || 0) + 10; G.save(); go('room'); }),
      G.ADMIN && b('離開測試區', () => { localStorage.removeItem('mochi-admin'); location.href = '../'; }),
      b('切換白天／晚上', () => { const h = new Date().getHours(); globalThis.MOCHI_NIGHT = !(globalThis.MOCHI_NIGHT ?? (h >= 18 || h < 6)); go('room'); toast(globalThis.MOCHI_NIGHT ? '現在是晚上' : '現在是白天'); }))),
    box('檢查題目', '打勾的是正確答案。上線前可以從頭看一遍。', el('details', { cls: 'qs' }, el('summary', {}, `打開全部 ${G.BANK.length} 題`), ...G.BANK.map((q, i) => el('div', {}, el('b', {}, `${i + 1}. `, rich(q.q)), figure(q), ...q.options.map((o, k) => el('span', { cls: k === q.answer ? 'ok' : '' }, k === q.answer ? '✓ ' : '', rich(o))), q.explain && el('small', {}, rich(q.explain))))))]; }
function settings() {
  const out = el('textarea', { readOnly: true, 'aria-label': '備份碼', value: G.backup() }), inp = el('textarea', { placeholder: '貼上備份碼', 'aria-label': '貼上備份碼' }), bank = el('textarea', { placeholder: '貼上題目，格式是 [{"q":"題目","options":["A","B","C","D"],"answer":0,"explain":"解析"}]', 'aria-label': '貼上題目' });
  const twice = (label, warn, fn) => { let armed = 0; const b = el('button', { cls: 'ghost', on: () => { if (!armed) { armed = 1; b.textContent = warn; setTimeout(() => { armed = 0; b.textContent = label; }, 4000); } else fn(); } }, label); return b; };
  const box = (t, p, ...k) => el('div', { cls: 'set' }, el('h2', {}, t), el('p', {}, p), ...k);
  ui.append(el('section', { cls: 'sheet' }, el('div', { cls: 'wrap' },
    G.TRIAL && trialBox(box),
    !G.storageOK && box('現在沒辦法存檔', '這個瀏覽器不讓我存東西，關掉以後進度會不見。先複製下面的備份碼。'),
    box('備份', '進度只存在這台 iPad。偶爾複製備份碼貼到備忘錄，寵物不見時可以救回來。', out, el('div', { cls: 'row' }, el('button', { cls: 'big', on: async () => { try { await navigator.clipboard.writeText(out.value); toast('複製好了，貼到備忘錄吧'); } catch { out.focus(); out.select(); toast('已經選起來了，按「拷貝」'); } } }, '複製備份碼'))),
    box('用備份碼救回來', '會換掉現在的進度。', inp, el('div', { cls: 'row' }, twice('救回進度', '再按一次，換掉現在的進度', () => { if (G.restore(inp.value)) { toast('救回來了！'); go('home'); } else toast('備份碼不完整，現在的進度沒有動'); }))),
    box('換題目', `現在有 ${G.BANK.length} 題${G.isSample() ? '示範題' : ''}。換題目不會動到錢和寵物。`, bank, el('div', { cls: 'row' }, el('button', { cls: 'ghost', on: () => { try { toast(`換好了，共 ${G.setBank(bank.value)} 題`); go('set'); } catch (e) { toast(e.message); } } }, '換上新題目'), !G.bankIsDemo && el('button', { cls: 'ghost', on: () => { G.demoBank(DEMO); go('set'); } }, '換回原本的題目'))),
    box('其他', '', el('div', { cls: 'row' }, el('button', { cls: 'ghost', on: () => { G.S.sound = !G.S.sound; G.save(); go('set'); } }, G.S.sound ? '關掉音效' : '打開音效'), el('button', { cls: 'ghost', on: () => { G.S.music = !G.S.music; G.save(); go('set'); } }, G.S.music ? '關掉音樂' : '打開音樂'), twice('全部重來', '再按一次，寵物和錢都會消失', () => { G.reset(); go('home'); }))),
    !G.TRIAL && adminBox(box))));
}

G.load(); G.loadBank(DEMO);
try { T = R3.thumbs(); R3.init($('#cv'), { onFrame, onSelect: i => { sel = i; tray(); }, onCatch: (i, n) => { toyN = n; cry('cat', 'happy'); if (n === 1 || n % 5 === 0) say(i, n === 1 ? '抓到了！' : '我可是專業的。'); const c = $('#caught'); if (c) c.textContent = `撲到 ${n} 次`; }, onTapPet: i => { if (view === 'home') R3.petReact(); if (G.S.pets[i]?.kind === 'mouse') egg(); petLine(i); }, onBad: s => toast(s ? '放不下，先收進抽屜' : '這裡有東西了'),
  onPetAct: (i, act) => { const p = G.S.pets[i]; if (act === 'eat') { const f = G.FOODS.find(x => G.S.foods[x.name]); if (G.fedToday(p) >= G.FULL) say(i, G.line(p.kind, 'full')); else if (f) { if (feed(f.name, i)) toast(`吃了一份${f.name}`); } else toast('碗是空的，商城有賣飼料'); } else if (act) say(i, act === 'sleep' ? G.line(p.kind, 'sleep') : G.line(p.kind, G.mood(p))); } }); }
catch (e) { console.error(e); ui.append(el('div', { cls: 'lock' }, el('div', {}, el('h2', {}, '3D 畫面打不開'), el('p', {}, '請更新 iPad 系統，或換一個瀏覽器試試。')))); throw e; }
$('#gear').addEventListener('click', () => { rd = null; go('set'); });
navigator.storage?.persist?.().catch(() => {});
document.addEventListener('visibilitychange', () => { if (!document.hidden && view === 'home') { R3.refreshHome(); ui.replaceChildren(); home(); } });
document.addEventListener('gesturestart', e => e.preventDefault());
if (location.hash === '#test') window.__t = { voice, M, G, R3, go, get rd() { return rd; } };
if (location.hash === '#admin' && !G.TRIAL) { go('set'); $('#admin').scrollIntoView(); } else render();
