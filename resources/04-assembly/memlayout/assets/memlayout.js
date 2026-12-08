/* memlayout.js —— 内存显示布局二：拖动滑块把线性内存折成调试器布局
   迁移自 .cache/originals/memlayout.html，保留 parseAddress / toHex / toHexByte /
   clamp / generateRandomBytes / syncGutterOffset / renderGrid 与全部事件绑定。
   唯一改动：gutter 与网格共用同一个滚动容器、行高由 CSS 固定，
   syncGutterOffset 不再测量行高，只负责把可能残留的偏移清零。 */

    const gridEl = document.getElementById('grid');
    const addrGutterEl = document.getElementById('addrGutter');

    const baseAddressInput = document.getElementById('baseAddress');
    const lengthInput = document.getElementById('length');
    const columnsRange = document.getElementById('columnsRange');
    const columnsLabel = document.getElementById('columnsLabel');

    const infoColumns = document.getElementById('infoColumns');
    const infoRows = document.getElementById('infoRows');
    const modeLabel = document.getElementById('modeLabel');

    const btnLinear = document.getElementById('btnLinear');
    const btnDebugger = document.getElementById('btnDebugger');
    const btnShuffle = document.getElementById('btnShuffle');

    /** 内存数据（字节值 0-255） */
    let memoryBytes = [];

    function parseAddress(inputValue) {
      const text = String(inputValue).trim();
      if (text.toLowerCase().startsWith('0x')) {
        const num = Number.parseInt(text.slice(2), 16);
        return Number.isFinite(num) && num >= 0 ? num >>> 0 : 0;
      }
      // 允许十进制
      const num = Number.parseInt(text, 10);
      return Number.isFinite(num) && num >= 0 ? num >>> 0 : 0;
    }

    function toHex(value, digits = 2) {
      return '0x' + (value >>> 0).toString(16).toUpperCase().padStart(digits, '0');
    }

    function toHexByte(value) {
      return (value & 0xff).toString(16).toUpperCase().padStart(2, '0');
    }

    function clamp(value, min, max) {
      return Math.max(min, Math.min(max, value));
    }

    function generateRandomBytes(count) {
      const arr = new Array(count);
      for (let i = 0; i < count; i++) {
        arr[i] = Math.floor(Math.random() * 256);
      }
      return arr;
    }

    function syncGutterOffset() {
      // 行高与单元格尺寸由 CSS 固定，gutter 与网格共用同一个滚动容器，
      // 两者天然对齐；这里只清掉可能残留的偏移，保留函数以维持原有调用点。
      addrGutterEl.style.marginTop = '0px';
    }

    function renderGrid() {
      const baseAddr = parseAddress(baseAddressInput.value);
      const total = clamp(Number(lengthInput.value) || 0, 1, 4096);
      const columns = clamp(Number(columnsRange.value) || 1, 1, 16);

      if (memoryBytes.length !== total) {
        if (memoryBytes.length < total) {
          memoryBytes = memoryBytes.concat(generateRandomBytes(total - memoryBytes.length));
        } else {
          memoryBytes.length = total;
        }
      }

      gridEl.style.setProperty('--columns', String(columns));

      // 渲染单元格
      gridEl.innerHTML = '';
      for (let i = 0; i < total; i++) {
        const cell = document.createElement('div');
        cell.className = 'byte' + ((i % 16 === 7) ? ' group-gap' : '');
        cell.textContent = toHexByte(memoryBytes[i]);
        const addr = baseAddr + i;
        cell.title = `地址 ${toHex(addr, 8)}\n值 0x${toHexByte(memoryBytes[i])}`;
        gridEl.appendChild(cell);
      }

      // 渲染左侧行首地址（与行对齐）
      const rows = Math.ceil(total / columns);
      addrGutterEl.innerHTML = '';
      for (let r = 0; r < rows; r++) {
        const lineAddr = baseAddr + r * columns;
        const addrDiv = document.createElement('div');
        addrDiv.className = 'addr';
        addrDiv.textContent = toHex(lineAddr, 8);
        addrGutterEl.appendChild(addrDiv);
      }

      infoColumns.textContent = String(columns);
      infoRows.textContent = String(rows);
      modeLabel.textContent = (columns === 16) ? '调试器（16/行）' : (columns === 1 ? '线性' : '折行');

      // 更新徽标显示
      columnsLabel.querySelector('strong').textContent = String(columns);

      // 渲染后同步左侧偏移，使首行对齐
      syncGutterOffset();
    }

    // 事件绑定
    baseAddressInput.addEventListener('input', renderGrid);
    lengthInput.addEventListener('input', () => {
      const total = clamp(Number(lengthInput.value) || 0, 1, 4096);
      lengthInput.value = String(total);
      // 长度变更后保持已有值，不足部分补随机
      renderGrid();
    });

    columnsRange.addEventListener('input', () => {
      renderGrid();
    });

    btnLinear.addEventListener('click', () => {
      columnsRange.value = '1';
      renderGrid();
    });

    btnDebugger.addEventListener('click', () => {
      columnsRange.value = '16';
      renderGrid();
    });

    btnShuffle.addEventListener('click', () => {
      const total = clamp(Number(lengthInput.value) || 0, 1, 4096);
      memoryBytes = generateRandomBytes(total);
      renderGrid();
    });

    window.addEventListener('resize', syncGutterOffset);
    window.addEventListener('scroll', syncGutterOffset, { passive: true });

    // 初始化
    memoryBytes = generateRandomBytes(Number(lengthInput.value));
    renderGrid();
