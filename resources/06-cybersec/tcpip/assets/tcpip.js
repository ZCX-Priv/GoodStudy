/* TCP/IP 协议栈仿真
   演示流程、this.steps、10 步 switch、数值与文案与原始课件逐字一致；
   仅把内联样式换成类、把 style.display 换成 is-hidden 类。 */
(function () {
  'use strict';

  class TCPIPDemo {
    constructor() {
      this.currentStep = 0;
      this.steps = [
        'sender-app',
        'sender-transport',
        'sender-network',
        'sender-datalink',
        'physical',
        'transmission',
        'receiver-datalink',
        'receiver-network',
        'receiver-transport',
        'receiver-app'
      ];
      this.stepDescriptions = [
        '应用层：生成原始数据',
        '传输层：添加TCP头部信息',
        '网络层：添加IP头部信息',
        '数据链路层：添加以太网头部',
        '物理层：转换为电信号',
        '网络传输：数据在网络中传输',
        '数据链路层：解析以太网帧',
        '网络层：解析IP数据包',
        '传输层：解析TCP段',
        '应用层：应用程序接收数据'
      ];
      this.layerData = {
        app: '',
        transport: '',
        network: '',
        datalink: ''
      };
      this.initEventListeners();
      this.reset();
    }

    initEventListeners() {
      document.getElementById('startDemo').addEventListener('click', () => this.startDemo());
      document.getElementById('nextStep').addEventListener('click', () => this.nextStep());
      document.getElementById('resetDemo').addEventListener('click', () => this.reset());
    }

    // 字符串转十六进制
    stringToHex(str) {
      return Array.from(str).map(char =>
        char.charCodeAt(0).toString(16).padStart(2, '0')
      ).join(' ').toUpperCase();
    }

    // IP地址转十六进制
    ipToHex(ip) {
      return ip.split('.').map(octet =>
        parseInt(octet).toString(16).padStart(2, '0')
      ).join(' ').toUpperCase();
    }

    // MAC地址转十六进制
    macToHex(mac) {
      return mac.replace(/:/g, ' ').toUpperCase();
    }

    // 数字转十六进制（16位）
    numberToHex16(num) {
      const hex = parseInt(num).toString(16).padStart(4, '0').toUpperCase();
      return hex.substr(0, 2) + ' ' + hex.substr(2, 2);
    }

    // 数字转十六进制（32位）
    numberToHex32(num) {
      const hex = parseInt(num).toString(16).padStart(8, '0').toUpperCase();
      return hex.match(/.{2}/g).join(' ');
    }

    // 生成十六进制显示
    generateHexDisplay(sections) {
      let html = '<div class="hex-display">';
      let offset = 0;

      sections.forEach(section => {
        html += `<div class="hex-section">`;
        html += `<div class="hex-label">${section.label}:</div>`;
        html += `<div class="hex-bytes ${section.class}">`;

        const bytes = section.hex.split(' ');
        for (let i = 0; i < bytes.length; i += 16) {
          const line = bytes.slice(i, i + 16);
          html += `<div>`;
          html += `<span class="hex-offset">${offset.toString(16).padStart(4, '0').toUpperCase()}:</span>`;
          html += line.join(' ');
          html += `</div>`;
          offset += line.length;
        }

        html += `</div></div>`;
      });

      html += '</div>';
      return html;
    }

    startDemo() {
      const appData = document.getElementById('appData').value;
      const srcIP = document.getElementById('srcIP').value;
      const destIP = document.getElementById('destIP').value;
      const srcPort = document.getElementById('srcPort').value;
      const destPort = document.getElementById('destPort').value;
      const srcMAC = document.getElementById('srcMAC').value;
      const destMAC = document.getElementById('destMAC').value;

      if (!appData.trim()) {
        alert('请输入应用层数据！');
        return;
      }

      this.data = {
        original: appData,
        srcIP: srcIP,
        destIP: destIP,
        srcPort: srcPort,
        destPort: destPort,
        srcMAC: srcMAC,
        destMAC: destMAC
      };

      this.currentStep = 0;
      document.getElementById('startDemo').disabled = true;
      document.getElementById('nextStep').disabled = false;

      this.updateStatus('演示已开始 - 点击"下一步"查看每层处理过程');
      this.nextStep();
    }

    nextStep() {
      if (this.currentStep >= this.steps.length) {
        this.completeDemo();
        return;
      }

      const step = this.steps[this.currentStep];
      this.updateCurrentStepDisplay();

      switch (step) {
        case 'sender-app':
          this.processSenderApp();
          break;
        case 'sender-transport':
          this.processSenderTransport();
          break;
        case 'sender-network':
          this.processSenderNetwork();
          break;
        case 'sender-datalink':
          this.processSenderDatalink();
          break;
        case 'physical':
          this.processPhysical();
          break;
        case 'transmission':
          this.processTransmission();
          break;
        case 'receiver-datalink':
          this.processReceiverDatalink();
          break;
        case 'receiver-network':
          this.processReceiverNetwork();
          break;
        case 'receiver-transport':
          this.processReceiverTransport();
          break;
        case 'receiver-app':
          this.processReceiverApp();
          break;
      }

      this.currentStep++;
    }

    processSenderApp() {
      this.activateLayer('sender-app');
      this.layerData.app = this.data.original;

      const appHex = this.stringToHex(this.data.original);
      const hexDisplay = this.generateHexDisplay([
        { label: '应用数据', hex: appHex, class: 'hex-app' }
      ]);

      const data = `
                    <div class="app-layer-content">应用数据: "${this.data.original}"</div>
                    ${hexDisplay}
                `;
      document.getElementById('sender-app-data').innerHTML = data;
      this.updateStatus('发送端应用层：生成原始数据');
    }

    processSenderTransport() {
      this.activateLayer('sender-transport');
      const tcpHeader = `源端口: ${this.data.srcPort}\n目标端口: ${this.data.destPort}\n序列号: 1000\n确认号: 0\n标志位: SYN`;
      this.layerData.transport = tcpHeader;

      // TCP头部十六进制 (简化版本，20字节)
      const tcpHex = [
        this.numberToHex16(this.data.srcPort),  // 源端口
        this.numberToHex16(this.data.destPort), // 目标端口
        this.numberToHex32(1000),              // 序列号
        this.numberToHex32(0),                 // 确认号
        '50 02',                               // 头部长度+标志位(SYN)
        'FF FF',                               // 窗口大小
        '00 00',                               // 校验和
        '00 00'                                // 紧急指针
      ].join(' ');

      const appHex = this.stringToHex(this.data.original);
      const hexDisplay = this.generateHexDisplay([
        { label: 'TCP头部 (20字节)', hex: tcpHex, class: 'hex-transport' },
        { label: '应用数据', hex: appHex, class: 'hex-app' }
      ]);

      const data = `
                    <div class="transport-layer-content">TCP头部:<br/>${tcpHeader.replace(/\n/g, '<br/>')}</div>
                    <div class="app-layer-content">应用数据: "${this.data.original}"</div>
                    ${hexDisplay}
                `;
      document.getElementById('sender-transport-data').innerHTML = data;
      this.updateStatus('发送端传输层：添加TCP头部信息');
    }

    processSenderNetwork() {
      this.activateLayer('sender-network');
      const ipHeader = `版本: 4\n源IP: ${this.data.srcIP}\n目标IP: ${this.data.destIP}\nTTL: 64\n协议: TCP`;
      this.layerData.network = ipHeader;

      // IP头部十六进制 (简化版本，20字节)
      const totalLength = 20 + 20 + this.data.original.length; // IP头部+TCP头部+数据
      const ipHex = [
        '45 00',                                    // 版本+头部长度, 服务类型
        this.numberToHex16(totalLength),            // 总长度
        '12 34',                                    // 标识
        '40 00',                                    // 标志+片偏移
        '40 06',                                    // TTL(64), 协议(TCP=6)
        '00 00',                                    // 头部校验和
        this.ipToHex(this.data.srcIP),             // 源IP
        this.ipToHex(this.data.destIP)             // 目标IP
      ].join(' ');

      const tcpHex = [
        this.numberToHex16(this.data.srcPort),
        this.numberToHex16(this.data.destPort),
        this.numberToHex32(1000),
        this.numberToHex32(0),
        '50 02 FF FF 00 00 00 00'
      ].join(' ');

      const appHex = this.stringToHex(this.data.original);
      const hexDisplay = this.generateHexDisplay([
        { label: 'IP头部 (20字节)', hex: ipHex, class: 'hex-network' },
        { label: 'TCP头部 (20字节)', hex: tcpHex, class: 'hex-transport' },
        { label: '应用数据', hex: appHex, class: 'hex-app' }
      ]);

      const data = `
                    <div class="network-layer-content">IP头部:<br/>${ipHeader.replace(/\n/g, '<br/>')}</div>
                    <div class="transport-layer-content">TCP头部:<br/>${this.layerData.transport.replace(/\n/g, '<br/>')}</div>
                    <div class="app-layer-content">应用数据: "${this.data.original}"</div>
                    ${hexDisplay}
                `;
      document.getElementById('sender-network-data').innerHTML = data;
      this.updateStatus('发送端网络层：添加IP头部信息');
    }

    processSenderDatalink() {
      this.activateLayer('sender-datalink');
      const ethHeader = `源MAC: ${this.data.srcMAC}\n目标MAC: ${this.data.destMAC}\n类型: IPv4 (0x0800)`;
      const ethTrailer = `FCS: 校验和`;
      this.layerData.datalink = ethHeader + '\n' + ethTrailer;

      // 以太网头部十六进制 (14字节)
      const ethHex = [
        this.macToHex(this.data.destMAC),          // 目标MAC (6字节)
        this.macToHex(this.data.srcMAC),           // 源MAC (6字节)
        '08 00'                                     // 类型 IPv4 (2字节)
      ].join(' ');

      const totalLength = 20 + 20 + this.data.original.length;
      const ipHex = [
        '45 00',
        this.numberToHex16(totalLength),
        '12 34 40 00 40 06 00 00',
        this.ipToHex(this.data.srcIP),
        this.ipToHex(this.data.destIP)
      ].join(' ');

      const tcpHex = [
        this.numberToHex16(this.data.srcPort),
        this.numberToHex16(this.data.destPort),
        this.numberToHex32(1000),
        this.numberToHex32(0),
        '50 02 FF FF 00 00 00 00'
      ].join(' ');

      const appHex = this.stringToHex(this.data.original);
      const fcsHex = 'A1 B2 C3 D4'; // 模拟FCS校验和

      const hexDisplay = this.generateHexDisplay([
        { label: '以太网头部 (14字节)', hex: ethHex, class: 'hex-datalink' },
        { label: 'IP头部 (20字节)', hex: ipHex, class: 'hex-network' },
        { label: 'TCP头部 (20字节)', hex: tcpHex, class: 'hex-transport' },
        { label: '应用数据', hex: appHex, class: 'hex-app' },
        { label: '以太网尾部 (4字节)', hex: fcsHex, class: 'hex-datalink' }
      ]);

      const data = `
                    <div class="datalink-layer-content">以太网头部:<br/>${ethHeader.replace(/\n/g, '<br/>')}</div>
                    <div class="network-layer-content">IP头部:<br/>${this.layerData.network.replace(/\n/g, '<br/>')}</div>
                    <div class="transport-layer-content">TCP头部:<br/>${this.layerData.transport.replace(/\n/g, '<br/>')}</div>
                    <div class="app-layer-content">应用数据: "${this.data.original}"</div>
                    <div class="datalink-layer-content">以太网尾部:<br/>FCS: 校验和</div>
                    ${hexDisplay}
                `;
      document.getElementById('sender-datalink-data').innerHTML = data;
      this.updateStatus('发送端数据链路层：添加以太网头部和尾部');
    }

    processPhysical() {
      this.clearActiveLayers();
      document.getElementById('physicalLayer').classList.remove('is-hidden');

      // 模拟物理层的二进制表示
      const binaryData = '11010110 10101010 11110000 01010101 11001100 10110110 01010101 11110000...';
      const data = `${binaryData}\n数据转换为电信号/光信号准备传输`;
      document.getElementById('physicalData').textContent = data;
      this.updateStatus('物理层：将数据转换为电信号/光信号');
    }

    processTransmission() {
      document.getElementById('physicalLayer').classList.add('is-hidden');
      document.getElementById('transmissionArrow').classList.remove('is-hidden');

      const packetInfo = document.getElementById('packetInfo');
      packetInfo.classList.remove('is-hidden');

      const details = `
                    <div class="header-section">以太网头部: 14字节</div>
                    <div class="header-section">IP头部: 20字节</div>
                    <div class="header-section">TCP头部: 20字节</div>
                    <div class="header-section">数据: ${this.data.original.length}字节</div>
                    <div class="header-section">以太网尾部: 4字节</div>
                    <div class="header-section">总计: ${58 + this.data.original.length}字节</div>
                `;
      document.getElementById('packetDetails').innerHTML = details;
      document.getElementById('networkStatus').textContent = '数据包正在网络中传输...';
      this.updateStatus('网络传输：数据包在网络设备间传输');
    }

    processReceiverDatalink() {
      document.getElementById('transmissionArrow').classList.add('is-hidden');
      document.getElementById('packetInfo').classList.add('is-hidden');
      document.getElementById('networkStatus').textContent = '数据包已到达接收端';

      this.activateLayer('receiver-datalink');

      // 接收端显示完整的数据包内容
      const ethHex = [
        this.macToHex(this.data.destMAC),
        this.macToHex(this.data.srcMAC),
        '08 00'
      ].join(' ');

      const totalLength = 20 + 20 + this.data.original.length;
      const ipHex = [
        '45 00',
        this.numberToHex16(totalLength),
        '12 34 40 00 40 06 00 00',
        this.ipToHex(this.data.srcIP),
        this.ipToHex(this.data.destIP)
      ].join(' ');

      const tcpHex = [
        this.numberToHex16(this.data.srcPort),
        this.numberToHex16(this.data.destPort),
        this.numberToHex32(1000),
        this.numberToHex32(0),
        '50 02 FF FF 00 00 00 00'
      ].join(' ');

      const appHex = this.stringToHex(this.data.original);

      const hexDisplay = this.generateHexDisplay([
        { label: '以太网头部 (处理中)', hex: ethHex, class: 'hex-datalink' },
        { label: 'IP数据包 (向上传递)', hex: ipHex + ' ' + tcpHex + ' ' + appHex, class: 'hex-bytes' }
      ]);

      const data = `
                    <div class="current-processing">正在处理以太网帧:</div>
                    <div class="current-processing">源MAC: ${this.data.srcMAC}</div>
                    <div class="current-processing">目标MAC: ${this.data.destMAC} (匹配本机)</div>
                    <div class="current-processing">类型: IPv4</div>
                    <div class="current-processing">校验和验证: 通过</div>
                    <div class="txn-up">↑ 向上层传递:</div>
                    <div class="unprocessed-content">IP数据包 + TCP段 + 应用数据</div>
                    ${hexDisplay}
                `;
      document.getElementById('receiver-datalink-data').innerHTML = data;
      this.updateStatus('接收端数据链路层：解析以太网帧，验证MAC地址');
    }

    processReceiverNetwork() {
      this.activateLayer('receiver-network');

      const totalLength = 20 + 20 + this.data.original.length;
      const ipHex = [
        '45 00',
        this.numberToHex16(totalLength),
        '12 34 40 00 40 06 00 00',
        this.ipToHex(this.data.srcIP),
        this.ipToHex(this.data.destIP)
      ].join(' ');

      const tcpHex = [
        this.numberToHex16(this.data.srcPort),
        this.numberToHex16(this.data.destPort),
        this.numberToHex32(1000),
        this.numberToHex32(0),
        '50 02 FF FF 00 00 00 00'
      ].join(' ');

      const appHex = this.stringToHex(this.data.original);

      const hexDisplay = this.generateHexDisplay([
        { label: 'IP头部 (处理中)', hex: ipHex, class: 'hex-network' },
        { label: 'TCP段 (向上传递)', hex: tcpHex + ' ' + appHex, class: 'hex-bytes' }
      ]);

      const data = `
                    <div class="current-processing">正在处理IP数据包:</div>
                    <div class="current-processing">版本: 4</div>
                    <div class="current-processing">目标IP: ${this.data.destIP} (匹配本机)</div>
                    <div class="current-processing">源IP: ${this.data.srcIP}</div>
                    <div class="current-processing">TTL: 63</div>
                    <div class="current-processing">协议: TCP</div>
                    <div class="txn-up">↑ 向上层传递:</div>
                    <div class="unprocessed-content">TCP段 + 应用数据</div>
                    ${hexDisplay}
                `;
      document.getElementById('receiver-network-data').innerHTML = data;
      this.updateStatus('接收端网络层：解析IP数据包，验证IP地址');
    }

    processReceiverTransport() {
      this.activateLayer('receiver-transport');

      const tcpHex = [
        this.numberToHex16(this.data.srcPort),
        this.numberToHex16(this.data.destPort),
        this.numberToHex32(1000),
        this.numberToHex32(0),
        '50 02 FF FF 00 00 00 00'
      ].join(' ');

      const appHex = this.stringToHex(this.data.original);

      const hexDisplay = this.generateHexDisplay([
        { label: 'TCP头部 (处理中)', hex: tcpHex, class: 'hex-transport' },
        { label: '应用数据 (向上传递)', hex: appHex, class: 'hex-app' }
      ]);

      const data = `
                    <div class="current-processing">正在处理TCP段:</div>
                    <div class="current-processing">目标端口: ${this.data.destPort} (匹配监听端口)</div>
                    <div class="current-processing">源端口: ${this.data.srcPort}</div>
                    <div class="current-processing">序列号: 1000</div>
                    <div class="current-processing">确认号: 0</div>
                    <div class="current-processing">标志位: SYN</div>
                    <div class="current-processing">校验和验证: 通过</div>
                    <div class="txn-up">↑ 向上层传递:</div>
                    <div class="unprocessed-content">应用数据</div>
                    ${hexDisplay}
                `;
      document.getElementById('receiver-transport-data').innerHTML = data;
      this.updateStatus('接收端传输层：解析TCP段，验证端口和序列号');
    }

    processReceiverApp() {
      this.activateLayer('receiver-app');

      const appHex = this.stringToHex(this.data.original);
      const hexDisplay = this.generateHexDisplay([
        { label: '接收到的应用数据', hex: appHex, class: 'hex-app' }
      ]);

      const data = `
                    <div class="processed-content">应用程序成功接收到数据:</div>
                    <div class="app-layer-content txn-appdata">
                        "${this.data.original}"
                    </div>
                    ${hexDisplay}
                    <div class="txn-final">
                        数据传输完成！应用程序可以正常处理接收到的数据。
                    </div>
                `;
      document.getElementById('receiver-app-data').innerHTML = data;
      this.updateStatus('接收端应用层：应用程序成功接收数据');
    }

    activateLayer(layerId) {
      this.clearActiveLayers();
      document.getElementById(layerId).classList.add('active');
    }

    clearActiveLayers() {
      document.querySelectorAll('.layer').forEach(layer => {
        layer.classList.remove('active');
        if (!layer.classList.contains('completed')) {
          const layerId = layer.id;
          const stepIndex = this.steps.indexOf(layerId.replace('sender-', '').replace('receiver-', ''));
          if (stepIndex !== -1 && stepIndex < this.currentStep) {
            layer.classList.add('completed');
          }
        }
      });
    }

    updateCurrentStepDisplay() {
      const stepElement = document.getElementById('currentStep');
      const description = this.stepDescriptions[this.currentStep] || '演示完成';
      stepElement.innerHTML = `<span class="step-counter">${this.currentStep + 1}</span>${description}`;
    }

    updateStatus(message) {
      document.getElementById('statusBar').textContent = message;
    }

    completeDemo() {
      document.getElementById('nextStep').disabled = true;
      document.querySelector('.transmission-arrow').classList.add('is-hidden');
      this.updateStatus('演示完成！数据已成功从发送端传输到接收端');

      document.querySelectorAll('.layer').forEach(layer => {
        layer.classList.remove('active');
        layer.classList.add('completed');
      });

      document.getElementById('currentStep').innerHTML = '<span class="step-counter"><i class="cw-icon" data-lucide="CircleCheck"></i></span>传输完成';
      if (window.CoursewareKit) window.CoursewareKit.renderIcons();
    }

    reset() {
      this.currentStep = 0;
      document.getElementById('startDemo').disabled = false;
      document.getElementById('nextStep').disabled = true;

      document.querySelectorAll('.layer').forEach(layer => {
        layer.classList.remove('active', 'completed');
        const dataElement = layer.querySelector('.layer-data');
        if (dataElement) {
          dataElement.innerHTML = '';
        }
      });

      document.getElementById('physicalLayer').classList.add('is-hidden');
      document.getElementById('transmissionArrow').classList.add('is-hidden');
      document.getElementById('packetInfo').classList.add('is-hidden');
      document.getElementById('networkStatus').textContent = '网络传输中...';

      this.layerData = {
        app: '',
        transport: '',
        network: '',
        datalink: ''
      };

      document.getElementById('currentStep').textContent = '准备开始';
      this.updateStatus('准备开始演示 - 请配置发送数据并点击"开始传输演示"');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    new TCPIPDemo();
  });
})();
