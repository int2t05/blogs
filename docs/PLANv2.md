# PLAN v2 — 博客改造实施计划

> 基于 [PRDv2.md](PRDv2.md) 需求规格，本文档为项目执行计划。
> 2026-05-20 | 单人开发 | 预计总工时 7-9h

---

## 1. 项目概况

| 项 | 内容 |
|----|------|
| 项目 | 个人技术博客 Hexo 主题改造 |
| 基线 | Hexo 8.x + landscape 自定义主题 |
| 目标 | 视觉翻新（方案 B 靛蓝）、文章三列布局、主页信息区、交互增强、SEO 工程化 |
| 原则 | 纯静态，零前端框架，JS < 6KB，仅 4 个 npm 插件 |
| 交付物 | 12 个文件修改 + 4 个文件新建 |

---

## 2. 里程碑总览

```
M1 (3-4h)          M2 (2-3h)           M3 (1-2h)
视觉 + 布局         主页 + 交互          分发 + 打磨
───────●───────────●───────────────────●──────▶
       │           │                   │
       └─ P0 功能   └─ P1 功能          └─ P2 功能
```

---

## 3. M1 — 视觉翻新 + 文章页布局（P0）

**验收标准：**
- 色板从珊瑚色切换为方案 B 靛蓝色，字体栈不变
- 文章页宽屏三列布局正确：左 240px 相关文章 / 中 720px 正文 / 右 240px TOC
- TOC 自动生成 h2/h3 目录，sticky 吸附，滚动时当前标题高亮
- 相关文章按标签交集计分显示最多 5 篇
- 窄屏（< 1200px）侧边栏隐藏，左上角 `[相关]` + 右上角 `[目录]` 浮动按钮各自呼出面板
- 文章阅读位置指示器工作：左侧竖线标记当前段落
- `/tags/` 页面可访问，标签云 + 按标签文章列表正常
- `npx hexo server` 无报错，所有页面正常渲染

### 文件清单

| # | 文件 | 操作 | 作用 |
|---|------|------|------|
| 1 | `themes/landscape/source/css/variables.css` | 修改 | 替换 10 个色值令牌为方案 B（靛蓝 `#5b7ab8` + 冷灰底 `#f4f5f7` 及其深色模式对应值）。字体栈和间距令牌不动。所有颜色集中在一处，后续调色只改此文件。 |
| 2 | `themes/landscape/source/css/base.css` | 修改 | 新增：`.post-layout` 三列 CSS Grid、`.post-sidebar-left` / `.post-sidebar-right` 240px 侧边栏、`.sidebar-panel-left` / `.sidebar-panel-right` 窄屏面板动画、`.sidebar-float-btn-left` / `.sidebar-float-btn-right` 浮动按钮定位、`.reading-indicator` 段落竖线指示器、`.progress-bar` 进度条容器。 |
| 3 | `themes/landscape/layout/post.ejs` | 修改 | 包裹正文为三列结构：左侧 `<aside>` 渲染相关文章 EJS 逻辑（遍历 `site.posts` 按标签计分排序），右侧 `<aside>` 调用 `<%- toc(page.content) %>` 渲染目录，正文区下方插入阅读指示器占位 `<div>`，窄屏下渲染两个浮动按钮。 |
| 4 | `themes/landscape/layout/tag.ejs` | **新建** | 标签云 + 标签文章列表模板。上半部分遍历 `site.tags` 输出标签名+文章数，下半部分根据 `page.tag` 渲染该标签下的文章卡片。 |
| 5 | `source/tags/index.md` | **新建** | Tags 页面入口。frontmatter: `type: tags, layout: tag`。Hexo generator 据此生成 `/tags/` 和各 `/tags/<name>/` 页面。 |
| 6 | `themes/landscape/source/js/main.js` | 修改 | 新增：TOC 高亮（IntersectionObserver 监听 h2/h3，`rootMargin: -80px 0px -80% 0px`）、阅读位置指示器（单 Observer + 多 threshold `[0, 0.25, 0.5, 0.75, 1]` 监听逻辑区域）、窄屏面板交互（两个按钮各自的 open/close，`transform: translateX()` 动画 + 遮罩层）。原有主题切换和标签筛选逻辑不动。 |

---

## 4. M2 — 主页改造 + 阅读交互（P1）

**验收标准：**
- 主页顶部显示头像、作者名、简介、功能导航栏（Home/Tags/Archives/About/RSS）
- 标题搜索框输入文字实时过滤文章卡片，清空恢复全部显示
- 页面顶部阅读进度条随滚动更新宽度
- 每个 `<pre>` 代码块右上角出现复制按钮，点击复制全文
- `j`/`k` 首页移动焦点到文章卡片 + `Enter` 打开；文章页跳转上一篇/下一篇
- `/` 全局聚焦搜索框，`?` 弹出快捷键面板
- 搜索框聚焦时全局快捷键禁用
- JS 总量 < 6KB

### 文件清单

| # | 文件 | 操作 | 作用 |
|---|------|------|------|
| 1 | `themes/landscape/layout/index.ejs` | 修改 | 顶部插入个人信息区：头像 `<img>`、作者名 `<h2>`、简介 `<p>`，数据从 `theme.author` 读取。功能导航栏 `<nav>` 五个链接。个人信息区下方放搜索 `<input type="search">`。置顶排序：`page.posts` 按 `sticky` 优先、`date` 降序排列。 |
| 2 | `_config.landscape.yml` | 修改 | 新增 `author` 配置节：`name`、`avatar` 路径、`bio` 文本、`social` 链接对象（GitHub/RSS 等）。所有个人信息从此配置读取，一处修改全局生效。 |
| 3 | `themes/landscape/source/css/base.css` | 修改 | 追加：`.author-card` 个人信息区居中卡片样式、`.author-avatar` 圆形头像、`.author-nav` 导航栏横排按钮、`.search-box` 搜索框样式、`.progress-bar` 进度条（已在 M1 加容器，此处补样式）、`.code-copy-btn` 复制按钮定位（absolute 于 `<pre>` 右上角）、`.shortcut-panel` 快捷键面板遮罩+列表样式。 |
| 4 | `themes/landscape/source/js/main.js` | 修改 | 追加：搜索过滤逻辑（`keyup` + 200ms 防抖，匹配 `.post-card` 内标题 `textContent`，toggle `.hidden`）、进度条更新（`scroll` throttle 更新 `--progress-width` CSS 变量）、复制按钮（遍历 `<pre>` 注入 `<button>`，`navigator.clipboard.writeText()` + 1.5s ✓ 反馈）、键盘导航（首页 `j`/`k` 移动 `tabindex` 焦点到 `.post-card` + `Enter` 跳转 `data-permalink`；文章页 `j`/`k` 点击上一篇/下一篇链接；全局 `/` 和 `?` 快捷键；搜索框聚焦时 `document.activeElement` 检查跳过）。 |

---

## 5. M3 — 工程化 + 分发 + 打磨（P2）

**验收标准：**
- `/atom.xml` RSS feed 可访问，包含全部文章
- `/sitemap.xml` 可访问，包含全部页面 URL
- 页面 `<head>` 含完整 `og:` / `twitter:` meta 标签
- 页面 `<head>` 含 `<link rel="canonical">`
- 中英文之间自动插入空格，标点统一为全角中文标点
- 外链自动添加 `rel="external nofollow noreferrer"`
- `/archives/` 按年/月分组展示所有文章
- `/404.html` 独立页面，含搜索框和最近文章链接
- 移动端：header 自适应收缩、触摸友好间距
- `npx hexo generate` 无警告无错误

### 文件清单

| # | 文件 | 操作 | 作用 |
|---|------|------|------|
| 1 | `package.json` | 修改 | `devDependencies` 新增 4 个插件：`hexo-generator-feed`、`hexo-generator-sitemap`、`hexo-filter-copywriting`、`hexo-filter-nofollow`。执行 `npm install` 安装。 |
| 2 | `_config.yml` | 修改 | 在文件末尾追加 RSS 配置（`feed:` 指定输出路径 `/atom.xml`、文章数量限制）、sitemap 配置（`sitemap:` 指定路径）、`nofollow` 配置（`nofollow:` 启用 + 排除同域链接）、`copywriting` 配置。 |
| 3 | `themes/landscape/layout/layout.ejs` | 修改 | `<head>` 内新增：`<meta name="description">`（优先 `page.excerpt` 回退 `config.description`）、`og:title/description/type/url` 四件套、`twitter:card/title/description`、`<link rel="canonical">`。`</body>` 前新增快捷键面板 DOM（隐藏的 `<div class="shortcut-panel">` 含遮罩 + 快捷键列表）。 |
| 4 | `themes/landscape/layout/archive.ejs` | **新建** | 归档模板。遍历 `site.posts` 按年/月分组（EJS 逻辑：比较相邻文章的 `date` 年/月，变化时插入 `<h3>` 分组标题），每组下列出文章链接 + 日期。 |
| 5 | `source/404.html` | **新建** | 独立 404 页面。纯 HTML + 内联 CSS，不含 Hexo 模板语法（该页面不经过 Hexo 渲染）。内容：404 提示文字、搜索框（JS 同主页搜索逻辑，内联写入）、最近文章列表（手动维护或构建脚本生成）。 |
| 6 | `themes/landscape/source/css/base.css` | 修改 | 追加：归档页 `.archive-group` 年/月标题样式、404 页面相关样式、移动端 `@media (max-width: 768px)` header 汉堡菜单/底部导航、触摸目标最小 44px、卡片间距收紧。 |
| 7 | `themes/landscape/source/js/main.js` | 修改 | 追加快捷键面板开关逻辑（`?` 打开、`Esc` 关闭、点击遮罩关闭）。整体 JS 体积检查。 |

---

## 6. npm 安装命令

```bash
npm install --save-dev \
  hexo-generator-feed \
  hexo-generator-sitemap \
  hexo-filter-copywriting \
  hexo-filter-nofollow
```

---

## 7. 风险与应对

| 风险 | 概率 | 影响 | 应对 |
|------|------|------|------|
| IntersectionObserver TOC 高亮定位不准 | 中 | 中 | `rootMargin` 从 `-80px 0px -80% 0px` 开始，根据正文排版微调 |
| 窄屏双面板动画在低端 Android 卡顿 | 低 | 低 | 面板用 `transform: translateX()` 仅触发 composite，不触发 layout/paint |
| hexo-generator-tag 已有但 tag.ejs 模板缺失导致渲染异常 | 中 | 高 | 创建 tag.ejs 前先 `hexo generate` 确认当前 `/tags/` 路由状态，新建后对比验证 |
| 键盘导航 `j`/`k` 与浏览器默认行为或输入法冲突 | 低 | 中 | 检查 `event.target` 排除 `<input>` / `<textarea>` / `contenteditable`，中文输入法 composing 状态跳过 |
| 4 个新插件与 Hexo 8.x 不兼容 | 低 | 中 | 安装后立即 `hexo generate` 验证，任一失败则逐个排查版本号 |
| package-lock.json 不存在导致 CI 不可复现 | 低 | 低 | `npm install` 后自动生成，随代码提交 |

---

## 8. 验收检查清单

### M1 验收

- [ ] `npx hexo server` 启动无报错
- [ ] 首页 / 文章页 / 关于页颜色为方案 B 靛蓝 + 冷灰
- [ ] 深色模式切换正常，色值正确
- [ ] 文章页宽屏（> 1200px）三列布局：左相关文章、中正文、右 TOC
- [ ] TOC 显示 h2/h3 标题，sticky 吸附，滚动高亮当前项
- [ ] 相关文章正确匹配标签，无当前文章自身
- [ ] 窄屏（< 1200px）侧边栏隐藏，左上 `[相关]` 右上 `[目录]` 按钮出现
- [ ] 点击 `[相关]` 左侧面板滑入，点击遮罩关闭
- [ ] 点击 `[目录]` 右侧面板滑入，点击遮罩关闭
- [ ] 文章阅读位置指示器竖线随滚动移动
- [ ] `/tags/` 显示标签云，每个标签可点击进入 `/tags/<name>/`
- [ ] `/tags/<name>/` 显示对应文章列表

### M2 验收

- [ ] 主页顶部显示头像、作者名、简介、导航栏
- [ ] 搜索框输入文字过滤文章卡片，清空恢复
- [ ] 代码块右上角复制按钮，点击复制内容，显示 ✓
- [ ] 页面顶部阅读进度条随滚动变化
- [ ] 首页 `j`/`k` 移动焦点到卡片，`Enter` 打开文章
- [ ] 文章页 `j`/`k` 跳转上一篇/下一篇
- [ ] `/` 聚焦搜索框，`?` 弹出快捷键面板
- [ ] 搜索框聚焦时 `j`/`k`/`/`/`?` 不触发快捷键
- [ ] JS 总大小 < 6KB

### M3 验收

- [ ] `/atom.xml` 可访问，内容正确
- [ ] `/sitemap.xml` 可访问，内容正确
- [ ] 页面源码含 `og:title` / `og:description` / `og:type` / `og:url`
- [ ] 页面源码含 `twitter:card` / `twitter:title` / `twitter:description`
- [ ] 页面源码含 `<link rel="canonical">`
- [ ] 中英文间自动空格（如 "使用Hexo" → "使用 Hexo"）
- [ ] 外链含 `rel="external nofollow noreferrer"`
- [ ] `/archives/` 按年月分组显示文章
- [ ] `/404.html` 可访问，含搜索框和文章链接
- [ ] 移动端 header 适配，触摸元素 > 44px
- [ ] `npx hexo generate` 无警告无错误
- [ ] 总 JS < 6KB，总 CSS < 20KB
