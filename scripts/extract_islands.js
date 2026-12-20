// 一次性提取脚本（任务 1.1）：读取 assets/map/world_map.png，
// 提取全图白色岛屿连通域，生成 assets/map/islands.json。
// 零依赖：手工解析 PNG chunks + zlib.inflateSync + unfilter + BFS 连通域。
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const PNG_PATH = path.join(__dirname, '..', 'assets', 'map', 'world_map.png');
const OUT_PATH = path.join(__dirname, '..', 'assets', 'map', 'islands.json');

// 5 个答案锚点（989×540 像素，手工标定，仅用于核对命中）
const ANCHORS = [
  { id: 'DR-107', x: 476, y: 209, note: '目标' },
  { id: 'DR-113', x: 461, y: 202 },
  { id: 'DR-101', x: 591, y: 218 },
  { id: '干扰1', x: 518, y: 224 },
  { id: '干扰2', x: 497, y: 216 },
];

// ---- PNG 解码 ----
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
    throw new Error(`不支持的 PNG 格式：bitDepth=${bitDepth} colorType=${colorType}（仅支持 8bit RGB/RGBA）`);
  }
  if (interlace !== 0) throw new Error('不支持隔行扫描 PNG');
  const channels = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = Buffer.alloc(width * height * channels);
  // unfilter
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

// ---- 白色判定与连通域 ----
function isWhite(px, i) {
  const r = px[i], g = px[i + 1], b = px[i + 2];
  const alpha = px.length > 0 && i + 3 < px.length ? null : null; // 占位
  return r >= 200 && g >= 200 && b >= 200;
}

function extractIslands(png, threshold) {
  const { width, height, channels, pixels } = png;
  const visited = new Uint8Array(width * height);
  const islands = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (visited[idx]) continue;
      const pi = idx * channels;
      if (!(pixels[pi] >= threshold && pixels[pi + 1] >= threshold && pixels[pi + 2] >= threshold)) {
        visited[idx] = 1;
        continue;
      }
      // BFS 收集连通域
      let minX = x, maxX = x, minY = y, maxY = y, area = 0;
      let sx = 0, sy = 0;
      const queue = [idx];
      visited[idx] = 1;
      while (queue.length) {
        const cur = queue.pop();
        const cy = Math.floor(cur / width);
        const cx = cur % width;
        area++; sx += cx; sy += cy;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        // 4 邻域
        const neighbors = [];
        if (cx > 0) neighbors.push(cur - 1);
        if (cx < width - 1) neighbors.push(cur + 1);
        if (cy > 0) neighbors.push(cur - width);
        if (cy < height - 1) neighbors.push(cur + width);
        for (const n of neighbors) {
          if (visited[n]) continue;
          const ni = n * channels;
          if (pixels[ni] >= threshold && pixels[ni + 1] >= threshold && pixels[ni + 2] >= threshold) {
            visited[n] = 1;
            queue.push(n);
          } else {
            visited[n] = 1; // 非白像素也标记，避免重复检查
          }
        }
      }
      islands.push({
        area,
        bbox: { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 },
        cx: sx / area,
        cy: sy / area,
      });
    }
  }
  return islands;
}

// ---- 主流程 ----
const png = decodePNG(fs.readFileSync(PNG_PATH));
console.log(`PNG: ${png.width}x${png.height}, channels=${png.channels}`);

const MIN_AREA = 3; // 过滤噪点：少于 3 像素的碎屑不计为岛
const islands = extractIslands(png, 200).filter(is => is.area >= MIN_AREA);
console.log(`连通域(面积>=${MIN_AREA}): ${islands.length}`);

// 锚点核对：flood fill 求真实所属连通域；非白锚点在半径 8px 内就近命中白色岛体
const { width: W, height: H, channels: C, pixels: PX } = png;
const isWhiteAt = (x, y) => {
  const i = (y * W + x) * C;
  return PX[i] >= 200 && PX[i + 1] >= 200 && PX[i + 2] >= 200;
};
function floodFrom(sx, sy) {
  const visited = new Set([sy * W + sx]);
  const q = [sy * W + sx];
  let area = 0, minX = sx, maxX = sx, minY = sy, maxY = sy;
  while (q.length) {
    const cur = q.pop();
    const cy = Math.floor(cur / W), cx = cur % W;
    area++;
    if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
    if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
    for (const n of [cx > 0 ? cur - 1 : -1, cx < W - 1 ? cur + 1 : -1, cy > 0 ? cur - W : -1, cy < H - 1 ? cur + W : -1]) {
      if (n < 0 || visited.has(n)) continue;
      const nx = n % W, ny = Math.floor(n / W);
      if (isWhiteAt(nx, ny)) { visited.add(n); q.push(n); }
    }
  }
  return { area, bbox: { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 } };
}
const anchorIslands = ANCHORS.map(a => {
  if (isWhiteAt(a.x, a.y)) {
    const comp = floodFrom(a.x, a.y);
    return { id: a.id, hit: true, offsetPx: 0, islandArea: comp.area, islandBbox: comp.bbox };
  }
  // 非白：半径 8px 内找最近白像素，并从该像素 flood fill
  let best = null;
  for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
    const x = a.x + dx, y = a.y + dy;
    if (x < 0 || y < 0 || x >= W || y >= H || !isWhiteAt(x, y)) continue;
    const d = Math.hypot(dx, dy);
    if (!best || d < best.d) best = { x, y, d };
  }
  if (!best) return { id: a.id, hit: false, offsetPx: null, islandArea: null, islandBbox: null };
  const comp = floodFrom(best.x, best.y);
  return { id: a.id, hit: true, offsetPx: Math.round(best.d * 10) / 10, hitAt: { x: best.x, y: best.y }, islandArea: comp.area, islandBbox: comp.bbox };
});
let allHit = true;
for (const a of anchorIslands) {
  console.log(`锚点 ${a.id}: ${a.hit ? (a.offsetPx ? `命中岛体（偏移 ${a.offsetPx}px，岛面积 ${a.islandArea}px）✓` : `命中岛体（面积 ${a.islandArea}px）✓`) : '未命中 ✗'}`);
  if (!a.hit) allHit = false;
}

// 输出 islands.json（面积降序）
islands.sort((a, b) => b.area - a.area);
const out = {
  meta: {
    source: 'assets/map/world_map.png',
    width: png.width,
    height: png.height,
    whiteThreshold: 200,
    minArea: MIN_AREA,
    extractedAt: new Date().toISOString().slice(0, 10),
    anchorCheck: anchorIslands,
  },
  islands: islands.map(is => ({
    area: is.area,
    center: { x: Math.round(is.cx * 10) / 10, y: Math.round(is.cy * 10) / 10 },
    percent: {
      x: Math.round((is.cx / png.width) * 10000) / 100,
      y: Math.round((is.cy / png.height) * 10000) / 100,
    },
    bbox: is.bbox,
  })),
};
fs.writeFileSync(OUT_PATH, JSON.stringify(out, null, 2));
console.log(`已生成 ${OUT_PATH}`);
console.log(allHit ? '锚点核对：全部命中 ✓' : '锚点核对：存在未命中 ✗（需人工复核）');
process.exit(allHit ? 0 : 1);
