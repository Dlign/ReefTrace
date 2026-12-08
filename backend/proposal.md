# proposal.md — 后端架构提案

> 对应 spec.md §1.1、tasks.md §10「搭建 Node.js + MySQL 后端，实现 /api/atolls 接口」。

## 1. 技术栈

| 组件 | 选型 | 说明 |
|---|---|---|
| 运行时 | Node.js | 前端项目本体仍是纯 HTML/CSS/JS，Node 仅承担假互联网内的数据服务 |
| Web 框架 | Express | 轻量路由 + 中间件 |
| 数据库驱动 | mysql2 | 连接池（promise API），供 Express 查询 |
| 跨域 | cors | 开发期前端（`python -m http.server 8123` 等）与后端（3000 端口）分源部署 |
| 配置 | dotenv | 读取 `backend/.env`（数据库主机/端口/账号/库名），仓库内只提交 `.env.example` 模板 |

## 2. 目录结构

```
backend/
├── .env              # 本地环境配置（不提交，已由用户创建）
├── .env.example      # 环境变量模板（提交）
├── api.md            # 接口规范（GET /api/atolls）
├── proposal.md       # 本文档
├── schema.sql        # 建库 reeftrace_db + 建表 atolls + 30 条种子数据
├── server.js         # Express 入口：dotenv + cors + GET /api/atolls（动态 WHERE）
├── package.json      # npm init -y 生成 + 依赖
└── node_modules/     # 依赖目录（不提交）
```

## 3. 数据库设计 — 库 `reeftrace_db`，表 `atolls`

```sql
CREATE TABLE atolls (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  dr_code     VARCHAR(16)  NOT NULL UNIQUE COMMENT 'DR编号，deepreefmap 老编号系统',
  name        VARCHAR(64)  NOT NULL COMMENT '档案名称',
  type        VARCHAR(16)  NOT NULL COMMENT '环礁型：环礁/堡礁/岸礁/台礁',
  lat_zone    VARCHAR(16)  NOT NULL COMMENT '纬度带：低纬/中纬/高纬',
  temp        DECIMAL(4,1) NOT NULL COMMENT '年均表层水温 ℃',
  years       INT          NOT NULL COMMENT '数据覆盖年数，>=5 视为有多年数据',
  length      DECIMAL(4,1) NOT NULL COMMENT '长轴 km',
  description VARCHAR(255) NOT NULL COMMENT '形态特征描述',
  image_path  VARCHAR(128) NOT NULL COMMENT '俯视图路径（占位）',
  lat         DECIMAL(6,2) NULL COMMENT '纬度数值；DR-107 为 NULL（清库残留演出）',
  lon         DECIMAL(6,2) NULL COMMENT '经度数值；DR-107 为 NULL',
  is_target   TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '剧情目标档案 1/0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

字段设计要点：

- `lat` / `lon` 可空（NULL）——DR-107 经纬度缺失是 §4.4 复制坐标 500 报错演出的数据根基，**不得给 DR-107 填值**。
- `is_target` 为剧情标记，仅用于前端详情演出与数据核对，不作为筛选参数对外暴露。
- 种子数据 30 条 = 3 目标（DR-107 / DR-113 / DR-101，is_target=1）+ 27 干扰；干扰数据在 type/lat_zone/temp/years 各维度上打散，保证四维筛选后**恰好剩 3 条**。
- 目标档案数值以 copy.md §6 / spec 附表3 为准（DR-107：新月形、长轴 6.2、水温 27.9；DR-113：圆形闭合、5.1；DR-101：椭圆、7.8）。

## 4. 服务设计要点

- 端口：`process.env.PORT`，缺省 3000。
- `GET /api/atolls`：从 query 取 `type / lat_zone / temp / years`，按参数是否存在**动态拼装 WHERE 条件与占位参数**（数组 + `?` 占位，杜绝拼接注入）；`temp` 走 `>=`，`years=multi` 走 `years >= 5`，其余精确匹配。
- 查询失败返回 500 JSON；空结果返回 200 + 空数组（见 api.md §2）。
- 静态资源不由此服务托管——游戏本体页面仍走本地静态服务，后端只提供 JSON 接口。
