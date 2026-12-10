/* 蜜罐仿真
   判定分支、随机 IP、alert 文案与原始课件一致；
   仅把 innerHTML 整段追加改成节点追加、内联 display 改成 .is-hidden 类、内联色值换成类 */
(function () {
  'use strict';

  // 模拟攻击者IP
  const attackerIP = "114.104." + Math.floor(Math.random() * 255) + "." + Math.floor(Math.random() * 255);
  let decoysTouched = 0;
  let isTracked = false;

  // 获取当前时间的格式化字符串
  function getTime() {
    const now = new Date();
    return `[${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}]`;
  }

  // 向 SOC 终端写入日志
  function writeLog(message, type = 'info') {
    const terminal = document.getElementById('socTerminal');
    const colorClass = type === 'alert' ? 'log-alert' :
                       type === 'warn' ? 'log-warn' :
                       type === 'success' ? 'log-success' : 'log-info';

    const row = document.createElement('div');
    row.className = 'log-line';

    const stamp = document.createElement('span');
    stamp.className = 'log-time';
    stamp.textContent = getTime();

    const body = document.createElement('span');
    body.className = colorClass;
    body.innerHTML = message;

    row.appendChild(stamp);
    row.appendChild(body);
    terminal.appendChild(row);
    terminal.scrollTop = terminal.scrollHeight; // 自动滚动到底部
  }

  // 更新威胁情报面板
  function updateThreatPanel(level) {
    if (!isTracked) {
      document.getElementById('socIp').innerText = attackerIP;
      isTracked = true;
    }
    if (level === 'High') {
      document.getElementById('socLevel').innerHTML = `<span class="danger blinking"><span class="hp-dot hp-dot--danger"></span>CRITICAL</span>`;
      document.getElementById('socStatus').innerHTML = `<span class="danger"><span class="hp-dot hp-dot--danger"></span>正在取证并隔离</span>`;
    } else if (level === 'Medium') {
      document.getElementById('socLevel').innerHTML = `<span class="hp-warn"><span class="hp-dot hp-dot--warn"></span>Medium</span>`;
    }
    document.getElementById('socDecoys').innerText = decoysTouched;
  }

  // 攻击动作 1：尝试登录蜜罐
  function attemptLogin() {
    const user = document.getElementById('atkUser').value;
    const pass = document.getElementById('atkPass').value;

    if (!pass) { alert("黑客先生，请至少输入一个密码测试吧？"); return; }

    // SOC 记录行为：记录黑客尝试的密码字典
    writeLog(`[Auth] 捕获到未授权登录尝试。源IP: ${attackerIP}`, 'warn');
    writeLog(`[Auth] 正在记录攻击者的密码字典 -> 账号: <span class="hp-strong">${user}</span>, 尝试密码: <span class="hp-strong">${pass}</span>`, 'alert');

    updateThreatPanel('Medium');

    // 蜜罐逻辑：无论输入什么，都“故意”放行，诱导深入
    setTimeout(() => {
      writeLog(`[Strategy] 蜜罐策略触发：故意验证通过，将攻击者引入伪造的沙箱文件系统...`, 'success');

      document.getElementById('hackerLoginBox').classList.add('is-hidden');
      document.getElementById('hackerFileBox').classList.remove('is-hidden');

      alert("登录成功！(这实际上是蜜罐故意放行的)");
    }, 1000);
  }

  // 攻击动作 2：下载诱饵文件 (沙箱投毒)
  function downloadDecoy(fileName) {
    decoysTouched++;
    updateThreatPanel('Medium');

    // SOC 记录行为：精准记录黑客对什么数据感兴趣（探查意图）
    writeLog(`[File Monitor] 攻击者正在访问诱饵文件: ${fileName}`, 'alert');
    writeLog(`[Trace] 已将追踪探针 (Beacon) 注入该伪造文件中，等待其在攻击者本地电脑上执行回连...`, 'warn');

    // 模拟下载动作
    alert(`正在下载 ${fileName}...\n\n(防守方已在文件中嵌入了不可见的溯源水印)`);
  }

  // 攻击动作 3：尝试执行高危命令 (权限控制展示)
  function triggerReverseShell() {
    decoysTouched++;
    updateThreatPanel('High');

    writeLog(`[HIPS] 警告：攻击者尝试执行反弹 Shell 或提权脚本！`, 'alert');
    writeLog(`[SandBox] 拦截执行。正在记录攻击者的恶意 Payload 的特征码（Hash）...`, 'info');
    writeLog(`[Action] 证据收集完毕。已将攻击者IP ${attackerIP} 自动同步至边界防火墙进行全局封禁。`, 'success');

    alert("执行超时：目标服务器似乎断开了连接。\n(实际上是被蜜罐沙箱隔离并封锁了IP)");

    // 模拟封禁效果，让攻击者界面失效
    document.querySelector('.attacker-view').classList.add('is-dead');
  }

  // 内联 onclick 需要全局入口
  window.attemptLogin = attemptLogin;
  window.downloadDecoy = downloadDecoy;
  window.triggerReverseShell = triggerReverseShell;
})();
