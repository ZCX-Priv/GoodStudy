/* ==========================================================================
   loadProgress.ts —— 加载页的「真实百分比」采集器

   为什么不是一个简单的定时器动画：浏览器**没有任何 API** 能给出「这个文档还要
   下载多少字节」。`PerformanceResourceTiming` 只有完成后的 transferSize；用
   fetch 预取会与 iframe 争抢同一份资源（CyberChef 58 MB 会实打实下载两遍），
   并把加载串行化 —— 那就是「阻塞」。

   所以这里的百分比 = **真实里程碑 + 真实子资源完成比** 的加权。每个数字都能
   追溯到一条真实信号，没有任何一格是编造的：

     requested   iframe 已挂载                          6
     committed   导航已提交（contentDocument 不再是 about:blank）  14
     interactive DOM 解析完（readyState = interactive） 30
     resRatio    子资源完成比（img / stylesheet / media）  30 → 80
     loaded      iframe onLoad（同步资源全部完成）        86
     ready       课件自报渲染完成（goodstudy-ready）      100

   分母只在 interactive 之后采集：此刻 DOM 解析完毕，资源元素集合已稳定，比例
   不会因为「后面又冒出新的 img」而回退。interactive 之前用里程碑顶住，不猜。

   Chrome 80 约束：不用 ||= / ??= / .at() / Object.hasOwn。全部 ES5 可跑。
   ========================================================================== */

/** 进度权重表。改这里的数字等于改观感节奏，注释里写清依据再动。 */
export const P = {
  /** 请求已发出：遮罩一出现就不该是 0%，6 表示「动起来了但没有证据」 */
  requested: 6,
  /** 导航已提交：已经有了真实响应 */
  committed: 14,
  /** DOM 解析完：页面骨架已立住 */
  interactive: 30,
  /** 子资源完成比的上端：留 20 给 load→ready 这两步 */
  resTop: 80,
  /** 文档与同步资源全部完成 */
  loaded: 86,
  /** 课件自报渲染完成 */
  ready: 100,
};

export interface LoadSignals {
  requested: boolean;
  committed: boolean;
  interactive: boolean;
  resDone: number;
  resTotal: number;
  loaded: boolean;
  ready: boolean;
}

export function createSignals(): LoadSignals {
  return {
    requested: false,
    committed: false,
    interactive: false,
    resDone: 0,
    resTotal: 0,
    loaded: false,
    ready: false,
  };
}

/**
 * 由信号算百分比。纯函数，便于单独验算。
 * 单调性不在这里保证（这里可能因分母变大而变低），由 LoadTracker 钳制。
 */
export function computePercent(s: LoadSignals): number {
  if (s.ready) return P.ready;
  if (s.loaded) return P.loaded;
  if (!s.interactive) {
    if (s.committed) return P.committed;
    return s.requested ? P.requested : 0;
  }
  /* 没有待完成的子资源时直接顶到本段上端：那不是「卡住」，是真的没事可等 */
  const ratio = s.resTotal > 0 ? Math.min(1, s.resDone / s.resTotal) : 1;
  const span = P.resTop - P.interactive;
  return P.interactive + Math.round(ratio * span);
}

/* ---------- 子资源真实计数 ---------- */

/** 1 = img，2 = stylesheet，3 = media */
type ResKind = 1 | 2 | 3;

export interface ResCache {
  els: Element[];
  kinds: ResKind[];
  total: number;
}

export function createResCache(): ResCache {
  return { els: [], kinds: [], total: 0 };
}

/**
 * 采集一次资源元素集。只在 interactive 时与之后低频重采（见 LoadTracker）。
 * 为什么是这三类：脚本的完成由 `interactive` 里程碑覆盖（同步脚本解析完才
 * interactive），重复计入会让分母膨胀；图片/样式/媒体才是「正在慢慢下载」的主体。
 */
export function collectResources(doc: Document, cache: ResCache): void {
  const els: Element[] = [];
  const kinds: ResKind[] = [];

  const imgs = doc.images;
  for (let i = 0; i < imgs.length; i += 1) {
    els.push(imgs[i]);
    kinds.push(1);
  }

  const links = doc.querySelectorAll('link[rel~="stylesheet"]');
  for (let i = 0; i < links.length; i += 1) {
    els.push(links[i]);
    kinds.push(2);
  }

  const media = doc.querySelectorAll('video, audio');
  for (let i = 0; i < media.length; i += 1) {
    els.push(media[i]);
    kinds.push(3);
  }

  cache.els = els;
  cache.kinds = kinds;
  cache.total = els.length;
}

/**
 * 数已完成的数量。
 * 失败/无 src 的 img 也算完成 —— 它们是「已解决」，不是「还在等」，
 * 否则一张 404 的图会让进度永远差一格。任何访问异常同样按完成处理。
 */
export function countDone(cache: ResCache): number {
  const els = cache.els;
  const kinds = cache.kinds;
  let done = 0;

  for (let i = 0; i < els.length; i += 1) {
    const el = els[i] as unknown as {
      complete?: boolean;
      sheet?: unknown;
      readyState?: number;
    };
    try {
      if (kinds[i] === 1) {
        if (el.complete) done += 1;
      } else if (kinds[i] === 2) {
        if (el.sheet) done += 1;
      } else if ((el.readyState || 0) >= 1) {
        done += 1;
      }
    } catch (e) {
      done += 1;
    }
  }

  return done;
}

/* ---------- 采集器 ---------- */

export interface LoadTrackerOptions {
  /** 取当前 iframe 文档。跨域时浏览器直接返回 null，这里不要抛。 */
  getDoc: () => Document | null;
  /** 整数百分比变化时回调（只会变大） */
  onPercent: (pct: number) => void;
  /** 采样间隔：活动标签 120ms，后台标签 300ms */
  intervalMs?: number;
}

const DEFAULT_INTERVAL = 120;
/** 每 10 个 tick（≈1.2s）重采一次元素集：动态插入的图片也能被计入，但不会每秒遍历大文档 */
const RECOLLECT_EVERY = 10;

/**
 * 一个标签一个实例。所有 DOM 访问都包在 try/catch 里：
 * 跨域课件（types.ts 的 item.url 保留了远程能力）读不到 document 时，
 * 自动退化为纯里程碑进度 —— 不报错、不阻塞、不假装。
 */
export class LoadTracker {
  private signals: LoadSignals;
  /** 单调钳制后的显示值：只增不减，且 ready 之前永不到 100 */
  private shown: number;
  private timer: number | null;
  private intervalMs: number;
  private cache: ResCache;
  private ticks: number;
  private getDoc: () => Document | null;
  private onPercent: (pct: number) => void;
  private disposed: boolean;

  constructor(options: LoadTrackerOptions) {
    this.signals = createSignals();
    this.signals.requested = true;
    this.shown = 0;
    this.timer = null;
    this.intervalMs = options.intervalMs || DEFAULT_INTERVAL;
    this.cache = createResCache();
    this.ticks = 0;
    this.getDoc = options.getDoc;
    this.onPercent = options.onPercent;
    this.disposed = false;
  }

  start(): void {
    if (this.disposed || this.timer !== null) return;
    this.timer = window.setInterval(
      () => {
        this.tick();
      },
      this.intervalMs
    );
    /* 立刻出一次值：遮罩一出现就有 6%，不是 0% */
    this.emit();
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  dispose(): void {
    this.disposed = true;
    this.stop();
  }

  /** 活动/后台切换采样频率。值没变就不重建定时器。 */
  setIntervalMs(ms: number): void {
    if (this.disposed || ms === this.intervalMs) return;
    this.intervalMs = ms;
    if (this.timer !== null) {
      this.stop();
      this.start();
    }
  }

  noteLoaded(): void {
    if (this.disposed) return;
    this.signals.loaded = true;
    this.emit();
  }

  noteReady(): void {
    if (this.disposed) return;
    this.signals.ready = true;
    this.emit();
    this.stop();
  }

  private tick(): void {
    if (this.disposed) return;
    this.ticks += 1;

    let doc: Document | null = null;
    try {
      doc = this.getDoc();
    } catch (e) {
      doc = null;
    }

    if (doc) {
      try {
        /* 初始文档是 about:blank；URL 变了才说明导航真的提交了 */
        if (!this.signals.committed && doc.URL && doc.URL !== 'about:blank') {
          this.signals.committed = true;
        }
        if (!this.signals.interactive && (doc.readyState === 'interactive' || doc.readyState === 'complete')) {
          this.signals.interactive = true;
          collectResources(doc, this.cache);
        }
        if (this.signals.interactive && !this.signals.loaded) {
          /* 低频重采：动态插入的图片/媒体也会被算进去，但不会每次 tick 都遍历大文档 */
          if (this.ticks % RECOLLECT_EVERY === 0) collectResources(doc, this.cache);
          this.signals.resDone = countDone(this.cache);
          this.signals.resTotal = this.cache.total;
        }
      } catch (e) {
        /* 跨域/文档已销毁：保持已有信号，靠里程碑与兜底收尾 */
      }
    }

    this.emit();
  }

  private emit(): void {
    const next = computePercent(this.signals);
    if (next > this.shown) {
      this.shown = next;
      this.onPercent(next);
    }
  }
}
