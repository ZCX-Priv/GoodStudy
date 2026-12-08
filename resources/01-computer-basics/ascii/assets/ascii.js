/*
 * ASCII 字符集 —— 课件交互
 *
 * 来源：cmd.goodstudy.fun/ascii 的原内联脚本（存档 .cache/originals/ascii.html）。
 *
 * 相对原版只删了三段，其余逻辑（字符实验、ASCII 全表、双向转换、编码实验、练习判分）逐行未改：
 *   1. 主题切换（setTheme / #themeToggle / localStorage['character-lab-theme']）—— 主题交宿主与 theme-boot.js
 *   2. 大字模式（#presentationToggle 与 body.presentation）—— 与字号令牌封闭冲突，已按计划删除
 *   3. 页内导航高亮（IntersectionObserver → [data-nav]）—— 章节导航交宿主侧栏
 */


    (() => {
      "use strict";
      const $ = (selector, root = document) => root.querySelector(selector);
      const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
      const hex = value => value.toString(16).toUpperCase().padStart(2, "0");
      const binary = (value, width = 8) => value.toString(2).padStart(width, "0");
      const codePointLabel = cp => "U+" + cp.toString(16).toUpperCase().padStart(4, "0");
      const utf8Encoder = new TextEncoder();

      function makeElement(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
      }

      /* Chrome 80 没有 Element.replaceChildren（Chrome 86 才有），
         改用“先清空再 append”等价实现，其余逻辑不变。 */
      function clearNode(node) {
        while (node.firstChild) node.removeChild(node.firstChild);
        return node;
      }

      function renderBits(container, value, width = 8) {
        clearNode(container);
        for (const bit of binary(value, width)) {
          container.append(makeElement("span", "bit" + (bit === "1" ? " one" : ""), bit));
        }
      }

      let toastTimer;
      function toast(message) {
        const element = $("#toast");
        element.textContent = message;
        element.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => element.classList.remove("show"), 1800);
      }


      // Hero：非 ASCII 字符明确显示 Unicode 码点，避免把码点误认为 ASCII。
      function updateHero() {
        const raw = $("#heroCharInput").value;
        const chars = Array.from(raw);
        if (!chars.length) {
          $("#heroGlyph").textContent = "—";
          $("#heroDecimal").textContent = $("#heroHex").textContent = $("#heroOctal").textContent = "—";
          clearNode($("#heroBits"));
          $("#heroNote").textContent = "输入一个字符，观察它的编号。";
          return;
        }
        const char = chars[0];
        const cp = char.codePointAt(0);
        const isAscii = cp <= 127;
        const controlNames = ["NUL", "SOH", "STX", "ETX", "EOT", "ENQ", "ACK", "BEL", "BS", "HT", "LF", "VT", "FF", "CR", "SO", "SI", "DLE", "DC1", "DC2", "DC3", "DC4", "NAK", "SYN", "ETB", "CAN", "EM", "SUB", "ESC", "FS", "GS", "RS", "US"];
        $("#heroGlyph").textContent = cp === 32 ? "SP" : cp === 127 ? "DEL" : cp < 32 ? controlNames[cp] : char;
        $("#heroDecimal").textContent = cp;
        $("#heroHex").textContent = cp.toString(16).toUpperCase();
        $("#heroOctal").textContent = cp.toString(8);
        $("#heroDecLabel").textContent = isAscii ? "十进制 DEC" : "UNICODE 码点";
        $("#heroHexLabel").textContent = isAscii ? "十六进制 HEX" : "十六进制码点";
        $("#heroOctLabel").textContent = isAscii ? "八进制 OCT" : "八进制码点";
        renderBits($("#heroBits"), cp, isAscii ? 8 : cp <= 0xFFFF ? 16 : 21);
        $("#heroNote").textContent = isAscii
          ? (cp === 32 ? "空格也有编号：32（0x20）。看不见，不代表不存在。" : cp < 32 || cp === 127 ? `这是控制字符 ${$("#heroGlyph").textContent}，编号 ${cp}，主要用于控制设备或文本格式。` : `字符 ${char} 的 ASCII 编号是 ${cp}，十六进制是 0x${hex(cp)}。`)
          : `“${char}”不在 ASCII 中。这里显示的是 Unicode 码点 ${codePointLabel(cp)}，实际存储还要选择 UTF-8 等编码。`;
      }
      $("#heroCharInput").addEventListener("input", updateHero);
      $("#heroCharInput").addEventListener("focus", event => event.target.select());
      updateHero();

      // ASCII 全表。
      const controlAbbreviations = ["NUL", "SOH", "STX", "ETX", "EOT", "ENQ", "ACK", "BEL", "BS", "HT", "LF", "VT", "FF", "CR", "SO", "SI", "DLE", "DC1", "DC2", "DC3", "DC4", "NAK", "SYN", "ETB", "CAN", "EM", "SUB", "ESC", "FS", "GS", "RS", "US"];
      let asciiFilter = "all";
      let selectedAscii = 65;

      function asciiCategory(cp) {
        if (cp < 32 || cp === 127) return "control";
        if (cp === 32) return "space";
        if (cp >= 48 && cp <= 57) return "digit";
        if (cp >= 65 && cp <= 90) return "upper";
        if (cp >= 97 && cp <= 122) return "lower";
        return "punct";
      }
      function asciiCategoryName(category) {
        return { control: "控制", space: "空格", digit: "数字", upper: "大写", lower: "小写", punct: "符号" }[category];
      }
      function asciiGlyph(cp) {
        if (cp < 32) return controlAbbreviations[cp];
        if (cp === 32) return "SP";
        if (cp === 127) return "DEL";
        return String.fromCharCode(cp);
      }
      function asciiDescription(cp) {
        const category = asciiCategory(cp);
        if (category === "digit") return `数字字符 ${asciiGlyph(cp)}。数字字符 0—9 的 ASCII 编号为 48—57。`;
        if (category === "upper") return `大写字母 ${asciiGlyph(cp)}。大写字母 A—Z 的 ASCII 编号为 65—90。`;
        if (category === "lower") return `小写字母 ${asciiGlyph(cp)}。小写字母 a—z 的 ASCII 编号为 97—122。`;
        if (category === "space") return "空格字符 SP。它不可见，但和其他字符一样占据一个编号。";
        if (cp === 10) return "换行符 LF（Line Feed）。在文本中让后续内容移到下一行。";
        if (cp === 13) return "回车符 CR（Carriage Return）。传统 Windows 文本换行常由 CR 与 LF 共同组成。";
        if (cp === 9) return "水平制表符 TAB，用来把光标移到下一个制表位置。";
        if (cp === 0) return "空字符 NUL，常用于标记数据为空或字符串结束，不等于空格。";
        if (cp === 127) return "删除符 DEL，是控制字符，不是可打印的标点符号。";
        if (category === "control") return `控制字符 ${asciiGlyph(cp)}。它通常不显示字形，而用于控制设备或组织文本。`;
        return `可打印符号 ${asciiGlyph(cp)}。它的 ASCII 编号是 ${cp}，十六进制为 0x${hex(cp)}。`;
      }
      function asciiBaseValue(cp) {
        const base = $("#asciiBase").value;
        return base === "hex" ? hex(cp) : base === "bin" ? binary(cp) : String(cp);
      }
      function selectAscii(cp) {
        selectedAscii = cp;
        $$(".ascii-cell").forEach(cell => {
          const selected = Number(cell.dataset.code) === cp;
          cell.classList.toggle("selected", selected);
          cell.setAttribute("aria-pressed", String(selected));
        });
        const category = asciiCategory(cp);
        $("#asciiDetailGlyph").textContent = asciiGlyph(cp);
        $("#asciiDetailDec").textContent = cp;
        $("#asciiDetailHex").textContent = "0x" + hex(cp);
        $("#asciiDetailOct").textContent = cp.toString(8);
        $("#asciiDetailType").textContent = asciiCategoryName(category);
        $("#asciiDetailDescription").textContent = asciiDescription(cp);
        renderBits($("#asciiDetailBits"), cp);
      }
      function searchMatches(cp, query) {
        if (!query) return true;
        if (/^0x[0-9a-f]+$/i.test(query)) return parseInt(query.slice(2), 16) === cp;
        if (/^\d+$/.test(query)) return Number(query) === cp;
        if (Array.from(query).length === 1) return query.codePointAt(0) === cp;
        return asciiGlyph(cp).toLowerCase().includes(query.toLowerCase());
      }
      function filterAscii() {
        const query = $("#asciiSearch").value.trim();
        let visible = 0;
        $$(".ascii-cell").forEach(cell => {
          const cp = Number(cell.dataset.code);
          const show = (asciiFilter === "all" || asciiCategory(cp) === asciiFilter) && searchMatches(cp, query);
          cell.classList.toggle("hidden", !show);
          if (show) visible++;
        });
        $("#asciiResultCount").textContent = visible ? `显示 ${visible} 个字符 · 点击字符可查看十进制、十六进制与二进制。` : "没有找到匹配字符。标准 ASCII 只包含编号 0—127。";
      }
      function buildAsciiTable() {
        const grid = $("#asciiGrid");
        for (let cp = 0; cp < 128; cp++) {
          const category = asciiCategory(cp);
          const cell = makeElement("button", "ascii-cell" + (category === "control" ? " control" : ""));
          cell.type = "button";
          cell.dataset.code = cp;
          cell.setAttribute("aria-label", `${asciiGlyph(cp)}，十进制 ${cp}，十六进制 ${hex(cp)}`);
          cell.setAttribute("aria-pressed", "false");
          cell.append(makeElement("span", "ascii-char", asciiGlyph(cp)), makeElement("span", "ascii-value", cp));
          cell.addEventListener("click", () => selectAscii(cp));
          grid.append(cell);
        }
        selectAscii(selectedAscii);
      }
      buildAsciiTable();
      $("#asciiBase").addEventListener("change", () => {
        $$(".ascii-cell").forEach(cell => $(".ascii-value", cell).textContent = asciiBaseValue(Number(cell.dataset.code)));
      });
      $("#asciiSearch").addEventListener("input", () => {
        asciiFilter = "all";
        $$("#asciiFilters .filter-btn").forEach(button => button.classList.toggle("active", button.dataset.filter === "all"));
        filterAscii();
      });
      $$("#asciiFilters .filter-btn").forEach(button => button.addEventListener("click", () => {
        asciiFilter = button.dataset.filter;
        $$("#asciiFilters .filter-btn").forEach(item => item.classList.toggle("active", item === button));
        filterAscii();
      }));

      // 双向 ASCII 转换。
      function visibleCharacter(cp) {
        if (cp === 32) return "␣";
        if (cp === 10) return "\\n";
        if (cp === 13) return "\\r";
        if (cp === 9) return "\\t";
        if (cp === 0) return "\\0";
        return asciiGlyph(cp);
      }
      function escapedString(text) {
        return Array.from(text).map(char => {
          const cp = char.codePointAt(0);
          return cp <= 127 ? visibleCharacter(cp) : char;
        }).join("");
      }
      function makeCodeCard(char, cp, valid = true) {
        const card = makeElement("div", "char-card" + (valid ? "" : " invalid"));
        card.append(makeElement("div", "cc-glyph", valid ? visibleCharacter(cp) : char));
        const values = makeElement("div", "cc-values");
        if (valid) {
          values.append(makeElement("strong", "", cp), document.createTextNode(hex(cp)), document.createElement("br"), document.createTextNode(binary(cp)));
        } else {
          values.append(makeElement("strong", "", "非 ASCII"), document.createTextNode(codePointLabel(cp)));
        }
        card.append(values);
        return card;
      }
      function encodeText() {
        const text = $("#textInput").value;
        const chars = Array.from(text);
        const cards = $("#encodeCharCards");
        clearNode(cards);
        $("#textCharCount").textContent = `${chars.length} 个字符`;
        const invalid = chars.map((char, index) => ({ char, index, cp: char.codePointAt(0) })).filter(item => item.cp > 127);
        chars.forEach(char => {
          const cp = char.codePointAt(0);
          cards.append(makeCodeCard(char, cp, cp <= 127));
        });
        if (!chars.length) cards.append(makeElement("div", "empty-state", "输入字符后，这里会显示对应的 ASCII 数值。"));
        const error = $("#encodeError");
        if (invalid.length) {
          error.textContent = `第 ${invalid.map(item => item.index + 1).join("、")} 个字符不在标准 ASCII 中。请改用英文、数字或符号；中文请查看第 03 章。`;
          error.classList.add("show");
        } else {
          error.classList.remove("show");
          error.textContent = "";
        }
        const canConvert = chars.length && !invalid.length;
        $("#decimalOutput").textContent = canConvert ? chars.map(char => char.codePointAt(0)).join(" ") : "—";
        $("#hexOutput").textContent = canConvert ? chars.map(char => hex(char.codePointAt(0))).join(" ") : "—";
        $("#binaryOutput").textContent = canConvert ? chars.map(char => binary(char.codePointAt(0))).join(" ") : "—";
      }
      function decodeNumbers() {
        const raw = $("#numberInput").value.trim();
        const base = $("#decodeBase").value;
        const error = $("#decodeError");
        const output = $("#decodeOutput");
        const preview = $("#decodePreview");
        const cards = $("#decodeCharCards");
        clearNode(cards);
        output.value = "";
        preview.textContent = "";
        if (!raw) {
          error.classList.remove("show");
          preview.textContent = "等待输入数值";
          return;
        }
        const tokens = raw.split(/[\s,，;；]+/).filter(Boolean);
        const values = [];
        const errors = [];
        tokens.forEach((token, index) => {
          const normalized = base === "hex" ? token.replace(/^0x/i, "") : token;
          const validSyntax = base === "hex" ? /^[0-9a-fA-F]+$/.test(normalized) : /^\d+$/.test(normalized);
          if (!validSyntax) {
            errors.push(`第 ${index + 1} 项“${token}”不是有效的${base === "hex" ? "十六进制" : "十进制"}整数`);
            return;
          }
          const value = parseInt(normalized, base === "hex" ? 16 : 10);
          if (value < 0 || value > 127) errors.push(`第 ${index + 1} 项“${token}”超出 ASCII 范围 0—127`);
          else values.push({ value, token });
        });
        if (errors.length) {
          error.textContent = errors.slice(0, 3).join("；") + (errors.length > 3 ? "。" : "");
          error.classList.add("show");
          preview.textContent = "请先修正输入";
          return;
        }
        error.classList.remove("show");
        const text = values.map(item => String.fromCharCode(item.value)).join("");
        output.value = text;
        preview.textContent = escapedString(text) || "（空字符串）";
        values.forEach(item => cards.append(makeCodeCard(String.fromCharCode(item.value), item.value)));
      }
      function switchTool(name) {
        $$("[data-tooltab]").forEach(tab => {
          const active = tab.dataset.tooltab === name;
          tab.classList.toggle("active", active);
          tab.setAttribute("aria-selected", String(active));
        });
        $("#encodePanel").hidden = name !== "encode";
        $("#decodePanel").hidden = name !== "decode";
      }
      $$("[data-tooltab]").forEach(tab => tab.addEventListener("click", () => switchTool(tab.dataset.tooltab)));
      $("#textInput").addEventListener("input", encodeText);
      $$("[data-text-example]").forEach(button => button.addEventListener("click", () => {
        $("#textInput").value = button.dataset.textExample;
        encodeText();
      }));
      $("#numberInput").addEventListener("input", decodeNumbers);
      $("#decodeBase").addEventListener("change", decodeNumbers);
      $$("[data-number-example]").forEach(button => button.addEventListener("click", () => {
        $("#decodeBase").value = button.dataset.numberExample;
        $("#numberInput").value = button.dataset.value;
        decodeNumbers();
      }));
      $("#sendBackBtn").addEventListener("click", () => {
        if (!$("#decodeOutput").value) { toast("请先输入有效的 ASCII 数值"); return; }
        $("#textInput").value = $("#decodeOutput").value;
        encodeText();
        switchTool("encode");
      });
      encodeText();
      decodeNumbers();

      async function copyText(text) {
        if (!text || text === "—") { toast("当前没有可复制的结果"); return; }
        try {
          await navigator.clipboard.writeText(text);
        } catch (_) {
          const temporary = makeElement("textarea");
          temporary.value = text;
          temporary.style.position = "fixed";
          temporary.style.opacity = "0";
          document.body.append(temporary);
          temporary.select();
          document.execCommand("copy");
          temporary.remove();
        }
        toast("已复制到剪贴板");
      }
      $$("[data-copy]").forEach(button => button.addEventListener("click", () => copyText(document.getElementById(button.dataset.copy).textContent)));

      // Unicode 与 GBK 编码实验。GBK 映射在首次选择时由浏览器内置解码器生成。
      let selectedUnicodeCharIndex = 1;
      let selectedByteIndex = 0;
      let currentEncodingRecords = [];
      let gbkMap = null;
      let gbkPromise = null;
      let gbkLoadError = "";

      function utf16Bytes(cp, littleEndian) {
        const units = [];
        if (cp <= 0xFFFF) {
          units.push(cp);
        } else {
          const value = cp - 0x10000;
          units.push(0xD800 + (value >> 10), 0xDC00 + (value & 0x3FF));
        }
        const bytes = [];
        units.forEach(unit => {
          const high = unit >> 8;
          const low = unit & 0xFF;
          bytes.push(...(littleEndian ? [low, high] : [high, low]));
        });
        return bytes;
      }
      async function ensureGbkMap() {
        if (gbkMap) return gbkMap;
        if (gbkPromise) return gbkPromise;
        gbkPromise = (async () => {
          let decoder;
          try {
            decoder = new TextDecoder("gbk", { fatal: true });
          } catch (_) {
            throw new Error("当前浏览器不支持 GBK 映射，请使用新版 Chrome、Edge 或 Firefox。UTF-8 与 UTF-16 工具仍可使用。");
          }
          const map = new Map();
          for (let cp = 0; cp < 128; cp++) map.set(cp, [cp]);
          try { map.set("€".codePointAt(0), [0x80]); } catch (_) { /* 单字节欧元符号由具体实现决定。 */ }
          for (let lead = 0x81; lead <= 0xFE; lead++) {
            for (let trail = 0x40; trail <= 0xFE; trail++) {
              if (trail === 0x7F) continue;
              try {
                const decoded = decoder.decode(new Uint8Array([lead, trail]));
                const chars = Array.from(decoded);
                if (chars.length === 1) {
                  const cp = chars[0].codePointAt(0);
                  if (!map.has(cp)) map.set(cp, [lead, trail]);
                }
              } catch (_) { /* 跳过未分配的双字节组合。 */ }
            }
            if (lead % 12 === 0) await new Promise(resolve => setTimeout(resolve, 0));
          }
          gbkMap = map;
          return map;
        })().catch(error => {
          gbkLoadError = error.message;
          gbkPromise = null;
          throw error;
        });
        return gbkPromise;
      }
      function encodeRecord(char, encoding) {
        const cp = char.codePointAt(0);
        let bytes = null;
        if (encoding === "utf8") bytes = [...utf8Encoder.encode(char)];
        if (encoding === "utf16le") bytes = utf16Bytes(cp, true);
        if (encoding === "utf16be") bytes = utf16Bytes(cp, false);
        if (encoding === "gbk" && gbkMap) bytes = gbkMap.get(cp) || null;
        return { char, cp, bytes };
      }
      function encodingName(encoding) {
        return { utf8: "UTF-8", utf16le: "UTF-16 LE", utf16be: "UTF-16 BE", gbk: "GBK" }[encoding];
      }
      function selectByte(index) {
        const bytes = $$(".memory-byte");
        selectedByteIndex = index;
        bytes.forEach((button, buttonIndex) => button.classList.toggle("active", buttonIndex === index));
        const button = bytes[index];
        if (!button) {
          clearNode($("#byteInspector")).append(makeElement("div", "byte-inspector-value", "--"), makeElement("p", "", "没有可显示的字节。"));
          return;
        }
        const value = Number(button.dataset.value);
        const charIndex = Number(button.dataset.charIndex);
        const record = currentEncodingRecords[charIndex];
        const inspector = $("#byteInspector");
        clearNode(inspector);
        const content = makeElement("p");
        content.append(
          makeElement("span", "", `地址 0x${button.dataset.address} · 属于字符 “${record.char}” ${codePointLabel(record.cp)}`),
          document.createElement("br"),
          makeElement("code", "", `十进制 ${value} · 二进制 ${binary(value)} · 共 8 bit（1 字节）`)
        );
        inspector.append(makeElement("div", "byte-inspector-value", hex(value)), content);
      }
      function highlightCharacterBytes(charIndex) {
        $$(".memory-byte").forEach(button => button.classList.toggle("char-active", Number(button.dataset.charIndex) === charIndex));
      }
      function renderUtf8Recipe(record) {
        if (!record) {
          $("#recipeCharLabel").textContent = "等待输入";
          $("#recipeCodepointBits").textContent = "—";
          clearNode($("#recipeByteLines"));
          $("#recipeNote").textContent = "输入文字后，这里会把所选字符的 Unicode 码点拆解成 UTF-8 字节。";
          return;
        }
        const bytes = [...utf8Encoder.encode(record.char)];
        const cp = record.cp;
        const widths = { 1: 7, 2: 11, 3: 16, 4: 21 };
        const groupSizes = { 1: [7], 2: [5, 6, 6], 3: [4, 6, 6], 4: [3, 6, 6, 6] };
        const prefixes = { 1: ["0"], 2: ["110", "10"], 3: ["1110", "10", "10"], 4: ["11110", "10", "10", "10"] };
        const width = widths[bytes.length];
        const bits = binary(cp, width);
        const groups = [];
        let cursor = 0;
        groupSizes[bytes.length].forEach(size => { groups.push(bits.slice(cursor, cursor + size)); cursor += size; });
        $("#recipeCharLabel").textContent = `${record.char} · ${codePointLabel(cp)}`;
        $("#recipeCodepointBits").textContent = groups.join(" / ");
        const lines = $("#recipeByteLines");
        clearNode(lines);
        groups.forEach((group, index) => {
          const line = makeElement("div", "recipe-byte-line");
          line.append(makeElement("code", "", `${prefixes[bytes.length][index]} ${group}`), makeElement("code", "", `→ ${hex(bytes[index])}`));
          lines.append(line);
        });
        const descriptions = {
          1: "码点不超过 U+007F，直接放入 0xxxxxxx，因此 UTF-8 与 ASCII 的这一字节完全相同。",
          2: "码点需要 11 个有效位，按 5 + 6 分组，填入 110xxxxx 与 10xxxxxx 两个字节模板。",
          3: "码点需要 16 个二进制位，按 4 + 6 + 6 分组，填入一个起始字节和两个续字节。续字节都以 10 开头。",
          4: "这个码点位于 Unicode 补充平面，需要 21 个有效位，按 3 + 6 + 6 + 6 分组，编码为 4 字节。"
        };
        $("#recipeNote").textContent = descriptions[bytes.length] + ` 共 ${bytes.length} 字节。`;
      }
      function renderEncoding() {
        clearNode($("#encodingWarning"));
        const text = $("#unicodeInput").value;
        const encoding = $("#encodingSelect").value;
        const chars = Array.from(text);
        selectedUnicodeCharIndex = Math.max(0, Math.min(selectedUnicodeCharIndex, chars.length - 1));
        const tokens = $("#unicodeCharTokens");
        clearNode(tokens);
        chars.forEach((char, index) => {
          const cp = char.codePointAt(0);
          const button = makeElement("button", "character-token" + (index === selectedUnicodeCharIndex ? " active" : ""));
          button.type = "button";
          button.append(makeElement("strong", "", visibleCharacter(cp)), makeElement("span", "", codePointLabel(cp)));
          button.addEventListener("click", () => {
            selectedUnicodeCharIndex = index;
            $$(".character-token").forEach((token, tokenIndex) => token.classList.toggle("active", tokenIndex === index));
            renderUtf8Recipe(currentEncodingRecords[index] || { char, cp });
            highlightCharacterBytes(index);
            const firstByte = $$(".memory-byte").find(byte => Number(byte.dataset.charIndex) === index);
            if (firstByte) selectByte($$(".memory-byte").indexOf(firstByte));
          });
          tokens.append(button);
        });
        if (!chars.length) tokens.append(makeElement("div", "empty-state", "输入文字后开始编码实验。"));

        if (encoding === "gbk" && !gbkMap) {
          currentEncodingRecords = chars.map(char => ({ char, cp: char.codePointAt(0), bytes: null }));
          $("#encodingSummary").textContent = gbkLoadError || "首次使用 GBK，正在准备本地字符映射…";
          clearNode($("#memoryStrip")).append(makeElement("div", "loading-note", gbkLoadError || "请稍候，通常只需一秒。"));
          renderUtf8Recipe(currentEncodingRecords[selectedUnicodeCharIndex]);
          if (!gbkLoadError) ensureGbkMap().then(renderEncoding).catch(() => renderEncoding());
          return;
        }

        currentEncodingRecords = chars.map(char => encodeRecord(char, encoding));
        const validRecords = currentEncodingRecords.filter(record => record.bytes);
        const totalBytes = validRecords.reduce((sum, record) => sum + record.bytes.length, 0);
        const missing = currentEncodingRecords.filter(record => !record.bytes);
        const summary = $("#encodingSummary");
        clearNode(summary);
        const left = makeElement("span");
        left.append(makeElement("strong", "", encodingName(encoding)), document.createTextNode(` · ${chars.length} 个 Unicode 码点 · 实际存储 ${totalBytes} 字节（不含 BOM）`));
        summary.append(left, makeElement("span", "", `1 字节 = 8 bit${missing.length ? ` · ${missing.length} 个字符无法表示` : ""}`));
        const strip = $("#memoryStrip");
        clearNode(strip);
        let address = 0;
        currentEncodingRecords.forEach((record, charIndex) => {
          if (!record.bytes) return;
          record.bytes.forEach(value => {
            const addressLabel = address.toString(16).toUpperCase().padStart(4, "0");
            const button = makeElement("button", "memory-byte");
            button.type = "button";
            button.dataset.address = addressLabel;
            button.dataset.value = value;
            button.dataset.charIndex = charIndex;
            button.setAttribute("aria-label", `地址 ${addressLabel}，字节 ${hex(value)}，属于字符 ${record.char}`);
            button.append(makeElement("strong", "", hex(value)), makeElement("span", "", `${value} · ${visibleCharacter(record.cp)}`));
            button.addEventListener("click", () => selectByte($$(".memory-byte").indexOf(button)));
            strip.append(button);
            address++;
          });
        });
        if (!totalBytes) strip.append(makeElement("div", "loading-note", chars.length ? "没有可编码的字节。" : "字节会显示在这里。"));
        highlightCharacterBytes(selectedUnicodeCharIndex);
        selectedByteIndex = Math.min(selectedByteIndex, Math.max(0, totalBytes - 1));
        selectByte(selectedByteIndex);
        renderUtf8Recipe(currentEncodingRecords[selectedUnicodeCharIndex]);
        if (missing.length) {
          const warning = makeElement("div", "info-strip warning");
          warning.append(makeElement("span", "info-mark", "!"), makeElement("p", "", `${missing.map(record => `“${record.char}” ${codePointLabel(record.cp)}`).join("、")} 不在 GBK 字符集中，因此没有生成替代字节。可以改用 UTF-8 或 UTF-16。`));
          $("#encodingWarning").append(warning);
        }
      }
      $("#unicodeInput").addEventListener("input", () => {
        selectedUnicodeCharIndex = 0;
        selectedByteIndex = 0;
        renderEncoding();
      });
      $("#encodingSelect").addEventListener("change", () => { selectedByteIndex = 0; renderEncoding(); });
      renderEncoding();

      // 乱码实验：先统一用 UTF-8 编码，再切换解码器，保持原始字节不变。
      let mojibakeFixed = false;
      function updateMojibake() {
        const original = $("#mojibakeText").value;
        const bytes = utf8Encoder.encode(original);
        $("#mojibakeBytes").textContent = [...bytes].map(hex).join(" ") || "—";
        if (mojibakeFixed) {
          $("#mojibakeResult").textContent = original || "（空）";
          $("#mojibakeLabel").textContent = "已按 UTF-8 正确解码";
          return;
        }
        const wrongEncoding = $("#wrongEncoding").value;
        try {
          const decoder = new TextDecoder(wrongEncoding);
          $("#mojibakeResult").textContent = decoder.decode(bytes) || "（空）";
          $("#mojibakeLabel").textContent = `UTF-8 字节被误按 ${wrongEncoding === "gbk" ? "GBK" : "Latin-1"} 解读`;
        } catch (_) {
          $("#mojibakeResult").textContent = "当前浏览器不支持此解码方式";
        }
      }
      $("#mojibakeText").addEventListener("input", () => { mojibakeFixed = false; updateMojibake(); });
      $("#wrongEncoding").addEventListener("change", () => { mojibakeFixed = false; updateMojibake(); });
      $("#repairMojibake").addEventListener("click", () => { mojibakeFixed = true; updateMojibake(); toast("原始字节不变，换对解码方式即可"); });
      $("#remakeMojibake").addEventListener("click", () => { mojibakeFixed = false; updateMojibake(); });
      updateMojibake();

      // 课堂练习。
      let quizScore = 0;
      let quizAnswered = 0;
      function updateQuizStatus() {
        $("#quizScore").textContent = quizScore;
        $("#quizAnswered").textContent = quizAnswered;
        $("#quizProgress").style.width = `${quizAnswered / 6 * 100}%`;
        $("#quizMessage").textContent = quizAnswered === 6
          ? (quizScore === 6 ? "全部答对！你已经掌握字符编码的核心概念。" : `完成！答对 ${quizScore} 题，可点击“重新作答”再巩固一次。`)
          : "选择答案后会显示解析。可以回到上方工具验证。";
      }
      $$(".quiz-question").forEach(question => {
        $$(".quiz-option", question).forEach(option => option.addEventListener("click", () => {
          if (question.dataset.answered) return;
          question.dataset.answered = "true";
          const correct = option.dataset.option === question.dataset.answer;
          if (correct) quizScore++;
          quizAnswered++;
          $$(".quiz-option", question).forEach(item => {
            item.disabled = true;
            if (item.dataset.option === question.dataset.answer) item.classList.add("correct");
          });
          if (!correct) option.classList.add("wrong");
          $(".quiz-explanation", question).classList.add("show");
          updateQuizStatus();
        }));
      });
      $("#resetQuiz").addEventListener("click", () => {
        quizScore = 0;
        quizAnswered = 0;
        $$(".quiz-question").forEach(question => {
          delete question.dataset.answered;
          $(".quiz-explanation", question).classList.remove("show");
          $$(".quiz-option", question).forEach(option => {
            option.disabled = false;
            option.classList.remove("correct", "wrong");
          });
        });
        updateQuizStatus();
      });
    })();
  