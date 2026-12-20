# 02-add-backend-and-map — 后端架构与地图判定（已归档）

## 背景

主线推进需要：①数据后台升级为前后端分离的"图片墙+雷达地图"演出（真实感）；②CChat 扩展邮箱系统；③ weiweimap 卫星地图完成最终定位判定，打通"发邮件→收回信→残缺坐标→地图锁定"剧情闭环。

## 目标

1. **后端**：Node.js + Express + MySQL2（backend/，dotenv/cors/连接池），`GET /api/atolls` 动态 WHERE 筛选；schema.sql 建库 reeftrace_db + atolls 表 30 条种子数据（3 目标 + 27 干扰，DR-107 lat/lon 为 NULL）；接口规范见 backend/api.md。
2. **数据后台重构**：rfmap_admin.html 废弃表格 → 雷达地图 Hero + 图片墙卡片（深海极客风）；双轨制 fetchAtolls（localhost 走后端 / 公网走 mockData 兜底）；四维筛选恰剩 DR-107/113/101；DR-107 经纬度 NULL + 【复制坐标】500 报错框（spec §4.4 原文）。
3. **CChat 邮箱**：左侧导航邮箱图标（未读角标）→ 邮箱视图（收件箱/写邮件）；预置邮件 wabbit《回声》/ PixelStore《黎明之前》（copy.md §9 定稿）；cchat_mail_inbox 持久化。
4. **防呆联动**：复制坐标 500 报错关闭 → 7 秒后右下角邮件通知（PixelStore）→ 点击直达邮箱收件箱；adminCoordErrorTriggered / cchatMailNotified 双防重复；浏览器白名单中继 ADMIN_COORD_ERROR。
5. **开发者回信**：向 oceansee@amail.com 发信（oceanMailSent）→ 两封回信间隔 3 秒（原文逐字）→ 纬度 N12°47′ 线索。
6. **卫星地图**：原生 SVG 视觉（深海渐变+噪点、毛玻璃面板、动态比例尺、飞线测距、极光搜索带、5 座 SVG 环礁）；判定逻辑 MAP_SOLVE_MIN_ZOOM=8、判定圆=新月岛 6.2km×1.2、mapSolved 写入与刷新恢复。

## 非目标

- 收幕演出（三俯视图→趋势图→台词）——进行中，未归档。
- /api/atolls 之外的任何后端接口。

## 状态

**已完成并归档**（提交 752ec75 / 170f5c4 / 16e9038 / 9eceb75 / 2f8c513 / 6e9325c）。
