import type { Plugin, ViteDevServer } from 'vite';
import { transformWithEsbuild } from 'vite';

/**
 * dev 端的 Chrome 60/61 通道。
 *
 * 为什么需要它：Vite 5 的 dev 服务器只服务现代浏览器 —— 它注入的每个模块都带
 * `import.meta.hot`，`/@vite/client` 与 `/@react-refresh` 里还有 `import.meta` 与 `?.`。
 * Chrome 61 连 `import.meta`（64 起）都没有，整条模块图在**解析期**就全灭，
 * 表现为首屏进度封顶在 21%（`styled` 里程碑永远等不到 —— dev 的 CSS 也是 JS 注入的）。
 * 语法错误无法 polyfill，只能在「发什么代码」这一层分流。
 *
 * 分流判据与生产产物（scripts/build-chrome60-legacy.mjs）完全一致：
 * `new Function('…o?.x')` 抛错 = 老浏览器。注意**不能**用「支不支持 module」判断：
 * Chrome 61 支持 module 却不支持 `?.`，按 module 分流正是线上卡在 57% 的原因。
 *
 * 实现分成两半：
 *
 *   1. HTML 里注入 ES5 探针（解析期同步执行）：老浏览器先同步引垫片，再请求
 *      `/src/main.tsx?legacy=1`；现代浏览器原样请求 `/src/main.tsx`（HMR 一点不少）。
 *   2. 带 `?legacy=1` 的请求由中间件接管：先让 Vite 走完整管线（`transformRequest`，
 *      含 TS/JSX/CSS/依赖改写），拿到**最终产物**后再做三件事 ——
 *      把两个运行时模块换成 stub、剥掉 `import.meta`、用 esbuild 降到 `chrome60`
 *      （顺带修掉源码里的 `catch {}`，那是 66 起），最后把子模块地址也挂上 `?legacy=1`，
 *      让整张图自传播。
 *
 * 为什么在「响应阶段」而不是 `transform` 钩子里改：Vite 的 import-analysis 在用户
 * post 插件之后运行，会把我们加在 import 地址上的查询串**规范化掉**（实测：
 * `from "/src/App.tsx?legacy=1"` 被重写成 `from "/src/App.tsx"`），传播必然断链。
 * 拿到最终产物再改，子地址就是浏览器真正会请求的地址，链路才稳。
 *
 * 代价（有意接受）：legacy 通道没有 HMR（hot 是空实现），改完手动刷新；
 * 报错行号指向降级后的代码。dev-only，生产产物完全不受影响。
 */

/** 分流标记：出现在 URL 里表示「这份模块要降级给老浏览器」 */
const LEGACY_Q = 'legacy=1';

/** 垫片地址：dev 期间由 Vite 直接静态服务（resources 目录本来就在 root 下） */
const POLYFILL_URL = '/resources/_shared/polyfill-chrome60.js';

/** 入口模块（只有这个 src 会被换成探针；课件页 iframe 里的 module 标签一律不碰） */
const ENTRY_SRC = '/src/main.tsx';

/**
 * `/@vite/client` 的替身：只保留 CSS 注入与 hot 空实现。
 * 真实客户端 137 KB，用了 `import.meta`，Chrome 61 解析不了。
 */
const CLIENT_STUB = `export function createHotContext() {
  return {
    data: {},
    accept: function () {}, acceptExports: function () {}, dispose: function () {}, prune: function () {},
    decline: function () {}, invalidate: function () {}, on: function () {}, off: function () {}, send: function () {}
  };
}
var injected = {};
export function updateStyle(id, content) {
  var el = injected[id];
  if (!el) {
    el = document.createElement('style');
    el.type = 'text/css';
    el.setAttribute('data-vite-dev-id', id);
    (document.head || document.documentElement).appendChild(el);
    injected[id] = el;
  }
  if (el.textContent !== content) el.textContent = content;
}
export function removeStyle(id) {
  var el = injected[id];
  if (el && el.parentNode) el.parentNode.removeChild(el);
  injected[id] = null;
}
export function injectQuery(url, query) {
  return url.indexOf('?') !== -1 ? url + '&' + query : url + '?' + query;
}
`;

/**
 * `/@react-refresh` 的替身。
 *
 * 真实运行时里有 `?.`（扫描实测 1 处），Chrome 61 解析不了；而 plugin-react 生成的代码
 * 会**不带守卫地**调用 `getRefreshReg` / `createSignatureFunctionForTransform`，
 * CSS 模块又会**不带守卫地**调 `hot.accept()` —— 所以这里必须是一个「全套空实现」，
 * 不能只放几个函数，也不能让 hot 变成 null（那会让 `hot.accept()` 直接 TypeError）。
 */
const REFRESH_STUB = `export function injectIntoGlobalHook() {}
export function register() {}
export function getFamilyByID() { return null; }
export function getRefreshReg() { return function () {}; }
export function setSignature() {}
export function createSignatureFunctionForTransform() { return function (f) { return f; }; }
export function registerExportsForReactRefresh() {}
export function validateRefreshBoundaryAndEnqueueUpdate() { return null; }
export function __hmr_import() { return Promise.resolve({}); }
export default {
  injectIntoGlobalHook: injectIntoGlobalHook,
  register: register,
  getRefreshReg: getRefreshReg,
  createSignatureFunctionForTransform: createSignatureFunctionForTransform
};
`;

/** 剥掉 `import.meta.*` 之后需要的头部变量（var 提升，放在 import 之前也合法） */
const LEGACY_HEADER =
  'var __LEGACY_HOT__ = { data: {},' +
  ' accept: function () {}, acceptExports: function () {}, dispose: function () {}, prune: function () {},' +
  ' decline: function () {}, invalidate: function () {}, on: function () {}, off: function () {}, send: function () {} },\n' +
  "    __LEGACY_ENV__ = { BASE_URL: '/', MODE: 'development', DEV: true, PROD: false, SSR: false },\n" +
  '    __LEGACY_META__ = { url: location.href, hot: __LEGACY_HOT__ };\n';

/**
 * HTML 里的探针：ES5、解析期同步执行，负责「先选通道，再把入口装上去」。
 *
 * 为什么不用 document.write 写脚本标签：实测在 Chrome 61 下它会把后面的 HTML 吃掉
 * （首屏进度引擎那段 <script> 再也执行不到，`window.__boot` 永远是 undefined）。
 * 改用 createElement + 显式 `async = false`：执行顺序有保证，也不去碰解析器状态。
 * 代价是入口变成三段动态模块（dev 本地，毫秒级），换来老浏览器零额外下载。
 */
function probeScript(entry: string): string {
  const legacyEntry = JSON.stringify(entry + '?' + LEGACY_Q);
  const polyfillUrl = JSON.stringify(POLYFILL_URL);
  return (
    '<script>\n' +
    '      /* Chrome 60/61 分流探针（dev-only，由 build/legacy-dev-plugin.ts 注入）。\n' +
    '         判据是「支不支持 ?.」而不是「支不支持 module」：61 支持 module 却不支持 ?.。 */\n' +
    '      (function () {\n' +
    '        var legacy = false;\n' +
    "        try { new Function('var o={x:1};return o?.x'); } catch (e) { legacy = true; }\n" +
    '        window.__LEGACY_DEV__ = legacy;\n' +
    '        var head = document.head || document.documentElement;\n' +
    '        function mod(src, code) {\n' +
    "          var s = document.createElement('script');\n" +
    "          s.type = 'module';\n" +
    '          s.async = false;\n' +
    '          if (src) { s.src = src; } else { s.textContent = code; }\n' +
    '          head.appendChild(s);\n' +
    '          return s;\n' +
    '        }\n' +
    '        if (!legacy) {\n' +
    "          mod('/@vite/client');\n" +
    '          /* plugin-react 的 preamble：只在现代通道装 */\n' +
    '          mod(null, \'import { injectIntoGlobalHook } from "/@react-refresh";\' +\n' +
    '            \'injectIntoGlobalHook(window);\' +\n' +
    '            \'window.$RefreshReg$ = function () {};\' +\n' +
    '            \'window.$RefreshSig$ = function () { return function (t) { return t; }; };\');\n' +
    '          mod(' + JSON.stringify(entry) + ');\n' +
    '          return;\n' +
    '        }\n' +
    '        /* plugin-react 在模块顶层不包守卫地调用 $RefreshReg$ / $RefreshSig$，\n' +
    '           legacy 通道没有 preamble，必须把这两个全局补成空实现，否则整页 ReferenceError */\n' +
    '        window.$RefreshReg$ = function () {};\n' +
    '        window.$RefreshSig$ = function () { return function (t) { return t; }; };\n' +
    '        /* 老浏览器：垫片先执行完，再装入口 */\n' +
    "        var poly = document.createElement('script');\n" +
    '        poly.src = ' + polyfillUrl + ';\n' +
    '        poly.onload = function () { mod(' + legacyEntry + '); };\n' +
    '        head.appendChild(poly);\n' +
    '      })();\n' +
    '    </script>'
  );
}

/** 把 Vite 最终产物改成 Chrome 60 能跑的版本 */
async function toLegacyCode(code: string, filename: string): Promise<string> {
  let out = code;

  /* 1) 两个运行时模块 → stub（浏览器会带着 ?legacy=1 去请求，中间件直接回替身） */
  out = out.replace(/(["'])\/@vite\/client\1/g, '$1/@vite/client?' + LEGACY_Q + '$1');
  out = out.replace(/(["'])\/@react-refresh\1/g, '$1/@react-refresh?' + LEGACY_Q + '$1');

  /* 2) 子模块自传播：只改 import/from 位置，避免碰到 CSS 正文字符串 */
  out = out.replace(/\b(from|import)\s*(["'])(\/[^"']*)\2/g, function (whole, keyword, quote, spec) {
    if (!/^\/(?:src|resources)\//.test(spec)) return whole;
    const joiner = spec.indexOf('?') === -1 ? '?' : '&';
    return keyword + ' ' + quote + spec + joiner + LEGACY_Q + quote;
  });

  /* 3) import.meta 全家：61 连这个词都解析不了，必须换成变量。
        hot 给的是「空实现对象」而不是 null —— CSS 模块会不带守卫地调 hot.accept()。 */
  out = out.replace(/\bimport\.meta\.hot\b/g, '__LEGACY_HOT__');
  out = out.replace(/\bimport\.meta\.env\b/g, '__LEGACY_ENV__');
  out = out.replace(/\bimport\.meta\b/g, '__LEGACY_META__');

  out = LEGACY_HEADER + out;

  /* 4) 降到 chrome60：主要把源码里的 `catch {`（66 起）补上绑定，顺带兜住其它现代语法 */
  const result = await transformWithEsbuild(out, filename, {
    loader: 'js',
    target: 'chrome60',
    sourcemap: false,
  });

  return result.code;
}

export function legacyDevPlugin(): Plugin {
  return {
    name: 'goodstudy:legacy-dev',
    apply: 'serve',

    /* 注册在 Vite 内部中间件之前：带 ?legacy=1 的请求完全由这里接管 */
    configureServer(server) {
      server.middlewares.use(legacyMiddleware(server));
    },

    /* order: 'post' —— 要等 plugin-react 把 preamble、Vite 把 client 标签注入完再改 */
    transformIndexHtml: {
      order: 'post',
      handler(html: string): string {
        let out = html;

        /* 1) 拆掉 Vite 注入的 client 标签与 plugin-react 的 preamble：两者都由探针按通道重写 */
        out = out.replace(/[ \t]*<script type="module" src="\/@vite\/client"><\/script>\r?\n?/g, '');
        out = out.replace(/[ \t]*<script type="module">import \{ injectIntoGlobalHook \}[\s\S]*?<\/script>\r?\n?/g, '');

        /* 2) 入口标签换成探针。只认 /src/main.tsx —— 课件页 iframe 里也有 type="module"
              的标签，那些页面由 resources 插件原样服务，不能被改成探针 */
        const entryRe = new RegExp(
          '[ \\t]*<script type="module" src="' + ENTRY_SRC.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"></script>'
        );
        if (!entryRe.test(out)) {
          throw new Error('[legacy-dev] 没在 index.html 里找到入口 <script type="module" src="' + ENTRY_SRC + '">');
        }
        out = out.replace(entryRe, probeScript(ENTRY_SRC));

        return out;
      },
    },
  };
}

function legacyMiddleware(server: ViteDevServer) {
  return async function (req: any, res: any, next: (err?: any) => void) {
    const url: string = req.url || '';
    if (url.indexOf(LEGACY_Q) === -1) return next();

    const path = url.split('?')[0];

    /* 两个 stub 直接回，不经过 Vite 管线 */
    const stub = path === '/@vite/client' ? CLIENT_STUB : path === '/@react-refresh' ? REFRESH_STUB : null;
    if (stub) {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.end(stub);
      return;
    }

    try {
      /* 让 Vite 走完整管线（TS/JSX/CSS/依赖改写全在里头），拿最终产物 */
      const result = await server.transformRequest(url);
      if (!result) return next();

      const code = await toLegacyCode(result.code, path);
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.end(code);
    } catch (err) {
      next(err);
    }
  };
}
