import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BRAND_ICON } from '../lib/brandIcon';
import { LoadingVeil } from './LoadingVeil';
import type { OpenTab, ThemeName } from '../types';

/**
 * 同时存活的 iframe 上限。超出的按「最久未激活」卸载，再激活时重新加载。
 *
 * 为什么要有上限：每个 iframe 都是一个完整文档，里面可能还在跑 rAF 与 CSS 动画。
 * 开 8 个标签 = 8 份渲染压力，这是「切标签发卡」的直接原因。
 * 6 是课堂实际同时使用的标签数经验值；被卸载的标签重载时会按 tab.src
 * （章节节点的 src 自带 #anchor）重新定位，不会回到页首。
 */
const MAX_LIVE_FRAMES = 6;

/**
 * 兜底：iframe load 之后最多再等这么久就撤遮罩。
 * 正常路径是课件在 boot() 末尾自报 `goodstudy-ready`；收不到的两种真实情况：
 *   1. 第三方应用型课件（目前只有 CyberChef）压根不引用 courseware-kit.js；
 *   2. 课件脚本执行失败。
 * 1.2s 是权衡：kit 页面的 ready 在 DOMContentLoaded 后立刻到达（远小于 1.2s），
 * 而 CyberChef 那种 58 MB 的页面若等 3s，加上它自己的加载时间会让遮罩停留 5 秒以上。
 */
const READY_TIMEOUT_MS = 1200;

/**
 * 总兜底：从 iframe **挂载**起算，不看有没有 load。
 *
 * 只在 onLoad 里挂兜底有一个致命缺口：一旦连接挂起、或被重定向循环拖住导致 load
 * 永不触发，`loaded` 永远是 false，遮罩就永久停在屏幕上，用户只能关标签。
 * 所以兜底必须从挂载那一刻开始。15s 足够覆盖最大的 CyberChef（本地 58 MB）慢盘首载。
 */
const TOTAL_TIMEOUT_MS = 15000;

interface ContentStageProps {
  tabs: OpenTab[];
  activeId: string;
  theme: ThemeName;
  /** iframe 每次加载完成后回调，宿主用它补发章节定位 */
  onTabLoad?: (tabId: string) => void;
}

function markTrue(prev: Record<string, boolean>, key: string): Record<string, boolean> {
  if (prev[key] === true) return prev;
  const next: Record<string, boolean> = {};
  for (const id in prev) next[id] = prev[id];
  next[key] = true;
  return next;
}

/**
 * 所有「存活」的 iframe 都保持挂载，只靠 visibility 切换可见性，
 * 这样在标签之间来回切换时课件状态不会丢失。
 */
export function ContentStage(props: ContentStageProps): React.ReactElement {
  /* 存活的 tab id，末尾 = 最近激活。首屏只有首页 */
  const [liveIds, setLiveIds] = useState<string[]>(function () {
    return props.tabs.map(function (tab) {
      return tab.id;
    });
  });
  /* iframe 的 load 是否完成 */
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  /* 课件是否自报渲染完成（kit.js 的 goodstudy-ready） */
  const [ready, setReady] = useState<Record<string, boolean>>({});

  const readyTimers = useRef<Record<string, number>>({});
  const totalTimers = useRef<Record<string, number>>({});

  /**
   * 收尾：这一个 tab 已经「能看了」。三条路都走这里（ready 消息 / load 后 1.2s 兜底 /
   * 挂载起 15s 总兜底），保证遮罩一定被撤，且三条路互不重复。
   *
   * `forced` = 「不要再等了」：撤除条件是 `loaded && ready`，而总兜底恰恰是
   * `load` 永不触发的情形 —— 光置 ready 遮罩依旧下不来，那等于没修。
   * 课件主动上报 ready（DOMContentLoaded 后）时不能置 loaded：那一刻同步子资源
   * 还没下完，提前露脸会看到半成品，所以那条路保持 forced = false。
   */
  const finish = useCallback(function (tabId: string, forced?: boolean) {
    const total = totalTimers.current[tabId];
    if (total !== undefined) {
      window.clearTimeout(total);
      delete totalTimers.current[tabId];
    }
    const readyTimer = readyTimers.current[tabId];
    if (readyTimer !== undefined) {
      window.clearTimeout(readyTimer);
      delete readyTimers.current[tabId];
    }

    if (forced) {
      setLoaded(function (prev) {
        return markTrue(prev, tabId);
      });
    }
    setReady(function (prev) {
      return markTrue(prev, tabId);
    });
  }, []);

  /* 课件 → 宿主：渲染完成上报。用 event.source 反查 tabId，与 App.tsx 的章节上报同一套手法 */
  useEffect(
    function () {
      function onMessage(event: MessageEvent) {
        const data = event.data as { type?: string } | null;
        if (!data || typeof data !== 'object' || data.type !== 'goodstudy-ready') return;

        const source = event.source as Window | null;
        const frames = document.querySelectorAll('iframe.stage__frame');
        let tabId = '';
        for (let i = 0; i < frames.length; i += 1) {
          const frame = frames[i] as HTMLIFrameElement;
          if (frame.contentWindow === source) tabId = frame.getAttribute('data-tab-id') || '';
        }
        if (!tabId) return;

        finish(tabId);
      }
      window.addEventListener('message', onMessage);
      return function () {
        window.removeEventListener('message', onMessage);
      };
    },
    [finish]
  );

  /* 卸载时清掉所有兜底定时器 */
  useEffect(function () {
    const readyMap = readyTimers.current;
    const totalMap = totalTimers.current;
    return function () {
      for (const id in readyMap) window.clearTimeout(readyMap[id]);
      for (const id in totalMap) window.clearTimeout(totalMap[id]);
    };
  }, []);

  useEffect(() => {
    setLiveIds(function (prev) {
      const next: string[] = [];
      for (let i = 0; i < prev.length; i += 1) {
        const id = prev[i];
        if (id === props.activeId) continue;
        let exists = false;
        for (let j = 0; j < props.tabs.length; j += 1) {
          if (props.tabs[j].id === id) {
            exists = true;
            break;
          }
        }
        if (exists) next.push(id);
      }
      next.push(props.activeId);
      while (next.length > MAX_LIVE_FRAMES) next.shift();
      return next;
    });
  }, [props.activeId, props.tabs]);

  /* 被卸载的 iframe 要把「已加载 / 已就绪」一起清掉，重新激活时才会重新显示加载层；
     同时为每个存活标签挂上总兜底（挂载即算，不等 onLoad）。 */
  useEffect(() => {
    setLoaded(function (prev) {
      let dropped = false;
      const next: Record<string, boolean> = {};
      for (const id in prev) {
        if (liveIds.indexOf(id) === -1) dropped = true;
        else next[id] = prev[id];
      }
      return dropped ? next : prev;
    });
    setReady(function (prev) {
      let dropped = false;
      const next: Record<string, boolean> = {};
      for (const id in prev) {
        if (liveIds.indexOf(id) === -1) dropped = true;
        else next[id] = prev[id];
      }
      return dropped ? next : prev;
    });

    for (let i = 0; i < liveIds.length; i += 1) {
      const id = liveIds[i];
      if (totalTimers.current[id] !== undefined) continue;
      totalTimers.current[id] = window.setTimeout(function () {
        delete totalTimers.current[id];
        finish(id, true);
      }, TOTAL_TIMEOUT_MS);
    }
    for (const id in totalTimers.current) {
      if (liveIds.indexOf(id) !== -1) continue;
      window.clearTimeout(totalTimers.current[id]);
      delete totalTimers.current[id];
    }
  }, [liveIds, finish]);

  const activeTab = props.tabs.filter(function (tab) {
    return tab.id === props.activeId;
  })[0];
  /* 文档到位（loaded）且课件自报就绪（ready）才撤遮罩 */
  const activeLoading =
    !!activeTab && !activeTab.isHome && !(loaded[props.activeId] === true && ready[props.activeId] === true);

  return (
    <div className="stage">
      {props.tabs.map(function (tab) {
        const isActive = tab.id === props.activeId;

        if (tab.isHome) {
          return (
            <div key={tab.id} className={'welcome' + (isActive ? ' welcome--active' : '')}>
              <img className="brand-icon welcome__logo" src={BRAND_ICON} alt="" aria-hidden="true" />
              <div className="welcome__title">交互式课件资源平台</div>
              <p className="welcome__hint">
                从左侧选择一个课件开始
                <br />
                带箭头的课件可以展开章节，已打开的课件会留在标签栏
              </p>
            </div>
          );
        }

        if (liveIds.indexOf(tab.id) === -1) return null;

        return (
          <iframe
            key={tab.id}
            data-tab-id={tab.id}
            className={
              'stage__frame' +
              (isActive ? ' stage__frame--active' : '') +
              /* 只有课件自报就绪后才淡入：在此之前 iframe 即使已加载完也是透明的，
                 课件自己的 loading 动画不会在当地遮罩之前露脸。 */
              (ready[tab.id] === true ? ' stage__frame--ready' : '')
            }
            src={tab.src}
            title={tab.title}
            onLoad={(event) => {
              setLoaded(function (prev) {
                return markTrue(prev, tab.id);
              });
              /* 兜底：课件没上报就绪时，1.2 秒后强制撤遮罩 */
              if (readyTimers.current[tab.id] === undefined) {
                readyTimers.current[tab.id] = window.setTimeout(function () {
                  delete readyTimers.current[tab.id];
                  finish(tab.id, true);
                }, READY_TIMEOUT_MS);
              }

              if (props.onTabLoad) props.onTabLoad(tab.id);
              const win = event.currentTarget.contentWindow;
              if (!win) return;
              try {
                win.postMessage({ type: 'goodstudy-theme', theme: props.theme }, '*');
              } catch {
                /* 跨域课件收不到，属预期 */
              }
            }}
          />
        );
      })}

      <LoadingVeil visible={activeLoading} />
    </div>
  );
}
