import { build } from 'esbuild'; import fs from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'safari15', charset: 'utf8' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), put = (h, k, v) => h.replace(k, () => v);
let h = fs.readFileSync('src/index.html', 'utf8');
h = put(h, '/*CSS*/', fs.readFileSync('src/style.css', 'utf8')); h = put(h, '/*BANK*/', fs.readFileSync('src/questions.json', 'utf8').replace(/</g, '\\u003c')); h = put(h, '/*JS*/', js);
h = fs.existsSync('bank/math6.json') ? h.replace(fs.readFileSync('src/questions.json', 'utf8').replace(/</g, '\\u003c'), () => JSON.stringify(JSON.parse(fs.readFileSync('bank/math6.json', 'utf8'))).replace(/</g, '\\u003c')) : h; // 有正式題庫就用正式的
const egg = fs.existsSync('egg.mp3') ? `; window.MOCHI_EGG = '${fs.readFileSync('egg.mp3').toString('base64')}'` : '';
fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync('dist/index.html', h); fs.writeFileSync('dist/trial.html', h.replace('<title>麻糬小屋</title>', '<title>麻糬小屋</title>\n<script>window.MOCHI_TRIAL = true' + egg + '</script>'));
const stamp = new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
const pass = fs.readFileSync('src/main.js', 'utf8').match(/const PASS = '(\w+)'/)[1];
const admin = h.replace('<title>麻糬小屋</title>', `<title>麻糬小屋 測試區</title>\n<meta name="robots" content="noindex">\n<script>if (localStorage.getItem('mochi-admin') !== '${pass}') location.replace('../#admin'); window.MOCHI_TRIAL = 'admin'; window.MOCHI_BUILD = '${stamp}'${egg}</script>`).replace('content="麻糬小屋"', 'content="麻糬測試"');
fs.mkdirSync('dist/test', { recursive: true }); fs.writeFileSync('dist/test/index.html', admin); console.log((h.length / 1024 | 0) + ' KB');
