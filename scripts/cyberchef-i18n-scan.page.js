/**
 * CyberChef i18n 扫描 · 页面内脚本（由 scan-cyberchef-i18n.mjs 注入执行）
 * 运行环境是浏览器（headless Chrome），不是 Node。
 * 返回 Promise，结果经 CDP returnByValue 回传。
 */
(async function cyberchefI18nScan(cfg) {
  cfg = cfg || {};
  var maxSamples = cfg.maxSamples || 40;

  var CJK = /[\u4e00-\u9fa5]/;
  var LAT = /[A-Za-z]/;

  /* 白名单：算法 / 协议 / 品牌 / 格式名，按《计划》§6.3 保留原文 */
  var WL = new Set([
    'EN', 'Ok', 'OK', 'GCHQ', 'GitHub', 'Wikipedia', 'CyberChef', 'Apache', 'Crown Copyright',
    'URL', 'URI', 'JSON', 'XML', 'CSV', 'TSV', 'HTML', 'CSS', 'JS', 'YAML', 'TOML', 'BSON', 'CBOR', 'AMF', 'TLV',
    'Hex', 'Base64', 'Base32', 'Base58', 'Base85', 'Base45', 'Base62', 'Base92', 'Base64URL', 'Bech32', 'BCD',
    'AES', 'RSA', 'MD2', 'MD4', 'MD5', 'MD6', 'SHA', 'SHA1', 'SHA2', 'SHA3', 'SHA-1', 'SHA-256', 'SHA-512',
    'DES', '3DES', 'RC2', 'RC4', 'RC6', 'SM2', 'SM3', 'SM4', 'TEA', 'XTEA', 'XXTEA', 'XOR', 'AND', 'OR', 'NOT', 'ADD', 'SUB',
    'UTF-7', 'UTF-8', 'UTF-16', 'UTF-16LE', 'UTF-16BE', 'UTF-32', 'ASCII', 'Unicode', 'GBK', 'GB2312', 'Big5',
    'Latin1', 'ISO-8859', 'Windows-1252', 'EBCDIC', 'Mac OS Roman', 'Code page',
    'JWT', 'JWE', 'JWS', 'JWK', 'PGP', 'GPG', 'SSH', 'TLS', 'SSL', 'DNS', 'HTTP', 'HTTPS', 'IPv4', 'IPv6', 'MAC',
    'CRLF', 'LF', 'CR', 'EOL', 'BOM', 'CTPH', 'SSDEEP', 'TOTP', 'HOTP', 'UUID', 'QR', 'OCR', 'YARA', 'PCRE',
    'Chrome', 'Firefox', 'Edge', 'Safari', 'Windows', 'Linux', 'Unix', 'Android',
    'Raw', 'None', 'Auto', 'Binary', 'Octal', 'Decimal', 'Bytes', 'Bits', 'MiB', 'KiB', 'GiB', 'MB', 'KB', 'GB', 'TB', 'PB',
    'Magic', 'Chef', 'GoodStudy', 'Netlify', 'MIT', 'V8', 'Jq', 'Excel', 'Word', 'PDF', 'ZIP', 'GZIP', 'TAR',
    'ms', 'ns', 'on gitter', 'chat'
  ]);

  var SKIP_SEL = 'script,style,noscript,.material-icons,.cm-content,.cm-gutters,.cm-lineNumbers,.cm-selectionLayer,textarea';

  function regionOf(el) {
    if (!el || !el.closest) return 'other';
    var m = el.closest('.modal');
    if (m) return 'modal:' + (m.id || '?');
    if (el.closest('#banner')) return 'banner';
    if (el.closest('#operations')) return 'sidebar';
    if (el.closest('#recipe')) return 'recipe';
    if (el.closest('#controls')) return 'controls';
    if (el.closest('#input')) return 'input';
    if (el.closest('#output')) return 'output';
    if (el.closest('#loader-wrapper')) return 'preloader';
    return 'other';
  }

  var collected = new Map();

  function add(reg, kind, text, at) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    if (!t || !LAT.test(t) || CJK.test(t)) return;
    if (WL.has(t)) return;
    if (/^[\d\s.,:%+\-/()[\]{}#*=<>|&]+$/.test(t)) return;
    if (t.length <= 3 && /^[a-zA-Z0-9_-]+$/.test(t)) return;
    var key = reg + '|' + kind + '|' + t;
    if (collected.has(key)) { collected.get(key).n++; return; }
    collected.set(key, { reg: reg, kind: kind, text: t.slice(0, 200), n: 1, at: at });
  }

  function scanStatic() {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      var p = node.parentElement;
      if (!p || p.closest(SKIP_SEL)) continue;
      var li = p.closest('li.operation');
      /* 操作名（侧栏与配方卡片）故意保留英文 textContent，译文在 data-gs-zh / ::before 里 */
      if (li && li.hasAttribute('data-gs-zh')) continue;
      var cls = typeof p.className === 'string' && p.className ? '.' + p.className.trim().split(/\s+/)[0] : '';
      add(regionOf(p), 'text', node.nodeValue, p.tagName.toLowerCase() + (p.id ? '#' + p.id : '') + cls);
    }
    var ATTRS = ['title', 'placeholder', 'aria-label', 'data-help', 'data-help-title', 'data-original-title'];
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      var list = document.querySelectorAll('[' + a + ']');
      for (var j = 0; j < list.length; j++) {
        var el = list[j];
        if (el.closest(SKIP_SEL)) continue;
        if (el.id === 'gs-lang-toggle') continue;
        var v = el.getAttribute(a);
        if (!v) continue;
        add(regionOf(el), a, v.replace(/<[^>]+>/g, ' '), el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''));
      }
    }
  }

  function scanVocab() {
    var app = window.app;
    var ops = (app && app.operations) || {};
    var names = Object.keys(ops);
    var desc = [];
    var argNames = new Set();
    var hints = new Set();
    var values = new Set();
    var argTotal = 0;
    for (var k = 0; k < names.length; k++) {
      var op = ops[names[k]];
      if (op.description && LAT.test(op.description) && !CJK.test(op.description)) desc.push(names[k]);
      var argList = op.args || [];
      for (var a = 0; a < argList.length; a++) {
        var arg = argList[a];
        argTotal++;
        if (arg.name && LAT.test(arg.name) && !CJK.test(arg.name)) argNames.add(arg.name);
        if (arg.hint && LAT.test(arg.hint) && !CJK.test(arg.hint)) hints.add(arg.hint);
        if (Array.isArray(arg.value)) {
          for (var v = 0; v < arg.value.length; v++) {
            var s = arg.value[v];
            if (typeof s === 'string' && LAT.test(s) && !CJK.test(s)) values.add(s);
          }
        }
      }
    }
    return {
      opsTotal: names.length,
      descMissing: desc.length,
      argTotal: argTotal,
      argNames: Array.from(argNames),
      hints: Array.from(hints),
      values: Array.from(values)
    };
  }

  async function scanDynamic() {
    var found = [];
    function push(where, t) {
      var s = String(t || '').replace(/\s+/g, ' ').trim();
      if (s && LAT.test(s) && !CJK.test(s) && !WL.has(s)) found.push(where + ' :: ' + s.slice(0, 140));
    }
    var sel = ['.cm-search', '.cm-panels', '.cm-status-bar', '.io-info', '#bake-info', '#input-files-info', '.loading-msg', '.toast', '.bake-error'];
    for (var i = 0; i < sel.length; i++) {
      var nodes = document.querySelectorAll(sel[i]);
      for (var j = 0; j < nodes.length; j++) {
        var n = nodes[j];
        push(sel[i] + ':text', n.innerText || n.textContent);
        var kids = n.querySelectorAll('input,button,label,span,div');
        for (var k = 0; k < kids.length; k++) {
          push(sel[i] + ':placeholder', kids[k].getAttribute && kids[k].getAttribute('placeholder'));
          push(sel[i] + ':title', kids[k].getAttribute && kids[k].getAttribute('title'));
          push(sel[i] + ':aria', kids[k].getAttribute && kids[k].getAttribute('aria-label'));
        }
      }
    }
    return found;
  }

  async function scanOps() {
    var app = window.app;
    if (!app || !app.manager || !app.manager.recipe) return { skipped: 'app 未就绪' };
    var recipe = document.getElementById('rec-list');
    if (!recipe) return { skipped: 'rec-list 缺失' };
    var names = Object.keys(app.operations).sort();
    var perOp = {};
    var touched = 0;
    while (recipe.firstChild) recipe.removeChild(recipe.firstChild);
    for (var i = 0; i < names.length; i++) {
      var name = names[i];
      try {
        app.manager.recipe.addOperation(name);
        await new Promise(function (r) { setTimeout(r, 10); });
        var li = recipe.querySelector('li.operation:last-child');
        if (!li) continue;
        touched++;
        var texts = [];
        var walker = document.createTreeWalker(li, NodeFilter.SHOW_TEXT, null, false);
        var node;
        while ((node = walker.nextNode())) {
          var p = node.parentElement;
          if (!p || p.closest('.material-icons')) continue;
          var t = String(node.nodeValue || '').replace(/\s+/g, ' ').trim();
          if (!t || !LAT.test(t) || CJK.test(t) || WL.has(t)) continue;
          if (t.length <= 3 && /^[a-zA-Z0-9_-]+$/.test(t)) continue;
          texts.push(t.slice(0, 120));
        }
        var attrs = [];
        var withAttr = li.querySelectorAll('[title],[placeholder],[data-help],[data-help-title]');
        for (var a = 0; a < withAttr.length; a++) {
          var AT = ['title', 'placeholder', 'data-help', 'data-help-title'];
          for (var b = 0; b < AT.length; b++) {
            var v = withAttr[a].getAttribute(AT[b]);
            if (!v) continue;
            var s = v.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
            if (s && LAT.test(s) && !CJK.test(s) && !WL.has(s)) attrs.push(AT[b] + '=' + s.slice(0, 110));
          }
        }
        if (texts.length || attrs.length) {
          perOp[name] = { count: texts.length + attrs.length, texts: texts.slice(0, 10), attrs: attrs.slice(0, 5) };
        }
      } catch (e) {
        perOp[name] = { count: 1, error: String(e).slice(0, 120) };
      }
    }
    try { app.manager.recipe.clearRecipe(); } catch (e) {}
    return { opsTouched: touched, perOp: perOp };
  }

  /* 等操作列表就绪 */
  for (var w = 0; w < 120; w++) {
    if (document.querySelectorAll('#operations li.operation').length > 300) break;
    await new Promise(function (r) { setTimeout(r, 500); });
  }

  var dict = null;
  try {
    var resp = await fetch('i18n/zh.json', { cache: 'no-cache' });
    dict = await resp.json();
  } catch (e) {}

  scanStatic();
  var vocab = scanVocab();
  var dyn = await scanDynamic();
  var opScan = cfg.scanOps ? await scanOps() : null;

  var groups = {};
  collected.forEach(function (v) {
    var g = groups[v.reg] || (groups[v.reg] = { count: 0, kinds: {}, items: [] });
    g.count += v.n;
    g.kinds[v.kind] = (g.kinds[v.kind] || 0) + 1;
    if (g.items.length < maxSamples) g.items.push({ kind: v.kind, text: v.text, at: v.at });
  });

  var dictTables = null;
  if (dict) {
    dictTables = Object.keys(dict).map(function (k) {
      var val = dict[k];
      return k + ':' + (Array.isArray(val) ? val.length : Object.keys(val || {}).length);
    });
  }

  var total = 0;
  collected.forEach(function (v) { total += v.n; });

  return {
    dictTables: dictTables,
    lang: document.documentElement.getAttribute('data-cc-lang'),
    staticUnique: collected.size,
    staticTotal: total,
    groups: groups,
    vocab: vocab,
    dynamic: dyn,
    opScan: opScan
  };
});
