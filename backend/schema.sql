-- =====================================================================
-- schema.sql — ReefTrace 后端数据库脚本
-- 对应 spec.md §1.1 / §4.4、copy.md §6、tasks.md §10、backend/proposal.md §3
-- 内容：建库 reeftrace_db → 建表 atolls → 种子数据 30 条（3 目标 + 27 干扰）
-- 口径：DR-107 的 lat / lon 必须为 NULL（清库清掉一半的演出，spec §4.4）；
--       四维筛选（type=环礁 AND lat_zone=低纬 AND temp>=26 AND years>=5）
--       恰好剩 DR-107 / DR-113 / DR-101 三条。
-- =====================================================================

CREATE DATABASE IF NOT EXISTS reeftrace_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE reeftrace_db;

DROP TABLE IF EXISTS atolls;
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
  lat         DECIMAL(6,2) NULL COMMENT '纬度数值；DR-107 为 NULL',
  lon         DECIMAL(6,2) NULL COMMENT '经度数值；DR-107 为 NULL',
  is_target   TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '剧情目标档案 1/0',
  short_axis  DECIMAL(4,1) NULL COMMENT '短轴 km（岸礁/台礁无潟湖构造时可较小）',
  mouth       VARCHAR(32)  NULL COMMENT '口门：环礁 ×N（方位）；非环礁为 —',
  lagoon_depth VARCHAR(16) NULL COMMENT '潟湖深：环礁/堡礁 Xm；台礁/岸礁为 —',
  volunteer_id VARCHAR(64) NULL COMMENT '志愿者ID（架空代号）；DR-107 为 白色的天'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='环礁档案（rfmap.org 遗留数据）';

-- ---------------------------------------------------------------------
-- 种子数据（30 条）
-- ---------------------------------------------------------------------
INSERT INTO atolls
  (dr_code, name, type, lat_zone, temp, years, length, description, image_path, lat, lon, is_target)
VALUES
  -- ===== 3 条剧情目标档案（spec 附表3；数值以 copy.md §6 为准）=====
  ('DR-107', '月牙礁', '环礁', '低纬', 27.9, 8, 6.2,
   '新月形弯曲的礁环；潟湖不完全空，湖心有几道连接的沙洲带（西带较长、东带断续），东南口门',
   '/assets/atolls/DR-107.jpg', NULL, NULL, 1),
  ('DR-113', '环珠外礁', '环礁', '低纬', 26.4, 6, 5.1,
   '圆形闭合环礁，潟湖全空，无连接带，形态完整但单调',
   '/assets/atolls/DR-113.jpg', 11.83, 117.42, 1),
  ('DR-101', '澜心礁', '环礁', '低纬', 26.8, 7, 7.8,
   '椭圆形环礁，弯曲不明显，潟湖开阔，无沙洲连接带',
   '/assets/atolls/DR-101.jpg', 13.05, 116.78, 1),

  -- ===== 27 条干扰档案（各维度打散，确保无一条能同时通过四维筛选）=====
  ('DR-001', '青螺礁',   '岸礁', '低纬', 28.2,  3, 2.1, '贴岸窄条状岸礁，随岸线延伸',           '/assets/atolls/DR-001.jpg', 12.10, 114.32, 0),
  ('DR-002', '白鞍礁',   '堡礁', '低纬', 27.4,  6, 4.8, '离岸堡礁，与主岛间有宽阔水道',         '/assets/atolls/DR-002.jpg', 10.55, 115.20, 0),
  ('DR-003', '双帆礁',   '环礁', '低纬', 24.6,  8, 5.5, '双峰突起环礁，水温偏低，观测期生物量少', '/assets/atolls/DR-003.jpg',  9.88, 113.90, 0),
  ('DR-004', '铁锚礁',   '环礁', '中纬', 25.1,  9, 6.4, '中纬度环礁，冬季水温骤降，白化记录稀疏', '/assets/atolls/DR-004.jpg', 26.42, 121.77, 0),
  ('DR-005', '鹭洲',     '岸礁', '中纬', 22.8,  2, 1.9, '小型岸礁，数据仅覆盖两个航次',         '/assets/atolls/DR-005.jpg', 24.10, 119.65, 0),
  ('DR-006', '沉星台礁', '台礁', '低纬', 29.1,  5, 3.2, '独立台礁，无潟湖构造',                 '/assets/atolls/DR-006.jpg',  8.72, 112.45, 0),
  ('DR-007', '灰沙洲',   '环礁', '高纬', 19.5, 12, 7.0, '高纬度冷水环礁，几乎无活珊瑚覆盖',     '/assets/atolls/DR-007.jpg', 33.60, 128.10, 0),
  ('DR-008', '燕尾礁',   '堡礁', '低纬', 26.7,  7, 5.9, '分叉堡礁，两翼呈燕尾状展开',           '/assets/atolls/DR-008.jpg', 11.24, 116.05, 0),
  ('DR-009', '半月礁',   '环礁', '低纬', 25.3, 10, 6.1, '弧形环礁，水温未达暖水阈值，历史观测断续', '/assets/atolls/DR-009.jpg', 10.02, 114.88, 0),
  ('DR-010', '蓝湾礁',   '堡礁', '中纬', 23.9,  4, 4.4, '港湾内侧堡礁，泥沙影响显著',           '/assets/atolls/DR-010.jpg', 25.33, 120.44, 0),
  ('DR-011', '石栏礁',   '环礁', '中纬', 21.7, 11, 8.2, '中纬大型环礁，潮差大，数据年限长',     '/assets/atolls/DR-011.jpg', 27.86, 124.53, 0),
  ('DR-012', '银带礁',   '台礁', '低纬', 27.8,  6, 2.8, '狭长台礁，无环礁潟湖特征',             '/assets/atolls/DR-012.jpg',  9.45, 113.21, 0),
  ('DR-013', '涌浪礁',   '环礁', '低纬', 23.2,  5, 5.0, '迎风面环礁，涌浪强，水温偏低',         '/assets/atolls/DR-013.jpg',  8.90, 111.76, 0),
  ('DR-014', '鹰喙礁',   '堡礁', '高纬', 18.9,  3, 6.6, '高纬堡礁，记录仅来自单次科考',         '/assets/atolls/DR-014.jpg', 35.12, 129.87, 0),
  ('DR-015', '白帆礁',   '环礁', '中纬', 26.1,  7, 5.7, '中纬环礁，夏季短时高温，年均不达标',   '/assets/atolls/DR-015.jpg', 28.44, 123.08, 0),
  ('DR-016', '长门礁',   '岸礁', '低纬', 28.5,  2, 1.5, '小型岸礁，观测数据刚起步',             '/assets/atolls/DR-016.jpg',  7.66, 110.94, 0),
  ('DR-017', '玉环礁',   '环礁', '低纬', 25.8,  9, 4.9, '环形完整但年均水温略低于阈值',         '/assets/atolls/DR-017.jpg', 10.71, 115.54, 0),
  ('DR-018', '黑石礁',   '堡礁', '中纬', 24.4,  6, 7.3, '玄武岩基底堡礁，珊瑚带狭窄',           '/assets/atolls/DR-018.jpg', 26.05, 122.36, 0),
  ('DR-019', '浮玉礁',   '台礁', '中纬', 25.6,  3, 3.5, '孤立台礁，数据有限',                   '/assets/atolls/DR-019.jpg', 24.98, 121.19, 0),
  ('DR-020', '澜洲',     '环礁', '高纬', 20.8, 13, 9.1, '高纬环礁，常年低温，属边缘案例',       '/assets/atolls/DR-020.jpg', 31.27, 126.40, 0),
  ('DR-021', '鲸背礁',   '堡礁', '低纬', 27.2,  8, 8.4, '大型堡礁，隆起如鲸背',                 '/assets/atolls/DR-021.jpg', 12.38, 117.90, 0),
  ('DR-022', '隐礁',     '环礁', '低纬', 22.4,  6, 3.8, '低纬环礁但终年受冷水团影响',           '/assets/atolls/DR-022.jpg',  9.13, 112.80, 0),
  ('DR-023', '银滩礁',   '岸礁', '高纬', 19.8,  1, 0.9, '高纬微型岸礁，仅一次测绘记录',         '/assets/atolls/DR-023.jpg', 34.75, 127.62, 0),
  ('DR-024', '叠翠礁',   '环礁', '中纬', 26.9,  4, 6.8, '中纬环礁，水温达标但数据年限不足',     '/assets/atolls/DR-024.jpg', 25.71, 122.85, 0),
  ('DR-025', '落霞礁',   '堡礁', '低纬', 26.3,  5, 5.2, '低纬堡礁，晚霞观测点，志愿者较多',     '/assets/atolls/DR-025.jpg', 11.57, 114.21, 0),
  ('DR-026', '平顶礁',   '台礁', '低纬', 28.0,  9, 4.1, '平顶台礁，退潮时部分出露',             '/assets/atolls/DR-026.jpg', 10.29, 113.55, 0),
  ('DR-027', '孤星礁',   '环礁', '高纬', 21.3, 10, 7.6, '孤立高纬环礁，周边无其他礁盘',         '/assets/atolls/DR-027.jpg', 30.18, 125.73, 0);

-- ---------------------------------------------------------------------
-- 礁盘参数与志愿者ID（2026-12-23 统一详情：所有档案同结构；与 web/rfmap_admin.html 内联 REEF_PARAMS 逐字一致）
-- 规则：短轴按类型比例派生；口门仅环礁（×N + 方位），非环礁 —；潟湖深环礁/堡礁 Xm，台礁/岸礁 —；
--       志愿者ID 为架空代号，DR-107 保留"白色的天"作为自然暗线（copy.md §6）
-- ---------------------------------------------------------------------
UPDATE atolls SET short_axis=3.8, mouth='×1（东南）', lagoon_depth='18m', volunteer_id='白色的天',
  description='新月形弯曲的礁环；潟湖不完全空，湖心有几道连接的沙洲带（西带较长、东带断续），月牙里搭着桥，一眼能认；俯视图和卫星图上都是同一个特征，两边对得上，东南口门。' WHERE dr_code='DR-107';
UPDATE atolls SET short_axis='2.8', mouth='×2（南）', lagoon_depth='17m', volunteer_id='lagoon_22' WHERE dr_code='DR-113';
UPDATE atolls SET short_axis='4.1', mouth='×3（东北）', lagoon_depth='20m', volunteer_id='nautic_72' WHERE dr_code='DR-101';
UPDATE atolls SET short_axis='0.8', mouth='—', lagoon_depth='—', volunteer_id='lagoon_89' WHERE dr_code='DR-001';
UPDATE atolls SET short_axis='2.3', mouth='—', lagoon_depth='12m', volunteer_id='manta_74' WHERE dr_code='DR-002';
UPDATE atolls SET short_axis='3.2', mouth='×1（东）', lagoon_depth='17m', volunteer_id='lagoon_72' WHERE dr_code='DR-003';
UPDATE atolls SET short_axis='3.6', mouth='×3（北）', lagoon_depth='16m', volunteer_id='kelp_48' WHERE dr_code='DR-004';
UPDATE atolls SET short_axis='0.6', mouth='—', lagoon_depth='—', volunteer_id='atlas_34' WHERE dr_code='DR-005';
UPDATE atolls SET short_axis='1.3', mouth='—', lagoon_depth='—', volunteer_id='kelp_31' WHERE dr_code='DR-006';
UPDATE atolls SET short_axis='4.4', mouth='×2（东南）', lagoon_depth='22m', volunteer_id='atlas_17' WHERE dr_code='DR-007';
UPDATE atolls SET short_axis='2.6', mouth='—', lagoon_depth='13m', volunteer_id='sonde_82' WHERE dr_code='DR-008';
UPDATE atolls SET short_axis='3.7', mouth='×3（东北）', lagoon_depth='19m', volunteer_id='atlas_80' WHERE dr_code='DR-009';
UPDATE atolls SET short_axis='2', mouth='—', lagoon_depth='9m', volunteer_id='drifter_31' WHERE dr_code='DR-010';
UPDATE atolls SET short_axis='4.6', mouth='×2（北）', lagoon_depth='21m', volunteer_id='nautic_33' WHERE dr_code='DR-011';
UPDATE atolls SET short_axis='1.3', mouth='—', lagoon_depth='—', volunteer_id='drifter_91' WHERE dr_code='DR-012';
UPDATE atolls SET short_axis='2.7', mouth='×3（东南）', lagoon_depth='19m', volunteer_id='nautic_16' WHERE dr_code='DR-013';
UPDATE atolls SET short_axis='2.8', mouth='—', lagoon_depth='12m', volunteer_id='drifter_65' WHERE dr_code='DR-014';
UPDATE atolls SET short_axis='3', mouth='×1（东）', lagoon_depth='16m', volunteer_id='nautic_79' WHERE dr_code='DR-015';
UPDATE atolls SET short_axis='0.5', mouth='—', lagoon_depth='—', volunteer_id='drifter_48' WHERE dr_code='DR-016';
UPDATE atolls SET short_axis='2.8', mouth='×1（东北）', lagoon_depth='14m', volunteer_id='nautic_50' WHERE dr_code='DR-017';
UPDATE atolls SET short_axis='3.4', mouth='—', lagoon_depth='8m', volunteer_id='drifter_22' WHERE dr_code='DR-018';
UPDATE atolls SET short_axis='1.5', mouth='—', lagoon_depth='—', volunteer_id='manta_24' WHERE dr_code='DR-019';
UPDATE atolls SET short_axis='5.3', mouth='×3（西北）', lagoon_depth='15m', volunteer_id='lagoon_68' WHERE dr_code='DR-020';
UPDATE atolls SET short_axis='3.6', mouth='—', lagoon_depth='11m', volunteer_id='manta_53' WHERE dr_code='DR-021';
UPDATE atolls SET short_axis='2.3', mouth='×2（东）', lagoon_depth='17m', volunteer_id='lagoon_85' WHERE dr_code='DR-022';
UPDATE atolls SET short_axis='0.3', mouth='—', lagoon_depth='—', volunteer_id='manta_82' WHERE dr_code='DR-023';
UPDATE atolls SET short_axis='4.2', mouth='×1（南）', lagoon_depth='20m', volunteer_id='lagoon_13' WHERE dr_code='DR-024';
UPDATE atolls SET short_axis='2.4', mouth='—', lagoon_depth='15m', volunteer_id='manta_10' WHERE dr_code='DR-025';
UPDATE atolls SET short_axis='1.6', mouth='—', lagoon_depth='—', volunteer_id='lagoon_42' WHERE dr_code='DR-026';
UPDATE atolls SET short_axis='4', mouth='×3（南）', lagoon_depth='21m', volunteer_id='manta_27' WHERE dr_code='DR-027';
