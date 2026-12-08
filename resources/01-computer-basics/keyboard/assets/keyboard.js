/*
 * 打字小达人 —— 课件交互
 *
 * 来源：cmd.goodstudy.fun/keyboard 的原内联脚本（存档 .cache/originals/keyboard.html）。
 * 逻辑一行未改，只搬了位置。
 */

"use strict";

/* ==================== 数据：世界与关卡 ==================== */

const WORLDS = [
  { id: 0, name: "字母岛",   emoji: "🏝️", theme: "clouds", bg: "linear-gradient(135deg,#4dabf7,#38d9a9)", desc: "认识键盘，从 F 和 J 出发" },
  { id: 1, name: "单词森林", emoji: "🌳", theme: "forest", bg: "linear-gradient(135deg,#51cf66,#94d82d)", desc: "打出完整的英文单词" },
  { id: 2, name: "拼音山谷", emoji: "⛰️", theme: "valley", bg: "linear-gradient(135deg,#9775fa,#da77f2)", desc: "练习拼音音节" },
  { id: 3, name: "汉字城堡", emoji: "🏰", theme: "castle", bg: "linear-gradient(135deg,#ff922b,#ffc078)", desc: "看汉字，打出它的拼音" },
  { id: 4, name: "数字星球", emoji: "🚀", theme: "space",  bg: "linear-gradient(135deg,#3b5bdb,#7048e8)", desc: "数字与字母大混合挑战" },
];

const LEVELS = [
  /* ---- 字母岛 ---- */
  { world: 0, name: "F 和 J 好朋友",   count: 8,  speed: 38, maxBalloons: 2, spawnEvery: 1500, pool: ["f","j"] },
  { world: 0, name: "D 和 K 来啦",     count: 10, speed: 40, maxBalloons: 2, spawnEvery: 1400, pool: ["f","j","d","k"] },
  { world: 0, name: "S 和 L 手拉手",   count: 10, speed: 42, maxBalloons: 2, spawnEvery: 1400, pool: ["s","l","d","k","f","j"] },
  { world: 0, name: "A E I 出发",      count: 12, speed: 45, maxBalloons: 2, spawnEvery: 1300, pool: ["a","e","i","o","u","s","l"] },
  { world: 0, name: "26个字母全认识",  count: 14, speed: 48, maxBalloons: 2, spawnEvery: 1300, pool: "abcdefghijklmnopqrstuvwxyz".split("") },
  { world: 0, name: "字母大挑战",      count: 16, speed: 62, maxBalloons: 3, spawnEvery: 1100, pool: "abcdefghijklmnopqrstuvwxyz".split("") },

  /* ---- 单词森林 ---- */
  { world: 1, name: "三个字母的小词",  count: 8,  speed: 36, maxBalloons: 2, spawnEvery: 2200, pool: ["cat","dog","sun","run","big","hat","bus","map"] },
  { world: 1, name: "再来一组",        count: 8,  speed: 40, maxBalloons: 2, spawnEvery: 2100, pool: ["pen","cup","box","egg","fox","pig","bed","car"] },
  { world: 1, name: "四个字母的词",    count: 8,  speed: 42, maxBalloons: 2, spawnEvery: 2400, pool: ["fish","bird","tree","book","star","moon","cake","kite"] },
  { world: 1, name: "长一点的词",      count: 7,  speed: 40, maxBalloons: 2, spawnEvery: 2600, pool: ["apple","water","happy","mouse","house","tiger","panda"] },
  { world: 1, name: "单词挑战赛",      count: 10, speed: 55, maxBalloons: 3, spawnEvery: 1900, pool: ["cat","dog","fish","tree","apple","water","happy","kite","book","moon","star","game"] },

  /* ---- 拼音山谷 ---- */
  { world: 2, name: "单韵母宝宝",      count: 8,  speed: 40, maxBalloons: 2, spawnEvery: 1500, pool: ["a","o","e","i","u"] },
  { world: 2, name: "简单音节",        count: 10, speed: 42, maxBalloons: 2, spawnEvery: 1800, pool: ["ma","ba","pa","mo","bo","mi","mu","fa","fo","na"] },
  { world: 2, name: "复韵母音节",      count: 10, speed: 46, maxBalloons: 2, spawnEvery: 2000, pool: ["hai","mei","hao","dou","niu","xia","zuo","shui","qiu","gua"] },
  { world: 2, name: "声母大挑战",      count: 10, speed: 52, maxBalloons: 3, spawnEvery: 2100, pool: ["zhuang","chuang","shuai","xiong","guang","qiong","zhong","sheng","xuan","niao"] },

  /* ---- 汉字城堡 ---- */
  { world: 3, name: "一二三起步",      count: 8,  speed: 38, maxBalloons: 2, spawnEvery: 2200, pool: [
      {h:"一",p:"yi"},{h:"二",p:"er"},{h:"三",p:"san"},{h:"十",p:"shi"},{h:"人",p:"ren"},{h:"口",p:"kou"},{h:"大",p:"da"},{h:"天",p:"tian"}] },
  { world: 3, name: "上下与山水",      count: 8,  speed: 40, maxBalloons: 2, spawnEvery: 2300, pool: [
      {h:"上",p:"shang"},{h:"下",p:"xia"},{h:"山",p:"shan"},{h:"水",p:"shui"},{h:"小",p:"xiao"},{h:"多",p:"duo"},{h:"少",p:"shao"},{h:"中",p:"zhong"}] },
  { world: 3, name: "日月与火木",      count: 9,  speed: 42, maxBalloons: 2, spawnEvery: 2300, pool: [
      {h:"日",p:"ri"},{h:"月",p:"yue"},{h:"火",p:"huo"},{h:"木",p:"mu"},{h:"土",p:"tu"},{h:"金",p:"jin"},{h:"田",p:"tian"},{h:"目",p:"mu"},{h:"耳",p:"er"}] },
  { world: 3, name: "花鸟鱼虫",        count: 9,  speed: 46, maxBalloons: 2, spawnEvery: 2400, pool: [
      {h:"花",p:"hua"},{h:"鸟",p:"niao"},{h:"鱼",p:"yu"},{h:"虫",p:"chong"},{h:"云",p:"yun"},{h:"雨",p:"yu"},{h:"风",p:"feng"},{h:"雪",p:"xue"},{h:"草",p:"cao"}] },
  { world: 3, name: "汉字大挑战",      count: 10, speed: 52, maxBalloons: 3, spawnEvery: 2300, pool: [
      {h:"我",p:"wo"},{h:"你",p:"ni"},{h:"好",p:"hao"},{h:"爱",p:"ai"},{h:"星",p:"xing"},{h:"海",p:"hai"},{h:"梦",p:"meng"},{h:"光",p:"guang"},{h:"飞",p:"fei"},{h:"龙",p:"long"}] },

  /* ---- 数字星球 ---- */
  { world: 4, name: "数字宝宝",        count: 10, speed: 46, maxBalloons: 2, spawnEvery: 1400, pool: "0123456789".split("") },
  { world: 4, name: "数字+字母",       count: 10, speed: 52, maxBalloons: 2, spawnEvery: 1600, pool: ["a1","b2","c3","e5","f7","g9","h4","k6","m8","p0"] },
  { world: 4, name: "双字符快打",      count: 12, speed: 60, maxBalloons: 3, spawnEvery: 1500, pool: ["42","7x","m8","5q","w9","3d","j6","0z","t2","8s","n5","y7"] },
  { world: 4, name: "星球终极挑战",    count: 14, speed: 66, maxBalloons: 3, spawnEvery: 1400, pool: ["42","cat","7x","m8","sun","5q","w9","dog","3d","j6","0z","fish","t2","8s","n5","y7","go","k9"] },
];

const BALLOON_COLORS = ["#ff6b6b","#ffa94d","#ffd43b","#51cf66","#38d9a9","#4dabf7","#9775fa","#f783ac"];
const MAX_STARS = LEVELS.length * 3;
const SPEED_SCALE = 1.6; // 气球下落速度整体倍率
const STORAGE_KEY = "typingHero.v1";

/* ==================== 存档 ==================== */

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      return { stars: s.stars || {}, muted: !!s.muted };
    }
  } catch (e) { /* 存档损坏时从头开始 */ }
  return { stars: {}, muted: false };
}
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}
let state = loadState();

function isUnlocked(i) {
  return true; // 不锁定关卡，玩家可自由选择任意关卡
}
function totalStars() {
  return Object.values(state.stars).reduce((a, b) => a + b, 0);
}

/* ==================== 音效（WebAudio） ==================== */

let audioCtx = null;
function getCtx() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}
function tone(freq, dur, type, vol, when) {
  if (state.muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime + (when || 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.value = freq;
  g.gain.setValueAtTime(vol || 0.15, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g); g.connect(ctx.destination);
  osc.start(t); osc.stop(t + dur);
}
const sfx = {
  pop()   { tone(660, 0.12, "triangle", 0.2); tone(990, 0.15, "sine", 0.12, 0.03); },
  key()   { tone(440, 0.05, "sine", 0.06); },
  wrong() { tone(180, 0.2, "sawtooth", 0.08); },
  miss()  { tone(240, 0.25, "sine", 0.08); },
  count() { tone(520, 0.12, "sine", 0.12); },
  go()    { tone(780, 0.25, "sine", 0.15); },
  win()   { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, "triangle", 0.15, i * 0.13)); },
  star()  { tone(1319, 0.3, "sine", 0.12); },
};

/* ==================== 屏幕切换 ==================== */

const $ = (id) => document.getElementById(id);
const screens = { title: $("screen-title"), map: $("screen-map"), game: $("screen-game") };

function showScreen(name) {
  Object.values(screens).forEach((el) => el.classList.add("hidden"));
  screens[name].classList.remove("hidden");
}

/* ==================== 标题页漂浮气球 ==================== */

function spawnTitleBalloons() {
  const holder = $("screen-title");
  for (let i = 0; i < 8; i++) {
    const b = document.createElement("div");
    b.className = "float-balloon";
    b.style.left = (5 + Math.random() * 90) + "%";
    b.style.background = BALLOON_COLORS[i % BALLOON_COLORS.length];
    b.style.animationDuration = (9 + Math.random() * 8) + "s";
    b.style.animationDelay = (-Math.random() * 12) + "s";
    holder.appendChild(b);
  }
}

/* ==================== 地图渲染 ==================== */

function starStr(n) {
  return "★".repeat(n) + "☆".repeat(3 - n);
}
function renderMap() {
  $("total-stars").textContent = totalStars();
  const holder = $("map-worlds");
  holder.innerHTML = "";
  LEVELS.forEach((lv, i) => {
    const w = WORLDS[lv.world];
    if (i === 0 || LEVELS[i - 1].world !== lv.world) {
      const wc = document.createElement("div");
      wc.className = "world-card";
      wc.style.background = w.bg;
      wc.innerHTML =
        '<div class="world-head"><span class="emoji">' + w.emoji + '</span>' +
        '<h3>' + w.name + '</h3><span class="desc">' + w.desc + '</span></div>' +
        '<div class="level-row" id="world-row-' + w.id + '"></div>';
      holder.appendChild(wc);
    }
    const row = $("world-row-" + w.id);
    const node = document.createElement("div");
    const unlocked = isUnlocked(i);
    node.className = "level-node" + (unlocked ? "" : " locked");
    node.innerHTML =
      '<div class="num">第 ' + (i + 1) + ' 关</div>' +
      '<div class="name">' + (unlocked ? lv.name : "🔒 未解锁") + '</div>' +
      '<div class="stars">' + (unlocked ? starStr(state.stars[i] || 0) : "☆☆☆") + '</div>';
    if (unlocked) node.addEventListener("click", () => startLevel(i));
    row.appendChild(node);
  });
}

/* ==================== 虚拟键盘 ==================== */

const KB_ROWS = ["1234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm"];
/* 指法分区：每个按键对应的手指（顺序与 KB_ROWS 逐键对应） */
const KB_FINGERS = [
  ["pinky","ring","middle","index","index","index","index","middle","ring","pinky"],
  ["pinky","ring","middle","index","index","index","index","middle","ring","pinky"],
  ["pinky","ring","middle","index","index","index","index","middle","ring"],
  ["pinky","ring","middle","index","index","index","index"],
];
const FINGER_COLORS = {
  "L-pinky": "#ff8787", "L-ring": "#ffc078", "L-middle": "#ffe066", "L-index": "#8ce99a",
  "R-pinky": "#fa5252", "R-ring": "#ff922b", "R-middle": "#fcc419", "R-index": "#51cf66",
};
const FINGER_NAMES = { pinky: "小指", ring: "无名指", middle: "中指", index: "食指" };
const KEY_FINGER = {}; // 字符 -> { hand, finger }，buildKeyboard 时填充
const FINGER_TEXT = {  // 手指色块上文字的颜色（与键盘分区着色配套）
  "L-pinky": "#6b2b2b", "L-ring": "#6b4726", "L-middle": "#6b5a1e", "L-index": "#22662e",
  "R-pinky": "#fff",    "R-ring": "#6b3a0f", "R-middle": "#6b5410", "R-index": "#fff",
};
/* 迷你键盘模板：整体键帽图，气球提示用（一次生成，反复克隆） */
const MINI_KB_HTML = KB_ROWS.map((row) =>
  '<div class="mk-row">' +
  row.split("").map((ch) => '<span class="mk" data-key="' + ch + '"></span>').join("") +
  '</div>'
).join("");
function handOf(rowIndex, colIndex) {
  return colIndex < 5 ? "L" : "R"; // 每行前 5 键归左手（含 B），其余归右手
}
function buildLegend(hand) {
  const box = document.createElement("div");
  box.className = "hand-legend";
  [["小指","pinky"],["无名","ring"],["中指","middle"],["食指","index"]].forEach(([label, f]) => {
    const item = document.createElement("div");
    item.className = "legend-item";
    const dot = document.createElement("div");
    dot.className = "legend-dot";
    dot.style.background = FINGER_COLORS[hand + "-" + f];
    item.appendChild(dot);
    item.appendChild(document.createTextNode(label));
    box.appendChild(item);
  });
  return box;
}
function buildKeyboard() {
  const kb = $("keyboard");
  kb.innerHTML = "";
  const cols = document.createElement("div");
  cols.className = "kb-cols";
  KB_ROWS.forEach((row, ri) => {
    const r = document.createElement("div");
    r.className = "kb-row";
    row.split("").forEach((ch, ci) => {
      const k = document.createElement("div");
      k.className = "kb-key f-" + handOf(ri, ci) + "-" + KB_FINGERS[ri][ci] +
        (ch === "f" || ch === "j" ? " finger-fj" : "");
      k.dataset.key = ch;
      k.textContent = ch.toUpperCase();
      KEY_FINGER[ch] = { hand: handOf(ri, ci), finger: KB_FINGERS[ri][ci] };
      r.appendChild(k);
    });
    cols.appendChild(r);
  });
  kb.appendChild(buildLegend("L"));
  kb.appendChild(cols);
  kb.appendChild(buildLegend("R"));
}
function hintKey(ch) {
  clearWrongKey();
  document.querySelectorAll(".kb-key").forEach((k) => {
    k.classList.toggle("hint", k.dataset.key === ch);
  });
}
function flashWrongKey(ch) {
  const k = document.querySelector('.kb-key[data-key="' + ch + '"]');
  if (k) {
    k.classList.add("wrong");
    setTimeout(clearWrongKey, 250);
  }
}
function clearWrongKey() {
  document.querySelectorAll(".kb-key.wrong").forEach((k) => k.classList.remove("wrong"));
}
function clearHints() {
  document.querySelectorAll(".kb-key.hint").forEach((k) => k.classList.remove("hint"));
}

/* ==================== 游戏核心 ==================== */

const playfield = $("playfield");
let game = null; // 当前关卡运行时状态

function levelItemText(item) {
  return (typeof item === "string") ? item : item.p;
}

function startLevel(index) {
  const lv = LEVELS[index];
  playfield.className = WORLDS[lv.world].theme;
  game = {
    index, lv,
    popped: 0, errors: 0, keyHits: 0,
    balloons: [],
    running: false, paused: false, over: false,
    lastTs: null, spawnTimer: 0, lastHintChar: null,
    fingerHint: index < 3, // 前三关默认开手指提示，其余关卡默认关
  };
  updateFingerHintButton();
  $("hud-level").textContent = WORLDS[lv.world].emoji + " 第" + (index + 1) + "关 · " + lv.name;
  $("hud-progress").textContent = "0/" + lv.count;
  $("hud-acc").textContent = "正确率 100%";
  $("hud-acc").className = "hud-chip good";
  $("progress-bar").style.width = "0%";
  document.querySelectorAll(".balloon").forEach((b) => b.remove());
  clearHints();
  showScreen("game");
  countdown(() => {
    game.running = true;
    game.lastTs = null;
    requestAnimationFrame(tick);
  });
}

function countdown(cb) {
  const ov = $("game-overlay");
  ov.classList.remove("hidden");
  ov.innerHTML = '<div id="countdown-num">3</div>';
  sfx.count();
  let n = 3;
  const timer = setInterval(() => {
    n--;
    if (n > 0) {
      ov.innerHTML = '<div id="countdown-num">' + n + '</div>';
      sfx.count();
    } else if (n === 0) {
      ov.innerHTML = '<div id="countdown-num">GO!</div>';
      sfx.go();
    } else {
      clearInterval(timer);
      ov.classList.add("hidden");
      ov.innerHTML = "";
      cb();
    }
  }, 800);
}

function pickItem() {
  const pool = game.lv.pool;
  const activeTexts = new Set(game.balloons.filter((b) => !b.done).map((b) => b.text));
  const fresh = pool.filter((it) => !activeTexts.has(levelItemText(it)));
  const src = fresh.length ? fresh : pool;
  return src[Math.floor(Math.random() * src.length)];
}

function spawnBalloon() {
  const lv = game.lv;
  const item = pickItem();
  const text = levelItemText(item);
  const el = document.createElement("div");
  const isWide = typeof item === "string" && text.length > 1;
  el.className = "balloon" + (isWide ? " wide" : "");
  const color = BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)];
  el.style.setProperty("--bc", color);
  let inner = '<div class="body">';
  if (typeof item !== "string") {
    inner += '<div class="hanzi-tag">' + item.h + '</div>' +
             '<div class="txt-below"></div>';
  } else {
    inner += '<div class="txt"></div>';
  }
  inner += '</div><div class="knot"></div><div class="string"></div>';
  el.innerHTML = inner;

  const pfW = playfield.clientWidth;
  const x = 12 + Math.random() * 76; // 百分比
  el.style.left = x + "%";
  el.style.top = "-140px";
  playfield.appendChild(el);

  const balloon = {
    item, text, typed: 0, el,
    y: -140,
    speed: lv.speed * SPEED_SCALE * (0.9 + Math.random() * 0.25),
    done: false,
  };
  renderBalloonText(balloon);
  game.balloons.push(balloon);
}

function renderBalloonText(b) {
  if (typeof b.item !== "string") {
    const target = b.el.querySelector(".txt-below");
    let html = "";
    for (let i = 0; i < b.text.length; i++) {
      html += (i < b.typed) ? '<span class="done">' + b.text[i] + '</span>' : b.text[i];
    }
    target.innerHTML = html;
  } else {
    const target = b.el.querySelector(".txt");
    let html = "";
    for (let i = 0; i < b.text.length; i++) {
      html += (i < b.typed) ? '<span class="done">' + b.text[i] + '</span>' : b.text[i];
    }
    target.innerHTML = html;
  }
  updateBalloonFingerTag(b);
}

/* 气球上的手指提示：文字标签（哪只手哪根手指）+ 迷你键盘图（高亮目标键） */
function updateBalloonFingerTag(b) {
  let hint = b.el.querySelector(".finger-hint");
  if (!hint) {
    hint = document.createElement("div");
    hint.className = "finger-hint";
    hint.innerHTML = '<div class="finger-tag"></div><div class="mini-kb">' + MINI_KB_HTML + '</div>';
    b.el.appendChild(hint);
  }
  const tag = hint.querySelector(".finger-tag");
  const prev = hint.querySelector(".mk.active");
  if (prev) {
    prev.classList.remove("active");
    prev.style.background = "";
    prev.style.color = "";
  }
  const ch = b.text[b.typed];
  const info = (game && game.fingerHint && ch) ? KEY_FINGER[ch] : null;
  if (info) {
    const colorKey = info.hand + "-" + info.finger;
    tag.textContent = (info.hand === "L" ? "左手" : "右手") + " · " + FINGER_NAMES[info.finger];
    tag.style.setProperty("--fc", FINGER_COLORS[colorKey]);
    const key = hint.querySelector('.mk[data-key="' + ch + '"]');
    if (key) {
      key.classList.add("active");
      key.style.setProperty("--fc", FINGER_COLORS[colorKey]);
      key.style.setProperty("--mkc", FINGER_TEXT[colorKey]);
    }
    hint.style.display = "";
  } else {
    hint.style.display = "none";
  }
}

function refreshAllFingerTags() {
  if (!game) return;
  game.balloons.forEach((b) => { if (!b.done) updateBalloonFingerTag(b); });
}

function tick(ts) {
  if (!game || !game.running || game.over) return;
  if (game.paused) { game.lastTs = null; requestAnimationFrame(tick); return; }
  if (game.lastTs == null) game.lastTs = ts;
  const dt = Math.min((ts - game.lastTs) / 1000, 0.05);
  game.lastTs = ts;

  // 生成气球
  game.spawnTimer -= dt * 1000;
  const alive = game.balloons.filter((b) => !b.done).length;
  if (alive < game.lv.maxBalloons && game.spawnTimer <= 0) {
    spawnBalloon();
    game.spawnTimer = game.lv.spawnEvery;
  }

  // 移动气球
  const pfH = playfield.clientHeight;
  for (const b of game.balloons) {
    if (b.done) continue;
    b.y += b.speed * dt;
    b.el.style.top = b.y + "px";
    if (b.y > pfH - 40) missBalloon(b);
  }
  // 清理已完成
  game.balloons = game.balloons.filter((b) => !b.done || b.el.isConnected);

  updateHint();

  if (game.popped >= game.lv.count) {
    finishLevel();
    return;
  }
  requestAnimationFrame(tick);
}

function updateHint() {
  // 提示最靠下（最紧急）气球的下一个按键
  let target = null;
  for (const b of game.balloons) {
    if (b.done) continue;
    if (!target || b.y > target.y) target = b;
  }
  const ch = target ? target.text[target.typed] : null;
  if (ch !== game.lastHintChar) {
    game.lastHintChar = ch;
    if (ch) hintKey(ch); else clearHints();
  }
  document.querySelectorAll(".balloon.focus").forEach((e) => e.classList.remove("focus"));
  if (target) target.el.classList.add("focus");
}

function findTargetBalloon(ch) {
  // 命中最靠下的、下一个字母匹配的气球
  let best = null;
  for (const b of game.balloons) {
    if (b.done) continue;
    if (b.text[b.typed] === ch) {
      if (!best || b.y > best.y) best = b;
    }
  }
  return best;
}

function onKeyPress(ch) {
  if (!game || !game.running || game.paused || game.over) return;
  const b = findTargetBalloon(ch);
  if (b) {
    b.typed++;
    game.keyHits++;
    if (b.typed >= b.text.length) {
      popBalloon(b);
    } else {
      sfx.key();
      renderBalloonText(b);
    }
  } else {
    game.errors++;
    sfx.wrong();
    flashWrongKey(ch);
  }
  updateAccuracy();
}

function popBalloon(b) {
  b.done = true;
  game.popped++;
  sfx.pop();
  b.el.classList.add("pop");
  sparkles(b.el);
  setTimeout(() => b.el.remove(), 300);
  $("hud-progress").textContent = game.popped + "/" + game.lv.count;
  $("progress-bar").style.width = Math.min(100, (game.popped / game.lv.count) * 100) + "%";
}

function missBalloon(b) {
  b.done = true;
  sfx.miss();
  b.el.classList.add("missed");
  setTimeout(() => b.el.remove(), 500);
}

function sparkles(el) {
  const rect = el.getBoundingClientRect();
  const pfRect = playfield.getBoundingClientRect();
  const cx = rect.left - pfRect.left + rect.width / 2;
  const cy = rect.top - pfRect.top + rect.height / 2;
  for (let i = 0; i < 8; i++) {
    const s = document.createElement("div");
    s.className = "pop-spark";
    const color = BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)];
    s.style.background = color;
    s.style.left = cx + "px";
    s.style.top = cy + "px";
    s.style.setProperty("--dx", (Math.random() * 120 - 60) + "px");
    s.style.setProperty("--dy", (Math.random() * -100 - 20) + "px");
    playfield.appendChild(s);
    setTimeout(() => s.remove(), 550);
  }
}

function updateAccuracy() {
  const total = game.keyHits + game.errors;
  const acc = total ? Math.round((game.keyHits / total) * 100) : 100;
  const el = $("hud-acc");
  el.textContent = "正确率 " + acc + "%";
  el.className = "hud-chip " + (acc >= 80 ? "good" : "bad");
}

/* ==================== 结算 ==================== */

function finishLevel() {
  game.over = true;
  game.running = false;
  clearHints();
  const total = game.keyHits + game.errors;
  const acc = total ? game.keyHits / total : 1;
  const missed = game.popped < game.lv.count ? (game.lv.count - game.popped) : 0;
  const score = Math.max(0, acc - missed * 0.05);
  const stars = score >= 0.9 ? 3 : (score >= 0.65 ? 2 : 1);
  const prev = state.stars[game.index] || 0;
  if (stars > prev) { state.stars[game.index] = stars; saveState(); }

  $("modal-title").textContent = stars === 3 ? "太棒了！完美通关 🎉" : (stars === 2 ? "做得不错！" : "通关啦！");
  $("modal-acc").textContent = Math.round(acc * 100) + "%";
  $("modal-popped").textContent = game.popped + " 个";
  $("modal-errors").textContent = game.errors + " 次";
  $("modal-msg").textContent =
    stars === 3 ? "正确率超高，你就是打字小达人！" :
    stars === 2 ? "再练一次，3颗星星在等你！" :
                  "别着急，多练几次会越来越快！";
  $("btn-next").disabled = game.index + 1 >= LEVELS.length;

  // 星星动画
  const starBox = $("modal-stars");
  starBox.innerHTML = "";
  for (let i = 0; i < 3; i++) {
    const s = document.createElement("span");
    s.className = "star";
    s.textContent = i < stars ? "⭐" : "☆";
    starBox.appendChild(s);
  }
  $("modal").classList.remove("hidden");
  sfx.win();
  for (let i = 0; i < 3; i++) {
    if (i < stars) setTimeout(() => { sfx.star(); starBox.children[i].classList.add("lit"); }, 500 + i * 450);
    else {
      const dim = starBox.children[i];
      dim.style.opacity = ".45";
      dim.style.transform = "scale(1)";
    }
  }
  if (stars === 3) confetti();
}

function confetti() {
  const colors = BALLOON_COLORS;
  for (let i = 0; i < 70; i++) {
    const c = document.createElement("div");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = colors[Math.floor(Math.random() * colors.length)];
    c.style.animationDuration = (2.2 + Math.random() * 2) + "s";
    c.style.animationDelay = (Math.random() * 0.8) + "s";
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 5200);
  }
}

function closeAndGo(fn) {
  $("modal").classList.add("hidden");
  document.querySelectorAll(".confetti").forEach((c) => c.remove());
  fn();
}

/* ==================== 暂停 ==================== */

function pauseGame() {
  if (!game || !game.running || game.over || game.paused) return;
  game.paused = true;
  const ov = $("game-overlay");
  ov.classList.remove("hidden");
  ov.innerHTML = '<div class="msg">☕ 休息一下</div><button class="btn green" id="btn-resume">继续游戏 ▶</button>';
  $("btn-resume").addEventListener("click", resumeGame);
}
function resumeGame() {
  if (!game || !game.paused) return;
  game.paused = false;
  const ov = $("game-overlay");
  ov.classList.add("hidden");
  ov.innerHTML = "";
}

/* ==================== 静音 ==================== */

function updateMuteIcons() {
  const icon = state.muted ? "🔇" : "🔊";
  $("btn-mute").textContent = icon;
  $("btn-mute2").textContent = icon;
}
function toggleMute() {
  state.muted = !state.muted;
  saveState();
  updateMuteIcons();
}

/* ==================== 手指提示开关 ==================== */

function updateFingerHintButton() {
  const btn = $("btn-finger-hint");
  const on = !!(game && game.fingerHint);
  btn.textContent = on ? "👆 手指提示 开" : "👆 手指提示 关";
  btn.classList.toggle("off", !on);
}
function toggleFingerHint() {
  if (!game) return;
  game.fingerHint = !game.fingerHint;
  updateFingerHintButton();
  refreshAllFingerTags();
}

/* ==================== 事件绑定 ==================== */

$("btn-start").addEventListener("click", () => { getCtx(); renderMap(); showScreen("map"); });
$("btn-title-back").addEventListener("click", () => showScreen("title"));
$("btn-mute").addEventListener("click", toggleMute);
$("btn-mute2").addEventListener("click", toggleMute);
$("btn-finger-hint").addEventListener("click", toggleFingerHint);
$("btn-quit").addEventListener("click", () => {
  game = null;
  document.querySelectorAll(".balloon").forEach((b) => b.remove());
  renderMap();
  showScreen("map");
});
$("btn-replay").addEventListener("click", () => closeAndGo(() => startLevel(game.index)));
$("btn-next").addEventListener("click", () => closeAndGo(() => startLevel(Math.min(game.index + 1, LEVELS.length - 1))));
$("btn-map").addEventListener("click", () => closeAndGo(() => { renderMap(); showScreen("map"); }));

window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  // 结算弹窗打开时：回车=下一关（最后一关则回地图），ESC=回地图
  if (!$("modal").classList.contains("hidden")) {
    if (e.key === "Enter") {
      e.preventDefault();
      const next = $("btn-next");
      if (!next.disabled) next.click();
      else $("btn-map").click();
    } else if (e.key === "Escape") {
      $("btn-map").click();
    }
    return;
  }
  // 游戏中：ESC 退出到地图
  if (e.key === "Escape") {
    if (!$("screen-game").classList.contains("hidden")) {
      game = null;
      document.querySelectorAll(".balloon").forEach((b) => b.remove());
      $("game-overlay").classList.add("hidden");
      renderMap();
      showScreen("map");
    }
    return;
  }
  if (e.key.length === 1 && /[a-z0-9]/i.test(e.key)) {
    e.preventDefault();
    onKeyPress(e.key.toLowerCase());
  } else if (e.key === "'") {
    e.preventDefault(); // 防止 Firefox 快速查找
  }
});

window.addEventListener("blur", () => pauseGame());

/* ==================== 启动 ==================== */

buildKeyboard();
updateMuteIcons();
spawnTitleBalloons();
