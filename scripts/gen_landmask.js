// 一次性派生脚本（2026-12-21 陆海识别重构）：读取 assets/map/world_map.png（964×465），
// 排除白色经纬网粗线（白芯行程<7px）、红色赤道线、黑色虚线/海岸描边后，
// 对真正的白色陆地做连通域标注（4 邻域 BFS），分类：大陆/陆地区域(1) / 岛屿-礁(2) / 其他(0=按海处理)。
// 输出行主序 RLE 掩码 + 连通域类型串，自动内嵌 software/map.html
// 的 /*__LANDMASK_START__*/ ... /*__LANDMASK_END__*/ 标记之间。
// 零依赖：手工解析 PNG chunks + zlib.inflateSync + unfilter（复用 extract_islands.js 解码器）。
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const PNG_PATH = path.join(__dirname, '..', 'assets', 'map', 'world_map.png');
const MAP_PATH = path.join(__dirname, '..', 'software', 'map.html');
const THRESHOLD = 200;
const MIN_AREA = 3;
const MIN_RUN = 7;     /* 白色像素双向同行行程阈值：<MIN_RUN 视为网格线白芯/细线，不计入陆地 */
const NEAREST_R = 5;   // 网格线/岸线/虚线/红线像素的就近采样半径（与 map.html regionAt 一致）

/* 城市锚点（手工配置；须与 software/map.html CITY_ANCHORS 保持一致，仅用于生成时核对落域） */
const CITY_ANCHORS = [
  { name: '南安市', x: 395, y: 165 },
  { name: '汀洲市', x: 200, y: 80 },
  { name: '环山市', x: 470, y: 100 },
  { name: '白湾市', x: 200, y: 290 },
  { name: '青港市', x: 680, y: 280 },
  { name: '雾川市', x: 830, y: 310 },
];

/* 人工目检覆盖：小尺寸但实为大陆岸块（被网格线切下），与 gen_mapdata.js 同表 */
const CONTINENT_OVERRIDES = [
  [466.7, 84.5], [219, 177.6], [267.2, 174.8],
  [143.4, 90.1], [153.5, 36], [151.5, 64], [202.8, 228.4],
  [149.4, 295.3],
];

// ---- PNG 解码（同 extract_islands.js） ----
function decodePNG(buf) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!buf.subarray(0, 8).equals(sig)) throw new Error('不是合法 PNG 文件');
  let off = 8;
  let width = 0, height = 0, bitDepth = 0, colorType = 0, interlace = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    off += 12 + len;
  }
  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`不支持的 PNG 格式：bitDepth=${bitDepth} colorType=${colorType}`);
  }
  if (interlace !== 0) throw new Error('不支持隔行扫描 PNG');
  const channels = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = Buffer.alloc(width * height * channels);
  let p = 0;
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[p++];
    const line = Buffer.from(raw.subarray(p, p + stride));
    p += stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? line[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      switch (filter) {
        case 0: break;
        case 1: line[x] = (line[x] + a) & 0xff; break;
        case 2: line[x] = (line[x] + b) & 0xff; break;
        case 3: line[x] = (line[x] + ((a + b) >> 1)) & 0xff; break;
        case 4: {
          const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
          const pr = (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c);
          line[x] = (line[x] + pr) & 0xff;
          break;
        }
        default: throw new Error(`未知 filter=${filter}`);
      }
    }
    line.copy(pixels, y * stride);
    prev = line;
  }
  return { width, height, channels, pixels };
}

// ---- 主流程 ----
const png = decodePNG(fs.readFileSync(PNG_PATH));
const W = png.width, H = png.height, C = png.channels, PX = png.pixels;
console.log(`PNG: ${W}x${H}, channels=${C}`);

/* ---- 像素分类：排除网格线/赤道线/虚线，只保留真正陆地与海洋 ----
 * 海上白网格线 = 白芯(rgb≈248,255,255，厚1~2px) + 暗边；陆地内部 = 纯白(254,254,254)；
 * 赤道红线 ≈ rgb(147,27,54)；黑色虚线/海岸描边 ≈ rgb(0,6,0)。
 * 判据：白色像素的双向同行行程 <MIN_RUN → 网格线白芯/细线（透明，不入陆地掩码）；
 * 红线/黑虚线/暗边本就非白，天然排除。 */
const whiteish = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) {
  const p = i * C;
  whiteish[i] = (PX[p] >= THRESHOLD && PX[p + 1] >= THRESHOLD && PX[p + 2] >= THRESHOLD) ? 1 : 0;
}
const hrun = new Uint16Array(W * H), vrun = new Uint16Array(W * H);
for (let y = 0; y < H; y++) {
  let x = 0;
  while (x < W) {
    if (!whiteish[y * W + x]) { x++; continue; }
    let e = x; while (e < W && whiteish[y * W + e]) e++;
    const len = e - x;
    for (let k = x; k < e; k++) hrun[y * W + k] = len;
    x = e;
  }
}
for (let x = 0; x < W; x++) {
  let y = 0;
  while (y < H) {
    if (!whiteish[y * W + x]) { y++; continue; }
    let e = y; while (e < H && whiteish[e * W + x]) e++;
    const len = e - y;
    for (let k = y; k < e; k++) vrun[k * W + x] = len;
    y = e;
  }
}
const isLand = (x, y) => {
  const i = y * W + x;
  return whiteish[i] === 1 && hrun[i] >= MIN_RUN && vrun[i] >= MIN_RUN;
};
let linePx = 0;
for (let i = 0; i < W * H; i++) if (whiteish[i] === 1 && !isLand(i % W, (i / W) | 0)) linePx++;
console.log(`白色像素中判为线条（网格白芯/细线）排除: ${linePx}px`);

/* BFS 连通域标注（4 邻域，行主序扫描，结果与 extract_islands.js 一致） */
const label = new Int32Array(W * H);
const comps = [];
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = y * W + x;
    if (label[idx] !== 0 || !isLand(x, y)) continue;
    const id = comps.length + 1;
    let area = 0, minX = x, maxX = x, minY = y, maxY = y, sx = 0, sy = 0;
    const q = [idx];
    label[idx] = id;
    while (q.length) {
      const cur = q.pop();
      const cy = (cur / W) | 0, cx = cur % W;
      area++; sx += cx; sy += cy;
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;
      if (cx > 0 && label[cur - 1] === 0 && isLand(cx - 1, cy)) { label[cur - 1] = id; q.push(cur - 1); }
      if (cx < W - 1 && label[cur + 1] === 0 && isLand(cx + 1, cy)) { label[cur + 1] = id; q.push(cur + 1); }
      if (cy > 0 && label[cur - W] === 0 && isLand(cx, cy - 1)) { label[cur - W] = id; q.push(cur - W); }
      if (cy < H - 1 && label[cur + W] === 0 && isLand(cx, cy + 1)) { label[cur + W] = id; q.push(cur + W); }
    }
    comps.push({ id, area, bbox: { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }, cx: sx / area, cy: sy / area });
  }
}
console.log(`连通域总数: ${comps.length}`);

/* 分类（与 gen_mapdata.js 同口径）：
 * 大陆/陆地区域(1)：area>=2000，或长边>=60 且填充率>=0.3，或人工目检覆盖表
 * 岛屿/礁(2)：其余面积>=MIN_AREA 的白色连通域
 * 海(0)：网格线细残段(min边<=2)、跨海白线串连伪组件(area<2000 且 bbox>=60x60 且填充率<0.25)、噪点(area<3) */
const isContinent = c =>
  c.area >= 2000 ||
  ((c.bbox.w >= 60 || c.bbox.h >= 60) && c.area / (c.bbox.w * c.bbox.h) >= 0.3) ||
  CONTINENT_OVERRIDES.some(([ox, oy]) => Math.abs(c.cx - ox) < 4 && Math.abs(c.cy - oy) < 4);
const isSliver = c => Math.min(c.bbox.w, c.bbox.h) <= 2;
const isChainArtifact = c =>
  c.area < 2000 && c.bbox.w >= 60 && c.bbox.h >= 60 && c.area / (c.bbox.w * c.bbox.h) < 0.25;

/* 网格走廊位置（实测）：竖线 x = 77.5 + k*80.75（k=0..10）；横线 y ≈ 73/153.5/233.5/313.5/394。
 * 网格线暗边会把大陆切碎成沿岸小块：组件 bbox 有 ≥2 条边落在网格走廊(±3px)上 → 判为网格切割的大陆碎片 */
const gridXs = [];
for (let k = 0; k <= 10; k++) gridXs.push(77.5 + k * 80.75);
const gridYs = [73, 153.5, 233.5, 313.5, 394];
const onCorridor = (v, list) => list.some(g => Math.abs(v - g) <= 5);
const isGridFragment = c => {
  const x0 = c.bbox.x, x1 = c.bbox.x + c.bbox.w - 1, y0 = c.bbox.y, y1 = c.bbox.y + c.bbox.h - 1;
  let hits = 0;
  if (onCorridor(x0, gridXs) || onCorridor(x1, gridXs)) hits++;
  if (onCorridor(y0, gridYs) || onCorridor(y1, gridYs)) hits++;
  return hits >= 2;
};

const kindOf = c => {
  if (c.area < MIN_AREA || isSliver(c) || isChainArtifact(c)) return 0;
  if (isContinent(c) || (c.area < 2000 && isGridFragment(c))) return 1;
  return 2;
};

/* 压缩到稠密 regionId（1..N，0=海） */
const kinds = [];
let nKept = 0, nCont = 0, nIslet = 0;
/* 重映射：按 comps 顺序分配稠密 id，kinds[index]=类型 */
const ridOf = new Int32Array(comps.length + 1);
for (const c of comps) {
  const k = kindOf(c);
  if (k === 0) { ridOf[c.id] = 0; continue; }
  nKept++; ridOf[c.id] = nKept; kinds.push(k);
  if (k === 1) nCont++; else nIslet++;
}
for (let i = 0; i < label.length; i++) label[i] = ridOf[label[i]];
console.log(`保留连通域: ${nKept}（大陆/陆地区域 ${nCont}，岛屿/礁 ${nIslet}）`);

/* RLE 编码（行主序）：`<len base36>.<id base36>` 逗号连接 */
const parts = [];
let cur = label[0], run = 1;
for (let i = 1; i < label.length; i++) {
  const v = label[i];
  if (v === cur) { run++; continue; }
  parts.push(run.toString(36) + '.' + cur.toString(36));
  cur = v; run = 1;
}
parts.push(run.toString(36) + '.' + cur.toString(36));
const rle = parts.join(',');
console.log(`RLE 段数: ${parts.length}，字符串 ${rle.length} 字符`);

/* 锚点核对：命中像素为海(0)时按半径 NEAREST_R 就近采样 */
function regionAtPx(x, y) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return 0;
  let id = label[y * W + x];
  if (id > 0) return id;
  let best = 0, bestD = NEAREST_R * NEAREST_R + 1;
  for (let dy = -NEAREST_R; dy <= NEAREST_R; dy++) for (let dx = -NEAREST_R; dx <= NEAREST_R; dx++) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
    const nid = label[ny * W + nx];
    if (nid > 0) { const d = dx * dx + dy * dy; if (d < bestD) { bestD = d; best = nid; } }
  }
  return best;
}
console.log('== 城市锚点落域核对 ==');
let anchorOk = true;
for (const a of CITY_ANCHORS) {
  const rid = regionAtPx(a.x, a.y);
  const k = rid > 0 ? kinds[rid - 1] : 0;
  const ok = k === 1;
  if (!ok) anchorOk = false;
  console.log(`  ${a.name} (${a.x},${a.y}) → regionId=${rid} kind=${k === 1 ? '大陆' : k === 2 ? '岛屿' : '海'} ${ok ? '✓' : '✗ 需调整锚点'}`);
}

/* 内嵌 map.html 标记块 */
const START = '/*__LANDMASK_START__*/', END = '/*__LANDMASK_END__*/';
const html = fs.readFileSync(MAP_PATH, 'utf8');
const si = html.indexOf(START), ei = html.indexOf(END);
if (si < 0 || ei < 0 || ei < si) throw new Error('map.html 缺少 LANDMASK 标记');
const block = `${START}
var LAND_KINDS = ${JSON.stringify(kinds.join(''))};   /* 连通域类型串：index=regionId-1；1=大陆/陆地区域 2=岛屿/礁 */
var LAND_MASK_RLE = "${rle}";   /* 行主序 RLE：<len base36>.<id base36>；0=海/网格线/非陆地像素 */
var LAND_MASK_W = ${W}, LAND_MASK_H = ${H};
${END}`;
fs.writeFileSync(MAP_PATH, html.slice(0, si) + block + html.slice(ei + END.length));
console.log(`已内嵌 ${MAP_PATH}`);
console.log(anchorOk ? '锚点核对：全部落在大陆区域 ✓' : '锚点核对：存在未落大陆 ✗（需人工复核）');
process.exit(anchorOk ? 0 : 1);
