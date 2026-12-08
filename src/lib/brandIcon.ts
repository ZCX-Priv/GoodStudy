import iconUrl from '../../icon.svg';

/**
 * 品牌图标的唯一取图出口。
 *
 * 换图标只换项目根目录的 icon.svg（或改这一行的 import），
 * 尺寸与缩放规则写在 app.css 的 .brand-icon 里，与图片本身的比例/格式无关：
 * 固定的方形占位 + object-fit: contain，所以换成任何图片都不会变形、不会撑破布局。
 */
export const BRAND_ICON: string = iconUrl;
