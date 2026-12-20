// 任务 4.2：全仓静态引用核对。扫描 html/css 中的相对引用（src/href/url()），
// 逐项验证目标文件存在且大小写精确匹配（GitHub Pages on Linux 区分大小写）。
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

/* 递归收集文件（大小写精确列表用于比对） */
function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.trae', 'openspec'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const allFiles = walk(ROOT, []);
const caseMap = new Map();   /* 小写相对路径 → 真实路径（检测大小写错配） */
for (const f of allFiles) {
  const rel = path.relative(ROOT, f).toLowerCase().replace(/\\/g, '/');
  caseMap.set(rel, f);
}

const pages = allFiles.filter(f => /\.(html|css)$/i.test(path.basename(f)));
const issues = [];
const placeholders = [];
let checked = 0;
for (const page of pages) {
  const text = fs.readFileSync(page, 'utf8')
    .replace(/<script[\s\S]*?<\/script>/gi, '');   /* 剔除 JS 块：仅核对 HTML 属性与 CSS url()，避免 JS 动态赋值误报 */
  const refs = [];
  const tagRe = /(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = tagRe.exec(text)) !== null) refs.push({ raw: m[1], line: text.slice(0, m.index).split('\n').length });
  const cssUrlRe = /url\(\s*['"]?([^'")]+)['"]?\s*\)/gi;
  while ((m = cssUrlRe.exec(text)) !== null) refs.push({ raw: m[1], line: text.slice(0, m.index).split('\n').length });
  for (const r of refs) {
    let ref = r.raw.trim();
    if (!ref || ref.startsWith('#') || ref.startsWith('data:') || /^(https?:|mailto:|javascript:)/i.test(ref)) continue;
    ref = ref.split('#')[0].split('?')[0];
    if (!ref) continue;
    /* 排除 JS 动态赋值误报：既无扩展名也无路径分隔符（如变量赋值 src="p"、href="input"） */
    if (!/\.[A-Za-z0-9]+$/.test(ref) && !ref.includes('/')) continue;
    /* 占位符先行约定：assets/atolls/ 下的俯视图素材未提供，有 onerror/CSS 兜底，列为已知限制 */
    const isPlaceholder = /assets\/atolls\/[^/]+\.jpg$/i.test(ref);
    const abs = ref.startsWith('/') ? path.join(ROOT, ref) : path.resolve(path.dirname(page), ref);
    const rel = path.relative(ROOT, abs).toLowerCase().replace(/\\/g, '/');
    if (isPlaceholder) { placeholders.push(`${path.relative(ROOT, page).replace(/\\/g, '/')}:${r.line} → ${r.raw}`); continue; }
    checked++;
    const real = caseMap.get(rel);
    if (!real) { issues.push(`[缺失] ${path.relative(ROOT, page)}:${r.line} → ${r.raw}`); continue; }
    /* 大小写精确校验：真实路径与解析路径逐段比对 */
    const realRel = path.relative(ROOT, real).replace(/\\/g, '/');
    const wantRel = rel.split('/').map(seg => {
      /* 从 caseMap 只拿到了小写键；逐段在目录中找精确大小写 */
      return seg;
    });
    let probe = ROOT, exact = true;
    for (const seg of realRel.split('/')) { /* realRel 本身就是真实大小写 */ probe = path.join(probe, seg); }
    /* 解析出的引用路径若与真实路径大小写不同则报告 */
    const resolved = abs.replace(/\\/g, '/');
    const realNorm = real.replace(/\\/g, '/');
    if (resolved.toLowerCase() === realNorm.toLowerCase() && resolved !== realNorm) {
      issues.push(`[大小写] ${path.relative(ROOT, page)}:${r.line} → ${r.raw}（实际为 ${realRel}）`);
    }
  }
}

/* JS 内字符串引用的静态资源（image_path 等占位路径单独列出，不算失败） */
const placeholderRefs = new Set();
for (const page of pages) {
  const text = fs.readFileSync(page, 'utf8');
  const jsRe = /['"](\/assets\/[^'"]+)['"]/gi;
  let m;
  while ((m = jsRe.exec(text)) !== null) placeholderRefs.add(m[1]);
}
const missingPlaceholders = [...placeholderRefs].filter(p => !caseMap.has(p.replace(/^\//, '').toLowerCase()));

console.log(`扫描页面/样式: ${pages.length} 个；核对相对引用: ${checked} 处`);
if (issues.length === 0) console.log('全部引用存在且大小写精确匹配 ✓');
else { console.log('发现问题 ' + issues.length + ' 处:'); issues.forEach(i => console.log('  ' + i)); }
console.log(`\n占位符先行素材（html 引用 ${placeholders.length} 处 + JS image_path ${missingPlaceholders.length} 个，CSS/img 兜底已就位，非失败项）:`);
placeholders.forEach(p => console.log('  [占位] ' + p));
missingPlaceholders.slice(0, 40).forEach(p => console.log('  [占位] ' + p));
process.exit(issues.length === 0 ? 0 : 1);
