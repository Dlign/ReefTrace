# 02-add-backend-and-map — 任务清单（全部完成）

## 后端（backend/）

- [x] 搭建 Node.js + MySQL 后端，实现 /api/atolls 接口（express + mysql2 + cors + dotenv，动态 WHERE，DECIMAL 归一化）
- [x] schema.sql：建库 reeftrace_db、atolls 表、30 条种子数据（3 目标 + 27 干扰）
- [x] api.md 接口规范 + proposal.md 架构提案 + .env.example（.env 入 gitignore）
- [x] backend/.gitignore（node_modules/、.env、*.log）与首次提交（752ec75）

## 数据后台（web/rfmap_admin.html）

- [x] 重构为前后端分离的雷达地图 + 图片墙（fetch /api/atolls 渲染 + mockData 双轨降级）
- [x] 四维筛选（环礁型×低纬×26℃+×多年数据）→ 恰剩 DR-107/DR-113/DR-101，地图光点联动变暗
- [x] 深海极客风 UI（暗蓝底/荧光绿终端字/SCANNING 噪点/十字准星/[ SYSTEM: READ-ONLY ]）
- [x] DR-107 详情：NULL 经纬度 + 复制坐标 500 报错框（原文逐字）+ adminCoordErrorTriggered 写入
- [x] adminLoggedIn 进入控制与刷新恢复（提交 170f5c4）

## CChat 邮箱与防呆联动（software/cchat.html + index.html）

- [x] 开发 CChat 邮箱模块并预置日常收件箱（邮箱图标+未读角标、收件箱/写邮件、cchat_mail_inbox、预置邮件文案 copy.md §9）
- [x] 实现 500 报错与延迟邮件通知的防呆联动（7 秒定时器、邮件通知弹窗、点击直达收件箱、cchat-open-mail 握手补跳）
- [x] 同步 copy.md 最新邮件文案（wabbit《回声》正文引文 / PixelStore《黎明之前》；预置邮件刷新迁移逻辑）（提交 16e9038、9eceb75）
- [x] 打通"发邮件-收回信-获取残缺坐标"的剧情闭环（oceanMailSent → 两封回信间隔 3 秒 → N12°47′ 线索；防重复触发）

## 卫星地图（software/map.html）

- [x] 卫星地图锁定判定（SVG 底图、搜索带、5 座岛屿、测距、图钉+确认、缩放门控、失败弹窗、mapSolved 写入与刷新恢复）（提交 2f8c513）
- [x] SVG 视觉大升级（深海渐变+噪点、毛玻璃面板、动态比例尺、飞线测距、极光搜索带、环礁质感与浅滩光晕、岛屿信息面板）（提交 6e9325c）
- [x] 收幕演出（三俯视图并排 → 趋势图 → 台词）——由归档变更 03-add-ending-and-deploy 交付；**2026-12-28 交付核对时补标**（收幕已按用户修订改为全屏监测数据面板，俯视图路线废弃，见 copy.md §8）
