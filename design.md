# design.md — 第三幕（网页解谜章）技术设计文档

> 依据：spec.md（唯一事实源）、copy.md（文案源）。本文档记录桌面壳（index.html）已落地的架构设计与实现思路，并作为后续按模块开发的技术约定。第三幕主线范围、剧情与文案以 spec.md / copy.md 为准，本文档不新增设定。

---

## 1. 技术栈说明

| 项 | 选型 | 说明 |
|---|---|---|
| 语言 | 纯 HTML / CSS / JavaScript（ES5 风格语法） | 课设要求，不依赖任何框架与构建工具 |
| 部署形态 | 纯前端静态页面 | 目标托管于 GitHub Pages，浏览器打开即玩，无后端、无数据库 |
| 页面组织 | 桌面壳 + iframe 多窗口 | index.html 为唯一入口与常驻壳，各"软件"为独立 html，以 iframe 加载进窗口 |
| 状态持久化 | localStorage | 键名与语义以 spec.md §6 为准，主线键冻结 |
| 交互范式 | 页面间跳转 = html 文件跳转；页面内交互 = DOM 操作 | 对应 spec.md 三类页面：纯展示 / 状态交互 / 跳转演出 |
| 资源约定 | assets/ 目录占位符先行 | 图标、壁纸、地图贴图按路径约定引用，缺失时由 CSS 兜底渲染占位色块，后期直接替换文件 |
| 时间显示 | Intl.DateTimeFormat（timeZone: 'Asia/Shanghai'） | 任务栏实时北京时间，每秒刷新，不依赖玩家系统时区 |

---

## 2. 总体架构：桌面壳与 iframe 的关系

```
index.html（桌面壳，常驻）
├── #desktop        桌面区域：壁纸 + 桌面图标层（#icons）+ 动态窗口层
│   ├── .app-icon   桌面图标（双击打开应用）
│   └── .window     软件窗口 = 标题栏（最小化/最大化/关闭）+ iframe.win-frame + 8 个 resize 热区
├── #cchat-popup    CChat 新消息预览弹窗（右下角，spec §3.2）
├── #start-menu     开始菜单（纯 UI 摆设）
└── #taskbar        任务栏：开始按钮 + 已开窗口按钮（#task-buttons）+ 系统托盘（#tray）
                      托盘顺序：CChat 托盘小图标 → 输入法 → 音量 → Wi-Fi → 时间日期
```

分层职责：

- **桌面壳**负责窗口生命周期（创建/聚焦/最小化/最大化/还原/关闭）、任务栏与托盘、CChat 三态的弹窗与角标逻辑、远程会话按钮。壳不感知任何软件内部业务。
- **iframe 内容页**只负责自身软件的单页交互（浏览器路由、聊天、扫描、地图等）。底部任务栏始终由壳提供，friendpc.html 亦作为 iframe 内容加载（spec §7）。
- 软件注册表 `APPS` 为数据驱动配置（id、名称、src、图标路径、是否上桌面、任务栏文案），符合 spec.md §9"增量=加数据，不改逻辑"的扩展约定。

---

## 3. 模块划分

| 模块 | 文件 | 交互类型（spec §1） | 状态 |
|---|---|---|---|
| 桌面壳 | index.html | 状态交互 | ✅ 已完成（窗口管理 + 任务栏 + CChat 三态框架 + 托盘 + 开始菜单） |
| 游戏内浏览器 | browser/browser.html | 状态交互 | 占位页 |
| CChat | software/cchat.html | 状态交互 | 占位页（已含 postMessage 接收端） |
| 记事本 | software/notepad.html | 状态交互 | 占位页 |
| YY远程 | software/yyremote.html | 跳转演出 | 占位页 |
| 朋友的电脑 | software/friendpc.html | 跳转演出 | 占位页（由远程会话流程打开，不上桌面） |
| kali 扫描终端 | software/kali_terminal.html | 状态交互 | 未创建 |
| weiweimap 卫星地图 | software/map.html | 状态交互 | 判定逻辑已实现（SVG 过渡版）；渲染方案已修订为"图片底图+透明热区"，待素材到位切换（见 §10） |
| 假互联网（web/ 下 17 页） | result_* / science_* / baike_atoll / geo_southsea / cat_* / rfmap_* / reeftrace_u_sign | 纯展示为主，少数带局部交互 | 未创建 |

---

## 4. 前端状态管理（localStorage 设计）

### 4.1 主线键（spec §6，名称与语义冻结）

| 键 | 写入时机 | 写入方 |
|---|---|---|
| rfmapLoginFailed | rfmap 登录页首次提交失败 | rfmap_login.html |
| cchatFriendTriggered | N1 触发（登录失败或注册关闭，任一满足且未触发过） | 桌面壳（CChat 节点推送） |
| remoteActive | YY远程连接成功进入 friendpc | 桌面壳（startRemoteSession） |
| scanDone | 扫描输出结束（含跳过） | kali_terminal.html |
| scanResultSent | 玩家在 CChat 发送扫描结果截图 | cchat.html |
| uSignLeakFound | /u/sign 提交 123456 返回泄露文案 | reeftrace_u_sign.html |
| adminLoggedIn | test/123456 登录成功 | rfmap_login.html |
| mapSolved | 地图判定成功 | map.html |
| mapSolveTriggered | 收幕演出触发（防重复） | map.html |

### 4.2 页面内状态（不持久化）

地图选点模式 mapConfirmMode、图钉坐标 mapSelectedPoint（spec §5.2）。

### 4.3 扩展约定（spec §9 / 待确认#15）

主线键不改名、不复用、不删除；彩蛋/支线等增量键另起前缀（建议 `ex.`），不得反向依赖或改写主线键语义。

### 4.4 壳内运行时状态（内存，不落盘）

窗口表 `windows: Map<appId, {el, frame, taskBtn, app, minimized, maximized, prevRect}>`、z-index 计数器 `zTop`、活动窗口 `activeId`、CChat 未读计数、remoteActive 标志。刷新后桌面回到初始态，主线进度由 §4.1 键恢复——这与"玩家像真的用电脑"的体验一致，也避免窗口布局持久化带来的额外复杂度（spec 未要求）。

---

## 5. 窗口通信机制

同源策略下（全部页面同域部署，本地经 HTTP 服务器联调），存在三种通信通道，按优先级选用：

1. **postMessage（跨 iframe 消息，首选）**
   - 已落地：CChat 三态·态1——壳的 `cchatIncoming()` 在 CChat 窗口可见时，向 iframe `postMessage({type:'cchat-msg', text})`，占位页监听并渲染气泡。该通道不依赖 DOM 结构，消息内容后续按 copy.md §3 节点接入即可。
   - 预留：cchat ↔ kali 的终端指引、截图发送回执等跨窗口剧情消息，统一复用 `type` 字段约定。

2. **parent 直调（同源框架脚本）**
   - 已落地：壳把窗口管理能力挂载为 `window.desktopAPI`（openApp / minimizeWindow / closeWindow / cchatIncoming / startRemoteSession / endRemoteSession）。后续 yyremote.html 连接动画结束后调用 `parent.desktopAPI.startRemoteSession()` 完成跳转演出（spec §4 YY远程流程），无需页面跳转壳。

3. **同源 DOM 直读（仅壳侧焦点捕获）**
   - iframe load 后壳向其 contentDocument 注册 mousedown 监听，实现"点击 iframe 内部也抢占焦点（活动窗口置顶）"，跨源时 try/catch 静默降级。

通信原则：壳与软件页双向解耦——壳只暴露窗口级 API，不读写软件页内部状态；软件页只调用 API 或 postMessage，不反向操作任务栏。

---

## 6. 任务栏窗口管理：实现思路

### 6.1 窗口生命周期

- **创建**：`createWindow(app)` 按注册表生成 DOM（标题栏 + iframe + resize 热区），级联偏移默认位置并钳制进视口（防止窗口整体越界导致 overflow:hidden 容器被程序化滚动），随后写入窗口表并创建任务栏按钮。
- **单实例**：重复打开同一软件时聚焦已有窗口而非新建（spec 未定义，按桌面惯例实现，见 spec 待确认）。
- **最小化/恢复**：class `minimized` 控制显隐，任务栏按钮以 `minimized` 类降低不透明度；恢复 = 移除类 + 置顶。
- **最大化/还原**：记录 `prevRect`，最大化铺满桌面区（宽高 100%），标题栏双击同效；最大化状态下拖动与 resize 均禁用，按钮图标随状态切换（细线 SVG 双图标）。
- **关闭**：移除 DOM 与任务栏按钮；CChat 关闭按"挂起"处理（托盘保留、未读保留，见 spec 待确认#1 相关说明）；friendpc 关闭同时复位 remoteActive。

### 6.2 置顶与焦点

全局递增 `zTop` 计数器：任意窗口（含 iframe 内部，经同源 mousedown 捕获）被点击时 `focusWindow` 将其 z-index 提到最高并交换 `active` 类。任务栏按钮以"底边 3px 蓝色高亮条 + 半透明浅灰背景"标识活动窗口，最小化窗口为半透明无指示条，hover/激活色块间以 4px 间距隔离。

### 6.3 拖动与 resize 的 iframe 穿透问题

拖动/缩放期间鼠标可能划过 iframe，鼠标事件会被 iframe 文档截获导致拖动中断。处理：拖动或 resize 开始时将 `iframe.style.pointerEvents='none'`，结束时恢复；配合 document 级 mousemove/mouseup 监听完成拖拽。north/west 方向缩放时同步修正 left/top 并对越界钳制（最小 360×240）。

### 6.4 容器滚动守卫

窗口级联位置曾超出视口，被遮挡元素聚焦时浏览器对 `overflow:hidden` 的 #desktop 做程序化滚动，导致整个桌面内容移出视野。双重防护：级联默认位置钳制进视口；desktop 监听 scroll 事件强制复位 scrollLeft/scrollTop。

---

## 7. 桌面图标网格对齐（Snap to Grid）：实现思路

- **网格定义**：隐形网格 80×100 px，网格原点 (10,10)，与图标初始排布共用同一原点，保证"初始位置即合法网格点"。
- **吸附时机**：仅拖动结束（mouseup 且位移超过阈值）时吸附，拖动过程中保持 1:1 跟手，避免拖动中出现跳格的生硬感。吸附公式：`snap(v) = origin + Math.round((v - origin) / grid) * grid`。
- **边界钳制**：吸附后按 `Math.floor((可用宽高 - 原点 - 图标尺寸) / 网格)` 求最大合法行列，`Math.max(origin, min(snap, max))` 收敛，图标永不出屏。
- **拖动与双击的区分**：mousedown 记录起点，位移小于 4px 不视为拖动（不进入吸附流程），保证双击打开（spec §3.1 进入方式①）不受影响；拖动中图标加半透明反馈类。

---

## 8. 扩展性设计（对应 spec §9）

- 内容与逻辑分离：搜索词表、地址栏路由、CChat 好友/消息节点、论坛楼层、后台档案均按数据表组织，增量 = 加数据。
- 兜底路径通用：未命中搜索 → result_generic.html；rfmap 未知路径 → rfmap_404.html；未知域名 → "无法访问"演出。
- 主线状态冻结：§4.1 键不可变，增量键用 `ex.` 前缀。
- 收幕即拉幕：mapSolved / mapSolveTriggered 只承担第三幕收幕判定，不承担第四幕逻辑。

---

## 9. 已定决策与开放问题

- 已定：窗口可拖动/可最小化进任务栏/可关闭、活动置顶（spec 待确认#14）；MAP_SOLVE_MIN_ZOOM=8、判定圆半径=长轴6.2km像素半径×1.2（#7）；收幕为 map.html 内嵌全屏遮罩、播完停留已确认地图（#11）。
- 开放问题（影响后续模块，开发前需确认）：CChat 窗口"关闭=挂起"语义、重复打开单实例、任务栏按钮点击行为、弹窗点击后未读清零时机、N2 节点触发条件与持久化、截图交互实现细节、地图坐标体系细节、后台非候选档案数据、通用页与"无法访问"文案、搜索匹配精度等——完整清单见 spec.md §8 待确认问题清单。

---

## 10. 地图模块技术实现方案（2026-12-13 用户修订：图片底图 + 透明热区叠加）

> 本节为 map.html 渲染层的技术口径；判定逻辑（MAP_SOLVE_MIN_ZOOM=8、判定圆=新月岛 6.2km×1.2、mapSolved 写入与刷新恢复）不变。配套待确认项见 spec §8 #21。

### 10.1 底图

- **废弃**此前"代码绘制网格底图 + 几何色块/描边岛屿"的纯 CSS/Canvas/SVG 方案；现有 SVG 环礁实现仅作过渡，切换后整体移除。
- 由用户提供一张真实感地图图片（约定路径 `assets/map/world_map.jpg`）作为**全屏静态底图**（`<img>` 或容器 background，铺满 map.html 视口）。素材未到位前不自行绘制替代图，按占位符约定由 CSS 兜底渲染底色。

### 10.2 交互层（透明热区）

- 底图上方叠加一个 absolute 全覆盖的**透明交互层**。
- 5 座岛屿各对应一个透明 `<div>` 热区，用**绝对定位百分比**（`left: 30%; top: 50%;` 风格）锚定在底图对应岛屿位置，宽高建议 50px×50px。
- 点击热区 → 弹出岛屿档案弹窗（形状描述 + 长轴，如"新月形，6.2km"，文案口径见 copy.md §6 / 附表3，不含编号防剧透）；同时在该岛中心放置图钉，沿用既有判定流程（用户未改动判定）。
- 热区百分比坐标待图片素材到位后逐点标定（spec 待确认#21③）。

### 10.3 缩放（热区对齐关键）

- 缩放作用于**统一容器**：底图与热区同属一个被缩放的容器，`transform: scale(k)` 等比缩放——热区与图片岛屿像素始终对齐，无需换算坐标。
- 缩放锚点取光标位置（容器 transform-origin 按光标动态换算），`MAP_SOLVE_MIN_ZOOM=8` 门控沿用。

### 10.4 测距工具

- 点击两点 → 取两点在**图片像素坐标系**下的距离（容器未被缩放时的原始像素距离，或经 scale 换算回原始像素）。
- 实际距离 km = 像素距离 × 比例尺系数；**系数由用户后续提供**【待确认#21②】，实现前系数以常量预留（如 `KM_PER_PX`），不得凭空取值。

### 10.5 迁移注意

- 图钉/失败弹窗/成功态/刷新恢复等 DOM 演出与 localStorage 键不动，仅替换渲染层。
- 现有 SVG 版本中的装饰性无名岛、极光搜索带等演出元素是否随图片底图保留【待确认#21 附带项，默认：以图片素材自带观感为准，代码层演出元素从简】。

## 11. CAT论坛"我的"资料（2026-12-24 实装备注）

- UI 状态键 `cat_profile`（JSON：nick/gender/sign/avatar），默认 AxxxWT / — / 江上之清风，山间之明月 / 头像占位（昵称首字）；清除恢复默认。属于 §4.3 扩展键口径，不入主线冻结。
- 头像上传：`input[type=file]` 仅收 PNG/JPG/JPEG → FileReader DataURL → Image → canvas 最长边压 200px 方形 JPEG（quality 0.85）→ DataURL 落盘（约几 KB～几十 KB，防 localStorage 超限）；非 PNG/JPG / 读取失败 / 取消选择均不覆盖原头像。
- 昵称同步为展示层映射：cat_forum.html 列表行与新帖楼层渲染时取 `profile.nick`；cat_thread.html 14L 起玩家回帖在渲染时对存档中 `who:'我'` 做映射（存档数据不改写），老帖 0L~13L 与其他联系人数据零改动。
- 个人主页体系（2026-12-24 五次新增，六/八次升级）：NPC_PROFILES 内联于 cat_forum.html（51 键架空数据，帖子列表运行时 filter THREADS 保证一致；六次升级移除潜水员的氧气瓶/sparkle4382 并新增 28 个开放评论者主页，发帖数 0 走空态）；view-profile 为 cat_forum 第五视图（无导航项，经 jumpProfile 打开，vp-back 返回首页）；跨页跳转 **hash 为主、localStorage 为辅**（八次修复：browser.html iframe load 监听曾把自主跳转 page 记为无 hash 路径并触发 render 重设 src 二次重载丢 hash，叠加 file:// iframe localStorage 不稳定 → 跳回首页；现 rel 保留 loc.hash、jumpProfile 用 goProfile 封装〔setItem try/catch〕、cat_forum startup hash 优先，未匹配名单 toast 隐私提示）；静态详情页统一 jumpProfile 片段（PROFILE_WHO 名单 51 人内跳主页、名单外就地弹隐私锁提示、"我"→ME，点击判定 closest 化）；日常帖通用详情页 cat_thread_view.html 内联 DAILY 56 帖数据（?t=dN query 优先、localStorage cat_forum_view_open 兜底），回帖键 view:dN；白色天两帖为独立专页（dream 0L~22L 时间 28~20天前、17L 小八先生；drone 0L~8L 4年前、9L 20天前措辞"翻旧记录补一句"），路由 thread-511927/204911 置于通用规则前。
- 发帖/回帖/删帖闭环（2026-12-24 四次升级）：存储 cat_forum_posts（{id,title,text,cat,t,replies[]}，旧无 id 条目启动废弃）+ cat_forum_replies（{页名:[{who:'我',text,t}]}，静态详情页按 THREAD_KEY/REPLY_START 追加楼层）；NPC_REPLIES 及定时推送逻辑全删（发帖/回帖零自动回复）；首页信息流拆 #pinned-list/#feed-list，发帖按钮夹在其间，composer 内嵌分区 select；玩家帖子行 mine 标记 → 标题点开 #post-detail（0L+回帖+回帖框+删除），删除走 confirm 并同步 renderFeed/renderBoardList/renderMinePosts；时间统一 fmtWhen(t)（分钟→刚刚/分钟/小时/天/周/月/年，全阿拉伯数字）；静态详情页回帖 JS 为页内复制片段（无共享文件，保持纯静态无依赖）。
- 游戏板块彩蛋帖 cat_thread_game.html：纯静态楼层页（同 cat_thread_help.html 风格），browser.html 路由 `/thread-775123` 置于通用 thread 规则前 + PAGE_ADDR 回显。2026-12-24 二次修订：分区改系统板块、发帖时间 10年前、删原 7L、末条回复 7年前。
- 整活帖×4（cat_thread_vs/patch/teamup/pixel.html，2026-12-24 二次新增）：同一静态楼层页模板复制（POSTS 数据驱动 0L~NL，楼主带 lz 标记），browser.html 各加专用 `/thread-552187|551906|552334|552410` 路由（通用规则前）+ PAGE_ADDR；点击昵称/头像走普通账号隐私锁提示条（2s 自动消失，无用户主页）；用户 ID 全部取自 昵称.md，与珊瑚环礁老帖 ID 零交集、帖子间不重复——数据层硬编码，无共享脚本依赖。
- 首页信息流（2026-12-24 六次升级：热门20；七次修订：老帖取消置顶——置顶区仅两条系统公告，老帖 tRank/热度分（1721）自然落在热门20之外、仅"海洋"分区列表可见，避免首页剧透主线入口）：移除"最新/热度"切换与加载更多（FEED_HOT=20），置顶区=两条系统公告，热门池=玩家新帖（hotScore 90000+replies 强制置顶下方优先）+非置顶帖按 replies×100+floor(views/10) 取前 20；板块视图全量展示不截断；NPC_REPLIES 及定时推送逻辑全删（发帖/回帖零自动回复）；首页信息流拆 #pinned-list/#feed-list，发帖按钮夹在其间，composer 内嵌分区 select；玩家帖子行 mine 标记 → 标题点开 #post-detail（0L+回帖+回帖框+删除），删除走 confirm 并同步 renderFeed/renderBoardList/renderMinePosts；时间统一 fmtWhen(t)（分钟→刚刚/分钟/小时/天/周/月/年，全阿拉伯数字）；静态详情页回帖 JS 为页内复制片段（无共享文件，保持纯静态无依赖）。
