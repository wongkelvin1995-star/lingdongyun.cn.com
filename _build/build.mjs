// 灵动云官网构建脚本：node _build/build.mjs
// 从 _build/partials、pages.mjs、articles.mjs 生成全部静态页面、sitemap.xml、robots.txt、404.html。
// 纯静态输出，直接写到站点根目录；_build/ 目录本身不需要上传。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { A } from './articles.mjs';
import { pages, faqGroups } from './pages.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..');
const SITE = 'https://lingdongyun.cn.com';
const REG = 'https://varnexa.lingdongaff.com/#/?code=cRtb57aR';
const DATE = '2026-12-30', DATE_CN = '2026 年 12 月 30 日';
const part = n => readFileSync(join(HERE, 'partials', n + '.html'), 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const regA = (cls, text, extra = '') => `<a class="${cls}" href="${REG}" target="_blank" rel="noopener sponsored nofollow"${extra}>${text}</a>`;

const NAV = [
  ['/features/', '核心优势'], ['/pricing/', '套餐价格'], ['/clients/', '客户端生态'], ['/tutorials/', '开通教程'],
  ['/security/', '安全与隐私'], ['/scenarios/', '场景与平台'], ['/guide/', '云境阅读'], ['/faq/', '常见问题'], ['/about/', '关于'],
];

/* ---------- 图标颜色表：取自首页「云路通达」一节 ---------- */
const HOME = part('home');
const COLOR = {};
for (const m of HOME.matchAll(/class="mk" style="color:#([0-9a-fA-F]{6})"><svg[^>]*><use href="\/assets\/img\/marks\.svg#([a-z0-9]+)"/g)) COLOR[m[2]] = m[1];

const h = {
  chips: list => `<ul class="marks">\n${list.map(([slug, label]) => {
    if (!COLOR[slug]) throw new Error('unknown icon ' + slug);
    return `  <li><span class="mk" style="color:#${COLOR[slug]}"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><use href="/assets/img/marks.svg#${slug}"/></svg></span><span class="mk-n">${label}</span></li>`;
  }).join('\n')}\n</ul>`,
  t: (caption, head, rows) => `<div class="tscroll" tabindex="0" role="region" aria-label="${esc(caption)}，可左右滑动"><table>
<caption>${caption}</caption>
<thead><tr>${head.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead>
<tbody>
${rows.map(r => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map(c => `<td>${c}</td>`).join('')}</tr>`).join('\n')}
</tbody></table></div>`,
  cta: (title, text, btn) => `<aside class="open-box cta" aria-label="开通灵动云">
  <h3>${title}</h3>
  <p>${text}</p>
  ${regA('btn btn-jade', btn)}
</aside>`,
};

/* ---------- 公共布局 ---------- */
const LOGO = `<picture><source srcset="/assets/img/lingdongyun-logo.webp" type="image/webp"><img src="/assets/img/lingdongyun-logo.png" width="421" height="132" alt="灵动云 LOGO"></picture>`;
const ORG = { '@type': 'Organization', '@id': SITE + '/#org', name: '灵动云', alternateName: ['灵动云官网', '灵动云机场', '灵动云VPN', '灵动云梯子', 'Lingdongyun', 'LingCloud'], url: SITE + '/', logo: SITE + '/icon-512.png', image: SITE + '/assets/img/lingdongyun-logo.png' };
const WEBSITE = { '@type': 'WebSite', '@id': SITE + '/#site', url: SITE + '/', name: '灵动云官网', alternateName: '灵动云 LingCloud Oriental 东方云境', inLanguage: 'zh-CN', publisher: { '@id': SITE + '/#org' } };
const crumbLd = trail => ({ '@type': 'BreadcrumbList', itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) });
const pageLd = (p, type = 'WebPage') => ({ '@type': type, '@id': SITE + p.path + '#page', url: SITE + p.path, name: p.title, description: p.desc, isPartOf: { '@id': SITE + '/#site' }, about: { '@id': SITE + '/#org' }, inLanguage: 'zh-CN', dateModified: DATE });

function head(p) {
  const url = SITE + p.path, img = SITE + (p.image || '/assets/img/lingdongyun-jade-cloud.webp');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
${p.kw ? `<meta name="keywords" content="${esc(p.kw)}">\n` : ''}${p.noindex ? '<meta name="robots" content="noindex,follow">' : `<link rel="canonical" href="${url}">\n<meta name="robots" content="index,follow,max-image-preview:large">`}
<meta name="theme-color" content="#f4f1e7">
<meta property="og:type" content="${p.ogType || 'website'}">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="灵动云">
<meta property="og:title" content="${esc(p.ogTitle || p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
${p.preload ? `<link rel="preload" as="image" href="${p.preload}" fetchpriority="high">\n` : ''}<link rel="stylesheet" href="/assets/css/ink.css">
${p.ld ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': p.ld })}</script>\n` : ''}</head>
<body>
<div class="backdrop" aria-hidden="true"><span class="mist"></span></div>
`;
}
function header(cur) {
  return `<a class="sr" href="#content">跳到正文</a>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="/" aria-label="灵动云官网首页">${LOGO}</a>
    ${regA('btn btn-jade btn-sm', '注册 / 登录')}
    <nav class="rail" aria-label="主导航">
${NAV.map(([href, t]) => `      <a href="${href}"${cur === href ? ' aria-current="page"' : ''}>${t}</a>`).join('\n')}
    </nav>
  </div>
</header>
`;
}
function footer(note) {
  return `
<footer class="colophon wrap">
  <p class="legal"><a href="/privacy/">隐私政策</a><a href="/terms/">服务条款</a></p>
  <nav class="site-links" aria-label="全站导航"><a href="/">首页</a>${NAV.map(([href, t]) => `<a href="${href}">${t}</a>`).join('')}</nav>
  <p>© 2026 灵动云 Lingdongyun · lingdongyun.cn.com。${note || '价格与说明更新于 2026-12-30，以用户中心结算页为准；速度与可用性受网络环境影响，不作保证。'}Clash、Shadowrocket、V2rayN 等为各自开发者的产品。请遵守你所在国家或地区的法律法规。</p>
</footer>

<div class="dock" aria-label="快速开通">
  <span>拂风 <b>¥20</b>/月起</span>
  ${regA('btn', '立即注册')}
</div>

<script src="/assets/js/scroll.js" defer></script>
</body>
</html>
`;
}
const out = [];
function emit(path, html) {
  const file = path.endsWith('/') ? join(ROOT, path, 'index.html') : join(ROOT, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  out.push(path);
}

/* ---------- 标题登记：用于相关内容与面包屑 ---------- */
const PAGES = pages(h);
const NAME = { '/': '灵动云官网', '/guide/': '云境阅读', '/faq/': '常见问题', '/privacy/': '隐私政策', '/terms/': '服务条款' };
for (const p of PAGES) NAME[p.path] = p.h1;
for (const a of A) NAME[`/guide/${a.slug}/`] = a.short;
const relNav = (list, title = '相关内容') => `<nav class="rel" aria-label="${title}">
  <h2>${title}</h2>
  <ul>
${list.map(x => { if (!NAME[x]) throw new Error('rel target ' + x); return `    <li><a href="${x}">${NAME[x]}</a></li>`; }).join('\n')}
  </ul>
</nav>`;

function inner(p) {
  const trail = p.trail || [['灵动云官网', '/'], [p.label, p.path]];
  const ld = [pageLd(p, p.ldType), crumbLd(trail), ...(p.extraLd || [])];
  return head({ ...p, ld }) + header(p.nav || p.path) + `
<main class="wrap" id="content">
  <nav class="crumb" aria-label="面包屑">${trail.slice(0, -1).map(([n, u]) => `<a href="${u}">${n}</a> › `).join('')}${trail[trail.length - 1][0]}</nav>
  <article class="post page juan flat">
    <div class="paper">
      <span class="rod" aria-hidden="true"></span>
      <header class="page-head">
        <p class="juan-no"><b>灵动云</b><span>${p.label}</span></p>
        <h1>${p.h1}</h1>
        <p class="lede">${p.lede}</p>
        <div class="brush" aria-hidden="true"></div>
      </header>
      <div class="body">
${p.body.trim()}

${p.rel ? relNav(p.rel) : ''}
      </div>
    </div>
  </article>
</main>
` + footer(p.footNote);
}

/* ---------- 首页 ---------- */
{
  const p = {
    path: '/', title: '灵动云官网｜灵动云机场 · 灵动云VPN · 灵动云梯子｜东方云境 月付¥20起',
    desc: '灵动云官网 lingdongyun.cn.com：灵动云机场 / 灵动云VPN 套餐价格一页看清——拂风100GB ¥20/月、驭浪300GB、破晓700GB、凌霄1500GB，穿云 IPLC 专线 ¥99/年。附六大核心服务优势、各设备客户端、开通教程、安全管理与常见问题。',
    kw: '灵动云,灵动云官网,灵动云机场,灵动云VPN,灵动云梯子,灵动云加速器,Lingdongyun,LingCloud',
    ogTitle: '灵动云官网｜灵动云机场 · 灵动云VPN · 灵动云梯子', preload: '/assets/img/lingdongyun-jade-cloud.webp',
  };
  p.ld = [ORG, WEBSITE, { ...pageLd(p), primaryImageOfPage: SITE + '/assets/img/lingdongyun-jade-cloud.webp' }];
  emit('/', head(p) + header('/') + '\n<main id="content">\n' + HOME + '</main>\n' + footer());
}

/* ---------- 栏目页 ---------- */
for (const p of PAGES) {
  if (p.product) p.extraLd = [{
    '@type': 'Product', '@id': SITE + '/pricing/#plans', name: '灵动云网络加速订阅套餐', brand: { '@type': 'Brand', name: '灵动云' },
    description: '灵动云四档月度流量套餐（拂风 100GB、驭浪 300GB、破晓 700GB、凌霄 1500GB）与穿云 IPLC 专线年付套餐。', image: SITE + '/assets/img/lingdongyun-jade-cloud.webp',
    offers: { '@type': 'AggregateOffer', priceCurrency: 'CNY', lowPrice: '20', highPrice: '1836', offerCount: '17', url: SITE + '/pricing/',
      offers: [['拂风 100GB/月（月付）', '20'], ['驭浪 300GB/月（月付）', '50'], ['破晓 700GB/月（月付）', '100'], ['凌霄 1500GB/月（月付）', '180'], ['穿云 IPLC 专线 70GB/30天（年付）', '99']].map(([name, price]) => ({ '@type': 'Offer', name, price, priceCurrency: 'CNY', url: SITE + '/pricing/' })) },
  }];
  if (p.path === '/about/') p.ldType = 'AboutPage';
  emit(p.path, inner(p));
}

/* ---------- 常见问题 ---------- */
{
  const all = faqGroups.flatMap(g => g[1]);
  const body = faqGroups.map(([g, qs], gi) => `<h2 id="g${gi + 1}">${g}</h2>\n<div class="faq">\n${qs.map(([q, a]) => `<details><summary>${q}</summary><div class="a"><p>${a}</p></div></details>`).join('\n')}\n</div>`).join('\n\n')
    + `\n\n<p>没有找到答案？账号、支付和连接问题请在灵动云用户中心提交工单。价格见<a href="/pricing/">套餐价格表</a>，步骤见<a href="/tutorials/">开通教程</a>。</p>`;
  emit('/faq/', inner({
    path: '/faq/', label: '常见问题',
    title: `灵动云常见问题：价格、客户端、订阅与安全 ${all.length} 问｜灵动云`,
    desc: `灵动云常见问题汇总，共 ${all.length} 问：灵动云官网网址、套餐价格与折扣、穿云 IPLC 专线、流量刷新、支持的设备、Clash 与小火箭订阅链接、连接不上与订阅泄露的处理办法。`,
    kw: '灵动云常见问题,灵动云FAQ,灵动云怎么用,灵动云订阅链接,灵动云连接不上',
    h1: '灵动云常见问题', lede: `${all.length} 个问题分成四组。点开问题看答案；涉及金额和规则的，最终以用户中心为准。`,
    rel: ['/pricing/', '/clients/', '/tutorials/', '/security/'], body,
    extraLd: [{ '@type': 'FAQPage', '@id': SITE + '/faq/#faq', mainEntity: all.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
  }));
}

/* ---------- 隐私政策 / 服务条款 ---------- */
emit('/privacy/', inner({ path: '/privacy/', label: '隐私政策', title: '隐私政策｜灵动云官网 lingdongyun.cn.com', desc: '灵动云官网 lingdongyun.cn.com 的隐私政策：本站收集哪些信息、是否使用 Cookie、外部链接与来源标识、信息的保存与你的权利。', h1: '隐私政策', lede: '本政策说明 lingdongyun.cn.com 如何处理访问者的信息。', body: part('privacy'), rel: ['/terms/', '/security/', '/about/'] }));
emit('/terms/', inner({ path: '/terms/', label: '服务条款', title: '服务条款｜灵动云官网 lingdongyun.cn.com', desc: '灵动云官网 lingdongyun.cn.com 的服务条款：本站与用户中心的关系、账号与订阅安全责任、合规使用要求、费用与退款、第三方软件声明与免责声明。', h1: '服务条款', lede: '访问本站或通过本站前往用户中心注册、购买前，请先阅读本条款。', body: part('terms'), rel: ['/privacy/', '/security/', '/about/'] }));

/* ---------- 云境阅读：列表页 ---------- */
{
  const TOPIC = ['选购方法', '价格与性价比', '线路知识', '客户端', '基础概念', '用量估算'];
  const cards = A.map((a, i) => `<a class="card" href="/guide/${a.slug}/">
  <img src="/assets/img/cover-${i + 1}.svg" width="1200" height="675" loading="${i < 2 ? 'eager' : 'lazy'}" alt="${esc(a.alt)}">
  <div class="tx"><span class="tag">${TOPIC[i]}</span><h2>${a.title}</h2><p>${a.keys[0]}</p><span class="more">阅读全文 · 约 ${a.mins} 分钟 →</span></div>
</a>`).join('\n');
  const p = {
    path: '/guide/', label: '云境阅读', ldType: 'CollectionPage',
    title: '云境阅读：机场推荐、专线、Clash 客户端与流量专题｜灵动云',
    desc: '灵动云「云境阅读」专题文章：机场推荐 2026→2027 怎么看、便宜机场与高端机场的每 GB 单价、IEPL 与 IPLC 专线、Clash 与小火箭客户端、科学上网工具词典、跨境办公流量账本。',
    kw: '机场推荐,专线机场,Clash机场,科学上网工具,灵动云教程,灵动云文章',
    h1: '云境阅读：选机场之前先读这六篇', lede: '每篇只讲一件事：怎么读榜单、怎么算单价、专线差在哪、客户端怎么配、词怎么分、流量怎么估。',
    body: `<div class="grid g2 g3 read">\n${cards}\n</div>\n\n<p>读完想动手，从<a href="/tutorials/">开通教程</a>开始；想直接看价格，去<a href="/pricing/">套餐价格表</a>。</p>`,
    extraLd: [{ '@type': 'ItemList', itemListElement: A.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/guide/${a.slug}/`, name: a.title })) }],
  };
  emit('/guide/', inner(p));
}

/* ---------- 文章页 ---------- */
A.forEach((a, i) => {
  const path = `/guide/${a.slug}/`, url = SITE + path, img = `/assets/img/cover-${i + 1}.svg`;
  const body = a.body.replace(/href="\.\.\/#plans"/g, 'href="/pricing/"').replace(/href="\.\.\/#clients"/g, 'href="/clients/"');
  if (/href="\.\.\//.test(body)) throw new Error('relative link left in ' + a.slug);
  const p = { path, title: `${a.short}｜灵动云`, ogTitle: a.title, desc: a.desc, kw: a.kw, ogType: 'article', image: img };
  const trail = [['灵动云官网', '/'], ['云境阅读', '/guide/'], [a.short, path]];
  p.ld = [
    { '@type': 'Article', '@id': url + '#article', headline: a.title, description: a.desc, image: SITE + img, datePublished: DATE, dateModified: DATE, inLanguage: 'zh-CN', mainEntityOfPage: url, isPartOf: { '@id': SITE + '/#site' }, author: { '@type': 'Organization', name: '灵动云', url: SITE + '/' }, publisher: { '@type': 'Organization', name: '灵动云', logo: { '@type': 'ImageObject', url: SITE + '/icon-512.png' } } },
    crumbLd(trail),
    { '@type': 'FAQPage', mainEntity: a.faq.map(([q, t]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: t } })) },
  ];
  emit(path, head(p) + header('/guide/') + `
<main class="wrap" id="content">
  <nav class="crumb" aria-label="面包屑"><a href="/">灵动云官网</a> › <a href="/guide/">云境阅读</a> › 正文</nav>
  <article class="post">
    <h1>${a.title}</h1>
    <p class="meta">灵动云编辑部 · 更新于 <time datetime="${DATE}">${DATE_CN}</time> · 约 ${a.mins} 分钟读完</p>
    <img class="post-cover" src="${img}" width="1200" height="675" alt="${esc(a.alt)}" fetchpriority="high">
    <div class="body">
      <aside class="keys" aria-label="本文要点">
        <h2>本文要点</h2>
        <ul>
          ${a.keys.map(k => `<li>${k}</li>`).join('\n          ')}
        </ul>
      </aside>
${body}

      <h2>常见问题</h2>
      ${a.faq.map(([q, t]) => `<h3>${q}</h3>\n      <p>${t}</p>`).join('\n      ')}

${h.cta('灵动云：月付 ¥20 起，穿云 IPLC 专线 ¥99/年', '四档流量 100GB 到 1500GB，季付、半年付、年付逐级让利。价格以用户中心结算页为准。', '注册并查看套餐')}

${relNav(A.filter(b => b !== a).map(b => `/guide/${b.slug}/`), '继续阅读')}
    </div>
  </article>
</main>
` + footer('文中价格更新于 2026-12-30，以用户中心结算页为准；流量与速度数字为估算或示例，不作保证。'));
});

/* ---------- 404 ---------- */
{
  const p = { path: '/404.html', noindex: true, title: '页面不存在（404）｜灵动云', desc: '你访问的页面不存在或已移动。' };
  writeFileSync(join(ROOT, '404.html'), head(p) + header('') + `
<main class="wrap" id="content">
  <article class="post page">
    <header class="page-head">
      <p class="juan-no"><b>404</b><span>云深不知处</span></p>
      <h1>这一页没有找到</h1>
      <p class="lede">链接可能已经更换，或者地址输错了。从下面的入口继续。</p>
      <div class="brush" aria-hidden="true"></div>
    </header>
    <div class="body">
      <p class="more-row"><a class="btn btn-jade btn-sm" href="/">回到首页</a>${NAV.map(([u, t]) => `<a class="btn btn-ink btn-sm" href="${u}">${t}</a>`).join('')}</p>
    </div>
  </article>
</main>
` + footer());
}

/* ---------- sitemap / robots / IndexNow 密钥 / manifest ---------- */
const PRIORITY = u => u === '/' ? '1.0' : /^\/(pricing|features|clients|tutorials)\/$/.test(u) ? '0.9' : /^\/guide\/.+\/$/.test(u) ? '0.6' : /^\/(privacy|terms)\/$/.test(u) ? '0.3' : '0.8';
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${out.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${DATE}</lastmod><priority>${PRIORITY(u)}</priority></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /_build/\n\nSitemap: ${SITE}/sitemap.xml\n`);
const KEY = readFileSync(join(HERE, 'indexnow-key.txt'), 'utf8').trim();
writeFileSync(join(ROOT, KEY + '.txt'), KEY);
writeFileSync(join(ROOT, 'site.webmanifest'), JSON.stringify({ name: '灵动云', short_name: '灵动云', start_url: '/', display: 'browser', background_color: '#f4f1e7', theme_color: '#f4f1e7', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }] }, null, 1));
writeFileSync(join(HERE, 'urls.json'), JSON.stringify(out.map(u => SITE + u), null, 1));
console.log('built', out.length, 'pages:', out.join(' '));
