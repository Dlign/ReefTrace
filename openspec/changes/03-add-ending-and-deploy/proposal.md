# Proposal

## Why

主线已可跑通至地图判定成功（mapSolved），但收幕演出缺失，第三幕没有终章；地图渲染层需切换为真实图片底图并按图重建档案数据；项目即将推送 GitHub Pages，需确认公网数据兜底生效并清理测试痕迹。

## What Changes

- **地图底图重构与数据库对齐**：底图换为 assets/map/world_map.png（实测 964×465，保持比例不拉伸；默认全屏铺满视口、不露出黑色底框，最小缩放=动态 cover）；写脚本提取全图白色岛屿连通域生成 assets/map/islands.json（中心/bbox/面积/百分比坐标，仅用于热区/聚类/未收录判定，不用于推导档案数值）；5 个答案锚点（DR-107:476,209 目标 / DR-113:461,202 / DR-101:591,218 / 干扰1:518,224 / 干扰2:497,216）为独立小热区（半径约 6~8px 随缩放，禁止群岛聚类）；zoom≥8 时在 5 个核心锚点处显示局部环礁详图，测距按详图比例可量出主线长轴（6.2 / 5.1 / 7.8 / 3.4 / 9.1 km），判定圆在详图坐标系内=长轴像素×1.2；缩放分级门控（默认打开居中主角城市位置 HOME_CITY=(395,165) 并显示"你所在的位置"定位点；zoom<5 点击仅提示"请放大地图至岛礁级查看"；zoom≥5 激活热区；zoom≥8 允许最终判定）；全图岛屿可点击——相近小岛自动聚成群岛热区（答案 5 点除外），大块白色区域提示未收录档案；地图默认不显示 N12°47′ 搜索带与文字，仅玩家输入并搜索后显示；左下角增加随鼠标/触摸变化的实时坐标与 + / − 缩放按钮；backend atolls 种子数据恢复主线设定数值（copy.md §6 / spec 附表3 口径，30 条），四维筛选仍恰 DR-107/DR-113/DR-101，DR-107 唯一目标；判定反馈维持原口径——zoom<8 点【确认目标位置】仅提示"请放大地图至岛礁级别后再确认目的地。"，zoom≥8 点错弹 `[ERROR] 锁定失败，请重新确认目的地。`，zoom≥8 且 DR-107 成功写 mapSolved。
- 新增收幕演出：mapSolved 后全屏播放——三俯视图并排（2016/2017/2019）→ 趋势图 → 主角台词；写 mapSolveTriggered 防重复，刷新不重播。
- 固化公网降级：非 localhost 环境一律走前端 mockData 兜底（rfmap_admin 已实现双轨，本变更做全项目核对与验收固化，数据口径随 islands.json 对齐更新）。
- 部署准备：清理测试数据与失效占位，校验相对路径与 .env 不入库，输出 Pages 发布清单。

## Out of Scope（绝对不包含）

- 不改 copy.md 任何文案；不新增剧情、不改线索链。
- 不把后端上云、不引入框架或第三方地图库。
- 不做通用图像识别/OCR——连通域提取仅为一次性工具脚本，输出以人工核对锚点为验收。
- 不执行实际的 Git 推送 / Pages 发布动作（仅做准备）。

## Capabilities

### New Capabilities

- `map-image-base`: 图片底图导航能力（world_map.png 底图、islands.json 热区、缩放分级门控、群岛聚类与未收录提示、答案锚点与判定反馈）。
- `ending-cinematic`: 地图判定成功后的全屏收幕演出（俯视图对比、趋势图、台词、防重复与刷新恢复）。
- `offline-data-fallback`: 公网/离线环境下的前端 mockData 数据兜底行为。

### Modified Capabilities

- `offline-data-fallback`: 数据一致性要求锚定回主线设定——mockData 与后端种子均恢复 copy.md §6 / spec 附表3 的主线数值（30 条，DR-107 新月形 6.2km 等），islands.json 仅服务地图热区层，不再用于推导档案数值；四维筛选恰 3 目标不变。

## Impact

software/map.html（渲染层整体重写为图片底图+热区）、backend/schema.sql + api.md（种子数据按图重生成）、新增一次性提取脚本与 assets/map/islands.json、web/rfmap_admin.html（mockData 同步）；根目录 .gitignore 与全仓静态资源路径检查；不触碰后端架构与桌面壳。
