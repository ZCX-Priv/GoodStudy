/* ==========================================================================
   8086 基础 · 页面私有交互
   1) 段:偏移 → 物理地址 计算器（parseHex / toHex / calc）
   2) 单步执行演示（renderStep）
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

  /* ---------- 程序运行 步骤演示 ---------- */
  var STEPS = [
    {
      title: '初始 · CS:IP 指向第 1 条',
      text: '程序刚加载好，寄存器都是 0，<b>CS:IP 指向第一条指令</b> mov ax, 5。',
      mem: '<div class="mini-mem"><div class="col"><h5>指令序列</h5><div class="row hit"><span>→ mov ax, 5</span></div><div class="row"><span>&nbsp;&nbsp;add ax, 3</span></div><div class="row"><span>&nbsp;&nbsp;mov bx, ax</span></div></div><div class="col"><h5>寄存器</h5><div class="row"><span>AX</span><span class="pend">0</span></div><div class="row"><span>BX</span><span class="pend">0</span></div><div class="row"><span>IP</span><span class="v">第 1 条</span></div></div></div>'
    },
    {
      title: '执行 mov ax, 5',
      text: '把 5 放进 AX。执行完，<b>AX 变成 5</b>，IP 自动前进到第 2 条。',
      mem: '<div class="mini-mem"><div class="col"><h5>指令序列</h5><div class="row"><span>&nbsp;&nbsp;mov ax, 5</span></div><div class="row hit"><span>→ add ax, 3</span></div><div class="row"><span>&nbsp;&nbsp;mov bx, ax</span></div></div><div class="col"><h5>寄存器</h5><div class="row"><span>AX</span><span class="ok">5</span></div><div class="row"><span>BX</span><span class="pend">0</span></div><div class="row"><span>IP</span><span class="v">第 2 条</span></div></div></div>'
    },
    {
      title: '执行 add ax, 3',
      text: 'AX 加 3：5 + 3 = 8。<b>AX 变成 8</b>，IP 前进到第 3 条。',
      mem: '<div class="mini-mem"><div class="col"><h5>指令序列</h5><div class="row"><span>&nbsp;&nbsp;mov ax, 5</span></div><div class="row"><span>&nbsp;&nbsp;add ax, 3</span></div><div class="row hit"><span>→ mov bx, ax</span></div></div><div class="col"><h5>寄存器</h5><div class="row"><span>AX</span><span class="ok">8</span></div><div class="row"><span>BX</span><span class="pend">0</span></div><div class="row"><span>IP</span><span class="v">第 3 条</span></div></div></div>'
    },
    {
      title: '执行 mov bx, ax',
      text: '把 AX 的值复制给 BX。<b>BX 也变成 8</b>。三条指令执行完毕。',
      mem: '<div class="mini-mem"><div class="col"><h5>指令序列</h5><div class="row"><span>&nbsp;&nbsp;mov ax, 5</span></div><div class="row"><span>&nbsp;&nbsp;add ax, 3</span></div><div class="row hit"><span>✓ mov bx, ax</span></div></div><div class="col"><h5>寄存器</h5><div class="row"><span>AX</span><span class="ok">8</span></div><div class="row"><span>BX</span><span class="ok">8</span></div><div class="row"><span>IP</span><span class="v">已前进</span></div></div></div>'
    }
  ];

  var demoPanel = $('#demoPanel');
  var demoStepEls = $$('#demoSteps .demo-step');
  var demoNext = $('#demoNext');
  var demoReset = $('#demoReset');
  var curStep = 0;

  function renderStep(i) {
    if (!demoPanel) return;
    var d = STEPS[i];
    demoPanel.innerHTML = '<h3>' + d.title + '</h3><p class="demo-text">' + d.text + '</p>' + d.mem;
    demoStepEls.forEach(function (el, idx) {
      if (idx < i) el.className = 'demo-step is-done';
      else if (idx === i) el.className = 'demo-step is-on';
      else el.className = 'demo-step';
    });
    demoNext.textContent = (i === STEPS.length - 1) ? '✓ 完成' : '下一步 →';
    demoNext.disabled = (i === STEPS.length - 1);
  }

  if (demoPanel) {
    demoStepEls.forEach(function (el, idx) {
      el.addEventListener('click', function () {
        curStep = idx;
        renderStep(curStep);
      });
    });
    demoNext.addEventListener('click', function () {
      if (curStep < STEPS.length - 1) {
        curStep += 1;
        renderStep(curStep);
      }
    });
    demoReset.addEventListener('click', function () {
      curStep = 0;
      renderStep(0);
      demoNext.disabled = false;
    });
    renderStep(0);
  }
})();
