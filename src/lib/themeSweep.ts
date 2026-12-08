/**
 * 昼夜切换的圆形揭示（圆心落在触发按钮上，观感对齐 SignalTV / MOSS）。
 *
 * 两条分支，运行时按能力选，共用一个入口与同一对令牌（--dur-4 + --ease-reveal）：
 *
 * ── VT 分支（Chrome 111+，document.startViewTransition 存在）──
 * 与 SignalTV 的 src/lib/themeTransition.ts 一一对应：浏览器给新旧主题各拍一张
 * 快照，过渡发生在合成器层（成本与 DOM 规模无关），我们只对「新快照」做
 * clip-path 圆形揭示：circle(0 @ 圆心) → circle(到最远角的距离 @ 圆心)，
 * 旧快照静止垫底（默认交叉淡化已在 app.css 里关掉）。
 * 舞台 iframe 的内容也被浏览器一起拍进快照 —— 这是 Chrome 80 拿不到的观感。
 *
 * ── Legacy 分支（Chrome 80 / Win7）──
 * Chrome 80 既没有 View Transitions，也没办法对 DOM 截图（舞台 70% 面积是 iframe，
 * canvas 抓不到跨文档内容）。所以用「旧画面快照层」复刻：
 *
 *   1. 先给 <html> 加 is-theme-snap，掐掉全站逐元素颜色过渡 —— 否则圆内会看到
 *      「颜色还在渐变到半途」的撕裂（设计令牌 §9 的 420ms 是给揭示的，不是给
 *      每个卡片各自 120ms 渐变的）。
 *   2. 克隆一份 .layout 作旧画面：锁进旧令牌值（之后 data-theme 再变也影响不到它）、
 *      去掉 id、去掉动画、禁掉指针事件、iframe 位置用旧底色块占位。
 *   3. 快照层铺满视口盖住一切（此刻屏幕上没有一个像素变化，仍是旧主题）。
 *   4. 切 data-theme：真实 .layout 变成新配色，但被快照层完全挡住。
 *   5. 真实 .layout 提到最上层，clip-path 从圆心扩到最远角，新画面圆形擦入。
 *   6. 收尾：移除快照层、清掉所有 inline style 与 is-theme-snap。
 *
 * 只动 clip-path 与层级，不碰任何布局属性；will-change 只在动画期间挂。
 * prefers-reduced-motion、拿不到 .layout、克隆异常时一律退化为直接切换。
 *
 * 调试：localStorage['courseware-reveal-force'] = 'vt' | 'legacy' 可强制分支
 * （Chrome 80 真机只能跑 Legacy，本地新内核默认走 VT，两边都要能验）。
 */

/** 揭示期间挂在 <html> 上的类：掐掉全站逐元素颜色过渡（样式见 app.css） */
const SNAP_CLASS = 'is-theme-snap';

/** 旧画面快照层的类名：fixed 铺满、不吃事件、栅格不出界（样式见 app.css） */
const LAYER_CLASS = 'theme-snap';

/** 本地强制分支的 key（仅调试，不进 UI） */
const FORCE_KEY = 'courseware-reveal-force';

/** 拿不到令牌时的回退值，与 docs/01-tokens.md §9 同值 */
const FALLBACK_DURATION_MS = 420;
const FALLBACK_EASING = 'ease-in-out';

/** 定时兜底比 transitionend 多等的余量：过场被打断时也能撤掉快照层 */
const CLEANUP_MARGIN_MS = 120;

/**
 * 快照层要锁定的令牌（取运行时值，改令牌表时这里不用动）。
 * 颜色令牌一律从 :root 读，代码里不出现任何硬编码色值。
 */
const COLOR_VARS = [
  '--bg-main',
  '--bg-side',
  '--bg-cat',
  '--bg-card',
  '--bg-tab',
  '--bg-tabbar',
  '--bg-input',
  '--bg-btn',
  '--hover',
  '--border',
  '--border-strong',
  '--text',
  '--text-dim',
  '--text-faint',
  '--accent',
  '--accent-fill',
  '--accent-fg',
  '--accent-soft',
  '--tab-active',
  '--tab-active-fg',
  /* 语义色与阴影也是随主题变的：宿主里用得少，但快照要整棵子树都对得上 */
  '--ok',
  '--ok-soft',
  '--warn',
  '--warn-soft',
  '--danger',
  '--danger-soft',
  '--info',
  '--info-soft',
  '--overlay',
  '--shadow-1',
  '--shadow-2',
];

/** 揭示几何：圆心 + 到视口最远角的距离（保证圆恰好铺满） */
interface RevealGeometry {
  x: number;
  y: number;
  radius: number;
}

/** View Transitions 的最小可用面（TS 的 lib.dom 版本差异大，自己声明更稳） */
interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition?: () => void;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => ViewTransitionLike;
};

/**
 * 进行中的一轮揭示的收尾函数。连点/重入时先同步收尾上一轮，
 * 否则会叠加多个快照层与清理定时器（表现为快照残留、界面卡在旧画面）。
 */
let activeFinish: (() => void) | null = null;

/** 代次：收尾后仍在飞的 rAF/promise 回调靠它自证过期 */
let generation = 0;

function prefersReducedMotion(): boolean {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/** 调试用强制分支；返回 null 表示按能力自动判断 */
function forcedMode(): 'vt' | 'legacy' | null {
  try {
    const raw = window.localStorage.getItem(FORCE_KEY);
    if (raw === 'vt' || raw === 'legacy') return raw;
  } catch (e) {
    /* 隐私模式下 localStorage 可能不可用 */
  }
  return null;
}

/** 读数值令牌（如 --dur-4: 420ms）；拿不到或非法时回退 */
function tokenNumber(name: string, fallback: number): number {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const value = parseInt(raw, 10);
    return value > 0 ? value : fallback;
  } catch (e) {
    return fallback;
  }
}

/** 读字符串令牌（如 --ease-reveal: ease-in-out） */
function tokenText(name: string, fallback: string): string {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return raw || fallback;
  } catch (e) {
    return fallback;
  }
}

/**
 * 圆心与半径。
 *
 * 圆心取 origin 元素的几何中心（不用 clientX/clientY：键盘 Enter/Space 触发的
 * click 没有可靠坐标，而侧栏折叠时按钮还会被裁到视口外）。origin 缺失、矩形退化
 * 或中心落在视口外时退回视口中心 —— 与 SignalTV「系统主题自动切换」同语义。
 */
function geometry(origin: HTMLElement | null): RevealGeometry {
  const vw = window.innerWidth || document.documentElement.clientWidth || 0;
  const vh = window.innerHeight || document.documentElement.clientHeight || 0;
  let x = vw / 2;
  let y = vh / 2;

  if (origin && origin.getBoundingClientRect) {
    const rect = origin.getBoundingClientRect();
    if (rect.width >= 1 && rect.height >= 1) {
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      if (cx >= 0 && cx <= vw && cy >= 0 && cy <= vh) {
        x = cx;
        y = cy;
      }
    }
  }

  /* 终态半径 = 圆心到视口最远角的距离，保证圆形恰好铺满整个视口 */
  const dx = Math.max(x, vw - x);
  const dy = Math.max(y, vh - y);
  return { x: x, y: y, radius: Math.sqrt(dx * dx + dy * dy) };
}

/** 读一份当前（旧主题）的令牌快照 */
function readColors(): Record<string, string> {
  const rootStyle = getComputedStyle(document.documentElement);
  const colors: Record<string, string> = {};
  for (let i = 0; i < COLOR_VARS.length; i += 1) {
    const name = COLOR_VARS[i];
    colors[name] = rootStyle.getPropertyValue(name).trim();
  }
  return colors;
}

/**
 * 克隆当前界面作为「旧画面」。
 * 失败时返回 null —— 调用方直接切主题，绝不把界面留在半成品状态。
 */
function createSnapshot(layout: HTMLElement, colors: Record<string, string>): HTMLElement | null {
  let clone: HTMLElement;
  try {
    clone = layout.cloneNode(true) as HTMLElement;
  } catch (e) {
    return null;
  }
  try {
    /* 去掉 id：快照存活期间若留着 id，getElementById / label for 可能命中克隆体 */
    const withIds = clone.querySelectorAll('[id]');
    for (let i = 0; i < withIds.length; i += 1) withIds[i].removeAttribute('id');
    clone.removeAttribute('id');

    /* 去掉可聚焦性：快照只负责看，Tab 不该跳进一层影子按钮 */
    const focusables = clone.querySelectorAll('a, button, input, select, textarea, [tabindex]');
    for (let i = 0; i < focusables.length; i += 1) focusables[i].setAttribute('tabindex', '-1');

    clone.setAttribute('aria-hidden', 'true');
    clone.classList.add(LAYER_CLASS);

    /* iframe 抓不到内容，用旧底色块占位：颜色对得上，不会跳成新配色 */
    const frames = clone.querySelectorAll('iframe');
    for (let i = 0; i < frames.length; i += 1) {
      const frame = frames[i];
      const box = document.createElement('div');
      box.style.position = 'absolute';
      box.style.top = '0';
      box.style.right = '0';
      box.style.bottom = '0';
      box.style.left = '0';
      box.style.backgroundColor = colors['--bg-main'] || 'transparent';
      if (frame.parentNode) frame.parentNode.replaceChild(box, frame);
    }

    /* 锁色：旧主题的令牌值直接写在根上，之后 data-theme 变化影响不到整棵子树 */
    for (let i = 0; i < COLOR_VARS.length; i += 1) {
      const name = COLOR_VARS[i];
      if (colors[name]) clone.style.setProperty(name, colors[name]);
    }

    return clone;
  } catch (e) {
    return null;
  }
}

/**
 * 同步两个滚动位置：侧栏纵向、标签栏横向。
 * 必须在克隆体已插入文档并完成一次布局之后调用 —— 脱离文档的元素没有布局，
 * scrollTop/scrollLeft 赋值会被钳到 0（这是上一版失效的原因）。
 */
function syncScroll(liveRoot: HTMLElement, clone: HTMLElement): void {
  /* 强制一次布局，拿到真实 scrollHeight/scrollWidth */
  void clone.offsetHeight;

  const liveSide = liveRoot.querySelector('.sidebar__scroll');
  const cloneSide = clone.querySelector('.sidebar__scroll');
  if (liveSide && cloneSide) cloneSide.scrollTop = liveSide.scrollTop;

  const liveTabs = liveRoot.querySelector('.tabbar');
  const cloneTabs = clone.querySelector('.tabbar');
  if (liveTabs && cloneTabs) cloneTabs.scrollLeft = liveTabs.scrollLeft;
}

/** 清掉 Legacy 分支写在真实 .layout 上的所有临时样式 */
function clearLayoutInline(layout: HTMLElement): void {
  layout.style.transition = '';
  layout.style.clipPath = '';
  layout.style.willChange = '';
  layout.style.position = '';
  layout.style.zIndex = '';
}

/**
 * VT 分支。返回 true 表示已接管（无论成功与否都会调用 applyOnce）。
 * startViewTransition 抛错时返回 false，由调用方退回 Legacy。
 */
function runViewTransition(
  origin: HTMLElement | null,
  applyOnce: () => void,
  duration: number,
  easing: string
): boolean {
  const doc = document as DocumentWithViewTransition;
  const start = doc.startViewTransition;
  if (typeof start !== 'function') return false;

  const geo = geometry(origin);
  const root = document.documentElement;

  /* 掐掉逐元素颜色过渡：新快照必须拍到「终态」，否则圆内会露出半途色 */
  root.classList.add(SNAP_CLASS);

  let transition: ViewTransitionLike;
  try {
    /* applyOnce 必须同步跑在回调里，才能被拍进「新主题」快照 */
    transition = start.call(doc, function () {
      applyOnce();
    });
  } catch (e) {
    root.classList.remove(SNAP_CLASS);
    return false;
  }

  let closed = false;
  let timer = 0;

  /**
   * 收尾：先跳过快照（拆除伪元素树，否则它会压着实时页面多待几百毫秒，
   * 期间 hover 反馈看不见），再摘掉 is-theme-snap。
   * 揭晓已完成时才调 skipTransition，跳到的终态就是当前画面。
   */
  const finish = function (): void {
    if (closed) return;
    closed = true;
    if (timer !== 0) {
      window.clearTimeout(timer);
      timer = 0;
    }
    if (activeFinish === finish) activeFinish = null;
    if (transition.skipTransition) {
      try {
        transition.skipTransition();
      } catch (e) {
        /* 已经结束 */
      }
    }
    root.classList.remove(SNAP_CLASS);
  };

  /* 上一轮还没收尾就被新一次点击打断：直接落终态 */
  activeFinish = finish;

  transition.ready
    .then(function () {
      if (closed) return;
      const frames: Keyframe[] = [
        { clipPath: 'circle(0px at ' + geo.x + 'px ' + geo.y + 'px)' },
        { clipPath: 'circle(' + geo.radius + 'px at ' + geo.x + 'px ' + geo.y + 'px)' },
      ];
      const options = {
        duration: duration,
        easing: easing,
        pseudoElement: '::view-transition-new(root)',
      } as KeyframeAnimationOptions;
      try {
        /* 以“我们这个动画”的结束为准：ViewTransition.finished 要等整棵伪元素树
           收尾，实测比揭示本身晚约 360ms，那段时间 is-theme-snap 会白白压着 */
        const animation = root.animate(frames, options);
        animation.finished.then(finish, finish);
      } catch (e) {
        /* 内核不认 pseudoElement：默认淡化也已在 app.css 关掉，退化为直接切换 */
        finish();
      }
    })
    /* 连续快速切换时上一轮过渡会被 skip，ready 会 reject，属正常流程 */
    .catch(finish);

  transition.finished.then(finish, finish);
  /* 兵底：ready/finished 都不来（伪元素树异常）时也不能把类留在 html 上 */
  timer = window.setTimeout(finish, duration + CLEANUP_MARGIN_MS);
  return true;
}

/** Legacy 分支：旧画面快照层 + 对真实 .layout 做 clip-path 圆形揭示 */
function runLegacy(origin: HTMLElement | null, applyOnce: () => void, duration: number, easing: string): void {
  const layout = document.querySelector('.layout') as HTMLElement | null;
  if (!layout) {
    applyOnce();
    return;
  }

  const geo = geometry(origin);
  const root = document.documentElement;

  /* 1. 先掐过渡，再读旧令牌：保证克隆读到的是稳定的旧态 */
  root.classList.add(SNAP_CLASS);

  const colors = readColors();
  const layer = createSnapshot(layout, colors);
  if (!layer) {
    root.classList.remove(SNAP_CLASS);
    applyOnce();
    return;
  }

  /* 2. 快照层铺满视口盖住一切（此刻屏幕零变化），再同步滚动位置 */
  document.body.appendChild(layer);
  syncScroll(layout, layer);

  /* 3. 真实界面提到最上层准备圆形扩开 */
  layout.style.position = 'relative';
  layout.style.zIndex = '9999';

  let raf = 0;
  let timer = 0;
  let closed = false;

  const onEnd = function (event: TransitionEvent): void {
    if (event.propertyName === 'clip-path') finish();
  };

  const finish = function (): void {
    if (closed) return;
    closed = true;
    if (raf !== 0) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
    if (timer !== 0) {
      window.clearTimeout(timer);
      timer = 0;
    }
    window.removeEventListener('resize', finish);
    layout.removeEventListener('transitionend', onEnd);
    clearLayoutInline(layout);
    if (layer.parentNode) layer.parentNode.removeChild(layer);
    root.classList.remove(SNAP_CLASS);
    if (activeFinish === finish) activeFinish = null;
  };

  activeFinish = finish;
  /* 揭示途中改窗口尺寸会让 clip 坐标失真，直接落到终态 */
  window.addEventListener('resize', finish);

  /* 4. 切主题：被快照层完全盖住，用户看不到这次瞬变。
         data-theme 由 apply 同步写入（useTheme 负责），不能等到 effect 里 */
  applyOnce();

  /* 5. 起点 circle(0) 先提交，transition 才有比对基准。
        用同步布局读而不是双 rAF：rAF 在后台标签/低端机可能被冻结 */
  layout.style.clipPath = 'circle(0px at ' + geo.x + 'px ' + geo.y + 'px)';
  layout.style.willChange = 'clip-path';
  void layout.offsetWidth;

  const generationAtStart = generation;
  raf = window.requestAnimationFrame(function () {
    raf = 0;
    if (closed || generationAtStart !== generation) return;
    layout.style.transition = 'clip-path ' + duration + 'ms ' + easing;
    layout.style.clipPath = 'circle(' + geo.radius + 'px at ' + geo.x + 'px ' + geo.y + 'px)';
  });

  layout.addEventListener('transitionend', onEnd);
  /* 过渡被打断/被节流时 transitionend 不触发，定时兜底必须留住 */
  timer = window.setTimeout(finish, duration + CLEANUP_MARGIN_MS);
}

/**
 * 以圆形扩散过渡执行主题变更。
 *
 * @param origin 圆心元素（主题切换按钮）；为 null 时圆心取视口中心
 * @param apply  真正切换主题的回调，**必须同步改完 DOM**（写 data-theme），
 *               否则揭示期间圆内外会显示同一套配色
 */
export function sweepTheme(origin: HTMLElement | null, apply: () => void): void {
  if (typeof document === 'undefined' || !document.body) {
    apply();
    return;
  }
  if (prefersReducedMotion()) {
    apply();
    return;
  }

  /* 重入：上一轮还没收尾就先同步收尾，绝不叠层 */
  if (activeFinish !== null) {
    const previous = activeFinish;
    activeFinish = null;
    previous();
  }
  generation += 1;

  const duration = tokenNumber('--dur-4', FALLBACK_DURATION_MS);
  const easing = tokenText('--ease-reveal', FALLBACK_EASING);

  let applied = false;
  const applyOnce = function (): void {
    if (applied) return;
    applied = true;
    apply();
  };

  const mode = forcedMode();
  if (mode !== 'legacy') {
    const canViewTransition = typeof (document as DocumentWithViewTransition).startViewTransition === 'function';
    if (canViewTransition && runViewTransition(origin, applyOnce, duration, easing)) return;
  }

  runLegacy(origin, applyOnce, duration, easing);
}
