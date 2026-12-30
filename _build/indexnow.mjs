// 向 IndexNow（Bing 等）提交全站 URL：node _build/indexnow.mjs
// 只在网站已经部署上线、并且 https://lingdongyun.cn.com/<密钥>.txt 能打开之后再运行。
// 加参数 --dry 只打印将要提交的内容，不发送。
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const host = 'lingdongyun.cn.com';
const key = readFileSync(join(HERE, 'indexnow-key.txt'), 'utf8').trim();
const urlList = JSON.parse(readFileSync(join(HERE, 'urls.json'), 'utf8'));
const payload = { host, key, keyLocation: `https://${host}/${key}.txt`, urlList };
if (process.argv.includes('--dry')) { console.log(JSON.stringify(payload, null, 1)); process.exit(0); }

const check = await fetch(payload.keyLocation).then(r => r.ok ? r.text() : '').catch(() => '');
if (check.trim() !== key) { console.error('密钥文件还不能从线上访问：' + payload.keyLocation + '\n请先部署网站，再运行本脚本。'); process.exit(1); }
const res = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(payload) });
console.log('IndexNow 返回状态：', res.status, res.statusText, '（200 或 202 表示已接收，不代表已收录）');
