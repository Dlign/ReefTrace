# tasks.md — 第三幕主线开发任务看板

> 依据：spec.md（事实源与验收标准）、copy.md（文案源）、design.md（技术约定）。
> 用法：完成一项勾一项 `[x]`；每个模块完成后按对应"验收"条目自测再勾总项。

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
- [ ] 主角端已登录 / 朋友端登录页 两态（friendpc 内打开 CChat 显示登录页）
- [ ] 自由闲聊：给任意好友发消息返回预设回复（文案待确认#3）
- [ ] N1 主线节点：触发条件（登录失败 或 注册关闭，只触发一次）、弹窗表现、朋友开场 → 主角台词玩家手动逐条发送 → 后续推送（copy.md §3 N1）
- [ ] N2 终端指引节点：进入 kali 后推送（触发时机与持久化见待确认#4）
- [ ] N3a 扫描完成询问 + N3b 截图发送回复：剪刀小图标截图 → 输入框 → 发送 → 朋友回复（copy.md §3 N3a/N3b；截图实现细节见待确认#1 残余）
- [ ] 持久化：rfmapLoginFailed、cchatFriendTriggered 写入时机（design §4.1）
- 验收：spec §3.2 三态规则逐条 + 附表5-2 流程

## 4. rfmap 首页与登录（web/rfmap_index.html + web/rfmap_login.html）

- [ ] rfmap_index：老 logo deepreefmap、置顶公告"本站已停止运营。感谢每一位志愿者。"、登录入口、注册入口"注册功能已关闭"（呈现形式见待确认#5）
- [ ] rfmap_login：表单 + 邮箱自动补全 AxxxWT@chat.com（点击弹出浏览器记忆）
- [ ] 登录判定：test/123456 → 成功进 rfmap_admin；其他任意输入 → "登录失败：用户不存在"
- [ ] 首次失败写 rfmapLoginFailed 并触发 CChat N1
- 验收：spec 附表5-2；spec §4.1/§4.2 全条目

## 5. /u/sign 漏洞页（web/reeftrace_u_sign.html）

- [ ] 老式 UI 演出 + 页脚可选小字 ReefTrace v0.x（待确认#16）
- [ ] 表单：邮箱（前端必填后端忽略）、用户名自由输入、密码、前端不锁可直接提交
- [ ] 漏洞判定（校验写反）：密码 123456 → "密码123456已被用户名test注册"（写 uSignLeakFound）；其余 → "注册失败：服务已关闭"
- [ ] 邮箱自动补全 AxxxWT@chat.com
- 验收：copy.md §5 两种报错文案原样出现；spec 附表5-4

## 6. 数据后台（web/rfmap_admin.html）

- [ ] 档案列表：南海及邻近海域数十条 DR 编号（非候选条目占位数据，待确认#9）
- [ ] 条件筛选：环礁型 × 低纬 × 水温26℃以上 × 有多年数据 → DR-113 / DR-101 / DR-107
- [ ] DR-107 详情：俯视图×3（2016/2017/2019 占位图）、残缺经纬度 N12°47′，E1■■°■■.′、形态签名、礁盘参数、环境、珊瑚覆盖率与警戒、岛龄预测、趋势走向、志愿者ID"白色的天"（copy.md §6 全字段）
- [ ] adminLoggedIn 进入控制与刷新恢复（已登录态行为见待确认#6）
- 验收：筛选结果恰三条；档案-地图候选映射与附表3一致

## 7. YY远程与 kali 扫描（software/yyremote.html + software/friendpc.html + software/kali_terminal.html）

- [ ] yyremote：已保存主机"朋友的电脑" → 连接动画 2~3 秒 → 调 desktopAPI.startRemoteSession()
- [ ] friendpc：朋友壁纸（与主角明显不同）、远程会话中状态框、kali/浏览器/CChat/密码本图标；底部任务栏由壳提供、任务栏远程按钮可最小化/恢复
- [ ] friendpc CChat = 登录页两态；密码本可反复查看（防软锁）
- [ ] kali_terminal：按指引敲 dirsearch -u rfmap.org 回车 → 逐行输出 30~40 秒（copy.md §4 全部 12 行）→ 点击跳过（跳过不改 scanDone）
- [ ] 扫描完成触发 N3a/N3b 消息链（截图方案）
- [ ] 持久化：remoteActive、scanDone、scanResultSent
- 验收：spec 附表5-3（按已确认截图方案）；远程会话保持与任务栏恢复

## 8. 卫星地图判定与收幕（software/map.html）

- [ ] 地图基础：架空南海底图（assets/map/ 占位）、自由拖动缩放、坐标拾取、测距工具
- [ ] 三候选环礁 A/B/C 贴图与点击区域（assets/atolls/ 占位）
- [ ] 判定常量：MAP_SOLVE_MIN_ZOOM=8、判定圆=DR-107 中心、半径=长轴6.2km像素半径×1.2（spec 待确认#7 已定）
- [ ] 状态机：确认目标位置 → 选点模式（提示条/指针/取消选点）→ 图钉 + 底部确认条 → 判定（缩放不足提示 / 圆内成功 / 圆外失败弹窗，spec §5.2；提示后状态见待确认#8）
- [ ] 判定成功：图钉已确认态、按钮禁用、标签"目的地已确认：DR-107 月牙礁"、mapSolved/mapSolveTriggered 写入
- [ ] 收幕演出：map.html 内嵌全屏遮罩——三俯视图并排 2016/2017/2019 → 趋势图 → 台词"不是海在涨。""是岛在沉。"（copy.md §8）；播完停留已确认地图
- [ ] 刷新恢复：mapSolved=true 直接显示已确认状态，不重复收幕
- [ ] 失败反馈：不清线索、不锁死、不扣次数、不提示正确答案（copy.md §7 文案）
- 验收：spec §5.3 验收用例 8 条逐条通过

## 9. 收尾集成

- [ ] web/ 假互联网全部文案页填充（copy.md §2 论坛老帖全文 + 发帖 NPC 接话 2~3 条、科普页、百科、地理页）
- [ ] 幽灵页四件套：rfmap_404（404/403 参数区分）、robots.txt、CHANGELOG.txt、/data 空目录
- [ ] assets/ 占位资源替换为正式素材（壁纸×2、图标、地图贴图、俯视图）
- [ ] 全局 localStorage 清点：spec §4 键表与写入时机逐键核对
- [ ] 端到端回归：spec 附表5 主线验收 7 条全走一遍；刷新后状态保留、收幕不重复
