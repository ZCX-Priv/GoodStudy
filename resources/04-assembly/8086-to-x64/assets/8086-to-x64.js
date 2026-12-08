/* ==========================================================================
   8086 → x64 · 页面私有交互
   1) Windows x64 一次函数调用 单步演示（renderStep）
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

  /* ---------- 步骤演示：Windows x64 一次函数调用 ---------- */
  var STEPS = [
    {
      title: '步骤 1 · 准备参数',
      text: '要调用 <code class="cw-code">add(10, 20, 30, 40, 50)</code>，共 5 个参数。前 4 个走寄存器，第 5 个走栈。',
      mem: '<div class="mini-mem">' +
        '<div class="col"><h5>待传参数</h5>' +
          '<div class="row"><span>add(</span><span class="v">10,20,30,40,50</span></div>' +
          '<div class="row"><span>)</span><span class="pend">共 5 个</span></div>' +
        '</div>' +
        '<div class="col"><h5>规则</h5>' +
          '<ul class="list"><li>前 4 个 → 寄存器</li><li>第 5 个起 → 栈</li></ul>' +
        '</div>' +
      '</div>'
    },
    {
      title: '步骤 2 · 前 4 个参数进寄存器',
      text: '按 Windows x64 约定，前 4 个整数参数依次放入 <code class="cw-code">RCX RDX R8 R9</code>。',
      mem: '<div class="mini-mem">' +
        '<div class="col"><h5>寄存器赋值</h5>' +
          '<div class="row"><span>RCX</span><span class="ok">10</span></div>' +
          '<div class="row"><span>RDX</span><span class="ok">20</span></div>' +
          '<div class="row"><span>R8</span><span class="ok">30</span></div>' +
          '<div class="row"><span>R9</span><span class="ok">40</span></div>' +
        '</div>' +
        '<div class="col"><h5>为什么</h5>' +
          '<ul class="list"><li>寄存器比内存快</li><li>不用 push 到栈</li></ul>' +
        '</div>' +
      '</div>'
    },
    {
      title: '步骤 3 · 多余参数压栈 + 预留空间',
      text: '第 5 个参数 50 压到栈上。另外调用方还要在栈上预留 32 字节“<b>shadow space</b>”（给被调函数临时用），这是 Windows x64 的特色。',
      mem: '<div class="mini-mem">' +
        '<div class="col"><h5>栈（高→低）</h5>' +
          '<div class="row"><span>返回地址</span><span class="pend">(call 时压)</span></div>' +
          '<div class="row"><span>第 5 参</span><span class="v">50</span></div>' +
          '<div class="row"><span>shadow space</span><span class="pend">32 字节</span></div>' +
        '</div>' +
        '<div class="col"><h5>说明</h5>' +
          '<ul class="list"><li>≥5 个参数才用栈</li><li>shadow space 由调用方留</li></ul>' +
        '</div>' +
      '</div>'
    },
    {
      title: '步骤 4 · 执行 call',
      text: '<code class="cw-code">call add</code> 把返回地址压栈并跳转到函数。函数从寄存器读前 4 参、从栈读第 5 参，结果放在 <code class="cw-code">RAX</code> 返回。',
      mem: '<div class="mini-mem">' +
        '<div class="col"><h5>执行</h5>' +
          '<div class="row"><span>call add</span><span class="v">压返回地址</span></div>' +
          '<div class="row"><span>函数内</span><span class="ok">10+20+30+40+50</span></div>' +
          '<div class="row"><span>返回值</span><span class="ok">RAX = 150</span></div>' +
        '</div>' +
        '<div class="col"><h5>对比 x86-32</h5>' +
          '<ul class="list"><li>32 位：全靠栈传参</li><li>64 位：寄存器为主，更快</li></ul>' +
        '</div>' +
      '</div>'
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
