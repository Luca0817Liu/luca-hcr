import { SkinDef } from '../types/game';

/**
 * 皮肤与角色配置表 (Character, Skin & Perk Registry)
 *
 * 【扩展说明 - 如何新增火柴人角色/皮肤】
 * 1. 在 SKINS 数组末尾追加一个 SkinDef 对象，确保 id 唯一。
 * 2. 设置 strokeColor（线条主色）与 secondaryColor（涂鸦配饰色）。
 * 3. accessory 可选 'none' | 'scarf' | 'crown' | 'headband' | 'halo' | 'ninja' | 'wizard_hat' | 'cat_ears' | 'visor'。
 * 4. 如需绑定通关奖励，在对应关卡的 rewardSkinId 填入此 id 即可。
 */
export const SKINS: SkinDef[] = [
  {
    id: 'classic_ink',
    name: '经典墨线',
    description: '原汁原味的黑线素描火柴人，轻盈干脆。',
    strokeColor: '#18181B',
    secondaryColor: '#D97706',
    accessory: 'none',
    unlockHint: '默认解锁',
    unlockedByDefault: true,
  },
  {
    id: 'cobalt_pen',
    name: '蓝墨钢笔',
    description: '笔记本蓝色中性笔涂鸦，搭配小领巾。',
    strokeColor: '#1D4ED8',
    secondaryColor: '#60A5FA',
    accessory: 'scarf',
    unlockHint: '累计收集 6 颗星星或通关第 2 关',
  },
  {
    id: 'vermilion_chalk',
    name: '朱砂粉笔',
    description: '黑板报红色粉笔质感，头戴疾风发带。',
    strokeColor: '#DC2626',
    secondaryColor: '#F59E0B',
    accessory: 'headband',
    unlockHint: '在竞速模式取得第 1 名或通关第 5 关',
  },
  {
    id: 'ninja_ink',
    name: '夜行墨忍',
    description: '暗夜炭黑水墨忍者，蒙面飘带疾行如风。',
    strokeColor: '#09090B',
    secondaryColor: '#EF4444',
    accessory: 'ninja',
    unlockHint: '通关第 6 关「鼓风机大作战」或累计 10 颗星',
  },
  {
    id: 'wizard_quill',
    name: '鹅毛法师',
    description: '靛蓝羽毛笔绘出的高帽魔法火柴人。',
    strokeColor: '#4338CA',
    secondaryColor: '#F59E0B',
    accessory: 'wizard_hat',
    unlockHint: '通关第 7 关「气球与冰纸迷局」解锁',
  },
  {
    id: 'cat_doodle',
    name: '喵耳涂鸦',
    description: '咖啡色圆珠笔小猫火柴人，自带胡须和猫耳。',
    strokeColor: '#78350F',
    secondaryColor: '#F472B6',
    accessory: 'cat_ears',
    unlockHint: '找到彩蛋 3「猫咪涂鸦基地」解锁',
  },
  {
    id: 'cyber_grid',
    name: '荧光笔侠',
    description: '护目镜加持的松绿荧光笔涂鸦跑者。',
    strokeColor: '#0D9488',
    secondaryColor: '#2DD4BF',
    accessory: 'visor',
    unlockHint: '通关第 8 关「巅峰全道具锦标赛」解锁',
  },
  {
    id: 'chameleon_ink',
    name: '变色幻线',
    description: '跟随行动缓慢流转色调的反套路皮肤。',
    strokeColor: '#0F766E',
    secondaryColor: '#EA580C',
    accessory: 'halo',
    isRainbow: true,
    unlockHint: '通关隐藏关 II「文字反转秘境」解锁',
  },
  {
    id: 'rainbow_chalk',
    name: '全套彩色粉笔',
    description: '集齐五彩粉笔光环与手绘小皇冠的终极涂鸦体。',
    strokeColor: '#7C3AED',
    secondaryColor: '#F59E0B',
    accessory: 'crown',
    isRainbow: true,
    unlockHint: '通关隐藏关 V「终极脑洞关」解锁',
  },
];

export const PERK_INFO = [
  {
    key: 'trail' as const,
    name: '线条拖尾特效',
    desc: '移动与跳跃时在白纸上留下柔和手绘墨迹残影。',
    unlockHint: '通关隐藏关 I「夹层草稿关」自动解锁',
  },
  {
    key: 'shield' as const,
    name: '开局护盾',
    desc: '每关开局自带涂鸦气泡盾，可抵挡 1 次陷阱或尖刺失误。',
    unlockHint: '通关隐藏关 III「陷阱试炼场」自动解锁',
  },
  {
    key: 'speed' as const,
    name: '竞速加速效果',
    desc: '在竞速比赛模式中获得 +12% 奔跑速度加成。',
    unlockHint: '通关隐藏关 IV「竞速捷径赛道」自动解锁',
  },
  {
    key: 'tripleJump' as const,
    name: '三段滞空跳',
    desc: '允许在空中额外起跳一次（共三段跳），轻松挽救失误。',
    unlockHint: '通关隐藏关 VI「失重气球浮空城」自动解锁',
  },
  {
    key: 'magnet' as const,
    name: '粉笔磁铁',
    desc: '自动吸附附近 150px 内的粉笔头与星星。',
    unlockHint: '通关第 7 关「气球与冰纸迷局」自动解锁',
  },
];
