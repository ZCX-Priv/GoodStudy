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

interface LoadingVeilProps {
  visible: boolean;
  /**
   * 真实进度 0–100 的整数，由 ContentStage 的 LoadTracker 给出。
   * 只会变大、ready 之前永远不会是 100 —— 这里不做任何平滑或插值，
   * 只把已到达的值画出来（条的宽度过渡交给 CSS）。
   */
  percent?: number;
  /**
   * 淡出前要交付的底色：同源读到的课件真实背景色。
   * 遮罩底色（--bg-cat）与课件底色（--bg-main 或课件自带色）若不同源，
   * 淡出那 200ms 就是「白底遮罩 → 深色内容」的硬边，所以先缓变过去再淡出。
   * 拿不到（跨域/透明）时留空，保持令牌色。
   */
  handoffBg?: string;
}

/**
 * 课件加载页：四层指示器
 *   1. icon.svg（88px，呼吸 2.4s）
 *   2. 「交互式课件」标题行 —— 让这一层有主语，不是一个通用加载器
 *   3. 真实进度条（280×4，宽度由真实信号驱动，不再是左右摆动的不确定态）
 *   4. 单行字幕「加载中 · 47%」
 *
 * 动效全在 CSS 里（呼吸 / 高光流动都是 @keyframes），组件不持有任何动画定时器：
 * 一是不能依赖 requestAnimationFrame 推进（CDP、后台标签页里 rAF 会冻结，
 * 靠它设置可见性会让遮罩永远停在 transparent）；二是低端机上不会有 setInterval 堆积。
 * 组件只保留两类 setTimeout：最短停留、淡出后卸载。
 *
 * 与 iframe 的配合见 ContentStage：iframe 在 ready 之前 `opacity: 0`，
 * 所以课件自带的 loading 动画不会在宿主遮罩之前露脸。
 */
export function LoadingVeil(props: LoadingVeilProps): React.ReactElement | null {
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

  const pct = Math.max(0, Math.min(100, Math.round(props.percent || 0)));

  /* 进度用 scaleX 而不是 width：width 过渡靠主线程 tick 推进，加载最吃力的那几百毫秒
     里主线程被 iframe 解析占满，实测条会停在 0 宽而数字已经是 100%。
     scaleX 走合成层，不依赖主线程、不触发重排。 */
  const style: React.CSSProperties = { transform: 'scaleX(' + pct / 100 + ')' };
  const rootStyle: React.CSSProperties | undefined = props.handoffBg
    ? { backgroundColor: props.handoffBg }
    : undefined;

  return (
    <div
      className={'veil' + (fading ? ' veil--off' : ' veil--on')}
      role="status"
      aria-label="正在加载课件"
      style={rootStyle}
    >
      <span className="veil__mark" aria-hidden="true">
        <img className="veil__logo" src={BRAND_ICON} alt="" />
      </span>

      <span className="veil__label" aria-hidden="true">
        交互式课件
      </span>

      <span className="veil__track" aria-hidden="true">
        <span className="veil__fill" style={style} />
      </span>

      <span className="veil__words" aria-hidden="true">
        加载中 · <span className="veil__pct">{pct}%</span>
      </span>
    </div>
  );
}
