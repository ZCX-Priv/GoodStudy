import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/tokens.css';
import './styles/base.css';
import './styles/app.css';

/**
 * 首屏加载页（index.html 里的 `#boot`）的里程碑接口。
 *
 * 只有三件事由这里上报 —— 它们是 React 侧唯一可观测的**真实事件**：
 *   module  本模块开始执行（= 主 JS 已下载并执行）
 *   commit  React 已把 DOM 提交完（Booter 的 useEffect 在 commit 之后运行）
 *   paint   首帧真的画出来了（双 requestAnimationFrame）
 *
 * 进度引擎、缓动规则、超时与淡出全部在 index.html 的内联脚本里，这里只负责
 * "在正确的时刻说一句真话"，不参与任何数值计算。
 */
type BootName = 'shown' | 'styled' | 'module' | 'commit' | 'paint';

interface BootReporter {
  mark: (name: BootName) => void;
  finish: () => void;
}

function bootReporter(): BootReporter | null {
  const w = window as unknown as { __boot?: BootReporter };
  return w.__boot || null;
}

/* 模块执行即上报：脚本能跑到这里，说明 221 KB 的包已经下载并开始执行 */
const reporter = bootReporter();
if (reporter) reporter.mark('module');

/**
 * 首帧交接：commit 后上报 commit，双帧后上报 paint 并触发淡出。
 *
 * 为什么用双 rAF：commit 只代表 DOM 已更新，屏幕上还没画；等两个动画帧
 * 才能确定首帧真的绘制了 —— 否则遮罩会在内容出现之前就淡出，露出空白。
 * 但 rAF 在后台标签页/部分低端机上可能完全不推进，所以必须同时挂一个
 * setTimeout 兜底，否则首屏会永远停在加载页。
 */
function FirstPaintMarker(props: { children: React.ReactNode }): React.ReactElement {
  useEffect(function () {
    const r = bootReporter();
    if (r) r.mark('commit');

    let fired = false;
    function painted() {
      if (fired) return;
      fired = true;
      const reporter = bootReporter();
      if (!reporter) return;
      reporter.mark('paint');
      reporter.finish();
    }

    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(painted);
      });
    }
    window.setTimeout(painted, 260);
  }, []);

  return React.createElement(React.Fragment, null, props.children);
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  React.createElement(FirstPaintMarker, null, React.createElement(App, null))
);

/* 不用 StrictMode：dev 下 effect 双调用会让 iframe 被重复创建/销毁 */
