import { ICON_BODY } from './icon-svg';
import { ICON_NAMES, FALLBACK_ICON, resolveIconName } from './icons';

export interface HostIconsApi {
  /** 取一个图标的 SVG 字符串 */
  get(name: string, size?: number): string;
  /** 把 root 内所有 [data-lucide] 占位元素替换成 SVG，返回替换数量 */
  render(root?: Document | Element | null): number;
  /** 当前可用的图标名 */
  names: string[];
}

/**
 * 拼一个完整 SVG 字符串。
 * wrapper 与 src/lib/icons.tsx 的 <Icon> 完全同构；
 * 不用 renderToStaticMarkup —— 那会把 react-dom/server（min 35 KB）拖进客户端包。
 */
function svgFor(name: string, size: number): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"' +
    ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (ICON_BODY[resolveIconName(name)] || '') +
    '</svg>'
  );
}

/**
 * 把宿主图标能力挂到 window.HostIcons。
 * 同源的本地课件可以直接：
 *   <i data-lucide="Cpu"></i>
 *   <script>parent.HostIcons.render(document);</script>
 * 跨域 iframe（远程 url）拿不到 parent，这是浏览器安全边界。
 */
export function installHostIcons(): void {
  const api: HostIconsApi = {
    get(name, size) {
      return svgFor(name, typeof size === 'number' ? size : 16);
    },
    render(root) {
      const scope: Document | Element = root ? root : document;
      const nodes = scope.querySelectorAll('[data-lucide]');
      let count = 0;
      for (let i = 0; i < nodes.length; i += 1) {
        const el = nodes[i] as HTMLElement;
        if (el.getAttribute('data-host-icons-done') === '1') continue;
        const name = el.getAttribute('data-lucide') || FALLBACK_ICON;
        const rawSize = el.getAttribute('data-lucide-size');
        const size = rawSize ? parseInt(rawSize, 10) || 16 : 16;
        el.innerHTML = svgFor(name, size);
        el.setAttribute('data-host-icons-done', '1');
        count += 1;
      }
      return count;
    },
    names: ICON_NAMES.slice(),
  };

  (window as unknown as { HostIcons: HostIconsApi }).HostIcons = api;
}
