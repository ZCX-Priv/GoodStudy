/*
 * steps.js — 实训步骤全量内容（第 0 章 + 3.1 ~ 3.6，共 7 个章节）
 *
 * 每个步骤字段（engine.js / chef-bridge.js 消费）：
 *   id / chapter / title  步骤标识、章节分组、导航标题
 *   guideHtml             指导区富文本（可信的静态内容；不含截图指代）
 *   recipe                RecipeConfigArray 或 null；非空时切步下发 load-recipe
 *   tour                  TourSpec[] 或 null（亮洞指令）
 *   check                 CheckSpec 或 null（chef-bridge 完成检测）
 *   manual                true 时由指导页的“我已完成”勾选框完成本步
 *   selftest              true 表示 ?selftest=1 的交互路径会用该步驱动
 */
(function () {
  "use strict";

  // =====================================================================
  // Task 8 已实测常量（sm4-truth 场景 --realtime 实证）
  // ---------------------------------------------------------------------
  // EXPECTED_SM4_CIPHERTEXT 已在 CyberChef v11.5.0 上实测复核（harness
  // 场景 sm4-truth：SM4 Encrypt, Key/IV Hex, CBC, Raw 入 Hex 出, 输入
  // ynpc），实测值与旧版指导书 v9.46.0 给出的参考值完全一致。3.1.5 的
  // check 据此从 output-ok 收紧为 output-text（value 用本常量，归一化
  // 空白后精确比对）。3.2.6 的 input-text 也引用本常量。
  // =====================================================================
  var EXPECTED_SM4_CIPHERTEXT = "45 79 30 a2 18 27 7c e9 ea 90 f1 39 34 45 22 db";

  // 原指导书给出的 SM4 示例参数。
  var SM4_KEY = "11112222333344445555666677778888";
  var SM4_IV = "12345678123456781234567812345678";
  var SM4_PLAINTEXT = "ynpc";

  // RSA 公/私钥由学生在实验现场生成，值无法预知；只校验“非默认占位 + 长度”。
  var RSA_KEY_MIN_LENGTH = 100;

  // Task 6 跨验通过的 SM2 示例密钥对（逐字来自 task-6-report.md）。
  var SM2_PRIVATE_KEY_D =
    "3945208f7b2144b13f36e38ac6d39f95889393692860b51a42fb81ef4df7c5b8";
  var SM2_PUBLIC_KEY_X =
    "09f9df311e5421a150dd7d161e4bc5c672179fad1833fc076bb08ff356f35020";
  var SM2_PUBLIC_KEY_Y =
    "ccea490ce26775a52dc6ea718cc1aa600aed05fbf35e084a6632f6072da9ad13";

  // 小号“复制”按钮：值只作为 data-copy 属性文本，按钮文字固定为“复制”。
  // 具体值均来自本文件的静态常量（十六进制字符串），不含用户输入。
  // 样式见 assets/cryptoprac.css 的 .copy-btn，点击走事件委托 + navigator.clipboard。
  function copyButton(value) {
    var text = String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return ' <button type="button" class="copy-btn" data-copy="' + text + '">复制</button>';
  }

  // 事件委托：指导区内任意 .copy-btn 点击后把 data-copy 写入剪贴板。
  // steps.js 先于引擎渲染执行，委托在 document 上与渲染时机解耦。
  // 复制实现：优先 navigator.clipboard（仅安全上下文可用，如 启动实训.bat
  // 打开的本机地址）；以普通域名部署时不是安全上下文，
  // 降级为 execCommand（Chrome 均支持）。
  function legacyCopy(text) {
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

  function copyValue(value, button) {
    var done = function (ok) {
      button.textContent = ok ? "已复制" : "复制失败，请手动选中复制";
      setTimeout(function () { button.textContent = "复制"; }, 1500);
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(value).then(function () { done(true); },
        function () { done(legacyCopy(value)); });
      return;
    }
    done(legacyCopy(value));
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || typeof target.closest !== "function") {
      return;
    }
    var button = target.closest(".copy-btn");
    if (!button) {
      return;
    }
    copyValue(button.getAttribute("data-copy") || "", button);
  });

  window.GUIDE_STEPS = [
    // ================= 第 0 章：认识 CyberChef（7 步） =================
    {
      id: "0.1",
      chapter: "第 0 章 · 认识 CyberChef",
      title: "找到操作搜索框",
      guideHtml:
        "<p>CyberChef 界面分成几个固定区域：左边是操作列表，中间是 Recipe 菜谱区，右下方是 Input 输入区和 Output 输出区。</p>" +
        "<p>右上角的搜索框用来按名字查找操作，输入算法名称就会筛出相关模块。请先点击搜索框，确认它的位置。</p>",
      recipe: null,
      tour: [
        {
          selector: "#search",
          text: "这是操作搜索框：输入算法名称即可筛选操作。",
          placement: "bottom"
        }
      ],
      check: { type: "click", selector: "#search" },
      manual: false,
      selftest: true
    },
    {
      id: "0.2",
      chapter: "第 0 章 · 认识 CyberChef",
      title: "双击把 SM4 Encrypt 加入菜谱",
      guideHtml:
        "<p>在搜索框里输入 <code>SM4 Encrypt</code>，下方结果列表会出现同名的操作。</p>" +
        "<p>把鼠标移到结果上双击，这个操作就会出现在中间的 Recipe 菜谱区。模块显示绿色表示参数配置正确；如果变成红色，说明还有参数需要检查。</p>",
      recipe: null,
      tour: [
        {
          selector: "#search",
          text: "在搜索框输入 SM4 Encrypt，然后双击结果条目。",
          placement: "bottom"
        }
      ],
      check: { type: "recipe-has-op", op: "SM4 Encrypt" },
      manual: false,
      selftest: true
    },
    {
      id: "0.3",
      chapter: "第 0 章 · 认识 CyberChef",
      title: "认识 Recipe 菜谱区",
      guideHtml:
        "<p>Recipe 菜谱区位于界面中间，用来按顺序摆放要执行的操作，每个矩形卡片就是一个模块。</p>" +
        "<p>上一步加入的 SM4 Encrypt 应该已经出现在这里。请点击这片菜谱区域，确认它的位置。</p>",
      recipe: null,
      tour: [
        {
          selector: "#rec-list",
          text: "Recipe 菜谱区：操作会按从上到下的顺序执行。",
          placement: "right"
        }
      ],
      check: { type: "click", selector: "#rec-list" },
      manual: false
    },
    {
      id: "0.4",
      chapter: "第 0 章 · 认识 CyberChef",
      title: "认识 Input 输入区",
      guideHtml:
        "<p>Input 输入区在右下方的上半部分，是放置待处理数据的地方。加密时把明文放在这里，解密时把密文放在这里。</p>" +
        "<p>请点击 Input 文本区域，感受一下可以直接输入或粘贴内容。</p>",
      recipe: null,
      tour: [
        {
          selector: "#input-text",
          text: "Input 输入区：在这里输入或粘贴待处理的数据。",
          placement: "left"
        }
      ],
      check: { type: "click", selector: "#input-text" },
      manual: false
    },
    {
      id: "0.5",
      chapter: "第 0 章 · 认识 CyberChef",
      title: "认识 Output 输出区",
      guideHtml:
        "<p>Output 输出区在右下方，显示配方处理后的结果。只要 Input 有内容、Recipe 有可执行的操作，结果通常会自动出现在这里。</p>" +
        "<p>请点击 Output 文本区域，确认它的位置；后面的实验会经常回来查看结果。</p>",
      recipe: null,
      tour: [
        {
          selector: "#output-text",
          text: "Output 输出区：配方处理后的结果显示在这里。",
          placement: "left"
        }
      ],
      check: { type: "click", selector: "#output-text" },
      manual: false
    },
    {
      id: "0.6",
      chapter: "第 0 章 · 认识 CyberChef",
      title: "认识 Auto Bake 自动烘焙",
      guideHtml:
        "<p>Auto Bake 是自动烘焙开关：打开时，你修改输入或参数后 CyberChef 会自动重新计算。</p>" +
        "<p>你可以先点击它一次看到取消勾选的效果，但如果 Auto Bake 处于关闭状态，请点击它重新开启。保持它处于开启状态，后面的步骤才能自动出结果；本步检测的是开关最终处于勾选状态。</p>",
      recipe: null,
      tour: [
        {
          selector: "#auto-bake-label",
          text: "Auto Bake 复选框：如果它处于关闭状态，请点击它重新开启并保持勾选。",
          placement: "top"
        }
      ],
      check: { type: "auto-bake-on" },
      manual: false
    },
    {
      id: "0.7",
      chapter: "第 0 章 · 认识 CyberChef",
      title: "清空 Recipe 菜谱",
      guideHtml:
        "<p>Recipe 区右上角有一个垃圾桶图标按钮，点击它可以把菜谱里的操作全部清掉。</p>" +
        "<p>每开始一个新的实验，建议先清空菜谱，避免上一步的模块影响结果。请点击垃圾桶，让 Recipe 变成空白。</p>",
      recipe: null,
      tour: [
        {
          selector: "#clr-recipe",
          text: "垃圾桶按钮：一键清空 Recipe 中的全部操作。",
          placement: "left"
        }
      ],
      check: { type: "recipe-empty" },
      manual: false
    },

    // ================= 3.1 对称加密体制加密（SM4，5 步） =================
    {
      id: "3.1.1",
      chapter: "3.1 对称加密体制加密（SM4）",
      title: "添加 SM4 Encrypt 模块",
      guideHtml:
        "<p>现在开始第一个实验：扮演消息发送方，用国密 SM4 算法把明文加密成密文。</p>" +
        "<p>在搜索框输入 <code>SM4 Encrypt</code> 并双击加入 Recipe；如果菜谱里还留着别的操作，先点垃圾桶清空。</p>",
      recipe: null,
      tour: [
        {
          selector: "#search",
          text: "搜索 SM4 Encrypt，双击结果把它加入菜谱。",
          placement: "bottom"
        }
      ],
      check: { type: "recipe-has-op", op: "SM4 Encrypt" },
      manual: false
    },
    {
      id: "3.1.2",
      chapter: "3.1 对称加密体制加密（SM4）",
      title: "填写加密密钥 Key",
      guideHtml:
        "<p>SM4 是对称加密，加密和解密使用同一把 128 位密钥。</p>" +
        "<p>在 Recipe 区的 SM4 Encrypt 模块里，把 <code>Key</code> 填成 <code>" +
        SM4_KEY + "</code>" + copyButton(SM4_KEY) +
        "，右侧类型选 Hex；长度必须正好 32 个十六进制字符，也就是 16 字节。</p>",
      recipe: null,
      tour: [
        {
          selector: '#rec-list li.operation .arg[arg-name="Key"]',
          text: "这里是 Key 输入框：填入 32 位十六进制示例密钥，类型选 Hex。",
          placement: "bottom"
        }
      ],
      check: {
        type: "recipe-arg",
        op: "SM4 Encrypt",
        argName: "Key",
        value: SM4_KEY
      },
      manual: false
    },
    {
      id: "3.1.3",
      chapter: "3.1 对称加密体制加密（SM4）",
      title: "填写初始向量 IV",
      guideHtml:
        "<p>IV 是初始向量，同样要求 16 字节，也就是 32 个十六进制字符。</p>" +
        "<p>把 <code>IV</code> 填成 <code>" + SM4_IV + "</code>" + copyButton(SM4_IV) +
        "，类型也选 Hex。IV 不需要保密，但加密和解密必须使用同一个 IV。</p>",
      recipe: null,
      tour: [
        {
          selector: '#rec-list li.operation .arg[arg-name="IV"]',
          text: "IV 输入框：同样填 32 位十六进制数，类型选 Hex。",
          placement: "bottom"
        }
      ],
      check: {
        type: "recipe-arg",
        op: "SM4 Encrypt",
        argName: "IV",
        value: SM4_IV
      },
      manual: false
    },
    {
      id: "3.1.4",
      chapter: "3.1 对称加密体制加密（SM4）",
      title: "在 Input 输入明文",
      guideHtml:
        "<p>在 Input 输入区输入明文 <code>ynpc</code> 这四个字符。</p>" +
        "<p>Auto Bake 保持开启时，CyberChef 会自动计算，不需要手动点运行；输入完成后 Output 区就会给出加密结果。</p>",
      recipe: null,
      tour: [
        {
          selector: "#input-text",
          text: "在 Input 输入区输入明文 ynpc。",
          placement: "left"
        }
      ],
      check: { type: "input-text", value: SM4_PLAINTEXT },
      manual: false
    },
    {
      id: "3.1.5",
      chapter: "3.1 对称加密体制加密（SM4）",
      title: "观察加密结果",
      guideHtml:
        "<p>看一下 Output 输出区：Mode 默认是 CBC，Output 格式默认是 Hex，所以结果是一串十六进制数。</p>" +
        "<p>按示例参数得到的参考密文是 <code>" + EXPECTED_SM4_CIPHERTEXT + "</code>" +
        copyButton(EXPECTED_SM4_CIPHERTEXT) +
        "（已在当前版本实测复核）。本步要求 Output 与参考密文完全一致；如果不一致，请回到 3.1.2 / 3.1.3 检查 Key 和 IV 是否抄错。</p>",
      recipe: null,
      tour: [
        {
          selector: "#output-text",
          text: "Output 输出区：Hex 格式的加密结果会显示在这里，应与参考密文一致。",
          placement: "left"
        }
      ],
      check: { type: "output-text", value: EXPECTED_SM4_CIPHERTEXT },
      manual: false
    },

    // ================= 3.2 对称加密体制解密（SM4，7 步） =================
    {
      id: "3.2.1",
      chapter: "3.2 对称加密体制解密（SM4）",
      title: "清空 Recipe",
      guideHtml:
        "<p>接下来扮演接收方，用同一把 Key 和 IV 把密文还原成明文。</p>" +
        "<p>先点击 Recipe 区右上角的垃圾桶按钮，清空刚才的加密模块；菜谱为空后再添加解密模块。</p>",
      recipe: null,
      tour: [
        {
          selector: "#clr-recipe",
          text: "点击垃圾桶，清空加密模块。",
          placement: "left"
        }
      ],
      check: { type: "recipe-empty" },
      manual: false
    },
    {
      id: "3.2.2",
      chapter: "3.2 对称加密体制解密（SM4）",
      title: "添加 SM4 Decrypt 模块",
      guideHtml:
        "<p>在搜索框输入 <code>SM4 Decrypt</code> 并双击加入 Recipe。</p>" +
        "<p>解密模块的参数和加密模块类似，Mode 要保持一致（默认 CBC），Key 和 IV 也要原样填写。</p>",
      recipe: null,
      tour: [
        {
          selector: "#search",
          text: "搜索 SM4 Decrypt，双击加入菜谱。",
          placement: "bottom"
        }
      ],
      check: { type: "recipe-has-op", op: "SM4 Decrypt" },
      manual: false
    },
    {
      id: "3.2.3",
      chapter: "3.2 对称加密体制解密（SM4）",
      title: "填写解密密钥 Key",
      guideHtml:
        "<p>在 SM4 Decrypt 模块里把 <code>Key</code> 填成和加密时完全一样的值 <code>" +
        SM4_KEY + "</code>" + copyButton(SM4_KEY) + "，类型选 Hex。</p>" +
        "<p>对称加密的关键就在这一点：密钥相同，接收方才能解开。</p>",
      recipe: null,
      tour: [
        {
          selector: '#rec-list li.operation .arg[arg-name="Key"]',
          text: "在 SM4 Decrypt 的 Key 输入框填入与加密相同的密钥。",
          placement: "bottom"
        }
      ],
      check: {
        type: "recipe-arg",
        op: "SM4 Decrypt",
        argName: "Key",
        value: SM4_KEY
      },
      manual: false
    },
    {
      id: "3.2.4",
      chapter: "3.2 对称加密体制解密（SM4）",
      title: "填写解密 IV",
      guideHtml:
        "<p>IV 同样填成加密时用过的 <code>" + SM4_IV + "</code>" + copyButton(SM4_IV) +
        "，类型选 Hex。</p>" +
        "<p>Key、IV、Mode 三个参数全部一致，解密才会得到正确结果。</p>",
      recipe: null,
      tour: [
        {
          selector: '#rec-list li.operation .arg[arg-name="IV"]',
          text: "IV 输入框：填入与加密相同的初始向量。",
          placement: "bottom"
        }
      ],
      check: {
        type: "recipe-arg",
        op: "SM4 Decrypt",
        argName: "IV",
        value: SM4_IV
      },
      manual: false
    },
    {
      id: "3.2.5",
      chapter: "3.2 对称加密体制解密（SM4）",
      title: "设置输入输出格式",
      guideHtml:
        "<p>把 SM4 Decrypt 模块的 <code>Input</code> 下拉框改为 Hex，因为密文是一串十六进制字符。</p>" +
        "<p>再把 <code>Output</code> 下拉框改为 Raw，让输出按文本显示；两个下拉框都在该模块的参数区。</p>",
      recipe: null,
      tour: [
        {
          selector: '#rec-list li.operation .arg[arg-name="Input"]',
          text: "把 Input 改为 Hex；下方的 Output 也要改为 Raw。",
          placement: "top"
        }
      ],
      check: {
        type: "recipe-arg",
        op: "SM4 Decrypt",
        argName: "Input",
        value: "Hex"
      },
      manual: false
    },
    {
      id: "3.2.6",
      chapter: "3.2 对称加密体制解密（SM4）",
      title: "把密文粘贴到 Input",
      guideHtml:
        "<p>把加密步骤里 Output 区得到的密文复制下来，粘贴到 Input 输入区。</p>" +
        "<p>按示例参数得到的参考密文是 <code>" + EXPECTED_SM4_CIPHERTEXT + "</code>" +
        copyButton(EXPECTED_SM4_CIPHERTEXT) + "，供你核对。</p>",
      recipe: null,
      tour: [
        {
          selector: "#input-text",
          text: "把密文粘贴到 Input 输入区。",
          placement: "left"
        }
      ],
      check: { type: "input-text", value: EXPECTED_SM4_CIPHERTEXT },
      manual: false
    },
    {
      id: "3.2.7",
      chapter: "3.2 对称加密体制解密（SM4）",
      title: "解出明文",
      guideHtml:
        "<p>如果 Key、IV、Mode 和密文都正确，Output 区会还原出明文 <code>ynpc</code>。</p>" +
        "<p>看到它，就说明对称加密到解密的整条链路已经走通。</p>",
      recipe: null,
      tour: [
        {
          selector: "#output-text",
          text: "解密成功后，这里会显示明文 ynpc。",
          placement: "left"
        }
      ],
      check: { type: "output-text", value: SM4_PLAINTEXT },
      manual: false
    },

    // ================= 3.3 非对称加密体制加密（RSA，10 步） =================
    {
      id: "3.3.1",
      chapter: "3.3 非对称加密体制加密（RSA）",
      title: "清空 Recipe",
      guideHtml:
        "<p>接下来做非对称加密实验。RSA 需要一对密钥：公钥用来加密，私钥用来解密。</p>" +
        "<p>先点击垃圾桶按钮清空 Recipe，避免 SM4 的解密模块影响后续结果。</p>",
      recipe: null,
      tour: [
        {
          selector: "#clr-recipe",
          text: "点击垃圾桶，清空当前菜谱。",
          placement: "left"
        }
      ],
      check: { type: "recipe-empty" },
      manual: false
    },
    {
      id: "3.3.2",
      chapter: "3.3 非对称加密体制加密（RSA）",
      title: "生成一对 RSA 公钥和私钥",
      guideHtml:
        "<p>在搜索框输入 <code>Generate RSA Key Pair</code> 并双击加入 Recipe。</p>" +
        "<p>密钥长度保持默认的 1024 位，Output Format 保持默认的 PEM。这个模块与 Input 内容无关，等一两秒，Output 区会自动出现一对公钥和私钥。</p>",
      recipe: null,
      tour: [
        {
          selector: "#search",
          text: "搜索 Generate RSA Key Pair，双击加入菜谱。",
          placement: "bottom"
        }
      ],
      check: { type: "recipe-has-op", op: "Generate RSA Key Pair" },
      manual: false
    },
    {
      id: "3.3.3",
      chapter: "3.3 非对称加密体制加密（RSA）",
      title: "复制并保存公钥和私钥",
      guideHtml:
        "<p>Output 区里先出现公钥（<code>BEGIN PUBLIC KEY</code> 到 <code>END PUBLIC KEY</code>），后面是私钥（<code>BEGIN RSA PRIVATE KEY</code> 到 <code>END RSA PRIVATE KEY</code>）。</p>" +
        "<p>点击 Output 区上方的复制按钮，把整段内容复制到记事本保存好；RSA 解密要用到私钥，这对密钥只生成一次，丢失后就得重新生成并重新加密。请确认你已把公钥私钥复制保存，再勾选下方“我已完成”。</p>",
      recipe: null,
      tour: [
        {
          selector: "#copy-output",
          text: "点击这个复制按钮，把公钥和私钥一起复制出来，先存到记事本。",
          placement: "bottom"
        }
      ],
      check: null,
      manual: true
    },
    {
      id: "3.3.4",
      chapter: "3.3 非对称加密体制加密（RSA）",
      title: "再次清空 Recipe",
      guideHtml:
        "<p>密钥已经保存好，现在点击 Recipe 区右上角的垃圾桶按钮，把生成密钥的模块清空。</p>" +
        "<p>接下来只放 RSA Encrypt 一个模块，避免其他操作干扰加密结果。</p>",
      recipe: null,
      tour: [
        {
          selector: "#clr-recipe",
          text: "点击垃圾桶，清空生成密钥的模块。",
          placement: "left"
        }
      ],
      check: { type: "recipe-empty" },
      manual: false
    },
    {
      id: "3.3.5",
      chapter: "3.3 非对称加密体制加密（RSA）",
      title: "添加 RSA Encrypt 模块",
      guideHtml:
        "<p>在搜索框输入 <code>RSA Encrypt</code> 并双击加入 Recipe。</p>" +
        "<p>加密方案保持默认的 RSA-OAEP，消息摘要算法保持默认即可。</p>",
      recipe: null,
      tour: [
        {
          selector: "#search",
          text: "搜索 RSA Encrypt，双击加入菜谱。",
          placement: "bottom"
        }
      ],
      check: { type: "recipe-has-op", op: "RSA Encrypt" },
      manual: false
    },
    {
      id: "3.3.6",
      chapter: "3.3 非对称加密体制加密（RSA）",
      title: "用公钥加密",
      guideHtml:
        "<p>把记事本里保存的公钥，从 <code>-----BEGIN PUBLIC KEY-----</code> 到 <code>-----END PUBLIC KEY-----</code> 整段粘贴到 <code>RSA Public Key (PEM)</code> 参数框。</p>" +
        "<p>只粘贴公钥，不要把私钥也粘进来；粘贴好之后本步会自动通过。</p>",
      recipe: null,
      tour: [
        {
          selector: '#rec-list li.operation .arg[arg-name="RSA Public Key (PEM)"]',
          text: "在 RSA Public Key (PEM) 参数框里粘贴公钥。",
          placement: "bottom"
        }
      ],
      check: {
        type: "recipe-arg-nonempty",
        op: "RSA Encrypt",
        argName: "RSA Public Key (PEM)",
        minLength: RSA_KEY_MIN_LENGTH
      },
      manual: false
    },
    {
      id: "3.3.7",
      chapter: "3.3 非对称加密体制加密（RSA）",
      title: "输入明文 ynpc",
      guideHtml:
        "<p>在 Input 区输入明文 <code>ynpc</code>。</p>" +
        "<p>RSA-OAEP 会给每次加密加入随机填充，所以同一段明文每次得到的密文都不一样，这是正常现象。</p>",
      recipe: null,
      tour: [
        {
          selector: "#input-text",
          text: "在 Input 输入区输入明文 ynpc。",
          placement: "left"
        }
      ],
      check: { type: "input-text", value: SM4_PLAINTEXT },
      manual: false
    },
    {
      id: "3.3.8",
      chapter: "3.3 非对称加密体制加密（RSA）",
      title: "确认 Output 区出现密文",
      guideHtml:
        "<p>查看 Output 输出区：应当出现一段以乱码和小点为主的二进制密文，且模块和输出标签都没有变成红色报错。</p>" +
        "<p>如果输出区为空或显示红色错误，请回到 3.3.6 / 3.3.7 检查公钥与明文是否填写完整；确认无误后继续下一步。</p>",
      recipe: null,
      tour: [
        {
          selector: "#output-text",
          text: "确认这里出现了密文内容，且没有红色报错。",
          placement: "left"
        }
      ],
      check: { type: "output-ok" },
      manual: false
    },
    {
      id: "3.3.9",
      chapter: "3.3 非对称加密体制加密（RSA）",
      title: "把密文保存到文件",
      guideHtml:
        "<p>RSA 加密结果是二进制数据，在 Output 区里有些字节会显示成小点。</p>" +
        "<p>点击 Output 区上方的保存按钮，把结果保存成文件，默认文件名是 <code>download.dat</code>；如果没有弹出另存为对话框，浏览器会把它存到默认下载目录。</p>",
      recipe: null,
      tour: [
        {
          selector: "#save-to-file",
          text: "点击这里的保存按钮，把密文保存为 download.dat。",
          placement: "bottom"
        }
      ],
      check: { type: "click", selector: "#save-to-file" },
      manual: false
    },
    {
      id: "3.3.10",
      chapter: "3.3 非对称加密体制加密（RSA）",
      title: "用 HexView文件查看器 查看密文",
      guideHtml:
        "<p>打开本平台“计算机基础”下的 HexView文件查看器 页面，拖入刚才保存的 <code>download.dat</code>。</p>" +
        "<p>你会看到文件内容是一串十六进制字节，这就是 RSA 密文。观察完成后，勾选下方的“我已完成”继续。</p>",
      recipe: null,
      tour: null,
      check: null,
      manual: true
    },

    // ================= 3.4 非对称加密体制解密（RSA，4 步） =================
    {
      id: "3.4.1",
      chapter: "3.4 非对称加密体制解密（RSA）",
      title: "清空 Recipe",
      guideHtml:
        "<p>现在扮演接收方，用私钥解开刚才保存的密文。</p>" +
        "<p>先点击垃圾桶按钮清空 Recipe，确保只保留解密模块。</p>",
      recipe: null,
      tour: [
        {
          selector: "#clr-recipe",
          text: "点击垃圾桶，清空当前菜谱。",
          placement: "left"
        }
      ],
      check: { type: "recipe-empty" },
      manual: false
    },
    {
      id: "3.4.2",
      chapter: "3.4 非对称加密体制解密（RSA）",
      title: "添加 RSA Decrypt 模块",
      guideHtml:
        "<p>在搜索框输入 <code>RSA Decrypt</code> 并双击加入 Recipe。</p>" +
        "<p>解密方案保持默认的 RSA-OAEP，要与加密时保持一致。</p>",
      recipe: null,
      tour: [
        {
          selector: "#search",
          text: "搜索 RSA Decrypt，双击加入菜谱。",
          placement: "bottom"
        }
      ],
      check: { type: "recipe-has-op", op: "RSA Decrypt" },
      manual: false
    },
    {
      id: "3.4.3",
      chapter: "3.4 非对称加密体制解密（RSA）",
      title: "用私钥解密",
      guideHtml:
        "<p>把记事本里保存的私钥，从 <code>-----BEGIN RSA PRIVATE KEY-----</code> 到 <code>-----END RSA PRIVATE KEY-----</code> 整段粘贴到 <code>RSA Private Key (PEM)</code> 参数框。</p>" +
        "<p>这里必须用私钥，公钥是解不开的。</p>",
      recipe: null,
      tour: [
        {
          selector: '#rec-list li.operation .arg[arg-name="RSA Private Key (PEM)"]',
          text: "在 RSA Private Key (PEM) 参数框里粘贴私钥。",
          placement: "bottom"
        }
      ],
      check: {
        type: "recipe-arg-nonempty",
        op: "RSA Decrypt",
        argName: "RSA Private Key (PEM)",
        minLength: RSA_KEY_MIN_LENGTH
      },
      manual: false
    },
    {
      id: "3.4.4",
      chapter: "3.4 非对称加密体制解密（RSA）",
      title: "打开 download.dat 并解出明文",
      guideHtml:
        "<p>点击 Input 区右上角的“打开文件”按钮，选择 3.3 节保存的 <code>download.dat</code>。</p>" +
        "<p>文件内容会作为密文进入解密流程，Output 区应当还原出明文 <code>ynpc</code>。</p>",
      recipe: null,
      tour: [
        {
          selector: "#btn-open-file",
          text: "点击这个文件按钮，载入 download.dat。",
          placement: "bottom"
        },
        {
          selector: "#output-text",
          text: "解密成功后，这里会显示明文 ynpc。",
          placement: "left"
        }
      ],
      check: { type: "output-text", value: SM4_PLAINTEXT },
      manual: false
    },

    // ================= 3.5 SM2 加密（8 步） =================
    {
      id: "3.5.1",
      chapter: "3.5 SM2 加密（国密椭圆曲线）",
      title: "清空 Recipe 并认识 SM2",
      guideHtml:
        "<p>SM2 是我国自主设计的椭圆曲线公钥算法（国密标准 GB/T 32918），同样使用公钥加密、私钥解密。</p>" +
        "<p>它的公钥是曲线上的一个点 (x, y)，私钥是整数 d。先点击垃圾桶清空 Recipe，下一步生成你自己的密钥对。</p>",
      recipe: null,
      tour: [
        {
          selector: "#clr-recipe",
          text: "点击垃圾桶，清空当前菜谱。",
          placement: "left"
        }
      ],
      check: { type: "recipe-empty" },
      manual: false
    },
    {
      id: "3.5.2",
      chapter: "3.5 SM2 加密（国密椭圆曲线）",
      title: "生成你自己的 SM2 密钥对",
      guideHtml:
        "<p>CyberChef 没有 SM2 密钥对生成模块，本指导页内置了一个小工具：它在本机用国密 sm2p256v1 曲线随机生成一对密钥——公钥是曲线上的点 (x, y)，私钥是整数 d。</p>" +
        '<div id="sm2-keygen-mount"></div>' +
        "<p>点击上面的按钮生成密钥对，然后把三个值复制到记事本妥善保存：下一步起填公钥要用 X 和 Y，3.6 解密要用私钥 d。</p>",
      recipe: null,
      tour: null,
      check: { type: "sm2-keys-generated" },
      manual: false
    },
    {
      id: "3.5.3",
      chapter: "3.5 SM2 加密（国密椭圆曲线）",
      title: "添加 SM2 Encrypt 模块",
      guideHtml:
        "<p>在搜索框输入 <code>SM2 Encrypt</code> 并双击加入 Recipe。</p>" +
        "<p>它的输出格式默认是 C1C3C2，这是国密标准规定的密文拼接顺序，本实验不需要修改。</p>",
      recipe: null,
      tour: [
        {
          selector: "#search",
          text: "搜索 SM2 Encrypt，双击加入菜谱。",
          placement: "bottom"
        }
      ],
      check: { type: "recipe-has-op", op: "SM2 Encrypt" },
      manual: false
    },
    {
      id: "3.5.4",
      chapter: "3.5 SM2 加密（国密椭圆曲线）",
      title: "填写你自己生成的公钥 X 坐标",
      guideHtml:
        "<p>在 SM2 Encrypt 模块里找到 <code>Public Key X</code>，填入你在 3.5.2 步生成的公钥 x 坐标（可在 3.5.2 步点击“复制”按钮，或从记事本粘贴）。</p>" +
        "<p>这是一段 64 位的十六进制数，粘贴时不要漏掉字符。每位同学生成的密钥对不同，填自己的才有效。</p>",
      recipe: null,
      tour: [
        {
          selector: '#rec-list li.operation .arg[arg-name="Public Key X"]',
          text: "Public Key X 输入框：填入你自己生成的公钥 x 坐标。",
          placement: "bottom"
        }
      ],
      check: {
        type: "recipe-arg-nonempty",
        op: "SM2 Encrypt",
        argName: "Public Key X",
        minLength: 60
      },
      manual: false
    },
    {
      id: "3.5.5",
      chapter: "3.5 SM2 加密（国密椭圆曲线）",
      title: "填写你自己生成的公钥 Y 坐标",
      guideHtml:
        "<p>再把 <code>Public Key Y</code> 填成你在 3.5.2 步生成的公钥 y 坐标。</p>" +
        "<p>x 和 y 一起才构成完整的公钥点，两个坐标都必须来自同一次生成，填错了模块会变红。</p>",
      recipe: null,
      tour: [
        {
          selector: '#rec-list li.operation .arg[arg-name="Public Key Y"]',
          text: "Public Key Y 输入框：填入你自己生成的公钥 y 坐标。",
          placement: "bottom"
        }
      ],
      check: {
        type: "recipe-arg-nonempty",
        op: "SM2 Encrypt",
        argName: "Public Key Y",
        minLength: 60
      },
      manual: false
    },
    {
      id: "3.5.6",
      chapter: "3.5 SM2 加密（国密椭圆曲线）",
      title: "确认 Output Format 为 C1C3C2",
      guideHtml:
        "<p>在 SM2 Encrypt 模块里找到 <code>Output Format</code> 下拉框，确认选择的是 <code>C1C3C2</code>。</p>" +
        "<p>C1 是椭圆曲线随机点，C3 是消息摘要，C2 是密文数据；国密标准（GB/T 32918）规定的默认拼接顺序就是 C1C3C2，另有 C1C2C3 旧顺序，两者不可混用——解密时的 Input Format 必须与加密时的 Output Format 一致。</p>",
      recipe: null,
      tour: [
        {
          selector: '#rec-list li.operation .arg[arg-name="Output Format"]',
          text: "Output Format 下拉框：确认选择 C1C3C2（默认值）。",
          placement: "top"
        }
      ],
      check: {
        type: "recipe-arg",
        op: "SM2 Encrypt",
        argName: "Output Format",
        value: "C1C3C2"
      },
      manual: false
    },
    {
      id: "3.5.7",
      chapter: "3.5 SM2 加密（国密椭圆曲线）",
      title: "输入明文 ynpc",
      guideHtml:
        "<p>在 Input 区输入明文 <code>ynpc</code>。</p>" +
        "<p>SM2 每次加密都会随机挑选一个临时密钥 k，所以每次得到的密文都不一样，但都能用你自己的私钥解开。</p>",
      recipe: null,
      tour: [
        {
          selector: "#input-text",
          text: "在 Input 输入区输入明文 ynpc。",
          placement: "left"
        }
      ],
      check: { type: "input-text", value: SM4_PLAINTEXT },
      manual: false
    },
    {
      id: "3.5.8",
      chapter: "3.5 SM2 加密（国密椭圆曲线）",
      title: "观察 SM2 密文",
      guideHtml:
        "<p>Output 区会显示一串 200 位左右的十六进制密文，顺序是 C1（椭圆曲线点）| C3（消息摘要）| C2（密文数据）。</p>" +
        "<p>每次密文不同是正常现象，只要没有报错就说明加密成功。请把这段密文复制到记事本，下一步解密还要用它。</p>",
      recipe: null,
      tour: [
        {
          selector: "#output-text",
          text: "这里显示 SM2 密文；复制到记事本，下一步解密要用。",
          placement: "left"
        }
      ],
      check: { type: "output-ok" },
      manual: false
    },

    // ================= 3.6 SM2 解密（4 步） =================
    {
      id: "3.6.1",
      chapter: "3.6 SM2 解密（国密椭圆曲线）",
      title: "清空 Recipe",
      guideHtml:
        "<p>现在用私钥 d 解开刚才的 SM2 密文。</p>" +
        "<p>先点击垃圾桶清空 Recipe；清空后 Output 会暂时显示输入内容，这是正常现象，不用在意。</p>",
      recipe: null,
      tour: [
        {
          selector: "#clr-recipe",
          text: "点击垃圾桶，清空当前菜谱。",
          placement: "left"
        }
      ],
      check: { type: "recipe-empty" },
      manual: false
    },
    {
      id: "3.6.2",
      chapter: "3.6 SM2 解密（国密椭圆曲线）",
      title: "添加 SM2 Decrypt 模块",
      guideHtml:
        "<p>在搜索框输入 <code>SM2 Decrypt</code> 并双击加入 Recipe。</p>" +
        "<p>Input Format 保持默认 C1C3C2，要与加密时使用的 Output Format 对应。</p>",
      recipe: null,
      tour: [
        {
          selector: "#search",
          text: "搜索 SM2 Decrypt，双击加入菜谱。",
          placement: "bottom"
        }
      ],
      check: { type: "recipe-has-op", op: "SM2 Decrypt" },
      manual: false
    },
    {
      id: "3.6.3",
      chapter: "3.6 SM2 解密（国密椭圆曲线）",
      title: "填写你自己生成的私钥 d",
      guideHtml:
        "<p>在 SM2 Decrypt 的 <code>Private Key</code> 参数里，填入你在 3.5.2 步生成并保存的私钥 d（可在 3.5.2 步点击“复制”按钮，或从记事本粘贴）。</p>" +
        "<p>私钥是 64 位十六进制整数，必须和 3.5 节使用的公钥来自同一次生成，否则解密会失败。</p>",
      recipe: null,
      tour: [
        {
          selector: '#rec-list li.operation .arg[arg-name="Private Key"]',
          text: "Private Key 输入框：填入你自己生成的私钥 d。",
          placement: "bottom"
        }
      ],
      check: {
        type: "recipe-arg-nonempty",
        op: "SM2 Decrypt",
        argName: "Private Key",
        minLength: 60
      },
      manual: false
    },
    {
      id: "3.6.4",
      chapter: "3.6 SM2 解密（国密椭圆曲线）",
      title: "粘贴密文并解出明文",
      guideHtml:
        "<p>把 3.5.8 中从 Output 复制到记事本的那串密文，原样粘贴到 Input 区。</p>" +
        "<p>如果私钥和密文匹配（来自同一次生成），Output 区会还原出明文 <code>ynpc</code>。</p>",
      recipe: null,
      tour: [
        {
          selector: "#input-text",
          text: "把 SM2 密文粘贴到 Input 输入区。",
          placement: "left"
        },
        {
          selector: "#output-text",
          text: "解密成功后，这里会显示明文 ynpc。",
          placement: "left"
        }
      ],
      check: { type: "output-text", value: SM4_PLAINTEXT },
      manual: false
    }
  ];

  // 供测试脚本与教师工具读取的常量（避免在步骤文案里散落无法审计的值）。
  // 注意：SM2_* 是教师批量生成用的示例对（tools/gen_sm2_keypair.py 产出），
  // 自 3.5.2 内置生成工具上线后，学生步骤文案不再使用固定密钥。
  window.GUIDE_CONSTANTS = {
    EXPECTED_SM4_CIPHERTEXT: EXPECTED_SM4_CIPHERTEXT,
    SM4_KEY: SM4_KEY,
    SM4_IV: SM4_IV,
    SM4_PLAINTEXT: SM4_PLAINTEXT,
    SM2_PRIVATE_KEY_D: SM2_PRIVATE_KEY_D,
    SM2_PUBLIC_KEY_X: SM2_PUBLIC_KEY_X,
    SM2_PUBLIC_KEY_Y: SM2_PUBLIC_KEY_Y,
    RSA_KEY_MIN_LENGTH: RSA_KEY_MIN_LENGTH
  };
})();
