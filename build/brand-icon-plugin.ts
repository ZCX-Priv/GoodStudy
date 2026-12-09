import type { Plugin } from 'vite';
import { BRAND_ICON } from '../src/lib/brandIcon';

/**
 * 品牌图标占位符注入。
 *
 * 背景：图标是全站唯一的一份文件（public/icons/brand.svg），但 index.html 里有三处
 * 需要引用它 —— favicon、preload、首屏 boot 的 <img src>。首屏那一层必须内联在 HTML
 * 里（React 还没跑），所以不可能从模块里读。
 *
 * 做法：index.html 里写 `%BRAND_ICON%`，构建期（dev 与 build 同一条路径）替换成
 * `src/lib/brandIcon.ts` 里的那一个常量。于是：
 *   - 定义点只有一处（brandIcon.ts），改图标只需覆盖 public/icons/brand.svg；
 *   - HTML 里不会出现第二份字面量，也就不会出现「改了 import 忘了改 HTML」；
 *   - Vite 不会再为它生成 /assets/icon-<hash>.svg 副本。
 *
 * order: 'pre' 必须保留 —— Vite 自己也会处理 HTML 里的 `%...%`（env 替换），
 * 先替换掉自己的占位符，能确保它不会碰到未定义变量。
 */
export function brandIconPlugin(): Plugin {
  const token = '%BRAND_ICON%';

  return {
    name: 'goodstudy:brand-icon',
    enforce: 'pre',

    transformIndexHtml: {
      order: 'pre',
      handler(html: string): string {
        const out = html.split(token).join(BRAND_ICON);

        /* 占位符残留 = 拼写错误或被别的插件改坏了：宁可构建失败，也不要发布一个 404 的图标 */
        if (out.indexOf('%BRAND_ICON') !== -1) {
          throw new Error('[brand-icon] index.html 里的 %BRAND_ICON% 占位符没有被完整替换');
        }
        return out;
      },
    },
  };
}
