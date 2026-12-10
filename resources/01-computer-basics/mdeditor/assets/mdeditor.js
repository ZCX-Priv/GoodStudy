/*
 * Markdown 编辑器 —— 课件交互
 *
 * 来源：cmd.goodstudy.fun/mdeditor 的原内联脚本（存档 .cache\originals\mdeditor\index.html）。
 * 预览渲染与存档已改为调度式：原实现每次击键同步全量 parse + innerHTML + 写盘，
 * 长文档下 77 KB 单次约 100 ms，预览明显滞后。marked.parse 与输出内容保持原样。
 */

  // ---------- 渲染/存档调度参数 ----------
  // 大文档阈值：>= 32 KB 时单次全量 marked.parse + innerHTML 重排已超过一帧
  // （77 KB 实测约 100 ms/次），逐键重排会让输入延迟不断堆积；32 KB 以下单价低，
  // 逐帧渲染对用户无感，保持真正的实时。
  var LARGE_DOC_THRESHOLD = 32 * 1024;
  // 大文档尾随防抖窗口：打字过程中不重排，停手 120 ms 内一定补一次预览。
  var LARGE_DOC_DEBOUNCE_MS = 120;
  // 存档防抖：localStorage 是同步写盘，大文档每次击键写一次同样会占住主线程。
  var SAVE_DEBOUNCE_MS = 400;

  // Toolbar configuration
  const toolbarButtons = [
    { label: 'H1', action: 'heading1' },
    { label: 'H2', action: 'heading2' },
    { label: 'H3', action: 'heading3' },
    { type: 'sep' },
    { label: 'B', action: 'bold', title: '加粗' },
    { label: 'I', action: 'italic', title: '斜体' },
    { label: 'S', action: 'strikethrough', title: '删除线' },
    { type: 'sep' },
    { label: '🔗', action: 'link', title: '链接' },
    { label: '🖼', action: 'image', title: '图片' },
    { type: 'sep' },
    { label: '• 列表', action: 'ul', title: '无序列表' },
    { label: '1. 列表', action: 'ol', title: '有序列表' },
    { type: 'sep' },
    { label: '代码', action: 'code', title: '代码块' },
    { label: '表格', action: 'table', title: '表格' },
  ];

  const toolbar = document.getElementById('toolbar');
  const editor = document.getElementById('editor');

  toolbarButtons.forEach(btn => {
    if (btn.type === 'sep') {
      const sep = document.createElement('span');
      sep.className = 'sep';
      toolbar.appendChild(sep);
      return;
    }
    const button = document.createElement('button');
    button.textContent = btn.label;
    if (btn.title) button.title = btn.title;
    button.addEventListener('click', () => handleToolbarAction(btn.action));
    toolbar.appendChild(button);
  });

  function insertText(before, after) {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selected = editor.value.substring(start, end);
    const replacement = before + selected + after;
    editor.setRangeText(replacement, start, end, 'select');
    if (start === end) {
      editor.selectionStart = editor.selectionEnd = start + before.length;
    }
    editor.focus();
    // renderPreview() is called via the 'input' event listener
  }

  function handleToolbarAction(action) {
    switch (action) {
      case 'heading1': insertText('# ', ''); break;
      case 'heading2': insertText('## ', ''); break;
      case 'heading3': insertText('### ', ''); break;
      case 'bold': insertText('**', '**'); break;
      case 'italic': insertText('*', '*'); break;
      case 'strikethrough': insertText('~~', '~~'); break;
      case 'link': insertText('[', '](url)'); break;
      case 'image': insertText('![alt](', ')'); break;
      case 'ul': insertText('- ', ''); break;
      case 'ol': insertText('1. ', ''); break;
      case 'code':
        insertText('\n```\n', '\n```\n');
        break;
      case 'table':
        insertText('| 列1 | 列2 | 列3 |\n| --- | --- | --- |\n| 内容 | 内容 | 内容 |\n', '');
        break;
    }
  }

  // Marked.js: GFM enabled by default in v12+
  // Render preview
  var preview = document.getElementById('preview');
  var previewScroller = document.querySelector('.preview-wrap');

  var renderDirty = false;     // 有未渲染的输入
  var rafId = 0;               // 待执行的 rAF 句柄
  var tailTimer = 0;           // 尾随刷新兜底定时器（rAF 未触发时保证有一次渲染）
  var saveTimer = 0;           // 存档防抖定时器
  var lastRenderedText = null; // 上一次真正送进 marked.parse 的文本，用于去重

  function renderPreview() {
    var text = editor.value;
    // 去重：同一内容不重复解析（rAF 与兜底定时器可能先后醒来）
    if (text === lastRenderedText) return;
    var scrollTop = previewScroller ? previewScroller.scrollTop : 0;
    try {
      if (typeof marked !== 'undefined') {
        preview.innerHTML = marked.parse(text);
      } else {
        preview.innerHTML = '<p style="color:red;">marked.js 未加载</p>';
      }
    } catch (e) {
      preview.innerHTML = '<p style="color:red;">渲染出错: ' + e.message + '</p>';
    }
    lastRenderedText = text;
    // 全量替换 innerHTML 会把滚动容器夹回顶部，长文档下看起来像“没刷新”。
    // scrollTop 为 0 时无需写回：值本来就是顶部，写回反而会强制同步布局（实测 77 KB 下约 137 ms）。
    if (previewScroller && scrollTop) previewScroller.scrollTop = scrollTop;
  }

  // ---------- 渲染调度 ----------
  function cancelScheduledRender() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (tailTimer) {
      clearTimeout(tailTimer);
      tailTimer = 0;
    }
  }

  function flushRender() {
    cancelScheduledRender();
    if (!renderDirty) return;
    renderDirty = false;
    renderPreview();
  }

  function scheduleRender() {
    if (editor.value.length >= LARGE_DOC_THRESHOLD) {
      // 大文档：取消已排的帧任务，只留一个 120 ms 尾随窗口，连续输入不断顺延
      cancelScheduledRender();
      tailTimer = setTimeout(function () {
        tailTimer = 0;
        flushRender();
      }, LARGE_DOC_DEBOUNCE_MS);
      return;
    }
    // 小文档：同一帧内的多次输入只排一次 rAF
    if (!rafId) {
      rafId = requestAnimationFrame(function () {
        rafId = 0;
        flushRender();
      });
    }
    // 兜底：后台/隐藏标签页里 rAF 可能被节流或不触发，setTimeout 保证尾随刷新
    if (!tailTimer) {
      tailTimer = setTimeout(function () {
        tailTimer = 0;
        flushRender();
      }, LARGE_DOC_DEBOUNCE_MS);
    }
  }

  // LocalStorage auto-save
  const STORAGE_KEY = 'mdeditor-content';

  function saveContent() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = 0;
    }
    try {
      localStorage.setItem(STORAGE_KEY, editor.value);
    } catch (e) {
      // Storage full or unavailable — silently ignore
    }
  }

  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = 0;
      saveContent();
    }, SAVE_DEBOUNCE_MS);
  }

  function loadContent() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        editor.value = saved;
      } else {
        editor.value = '# 欢迎使用 Markdown 编辑器\n\n在左侧输入 Markdown，右侧**实时预览**。\n\n## 支持语法\n\n- **加粗** *斜体* ~~删除线~~\n- [链接](https://example.com)\n- 代码块\n- 表格\n\n```javascript\nconsole.log("Hello!");\n```\n\n| 功能 | 状态 |\n| --- | --- |\n| 实时渲染 | ✅ |\n| 自动保存 | ✅ |\n';
      }
    } catch (e) {
      // Ignore
    }
  }

  // input 事件只做常数时间的调度，重活全部留给 flush
  function handleInput() {
    renderDirty = true;
    scheduleRender();
    scheduleSave();
  }

  // Bind events
  editor.addEventListener('input', handleInput);

  // 切后台/关页兜底落盘，避免 400 ms 防抖窗口内丢内容
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      saveContent();
    } else if (renderDirty) {
      scheduleRender(); // 后台期间 rAF/定时器可能被节流，回前台补一次
    }
  });
  window.addEventListener('beforeunload', saveContent);

  // Initial load
  loadContent();
  renderPreview();
  saveContent();

  // Draggable divider (mouse + touch)
  const divider = document.getElementById('divider');
  const editorWrap = document.querySelector('.editor-wrap');
  const previewWrap = document.querySelector('.preview-wrap');
  let isDragging = false;

  function isHorizontalMode() { return window.innerWidth > 768; }

  function startDrag(e) {
    isDragging = true;
    divider.style.background = '#4a9';
    document.body.style.cursor = isHorizontalMode() ? 'col-resize' : 'row-resize';
    document.body.style.userSelect = 'none';
    e.preventDefault();
  }

  function onDrag(e) {
    if (!isDragging) return;
    const main = document.querySelector('.main');
    const rect = main.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    if (isHorizontalMode()) {
      const pct = ((clientX - rect.left) / rect.width) * 100;
      if (pct >= 15 && pct <= 85) {
        editorWrap.style.flex = pct.toString();
        previewWrap.style.flex = (100 - pct).toString();
      }
    } else {
      const pct = ((clientY - rect.top) / rect.height) * 100;
      if (pct >= 15 && pct <= 85) {
        editorWrap.style.flex = pct.toString();
        previewWrap.style.flex = (100 - pct).toString();
      }
    }
  }

  function endDrag() {
    if (!isDragging) return;
    isDragging = false;
    divider.style.background = '#ddd';
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }

  divider.addEventListener('mousedown', startDrag);
  divider.addEventListener('touchstart', startDrag, { passive: false });
  document.addEventListener('mousemove', onDrag);
  document.addEventListener('touchmove', onDrag, { passive: false });
  document.addEventListener('mouseup', endDrag);
  document.addEventListener('touchend', endDrag);
  document.addEventListener('mouseleave', endDrag);
  