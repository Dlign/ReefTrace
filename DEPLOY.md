# GitHub Pages 发布清单

> 对应 OpenSpec 变更 `03-add-ending-and-deploy` 任务 4.3。实际推送 / 启用 Pages 由用户执行，本清单仅为可照做步骤。

## 1. 发布前检查（已完成项核对）

| 检查项 | 状态 | 说明 |
|---|---|---|
| `git ls-files` 无 `.env` | ✅ | 仅追踪 `backend/.env.example`（占位模板，无真实密码） |
| `git check-ignore .env` 生效 | ✅ | 根 `.gitignore` 已含 `.env`、`node_modules/`；backend 另有本地 `backend/.gitignore` |
| `node_modules` 不入库 | ✅ | 根与 backend 双层忽略 |
| 静态引用核对 | ✅ | `scripts/check_paths.js`：19 个页面/样式、11 处真实相对引用全部存在且大小写精确匹配（Pages on Linux 区分大小写） |
| 测试 localStorage 不入库 | ✅ | localStorage 仅存于浏览器，与仓库无关 |

## 2. 仓库设置步骤

1. **合并分支**：当前工作在 `feature-map` 分支，发布前合并到 `master`（由用户确认后执行）。
2. **推送到 GitHub**：`git remote add origin <你的仓库URL>` → `git push -u origin master`。
3. **启用 Pages**：仓库 **Settings → Pages** → Source 选 **Deploy from a branch** → Branch 选 `master`，目录选 **`/ (root)`** → Save。
4. **等待首次部署**：Actions 完成后，访问 `https://<用户名>.github.io/<仓库名>/`。

## 3. 入口路径

- **游戏入口**：`/index.html`（主角笔记本桌面壳；软件窗口以 iframe 加载对应页面）。
- 直接可达的深层入口（用于调试）：`/index.html` 是唯一正式入口，其余页面均由桌面壳 / 浏览器页内跳转到达。
- 站点将作为**项目页**发布（URL 带仓库名），所有页面均为相对路径引用，无需配置 base 路径。

## 4. 已知限制

1. **后端 `/api` 在 Pages 上不可用**：Pages 为纯静态托管，Express + MySQL 后端只在本地联调环境运行。`web/rfmap_admin.html` 已内置双轨降级（`location.hostname` 判定公网 → 直接使用内置 mockData；本地 fetch 失败同样降级），档案列表与四维筛选在公网完全可用，mockData 与 `backend/schema.sql` 种子数据逐字段一致（校验脚本 `scripts/verify_sync.js`）。
2. **占位素材未提供**（占位符先行约定，均有兜底渲染，不影响流程）：
   - `assets/atolls/2016.jpg / 2017.jpg / 2019.jpg`（收幕三俯视图）→ 加载失败时显示 CSS 占位色块 + 年份标签；
   - `assets/atolls/DR-xxx.jpg`（30 张档案俯视图）→ 图片墙卡片占位路径。
3. **`localStorage` 键为浏览器本地状态**：公网域名下的存档与本地 localhost 存档互不相通，属预期行为。

## 5. 发布后抽测清单

- [ ] `/index.html` 桌面壳加载正常、图标可开窗
- [ ] 登录 → 后台档案列表 30 条渲染（公网走 mockData）
- [ ] 四维筛选恰剩 DR-107 / DR-113 / DR-101
- [ ] 邮箱回信 → 地图页底图加载（`assets/map/world_map.png`）
- [ ] 判定成功 → 收幕演出完整播放 → 刷新不重播
