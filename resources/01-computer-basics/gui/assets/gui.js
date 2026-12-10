/*! goodstudy:chrome60-downgraded */
"use strict";
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const paths = { layout: "M3 4h18v16H3zM3 9h18M9 9v11", grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z", cursor: "m4 3 6 18 3-7 7-3Z M13 14l5 5", "check-square": "M9 11l3 3 8-9M20 12v8H4V4h11", book: "M12 5v16M12 5C9 2 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-2-10 1", help: "M9 9a3 3 0 1 1 4 2.8V14M12 17h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0", sparkles: "m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5ZM20 2v4M18 4h4", flag: "M5 21V3c5-3 9 3 14 0v10c-5 3-9-3-14 0", reset: "M3 10a9 9 0 1 1 2 9M3 4v6h6", file: "M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h6", "file-plus": "M5 3h9l5 5v13H5zM14 3v6h5M12 12v6M9 15h6", folder: "M3 6h7l2 3h9v11H3ZM3 6V4h7l2 2h8v3", trash: "M3 6h18M5 6l1 15h12l1-15M9 6V3h6v3M10 10v7M14 10v7", window: "M3 4h18v16H3zM3 9h18M6 6.5h.1M9 6.5h.1", minus: "M5 12h14", maximize: "M5 5h14v14H5z", x: "m6 6 12 12M18 6 6 18", save: "M4 3h14l3 3v15H3V3h1M7 3v6h10V3M7 21v-8h10v8", undo: "M4 10h10a5 5 0 0 1 0 10M4 10l5-5M4 10l5 5", redo: "M20 10H10a5 5 0 0 0 0 10M20 10l-5-5M20 10l-5 5", "chevron-down": "m7 10 5 5 5-5", settings: "M9 3h6l1 3 3 1 3 5-3 5-3 1-1 3H9l-1-3-3-1-3-5 3-5 3-1ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0", check: "m5 12 4 4L19 6", mouse: "M12 8V4M5 8a7 7 0 0 1 14 0v8a7 7 0 0 1-14 0ZM5 10h14", message: "M3 4h18v13H9l-6 4ZM7 8h10M7 12h6", "arrow-up-right": "M6 18 18 6M6 6h12v12", "arrow-right": "M4 12h16m-6-6 6 6-6 6", leaf: "M4 20C0 3 12 3 21 3c0 13-6 19-17 17Zm0 0L15 9", search: "M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0", pin: "M12 22s8-8 8-14a8 8 0 0 0-16 0c0 6 8 14 8 14ZM15 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0", bulb: "M9 18h6M9 21h6M8 15c-7-6-3-13 4-13s11 7 4 13l-1 3H9Z", menu: "M4 6h16M4 12h16M4 18h16", toolbar: "M3 6h18v12H3ZM7 9v6M11 9v6M15 9v6M19 9v6", text: "M4 5h16M12 5v15M8 20h8", scroll: "M8 4h8v16H8ZM10 8h4v6h-4", status: "M3 5h18v15H3zM3 15h18M6 17.5h4", trophy: "M8 3h8v8a4 4 0 0 1-8 0ZM8 5H3v3a5 5 0 0 0 5 5M16 5h5v3a5 5 0 0 1-5 5M12 15v6M8 21h8" };
function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name] || paths.window}"/></svg>`;
}
function hydrateIcons(root = document) {
  root.querySelectorAll("[data-icon]").forEach((e) => {
    e.innerHTML = icon(e.dataset.icon);
  });
}
const lessons = [
  { id: "title", name: "标题栏", en: "Title bar", icon: "window", definition: "标题栏位于窗口的最上方，显示当前应用或文档的名称。它就像窗口的“名片”，让你知道自己正在使用什么。", location: "窗口顶部，菜单栏的上方。", try: "按住标题栏的空白区域并拖动，看看整个窗口如何跟着移动。", target: ".titlebar" },
  { id: "menu", name: "菜单栏", en: "Menu bar", icon: "menu", definition: "菜单栏把应用程序的命令按类别组织起来。点击“文件”“编辑”等菜单，可以找到更多相关操作。", location: "标题栏下方，以文字排列的一行。", try: "点击“文件”，观察下拉菜单；再点击“编辑”，比较它们提供的命令。", target: ".menu-bar" },
  { id: "toolbar", name: "工具栏", en: "Toolbar", icon: "toolbar", definition: "工具栏把常用命令变成直接可点的按钮。保存、撤销和文字格式等操作，都可以在这里快速完成。", location: "菜单栏下方，以小图标排列的一行。", try: "在笔记正文输入一句话，再点击保存图标，观察状态栏的变化。", target: ".toolbar" },
  { id: "content", name: "工作区", en: "Workspace", icon: "text", definition: "工作区是应用中完成主要任务的地方。不同应用的工作区各不相同：可以是文档、画布，也可以是数据表格。", location: "窗口中央，占据最大面积的区域。", try: "点击笔记正文，写下你的发现。试试工具栏中的 B 按钮，将正文加粗。", target: ".document-body" },
  { id: "scroll", name: "滚动条", en: "Scrollbar", icon: "scroll", definition: "当内容超过可视范围时，滚动条可以帮助你查看被隐藏的部分。滑块的位置能告诉你现在看到了哪里。", location: "工作区的右侧；某些系统会在滚动时才显示。", try: "把指针放进文档区域，滚动鼠标滚轮或触控板，找到文档最下面的句子。", target: ".document-body" },
  { id: "status", name: "状态栏", en: "Status bar", icon: "status", definition: "状态栏用简短的信息告诉你当前发生了什么，例如文档是否已保存、文字数量和显示比例。它是应用的“信息播报员”。", location: "窗口的最底部，工作区下方。", try: "修改笔记正文，再点击保存。对比“未保存”和“已保存”，并留意字数变化。", target: ".statusbar" },
  { id: "controls", name: "窗口控制", en: "Window controls", icon: "maximize", definition: "这里的三个按钮依次是最小化、最大化和关闭。最小化会隐藏窗口并保留任务栏入口；最大化会扩展窗口；关闭会关闭当前窗口。", location: "本课件采用的 Windows 风格窗口右上角。", try: "点击“−”最小化窗口，再点击底部任务栏的文档图标恢复它。", target: ".window-controls" },
  { id: "dialog", name: "对话框", en: "Dialog box", icon: "message", definition: "对话框用于完成一个具体的任务，例如输入信息、选择设置或确认操作。本课件的模态对话框关闭前，不能操作后面的窗口。", location: "点击工具栏最右侧的设置图标后，在页面中央出现。", try: "打开设置对话框，修改文档名称，再试试“应用设置”与“取消”的区别。", target: "#settingsButton" }
];
let stored = {}, storageAvailable = true;
try {
  stored = JSON.parse(localStorage.getItem("gui-lab-v1") || "{}") || {};
} catch (e) {
  storageAvailable = false;
}
let learned = new Set(Array.isArray(stored.learned) ? stored.learned.filter((v) => lessons.some((l) => l.id === v)) : []), activeLesson = "title", view = "explore";
let documentName = typeof stored.name === "string" ? stored.name.slice(0, 30) : "我的学习笔记", docFont = [11, 13, 16].includes(stored.font) ? stored.font : 11, showWords = stored.words !== false;
let savedText = typeof stored.note === "string" ? stored.note : null;
if (savedText !== null) $("#editor").value = savedText;
let history = [$("#editor").value], historyIndex = 0, menuOpen = null, drag = null, offset = { x: 0, y: 0 }, toastTimer;
function persist() {
  try {
    localStorage.setItem("gui-lab-v1", JSON.stringify({ learned: [...learned], note: savedText, name: documentName, font: docFont, words: showWords }));
    return true;
  } catch (e) {
    storageAvailable = false;
    $("#progressCopy").textContent = "浏览器未允许存储，进度仅在本次打开期间保留。";
    return false;
  }
}
function toast(message) {
  $("#toast").textContent = message;
  $("#toast").classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 3500);
}
function progress() {
  $("#learnCount").textContent = `${learned.size} / 8`;
  $("#learnProgress").style.width = `${learned.size / 8 * 100}%`;
  if (storageAvailable) $("#progressCopy").textContent = learned.size === 8 ? "全部探索完成，去挑战一下吧。" : learned.size ? `已认识 ${learned.size} 个元素，继续发现吧。` : "每一次探索，都是新的发现。";
  $$("[data-lesson]").forEach((b) => b.classList.toggle("done", learned.has(b.dataset.lesson)));
}
function highlight() {
  $$(".region").forEach((e) => e.classList.remove("selected"));
  const l = lessons.find((l2) => l2.id === activeLesson);
  $(l.target).classList.add("selected");
  $("#documentBody").classList.toggle("scroll-selected", activeLesson === "scroll");
  $("#documentBody").dataset.label = activeLesson === "scroll" ? "05 滚动条" : "04 工作区";
  $$("[data-lesson]").forEach((b) => b.classList.toggle("active", b.dataset.lesson === activeLesson));
}
function selectLesson(id) {
  activeLesson = id;
  highlight();
  if (view === "explore") renderLesson();
}
function renderLesson() {
  const l = lessons.find((l2) => l2.id === activeLesson), i = lessons.indexOf(l);
  $("#inspector").innerHTML = `<div class="panel-eyebrow"><span>ELEMENT INSPECTOR</span><span>元素 ${String(i + 1).padStart(2, "0")} / 08</span></div><div><div class="lesson-symbol">${icon(l.icon)}</div><h2>${l.name}</h2><div class="english-name">${l.en}</div></div><p class="definition">${l.definition}</p><div class="detail-label">${icon("pin")}在哪里</div><p class="location">${l.location}</p><div class="try-box"><div class="detail-label">${icon("bulb")}动手试一试</div><p>${l.try}</p>${l.id === "dialog" ? '<button class="secondary" id="tryDialog" style="margin-top:10px;font-size:10px">打开设置对话框 ↗</button>' : ""}</div><div class="lesson-footer"><button class="primary full" id="markLearned">${icon("check")}${learned.has(l.id) ? "已掌握 · 再次巩固" : "我已掌握"}</button><button class="next-lesson" id="nextLesson">${i === 7 ? "返回第一个元素" : "下一个：" + lessons[i + 1].name}${icon("arrow-right")}</button></div>`;
  $("#markLearned").onclick = () => {
    learned.add(l.id);
    persist();
    progress();
    renderLesson();
    toast(`已记录：${l.name} · ${learned.size}/8 个元素`);
  };
  $("#nextLesson").onclick = () => selectLesson(lessons[(i + 1) % 8].id);
  if ($("#tryDialog")) $("#tryDialog").onclick = openSettings;
}
function applySettings() {
  $("#windowName").textContent = documentName;
  $("#editor").style.fontSize = docFont + "px";
  $("#wordCount").hidden = !showWords;
  updateCount();
}
function updateCount() {
  $("#wordCount").textContent = $("#editor").value.replace(/\s/g, "").length + " 字";
}
function dirty() {
  $("#saveStatus").textContent = "● 未保存";
  updateCount();
}
function saveDoc() {
  savedText = $("#editor").value;
  const ok = persist();
  $("#saveStatus").innerHTML = icon("check") + (ok ? "已保存到此浏览器" : "本次会话已保存");
  toast(ok ? "笔记已保存到当前浏览器。" : "浏览器未允许存储，笔记仅在本次会话保留。");
}
function restoreSaved() {
  if (savedText === null) {
    toast("还没有保存过笔记，请先输入内容并保存。");
    return;
  }
  $("#editor").value = savedText;
  history = [$("#editor").value];
  historyIndex = 0;
  updateCount();
  $("#saveStatus").textContent = storageAvailable ? "已打开保存的笔记" : "已打开本次会话的笔记";
  toast("已打开最近保存的笔记。");
}
function showWindow() {
  $("#appWindow").hidden = false;
  $("#closedHint").hidden = true;
  $("#taskApp").classList.add("active");
}
function hideWindow(state) {
  $("#appWindow").hidden = true;
  $("#closedHint").hidden = false;
  $("#taskApp").classList.remove("active");
  $("#closedMessage").innerHTML = state === "minimized" ? "窗口已最小化，程序仍在运行。<br>点击任务栏的文档图标恢复窗口。" : "模拟窗口已关闭。<br>点击下方按钮，重新打开学习笔记。";
  closeMenu();
}
function resetWindow() {
  showWindow();
  $("#appWindow").classList.remove("maximized");
  $("#maximize").setAttribute("aria-label", "最大化");
  $("#maximize").title = "最大化";
  offset = { x: 0, y: 0 };
  $("#appWindow").style.transform = "";
  closeMenu();
  $("#documentBody").scrollTop = 0;
}
function openSettings() {
  closeMenu();
  $("#docName").setCustomValidity("");
  $("#docName").value = documentName;
  $("#fontSize").value = String(docFont);
  $("#showWordCount").checked = showWords;
  if (view === "explore") selectLesson("dialog");
  $("#settingsDialog").showModal();
}
function closeMenu() {
  $("#dropdown").hidden = true;
  $$(".menu-trigger[aria-expanded]").forEach((b) => b.setAttribute("aria-expanded", "false"));
  menuOpen = null;
}
const menus = { file: [["新建文档", "new"], ["打开已保存笔记", "open"], ["保存文档", "save"], ["文档设置", "settings"]], edit: [["撤销输入", "undo"], ["重做输入", "redo"], ["选中正文", "select"]], view: [["放大正文", "zoomIn"], ["缩小正文", "zoomOut"], ["恢复默认字号", "zoomReset"]] };
function toggleMenu(type, button) {
  if (menuOpen === type) {
    closeMenu();
    return;
  }
  closeMenu();
  menuOpen = type;
  button.setAttribute("aria-expanded", "true");
  const d = $("#dropdown");
  d.innerHTML = menus[type].map(([name, action]) => `<button role="menuitem" data-command="${action}">${name}${action === "save" ? "<small>Ctrl S</small>" : ""}</button>`).join("");
  d.style.left = Math.min(button.offsetLeft, Math.max(0, $(".menu-bar").clientWidth - 175)) + "px";
  d.hidden = false;
  d.querySelectorAll("button").forEach((b) => b.onclick = () => {
    runCommand(b.dataset.command);
    closeMenu();
  });
  if (type === "file" || type === "edit") signal(type);
}
function changeHistory(delta) {
  const next = historyIndex + delta;
  if (next < 0 || next >= history.length) {
    toast(delta < 0 ? "没有更早的输入可以撤销。" : "没有待重做的输入。");
    return;
  }
  historyIndex = next;
  $("#editor").value = history[next];
  dirty();
}
function recordHistory() {
  history = history.slice(0, historyIndex + 1);
  history.push($("#editor").value);
  if (history.length > 100) history.shift();
  historyIndex = history.length - 1;
}
function runCommand(command) {
  if (command === "save") saveDoc();
  else if (command === "new") $("#confirmDialog").showModal();
  else if (command === "open") restoreSaved();
  else if (command === "settings") openSettings();
  else if (command === "undo") changeHistory(-1);
  else if (command === "redo") changeHistory(1);
  else if (command === "select") {
    $("#editor").focus();
    $("#editor").select();
    toast("已选中正文，可用 Ctrl+C 复制。");
  } else if (command.startsWith("zoom")) {
    let current = parseFloat($("#editor").style.fontSize) || 11;
    let size = command === "zoomReset" ? 11 : Math.max(9, Math.min(22, current + (command === "zoomIn" ? 1 : -1)));
    $("#editor").style.fontSize = size + "px";
    $("#zoomLabel").textContent = Math.round(size / 11 * 100) + "%";
    toast("正文显示比例：" + $("#zoomLabel").textContent);
  }
}
const questions = [
  { type: "action", title: "请点击窗口的标题栏", hint: "找到显示文档名称的区域，亲手点一下。", event: "title", feedback: "标题栏显示窗口的名称；拖动它还可以移动窗口。" },
  { type: "choice", title: "高亮的区域叫什么？", hint: "观察模拟窗口中虚线框出的一行。", highlight: ".menu-bar", options: ["标题栏", "菜单栏", "工具栏", "状态栏"], correct: 1, feedback: "菜单栏用“文件”“编辑”等文字对命令进行分类。" },
  { type: "action", title: "请打开“文件”菜单", hint: "在菜单栏中找到“文件”，点击查看它的命令。", event: "file", feedback: "文件菜单打开了，里面包括新建、打开和保存等命令。" },
  { type: "choice", title: "右上角三个按钮，依次是什么？", hint: "观察本课件采用的 Windows 风格窗口。", options: ["最小化、最大化、关闭", "关闭、最大化、最小化", "最大化、最小化、关闭", "最小化、关闭、最大化"], correct: 0, feedback: "从左到右依次为最小化、最大化（或还原）、关闭。" },
  { type: "action", title: "请点击工具栏的“保存”", hint: "找到表示保存的图标，将当前笔记保存下来。", event: "save", feedback: "工具栏让常用命令触手可及；状态栏会显示保存结果。" },
  { type: "choice", title: "哪个不属于 GUI 界面元素？", hint: "想一想：它是可见的操作界面，还是计算机硬件？", options: ["标题栏", "菜单栏", "处理器", "状态栏"], correct: 2, feedback: "处理器是硬件组件，不是 GUI 界面元素。" },
  { type: "action", title: "请将这个窗口最小化", hint: "点击窗口右上角的“−”，观察窗口与任务栏的变化。", event: "minimize", feedback: "窗口隐藏了，但任务栏入口还在，程序仍然运行。" },
  { type: "choice", title: "底部高亮区域的主要用途是？", hint: "观察窗口底部的虚线区域。", highlight: ".statusbar", options: ["显示菜单选项", "显示当前状态信息", "输入文本内容", "控制窗口大小"], correct: 1, feedback: "状态栏展示保存状态、字数、显示比例等信息。" },
  { type: "action", title: "请打开“编辑”菜单", hint: "在菜单栏中找到编辑命令的入口。", event: "edit", feedback: "编辑菜单常包含撤销、重做和选择等操作。" },
  { type: "choice", title: "GUI 的英文全称是什么？", hint: "回想一下，“图形用户界面”对应的英文。", options: ["General User Interface", "Graphical User Interface", "Global User Interface", "Great User Interface"], correct: 1, feedback: "GUI = Graphical User Interface，也就是图形用户界面。" }
];
let quiz = { started: false, index: 0, answers: [], finished: false };
function signal(event) {
  if (view !== "practice" || quiz.finished || quiz.answers[quiz.index] !== void 0) return;
  const q = questions[quiz.index];
  if (q.type === "action" && q.event === event) {
    quiz.answers[quiz.index] = { correct: true, selected: null };
    renderQuiz();
    toast("操作正确！继续下一题吧。");
  }
}
function renderQuiz() {
  $$(".quiz-highlight").forEach((e) => e.classList.remove("quiz-highlight"));
  if (quiz.finished) {
    renderResult();
    return;
  }
  const q = questions[quiz.index], answer = quiz.answers[quiz.index];
  if (q.highlight) $(q.highlight).classList.add("quiz-highlight");
  $("#inspector").innerHTML = `<div class="panel-eyebrow"><span>KNOWLEDGE CHALLENGE</span><span>${String(quiz.index + 1).padStart(2, "0")} / 10</span></div><div class="track"><span style="width:${quiz.index * 10}%"></span></div><p class="quiz-kind">${q.type === "action" ? "动手操作" : "知识选择"} · 第 ${quiz.index + 1} 题</p><h2 class="question-title">${q.title}</h2><p class="question-help">${q.hint}</p>${q.type === "choice" ? `<div class="quiz-options">${q.options.map((o, i) => `<button class="quiz-option ${answer ? i === q.correct ? "correct" : i === answer.selected ? "incorrect" : "" : ""}" data-answer="${i}" ${answer ? "disabled" : ""}><span>${"ABCD"[i]}</span><span>${o}</span></button>`).join("")}</div>` : `<div class="try-box"><div class="detail-label">${icon("mouse")}在模拟桌面完成操作</div><p>不必担心点错，自由尝试，完成后会自动获得反馈。</p></div>`}${answer ? `<div class="feedback ${answer.correct ? "" : "wrong"}" role="status">${answer.correct ? "✓ 回答正确" : "再记住这个知识点"}<br>${q.feedback}</div>` : ""}<div class="lesson-footer"><button class="primary full" id="nextQuestion" ${answer ? "" : "disabled"}>${quiz.index === 9 ? "查看学习报告" : "下一题"}${icon("arrow-right")}</button><button class="next-lesson" id="restartQuiz">重新开始本轮练习</button></div>`;
  $$("[data-answer]").forEach((b) => b.onclick = () => {
    if (quiz.answers[quiz.index] !== void 0) return;
    let selected = Number(b.dataset.answer);
    quiz.answers[quiz.index] = { correct: selected === q.correct, selected };
    renderQuiz();
  });
  $("#nextQuestion").onclick = () => {
    if (quiz.answers[quiz.index] === void 0) return;
    closeMenu();
    showWindow();
    quiz.index++;
    if (quiz.index === 10) quiz.finished = true;
    renderQuiz();
  };
  $("#restartQuiz").onclick = startQuiz;
}
function startQuiz() {
  quiz = { started: true, index: 0, answers: [], finished: false };
  resetWindow();
  renderQuiz();
}
function renderResult() {
  const score = quiz.answers.filter((a) => a.correct).length * 10, wrong = quiz.answers.map((a, i) => a.correct ? null : i).filter((i) => i !== null);
  $("#inspector").innerHTML = `<div class="panel-eyebrow"><span>EXPLORATION COMPLETE</span><span>10 / 10</span></div><div class="lesson-symbol">${icon("trophy")}</div><h2>${score === 100 ? "你已成功通关！" : "完成了一次新探索"}</h2><div class="result-score">${score}<small> / 100 分</small></div><p class="definition">答对 ${score / 10} / 10 题。${wrong.length ? "把这些知识点再看一遍，下次会更熟练。" : "你已认识基本界面元素，继续把知识用到真实软件中吧。"}</p>${wrong.length ? `<div class="review-list"><div class="detail-label">错题回顾</div>${wrong.map((i) => `<div class="review-item"><b>${i + 1}. ${questions[i].title}</b><p>${questions[i].feedback}</p></div>`).join("")}</div>` : '<div class="try-box"><p>接下来试着打开一个真实应用，找到它的菜单栏、工具栏和工作区。</p></div>'}<div class="lesson-footer"><button class="primary full" id="retryQuiz">再挑战一次${icon("reset")}</button><button class="next-lesson" id="returnExplore">返回自由探索${icon("arrow-right")}</button></div>`;
  $("#retryQuiz").onclick = startQuiz;
  $("#returnExplore").onclick = () => setView("explore");
}
function setView(next) {
  view = next;
  closeMenu();
  $$("[data-view]").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
  $("#breadcrumbCurrent").textContent = { explore: "交互探索", practice: "巩固练习", overview: "课程概览", glossary: "知识手册" }[next];
  $("#labGrid").hidden = !["explore", "practice"].includes(view);
  $("#overviewPanel").hidden = view !== "overview";
  $("#glossaryPanel").hidden = view !== "glossary";
  $("#exploreTab").classList.toggle("active", view === "explore");
  $("#practiceTab").classList.toggle("active", view === "practice");
  $("#exploreTab").setAttribute("aria-selected", String(view === "explore"));
  $("#practiceTab").setAttribute("aria-selected", String(view === "practice"));
  $("#desktop").classList.toggle("quiz-mode", view === "practice");
  $("#showLabels").disabled = view !== "explore";
  $("#resetDesktop").disabled = !["explore", "practice"].includes(view);
  $("#elementStrip").hidden = view === "practice";
  $("#stageHint").textContent = view === "practice" ? "按照题目操作，完成后点击“下一题”。" : "点击任意区域，探索它的作用；拖动标题栏，移动窗口。";
  $$(".quiz-highlight").forEach((e) => e.classList.remove("quiz-highlight"));
  if (view === "practice") {
    if (!quiz.started) startQuiz();
    else renderQuiz();
  } else if (view === "explore") {
    showWindow();
    renderLesson();
    highlight();
  } else if (view === "glossary") renderGlossary();
  else renderOverview();
}
function jumpLesson(id) {
  setView("explore");
  selectLesson(id);
  $(".lab").scrollIntoView({ behavior: "smooth", block: "start" });
}
function renderOverview() {
  $("#overviewPanel").innerHTML = `<div class="overview-intro"><div><p class="eyebrow">SEE IT. TRY IT. KNOW IT.</p><h2>人和计算机之间，<br>有一座看得见的桥。</h2><p>GUI（图形用户界面）让我们通过窗口、图标、菜单和指针与计算机交互。本节课，从一扇小窗口开始。</p><button class="primary" id="startLearning">开始交互探索${icon("arrow-right")}</button></div><div class="overview-visual"><span>${icon("window")}观察</span><span>${icon("cursor")}操作</span><span>${icon("bulb")}理解</span></div></div><div class="section-heading"><h2>8 个元素，认识一扇窗口</h2><span>点击卡片，直接开始</span></div><div class="catalog">${lessons.map((l, i) => `<button class="catalog-card" data-catalog="${l.id}">${icon(l.icon)}<b>${String(i + 1).padStart(2, "0")} · ${l.name}</b><p>${l.en}</p><small>${learned.has(l.id) ? "✓ 已掌握" : "开始探索 →"}</small></button>`).join("")}</div>`;
  $("#startLearning").onclick = () => setView("explore");
  $$("[data-catalog]").forEach((b) => b.onclick = () => jumpLesson(b.dataset.catalog));
}
function renderGlossary() {
  const query = $("#glossarySearch").value.trim().toLowerCase(), list = lessons.filter((l) => `${l.name} ${l.en} ${l.definition}`.toLowerCase().includes(query));
  $("#glossaryGrid").innerHTML = list.map((l) => `<article class="glossary-card"><h3>${l.name}</h3><small>${l.en}</small><p>${l.definition}</p><button data-glossary="${l.id}">去模拟桌面试试 →</button></article>`).join("");
  $("#emptySearch").hidden = list.length > 0;
  $$("[data-glossary]").forEach((b) => b.onclick = () => jumpLesson(b.dataset.glossary));
}
$("#elementStrip").insertAdjacentHTML("beforeend", lessons.map((l, i) => `<button data-lesson="${l.id}" class="${i === 0 ? "active" : ""}"><span>${String(i + 1).padStart(2, "0")}</span>${l.name}</button>`).join(""));
$$("[data-lesson]").forEach((b) => b.onclick = () => selectLesson(b.dataset.lesson));
$$("[data-view]").forEach((b) => b.onclick = () => setView(b.dataset.view));
$$("[data-jump]").forEach((b) => b.onclick = () => jumpLesson(b.dataset.jump));
$$("[data-card]").forEach((b) => b.onclick = () => {
  if (b.dataset.card === "practice") {
    setView("practice");
    $(".lab").scrollIntoView({ behavior: "smooth" });
  } else {
    jumpLesson(b.dataset.card);
    if (b.dataset.card === "dialog") openSettings();
  }
});
$(".brand").onclick = (e) => {
  e.preventDefault();
  setView("explore");
};
$("#exploreTab").onclick = () => setView("explore");
$("#practiceTab").onclick = () => setView("practice");
$$("[role=tab]").forEach((b, i) => b.onkeydown = (e) => {
  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    const target = i === 0 ? $("#practiceTab") : $("#exploreTab");
    target.focus();
    target.click();
  }
});
$("#glossarySearch").oninput = renderGlossary;
$("#showLabels").onchange = () => $("#desktop").classList.toggle("no-labels", !$("#showLabels").checked);
$("#resetDesktop").onclick = () => {
  resetWindow();
  toast("模拟桌面已还原，笔记和学习进度已保留。");
};
$("#desktop").addEventListener("click", (e) => {
  let region = e.target.closest("[data-region]");
  if (region && view === "explore") selectLesson(region.dataset.region);
});
$("#titleRegion").onclick = () => signal("title");
$("#titleRegion").onkeydown = (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    selectLesson("title");
    signal("title");
  }
};
$("#minimize").onclick = () => {
  hideWindow("minimized");
  signal("minimize");
};
$("#maximize").onclick = () => {
  let max = $("#appWindow").classList.toggle("maximized");
  $("#maximize").setAttribute("aria-label", max ? "还原窗口" : "最大化");
  $("#maximize").title = max ? "还原窗口" : "最大化";
  toast(max ? "窗口已最大化到模拟桌面。" : "窗口已恢复原来的大小。");
};
$("#closeWindow").onclick = () => {
  hideWindow("closed");
  toast("模拟窗口已关闭，笔记暂存于本次会话。");
};
$("#taskApp").onclick = showWindow;
$("#restoreButton").onclick = showWindow;
$("#desktopDocs").onclick = showWindow;
$("#taskFolder").onclick = showWindow;
$("#desktopNotes").onclick = () => setView("glossary");
$("#desktopTrash").onclick = () => toast("回收站用于暂存删除的文件。本课件没有删除文件，回收站为空。");
$("#startButton").onclick = () => toast("桌面是图标与窗口的活动空间；任务栏方便你找到和切换应用。");
$("#fileMenu").onclick = () => toggleMenu("file", $("#fileMenu"));
$("#editMenu").onclick = () => toggleMenu("edit", $("#editMenu"));
$("#viewMenu").onclick = () => toggleMenu("view", $("#viewMenu"));
$("#helpMenu").onclick = () => $("#helpDialog").showModal();
$("#saveButton").onclick = () => {
  saveDoc();
  signal("save");
};
$("#newButton").onclick = () => runCommand("new");
$("#undoButton").onclick = () => changeHistory(-1);
$("#redoButton").onclick = () => changeHistory(1);
$("#settingsButton").onclick = (e) => {
  e.stopPropagation();
  openSettings();
};
$("#fontButton").onclick = (e) => {
  e.stopPropagation();
  openSettings();
};
[["boldButton", "fontWeight", "700", "400"], ["italicButton", "fontStyle", "italic", "normal"], ["underlineButton", "textDecoration", "underline", "none"]].forEach(([id, prop, on, off]) => {
  $("#" + id).onclick = () => {
    const active = $("#" + id).getAttribute("aria-pressed") !== "true";
    $("#" + id).setAttribute("aria-pressed", String(active));
    $("#editor").style[prop] = active ? on : off;
    toast("已" + (active ? "开启" : "取消") + "正文" + { boldButton: "加粗", italicButton: "斜体", underlineButton: "下划线" }[id]);
  };
});
$("#editor").oninput = () => {
  recordHistory();
  dirty();
};
$("#editor").onkeydown = (e) => {
  if ((e.ctrlKey || e.metaKey) && ["s", "z", "y"].includes(e.key.toLowerCase())) {
    e.preventDefault();
    if (e.key.toLowerCase() === "s") saveDoc();
    else changeHistory(e.key.toLowerCase() === "y" || e.shiftKey ? 1 : -1);
  }
};
$("#confirmNew").onclick = () => {
  $("#editor").value = "";
  recordHistory();
  dirty();
  $("#confirmDialog").close();
  $("#editor").focus();
  toast("已新建空白笔记。");
};
$("#settingsForm").onsubmit = (e) => {
  e.preventDefault();
  const name = $("#docName").value.trim();
  if (!name) {
    $("#docName").setCustomValidity("请输入文档名称");
    $("#docName").reportValidity();
    return;
  }
  documentName = name;
  docFont = Number($("#fontSize").value);
  showWords = $("#showWordCount").checked;
  applySettings();
  $("#zoomLabel").textContent = Math.round(docFont / 11 * 100) + "%";
  persist();
  $("#settingsDialog").close();
  toast("设置已应用。文本框、下拉选择和开关都属于界面控件。");
};
$("#docName").oninput = () => $("#docName").setCustomValidity("");
$$("[data-close]").forEach((b) => b.onclick = () => $("#" + b.dataset.close).close());
$("#helpButton").onclick = () => $("#helpDialog").showModal();
$("#topHelp").onclick = () => $("#helpDialog").showModal();
$("body").addEventListener("click", (e) => {
  if (!e.target.closest(".menu-bar")) closeMenu();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menuOpen) {
    const trigger = $(".menu-trigger[aria-expanded=true]");
    closeMenu();
    trigger == null ? void 0 : trigger.focus();
  }
  if (e.key === "ArrowDown" && menuOpen && e.target.closest(".menu-bar")) {
    e.preventDefault();
    const items = $$("#dropdown button");
    items[(items.indexOf(document.activeElement) + 1) % items.length].focus();
  }
  if (e.key === "ArrowUp" && menuOpen && e.target.closest(".menu-bar")) {
    e.preventDefault();
    const items = $$("#dropdown button");
    items[(items.indexOf(document.activeElement) - 1 + items.length) % items.length].focus();
  }
});
$("#titleRegion").addEventListener("pointerdown", (e) => {
  if (e.button !== 0 || $("#appWindow").classList.contains("maximized")) return;
  drag = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y, rect: $("#appWindow").getBoundingClientRect(), bounds: $("#desktop").getBoundingClientRect() };
  $("#titleRegion").setPointerCapture(e.pointerId);
});
$("#titleRegion").addEventListener("pointermove", (e) => {
  if (!drag) return;
  let dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  dx = Math.max(drag.bounds.left + 4 - drag.rect.left, Math.min(dx, drag.bounds.right - 4 - drag.rect.right));
  dy = Math.max(drag.bounds.top + 4 - drag.rect.top, Math.min(dy, drag.bounds.bottom - 44 - drag.rect.bottom));
  offset = { x: drag.ox + dx, y: drag.oy + dy };
  $("#appWindow").style.transform = `translate(${offset.x}px,${offset.y}px)`;
});
$("#titleRegion").addEventListener("pointerup", () => {
  drag = null;
});
$("#titleRegion").addEventListener("pointercancel", () => {
  drag = null;
});
window.addEventListener("resize", () => {
  offset = { x: 0, y: 0 };
  $("#appWindow").style.transform = "";
});
function tick() {
  const now = /* @__PURE__ */ new Date();
  $("#clockTime").textContent = now.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
  $("#clockDate").textContent = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${String(now.getDate()).padStart(2, "0")}`;
}
$("#settingsButton").classList.add("region");
$("#settingsButton").dataset.label = "08 对话框入口";
hydrateIcons();
applySettings();
progress();
renderLesson();
tick();
setInterval(tick, 3e4);
if (!storageAvailable) $("#progressCopy").textContent = "浏览器未允许存储，进度仅在本次打开期间保留。";
