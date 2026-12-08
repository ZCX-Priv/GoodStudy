/* 主机渗透原理仿真
   20 处 setTimeout 时序、状态机与文案与原始课件一致；
   仅把整体覆写 className 改成 classList 增删、把内联样式换成类 */
(function () {
  'use strict';

  // 日志功能
  function addLog(logId, message, type = 'info') {
    const logArea = document.getElementById(logId);
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = document.createElement('div');
    logEntry.className = `cw-term__line log-entry ${type}`;
    logEntry.textContent = `[${timestamp}] ${message}`;
    logArea.appendChild(logEntry);
    logArea.scrollTop = logArea.scrollHeight;
  }

  function clearLog(logId) {
    document.getElementById(logId).innerHTML = '';
  }

  /* 状态灯：只增删三态类，不整体覆写，.status-indicator 基类（尺寸/间距）不会丢 */
  function setIndicator(el, state) {
    if (!el) return;
    el.classList.remove('connected', 'disconnected', 'listening');
    el.classList.add(state);
  }

  // 状态管理
  let isListening = false;
  let isConnected = false;
  let currentStep = 1;

  // 第一部分：正常网络通信
  window.simulateNormalConnection = function () {
    clearLog('normalLog');
    addLog('normalLog', '客户端启动，尝试连接服务器...', 'info');

    setTimeout(() => {
      addLog('normalLog', '发送TCP SYN包到服务器端口80', 'info');
    }, 500);

    setTimeout(() => {
      addLog('normalLog', '服务器响应SYN-ACK包', 'success');
    }, 1000);

    setTimeout(() => {
      addLog('normalLog', '客户端发送ACK包，TCP三次握手完成', 'success');
      addLog('normalLog', '连接建立成功！客户端可以向服务器发送数据', 'success');
    }, 1500);
  };

  window.sendNormalData = function () {
    addLog('normalLog', '客户端发送HTTP请求：GET /index.html HTTP/1.1', 'info');
    setTimeout(() => {
      addLog('normalLog', '服务器响应：HTTP/1.1 200 OK', 'success');
      addLog('normalLog', '数据传输完成，正常的客户端-服务器通信', 'success');
    }, 800);
  };

  window.closeNormalConnection = function () {
    addLog('normalLog', '客户端发送FIN包，请求关闭连接', 'warning');
    setTimeout(() => {
      addLog('normalLog', '服务器确认并关闭连接', 'warning');
      addLog('normalLog', 'TCP连接正常断开', 'info');
    }, 500);
  };

  // 第二部分：漏洞利用
  function updateStep(step) {
    // 重置所有步骤
    for (let i = 1; i <= 4; i++) {
      const stepEl = document.getElementById(`step${i}`);
      stepEl.classList.remove('active', 'completed');
      if (i < step) {
        stepEl.classList.add('completed');
      } else if (i === step) {
        stepEl.classList.add('active');
      }
    }
    currentStep = step;
  }

  window.scanVulnerabilities = function () {
    updateStep(1);
    clearLog('exploitLog');
    addLog('exploitLog', '开始扫描目标系统漏洞...', 'info');

    const vulnResults = document.getElementById('vulnResults');
    vulnResults.innerHTML = '<div class="msf-vuln-warn">扫描中...</div>';

    setTimeout(() => {
      addLog('exploitLog', '发现开放端口：22 (SSH), 80 (HTTP), 443 (HTTPS)', 'info');
    }, 1000);

    setTimeout(() => {
      addLog('exploitLog', '检测到Web应用框架：Apache 2.4.29', 'warning');
      addLog('exploitLog', '发现潜在漏洞：CVE-2021-44228 (Log4j)', 'error');
      vulnResults.innerHTML = `
                    <div class="msf-vuln-alert">发现漏洞！</div>
                    <div class="msf-vuln-note">CVE-2021-44228: Apache Log4j RCE</div>
                `;
      updateStep(2);
    }, 2500);
  };

  window.deployPayload = function () {
    const payload = document.getElementById('payloadInput').value;
    if (!payload.trim()) {
      alert('请输入Payload代码！');
      return;
    }

    updateStep(3);
    addLog('exploitLog', '构造恶意Payload...', 'warning');

    // 显示payload传输动效
    const payloadPacket = document.getElementById('payloadPacket');
    payloadPacket.style.display = 'block';
    payloadPacket.style.animation = 'payloadTransfer 3s ease-in-out';

    setTimeout(() => {
      addLog('exploitLog', 'Payload开始传输到目标机器...', 'error');
      addLog('exploitLog', '利用Log4j漏洞注入Payload', 'error');
    }, 500);

    setTimeout(() => {
      addLog('exploitLog', 'Payload载荷：反向Shell连接代码', 'error');
      addLog('exploitLog', 'Payload正在渗透目标系统...', 'error');
    }, 1500);

    setTimeout(() => {
      addLog('exploitLog', 'Payload成功植入目标系统！', 'error');
      addLog('exploitLog', '目标机器开始执行恶意代码...', 'error');
      addLog('exploitLog', '反向Shell客户端已在目标机器启动', 'error');
      updateStep(4);
      document.getElementById('hackerStatus').textContent = '准备接收连接';
      document.getElementById('targetStatus').textContent = 'Payload已植入';

      // 隐藏payload包
      payloadPacket.style.display = 'none';
    }, 3000);
  };

  // 第三部分：反向Shell
  window.startListener = function () {
    if (isListening) {
      addLog('shellLog', '监听器已经在运行中', 'warning');
      return;
    }

    isListening = true;
    clearLog('shellLog');
    addLog('shellLog', '启动攻击者监听器...', 'info');
    addLog('shellLog', '监听地址：0.0.0.0:4444', 'info');

    setIndicator(document.getElementById('listenerStatus'), 'listening');

    setTimeout(() => {
      addLog('shellLog', '监听器启动成功，等待目标连接...', 'success');
    }, 1000);
  };

  window.triggerReverseShell = function () {
    if (!isListening) {
      addLog('shellLog', '请先启动监听器！', 'error');
      return;
    }

    if (isConnected) {
      addLog('shellLog', '已经建立连接', 'warning');
      return;
    }

    addLog('shellLog', '目标机器上的Payload被触发...', 'error');
    addLog('shellLog', '反向Shell客户端启动，尝试连接攻击者服务端', 'error');

    // 显示反向连接动效
    const reversePacket = document.getElementById('reversePacket');
    reversePacket.style.display = 'block';
    reversePacket.style.animation = 'reverseConnect 3s ease-in-out';

    setTimeout(() => {
      addLog('shellLog', '检测到来自目标的反向连接请求', 'warning');
      addLog('shellLog', '目标机器正在主动连接攻击者监听器...', 'warning');
    }, 1000);

    setTimeout(() => {
      addLog('shellLog', '反向Shell连接建立成功！', 'success');
      addLog('shellLog', '获得目标机器的Shell访问权限', 'success');

      isConnected = true;
      setIndicator(document.getElementById('listenerStatus'), 'connected');
      setIndicator(document.getElementById('shellStatus'), 'connected');
      document.getElementById('cmdBtn').disabled = false;
      document.getElementById('commandInput').disabled = false;

      // 激活连接动效
      const reverseConnection = document.getElementById('reverseConnection');
      reverseConnection.classList.add('connection-active');

      // 隐藏连接包
      reversePacket.style.display = 'none';

      // 显示获得的系统信息
      setTimeout(() => {
        addLog('shellLog', '系统信息：Windows 10 Professional', 'info');
        addLog('shellLog', '当前用户：SYSTEM (管理员权限)', 'success');
        addLog('shellLog', 'Shell会话已建立，可执行命令', 'info');
      }, 500);

    }, 3000);
  };

  window.executeCommand = function () {
    if (!isConnected) {
      addLog('shellLog', '没有活动的Shell连接', 'error');
      return;
    }

    const command = document.getElementById('commandInput').value.trim();
    if (!command) {
      addLog('shellLog', '请输入要执行的命令', 'warning');
      return;
    }

    addLog('shellLog', `> ${command}`, 'info');

    // 模拟不同命令的输出
    setTimeout(() => {
      switch (command.toLowerCase()) {
        case 'whoami':
          addLog('shellLog', 'nt authority\\system', 'success');
          break;
        case 'dir':
        case 'ls':
          addLog('shellLog', 'C:\\Users\\Administrator\\Desktop', 'success');
          addLog('shellLog', '重要文档.docx    机密资料.pdf    财务报表.xlsx', 'success');
          break;
        case 'ipconfig':
          addLog('shellLog', 'IPv4 地址 . . . . . . . . . . . . : 192.168.1.100', 'success');
          addLog('shellLog', '子网掩码  . . . . . . . . . . . . : 255.255.255.0', 'success');
          break;
        case 'netstat -an':
          addLog('shellLog', 'TCP    0.0.0.0:80     0.0.0.0:0      LISTENING', 'success');
          addLog('shellLog', 'TCP    0.0.0.0:443    0.0.0.0:0      LISTENING', 'success');
          addLog('shellLog', 'TCP    192.168.1.100:4444  192.168.1.50:54321  ESTABLISHED', 'success');
          break;
        default:
          addLog('shellLog', `执行命令: ${command}`, 'success');
          addLog('shellLog', '命令执行完毕', 'success');
      }
    }, 500);

    document.getElementById('commandInput').value = '';
  };

  window.terminateSession = function () {
    if (!isConnected) {
      addLog('shellLog', '没有活动的连接需要终止', 'info');
      return;
    }

    addLog('shellLog', '正在终止Shell会话...', 'warning');

    setTimeout(() => {
      addLog('shellLog', '连接已断开', 'error');
      isConnected = false;
      isListening = false;

      setIndicator(document.getElementById('listenerStatus'), 'disconnected');
      setIndicator(document.getElementById('shellStatus'), 'disconnected');
      document.getElementById('cmdBtn').disabled = true;
      document.getElementById('commandInput').disabled = true;
      document.getElementById('commandInput').value = '';

      // 移除连接活动动效
      const reverseConnection = document.getElementById('reverseConnection');
      reverseConnection.classList.remove('connection-active');
    }, 1000);
  };

  // 第四部分：防护措施
  window.enableFirewall = function () {
    clearLog('securityLog');
    addLog('securityLog', '启用Windows防火墙...', 'info');

    setTimeout(() => {
      addLog('securityLog', '配置出站规则：阻止未授权连接', 'success');
      addLog('securityLog', '防火墙已启用，可阻止大部分反向Shell连接', 'success');
    }, 1500);
  };

  window.runIDS = function () {
    addLog('securityLog', '启动入侵检测系统...', 'info');

    setTimeout(() => {
      addLog('securityLog', '分析网络流量模式...', 'info');
    }, 800);

    setTimeout(() => {
      addLog('securityLog', '检测到异常出站连接：192.168.1.100:4444', 'warning');
      addLog('securityLog', '疑似反向Shell活动！建议立即调查', 'error');
    }, 2000);
  };

  window.updateSecurity = function () {
    addLog('securityLog', '检查系统安全更新...', 'info');

    setTimeout(() => {
      addLog('securityLog', '下载安全补丁：KB5021233', 'info');
    }, 1000);

    setTimeout(() => {
      addLog('securityLog', '安全补丁安装完成', 'success');
      addLog('securityLog', '系统漏洞已修复，提高安全防护等级', 'success');
    }, 2500);
  };

  // 页面加载时的初始化
  document.addEventListener('DOMContentLoaded', function () {
    addLog('normalLog', '网络通信演示就绪，点击按钮开始学习', 'info');
    addLog('exploitLog', '漏洞利用演示就绪，点击"扫描漏洞"开始', 'info');
    addLog('shellLog', '反向Shell演示就绪，先启动监听器', 'info');
    addLog('securityLog', '安全防护演示就绪', 'info');
  });

  // 键盘事件
  document.getElementById('commandInput').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
      executeCommand();
    }
  });
})();
