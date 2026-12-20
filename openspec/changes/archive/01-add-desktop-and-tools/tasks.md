# 01-add-desktop-and-tools — 任务清单（全部完成）

## 桌面壳（index.html）

- [x] 桌面渲染：壁纸、桌面图标、任务栏常驻
- [x] 窗口管理：iframe 加载、拖动、最小化进任务栏、关闭、活动窗口置顶
- [x] 最大化/向下还原、四边四角 resize、标题栏双击最大化
- [x] 桌面图标拖动 + 网格吸附 + 碰撞互换推荐
- [x] 开始菜单（记事本入口 ?source=app 可用；其余摆设）
- [x] 系统托盘：CChat 托盘图标、中/英输入法、音量/Wi-Fi、实时北京时间
- [x] 记事本置顶图钉（激活锁定全局最高 z-index）
- [x] 应用最小化按钮、任务栏三态联动

## 游戏内浏览器（browser/browser.html）

- [x] 起始页：搜索框 + 天气/新闻/日历静态卡片，无书签
- [x] 地址栏路由表（rfmap.org 全路径族、cat-bbs.com、未知域名/路径兜底）
- [x] 搜索路由：关键词映射表 + 归一化匹配 + result_generic 兜底
- [x] iframe 壳：地址栏、前进/后退/刷新/主页历史栈、工具栏
- [x] TRIGGER_CCHAT / CCHAT_PUSH / ADMIN_COORD_ERROR 白名单 postMessage 中继

## 记事本（software/notepad.html）

- [x] 主角初始笔记 5 条加载（copy.md §1）
- [x] 密码本 txt（50 条弱密码，?file= 参数驱动）
- [x] 玩家自由增删改 txt + 多文件管理（localStorage.notepad_files）
- [x] 保存/删除/定位桌面联动（postMessage + storage 事件兜底）
- [x] 图标坐标持久化 desktop_icon_pos、单点增删不重绘、3 个 txt 上限

## CChat 基础（software/cchat.html）

- [x] 好友列表（Iruri + 饭搭子 + 家人，数据表驱动）
- [x] 三态框架：态1 直显 / 态2 弹窗+托盘角标 / 关闭保留未读 + pending 冲账
- [x] 基础聊天：发送、会话记录与未读持久化、iframe 内链接跳转
- [x] cchatIncoming 逐条 1.5s 投递队列
- [x] Chrome 式邮箱自动填充浮窗（bindAutofill 通用函数）
- [x] 朋友圈：banner、点赞/评论/发动态/删除、localStorage 持久化
