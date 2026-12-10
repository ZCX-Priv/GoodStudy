/* 工控沙盘：layerData 文案、showLayer / togglePump / startWaterFlow /
   simulateAttack（800ms 逐层序列）/ executeMaliciousPayload 逐行保留。
   手术只有三处：日志 innerHTML += → appendChild；液位 style.height → --v；
   状态色与水位溢出色 → class 切换。泵的 spin 动画按决定移除。 */
(function () {
  'use strict';

  /* 知识库数据 */
  var layerData = {
    5: { title: 'Level 5: 企业网络 (IT)', content: '<strong>核心组件：</strong> 办公电脑、外网接口、ERP系统。<br><strong>安全关注点：</strong> 最容易受到钓鱼邮件、水坑攻击影响。通常是 APT 攻击的突破口。' },
    4: { title: 'Level 4: 站点业务 (IT)', content: '<strong>核心组件：</strong> 本地 IT 基础设施、数据库、域控。<br><strong>安全关注点：</strong> 攻击者在此阶段会进行横向移动，寻找通往 OT 网络的路径。' },
    35: { title: 'Level 3.5: 工业 DMZ', content: '<strong>核心组件：</strong> 工业防火墙、数据二极管、跳板机。<br><strong>安全关注点：</strong> IT 与 OT 的物理/逻辑隔离带。若防火墙规则配置错误（如允许 RDP/SMB 直通底层），将导致隔离失效。' },
    3: { title: 'Level 3: 站点操作 (OT)', content: '<strong>核心组件：</strong> 生产执行系统 (MES)、历史数据服务器 (Historian)。<br><strong>安全关注点：</strong> 恶意软件可能会篡改历史数据，导致操作员误判物理状态。' },
    2: { title: 'Level 2: 监控控制 (OT)', content: '<strong>核心组件：</strong> HMI (人机界面), SCADA 服务器。<br><strong>安全关注点：</strong> 运行标准操作系统。若攻陷此层，攻击者即可接管物理设备的控制权。' },
    1: { title: 'Level 1: 基础控制 (OT)', content: '<strong>核心组件：</strong> PLC (可编程逻辑控制器), RTU, 继电器。<br><strong>安全关注点：</strong> 工业协议（如 Modbus, S7, DNP3）通常缺乏加密和身份验证。极易受到重放攻击、恶意逻辑写入（如 Stuxnet 震网病毒）。' },
    0: { title: 'Level 0: 物理过程', content: '<strong>核心组件：</strong> 传感器 (液位、温度)、执行器 (阀门、电机)。<br><strong>安全关注点：</strong> 物理破坏的最终承受者。网络攻击转化为物理灾难的层级。' }
  };

  var pumpRunning = false;
  var attackMode = false;
  var waterHeight = 30;
  var pumpInterval;

  function log(msg, type) {
    var consoleBox = document.getElementById('logConsole');
    var cls = 'cw-term__line';
    if (type === 'error') cls += ' cw-term__line--danger';
    if (type === 'warn') cls += ' cw-term__line--warn';

    var time = new Date().toLocaleTimeString();
    var line = document.createElement('div');
    line.className = cls;
    line.textContent = '[' + time + '] ' + msg;

    consoleBox.appendChild(line);
    consoleBox.scrollTop = consoleBox.scrollHeight;
  }

  /* 切换左侧层级显示 */
  function showLayer(level) {
    Array.prototype.forEach.call(document.querySelectorAll('.layer'), function (el) {
      el.classList.remove('active');
    });
    document.getElementById('l' + level).classList.add('active');
    document.getElementById('infoTitle').innerHTML = layerData[level].title;
    document.getElementById('infoContent').innerHTML = layerData[level].content;
  }

  /* 模拟正常业务：点击 HMI 按钮发送指令 */
  function togglePump() {
    if (attackMode) {
      log('操作被拒绝：PLC 处于锁定状态！', 'error');
      return;
    }

    pumpRunning = !pumpRunning;
    var pumpEl = document.getElementById('waterPump');

    /* 流量动画：L2 -> L1 -> L0 */
    document.getElementById('l2').classList.add('flow-active');
    document.getElementById('l1').classList.add('flow-active');

    setTimeout(function () {
      document.getElementById('l2').classList.remove('flow-active');
      document.getElementById('l1').classList.remove('flow-active');

      if (pumpRunning) {
        pumpEl.classList.add('running');
        pumpEl.innerHTML = 'PUMP<br>ON';
        log('HMI 发送 Modbus TCP 指令 -> PLC: 置位 M0.0');
        log('PLC 控制继电器 -> 物理层水泵启动', 'warn');
        startWaterFlow();
      } else {
        pumpEl.classList.remove('running');
        pumpEl.innerHTML = 'PUMP<br>OFF';
        log('HMI 发送 Modbus TCP 指令 -> PLC: 复位 M0.0');
        log('物理层水泵停止');
        stopWaterFlow();
      }
    }, 500); /* 模拟网络延迟 */
  }

  function startWaterFlow() {
    clearInterval(pumpInterval);
    pumpInterval = setInterval(function () {
      if (waterHeight < 95) {
        waterHeight += 2;
        document.getElementById('waterLevel').style.setProperty('--v', waterHeight + '%');
      } else if (!attackMode) {
        /* 正常情况：到达阈值自动停泵 (PLC逻辑) */
        log('PLC 逻辑触发：液位到达高位，自动停泵。');
        togglePump();
      } else {
        /* 攻击情况：溢出 */
        log('CRITICAL: 水罐溢出！PLC 保护逻辑失效！', 'error');
        document.getElementById('waterLevel').classList.add('sim-tank__water--danger');
      }
    }, 1000);
  }

  function stopWaterFlow() {
    clearInterval(pumpInterval);
  }

  /* 模拟黑客攻击：跨过 DMZ 直接覆盖 PLC 逻辑 */
  function simulateAttack() {
    if (attackMode) return;
    attackMode = true;

    var sysStatus = document.getElementById('sysStatus');
    sysStatus.innerText = '受到网络攻击！';
    sysStatus.classList.remove('arch__hint-ok');
    sysStatus.classList.add('arch__hint-alert');

    log('警告: 检测到来自企业网 (Level 4) 的异常 RDP 连接', 'error');

    /* 攻击动画：从 L4 穿透 DMZ 到 L1 */
    var layersToHighlight = ['l4', 'l35', 'l3', 'l2', 'l1'];
    var delay = 0;

    layersToHighlight.forEach(function (layerId) {
      setTimeout(function () {
        document.getElementById(layerId).classList.add('attack-active');
        if (layerId === 'l35') log('DMZ 防火墙规则被绕过...', 'error');
        if (layerId === 'l1') {
          log('恶意代码注入 PLC (Level 1) 成功！', 'error');
          log('覆盖安全逻辑：强制水泵全速运转且屏蔽停机指令！', 'error');
          executeMaliciousPayload();
        }
      }, delay);
      delay += 800;
    });
  }

  function executeMaliciousPayload() {
    var pumpEl = document.getElementById('waterPump');
    pumpEl.classList.add('running', 'compromised');
    pumpEl.innerHTML = 'LOCKED';

    waterHeight = 80;
    document.getElementById('waterLevel').style.setProperty('--v', waterHeight + '%');

    /* 强制启动 */
    startWaterFlow();
  }

  /* onclick 需要全局入口 */
  window.showLayer = showLayer;
  window.togglePump = togglePump;
  window.simulateAttack = simulateAttack;
})();
