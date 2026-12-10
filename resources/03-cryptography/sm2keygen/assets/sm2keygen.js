
(function () {
  "use strict";

  var STORAGE_KEY = "sm2-keygen-standalone";

  /*
   * Chrome 60 兼容（2026-12）：BigInt 是 Chrome 67 才有的，且无法 polyfill。
   * 大整数字面量 `0x…n` / `0n` 在 Chrome 60 是解析期 SyntaxError，整个文件会作废；
   * 全部改成 BigInt("0x…") / BigInt(0) 调用，语义完全等价、现代浏览器行为零变化。
   * 曲线常量改为惰性求值，入口处做能力检测。
   */
  var BIGINT_SUPPORTED = typeof BigInt === "function";

  // ---- 曲线常量（GB/T 32918 sm2p256v1 标准值），惰性初始化见 initCurve ----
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

  function pad64(value) {
    var hex = value.toString(16);
    while (hex.length < 64) {
      hex = "0" + hex;
    }
    return hex;
  }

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
        // 存储不可用时仍返回密钥对（可手动抄写）。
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

  // 复制：优先 navigator.clipboard（http/localhost 安全上下文），
  // file:// 直开等非安全上下文降级为 execCommand。
  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        done(true);
      }, function () {
        done(copyViaExecCommand(text));
      });
      return;
    }
    done(copyViaExecCommand(text));
  }

  function copyViaExecCommand(text) {
    var helper = document.createElement("textarea");
    helper.value = text;
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (error) {
      ok = false;
    }
    document.body.removeChild(helper);
    return ok;
  }

  function keyRowHtml(label, value) {
    return '<div class="sk-keyrow"><span class="label">' + label + '：</span>' +
      '<code>' + value + '</code> <button type="button" class="copy-btn" data-copy="' +
      value + '">复制</button></div>';
  }

  function setStatus(text) {
    document.getElementById("status").textContent = text;
  }

  function renderRows(pair) {
    document.getElementById("rows").innerHTML =
      keyRowHtml("公钥 X", pair.x) + keyRowHtml("公钥 Y", pair.y) +
      keyRowHtml("私钥 d", pair.d);
  }

  /* Chrome 60 上只禁用生成按钮并给出提示：已存的密钥对是纯字符串，不需要 BigInt，恢复逻辑照常。 */
  if (!BIGINT_SUPPORTED) {
    var generateButton = document.getElementById("generate");
    if (generateButton) generateButton.disabled = true;
    setStatus("此实验需 Chrome 67 及以上版本（当前浏览器不支持 BigInt），无法生成 SM2 密钥对。");
  }

  document.getElementById("generate").addEventListener("click", function () {
    var pair;
    try {
      pair = generate();
    } catch (error) {
      setStatus("生成失败：" + (error && error.message ? error.message : "未知错误"));
      return;
    }
    renderRows(pair);
    setStatus("已生成并保存到本机（localStorage）");
    this.textContent = "重新生成密钥对";
  });

  // 复制按钮事件委托（data-copy 属性只含本页生成的十六进制常量）。
  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || !target.classList || !target.classList.contains("copy-btn")) {
      return;
    }
    var value = target.getAttribute("data-copy") || "";
    copyText(value, function (ok) {
      var original = target.textContent;
      target.textContent = ok ? "已复制" : "复制失败，请手动选中复制";
      setTimeout(function () {
        target.textContent = original;
      }, 1500);
    });
  });

  // 打开页面时恢复上次生成的密钥对。
  var stored = read();
  if (stored) {
    renderRows(stored);
    setStatus("已恢复上次生成的密钥对（本机保存）");
    document.getElementById("generate").textContent = "重新生成密钥对";
  }
})();
