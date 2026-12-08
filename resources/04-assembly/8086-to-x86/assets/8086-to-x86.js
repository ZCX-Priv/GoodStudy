/* ==========================================================================
   8086 → x86-32 · 页面私有交互
   1) 段:偏移 → 物理地址 计算器（parseHex / toHex / calc）
   2) 虚拟地址翻译 单步演示（renderTrans）
   题库判分由 courseware-kit.js 的 data-kit-quiz 接管，本文件不含导航/高亮。
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (sel, root) {
    return (root || document).querySelector(sel);
  };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  /* ---------- 8086 地址计算器 ---------- */
  var segIn = $('#segIn');
  var offIn = $('#offIn');
  var calcOut = $('#calcOut');
  var calcBreak = $('#calcBreak');
  var calcNote = $('#calcNote');

  function parseHex(s) {
    s = (s || '').trim().replace(/^0x/i, '');
    if (!/^[0-9a-fA-F]+$/.test(s)) return null;
    return parseInt(s, 16);
  }

  function toHex(n, w) {
    return '0x' + n.toString(16).toUpperCase().padStart(w, '0');
  }

  function calc() {
    var seg = parseHex(segIn.value);
    var off = parseHex(offIn.value);
    if (seg === null || off === null || seg > 0xFFFF || off > 0xFFFF) {
      calcOut.textContent = '—';
      calcNote.textContent = '请输入 0 ~ FFFF 之间的十六进制数';
      calcBreak.textContent = '';
      return;
    }
    calcNote.textContent = '';
    var phys = seg * 16 + off;
    calcBreak.textContent = toHex(seg, 4) + ' × 0x10 + ' + toHex(off, 4);
    calcOut.textContent = toHex(phys, 5);
  }

  if (segIn && offIn) {
    segIn.addEventListener('input', calc);
    offIn.addEventListener('input', calc);
    calc();
  }

  /* ---------- 04 虚拟地址翻译 步骤演示 ---------- */
  var transSteps = [
    {
      title: '步骤 1 · CPU 取出虚拟地址',
      text: '程序执行到一条访问内存的指令，给出一个<b>虚拟地址</b>。本例为 0x00401002，页大小固定 4KB（0x1000）。',
      mem: '<div class="mini-mem">' +
        '<div class="col"><h5>当前输入</h5>' +
          '<div class="row"><span>虚拟地址</span><span class="v">0x00401002</span></div>' +
          '<div class="row"><span>页大小</span><span class="pend">0x1000（4KB）</span></div>' +
        '</div>' +
        '<div class="col"><h5>要做的事</h5>' +
          '<ul class="list"><li>把它拆成“页号 + 页内偏移”</li><li>查页表换成物理页帧</li><li>拼出物理地址</li></ul>' +
        '</div>' +
      '</div>'
    },
    {
      title: '步骤 2 · 拆成“虚拟页号 + 页内偏移”',
      text: '页大小 0x1000 意味着<b>低 12 位</b>是页内偏移，剩下的高位就是虚拟页号。0x00401002 → 页号 <b>0x00401</b>，偏移 <b>0x002</b>。',
      mem: '<div class="mini-mem">' +
        '<div class="col"><h5>虚拟地址 0x00401002</h5>' +
          '<div class="row"><span>虚拟页号（高 20 位）</span><span class="v">0x00401</span></div>' +
          '<div class="row"><span>页内偏移（低 12 位）</span><span class="v">0x002</span></div>' +
        '</div>' +
        '<div class="col"><h5>说明</h5>' +
          '<ul class="list"><li>页号：用来查页表</li><li>偏移：最后原样保留，直接拼到物理页帧后</li></ul>' +
        '</div>' +
      '</div>'
    },
    {
      title: '步骤 3 · 查页表：页号 → 物理页帧',
      text: '用虚拟页号 0x00401 去查<b>本进程的页表</b>，得到它对应的物理页帧。这里命中：0x00401 → 页帧 <b>0x00A00</b>（在内存）。注意页表里也可能标“不在内存”（见第 4 章末的缺页说明）。',
      mem: '<div class="mini-mem">' +
        '<div class="col"><h5>本进程页表（节选）</h5>' +
          '<div class="row"><span>虚拟页 0x00400</span><span class="pend">→ 0x009B0</span></div>' +
          '<div class="row hit"><span>虚拟页 0x00401</span><span class="ok">→ 0x00A00 ✓</span></div>' +
          '<div class="row"><span>虚拟页 0x00402</span><span class="pend">→ 不在内存（缺页）</span></div>' +
        '</div>' +
        '<div class="col"><h5>结果</h5>' +
          '<ul class="list"><li class="found"><span class="chk">✓</span>命中页帧 0x00A00</li><li>若“不在内存”则触发缺页中断</li></ul>' +
        '</div>' +
      '</div>'
    },
    {
      title: '步骤 4 · 拼出物理地址',
      text: '把查到的物理页帧 0x00A00，加上原样保留的页内偏移 0x002，得到最终<b>物理地址 0x00A00002</b>。CPU 就去这个真实的物理位置读写。',
      mem: '<div class="mini-mem">' +
        '<div class="col"><h5>拼接</h5>' +
          '<div class="row"><span>物理页帧</span><span class="v">0x00A00</span></div>' +
          '<div class="row"><span>+ 页内偏移</span><span class="v">0x002</span></div>' +
          '<div class="row"><span>= 物理地址</span><span class="ok">0x00A00002</span></div>' +
        '</div>' +
        '<div class="col"><h5>一句话</h5>' +
          '<ul class="list"><li>页号 →（查页表）→ 页帧</li><li>偏移不变，直接拼接</li></ul>' +
        '</div>' +
      '</div>'
    }
  ];

  var transPanel = $('#transPanel');
  var transStepEls = $$('#transSteps .demo-step');
  var transNext = $('#transNext');
  var transReset = $('#transReset');
  var tStep = 0;

  function renderTrans(i) {
    if (!transPanel) return;
    var d = transSteps[i];
    transPanel.innerHTML = '<h3>' + d.title + '</h3><p class="demo-text">' + d.text + '</p>' + d.mem;
    transStepEls.forEach(function (el, idx) {
      if (idx < i) el.className = 'demo-step is-done';
      else if (idx === i) el.className = 'demo-step is-on';
      else el.className = 'demo-step';
    });
    transNext.textContent = (i === transSteps.length - 1) ? '✓ 完成' : '下一步 →';
    transNext.disabled = (i === transSteps.length - 1);
  }

  if (transPanel) {
    transStepEls.forEach(function (el, idx) {
      el.addEventListener('click', function () {
        tStep = idx;
        renderTrans(tStep);
      });
    });
    transNext.addEventListener('click', function () {
      if (tStep < transSteps.length - 1) {
        tStep += 1;
        renderTrans(tStep);
      }
    });
    transReset.addEventListener('click', function () {
      tStep = 0;
      renderTrans(0);
      transNext.disabled = false;
    });
    renderTrans(0);
  }
})();
