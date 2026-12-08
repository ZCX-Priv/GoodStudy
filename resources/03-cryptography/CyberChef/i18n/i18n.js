/*!
 * GoodStudy · CyberChef 中英双语层（显示层翻译，不改动 CyberChef 任何逻辑）
 *
 * 设计要点：
 * 1. 只替换界面文本与 title/placeholder/aria-label；输入、输出、搜索框、CodeMirror 一律跳过。
 * 2. 原文缓存在 WeakMap 里，切回英文是逐字还原，不是二次翻译。
 * 3. 操作名只在显示层替换，CyberChef 内部 name 不变 → Recipe 保存、分享、执行完全不受影响。
 * 4. 延迟到首次渲染后执行，用 requestAnimationFrame 合帧，避免阻塞首屏。
 *
 * Chrome 80 兼容：ES5 语法；不使用 replaceAll / Array.prototype.at / Object.hasOwn / 逻辑赋值。
 */
(function () {
  'use strict';

  var DICT_URL = 'i18n/zh.json';
  var LANG_KEY = 'goodstudy-cyberchef-lang';
  var EXCLUDE_SEL = '.cm-editor, textarea, #search, script, style, noscript, li.operation, .material-icons, .gs-lang-toggle, [contenteditable="true"]';
  /* 属性翻译要覆盖搜索框的 placeholder，因此单独一套排除规则 */
  var EXCLUDE_ATTR_SEL = '.cm-editor, textarea, script, style, noscript, li.operation, .gs-lang-toggle, [contenteditable="true"]';
  var ATTRS = ['title', 'placeholder', 'aria-label'];
  var CJK = /[\u4e00-\u9fa5]/;

  var lang = 'zh';
  try {
    var saved = window.localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'zh') lang = saved;
  } catch (e) {}

  var dict = null;
  var lookup = Object.create(null);
  var reverse = Object.create(null);
  var patterns = [];
  var textOrig = new WeakMap();
  var elOrig = new WeakMap();
  var attrOrig = new WeakMap();
  var observer = null;
  var pending = false;
  var applying = false;
  var searchGuard = false;
  var searchBound = false;

  /* ---------------- 词典 ---------------- */

  function mergeDict(data) {
    var bucket = [data.ui, data.cats, data.ops];
    for (var i = 0; i < bucket.length; i += 1) {
      var table = bucket[i];
      if (!table) continue;
      for (var key in table) {
        if (Object.prototype.hasOwnProperty.call(table, key)) lookup[key] = table[key];
      }
    }
    if (data.ops) {
      for (var en in data.ops) {
        if (Object.prototype.hasOwnProperty.call(data.ops, en)) {
          var zh = data.ops[en];
          if (!reverse[zh]) reverse[zh] = en;
        }
      }
    }
    if (data.patterns && data.patterns.length) {
      for (var p = 0; p < data.patterns.length; p += 1) {
        patterns.push({ re: new RegExp(data.patterns[p].re), zh: data.patterns[p].zh });
      }
    }
    dict = data;
  }

  function translate(core) {
    if (!dict || !core) return null;
    var hit = lookup[core];
    if (hit) return hit;
    for (var i = 0; i < patterns.length; i += 1) {
      if (!patterns[i].re.test(core)) continue;
      var tpl = patterns[i].zh;
      return core.replace(patterns[i].re, function () {
        var args = arguments;
        return tpl.replace(/\$(\d)/g, function (m, idx) {
          var value = args[Number(idx)];
          if (value === undefined) return '';
          var inner = lookup[value];
          return inner === undefined ? value : inner;
        });
      });
    }
    return null;
  }

  /* ---------------- 遍历工具 ---------------- */

  function excluded(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest) return !!el.closest(EXCLUDE_SEL);
    return false;
  }

  function excludedForAttr(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest) return !!el.closest(EXCLUDE_ATTR_SEL);
    return false;
  }

  function eachTextNode(root, fn, skipExcluded) {
    if (!root || !document.createTreeWalker) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var node = walker.nextNode();
    while (node) {
      if (!skipExcluded || !excluded(node.parentNode)) fn(node);
      node = walker.nextNode();
    }
  }

  function translateNode(node) {
    var raw = textOrig.get(node);
    if (raw === undefined) {
      raw = node.nodeValue;
      textOrig.set(node, raw);
    }
    if (!raw || !/\S/.test(raw)) return;
    var m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m) return;
    var out = translate(m[2]);
    if (out === null) return;
    var next = m[1] + out + m[3];
    if (node.nodeValue !== next) node.nodeValue = next;
  }

  function restoreNode(node) {
    var raw = textOrig.get(node);
    if (raw !== undefined && node.nodeValue !== raw) node.nodeValue = raw;
  }

  function translateAttributes(root) {
    var list = root.querySelectorAll('[title],[placeholder],[aria-label]');
    for (var i = 0; i < list.length; i += 1) {
      var el = list[i];
      if (excludedForAttr(el)) continue;
      var store = attrOrig.get(el);
      if (!store) {
        store = {};
        attrOrig.set(el, store);
      }
      for (var a = 0; a < ATTRS.length; a += 1) {
        var name = ATTRS[a];
        var value = el.getAttribute(name);
        if (value === null) continue;
        if (store[name] === undefined) store[name] = value;
        var src = store[name];
        if (!src || !/\S/.test(src)) continue;
        var out = translate(src);
        if (out !== null && value !== out) el.setAttribute(name, out);
      }
    }
  }

  function restoreAttributes(root) {
    var list = root.querySelectorAll('[title],[placeholder],[aria-label]');
    for (var i = 0; i < list.length; i += 1) {
      var el = list[i];
      var store = attrOrig.get(el);
      if (!store) continue;
      for (var a = 0; a < ATTRS.length; a += 1) {
        var name = ATTRS[a];
        if (store[name] !== undefined && el.getAttribute(name) !== store[name]) el.setAttribute(name, store[name]);
      }
    }
  }

  /* 操作名：CyberChef 靠 <li class="operation"> 的文本内容识别操作（双击添加、拖拽都读它），
     所以这里绝不能改 textContent，否则添加操作会失败。
     做法：把译文写进 data-gs-zh，用 ::before 伪元素显示，字号走 CSS 变量，原文保持不动。 */
  function translateOps() {
    var list = document.querySelectorAll('#operations li.operation');
    for (var i = 0; i < list.length; i += 1) {
      var el = list[i];
      var out = translate(el.textContent);
      if (out === null) continue;
      if (el.getAttribute('data-gs-zh') !== out) {
        el.setAttribute('data-gs-zh', out);
        el.style.setProperty('--gs-op-size', window.getComputedStyle(el).fontSize);
        el.className = el.className + ' gs-op-zh';
      }
    }
  }

  function restoreOps() {
    var list = document.querySelectorAll('li.operation.gs-op-zh, li.operation[data-gs-zh]');
    for (var i = 0; i < list.length; i += 1) {
      var el = list[i];
      el.removeAttribute('data-gs-zh');
      el.className = el.className.replace(/\s*gs-op-zh/g, '');
      try {
        el.style.removeProperty('--gs-op-size');
      } catch (e) {}
    }
  }

  /* ---------------- 修正被翻译打穿的逻辑 ----------------
   *
   * CyberChef 的 bakeClick 是「读按钮文字」决定做什么：
   *   document.getElementById("bake").textContent.indexOf("Bake") > 0 ? input.bakeAll()
   *                                : textContent.indexOf("Cancel") > 0 && worker.cancelBake()
   * 翻译成「执行！/ 取消」之后两个 indexOf 都是 -1，两条分支都不进 —— 手动点执行完全空转。
   * 自动执行走 silentBake、不经过这个按钮，所以只有「取消自动执行后再点按钮」才暴露。
   *
   * 不能直接替换 controls.bakeClick：按钮的监听器绑的是它的 bound 版本，
   * 换方法对已绑定的监听器无效（实测计数器始终为 0）。所以这里在按钮上再挂一个监听器：
   *   · 按钮是英文（Bake / Cancel）→ 直接 return，交给官方监听器，行为零改变；
   *   · 按钮是中文（执行！/ 取消 / 加载中）→ 官方监听器空转，由这里接管。
   * 语义与官方一致：烘焙中点击 = 取消，否则 = 烘焙。
   * 这是本层唯一一处必须碰 CyberChef 逻辑的地方，原因记在 docs/10-cryptography.md。
   */
  function bindBakeFallback() {
    var btn = document.getElementById('bake');
    if (!btn || btn.__gsBakeBound) return;
    btn.__gsBakeBound = true;
    btn.addEventListener('click', function () {
      var app = window.app;
      if (!app || !app.manager || !app.manager.controls) return;
      var text = btn.textContent || '';
      if (text.indexOf('Bake') !== -1 || text.indexOf('Cancel') !== -1) return;
      if (app.baking) {
        app.manager.worker.cancelBake(false, true);
      } else {
        app.manager.input.bakeAll();
      }
    });
  }

  /* ---------------- 应用 / 还原 ---------------- */

  function applyAll() {
    if (lang !== 'zh' || !dict) return;
    applying = true;
    try {
      translateOps();
      eachTextNode(document.body, translateNode, true);
      translateAttributes(document.body);
      bindSearch();
      bindBakeFallback();
    } finally {
      applying = false;
    }
    updateToggle();
  }

  function restoreAll() {
    applying = true;
    try {
      restoreOps();
      eachTextNode(document.body, restoreNode, false);
      restoreAttributes(document.body);
    } finally {
      applying = false;
    }
  }

  /* ---------------- 观察器 ---------------- */

  /* 用 setTimeout 而不是 requestAnimationFrame：iframe 里 rAF 会被浏览器节流甚至暂停，
     导致动态渲染出来的文案（如执行按钮）迟迟不翻译。 */
  function schedule() {
    if (pending || applying) return;
    pending = true;
    window.setTimeout(function () {
      if (!pending) return;
      pending = false;
      applyAll();
    }, 60);
  }

  function startObserver() {
    if (observer || !window.MutationObserver) return;
    observer = new MutationObserver(function () {
      schedule();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function stopObserver() {
    if (!observer) return;
    observer.disconnect();
    observer = null;
  }

  /* ---------------- 语言切换按钮 ---------------- */

  function updateToggle() {
    var btn = document.getElementById('gs-lang-toggle');
    if (!btn) return;
    var label = lang === 'zh' ? 'EN' : '中文';
    if (btn.textContent !== label) btn.textContent = label;
    btn.setAttribute('title', lang === 'zh' ? 'Switch to English' : '切换到中文');
    btn.setAttribute('aria-label', btn.getAttribute('title'));
  }

  function ensureToggle() {
    if (document.getElementById('gs-lang-toggle')) return;
    var host = document.getElementById('options');
    var parent = host && host.parentNode ? host.parentNode : document.querySelector('.title') || document.body;
    if (!parent) return;
    var btn = document.createElement('button');
    btn.id = 'gs-lang-toggle';
    btn.type = 'button';
    btn.className = 'gs-lang-toggle';
    btn.addEventListener('click', function () {
      setLang(lang === 'zh' ? 'en' : 'zh');
    });
    if (host && host.parentNode === parent) parent.insertBefore(btn, host);
    else parent.appendChild(btn);
    updateToggle();
  }

  function setLang(next) {
    lang = next === 'en' ? 'en' : 'zh';
    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch (e) {}
    document.documentElement.setAttribute('data-cc-lang', lang);
    document.documentElement.setAttribute('lang', lang === 'zh' ? 'zh-CN' : 'en');
    updateToggle();
    if (lang === 'zh') {
      applyAll();
      startObserver();
    } else {
      stopObserver();
      restoreAll();
    }
  }

  /* ---------------- 中文搜索适配 ----------------
   * CyberChef 的内部检索只认英文操作名。中文模式下把中文输入反查成唯一英文名，
   * 再触发原来的 input 事件，检索逻辑零改动。
   */
  function bindSearch() {
    if (searchBound) return;
    var input = document.getElementById('search');
    if (!input) return;
    searchBound = true;
    input.addEventListener('input', function () {
      if (lang !== 'zh' || searchGuard || !dict) return;
      var value = input.value;
      if (!CJK.test(value)) return;
      var key = value.replace(/^\s+|\s+$/g, '');
      if (!key) return;
      var hit = reverse[key];
      if (!hit) {
        var only = null;
        var count = 0;
        for (var zh in reverse) {
          if (Object.prototype.hasOwnProperty.call(reverse, zh) && zh.indexOf(key) !== -1) {
            count += 1;
            only = zh;
            if (count > 1) break;
          }
        }
        if (count === 1) hit = reverse[only];
      }
      if (!hit) return;
      searchGuard = true;
      input.value = hit;
      try {
        input.dispatchEvent(new Event('input', { bubbles: true }));
      } catch (e1) {
        var ev = document.createEvent('Event');
        ev.initEvent('input', true, true);
        input.dispatchEvent(ev);
      }
      /* CyberChef 的检索挂在 keyup 上，只派发 input 不会刷新结果 */
      try {
        input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'Unidentified' }));
      } catch (e2) {}
      searchGuard = false;
    });
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    document.documentElement.setAttribute('data-cc-lang', lang);
    document.documentElement.setAttribute('lang', lang === 'zh' ? 'zh-CN' : 'en');
    ensureToggle();

    window.fetch(DICT_URL, { cache: 'no-cache' })
      .then(function (res) {
        return res.json();
      })
      .then(function (data) {
        mergeDict(data);
        if (lang === 'zh') {
          applyAll();
          startObserver();
        }
      })
      .catch(function () {
        /* 词典加载失败：保持英文原样，功能不受影响 */
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
