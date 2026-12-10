# resources 目录说明

这里是插件式资源库。新增内容不需要改任何代码，保存后页面会自动刷新。

## 目录结构

```
resources/
  01-computer-basics/         ← 分类文件夹（名字随意，建议带序号）
    category.json             ← 必须有：分类元数据
    computerhistory/          ← 项目文件夹（名字即 slug，参与 URL）
      item.json               ← 必须有：项目元数据
      index.html              ← 可选：本地课件入口
```

## category.json

```json
{ "name": "计算机基础", "description": "一句话简介", "icon": "Monitor", "order": 1 }
```

## item.json

```json
{ "name": "计算机发展史", "description": "一句话简介", "icon": "History", "order": 1 }
```

承载内容有两种方式，二选一：

1. **本地文件**：在同级放 `index.html`（及其 css/js/图片），会自动以 `/resources/<分类>/<项目>/index.html` 加载。
2. **远程地址**：在 item.json 里写 `"url": "https://..."`，优先级高于本地 index.html。

## 图标

`icon` 填 Lucide 图标名（PascalCase，如 `Monitor`、`FileCode`）。
完整列表见 https://lucide.dev/icons 。名字写错不会报错，会退化成占位图标。

## 在课件里使用宿主的图标

本地课件与宿主同源，可以直接借用宿主的 Lucide：

```html
<i data-lucide="Cpu"></i>
<script>
  parent.HostIcons.render();
</script>
```

## 排序

优先用 `order` 数字升序；没写 order 的按文件夹名字典序排在后面。
