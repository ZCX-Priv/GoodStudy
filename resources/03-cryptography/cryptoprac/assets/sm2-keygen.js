/*
 * SM2 密钥对生成小工具（实训指导页 3.5.2 步挂载）。
 *
 * 背景：CyberChef（含 v11.5.0 到最新版）没有 SM2 密钥对生成操作，
 * 只有 SM2 Encrypt / SM2 Decrypt。为让学生在离线实训中拥有自己的
 * 密钥对，这里用纯 JS（BigInt）实现 sm2p256v1 椭圆曲线点乘：
 *   私钥 d = 随机整数 ∈ [1, n-1]
 *   公钥 (x, y) = d·G
 * 算法与 tools/gen_sm2_keypair.py（教师批量生成用）一致，曲线常量
 * 为 GB/T 32918 公开标准值；生成后内置曲线方程自检。
 *
 * 持久化：localStorage["cyberchef-lab-sm2-keypair"]，断点续作不丢。
 * 剪贴板：复用 steps.js 在 document 上的 .copy-btn 事件委托。
 * 本文件不含任何用户输入插值；按钮值均为本工具生成的十六进制常量。
 * 展示样式见 assets/cryptoprac.css（.sk-* / .copy-btn），本文件不写内联样式。
 */
(function () {
  "use strict";

  if (window.SM2Keygen) {
    return;
  }

  /*
   * Chrome 60 兼容（2026-12）：BigInt 是 Chrome 67 才有的，且**无法 polyfill**。
   *   · 大整数字面量 `0x…n` / `0n` 在 Chrome 60 是解析期 SyntaxError —— 整个文件会作废。
   *     全部改写成 BigInt("0x…") / BigInt(0) 调用：语义完全等价，现代浏览器行为零变化。
   *   · 曲线常量原本在 IIFE 顶层求值，Chrome 60 执行到这里就 BigInt is not defined。
   *     改为惰性初始化（initCurve），首次真正要用时才求值。
   *   · 入口 mount() 先做能力检测：不支持就只显示一行提示，不注册按钮、不抛异常。
   */
  var BIGINT_SUPPORTED = typeof BigInt === "function";

  // GB/T 32918 sm2p256v1 标准曲线参数（与 gen_sm2_keypair.py 逐字一致）。惰性初始化，见 initCurve。
  var P, A, B, N, GX, GY;
  var curveReady = false;
  function initCurve() {
    if (curveReady) return;
    P = BigInt("0xFFFFFFFEFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF00000000FFFFFFFFFFFFFFFF");
    A = BigInt("0xFFFFFFFEFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF00000000FFFFFFFFFFFFFFFC");
    B = BigInt("0x28E9FA9E9D9F5E344D5A9E4BCF6509A7F39789F515AB8F92DDBCBD414D940E93");
    N = BigInt("0xFFFFFFFEFFFFFFFFFFFFFFFFFFFFFFFF7203DF6B21C6052B53BBF40939D54123");
    GX = BigInt("0x32C4AE2C1F1981195F9904466A39C9948FE30BBFF2660BE1715A4589334C74C7");
    GY = BigInt("0xBC3736A2F4F6779C59BDCEE36B692153D0A9877CC62A474002DF32E52139F0A0");
    curveReady = true;
  }

  var STORAGE_KEY = "cyberchef-lab-sm2-keypair";

  function pad64(value) {
    var hex = value.toString(16);
    while (hex.length < 64) {
      hex = "0" + hex;
    }
    return hex;
  }

  // 扩展欧几里得求模逆（BigInt 的 ** 不支持负指数）。
  function modInverse(value, modulus) {
    var ZERO = BigInt(0), ONE = BigInt(1);
    var t = ZERO, newT = ONE;
    var r = modulus, newR = value % modulus;
    while (newR !== ZERO) {
      var quotient = r / newR;
      var tmp = t - quotient * newT;
      t = newT;
      newT = tmp;
      tmp = r - quotient * newR;
      r = newR;
      newR = tmp;
    }
    if (r !== ONE) {
      throw new Error("模逆不存在");
    }
    return ((t % modulus) + modulus) % modulus;
  }

  // 仿射坐标点加（含倍点）；斜率无穷大时返回 null 表示无穷远点。
  function pointAdd(p1, p2) {
    if (p1 === null) return p2;
    if (p2 === null) return p1;
    if (p1[0] === p2[0] && (p1[1] + p2[1]) % P === BigInt(0)) return null;
    var slope;
    if (p1[0] === p2[0] && p1[1] === p2[1]) {
      slope = (BigInt(3) * p1[0] * p1[0] + A) * modInverse(BigInt(2) * p1[1], P) % P;
    } else {
      slope = (p2[1] - p1[1]) * modInverse((p2[0] - p1[0] + P) % P, P) % P;
    }
    var x = (slope * slope - p1[0] - p2[0]) % P;
    var y = (slope * (p1[0] - x) - p1[1]) % P;
    return [((x % P) + P) % P, ((y % P) + P) % P];
  }

  // 标量乘（double-and-add，从高位到低位）。
  function scalarMultiply(scalar, point) {
    var result = null;
    var addend = point;
    var ZERO = BigInt(0), ONE = BigInt(1);
    while (scalar > ZERO) {
      if (scalar & ONE) {
        result = pointAdd(result, addend);
      }
      addend = pointAdd(addend, addend);
      scalar >>= ONE;
    }
    return result;
  }

  function onCurve(point) {
    var x = point[0], y = point[1];
    return (y * y - (x * x * x + A * x + B)) % P === BigInt(0);
  }

  function randomScalar() {
    var bytes = new Uint8Array(32);
    var d;
    do {
      if (window.crypto && crypto.getRandomValues) {
        crypto.getRandomValues(bytes);
      } else {
        // 极老环境兜底：Math.random 拼字节（现代浏览器不会走到这里）。
        for (var i = 0; i < 32; i++) {
          bytes[i] = Math.floor(Math.random() * 256);
        }
      }
      d = BigInt(0);
      for (var j = 0; j < 32; j++) {
        d = (d << BigInt(8)) | BigInt(bytes[j]);
      }
    } while (d === BigInt(0) || d >= N);
    return d;
  }

  // 生成一对密钥并做曲线方程自检；自检失败自动重抽（数学上不应发生）。
  function generate() {
    if (!BIGINT_SUPPORTED) {
      throw new Error("此实验需 Chrome 67 及以上版本（当前浏览器不支持 BigInt）");
    }
    initCurve();
    for (var attempt = 0; attempt < 8; attempt++) {
      var d = randomScalar();
      var q = scalarMultiply(d, [GX, GY]);
      if (q === null || !onCurve(q)) {
        continue;
      }
      var pair = { d: pad64(d), x: pad64(q[0]), y: pad64(q[1]) };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pair));
      } catch (error) {
        // 存储不可用时仍返回密钥对（学生可手动抄写）。
      }
      return pair;
    }
    throw new Error("SM2 密钥生成自检连续失败（异常环境）");
  }

  function read() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var pair = JSON.parse(raw);
      if (pair && /^[0-9a-f]{64}$/.test(pair.d || "") &&
          /^[0-9a-f]{64}$/.test(pair.x || "") &&
          /^[0-9a-f]{64}$/.test(pair.y || "")) {
        return pair;
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  // UI：在 mount 节点里渲染生成按钮 + 三行密钥（复制按钮走 .copy-btn 委托）。
  // onGenerated 回调在每次成功生成后触发（指导页用它把 3.5.2 标为已完成）。
  function mount(el, onGenerated) {
    if (!el) return;
    if (!BIGINT_SUPPORTED) {
      el.innerHTML = '<p class="sk-hint">此实验需 Chrome 67 及以上版本（当前浏览器不支持 BigInt），' +
        '无法在页面内生成 SM2 密钥对；本页其余内容不受影响。</p>';
      return;
    }
    var stored = read();
    var html = "";
    html += '<div class="sk-bar">';
    html += '<button type="button" id="sm2-keygen-generate" class="cw-btn cw-btn--primary">' +
      (stored ? "重新生成密钥对" : "生成我的 SM2 密钥对") + "</button>";
    html += '<span id="sm2-keygen-status" class="sk-status">' +
      (stored ? "已恢复上次生成的密钥对（本机保存）" : "尚未生成——点击按钮，密钥只保存在你自己的电脑上") +
      "</span></div>";
    // 行容器始终渲染：首次生成时也要有 #sm2-keygen-rows 可写。
    html += stored ? keyRows(stored)
      : '<div id="sm2-keygen-rows"><p class="sk-placeholder">（生成后在这里显示公钥 X / 公钥 Y / 私钥 d）</p></div>';
    html += '<p class="sk-hint">' +
      "请把三个值复制或抄写到记事本妥善保存：3.5 加密要用公钥 X/Y，3.6 解密要用私钥 d。" +
      "重新生成会使旧密钥作废，若已填入后续步骤需要重新填写。</p>";
    el.innerHTML = html;

    el.querySelector("#sm2-keygen-generate").addEventListener("click", function () {
      var pair;
      try {
        pair = generate();
      } catch (error) {
        setStatus("生成失败：" + (error && error.message ? error.message : "未知错误"));
        return;
      }
      el.querySelector("#sm2-keygen-rows").innerHTML = keyRows(pair);
      setStatus("已生成并保存到本机（localStorage）");
      this.textContent = "重新生成密钥对";
      if (typeof onGenerated === "function") {
        onGenerated(pair);
      }
    });

    function keyRows(pair) {
      var rows = '<div id="sm2-keygen-rows">';
      rows += '<div class="sk-keyrow">公钥 X：<code>' + pair.x + "</code>" +
        ' <button type="button" class="copy-btn" data-copy="' + pair.x + '">复制</button></div>';
      rows += '<div class="sk-keyrow">公钥 Y：<code>' + pair.y + "</code>" +
        ' <button type="button" class="copy-btn" data-copy="' + pair.y + '">复制</button></div>';
      rows += '<div class="sk-keyrow">私钥 d：<code>' + pair.d + "</code>" +
        ' <button type="button" class="copy-btn" data-copy="' + pair.d + '">复制</button></div>';
      rows += "</div>";
      return rows;
    }

    function setStatus(text) {
      var status = el.querySelector("#sm2-keygen-status");
      if (status) status.textContent = text;
    }
  }

  window.SM2Keygen = {
    generate: generate,
    read: read,
    mount: mount,
    storageKey: STORAGE_KEY
  };
})();
