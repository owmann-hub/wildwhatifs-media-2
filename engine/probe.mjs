import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.dirname(new URL(import.meta.url).pathname); const [scene, ts, expr] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage(); await page.goto(`http://localhost:${server.address().port}/page.html?scene=${scene}&w=270&h=480&aa=0`); await page.waitForFunction('window.ready === true', null, { timeout: 120000 });
for (const t of ts.split(',')) console.log(t, await page.evaluate(([t]) => { const st = window.qaProbe(+t); return JSON.stringify(st); }, [t]));
await browser.close(); server.close();
