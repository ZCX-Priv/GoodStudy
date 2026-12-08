import React from 'react';
import { ICON_BODY } from './icon-svg';

/**
 * 图标白名单（唯一事实源）。
 *
 * resources 里 json 的 icon 字段写这里存在的名字；写错会退化成 FileText。
 * SVG 数据不在这里手写：`scripts/build-icon-fallbacks.ts` 会按这份名单生成
 *   - src/lib/icon-svg.ts                     宿主用（纯字符串，不引 lucide-react）
 *   - resources/_shared/courseware-kit.js     兜底用（宿主图标桥不可用时）
 * 好处是宿主包里同时省掉 lucide-react 与 react-dom/server 两笔体积。
 *
 * 新增图标：下面加一行 → 重跑 `bun scripts/build-icon-fallbacks.ts`。
 * 映射规则见 docs/03-components.md §20。
 */
export const ICON_NAMES: string[] = [
  /* 分类与课件主图标 */
  'Monitor', 'Rocket', 'Lock', 'Microchip', 'ShieldAlert', 'Network', 'Table',
  'History', 'Boxes', 'Cpu', 'Gamepad2', 'Keyboard', 'Presentation', 'FolderTree',
  'Terminal', 'Type', 'Hash', 'FileSearch', 'FileText', 'Layers', 'Wrench', 'Key',
  'FlaskConical', 'Link', 'Blocks', 'Code', 'Workflow', 'GitMerge', 'MemoryStick',
  'FileCode', 'Clock', 'Crosshair', 'Target', 'Box', 'Package', 'Bug', 'Zap', 'Search',
  'Shield', 'Activity', 'Database', 'Folder', 'Wifi', 'Siren', 'MessageSquare',
  'BookOpen', 'Swords', 'Ghost', 'Radar', 'Factory', 'Server', 'Play', 'List',
  'Sun', 'Moon', 'ChevronLeft', 'ChevronRight', 'ChevronDown', 'X',
  'Settings', 'Ruler', 'RefreshCw', 'CircleCheck', 'CircleX', 'Puzzle', 'Laptop',
  'ArrowRight', 'Lightbulb', 'Sliders', 'Tag',
  'Wallet',
  /* 06 · 网络安全：16 页原 emoji 的对应物，映射见 docs/03-components.md §20 */
  'Building', 'Smartphone', 'Globe', 'LockKeyhole', 'ShieldCheck', 'ShieldX',
  'TriangleAlert', 'Skull', 'BarChart3', 'TrendingUp', 'File', 'Radio', 'Bot', 'Flame',
  'Coffee', 'ArrowDown', 'ArrowUp', 'Mail', 'User', 'Users', 'Router', 'HardDrive', 'Gauge', 'Waves', 'Cable',
  /* 04 · 汇编语言：8086 实验室的「单步执行」在旧图标表里没有对应物 */
  'StepForward',
  /* 01 · 计算机硬件 3D 实验室：原 19 个自绘 sprite 的对应物 */
  'CircuitBoard', 'Fan', 'Move', 'Rotate3d', 'Plus', 'Minus', 'Scan',
  /* 01 · 命令行模拟练习：通关与彩蛋类 emoji 的对应物 */
  'Trophy', 'PartyPopper',
];

export const FALLBACK_ICON = 'FileText';

const KNOWN: Record<string, true> = {};
for (let i = 0; i < ICON_NAMES.length; i += 1) KNOWN[ICON_NAMES[i]] = true;

/** 白名单外的名字一律回退，避免渲染出空白方块 */
export function resolveIconName(name: string | undefined | null): string {
  if (name && KNOWN[name] === true) return name;
  return FALLBACK_ICON;
}

interface IconProps {
  name: string;
  size?: number;
  className?: string;
}

/**
 * 图标组件：直接把预生成的 SVG 内部标记塞进 <svg> 包裹层。
 * 不引 lucide-react —— 图标数据在构建期就固化成字符串了（见文件头说明）。
 */
export function Icon(props: IconProps): React.ReactElement {
  const size = props.size === undefined ? 16 : props.size;
  return React.createElement('svg', {
    xmlns: 'http://www.w3.org/2000/svg',
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    className: props.className,
    dangerouslySetInnerHTML: { __html: ICON_BODY[resolveIconName(props.name)] || '' },
  });
}
