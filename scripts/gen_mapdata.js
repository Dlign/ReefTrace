// 一次性派生脚本（任务 1.3/1.5 配套）：读取 islands.json，
// 分类（答案岛 / 真实小岛→聚类为群岛 / 大陆未登记区域），
// 输出可内嵌 map.html 的 JS 字面量。
// 分类规则：continent = area>=2000 || w>=60 || h>=60，另有 3 个人工目检覆盖项。
'use strict';
const fs = require('fs');
const path = require('path');

const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'map', 'islands.json'), 'utf8'));
const W = data.meta.width, H = data.meta.height;

/* 答案 5 锚点（手工标定，禁止聚类；axis/shape 为主线设定数值，2026-12-19 修订）
 * 2026-12-21 网格校准：整体上移 8.67px（DR-107 对齐 N12°47′ 纬线 y=200.33，见 map.html 网格映射） */
const ANSWERS = [
  { id: 'DR-107', x: 476, y: 200.33, r: 7, axis: 6.2, shape: '新月形环礁' },
  { id: 'DR-113', x: 461, y: 193.33, r: 7, axis: 5.1, shape: '圆形闭合环礁' },
  { id: 'DR-101', x: 591, y: 209.33, r: 7, axis: 7.8, shape: '椭圆形环礁' },
  { id: 'GZ-1',   x: 518, y: 215.33, r: 7, axis: 3.4, shape: '狭长带状碎礁' },
  { id: 'GZ-2',   x: 497, y: 207.33, r: 7, axis: 9.1, shape: '不规则破碎环礁' },
];

/* 人工目检覆盖：以下组件虽满足"小岛"尺寸阈值，实为网格线切割出的大陆岸块/碎片 */
const CONTINENT_OVERRIDES = [
  [466.7, 84.5], [219, 177.6], [267.2, 174.8],   /* 首轮目检：大陆内部碎片 */
  [143.4, 90.1], [153.5, 36], [151.5, 64], [202.8, 228.4], /* 二轮目检：西岸被白网格线切下的岸块 */
  [149.4, 295.3], /* 三轮：南大陆北岸被横网格线切下的岸块 */
];

const isContinent = is => {
  const fill = is.area / (is.bbox.w * is.bbox.h);
  return is.area >= 2000 ||
    ((is.bbox.w >= 60 || is.bbox.h >= 60) && fill >= 0.3) ||
    CONTINENT_OVERRIDES.some(([ox, oy]) => Math.abs(is.center.x - ox) < 2 && Math.abs(is.center.y - oy) < 2);
};

/* 网格线亮残段：min(w,h)<=2 的细长条为提取噪声，不设任何热区 */
const isSliver = is => Math.min(is.bbox.w, is.bbox.h) <= 2;

/* 网格线串连的岛链伪组件：bbox 巨大但填充率极低（跨海白线把碎点连成一域），不设热区。
   仅限 area<2000：两大洲曾经网格线合并成低填充大组件，属真实大陆，不可误剔 */
const isChainArtifact = is =>
  is.area < 2000 && is.bbox.w >= 60 && is.bbox.h >= 60 && is.area / (is.bbox.w * is.bbox.h) < 0.25;

const nearAnswer = is =>
  ANSWERS.some(a => Math.hypot(is.center.x - a.x, is.center.y - a.y) < 12);

const continents = [], islets = [];
for (const is of data.islands) {
  if (isSliver(is) || isChainArtifact(is)) continue;
  if (isContinent(is)) continents.push(is);
  else if (!nearAnswer(is)) islets.push(is);
}

/* 邻近合并（仅非答案小岛）：中心距 ≤20px 归为一群 */
const parent = islets.map((_, i) => i);
function find(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
for (let i = 0; i < islets.length; i++) for (let j = i + 1; j < islets.length; j++) {
  const d = Math.hypot(islets[i].center.x - islets[j].center.x, islets[i].center.y - islets[j].center.y);
  if (d <= 20) { const a = find(i), b = find(j); if (a !== b) parent[b] = a; }
}
const groups = {};
islets.forEach((is, i) => {
  const r = find(i);
  (groups[r] = groups[r] || []).push(is);
});
const CLUSTER_MAX_R = 26;
const clusters = Object.values(groups).map(g => {
  const areaSum = g.reduce((s, x) => s + x.area, 0);
  const cx = g.reduce((s, x) => s + x.center.x * x.area, 0) / areaSum;
  const cy = g.reduce((s, x) => s + x.center.y * x.area, 0) / areaSum;
  let r = 0, maxDim = 0;
  for (const x of g) {
    const dx = x.bbox.x + x.bbox.w / 2 - cx, dy = x.bbox.y + x.bbox.h / 2 - cy;
    const far = Math.hypot(dx, dy) + Math.max(x.bbox.w, x.bbox.h) / 2;
    if (far > r) r = far;
    if (Math.max(x.bbox.w, x.bbox.h) > maxDim) maxDim = Math.max(x.bbox.w, x.bbox.h);
  }
  const KM = 0.08; /* 与 map.html KM_PER_WORLD_PX 一致 */
  return {
    x: Math.round(cx * 10) / 10, y: Math.round(cy * 10) / 10,
    r: Math.max(10, Math.min(CLUSTER_MAX_R, Math.ceil(r + 4))), count: g.length,
    axis: +((g.length === 1 ? maxDim : 2 * Math.min(CLUSTER_MAX_R, Math.ceil(r + 4))) * KM).toFixed(1),
  };
});

/* 大陆热区：矩形罩住 bbox（截到图幅内） */
const contRects = continents.map(is => ({
  x: Math.max(0, is.bbox.x), y: Math.max(0, is.bbox.y),
  w: Math.min(W, is.bbox.x + is.bbox.w) - Math.max(0, is.bbox.x),
  h: Math.min(H, is.bbox.y + is.bbox.h) - Math.max(0, is.bbox.y),
  area: is.area,
}));

/* 供 1.6 种子映射参考的真实小岛清单（非大陆、非答案，按面积降序） */
const isletList = islets.slice().sort((a, b) => b.area - a.area)
  .map(is => ({ c: [Math.round(is.center.x * 10) / 10, Math.round(is.center.y * 10) / 10], bbox: is.bbox, area: is.area }));

console.log('== 群岛聚类（%d 群，来自 %d 座小岛）==', clusters.length, islets.length);
clusters.forEach(c => console.log(`  (${c.x},${c.y}) r=${c.r} count=${c.count}`));
console.log('== 大陆热区数 ==', contRects.length);
console.log('== 真实小岛清单（面积降序，共 %d）==', isletList.length);
isletList.forEach((s, i) => console.log(`  #${i + 1} c=${s.c} bbox=(${s.bbox.x},${s.bbox.y},${s.bbox.w}x${s.bbox.h}) area=${s.area}`));

const js = `/* ===== 由 scripts/gen_mapdata.js 从 assets/map/islands.json 派生（勿手改） ===== */
var ANSWER_ISLANDS = ${JSON.stringify(ANSWERS)};
var ISLET_CLUSTERS = ${JSON.stringify(clusters)};`;
fs.writeFileSync(path.join(__dirname, 'mapdata_snippet.js'), js);
console.log('\n已写出 scripts/mapdata_snippet.js');
