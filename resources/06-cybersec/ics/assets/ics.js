/* SCADA 锅炉控制：物理公式、1000ms 循环、熔断阈值、checkValidity 校验逐字保留。
   手术只有三处：日志 innerHTML += → appendChild；状态行与进度条的内联色/宽度 → class 与 --v；
   日志与状态文案去掉 emoji 符号（文字内容不变）。 */
(function () {
  'use strict';

  var TEMP_WARN = 90;
  var TEMP_DANGER = 120;
  var PRESSURE_WARN = 400;
  var PRESSURE_DANGER = 500;

  /* 模拟物理引擎状态 */
  var physics = {
    currentTemp: 60.0,
    targetTemp: 60.0,
    pressure: 120,
    isMeltdown: false
  };

  function setMeterState(id, value, warnAt, dangerAt) {
    var el = document.getElementById(id);
    var cls = 'cw-meter cw-meter--sim scada-meter';
    if (value > dangerAt) {
      cls += ' cw-meter--danger';
    } else if (value > warnAt) {
      cls += ' cw-meter--warn';
    }
    el.className = cls;
  }

  /* 核心：物理仿真循环 (每秒更新一次) */
  setInterval(function () {
    if (physics.isMeltdown) return; /* 已经熔毁，停止模拟 */

    /* 1. 温度逐渐趋近目标值 */
    if (physics.currentTemp < physics.targetTemp) physics.currentTemp += 1.5;
    if (physics.currentTemp > physics.targetTemp) physics.currentTemp -= 1.5;

    /* 2. 压力随温度非线性变化 (模拟真实物理现象)
          正常80度以下压力稳定；超过100度水沸腾，压力呈指数级暴增 */
    if (physics.currentTemp <= 80) {
      physics.pressure = 100 + (physics.currentTemp * 0.5);
    } else {
      physics.pressure = 100 + Math.pow((physics.currentTemp - 70), 1.8);
    }

    /* 3. 检查安全阈值 (物理熔断) */
    if (physics.pressure > 500 || physics.currentTemp > 120) {
      triggerMeltdown();
    }

    updateUI();
  }, 1000);

  /* 前端操作员下发指令 */
  function sendPLCCommand() {
    var inputField = document.getElementById('inputTargetTemp');

    /* 漏洞点保留：只用 checkValidity() 查 HTML 的 min/max，删掉属性即可绕过 */
    if (!inputField.checkValidity()) {
      logToTerminal('指令被拒绝：超出安全操作范围！', 'log-warn');
      return;
    }

    var newTemp = parseFloat(inputField.value);
    physics.targetTemp = newTemp;

    /* 模拟下发底层十六进制报文 */
    var hexVal = newTemp.toString(16).padStart(4, '0');
    logToTerminal('[TX] 写入保持寄存器: 01 06 00 01 ' + hexVal + ' CRC');
    logToTerminal('PLC 确认接收。目标温度已变更为 ' + newTemp + '℃');
  }

  /* 更新界面显示 */
  function updateUI() {
    document.getElementById('displayTemp').innerText = physics.currentTemp.toFixed(1);
    document.getElementById('barTemp').style.setProperty('--v', Math.min(physics.currentTemp, 100) + '%');

    document.getElementById('displayPressure').innerText = Math.round(physics.pressure);
    document.getElementById('barPressure').style.setProperty('--v', Math.min(physics.pressure / 5, 100) + '%');

    setMeterState('meterTemp', physics.currentTemp, TEMP_WARN, TEMP_DANGER);
    setMeterState('meterPressure', physics.pressure, PRESSURE_WARN, PRESSURE_DANGER);

    /* 状态指示逻辑 */
    var statusBox = document.getElementById('sysStatusBox');
    var statusText = document.getElementById('systemStatusText');
    if (physics.currentTemp > 90) {
      statusText.innerText = '警告：温度异常升高！';
      statusBox.className = 'sys-status sys-status--warn';
    } else if (!physics.isMeltdown) {
      statusText.innerText = '系统运行正常';
      statusBox.className = 'sys-status sys-status--ok';
    }
  }

  /* 模拟物理系统崩溃 */
  function triggerMeltdown() {
    physics.isMeltdown = true;
    document.getElementById('scadaUI').classList.add('critical');
    document.getElementById('sysStatusBox').className = 'sys-status sys-status--fatal';
    document.getElementById('systemStatusText').innerText = '严重故障：系统超压，阀门爆裂，物理熔毁！';
    logToTerminal('[FATAL] 压力容器超出物理极限！系统离线。', 'log-error');
    logToTerminal('[FATAL] 紧急停机失败。与 PLC 失去通信。', 'log-error');
  }

  function logToTerminal(msg, className) {
    var terminal = document.getElementById('terminalLog');
    var time = new Date().toLocaleTimeString();

    var line = document.createElement('div');
    line.className = 'cw-term__line' + (
      className === 'log-error' ? ' cw-term__line--danger' :
      className === 'log-warn' ? ' cw-term__line--warn' : ''
    );
    line.textContent = '[' + time + '] ' + msg;

    terminal.appendChild(line);
    terminal.scrollTop = terminal.scrollHeight;
  }

  /* onclick 需要全局入口 */
  window.sendPLCCommand = sendPLCCommand;
})();
