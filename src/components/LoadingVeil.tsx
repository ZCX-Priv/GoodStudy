import React, { useEffect, useRef, useState } from 'react';
import { BRAND_ICON } from '../lib/brandIcon';

/**
 * 最短可见时长。
 *
 * 上一版用「延迟 120ms 再显示」来避免快速加载时闪一下 —— 代价是**每次加载都先白屏 120ms**。
 * 现在改成反向策略：**立即显示**（不留白屏窗口），用最短停留来吸收快加载的一闪。
 */
const MIN_VISIBLE_MS = 320;
/** 淡出时长，与 CSS 的 --dur-2 对齐 */
const FADE_MS = 200;

/**
 * 课件加载中的三层指示器：
 *   1. icon.svg（88px，呼吸 2.4s）
 *   2. 微软式左右摆动的进度条（不确定态，永远不到 100%）
 *   3. 单行垂直滚动字幕：等待响应中 → 加载资源中 → 页面渲染中（2.4s 一轮）
 *
 * 三层的动画全在 CSS 里（呼吸 / 摆动 / 滚动都是 @keyframes），组件不持有任何动画定时器：
 * 一是不能依赖 requestAnimationFrame 推进（CDP、后台标签页里 rAF 会冻结，
 * 靠它设置可见性会让遮罩永远停在 transparent）；二是低端机上不会有 setInterval 堆积。
 * 组件只保留两类 setTimeout：最短停留、淡出后卸载。
 *
 * 与 iframe 的配合见 ContentStage：iframe 在 ready 之前 `opacity: 0`，
 * 所以课件自带的 loading 动画不会在宿主遮罩之前露脸。
 *
 * 注意：这里是**课件 iframe 的遮罩**，不是应用首屏。应用首屏的加载页在
 * index.html 里内联实现（`.boot`），见 docs/02-layout.md §1.3。
 */
export function LoadingVeil(props: { visible: boolean }): React.ReactElement | null {
  const [mounted, setMounted] = useState(false);
  const [fading, setFading] = useState(false);
  const shownAt = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    function clearTimers() {
      for (let i = 0; i < timers.current.length; i += 1) window.clearTimeout(timers.current[i]);
      timers.current = [];
    }

    clearTimers();

    if (props.visible) {
      if (shownAt.current === 0) shownAt.current = Date.now();
      setMounted(true);
      setFading(false);
      return clearTimers;
    }

    /* 隐藏请求：补足最短停留，再淡出、再卸载 */
    const elapsed = shownAt.current === 0 ? MIN_VISIBLE_MS : Date.now() - shownAt.current;
    const wait = Math.max(0, MIN_VISIBLE_MS - elapsed);

    const startFade = window.setTimeout(function () {
      setFading(true);
      const unmount = window.setTimeout(function () {
        setMounted(false);
        shownAt.current = 0;
      }, FADE_MS);
      timers.current.push(unmount);
    }, wait);
    timers.current.push(startFade);

    return clearTimers;
  }, [props.visible]);

  if (!mounted) return null;

  return (
    <div
      className={'veil' + (fading ? ' veil--off' : ' veil--on')}
      role="status"
      aria-label="正在加载课件"
    >
      <span className="veil__mark" aria-hidden="true">
        <img className="veil__logo" src={BRAND_ICON} alt="" />
      </span>

      <span className="veil__track" aria-hidden="true">
        <span className="veil__runner" />
      </span>

      <span className="veil__words" aria-hidden="true">
        <span className="veil__words-inner">
          <span>等待响应中</span>
          <span>加载资源中</span>
          <span>页面渲染中</span>
        </span>
      </span>
    </div>
  );
}
