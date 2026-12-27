# api.md — ReefTrace 后端接口规范

> 对应 spec.md §1.1（后端架构与接口规范）、tasks.md §10。
> 世界观口径：本服务是"假互联网"内 rfmap.org 遗留服务器的演出载体，接口行为按剧情口径设计（残缺数据、报错等均为演出），不是真实生产服务。

---

## 1. GET /api/atolls — 环礁档案列表

从 MySQL 数据库 `reeftrace_db` 读取环礁档案数据并返回（含图片路径、参数等），供 `web/rfmap_admin.html` 图片墙消费。

### 1.1 请求

```
GET /api/atolls
```

Query 参数（全部可选，可组合，多条件为 AND 关系，对应后台"四维筛选"）：

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `type` | String | 否 | 环礁型筛选，精确匹配 `atolls.type`（如 `环礁`） |
| `lat_zone` | String | 否 | 纬度带筛选，精确匹配 `atolls.lat_zone`（低纬筛选传 `低纬`） |
| `temp` | Number | 否 | 水温筛选（26℃+ 筛选传 `26`），语义为 `temp >= 传入值` |
| `years` | String | 否 | 数据年限筛选：传 `multi` 表示"有多年数据"（数据覆盖年数 ≥ 5，即 `years >= 5`）；传数字则按覆盖年数精确匹配 |

示例：

```
GET /api/atolls
GET /api/atolls?type=环礁&lat_zone=低纬&temp=26&years=multi
```

### 1.2 响应

状态码 `200`，JSON：

```json
{
  "status": "success",
  "code": 200,
  "count": 30,
  "data": [
    {
      "dr_code": "DR-107",
      "name": "月牙礁",
      "type": "环礁",
      "lat_zone": "低纬",
      "temp": 27.9,
      "years": 8,
      "length": 6.2,
      "description": "新月形弯曲的礁环，长轴约 6.2 km、短轴约 3.8 km。潟湖不完全空，湖心有几道连接的沙洲带（西带较长、东带断续），月牙里搭着桥，一眼能认；俯视图和卫星图上都是同一个特征，两边对得上；东南方向有一个明显口门，礁盘外缘浅水带窄，东南口门一年比一年宽，湖心沙洲连接带逐年变细，识别度极高。",
      "image_path": "/assets/atolls/DR-107.jpg",
      "image_url": "DR-107月牙礁.png",
      "lat": null,
      "lon": null,
      "is_target": 1,
      "short_axis": 3.8,
      "mouth": "×1（东南）",
      "lagoon_depth": "18m",
      "volunteer_id": "白色的天"
    }
  ]
}
```

### 1.3 字段说明

| 字段 | 类型 | 说明 |
|---|---|---|
| `dr_code` | String | DR 编号（deepreefmap 时期老编号系统） |
| `name` | String | 档案名称（如"月牙礁"） |
| `type` | String | 环礁型：环礁 / 堡礁 / 岸礁 / 台礁 |
| `lat_zone` | String | 纬度带：低纬 / 中纬 / 高纬 |
| `temp` | Number | 年均表层水温（℃），保留 1 位小数 |
| `years` | Number | 数据覆盖年数（有多年数据 = ≥5） |
| `length` | Number | 长轴长度（km），保留 1 位小数 |
| `description` | String | 形态特征（**内容源=形态特征.md**，2026-12-27 起 30 条统一为"轮廓—礁环/潟湖—沙洲/口门—局部特征—识别要点"结构化描述；schema.sql 种子与 rfmap_admin.html mockData 逐字同源，改文案只改 形态特征.md 后三处同步） |
| `image_path` | String | 档案俯视图图片路径（占位路径，lore 字段，前端不再消费） |
| `image_url` | String / null | **2026-12-27 新增可空列**：环礁实拍图文件名（相对 `assets/atolls/`，如 `DR-001青螺礁.png`，按目录实际文件回填）。无图档案为 **NULL**（DR-015/020/022~024/101 共 6 条；DR-107 图 2026-12-27 由用户补入，24 张有图），数据缺失演出，不编造路径。前端双链路解析：本地 `http://localhost:3000/assets/atolls/<encodeURIComponent(file)>`（server.js 已将项目根 `assets/` 静态托管为 `/assets`）；公网/file:// 相对项目根 `../assets/atolls/<file>`；NULL 或加载失败均渲染"图片数据丢失"占位，不发请求、不破图 |
| `lat` / `lon` | Number / null | 经纬度数值。**DR-107 在数据库中即为 NULL**（清库清掉一半的演出口径，spec §4.4）；部分档案也可能残缺 |
| `is_target` | 0 / 1 | 是否剧情目标档案（DR-107 / DR-113 / DR-101 为 1） |
| `short_axis` | Number / null | 短轴长度（km）。**2026-12-23 新增列**；旧库未重导时由前端 REEF_PARAMS 兜底 |
| `mouth` | String / null | 口门：环礁为 `×N（方位）`，非环礁（堡礁/岸礁/台礁）为 `—`。**2026-12-23 新增列** |
| `lagoon_depth` | String / null | 潟湖深：环礁/堡礁为 `Xm`，台礁/岸礁（无潟湖构造）为 `—`。**2026-12-23 新增列** |
| `volunteer_id` | String / null | 志愿者ID（架空网名/笔名风格，如 潮间带小周 / 观测员-海盐 / 水下相机阿岚；允许同一志愿者负责 2~4 座岛屿，ID 在档案中自然重复）；DR-107 固定为"白色的天"（copy.md §6 自然暗线，该 ID 仅此一条、不进志愿者贡献榜）。**2026-12-23 新增列；2026-12-27 志愿者 ID 多样化修订** |

### 1.4 数据口径

- 全表 30 条：3 条目标档案（DR-107 / DR-113 / DR-101）+ 27 条干扰档案。
- 排序口径（2026-12-23）：接口不保证排序，**前端统一按 DR 编号数字升序渲染**（DR-001…DR-027、DR-101…DR-113）；卡片墙默认与四维筛选结果一致。
- 双链路一致性（2026-12-23）：`short_axis` / `mouth` / `lagoon_depth` / `volunteer_id` 为新增列，种子见 schema.sql UPDATE 块；`web/rfmap_admin.html` 内联 `REEF_PARAMS` 逐字同源——公网 mockData 与 localhost API 展示结果一致；旧库未重导时 API 行缺列由前端兜底 merge。
- image_url 双链路一致性（2026-12-27）：`image_url` 为新增可空列，种子见 schema.sql INSERT 块（按 assets/atolls/ 目录实际 24 张文件回填，无图 6 条为 NULL；DR-107 图后补）；`web/rfmap_admin.html` 内联 mockData 的 `image_url` 与种子逐字一致；旧库未重导时 API 行 `image_url` 缺失 → 前端按 NULL 处理（渲染占位），无图岛不硬编码图片路径。**表结构变化，需重新执行 schema.sql 重导**（或 `ALTER TABLE atolls ADD COLUMN image_url VARCHAR(128) NULL AFTER image_path;` + 按种子 UPDATE 回填）。
- 四维筛选（type=环礁 AND lat_zone=低纬 AND temp>=26 AND years>=5）恰好剩 **DR-107 / DR-113 / DR-101** 三条（spec §4.4）。
- 剧情映射（spec 附表3）：DR-107→地图C（✅目标，旧称月牙礁）、DR-113→地图A（❌）、DR-101→地图B（❌）。
- 兜底：无条件查询返回全表；筛选无命中时 `data` 为空数组、`count` 为 0，均为 200（不视为错误）。

## 2. 错误响应约定

| 状态码 | 场景 | 响应体 |
|---|---|---|
| 200 | 正常（含空结果） | 见 1.2 |
| 500 | 数据库连接/查询失败 | `{ "status": "error", "code": 500, "msg": "Internal Server Error" }` |

演出注记：DR-107 详情页【复制坐标】的 500 报错框（spec §4.4 原文）由**前端页面按剧本弹出**，不走本接口的错误通道——该报错是页面演出，不请求后端。
