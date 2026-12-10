/* SQL 注入仿真：判定逻辑与原始课件逐字一致，只把「整体重绘」改成「追加日志行」 */
(function () {
  'use strict';

  /* 1. 模拟数据库 (内存数据) */
  var mockDatabase = [
    { room: "8012", name: "张三", idCard: "11010519900101****", checkIn: "2026-05-10 14:23", checkOut: "-", status: "已入住", badge: "status-in" },
    { room: "8015", name: "李华", idCard: "31010419850512****", checkIn: "2026-05-09 10:15", checkOut: "2026-05-11 08:30", status: "已退房", badge: "status-out" },
    { room: "9022", name: "王五", idCard: "44010619920823****", checkIn: "2026-05-11 16:45", checkOut: "-", status: "已入住", badge: "status-in" },
    { room: "9030", name: "赵六", idCard: "33010219881111****", checkIn: "2026-05-08 12:00", checkOut: "2026-05-10 11:45", status: "已退房", badge: "status-out" },
    /* 隐藏的敏感数据，正常只能通过精确姓名查询到，或者通过SQL注入越权查看 */
    { room: "PH-01", name: "董事长(VIP)", idCard: "110101196001018888", checkIn: "2025-01-01 00:00", checkOut: "永久", status: "长包房", badge: "status-vip" },
    { room: "PH-02", name: "财务总监", idCard: "310101197512129999", checkIn: "2026-05-01 09:00", checkOut: "-", status: "已入住", badge: "status-vip" }
  ];

  /* 状态徽标：把原课件的 status-in/out/vip 映射到设计系统的 tone */
  var BADGE_TONE = {
    "status-in": "cw-badge--ok",
    "status-out": "cw-badge--neutral",
    "status-vip": "cw-badge--warn"
  };

  function termBody() {
    return document.getElementById('sqlBody');
  }

  function clearLog() {
    var body = termBody();
    if (body) body.innerHTML = '';
  }

  /* mod: null | 'ok' | 'warn' | 'danger' | 'dim' */
  function logLine(text, mod) {
    var body = termBody();
    if (!body) return;
    var line = document.createElement('div');
    line.className = 'cw-term__line' + (mod ? ' cw-term__line--' + mod : '');
    line.textContent = text;
    body.appendChild(line);
    body.scrollTop = body.scrollHeight;
  }

  /* 允许回车键触发查询 */
  window.handleEnter = function (e) {
    if (e.keyCode === 13) {
      window.queryDatabase();
    }
  };

  /* 2. 核心查询逻辑 (包含漏洞模拟) */
  window.queryDatabase = function () {
    var input = document.getElementById('guestName').value;
    var dataTable = document.getElementById('dataTable');

    /* 教学重点：展示不安全的字符串拼接 */
    var simulatedSQL = "SELECT room, name, idCard, checkIn, checkOut, status FROM bookings WHERE name = '" + input + "';";

    clearLog();
    logLine('[系统日志] 收到查询请求...');
    logLine('> 执行的SQL语句:');
    logLine(simulatedSQL, 'warn');

    dataTable.innerHTML = ''; /* 清空表格 */

    /* --- SQL注入漏洞模拟引擎 --- */
    var upperInput = input.toUpperCase();
    var isExploited = false;

    /* 检查常见的万能密码 Payload (模拟后端SQL引擎被欺骗) */
    if (
      upperInput.indexOf("' OR '1'='1") >= 0 ||
      upperInput.indexOf("' OR 1=1") >= 0 ||
      upperInput.indexOf("' OR 'A'='A") >= 0 ||
      upperInput.indexOf('" OR "1"="1') >= 0 ||
      (upperInput.indexOf("'") >= 0 && upperInput.indexOf("--") >= 0)
    ) {
      isExploited = true;
      logLine('[!] 警告: 逻辑表达式恒为真，WHERE子句失效 (全表扫描触发)', 'danger');
    }

    var results = [];

    if (isExploited) {
      /* 漏洞触发：返回数据库中所有记录（包括隐藏的VIP数据） */
      results = mockDatabase;
    } else {
      /* 模拟简单的SQL错误：如果用户只输入了一个单引号，模拟语法错误 */
      if ((input.match(/'/g) || []).length % 2 !== 0 && input.indexOf('--') < 0) {
        logLine('[x] SQL语法错误: 引号未闭合 (Unclosed quotation mark).', 'danger');
        dataTable.innerHTML = '<tr><td colspan="6" class="cell-note cell-note--danger">数据库查询失败：存在语法错误</td></tr>';
        return;
      }

      /* 模拟正常查询 */
      results = mockDatabase.filter(function (row) {
        return row.name === input;
      });
    }

    /* 3. 渲染结果 */
    if (results.length === 0) {
      dataTable.innerHTML = '<tr><td colspan="6" class="cell-note">未找到匹配的客人记录</td></tr>';
      return;
    }

    results.forEach(function (row) {
      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td><strong>' + row.room + '</strong></td>' +
        '<td>' + row.name + '</td>' +
        '<td>' + row.idCard + '</td>' +
        '<td>' + row.checkIn + '</td>' +
        '<td>' + row.checkOut + '</td>' +
        '<td><span class="cw-badge ' + (BADGE_TONE[row.badge] || '') + '">' + row.status + '</span></td>';
      dataTable.appendChild(tr);
    });
  };
})();
