/**
 * 品牌图标的唯一来源（全局常量）。
 *
 * 图标本体只有一份文件：`public/icons/brand.svg`。
 * 这里导出的是它的 URL，`index.html` 里三处引用（preload / favicon / 首屏 boot 的 <img>）
 * 由 `build/brand-icon-plugin.ts` 在构建期把 `%BRAND_ICON%` 占位符替换成同一个值 ——
 * 所以全站只有一个定义点：**换图标 = 覆盖 public/icons/brand.svg 这一个文件**，
 * 源码里不需要再改任何一行。
 *
 * 为什么用 public/ 下的稳定 URL 而不是 `import icon.svg`：
 *   1. import 会产出 /assets/icon-<hash>.svg，改图就换 URL，PWA manifest 里没法写死；
 *   2. 稳定名 + 无缓存头（public/_headers 已移除）= 覆盖即生效，且全站同一 URL 只传输一次。
 *
 * 尺寸与缩放规则写在 app.css 的 .brand-icon 里，与图片本身的比例/格式无关：
 * 固定的方形占位 + object-fit: contain，所以换成任何图片都不会变形、不会撑破布局。
 */
export const BRAND_ICON = '/icons/brand.svg';
