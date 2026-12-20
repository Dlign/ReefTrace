# ending-cinematic Specification

## Purpose

在卫星地图判定成功后提供第三幕终章演出：以全屏遮罩播出的俯视图对比、趋势图与主角台词，完成剧情收束并防重复触发。

## Requirements

### Requirement: 收幕演出触发
地图判定成功（mapSolved 写入）后，系统 SHALL 在 map.html 内播放全屏收幕演出：三张俯视图并排（2016/2017/2019）→ 趋势图（潮位计与卫星测高差值约 3.9mm/年）→ 主角台词；台词文案 SHALL 逐字引用 copy.md §8（"不是海在涨。""是岛在沉。"），不得改写。

#### Scenario: 判定成功首次触发
- **WHEN** 玩家在地图上首次完成对目标岛的成功锁定判定
- **THEN** 全屏收幕演出自动播放，依次呈现俯视图对比、趋势图与台词，播完后停留在已确认地图状态

### Requirement: 收幕防重复触发
系统 SHALL 以 mapSolveTriggered 键防止收幕重复播放；该键已置位时，再次满足判定成功条件不得重播演出。

#### Scenario: 重复满足条件不重播
- **WHEN** mapSolveTriggered 已为 true 且玩家再次触发成功判定
- **THEN** 不播放收幕演出，地图保持已确认状态

### Requirement: 刷新后不重播
系统 SHALL 在页面刷新后依据 mapSolved=true 直接呈现已确认地图状态（按钮禁用、标签保持），且不重复播放收幕。

#### Scenario: 刷新后恢复已确认态
- **WHEN** mapSolved=true 且 mapSolveTriggered=true 时刷新 map.html
- **THEN** 直接显示已确认地图，无收幕演出回放

### Requirement: 演出不阻塞主线状态
收幕演出 SHALL 仅为视觉演出层，不得阻塞或回滚任何主线键写入；演出期间与结束后，localStorage 状态（mapSolved / mapSolveTriggered）保持一致。

#### Scenario: 演出中状态一致性
- **WHEN** 收幕演出正在播放
- **THEN** mapSolved 与 mapSolveTriggered 已写入，且刷新或关闭窗口不产生状态丢失
