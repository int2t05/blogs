# 博客改造调研报告

> 2026-05-19

## 当前状态

基于 Hexo 8.x，自定义 landscape 主题，4 篇文章 + 关于页面。已实现：首页标签筛选（客户端 JS）、深色/浅色主题切换、文章页上一篇/下一篇导航。

**待解决的核心问题：**

- 文章页没有侧边栏（相关文章 / 目录大纲）
- 主页没有个人信息区（头像、标语）和搜索功能
- 样式与 Claude 过于相似（珊瑚色 + 奶油画布）
- Tags 页面不完整（菜单有 `/tags/` 但缺少 `tag.ejs` 模板）
- 缺少博客标配功能（RSS、sitemap、SEO 等）

---

## 一、视觉风格重新定位

### 目标

与 Claude 的暖色调（珊瑚 `#cc785c` + 奶油 `#faf9f5` + 衬线标题）做出明确区分，同时保持品质感。

### 字体栈（三个方案通用）

标题和正文统一用 Inter / system-ui 无衬线，和 Claude 的衬线标题形成最大差异。

```
--font-display: "Inter", system-ui, -apple-system, sans-serif;
--font-body:    "Inter", system-ui, -apple-system, sans-serif;
--font-code:    "JetBrains Mono", "Fira Code", Consolas, monospace;
```

### 方案 A：石墨 + 鼠尾草绿（冷灰绿调）

中性冷灰底色，鼠尾草绿点缀。冷静、自然、技术感。

| 令牌 | Claude（当前） | 方案 A |
|------|---------------|--------|
| 主色调 | 珊瑚 `#cc785c` | 鼠尾草绿 `#6b8f71` |
| 背景 | 奶油 `#faf9f5` | 冷灰 `#f5f4f0` |
| 卡片 | 暖米色 `#efe9de` | 灰白 `#ebeaE6` |
| 文字 | 暖黑 `#141413` | 冷灰黑 `#1a1a1b` |
| 正文 | `#3d3d3a` | `#4a4a48` |

```css
:root {
  --color-canvas:            #f5f4f0;
  --color-surface-card:      #ebeaE6;
  --color-primary:           #6b8f71;
  --color-primary-rgb:       107, 143, 113;
  --color-ink:               #1a1a1b;
  --color-body:              #4a4a48;
  --color-muted:             #7a7875;
  --color-hairline:          #e0ded8;
  --color-surface-dark-soft: #24292e;
  --color-code-text:         #e6edf3;
}

html[data-theme="dark"] {
  --color-canvas:            #1a1b1e;
  --color-surface-card:      #242529;
  --color-primary:           #7faa86;
  --color-primary-rgb:       127, 170, 134;
  --color-ink:               #f0eee8;
  --color-body:              #b0aea8;
  --color-muted:             #888680;
  --color-hairline:          #2d2e30;
  --color-surface-dark-soft: #161719;
}
```

---

### 方案 B：石板 + 靛蓝（蓝灰调）✅ 已选定

偏蓝的冷灰底色，靛蓝点缀。克制、理性、偏工具感，类似 Linear / Vercel 的审美方向。颜色可后续微调。

| 令牌 | Claude（当前） | 方案 B |
|------|---------------|--------|
| 主色调 | 珊瑚 `#cc785c` | 靛蓝 `#5b7ab8` |
| 背景 | 奶油 `#faf9f5` | 蓝灰白 `#f4f5f7` |
| 卡片 | 暖米色 `#efe9de` | 灰白 `#eaecf0` |
| 文字 | 暖黑 `#141413` | 深蓝灰 `#1a1c20` |
| 正文 | `#3d3d3a` | `#454952` |

```css
:root {
  --color-canvas:            #f4f5f7;
  --color-surface-card:      #eaecf0;
  --color-primary:           #5b7ab8;
  --color-primary-rgb:       91, 122, 184;
  --color-ink:               #1a1c20;
  --color-body:              #454952;
  --color-muted:             #727784;
  --color-hairline:          #dfe1e6;
  --color-surface-dark-soft: #1e2130;
  --color-code-text:         #e6edf8;
}

html[data-theme="dark"] {
  --color-canvas:            #181a1f;
  --color-surface-card:      #22242b;
  --color-primary:           #7d9ad4;
  --color-primary-rgb:       125, 154, 212;
  --color-ink:               #eceef2;
  --color-body:              #b0b3bc;
  --color-muted:             #858994;
  --color-hairline:          #2c2e36;
  --color-surface-dark-soft: #131418;
}
```

---

### 方案 C：羊皮纸 + 墨棕（暖调书卷气）

微黄的纸张底色，深棕点缀。温暖但不似 Claude 那样偏粉，更像旧书页/印刷品——适合偏人文的博客气质。

| 令牌 | Claude（当前） | 方案 C |
|------|---------------|--------|
| 主色调 | 珊瑚 `#cc785c` | 赭石棕 `#a0704e` |
| 背景 | 奶油 `#faf9f5` | 羊皮纸 `#faf8f2` |
| 卡片 | 暖米色 `#efe9de` | 米灰 `#f0ece4` |
| 文字 | 暖黑 `#141413` | 墨棕 `#1f1c18` |
| 正文 | `#3d3d3a` | `#4a4238` |

```css
:root {
  --color-canvas:            #faf8f2;
  --color-surface-card:      #f0ece4;
  --color-primary:           #a0704e;
  --color-primary-rgb:       160, 112, 78;
  --color-ink:               #1f1c18;
  --color-body:              #4a4238;
  --color-muted:             #7a7068;
  --color-hairline:          #e8e2d8;
  --color-surface-dark-soft: #1c1915;
  --color-code-text:         #e8e0d4;
}

html[data-theme="dark"] {
  --color-canvas:            #1c1916;
  --color-surface-card:      #26221e;
  --color-primary:           #c4926e;
  --color-primary-rgb:       196, 146, 110;
  --color-ink:               #f0ece6;
  --color-body:              #b8b0a6;
  --color-muted:             #8e867c;
  --color-hairline:          #302c26;
  --color-surface-dark-soft: #141210;
}
```

---

### 方案对比速览

| 维度 | 方案 A（鼠尾草绿） | 方案 B（靛蓝） | 方案 C（墨棕） |
|------|-------------------|---------------|---------------|
| 色温 | 冷 | 冷 | 暖 |
| 气质 | 自然、安静 | 理性、工具感 | 温润、书卷气 |
| 与 Claude 差异 | 大（冷 vs 暖） | 大（蓝灰 vs 珊瑚） | 中（同暖调但色相不同） |
| 适合场景 | 通用技术博客 | 开发工具/产品博客 | 人文/写作向博客 |

> 选定方案后，其余功能改造不受影响——所有 CSS 引用 `var(--color-xxx)`，换色板只需更新 `variables.css` 一处。

---

## 二、功能改造清单

按优先级分 3 个阶段。标注"手写"= 无插件纯代码，"插件"= npm 依赖。

### 阶段 1：核心体验（文章页 + 主页）

| # | 功能 | 方式 | 说明 |
|---|------|------|------|
| 1 | **文章目录（TOC）** | 手写 | Hexo 内置 `<%- toc(page.content) %>`，生成嵌套 `<ol>`，CSS sticky 定位吸附右侧 |
| 2 | **相关文章推荐** | 手写 | 纯 EJS 模板匹配标签交集排序，放在文章页左侧或底部 |
| 3 | **左右侧边栏布局** | 手写 | CSS Grid 三列布局：侧边栏 240px / 正文 720px / 侧边栏 240px，`< 1200px` 自动隐藏 |
| 4 | **主页个人信息区** | 手写 | 头像 + 标语 + 社交链接，`_config.landscape.yml` 配置数据源 |
| 5 | **主页功能导航栏** | 手写 | 横向图标按钮：Home / Tags / Archives / About / RSS，在个人信息区下方 |
| 6 | **标题搜索** | 手写 | `<input>` + EJS 注入 `data-title` 属性的帖子列表，`keyup` 过滤，< 1KB JS |
| 7 | **Tags 页面完善** | 手写 | 创建 `tag.ejs` 模板，生成 `/tags/` 和 `/tags/<name>/` 页面 |
| 8 | **视觉风格切换** | 手写 | 更新 `variables.css` 色板 + 字体栈 |

### 阶段 2：阅读体验（排版 + 交互）

| # | 功能 | 方式 | 说明 |
|---|------|------|------|
| 9 | **阅读时间估算** | 插件 | `hexo-wordcount` — 自动计算 `min2read`，在文章头部显示"约 5 分钟" |
| 10 | **阅读进度条** | 手写 | 页面顶部固定 2px 色条，`scroll` 事件更新 `width` 百分比，约 300B JS |
| 11 | **代码块复制按钮** | 手写 | 每个 `<pre>` 右上角放复制图标，`navigator.clipboard.writeText()` |
| 12 | **标题锚点链接** | 手写 | 每个 h2/h3 悬浮时显示 `#` 链接图标，方便分享到具体段落 |
| 13 | **图片懒加载** | 手写 | `<img loading="lazy">` 属性即可，现代浏览器原生支持 |
| 14 | **文章过期提醒** | 手写 | 超过 365 天的文章顶部显示"本文发布于 x 年前，内容可能已过时" |
| 15 | **返回顶部按钮** | 手写 | 右下角固定按钮，滚动超过一屏后出现 |
| 16 | **移动端底部导航栏** | 手写 | `< 768px` 时 header 收缩为汉堡菜单或底部固定导航 |

### 阶段 3：分发与工程（SEO + 自动化）

| # | 功能 | 方式 | 说明 |
|---|------|------|------|
| 17 | **RSS Feed** | 插件 | `hexo-generator-feed` — 生成 `/atom.xml` |
| 18 | **XML Sitemap** | 插件 | `hexo-generator-sitemap` — 生成 `/sitemap.xml` |
| 19 | **SEO Meta 标签** | 手写 | layout.ejs 中完善 `og:` / `twitter:` meta，使用 `open_graph` 配置 |
| 20 | **canonical URL** | 手写 | `<link rel="canonical">` 避免分页重复内容 |
| 21 | **中英文自动空格** | 插件 | `hexo-filter-copywriting` — CJK 和拉丁字符间自动加空格，统一标点 |
| 22 | **外部链接 nofollow** | 插件 | `hexo-filter-nofollow` — 外链加 `rel="external nofollow noreferrer"` |
| 23 | **自定义 404 页面** | 手写 | 创建 `source/404.html`，友好的"页面未找到" + 搜索框 + 最近文章 |
| 24 | **归档页** | 手写 | `archive.ejs` 模板，按年/月分组展示所有文章 |
| 25 | **置顶文章** | 手写 | frontmatter `sticky: true`，在 `index.ejs` 中优先排序 |
| 26 | **键盘导航** | 手写 | 双场景复用：首页 `j`/`k` 移动焦点到文章卡片 + `Enter` 打开；文章页 `j`/`k` 跳转上一篇/下一篇。`/` 聚焦搜索，`?` 弹出快捷键面板 |
| 27 | **文章阅读位置指示器** | 手写 | 独立于 TOC：TOC 高亮跟踪标题级位置，左侧竖线跟踪段落级位置。IntersectionObserver 监听 `<p>`，当前段落左侧出现竖线 |
| 28 | **移动端侧边栏抽屉** | 手写 | `< 1200px` 时右下角浮动按钮，点击弹出侧边栏抽屉（TOC + 相关文章），不占视野、呼出便捷 |

---

## 三、核心功能技术方案

### 3.1 文章页三列布局

```
┌──────────────────────────────────────────────┐
│  Header                                       │
├────────┬───────────────────┬──────────────────┤
│ 相关文章 │   正文 (720px)     │  TOC 大纲         │
│ (240px) │                   │  (240px)          │
│         │                   │  当前位置高亮      │
│         │                   │  sticky 吸附      │
├────────┴───────────────────┴──────────────────┤
│  Footer                                       │
└──────────────────────────────────────────────┘
```

**CSS 方案：**

```css
.post-layout {
  display: grid;
  grid-template-columns: 240px 1fr 240px;
  gap: var(--spacing-xl);
  max-width: 1200px;
  margin: 0 auto;
}

@media (max-width: 1200px) {
  .post-layout {
    grid-template-columns: 1fr;  /* 窄屏单列 */
  }
  .post-sidebar-left,
  .post-sidebar-right {
    display: none;
  }
  /* 右下角浮动按钮，点击呼出抽屉 */
  .sidebar-drawer-btn {
    display: flex;
    position: fixed;
    bottom: var(--spacing-lg);
    right: var(--spacing-lg);
    z-index: 100;
  }
  .sidebar-drawer {
    position: fixed;
    top: 0;
    right: 0;
    width: 300px;
    max-width: 80vw;
    height: 100vh;
    overflow-y: auto;
    transform: translateX(100%);
    transition: transform 0.2s ease;
    z-index: 200;
  }
  .sidebar-drawer.open {
    transform: translateX(0);
  }
}
@media (min-width: 1201px) {
  .sidebar-drawer-btn,
  .sidebar-drawer {
    display: none;  /* 宽屏用固定侧边栏，不要抽屉 */
  }
}
```

**侧边栏内容：**

- **左侧** — 相关文章列表（基于标签匹配，最多 5 篇），也可放系列文章导航
- **右侧** — TOC 目录大纲，sticky 定位跟踪当前阅读位置

### 3.2 TOC 目录（右侧边栏）

使用 Hexo 内置 helper，零插件：

```ejs
<nav class="post-toc">
  <h4>目录</h4>
  <%- toc(page.content, {
    class: 'toc-list',
    list_number: false,
    min_depth: 2,
    max_depth: 3
  }) %>
</nav>
```

CSS 关键点：
- `position: sticky; top: var(--spacing-xl);`
- 当前阅读位置的标题高亮（IntersectionObserver 监听 h2/h3）
- 超过一屏时内部可滚动（`max-height: calc(100vh - 200px); overflow-y: auto;`）

### 3.3 相关文章（左侧边栏）

纯 EJS，标签交集计分：

```ejs
<%
var related = [];
var currentTags = [];
page.tags.each(function(t) { currentTags.push(t.name); });

site.posts.each(function(p) {
  if (p._id === page._id) return;
  var score = 0;
  if (p.tags) p.tags.each(function(t) {
    if (currentTags.indexOf(t.name) > -1) score++;
  });
  if (score > 0) related.push({ post: p, score: score });
});

related.sort(function(a, b) {
  if (a.score !== b.score) return b.score - a.score;
  return b.post.date - a.post.date;
});
%>

<% for (var i = 0; i < Math.min(5, related.length); i++) { %>
  <a href="<%- url_for(related[i].post.path) %>">
    <%= related[i].post.title %>
  </a>
<% } %>
```

### 3.4 标题搜索

首页个人信息区下方放置搜索输入框，实时过滤文章列表：

**EJS（index.ejs 中注入 data-title）：**

```ejs
<div class="search-box">
  <input type="search" id="post-search" placeholder="搜索文章..." autocomplete="off">
</div>
```

**JS（追加到 main.js）：**

```javascript
var searchInput = document.getElementById('post-search');
if (searchInput) {
  searchInput.addEventListener('keyup', function() {
    var q = this.value.trim().toLowerCase();
    var cards = document.querySelectorAll('.post-card');
    cards.forEach(function(card) {
      var title = (card.querySelector('.post-card-title') || {}).textContent || '';
      card.classList.toggle('hidden', q && title.toLowerCase().indexOf(q) === -1);
    });
  });
}
```

复用已有的 `.hidden` 类（标签筛选已在使用），零额外 CSS。

### 3.5 主页个人信息区

`_config.landscape.yml` 增加配置项：

```yaml
author:
  name: Author
  avatar: /images/avatar.jpg
  bio: 开发者、写作者。关注前端技术、设计系统。
  social:
    GitHub: https://github.com/xxx
    RSS: /atom.xml
```

`index.ejs` 顶部渲染：

```ejs
<div class="author-card">
  <img class="author-avatar" src="<%= theme.author.avatar %>" alt="<%= theme.author.name %>">
  <h2 class="author-name"><%= theme.author.name %></h2>
  <p class="author-bio"><%= theme.author.bio %></p>
  <nav class="author-nav">
    <a href="/">Home</a>
    <a href="/tags/">Tags</a>
    <a href="/archives/">Archives</a>
    <a href="/about/">About</a>
    <a href="/atom.xml">RSS</a>
  </nav>
</div>
```

### 3.6 Tags 页面

创建 `themes/landscape/layout/tag.ejs`：

```ejs
<!-- 标签云 -->
<div class="tag-cloud">
  <% site.tags.each(function(tag) { %>
    <a class="tag-cloud-item" href="/tags/<%= tag.name %>/">
      <%= tag.name %> (<%= tag.posts.length %>)
    </a>
  <% }); %>
</div>

<!-- 按标签列出文章 -->
<% if (page.tag) { %>
  <h2>Tag: <%= page.tag %></h2>
  <% page.posts.each(function(post) { %>
    <article class="post-card">
      <h2><a href="<%- url_for(post.path) %>"><%= post.title %></a></h2>
      <time><%= date(post.date, 'YYYY-MM-DD') %></time>
    </article>
  <% }); %>
<% } %>
```

同时需要 `source/tags/index.md`（`hexo new page tags`）。

---

## 四、新增 npm 依赖

```
hexo-wordcount              # 阅读时间 + 字数统计
hexo-generator-feed         # RSS / Atom feed
hexo-generator-sitemap      # XML sitemap
hexo-filter-copywriting     # 中英文自动空格 + 标点规范
hexo-filter-nofollow        # 外链 nofollow
```

共 5 个插件，都是轻量级，不引入前端框架。

---

## 六、扩展改进池（按需选用，持续迭代）

以下是从英文博客生态、Hexo 主题、独立博客圈调研中收集的更多改进点。不计入核心改造计划，作为未来的灵感来源。

### 内容增强

| # | 功能 | 方式 | 说明 |
|---|------|------|------|
| 26 | **Callout / Admonition 块** | 手写 | 自定义 tag plugin：`{% note info %}...{% endnote %}` 渲染为彩色提示框（info/warning/tip/danger） |
| 27 | **图片点击放大** | 手写 | `<img>` 包一层 `<a href="fullsize.jpg">`，或加 click 事件全屏遮罩预览。约 500B JS |
| 28 | **脚注（Footnotes）** | 插件 | `hexo-footnotes` 或 `markdown-it-footnote` — Markdown 原生脚注语法渲染 |
| 29 | **代码块语言标签** | 手写 | 在 `<pre>` 上方显示语言名称标签（如 `javascript`），从 highlight.js 的 class 提取 |
| 30 | **系列文章导航** | 手写 | frontmatter `series: "系列名"` + `series_order: 1`，系列内自动生成前后导航 |
| 31 | **文章内部渐进式目录** | 手写 | 长文章内 h2 之间插入 "返回目录" 链接，提升可扫描性 |
| 32 | **嵌入内容支持** | 手写 | Hexo tag plugin 支持 YouTube/Bilibili/CodePen/Gist 嵌入，直接写 `{% youtube id %}` |

### 阅读体验增强

| # | 功能 | 方式 | 说明 |
|---|------|------|------|
| 37 | **字体大小调节** | 手写 | 文章页三个按钮（小/中/大），设置 CSS `font-size`，值存 localStorage |
| 38 | **打印样式表** | 手写 | `@media print` 隐藏导航/侧边栏/页脚，只输出正文。技术博客标配 |
| 39 | **文内标题锚点** | 手写 | 悬浮 h2/h3 时出现 `#` 链接图标，点击复制 URL hash。已列在阶段 2 |
| 40 | **选中文本高亮分享** | 手写 | 选中文字后弹出小气泡 "分享这段"，生成带 `#:~:text=` 的URL。约 400B JS |
| 41 | **文章内引用回链（Backlinks）** | 手写 | 如果文章 A 提到了文章 B，在 B 底部自动显示 "被以下文章引用"。纯 EJS 文本匹配 |
| 42 | **"Reply via Email" 按钮** | 手写 | 文章底部放一个 `mailto:` 链接，方便读者通过邮件回复。独立博客圈的常见做法 |

### 分发与连接

| # | 功能 | 方式 | 说明 |
|---|------|------|------|
| 43 | **Email 订阅** | 外部服务 | 接入 Buttondown / Mailchimp 的表单，放在文章底部。需要外部服务 |
| 44 | **Webmention 支持** | 外部服务 | 接入 webmention.io，当别人链接你的文章时自动显示为"提及"。indieweb 标准 |
| 45 | **Open Graph 图片自动生成** | 手写 | 构建时为每篇文章自动生成 og:image（可用 `hexo-generator-og-image` 或手写 SVG→PNG） |
| 46 | **JSON Feed** | 插件 | `hexo-generator-json-feed` — 除了 RSS/Atom 外提供 JSON Feed 格式 |

### 工程与性能

| # | 功能 | 方式 | 说明 |
|---|------|------|------|
| 47 | **HTML/CSS/JS 压缩** | 插件 | `hexo-all-minifier` 或 `hexo-optimize` — 构建后自动压缩所有静态资源 |
| 48 | **图片自动压缩** | 插件 | `hexo-imagemin` 或 `hexo-adv-img-optimizer` — 构建时自动压缩 PNG/JPG，转 WebP |
| 49 | **资源指纹化** | 插件 | `hexo-optimize` 自带 revisioning — CSS/JS 文件名加 hash，彻底解决缓存问题 |
| 50 | **robots.txt** | 手写 | `source/robots.txt`，引导爬虫抓取，阻止抓标签/分类等低价值页面 |
| 51 | **构建缓存优化** | 配置 | `hexo-generator-search`、图片压缩等插件开启缓存，加速本地 build |

### 独特/有趣的点子（来自独立博客圈）

| # | 功能 | 灵感来源 | 说明 |
|---|------|---------|------|
| 56 | **键盘导航 + 快捷键提示** | Tomasz Gil / Stripe Docs | ✅ 已移入核心计划（阶段 2） |
| 57 | **链接悬浮预览卡** | James' Coffee Blog | ❌ 已排除 — 用户不需要 |
| 58 | **暗色模式的多个阶段** | Jacky Zhao / Tomasz Gil | 不只是 light/dark，而是 dawn/sunrise/day/sunset/dusk/night 六个阶段随时间自动切换 |
| 59 | **文章阅读位置指示器** | 多个博客 | ✅ 已移入核心计划（阶段 1） |
| 60 | **"随机文章"功能** | 各类博客 | 导航栏一个骰子图标，点击随机跳转一篇文章。适合重新发现旧内容 |
| 61 | **文章字数/阅读时间动态显示** | Medium 风格 | 不是固定文本，而是在滚动时显示 "已读 60%" 之类的进度提示 |
| 62 | **滚动驱动动画** | 现代 CSS | `@scroll-timeline` 或 IntersectionObserver — 元素在进入视口时淡入，现代且不重 |

---

## 七、不做或暂缓的功能

| 功能 | 原因 |
|------|------|
| 评论系统 | 纯静态博客不需要，评论管理成本高 |
| PWA / Service Worker | 过度工程化，静态博客离线能力价值有限 |
| PJAX / Instant.page | 页面已够快，引入后调试成本高 |
| 数学公式（KaTeX/MathJax） | 等实际需要再加 |
| Mermaid 图表 | 等实际需要再加 |
| 繁简中文切换 | 仅简体内容，无繁简需求 |
| 社交分享按钮 | 增加页面重量，浏览器/手机自带分享功能 |
| 字数统计显示 | 显示阅读时间即可，不展示字数和字符数 |
| Webmention | 需要外部服务，中文博客圈不流行，可后续评估 |
| Email 订阅 | 需要外部服务且无订阅者基础，可后续评估 |
| 友链页面 | 等有一定博客人脉后再建 |
| 多语言 i18n | 仅中文内容，无需多语言支持 |
| `/now/` `/uses/` 等新页面类型 | 暂不需要，保持页面结构简单 |
| Permalink 拼音化 / abbrlink | 中文 URL 可以接受，不增加插件 |
| 草稿管理插件 | 本地写 md 直接 push，不需要草稿系统 |
| 暗色多阶段（dawn~night） | 开发成本高，light/dark 已够用 |
| 链接悬浮预览卡 | 增加页面重量和 JS 复杂度，用户不需要 |

---

## 八、参考来源

本次调研查阅的资源：

- **Hexo 官网** — Themes & Plugins 目录 ([hexo.io/themes/](https://hexo.io/themes/), [hexo.io/plugins/](https://hexo.io/plugins/))
- **Butterfly 主题** — GitHub [jerryc127/hexo-theme-butterfly](https://github.com/jerryc127/hexo-theme-butterfly) — 中文最流行的 Hexo 主题，8k+ stars
- **James' Coffee Blog** — [100 things you can do on your personal website](https://jamesg.blog/article-design-1) — 独立博客功能灵感
- **Tomasz Gil** — [Rebuilding My Personal Website: 2025 Edition](https://blog.tomaszgil.me/rebuilding-my-personal-website-2025-edition) — 设计流程与实现细节
- **Daniel Wirtz** — [My Favorite Personal Websites](https://danielwirtz.com/blog/favorite-personal-websites) — 优秀个人博客合集
- **TinyMCE Blog** — [16 features to include on your blog feed](https://www.tiny.cloud/blog/best-blog-features/) — 博客功能清单
- **Mark Horn Portfolio** / **Pedro Duarte** / **Max Yinger** / **Alistair Shepherd** / **Jacky Zhao** — 个人网站设计参考
- **Stripe Docs** / **Raycast** — 产品级排版和键盘导航参考
- **Hexo 插件生态** — hexo-wordcount, hexo-generator-feed, hexo-generator-sitemap, hexo-filter-copywriting, hexo-filter-nofollow, hexo-permalink-pinyin, hexo-abbrlink, hexo-all-minifier, hexo-imagemin 等

---

## 九、开发顺序（最终版）

```
阶段 1 — 视觉 + 布局 (3-4h)
├──  1. variables.css 方案 B 色板重写 + 字体栈切换
├──  2. 文章页三列布局（CSS Grid）+ 响应式自适应 + 移动端抽屉
├──  3. TOC 目录（右侧边栏，sticky + IntersectionObserver 高亮）
├──  4. 相关文章（左侧边栏，EJS 标签交集计分）
├──  5. Tags 页面（tag.ejs + source/tags/index.md）
└──  6. 文章阅读位置指示器（IntersectionObserver，< 300B）

阶段 2 — 主页 + 交互 (2-3h)
├──  7. 主页个人信息区 + 功能导航栏
├──  8. 标题搜索（< 1KB JS）
├──  9. 阅读时间（hexo-wordcount）
├── 10. 阅读进度条（scroll 事件，~300B）
├── 11. 代码块复制按钮（navigator.clipboard）
└── 12. 键盘导航（首页焦点移动 + 文章页翻页 + 快捷键面板）

阶段 3 — 分发 + 打磨 (1-2h)
├── 13. RSS + Sitemap 插件
├── 14. SEO Meta 标签 + canonical
├── 15. 中英文自动空格 + nofollow
├── 16. 404 页面 + 归档页面
└── 17. 移动端适配 + 最终性能检查
```

### 性能约束

所有手写功能遵循以下原则：

- **JS 总量 < 6KB**（目前 main.js ~2KB，新增功能控制在 4KB 以内）
- **零运行时依赖** — 不引入任何前端框架或库
- **事件委托 + 防抖** — 避免高频事件（scroll、keyup）造成性能问题
- **IntersectionObserver** — 用于 TOC 高亮、阅读位置指示器，代替 scroll 轮询
- **CSS 动画仅用 transform + opacity** — 避免触发 layout/paint

### 受影响的文件（更新）

| 文件 | 改动类型 |
|------|---------|
| `themes/landscape/source/css/variables.css` | 重写为方案 B 色板 + 无衬线字体栈 |
| `themes/landscape/source/css/base.css` | 新增三列布局、抽屉侧边栏、个人信息区、搜索框、快捷键面板样式 |
| `themes/landscape/layout/layout.ejs` | 新增 SEO meta、canonical、快捷键面板 DOM |
| `themes/landscape/layout/index.ejs` | 新增个人信息区 + 搜索框、置顶排序 |
| `themes/landscape/layout/post.ejs` | 新增三列布局、TOC、相关文章、阅读指示器、抽屉按钮 |
| `themes/landscape/layout/tag.ejs` | **新建** — 标签云 + 标签归档 |
| `themes/landscape/layout/archive.ejs` | **新建** — 按年月归档 |
| `themes/landscape/source/js/main.js` | 新增搜索、进度条、TOC 高亮、复制按钮、键盘导航、阅读指示器、抽屉交互 |
| `_config.landscape.yml` | 新增 author 配置节 |
| `_config.yml` | 新增 RSS/sitemap 插件配置 |
| `package.json` | 新增 5 个 devDependencies |
| `source/tags/index.md` | **新建** — Tags 页面 |
| `source/404.html` | **新建** — 404 页面 |
