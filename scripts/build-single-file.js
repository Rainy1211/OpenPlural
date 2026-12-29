#!/usr/bin/env node
/**
 * 把多文件源码（index.html + css/ + js/）打包成一个自包含的 index.html。
 *
 * 用法：node scripts/build-single-file.js [输出路径]
 *   默认输出：dist/index.html
 *
 * 规则：
 *   - <link rel="stylesheet" href="xxx.css">  →  <style>…</style>
 *   - <script src="xxx.js"></script>          →  <script>…</script>
 *   - 只处理相对路径；外链（http/https/data:）原样保留。
 *   - 内联时把 `</script` / `</style` 转义，避免提前闭合标签。
 *   - 打包后自检：不允许残留本地 css/js 引用。
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC_HTML = path.join(ROOT, 'index.html');
const OUT = path.resolve(ROOT, process.argv[2] || 'dist/index.html');

const isRemote = (url) => /^(https?:)?\/\//i.test(url) || /^(data|blob|mailto):/i.test(url);

function readFileOrDie(abs, kind) {
  if (!fs.existsSync(abs)) {
    console.error(`[build] 找不到${kind}文件：${path.relative(ROOT, abs)}`);
    process.exit(1);
  }
  return fs.readFileSync(abs, 'utf8');
}

function escapeClosing(source, tag) {
  return source.replace(new RegExp(`</(${tag})`, 'gi'), '<\\/$1');
}

function inlineStyles(html) {
  let inlined = 0;
  const out = html.replace(
    /<link\b[^>]*rel=["']?stylesheet["']?[^>]*>/gi,
    (tag) => {
      const m = tag.match(/\bhref=["']([^"']+)["']/i);
      if (!m) return tag;
      if (isRemote(m[1])) return tag;
      const abs = path.resolve(ROOT, m[1]);
      const css = escapeClosing(readFileOrDie(abs, ' CSS '), 'style');
      inlined += 1;
      console.log(`[build] inline css  ${m[1]}  (${css.length} bytes)`);
      return `<style>\n${css.replace(/\s*$/, '')}\n</style>`;
    }
  );
  return { out, inlined };
}

function inlineScripts(html) {
  let inlined = 0;
  const out = html.replace(
    /<script\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)><\/script>/gi,
    (tag, before, src, after) => {
      if (isRemote(src)) return tag;
      const abs = path.resolve(ROOT, src);
      const js = escapeClosing(readFileOrDie(abs, ' JS '), 'script');
      const attrs = `${before} ${after}`
        .replace(/\b(defer|async)\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
      inlined += 1;
      console.log(`[build] inline js   ${src}  (${js.length} bytes)`);
      const attrText = attrs ? ` ${attrs}` : '';
      return `<script${attrText}>\n${js.replace(/\s*$/, '')}\n</script>`;
    }
  );
  return { out, inlined };
}

function main() {
  const html = readFileOrDie(SRC_HTML, '入口 HTML');

  const styles = inlineStyles(html);
  const scripts = inlineScripts(styles.out);
  const result = scripts.out;

  if (!styles.inlined && !scripts.inlined) {
    console.error('[build] 没有找到任何本地 css/js 引用，检查 index.html 的 <link>/<script> 标签');
    process.exit(1);
  }

  const leftovers = [
    ...result.matchAll(/<(?:link|script)\b[^>]*(?:href|src)=["']([^"']+)["']/gi)
  ].map((m) => m[1]).filter((url) => !isRemote(url));
  if (leftovers.length) {
    console.error('[build] 仍有未内联的本地资源：', leftovers.join(', '));
    process.exit(1);
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, result, 'utf8');

  const kb = (Buffer.byteLength(result, 'utf8') / 1024).toFixed(1);
  console.log(`[build] ${styles.inlined} css + ${scripts.inlined} js → ${path.relative(ROOT, OUT)} (${kb} KB)`);
}

main();
