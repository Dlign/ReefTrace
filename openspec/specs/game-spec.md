# game-spec.md — 第三幕核心规范归纳（摘要）

> 本文件是对根目录 `spec.md`（唯一事实源）的归纳摘要，供 OpenSpec 索引用；细节与冲突以根目录 `spec.md` 为准。

## 项目定位

- 纯 HTML/CSS/JS 网页解谜游戏（第三幕），无框架；窗口 = 桌面壳 `index.html` + iframe，页面跳转 = html 文件跳转。
- 状态用 localStorage；主线键（§6）名称语义冻结，UI 状态键（如 `cchat_moments`、`desktop_icon_pos`、`cchat_mail_inbox`）自由演进。
- 架构分层：桌面壳（窗口管理/CChat 托盘与弹窗）→ 应用 iframe（browser/cchat/notepad/yyremote/friendpc/kali/map）→ 假互联网 web 页；2026-12-13 起引入 Node.js + Express + MySQL 后端（`backend/`），仅服务 `GET /api/atolls`（环礁档案，含图片路径与参数）。

## 模块清单（摘要）

| 模块 | 文件 | 类型 |
|---|---|---|
| 桌面壳 | index.html | 状态交互（窗口管理、托盘、cchatIncoming 投递） |
| 游戏内浏览器 | browser/browser.html | 状态交互（附表1/附表2 数据表驱动路由 + 白名单 postMessage 中继） |
| CChat 通讯 | software/cchat.html | 状态交互（三态、消息节点 N1/N2/N3、朋友圈、邮箱） |
| 记事本 | software/notepad.html | 状态交互（多标签、桌面 txt 联动） |
| YY远程 / 朋友电脑 / Kali 终端 | software/yyremote.html / friendpc.html / kali_terminal.html | 演出+交互（dirsearch 扫描 15~20s 不可跳过，iruri@kali 提示符） |
| 卫星地图 | software/map.html | 状态交互（SVG 视觉，MAP_SOLVE_MIN_ZOOM=8，判定圆=新月岛 6.2km×1.2） |
| 假互联网 | web/*.html | 纯展示（rfmap 全家桶、CAT 论坛、结果页、幽灵页四件套） |
| 数据后台 | web/rfmap_admin.html | 状态交互（雷达地图+图片墙，双轨 fetch/mockData，DR-107 NULL 坐标 500 报错） |
| 后端 | backend/server.js + schema.sql | Express + MySQL2 连接池，dotenv/cors，动态 WHERE |

## 关键交互链（摘要）

1. **N1 触发**：rfmap 登录失败 / 注册关闭 → TRIGGER_CCHAT（站点→browser 白名单中继→桌面壳）→ cchatIncoming 逐条投递。
2. **扫描链**：N2 终端指引 → `dirsearch -u rfmap.org` → scanDone → N3a → 剪刀截图 → N3b → /u/sign。
3. **/u/sign 四层判定树**：格式 → 查重拦截 → 123456 触发 idx_password JSON 泄露（uSignLeakFound）→ 服务已关闭。
4. **后台链**：test/123456 登录 → adminLoggedIn → 图片墙（四维筛选剩 DR-107/113/101）→ DR-107 复制坐标 500 报错 → 关闭后 7 秒邮件通知（ADMIN_COORD_ERROR）→ CChat 邮箱收件箱。
5. **邮箱回信链**：向 oceansee@amail.com 发信（oceanMailSent）→ 两封回信间隔 3 秒 → 纬度 N12°47′ 线索。
6. **地图判定**：搜索带 → 5 座 SVG 岛屿 → 新月岛判定 → mapSolved → 收幕（未实现）。

## localStorage 主线键（摘要）

rfmapLoginFailed / cchatFriendTriggered / cchatKaliTriggered / cchatScanMsgTriggered / scanDone / scanResultSent / uSignLeakFound / adminLoggedIn / adminCoordErrorTriggered / cchatMailNotified / oceanMailSent / mapSolved；UI 状态键：desktop_files / notepad_files / cchat_history / cchat_unread_map / cchat_pending / desktop_icon_pos / remoteActive / cchat_moments / cchat_mail_inbox 等。

## 待确认清单

见根目录 `spec.md` §8（#1~#20，均已落定或注记）。
