export type ThemeName = 'light' | 'dark';

/**
 * item.json 里声明的子目录节点，可无限层级。
 * 有 entry 的节点可被打开；只有 children 的节点是纯容器。
 */
export interface ResourceNode {
  slug: string;
  name: string;
  description?: string;
  icon?: string;
  order?: number;
  /** 多文件课件的页面路径（相对 item 目录）；单文件课件用 anchor 代替 */
  entry?: string;
  /** 单文件课件里的章节锚点（= section 的 id） */
  anchor?: string;
  children?: ResourceNode[];
  /** 由扫描插件写入：entry 指向的文件不存在 */
  missingEntry?: boolean;
}

export interface ResourceItem {
  slug: string;
  name: string;
  description: string;
  icon: string;
  order?: number;
  /** 远程内容地址；有值时优先于本地页面 */
  url?: string;
  /** 点击 item 卡片本体时打开的页面（相对 item 目录） */
  main?: string;
  /** 子目录树（手写，优先级高于 chapters:auto） */
  children?: ResourceNode[];
  /** "auto" = 扫描 main 指向的 HTML，自动读出章节作为子目录 */
  chapters?: 'auto';
  /** 同目录下是否真的存在 index.html */
  hasLocalEntry: boolean;
  /** 由扫描插件写入：main 指向的文件不存在 */
  mainMissing?: boolean;
}

export interface ResourceCategory {
  slug: string;
  name: string;
  description: string;
  icon: string;
  order?: number;
  items: ResourceItem[];
}

/** 一个已打开的标签 */
export interface OpenTab {
  /** item 用 categorySlug/itemSlug；子节点再接 /nodeSlug/... */
  id: string;
  title: string;
  src: string;
  closable: boolean;
  /** 首页标签没有真实地址，用 srcdoc 承载 */
  isHome: boolean;
}
