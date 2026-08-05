/* ============================================================
 * mermaid-viewer.test.js — mermaid 渲染集成测试
 *
 * 不开浏览器（项目约束），用 jsdom 提供 DOM 环境，
 * 直接加载 vendor 里的 mermaid 库验证能渲染出 SVG。
 * 此测试保护的回归：mermaid v11 的 mermaid.esm.min.mjs 只
 * export default，若误用命名导入（mod.initialize）必然失败。
 * ============================================================ */
const { test } = require('node:test');
const assert = require('node:assert');
const { JSDOM } = require('jsdom');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

const VENDOR = path.join(__dirname, '..', 'public', 'js', 'vendor', 'mermaid.esm.min.mjs');

test('mermaid 库以 default 导出且能渲染出 SVG', { timeout: 30000 }, async () => {
  const dom = new JSDOM(
    '<div class="mermaid-viewer">' +
      '<pre class="mermaid-source"><code>flowchart TD\nA[开始] --&gt; B{判断}\nB --&gt;|是| C[处理]</code></pre>' +
      '<div class="mermaid-content"></div>' +
    '</div>',
    { url: 'http://localhost:4400/', runScripts: 'outside-only' }
  );

  // 模拟浏览器全局（mermaid.render 需要 document/window）
  global.document = dom.window.document;
  global.window = dom.window;

  // jsdom 未实现 CSSStyleSheet（浏览器原生提供），mermaid 用它注入用户样式；
  // mermaid 在 ESM 作用域按全局标识符解析，须挂 node 的 globalThis
  if (typeof globalThis.CSSStyleSheet !== 'function') {
    globalThis.CSSStyleSheet = class {
      constructor() { this.cssRules = []; }
      replaceSync() {}
      insertRule(rule, index) {
        this.cssRules.splice(index == null ? this.cssRules.length : index, 0, rule);
        return index == null ? this.cssRules.length - 1 : index;
      }
    };
  }

  // jsdom 未实现 SVG 布局度量 API，mermaid 用它们计算节点/文字尺寸；
  // 返回固定近似值足以驱动布局流程产出 SVG
  const svgProto = dom.window.SVGElement.prototype;
  if (!svgProto.getBBox) svgProto.getBBox = () => ({ x: 0, y: 0, width: 100, height: 40 });
  if (!svgProto.getComputedTextLength) svgProto.getComputedTextLength = () => 80;
  if (!svgProto.getTotalLength) svgProto.getTotalLength = () => 100;

  const mod = await import(pathToFileURL(VENDOR).href);
  const mermaid = mod.default || mod;
  assert.ok(typeof mermaid.initialize === 'function', 'initialize 必须可调用（default 解构）');

  mermaid.initialize({ startOnLoad: false, theme: 'default' });
  const { svg } = await mermaid.render('test-1', 'flowchart TD\nA[开始] --> B{判断}\nB -->|是| C[处理]');
  assert.ok(svg.includes('<svg'), 'render 必须产出 SVG');
  assert.ok(svg.includes('开始'), '中文 label 渲染保留');
});
