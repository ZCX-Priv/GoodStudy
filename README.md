# 交互式课件平台

面向课堂授课的课件导航站。左侧资源树、右侧多标签 iframe，白昼/黑夜双主题。

## 技术栈

React 18.3 + TypeScript + Vite 5.4 + Lucide 图标。**兼容基线 Chrome 60**（2017-07），覆盖 Windows 7 上的老浏览器：现代浏览器跑现代代码，降级只在 Chrome 60 生效。

## 常用命令

```bash
npm install           # 安装依赖
npm run dev           # 开发，默认 http://127.0.0.1:5173
npm run build         # 类型检查 + 宿主双产物 + 生产构建，产物在 dist/
npm run check:chrome60 # Chrome 60 静态把关（语法级 / CSS 有害项必须 0）
npm run preview       # 本地预览构建产物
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

## Chrome 60 兼容约定

四条通道各管一段，**现代浏览器不吃亏**（详见 [docs/05-chrome60.md](docs/05-chrome60.md)）：

| 层 | 做法 |
|---|---|
| 运行时 API | `resources/_shared/polyfill-chrome60.js`，全部 `if (!('x' in window))` 守卫；`nomodule` 引入 → 现代浏览器连文件都不下载 |
| 语法 | 构建期转译到 `chrome60` 语法集（`src/` 由 Vite 管，`resources/` 由 `scripts/downgrade-chrome60.mjs` 管） |
| CSS | 渐进增强：**老写法在前、新写法在后**，浏览器自己挑（如 `grid-gap` + `gap`） |
| 宿主产物 | `type="module"` + `nomodule` 双通道，Chrome 60 拿 legacy 包，现代浏览器拿 module 包，每台只下载一份 |

改样式时请避开这些（最低版本都高于 60）：

| 特性 | 最低 Chrome | 本项目替代方案 |
|---|---|---|
| flex 布局的 `gap` | 84 | 用 `margin`，grid 的间距可以用 |
| grid 的 `gap` **简写** | 66 | 前面补同值 `grid-gap`（57 起可用） |
| `min()`/`max()`/`clamp()` | 79 | 前面补一条静态 px 兜底 |
| `inset` | 87 | 写 `top/right/bottom/left` |
| 逻辑属性 `margin-inline` 等 | 87 | 前面补物理属性 |
| `:focus-visible` | 86 | 用 `:focus` |
| `:is()` / `:where()` | 88 | 写完整选择器 |
| `aspect-ratio` | 88 | 定高 |
| `scrollbar-width` | 121 | 用 `::-webkit-scrollbar` |

JS 侧避开：可选链/空值合并/逻辑赋值、class 字段、`catch {}`、`\p{…}` 正则转义、**BigInt 字面量**（改 `BigInt(16)` 调用）、`Object.hasOwn`、`.at()`、`replaceAll`、`structuredClone`。

第三方 bundle（如 CyberChef、three.js）原样拷贝不进构建，必须过 `scripts/downgrade-chrome60.mjs`；改完跑 `npm run check:chrome60` 验收。

## 已知边界

- **远程课件（item.json 里的 url）无法使用宿主图标**：跨域 iframe 拿不到 `parent.HostIcons`，这是浏览器安全边界。本地课件同源，可以正常用。
- 图标是白名单制，见 `src/lib/icons.tsx`。json 里写了白名单外的名字会退化成 `FileText`；需要新图标时在那里加一行。
- 主题、侧栏折叠状态存在 localStorage；打开过的标签不持久化，刷新后回到首页。
- **`scripts/build-*.ts` 已冻结**：那些是一次性迁移脚本，从 `.cache/originals` 重新生成 `resources/` 下的页面，**重跑会抹掉 Chrome 60 兼容修复**。不要再执行。
