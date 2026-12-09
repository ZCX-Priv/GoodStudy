# 计划 · 资源只加载一次（Netlify 缓存 + 去掉无用预压缩）

> 状态：**已被 2026-12 的变更部分推翻** —— `public/_headers` 与 CI 里的 `dist/_headers` 校验已按用户要求**整体删除**（理由：分层缓存会让旧内容滞留）；图标也从项目根 `icon.svg` 移到 `public/icons/brand.svg`，改由构建期占位符注入。现行口径见 [`plan-tabbar-color-pwa-mobile.md`](plan-tabbar-color-pwa-mobile.md) 与 [`02-layout.md`](02-layout.md) §1.2 / §13。本文件只作为历史决策记录保留，不要再照 §4 A 把缓存头加回去。
>
> 原状态：待确认（规划模式产出，除本文件外未改动任何文件）
> 日期：2026-12-08
> 关联：[`plan-boot-loading-and-veil-restore.md`](plan-boot-loading-and-veil-restore.md)（首屏 boot 层）

---

## 1. 任务摘要

| 编号 | 任务 | 目标 |
|---|---|---|
| **A** | Netlify 缓存策略 | 让所有资源"首访一次、之后命中缓存"：带 hash 的产物永久缓存，课件 HTML 每次验证，课件图片 7 天 |
| **B** | 图标共一份 | 正面回答"能不能共用一个图标"：**文件层面早已是一份**，重复的是请求；用 preload + 强缓存把请求压到"首访 1 次传输、二次 0 请求" |
| **C** | 砍掉无用预压缩 | `npm run build` 不再生成 `.gz/.br`（Netlify 上毛用没有，却让产物 +28 MB、构建 +45 秒）；nginx 用户改用 `build:nginx` |
| **D** | 同步 GitHub Action | 让 `build.yml` 与新的构建口径一致，并加一道守卫防止预压缩产物重新混进产物 |

---

## 2. 现状分析（全部为实测数据）

### 2.1 图标：文件是一份，请求是两次

`dist/assets/` 下只有 **一份** icon 产物：`icon-yoaSaY_C.svg`（+ 预压缩副本）。三处引用全部指向同一 URL：

| 引用点 | 位置 | 解析结果 |
|---|---|---|
| favicon | `dist/index.html:8` | `/assets/icon-yoaSaY_C.svg` |
| 首屏 boot 图标 | `dist/index.html:225` | `/assets/icon-yoaSaY_C.svg` |
| 应用品牌图标 | `src/lib/brandIcon.ts` → `import icon.svg` | 同 hash，同一 URL |

同一次页面加载的 `performance.getEntriesByType('resource')` 实测（本地静态服务）：

```
/assets/icon-yoaSaY_C.svg   initiator=img     transferSize=27968   dur=31ms
/assets/icon-yoaSaY_C.svg   initiator=other   transferSize=0       dur=1ms     ← favicon，命中缓存
```

**结论**：字节只下载了一次，没有"重复下载"；但**确实是两条请求记录**，而且分属两段（favicon 早在 head 解析时发起，boot 的 `<img>` 在 body 里）。这就是"两个 loading 几乎是分开加载"的来源。

### 2.2 真正的浪费：没有缓存策略

项目里**没有** `netlify.toml`、没有 `_headers`、没有 `public/` 目录。Netlify 对静态文件默认 `Cache-Control: public, max-age=0, must-revalidate` —— 于是**每次访问都会为每个资源发一次验证请求**：icon、CSS、JS、60 个课件各自引用的 `courseware-kit.css/js`、107 张 webp，全部重新问一遍。用户看到的"每次都重复加载"就是它。

### 2.3 第二笔浪费：28 MB 预压缩产物在 Netlify 上零收益

`scripts/precompress.mjs` 是为 nginx `gzip_static`（`deploy/nginx.conf.example`）设计的。实测 `dist/` 体积构成：

| 项 | 数量 | 体积 |
|---|---|---|
| `dist` 合计 | 984 个文件 | **95.3 MB** |
| `.gz` 预压缩 | 266 | 26.5 MB |
| `.br` 预压缩 | 239 | 1.5 MB |
| `.webp` 课件图片 | 107 | 6.3 MB |
| `.html` | 61 | — |

注意：`.gz` 里有 **10.42 MB 是 CyberChef 自带的 `assets/tesseract/lang-data/eng.traineddata.gz`**（OCR 运行时必需，不是我们生成的）。所以真正的预压缩产物是 **17.6 MB（gz 16.1 + br 1.5）**，占原产物的 **18.5%**。Netlify 自己会 Brotli 压缩，这些副本不会被它使用；同时 `npm run build` 里这一步要 **约 45 秒**（构建总耗时 57s → 12s）。

> 守卫判据必须写成「存在同名原始文件的 `.gz/.br`」，不能用 `*.gz` 一把抓 —— 否则会把 Tesseract 语言包误判为违规，直接卡住 CI。

### 2.4 GitHub Action 现状

`.github/workflows/build.yml`：`npm run build` → 把 `./dist` 推到孤立分支 `build`。
**由此推断**：Netlify 很可能是从 `build` 分支取产物发布 —— 所以缓存头配置必须**落在 dist 目录里**（`_headers`），而不能只放项目根的 `netlify.toml`。这是方案选择的关键约束。

---

## 3. 涉及文件

| 路径 | 动作 |
|---|---|
| `public/_headers` | **新增**：Netlify 缓存头（Vite 会把 `public/` 原样复制到 `dist/` 根，因此从 `build` 分支发布或手动拖 dist 都生效） |
| `package.json` | **改**：`build` 去掉 precompress；新增 `build:nginx`（保留预压缩给 nginx） |
| `.github/workflows/build.yml` | **改**：注释说明口径 + 新增“产物里不得出现预压缩副本”守卫（判据排除第三方自带 `.gz`） |
| `index.html` | **改**：head 最前加 `<link rel="preload" as="image" href="./icon.svg">`，让 favicon 与 boot 图标共享同一次传输 |
| `docs/02-layout.md` §1.3 | **改**：补一节"资源只加载一次：缓存分层与图标来源" |
| `deploy/nginx.conf.example` | **改**：顶部注明预压缩已挪到 `npm run build:nginx`（口径变更） |

---

## 4. 分步执行方案

### A · `public/_headers`（分层缓存）

```
# ---- 带内容 hash 的构建产物：永久缓存 ----
/assets/*
  Cache-Control: public, max-age=31536000, immutable

# ---- 入口 HTML：每次验证，保证发布立即生效 ----
/
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache

# ---- 课件共享 kit：60 个课件引用同一份，1 小时内不重复请求 ----
/resources/_shared/*
  Cache-Control: public, max-age=3600, must-revalidate

# ---- 课件图片/字体/3D 模型：7 天（文件名无 hash，更新后最多旧 7 天）----
/resources/*/assets/*
  Cache-Control: public, max-age=604800, must-revalidate

# ---- 其余课件资源（HTML/JS/CSS）：逐次验证 ----
/resources/*
  Cache-Control: public, max-age=0, must-revalidate
```

**为什么把最保守的放最后**：Netlify 对同一文件多条规则命中时的优先级没有在文档里写得足够明确，而这两类规则的"错"代价不对称 ——

- 若具体规则优先 → 图片 7 天、HTML 逐次验证（**期望行为**）
- 若兜底规则优先 → 全部逐次验证（**退化成方案 B，只是没变快，不会出错**）

反过来写就会出现"课件 HTML 被缓存 7 天、改了学生看不到"的严重错误。所以按"最坏只损失性能"的方向排。

**为什么用 `public/_headers` 而不是 `netlify.toml`**：`netlify.toml` 只在 Netlify 从源码构建时读取；本项目是 GitHub Action 把 `dist` 推到 `build` 分支，发布根就是产物根 —— `_headers` 必须躺在产物里。两份都加会出现两套配置互相打架的风险，只留产物内的一份。

### B · 图标：共用一份（正面回答）

**能，而且早就是一份了**。需要区分两件事：

| 层面 | 现状 | 本次动作 |
|---|---|---|
| 文件 | 只有 `icon-yoaSaY_C.svg` 一份产物，三处引用同 URL | 不动 |
| 传输 | 首访 1 次真实下载（favicon 那条 0 字节，复用结果） | 加 `preload` 让请求更早发起，favicon 必定命中同一请求 |
| 缓存 | 无缓存头 → 每次刷新都重新请求 | `/assets/*` immutable → **二次访问 0 请求** |

具体动作：`index.html` 的 `<head>` 最前面（主题脚本之前）插入

```html
<link rel="preload" as="image" href="./icon.svg" />
```

Vite 会把 `href` 解析成 `/assets/icon-<hash>.svg`；favicon 与 boot 的 `<img>` 都会命中这次预加载。

**诚实的边界**：favicon 是浏览器的固有请求，**无法取消**（删掉 `<link rel="icon">` 后 Chrome 会去要 `/favicon.ico`，反而多一个 404）。所以我不会承诺"Network 面板里只有一条记录"，只承诺"只有一次真实传输，且之后不再请求"。若一定要面板里只剩一条，唯一做法是把 favicon 改成内联 data URI 的简化图 —— 那会引入第二份图标、违反"图标只有一份"的既有规范，不做。

### C · 构建不再生成 `.gz/.br`

`package.json`：

```jsonc
"build":      "tsc --noEmit && node scripts/check-boot-tokens.mjs && vite build",
"build:nginx":"tsc --noEmit && node scripts/check-boot-tokens.mjs && vite build && node scripts/precompress.mjs",
"check:tokens": "node scripts/check-boot-tokens.mjs",
```

- 默认 `build` 只出干净产物：`dist` 从 95.3 MB 降到约 **67 MB**，构建时间 **-45 秒**。
- nginx 部署（`deploy/nginx.conf.example` 依赖 `gzip_static`）改用 `npm run build:nginx`，并在该配置顶部注明。
- Vite 默认 `emptyOutDir: true`，旧的 `.gz/.br` 会在下次构建时被清掉，不需要手工删。

### D · GitHub Action 同步

```yaml
      - name: Build
        # 不再跑 precompress：Netlify 自己会 Brotli 压缩，.gz/.br 在它那里用不上
        run: npm run build

      - name: Guard - no precompressed artifacts
        # 防止以后有人把预压缩塞回默认构建：它在 Netlify 上只会让产物膨胀 28 MB
        run: |
          if find dist -name '*.gz' -o -name '*.br' | grep -q .; then
            echo "::error::dist 里出现了预压缩产物（.gz/.br）。Netlify 用不到它们；nginx 部署请用 npm run build:nginx。"
            exit 1
          fi
```

`_headers` 会由 Vite 从 `public/` 复制进 `dist/`，随 `build` 分支一起发布，无需额外步骤。

---

## 5. 验收方式

| # | 检查 | 方法 | 判据 |
|---|---|---|---|
| 1 | 构建与类型 | `npm run typecheck` + `npm run build` | 0 error |
| 2 | 产物瘦身 | 构建后统计 `dist` | 无任何 `.gz` / `.br`；总体积 ≈ 67 MB（原 95.3 MB） |
| 3 | 构建提速 | 对比 `npm run build` 耗时 | 比改动前少约 40–50 秒 |
| 4 | `_headers` 进了产物 | `ls dist/_headers` | 存在且内容与 `public/_headers` 一致 |
| 5 | 图标只传输一次 | 本地起"模拟 Netlify 默认头"的服务，打开页面后读 `performance.getEntriesByType('resource')` | icon 的真实传输条目 `transferSize > 0` **只有 1 条**；其余为 0 字节缓存命中 |
| 6 | 二次访问零请求 | 同上服务，刷新后统计 | 在 `_headers` 生效的前提下，icon 无真实传输 |
| 7 | 守卫有效（负向） | 手工造一个 `dist/x.gz` 后跑 Action 里的 guard 命令 | 非零退出并给出提示 |
| 8 | 首屏不受影响 | 采样 `#boot-pct` | 仍是单调、不静止、到 100、随后移除（回归第上一轮的验收） |
| 9 | 部署后实测（用户侧） | Netlify 打开 DevTools → Network，勾 Disable cache 关闭，刷新两次 | 第二次 icon/CSS/JS 显示 `(disk cache)`，请求数为 0 |

不做：不逐课件统计缓存命中、不做并发压测。

---

## 6. 假设与决策

| # | 决策 | 依据 |
|---|---|---|
| A1 | 缓存头写 `public/_headers`，不用 `netlify.toml` | Action 把 `dist` 推到 `build` 分支发布，发布根就是产物根；`netlify.toml` 在源码根对"从分支直接发布"无效 |
| A2 | 规则按"具体在前、兜底在后"，且兜底是最保守的 `must-revalidate` | 优先级歧义存在时，最坏只损失性能，不会造成"课件更新看不到" |
| A3 | 课件图片 7 天而非永久 | 用户选 A（分层）；文件名无 hash，永久缓存会让换图后学生一直看旧图 |
| A4 | 保留 favicon，只靠缓存与预加载压请求 | 删掉 favicon 会让 Chrome 转去请求 `/favicon.ico`（404），更差 |
| A5 | 默认 `build` 不含预压缩，预压缩改名 `build:nginx` | 用户明确"后续构建不要构建那两个压缩包"；nginx 部署仍有需要，保留逃生口 |
| A6 | Action 加"不得出现 .gz/.br"守卫 | 口径变更容易被后来的改动悄悄改回去，用 CI 钉住 |
| A7 | 课件 iframe 的 LRU 重载（`MAX_LIVE_FRAMES=6`）不改 | 那是有意的内存权衡；加缓存头后重载会命中缓存，不再重复下载字节 |

---

## 7. 风险点与注意事项

| 风险 | 影响 | 应对 |
|---|---|---|
| `_headers` 语法错误静默失效 | 以为配了其实没生效 | 验收 #5/#6 用模拟服务实测；部署后再核一次响应头 |
| 从 `build` 分支发布时 `_headers` 需在根 | 放错位置等于没配 | 放 `public/_headers`，由 Vite 复制到 `dist/` 根；验收 #4 检查 `dist/_headers` |
| 期望"Network 里只剩一条 icon" | 预期落空 | 已在 §4 B 说明：favicon 固有请求无法消除，只保证一次传输 + 之后零请求 |
| 课件图片 7 天内可能看到旧版 | 内容更新延迟 | 用户已选 A；要立刻生效可换文件名或临时缩短 max-age |
| 有人仍用 `npm run build` 部署 nginx | `gzip_static` 找不到 `.gz`，退化 | `deploy/nginx.conf.example` 顶部注明改用 `build:nginx`；文档同步 |
| `public/` 目录首次出现 | 会不会影响现有产物 | Vite 只是多复制一个文件，无副作用；nginx 侧忽略该文件 |

---

## 8. 参考资料

- 首次加载页与令牌守卫：[`plan-boot-loading-and-veil-restore.md`](plan-boot-loading-and-veil-restore.md)
- 宿主壳层规范：`docs/02-layout.md` §1.2（图标唯一来源）、§1.3
- 预压缩脚本与它的原始目标：`scripts/precompress.mjs`、`deploy/nginx.conf.example:24-33`
- 构建流水线：`.github/workflows/build.yml`
- 实测数据来源：本次勘察的 `performance.getEntriesByType('resource')` 与 `dist` 体积统计
