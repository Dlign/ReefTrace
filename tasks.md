# tasks.md — 第三幕主线开发任务看板

> 依据：spec.md（事实源与验收标准）、copy.md（文案源）、design.md（技术约定）。
> 用法：完成一项勾一项 `[x]`；每个模块完成后按对应"验收"条目自测再勾总项。
> 2026-12-08 同步：勾选标记与实际实现进度对齐；新增 §10 后端架构与邮箱系统（本次仅更新文档规范，未写代码）。

---

## 0. 桌面壳（index.html）

- [x] 桌面渲染：壁纸占位、5 个桌面图标、任务栏常驻
- [x] 窗口管理：iframe 加载、拖动、最小化进任务栏、关闭、活动窗口置顶（spec 待确认#14 已定结论）
- [x] 最大化/向下还原、四边四角 resize、标题栏双击最大化
- [x] 桌面图标拖动 + 隐形网格吸附（80×100，边界钳制）
- [x] 开始菜单（Windows 徽标、Administrator、文件/设置/电源、关机/注销；点外部关闭，纯摆设）
- [x] 系统托盘：CChat 托盘小图标、输入法中/英切换、音量/Wi-Fi 高亮反馈、实时北京时间
- [x] CChat 三态框架：态1 消息进窗口（postMessage）、态2 右下角预览弹窗 + 托盘未读角标、弹窗 × 保留未读、点弹窗/托盘进入对话
- [x] 远程会话框架：desktopAPI.startRemoteSession / endRemoteSession、任务栏「远程会话：朋友的电脑」按钮
- [x] 修复：桌面容器滚动守卫 + 级联位置钳制；任务栏 Win10/11 比例与状态样式
- [x] 记事本窗口置顶图钉（仅 notepad 渲染；激活锁定全局最高 z-index；空心→实心切换；spec §7 已同步）

## 1. 游戏内浏览器（browser/browser.html）✅ 已完成

- [x] 起始页：搜索框 + 天气/新闻/日历静态卡片组件，无书签（spec §2.2 已同步更新；卡片为静态展示）
- [x] 地址栏路由表：rfmap.org 全路径族、cat-bbs.com、未知域名"无法访问"演出、未知路径 → rfmap_404（spec §2.2，数据表驱动）
- [x] 搜索路由：关键词映射表命中 → 结果页，未命中 → result_generic.html（spec §2.1；归一化匹配，待确认#12 默认策略）
- [x] iframe 壳：地址栏 + 前进/后退/刷新/主页历史栈、右上角工具栏（设置齿轮弹窗 + 头像悬停小窗，均为 UI 展示）、内容区自带滚动
- [x] 占位 web 页骨架：result_generic / result_algae / science_algae / rfmap_404 已建（其余 result_* / science_* / baike / geo 页归 §9 收尾集成）
- 验收：附表1/附表2 全条目路由正确；rfmap.org 无任何入口可直达 —— 已自测通过（含兜底与 iframe 内链接同步）

## 2. 记事本（software/notepad.html）

- [x] 主角初始笔记 txt 加载（文案 copy.md §1，5 条——结尾行 2026-11-30 经用户确认删除）
- [x] 朋友电脑密码本 txt 加载（copy.md §5 已扩充为 50 条弱密码，首行 123456；?file=passwordbook 已通，friendpc 打开入口仍归 §7）
- [x] 按来源切换内容（?file= 参数数据驱动，未知参数兜底海岛.txt；旧档主角笔记.txt 自动迁移）
- [x] 玩家自由增删改 txt + 多文件管理（新建弹窗/保存/撤销栈/静默自动保存，localStorage.notepad_files 对象存储）
- 验收：初始 5 条可见可编辑、刷新恢复、菜单/新建/保存可用 —— 已自测通过；防软锁说明已写入 spec §9.7

## 3. CChat 三态与节点（software/cchat.html + 桌面壳对接）

- [x] 好友列表：朋友 + 饭搭子 + 家人（昵称占位，spec 待确认#2；数据表驱动）
- [x] 三态通信框架：态1 postMessage 直进窗口 / 态2 预览弹窗+托盘未读角标（未读持久化）/ 弹窗×保留未读 / 点弹窗·托盘进入对应会话；关闭期间消息经 pending 队列冲账（desktopAPI.cchatIncoming 可注入测试消息）
- [x] 基础聊天逻辑：发送（右侧气泡）、会话记录与未读持久化（cchat_history / cchat_current / cchat_unread_map）、iframe 内链接跳转会话
- [x] 主角端已登录 / 朋友端登录页 两态（friendpc 内打开 CChat 显示登录页，?env=friend 环境隔离）
- [ ] 自由闲聊：给任意好友发消息返回预设回复（文案待确认#3）
- [x] N1 主线节点：触发条件（登录失败 或 注册关闭，只触发一次）、弹窗表现、朋友开场 → 主角台词玩家手动逐条发送 → 后续推送（copy.md §3 N1；2026-12-04 实现并落地 N1 前置门控 cchatFriendTriggered）
- [x] N2 终端指引节点：首次打开 kali 后推送（cchatKaliTriggered 只触发一次；经 friendpc CCHAT_PUSH 白名单中继 → 桌面壳 cchatIncoming 逐条 1.5s 投递；未过 N1 保持沉默）
- [x] N3a 扫描完成询问：扫描完成推送"怎么样？""截图我看看。"（cchatScanMsgTriggered 防重复）
- [ ] N3b 截图发送回复：剪刀小图标截图 → 输入框 → 发送 → 朋友回复5条（copy.md §3 N3b；截图实现细节见待确认#1 残余；**未实现，scanResultSent 未写**）
- [x] 持久化：rfmapLoginFailed、cchatFriendTriggered 写入时机（design §4.1；已实现）
- 验收：spec §3.2 三态规则逐条 + 附表5-2 流程（已通过）

## 4. rfmap 首页与登录（web/rfmap_index.html + web/rfmap_login.html）

- [x] rfmap_index：老 logo deepreefmap（礁石印迹）、置顶公告三段（日期 2020年4月30日，2026-12-03 用户定稿）、登录入口、注册入口"注册功能已关闭"（页内弹层已实现）
- [x] rfmap_login：表单 + 邮箱自动补全 AxxxWT@chat.com（仿 Chrome/Edge 自动填充浮窗，点击弹出记忆行）
- [x] 登录判定：oceansee@amail.com + test/123456 → 成功进 rfmap_admin；其他任意输入 → "登录失败：该用户未注册"（2026-12-03 用户修订文案）
- [x] 首次失败写 rfmapLoginFailed 并触发 CChat N1（postMessage TRIGGER_CCHAT 经 browser 中继至桌面壳）
- 验收：spec 附表5-2；spec §4.1/§4.2 全条目 —— 已自测通过

## 5. /u/sign 漏洞页（web/reeftrace_u_sign.html）

- [x] 老式 UI 演出 + 页脚小字 ReefTrace v0.9.2-beta（待确认#16 已落定实现）
- [x] 切换式登录/注册表单（2026-12-06 重构：默认登录表单 ↔ "没有账号？立即注册"切换，三字段，切换清空响应区）
- [x] 登录判定（2026-12-06 新增）：oceansee@amail.com + test + 123456 → "登录成功" → adminLoggedIn=true → 0.8s 跳 rfmap_admin；其他 → "登录失败：该用户未注册"
- [x] 漏洞判定 4 层判定树（2026-12-06 二次修订）：格式校验 → 查重拦截（oceansee/test 不爆 JSON）→ 密码 123456 全新邮箱+用户名 → JSON 唯一索引冲突泄露（idx_password，写 uSignLeakFound）→ 其余 "注册失败：服务已关闭"
- [x] 邮箱自动补全 AxxxWT@chat.com（bindAutofill 通用函数，登录/注册两邮箱框各挂一份浮窗实例）
- 验收：copy.md §5 两种报错文案原样出现；spec 附表5-4 —— 已自测通过

## 6. 数据后台（web/rfmap_admin.html）

- [x] 档案列表：图片墙网格卡片（2026-12-08 重构完成，废弃表格布局；30 条档案，双轨数据见 §10；2026-12-13 二次修订：深海极客风 UI + 顶部雷达/声呐风伪世界地图 30 光点随筛选联动，spec §4.4 视觉演出条目）
- [x] 条件筛选：环礁型 × 低纬 × 水温26℃以上 × 有多年数据 → DR-107 / DR-113 / DR-101（四个下拉 change 联动；本地走后端带参请求，公网走 mockData filter；浏览器实测恰 3 张卡片）
- [ ] DR-107 详情补充字段：俯视图×3（2016/2017/2019 占位图）、环境（年均水温27.9℃已随数据展示）、珊瑚覆盖率与警戒、岛龄预测、趋势走向（copy.md §6 余下字段；本次按需求只做了形态签名/礁盘参数/志愿者ID/NULL 经纬度）
- [x] 【复制坐标】500 报错框（spec §4.4 原文逐字弹出、可关闭可重复触发；写 adminCoordErrorTriggered，env=friend 不写）——防呆联动延迟通知部分归 §10
- [x] adminLoggedIn 进入控制与刷新恢复（未登录且非 env=friend → location.replace(rfmap_login.html)；登录态持久刷新直进；env=friend 远程会话直接放行）
- 验收：筛选结果恰三条；档案-地图候选映射与附表3一致 —— 已自测通过

## 7. YY远程与 kali 扫描（software/yyremote.html + software/friendpc.html + software/kali_terminal.html）

- [x] yyremote：已保存主机"Iruri 的电脑 · 已保存" → 连接动画约 2.5 秒 → REMOTE_CONNECTED → 桌面壳开 friendpc（窗口标题/任务栏"远程会话 - Iruri 的电脑"）
- [x] friendpc：朋友壁纸（Iruri 极客风深色渐变，与主角明显不同）、右上角"● 远程会话中"状态框、kali/浏览器/CChat/密码本图标；friendpc 自带底部任务栏（动态时钟）；退出远程防误触 confirm（remoteActive / yyremote_lastconn）
- [x] friendpc CChat = 登录页两态（?env=friend 环境隔离，纯演出）；密码本可反复查看（防软锁）
- [x] kali_terminal：提示符 iruri@kali:~$；按指引敲 dirsearch -u rfmap.org 回车 → 逐行输出约 15~20 秒（2026-12-04 修订，原 30~40 秒），**不可跳过**（2026-12-04 移除点击跳过）；时间戳动态化；白名单 Permission denied / 乱打 command not found；↑↓ 历史命令、←→ 光标镜像；非目标网址 ERROR 严格时序状态机
- [x] 扫描完成触发 N3a 消息链（N3b 截图发送回复未做，归 §3）
- [x] 持久化：remoteActive、scanDone（scanResultSent 随 N3b，见 §3）
- 验收：spec 附表5-3（按已确认截图方案）；远程会话保持与任务栏恢复 —— 已自测通过

## 8. 卫星地图判定与收幕（software/map.html）

- [x] 地图基础（2026-12-13 SVG 视觉大升级）：径向渐变深海夜色底图（#0A111E→#0F1B2E）+ feTurbulence 噪点 + 暗角（去除网格线）；毛玻璃悬浮面板（backdrop-filter blur，无边框控件）；右下角动态比例尺（随缩放换档）；鼠标拖拽平移、滚轮缩放（1~12 光标锚点）、坐标输入框（容错 N/12/47）、测距工具（飞线动画虚线 + 实时距离标签跟随鼠标，点空白清除）
- [x] 搜索带与岛屿：输入 N12°47′ → 平滑平移 + 极光泛光虚线搜索带；带内恰 5 座 SVG path 重绘岛屿（圆环潟湖 / 扁椭圆环 / 新月+沙洲高光 / 狭长碎礁 / 不规则破碎环，墨绿×浅沙 + 白浅滩光晕），点击弹毛玻璃信息面板（形态+长轴，不含编号防剧透）；全图 42 个装饰性无名岛
- [x] 判定常量：MAP_SOLVE_MIN_ZOOM=8、判定圆=新月岛中心、半径=长轴6.2km对应像素×1.2（spec §5.1）
- [x] 状态机（2026-12-13 用户简化口径，spec §5.2 修订注记）：放图钉 → 确认目标位置 → 缩放不足提示"请放大地图至岛礁级别"（保留图钉）/ 圆内成功 / 圆外失败弹窗
- [x] 判定成功：图钉变绿 + "已确认目标坐标：DR-107" + mapSolved 写入 + 按钮禁用"目的地已确认"
- [ ] 收幕演出：三俯视图并排 2016/2017/2019 → 趋势图 → 台词"不是海在涨。""是岛在沉。"（copy.md §8）——下一步开发
- [x] 刷新恢复：mapSolved=true 直接显示绿图钉+按钮禁用+搜索带，不重复演出
- [x] 失败反馈：[ERROR] 锁定失败弹窗 → 确定后移除图钉可重试；不清线索、不锁死、不扣次数
- 验收：浏览器实测 7/7 PASS（拖拽缩放/搜索带/5岛形状与长轴/海面失败弹窗/缩放不足提示/新月岛成功+写键/刷新恢复）

## 9. 收尾集成

- [ ] web/ 假互联网全部文案页填充（copy.md §2 论坛老帖全文 + 发帖 NPC 接话 2~3 条、科普页、百科、地理页）
- [ ] 幽灵页四件套：rfmap_404（404/403 参数区分）、robots.txt、CHANGELOG.txt、/data 空目录
- [ ] assets/ 占位资源替换为正式素材（壁纸×2、图标、地图贴图、俯视图）
- [ ] 全局 localStorage 清点：spec §4 键表与写入时机逐键核对
- [ ] 端到端回归：spec 附表5 主线验收 7 条全走一遍；刷新后状态保留、收幕不重复

## 10. 后端架构与邮箱系统（2026-12-08 用户需求新增；本次仅更新文档规范，未写代码）

- [x] 搭建 Node.js + MySQL 后端，实现 /api/atolls 接口（spec §1.1：Express + MySQL2 连接池 + cors + dotenv；backend/api.md 为接口规范、proposal.md 为架构提案、schema.sql 建库 reeftrace_db + atolls 表 + 30 条种子数据；已实测：四维筛选恰返 DR-107/DR-113/DR-101，DR-107 lat/lon 为 NULL，DECIMAL 归一化为 Number）
- [x] 重构 rfmap_admin.html 为前后端分离的图片墙（spec §4.4：废弃表格布局与写死假数据，fetch 请求 GET /api/atolls 渲染；保留四维筛选 → DR-107 / DR-113 / DR-101；DR-107 详情经纬度显示 NULL；双轨制——localhost/127.0.0.1 走后端、公网走内置 mockData 30 条兜底，fetch 失败降级 mockData 防卡关；浏览器实测 6 步全过）
- [x] 开发 CChat 邮箱模块并预置日常收件箱（spec §3.4：左侧导航朋友圈下方【邮箱】图标（含未读角标）→ 邮箱视图，左文件夹收件箱/写邮件+右内容区；预置邮件 wabbit《回声》更新通知 / PixelStore《黎明之前》史低推送，文案以 copy.md §9 为准（2026-12-13 用户更新）；持久化 cchat_mail_inbox（UI 状态键）；写邮件发送演出+toast；2026-12-13 实现并浏览器自测通过）
- [x] 实现 500 报错与延迟邮件通知的防呆联动（spec §4.5：DR-107 详情【复制坐标】→ 500 报错框原文 → 关闭弹窗后延迟 7 秒 → 桌面右下角弹 CChat 邮件通知（PixelStore 史低）→ 点击跳转邮箱收件箱；ADMIN_COORD_ERROR 经 browser.html 白名单中继；键 adminCoordErrorTriggered / cchatMailNotified 双重防重复；2026-12-13 实现并跨 iframe 自测通过）
- [x] 打通"发邮件-收回信-获取残缺坐标"的剧情闭环（spec §3.4/§4.5：玩家向 oceansee@amail.com 发邮件（oceanMailSent）→ 两封回信间隔 3 秒进收件箱（copy.md §9 定稿原文，仅首次触发防重复）→ 第二封给出纬度 N12°47′ 残缺坐标线索 → weiweimap 搜索带；2026-12-13 实现并浏览器自测 6/6 PASS）
- 验收：spec §1.1 / §3.4 / §4.4 / §4.5 全条目 + §6 新增三键写入时机；文案以 copy.md §9 定稿为准

## 11. 搜索流程 v3（2026-12-20 用户需求新增：线索.txt 第 6 条 + 假搜索引擎与百科词条；文案源=搜索流程设计.md/copy.md §14）

- [x] 线索.txt 补第 6 条「海把一圈礁石留在原处……这是种什么地形？」（notepad INITIAL_NOTE + copy.md §1 + spec 同步；桌面截图资产以真实记事本页面重截为 6 条完整版 1077x900，photoview 窗口口径同步 1077x976）
- [x] 新增通用搜索结果页 web/search_results.html（老式百度风格 SERP，数据驱动 GROUPS 按关键词组渲染多条结果：combo/bleach/warm/glow/coast/atoll/coral 七组，关键项可点进百科/论坛、干扰项并列呈现，顶部可再次搜索）
- [x] 新建/修订 12 张百科词条页（珊瑚白化/暖水海域/发光藻/环礁 关键 4 + 珊瑚/珊瑚虫/珊瑚礁 备援 3〔正文必含"珊瑚环礁"四字〕+ 白化病/植物白化/暖流/海岸线 干扰 4 + 潟湖/生物发光 相关 2；逐字取自搜索流程设计.md §二~§六，同款老式百科风格 + 相关词条互链）
- [x] browser.html 路由改造（SEARCH_GROUPS 关键词组子串匹配 + 优先级：combo>bleach>warm>glow>coast>atoll>coral；干扰词无人机/信号/不开机/失联 → result_generic；rfmap/南海纬度精确词保留；新百科页 PAGE_ADDR 仿真地址回显）
- [x] 论坛帖命中层：SERP combo 组摘要含"珊瑚环礁/白化记录/南海/发光的藻"（copy.md §14），cat_thread.html 正文 copy.md §2 不改
- 验收：搜索流程设计.md §十 关键约束逐条核对（百科卡片≥9 张、珊瑚礁正文含"珊瑚环礁"、模糊匹配表全覆盖、干扰项不出"找不到"）；浏览器实测七组搜索词 + 干扰词 + 论坛跳转链路

### 11.1 补充卷扩展（2026-12-21：搜索结果池_补充卷.md 意图 9-16 + 架空化对照表全局应用）

- [x] SERP 卡片升级七类（baike/news/tieba/zhihu/video/ad/cloud，词云不直接给答案词、可点击跳对应意图）+ 新增 8 组卡片数据（equator/noct/southmere/atollform/crisis/island/haiguo/comms）
- [x] 新建 11 个词条页（赤道/低纬度/夜光藻/蓝眼泪/南溟诸岛/西溟群岛/永屿环礁/环礁的形成/达尔文沉降理论/珊瑚白化危机/海火）
- [x] browser.html 路由扩展（SEARCH_GROUPS 15 组优先级链 + 11 新页 PAGE_ADDR 回显；GENERIC_PAT 干扰兜底不变）
- [x] 架空化修订搜索页面层（搜索引擎名"百科"；南溟海/南溟诸岛/西溟群岛/永屿环礁/平洲岛/马屿/大堡环礁等；媒体架空名；2024 时间背景；地图/rfmap/论坛帖正文/主线冻结不动）
- [x] 主线七组卡片流丰富化（2026-12-21：combo/bleach/warm/glow/coast/atoll/coral 由列表升级 cards——原置顶转 baike 卡逐字保留 + 氛围卡（news/tieba/zhihu/video/ad，文案与补充卷同源复用）+ 可点击词云（coast 例外：中性内容、无词云）；词云不含答案词；baike 渲染分支 tags 条件输出）
- 验收：补充卷 8 组触发词 + 词云跳转 + 架空化残留 grep 为零 + 主线七组回归
