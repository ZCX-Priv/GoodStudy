# 交互式课件平台

面向课堂授课的课件导航站。左侧资源树、右侧多标签 iframe，白昼/黑夜双主题。

## 技术栈

React 18.3 + TypeScript + Vite 5.4 + Lucide 图标。**构建目标锁定 chrome80**，兼容 Windows 7 上的老浏览器。

## 常用命令

```bash
npm install      # 安装依赖
npm run dev      # 开发，默认 http://127.0.0.1:5173
npm run build    # 类型检查 + 生产构建，产物在 dist/
npm run preview  # 本地预览构建产物
```

部署时把 `dist/` 整个目录丢给 IIS / Nginx 即可。

## 目录结构

```
resources/            课件资源（插件式，增删不需要改代码）
  <分类>/
    category.json     分类元数据
    <项目>/
      item.json       项目元数据
      index.html      可选：本地课件入口
build/
  resources-plugin.ts 扫描 resources、提供 /resources 静态服务、构建时拷贝
src/
  components/         侧栏、标签栏、iframe 舞台
  hooks/              主题、折叠、标签页状态
  lib/                资源解析、图标白名单、iframe 图标桥
  styles/             tokens（双主题变量）/ base / app
```

## 新增课件

见 [resources/README.md](resources/README.md)。要点：在 `resources/` 下建分类文件夹和项目文件夹，各放一个 json。
保存后 dev 环境会自动刷新；生产环境需要重新 `npm run build`。

## Chrome 80 兼容约定

改样式时请避开这些（它们的最低版本都高于 80）：

| 特性 | 最低 Chrome | 本项目替代方案 |
|---|---|---|
| flex 布局的 `gap` | 84 | 用 `margin`，grid 的 gap 可以用 |
| `inset` | 87 | 写 `top/right/bottom/left` |
| `:focus-visible` | 86 | 用 `:focus` |
| `:is()` / `:where()` | 88 | 写完整选择器 |
| `aspect-ratio` | 88 | 定高 |
| `scrollbar-width` | 121 | 用 `::-webkit-scrollbar` |

JS 侧避开：逻辑赋值 `||= &&= ??=`（85）、`Object.hasOwn`（93）、`.at()`（92）、`String.replaceAll`（85）。
`build.target` 与 `cssTarget` 已设为 `chrome80`，但语法降级不覆盖 API，写代码时仍需注意。

## 已知边界

- **远程课件（item.json 里的 url）无法使用宿主图标**：跨域 iframe 拿不到 `parent.HostIcons`，这是浏览器安全边界。本地课件同源，可以正常用。
- 图标是白名单制，见 `src/lib/icons.tsx`。json 里写了白名单外的名字会退化成 `FileText`；需要新图标时在那里加一行。
- 主题、侧栏折叠状态存在 localStorage；打开过的标签不持久化，刷新后回到首页。
