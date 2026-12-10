/* Evil Twin：四步链条与 6 处 setTimeout（1000 / 500 / 800 / 1500 / 500 / 1000）原样保留。
   手术只有三类：显示切换 style.display → .sim-hidden；日志 innerHTML += → appendChild；
   内联色（新 AP 高亮、凭证行底色）→ class。空值 alert 与文案不动。 */
(function () {
  'use strict';

  /* 终端日志打印工具函数 */
  function logToTerminal(message, type, gap) {
    var terminal = document.getElementById('hackerTerminal');

    var cls = 'cw-term__line';
    if (type === 'warn') cls += ' cw-term__line--warn';
    else if (type === 'danger') cls += ' cw-term__line--danger';
    else if (type === 'cred') cls += ' cw-term__line--cred';
    if (gap) cls += ' term-line--gap';

    var line = document.createElement('div');
    line.className = cls;
    line.textContent = message;

    terminal.appendChild(line);
    terminal.scrollTop = terminal.scrollHeight; /* 自动滚动到底部 */
  }

  /* 第 1 步：攻击者开启伪造 AP */
  function startEvilTwin() {
    var startBtn = document.getElementById('btnStartAP');
    startBtn.disabled = true;
    startBtn.innerText = '伪造 AP 运行中...';

    logToTerminal("root@kali:~# airbase-ng -e 'Oasis_Hotel_Free' -c 6 wlan0mon");

    setTimeout(function () {
      logToTerminal('[*] 正在广播 SSID: Oasis_Hotel_Free');
      logToTerminal('[*] DNS 欺骗服务 (dnsmasq) 已启动，强制跳转所有请求...');
      logToTerminal('[*] 钓鱼 Web 服务器部署在 192.168.1.1:80');

      /* 受害者手机出现新的 WiFi */
      var rogue = document.getElementById('rogueWifi');
      rogue.classList.remove('sim-hidden');
      /* 让受害者端的列表闪烁一下吸引注意 */
      rogue.classList.add('wifi-item--new');
      setTimeout(function () {
        rogue.classList.remove('wifi-item--new');
      }, 500);
    }, 1000);
  }

  /* 第 2 步：受害者点击连接伪造 WiFi */
  function connectRogueWifi() {
    logToTerminal('[+] 检测到新设备连接请求！', 'warn', true);
    logToTerminal('[+] 目标 MAC 地址: FA:3C:22:98:A1:B3', 'warn');
    logToTerminal('[*] 正在分配 IP 地址: 192.168.1.101...');

    setTimeout(function () {
      /* 模拟 WiFi 的 Captive Portal 弹出机制 */
      document.getElementById('wlanSettings').classList.add('sim-hidden');
      document.getElementById('captivePortal').classList.remove('sim-hidden');
      logToTerminal('[*] HTTP 请求被拦截，受害者已被重定向至钓鱼认证页面 (Captive Portal)。');
    }, 800);
  }

  /* 第 3 步：受害者提交凭证 (被窃取) */
  function submitCredentials() {
    var acc = document.getElementById('vipAccount').value;
    var pwd = document.getElementById('vipPassword').value;

    if (!acc || !pwd) {
      alert('手机端提示：请输入账号和密码');
      return;
    }

    /* 受害者视角变化 */
    document.getElementById('captivePortal').innerHTML = '<h3 class="portal-wait">认证中，请稍候...</h3>';

    setTimeout(function () {
      document.getElementById('captivePortal').classList.add('sim-hidden');
      document.getElementById('connectedScreen').classList.remove('sim-hidden');
      document.querySelector('.phone-status-bar span:last-child').innerText = 'WiFi 85%';
    }, 1500);

    /* 攻击者视角变化：捕获 POST 请求 */
    logToTerminal('[!!!] 警告：捕获到 HTTP POST 请求！', 'danger', true);
    setTimeout(function () {
      logToTerminal('[+] 窃取成功: 账号=' + acc + ' | 密码=' + pwd, 'cred');
      logToTerminal('[*] 已放行受害者网络连接以降低怀疑。');

      /* 解锁攻击者的“利用”按钮 */
      var exploitBtn = document.getElementById('btnExploit');
      exploitBtn.disabled = false;
      exploitBtn.classList.add('atk-btn--ready');
    }, 500);
  }

  /* 第 4 步：攻击者利用凭证（Post-Exploitation） */
  function executePostExploit() {
    logToTerminal('root@kali:~# python3 hotel_api_login.py --user intercepted_user --pass intercepted_pass', '', true);
    logToTerminal('[*] 正在尝试登录 Oasis Hotel 真实后端 API...');

    setTimeout(function () {
      logToTerminal('[+] 登录成功！获取到 Session Token。');
      logToTerminal('[+] 正在抓取敏感账单和支付信息...');

      /* 显示利用结果面板 */
      document.getElementById('postExploitPanel').classList.remove('sim-hidden');
      document.getElementById('btnExploit').disabled = true;
    }, 1000);
  }

  /* onclick 需要全局入口 */
  window.startEvilTwin = startEvilTwin;
  window.connectRogueWifi = connectRogueWifi;
  window.submitCredentials = submitCredentials;
  window.executePostExploit = executePostExploit;
})();
