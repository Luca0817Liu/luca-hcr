import { LevelDef } from '../types/game';

/**
 * 关卡定义库 (Level Registry)
 * 包含：5 个主线关卡 + 5 个隐藏脑洞关卡 + 2 个彩蛋小关卡
 *
 * 【扩展说明 - 如何新增一个脑洞关卡】
 * 1. 复制任意 LevelDef 对象，修改唯一的 id、code、indexLabel、title 与 category。
 * 2. worldWidth / worldHeight 为逻辑画布坐标（标准高度 720），所有平台与机关坐标基于左上角原点。
 * 3. 茶叶蛋式解谜机关：
 *    - 在 plaques 中配置 TextPlaqueDef，设置 clickableToken（点击的高亮字）与 action（如 toggle_trigger / erase_word / flip_gravity / stop_door）。
 *    - 通过 triggerId 将文字牌与 platforms/hazards/door 的 linkedTriggerId 关联，即可实现“改字变地形”。
 *    - 在 props 中放 kind: 'eraser' 且 draggable: true，即可让玩家用鼠标/手指拖动橡皮擦抹除 erasable_wall 或陷阱。
 * 4. 在 LEVEL_MAP 与 ALL_LEVELS 中注册后，图鉴与物理引擎会自动支持该关卡。
 */

export const MAIN_LEVELS: LevelDef[] = [
  // =========================================================================
  // MAIN 1: 草稿起步关 (基础跳跃 + 摆锤 + 移动平台 + 隐藏裂缝墙 + 左边界彩蛋)
  // =========================================================================
  {
    id: 'm1',
    code: '01',
    indexLabel: '1 / 12',
    title: '草稿起步关',
    subtitle: '素描纸上的第一跃：移动、二段跳与小心虚线地板',
    category: 'main',
    mode: 'classic',
    worldWidth: 2250,
    worldHeight: 720,
    minX: -180,
    spawn: { x: 110, y: 500 },
    parTimeSec: 28,
    unlockConditionDesc: '初始开放',
    hintText: 'AD/方向键移动，空格二段跳。虚线画的地板踩上去会碎哦！另外…笔记本最左边或高处缝隙似乎藏着什么？',
    platforms: [
      // Left margin extension for Easter Egg A
      { id: 'm1_egg_ground', x: -180, y: 560, w: 180, h: 160, kind: 'solid' },
      // Start ground
      { id: 'm1_g1', x: 0, y: 560, w: 480, h: 160, kind: 'solid' },
      // Stepping platform
      { id: 'm1_p1', x: 540, y: 490, w: 180, h: 24, kind: 'solid' },
      // Fake dashed bridge!
      { id: 'm1_fake1', x: 760, y: 490, w: 150, h: 20, kind: 'fake_floor' },
      // Solid landing after fake bridge
      { id: 'm1_g2', x: 940, y: 520, w: 340, h: 200, kind: 'solid' },
      // High platform leading toward secret crack
      { id: 'm1_high1', x: 960, y: 360, w: 140, h: 20, kind: 'oneway' },
      { id: 'm1_high2', x: 1120, y: 240, w: 180, h: 20, kind: 'solid' },
      // Secret cracked wall high up! (Near x:1260, y:150)
      { id: 'm1_secret_wall', x: 1270, y: 135, w: 28, h: 105, kind: 'secret_crack' },
      // Moving platform across chasm
      { id: 'm1_mov1', x: 1340, y: 460, w: 150, h: 22, kind: 'moving', moveAxis: 'x', moveRange: 190, moveSpeed: 1.5 },
      // Final stretch
      { id: 'm1_g3', x: 1740, y: 480, w: 460, h: 240, kind: 'solid' },
    ],
    hazards: [
      { id: 'm1_spk1', kind: 'spike', x: 350, y: 534, w: 68, h: 26 },
      { id: 'm1_pend1', kind: 'pendulum', x: 1110, y: 380, w: 36, h: 36, pivotX: 1110, pivotY: 260, ropeLength: 175, swingAngle: 0.72, swingSpeed: 2.2 },
      { id: 'm1_spk2', kind: 'spike', x: 1850, y: 454, w: 72, h: 26 },
    ],
    plaques: [
      {
        id: 'm1_sign1',
        x: 150,
        y: 440,
        text: '前方高能，小心脚下',
        alteredText: '其实也没有很高能',
        clickableToken: '小心',
        action: 'toggle_trigger',
        triggerId: 'm1_hint',
        allowDirectClick: true,
      },
    ],
    props: [
      // Secret portal to Hidden Level 1 (unlocked when near secret_crack)
      {
        id: 'm1_to_h1',
        kind: 'secret_portal',
        x: 1235,
        y: 175,
        w: 40,
        h: 60,
        targetLevelId: 'h1',
        invisibleUntilNear: true,
        label: '夹层草稿',
      },
      // Secret portal to Easter Egg A on the far left margin
      {
        id: 'm1_to_e1',
        kind: 'secret_portal',
        x: -145,
        y: 495,
        w: 44,
        h: 64,
        targetLevelId: 'e1',
        invisibleUntilNear: true,
        label: '草稿边角',
      },
    ],
    collectibles: [
      { id: 'm1_c1', kind: 'chalk', x: 384, y: 470 },
      { id: 'm1_c2', kind: 'chalk', x: 630, y: 430 },
      { id: 'm1_s1', kind: 'star', x: 1200, y: 190 },
      { id: 'm1_c3', kind: 'chalk', x: 1480, y: 380 },
      { id: 'm1_s2', kind: 'star', x: 1885, y: 385 },
    ],
    door: { x: 2040, y: 396, w: 54, h: 84 },
  },

  // =========================================================================
  // MAIN 2: 文字解谜关 (茶叶蛋大冒险核心：点击修改文字改规则)
  // =========================================================================
  {
    id: 'm2',
    code: '02',
    indexLabel: '2 / 12',
    title: '文字解谜关',
    subtitle: '茶叶蛋法则：场景里的文字，才是真正的机关开关',
    category: 'main',
    mode: 'puzzle',
    worldWidth: 1720,
    worldHeight: 720,
    spawn: { x: 100, y: 500 },
    parTimeSec: 35,
    unlockConditionDesc: '主线第 2 关',
    hintText: '用鼠标点击（或走近按 E）场景里的文字牌！试着把“不通”变成“通”，把“危险”变成“安全”，或取下锁链上的钥匙。',
    platforms: [
      { id: 'm2_g1', x: 0, y: 560, w: 1720, h: 160, kind: 'solid' },
      // Tall wall blocked by text rule "此路不通"
      { id: 'm2_wall1', x: 470, y: 260, w: 36, h: 300, kind: 'solid', linkedTriggerId: 'm2_open_wall', invertVisibilityOnTrigger: true },
      // Upper balcony for secret text reversal
      { id: 'm2_balcony', x: 180, y: 360, w: 180, h: 20, kind: 'oneway' },
      { id: 'm2_balcony2', x: 980, y: 370, w: 220, h: 20, kind: 'oneway' },
    ],
    hazards: [
      // Spike pit controlled by text "尖刺极度危险" -> click "危险" -> turns harmless!
      {
        id: 'm2_spk_pit',
        kind: 'spike',
        x: 690,
        y: 530,
        w: 250,
        h: 30,
        linkedTriggerId: 'm2_safe_spikes',
        turnSafeOnTrigger: true,
      },
    ],
    plaques: [
      {
        id: 'm2_q1',
        x: 340,
        y: 350,
        text: '前方提示：此路不通',
        alteredText: '前方提示：此路可通！',
        clickableToken: '不',
        action: 'erase_word',
        triggerId: 'm2_open_wall',
        allowDirectClick: true,
      },
      {
        id: 'm2_q2',
        x: 720,
        y: 380,
        text: '警告：尖刺极度危险',
        alteredText: '已改写：尖刺非常安全',
        clickableToken: '危险',
        action: 'toggle_trigger',
        triggerId: 'm2_safe_spikes',
        allowDirectClick: true,
      },
      {
        id: 'm2_q3',
        x: 1260,
        y: 360,
        text: '门的状态：已上锁',
        alteredText: '门的状态：已解锁',
        clickableToken: '上锁',
        action: 'unlock_door',
        triggerId: 'm2_door_open',
        allowDirectClick: true,
      },
      // Hidden trigger plaque for Hidden Level 2!
      {
        id: 'm2_secret_q',
        x: 195,
        y: 270,
        text: '规则：正常秩序',
        alteredText: '规则：已反转',
        clickableToken: '正常',
        action: 'unlock_hidden',
        hiddenLevelId: 'h2',
        allowDirectClick: true,
      },
    ],
    props: [
      // Also provide a draggable key on the upper balcony as an alternate Tea-Egg solution!
      {
        id: 'm2_key',
        kind: 'key',
        x: 1060,
        y: 325,
        w: 38,
        h: 28,
        draggable: true,
        linkedTriggerId: 'm2_door_open',
        label: '钥匙',
      },
    ],
    collectibles: [
      { id: 'm2_c1', kind: 'chalk', x: 265, y: 315 },
      { id: 'm2_c2', kind: 'chalk', x: 815, y: 470 },
      { id: 'm2_s1', kind: 'star', x: 1090, y: 310 },
      { id: 'm2_s2', kind: 'star', x: 1410, y: 475 },
    ],
    door: {
      x: 1520,
      y: 476,
      w: 54,
      h: 84,
      locked: true,
      linkedUnlockTriggerId: 'm2_door_open',
    },
    rewardSkinId: 'cobalt_pen',
  },

  // =========================================================================
  // MAIN 3: 伪装陷阱关 (大量假地板、假门逃跑/变刺、假尖刺真通道)
  // =========================================================================
  {
    id: 'm3',
    code: '03',
    indexLabel: '3 / 12',
    title: '伪装陷阱关',
    subtitle: '眼见不一定为实：假门、假尖刺与连续套路',
    category: 'main',
    mode: 'puzzle',
    worldWidth: 2300,
    worldHeight: 720,
    spawn: { x: 90, y: 500 },
    parTimeSec: 36,
    unlockConditionDesc: '主线第 3 关',
    hintText: '别被“终点在此”骗了！有的尖刺只是画上去吓唬人的，有的看似安全的路却暗藏机关。连续躲过 5 个套路陷阱将触发惊喜。',
    platforms: [
      { id: 'm3_g1', x: 0, y: 560, w: 360, h: 160, kind: 'solid' },
      // Trick 1: Fake bridge followed by solid tiny ledge below
      { id: 'm3_fake_p1', x: 400, y: 520, w: 140, h: 20, kind: 'fake_floor' },
      { id: 'm3_safe_p1', x: 420, y: 600, w: 150, h: 24, kind: 'solid' },
      { id: 'm3_g2', x: 610, y: 540, w: 460, h: 180, kind: 'solid' },
      // Upper path over fake door
      { id: 'm3_up1', x: 870, y: 410, w: 140, h: 20, kind: 'oneway' },
      { id: 'm3_up2', x: 1090, y: 330, w: 160, h: 20, kind: 'solid' },
      // Middle chasm with fake floor & real moving platform
      { id: 'm3_fake_p2', x: 1120, y: 520, w: 150, h: 20, kind: 'fake_floor' },
      { id: 'm3_mov1', x: 1320, y: 470, w: 140, h: 22, kind: 'moving', moveAxis: 'y', moveRange: 130, moveSpeed: 1.7 },
      // Landing with fake spikes!
      { id: 'm3_g3', x: 1540, y: 520, w: 740, h: 200, kind: 'solid' },
      // High fake ceiling that drops or hides real door
      { id: 'm3_roof', x: 1750, y: 310, w: 180, h: 24, kind: 'solid' },
    ],
    hazards: [
      // Trick 2: Falling block when walking under x:740
      { id: 'm3_fall1', kind: 'falling_block', x: 720, y: 240, w: 64, h: 64, isTrickTrap: true },
      // Trick 3: Swinging pendulum
      { id: 'm3_pend1', kind: 'pendulum', x: 1170, y: 250, w: 38, h: 38, pivotX: 1170, pivotY: 160, ropeLength: 165, swingAngle: 0.78, swingSpeed: 2.3, isTrickTrap: true },
      // Trick 4: Spinning gear
      { id: 'm3_gear1', kind: 'gear', x: 1620, y: 465, w: 54, h: 54, spinSpeed: 2.4, isTrickTrap: true },
      // Trick 5: FAKE SPIKES guarding the real door! Looks scary, actually harmless sketch!
      { id: 'm3_fake_spk', kind: 'fake_spike', x: 1840, y: 492, w: 140, h: 28, isTrickTrap: true },
      // Real spike AFTER the door just in case someone overshoots
      { id: 'm3_real_spk', kind: 'spike', x: 2150, y: 494, w: 70, h: 26, isTrickTrap: true },
    ],
    plaques: [
      {
        id: 'm3_sign1',
        x: 840,
        y: 445,
        text: '终点门就在前面 →',
        alteredText: '骗你的！那是假门 ←',
        clickableToken: '前面',
        action: 'toggle_trigger',
        triggerId: 'm3_expose',
        allowDirectClick: true,
      },
      {
        id: 'm3_sign2',
        x: 1810,
        y: 410,
        text: '危险：锋利钢刺（其实是铅笔画的）',
        alteredText: '铅笔刺：踩上去不痛',
        clickableToken: '铅笔画',
        action: 'toggle_trigger',
        triggerId: 'm3_spk_hint',
        allowDirectClick: true,
      },
    ],
    props: [],
    collectibles: [
      { id: 'm3_c1', kind: 'chalk', x: 495, y: 555 },
      { id: 'm3_c2', kind: 'chalk', x: 940, y: 365 },
      { id: 'm3_s1', kind: 'star', x: 1170, y: 280 },
      { id: 'm3_c3', kind: 'chalk', x: 1620, y: 390 },
      { id: 'm3_s2', kind: 'star', x: 1910, y: 445 },
    ],
    // Fake door at x:1000! Approaches turn it into trap/bounce!
    fakeDoors: [
      { x: 990, y: 456, w: 54, h: 84, isFake: true },
    ],
    // Real door is right behind the fake spikes!
    door: { x: 2040, y: 436, w: 54, h: 84 },
  },

  // =========================================================================
  // MAIN 4: 道具互动关 (推箱压开关、拖动橡皮擦抹除墙体/尖刺、拖动木桥、彩蛋入口)
  // =========================================================================
  {
    id: 'm4',
    code: '04',
    indexLabel: '4 / 12',
    title: '道具互动关',
    subtitle: '推箱子、拖木桥，还能拿起橡皮擦抹掉关卡障碍',
    category: 'main',
    mode: 'puzzle',
    worldWidth: 1920,
    worldHeight: 720,
    spawn: { x: 95, y: 500 },
    parTimeSec: 40,
    unlockConditionDesc: '主线第 4 关',
    hintText: '用鼠标或手指直接拖动白纸上的「橡皮擦」去擦掉黑色粗墙！还可以把「箱子」推上压力板，把「木桥」拖到深渊上。',
    platforms: [
      { id: 'm4_g1', x: 0, y: 560, w: 720, h: 160, kind: 'solid' },
      // Shelf holding the draggable Eraser!
      { id: 'm4_shelf', x: 240, y: 390, w: 180, h: 20, kind: 'oneway' },
      // Erasable ink wall blocking path at x:520!
      { id: 'm4_erase_wall', x: 520, y: 350, w: 38, h: 210, kind: 'erasable_wall', label: '可擦除墨墙' },
      // Gap from 720 to 1020 (bridge plank goes here!)
      { id: 'm4_g2', x: 1020, y: 560, w: 900, h: 160, kind: 'solid' },
      // Gate controlled by pressure plate
      { id: 'm4_gate', x: 1380, y: 340, w: 34, h: 220, kind: 'solid', linkedTriggerId: 'm4_plate_open', invertVisibilityOnTrigger: true },
      // Upper balcony for Easter Egg B!
      { id: 'm4_top1', x: 1480, y: 380, w: 130, h: 20, kind: 'oneway' },
      { id: 'm4_top2', x: 1640, y: 260, w: 210, h: 20, kind: 'solid' },
      // Erasable scribble hiding Easter Egg B portal
      { id: 'm4_egg_scribble', x: 1730, y: 170, w: 46, h: 90, kind: 'erasable_wall', label: '涂鸦遮挡' },
    ],
    hazards: [
      { id: 'm4_spk1', kind: 'spike', x: 1220, y: 534, w: 70, h: 26, linkedTriggerId: 'm4_plate_open', disableOnTrigger: true },
    ],
    plaques: [
      {
        id: 'm4_q1',
        x: 240,
        y: 295,
        text: '提示：拖拽橡皮擦，抹除黑色挡路墙',
        alteredText: '提示：拖拽橡皮擦，抹除黑色挡路墙',
        action: 'toggle_trigger',
        triggerId: 'm4_info',
        allowDirectClick: false,
      },
    ],
    props: [
      // Draggable eraser!
      { id: 'm4_eraser', kind: 'eraser', x: 305, y: 342, w: 54, h: 36, draggable: true, label: '橡皮擦' },
      // Draggable bridge plank!
      { id: 'm4_plank', kind: 'bridge_plank', x: 590, y: 420, w: 280, h: 22, draggable: true, label: '手绘木桥' },
      // Pushable/draggable crate for pressure plate
      { id: 'm4_box', kind: 'box', x: 1060, y: 500, w: 54, h: 54, draggable: true },
      // Pressure plate at x:1160
      { id: 'm4_plate', kind: 'plate', x: 1150, y: 548, w: 66, h: 12, linkedTriggerId: 'm4_plate_open' },
      // Easter Egg B portal behind the upper erasable scribble
      {
        id: 'm4_to_e2',
        kind: 'secret_portal',
        x: 1790,
        y: 196,
        w: 44,
        h: 64,
        targetLevelId: 'e2',
        invisibleUntilNear: true,
        label: '空白角落',
      },
    ],
    collectibles: [
      { id: 'm4_c1', kind: 'chalk', x: 330, y: 510 },
      { id: 'm4_c2', kind: 'chalk', x: 870, y: 480 },
      { id: 'm4_s1', kind: 'star', x: 1255, y: 460 },
      { id: 'm4_s2', kind: 'star', x: 1690, y: 210 },
    ],
    door: { x: 1660, y: 476, w: 54, h: 84 },
  },

  // =========================================================================
  // MAIN 5: 综合竞速关 (AI火柴人同场竞速 + 跳跃陷阱 + 隐藏近道解锁隐藏关4)
  // =========================================================================
  {
    id: 'm5',
    code: '05',
    indexLabel: '5 / 12',
    title: '综合竞速关',
    subtitle: '与三位 AI 火柴人同台竞速：硬实力跳跃，还是智取隐藏近道？',
    category: 'main',
    mode: 'race',
    worldWidth: 3250,
    worldHeight: 720,
    spawn: { x: 100, y: 500 },
    parTimeSec: 32,
    unlockConditionDesc: '主线第 5 关',
    hintText: '竞速模式！中路有各种障碍和假地板。仔细看 1100m 附近的「禁止抄近道」牌子——点掉“禁止”就能开启上方极速空中近道！',
    platforms: [
      // Start stretch
      { id: 'm5_g1', x: 0, y: 560, w: 620, h: 160, kind: 'solid' },
      { id: 'm5_p1', x: 680, y: 500, w: 180, h: 22, kind: 'solid' },
      { id: 'm5_g2', x: 920, y: 540, w: 480, h: 180, kind: 'solid' },
      // Shortcut bounce pad (hidden until plaque clicked!)
      { id: 'm5_shortcut_pad', x: 1180, y: 518, w: 76, h: 22, kind: 'bounce', bounceVy: -940, initiallyHidden: true, linkedTriggerId: 'm5_shortcut_open' },
      // Upper shortcut skyway!
      { id: 'm5_sky1', x: 1250, y: 220, w: 480, h: 20, kind: 'solid' },
      { id: 'm5_sky2', x: 1820, y: 220, w: 520, h: 20, kind: 'solid' },
      { id: 'm5_sky_pad', x: 2270, y: 198, w: 68, h: 22, kind: 'bounce', bounceVy: -520 },
      // Lower standard race lane
      { id: 'm5_low1', x: 1470, y: 490, w: 180, h: 22, kind: 'solid' },
      { id: 'm5_fake1', x: 1690, y: 490, w: 130, h: 20, kind: 'fake_floor' },
      { id: 'm5_low2', x: 1850, y: 520, w: 440, h: 200, kind: 'solid' },
      { id: 'm5_mov1', x: 2350, y: 470, w: 160, h: 22, kind: 'moving', moveAxis: 'x', moveRange: 170, moveSpeed: 1.9 },
      // Final sprint
      { id: 'm5_g3', x: 2680, y: 500, w: 570, h: 220, kind: 'solid' },
    ],
    hazards: [
      { id: 'm5_spk1', kind: 'spike', x: 430, y: 534, w: 66, h: 26 },
      { id: 'm5_pend1', kind: 'pendulum', x: 1080, y: 360, w: 36, h: 36, pivotX: 1080, pivotY: 250, ropeLength: 170, swingAngle: 0.65, swingSpeed: 2.1 },
      { id: 'm5_gear1', kind: 'gear', x: 2060, y: 465, w: 52, h: 52, spinSpeed: 2.5 },
      { id: 'm5_spk2', kind: 'spike', x: 2820, y: 474, w: 64, h: 26 },
    ],
    plaques: [
      {
        id: 'm5_q_shortcut',
        x: 1120,
        y: 380,
        text: '赛道规则：禁止抄近道',
        alteredText: '赛道规则：允许抄近道 ↑',
        clickableToken: '禁止',
        action: 'toggle_trigger',
        triggerId: 'm5_shortcut_open',
        allowDirectClick: true,
      },
    ],
    props: [],
    collectibles: [
      { id: 'm5_c1', kind: 'chalk', x: 770, y: 450 },
      { id: 'm5_s1', kind: 'star', x: 1520, y: 170 },
      { id: 'm5_c2', kind: 'chalk', x: 2060, y: 170 },
      { id: 'm5_c3', kind: 'chalk', x: 2060, y: 390 },
      { id: 'm5_s2', kind: 'star', x: 2850, y: 400 },
    ],
    door: { x: 3060, y: 416, w: 54, h: 84 },
    aiRacers: [
      { id: 'ai_1', name: '稳健小蓝', color: '#2563EB', speedMultiplier: 0.94, jumpSkill: 0.92, takesShortcut: false },
      { id: 'ai_2', name: '冲刺小红', color: '#DC2626', speedMultiplier: 1.03, jumpSkill: 0.78, takesShortcut: false },
      { id: 'ai_3', name: '摸鱼小绿', color: '#059669', speedMultiplier: 0.88, jumpSkill: 0.85, takesShortcut: false },
    ],
    rewardSkinId: 'vermilion_chalk',
  },

  // =========================================================================
  // MAIN 6: 鼓风机大作战 (鼓风机、可拖弹簧垫、存档旗帜、Shift 冲刺)
  // =========================================================================
  {
    id: 'm6',
    code: '06',
    indexLabel: '6 / 12',
    title: '鼓风机大作战',
    subtitle: '手绘鼓风机、可拖动弹簧垫与中继存档旗帜',
    category: 'main',
    mode: 'classic',
    worldWidth: 2300,
    worldHeight: 720,
    spawn: { x: 80, y: 500 },
    parTimeSec: 34,
    unlockConditionDesc: '主线第 6 关',
    hintText: '乘着鼓风机气流起飞！用鼠标把「可拖弹簧垫」放到深渊边上，按 Shift/K 冲刺跨越宽沟；逆风时记得点掉风力牌子。',
    platforms: [
      { id: 'm6_g1', x: 0, y: 560, w: 460, h: 160, kind: 'solid' },
      // High secret ledge reachable from upward fan!
      { id: 'm6_secret_top', x: 140, y: 220, w: 150, h: 20, kind: 'solid' },
      // Mid upper deck
      { id: 'm6_u1', x: 480, y: 310, w: 340, h: 24, kind: 'solid' },
      // Checkpoint island
      { id: 'm6_g2', x: 860, y: 540, w: 480, h: 180, kind: 'solid' },
      // Wide gap 1340..1670 (cross with draggable trampoline + dash!)
      { id: 'm6_g3', x: 1670, y: 490, w: 630, h: 230, kind: 'solid' },
    ],
    hazards: [
      { id: 'm6_gear1', kind: 'gear', x: 650, y: 260, w: 50, h: 50, spinSpeed: 2.5 },
      { id: 'm6_spk1', kind: 'spike', x: 1840, y: 464, w: 72, h: 26 },
    ],
    plaques: [
      {
        id: 'm6_q_wind',
        x: 1710,
        y: 340,
        text: '逆风警告：强力吹退中',
        alteredText: '风力关闭：顺畅通行！',
        clickableToken: '吹退中',
        action: 'toggle_trigger',
        triggerId: 'm6_fan_off',
        allowDirectClick: true,
      },
    ],
    props: [
      { id: 'm6_fan_up', kind: 'fan', x: 350, y: 532, w: 66, h: 28, windDir: 'up', windRange: 330, windPower: 2400 },
      { id: 'm6_flag', kind: 'checkpoint', x: 930, y: 492, w: 28, h: 48 },
      { id: 'm6_tramp', kind: 'trampoline_prop', x: 1060, y: 516, w: 76, h: 22, draggable: true },
      { id: 'm6_fan_left', kind: 'fan', x: 2020, y: 416, w: 34, h: 72, windDir: 'left', windRange: 300, windPower: 2200, linkedTriggerId: 'm6_fan_off' },
      { id: 'm6_to_h6', kind: 'secret_portal', x: 185, y: 156, w: 44, h: 64, targetLevelId: 'h6', invisibleUntilNear: true, label: '高空风带' },
    ],
    collectibles: [
      { id: 'm6_c1', kind: 'chalk', x: 382, y: 360 },
      { id: 'm6_s1', kind: 'star', x: 560, y: 260 },
      { id: 'm6_c2', kind: 'chalk', x: 1500, y: 380 },
      { id: 'm6_s2', kind: 'star', x: 1876, y: 390 },
    ],
    door: { x: 2140, y: 406, w: 54, h: 84 },
    rewardSkinId: 'ninja_ink',
  },

  // =========================================================================
  // MAIN 7: 气球与开关迷局 (漂浮气球、切换按钮、猫耳彩蛋入口)
  // =========================================================================
  {
    id: 'm7',
    code: '07',
    indexLabel: '7 / 12',
    title: '气球与开关迷局',
    subtitle: '抓住飘浮涂鸦气球升空，踩下切换按钮搭起隐藏桥',
    category: 'main',
    mode: 'puzzle',
    worldWidth: 2280,
    worldHeight: 720,
    minX: -160,
    spawn: { x: 95, y: 500 },
    parTimeSec: 38,
    unlockConditionDesc: '主线第 7 关',
    hintText: '靠近气球会被轻轻托起飞向高处，也可以直接用鼠标拖拽气球！踩下中岛按钮搭出通路，再把高处的钥匙带给锁住的门。',
    platforms: [
      { id: 'm7_egg_g', x: -160, y: 560, w: 160, h: 160, kind: 'solid' },
      { id: 'm7_g1', x: 0, y: 560, w: 500, h: 160, kind: 'solid' },
      // Mid island
      { id: 'm7_g2', x: 1050, y: 500, w: 440, h: 220, kind: 'solid' },
      // Hidden bridge toggled by switch_button!
      { id: 'm7_bridge', x: 1510, y: 500, w: 260, h: 22, kind: 'solid', initiallyHidden: true, linkedTriggerId: 'm7_bridge_on' },
      // Final island + key balcony
      { id: 'm7_g3', x: 1790, y: 490, w: 490, h: 230, kind: 'solid' },
      { id: 'm7_key_ledge', x: 1840, y: 310, w: 150, h: 20, kind: 'oneway' },
    ],
    hazards: [
      { id: 'm7_pend1', kind: 'pendulum', x: 780, y: 340, w: 36, h: 36, pivotX: 780, pivotY: 200, ropeLength: 175, swingAngle: 0.7, swingSpeed: 2.0 },
    ],
    plaques: [
      {
        id: 'm7_q1',
        x: 1120,
        y: 350,
        text: '提示：踩下按钮即可搭桥',
        alteredText: '提示：桥梁已搭好！',
        clickableToken: '按钮',
        action: 'toggle_trigger',
        triggerId: 'm7_bridge_on',
        allowDirectClick: false,
      },
    ],
    props: [
      { id: 'm7_balloon1', kind: 'balloon', x: 560, y: 460, w: 44, h: 64, draggable: true },
      { id: 'm7_balloon2', kind: 'balloon', x: 1860, y: 400, w: 44, h: 64, draggable: true },
      { id: 'm7_flag', kind: 'checkpoint', x: 1100, y: 452, w: 28, h: 48 },
      { id: 'm7_btn', kind: 'switch_button', x: 1290, y: 484, w: 48, h: 16, linkedTriggerId: 'm7_bridge_on' },
      { id: 'm7_key', kind: 'key', x: 1900, y: 274, w: 38, h: 28, draggable: true, linkedTriggerId: 'm7_door_open', label: '钥匙' },
      { id: 'm7_to_e3', kind: 'secret_portal', x: -120, y: 496, w: 44, h: 64, targetLevelId: 'e3', invisibleUntilNear: true, label: '猫耳涂鸦' },
    ],
    collectibles: [
      { id: 'm7_c1', kind: 'chalk', x: 780, y: 310 },
      { id: 'm7_s1', kind: 'star', x: 1640, y: 430 },
      { id: 'm7_s2', kind: 'star', x: 1915, y: 240 },
    ],
    door: { x: 2130, y: 406, w: 54, h: 84, locked: true, linkedUnlockTriggerId: 'm7_door_open' },
    rewardSkinId: 'wizard_quill',
  },

  // =========================================================================
  // MAIN 8: 巅峰全道具锦标赛 (AI 终极混合竞速)
  // =========================================================================
  {
    id: 'm8',
    code: '08',
    indexLabel: '8 / 12',
    title: '巅峰全道具锦标赛',
    subtitle: '鼓风机、存档旗、开关捷径与 AI 精英同场决战',
    category: 'main',
    mode: 'race',
    worldWidth: 3600,
    worldHeight: 720,
    spawn: { x: 90, y: 500 },
    parTimeSec: 34,
    unlockConditionDesc: '主线第 8 关',
    hintText: '善用鼓风机与 Shift 冲刺拉开距离！中段踩下开关或点击牌子开启上方高速风道，抢先冲过终点门。',
    platforms: [
      { id: 'm8_g1', x: 0, y: 560, w: 740, h: 160, kind: 'solid' },
      { id: 'm8_p1', x: 820, y: 470, w: 220, h: 22, kind: 'solid' },
      { id: 'm8_g2', x: 1110, y: 520, w: 540, h: 200, kind: 'solid' },
      // High shortcut lane
      { id: 'm8_sky1', x: 1450, y: 240, w: 640, h: 22, kind: 'solid' },
      { id: 'm8_sky2', x: 2180, y: 240, w: 460, h: 22, kind: 'solid' },
      // Lower race lane
      { id: 'm8_low1', x: 1730, y: 500, w: 440, h: 220, kind: 'solid' },
      { id: 'm8_mov1', x: 2240, y: 480, w: 180, h: 22, kind: 'moving', moveAxis: 'x', moveRange: 210, moveSpeed: 2.2 },
      { id: 'm8_g3', x: 2660, y: 500, w: 940, h: 220, kind: 'solid' },
    ],
    hazards: [
      { id: 'm8_spk1', kind: 'spike', x: 420, y: 534, w: 64, h: 26 },
      { id: 'm8_gear1', kind: 'gear', x: 1940, y: 445, w: 54, h: 54, spinSpeed: 2.8 },
      { id: 'm8_pend1', kind: 'pendulum', x: 2950, y: 360, w: 36, h: 36, pivotX: 2950, pivotY: 220, ropeLength: 175, swingAngle: 0.75, swingSpeed: 2.4 },
    ],
    plaques: [
      {
        id: 'm8_q_fan',
        x: 1200,
        y: 360,
        text: '高速风道：关闭中',
        alteredText: '高速风道：全速开启 ↑',
        clickableToken: '关闭中',
        action: 'toggle_trigger',
        triggerId: 'm8_fan_on',
        allowDirectClick: true,
      },
    ],
    props: [
      { id: 'm8_fan1', kind: 'fan', x: 640, y: 532, w: 68, h: 28, windDir: 'up', windRange: 240, windPower: 2200 },
      { id: 'm8_flag', kind: 'checkpoint', x: 1160, y: 472, w: 28, h: 48 },
      { id: 'm8_fan_up', kind: 'fan', x: 1380, y: 492, w: 70, h: 28, windDir: 'up', windRange: 320, windPower: 2500 },
      { id: 'm8_fan_right', kind: 'fan', x: 2720, y: 428, w: 34, h: 70, windDir: 'right', windRange: 420, windPower: 2400 },
    ],
    collectibles: [
      { id: 'm8_c1', kind: 'chalk', x: 930, y: 420 },
      { id: 'm8_s1', kind: 'star', x: 1780, y: 185 },
      { id: 'm8_c2', kind: 'chalk', x: 2400, y: 185 },
      { id: 'm8_s2', kind: 'star', x: 3180, y: 420 },
    ],
    door: { x: 3420, y: 416, w: 54, h: 84 },
    aiRacers: [
      { id: 'ai_m8_1', name: '闪电墨墨', color: '#0D9488', speedMultiplier: 1.06, jumpSkill: 0.94, takesShortcut: true },
      { id: 'ai_m8_2', name: '稳健蓝笔', color: '#2563EB', speedMultiplier: 0.99, jumpSkill: 0.96, takesShortcut: false },
      { id: 'ai_m8_3', name: '智谋小橙', color: '#D97706', speedMultiplier: 1.02, jumpSkill: 0.88, takesShortcut: false },
    ],
    rewardSkinId: 'cyber_grid',
  },

  // =========================================================================
  // MAIN 9: 双重开关悬桥 (Harder puzzle + precision)
  // =========================================================================
  {
    id: 'm9',
    code: '09',
    indexLabel: '9 / 12',
    title: '双重开关悬桥',
    subtitle: '解谜升级 · 双重开关交替 + 假地板与摆锤封路',
    category: 'main',
    mode: 'puzzle',
    worldWidth: 2400,
    worldHeight: 720,
    spawn: { x: 80, y: 500 },
    parTimeSec: 36,
    unlockConditionDesc: '通关第 8 关解锁',
    hintText: '踩下按钮 A 升起第一座桥，同时记得避开摆锤，再用文字牌解除第二段激光风墙！',
    platforms: [
      { id: 'm9_g1', x: 0, y: 560, w: 380, h: 160, kind: 'solid' },
      { id: 'm9_f1', x: 460, y: 520, w: 120, h: 22, kind: 'fake_floor' },
      { id: 'm9_g2', x: 660, y: 500, w: 360, h: 220, kind: 'solid' },
      { id: 'm9_br1', x: 1060, y: 500, w: 340, h: 22, kind: 'solid', initiallyHidden: true, linkedTriggerId: 'm9_sw1' },
      { id: 'm9_g3', x: 1450, y: 480, w: 420, h: 240, kind: 'solid' },
      { id: 'm9_up1', x: 1580, y: 310, w: 160, h: 20, kind: 'oneway' },
      { id: 'm9_mov1', x: 1920, y: 450, w: 120, h: 22, kind: 'moving', moveAxis: 'y', moveRange: 120, moveSpeed: 2.3 },
      { id: 'm9_g4', x: 2100, y: 430, w: 300, h: 290, kind: 'solid' },
      { id: 'm9_wall', x: 2140, y: 210, w: 34, h: 220, kind: 'solid', linkedTriggerId: 'm9_open', invertVisibilityOnTrigger: true },
    ],
    hazards: [
      { id: 'm9_g1h', kind: 'gear', x: 520, y: 435, w: 48, h: 48, spinSpeed: 3.1 },
      { id: 'm9_pend1', kind: 'pendulum', x: 1220, y: 350, w: 38, h: 38, pivotX: 1220, pivotY: 200, ropeLength: 175, swingAngle: 0.78, swingSpeed: 2.6 },
      { id: 'm9_spk1', kind: 'spike', x: 1600, y: 454, w: 96, h: 26 },
      { id: 'm9_spk2', kind: 'spike', x: 1740, y: 454, w: 60, h: 26 },
    ],
    plaques: [
      {
        id: 'm9_q1',
        x: 1540,
        y: 210,
        text: '终点铁闸：已封锁',
        alteredText: '终点铁闸：已放行！',
        clickableToken: '封锁',
        action: 'erase_word',
        triggerId: 'm9_open',
        allowDirectClick: true,
      },
    ],
    props: [
      { id: 'm9_btn1', kind: 'switch_button', x: 840, y: 484, w: 46, h: 16, linkedTriggerId: 'm9_sw1' },
      { id: 'm9_flag', kind: 'checkpoint', x: 1490, y: 432, w: 28, h: 48 },
      { id: 'm9_fan', kind: 'fan', x: 1470, y: 452, w: 64, h: 28, windDir: 'up', windRange: 250, windPower: 2450 },
    ],
    collectibles: [
      { id: 'm9_c1', kind: 'chalk', x: 520, y: 380 },
      { id: 'm9_s1', kind: 'star', x: 1220, y: 290 },
      { id: 'm9_s2', kind: 'star', x: 1660, y: 255 },
      { id: 'm9_c2', kind: 'chalk', x: 1980, y: 310 },
    ],
    door: { x: 2290, y: 346, w: 54, h: 84 },
  },

  // =========================================================================
  // MAIN 10: 颠倒齿轮矩阵 (Inverted gravity + tight jumps)
  // =========================================================================
  {
    id: 'm10',
    code: '10',
    indexLabel: '10 / 12',
    title: '颠倒齿轮矩阵',
    subtitle: '重力切换 · 在天花板与高速齿轮之间穿梭',
    category: 'main',
    mode: 'puzzle',
    worldWidth: 2300,
    worldHeight: 720,
    spawn: { x: 80, y: 500 },
    parTimeSec: 34,
    unlockConditionDesc: '通关第 9 关解锁',
    hintText: '用“重力”文字牌在地面与天花板间翻转，小心别掉进上方的虚空！',
    platforms: [
      { id: 'm10_g1', x: 0, y: 560, w: 460, h: 160, kind: 'solid' },
      { id: 'm10_ceil1', x: 360, y: 80, w: 680, h: 36, kind: 'solid' },
      { id: 'm10_mid1', x: 640, y: 420, w: 220, h: 24, kind: 'fake_floor' },
      { id: 'm10_g2', x: 960, y: 520, w: 460, h: 200, kind: 'solid' },
      { id: 'm10_ceil2', x: 1280, y: 90, w: 560, h: 36, kind: 'solid' },
      { id: 'm10_g3', x: 1740, y: 500, w: 560, h: 220, kind: 'solid' },
      { id: 'm10_end_ceil', x: 1960, y: 200, w: 280, h: 30, kind: 'solid' },
    ],
    hazards: [
      { id: 'm10_gear1', kind: 'gear', x: 620, y: 125, w: 54, h: 54, spinSpeed: 3.3 },
      { id: 'm10_spk1', kind: 'spike', x: 1080, y: 494, w: 120, h: 26 },
      { id: 'm10_gear2', kind: 'gear', x: 1520, y: 145, w: 54, h: 54, spinSpeed: -3.4 },
      { id: 'm10_pend1', kind: 'pendulum', x: 1850, y: 310, w: 36, h: 36, pivotX: 1850, pivotY: 160, ropeLength: 175, swingAngle: 0.72, swingSpeed: 2.8 },
    ],
    plaques: [
      {
        id: 'm10_q1',
        x: 240,
        y: 380,
        text: '重力方向：向下',
        alteredText: '重力方向：向上！',
        clickableToken: '向下',
        action: 'flip_gravity',
        allowDirectClick: true,
      },
      {
        id: 'm10_q2',
        x: 980,
        y: 360,
        text: '点此恢复重力',
        alteredText: '重力已恢复向下',
        clickableToken: '恢复',
        action: 'flip_gravity',
        allowDirectClick: true,
      },
    ],
    props: [
      { id: 'm10_flag', kind: 'checkpoint', x: 1010, y: 472, w: 28, h: 48 },
      { id: 'm10_tramp', kind: 'trampoline_prop', x: 1420, y: 496, w: 72, h: 22, draggable: true },
    ],
    collectibles: [
      { id: 'm10_s1', kind: 'star', x: 760, y: 160 },
      { id: 'm10_c1', kind: 'chalk', x: 1200, y: 420 },
      { id: 'm10_s2', kind: 'star', x: 1600, y: 260 },
    ],
    door: { x: 2140, y: 416, w: 54, h: 84 },
  },

  // =========================================================================
  // MAIN 11: 假门连环计 (Anti-trope fake doors + moving trap maze)
  // =========================================================================
  {
    id: 'm11',
    code: '11',
    indexLabel: '11 / 12',
    title: '假门连环计',
    subtitle: '终极反套路 · 三扇门两扇假，真门藏在高空？',
    category: 'main',
    mode: 'puzzle',
    worldWidth: 2200,
    worldHeight: 720,
    spawn: { x: 90, y: 500 },
    parTimeSec: 32,
    unlockConditionDesc: '通关第 10 关解锁',
    hintText: '不要相信地面上任何显眼的门！用气球或弹簧垫飞上右上角的涂鸦云台吧。',
    platforms: [
      { id: 'm11_g1', x: 0, y: 560, w: 2200, h: 160, kind: 'solid' },
      { id: 'm11_p1', x: 380, y: 410, w: 150, h: 22, kind: 'oneway' },
      { id: 'm11_p2', x: 640, y: 310, w: 150, h: 22, kind: 'fake_floor' },
      { id: 'm11_p3', x: 920, y: 290, w: 180, h: 22, kind: 'moving', moveAxis: 'x', moveRange: 180, moveSpeed: 2.3 },
      { id: 'm11_p4', x: 1380, y: 250, w: 220, h: 24, kind: 'solid' },
      { id: 'm11_sky_door', x: 1740, y: 210, w: 340, h: 26, kind: 'solid' },
      { id: 'm11_wall', x: 1780, y: 40, w: 32, h: 170, kind: 'erasable_wall', label: '涂鸦墙' },
    ],
    hazards: [
      { id: 'm11_spk1', kind: 'spike', x: 520, y: 534, w: 96, h: 26 },
      { id: 'm11_fspk', kind: 'fake_spike', x: 860, y: 534, w: 80, h: 26 },
      { id: 'm11_gear1', kind: 'gear', x: 1200, y: 465, w: 54, h: 54, spinSpeed: 3.2 },
      { id: 'm11_pend1', kind: 'pendulum', x: 1520, y: 180, w: 36, h: 36, pivotX: 1520, pivotY: 60, ropeLength: 145, swingAngle: 0.72, swingSpeed: 2.6 },
    ],
    plaques: [
      {
        id: 'm11_q1',
        x: 1340,
        y: 410,
        text: '警告：地面门全是真的',
        alteredText: '真相：地面门全是假的！',
        clickableToken: '真',
        action: 'erase_word',
        triggerId: 'm11_hint',
        allowDirectClick: true,
      },
    ],
    props: [
      { id: 'm11_eraser', kind: 'eraser', x: 1440, y: 208, w: 54, h: 36, draggable: true, label: '橡皮擦' },
      { id: 'm11_balloon', kind: 'balloon', x: 250, y: 430, w: 44, h: 64, draggable: true },
      { id: 'm11_fan', kind: 'fan', x: 1620, y: 532, w: 68, h: 28, windDir: 'up', windRange: 340, windPower: 2500 },
    ],
    collectibles: [
      { id: 'm11_c1', kind: 'chalk', x: 450, y: 350 },
      { id: 'm11_s1', kind: 'star', x: 1010, y: 230 },
      { id: 'm11_s2', kind: 'star', x: 1920, y: 150 },
    ],
    fakeDoors: [
      { x: 1050, y: 476, w: 54, h: 84, isFake: true },
      { x: 1980, y: 476, w: 54, h: 84, isFake: true },
    ],
    door: { x: 1960, y: 126, w: 54, h: 84 },
  },

  // =========================================================================
  // MAIN 12: 终章·大师竞速赛 (4000px Mega AI Race)
  // =========================================================================
  {
    id: 'm12',
    code: '12',
    indexLabel: '12 / 12',
    title: '终章·大师竞速赛',
    subtitle: '超长 4000px 综合赛道 · 与四位高手决战高空捷径',
    category: 'main',
    mode: 'race',
    worldWidth: 4000,
    worldHeight: 720,
    spawn: { x: 80, y: 500 },
    parTimeSec: 26,
    unlockConditionDesc: '通关第 11 关解锁',
    hintText: '配合 Shift/K 冲刺与鼓风机抢占空中赛道，躲开高速摆锤即可甩开对手！',
    platforms: [
      { id: 'm12_g1', x: 0, y: 560, w: 680, h: 160, kind: 'solid' },
      { id: 'm12_b1', x: 740, y: 510, w: 120, h: 24, kind: 'bounce', bounceVy: -820 },
      { id: 'm12_sky1', x: 960, y: 250, w: 540, h: 22, kind: 'solid' },
      { id: 'm12_low1', x: 930, y: 540, w: 680, h: 180, kind: 'solid' },
      { id: 'm12_sky2', x: 1620, y: 220, w: 580, h: 22, kind: 'solid' },
      { id: 'm12_low2', x: 1700, y: 510, w: 520, h: 210, kind: 'solid' },
      { id: 'm12_mov1', x: 2300, y: 460, w: 160, h: 22, kind: 'moving', moveAxis: 'x', moveRange: 210, moveSpeed: 2.6 },
      { id: 'm12_f1', x: 2740, y: 480, w: 150, h: 22, kind: 'fake_floor' },
      { id: 'm12_g3', x: 2980, y: 480, w: 1020, h: 240, kind: 'solid' },
    ],
    hazards: [
      { id: 'm12_spk1', kind: 'spike', x: 420, y: 534, w: 72, h: 26 },
      { id: 'm12_gear1', kind: 'gear', x: 1280, y: 480, w: 56, h: 56, spinSpeed: 3.4 },
      { id: 'm12_pend1', kind: 'pendulum', x: 1880, y: 340, w: 38, h: 38, pivotX: 1880, pivotY: 180, ropeLength: 180, swingAngle: 0.78, swingSpeed: 2.9 },
      { id: 'm12_gear2', kind: 'gear', x: 3250, y: 418, w: 58, h: 58, spinSpeed: -3.5 },
      { id: 'm12_spk2', kind: 'spike', x: 3560, y: 454, w: 80, h: 26 },
    ],
    plaques: [],
    props: [
      { id: 'm12_flag', kind: 'checkpoint', x: 1740, y: 462, w: 28, h: 48 },
      { id: 'm12_fan1', kind: 'fan', x: 2100, y: 482, w: 68, h: 28, windDir: 'up', windRange: 260, windPower: 2500 },
      { id: 'm12_fan_r', kind: 'fan', x: 3040, y: 406, w: 34, h: 72, windDir: 'right', windRange: 440, windPower: 2600 },
    ],
    collectibles: [
      { id: 'm12_c1', kind: 'chalk', x: 1120, y: 195 },
      { id: 'm12_s1', kind: 'star', x: 1920, y: 165 },
      { id: 'm12_s2', kind: 'star', x: 3280, y: 340 },
    ],
    door: { x: 3850, y: 396, w: 54, h: 84 },
    aiRacers: [
      { id: 'ai_m12_1', name: '大师黑笔', color: '#18181B', speedMultiplier: 1.09, jumpSkill: 0.96, takesShortcut: true },
      { id: 'ai_m12_2', name: '赤墨疾风', color: '#DC2626', speedMultiplier: 1.05, jumpSkill: 0.92, takesShortcut: true },
      { id: 'ai_m12_3', name: '湛蓝领跑', color: '#2563EB', speedMultiplier: 1.02, jumpSkill: 0.94, takesShortcut: false },
      { id: 'ai_m12_4', name: '琥珀冲刺', color: '#D97706', speedMultiplier: 0.98, jumpSkill: 0.88, takesShortcut: false },
    ],
  },
];

// =========================================================================
// HELL / NIGHTMARE CHALLENGE PACK (3 Lives Max, High Precision)
// =========================================================================
export const HELL_LEVELS: LevelDef[] = [
  {
    id: 'x1',
    code: 'X1',
    indexLabel: '炼狱 1/5',
    title: '刀尖素描峡谷',
    subtitle: '炼狱挑战 · 限 3 条命 · 极窄跳台与高速齿轮连环',
    category: 'hell',
    mode: 'hell',
    worldWidth: 2200,
    worldHeight: 720,
    spawn: { x: 70, y: 490 },
    parTimeSec: 22,
    maxLives: 3,
    unlockConditionDesc: '随时挑战',
    hintText: '炼狱模式仅有 3 条生命！多利用二段跳滞空与 Shift/K 冲刺精确落点。',
    platforms: [
      { id: 'x1_g1', x: 0, y: 550, w: 260, h: 170, kind: 'solid' },
      { id: 'x1_p1', x: 350, y: 490, w: 92, h: 22, kind: 'solid' },
      { id: 'x1_p2', x: 540, y: 420, w: 86, h: 22, kind: 'fake_floor' },
      { id: 'x1_p3', x: 740, y: 370, w: 96, h: 22, kind: 'solid' },
      { id: 'x1_p4', x: 950, y: 440, w: 110, h: 22, kind: 'moving', moveAxis: 'y', moveRange: 130, moveSpeed: 2.8 },
      { id: 'x1_p5', x: 1180, y: 460, w: 170, h: 24, kind: 'solid' },
      { id: 'x1_p6', x: 1470, y: 390, w: 88, h: 22, kind: 'breakable' },
      { id: 'x1_p7', x: 1680, y: 350, w: 90, h: 22, kind: 'solid' },
      { id: 'x1_end', x: 1900, y: 390, w: 300, h: 330, kind: 'solid' },
    ],
    hazards: [
      { id: 'x1_g_a', kind: 'gear', x: 470, y: 350, w: 52, h: 52, spinSpeed: 3.8 },
      { id: 'x1_spk1', kind: 'spike', x: 760, y: 344, w: 52, h: 26 },
      { id: 'x1_pend1', kind: 'pendulum', x: 1120, y: 290, w: 38, h: 38, pivotX: 1120, pivotY: 140, ropeLength: 170, swingAngle: 0.8, swingSpeed: 3.0 },
      { id: 'x1_g_b', kind: 'gear', x: 1580, y: 310, w: 54, h: 54, spinSpeed: -4.0 },
      { id: 'x1_spk2', kind: 'spike', x: 1940, y: 364, w: 72, h: 26 },
    ],
    plaques: [],
    props: [
      { id: 'x1_flag', kind: 'checkpoint', x: 1210, y: 412, w: 28, h: 48 },
    ],
    collectibles: [
      { id: 'x1_s1', kind: 'star', x: 785, y: 285 },
      { id: 'x1_s2', kind: 'star', x: 1720, y: 270 },
    ],
    door: { x: 2090, y: 306, w: 54, h: 84 },
  },
  {
    id: 'x2',
    code: 'X2',
    indexLabel: '炼狱 2/5',
    title: '碎裂虚线炼狱',
    subtitle: '炼狱挑战 · 限 3 条命 · 连续塌陷桥与落石雨',
    category: 'hell',
    mode: 'hell',
    worldWidth: 2300,
    worldHeight: 720,
    spawn: { x: 70, y: 490 },
    parTimeSec: 20,
    maxLives: 3,
    unlockConditionDesc: '通关炼狱 1 解锁',
    hintText: '不要在任何虚线板上停留超过半秒，一口气冲刺到底！',
    platforms: [
      { id: 'x2_g1', x: 0, y: 550, w: 250, h: 170, kind: 'solid' },
      { id: 'x2_f1', x: 330, y: 500, w: 110, h: 22, kind: 'fake_floor' },
      { id: 'x2_f2', x: 520, y: 450, w: 110, h: 22, kind: 'breakable' },
      { id: 'x2_f3', x: 710, y: 410, w: 110, h: 22, kind: 'fake_floor' },
      { id: 'x2_mid', x: 920, y: 410, w: 200, h: 24, kind: 'solid' },
      { id: 'x2_f4', x: 1210, y: 380, w: 100, h: 22, kind: 'fake_floor' },
      { id: 'x2_f5', x: 1410, y: 330, w: 100, h: 22, kind: 'breakable' },
      { id: 'x2_f6', x: 1620, y: 390, w: 100, h: 22, kind: 'fake_floor' },
      { id: 'x2_f7', x: 1820, y: 440, w: 100, h: 22, kind: 'breakable' },
      { id: 'x2_end', x: 2010, y: 440, w: 290, h: 280, kind: 'solid' },
    ],
    hazards: [
      { id: 'x2_fall1', kind: 'falling_block', x: 430, y: 120, w: 48, h: 48 },
      { id: 'x2_fall2', kind: 'falling_block', x: 740, y: 110, w: 48, h: 48 },
      { id: 'x2_pend1', kind: 'pendulum', x: 1320, y: 240, w: 38, h: 38, pivotX: 1320, pivotY: 110, ropeLength: 160, swingAngle: 0.78, swingSpeed: 3.1 },
      { id: 'x2_fall3', kind: 'falling_block', x: 1650, y: 100, w: 50, h: 50 },
      { id: 'x2_gear1', kind: 'gear', x: 1920, y: 360, w: 52, h: 52, spinSpeed: 3.9 },
    ],
    plaques: [],
    props: [{ id: 'x2_flag', kind: 'checkpoint', x: 960, y: 362, w: 28, h: 48 }],
    collectibles: [
      { id: 'x2_s1', kind: 'star', x: 1020, y: 340 },
      { id: 'x2_s2', kind: 'star', x: 1670, y: 300 },
    ],
    door: { x: 2180, y: 356, w: 54, h: 84 },
  },
  {
    id: 'x3',
    code: 'X3',
    indexLabel: '炼狱 3/5',
    title: '逆风摆锤走廊',
    subtitle: '炼狱挑战 · 限 3 条命 · 强逆风与三连摆锤',
    category: 'hell',
    mode: 'hell',
    worldWidth: 2350,
    worldHeight: 720,
    spawn: { x: 70, y: 490 },
    parTimeSec: 25,
    maxLives: 3,
    unlockConditionDesc: '通关炼狱 2 解锁',
    hintText: '逆风区域必须抓住摆锤离开瞬间使用冲刺穿透！',
    platforms: [
      { id: 'x3_g1', x: 0, y: 550, w: 420, h: 170, kind: 'solid' },
      { id: 'x3_g2', x: 520, y: 500, w: 680, h: 220, kind: 'solid' },
      { id: 'x3_g3', x: 1320, y: 480, w: 640, h: 240, kind: 'solid' },
      { id: 'x3_end', x: 2060, y: 460, w: 290, h: 260, kind: 'solid' },
    ],
    hazards: [
      { id: 'x3_pend1', kind: 'pendulum', x: 700, y: 340, w: 40, h: 40, pivotX: 700, pivotY: 160, ropeLength: 195, swingAngle: 0.72, swingSpeed: 2.9 },
      { id: 'x3_pend2', kind: 'pendulum', x: 960, y: 340, w: 40, h: 40, pivotX: 960, pivotY: 160, ropeLength: 195, swingAngle: 0.72, swingSpeed: -3.1 },
      { id: 'x3_spk1', kind: 'spike', x: 1480, y: 454, w: 120, h: 26 },
      { id: 'x3_pend3', kind: 'pendulum', x: 1760, y: 320, w: 42, h: 42, pivotX: 1760, pivotY: 140, ropeLength: 195, swingAngle: 0.75, swingSpeed: 3.3 },
    ],
    plaques: [],
    props: [
      { id: 'x3_fan_l1', kind: 'fan', x: 1150, y: 426, w: 34, h: 72, windDir: 'left', windRange: 380, windPower: 1850 },
      { id: 'x3_flag', kind: 'checkpoint', x: 1350, y: 432, w: 28, h: 48 },
      { id: 'x3_fan_l2', kind: 'fan', x: 1910, y: 406, w: 34, h: 72, windDir: 'left', windRange: 360, windPower: 1950 },
    ],
    collectibles: [
      { id: 'x3_s1', kind: 'star', x: 830, y: 350 },
      { id: 'x3_s2', kind: 'star', x: 1540, y: 340 },
    ],
    door: { x: 2220, y: 376, w: 54, h: 84 },
  },
  {
    id: 'x4',
    code: 'X4',
    indexLabel: '炼狱 4/5',
    title: '反操重力试炼',
    subtitle: '炼狱挑战 · 限 3 条命 · 左右反转 + 精密跳台',
    category: 'hell',
    mode: 'hell',
    worldWidth: 2100,
    worldHeight: 720,
    spawn: { x: 80, y: 490 },
    parTimeSec: 26,
    maxLives: 3,
    invertControls: true,
    unlockConditionDesc: '通关炼狱 3 解锁',
    hintText: '本关全程左右操作反转！稳住节奏，先在起点适应一下方向。',
    platforms: [
      { id: 'x4_g1', x: 0, y: 550, w: 380, h: 170, kind: 'solid' },
      { id: 'x4_p1', x: 480, y: 490, w: 140, h: 24, kind: 'solid' },
      { id: 'x4_p2', x: 720, y: 420, w: 140, h: 24, kind: 'fake_floor' },
      { id: 'x4_mid', x: 960, y: 460, w: 260, h: 260, kind: 'solid' },
      { id: 'x4_mov', x: 1320, y: 430, w: 130, h: 22, kind: 'moving', moveAxis: 'x', moveRange: 170, moveSpeed: 2.5 },
      { id: 'x4_end', x: 1760, y: 420, w: 340, h: 300, kind: 'solid' },
    ],
    hazards: [
      { id: 'x4_spk1', kind: 'spike', x: 260, y: 524, w: 58, h: 26 },
      { id: 'x4_gear1', kind: 'gear', x: 640, y: 365, w: 52, h: 52, spinSpeed: 3.5 },
      { id: 'x4_spk2', kind: 'spike', x: 1080, y: 434, w: 72, h: 26 },
      { id: 'x4_gear2', kind: 'gear', x: 1620, y: 340, w: 56, h: 56, spinSpeed: -3.7 },
    ],
    plaques: [],
    props: [{ id: 'x4_flag', kind: 'checkpoint', x: 1000, y: 412, w: 28, h: 48 }],
    collectibles: [
      { id: 'x4_s1', kind: 'star', x: 785, y: 330 },
      { id: 'x4_s2', kind: 'star', x: 1480, y: 310 },
    ],
    door: { x: 1970, y: 336, w: 54, h: 84 },
  },
  {
    id: 'x5',
    code: 'X5',
    indexLabel: '炼狱 5/5',
    title: '墨水深渊终审',
    subtitle: '终极炼狱 · 限 2 条命 · 全机关极限串联',
    category: 'hell',
    mode: 'hell',
    worldWidth: 2650,
    worldHeight: 720,
    spawn: { x: 70, y: 490 },
    parTimeSec: 28,
    maxLives: 2,
    unlockConditionDesc: '通关炼狱 4 解锁',
    hintText: '终极挑战仅有 2 条生命！每一步都要结合冲刺、弹簧垫与风道精确落点。',
    platforms: [
      { id: 'x5_g1', x: 0, y: 550, w: 260, h: 170, kind: 'solid' },
      { id: 'x5_b1', x: 350, y: 500, w: 88, h: 22, kind: 'bounce', bounceVy: -820 },
      { id: 'x5_p1', x: 560, y: 320, w: 120, h: 22, kind: 'fake_floor' },
      { id: 'x5_p2', x: 780, y: 370, w: 120, h: 22, kind: 'solid' },
      { id: 'x5_mov1', x: 1000, y: 400, w: 120, h: 22, kind: 'moving', moveAxis: 'y', moveRange: 140, moveSpeed: 3.0 },
      { id: 'x5_mid', x: 1240, y: 420, w: 240, h: 300, kind: 'solid' },
      { id: 'x5_f1', x: 1580, y: 420, w: 110, h: 22, kind: 'breakable' },
      { id: 'x5_p3', x: 1800, y: 350, w: 120, h: 22, kind: 'solid' },
      { id: 'x5_p4', x: 2040, y: 380, w: 110, h: 22, kind: 'fake_floor' },
      { id: 'x5_end', x: 2280, y: 360, w: 370, h: 360, kind: 'solid' },
    ],
    hazards: [
      { id: 'x5_g_a', kind: 'gear', x: 460, y: 290, w: 54, h: 54, spinSpeed: 4.1 },
      { id: 'x5_spk1', kind: 'spike', x: 800, y: 344, w: 60, h: 26 },
      { id: 'x5_pend1', kind: 'pendulum', x: 1170, y: 250, w: 40, h: 40, pivotX: 1170, pivotY: 110, ropeLength: 175, swingAngle: 0.82, swingSpeed: 3.3 },
      { id: 'x5_gear2', kind: 'gear', x: 1690, y: 310, w: 56, h: 56, spinSpeed: -4.2 },
      { id: 'x5_pend2', kind: 'pendulum', x: 2180, y: 220, w: 40, h: 40, pivotX: 2180, pivotY: 90, ropeLength: 165, swingAngle: 0.8, swingSpeed: 3.4 },
      { id: 'x5_spk2', kind: 'spike', x: 2340, y: 334, w: 80, h: 26 },
    ],
    plaques: [],
    props: [
      { id: 'x5_flag', kind: 'checkpoint', x: 1280, y: 372, w: 28, h: 48 },
      { id: 'x5_fan_u', kind: 'fan', x: 1380, y: 392, w: 64, h: 28, windDir: 'up', windRange: 260, windPower: 2500 },
    ],
    collectibles: [
      { id: 'x5_s1', kind: 'star', x: 620, y: 240 },
      { id: 'x5_s2', kind: 'star', x: 1860, y: 270 },
    ],
    door: { x: 2520, y: 276, w: 54, h: 84 },
  },
];

// =========================================================================
// SPEEDRUN / COUNTDOWN ESCAPE PACK (Real Time Limits!)
// =========================================================================
export const SPEEDRUN_LEVELS: LevelDef[] = [
  {
    id: 't1',
    code: 'T1',
    indexLabel: '限时 1/4',
    title: '草稿纸燃烧倒计时',
    subtitle: '限时逃生 · 18 秒内穿过弹簧与尖刺阵冲向出口',
    category: 'speedrun',
    mode: 'speedrun',
    worldWidth: 2600,
    worldHeight: 720,
    spawn: { x: 60, y: 500 },
    parTimeSec: 12,
    timeLimitSec: 18,
    unlockConditionDesc: '随时挑战',
    hintText: '不要停下！按住向右 + 跳跃与冲刺，利用右侧顺风加速穿过出口。',
    platforms: [
      { id: 't1_g1', x: 0, y: 560, w: 680, h: 160, kind: 'solid' },
      { id: 't1_b1', x: 740, y: 520, w: 120, h: 24, kind: 'bounce', bounceVy: -790 },
      { id: 't1_g2', x: 960, y: 420, w: 580, h: 300, kind: 'solid' },
      { id: 't1_f1', x: 1620, y: 420, w: 180, h: 22, kind: 'fake_floor' },
      { id: 't1_g3', x: 1880, y: 440, w: 720, h: 280, kind: 'solid' },
    ],
    hazards: [
      { id: 't1_spk1', kind: 'spike', x: 400, y: 534, w: 72, h: 26 },
      { id: 't1_spk2', kind: 'spike', x: 1220, y: 394, w: 80, h: 26 },
      { id: 't1_gear1', kind: 'gear', x: 2150, y: 375, w: 54, h: 54, spinSpeed: 3.2 },
    ],
    plaques: [],
    props: [
      { id: 't1_fan_r1', kind: 'fan', x: 1000, y: 348, w: 34, h: 72, windDir: 'right', windRange: 440, windPower: 2500 },
      { id: 't1_fan_r2', kind: 'fan', x: 1920, y: 368, w: 34, h: 72, windDir: 'right', windRange: 420, windPower: 2600 },
    ],
    collectibles: [
      { id: 't1_c1', kind: 'chalk', x: 800, y: 310 },
      { id: 't1_s1', kind: 'star', x: 1710, y: 330 },
    ],
    door: { x: 2470, y: 356, w: 54, h: 84 },
  },
  {
    id: 't2',
    code: 'T2',
    indexLabel: '限时 2/4',
    title: '极速风道逃生',
    subtitle: '限时逃生 · 22 秒内穿过高低风道与碎裂桥',
    category: 'speedrun',
    mode: 'speedrun',
    worldWidth: 2950,
    worldHeight: 720,
    spawn: { x: 60, y: 500 },
    parTimeSec: 15,
    timeLimitSec: 22,
    unlockConditionDesc: '通关限时 1 解锁',
    hintText: '踩到第一个弹簧后立即向右冲刺，跳过下层的慢速绕路！',
    platforms: [
      { id: 't2_g1', x: 0, y: 560, w: 520, h: 160, kind: 'solid' },
      { id: 't2_sky1', x: 620, y: 310, w: 560, h: 22, kind: 'solid' },
      { id: 't2_low1', x: 620, y: 540, w: 680, h: 180, kind: 'solid' },
      { id: 't2_f1', x: 1290, y: 310, w: 160, h: 22, kind: 'fake_floor' },
      { id: 't2_sky2', x: 1540, y: 280, w: 460, h: 22, kind: 'solid' },
      { id: 't2_low2', x: 1460, y: 520, w: 640, h: 200, kind: 'solid' },
      { id: 't2_end', x: 2220, y: 450, w: 730, h: 270, kind: 'solid' },
    ],
    hazards: [
      { id: 't2_gear1', kind: 'gear', x: 960, y: 245, w: 48, h: 48, spinSpeed: 3.4 },
      { id: 't2_spk1', kind: 'spike', x: 1080, y: 514, w: 96, h: 26 },
      { id: 't2_pend1', kind: 'pendulum', x: 2450, y: 310, w: 38, h: 38, pivotX: 2450, pivotY: 160, ropeLength: 175, swingAngle: 0.78, swingSpeed: 2.9 },
    ],
    plaques: [],
    props: [
      { id: 't2_fan_u', kind: 'fan', x: 420, y: 532, w: 68, h: 28, windDir: 'up', windRange: 300, windPower: 2700 },
      { id: 't2_fan_r', kind: 'fan', x: 1580, y: 208, w: 34, h: 72, windDir: 'right', windRange: 380, windPower: 2700 },
      { id: 't2_fan_r2', kind: 'fan', x: 2260, y: 378, w: 34, h: 72, windDir: 'right', windRange: 500, windPower: 2800 },
    ],
    collectibles: [
      { id: 't2_s1', kind: 'star', x: 1370, y: 240 },
      { id: 't2_s2', kind: 'star', x: 2560, y: 360 },
    ],
    door: { x: 2820, y: 366, w: 54, h: 84 },
  },
  {
    id: 't3',
    code: 'T3',
    indexLabel: '限时 3/4',
    title: '秒表解谜闪电战',
    subtitle: '限时逃生 · 24 秒内点开文字锁并冲向终点',
    category: 'speedrun',
    mode: 'speedrun',
    worldWidth: 2500,
    worldHeight: 720,
    spawn: { x: 70, y: 500 },
    parTimeSec: 16,
    timeLimitSec: 24,
    unlockConditionDesc: '通关限时 2 解锁',
    hintText: '跑动时直接用鼠标或手指点击前方的文字牌，省下停步时间！',
    platforms: [
      { id: 't3_g1', x: 0, y: 560, w: 620, h: 160, kind: 'solid' },
      { id: 't3_wall1', x: 560, y: 360, w: 34, h: 200, kind: 'solid', linkedTriggerId: 't3_w1', invertVisibilityOnTrigger: true },
      { id: 't3_g2', x: 720, y: 510, w: 720, h: 210, kind: 'solid' },
      { id: 't3_wall2', x: 1380, y: 310, w: 34, h: 200, kind: 'solid', linkedTriggerId: 't3_w2', invertVisibilityOnTrigger: true },
      { id: 't3_f1', x: 1540, y: 490, w: 180, h: 22, kind: 'fake_floor' },
      { id: 't3_end', x: 1820, y: 470, w: 680, h: 250, kind: 'solid' },
    ],
    hazards: [
      { id: 't3_spk1', kind: 'spike', x: 960, y: 484, w: 80, h: 26 },
      { id: 't3_gear1', kind: 'gear', x: 1990, y: 405, w: 54, h: 54, spinSpeed: 3.5 },
    ],
    plaques: [
      {
        id: 't3_q1',
        x: 280,
        y: 390,
        text: '1号门禁：关闭',
        alteredText: '1号门禁：放行！',
        clickableToken: '关闭',
        action: 'erase_word',
        triggerId: 't3_w1',
        allowDirectClick: true,
      },
      {
        id: 't3_q2',
        x: 1020,
        y: 340,
        text: '2号门禁：关闭',
        alteredText: '2号门禁：放行！',
        clickableToken: '关闭',
        action: 'erase_word',
        triggerId: 't3_w2',
        allowDirectClick: true,
      },
    ],
    props: [
      { id: 't3_fan_r', kind: 'fan', x: 1860, y: 398, w: 34, h: 72, windDir: 'right', windRange: 440, windPower: 2700 },
    ],
    collectibles: [
      { id: 't3_s1', kind: 'star', x: 1120, y: 410 },
      { id: 't3_s2', kind: 'star', x: 2150, y: 370 },
    ],
    door: { x: 2370, y: 386, w: 54, h: 84 },
  },
  {
    id: 't4',
    code: 'T4',
    indexLabel: '限时 4/4',
    title: '极限冲刺大逃亡',
    subtitle: '终极限时 · 26 秒征服 3400px 连续机关长道',
    category: 'speedrun',
    mode: 'speedrun',
    worldWidth: 3400,
    worldHeight: 720,
    spawn: { x: 60, y: 500 },
    parTimeSec: 19,
    timeLimitSec: 26,
    unlockConditionDesc: '通关限时 3 解锁',
    hintText: '全程保持最高速，利用每段弹簧与顺风，失误也可以快速二段跳补救！',
    platforms: [
      { id: 't4_g1', x: 0, y: 560, w: 560, h: 160, kind: 'solid' },
      { id: 't4_b1', x: 640, y: 520, w: 120, h: 24, kind: 'bounce', bounceVy: -820 },
      { id: 't4_g2', x: 860, y: 400, w: 620, h: 320, kind: 'solid' },
      { id: 't4_f1', x: 1580, y: 410, w: 130, h: 22, kind: 'fake_floor' },
      { id: 't4_f2', x: 1800, y: 380, w: 130, h: 22, kind: 'breakable' },
      { id: 't4_g3', x: 2020, y: 420, w: 620, h: 300, kind: 'solid' },
      { id: 't4_b2', x: 2710, y: 420, w: 120, h: 24, kind: 'bounce', bounceVy: -820 },
      { id: 't4_end', x: 2920, y: 350, w: 480, h: 370, kind: 'solid' },
    ],
    hazards: [
      { id: 't4_spk1', kind: 'spike', x: 340, y: 534, w: 64, h: 26 },
      { id: 't4_pend1', kind: 'pendulum', x: 1180, y: 260, w: 38, h: 38, pivotX: 1180, pivotY: 120, ropeLength: 170, swingAngle: 0.78, swingSpeed: 3.1 },
      { id: 't4_gear1', kind: 'gear', x: 2300, y: 355, w: 54, h: 54, spinSpeed: 3.8 },
      { id: 't4_spk2', kind: 'spike', x: 3060, y: 324, w: 72, h: 26 },
    ],
    plaques: [],
    props: [
      { id: 't4_fan_r1', kind: 'fan', x: 900, y: 328, w: 34, h: 72, windDir: 'right', windRange: 480, windPower: 2800 },
      { id: 't4_fan_r2', kind: 'fan', x: 2060, y: 348, w: 34, h: 72, windDir: 'right', windRange: 480, windPower: 2800 },
    ],
    collectibles: [
      { id: 't4_s1', kind: 'star', x: 1645, y: 330 },
      { id: 't4_s2', kind: 'star', x: 2770, y: 240 },
    ],
    door: { x: 3270, y: 266, w: 54, h: 84 },
  },
];

export const HIDDEN_LEVELS: LevelDef[] = [
  // =========================================================================
  // HIDDEN 1: 夹层草稿关 (解锁线条拖尾特效)
  // =========================================================================
  {
    id: 'h1',
    code: 'H1',
    indexLabel: '隐·1',
    title: '夹层草稿关',
    subtitle: '隐藏关 I · 笔记本页面夹缝里的窄台精准跳跃',
    category: 'hidden',
    mode: 'classic',
    worldWidth: 1800,
    worldHeight: 720,
    spawn: { x: 90, y: 500 },
    parTimeSec: 26,
    unlockConditionDesc: '在第 1 关找到高处隐藏裂缝墙体进入',
    hintText: '在极窄的草稿横线上保持节奏，利用二段跳和反弹垫抵达夹层终点。',
    platforms: [
      { id: 'h1_g1', x: 30, y: 560, w: 180, h: 30, kind: 'solid' },
      { id: 'h1_n1', x: 280, y: 490, w: 95, h: 18, kind: 'solid' },
      { id: 'h1_n2', x: 455, y: 415, w: 95, h: 18, kind: 'solid' },
      { id: 'h1_n3', x: 640, y: 340, w: 90, h: 18, kind: 'breakable' },
      { id: 'h1_mov', x: 820, y: 380, w: 110, h: 18, kind: 'moving', moveAxis: 'x', moveRange: 180, moveSpeed: 1.9 },
      { id: 'h1_n4', x: 1120, y: 460, w: 100, h: 18, kind: 'bounce', bounceVy: -760 },
      { id: 'h1_n5', x: 1320, y: 240, w: 110, h: 18, kind: 'solid' },
      { id: 'h1_end', x: 1520, y: 320, w: 220, h: 26, kind: 'solid' },
    ],
    hazards: [
      { id: 'h1_gear1', kind: 'gear', x: 970, y: 290, w: 50, h: 50, spinSpeed: 2.8 },
      { id: 'h1_pend1', kind: 'pendulum', x: 1410, y: 190, w: 34, h: 34, pivotX: 1410, pivotY: 90, ropeLength: 130, swingAngle: 0.7, swingSpeed: 2.4 },
    ],
    plaques: [],
    props: [],
    collectibles: [
      { id: 'h1_c1', kind: 'chalk', x: 325, y: 445 },
      { id: 'h1_s1', kind: 'star', x: 685, y: 280 },
      { id: 'h1_s2', kind: 'star', x: 1375, y: 185 },
    ],
    door: { x: 1620, y: 236, w: 54, h: 84 },
  },

  // =========================================================================
  // HIDDEN 2: 文字反转秘境 (解锁变色皮肤)
  // =========================================================================
  {
    id: 'h2',
    code: 'H2',
    indexLabel: '隐·2',
    title: '文字反转秘境',
    subtitle: '隐藏关 II · 重力倒置与左右反转的脑洞世界',
    category: 'hidden',
    mode: 'puzzle',
    worldWidth: 1680,
    worldHeight: 720,
    spawn: { x: 100, y: 180 },
    gravityDir: -1,
    invertControls: true,
    parTimeSec: 32,
    unlockConditionDesc: '在第 2 关触发隐藏文字“规则：正常秩序 → 反转”',
    hintText: '一切都反过来了！天花板才是地板，A/D 键也是反的。点击牌子把规则一个个正过来吧！',
    platforms: [
      // Ceiling platforms (gravity starts -1!)
      { id: 'h2_ceil1', x: 0, y: 40, w: 1680, h: 50, kind: 'solid' },
      { id: 'h2_floor1', x: 0, y: 630, w: 1680, h: 90, kind: 'solid' },
      { id: 'h2_mid1', x: 520, y: 360, w: 240, h: 22, kind: 'solid' },
      { id: 'h2_mid2', x: 1020, y: 360, w: 240, h: 22, kind: 'solid' },
      { id: 'h2_wall', x: 860, y: 90, w: 34, h: 540, kind: 'erasable_wall', label: '反转屏障' },
    ],
    hazards: [
      { id: 'h2_spk_top', kind: 'spike', x: 600, y: 90, w: 120, h: 26 },
      { id: 'h2_spk_bot', kind: 'spike', x: 1120, y: 604, w: 110, h: 26 },
    ],
    plaques: [
      {
        id: 'h2_q_ctrl',
        x: 210,
        y: 160,
        text: '操控：左右反转中',
        alteredText: '操控：已恢复正常',
        clickableToken: '反转中',
        action: 'flip_controls',
        allowDirectClick: true,
      },
      {
        id: 'h2_q_grav',
        x: 560,
        y: 260,
        text: '重力：向上倒置',
        alteredText: '重力：向下正常',
        clickableToken: '向上倒置',
        action: 'flip_gravity',
        allowDirectClick: true,
      },
    ],
    props: [
      { id: 'h2_eraser', kind: 'eraser', x: 620, y: 315, w: 54, h: 36, draggable: true, label: '橡皮擦' },
    ],
    collectibles: [
      { id: 'h2_c1', kind: 'chalk', x: 400, y: 140 },
      { id: 'h2_s1', kind: 'star', x: 1140, y: 300 },
      { id: 'h2_s2', kind: 'star', x: 1460, y: 550 },
    ],
    door: { x: 1520, y: 546, w: 54, h: 84 },
    rewardSkinId: 'chameleon_ink',
  },

  // =========================================================================
  // HIDDEN 3: 陷阱试炼场 (解锁开局护盾)
  // =========================================================================
  {
    id: 'h3',
    code: 'H3',
    indexLabel: '隐·3',
    title: '陷阱试炼场',
    subtitle: '隐藏关 III · 识破连环套路的极速反应考验',
    category: 'hidden',
    mode: 'classic',
    worldWidth: 2150,
    worldHeight: 720,
    spawn: { x: 90, y: 500 },
    parTimeSec: 30,
    unlockConditionDesc: '在第 3 关一命连续躲过 5 个套路陷阱',
    hintText: '不要急着冲！观察假地板、落石与摆锤的节奏。',
    platforms: [
      { id: 'h3_g1', x: 0, y: 560, w: 320, h: 160, kind: 'solid' },
      { id: 'h3_f1', x: 370, y: 520, w: 120, h: 20, kind: 'fake_floor' },
      { id: 'h3_p1', x: 540, y: 470, w: 150, h: 20, kind: 'solid' },
      { id: 'h3_p2', x: 750, y: 430, w: 140, h: 20, kind: 'breakable' },
      { id: 'h3_g2', x: 950, y: 520, w: 420, h: 200, kind: 'solid' },
      { id: 'h3_mov', x: 1440, y: 460, w: 140, h: 22, kind: 'moving', moveAxis: 'x', moveRange: 190, moveSpeed: 2.2 },
      { id: 'h3_g3', x: 1800, y: 490, w: 340, h: 230, kind: 'solid' },
    ],
    hazards: [
      { id: 'h3_fall1', kind: 'falling_block', x: 1060, y: 200, w: 68, h: 68 },
      { id: 'h3_pend1', kind: 'pendulum', x: 1240, y: 240, w: 40, h: 40, pivotX: 1240, pivotY: 140, ropeLength: 180, swingAngle: 0.85, swingSpeed: 2.6 },
      { id: 'h3_gear1', kind: 'gear', x: 1580, y: 360, w: 56, h: 56, spinSpeed: 3.1 },
      { id: 'h3_fake_spk', kind: 'fake_spike', x: 1860, y: 462, w: 100, h: 28 },
    ],
    plaques: [],
    props: [],
    collectibles: [
      { id: 'h3_c1', kind: 'chalk', x: 615, y: 410 },
      { id: 'h3_s1', kind: 'star', x: 1240, y: 460 },
      { id: 'h3_s2', kind: 'star', x: 1910, y: 405 },
    ],
    fakeDoors: [{ x: 1300, y: 436, w: 54, h: 84, isFake: true }],
    door: { x: 2010, y: 406, w: 54, h: 84 },
  },

  // =========================================================================
  // HIDDEN 4: 竞速捷径赛道 (解锁比赛加速效果)
  // =========================================================================
  {
    id: 'h4',
    code: 'H4',
    indexLabel: '隐·4',
    title: '竞速捷径赛道',
    subtitle: '隐藏关 IV · 精英 AI 同屏较量，寻找双层传送近道',
    category: 'hidden',
    mode: 'race',
    worldWidth: 3400,
    worldHeight: 720,
    spawn: { x: 90, y: 500 },
    parTimeSec: 27,
    unlockConditionDesc: '在第 5 关走隐藏近道并顺利通关',
    hintText: '高处藏着一对涂鸦传送门，抢在红色冲刺 AI 之前跃入传送阵！',
    platforms: [
      { id: 'h4_g1', x: 0, y: 560, w: 520, h: 160, kind: 'solid' },
      { id: 'h4_pad1', x: 420, y: 538, w: 72, h: 22, kind: 'bounce', bounceVy: -820 },
      { id: 'h4_top1', x: 520, y: 260, w: 320, h: 20, kind: 'solid' },
      { id: 'h4_low1', x: 600, y: 520, w: 540, h: 200, kind: 'solid' },
      { id: 'h4_mov1', x: 1200, y: 480, w: 160, h: 22, kind: 'moving', moveAxis: 'x', moveRange: 200, moveSpeed: 2.3 },
      { id: 'h4_low2', x: 1580, y: 520, w: 680, h: 200, kind: 'solid' },
      { id: 'h4_top2', x: 2280, y: 260, w: 400, h: 20, kind: 'solid' },
      { id: 'h4_low3', x: 2350, y: 500, w: 350, h: 220, kind: 'solid' },
      { id: 'h4_end', x: 2780, y: 490, w: 620, h: 230, kind: 'solid' },
    ],
    hazards: [
      { id: 'h4_spk1', kind: 'spike', x: 830, y: 494, w: 70, h: 26 },
      { id: 'h4_gear1', kind: 'gear', x: 1920, y: 465, w: 56, h: 56, spinSpeed: 3.0 },
      { id: 'h4_pend1', kind: 'pendulum', x: 2520, y: 310, w: 38, h: 38, pivotX: 2520, pivotY: 200, ropeLength: 165, swingAngle: 0.72, swingSpeed: 2.5 },
    ],
    plaques: [],
    props: [
      { id: 'h4_tp1', kind: 'teleporter', x: 740, y: 196, w: 44, h: 64, targetX: 2340, targetY: 190, label: '极速传送' },
    ],
    collectibles: [
      { id: 'h4_c1', kind: 'chalk', x: 640, y: 210 },
      { id: 'h4_s1', kind: 'star', x: 2480, y: 200 },
      { id: 'h4_s2', kind: 'star', x: 2940, y: 420 },
    ],
    door: { x: 3200, y: 406, w: 54, h: 84 },
    aiRacers: [
      { id: 'ai_h1', name: '极速赤墨', color: '#DC2626', speedMultiplier: 1.07, jumpSkill: 0.9, takesShortcut: false },
      { id: 'ai_h2', name: '稳重蓝笔', color: '#2563EB', speedMultiplier: 1.0, jumpSkill: 0.96, takesShortcut: false },
      { id: 'ai_h3', name: '灵巧金线', color: '#D97706', speedMultiplier: 1.02, jumpSkill: 0.88, takesShortcut: true },
    ],
  },

  // =========================================================================
  // HIDDEN 5: 终极脑洞关 (逃跑的大门 + 文字改写 + 橡皮擦综合谜题)
  // =========================================================================
  {
    id: 'h5',
    code: 'H5',
    indexLabel: '隐·5',
    title: '终极脑洞关',
    subtitle: '隐藏关 V · 一扇会逃跑的终点门，和它背后的终极整蛊',
    category: 'hidden',
    mode: 'puzzle',
    worldWidth: 1900,
    worldHeight: 720,
    spawn: { x: 90, y: 500 },
    parTimeSec: 45,
    unlockConditionDesc: '通关全部 5 个主线关卡后自动解锁',
    hintText: '这扇门长了脚，靠近就会逃跑！把牌子上的“长脚逃跑”改掉，或者直接把橡皮擦拖过去抹掉门前障碍吧！',
    platforms: [
      { id: 'h5_g1', x: 0, y: 560, w: 1900, h: 160, kind: 'solid' },
      { id: 'h5_up1', x: 380, y: 410, w: 200, h: 20, kind: 'oneway' },
      { id: 'h5_up2', x: 860, y: 340, w: 220, h: 20, kind: 'solid' },
      { id: 'h5_wall', x: 1180, y: 300, w: 36, h: 260, kind: 'erasable_wall', label: '终极黑墙' },
    ],
    hazards: [
      { id: 'h5_fake_spk', kind: 'fake_spike', x: 580, y: 532, w: 120, h: 28 },
      { id: 'h5_pend1', kind: 'pendulum', x: 1020, y: 240, w: 36, h: 36, pivotX: 1020, pivotY: 130, ropeLength: 150, swingAngle: 0.65, swingSpeed: 2.2 },
    ],
    plaques: [
      {
        id: 'h5_q_stop_door',
        x: 890,
        y: 250,
        text: '终点门属性：长脚逃跑',
        alteredText: '终点门属性：乖乖站好！',
        clickableToken: '逃跑',
        action: 'stop_door',
        triggerId: 'h5_door_stopped',
        allowDirectClick: true,
      },
      {
        id: 'h5_q_unlock',
        x: 410,
        y: 320,
        text: '门锁状态：封印中',
        alteredText: '门锁状态：已解封',
        clickableToken: '封印',
        action: 'unlock_door',
        triggerId: 'h5_door_unlocked',
        allowDirectClick: true,
      },
    ],
    props: [
      { id: 'h5_eraser', kind: 'eraser', x: 190, y: 515, w: 54, h: 36, draggable: true, label: '橡皮擦' },
    ],
    collectibles: [
      { id: 'h5_c1', kind: 'chalk', x: 480, y: 365 },
      { id: 'h5_s1', kind: 'star', x: 970, y: 290 },
      { id: 'h5_s2', kind: 'star', x: 1540, y: 480 },
    ],
    door: {
      x: 1550,
      y: 476,
      w: 54,
      h: 84,
      locked: true,
      runsAway: true,
      linkedUnlockTriggerId: 'h5_door_unlocked',
      linkedStopTriggerId: 'h5_door_stopped',
    },
    rewardSkinId: 'rainbow_chalk',
  },

  // =========================================================================
  // HIDDEN 6: 失重气球浮空城 (解锁三段滞空跳)
  // =========================================================================
  {
    id: 'h6',
    code: 'H6',
    indexLabel: '隐·6',
    title: '失重气球浮空城',
    subtitle: '隐藏关 VI · 驾驭鼓风机与气球穿越高空浮岛',
    category: 'hidden',
    mode: 'classic',
    worldWidth: 2050,
    worldHeight: 720,
    spawn: { x: 90, y: 500 },
    parTimeSec: 32,
    unlockConditionDesc: '在第 6 关乘鼓风机登上高处隐藏风道入口',
    hintText: '利用气球缓慢升空、鼓风机加速，在空中存档旗保存后稳步跳向终点。',
    platforms: [
      { id: 'h6_g1', x: 30, y: 560, w: 260, h: 40, kind: 'solid' },
      { id: 'h6_i1', x: 640, y: 340, w: 200, h: 22, kind: 'solid' },
      { id: 'h6_i2', x: 1120, y: 420, w: 220, h: 24, kind: 'solid' },
      { id: 'h6_end', x: 1700, y: 310, w: 280, h: 30, kind: 'solid' },
    ],
    hazards: [
      { id: 'h6_gear1', kind: 'gear', x: 960, y: 290, w: 54, h: 54, spinSpeed: 2.9 },
      { id: 'h6_pend1', kind: 'pendulum', x: 1520, y: 260, w: 36, h: 36, pivotX: 1520, pivotY: 130, ropeLength: 175, swingAngle: 0.72, swingSpeed: 2.3 },
    ],
    plaques: [],
    props: [
      { id: 'h6_b1', kind: 'balloon', x: 380, y: 470, w: 44, h: 64, draggable: true },
      { id: 'h6_flag', kind: 'checkpoint', x: 1160, y: 372, w: 28, h: 48 },
      { id: 'h6_fan1', kind: 'fan', x: 1260, y: 392, w: 68, h: 28, windDir: 'up', windRange: 300, windPower: 2500 },
      { id: 'h6_b2', kind: 'balloon', x: 1420, y: 320, w: 44, h: 64, draggable: true },
    ],
    collectibles: [
      { id: 'h6_c1', kind: 'chalk', x: 400, y: 360 },
      { id: 'h6_s1', kind: 'star', x: 740, y: 280 },
      { id: 'h6_s2', kind: 'star', x: 1760, y: 250 },
    ],
    door: { x: 1880, y: 226, w: 54, h: 84 },
  },
];

export const EASTER_LEVELS: LevelDef[] = [
  // =========================================================================
  // EASTER EGG A: 反向起跑线
  // =========================================================================
  {
    id: 'e1',
    code: 'E1',
    indexLabel: '彩蛋·1',
    title: '反向起跑线',
    subtitle: '彩蛋小关 · 谁说一定要往右走？',
    category: 'easter',
    mode: 'puzzle',
    worldWidth: 1280,
    worldHeight: 720,
    spawn: { x: 520, y: 500 },
    parTimeSec: 15,
    unlockConditionDesc: '在第 1 关往最左侧笔记本装订线外探索',
    hintText: '右边是根本过不去的超级尖刺阵，试试抹掉左边的「假墙」字样！',
    platforms: [
      { id: 'e1_g1', x: 40, y: 560, w: 1200, h: 160, kind: 'solid' },
      { id: 'e1_fake_wall', x: 300, y: 360, w: 36, h: 200, kind: 'solid', linkedTriggerId: 'e1_open_left', invertVisibilityOnTrigger: true },
    ],
    hazards: [
      { id: 'e1_wall_spk', kind: 'spike', x: 760, y: 530, w: 420, h: 30 },
    ],
    plaques: [
      {
        id: 'e1_q1',
        x: 360,
        y: 410,
        text: '左边绝对没有出口',
        alteredText: '左边其实就有出口！',
        clickableToken: '没有',
        action: 'erase_word',
        triggerId: 'e1_open_left',
        allowDirectClick: true,
      },
    ],
    props: [],
    collectibles: [
      { id: 'e1_s1', kind: 'star', x: 210, y: 495 },
    ],
    fakeDoors: [{ x: 1180, y: 476, w: 54, h: 84, isFake: true }],
    door: { x: 110, y: 476, w: 54, h: 84 },
  },

  // =========================================================================
  // EASTER EGG B: 橡皮擦的复仇
  // =========================================================================
  {
    id: 'e2',
    code: 'E2',
    indexLabel: '彩蛋·2',
    title: '橡皮擦的复仇',
    subtitle: '彩蛋小关 · 抹掉支撑台，让目标自己掉下来',
    category: 'easter',
    mode: 'puzzle',
    worldWidth: 1280,
    worldHeight: 720,
    spawn: { x: 200, y: 500 },
    parTimeSec: 15,
    unlockConditionDesc: '在第 4 关高台擦除涂鸦进入隐藏传送点',
    hintText: '木桥和橡皮擦都可以直接拖拽！擦掉终点门底下的高台吧。',
    platforms: [
      { id: 'e2_g1', x: 60, y: 560, w: 1160, h: 160, kind: 'solid' },
      { id: 'e2_pedestal', x: 840, y: 310, w: 160, h: 250, kind: 'erasable_wall', label: '可擦高台' },
    ],
    hazards: [],
    plaques: [
      {
        id: 'e2_q1',
        x: 420,
        y: 350,
        text: '门在高台上？那就把高台擦掉吧！',
        alteredText: '门在高台上？那就把高台擦掉吧！',
        action: 'toggle_trigger',
        triggerId: 'e2_info',
        allowDirectClick: false,
      },
    ],
    props: [
      { id: 'e2_eraser', kind: 'eraser', x: 350, y: 515, w: 54, h: 36, draggable: true, label: '橡皮擦' },
    ],
    collectibles: [
      { id: 'e2_s1', kind: 'star', x: 920, y: 250 },
    ],
    door: { x: 893, y: 226, w: 54, h: 84 },
  },

  // =========================================================================
  // EASTER EGG C: 猫咪涂鸦基地 (解锁喵耳涂鸦皮肤)
  // =========================================================================
  {
    id: 'e3',
    code: 'E3',
    indexLabel: '彩蛋·3',
    title: '猫咪涂鸦基地',
    subtitle: '彩蛋小关 · 把“禁止撸猫”改写即可开门并解锁猫耳皮肤',
    category: 'easter',
    mode: 'puzzle',
    worldWidth: 1280,
    worldHeight: 720,
    spawn: { x: 180, y: 500 },
    parTimeSec: 18,
    unlockConditionDesc: '在第 7 关往最左侧纸张边缘探索发现',
    hintText: '点掉牌子上的“禁止”，并用可拖动弹簧垫跳上猫窝领星星！',
    platforms: [
      { id: 'e3_g1', x: 40, y: 560, w: 1200, h: 160, kind: 'solid' },
      { id: 'e3_shelf', x: 520, y: 320, w: 240, h: 20, kind: 'oneway' },
    ],
    hazards: [],
    plaques: [
      {
        id: 'e3_q1',
        x: 360,
        y: 420,
        text: '基地规定：禁止撸猫',
        alteredText: '基地规定：疯狂撸猫！',
        clickableToken: '禁止',
        action: 'unlock_door',
        triggerId: 'e3_open',
        allowDirectClick: true,
      },
    ],
    props: [
      { id: 'e3_tramp', kind: 'trampoline_prop', x: 420, y: 536, w: 76, h: 22, draggable: true },
    ],
    collectibles: [
      { id: 'e3_s1', kind: 'star', x: 600, y: 265 },
      { id: 'e3_s2', kind: 'star', x: 680, y: 265 },
    ],
    door: { x: 1060, y: 476, w: 54, h: 84, locked: true, linkedUnlockTriggerId: 'e3_open' },
    rewardSkinId: 'cat_doodle',
  },
];

export const REVERSE_LEVELS: LevelDef[] = [
  {
    id: 'rev1',
    code: 'REV-1',
    indexLabel: '倒装·1',
    title: '谁说要往右走',
    subtitle: '倒装跑酷 · 右边是假门，真正的终点在最左边',
    category: 'main',
    mode: 'reverse',
    worldWidth: 1600,
    worldHeight: 720,
    spawn: { x: 1320, y: 496 },
    parTimeSec: 22,
    unlockConditionDesc: '初始解锁',
    hintText: '往左走！你右边那扇门只是摆设。',
    platforms: [
      { id: 'rv1_g1', x: 0, y: 560, w: 1600, h: 40, kind: 'solid' },
      { id: 'rv1_p1', x: 1020, y: 440, w: 180, h: 24, kind: 'solid' },
      { id: 'rv1_p2', x: 700, y: 380, w: 200, h: 24, kind: 'moving', moveAxis: 'y', moveRange: 55, moveSpeed: 1.8 },
      { id: 'rv1_p3', x: 380, y: 460, w: 160, h: 24, kind: 'bounce', bounceVy: 760 },
      { id: 'rv1_p4', x: 190, y: 330, w: 150, h: 24, kind: 'oneway' },
      { id: 'rv1_fake', x: 540, y: 560, w: 110, h: 24, kind: 'fake_floor' },
    ],
    hazards: [
      { id: 'rv1_s1', kind: 'spike', x: 860, y: 534, w: 72, h: 26 },
      { id: 'rv1_s2', kind: 'fake_spike', x: 260, y: 534, w: 72, h: 26 },
      { id: 'rv1_pend', kind: 'pendulum', x: 640, y: 340, w: 36, h: 36, pivotX: 640, pivotY: 200, ropeLength: 170, swingAngle: 0.68, swingSpeed: 2.3 },
    ],
    plaques: [
      {
        id: 'rv1_q1',
        x: 1170,
        y: 410,
        text: '终点在右边 →',
        alteredText: '骗你的，在左边 ←',
        clickableToken: '右边',
        action: 'toggle_trigger',
        triggerId: 'rv1_t',
        allowDirectClick: true,
      },
    ],
    props: [
      { id: 'rv1_chk', kind: 'checkpoint', x: 760, y: 512, w: 28, h: 48 },
    ],
    collectibles: [
      { id: 'rv1_c1', kind: 'chalk', x: 1110, y: 390 },
      { id: 'rv1_c2', kind: 'star', x: 790, y: 310 },
      { id: 'rv1_c3', kind: 'chalk', x: 260, y: 270 },
    ],
    door: { x: 80, y: 476, w: 54, h: 84 },
    fakeDoors: [
      { x: 1460, y: 476, w: 54, h: 84, isFake: true },
    ],
  },
  {
    id: 'rev2',
    code: 'REV-2',
    indexLabel: '倒装·2',
    title: '镜像键盘大乱斗',
    subtitle: '倒装跑酷 · 左右按键彻底互换，脑子先打个结',
    category: 'main',
    mode: 'reverse',
    worldWidth: 1850,
    worldHeight: 720,
    spawn: { x: 90, y: 496 },
    invertControls: true,
    parTimeSec: 26,
    unlockConditionDesc: '初始解锁',
    hintText: '方向键反过来了，或者点一下牌子里的“混乱”试试！',
    platforms: [
      { id: 'rv2_g1', x: 0, y: 560, w: 620, h: 40, kind: 'solid' },
      { id: 'rv2_p1', x: 690, y: 480, w: 180, h: 24, kind: 'solid' },
      { id: 'rv2_p2', x: 940, y: 420, w: 200, h: 24, kind: 'moving', moveAxis: 'x', moveRange: 80, moveSpeed: 2.0 },
      { id: 'rv2_g2', x: 1220, y: 500, w: 630, h: 40, kind: 'solid' },
      { id: 'rv2_p3', x: 1420, y: 380, w: 150, h: 24, kind: 'bounce', bounceVy: 720 },
    ],
    hazards: [
      { id: 'rv2_s1', kind: 'spike', x: 370, y: 534, w: 72, h: 26 },
      { id: 'rv2_g1_hz', kind: 'gear', x: 1030, y: 340, w: 46, h: 46, spinSpeed: 3.4 },
      { id: 'rv2_s2', kind: 'spike', x: 1560, y: 474, w: 72, h: 26 },
    ],
    plaques: [
      {
        id: 'rv2_q1',
        x: 200,
        y: 390,
        text: '当前手感：混乱',
        alteredText: '当前手感：正常',
        clickableToken: '混乱',
        action: 'flip_controls',
        allowDirectClick: true,
      },
    ],
    props: [
      { id: 'rv2_chk', kind: 'checkpoint', x: 1280, y: 452, w: 28, h: 48 },
    ],
    collectibles: [
      { id: 'rv2_c1', kind: 'chalk', x: 780, y: 425 },
      { id: 'rv2_c2', kind: 'star', x: 1040, y: 270 },
      { id: 'rv2_c3', kind: 'chalk', x: 1495, y: 290 },
    ],
    door: { x: 1710, y: 416, w: 54, h: 84 },
  },
];

export const BETRAY_LEVELS: LevelDef[] = [
  {
    id: 'lie1',
    code: 'LIE-1',
    indexLabel: '整蛊·1',
    title: '全员撒谎草稿',
    subtitle: '骗你没商量 · 尖刺是假的，牌子是反的，别轻信眼睛',
    category: 'main',
    mode: 'betray',
    worldWidth: 1850,
    worldHeight: 720,
    spawn: { x: 90, y: 496 },
    parTimeSec: 20,
    unlockConditionDesc: '初始解锁',
    hintText: '那排吓人的尖刺其实只是画上去的，大胆踩！反而是“安全牌”千万别信。',
    platforms: [
      { id: 'li1_g1', x: 0, y: 560, w: 540, h: 40, kind: 'solid' },
      { id: 'li1_f1', x: 540, y: 560, w: 180, h: 24, kind: 'fake_floor' },
      { id: 'li1_g2', x: 720, y: 560, w: 480, h: 40, kind: 'solid' },
      { id: 'li1_p1', x: 520, y: 430, w: 200, h: 24, kind: 'oneway' },
      { id: 'li1_g3', x: 1200, y: 560, w: 650, h: 40, kind: 'solid' },
      { id: 'li1_wall', x: 1480, y: 390, w: 30, h: 170, kind: 'solid', linkedTriggerId: 'li1_open', invertVisibilityOnTrigger: true },
    ],
    hazards: [
      // All scary spikes right ahead are harmless doodles!
      { id: 'li1_fs1', kind: 'fake_spike', x: 250, y: 534, w: 160, h: 26 },
      { id: 'li1_fs2', kind: 'fake_spike', x: 860, y: 534, w: 180, h: 26 },
      // Real falling block disguised under the "安全" path
      { id: 'li1_fb1', kind: 'falling_block', x: 1260, y: 180, w: 64, h: 44, isTrickTrap: true },
    ],
    plaques: [
      {
        id: 'li1_q1',
        x: 200,
        y: 350,
        text: '前面很安全，千万别跳',
        alteredText: '哈哈其实是假地板！',
        clickableToken: '安全',
        action: 'toggle_trigger',
        triggerId: 'li1_t1',
        allowDirectClick: true,
      },
      {
        id: 'li1_q2',
        x: 1120,
        y: 350,
        text: '绝对不要点这里',
        alteredText: '真听话，墙消失啦！',
        clickableToken: '不要',
        action: 'toggle_trigger',
        triggerId: 'li1_open',
        allowDirectClick: true,
      },
    ],
    props: [],
    collectibles: [
      { id: 'li1_c1', kind: 'chalk', x: 330, y: 500 },
      { id: 'li1_c2', kind: 'star', x: 620, y: 365 },
      { id: 'li1_c3', kind: 'chalk', x: 950, y: 500 },
    ],
    door: { x: 1680, y: 476, w: 54, h: 84 },
  },
  {
    id: 'lie2',
    code: 'LIE-2',
    indexLabel: '整蛊·2',
    title: '会逃跑的终点门',
    subtitle: '骗你没商量 · 靠近就溜走，追不到就用脑子留住它',
    category: 'main',
    mode: 'betray',
    worldWidth: 2100,
    worldHeight: 720,
    spawn: { x: 90, y: 496 },
    parTimeSec: 25,
    unlockConditionDesc: '初始解锁',
    hintText: '真门会跑路！点牌子上的“跑路”把它定住。',
    platforms: [
      { id: 'li2_g1', x: 0, y: 560, w: 2100, h: 40, kind: 'solid' },
      { id: 'li2_p1', x: 420, y: 430, w: 180, h: 24, kind: 'solid' },
      { id: 'li2_p2', x: 880, y: 360, w: 200, h: 24, kind: 'oneway' },
      { id: 'li2_p3', x: 1320, y: 430, w: 180, h: 24, kind: 'solid' },
    ],
    hazards: [
      { id: 'li2_fs1', kind: 'fake_spike', x: 620, y: 534, w: 96, h: 26 },
      { id: 'li2_s1', kind: 'spike', x: 1120, y: 534, w: 72, h: 26 },
    ],
    plaques: [
      {
        id: 'li2_q1',
        x: 900,
        y: 260,
        text: '终点门正在：跑路',
        alteredText: '终点门正在：发呆',
        clickableToken: '跑路',
        action: 'stop_door',
        triggerId: 'li2_stop',
        allowDirectClick: true,
      },
    ],
    props: [
      { id: 'li2_chk', kind: 'checkpoint', x: 760, y: 512, w: 28, h: 48 },
    ],
    collectibles: [
      { id: 'li2_c1', kind: 'chalk', x: 510, y: 370 },
      { id: 'li2_c2', kind: 'star', x: 980, y: 295 },
      { id: 'li2_c3', kind: 'chalk', x: 1410, y: 370 },
    ],
    door: { x: 1620, y: 476, w: 54, h: 84, runsAway: true, linkedStopTriggerId: 'li2_stop' },
    fakeDoors: [
      { x: 480, y: 346, w: 54, h: 84, isFake: true },
      { x: 1380, y: 346, w: 54, h: 84, isFake: true },
    ],
  },
];

export const ZERO_G_LEVELS: LevelDef[] = [
  {
    id: 'zg1',
    code: 'ZG-1',
    indexLabel: '失重·1',
    title: '每4秒翻一次天',
    subtitle: '失重翻车 · 重力自动上下倒转，天花板也是赛道',
    category: 'main',
    mode: 'zero_g',
    worldWidth: 2000,
    worldHeight: 720,
    spawn: { x: 90, y: 496 },
    autoFlipGravitySec: 4,
    parTimeSec: 25,
    unlockConditionDesc: '初始解锁',
    hintText: '每隔 4 秒重力会自动反转，提前站到没有尖刺的位置！',
    platforms: [
      { id: 'zg1_floor', x: 0, y: 580, w: 2000, h: 40, kind: 'solid' },
      { id: 'zg1_ceil', x: 0, y: 90, w: 2000, h: 40, kind: 'solid' },
      { id: 'zg1_m1', x: 460, y: 340, w: 200, h: 24, kind: 'solid' },
      { id: 'zg1_m2', x: 960, y: 380, w: 220, h: 24, kind: 'solid' },
      { id: 'zg1_m3', x: 1460, y: 320, w: 200, h: 24, kind: 'solid' },
    ],
    hazards: [
      { id: 'zg1_s1', kind: 'spike', x: 520, y: 554, w: 96, h: 26 },
      { id: 'zg1_s2', kind: 'spike', x: 1020, y: 130, w: 120, h: 26 },
      { id: 'zg1_s3', kind: 'spike', x: 1510, y: 554, w: 108, h: 26 },
      { id: 'zg1_g1', kind: 'gear', x: 800, y: 310, w: 48, h: 48, spinSpeed: 2.8 },
    ],
    plaques: [],
    props: [
      { id: 'zg1_chk', kind: 'checkpoint', x: 860, y: 532, w: 28, h: 48 },
    ],
    collectibles: [
      { id: 'zg1_c1', kind: 'chalk', x: 560, y: 280 },
      { id: 'zg1_c2', kind: 'star', x: 1070, y: 320 },
      { id: 'zg1_c3', kind: 'chalk', x: 1560, y: 240 },
    ],
    door: { x: 1840, y: 496, w: 54, h: 84 },
  },
  {
    id: 'zg2',
    code: 'ZG-2',
    indexLabel: '失重·2',
    title: '天花板才是路',
    subtitle: '失重翻车 · 开局倒立，每 3.2 秒天地颠倒一次',
    category: 'main',
    mode: 'zero_g',
    worldWidth: 2300,
    worldHeight: 720,
    spawn: { x: 90, y: 180 },
    gravityDir: -1,
    autoFlipGravitySec: 3.2,
    parTimeSec: 28,
    unlockConditionDesc: '初始解锁',
    hintText: '顺着重力节奏在地板和天花板之间来回起跳！',
    platforms: [
      { id: 'zg2_floor', x: 0, y: 580, w: 2300, h: 40, kind: 'solid' },
      { id: 'zg2_ceil', x: 0, y: 90, w: 2300, h: 40, kind: 'solid' },
      { id: 'zg2_p1', x: 380, y: 330, w: 180, h: 24, kind: 'moving', moveAxis: 'y', moveRange: 80, moveSpeed: 2.0 },
      { id: 'zg2_p2', x: 840, y: 360, w: 220, h: 24, kind: 'solid' },
      { id: 'zg2_p3', x: 1340, y: 300, w: 190, h: 24, kind: 'solid' },
      { id: 'zg2_p4', x: 1760, y: 380, w: 180, h: 24, kind: 'solid' },
    ],
    hazards: [
      { id: 'zg2_s1', kind: 'spike', x: 360, y: 130, w: 120, h: 26 },
      { id: 'zg2_s2', kind: 'spike', x: 760, y: 554, w: 140, h: 26 },
      { id: 'zg2_s3', kind: 'spike', x: 1260, y: 130, w: 140, h: 26 },
      { id: 'zg2_s4', kind: 'spike', x: 1680, y: 554, w: 140, h: 26 },
      { id: 'zg2_g1', kind: 'gear', x: 1120, y: 330, w: 48, h: 48, spinSpeed: 3.4 },
      { id: 'zg2_g2', kind: 'gear', x: 1580, y: 310, w: 48, h: 48, spinSpeed: -3.2 },
    ],
    plaques: [],
    props: [
      { id: 'zg2_chk', kind: 'checkpoint', x: 930, y: 312, w: 28, h: 48 },
    ],
    collectibles: [
      { id: 'zg2_c1', kind: 'chalk', x: 470, y: 260 },
      { id: 'zg2_c2', kind: 'star', x: 950, y: 220 },
      { id: 'zg2_c3', kind: 'chalk', x: 1435, y: 240 },
      { id: 'zg2_c4', kind: 'star', x: 1850, y: 310 },
    ],
    door: { x: 2140, y: 496, w: 54, h: 84 },
  },
];

export const ALL_LEVELS: LevelDef[] = [
  ...MAIN_LEVELS,
  ...HELL_LEVELS,
  ...SPEEDRUN_LEVELS,
  ...REVERSE_LEVELS,
  ...BETRAY_LEVELS,
  ...ZERO_G_LEVELS,
  ...HIDDEN_LEVELS,
  ...EASTER_LEVELS,
];

export const LEVEL_MAP: Record<string, LevelDef> = Object.fromEntries(
  ALL_LEVELS.map((lvl) => [lvl.id, lvl])
);
