const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const os = require('os');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, timezoneId: 'Asia/Taipei' }); const p = await c.newPage(); const url = 'file://' + os.homedir() + '/quiz/dist/index.html#test';
  const errs = []; p.on('pageerror', e => errs.push(e.stack.slice(0, 300))); let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log(v ? '✓' : '✗', n); };
  await p.goto(url); await p.waitForTimeout(800); const ev = f => p.evaluate(f), S = f => p.screenshot({ path: `/tmp/s-${f}.png` });
  await ev(() => { const { G } = __t, S = G.S; S.coins = 3000; S.rounds = 1; G.today().rounds = 1; G.buyPet('cat'); for (const n of ['雲朵小床', '陶瓷寵物碗', '小盆栽', '壁掛畫框', '月亮吊燈', '星星檯燈']) G.buyItem(G.ITEM[n]); G.save(); __t.go('room'); }); await p.waitForTimeout(1500);
  const pt = f => p.evaluate(`(()=>{const {R,cam}=__t.R3.debug();const o=${f};o.updateWorldMatrix(true,false);const v=o.position.clone();v.y+=.25;v.project(cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]})()`);
  const item = n => `[...R.items.values()].find(o=>o.userData.item.name==='${n}')`;
  const cdp = await c.newCDPSession(p), T = (type, q) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1] }] : [] });
  const drag = async (a, z) => { await T('touchStart', a); for (let i = 1; i <= 12; i++) { await T('touchMove', [a[0] + (z[0] - a[0]) * i / 12, a[1] + (z[1] - a[1]) * i / 12]); await p.waitForTimeout(12); } await T('touchEnd'); await p.waitForTimeout(150); };
  // 從抽屜往上拖
  const ch = await p.locator('.chip').first().boundingBox(); await drag([ch.x + 40, ch.y + 40], [410, 520]); ok('抽屜拖出床', await ev(() => __t.G.S.items[0].placed));
  await S('p1'); await ev(() => { __t.R3.debug().R.items.forEach(() => 0); });
  const before = await ev(() => ({ ...__t.G.S.items[0] })); let a = await pt(item('雲朵小床')); await drag(a, [a[0] + 90, a[1] - 40]); const af = await ev(() => ({ ...__t.G.S.items[0] })); ok('拖動床換位置並對齊格子', (af.x !== before.x || af.z !== before.z) && Number.isInteger(af.x) && Number.isInteger(af.z));
  await p.getByRole('button', { name: '轉一下' }).click(); ok('旋轉', await ev(() => __t.G.S.items[0].rot === 1)); await p.mouse.click(30, 200); await p.waitForTimeout(100);
  const bed = await pt(item('雲朵小床')); await drag(await pt('R.pets[0].group'), bed); ok('寵物拖到床上睡', await ev(() => __t.G.S.pets[0].act === 'sleep'));
  await S('p2'); await drag(await pt('R.pets[0].group'), [410, 800]); ok('拖下床醒來', await ev(() => !__t.G.S.pets[0].act));
  await ev(() => { __t.R3.putItem(2); __t.R3.setMode('room'); }); await p.waitForTimeout(1500); await drag(await pt('R.pets[0].group'), await pt(item('陶瓷寵物碗'))); ok('拖到碗會吃掉飼料', await ev(() => __t.G.S.pets[0].act === 'eat' && __t.G.S.pets[0].fed === 1 && !Object.keys(__t.G.S.foods).length));
  await ev(() => { __t.R3.putItem(4); __t.R3.setMode('room'); }); await p.waitForTimeout(1500); const w0 = await ev(() => ({ ...__t.G.S.items[3] })); a = await pt(item('壁掛畫框')); await drag([a[0], a[1] - 8], [a[0] + 70, a[1] - 30]); const w1 = await ev(() => ({ ...__t.G.S.items[3] })); ok('掛畫沿牆移動', w0.x !== w1.x || w0.y !== w1.y || w0.z !== w1.z || w0.wall !== w1.wall);
  const y0 = await ev(() => __t.R3.debug().orbit.yaw); await drag([60, 260], [260, 260]); ok('滑空白處旋轉', Math.abs(await ev(() => __t.R3.debug().orbit.yaw) - y0) > .5);
  // 重疊
  ok('重疊會被擋', await ev(() => { const it = __t.G.S.items; __t.R3.putItem(3); const p = it.filter(i => i.placed && __t.G.ITEM[i.name].layer === 'floor'); return p.every((a, i) => p.every((b, j) => i >= j || Math.abs(a.x - b.x) >= (__t.G.ITEM[a.name].w + __t.G.ITEM[b.name].w) / 2 - .01 || Math.abs(a.z - b.z) >= (__t.G.ITEM[a.name].d + __t.G.ITEM[b.name].d) / 2 - .01)); }));
  // 存檔、備份
  const snap = await ev(() => JSON.stringify(__t.G.S)); await p.reload(); await p.waitForTimeout(700); const s2 = await ev(() => JSON.stringify(__t.G.S)); ok('關掉重開，錢寵物家具都在', JSON.parse(s2).coins === JSON.parse(snap).coins && JSON.parse(s2).items.length === 6 && JSON.parse(s2).pets[0].fed === 1);
  ok('備份碼來回', await ev(() => { const { G } = __t, c = G.backup(), k = G.S.coins; G.reset(); const e = G.S.coins === 0; return e && G.restore(c) && G.S.coins === k && G.S.items.length === 6; })); ok('壞掉的備份碼不收、不動進度', await ev(() => { const { G } = __t, c = G.backup(), k = G.S.coins; return !G.restore(c.slice(0, -9)) && !G.restore('亂打') && G.S.coins === k; }));
  // 餵食規則
  ok('超過三天營養不良，餵一次恢復，不加成長', await ev(() => { const { G } = __t, p = G.S.pets[0]; p.lastFed = Date.now() - 3.1 * 864e5; p.fedKey = ''; const w = G.isWeak(p), x = p.xp; G.S.foods['星星營養餅'] = 5; const r = G.feed(p, '星星營養餅'); return w && r.recovered && !G.isWeak(p) && p.xp === x; }));
  ok('一天最多三份', await ev(() => { const { G } = __t, p = G.S.pets[0]; G.feed(p, '星星營養餅'); G.feed(p, '星星營養餅'); return G.feed(p, '星星營養餅') === null && G.S.foods['星星營養餅'] === 2; }));
  ok('賺錢：初答 5、答錯 0、同回補答 3、下回弄懂 12、大獎只一次、第 6 回不發', await ev(() => { const { G } = __t; G.reset(); const q = G.BANK[0], mk = (retry = false, paid = true) => ({ list: [{ q, retry }], i: 0, right: 0, fixed: 0, earned: 0, paid }); const g = []; g.push(G.answer(mk(), true).gain); g.push(G.answer(mk(), false).gain); g.push(G.answer(mk(true), true).gain); g.push(G.answer(mk(), true).gain); G.answer(mk(), false); g.push(G.answer(mk(), true).gain); g.push(G.answer(mk(false, false), true).gain); return g.join() === '5,0,3,12,5,0'; }));
  ok('換題庫：好的收、壞的擋', await ev(() => { const { G } = __t; let e = 0; for (const x of ['x', '[]', '[{"q":"a","options":["1","1"],"answer":0}]', '[{"q":"a","options":["1","2"],"answer":5}]']) try { G.setBank(x); } catch { e++; } return e === 4 && G.setBank('```json\n[{"q":"<b>1&2</b>","options":["1","2"],"answer":0}]\n```') === 1; }));
  await ev(() => { const { G } = __t; G.demoBank(document.querySelector('#question-bank').textContent); G.S.coins = 999; G.buyPet('rabbit'); G.S.pets[0].lastFed = Date.now() - 4 * 864e5; __t.go('home'); }); await p.waitForTimeout(1500); await S('p3weak'); await ev(() => __t.go('set')); await S('p4set');
  ok('存錢目標會存、買到就消失、舊存檔讀得進來', await ev(() => { const { G } = __t; G.setGoal('item:小冰箱'); const c = G.backup(); G.reset(); G.restore(c); const a = G.S.goal === 'item:小冰箱'; G.gotGoal('item:小冰箱'); const o = JSON.parse(JSON.stringify(G.S)); delete o.goal; return a && G.S.goal === null && G.clean(o).goal === null && G.clean({ ...o, goal: 'deco:x' }).goal === null; }));
  console.log('錯誤', errs, '失敗', bad); await b.close();
})();
