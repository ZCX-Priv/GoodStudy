/* APT 攻击链仿真
   四阶段脚本、setBadge 函数体、4000ms 锁按钮、location.reload() 与原始课件一致；
   仅把整体重绘的 innerHTML 追加改成节点追加、把内联色值换成类。 */
(function () {
  'use strict';

  let currentStage = 0;

  // UI 辅助函数
  function updateTime(text) { document.getElementById('timeDisplay').innerText = text; }

  function addAttackerLog(text, isCommand = false) {
    const terminal = document.getElementById('attackerTerminal');
    const row = document.createElement('div');
    row.className = 'cw-term__line ' + (isCommand ? 'apt-cmd' : 'apt-out');
    if (isCommand) {
      const prompt = document.createElement('span');
      prompt.className = 'cw-term__prompt';
      prompt.textContent = 'root@c2:~#';
      row.appendChild(prompt);
    }
    const body = document.createElement('span');
    body.innerHTML = text;
    row.appendChild(body);
    terminal.appendChild(row);
    terminal.scrollTop = terminal.scrollHeight;
  }

  function addDefenderLog(text, isAlert = false) {
    const logs = document.getElementById('netLogs');
    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0];
    const row = document.createElement('div');
    row.className = 'cw-term__line ' + (isAlert ? 'cw-term__line--danger' : 'cw-term__line--dim');
    row.textContent = `[${timeStr}] ${text}`;
    logs.appendChild(row);
    logs.scrollTop = logs.scrollHeight;
  }

  function setBadge(id, text, colorCode) {
    const badge = document.getElementById(id);
    badge.innerText = text;
    badge.style.backgroundColor = colorCode;
  }

  // 攻击链脚本定义
  const attackStages = [
    // Stage 1: 侦察与武器化 (社会工程学入口)
    function () {
      updateTime("时间线: Day 1 - 侦察与投递 (Recon & Delivery)");
      addAttackerLog("执行社工收集：发现酒店 HR 部门邮箱...", true);
      setTimeout(() => {
        addAttackerLog("伪造带毒简历文件：'海外高管应聘简历_免税.pdf.exe'");
        addAttackerLog("通过邮件发送至 hr@oasis-hotel.com");
      }, 1000);

      // 防守方视角：一切正常，邮件网关被绕过
      setTimeout(() => {
        addDefenderLog("MAIL_GW: 收到外部附件邮件，发件人评分正常。");
        addDefenderLog("MAIL_GW: 静态签名扫描通过，放行至 HR 部门。");
      }, 1500);
    },

    // Stage 2: 漏洞利用与控制建立 (C2)
    function () {
      updateTime("时间线: Day 3 - 潜伏与控制 (Exploitation & C2)");
      addAttackerLog("监听 443 端口等待反弹 Shell...", true);
      setTimeout(() => {
        addAttackerLog("HR 员工双击了附件！执行免杀加载器 (Loader)...");
        addAttackerLog("[-] 正在绕过 Windows Defender...");
      }, 1000);
      setTimeout(() => {
        addAttackerLog("<span class='pulse apt-alert'>[+] 成功接管主机！SESSION 1 OPENED (IP: 10.0.5.22 - HR_PC)</span>");
      }, 2500);

      // 防守方视角：由于免杀，EDR 未报警，仅有微弱的异常心跳流量
      setTimeout(() => {
        addDefenderLog("HR_PC (10.0.5.22): 员工正常办公，打开 PDF 文件。");
        addDefenderLog("FW_LOG: 10.0.5.22 发起出站 HTTPS 请求，访问未知云服务商 IP。");
        setBadge('edrStatus', "未发现威胁 (存在免杀盲区)", "var(--defender-warn)");
      }, 2000);
    },

    // Stage 3: 横向移动 (Lateral Movement)
    function () {
      updateTime("时间线: Day 14 - 横向移动 (Lateral Movement)");
      addAttackerLog("use post/windows/gather/credentials/mimikatz", true);
      setTimeout(() => {
        addAttackerLog("[*] 抓取本地密码哈希完成。获取到 IT 管理员凭据！");
        addAttackerLog("内网扫描：寻找核心资产 (10.0.1.0/24)...", true);
      }, 1000);
      setTimeout(() => {
        addAttackerLog("[+] 发现数据库服务器: 10.0.1.100 (Oracle DB)");
        addAttackerLog("使用窃取的 IT 凭据通过 WMI 横向登陆数据库服务器...");
      }, 2500);

      // 防守方视角：内网流量无明显异常，凭据被合法滥用
      setTimeout(() => {
        addDefenderLog("AD_SERVER: IT_Admin 账号在 HR_PC 上请求票据 (正常行为?)");
        setBadge('fwStatus', "内部流量激增", "var(--defender-warn)");
        addDefenderLog("FW_LOG: HR_PC (10.0.5.22) 与 DB_SERVER (10.0.1.100) 建立 SMB 连接。");
      }, 2000);
    },

    // Stage 4: 达成目标与数据外发 (Actions on Objectives & Exfiltration)
    function () {
      updateTime("时间线: Day 45 - 数据窃取 (Exfiltration) - 致命打击");
      addAttackerLog("连接数据库，打包 VIP 客户表...", true);
      setTimeout(() => {
        addAttackerLog("[*] 成功压缩并加密 500 万条入住记录 (vip_data.rar)");
        addAttackerLog("建立 DNS 隐蔽隧道，开始外发数据...", true);
        addAttackerLog("<span class='pulse'>[=============>      ] 75% Exfiltrating...</span>");
      }, 1000);

      // 防守方视角：终于发现异常，但为时已晚
      setTimeout(() => {
        setBadge('dbStatus', "数据正在泄漏！", "var(--defender-alert)");
        setBadge('fwStatus', "严重告警", "var(--defender-alert)");
        addDefenderLog("IDS_ALERT: 检测到异常的连续巨型 DNS TXT 查询！", true);
        addDefenderLog("DB_MONITOR: VIP 数据库发生全表扫描导出操作！", true);
      }, 1500);

      setTimeout(() => {
        addAttackerLog("<span class='apt-ok'>[+] 数据外发完成。清除日志，进入静默休眠状态。</span>");
        addDefenderLog("致命事件：酒店 VIP 数据已被拖库至暗网！", true);
        document.getElementById('nextBtn').style.display = 'none';
        document.getElementById('resetBtn').style.display = 'inline-block';
      }, 3500);
    }
  ];

  function executeNextStage() {
    const btn = document.getElementById('nextBtn');
    btn.disabled = true;

    attackStages[currentStage]();

    currentStage++;
    if (currentStage < attackStages.length) {
      setTimeout(() => { btn.disabled = false; }, 4000); // 锁死按钮几秒，防止点太快破坏演示节奏
    }
  }

  // 内联 onclick 需要全局入口
  window.executeNextStage = executeNextStage;
})();
