/* ==========================================================================
   computerhistory/assets/history.js —— 计算机发展史页级交互
   数据文字与原始课件逐字一致；图片已从 base64 抽成独立 webp
   约束：Chrome 80；不用 ||= &&= ??=、.at()、Object.hasOwn、replaceAll
   ========================================================================== */
(function () {
  'use strict';

  /* 单文件课件在 item 根目录，图片路径相对页面：assets/img/（不是 ../assets/img/） */
  var IMG = 'assets/img/';

  /* ---------- 数据：四代技术 ---------- */
  var ERAS = [
    {
      n: '01',
      name: '第一代',
      sub: '电子管时代',
      img: IMG + 'computerhistory-07.webp',
      desc: '电子管承担开关与放大等关键电子功能。整机体积巨大、功耗高、发热明显，可靠性和维护成本也较高。',
      facts: [
        ['核心器件', '电子管'],
        ['典型时期', '1940s—1950s'],
        ['代表印象', 'ENIAC 等早期电子数字计算机'],
        ['技术变化', '由机电/继电器路线进入大规模电子化计算'],
      ],
      tip: '看到一排排玻璃电子管，就能直观理解“第一代为什么又大又热”。',
    },
    {
      n: '02',
      name: '第二代',
      sub: '晶体管时代',
      img: IMG + 'computerhistory-08.webp',
      desc: '晶体管逐步替代电子管，使计算机更小、更省电、更可靠，也为后续集成电路铺平道路。',
      facts: [
        ['核心器件', '晶体管'],
        ['典型时期', '1950s 末—1960s'],
        ['关键优势', '体积更小、功耗更低、可靠性更高'],
        ['本质变化', '离散半导体器件取代真空电子器件'],
      ],
      tip: '第二代的关键不是“电脑外壳变小”，而是底层开关器件从电子管换成晶体管。',
    },
    {
      n: '03',
      name: '第三代',
      sub: '中小规模集成电路',
      img: IMG + 'computerhistory-09.webp',
      desc: '多个晶体管和电路被制作到同一块半导体芯片中。集成度提升让计算机进一步缩小、提高速度和可靠性。',
      facts: [
        ['核心器件', 'SSI / MSI 集成电路'],
        ['典型时期', '1960s—1970s'],
        ['关键变化', '从“一个个晶体管”到“一个芯片里很多电路”'],
        ['影响', '系统集成度、性能、可靠性显著提升'],
      ],
      tip: '“集成”是第三代最重要的词：不是简单换零件，而是把越来越多电路做进芯片。',
    },
    {
      n: '04',
      name: '第四代',
      sub: 'LSI / VLSI 与微处理器',
      img: IMG + 'computerhistory-10.webp',
      desc: '大规模和超大规模集成电路使 CPU 能够高度集成到芯片上，微处理器兴起，并推动个人计算机、现代服务器和移动设备发展。',
      facts: [
        ['核心器件', 'LSI / VLSI'],
        ['标志性趋势', '微处理器出现并快速发展'],
        ['现代延伸', 'CPU / GPU / SoC / AI 加速器等'],
        ['关键提醒', '今天的超级计算机同样属于现代半导体技术延长线'],
      ],
      tip: '第四代不是“只有个人电脑”，而是现代计算设备共同的半导体技术基础。',
    },
  ];

  /* ---------- 数据：机器类型图鉴 ---------- */
  var HARDWARES = [
    {
      key: 'pc',
      label: '台式 PC',
      sub: 'PERSONAL COMPUTER',
      title: '个人计算机 / 台式机',
      img: IMG + 'computerhistory-11.webp',
      desc: '典型面向个人用户，强调交互、通用软件生态和性价比。传统分类里通常属于微型计算机。',
      m: [90, 25, 15],
      tip: 'PC 是“用途/形态”概念；它通常同时落在“现代半导体技术 + 微型计算机 + 个人使用”三个维度。',
    },
    {
      key: 'laptop',
      label: '笔记本',
      sub: 'PORTABLE PC',
      title: '笔记本电脑',
      img: IMG + 'computerhistory-12.webp',
      desc: 'PC 的便携形态，把显示、键盘、电池和主机整合在一起，本质上仍是个人计算机。',
      m: [95, 20, 10],
      tip: '“台式机/笔记本”是 PC 的常见形态，不是新的“计算机代际”。',
    },
    {
      key: 'ws',
      label: '工作站',
      sub: 'WORKSTATION',
      title: '专业工作站',
      img: IMG + 'computerhistory-13.webp',
      desc: '面向 CAD、三维制作、工程设计、科学计算等专业单用户任务。今天它与高端 PC 的边界已经比较模糊。',
      m: [90, 35, 45],
      tip: '工作站不是“比微型机高一级”的固定层级；现代工作站往往也是高性能微处理器系统。',
    },
    {
      key: 'srv',
      label: '服务器',
      sub: 'SERVER',
      title: '机架式服务器',
      img: IMG + 'computerhistory-14.webp',
      desc: '“服务器”首先是一种角色：为其他计算机提供 Web、数据库、文件、认证、AI 推理等服务。',
      m: [25, 95, 45],
      tip: '不要把 Server 当成“规模分类总类”。一台普通 PC 也能承担服务器角色。',
    },
    {
      key: 'mf',
      label: '大型机',
      sub: 'MAINFRAME',
      title: '大型计算机 / Mainframe',
      img: IMG + 'computerhistory-15.webp',
      desc: '大型机特别强调极高可靠性、可用性、大量事务处理、I/O 与集中式企业业务能力。',
      m: [15, 100, 45],
      tip: '大型机的关键词不是“算得最快”，而是“很多关键业务长期稳定地同时处理”。',
    },
    {
      key: 'sc',
      label: '超级计算机',
      sub: 'SUPERCOMPUTER',
      title: '巨型 / 超级计算机',
      img: IMG + 'computerhistory-16.webp',
      desc: '超级计算机强调极高计算吞吐和大规模并行能力，用于科学仿真、气象、材料、物理、AI 等高算力任务。',
      m: [10, 65, 100],
      tip: '传统中文教材中的“巨型计算机”大体对应 Supercomputer；但它不是“第六代计算机”。',
    },
  ];

  /* ---------- 数据：大型机 vs 超算 ---------- */
  var COMPARE = {
    plain: {
      mainFocus: '“同时把很多业务稳稳处理好”',
      superFocus: '“把一道巨大计算题尽快算完”',
      main: ['银行、保险、航空订票等核心事务', '大量并发用户与事务', '强调可靠性、可用性、数据一致性', 'I/O 与集中式业务能力强'],
      super: ['天气、流体、材料、物理、AI 等计算', '成千上万节点并行工作', '强调浮点/矩阵等计算吞吐', '高速互连与大规模并行是关键'],
    },
    technical: {
      mainFocus: '事务吞吐、RAS 与 I/O',
      superFocus: 'FLOPS、并行度与互连',
      main: ['RAS：Reliability / Availability / Serviceability', '高事务吞吐与极低停机风险', '强大的虚拟化与资源隔离能力', '适合核心交易与长期稳定运行'],
      super: ['高密度 CPU/GPU/加速器计算节点', '高带宽低延迟互连网络', '并行文件系统与高吞吐存储', '以 HPC/AI 工作负载为主'],
    },
  };

  /* ---------- 数据：分类练习术语 ---------- */
  var TERMS = [
    ['电子管', 'tech'],
    ['晶体管', 'tech'],
    ['VLSI', 'tech'],
    ['大型机', 'scale'],
    ['超级计算机', 'scale'],
    ['微型计算机', 'scale'],
    ['PC', 'use'],
    ['工作站', 'use'],
    ['服务器', 'use'],
  ];

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  /* ---------- 02 技术代际 ---------- */
  function initEra() {
    var list = document.querySelector('[data-era-list]');
    var panel = document.querySelector('[data-era-panel]');
    if (!list || !panel) return;

    var imgEl = panel.querySelector('[data-era-img]');
    var badgeEl = panel.querySelector('[data-era-badge]');
    var titleEl = panel.querySelector('[data-era-title]');
    var descEl = panel.querySelector('[data-era-desc]');
    var factsEl = panel.querySelector('[data-era-facts]');
    var tipEl = panel.querySelector('[data-era-tip]');
    var buttons = [];

    function show(index) {
      var era = ERAS[index];
      buttons.forEach(function (b, i) {
        b.className = i === index ? 'era-btn era-btn--on' : 'era-btn';
      });
      imgEl.setAttribute('src', era.img);
      imgEl.setAttribute('alt', era.name + ' · ' + era.sub + ' 写实示意图');
      badgeEl.textContent = era.sub;
      titleEl.textContent = era.name;
      descEl.textContent = era.desc;
      tipEl.textContent = era.tip;

      factsEl.innerHTML = '';
      era.facts.forEach(function (pair) {
        var row = el('div', 'era-fact');
        row.appendChild(el('span', null, pair[0]));
        row.appendChild(el('b', null, pair[1]));
        factsEl.appendChild(row);
      });
    }

    ERAS.forEach(function (era, i) {
      var btn = el('button', 'era-btn');
      btn.setAttribute('type', 'button');
      btn.appendChild(el('span', 'era-btn__no', era.n));
      var body = el('span', 'era-btn__body');
      body.appendChild(el('span', 'era-btn__name', era.name));
      body.appendChild(el('span', 'era-btn__sub', era.sub));
      btn.appendChild(body);
      btn.addEventListener('click', function () {
        show(i);
      });
      list.appendChild(btn);
      buttons.push(btn);
    });

    show(0);
  }

  /* ---------- 04 三条分类轴 ---------- */
  function initAxes() {
    var root = document.querySelector('[data-axis]');
    if (!root) return;
    var buttons = root.querySelectorAll('[data-axis-key]');
    var cols = root.querySelectorAll('[data-col]');

    Array.prototype.forEach.call(buttons, function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-axis-key');
        Array.prototype.forEach.call(buttons, function (b) {
          b.className = b === btn ? 'cw-btn cw-btn--primary' : 'cw-btn';
        });
        Array.prototype.forEach.call(cols, function (col) {
          var hit = col.getAttribute('data-col');
          var dim = key !== 'all' && hit !== key;
          col.className = 'axis-col' + (dim ? ' axis-col--dim' : '') + (!dim && key !== 'all' ? ' axis-col--hot' : '');
        });
      });
    });
  }

  /* ---------- 05 机器类型图鉴 ---------- */
  function initAtlas() {
    var tabs = document.querySelector('[data-atlas-tabs]');
    var stage = document.querySelector('[data-atlas-stage]');
    if (!tabs || !stage) return;

    var imgEl = stage.querySelector('[data-atlas-img]');
    var subEl = stage.querySelector('[data-atlas-sub]');
    var titleEl = stage.querySelector('[data-atlas-title]');
    var descEl = stage.querySelector('[data-atlas-desc]');
    var noteEl = stage.querySelector('[data-atlas-note]');
    var meters = stage.querySelectorAll('[data-meter]');
    var buttons = [];

    function show(index) {
      var h = HARDWARES[index];
      buttons.forEach(function (b, i) {
        b.className = i === index ? 'atlas-tab atlas-tab--on' : 'atlas-tab';
      });
      imgEl.setAttribute('src', h.img);
      imgEl.setAttribute('alt', h.title + ' 写实示意图');
      subEl.textContent = h.sub;
      titleEl.textContent = h.title;
      descEl.textContent = h.desc;
      noteEl.textContent = h.tip;
      Array.prototype.forEach.call(meters, function (m, i) {
        m.style.width = h.m[i] + '%';
      });
    }

    HARDWARES.forEach(function (h, i) {
      var btn = el('button', 'atlas-tab', h.label);
      btn.setAttribute('type', 'button');
      btn.addEventListener('click', function () {
        show(i);
      });
      tabs.appendChild(btn);
      buttons.push(btn);
    });

    show(0);
  }

  /* ---------- 07 大型机 vs 超算 ---------- */
  function initCompare() {
    var root = document.querySelector('[data-compare]');
    if (!root) return;

    var mainFocus = root.querySelector('[data-main-focus]');
    var superFocus = root.querySelector('[data-super-focus]');
    var mainList = root.querySelector('[data-main-list]');
    var superList = root.querySelector('[data-super-list]');
    var buttons = root.querySelectorAll('[data-mode]');

    function render(mode) {
      var d = COMPARE[mode];
      mainFocus.textContent = d.mainFocus;
      superFocus.textContent = d.superFocus;
      mainList.innerHTML = '';
      superList.innerHTML = '';
      d.main.forEach(function (t) {
        mainList.appendChild(el('li', null, t));
      });
      d.super.forEach(function (t) {
        superList.appendChild(el('li', null, t));
      });
      Array.prototype.forEach.call(buttons, function (b) {
        var on = b.getAttribute('data-mode') === mode;
        b.className = on ? 'cw-btn cw-btn--primary' : 'cw-btn';
      });
    }

    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener('click', function () {
        render(b.getAttribute('data-mode'));
      });
    });

    render('plain');
  }

  /* ---------- 06 服务器角色模拟 ---------- */
  function initServer() {
    var root = document.querySelector('[data-server]');
    if (!root) return;

    var packet = root.querySelector('[data-packet]');
    var log = root.querySelector('[data-log]');
    var send = root.querySelector('[data-send]');
    var reset = root.querySelector('[data-reset]');
    var timers = [];
    var busy = false;

    function clearTimers() {
      timers.forEach(function (t) {
        clearTimeout(t);
      });
      timers = [];
    }

    function resetSim() {
      clearTimers();
      busy = false;
      packet.className = 'sim-packet';
      packet.style.left = '4px';
      packet.textContent = 'REQ';
      log.textContent = '等待发送请求……';
      send.disabled = false;
    }

    send.addEventListener('click', function () {
      if (busy) return;
      busy = true;
      send.disabled = true;
      packet.className = 'sim-packet';
      packet.style.left = '4px';
      packet.textContent = 'REQ';
      void packet.offsetWidth;
      packet.className = 'sim-packet sim-packet--run';
      log.textContent = '① 客户端正在把请求发送给服务器……';

      timers.push(
        setTimeout(function () {
          packet.textContent = 'RES';
          packet.style.left = 'calc(100% - 52px)';
          log.textContent = '② 服务器处理完成，正在返回响应……';
        }, 1100)
      );

      timers.push(
        setTimeout(function () {
          log.textContent = '③ 客户端收到响应。注意：全程服务器只是一台“提供服务的计算机”。';
          busy = false;
          send.disabled = false;
        }, 2400)
      );
    });

    reset.addEventListener('click', resetSim);
    resetSim();
  }

  /* ---------- 09 分类练习 ---------- */
  function initPractice() {
    var root = document.querySelector('[data-practice]');
    if (!root) return;

    var pool = root.querySelector('[data-term-pool]');
    var msg = root.querySelector('[data-practice-msg]');
    var resetBtn = root.querySelector('[data-practice-reset]');
    var buckets = root.querySelectorAll('[data-bucket]');
    var picked = null;
    var placed = 0;

    function shuffle(list) {
      var arr = list.slice();
      for (var i = arr.length - 1; i > 0; i -= 1) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
      return arr;
    }

    function build() {
      picked = null;
      placed = 0;
      pool.innerHTML = '';
      Array.prototype.forEach.call(buckets, function (b) {
        b.className = 'bucket';
        var drop = b.querySelector('.bucket-drop');
        if (drop) drop.innerHTML = '';
      });
      msg.textContent = '请选择一个术语。';

      shuffle(TERMS).forEach(function (pair) {
        var chip = el('button', 'term-chip', pair[0]);
        chip.setAttribute('type', 'button');
        chip.setAttribute('data-cat', pair[1]);
        chip.addEventListener('click', function () {
          if (chip.getAttribute('data-done') === '1') return;
          picked = chip;
          Array.prototype.forEach.call(pool.querySelectorAll('.term-chip'), function (c) {
            c.className = c === chip ? 'term-chip term-chip--picked' : 'term-chip';
          });
          Array.prototype.forEach.call(buckets, function (b) {
            b.className = 'bucket bucket--hot';
          });
          msg.textContent = '已选中「' + chip.textContent + '」，请点击它所属的分类。';
        });
        pool.appendChild(chip);
      });
    }

    Array.prototype.forEach.call(buckets, function (bucket) {
      bucket.addEventListener('click', function () {
        if (!picked) {
          msg.textContent = '先点一个术语，再点分类。';
          return;
        }
        var cat = bucket.getAttribute('data-bucket');
        var drop = bucket.querySelector('.bucket-drop');
        var ok = picked.getAttribute('data-cat') === cat;

        picked.setAttribute('data-done', '1');
        picked.className = 'term-chip ' + (ok ? 'term-chip--ok' : 'term-chip--bad');
        if (drop) drop.appendChild(picked);
        placed += 1;

        Array.prototype.forEach.call(buckets, function (b) {
          b.className = 'bucket';
        });

        if (!ok) {
          msg.textContent = '「' + picked.textContent + '」不属于这里，已放进该桶以便对照。';
        } else {
          msg.textContent = '「' + picked.textContent + '」归类正确。';
        }

        picked = null;
        if (placed === TERMS.length) {
          msg.textContent = '全部术语都放好了。对照每一桶里红色高亮的项，重新分类再来一遍。';
        }
      });
    });

    resetBtn.addEventListener('click', build);
    build();
  }

  function boot() {
    initEra();
    initAxes();
    initAtlas();
    initCompare();
    initServer();
    initPractice();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
