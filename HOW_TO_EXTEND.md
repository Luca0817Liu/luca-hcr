# 火柴人脑洞大冒险 — 关卡与皮肤扩展开发文档

本文档说明如何快速向游戏中新增「茶叶蛋式脑洞关卡」与「火柴人皮肤/涂鸦能力」。

---

## 一、如何新增脑洞关卡

所有关卡均注册在 `src/data/levels.ts` 中，遵循 `LevelDef`（定义于 `src/types/game.ts`）。

### 1. 基础结构示例

```ts
{
  id: 'm6', // 全局唯一 ID
  code: '06',
  indexLabel: '6 / 6',
  title: '重力反转教室',
  subtitle: '黑板上的字写着：今天没有重力',
  category: 'main', // 'main' | 'hidden' | 'easter'
  mode: 'puzzle',   // 'classic' | 'puzzle' | 'race'
  worldWidth: 1800,
  worldHeight: 720,
  spawn: { x: 100, y: 500 },
  parTimeSec: 35,
  unlockConditionDesc: '主线第 6 关',
  hintText: '试试点击黑板上的“向上倒置”文字！',
  platforms: [ ... ],
  hazards: [ ... ],
  plaques: [ ... ],
  props: [ ... ],
  collectibles: [ ... ],
  door: { x: 1620, y: 476, w: 54, h: 84 },
}
```

### 2. 常见脑洞机关组合方式

- **点击改字改变地形（茶蛋核心套路）**
  在 `plaques` 中添加 `TextPlaqueDef`，设置 `triggerId: 'my_trigger'` 和 `action: 'toggle_trigger' | 'erase_word'`；然后将需要消失的墙或陷阱的 `linkedTriggerId` 设为 `'my_trigger'`，配合 `invertVisibilityOnTrigger: true` 或 `disableOnTrigger: true` / `turnSafeOnTrigger: true`。
- **橡皮擦抹除障碍**
  在 `props` 中放置 `{ id: '...', kind: 'eraser', x, y, w: 54, h: 36, draggable: true }`，并将需要擦除的平台设为 `kind: 'erasable_wall'`。玩家拖动物体经过墨墙时会自动触发沙沙声并抹除。
- **假地板与假门整蛊**
  - 假地板：平台 `kind: 'fake_floor'`（虚线手绘，踩上 0.28 秒后塌陷并可在数秒后复原）。
  - 假尖刺：陷阱 `kind: 'fake_spike'`（看起来像铅笔尖刺，实际不会伤害玩家）。
  - 假门：`fakeDoors: [{ x, y, w: 54, h: 84, isFake: true }]`（靠近会变成尖刺）。
  - 逃跑的门：`door: { ..., runsAway: true, linkedStopTriggerId: 'stop_id' }`。
- **隐藏入口与隐藏关解锁**
  在 `props` 中放置 `kind: 'secret_portal'` 与 `targetLevelId: 'hX'`，配合 `invisibleUntilNear: true`，只有在火柴人靠近时才微弱发亮。

### 3. 注册生效

将新关卡加入 `MAIN_LEVELS` / `HIDDEN_LEVELS` / `EASTER_LEVELS`，`ALL_LEVELS` 与 `LEVEL_MAP` 会自动同步，图鉴、物理引擎与本地存档无需额外修改即可支持。

---

## 二、如何新增火柴人皮肤

1. 打开 `src/data/skins.ts`，向 `SKINS` 数组追加一个 `SkinDef` 对象：

```ts
{
  id: 'emerald_pencil',
  name: '翠绿彩铅',
  description: '清新草稿纸绿色铅笔线条。',
  strokeColor: '#059669',
  secondaryColor: '#34D399',
  accessory: 'scarf', // 'none' | 'scarf' | 'crown' | 'headband' | 'halo'
  unlockHint: '通关自定义关卡解锁',
}
```

2. 若希望通关特定关卡直接发放该皮肤，只需在对应关卡的 `LevelDef` 中设置 `rewardSkinId: 'emerald_pencil'` 即可。
3. 线条渲染器 `src/engine/sketchRenderer.ts` 与皮肤库预览 `src/components/SkinShopModal.tsx` 会自动读取新皮肤配置并实时绘制。
