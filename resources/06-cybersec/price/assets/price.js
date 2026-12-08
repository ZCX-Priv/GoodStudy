/* 业务逻辑篡改仿真：判定逻辑与原始课件逐字一致，
   只把内联样式改成 class 切换、把日志行类名映射到 cw-term 的状态修饰类 */
(function () {
  'use strict';

  /* 客户端购物车逻辑 */
  let cart = [];
  let total = 0;

  /* 原 .log-warn / .log-error 映射到终端行状态类 */
  const LOG_TONE = {
    'log-warn': 'cw-term__line--warn',
    'log-error': 'cw-term__line--danger'
  };

  window.addToCart = function (name, price) {
    cart.push({ name: name, price: price });
    total += price;
    updateCartUI();
  };

  function updateCartUI() {
    document.getElementById('cartCount').innerText = `(${cart.length})`;
    const list = document.getElementById('cartList');
    list.innerHTML = '';
    cart.forEach(item => {
      const li = document.createElement('li');
      li.innerText = `${item.name} - ¥${item.price.toFixed(2)}`;
      list.appendChild(li);
    });
    document.getElementById('totalPrice').innerText = total.toFixed(2);
  }

  /* 监听拦截器开关 */
  document.getElementById('proxySwitch').addEventListener('change', function () {
    const area = document.getElementById('interceptArea');
    if (this.checked) {
      area.classList.remove('is-off');
    } else {
      area.classList.add('is-off');
      document.getElementById('interceptData').value = '';
    }
  });

  /* 结账发起逻辑 (客户端组装数据) */
  window.initiatePayment = function () {
    if (cart.length === 0) return alert('购物车为空！');

    // 客户端组装支付请求包
    const orderPayload = {
      room_no: "8012",
      user_name: "张三",
      order_time: new Date().toISOString(),
      items: cart,
      // 【漏洞核心】总价由前端计算并发送给后端，而不是后端自己算！
      total_amount: parseFloat(total.toFixed(2))
    };

    const jsonString = JSON.stringify(orderPayload, null, 4);
    const isProxyOn = document.getElementById('proxySwitch').checked;

    if (isProxyOn) {
      // 请求被拦截，展示在中间面板
      document.getElementById('interceptData').value = jsonString;
      logToServer(`[防火墙] 检测到请求被挂起...`, 'log-warn');
    } else {
      // 直发服务器
      processOnServer(jsonString);
    }
  };

  /* 拦截器放行逻辑 */
  window.forwardToServer = function () {
    const tamperedData = document.getElementById('interceptData').value;
    if (!tamperedData) return;
    document.getElementById('interceptData').value = ''; // 清空
    processOnServer(tamperedData); // 发送篡改后的数据给服务器
  };

  /* 服务器后端处理逻辑 (存在过度信任客户端的漏洞) */
  function processOnServer(jsonPayload) {
    logToServer(`[收到请求] 正在解析 JSON 数据包...`);
    setTimeout(() => {
      try {
        const data = JSON.parse(jsonPayload);

        // 缺陷逻辑：服务器没有二次校验 items 中商品单价的总和
        // 直接信任了请求包里传来的 total_amount 字段
        const payAmount = data.total_amount;

        logToServer(`[订单解析] 客户：${data.user_name} (房号:${data.room_no})`);
        logToServer(`[订单解析] 购买商品数量：${data.items.length} 件`);
        logToServer(`[业务逻辑] 提取请求中请求支付金额: ¥${payAmount}`, 'log-warn');

        // 模拟扣款
        if (payAmount < 0) {
          logToServer(`[风控警报] 支付金额异常 (不能为负数)，拦截交易！`, 'log-error');
        } else if (payAmount === 0) {
          logToServer(`[支付接口] 扣款 ¥0.00。生成零元购订单！`, 'log-error');
          logToServer(`[出餐指令] 支付成功！已通知厨房制作并配送！<br>-----------------------------------`);
          alert("支付 0 元成功！");
        } else {
          logToServer(`[支付接口] 调用微信/支付宝 API 扣款 ¥${payAmount}...`);
          logToServer(`[出餐指令] 支付成功！已通知厨房制作并配送！<br>-----------------------------------`);
          alert(`支付 ¥${payAmount} 成功！`);
        }

        // 清空客户端购物车
        cart = [];
        total = 0;
        updateCartUI();

      } catch (e) {
        logToServer(`[异常] JSON 解析失败: 数据格式错误！`, 'log-error');
      }
    }, 800);
  }

  /* 服务器日志打印辅助函数：只追加，不整体重绘 */
  function logToServer(msg, className = '') {
    const logBox = document.getElementById('serverLog');
    const time = new Date().toLocaleTimeString();
    const logLine = document.createElement('div');
    logLine.classList.add('cw-term__line');
    var tone = LOG_TONE[className];
    if (tone) logLine.classList.add(tone);
    logLine.innerHTML = `<span class="log-time">[${time}]</span> ${msg}`;
    logBox.appendChild(logLine);
    logBox.scrollTop = logBox.scrollHeight;
  }
})();
