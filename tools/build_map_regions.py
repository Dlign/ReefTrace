# -*- coding: utf-8 -*-
"""一次性离线预处理脚本：assets/map/world_map.png（964×465）→ 区域数据

流程（2026-12-22 重构，替代运行时单像素/自动连通域猜测）：
  1. 颜色分离：蓝=海；白=陆地；红=赤道线；白芯细线=经纬网；深色=海岸描边+黑色虚线
  2. 剔除经纬网（白芯行程<7px / 网格走廊暗边）与红色赤道线，避免网格线被当成陆地
  3. 白色连通域：面积>=2000 → 大陆；完全分离的小白块 → 岛屿，邻近（中心距<=30px）聚合为群岛
  4. 市区提取：陆内黑色虚线（距海>8px 的深色像素，剔除网格走廊）膨胀闭运算成边界，
     从图幅边界 flood fill，未被淹到的白色封闭块 = 虚线围出的市区
  5. 多边形：边缘链追踪取外轮廓 + Douglas-Peucker 简化；群岛/岛屿取凸包
  6. 输出 assets/map/regions.json + assets/map/islands.json，并把紧凑数据内嵌
     software/map.html 的 /*__MAPDATA_START__*/ ... /* end of mapdata */ 之间
     （file:// 下不可 fetch，运行时数据必须内嵌）

命名：南安固定给 HOME_CITY(395,165) 所在市区；其余按质心排序取架空名池，确定性分配。
零依赖：仅 stdlib（zlib/struct/collections/math/json）。
"""
import json
import math
import struct
import sys
import zlib
from collections import defaultdict, deque
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PNG_PATH = ROOT / 'assets' / 'map' / 'world_map.png'
REGIONS_PATH = ROOT / 'assets' / 'map' / 'regions.json'
ISLANDS_PATH = ROOT / 'assets' / 'map' / 'islands.json'
MAP_PATH = ROOT / 'software' / 'map.html'

W, H = 964, 465
WHITE_T = 200          # 白色阈值
DARK_T = 130           # 深色阈值（海岸描边/黑虚线）
MIN_RUN = 7            # 白芯双向行程 < 7px 判为经纬网细线
MIN_ISLAND_AREA = 6    # 岛屿最小面积（滤抗锯齿残点）
CONTINENT_AREA = 2000  # 大陆面积阈值
CLUSTER_DIST = 30      # 群岛聚合：质心距
ANSWER_EXCLUDE = 16    # 距核心锚点 < 16px 的岛体归锚点档案，不入 islands.json
DASH_SEA_DIST = 8      # 距海 > 8px 的深色/灰色像素才算陆内虚线（海岸描边排除）
DASH_DILATE = 6        # 虚线膨胀半径（闭运算桥接虚线间隙）
MIN_CITY_AREA = 250    # 市区最小面积
DP_EPSILON = 2.0       # 多边形简化容差

# 5 个核心锚点（2026-12-22 恢复原始底图坐标，与图上岛体白像素重合）
ANSWERS = [
    {'id': 'DR-107', 'x': 476, 'y': 209, 'axis': 6.2, 'shape': '新月形环礁',
     'detail': '新月形环礁，湖心两道沙洲连接带，东南口门。长轴 6.2 km。'},
    {'id': 'DR-113', 'x': 461, 'y': 202, 'axis': 5.1, 'shape': '圆形闭合环礁',
     'detail': '圆形闭合环礁，潟湖全空，无连接带。长轴 5.1 km。'},
    {'id': 'DR-101', 'x': 591, 'y': 218, 'axis': 7.8, 'shape': '椭圆形环礁',
     'detail': '椭圆形环礁，弯曲不明显。长轴 7.8 km。'},
    {'id': 'GZ-1', 'x': 518, 'y': 224, 'axis': 3.4, 'shape': '狭长带状碎礁',
     'detail': '狭长带状碎礁，礁体断续相连。长轴 3.4 km。'},
    {'id': 'GZ-2', 'x': 497, 'y': 216, 'axis': 9.1, 'shape': '不规则破碎环礁',
     'detail': '不规则破碎环礁，环体多处间断。长轴 9.1 km。'},
]

# 网格走廊（实测）：竖线 x = 77.5 + k*80.75（k=0..10）；横线 y ≈ 73/153.5/233.5/313.5/394
GRID_XS = [77.5 + k * 80.75 for k in range(11)]
GRID_YS = [73, 153.5, 233.5, 313.5, 394]
# 网格映射反算经纬度（与 map.html latToY/lonToX 同参数）：赤道 y=233.5，2.677px/°；E80°@x=77.5，8.075px/°
LAT_PX_PER_DEG = (233.5 - 73) / 60.0
LON_PX_PER_DEG = (885 - 77.5) / 100.0

CITY_POOL = ['汀洲市', '环山市', '白湾市', '青港市', '雾川市', '澜川市', '雾港市', '临溟市', '青屿市',
             '望潮市', '北陵市', '石屿市', '东澜市', '云泽市', '朔方市', '南湾市', '横屿市', '赤霞市',
             '寒泉市', '碧湾市', '鹿鸣市', '枫溪市', '铁锚市', '归帆市', '双屿市', '半屏市', '青枫市',
             '汐屿市', '澜屿市', '暖沙市', '沄洲市', '栖凰市', '断云市', '照海市', '平潮市', '临澜市']
ISLAND_POOL = ['孤帆屿', '双铃屿', '石锚屿', '燕尾屿', '雾脊礁', '环沙屿', '月牙屿', '铁砧屿', '雀尾屿',
               '青螺屿', '断链礁', '白汀屿', '平顶屿', '锯齿礁', '长滩屿', '悬珠屿', '梭形屿', '龟背屿',
               '菱背礁', '渔火屿', '银沙屿', '风车屿', '哑铃礁', '梳齿屿', '环眼屿', '平沙屿', '双峰屿',
               '浅脊礁', '新月屿', '星屑礁', '汀线屿', '环洲屿', '黑角礁', '灯塔礁', '栖雁屿', '浮玉屿']


# ---------------- PNG 解码（stdlib） ----------------
def decode_png(path):
    buf = path.read_bytes()
    off = 8
    width = height = 0
    color_type = 0
    idat = b''
    while off < len(buf):
        ln = struct.unpack('>I', buf[off:off + 4])[0]
        typ = buf[off + 4:off + 8]
        data = buf[off + 8:off + 8 + ln]
        if typ == b'IHDR':
            width = struct.unpack('>I', data[0:4])[0]
            height = struct.unpack('>I', data[4:8])[0]
            color_type = data[9]
        elif typ == b'IDAT':
            idat += data
        elif typ == b'IEND':
            break
        off += 12 + ln
    if width != W or height != H:
        raise SystemExit(f'底图尺寸异常：{width}x{height}（期望 {W}x{H}）')
    channels = 4 if color_type == 6 else 3
    raw = zlib.decompress(idat)
    stride = width * channels
    px = bytearray(width * height * channels)
    prev = bytearray(stride)
    p = 0
    for y in range(height):
        f = raw[p]
        p += 1
        line = bytearray(raw[p:p + stride])
        p += stride
        for x in range(stride):
            a = line[x - channels] if x >= channels else 0
            b = prev[x]
            c = prev[x - channels] if x >= channels else 0
            if f == 1:
                line[x] = (line[x] + a) & 255
            elif f == 2:
                line[x] = (line[x] + b) & 255
            elif f == 3:
                line[x] = (line[x] + ((a + b) >> 1)) & 255
            elif f == 4:
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                line[x] = (line[x] + pr) & 255
        px[y * stride:(y + 1) * stride] = line
        prev = line
    return channels, px


CH, PX = decode_png(PNG_PATH)


def rgb(x, y):
    i = (y * W + x) * CH
    return PX[i], PX[i + 1], PX[i + 2]


def near(v, lst, tol):
    return any(abs(v - g) <= tol for g in lst)


# ---------------- 1. 颜色分离 ----------------
white = bytearray(W * H)   # 白色（陆地候选 + 经纬网白芯）
dark = bytearray(W * H)    # 深色（海岸描边 + 黑虚线 + 网格暗边）
gray = bytearray(W * H)    # 低饱和灰（灰虚线候选；经纬网灰段/海岸 AA 由后续条件排除）
red = bytearray(W * H)     # 红色赤道线
for i in range(W * H):
    r, g, b = PX[i * CH], PX[i * CH + 1], PX[i * CH + 2]
    if r >= WHITE_T and g >= WHITE_T and b >= WHITE_T:
        white[i] = 1
    elif max(r, g, b) < DARK_T:
        dark[i] = 1
    elif r > g + 30 and r > b + 20 and r > 120:
        red[i] = 1
    elif max(r, g, b) - min(r, g, b) < 35 and max(r, g, b) < WHITE_T:
        gray[i] = 1

# ---------------- 2. 剔除经纬网白芯（双向行程过滤） ----------------
hrun = [0] * (W * H)
vrun = [0] * (W * H)
for y in range(H):
    x = 0
    while x < W:
        if not white[y * W + x]:
            x += 1
            continue
        e = x
        while e < W and white[y * W + e]:
            e += 1
        for k in range(x, e):
            hrun[y * W + k] = e - x
        x = e
for x in range(W):
    y = 0
    while y < H:
        if not white[y * W + x]:
            y += 1
            continue
        e = y
        while e < H and white[e * W + x]:
            e += 1
        for k in range(y, e):
            vrun[k * W + x] = e - y
        y = e

land = bytearray(W * H)    # 真正陆地像素（剔除网格白芯；红线/黑虚线本就非白）
for i in range(W * H):
    if white[i] and hrun[i] >= MIN_RUN and vrun[i] >= MIN_RUN:
        land[i] = 1

# ---------------- 3. 距海距离（BFS）→ 陆内虚线识别 ----------------
INF = 1 << 20
blue = bytearray(W * H)
dist_sea = [INF] * (W * H)
q = deque()
for i in range(W * H):
    r, g, b = PX[i * CH], PX[i * CH + 1], PX[i * CH + 2]
    is_blue = (not white[i]) and (not dark[i]) and (not red[i]) and (not gray[i])
    if is_blue:
        blue[i] = 1
        dist_sea[i] = 0
        q.append(i)
while q:
    i = q.popleft()
    d = dist_sea[i] + 1
    x, y = i % W, i // W
    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
        if 0 <= nx < W and 0 <= ny < H:
            j = ny * W + nx
            if dist_sea[j] > d:
                dist_sea[j] = d
                q.append(j)

dash = bytearray(W * H)    # 陆内虚线（深色+灰虚线；排除海岸描边与网格走廊）
n_grid_dark = 0
for i in range(W * H):
    if not (dark[i] or gray[i]) or dist_sea[i] <= DASH_SEA_DIST:
        continue
    x, y = i % W, i // W
    if near(x, GRID_XS, 5) or near(y, GRID_YS, 5):
        n_grid_dark += 1
        continue
    dash[i] = 1

# 膨胀闭运算：把虚线连成封闭边界
barrier = bytearray(W * H)
for i in range(W * H):
    if dash[i]:
        x, y = i % W, i // W
        for dy in range(-DASH_DILATE, DASH_DILATE + 1):
            for dx in range(-DASH_DILATE, DASH_DILATE + 1):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H:
                    barrier[ny * W + nx] = 1

# ---------------- 4. 市区提取：从图幅边界 flood fill，未淹到的陆地白块 = 市区 ----------------
outside = bytearray(W * H)
q = deque()
for x in range(W):
    for y in (0, H - 1):
        i = y * W + x
        if not barrier[i] and not outside[i]:
            outside[i] = 1
            q.append(i)
for y in range(H):
    for x in (0, W - 1):
        i = y * W + x
        if not barrier[i] and not outside[i]:
            outside[i] = 1
            q.append(i)
while q:
    i = q.popleft()
    x, y = i % W, i // W
    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
        if 0 <= nx < W and 0 <= ny < H:
            j = ny * W + nx
            if not barrier[j] and not outside[j]:
                outside[j] = 1
                q.append(j)

# 白色连通域（陆地掩码上 BFS）→ 大陆 / 岛屿
seen = bytearray(W * H)
continents = []            # [(set_of_idx, cx, cy, bbox, area)]
island_cells = []
for sy in range(H):
    for sx in range(W):
        i = sy * W + sx
        if land[i] and not seen[i]:
            comp = []
            dq = deque([i])
            seen[i] = 1
            while dq:
                j = dq.popleft()
                comp.append(j)
                x, y = j % W, j // W
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < W and 0 <= ny < H:
                        k = ny * W + nx
                        if land[k] and not seen[k]:
                            seen[k] = 1
                            dq.append(k)
            area = len(comp)
            xs = [j % W for j in comp]
            ys = [j // W for j in comp]
            bbox = (min(xs), min(ys), max(xs) - min(xs) + 1, max(ys) - min(ys) + 1)
            cx = sum(xs) / area
            cy = sum(ys) / area
            if area >= CONTINENT_AREA:
                continents.append((set(comp), cx, cy, bbox, area))
            elif area >= MIN_ISLAND_AREA:
                island_cells.append({'px': comp, 'cx': cx, 'cy': cy, 'bbox': bbox, 'area': area})

# 排除核心锚点附近的岛体（归锚点档案），其余聚合为群岛/岛屿
def near_answer(cx, cy):
    return any(math.hypot(cx - a['x'], cy - a['y']) < ANSWER_EXCLUDE for a in ANSWERS)

# 被网格线切割的大陆沿岸碎片：与大陆之间不隔实际海水（蓝色像素为障碍）且间隔 ≤8px
# → 并入大陆，不作岛屿；隔海相望的真小岛（间隔中存在蓝色像素）保留为岛屿
cont_pixels = bytearray(W * H)
for comp, _, _, _, _ in continents:
    for j in comp:
        cont_pixels[j] = 1
dist_cont = [INF] * (W * H)
q = deque()
for i in range(W * H):
    if cont_pixels[i]:
        dist_cont[i] = 0
        q.append(i)
while q:
    i = q.popleft()
    d = dist_cont[i] + 1
    if d > 10:
        continue
    x, y = i % W, i // W
    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
        if 0 <= nx < W and 0 <= ny < H:
            j = ny * W + nx
            if blue[j]:
                continue    # 隔海水：不跨越
            if dist_cont[j] > d:
                dist_cont[j] = d
                q.append(j)
n_merged_frag = 0
island_cells = [c for c in island_cells if not near_answer(c['cx'], c['cy'])]
kept = []
for c in island_cells:
    if any(dist_cont[p] <= 8 for p in c['px']):
        n_merged_frag += 1
        continue
    kept.append(c)
island_cells = kept
print(f'网格切割大陆碎片并入（不作岛屿）: {n_merged_frag} 块')

parent = list(range(len(island_cells)))
def find(a):
    while parent[a] != a:
        parent[a] = parent[parent[a]]
        a = parent[a]
    return a
def union(a, b):
    ra, rb = find(a), find(b)
    if ra != rb:
        parent[ra] = rb
for i in range(len(island_cells)):
    for j in range(i + 1, len(island_cells)):
        ci, cj = island_cells[i], island_cells[j]
        if math.hypot(ci['cx'] - cj['cx'], ci['cy'] - cj['cy']) <= CLUSTER_DIST:
            union(i, j)
groups = defaultdict(list)
for i in range(len(island_cells)):
    groups[find(i)].append(island_cells[i])

def fmt_ll(x, y):
    lat = (233.5 - y) / LAT_PX_PER_DEG
    lon = 80 + (x - 77.5) / LON_PX_PER_DEG
    ns = 'N' if lat >= 0 else 'S'
    ew = 'E' if lon >= 0 else 'W'
    return f'{ns}{abs(lat):02.0f}°{round(abs(lat) % 1 * 60):02d}′ / {ew}{abs(lon):03.0f}°{round(abs(lon) % 1 * 60):02d}′'

def hull(points):
    pts = sorted(set(points))
    if len(pts) <= 2:
        return [list(p) for p in pts]
    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lower = []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    upper = []
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return [list(p) for p in lower[:-1] + upper[:-1]]

def dp_simplify(pts, eps):
    if len(pts) < 3:
        return pts
    def simplify(seg):
        if len(seg) < 3:
            return seg
        (x0, y0), (x1, y1) = seg[0], seg[-1]
        dmax, idx = -1.0, -1
        for k in range(1, len(seg) - 1):
            px_, py_ = seg[k]
            dx, dy = x1 - x0, y1 - y0
            L2 = dx * dx + dy * dy
            d = abs(dy * (px_ - x0) - dx * (py_ - y0)) / math.sqrt(L2) if L2 else math.hypot(px_ - x0, py_ - y0)
            if d > dmax:
                dmax, idx = d, k
        if dmax > eps:
            left = simplify(seg[:idx + 1])
            right = simplify(seg[idx:])
            return left[:-1] + right
        return [seg[0], seg[-1]]
    # 闭环：以 x 极值两点切分成两段分别简化
    i0 = min(range(len(pts)), key=lambda k: (pts[k][0], pts[k][1]))
    i1 = max(range(len(pts)), key=lambda k: (pts[k][0], pts[k][1]))
    a, b = min(i0, i1), max(i0, i1)
    seg1 = pts[a:b + 1]
    seg2 = pts[b:] + pts[:a + 1]
    out = simplify(seg1)[:-1] + simplify(seg2)[:-1]
    return out if len(out) >= 3 else pts

def trace_outer(cell_set):
    """边缘链追踪：单元像素集合 → 外轮廓角点序列（取最长环）。"""
    edge_map = defaultdict(list)   # start -> [(end, dirdx, dirdy)]
    DIRS = [(1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1)]
    for (x, y) in cell_set:
        if (x, y - 1) not in cell_set:
            edge_map[(x, y)].append(((x + 1, y), 1, 0))
        if (x + 1, y) not in cell_set:
            edge_map[(x + 1, y)].append(((x + 1, y + 1), 0, 1))
        if (x, y + 1) not in cell_set:
            edge_map[(x + 1, y + 1)].append(((x, y + 1), -1, 0))
        if (x - 1, y) not in cell_set:
            edge_map[(x, y + 1)].append(((x, y), 0, -1))
    best = []
    starts = [k for k, v in edge_map.items() if v]
    for s in starts:
        if s not in edge_map or not edge_map[s]:
            continue
        loop = [s]
        cur = s
        prev_dir = None
        while True:
            outs = edge_map.get(cur)
            if not outs:
                break
            if prev_dir is None or len(outs) == 1:
                e = outs[0]
            else:
                # 优先左转（保持外轮廓同侧）
                order = [1, 0, 7, 2, 6, 3, 5, 4]
                e = min(outs, key=lambda t: order[(DIRS.index((t[1], t[2])) - prev_dir) % 8])
            outs.remove(e)
            if not outs:
                del edge_map[cur]
            dxn, dyn = e[1], e[2]
            prev_dir = DIRS.index((dxn, dyn))
            cur = e[0]
            if cur == s:
                break
            loop.append(cur)
        if len(loop) > len(best):
            best = loop
    return best

# ---------------- 市区：未淹到的陆地白块 ----------------
city_seen = bytearray(W * H)
districts = []
for sy in range(H):
    for sx in range(W):
        i = sy * W + sx
        if land[i] and not outside[i] and not city_seen[i]:
            comp = []
            dq = deque([i])
            city_seen[i] = 1
            while dq:
                j = dq.popleft()
                comp.append(j)
                x, y = j % W, j // W
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < W and 0 <= ny < H:
                        k = ny * W + nx
                        if land[k] and not outside[k] and not city_seen[k]:
                            city_seen[k] = 1
                            dq.append(k)
            area = len(comp)
            if area < MIN_CITY_AREA:
                continue
            cell = {(j % W, j // W) for j in comp}
            xs = [p[0] for p in cell]
            ys = [p[1] for p in cell]
            bbox = [min(xs), min(ys), max(xs) - min(xs) + 1, max(ys) - min(ys) + 1]
            cx = sum(xs) / area
            cy = sum(ys) / area
            loop = trace_outer(cell)
            poly = dp_simplify([[p[0], p[1]] for p in loop], DP_EPSILON)
            districts.append({'center': [round(cx, 1), round(cy, 1)], 'bbox': bbox,
                              'area': area, 'polygon': poly})

# 命名：南安固定给 HOME_CITY(395,165) 所在市区；其余按质心排序取架空名池
HOME_CITY = (395, 165)
home_idx = None
for k, d in enumerate(districts):
    x0, y0, w0, h0 = d['bbox']
    if x0 <= HOME_CITY[0] < x0 + w0 and y0 <= HOME_CITY[1] < y0 + h0:
        if home_idx is None or d['area'] > districts[home_idx]['area']:
            home_idx = k
if home_idx is None:
    home_idx = min(range(len(districts)),
                   key=lambda k: math.hypot(districts[k]['center'][0] - HOME_CITY[0],
                                            districts[k]['center'][1] - HOME_CITY[1]))
    print('警告：HOME_CITY 未落在任何市区 bbox 内，取最近市区为南安')

order = sorted(range(len(districts)),
               key=lambda k: (districts[k]['center'][1], districts[k]['center'][0]))
name_of = {}
pool_i = 0
for k in order:
    if k == home_idx:
        name_of[k] = '南安市'
    else:
        name_of[k] = CITY_POOL[pool_i % len(CITY_POOL)]
        pool_i += 1

regions = []
for k, d in enumerate(districts):
    regions.append({
        'id': 'CT-%02d' % (k + 1) if k != home_idx else 'CT-00',
        'name': name_of[k],
        'center': d['center'],
        'polygon': d['polygon'],
        'area': d['area'],
        'bbox': d['bbox'],
    })

# ---------------- 岛屿/群岛输出 ----------------
islands = []
groups_sorted = sorted(groups.values(),
                       key=lambda g: (sum(c['cx'] for c in g) / len(g), sum(c['cy'] for c in g) / len(g)))
name_i = 0
for g in groups_sorted:
    all_px = [p for c in g for p in c['px']]
    xs = [p % W for p in all_px]
    ys = [p // W for p in all_px]
    bbox = [min(xs), min(ys), max(xs) - min(xs) + 1, max(ys) - min(ys) + 1]
    area = len(all_px)
    cx = sum(xs) / area
    cy = sum(ys) / area
    is_cluster = len(g) > 1
    ll = fmt_ll(cx, cy)
    bw, bh = bbox[2], bbox[3]
    ratio = max(bw, bh) / max(1.0, min(bw, bh))
    if is_cluster:
        desc = f'位于 {ll} 附近海域的岛礁群，由 {len(g)} 座小岛组成'
        t = 'cluster'
        layout = '链状延伸' if ratio > 2.5 else ('带状铺展' if ratio > 1.8 else '簇状聚集')
        size = '微型礁群' if area < 150 else ('小型岛礁群' if area < 800 else ('中型岛礁群' if area < 3000 else '大型岛礁群'))
        detail = f'位于 {ll} 附近海域，{len(g)} 座小岛{layout}，其间为浅水礁道，属{size}。'
    else:
        shape = '狭长形小岛' if ratio > 2.2 else ('浑圆形小岛' if ratio < 1.5 else '椭圆形小岛')
        desc = f'位于 {ll} 附近海域的{shape}'
        t = 'island'
        if ratio > 2.2:
            body = '岛体狭长，走向明显'
        elif ratio < 1.5:
            body = '岛体近浑圆，轮廓紧凑'
        else:
            body = '岛体呈椭圆形，边缘平缓'
        detail = f'位于 {ll} 附近海域，{body}，周边海域开阔。'
    poly = hull([(p % W, p // W) for p in all_px])
    islands.append({
        'id': 'IS-%03d' % (name_i + 1),
        'name': ISLAND_POOL[name_i % len(ISLAND_POOL)],
        'type': t,
        'count': len(g),
        'center': [round(cx, 1), round(cy, 1)],
        'bbox': bbox,
        'area': area,
        'polygon': poly,
        'description': desc,
        'detail': detail,
    })
    name_i += 1

# ---------------- 输出 JSON ----------------
today = str(date.today())
regions_doc = {
    'meta': {
        'source': 'assets/map/world_map.png',
        'size': [W, H],
        'extractedAt': today,
        'pipeline': 'tools/build_map_regions.py：颜色分离 → 剔除经纬网/赤道线 → 陆内黑虚线膨胀闭运算 → 边界 flood fill 提取市区 → 外轮廓追踪 + DP 简化',
        'note': '南安固定为 HOME_CITY(395,165) 所在市区；架空名池确定性分配',
    },
    'regions': regions,
}
islands_doc = {
    'meta': {
        'source': 'assets/map/world_map.png',
        'size': [W, H],
        'extractedAt': today,
        'pipeline': 'tools/build_map_regions.py：剔除经纬网后白色连通域 → 大陆分离小岛 → 质心距<=30px 聚合群岛 → 凸包多边形',
        'note': '5 个核心锚点（DR-107/113/101、干扰 1/2）附近岛体归锚点档案，不入本表',
        'answers': [{'id': a['id'], 'x': a['x'], 'y': a['y']} for a in ANSWERS],
    },
    'islands': islands,
}
REGIONS_PATH.write_text(json.dumps(regions_doc, ensure_ascii=False, indent=2), encoding='utf-8')
ISLANDS_PATH.write_text(json.dumps(islands_doc, ensure_ascii=False, indent=2), encoding='utf-8')

# ---------------- 内嵌 map.html（file:// 不可 fetch） ----------------
def compact_regions():
    return [{'n': r['name'], 'p': r['polygon'], 'c': r['center'], 'b': r['bbox']} for r in regions]

isl_compact = []
for s in islands:
    isl_compact.append({'n': s['name'], 't': s['type'], 'k': s['count'], 'p': s['polygon'],
                        'c': s['center'], 'b': s['bbox'], 'd': s['description'], 'D': s['detail']})

answers_js = [{'id': a['id'], 'x': a['x'], 'y': a['y'], 'r': 7, 'axis': a['axis'], 'shape': a['shape'],
               'detail': a['detail']}
              for a in ANSWERS]
block = (
    '/*__MAPDATA_START__*/\n'
    '/* 离线区域数据：由 tools/build_map_regions.py 生成（regions.json/islands.json 为完整版，此处为紧凑内嵌） */\n'
    'var ANSWER_ISLANDS = ' + json.dumps(answers_js, ensure_ascii=False, separators=(',', ':')) + ';\n'
    'var CITY_REGIONS = ' + json.dumps(compact_regions(), ensure_ascii=False, separators=(',', ':')) + ';\n'
    'var ISLAND_REGIONS = ' + json.dumps(isl_compact, ensure_ascii=False, separators=(',', ':')) + ';\n'
    '/* end of mapdata */'
)
html = MAP_PATH.read_text(encoding='utf-8')
START = '/*__MAPDATA_START__*/'
END = '/* end of mapdata */'
si = html.index(START)
ei = html.index(END) + len(END)
MAP_PATH.write_text(html[:si] + block + html[ei:], encoding='utf-8')

# ---------------- 诊断输出 ----------------
print(f'大陆连通域: {len(continents)}；陆地像素 {sum(land)}；网格暗边剔除 {n_grid_dark}px')
print(f'市区（虚线围合封闭块）: {len(regions)} 个')
for r in regions[:8]:
    print(f"  {r['id']} {r['name']} center={r['center']} bbox={r['bbox']} area={r['area']} poly_pts={len(r['polygon'])}")
print(f'岛屿/群岛: {len(islands)} 个（含聚合）')
for s in islands[:8]:
    print(f"  {s['id']} {s['name']} [{s['type']}] center={s['center']} area={s['area']} desc={s['description']}")
print(f'已输出 {REGIONS_PATH.name} / {ISLANDS_PATH.name} 并内嵌 {MAP_PATH.name}')
