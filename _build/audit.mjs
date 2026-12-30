// 全站静态审计：node _build/audit.mjs
// 检查：标题/描述唯一、Canonical 指向自身、单个 H1、内部链接与资源可达、锚点存在、JSON-LD 可解析、
// sitemap 与页面一致、索引限制、注册链接、图片 alt、正文长度、正文重复度。
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://lingdongyun.cn.com', REG = 'https://varnexa.lingdongaff.com/#/?code=cRtb57aR';
const urls = JSON.parse(readFileSync(join(ROOT, '_build', 'urls.json'), 'utf8')).map(u => u.slice(SITE.length));
const fileOf = p => { const f = join(ROOT, p); return p.endsWith('/') ? join(f, 'index.html') : f; };
const resolve = p => { const f = join(ROOT, p); if (!existsSync(f)) return null; return statSync(f).isDirectory() ? (existsSync(join(f, 'index.html')) ? join(f, 'index.html') : null) : f; };
const problems = [], seenT = new Map(), seenD = new Map(), rows = [], texts = {};
const bad = (p, m) => problems.push(`${p}  ${m}`);
const inbound = Object.fromEntries(urls.map(u => [u, 0]));
const cache = {};
const read = f => cache[f] ??= readFileSync(f, 'utf8');

for (const p of [...urls, '/404.html']) {
  const f = fileOf(p); if (!existsSync(f)) { bad(p, 'file missing'); continue; }
  const s = read(f), is404 = p === '/404.html';
  const title = (s.match(/<title>([^<]*)<\/title>/) || [])[1], desc = (s.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  const canon = (s.match(/<link rel="canonical" href="([^"]*)"/) || [])[1], h1 = [...s.matchAll(/<h1[\s>]/g)].length;
  const robots = (s.match(/<meta name="robots" content="([^"]*)"/) || [])[1] || '';
  if (!title) bad(p, 'no title'); if (!desc) bad(p, 'no description');
  if (!is404) {
    if (seenT.has(title)) bad(p, 'duplicate title with ' + seenT.get(title)); else seenT.set(title, p);
    if (seenD.has(desc)) bad(p, 'duplicate description with ' + seenD.get(desc)); else seenD.set(desc, p);
    if (canon !== SITE + p) bad(p, 'canonical = ' + canon);
    if (/noindex|nofollow/.test(robots)) bad(p, 'robots = ' + robots);
    if (!/property="og:title"/.test(s) || !s.includes(`property="og:url" content="${SITE + p}"`)) bad(p, 'og tags');
  } else if (!/noindex/.test(robots)) bad(p, '404 should be noindex');
  if (h1 !== 1) bad(p, 'h1 count = ' + h1);
  // 标题层级不跳级（h1→h3）
  const levels = [...s.replace(/<aside[\s\S]*?<\/aside>/g, '').matchAll(/<h([1-4])[\s>]/g)].map(m => +m[1]);
  for (let i = 1; i < levels.length; i++) if (levels[i] - levels[i - 1] > 1) { bad(p, `heading jump h${levels[i - 1]}→h${levels[i]}`); break; }
  for (const m of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch (e) { bad(p, 'JSON-LD parse: ' + e.message); } }
  if (!is404 && !/"BreadcrumbList"/.test(s) && p !== '/') bad(p, 'no breadcrumb schema');
  for (const m of s.matchAll(/<img\b[^>]*>/g)) if (!/\balt="/.test(m[0])) bad(p, 'img without alt: ' + m[0].slice(0, 60));
  // 链接与资源
  for (const m of s.matchAll(/\b(?:href|src|srcset)="([^"]+)"/g)) {
    const u = m[1];
    if (/^(https?:|mailto:|data:)/.test(u)) { if (u.startsWith(SITE)) continue; continue; }
    if (u.startsWith('#')) { const id = u.slice(1); if (id && !new RegExp(`id="${id}"`).test(s)) bad(p, 'missing in-page anchor ' + u); continue; }
    if (!u.startsWith('/')) { bad(p, 'non root-relative link ' + u); continue; }
    const [path, hash] = u.split('#'); const t = resolve(path);
    if (!t) { bad(p, 'broken link ' + u); continue; }
    if (hash && t.endsWith('.html') && !new RegExp(`id="${hash}"`).test(read(t))) bad(p, 'missing anchor ' + u);
    if (hash && t.endsWith('.svg') && !read(t).includes(`id="${hash}"`)) bad(p, 'missing svg symbol ' + u);
    if (path in inbound && path !== p && /href/.test(m[0])) inbound[path]++;
  }
  const reg = [...s.matchAll(/href="(https:\/\/varnexa[^"]*)"/g)];
  if (!reg.length) bad(p, 'no register link'); for (const r of reg) if (r[1] !== REG) bad(p, 'register link differs: ' + r[1]);
  const main = (s.match(/<main[\s\S]*<\/main>/) || [''])[0].replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, '');
  texts[p] = main;
  if (!is404 && main.length < 350) bad(p, 'thin content: ' + main.length + ' chars');
  rows.push([p, title, (s.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1]?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), main.length]);
}
for (const [u, n] of Object.entries(inbound)) if (u !== '/' && n < 2) bad(u, 'few inbound internal links: ' + n);

// 正文重复度：按句子（≥14 字）统计页面之间完全相同的句子占比
const sent = t => new Set(t.split(/[。！？；]/).filter(x => x.length >= 14));
const keys = Object.keys(texts).filter(k => k !== '/404.html'), S = Object.fromEntries(keys.map(k => [k, sent(texts[k])]));
const dup = [];
for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
  const a = S[keys[i]], b = S[keys[j]]; let c = 0; for (const x of a) if (b.has(x)) c++;
  const r = c / Math.min(a.size, b.size || 1); if (c >= 3 && r > 0.25) dup.push(`${keys[i]} ↔ ${keys[j]}: ${c} 句相同（${Math.round(r * 100)}%）`);
}
// sitemap / robots
const sm = read(join(ROOT, 'sitemap.xml')), locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].slice(SITE.length));
for (const u of urls) if (!locs.includes(u)) bad(u, 'not in sitemap');
for (const u of locs) if (!existsSync(fileOf(u))) bad(u, 'sitemap url has no file');
if (locs.some(u => /[A-Z]/.test(u))) bad('sitemap', 'uppercase url');
const rb = read(join(ROOT, 'robots.txt')); if (!/Sitemap: https:\/\/lingdongyun\.cn\.com\/sitemap\.xml/.test(rb) || /Disallow: \/\s*$/m.test(rb)) bad('robots.txt', 'check content');

console.log('PAGES', rows.length);
for (const r of rows) console.log(`${r[0].padEnd(44)} ${String(r[3]).padStart(5)} 字 | H1: ${r[2]}`);
console.log('\nINBOUND', JSON.stringify(inbound));
console.log('\nDUPLICATE-SENTENCE PAIRS:', dup.length ? '\n' + dup.join('\n') : 'none');
console.log('\nPROBLEMS:', problems.length ? '\n' + problems.join('\n') : 'none');
process.exitCode = problems.length ? 1 : 0;
