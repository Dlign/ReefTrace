# offline-data-fallback Specification

## Purpose

保证前端数据档案（环礁档案）在公网或后端不可用环境下仍可完整游玩：以环境检测与本地 mockData 兜底替代后端接口请求，行为与后端在线时一致。

## Requirements

### Requirement: 公网环境本地数据
当页面运行环境的 hostname 非 localhost / 127.0.0.1 时，系统 SHALL 不发起后端接口请求，直接使用内置 mockData 数组渲染档案数据。

#### Scenario: GitHub Pages 打开后台
- **WHEN** 玩家在公网静态托管域名下进入数据后台页面
- **THEN** 页面不发任何 /api 请求，档案列表由 mockData 渲染，四维筛选结果恰为 DR-107 / DR-113 / DR-101 三条

### Requirement: 后端不可用降级
当环境为 localhost 但后端接口请求失败（服务未启动、网络错误）时，系统 SHALL 降级为 mockData 渲染，不阻塞游玩流程、不出现空白页面。

#### Scenario: 本地后端未启动
- **WHEN** 玩家在 localhost 环境打开数据后台而 Node 服务未运行
- **THEN** 页面降级使用 mockData 渲染，筛选与详情功能正常

### Requirement: 降级行为一致性
mockData 的数据内容与筛选行为 SHALL 与后端 /api/atolls 种子数据保持一致——两者均采用主线设定数值（copy.md §6 / spec 附表3 口径的 30 条：DR-107 新月形环礁长轴 6.2km 且 lat/lon 为 NULL 等；2026-12-19 修订：撤回按图适配，islands.json 仅服务地图热区层、不再用于推导档案数值），使玩家在两种环境下获得一致的解谜信息；四维筛选（环礁型 + 低纬 + 26℃+ + 多年数据）SHALL 恰返回 DR-107 / DR-113 / DR-101 三条，DR-107 为唯一目标。

#### Scenario: 双环境筛选结果一致
- **WHEN** 分别在 localhost（后端在线）与公网（mockData）环境下执行同一组筛选条件
- **THEN** 两次返回的档案集合一致（编号、类型、水温、长轴等字段相同），且结果恰为 DR-107 / DR-113 / DR-101 三条

### Requirement: 测试数据不随部署发布
部署到公网前，系统 SHALL 保证开发测试产生的本地状态与含敏感信息的配置文件不进入发布产物：.env 不入库（.gitignore 生效），测试用 localStorage 数据仅存在于玩家本地。

#### Scenario: 仓库中无敏感配置
- **WHEN** 检查待推送的仓库内容
- **THEN** .env 不在版本控制中，仅保留 .env.example 模板
