/* 攻击链演示：状态机与几何计算逐字保留自原课件。
   相对原文件的手术仅三处：
   1) 失陷状态类 broken → cw-topo__node--compromised（复用 kit 的状态样式，避免 !important）
   2) 提示框显隐由内联 display 改为 class 切换
   3) 日志文案去掉 emoji 符号（文字内容不变）
   拓扑连线的 left/top/width/transform 仍由 JS 写入——那是几何计算，属 docs/03-components.md §24 登记的例外。 */
(function () {
  'use strict';

  var COMPROMISED = 'cw-topo__node--compromised';

  var currentPhase = null;
  var selectedWeapon = null;
  var compromisedNodes = new Set();
  var attackPath = [];

  /* 调试信息更新函数 */
  function updateDebugInfo() {
    var debugElement = document.getElementById('debug-info');
    if (debugElement) {
      debugElement.innerHTML =
        '调试: currentPhase=' + currentPhase + ', selectedWeapon=' + selectedWeapon + '<br>' +
        '已攻破节点: [' + Array.from(compromisedNodes).join(', ') + ']';
    }
  }

  /* 攻击阶段信息 */
  var phaseInfo = {
    reconnaissance: { name: '侦察阶段', description: '收集目标信息，进行网络扫描和漏洞识别' },
    weaponization: { name: '武器化阶段', description: '根据收集的信息制作针对性的攻击工具' },
    delivery: { name: '投递阶段', description: '将攻击载荷传递到目标系统' },
    exploitation: { name: '利用阶段', description: '利用漏洞执行攻击代码，获得系统访问权限' },
    installation: { name: '安装阶段', description: '在目标系统中安装持久化访问工具' },
    command: { name: '命令控制阶段', description: '建立与被攻击系统的远程控制通道' },
    lateral: { name: '横向移动阶段', description: '在网络内部横向扩展，访问更多系统' },
    privilege: { name: '权限提升阶段', description: '获得更高级别的系统权限' },
    exfiltration: { name: '数据窃取阶段', description: '提取和窃取敏感数据' }
  };

  /* 武器信息 */
  var weaponInfo = {
    nmap: '网络扫描工具，用于发现网络中的主机和服务',
    whois: '域名查询工具，获取域名注册信息',
    social: '通过社交工程学获取敏感信息',
    osint: '开源情报收集，从公开渠道获取信息',
    metasploit: '渗透测试框架，包含大量攻击模块',
    payload: '定制化的攻击载荷，针对特定漏洞',
    trojan: '伪装成正常软件的恶意程序',
    backdoor: '为持久化访问而创建的后门程序',
    phishing: '伪造邮件诱骗用户点击恶意链接',
    usb: '通过USB设备传播恶意软件',
    web: '在受害者经常访问的网站植入恶意代码',
    supply: '通过供应链传播恶意软件',
    cve: '利用已知的CVE漏洞进行攻击',
    buffer: '通过缓冲区溢出获得代码执行权限',
    sql: '通过SQL注入攻击数据库',
    xss: '跨站脚本攻击，窃取用户凭据',
    rootkit: '隐藏恶意活动的工具集',
    service: '将恶意程序安装为系统服务',
    registry: '修改注册表实现持久化',
    scheduled: '创建计划任务实现持久化',
    c2: '命令控制服务器，远程控制被攻击系统',
    dns: '通过DNS协议建立隐蔽通信通道',
    http: '通过HTTP协议进行命令控制',
    p2p: '点对点通信方式，难以被检测',
    pass: '利用密码哈希值进行身份认证',
    rdp: '暴力破解远程桌面协议',
    smb: '利用SMB协议漏洞进行横向移动',
    wmi: '使用WMI接口执行远程命令',
    uac: '绕过用户账户控制获得管理员权限',
    token: '窃取访问令牌提升权限',
    kernel: '利用内核漏洞获得系统权限',
    dll: '通过DLL劫持提升权限',
    ftp: '通过FTP协议传输窃取的数据',
    email: '通过邮件系统窃取数据',
    cloud: '将数据上传到云存储服务',
    steganography: '使用隐写术隐藏数据传输'
  };

  /* 节点攻击难度和要求 */
  var nodeRequirements = {
    internet: { difficulty: 1, prerequisites: [] },
    'dmz-server': { difficulty: 2, prerequisites: ['internet'] },
    firewall: { difficulty: 4, prerequisites: ['dmz-server'] },
    router: { difficulty: 3, prerequisites: ['firewall'] },
    'internal-server': { difficulty: 3, prerequisites: ['router'] },
    'database-server': { difficulty: 4, prerequisites: ['internal-server'] },
    'admin-pc': { difficulty: 3, prerequisites: ['router'] },
    'user-pc': { difficulty: 2, prerequisites: ['router'] }
  };

  /* 初始化 */
  document.addEventListener('DOMContentLoaded', function () {
    initializeEventListeners();
    drawConnections();
    updateDebugInfo();
    logEntry('系统初始化完成，请选择攻击阶段开始演示', 'success');
  });

  function initializeEventListeners() {
    /* 攻击阶段选择 */
    document.querySelectorAll('.attack-phase').forEach(function (phase) {
      phase.addEventListener('click', function () {
        selectPhase(this.dataset.phase);
      });
    });

    /* 武器选择 */
    document.querySelectorAll('.weapon').forEach(function (weapon) {
      weapon.addEventListener('click', function (e) {
        e.stopPropagation(); /* 防止事件冒泡到父级元素 */
        selectWeapon(this.dataset.weapon);
      });
    });

    /* 网络节点点击 */
    document.querySelectorAll('.network-node').forEach(function (node) {
      node.addEventListener('click', function (e) {
        e.preventDefault();
        attackNode(this.dataset.node);
      });

      /* 鼠标悬停显示提示 */
      node.addEventListener('mouseenter', function (e) {
        showTooltip(e, this.title);
      });

      node.addEventListener('mouseleave', function () {
        hideTooltip();
      });
    });

    /* 武器悬停提示 */
    document.querySelectorAll('.weapon').forEach(function (weapon) {
      weapon.addEventListener('mouseenter', function (e) {
        var info = weaponInfo[this.dataset.weapon];
        showTooltip(e, info);
      });

      weapon.addEventListener('mouseleave', function () {
        hideTooltip();
      });
    });
  }

  function selectPhase(phase) {
    /* 移除之前的选择 */
    document.querySelectorAll('.attack-phase').forEach(function (p) {
      p.classList.remove('active');
    });

    /* 选择新阶段 */
    document.querySelector('[data-phase="' + phase + '"]').classList.add('active');
    currentPhase = phase;
    selectedWeapon = null;

    /* 更新状态显示 */
    document.getElementById('current-phase').textContent = '当前阶段: ' + phaseInfo[phase].name;
    document.getElementById('selected-weapon').textContent = '选择武器: 未选择';

    /* 清除武器选择 */
    document.querySelectorAll('.weapon').forEach(function (w) {
      w.classList.remove('selected');
    });

    logEntry('选择攻击阶段: ' + phaseInfo[phase].name, 'success');
    updateDebugInfo();
  }

  function selectWeapon(weapon) {
    if (!currentPhase) {
      logEntry('请先选择攻击阶段', 'warning');
      return;
    }

    /* 检查武器是否属于当前激活的阶段 */
    var activePhase = document.querySelector('.attack-phase.active');
    if (!activePhase) {
      logEntry('请先选择攻击阶段', 'warning');
      return;
    }

    var weaponInActivePhase = activePhase.querySelector('[data-weapon="' + weapon + '"]');
    if (!weaponInActivePhase) {
      logEntry('请在当前攻击阶段中选择武器', 'warning');
      return;
    }

    /* 移除之前的武器选择 */
    document.querySelectorAll('.weapon').forEach(function (w) {
      w.classList.remove('selected');
    });

    /* 选择新武器 */
    weaponInActivePhase.classList.add('selected');
    selectedWeapon = weapon;

    /* 更新状态显示 */
    var selectedWeaponElement = document.getElementById('selected-weapon');
    if (selectedWeaponElement) {
      selectedWeaponElement.textContent = '选择武器: ' + weapon.toUpperCase();
    }

    logEntry('选择攻击武器: ' + weapon.toUpperCase() + ' - ' + weaponInfo[weapon], 'success');
    updateDebugInfo();
  }

  function attackNode(nodeId) {
    if (!currentPhase || !selectedWeapon) {
      logEntry('请先选择攻击阶段和武器', 'warning');
      return;
    }

    var node = document.querySelector('[data-node="' + nodeId + '"]');
    if (!node) {
      logEntry('错误: 未找到目标节点 ' + nodeId, 'error');
      return;
    }

    var requirements = nodeRequirements[nodeId];
    if (!requirements) {
      logEntry('错误: 未找到节点 ' + nodeId + ' 的配置信息', 'error');
      return;
    }

    /* 检查是否满足攻击前提条件 */
    if (!checkPrerequisites(nodeId)) {
      logEntry('攻击失败: 需要先攻破前置目标', 'error');
      return;
    }

    /* 模拟攻击成功率 */
    var successRate = calculateSuccessRate(nodeId, currentPhase, selectedWeapon);
    var success = Math.random() < successRate;

    if (success) {
      /* 攻击成功 */
      node.classList.add(COMPROMISED);
      compromisedNodes.add(nodeId);
      attackPath.push({
        node: nodeId,
        phase: currentPhase,
        weapon: selectedWeapon,
        timestamp: new Date().toLocaleTimeString()
      });

      /* 根据节点类型输出不同的成功日志 */
      if (nodeId === 'internet') {
        logEntry('信息搜集成功: 使用' + selectedWeapon.toUpperCase() + '从互联网成功收集到目标公司信息', 'success');
      } else {
        logEntry('攻击成功: 使用' + selectedWeapon.toUpperCase() + '成功攻破' + getNodeName(nodeId), 'success');
      }

      /* 显示攻击动画 */
      showAttackAnimation(nodeId);

      /* 根据阶段给出下一步建议 */
      suggestNextStep(nodeId, currentPhase);
    } else {
      /* 根据节点类型输出不同的失败日志 */
      if (nodeId === 'internet') {
        logEntry('信息搜集失败: 未从互联网收集到目标信息，建议尝试其他攻击方式', 'error');
      } else {
        logEntry('攻击失败: ' + getNodeName(nodeId) + '防御成功，建议尝试其他攻击方式', 'error');
      }
    }

    /* 更新目标显示 */
    document.getElementById('target-node').textContent = '目标节点: ' + getNodeName(nodeId);
  }

  function checkPrerequisites(nodeId) {
    var requirements = nodeRequirements[nodeId];
    if (!requirements || !requirements.prerequisites) return true;

    return requirements.prerequisites.every(function (prereq) {
      return compromisedNodes.has(prereq);
    });
  }

  function calculateSuccessRate(nodeId, phase, weapon) {
    var baseRate = 0.7;
    var difficulty = nodeRequirements[nodeId].difficulty;
    var difficultyModifier = 1 - difficulty * 0.1;

    /* 根据攻击阶段和武器的匹配度调整成功率 */
    var phaseModifier = 1.0;
    if (phase === 'reconnaissance' && ['nmap', 'whois'].indexOf(weapon) >= 0) phaseModifier = 1.2;
    if (phase === 'exploitation' && ['cve', 'sql', 'xss'].indexOf(weapon) >= 0) phaseModifier = 1.3;
    if (phase === 'lateral' && ['pass', 'rdp', 'smb'].indexOf(weapon) >= 0) phaseModifier = 1.2;

    return Math.min(0.95, baseRate * difficultyModifier * phaseModifier);
  }

  function getNodeName(nodeId) {
    var names = {
      internet: '互联网',
      firewall: '防火墙',
      router: '内网路由器',
      'dmz-server': 'DMZ Web服务器',
      'internal-server': '内网文件服务器',
      'database-server': '核心数据库服务器',
      'admin-pc': '管理员工作站',
      'user-pc': '普通用户PC'
    };
    return names[nodeId] || nodeId;
  }

  function suggestNextStep(nodeId, phase) {
    var suggestions = {
      internet: '建议下一步: 对目标公司的DMZ Web服务器进行漏洞扫描和渗透',
      'dmz-server': '建议下一步: 利用Web服务器权限，尝试绕过防火墙进入内网',
      firewall: '建议下一步: 防火墙已被绕过，现在可以扫描内网路由器',
      router: '建议下一步: 控制路由器后，可以扫描办公网络和核心数据区',
      'internal-server': '建议下一步: 从文件服务器收集敏感信息，寻找数据库访问凭据',
      'database-server': '建议下一步: 已获得核心数据访问权，可以进行数据窃取',
      'admin-pc': '建议下一步: 获得管理员权限，可以控制整个网络基础设施',
      'user-pc': '建议下一步: 从普通用户PC收集信息，寻找提权机会'
    };

    if (suggestions[nodeId]) {
      setTimeout(function () {
        logEntry('建议 ' + suggestions[nodeId], 'warning');
      }, 1000);
    }
  }

  function showAttackAnimation(nodeId) {
    var node = document.querySelector('[data-node="' + nodeId + '"]');
    var rect = node.getBoundingClientRect();
    var topology = document.getElementById('topology');
    var topologyRect = topology.getBoundingClientRect();

    var animation = document.createElement('div');
    animation.className = 'attack-animation';
    animation.style.left = rect.left - topologyRect.left + rect.width / 2 + 'px';
    animation.style.top = rect.top - topologyRect.top + rect.height / 2 + 'px';

    topology.appendChild(animation);

    setTimeout(function () {
      topology.removeChild(animation);
    }, 2000);
  }

  function drawConnections() {
    var topology = document.getElementById('topology');
    var connections = [
      ['internet', 'firewall'],
      ['firewall', 'dmz-server'],
      ['firewall', 'router'],
      ['router', 'internal-server'],
      ['router', 'admin-pc'],
      ['router', 'user-pc'],
      ['internal-server', 'database-server']
    ];

    connections.forEach(function (pair) {
      var fromNode = document.querySelector('[data-node="' + pair[0] + '"]');
      var toNode = document.querySelector('[data-node="' + pair[1] + '"]');

      if (fromNode && toNode) {
        var line = createConnectionLine(fromNode, toNode);
        topology.appendChild(line);
      }
    });
  }

  function createConnectionLine(fromNode, toNode) {
    var fromRect = fromNode.getBoundingClientRect();
    var toRect = toNode.getBoundingClientRect();
    var topology = document.getElementById('topology');
    var topologyRect = topology.getBoundingClientRect();

    var fromX = fromRect.left - topologyRect.left + fromRect.width / 2;
    var fromY = fromRect.top - topologyRect.top + fromRect.height / 2;
    var toX = toRect.left - topologyRect.left + toRect.width / 2;
    var toY = toRect.top - topologyRect.top + toRect.height / 2;

    var length = Math.sqrt(Math.pow(toX - fromX, 2) + Math.pow(toY - fromY, 2));
    var angle = (Math.atan2(toY - fromY, toX - fromX) * 180) / Math.PI;

    var line = document.createElement('div');
    line.className = 'connection-line';
    line.style.width = length + 'px';
    line.style.left = fromX + 'px';
    line.style.top = fromY + 'px';
    line.style.transform = 'rotate(' + angle + 'deg)';

    return line;
  }

  function showTooltip(event, text) {
    var tooltip = document.getElementById('tooltip');
    if (!tooltip) return;
    tooltip.textContent = text;
    tooltip.classList.add('is-open');
    tooltip.style.left = event.pageX + 10 + 'px';
    tooltip.style.top = event.pageY + 10 + 'px';
  }

  function hideTooltip() {
    var tooltip = document.getElementById('tooltip');
    if (tooltip) tooltip.classList.remove('is-open');
  }

  function logEntry(message, type) {
    var logEntries = document.getElementById('log-entries');

    var entry = document.createElement('div');
    entry.className = 'log-entry ' + (type || 'info');
    entry.textContent = '[' + new Date().toLocaleTimeString() + '] ' + message;

    logEntries.appendChild(entry);

    /* 限制日志条目数量 */
    if (logEntries.children.length > 20) {
      logEntries.removeChild(logEntries.firstChild);
    }

    /* 找到实际的滚动容器并滚到底部 */
    var attackLog = document.querySelector('.attack-log');
    if (attackLog) {
      attackLog.scrollTop = attackLog.scrollHeight;
      setTimeout(function () {
        attackLog.scrollTop = attackLog.scrollHeight;
      }, 100);
    }
  }

  function resetDemo() {
    /* 重置所有状态 */
    currentPhase = null;
    selectedWeapon = null;
    compromisedNodes.clear();
    attackPath = [];

    /* 清除UI状态 */
    document.querySelectorAll('.attack-phase').forEach(function (p) {
      p.classList.remove('active');
    });

    document.querySelectorAll('.weapon').forEach(function (w) {
      w.classList.remove('selected');
    });

    document.querySelectorAll('.network-node').forEach(function (n) {
      n.classList.remove(COMPROMISED);
    });

    /* 重置状态显示 */
    document.getElementById('current-phase').textContent = '当前阶段: 未选择';
    document.getElementById('selected-weapon').textContent = '选择武器: 未选择';
    document.getElementById('target-node').textContent = '目标节点: 点击选择目标';

    /* 清空日志 */
    document.getElementById('log-entries').innerHTML = '';

    logEntry('演示已重置，请重新开始攻击模拟', 'success');
    updateDebugInfo();
  }

  /* onclick 属性需要全局函数 */
  window.resetDemo = resetDemo;

  /* 窗口调整时重新绘制连接线 */
  window.addEventListener('resize', function () {
    document.querySelectorAll('.connection-line').forEach(function (line) {
      line.remove();
    });
    setTimeout(drawConnections, 100);
  });
})();
