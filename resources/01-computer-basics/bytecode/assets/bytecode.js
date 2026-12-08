/*
 * HexView 文件查看器 —— 课件交互
 *
 * 来源：cmd.goodstudy.fun/bytecode 的原内联脚本（存档 .cache/originals/bytecode.html）。
 * 逻辑一行未改，只搬了位置。
 */

    (() => {
      "use strict";

      const ROW_HEIGHT = 30;
      const BYTES_PER_ROW = 16;
      const OVERSCAN_ROWS = 10;
      // 避免浏览器对超高元素的限制；超大文件会按比例映射滚动位置。
      const MAX_SCROLL_HEIGHT = 2000000;
      // 视口尺寸异常（布局被任何样式撑开）时的防御上限：正常视口只算 20 行上下。
      const MAX_VISIBLE_ROWS = 200;

      const el = {
        fileInput: document.getElementById("fileInput"),
        fileName: document.getElementById("fileName"),
        fileMeta: document.getElementById("fileMeta"),
        openBtn: document.getElementById("openBtn"),
        closeBtn: document.getElementById("closeBtn"),
        dropZone: document.getElementById("dropZone"),
        dropOverlay: document.getElementById("dropOverlay"),
        viewer: document.getElementById("viewer"),
        offsetInput: document.getElementById("offsetInput"),
        goBtn: document.getElementById("goBtn"),
        firstBtn: document.getElementById("firstBtn"),
        prevBtn: document.getElementById("prevBtn"),
        nextBtn: document.getElementById("nextBtn"),
        lastBtn: document.getElementById("lastBtn"),
        scrollArea: document.getElementById("scrollArea"),
        scrollSpace: document.getElementById("scrollSpace"),
        rows: document.getElementById("rows"),
        rangeInfo: document.getElementById("rangeInfo"),
        selectionInfo: document.getElementById("selectionInfo"),
        toast: document.getElementById("toast")
      };

      const state = {
        file: null,
        rowCount: 0,
        offsetDigits: 8,
        startRow: 0,
        visibleRows: 1,
        chunkStart: -1,
        chunkEnd: -1,
        chunk: new Uint8Array(0),
        selectedOffset: -1,
        renderVersion: 0,
        // 当前已绘制的行区间，用于跳过重复绘制
        drawnStart: -1,
        drawnEnd: -1,
        drawnSelected: -1
      };

      let scrollFrame = 0;
      let resizeFrame = 0;
      let lastViewportWidth = -1;
      let lastViewportHeight = -1;
      let dragDepth = 0;
      let toastTimer = 0;

      // 行池：滚动时只改文本，不重建 DOM
      const rowPool = [];
      const rowSpares = [];

      function formatSize(bytes) {
        if (bytes === 0) return "0 B";
        const units = ["B", "KB", "MB", "GB", "TB"];
        const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
        const value = bytes / Math.pow(1024, index);
        return `${value.toFixed(index === 0 || value >= 100 ? 0 : value >= 10 ? 1 : 2)} ${units[index]}`;
      }

      function formatHex(value) {
        return "0x" + value.toString(16).toUpperCase().padStart(state.offsetDigits, "0");
      }

      function showToast(message) {
        clearTimeout(toastTimer);
        el.toast.textContent = message;
        el.toast.hidden = false;
        toastTimer = setTimeout(() => { el.toast.hidden = true; }, 3200);
      }

      function openFilePicker() {
        el.fileInput.click();
      }

      function openFile(file) {
        if (!file) return;

        state.renderVersion++;
        state.file = file;
        state.rowCount = Math.ceil(file.size / BYTES_PER_ROW);
        state.offsetDigits = Math.max(8, Math.max(0, file.size - 1).toString(16).length);
        state.startRow = 0;
        state.chunkStart = -1;
        state.chunkEnd = -1;
        state.chunk = new Uint8Array(0);
        state.selectedOffset = -1;

        document.documentElement.style.setProperty("--offset-width", `${state.offsetDigits * 8 + 28}px`);
        el.fileName.textContent = file.name || "未命名文件";
        el.fileName.title = file.name || "未命名文件";
        el.fileMeta.textContent = `${formatSize(file.size)} · ${file.size.toLocaleString("zh-CN")} 字节`;
        el.offsetInput.value = "0x0";
        el.selectionInfo.textContent = "点击字节查看详情";
        clearRows();
        el.dropZone.hidden = true;
        el.viewer.hidden = false;
        // 必须在显示之后再复位：display:none 期间 scrollTop 读写无效，
        // 重新显示时浏览器会恢复上一次的滚动偏移。
        el.scrollArea.scrollTop = 0;
        el.scrollArea.scrollLeft = 0;
        el.closeBtn.hidden = false;
        el.dropOverlay.hidden = true;
        dragDepth = 0;
        lastViewportWidth = -1;
        lastViewportHeight = -1;

        updateScrollHeight();
        updateNavigation();
        requestAnimationFrame(render);
      }

      function closeFile() {
        state.renderVersion++;
        state.file = null;
        state.rowCount = 0;
        state.chunk = new Uint8Array(0);
        state.selectedOffset = -1;
        el.fileInput.value = "";
        el.fileName.textContent = "尚未打开文件";
        el.fileName.removeAttribute("title");
        el.fileMeta.textContent = "支持任意文件类型";
        clearRows();
        el.scrollSpace.style.height = "0px";
        el.viewer.hidden = true;
        el.dropZone.hidden = false;
        el.closeBtn.hidden = true;
        el.toast.hidden = true;
        lastViewportWidth = -1;
        lastViewportHeight = -1;
        if (resizeFrame) {
          cancelAnimationFrame(resizeFrame);
          resizeFrame = 0;
        }
      }

      function isNaturalScroll() {
        return state.rowCount * ROW_HEIGHT <= MAX_SCROLL_HEIGHT;
      }

      function updateScrollHeight() {
        if (!state.file) return;
        const contentHeight = state.rowCount * ROW_HEIGHT;
        el.scrollSpace.style.height = `${Math.min(contentHeight, MAX_SCROLL_HEIGHT)}px`;
      }

      function getVisibleRows(viewportHeight) {
        const height = typeof viewportHeight === "number" ? viewportHeight : el.scrollArea.clientHeight;
        return Math.max(1, Math.min(MAX_VISIBLE_ROWS, Math.ceil(height / ROW_HEIGHT) + 1));
      }

      function getMaxStartRow(visibleRows) {
        const rows = typeof visibleRows === "number" ? visibleRows : getVisibleRows();
        return Math.max(0, state.rowCount - rows);
      }

      function render() {
        const file = state.file;
        if (!file) return;

        if (file.size === 0) {
          state.startRow = 0;
          el.rows.style.transform = "translateY(0px)";
          clearRows();
          const empty = document.createElement("div");
          empty.className = "empty-file";
          empty.textContent = "这是一个空文件（0 字节）";
          el.rows.appendChild(empty);
          el.rangeInfo.textContent = "文件大小：0 字节";
          updateNavigation(1);
          return;
        }

        // 同一帧只读一次布局，后面全部用局部变量，避免写后读触发强制同步布局。
        const viewportHeight = el.scrollArea.clientHeight;
        const scrollHeight = el.scrollArea.scrollHeight;
        const scrollTop = el.scrollArea.scrollTop;

        state.visibleRows = getVisibleRows(viewportHeight);
        const maxStartRow = getMaxStartRow(state.visibleRows);
        const maxScrollTop = Math.max(0, scrollHeight - viewportHeight);
        const natural = isNaturalScroll();

        if (natural) {
          state.startRow = Math.min(maxStartRow, Math.floor(scrollTop / ROW_HEIGHT));
        } else {
          const ratio = maxScrollTop === 0 ? 0 : scrollTop / maxScrollTop;
          state.startRow = Math.min(maxStartRow, Math.max(0, Math.round(ratio * maxStartRow)));
        }

        const renderStart = Math.max(0, state.startRow - OVERSCAN_ROWS);
        const renderEnd = Math.min(state.rowCount, state.startRow + state.visibleRows + OVERSCAN_ROWS);
        const byteStart = renderStart * BYTES_PER_ROW;
        const byteEnd = Math.min(file.size, renderEnd * BYTES_PER_ROW);
        const top = natural
          ? renderStart * ROW_HEIGHT
          : Math.max(0, scrollTop - (state.startRow - renderStart) * ROW_HEIGHT);

        el.rows.style.transform = `translateY(${top}px)`;
        updateRangeInfo();
        updateNavigation(state.visibleRows);

        if (byteStart === state.chunkStart && byteEnd === state.chunkEnd) {
          // 字节区间没变：drawRows 内部会按已绘制区间跳过，只更新位移
          drawRows(renderStart, renderEnd, state.chunk);
          return;
        }

        const version = ++state.renderVersion;
        file.slice(byteStart, byteEnd).arrayBuffer().then(buffer => {
          if (version !== state.renderVersion || file !== state.file) return;
          state.chunkStart = byteStart;
          state.chunkEnd = byteEnd;
          state.chunk = new Uint8Array(buffer);
          drawRows(renderStart, renderEnd, state.chunk);
        }).catch(error => {
          if (version !== state.renderVersion) return;
          showToast(`读取文件失败：${error.message || "请重新选择文件"}`);
        });
      }

      // 一行固定建 16 组 span，后续只换文本；不足 16 字节的尾行把多余 span 隐藏。
      function createRow() {
        const root = document.createElement("div");
        root.className = "hex-row";

        const offsetElement = document.createElement("div");
        offsetElement.className = "offset";

        const bytesElement = document.createElement("div");
        bytesElement.className = "bytes";
        const asciiElement = document.createElement("div");
        asciiElement.className = "ascii";

        const byteElements = [];
        const asciiElements = [];
        for (let column = 0; column < BYTES_PER_ROW; column++) {
          const byteElement = document.createElement("span");
          byteElement.className = "byte";
          byteElement.hidden = true;
          bytesElement.appendChild(byteElement);
          byteElements.push(byteElement);

          const asciiChar = document.createElement("span");
          asciiChar.className = "ascii-char";
          asciiChar.hidden = true;
          asciiElement.appendChild(asciiChar);
          asciiElements.push(asciiChar);
        }

        root.append(offsetElement, bytesElement, asciiElement);
        return { root, offsetElement, byteElements, asciiElements };
      }

      function clearRows() {
        rowPool.length = 0;
        rowSpares.length = 0;
        state.drawnStart = -1;
        state.drawnEnd = -1;
        state.drawnSelected = -1;
        while (el.rows.firstChild) el.rows.removeChild(el.rows.firstChild);
      }

      function ensureRowPool(count) {
        while (rowPool.length < count) {
          const row = rowSpares.length ? rowSpares.pop() : createRow();
          row.root.hidden = false;
          rowPool.push(row);
          el.rows.appendChild(row.root);
        }
        while (rowPool.length > count) {
          const row = rowPool.pop();
          if (row.root.parentNode === el.rows) el.rows.removeChild(row.root);
          rowSpares.push(row);
        }
      }

      function drawRows(renderStart, renderEnd, bytes) {
        // 行区间与选中项都没变时，DOM 内容完全一致，无需重绘。
        if (renderStart === state.drawnStart && renderEnd === state.drawnEnd && state.selectedOffset === state.drawnSelected) {
          return;
        }

        const rowCount = Math.max(0, renderEnd - renderStart);
        const fileSize = state.file.size;
        const selectedOffset = state.selectedOffset;
        const chunkBase = renderStart * BYTES_PER_ROW;

        ensureRowPool(rowCount);

        for (let index = 0; index < rowCount; index++) {
          const row = rowPool[index];
          const offset = (renderStart + index) * BYTES_PER_ROW;
          const count = Math.min(BYTES_PER_ROW, fileSize - offset);
          row.offsetElement.textContent = offset.toString(16).toUpperCase().padStart(state.offsetDigits, "0");

          for (let column = 0; column < BYTES_PER_ROW; column++) {
            const byteElement = row.byteElements[column];
            const asciiElement = row.asciiElements[column];

            if (column >= count) {
              if (!byteElement.hidden) {
                byteElement.hidden = true;
                asciiElement.hidden = true;
                byteElement.textContent = "";
                asciiElement.textContent = "";
              }
              continue;
            }

            const absoluteOffset = offset + column;
            const value = bytes[absoluteOffset - chunkBase];
            const selected = absoluteOffset === selectedOffset;
            const printable = value >= 0x20 && value <= 0x7E;

            byteElement.hidden = false;
            asciiElement.hidden = false;
            // 必须整段重置 className，否则上一屏的 selected / non-printable 会残留
            byteElement.className = selected ? "byte selected" : "byte";
            byteElement.dataset.byteIndex = absoluteOffset;
            byteElement.textContent = value.toString(16).toUpperCase().padStart(2, "0");

            asciiElement.className = (printable ? "ascii-char" : "ascii-char non-printable") + (selected ? " selected" : "");
            asciiElement.dataset.byteIndex = absoluteOffset;
            asciiElement.textContent = printable ? String.fromCharCode(value) : ".";
          }
        }

        state.drawnStart = renderStart;
        state.drawnEnd = renderEnd;
        state.drawnSelected = selectedOffset;
      }

      function updateRangeInfo() {
        if (!state.file || state.file.size === 0) return;
        const first = state.startRow * BYTES_PER_ROW;
        const last = Math.min(state.file.size, (state.startRow + state.visibleRows) * BYTES_PER_ROW) - 1;
        el.rangeInfo.textContent = `显示 ${formatHex(first)} – ${formatHex(last)} · 共 ${state.file.size.toLocaleString("zh-CN")} 字节`;
      }

      function updateNavigation(visibleRows) {
        const disabled = !state.file || state.file.size === 0;
        const maxStartRow = getMaxStartRow(visibleRows);
        el.goBtn.disabled = disabled;
        el.offsetInput.disabled = disabled;
        el.firstBtn.disabled = disabled || state.startRow === 0;
        el.prevBtn.disabled = disabled || state.startRow === 0;
        el.nextBtn.disabled = disabled || state.startRow >= maxStartRow;
        el.lastBtn.disabled = disabled || state.startRow >= maxStartRow;
      }

      function jumpToRow(row) {
        if (!state.file || state.file.size === 0) return;
        const maxStartRow = getMaxStartRow();
        const targetRow = Math.max(0, Math.min(maxStartRow, row));
        let top;

        if (isNaturalScroll()) {
          top = targetRow * ROW_HEIGHT;
        } else {
          const maxScrollTop = Math.max(0, el.scrollArea.scrollHeight - el.scrollArea.clientHeight);
          top = maxStartRow === 0 ? 0 : targetRow / maxStartRow * maxScrollTop;
        }

        el.scrollArea.scrollTop = top;
        render();
      }

      function jumpToOffset() {
        if (!state.file) return;
        const input = el.offsetInput.value.trim();
        if (!/^(?:0x)?[0-9a-fA-F]+$/.test(input)) {
          showToast("请输入有效的十六进制偏移地址，例如 0x1A0");
          return;
        }

        const offset = Number.parseInt(input.replace(/^0x/i, ""), 16);
        if (!Number.isSafeInteger(offset) || offset < 0 || offset >= state.file.size) {
          showToast(`偏移超出范围，有效地址为 0x0 – ${formatHex(Math.max(0, state.file.size - 1))}`);
          return;
        }

        state.selectedOffset = offset;
        updateSelectionInfo(offset);
        jumpToRow(Math.floor(offset / BYTES_PER_ROW));
        el.offsetInput.value = formatHex(offset);
      }

      function updateSelectionInfo(offset) {
        if (!state.file || offset < 0 || offset >= state.file.size) return;

        const showValue = value => {
          const printable = value >= 0x20 && value <= 0x7E;
          const ascii = printable ? String.fromCharCode(value) : "不可打印";
          el.selectionInfo.textContent = `偏移 ${formatHex(offset)} · HEX ${value.toString(16).toUpperCase().padStart(2, "0")} · DEC ${value} · ASCII ${ascii}`;
        };

        if (offset >= state.chunkStart && offset < state.chunkEnd) {
          showValue(state.chunk[offset - state.chunkStart]);
        } else {
          state.file.slice(offset, offset + 1).arrayBuffer().then(buffer => {
            if (state.file && state.selectedOffset === offset) showValue(new Uint8Array(buffer)[0]);
          }).catch(() => showToast("无法读取所选字节"));
        }
      }

      el.openBtn.addEventListener("click", openFilePicker);
      el.dropZone.addEventListener("click", openFilePicker);
      el.dropZone.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openFilePicker();
        }
      });
      el.closeBtn.addEventListener("click", closeFile);

      el.fileInput.addEventListener("change", () => {
        if (el.fileInput.files.length) openFile(el.fileInput.files[0]);
      });

      function hasDraggedFiles(event) {
        return Array.from(event.dataTransfer?.types || []).includes("Files");
      }

      document.addEventListener("dragenter", event => {
        if (!hasDraggedFiles(event)) return;
        event.preventDefault();
        dragDepth++;
        el.dropOverlay.hidden = false;
      });

      document.addEventListener("dragover", event => {
        if (!hasDraggedFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      });

      document.addEventListener("dragleave", event => {
        if (!hasDraggedFiles(event)) return;
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) el.dropOverlay.hidden = true;
      });

      document.addEventListener("drop", event => {
        if (!hasDraggedFiles(event)) return;
        event.preventDefault();
        dragDepth = 0;
        el.dropOverlay.hidden = true;
        if (event.dataTransfer.files.length) openFile(event.dataTransfer.files[0]);
      });

      window.addEventListener("blur", () => {
        dragDepth = 0;
        el.dropOverlay.hidden = true;
      });

      el.scrollArea.addEventListener("scroll", () => {
        if (scrollFrame) return;
        scrollFrame = requestAnimationFrame(() => {
          scrollFrame = 0;
          render();
        });
      }, { passive: true });

      el.rows.addEventListener("click", event => {
        const target = event.target.closest("[data-byte-index]");
        if (!target || !state.file) return;
        const offset = Number(target.dataset.byteIndex);
        state.selectedOffset = offset;
        el.rows.querySelectorAll(".selected").forEach(node => node.classList.remove("selected"));
        el.rows.querySelectorAll(`[data-byte-index="${offset}"]`).forEach(node => node.classList.add("selected"));
        updateSelectionInfo(offset);
      });

      el.goBtn.addEventListener("click", jumpToOffset);
      el.offsetInput.addEventListener("keydown", event => {
        if (event.key === "Enter") jumpToOffset();
      });
      el.firstBtn.addEventListener("click", () => jumpToRow(0));
      el.prevBtn.addEventListener("click", () => jumpToRow(state.startRow - Math.max(1, state.visibleRows - 1)));
      el.nextBtn.addEventListener("click", () => jumpToRow(state.startRow + Math.max(1, state.visibleRows - 1)));
      el.lastBtn.addEventListener("click", () => jumpToRow(getMaxStartRow()));

      el.scrollArea.addEventListener("keydown", event => {
        if (event.ctrlKey && event.key === "Home") {
          event.preventDefault();
          jumpToRow(0);
        } else if (event.ctrlKey && event.key === "End") {
          event.preventDefault();
          jumpToRow(getMaxStartRow());
        }
      });

      // 尺寸变化合并到下一帧，且尺寸没变就不重排/重绘。
      function syncViewport() {
        if (!state.file || resizeFrame) return;
        resizeFrame = requestAnimationFrame(() => {
          resizeFrame = 0;
          if (!state.file) return;
          const width = el.scrollArea.clientWidth;
          const height = el.scrollArea.clientHeight;
          if (width === lastViewportWidth && height === lastViewportHeight) return;
          lastViewportWidth = width;
          lastViewportHeight = height;
          updateScrollHeight();
          render();
        });
      }

      if ("ResizeObserver" in window) {
        new ResizeObserver(syncViewport).observe(el.scrollArea);
      } else {
        window.addEventListener("resize", syncViewport);
      }
    })();
  