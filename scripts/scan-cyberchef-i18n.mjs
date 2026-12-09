/**
 * GoodStudy · CyberChef i18n 覆盖率扫描器
 *
 * 用途：把「汉化还剩哪些英文」从人眼抽查变成可执行清单。
 *   node scripts/scan-cyberchef-i18n.mjs                 # 扫静态区 + 词表缺口
 *   node scripts/scan-cyberchef-i18n.mjs --ops           # 额外遍历 506 个操作的参数面板（慢，1–3 分钟）
 *   node scripts/scan-cyberchef-i18n.mjs --port 5173     # 指定 dev server 端口
 *   node scripts/scan-cyberchef-i18n.mjs --keep          # 保留 headless Chrome，便于人工接管
 *
 * 原理：spawn 一个 headless Chrome（--remote-debugging-port），用 CDP 打开 dev server 上的
 *       CyberChef 页面，注入 scripts/cyberchef-i18n-scan.page.js，收集「含拉丁字母且不含汉字」
 *       的文本与属性。判定口径与 i18n/i18n.js 一致：带 data-gs-zh 的操作名不算残留。
 *
 * 输出：控制台摘要 + .cache/i18n-scan/residue.json（完整清单）
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

const args = process.argv.slice(2);
const getArg = (name, def) => {
  const i = args.indexOf('--' + name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def;
};
const hasFlag = (name) => args.includes('--' + name);

const PORT = getArg('port', '5174');
const OUT_DIR = path.resolve(ROOT, getArg('out', '.cache/i18n-scan'));
const SCAN_OPS = hasFlag('ops');
const KEEP = hasFlag('keep');
const CDP_PORT = Number(getArg('cdp-port', '9223'));
const PROFILE = path.join(OUT_DIR, 'profile');
const PAGE_SCRIPT_PATH = path.join(HERE, 'cyberchef-i18n-scan.page.js');

const BROWSER_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  path.join(os.homedir(), 'AppData/Local/Google/Chrome/Application/chrome.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);

function findBrowser() {
  for (const p of BROWSER_CANDIDATES) if (fs.existsSync(p)) return p;
  throw new Error('找不到 Chrome/Edge，可用 CHROME_PATH 环境变量指定');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 极简 CDP 客户端：按 id 收发 JSON 帧 */
class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      }
    });
  }
  send(method, params = {}, sessionId, timeoutMs = 600000) {
    const id = ++this.id;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    this.ws.send(JSON.stringify(payload));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error('CDP 超时: ' + method));
        }
      }, timeoutMs);
    });
  }
}

async function main() {
  if (!fs.existsSync(PAGE_SCRIPT_PATH)) throw new Error('缺少页面脚本：' + PAGE_SCRIPT_PATH);
  const pageScript = fs.readFileSync(PAGE_SCRIPT_PATH, 'utf8');

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = findBrowser();
  const url = `http://127.0.0.1:${PORT}/resources/03-cryptography/CyberChef/index.html`;

  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
  } catch (e) {
    console.error(`[scan] dev server 不可达：${url}\n       先跑 npm run dev（日志 .cache/dev.log）\n       ${e.message}`);
    process.exit(2);
  }

  const child = spawn(browser, [
    '--headless=new',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${PROFILE}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--window-size=1600,1000',
    'about:blank',
  ], { stdio: 'ignore' });

  const cleanup = () => {
    if (!KEEP && child && !child.killed) {
      try { child.kill(); } catch {}
    }
  };
  process.on('exit', cleanup);

  let wsUrl = null;
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`);
      const j = await r.json();
      wsUrl = j.webSocketDebuggerUrl;
      if (wsUrl) break;
    } catch {}
    await sleep(500);
  }
  if (!wsUrl) {
    cleanup();
    throw new Error('CDP 未就绪，端口 ' + CDP_PORT);
  }

  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  const cdp = new CDP(ws);

  const { targetId } = await cdp.send('Target.createTarget', { url });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  await cdp.send('Runtime.enable', {}, sessionId);
  await cdp.send('Page.enable', {}, sessionId);

  const start = Date.now();
  let ready = false;
  while (Date.now() - start < 180000) {
    const r = await cdp.send('Runtime.evaluate', {
      expression: `document.querySelectorAll('#operations li.operation').length`,
      returnByValue: true,
    }, sessionId, 30000).catch(() => null);
    if (r && r.result && r.result.value > 300) { ready = true; break; }
    await sleep(1000);
  }
  if (!ready) console.warn('[scan] 操作列表未在 180s 内就绪，仍继续扫描');

  const cfg = { scanOps: SCAN_OPS, maxSamples: 40 };
  /* 页面脚本以注释开头、以 `;` 结尾，包成表达式前先去尾分号（否则 `((async function(){…});)(cfg)` 是语法错误） */
  const pageExpr = pageScript.trim().replace(/;\s*$/, '');
  const expr = '(' + pageExpr + ')(' + JSON.stringify(cfg) + ')';
  const res = await cdp.send('Runtime.evaluate', {
    expression: expr,
    awaitPromise: true,
    returnByValue: true,
  }, sessionId, 900000);

  if (res.exceptionDetails) {
    console.error('[scan] 页面脚本异常：', JSON.stringify(res.exceptionDetails).slice(0, 1500));
  }
  const data = res.result && res.result.value;
  if (!data) {
    cleanup();
    throw new Error('扫描无结果');
  }

  const outFile = path.join(OUT_DIR, 'residue.json');
  fs.writeFileSync(outFile, JSON.stringify(data, null, 2), 'utf8');

  console.log('');
  console.log('=== CyberChef i18n 扫描 ===');
  console.log(`词典表：${(data.dictTables || []).join('  ') || '(读取失败)'}`);
  console.log(`语言：${data.lang}`);
  console.log(`静态残留：${data.staticUnique} 条唯一 / ${data.staticTotal} 处`);
  Object.entries(data.groups || {})
    .sort((a, b) => b[1].count - a[1].count)
    .forEach(([reg, g]) => console.log(`  ${reg.padEnd(24)} ${String(g.count).padStart(5)} 处  ${JSON.stringify(g.kinds)}`));
  const v = data.vocab || {};
  console.log(`词表缺口：操作说明 ${v.descMissing}/${v.opsTotal}，参数名 ${(v.argNames || []).length}，提示 ${(v.hints || []).length}，选项值 ${(v.values || []).length}`);
  if (data.dynamic && data.dynamic.length) {
    console.log(`动态区残留 ${data.dynamic.length} 条：`);
    data.dynamic.slice(0, 12).forEach((d) => console.log('  ' + d));
  }
  if (data.opScan) {
    const per = data.opScan.perOp || {};
    const bad = Object.entries(per).filter(([, x]) => (x.count || 0) > 0 || x.error);
    console.log(`操作面板：遍历 ${data.opScan.opsTouched || 0} 个，有残留 ${bad.length} 个`);
    bad.slice(0, 12).forEach(([k, x]) => console.log(`  ${k}: ${JSON.stringify(x).slice(0, 170)}`));
  }
  console.log(`明细：${outFile}`);
  console.log('');

  ws.close();
  cleanup();
}

main().catch((e) => {
  console.error('[scan] 失败：', e && e.message ? e.message : e);
  process.exit(1);
});
