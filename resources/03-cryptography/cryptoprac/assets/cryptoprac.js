/*
 * cryptoprac.js — 「加解密实训指导」步骤渲染与进度记录。
 *
 * 步骤内容全部来自 assets/steps.js（window.GUIDE_STEPS，逐字搬运自原站）。
 * 原站引擎把指导区与内嵌的 CyberChef 窗口绑定：切步时用 postMessage 下发菜谱，
 * 完成检测由 CyberChef 内的 chef-bridge 回传，未通过前锁住「下一步」。
 * 本页不内嵌 CyberChef（该构建只存在于离线实训包），因此保留步骤内容、步骤切换
 * 与 SM2 密钥对生成，完成状态由学生在每步勾选“我已完成”记录，进度写 localStorage。
 */
(function () {
  "use strict";

  var STORAGE_KEY = "cyberchef-lab-progress";
  var steps = window.GUIDE_STEPS || [];

  var navEl = document.getElementById("step-nav");
  var chapterEl = document.getElementById("step-chapter");
  var titleEl = document.getElementById("step-title");
  var bodyEl = document.getElementById("guide-body");
  var statusEl = document.getElementById("check-status");
  var manualRow = document.getElementById("manual-row");
  var manualInput = document.getElementById("manual-confirm");
  var nextEl = document.getElementById("next-step");
  var progressNote = document.getElementById("progress-note");

  var state = {
    currentIndex: 0,
    done: {},
    storageAvailable: true,
    storageError: false
  };

  // --- 进度读写（损坏或不可用一律按空处理，绝不崩溃） ---------------------
  function readProgress() {
    var done = {};
    var raw = null;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      state.storageAvailable = false;
      return done;
    }
    if (!raw) return done;
    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      state.storageError = true;
      return done;
    }
    if (!parsed || typeof parsed !== "object") {
      state.storageError = true;
      return done;
    }
    if (parsed.done && typeof parsed.done === "object") {
      if (Array.isArray(parsed.done)) {
        parsed.done.forEach(function (id) { done[String(id)] = true; });
      } else {
        Object.keys(parsed.done).forEach(function (id) {
          if (parsed.done[id]) done[id] = true;
        });
      }
    } else if (typeof parsed.unlocked === "number" && isFinite(parsed.unlocked)) {
      /* 兼容原站的 {"unlocked": n} 旧进度：前 n 步视为已完成。 */
      var n = Math.floor(parsed.unlocked);
      if (n < 0) n = 0;
      if (n > steps.length) n = steps.length;
      for (var i = 0; i < n; i += 1) done[steps[i].id] = true;
    } else {
      state.storageError = true;
    }
    return done;
  }

  function lastDoneIndex() {
    var last = -1;
    for (var i = 0; i < steps.length; i += 1) {
      if (state.done[steps[i].id]) last = i;
    }
    return last;
  }

  function writeProgress() {
    var ids = [];
    for (var i = 0; i < steps.length; i += 1) {
      if (state.done[steps[i].id]) ids.push(steps[i].id);
    }
    var payload = {
      done: ids,
      unlocked: lastDoneIndex() + 1,
      current: state.currentIndex
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (error) {
      state.storageAvailable = false;
      renderProgressNote();
    }
  }

  // --- 判定 ---------------------------------------------------------------
  function isDone(index) {
    var step = steps[index];
    return !!(step && state.done[step.id]);
  }

  function markDone(index) {
    var step = steps[index];
    if (!step) return;
    state.done[step.id] = true;
    writeProgress();
    renderNav();
    renderStatus();
  }

  function evaluateLocalCheck(step, index) {
    /* 本机可判定的检测只有 3.5.2 的 sm2-keys-generated（密钥对存在性）。 */
    if (!step || !step.check || step.check.type !== "sm2-keys-generated") return;
    if (!window.SM2Keygen) return;
    if (isDone(index)) return;
    if (window.SM2Keygen.read()) {
      markDone(index);
    }
  }

  // --- 渲染 ---------------------------------------------------------------
  function renderNav() {
    if (!navEl) return;
    navEl.innerHTML = "";

    if (!steps.length) {
      navEl.textContent = "尚未配置步骤";
      return;
    }

    var lastChapter = null;
    var group = null;

    steps.forEach(function (step, index) {
      if (step.chapter !== lastChapter || group === null) {
        lastChapter = step.chapter;
        group = document.createElement("div");
        group.className = "cp-group";

        var label = document.createElement("p");
        label.className = "cp-group__label";
        label.textContent = step.chapter || "未分组";
        group.appendChild(label);
        navEl.appendChild(group);
      }

      var item = document.createElement("button");
      item.type = "button";
      item.className = "cp-step" +
        (isDone(index) ? " cp-step--done" : "") +
        (index === state.currentIndex ? " cp-step--on" : "");
      item.title = step.title || "";
      item.setAttribute("aria-label", step.title || "");
      item.setAttribute("data-step-index", String(index));
      if (index === state.currentIndex) {
        item.setAttribute("aria-current", "step");
      }

      var number = document.createElement("span");
      number.className = "cp-step__no";
      number.textContent = String(index + 1).padStart(2, "0");

      var title = document.createElement("span");
      title.className = "cp-step__title";
      title.textContent = step.title || step.id || ("步骤 " + (index + 1));

      item.appendChild(number);
      item.appendChild(title);
      item.addEventListener("click", function () {
        goTo(index);
      });

      group.appendChild(item);
    });
  }

  function renderProgressNote() {
    if (!progressNote) return;
    if (state.storageError || !state.storageAvailable) {
      progressNote.hidden = false;
      progressNote.textContent = state.storageAvailable
        ? "检测到损坏的进度数据，已按第一步重新开始。"
        : "本地存储不可用，本次进度只在当前页面内有效。";
    } else {
      progressNote.hidden = true;
      progressNote.textContent = "";
    }
  }

  function renderGuide() {
    var step = steps[state.currentIndex];

    if (!step) {
      if (chapterEl) chapterEl.textContent = "";
      if (titleEl) titleEl.textContent = "尚未配置步骤";
      if (bodyEl) bodyEl.innerHTML = "";
      if (statusEl) statusEl.textContent = "尚无步骤数据。";
      if (nextEl) nextEl.disabled = true;
      if (manualRow) manualRow.hidden = true;
      renderProgressNote();
      return;
    }

    if (chapterEl) chapterEl.textContent = step.chapter || "";
    if (titleEl) titleEl.textContent = step.title || step.id || "";
    if (bodyEl) bodyEl.innerHTML = step.guideHtml || "";

    /* 3.5.2：渲染后挂载 SM2 密钥对生成小工具。每次切步都重新挂载
       （innerHTML 会清掉旧节点）。生成成功即把本步记为已完成。 */
    var mountPoint = bodyEl ? bodyEl.querySelector("#sm2-keygen-mount") : null;
    if (mountPoint && window.SM2Keygen) {
      window.SM2Keygen.mount(mountPoint, function () {
        markDone(state.currentIndex);
      });
    }

    if (manualInput) manualInput.checked = isDone(state.currentIndex);
    if (manualRow) manualRow.hidden = !!(step.manual === false && !step.check && !isDone(state.currentIndex));

    /* 无检测条件的信息步：到达即视为完成（原引擎同一行为）。 */
    if (!step.check && !step.manual && !isDone(state.currentIndex)) {
      markDone(state.currentIndex);
    }

    if (nextEl) {
      var isLast = state.currentIndex >= steps.length - 1;
      nextEl.textContent = isLast ? "已到最后一步" : "下一步";
      nextEl.disabled = isLast;
    }

    renderStatus();
    renderProgressNote();
    evaluateLocalCheck(steps[state.currentIndex], state.currentIndex);
  }

  function renderStatus() {
    if (!statusEl) return;
    var step = steps[state.currentIndex];
    statusEl.className = "cp-status";

    if (!step) {
      statusEl.textContent = "尚无步骤数据。";
      return;
    }

    if (isDone(state.currentIndex)) {
      statusEl.className = "cp-status cp-status--ok";
      statusEl.textContent = "本步已完成";
      return;
    }

    if (step.check && step.check.type === "sm2-keys-generated") {
      statusEl.textContent = "点击上方按钮生成密钥对后，本步自动完成。";
      return;
    }

    if (step.manual) {
      statusEl.textContent = "完成外部操作后，请勾选“我已完成”。";
      return;
    }

    if (!step.check) {
      statusEl.textContent = "本步无需检测，可直接继续。";
      return;
    }

    statusEl.textContent = "在 CyberChef 中完成本步后，勾选“我已完成”。";
  }

  // --- 步骤切换 -----------------------------------------------------------
  function goTo(index) {
    if (index < 0 || index >= steps.length) return;
    if (index === state.currentIndex) return;
    state.currentIndex = index;
    writeProgress();
    renderNav();
    renderGuide();
    if (window.CoursewareKit && window.CoursewareKit.renderIcons) {
      window.CoursewareKit.renderIcons();
    }
  }

  if (manualInput) {
    manualInput.addEventListener("change", function () {
      var step = steps[state.currentIndex];
      if (!step) return;
      if (manualInput.checked) {
        markDone(state.currentIndex);
      } else {
        delete state.done[step.id];
        writeProgress();
        renderNav();
      }
      if (manualRow) manualRow.hidden = false;
      renderStatus();
    });
  }

  if (nextEl) {
    nextEl.addEventListener("click", function () {
      goTo(state.currentIndex + 1);
    });
  }

  // --- 启动 ---------------------------------------------------------------
  state.done = readProgress();
  if (state.storageAvailable && !state.storageError) {
    var savedCurrent = null;
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) savedCurrent = JSON.parse(raw).current;
    } catch (error) {
      savedCurrent = null;
    }
    if (typeof savedCurrent === "number" && savedCurrent >= 0 && savedCurrent < steps.length) {
      state.currentIndex = savedCurrent;
    }
  }

  renderNav();
  renderGuide();
})();
