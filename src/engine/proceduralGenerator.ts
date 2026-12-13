import {
  CollectibleDef,
  HazardDef,
  LevelDef,
  PlatformDef,
  PropDef,
} from '../types/game';

/** Simple deterministic PRNG for daily & seeded random levels */
export function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getTodaySeed(): { seed: number; dateStr: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const dateStr = `${y}-${m}-${d}`;
  let hash = 2166136261;
  for (let i = 0; i < dateStr.length; i++) {
    hash ^= dateStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return { seed: hash >>> 0, dateStr };
}

export interface GeneratedChunk {
  platforms: PlatformDef[];
  hazards: HazardDef[];
  props: PropDef[];
  collectibles: CollectibleDef[];
  nextX: number;
  lastY: number;
}

/**
 * Generates a single playable, increasingly hard sketchbook chunk for Endless mode
 * and Daily/Random level generation.
 */
export function generateChunk(
  startX: number,
  prevY: number,
  chunkIndex: number,
  rng: () => number,
  difficultyTier: number // 0 = easy, 1 = medium, 2 = hard, 3+ = nightmare
): GeneratedChunk {
  const platforms: PlatformDef[] = [];
  const hazards: HazardDef[] = [];
  const props: PropDef[] = [];
  const collectibles: CollectibleDef[] = [];

  const pid = (suffix: string) => `pg_${chunkIndex}_${suffix}_${Math.floor(rng() * 9999)}`;
  const clampedBaseY = Math.max(300, Math.min(560, prevY));

  // Choose chunk archetype weighted by difficultyTier
  const roll = rng();
  const hardBias = Math.min(0.45, difficultyTier * 0.12);

  if (roll < 0.22) {
    // Archetype 1: Spike Gap Sprint with Chalk Arc
    const gap = Math.round(115 + rng() * 55 + difficultyTier * 14);
    const platW = Math.round(230 + rng() * 90);
    const targetY = Math.max(320, Math.min(560, clampedBaseY + (rng() - 0.5) * 90));
    platforms.push({
      id: pid('s1'),
      x: startX + gap,
      y: targetY,
      w: platW,
      h: 26,
      kind: 'solid',
    });
    hazards.push({
      id: pid('sp1'),
      kind: rng() < 0.18 ? 'fake_spike' : 'spike',
      x: startX + gap + platW * 0.4,
      y: targetY - 26,
      w: Math.round(48 + difficultyTier * 12),
      h: 26,
    });
    collectibles.push({
      id: pid('c1'),
      kind: rng() < 0.2 ? 'star' : 'chalk',
      x: startX + gap * 0.5,
      y: Math.min(clampedBaseY, targetY) - 65,
    });
    if (difficultyTier >= 2) {
      hazards.push({
        id: pid('g1'),
        kind: 'gear',
        x: startX + gap + platW - 58,
        y: targetY - 68,
        w: 44,
        h: 44,
        spinSpeed: 2.6 + difficultyTier * 0.5,
      });
    }
    return {
      platforms,
      hazards,
      props,
      collectibles,
      nextX: startX + gap + platW,
      lastY: targetY,
    };
  }

  if (roll < 0.42 + hardBias * 0.3) {
    // Archetype 2: Collapsing Fake Floor Bridge
    const count = 2 + (difficultyTier >= 1 ? 1 : 0) + (difficultyTier >= 3 ? 1 : 0);
    let cx = startX + 95;
    let cy = clampedBaseY;
    for (let i = 0; i < count; i++) {
      const fw = Math.round(105 + rng() * 35);
      cy = Math.max(300, Math.min(550, cy + (rng() - 0.5) * 60));
      platforms.push({
        id: pid(`ff_${i}`),
        x: cx,
        y: cy,
        w: fw,
        h: 22,
        kind: i % 2 === 0 ? 'fake_floor' : 'breakable',
      });
      if (i === Math.floor(count / 2)) {
        collectibles.push({
          id: pid(`c_ff_${i}`),
          kind: 'chalk',
          x: cx + fw / 2,
          y: cy - 52,
        });
      }
      cx += fw + Math.round(80 + rng() * 45);
    }
    // Safe landing island
    platforms.push({
      id: pid('land'),
      x: cx,
      y: cy,
      w: 150,
      h: 26,
      kind: 'solid',
    });
    return {
      platforms,
      hazards,
      props,
      collectibles,
      nextX: cx + 150,
      lastY: cy,
    };
  }

  if (roll < 0.62) {
    // Archetype 3: Pendulum + Moving Platform Gauntlet
    const movX = startX + 100;
    const movY = Math.max(340, Math.min(520, clampedBaseY - 20));
    platforms.push({
      id: pid('mov'),
      x: movX,
      y: movY,
      w: 130,
      h: 22,
      kind: 'moving',
      moveAxis: rng() < 0.5 ? 'x' : 'y',
      moveRange: 80 + difficultyTier * 15,
      moveSpeed: 1.7 + difficultyTier * 0.35,
    });
    const endX = movX + 275;
    const endY = Math.max(320, Math.min(540, movY + (rng() - 0.5) * 50));
    platforms.push({
      id: pid('end'),
      x: endX,
      y: endY,
      w: 190,
      h: 26,
      kind: 'solid',
    });
    hazards.push({
      id: pid('pend'),
      kind: 'pendulum',
      x: movX + 190,
      y: endY - 90,
      w: 36,
      h: 36,
      pivotX: movX + 190,
      pivotY: Math.max(90, endY - 240),
      ropeLength: 155,
      swingAngle: 0.7 + Math.min(0.25, difficultyTier * 0.06),
      swingSpeed: 2.1 + difficultyTier * 0.4,
    });
    collectibles.push({
      id: pid('star'),
      kind: 'star',
      x: movX + 190,
      y: endY - 125,
    });
    return {
      platforms,
      hazards,
      props,
      collectibles,
      nextX: endX + 190,
      lastY: endY,
    };
  }

  if (roll < 0.8) {
    // Archetype 4: Wind Fan Updraft + High Platform
    const lowX = startX + 90;
    const lowY = Math.max(460, Math.min(560, clampedBaseY + 30));
    platforms.push({
      id: pid('fanbase'),
      x: lowX,
      y: lowY,
      w: 120,
      h: 26,
      kind: 'solid',
    });
    props.push({
      id: pid('fan'),
      kind: 'fan',
      x: lowX + 26,
      y: lowY - 28,
      w: 68,
      h: 28,
      windDir: 'up',
      windPower: 2550,
      windRange: 270,
    });
    const highY = Math.max(250, lowY - 165);
    const highX = lowX + 180;
    platforms.push({
      id: pid('high'),
      x: highX,
      y: highY,
      w: 200,
      h: 24,
      kind: 'solid',
    });
    if (difficultyTier >= 1) {
      hazards.push({
        id: pid('high_g'),
        kind: 'gear',
        x: highX + 82,
        y: highY - 46,
        w: 44,
        h: 44,
        spinSpeed: 2.5 + difficultyTier * 0.5,
      });
    }
    collectibles.push({
      id: pid('c_fan'),
      kind: 'chalk',
      x: lowX + 60,
      y: lowY - 140,
    });
    return {
      platforms,
      hazards,
      props,
      collectibles,
      nextX: highX + 200,
      lastY: highY,
    };
  }

  // Archetype 5: Bounce Pad + Floating Balloon Over Spike Pit
  const padX = startX + 90;
  const padY = Math.max(420, Math.min(550, clampedBaseY + 10));
  platforms.push({
    id: pid('bpad'),
    x: padX,
    y: padY,
    w: 96,
    h: 24,
    kind: 'bounce',
    bounceVy: -820,
  });
  props.push({
    id: pid('bln'),
    kind: 'balloon',
    x: padX + 185,
    y: padY - 120,
    w: 42,
    h: 62,
    draggable: true,
  });
  const endX = padX + 310;
  const endY = Math.max(300, padY - 90);
  platforms.push({
    id: pid('bend'),
    x: endX,
    y: endY,
    w: 180,
    h: 26,
    kind: 'solid',
  });
  if (difficultyTier >= 1) {
    hazards.push({
      id: pid('bspk'),
      kind: 'spike',
      x: endX + 45,
      y: endY - 26,
      w: 52,
      h: 26,
    });
  }
  collectibles.push({
    id: pid('cs'),
    kind: 'star',
    x: padX + 205,
    y: padY - 175,
  });
  return {
    platforms,
    hazards,
    props,
    collectibles,
    nextX: endX + 180,
    lastY: endY,
  };
}

export function createEndlessLevel(): LevelDef {
  const rng = createSeededRng(Date.now() & 0xffffffff);
  const platforms: PlatformDef[] = [
    { id: 'end_start', x: 0, y: 540, w: 460, h: 180, kind: 'solid' },
  ];
  const hazards: HazardDef[] = [];
  const props: PropDef[] = [];
  const collectibles: CollectibleDef[] = [
    { id: 'end_c0', kind: 'chalk', x: 320, y: 495 },
  ];

  let nextX = 460;
  let lastY = 540;
  for (let i = 0; i < 6; i++) {
    const ch = generateChunk(nextX, lastY, i, rng, Math.floor(i / 3));
    platforms.push(...ch.platforms);
    hazards.push(...ch.hazards);
    props.push(...ch.props);
    collectibles.push(...ch.collectibles);
    nextX = ch.nextX;
    lastY = ch.lastY;
  }

  return {
    id: 'endless_run',
    code: '∞',
    indexLabel: '无尽模式',
    title: '无尽草稿高塔',
    subtitle: '无限随机生成 · 越往右越快越难，挑战你的最远距离！',
    category: 'main',
    mode: 'endless',
    worldWidth: nextX + 400,
    worldHeight: 720,
    spawn: { x: 110, y: 475 },
    parTimeSec: 999,
    isEndless: true,
    unlockConditionDesc: '随时可玩',
    hintText: '无尽模式会自动在前方不断绘制新平台与机关，越往右难度越高。使用 Shift/K 冲刺躲开齿轮和摆锤吧！',
    platforms,
    hazards,
    plaques: [],
    props,
    collectibles,
    // Far-away unreachable door (endless never ends via door)
    door: { x: -500, y: -500, w: 54, h: 84, locked: true },
  };
}

export function generateDailyOrRandomLevel(
  seed: number,
  options?: { id?: string; code?: string; indexLabel?: string; title?: string; isDaily?: boolean }
): LevelDef {
  const rng = createSeededRng(seed);
  const chunkCount = 7;
  const platforms: PlatformDef[] = [
    { id: 'dr_start', x: 0, y: 540, w: 380, h: 180, kind: 'solid' },
  ];
  const hazards: HazardDef[] = [];
  const props: PropDef[] = [];
  const collectibles: CollectibleDef[] = [];

  let nextX = 380;
  let lastY = 540;
  for (let i = 0; i < chunkCount; i++) {
    const tier = i < 2 ? 1 : i < 5 ? 2 : 3;
    const ch = generateChunk(nextX, lastY, i + 100, rng, tier);
    platforms.push(...ch.platforms);
    hazards.push(...ch.hazards);
    props.push(...ch.props);
    collectibles.push(...ch.collectibles);
    nextX = ch.nextX;
    lastY = ch.lastY;

    // Put a helpful checkpoint halfway through
    if (i === 3) {
      props.push({
        id: `dr_chk_${i}`,
        kind: 'checkpoint',
        x: nextX - 90,
        y: lastY - 48,
        w: 28,
        h: 48,
      });
    }
  }

  // Final platform with locked or unlocked door
  const finishX = nextX + 90;
  const finishY = Math.max(320, Math.min(540, lastY));
  platforms.push({
    id: 'dr_end',
    x: finishX,
    y: finishY,
    w: 280,
    h: 180,
    kind: 'solid',
  });

  const needsSwitch = rng() < 0.6;
  const plaques = needsSwitch
    ? [
        {
          id: 'dr_q1',
          x: finishX + 20,
          y: finishY - 125,
          text: '此门暂时关闭',
          alteredText: '此门已开启！',
          clickableToken: '关闭',
          action: 'unlock_door' as const,
          triggerId: 'dr_unlock',
          allowDirectClick: true,
        },
      ]
    : [];

  return {
    id: options?.id ?? `random_${seed}`,
    code: options?.code ?? 'RAND',
    indexLabel: options?.indexLabel ?? (options?.isDaily ? '每日' : '随机'),
    title: options?.title ?? `随机草稿 #${(seed % 9000) + 1000}`,
    subtitle: options?.isDaily
      ? '每日更新种子关卡 · 每天都有全新陷阱组合'
      : '程序化随机生成关卡 · 无限刷新挑战',
    category: 'main',
    mode: options?.isDaily ? 'speedrun' : 'classic',
    worldWidth: finishX + 300,
    worldHeight: 720,
    spawn: { x: 100, y: 475 },
    parTimeSec: 38,
    timeLimitSec: options?.isDaily ? 65 : undefined,
    isDailyRandom: true,
    unlockConditionDesc: '随时生成',
    hintText: needsSwitch
      ? '点击终点门前的文字牌把“关闭”改成“开启”，即可进入大门！'
      : '冲刺、二段跳与风道配合，快速冲向终点门！',
    platforms,
    hazards,
    plaques,
    props,
    collectibles,
    door: {
      x: finishX + 190,
      y: finishY - 84,
      w: 54,
      h: 84,
      locked: needsSwitch,
      linkedUnlockTriggerId: needsSwitch ? 'dr_unlock' : undefined,
    },
  };
}
