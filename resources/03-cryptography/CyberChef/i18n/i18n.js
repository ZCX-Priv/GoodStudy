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
  /* 文本翻译排除表：只排除“不能动文本”的区域。
     li.operation 不再整体排除——配方卡片里的参数名与提示必须能译；
     卡片/侧栏的“操作名”改由 isOpNameNode() 精确定位后跳过。 */
  var EXCLUDE_SEL = '.cm-editor, textarea, #search, script, style, noscript, .material-icons, .gs-lang-toggle, [contenteditable="true"]';
  /* 属性翻译要单独一套排除规则：li.operation 的**属性**必须能译（悬停简介在 data-content 上），
     要保护的只是它的**文本内容**（双击添加操作读 textContent），所以这里不排除 li.operation。 */
  var EXCLUDE_ATTR_SEL = '.cm-editor, textarea, script, style, noscript, .gs-lang-toggle, [contenteditable="true"]';
  /* data-content：bootstrap popover 正文，承载操作说明（含 <br>/<code>/<hr>/外链），按整串查表
     data-original-title：tooltip 插件缓存的 title 备份，不在表内就会在 hover 时闪回英文 */
  var ATTRS = ['title', 'placeholder', 'aria-label', 'data-content', 'data-original-title'];
  var ATTR_SEL = '[title],[placeholder],[aria-label],[data-content],[data-original-title]';
  var CJK = /[\u4e00-\u9fa5]/;

  /* 默认语言：优先用户手动选择的（localStorage 里记着），否则跟随浏览器语言（zh 开头 → 中文）。 */
  var lang = null;
  try {
    var saved = window.localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'zh') lang = saved;
  } catch (e) {}
  if (!lang) {
    var navLang = '';
    try {
      navLang = String(navigator.language || navigator.userLanguage || '').toLowerCase();
    } catch (e1) {}
    lang = navLang.indexOf('zh') === 0 ? 'zh' : 'en';
  }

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
    /* 合并顺序 = 优先级（后来的覆盖先前的）：
       args（参数名）最弱，因为 Key/Size/Type 这类词在别处可能语义不同；
       ui（界面文案）与 ops（操作名）最强，保证面板标题、操作名不被参数名盖掉。
       desc 是长句，不会与短词冲突。 */
    var bucket = [data.args, data.cats, data.desc, data.ui, data.ops];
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

  /* 操作名节点：CyberChef 依靠它识别操作（双击添加、拖拽、删除都读它），
     所以文本永远保持英文，译文只走 data-gs-zh + ::before。
       · 侧栏：#operations li.operation 自身的直接文本
       · 配方卡片：<div class="op-title"> */
  function isOpNameNode(node) {
    var p = node.parentNode;
    if (!p || p.nodeType !== 1) return false;
    if (p.closest && p.closest('.op-title')) return true;
    if (p.tagName === 'LI' && typeof p.className === 'string' && p.className.indexOf('operation') !== -1) return true;
    return false;
  }

  function translateNode(node) {
    if (isOpNameNode(node)) return;
    /* 执行按钮的文字由 applyBakeLabel 独占（伪元素显示译文、textContent 保持英文），
       通用文本翻译必须让位，否则会把 span 的 nodeValue 直接改成中文，
       等于拆了「原文不动」的地基，bakeClick 的官方分支又会被打穿。 */
    var pn = node.parentNode;
    if (pn && pn.nodeType === 1 && pn.closest && pn.closest('#bake')) return;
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
    var list = root.querySelectorAll(ATTR_SEL);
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
        var out = name === 'data-content' ? translatePopover(src) : translate(src);
        if (out !== null && value !== out) el.setAttribute(name, out);
      }
    }
  }

  /* 悬浮简介：CyberChef 把 description 与 infoURL 拼成一个串：
       <description><hr><a href='URL' target='_blank'>标题<i class='material-icons inline-link'>open_in_new</i></a> on Wikipedia
     所以先试整串命中，不中再把 <hr> 之后的部分拆出来：主体查 desc 表，尾部只把 “on Wikipedia” 汉化，
     链接标题（维基条目名）与 URL 保留原文，避免指向错误的条目。 */
  function translatePopover(src) {
    var whole = translate(src);
    if (whole !== null) return whole;
    var idx = src.indexOf('<hr>');
    if (idx < 0) return null;
    var body = src.slice(0, idx);
    var tail = src.slice(idx);
    var zhBody = translate(body);
    if (zhBody === null) return null;
    return zhBody + tail.replace(/\s*on Wikipedia\s*$/, '（维基百科）');
  }

  function restoreAttributes(root) {
    var list = root.querySelectorAll(ATTR_SEL);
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
    var list = document.querySelectorAll('#operations li.operation, #rec-list .op-title');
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
    var list = document.querySelectorAll('.gs-op-zh, [data-gs-zh]');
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

  /* ---------------- 执行按钮：同步译文（根治英文闪回） ----------------
   *
   * CyberChef 用 `span.innerText = "Cancel"` / `"Loading..."` 直接改写按钮文字，
   * 而通用观察器是 60ms 合帧 —— 实测中间会露出约 74ms 英文。
   *
   * 解法：按钮文字改走 data-gs-zh + ::before（textContent 保持英文），
   *      再给这枚 span 挂专属 MutationObserver：回调在微任务里同步更新译文，
   *      早于下一次绘制，因此没有任何一帧能看到英文。
   *      附带好处：textContent 仍是英文，官方 bakeClick 的 indexOf("Bake") 重新生效。
   */
  function applyBakeLabel(el) {
    if (!dict) return;
    var raw = el.textContent;
    if (!raw || !/\S/.test(raw)) return;
    var core = raw.replace(/^\s+|\s+$/g, '');
    var zh = lookup[core];
    if (zh === undefined) {
      /* 未收录的状态：不隐藏原文，避免按钮变成空白 */
      if (el.getAttribute('data-gs-zh')) {
        el.removeAttribute('data-gs-zh');
        el.className = el.className.replace(/\s*gs-op-zh/g, '');
      }
      return;
    }
    if (el.getAttribute('data-gs-zh') !== zh) el.setAttribute('data-gs-zh', zh);
    if (el.className.indexOf('gs-op-zh') === -1) {
      try {
        el.style.setProperty('--gs-op-size', window.getComputedStyle(el).fontSize);
      } catch (e) {}
      el.className = el.className + ' gs-op-zh';
    }
  }

  function bindBakeSync() {
    var span = document.querySelector('#bake > span');
    if (!span) return;
    applyBakeLabel(span);
    if (span.__gsSync) return;
    span.__gsSync = true;
    if (!window.MutationObserver) return;
    var mo = new MutationObserver(function () {
      applyBakeLabel(span);
    });
    mo.observe(span, { childList: true, characterData: true, subtree: true });
  }

  /* ---------------- 拖拽/双击后收起悬浮浮层 ----------------
   *
   * 操作条目的简介是 bootstrap popover（data-trigger="hover"、data-placement="right"）。
   * 拖拽时浏览器用 drag 组合事件替掉鼠标事件，mouseleave 不会派发，
   * 于是 popover 常驻在页面上（实测 dragend 后 800ms 仍 opacity:1 且可点击），
   * 它压在配方区/输入区左侧，把点击全吃掉 —— 用户看到的就是「输入区点不动，要连点几次」。
   *
   * 处置：dragstart / dragend / drop / dblclick 四个时机主动 hide，
   *      再兜底移除动画结束后仍残留的节点。
   */
  var floatingTimer = null;

  function dropFloatingNodes() {
    var tails = document.querySelectorAll('.popover, .tooltip');
    for (var k = tails.length - 1; k >= 0; k -= 1) {
      var n = tails[k];
      if (n.parentNode) n.parentNode.removeChild(n);
    }
  }

  function hideFloatingUi() {
    var jq = window.jQuery;
    if (jq && jq.fn) {
      if (jq.fn.popover) {
        try {
          jq('#operations li.operation').each(function () {
            try { jq(this).popover('hide'); } catch (e0) {}
          });
        } catch (e1) {}
      }
      if (jq.fn.tooltip) {
        try {
          jq('[data-toggle="tooltip"]').each(function () {
            try { jq(this).tooltip('hide'); } catch (e2) {}
          });
        } catch (e3) {}
      }
    }
    if (floatingTimer) window.clearTimeout(floatingTimer);
    floatingTimer = window.setTimeout(function () {
      dropFloatingNodes();
      floatingTimer = null;
    }, 220);
  }

  function bindFloatingCleanup() {
    if (window.__gsFloatingBound) return;
    window.__gsFloatingBound = true;
    document.addEventListener('dragstart', hideFloatingUi, true);
    document.addEventListener('dragend', hideFloatingUi, true);
    document.addEventListener('drop', hideFloatingUi, true);
    document.addEventListener('dblclick', hideFloatingUi, true);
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
      bindBakeSync();
      bindFloatingCleanup();
    } finally {
      applying = false;
    }
    /* 自己的翻译也会产生 mutation，清掉队列避免自激 */
    if (observer) {
      try { observer.takeRecords(); } catch (e) {}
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
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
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
