import { build } from 'esbuild'; import fs from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'safari15', charset: 'utf8' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), put = (h, k, v) => h.replace(k, () => v);
let h = fs.readFileSync('src/index.html', 'utf8');
h = put(h, '/*CSS*/', fs.readFileSync('src/style.css', 'utf8')); h = put(h, '/*BANK*/', fs.readFileSync('src/questions.json', 'utf8').replace(/</g, '\\u003c')); h = put(h, '/*JS*/', js);
fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync('dist/index.html', h); fs.writeFileSync('dist/trial.html', h.replace('<title>麻糬小屋</title>', '<title>麻糬小屋</title>\n<script>window.MOCHI_TRIAL = true</script>'));
const stamp = new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
const admin = h.replace('<title>麻糬小屋</title>', `<title>麻糬小屋 測試區</title>\n<meta name="robots" content="noindex">\n<script>window.MOCHI_TRIAL = 'admin'; window.MOCHI_BUILD = '${stamp}'</script>`).replace('content="麻糬小屋"', 'content="麻糬測試"');
fs.mkdirSync('dist/test', { recursive: true }); fs.writeFileSync('dist/test/index.html', admin); console.log((h.length / 1024 | 0) + ' KB');
