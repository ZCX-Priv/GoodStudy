import { useCallback, useEffect, useRef, useState } from 'react';
import { sweepTheme } from '../lib/themeSweep';
import type { ThemeName } from '../types';

/** 三个地方必须一致：index.html 首屏内联脚本、本文件、resources/_shared/theme-boot.js */
export const THEME_STORAGE_KEY = 'courseware-theme';

function readInitialTheme(): ThemeName {
  /* index.html 的内联脚本已经把最终值写到 data-theme，这里直接沿用，避免闪一下 */
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'dark' || attr === 'light') return attr;

  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch (e) {
    /* 隐私模式下 localStorage 可能不可用 */
  }

  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

/**
 * 同步落地主题：写 <html data-theme> + localStorage。
 *
 * 必须同步执行（不能等到 useEffect）：圆形揭示的 apply 回调要求在这次调用里
 * 就把 DOM 改完，否则揭示开头圆内外的配色会不一致。localStorage 同步写还有
 * 第二个作用——同源 iframe 里的 courseware-kit 靠 storage 事件跟主题。
 */
function applyThemeToDocument(next: ThemeName): void {
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch (e) {
    /* 忽略写入失败 */
  }
  applyThemeColor(next);
}

/**
 * 同步 <meta name="theme-color">：手机装成独立窗口（PWA）后，这条决定顶部状态栏 /
 * 标题栏那条色带的颜色。取值与 tokens.css 的 --bg-main 逐项一致，避免多一个色值来源。
 */
function applyThemeColor(next: ThemeName): void {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', next === 'dark' ? '#181a1e' : '#ffffff');
}

/**
 * 课件 iframe 主动切主题时没有点击坐标。圆心取侧栏那颗主题按钮 —— 它才是
 * 用户心里的"开关"；取不到时 sweepTheme 会自动退回视口中心。
 */
function themeButtonElement(): HTMLElement | null {
  return document.querySelector('[data-theme-toggle]') as HTMLElement | null;
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeName>(readInitialTheme);
  /* 最新值镜像：toggle 的回调不能依赖 theme，否则每次切换都要重建它，
     层层传下去会让 Sidebar 与整棵树白白重渲染一次。 */
  const themeRef = useRef<ThemeName>(theme);
  themeRef.current = theme;

  /* 幂等兜底：首屏初始化，以及任何没走 sweepTheme 的状态变更 */
  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  /**
   * 统一的落点：先同步改 DOM/locMem，再提交 React 状态。
   * 同步更新 themeRef 是为了连点时第二次 toggle 拿到的是最新主题
   * （React 状态更新要等下一次渲染才可见）。
   */
  const commit = useCallback((next: ThemeName) => {
    themeRef.current = next;
    applyThemeToDocument(next);
    setThemeState(next);
  }, []);

  /** 供课件 iframe 回传主题变更时调用（课件侧调 CoursewareKit.theme.set） */
  const setTheme = useCallback(
    (next: ThemeName) => {
      if (next !== 'dark' && next !== 'light') return;
      /* 渲染值没变就不放动画：无意义的快照定格比不动更糟 */
      if (next === themeRef.current) return;
      sweepTheme(themeButtonElement(), function () {
        commit(next);
      });
    },
    [commit]
  );

  /**
   * 带圆形扩散的切换：圆心取 origin（主题按钮）。
   * 取不到元素、或系统开了「减少动态效果」时，sweepTheme 会直接切换。
   */
  const toggle = useCallback(
    (origin?: HTMLElement | null) => {
      const next: ThemeName = themeRef.current === 'dark' ? 'light' : 'dark';
      sweepTheme(origin || null, function () {
        commit(next);
      });
    },
    [commit]
  );

  return { theme, toggle, setTheme };
}
