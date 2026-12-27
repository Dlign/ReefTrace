# 深蓝档案（原"我的笔记本"）— 网页解谜游戏

一个纯 HTML/CSS/JS 的架空叙事解谜游戏：玩家扮演"白昼"，通过一台笔记本电脑（桌面壳 + 多个软件窗口）抽丝剥茧，从论坛旧帖、卫星地图与后台数据的异常中，找出那座正在沉没的环礁。

- **零框架依赖**：全部交互为原生 HTML/CSS/JS；页面间跳转 = html 文件跳转，桌面壳 + iframe 承载各软件。
- **状态持久化**：`localStorage`（键名与写入时机以 `spec.md` §6 键表为准）。
- **双数据链路**：本地 Node/MySQL 后端 + 前端内置 mockData 兜底，展示层完全一致。

## 目录结构

```
Game/
├── index.html              # 入口：笔记本桌面壳（窗口管理、任务栏、CChat 托盘与右下角弹窗、全屏收幕演出）
├── software/               # 各软件页面（作为 iframe 内容加载）
│   ├── cchat.html          #   CChat 通讯（消息/朋友圈/邮箱视图）
│   ├── notepad.html        #   记事本（多标签编辑器）
│   ├── yyremote.html       #   YY 远程 → friendpc.html
│   ├── friendpc.html       #   朋友电脑桌面（kali/浏览器入口）
│   ├── kali_terminal.html  #   扫描终端演出（dirsearch）
│   └── map.html            #   weiweimap 卫星地图（测距/缩放/最终定位判定与收幕触发）
├── web/                    # 游戏内浏览器可访问的假互联网页面（70 页）
│   ├── browser.html        #   浏览器壳（地址栏路由、未命中结果页、历史记录）
│   ├── cat_forum.html 等   #   CAT 论坛（首页+12 详情页+通用详情）
│   ├── baike_*.html 等     #   百科词条（39 页）与科普/地理页
│   ├── result_*.html       #   搜索结果页
│   └── rfmap_*.html        #   rfmap.org 站点（后台/登录/幽灵页 404/robots/changelog/data）
├── backend/                # 本地后端（仅用于本地全栈演示与课设证明，不部署到公网）
│   ├── server.js           #   Express + MySQL2，GET /api/atolls
│   ├── schema.sql          #   建库 reeftrace_db + atolls 表 + 30 条种子（与前端 mockData 逐字同源）
│   ├── api.md / package.json / .env.example
│   └── .env                #   本地连接信息（已 gitignore，不入库）
├── assets/                 # 素材（记事本截图、岛屿实拍图 atolls/ 等）
├── browser/                # 浏览器页面资源
├── openspec/               # OpenSpec 规范流程（specs/ 能力规范；changes/archive/ 3 个已归档变更，全部完成）
├── scripts/ tools/         # 离线生成/同步工具（landmask、mockData 同步校验等）
├── spec.md                 # ① 设计规范（模块清单、键表、附表）
├── copy.md                 # ② 文案事实源（台词/邮件/论坛帖/看板数据逐字）
├── tasks.md                # ③ 任务清单与验收记录
├── 形态特征.md / 假百科词条内容.md / 昵称.md   # 素材级文档（内容源）
└── .trae/rules/            # 项目规则（game_project_rules.md、qa_rules.md）
```

## 启动方式

### 前端（纯静态，GitHub Pages 部署目标）

直接双击打开 `index.html`（file:// 协议即可完整游玩，localStorage 在同一浏览器 profile 下跨页面共享）。

或任意静态服务器：

```
npx serve .          # 或 python -m http.server / VS Code Live Server
```

> GitHub Pages 仅部署纯前端静态页面；`backend/` 不参与公网部署。

### 本地后端（可选；本地全栈演示与课设证明用）

1. 准备 MySQL，执行种子（会重建 `reeftrace_db.atolls` 表，30 条档案与前端 mockData 逐字一致）：

   ```
   mysql -u root -p < backend/schema.sql
   ```

2. 配置连接信息（参考 `backend/.env.example`，复制为 `backend/.env`，不会入库）。
3. 安装依赖并启动：

   ```
   cd backend
   npm install
   node server.js       # 默认 http://localhost:3000
   ```

4. 验证：`GET http://localhost:3000/api/atolls` 返回 30 条。

### mockData 降级说明

`web/rfmap_admin.html` 等页面按 `location.hostname` 双轨取数：

- `localhost / 127.0.0.1`（或本地后端可达）→ `fetch http://localhost:3000/api/atolls`；
- 其他环境（公网 Pages、file://）→ 自动降级为前端内置 `mockData`（30 条，与 `schema.sql` 种子逐字同源）。

两条链路的展示结果一致；详情页另有 `REEF_PARAMS` 静态参数表兜底 merge。

## 核心文档索引

| 文档 | 内容 |
|---|---|
| `spec.md` | 设计规范：模块清单与职责、状态键表（§6）、筛选/触发链（§4）、附表 |
| `copy.md` | 全部文案逐字事实源：论坛帖、CChat 消息、邮件、收幕台词（§8）、看板/贡献榜数据 |
| `tasks.md` | 任务清单与验收记录（按模块分节，已完成标 [x]） |
| `形态特征.md` | 30 条档案形态特征（三源同源：spec/copy/前端） |
| `假百科词条内容.md` | 百科词条内容源 |
| `openspec/` | OpenSpec 规范流程与已归档变更（specs/ 为能力规范快照） |

## 约定

- 不得新增剧情、不改线索链；缺失处标【待确认】。
- 每次只实现指定模块；交付前按 `qa_rules.md` 自测并输出报告。
- `backend/.env`、`node_modules/`、日志与临时缓存均不入库（见 `.gitignore`）。
