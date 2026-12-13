import {
  AIRacerConfig,
  CollectibleDef,
  DifficultyLevel,
  DoorDef,
  HazardDef,
  LevelDef,
  PlatformDef,
  PropDef,
  TextPlaqueDef,
} from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { createSeededRng, generateChunk } from './proceduralGenerator';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'chalk' | 'spark' | 'line' | 'trail';
  angle?: number;
}

export interface FloatingToast {
  id: number;
  text: string;
  x: number;
  y: number;
  life: number;
}

export interface RuntimePlatform extends PlatformDef {
  currX: number;
  currY: number;
  prevX: number;
  prevY: number;
  phase: number;
  state: 'active' | 'crumbling' | 'broken' | 'erased';
  timer: number;
}

export interface RuntimeHazard extends HazardDef {
  currX: number;
  currY: number;
  angle: number;
  phase: number;
  fallState: 'idle' | 'falling' | 'fallen';
  fallVy: number;
  erased: boolean;
}

export interface RuntimeProp extends PropDef {
  currX: number;
  currY: number;
  vx: number;
  vy: number;
  active: boolean; // For pressure plate / teleporter cooldown
  isDragging: boolean;
  consumed: boolean;
}

export interface RuntimePlaque extends TextPlaqueDef {
  activated: boolean;
  glowTimer: number;
}

export interface RuntimeCollectible extends CollectibleDef {
  currX: number;
  currY: number;
  vy: number;
  collected: boolean;
  bobPhase: number;
}

export interface RuntimeDoor extends DoorDef {
  currX: number;
  currY: number;
  vy: number;
  vx: number;
  prankTriggered: boolean;
  prankTimer: number;
}

export interface RuntimeAIRacer extends AIRacerConfig {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  grounded: boolean;
  jumpsLeft: number;
  facing: 1 | -1;
  animTime: number;
  finished: boolean;
  finishTime: number | null;
  stumbleTimer: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  grounded: boolean;
  jumpsLeft: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  dashTimer: number;
  dashCooldown: number;
  facing: 1 | -1;
  animTime: number;
  pushing: boolean;
  shieldActive: boolean;
  invulnTimer: number;
  deadTimer: number;
  trailTimer: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jumpPressed: boolean;
  jumpJustPressed: boolean;
  interactJustPressed: boolean;
  dashJustPressed?: boolean;
}

export interface WorldCallbacks {
  onUnlockHiddenLevel: (levelId: string, reasonText: string) => void;
  onEnterSecretLevel: (levelId: string) => void;
  onLevelComplete: (summary: {
    timeSec: number;
    deaths: number;
    collectedIds: string[];
    chalksCount: number;
    starsCount: number;
    raceRank?: number;
    totalRacers?: number;
    usedShortcutInRace: boolean;
  }) => void;
  onLevelFail?: (summary: {
    reason: string;
    timeSec: number;
    deaths: number;
    chalksCount: number;
    starsCount: number;
    endlessDistance?: number;
  }) => void;
}

export interface RemotePlayerRenderState {
  id: string;
  name: string;
  color: string;
  accessory: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  animTime: number;
  finished: boolean;
  finishTimeSec: number | null;
}

export interface GameWorld {
  level: LevelDef;
  elapsedSec: number;
  deaths: number;
  gravityDir: 1 | -1;
  invertControls: boolean;
  triggers: Record<string, boolean>;
  activeCheckpoint: { x: number; y: number };
  player: PlayerState;
  platforms: RuntimePlatform[];
  hazards: RuntimeHazard[];
  props: RuntimeProp[];
  plaques: RuntimePlaque[];
  collectibles: RuntimeCollectible[];
  door: RuntimeDoor;
  fakeDoors: RuntimeDoor[];
  aiRacers: RuntimeAIRacer[];
  remotePlayers: RemotePlayerRenderState[];
  particles: Particle[];
  toasts: FloatingToast[];
  dodgedTrapIds: Set<string>;
  usedShortcutInRace: boolean;
  raceFinishedCount: number;
  completed: boolean;
  cameraX: number;
  cameraY: number;
  transitionTimer: number; // Chalk crumb entrance transition
  draggedPropId: string | null;
  dragOffsetX: number;
  dragOffsetY: number;
  hoverPlaqueId: string | null;
  hoverPropId: string | null;
  hasSpeedPerk: boolean;
  hasTrailPerk: boolean;
  hasShieldPerk: boolean;
  hasTripleJumpPerk: boolean;
  hasMagnetPerk: boolean;
  difficulty: DifficultyLevel;
  difficultyMult: number;
  livesLeft?: number;
  remainingSec?: number;
  failed: boolean;
  endlessFrontierX: number;
  endlessLastY: number;
  endlessChunkIdx: number;
  endlessDistance: number;
  endlessRng?: () => number;
  gravityFlipTimer?: number;
}

const GRAVITY = 1520;
const MAX_FALL_SPEED = 940;
const BASE_RUN_SPEED = 320;
const JUMP_SPEED = 595;
const DOUBLE_JUMP_SPEED = 535;
const DASH_SPEED = 740;

export function createGameWorld(
  level: LevelDef,
  perks: { trail: boolean; shield: boolean; speed: boolean; tripleJump?: boolean; magnet?: boolean },
  difficulty: DifficultyLevel = 'normal'
): GameWorld {
  const platforms: RuntimePlatform[] = level.platforms.map((p, idx) => ({
    ...p,
    currX: p.x,
    currY: p.y,
    prevX: p.x,
    prevY: p.y,
    phase: idx * 0.7,
    state: 'active',
    timer: 0,
  }));

  const hazards: RuntimeHazard[] = level.hazards.map((h, idx) => ({
    ...h,
    currX: h.x,
    currY: h.y,
    angle: 0,
    phase: idx * 0.9,
    fallState: 'idle',
    fallVy: 0,
    erased: false,
  }));

  const props: RuntimeProp[] = level.props.map((pr) => ({
    ...pr,
    currX: pr.x,
    currY: pr.y,
    vx: 0,
    vy: 0,
    active: false,
    isDragging: false,
    consumed: false,
  }));

  const plaques: RuntimePlaque[] = level.plaques.map((pl) => ({
    ...pl,
    activated: false,
    glowTimer: 0,
  }));

  const collectibles: RuntimeCollectible[] = level.collectibles.map((c, idx) => ({
    ...c,
    currX: c.x,
    currY: c.y,
    vy: 0,
    collected: false,
    bobPhase: idx * 0.85,
  }));

  const door: RuntimeDoor = {
    ...level.door,
    currX: level.door.x,
    currY: level.door.y,
    vy: 0,
    vx: 0,
    prankTriggered: false,
    prankTimer: 0,
  };

  const fakeDoors: RuntimeDoor[] = (level.fakeDoors || []).map((fd) => ({
    ...fd,
    currX: fd.x,
    currY: fd.y,
    vy: 0,
    vx: 0,
    prankTriggered: false,
    prankTimer: 0,
  }));

  const aiRacers: RuntimeAIRacer[] = (level.aiRacers || []).map((ai, i) => ({
    ...ai,
    x: level.spawn.x - 16 * (i + 1),
    y: level.spawn.y,
    vx: 0,
    vy: 0,
    w: 24,
    h: 48,
    grounded: false,
    jumpsLeft: 2,
    facing: 1,
    animTime: i * 0.4,
    finished: false,
    finishTime: null,
    stumbleTimer: 0,
  }));

  return {
    level,
    elapsedSec: 0,
    deaths: 0,
    gravityDir: level.gravityDir ?? 1,
    invertControls: Boolean(level.invertControls),
    triggers: {},
    activeCheckpoint: { x: level.spawn.x, y: level.spawn.y },
    player: {
      x: level.spawn.x,
      y: level.spawn.y,
      vx: 0,
      vy: 0,
      w: 24,
      h: 48,
      grounded: false,
      jumpsLeft: perks.tripleJump ? 3 : 2,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      facing: 1,
      animTime: 0,
      pushing: false,
      shieldActive: perks.shield,
      invulnTimer: 0,
      deadTimer: 0,
      trailTimer: 0,
    },
    platforms,
    hazards,
    props,
    plaques,
    collectibles,
    door,
    fakeDoors,
    aiRacers,
    remotePlayers: [],
    particles: [],
    toasts: [],
    dodgedTrapIds: new Set<string>(),
    usedShortcutInRace: false,
    raceFinishedCount: 0,
    completed: false,
    cameraX: Math.max(level.minX ?? 0, level.spawn.x - 320),
    cameraY: 0,
    transitionTimer: 0.45,
    draggedPropId: null,
    dragOffsetX: 0,
    dragOffsetY: 0,
    hoverPlaqueId: null,
    hoverPropId: null,
    hasSpeedPerk: perks.speed,
    hasTrailPerk: perks.trail,
    hasShieldPerk: perks.shield,
    hasTripleJumpPerk: Boolean(perks.tripleJump),
    hasMagnetPerk: Boolean(perks.magnet),
    difficulty,
    difficultyMult: difficulty === 'nightmare' ? 1.48 : difficulty === 'hard' ? 1.24 : 1.0,
    livesLeft: level.maxLives,
    remainingSec: level.timeLimitSec,
    failed: false,
    endlessFrontierX: level.isEndless
      ? Math.max(...platforms.map((p) => p.x + p.w), 460)
      : level.worldWidth,
    endlessLastY: level.isEndless && platforms.length > 0 ? platforms[platforms.length - 1].y : 540,
    endlessChunkIdx: 20,
    endlessDistance: 0,
    endlessRng: level.isEndless ? createSeededRng((Date.now() ^ 0x9e3779b9) >>> 0) : undefined,
    gravityFlipTimer: level.autoFlipGravitySec,
  };
}

export function spawnParticles(
  world: GameWorld,
  x: number,
  y: number,
  count: number,
  color = '#18181B',
  kind: Particle['kind'] = 'chalk',
  speed = 180
) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = (0.3 + Math.random() * 0.7) * speed;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 40,
      life: 0.35 + Math.random() * 0.35,
      maxLife: 0.7,
      size: 2 + Math.random() * 3.5,
      color,
      kind,
      angle,
    });
  }
}

export function pushToast(world: GameWorld, text: string, x: number, y: number) {
  world.toasts.push({
    id: Math.random(),
    text,
    x,
    y,
    life: 2.2,
  });
}

function aabbOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function isPlatformSolid(p: RuntimePlatform, world: GameWorld): boolean {
  if (p.state === 'broken' || p.state === 'erased') return false;
  if (p.kind === 'secret_crack') return false;
  if (p.linkedTriggerId) {
    const triggered = Boolean(world.triggers[p.linkedTriggerId]);
    if (p.invertVisibilityOnTrigger) {
      return !triggered;
    }
    if (p.initiallyHidden) {
      return triggered;
    }
  }
  return !p.initiallyHidden;
}

export function activatePlaque(
  world: GameWorld,
  plaque: RuntimePlaque,
  callbacks: WorldCallbacks
) {
  if (!plaque.allowDirectClick && plaque.action === 'toggle_trigger' && plaque.triggerId?.endsWith('_info')) {
    return;
  }

  plaque.activated = !plaque.activated;
  plaque.glowTimer = 0.8;
  soundEngine.playWordClick();
  spawnParticles(world, plaque.x + 80, plaque.y + 16, 12, '#D97706', 'spark', 150);

  if (plaque.triggerId) {
    world.triggers[plaque.triggerId] = plaque.activated;
  }

  switch (plaque.action) {
    case 'flip_gravity':
      world.gravityDir = plaque.activated ? 1 : -1;
      world.player.vy = 0;
      pushToast(world, world.gravityDir === 1 ? '重力恢复正常 ↓' : '重力倒置 ↑', plaque.x + 70, plaque.y - 16);
      break;
    case 'flip_controls':
      world.invertControls = !plaque.activated;
      pushToast(world, world.invertControls ? '左右反转！' : '操控恢复正常', plaque.x + 70, plaque.y - 16);
      break;
    case 'unlock_door':
      if (plaque.triggerId) world.triggers[plaque.triggerId] = true;
      plaque.activated = true;
      pushToast(world, '门锁已解除！', plaque.x + 70, plaque.y - 16);
      break;
    case 'stop_door':
      if (plaque.triggerId) world.triggers[plaque.triggerId] = true;
      plaque.activated = true;
      pushToast(world, '门停下来了！', plaque.x + 70, plaque.y - 16);
      break;
    case 'unlock_hidden':
      plaque.activated = true;
      if (plaque.hiddenLevelId) {
        callbacks.onUnlockHiddenLevel(plaque.hiddenLevelId, '触发隐藏文字机关！');
        pushToast(world, '规则已改变', plaque.x + 70, plaque.y - 16);
      }
      break;
    case 'erase_word':
    case 'toggle_trigger':
      if (plaque.activated) {
        pushToast(world, '规则已改写！', plaque.x + 70, plaque.y - 16);
      }
      break;
  }
}

export function handleCanvasPointerDown(
  world: GameWorld,
  worldX: number,
  worldY: number,
  callbacks: WorldCallbacks
): boolean {
  // 1. Check draggable props first
  for (let i = world.props.length - 1; i >= 0; i--) {
    const pr = world.props[i];
    if (pr.consumed || !pr.draggable) continue;
    if (
      worldX >= pr.currX - 12 &&
      worldX <= pr.currX + pr.w + 12 &&
      worldY >= pr.currY - 12 &&
      worldY <= pr.currY + pr.h + 12
    ) {
      world.draggedPropId = pr.id;
      world.dragOffsetX = worldX - pr.currX;
      world.dragOffsetY = worldY - pr.currY;
      pr.isDragging = true;
      pr.vx = 0;
      pr.vy = 0;
      soundEngine.playWordClick();
      return true;
    }
  }

  // 2. Check clickable switch_button props
  for (const pr of world.props) {
    if (pr.consumed || pr.kind !== 'switch_button') continue;
    if (
      worldX >= pr.currX - 10 &&
      worldX <= pr.currX + pr.w + 10 &&
      worldY >= pr.currY - 10 &&
      worldY <= pr.currY + pr.h + 10
    ) {
      pr.active = !pr.active;
      if (pr.linkedTriggerId) {
        world.triggers[pr.linkedTriggerId] = pr.active;
      }
      soundEngine.playWordClick();
      spawnParticles(world, pr.currX + pr.w / 2, pr.currY, 10, '#D97706', 'spark', 140);
      pushToast(world, pr.active ? '机关已开启' : '机关已关闭', pr.currX + pr.w / 2, pr.currY - 12);
      return true;
    }
  }

  // 3. Check interactive text plaques
  for (const pl of world.plaques) {
    if (!pl.allowDirectClick) continue;
    const boxW = Math.max(180, pl.text.length * 16 + 28);
    const boxH = 40;
    if (worldX >= pl.x - 10 && worldX <= pl.x + boxW + 10 && worldY >= pl.y - 8 && worldY <= pl.y + boxH + 8) {
      activatePlaque(world, pl, callbacks);
      return true;
    }
  }

  return false;
}

export function handleCanvasPointerMove(world: GameWorld, worldX: number, worldY: number) {
  if (world.draggedPropId) {
    const prop = world.props.find((p) => p.id === world.draggedPropId);
    if (prop && !prop.consumed) {
      const nextX = worldX - world.dragOffsetX;
      const nextY = worldY - world.dragOffsetY;
      prop.currX = Math.max(world.level.minX ?? 0, Math.min(world.level.worldWidth - prop.w, nextX));
      prop.currY = Math.max(20, Math.min(world.level.worldHeight - prop.h - 10, nextY));

      // If dragging Eraser, check erasing erasable_wall!
      if (prop.kind === 'eraser') {
        for (const plat of world.platforms) {
          if (plat.kind === 'erasable_wall' && plat.state === 'active') {
            if (aabbOverlap(prop.currX - 8, prop.currY - 8, prop.w + 16, prop.h + 16, plat.currX, plat.currY, plat.w, plat.h)) {
              plat.state = 'erased';
              soundEngine.playEraseSand();
              spawnParticles(world, plat.currX + plat.w / 2, plat.currY + plat.h / 2, 26, '#52525B', 'chalk', 210);
              pushToast(world, '擦除成功！', plat.currX + plat.w / 2, plat.currY);
            }
          }
        }
      }

      // If dragging Key onto locked door
      if (prop.kind === 'key' && world.door.locked) {
        if (aabbOverlap(prop.currX, prop.currY, prop.w, prop.h, world.door.currX - 10, world.door.currY - 10, world.door.w + 20, world.door.h + 20)) {
          if (prop.linkedTriggerId) {
            world.triggers[prop.linkedTriggerId] = true;
          }
          prop.consumed = true;
          world.draggedPropId = null;
          soundEngine.playUnlock();
          spawnParticles(world, world.door.currX + 27, world.door.currY + 42, 20, '#D97706', 'spark', 180);
          pushToast(world, '钥匙开锁！', world.door.currX + 27, world.door.currY - 10);
        }
      }
    }
    return;
  }

  // Hover highlight detection
  world.hoverPlaqueId = null;
  for (const pl of world.plaques) {
    if (!pl.allowDirectClick) continue;
    const boxW = Math.max(180, pl.text.length * 16 + 28);
    if (worldX >= pl.x - 8 && worldX <= pl.x + boxW + 8 && worldY >= pl.y - 8 && worldY <= pl.y + 46) {
      world.hoverPlaqueId = pl.id;
      break;
    }
  }

  world.hoverPropId = null;
  for (const pr of world.props) {
    if (!pr.consumed && pr.draggable) {
      if (worldX >= pr.currX - 8 && worldX <= pr.currX + pr.w + 8 && worldY >= pr.currY - 8 && worldY <= pr.currY + pr.h + 8) {
        world.hoverPropId = pr.id;
        break;
      }
    }
  }
}

export function handleCanvasPointerUp(world: GameWorld) {
  if (world.draggedPropId) {
    const prop = world.props.find((p) => p.id === world.draggedPropId);
    if (prop) prop.isDragging = false;
    world.draggedPropId = null;
  }
}

function triggerFail(world: GameWorld, reason: string, callbacks?: WorldCallbacks) {
  if (world.failed || world.completed) return;
  world.failed = true;
  soundEngine.playTrapSnap();
  spawnParticles(world, world.player.x + 12, world.player.y + 24, 24, '#DC2626', 'line', 240);
  callbacks?.onLevelFail?.({
    reason,
    timeSec: world.elapsedSec,
    deaths: world.deaths,
    chalksCount: world.collectibles.filter((c) => c.collected && c.kind === 'chalk').length,
    starsCount: world.collectibles.filter((c) => c.collected && c.kind === 'star').length,
    endlessDistance: world.level.isEndless ? Math.max(0, Math.floor(world.endlessDistance)) : undefined,
  });
}

function respawnPlayer(world: GameWorld, callbacks?: WorldCallbacks) {
  world.deaths += 1;
  world.dodgedTrapIds.clear(); // Reset consecutive trap dodge streak on death

  if (world.level.isEndless) {
    triggerFail(world, '跌落或触碰陷阱，无尽挑战结束！', callbacks);
    return;
  }

  if (world.livesLeft !== undefined) {
    world.livesLeft = Math.max(0, world.livesLeft - 1);
    if (world.livesLeft <= 0) {
      triggerFail(world, '生命耗尽！挑战失败', callbacks);
      return;
    }
    pushToast(world, `剩余生命 ${world.livesLeft}`, world.activeCheckpoint.x + 12, world.activeCheckpoint.y - 18);
  }

  soundEngine.playTrapSnap();
  spawnParticles(world, world.player.x + 12, world.player.y + 24, 18, '#18181B', 'line', 220);

  world.player.x = world.activeCheckpoint.x;
  world.player.y = world.activeCheckpoint.y;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.dashTimer = 0;
  world.player.jumpsLeft = world.hasTripleJumpPerk ? 3 : 2;
  world.player.invulnTimer = 0.7;
  world.player.shieldActive = world.hasShieldPerk;

  // Reset falling blocks so player isn't trapped
  for (const hz of world.hazards) {
    if (hz.kind === 'falling_block') {
      hz.currX = hz.x;
      hz.currY = hz.y;
      hz.fallState = 'idle';
      hz.fallVy = 0;
    }
  }
}

function hurtPlayer(world: GameWorld, callbacks?: WorldCallbacks) {
  if (world.player.invulnTimer > 0) return;
  if (world.player.shieldActive) {
    world.player.shieldActive = false;
    world.player.invulnTimer = 1.3;
    world.player.vy = -380 * world.gravityDir;
    soundEngine.playWordClick();
    spawnParticles(world, world.player.x + 12, world.player.y + 24, 18, '#2563EB', 'spark', 200);
    pushToast(world, '护盾抵挡！', world.player.x + 12, world.player.y - 12);
    return;
  }
  respawnPlayer(world, callbacks);
}

function getSolidSurfaces(world: GameWorld): Array<{
  x: number;
  y: number;
  w: number;
  h: number;
  dx: number;
  dy: number;
  kind: string;
  refPlatform?: RuntimePlatform;
  refProp?: RuntimeProp;
}> {
  const solids: Array<{
    x: number;
    y: number;
    w: number;
    h: number;
    dx: number;
    dy: number;
    kind: string;
    refPlatform?: RuntimePlatform;
    refProp?: RuntimeProp;
  }> = [];

  for (const p of world.platforms) {
    if (!isPlatformSolid(p, world)) continue;
    solids.push({
      x: p.currX,
      y: p.currY,
      w: p.w,
      h: p.h,
      dx: p.currX - p.prevX,
      dy: p.currY - p.prevY,
      kind: p.kind,
      refPlatform: p,
    });
  }

  for (const pr of world.props) {
    if (pr.consumed) continue;
    if (pr.kind === 'bridge_plank' || pr.kind === 'box') {
      solids.push({
        x: pr.currX,
        y: pr.currY,
        w: pr.w,
        h: pr.h,
        dx: 0,
        dy: 0,
        kind: pr.kind,
        refProp: pr,
      });
    }
  }

  return solids;
}

export function stepGameWorld(
  world: GameWorld,
  dt: number,
  input: InputState,
  callbacks: WorldCallbacks,
  viewportLogicalW: number
) {
  if (world.completed || world.failed) {
    // Still animate celebration/fail particles
    updateParticles(world, dt);
    return;
  }

  world.elapsedSec += dt;
  if (world.remainingSec !== undefined) {
    world.remainingSec = Math.max(0, world.remainingSec - dt);
    if (world.remainingSec <= 0) {
      triggerFail(world, '倒计时归零！草稿纸已燃尽', callbacks);
      return;
    }
  }
  if (world.transitionTimer > 0) {
    world.transitionTimer = Math.max(0, world.transitionTimer - dt);
  }

  // Zero-G mode: periodically flip gravity with warning toast
  if (world.level.autoFlipGravitySec && world.gravityFlipTimer !== undefined) {
    world.gravityFlipTimer -= dt;
    if (world.gravityFlipTimer <= 0) {
      world.gravityFlipTimer = world.level.autoFlipGravitySec;
      world.gravityDir = world.gravityDir === 1 ? -1 : 1;
      world.player.vy *= 0.2;
      soundEngine.playWordClick();
      spawnParticles(world, world.player.x + world.player.w / 2, world.player.y + world.player.h / 2, 16, '#7C3AED', 'chalk', 180);
      pushToast(
        world,
        world.gravityDir === -1 ? '↑ 重力反了！' : '↓ 重力回来了！',
        world.player.x + world.player.w / 2,
        world.player.y - 26
      );
    }
  }

  // Endless mode: track max distance & stream new chunks ahead of camera
  if (world.level.isEndless && world.endlessRng) {
    const distMeters = Math.max(0, (world.player.x - world.level.spawn.x) / 18);
    if (distMeters > world.endlessDistance) {
      world.endlessDistance = distMeters;
    }
    while (world.endlessFrontierX < world.player.x + viewportLogicalW + 900) {
      const tier = Math.min(4, Math.floor(world.endlessDistance / 120));
      const ch = generateChunk(
        world.endlessFrontierX,
        world.endlessLastY,
        world.endlessChunkIdx++,
        world.endlessRng,
        tier
      );
      for (const p of ch.platforms) {
        world.platforms.push({
          ...p,
          currX: p.x,
          currY: p.y,
          prevX: p.x,
          prevY: p.y,
          phase: world.endlessChunkIdx * 0.6,
          state: 'active',
          timer: 0,
        });
      }
      for (const hz of ch.hazards) {
        world.hazards.push({
          ...hz,
          currX: hz.x,
          currY: hz.y,
          angle: 0,
          phase: world.endlessChunkIdx * 0.8,
          fallState: 'idle',
          fallVy: 0,
          erased: false,
        });
      }
      for (const pr of ch.props) {
        world.props.push({
          ...pr,
          currX: pr.x,
          currY: pr.y,
          vx: 0,
          vy: 0,
          active: false,
          isDragging: false,
          consumed: false,
        });
      }
      for (const c of ch.collectibles) {
        world.collectibles.push({
          ...c,
          currX: c.x,
          currY: c.y,
          vy: 0,
          collected: false,
          bobPhase: world.endlessChunkIdx * 0.9,
        });
      }
      world.endlessFrontierX = ch.nextX;
      world.endlessLastY = ch.lastY;
      world.level.worldWidth = world.endlessFrontierX + 500;
    }
    // Cull far-behind entities to keep endless mode silky smooth
    const cullX = world.cameraX - 900;
    if (world.platforms.length > 48) {
      world.platforms = world.platforms.filter((p) => p.x + p.w > cullX);
      world.hazards = world.hazards.filter((h) => h.x + h.w > cullX);
      world.props = world.props.filter((pr) => pr.currX + pr.w > cullX);
      world.collectibles = world.collectibles.filter((c) => !c.collected && c.x > cullX);
    }
  }

  const diffSpeedMult =
    world.difficultyMult * (world.level.isEndless ? 1 + Math.min(0.45, world.endlessDistance / 900) : 1);

  // 1. Update platforms (moving & crumbling timers)
  for (const p of world.platforms) {
    p.prevX = p.currX;
    p.prevY = p.currY;

    if (p.kind === 'moving' && p.state === 'active') {
      p.phase += dt * (p.moveSpeed ?? 1.5) * diffSpeedMult;
      const offset = (Math.sin(p.phase) * 0.5 + 0.5) * (p.moveRange ?? 140);
      if (p.moveAxis === 'y') {
        p.currY = p.y - offset;
      } else {
        p.currX = p.x + offset;
      }
    }

    if (p.state === 'crumbling') {
      p.timer -= dt;
      if (p.timer <= 0) {
        p.state = 'broken';
        p.timer = 2.8; // Respawn time
        soundEngine.playTrapSnap();
        spawnParticles(world, p.currX + p.w / 2, p.currY + 8, 12, '#18181B', 'line', 140);
      }
    } else if (p.state === 'broken') {
      p.timer -= dt;
      if (p.timer <= 0) {
        p.state = 'active';
      }
    }
  }

  // 2. Update hazards (pendulum swing, gear spin, falling blocks)
  for (const hz of world.hazards) {
    if (hz.erased) continue;
    if (hz.kind === 'pendulum') {
      hz.phase += dt * (hz.swingSpeed ?? 2.0) * diffSpeedMult;
      const ang = Math.sin(hz.phase) * (hz.swingAngle ?? 0.7);
      hz.angle = ang;
      const px = hz.pivotX ?? hz.x;
      const py = hz.pivotY ?? hz.y - 120;
      const len = hz.ropeLength ?? 150;
      hz.currX = px + Math.sin(ang) * len - hz.w / 2;
      hz.currY = py + Math.cos(ang) * len - hz.h / 2;
    } else if (hz.kind === 'gear') {
      hz.angle += dt * (hz.spinSpeed ?? 2.2) * diffSpeedMult;
    } else if (hz.kind === 'falling_block') {
      if (hz.fallState === 'idle') {
        if (
          Math.abs(world.player.x + 12 - (hz.currX + hz.w / 2)) < 75 &&
          world.player.y > hz.currY
        ) {
          hz.fallState = 'falling';
          hz.fallVy = 80;
        }
      } else if (hz.fallState === 'falling') {
        hz.fallVy += GRAVITY * 0.9 * dt;
        hz.currY += hz.fallVy * dt;
        if (hz.currY > world.level.worldHeight + 40) {
          hz.fallState = 'fallen';
        }
      }
    }
  }

  // 3. Update props (boxes, pressure plates, key pickup, secret portals)
  let plateActiveMap: Record<string, boolean> = {};
  for (const pr of world.props) {
    if (pr.consumed) continue;
    if (pr.kind === 'box' && !pr.isDragging) {
      pr.vy += GRAVITY * dt;
      pr.currY += pr.vy * dt;
      // Floor collision for box
      for (const p of world.platforms) {
        if (!isPlatformSolid(p, world)) continue;
        if (aabbOverlap(pr.currX, pr.currY, pr.w, pr.h, p.currX, p.currY, p.w, p.h)) {
          if (pr.vy >= 0 && pr.currY + pr.h - pr.vy * dt <= p.currY + 14) {
            pr.currY = p.currY - pr.h;
            pr.vy = 0;
          }
        }
      }
    }

    if (pr.kind === 'plate' && pr.linkedTriggerId) {
      let pressed = aabbOverlap(
        world.player.x,
        world.player.y,
        world.player.w,
        world.player.h,
        pr.currX,
        pr.currY - 8,
        pr.w,
        pr.h + 10
      );
      for (const other of world.props) {
        if (other.kind === 'box' && !other.consumed) {
          if (aabbOverlap(other.currX, other.currY, other.w, other.h, pr.currX, pr.currY - 8, pr.w, pr.h + 10)) {
            pressed = true;
          }
        }
      }
      pr.active = pressed;
      plateActiveMap[pr.linkedTriggerId] = pressed;
    }
  }
  for (const [k, v] of Object.entries(plateActiveMap)) {
    world.triggers[k] = v;
  }

  // 4. Door & Collectibles gravity check (for Easter Egg B where pedestal can be erased!)
  const solids = getSolidSurfaces(world);
  const applySimpleGravity = (obj: { currX: number; currY: number; vy: number }, w: number, h: number) => {
    const supported = solids.some((s) =>
      aabbOverlap(obj.currX + 4, obj.currY + h, w - 8, 6, s.x, s.y, s.w, s.h)
    );
    if (!supported && world.level.id === 'e2') {
      obj.vy += GRAVITY * 0.75 * dt;
      obj.currY += obj.vy * dt;
      for (const s of solids) {
        if (aabbOverlap(obj.currX + 4, obj.currY, w - 8, h, s.x, s.y, s.w, s.h)) {
          obj.currY = s.y - h;
          obj.vy = 0;
        }
      }
    }
  };
  applySimpleGravity(world.door, world.door.w, world.door.h);

  // Check runaway door in Hidden Level 5!
  const doorStopped = world.door.linkedStopTriggerId ? Boolean(world.triggers[world.door.linkedStopTriggerId]) : false;
  if (world.door.runsAway && !doorStopped) {
    const dist = Math.hypot(
      world.player.x + 12 - (world.door.currX + world.door.w / 2),
      world.player.y + 24 - (world.door.currY + world.door.h / 2)
    );
    if (dist < 190) {
      const dir = world.player.x < world.door.currX ? 1 : -1;
      world.door.vx = dir * 240;
    } else {
      world.door.vx *= 0.85;
    }
    world.door.currX = Math.max(1250, Math.min(world.level.worldWidth - 90, world.door.currX + world.door.vx * dt));
  } else {
    world.door.vx = 0;
  }

  // 5. Player movement, dash & jump physics
  const pl = world.player;
  if (pl.invulnTimer > 0) pl.invulnTimer = Math.max(0, pl.invulnTimer - dt);
  if (pl.dashCooldown > 0) pl.dashCooldown = Math.max(0, pl.dashCooldown - dt);

  let moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (world.invertControls) moveDir *= -1;

  if (moveDir !== 0) {
    pl.facing = moveDir > 0 ? 1 : -1;
    pl.animTime += dt * (pl.grounded ? 11 : 4);
  } else {
    pl.animTime += dt * 2.2;
  }

  // Trigger Dash
  if (input.dashJustPressed && pl.dashCooldown <= 0 && pl.dashTimer <= 0) {
    pl.dashTimer = 0.16;
    pl.dashCooldown = 0.95;
    pl.vy = 0;
    soundEngine.playJump(true);
    spawnParticles(world, pl.x + pl.w / 2, pl.y + pl.h / 2, 10, '#18181B', 'line', 180);
  }

  const maxJumps = world.hasTripleJumpPerk ? 3 : 2;
  if (pl.grounded) {
    pl.coyoteTimer = 0.095;
    pl.jumpsLeft = maxJumps;
  } else {
    pl.coyoteTimer = Math.max(0, pl.coyoteTimer - dt);
  }

  if (input.jumpJustPressed) {
    pl.jumpBufferTimer = 0.11;
  } else {
    pl.jumpBufferTimer = Math.max(0, pl.jumpBufferTimer - dt);
  }

  if (pl.jumpBufferTimer > 0) {
    if (pl.coyoteTimer > 0) {
      pl.vy = -JUMP_SPEED * world.gravityDir;
      pl.grounded = false;
      pl.coyoteTimer = 0;
      pl.jumpBufferTimer = 0;
      pl.jumpsLeft = maxJumps - 1;
      soundEngine.playJump(false);
      spawnParticles(world, pl.x + pl.w / 2, world.gravityDir === 1 ? pl.y + pl.h : pl.y, 6, '#52525B', 'chalk', 90);
    } else if (pl.jumpsLeft > 0) {
      pl.vy = -DOUBLE_JUMP_SPEED * world.gravityDir;
      pl.jumpsLeft -= 1;
      pl.jumpBufferTimer = 0;
      soundEngine.playJump(true);
      spawnParticles(world, pl.x + pl.w / 2, world.gravityDir === 1 ? pl.y + pl.h : pl.y, 9, '#D97706', 'chalk', 120);
    }
  }

  if (pl.dashTimer > 0) {
    pl.dashTimer = Math.max(0, pl.dashTimer - dt);
    pl.vx = pl.facing * DASH_SPEED;
    pl.vy = 0;
    world.particles.push({
      x: pl.x + pl.w / 2,
      y: pl.y + pl.h / 2,
      vx: -pl.vx * 0.15,
      vy: 0,
      life: 0.18,
      maxLife: 0.18,
      size: 3,
      color: '#18181B',
      kind: 'trail',
    });
  } else {
    const speedBoost = world.level.mode === 'race' && world.hasSpeedPerk ? 1.12 : 1.0;
    const targetVx = moveDir * BASE_RUN_SPEED * speedBoost;
    const accel = pl.grounded ? 2600 : 1850;
    if (pl.vx < targetVx) {
      pl.vx = Math.min(targetVx, pl.vx + accel * dt);
    } else if (pl.vx > targetVx) {
      pl.vx = Math.max(targetVx, pl.vx - accel * dt);
    }

    // Apply gravity
    pl.vy += GRAVITY * world.gravityDir * dt;
    if (world.gravityDir === 1) {
      pl.vy = Math.min(MAX_FALL_SPEED, pl.vy);
    } else {
      pl.vy = Math.max(-MAX_FALL_SPEED, pl.vy);
    }
  }

  // Horizontal movement + Pushable box + Solid collision
  pl.pushing = false;
  pl.x += pl.vx * dt;
  const minBoundX = world.level.minX ?? 0;
  if (pl.x < minBoundX) {
    pl.x = minBoundX;
    pl.vx = 0;
  }
  if (pl.x + pl.w > world.level.worldWidth) {
    pl.x = world.level.worldWidth - pl.w;
    pl.vx = 0;
  }

  // Pushable crates horizontal check
  for (const pr of world.props) {
    if (pr.kind === 'box' && !pr.consumed && !pr.isDragging) {
      if (aabbOverlap(pl.x, pl.y, pl.w, pl.h, pr.currX, pr.currY, pr.w, pr.h)) {
        const overlapLeft = pl.x + pl.w - pr.currX;
        const overlapRight = pr.currX + pr.w - pl.x;
        if (overlapLeft < overlapRight && pl.vx > 0) {
          pr.currX += overlapLeft;
          pl.x = pr.currX - pl.w;
          pl.pushing = true;
        } else if (overlapRight <= overlapLeft && pl.vx < 0) {
          pr.currX -= overlapRight;
          pl.x = pr.currX + pr.w;
          pl.pushing = true;
        }
        pr.currX = Math.max(0, Math.min(world.level.worldWidth - pr.w, pr.currX));
      }
    }
  }

  for (const s of solids) {
    if (s.kind === 'oneway' || s.kind === 'box') continue;
    if (s.refPlatform?.kind === 'bounce') {
      if (aabbOverlap(pl.x, pl.y, pl.w, pl.h, s.x, s.y - 2, s.w, s.h + 2)) {
        const rp = s.refPlatform;
        pl.y = world.gravityDir === 1 ? s.y - pl.h : s.y + s.h;
        pl.vy = -Math.abs(rp.bounceVy ?? 780) * world.gravityDir;
        pl.grounded = false;
        pl.jumpsLeft = 1;
        soundEngine.playBounce();
        spawnParticles(world, rp.currX + rp.w / 2, rp.currY, 10, '#D97706', 'spark', 150);
      }
      continue;
    }
    if (aabbOverlap(pl.x, pl.y, pl.w, pl.h, s.x, s.y, s.w, s.h)) {
      if (pl.vx > 0) {
        pl.x = s.x - pl.w;
        pl.vx = 0;
      } else if (pl.vx < 0) {
        pl.x = s.x + s.w;
        pl.vx = 0;
      }
    }
  }

  // Vertical movement + Solid collision
  const prevY = pl.y;
  pl.y += pl.vy * dt;
  pl.grounded = false;

  for (const s of solids) {
    if (!aabbOverlap(pl.x, pl.y, pl.w, pl.h, s.x, s.y, s.w, s.h)) continue;

    if (s.kind === 'oneway') {
      if (world.gravityDir === 1 && pl.vy >= 0 && prevY + pl.h <= s.y + 12) {
        pl.y = s.y - pl.h;
        pl.vy = 0;
        pl.grounded = true;
      }
      continue;
    }

    if (world.gravityDir === 1) {
      if (pl.vy >= 0 && prevY + pl.h <= s.y + 18) {
        pl.y = s.y - pl.h;
        pl.vy = 0;
        pl.grounded = true;
        // Carry on moving platform
        if (s.dx !== 0) pl.x += s.dx;
        if (s.dy !== 0) pl.y += s.dy;
      } else if (pl.vy < 0 && prevY >= s.y + s.h - 18) {
        pl.y = s.y + s.h;
        pl.vy = 0;
      }
    } else {
      // Inverted gravity
      if (pl.vy <= 0 && prevY >= s.y + s.h - 18) {
        pl.y = s.y + s.h;
        pl.vy = 0;
        pl.grounded = true;
      } else if (pl.vy > 0 && prevY + pl.h <= s.y + 18) {
        pl.y = s.y - pl.h;
        pl.vy = 0;
      }
    }

    // Platform special reactions when landed on
    if (pl.grounded && s.refPlatform) {
      const rp = s.refPlatform;
      if (rp.kind === 'fake_floor' && rp.state === 'active') {
        rp.state = 'crumbling';
        rp.timer = 0.28;
      } else if (rp.kind === 'breakable' && rp.state === 'active') {
        rp.state = 'crumbling';
        rp.timer = 0.22;
      } else if (rp.kind === 'bounce') {
        pl.vy = -Math.abs(rp.bounceVy ?? 780) * world.gravityDir;
        pl.grounded = false;
        pl.jumpsLeft = 1;
        soundEngine.playBounce();
        spawnParticles(world, rp.currX + rp.w / 2, rp.currY, 10, '#D97706', 'spark', 150);
      }
    }
  }

  // Trail perk particles
  if (world.hasTrailPerk && (Math.abs(pl.vx) > 40 || !pl.grounded)) {
    pl.trailTimer -= dt;
    if (pl.trailTimer <= 0) {
      pl.trailTimer = 0.045;
      world.particles.push({
        x: pl.x + pl.w / 2,
        y: pl.y + pl.h / 2,
        vx: -pl.vx * 0.1,
        vy: -pl.vy * 0.05,
        life: 0.28,
        maxLife: 0.28,
        size: 3.5,
        color: '#3F3F46',
        kind: 'trail',
      });
    }
  }

  // Void fall check
  if (pl.y > world.level.worldHeight + 90 || pl.y < -220) {
    respawnPlayer(world, callbacks);
    return;
  }

  // 6. Interact key ('E') check near plaques, secret cracks, or secret portals
  if (input.interactJustPressed) {
    // Check nearby plaques
    let interacted = false;
    for (const pq of world.plaques) {
      const dist = Math.hypot(pl.x + 12 - (pq.x + 80), pl.y + 24 - (pq.y + 16));
      if (dist < 130 && pq.allowDirectClick) {
        activatePlaque(world, pq, callbacks);
        interacted = true;
        break;
      }
    }
    if (!interacted) {
      // Check nearby secret crack
      for (const p of world.platforms) {
        if (p.kind === 'secret_crack' && p.state === 'active') {
          const dist = Math.hypot(pl.x + 12 - (p.currX + p.w / 2), pl.y + 24 - (p.currY + p.h / 2));
          if (dist < 110) {
            p.state = 'erased';
            soundEngine.playEraseSand();
            spawnParticles(world, p.currX + p.w / 2, p.currY + p.h / 2, 20, '#D97706', 'spark', 200);
          }
        }
      }
    }
  }

  // 7. Check Collectibles (+ Magnet Perk pull!)
  for (const col of world.collectibles) {
    if (col.collected) continue;
    col.bobPhase += dt * 3.2;
    applySimpleGravity(col, 24, 24);
    if (world.hasMagnetPerk) {
      const dx = pl.x + pl.w / 2 - col.currX;
      const dy = pl.y + pl.h / 2 - col.currY;
      const dist = Math.hypot(dx, dy);
      if (dist > 4 && dist < 165) {
        col.currX += (dx / dist) * 320 * dt;
        col.currY += (dy / dist) * 320 * dt;
      }
    }
    if (aabbOverlap(pl.x, pl.y, pl.w, pl.h, col.currX - 14, col.currY - 14, 28, 28)) {
      col.collected = true;
      soundEngine.playCollect(col.kind === 'star');
      spawnParticles(world, col.currX, col.currY, 14, col.kind === 'star' ? '#D97706' : '#2563EB', 'spark', 160);
    }
  }

  // 8. Check Props (teleporter, secret_portal, key, fan, balloon, trampoline_prop, checkpoint, switch_button)
  for (const pr of world.props) {
    if (pr.consumed) continue;
    if (pr.kind === 'teleporter' && pr.targetX !== undefined && pr.targetY !== undefined) {
      if (aabbOverlap(pl.x, pl.y, pl.w, pl.h, pr.currX, pr.currY, pr.w, pr.h)) {
        pl.x = pr.targetX;
        pl.y = pr.targetY;
        pl.vy = -120;
        soundEngine.playWordClick();
        spawnParticles(world, pl.x + 12, pl.y + 24, 18, '#2563EB', 'spark', 190);
        pushToast(world, '传送！', pl.x + 12, pl.y - 12);
      }
    } else if (pr.kind === 'secret_portal' && pr.targetLevelId) {
      const blocked = world.platforms.some(
        (p) =>
          (p.kind === 'erasable_wall' || p.kind === 'secret_crack') &&
          p.state === 'active' &&
          Math.abs(p.currX - pr.currX) < 75 &&
          Math.abs(p.currY - pr.currY) < 90
      );
      if (!blocked && aabbOverlap(pl.x, pl.y, pl.w, pl.h, pr.currX, pr.currY, pr.w, pr.h)) {
        callbacks.onUnlockHiddenLevel(pr.targetLevelId, '已切换至新草稿页面');
        callbacks.onEnterSecretLevel(pr.targetLevelId);
        return;
      }
      if (blocked) {
        for (const p of world.platforms) {
          if (p.kind === 'secret_crack' && p.state === 'active') {
            if (aabbOverlap(pl.x - 8, pl.y - 8, pl.w + 16, pl.h + 16, p.currX, p.currY, p.w, p.h)) {
              p.state = 'erased';
              soundEngine.playEraseSand();
              spawnParticles(world, p.currX + p.w / 2, p.currY + p.h / 2, 22, '#D97706', 'chalk', 180);
              pushToast(world, '墙体碎开了', p.currX, p.currY);
            }
          }
        }
      }
    } else if (pr.kind === 'key' && !pr.isDragging && world.door.locked) {
      if (aabbOverlap(pl.x, pl.y, pl.w, pl.h, pr.currX, pr.currY, pr.w, pr.h)) {
        if (pr.linkedTriggerId) world.triggers[pr.linkedTriggerId] = true;
        pr.consumed = true;
        soundEngine.playUnlock();
        spawnParticles(world, pr.currX + 18, pr.currY + 14, 16, '#D97706', 'spark', 160);
        pushToast(world, '获得钥匙，门已解锁！', pr.currX, pr.currY - 12);
      }
    } else if (pr.kind === 'checkpoint' && !pr.active) {
      if (aabbOverlap(pl.x, pl.y, pl.w, pl.h, pr.currX - 8, pr.currY - 12, pr.w + 16, pr.h + 16)) {
        pr.active = true;
        world.activeCheckpoint = { x: pr.currX, y: Math.max(40, pr.currY - 10) };
        soundEngine.playCollect(true);
        spawnParticles(world, pr.currX + pr.w / 2, pr.currY, 16, '#059669', 'spark', 170);
        pushToast(world, '到达存档旗！', pr.currX + 15, pr.currY - 16);
      }
    } else if (pr.kind === 'switch_button' && pr.linkedTriggerId) {
      // Step-on toggle with cooldown via phase/active flag
      const touching = aabbOverlap(pl.x, pl.y, pl.w, pl.h, pr.currX, pr.currY - 6, pr.w, pr.h + 8);
      if (touching && !pr.isDragging) {
        if (!world.triggers[pr.linkedTriggerId + '_debounce']) {
          world.triggers[pr.linkedTriggerId + '_debounce'] = true;
          pr.active = !pr.active;
          world.triggers[pr.linkedTriggerId] = pr.active;
          soundEngine.playWordClick();
          spawnParticles(world, pr.currX + pr.w / 2, pr.currY, 12, '#D97706', 'spark', 140);
          pushToast(world, pr.active ? '按钮已按下' : '按钮复位', pr.currX + 15, pr.currY - 16);
        }
      } else {
        world.triggers[pr.linkedTriggerId + '_debounce'] = false;
      }
    } else if (pr.kind === 'trampoline_prop') {
      if (pl.vy * world.gravityDir >= 0 && aabbOverlap(pl.x, pl.y, pl.w, pl.h, pr.currX, pr.currY - 4, pr.w, pr.h + 4)) {
        pl.vy = -820 * world.gravityDir;
        pl.grounded = false;
        pl.jumpsLeft = Math.max(1, pl.jumpsLeft);
        soundEngine.playBounce();
        spawnParticles(world, pr.currX + pr.w / 2, pr.currY, 12, '#D97706', 'spark', 160);
      }
    } else if (pr.kind === 'balloon') {
      if (!pr.isDragging && aabbOverlap(pl.x, pl.y, pl.w, pl.h, pr.currX - 6, pr.currY - 6, pr.w + 12, pr.h + 24)) {
        // Gentle buoyant lift!
        pl.vy = Math.min(pl.vy, -210 * world.gravityDir);
        pl.jumpsLeft = maxJumps - 1;
        if (pr.currY > 90) {
          pr.currY -= 65 * dt;
        }
      }
    } else if (pr.kind === 'fan') {
      const fanOff = pr.linkedTriggerId ? Boolean(world.triggers[pr.linkedTriggerId]) : false;
      if (!fanOff) {
        const dir = pr.windDir ?? 'up';
        const range = pr.windRange ?? 240;
        const power = pr.windPower ?? 2300;
        let inWind = false;
        if (dir === 'up') {
          inWind = aabbOverlap(pl.x, pl.y, pl.w, pl.h, pr.currX - 8, pr.currY - range, pr.w + 16, range);
          if (inWind) {
            pl.vy = Math.max(-520, pl.vy - power * dt);
          }
        } else if (dir === 'right') {
          inWind = aabbOverlap(pl.x, pl.y, pl.w, pl.h, pr.currX + pr.w, pr.currY - 12, range, pr.h + 24);
          if (inWind) {
            pl.vx = Math.min(540, pl.vx + power * 0.8 * dt);
          }
        } else if (dir === 'left') {
          inWind = aabbOverlap(pl.x, pl.y, pl.w, pl.h, pr.currX - range, pr.currY - 12, range, pr.h + 24);
          if (inWind) {
            pl.vx = Math.max(-540, pl.vx - power * 0.8 * dt);
          }
        }
      }
    }
  }

  // 9. Check Hazards & Trick Trap Dodge Tracking
  for (const hz of world.hazards) {
    if (hz.erased) continue;
    const isDisabled = hz.linkedTriggerId && hz.disableOnTrigger && world.triggers[hz.linkedTriggerId];
    const isSafeTurned = hz.linkedTriggerId && hz.turnSafeOnTrigger && world.triggers[hz.linkedTriggerId];

    if (!isDisabled && !isSafeTurned && hz.kind !== 'fake_spike') {
      const pad = 5;
      if (
        aabbOverlap(
          pl.x + pad,
          pl.y + pad,
          pl.w - pad * 2,
          pl.h - pad * 2,
          hz.currX + 3,
          hz.currY + 3,
          hz.w - 6,
          hz.h - 6
        )
      ) {
        hurtPlayer(world, callbacks);
        return;
      }
    }

    // Track dodging trick traps for Hidden Level 3!
    if (hz.isTrickTrap && pl.x > hz.currX + hz.w + 18 && !world.dodgedTrapIds.has(hz.id)) {
      world.dodgedTrapIds.add(hz.id);
      if (world.level.id === 'm3' && world.dodgedTrapIds.size >= 5) {
        callbacks.onUnlockHiddenLevel('h3', '连续识破 5 个套路陷阱！');
      }
    }
  }

  // Fake Doors prank logic
  for (const fd of world.fakeDoors) {
    const dist = Math.hypot(pl.x + 12 - (fd.currX + fd.w / 2), pl.y + 24 - (fd.currY + fd.h / 2));
    if (!fd.prankTriggered && dist < 85) {
      fd.prankTriggered = true;
      fd.prankTimer = 2.0;
      soundEngine.playTrapSnap();
      spawnParticles(world, fd.currX + 27, fd.currY + 42, 16, '#DC2626', 'line', 180);
      pushToast(world, '骗你的！假门！', fd.currX + 27, fd.currY - 14);
      // Track as trick trap dodged
      if (world.level.id === 'm3') {
        world.dodgedTrapIds.add('fake_door_' + fd.x);
        if (world.dodgedTrapIds.size >= 5) {
          callbacks.onUnlockHiddenLevel('h3', '连续识破 5 个套路陷阱！');
        }
      }
    }
    if (fd.prankTriggered && fd.prankTimer > 0) {
      fd.prankTimer -= dt;
      // If player walks directly into sprung fake door spikes
      if (aabbOverlap(pl.x + 4, pl.y + 4, pl.w - 8, pl.h - 8, fd.currX + 6, fd.currY + 40, fd.w - 12, fd.h - 40)) {
        hurtPlayer(world, callbacks);
        return;
      }
    }
  }

  // Track shortcut usage in Main Level 5 Race
  if (world.level.id === 'm5' && pl.x > 1300 && pl.y < 280) {
    world.usedShortcutInRace = true;
  }

  // 10. Update AI Racers in Race Mode
  if (world.level.mode === 'race' && world.aiRacers.length > 0) {
    stepAIRacers(world, solids, dt);
  }

  // 11. Check Real Goal Door
  const isUnlocked = !world.door.locked || (world.door.linkedUnlockTriggerId && Boolean(world.triggers[world.door.linkedUnlockTriggerId]));
  if (isUnlocked && aabbOverlap(pl.x, pl.y, pl.w, pl.h, world.door.currX, world.door.currY, world.door.w, world.door.h)) {
    world.completed = true;
    soundEngine.playWin();
    spawnParticles(world, world.door.currX + 27, world.door.currY + 30, 32, '#D97706', 'spark', 260);

    const collectedIds = world.collectibles.filter((c) => c.collected).map((c) => c.id);
    const chalksCount = world.collectibles.filter((c) => c.collected && c.kind === 'chalk').length;
    const starsCount = world.collectibles.filter((c) => c.collected && c.kind === 'star').length;

    let raceRank: number | undefined;
    let totalRacers: number | undefined;
    if (world.level.mode === 'race') {
      const finishedAhead = world.aiRacers.filter((ai) => ai.finished).length;
      raceRank = finishedAhead + 1;
      totalRacers = world.aiRacers.length + 1;
    }

    callbacks.onLevelComplete({
      timeSec: world.elapsedSec,
      deaths: world.deaths,
      collectedIds,
      chalksCount,
      starsCount,
      raceRank,
      totalRacers,
      usedShortcutInRace: world.usedShortcutInRace,
    });
    return;
  }

  // 12. Update Camera smoothly
  const targetCamX = pl.x + pl.w / 2 - viewportLogicalW * 0.38;
  const minCamX = world.level.minX ?? 0;
  const maxCamX = Math.max(minCamX, world.level.worldWidth - viewportLogicalW);
  const clampedCamX = Math.max(minCamX, Math.min(maxCamX, targetCamX));
  world.cameraX += (clampedCamX - world.cameraX) * Math.min(1, dt * 8);

  // 13. Update Particles & Toasts
  updateParticles(world, dt);
}

function stepAIRacers(
  world: GameWorld,
  solids: ReturnType<typeof getSolidSurfaces>,
  dt: number
) {
  for (const ai of world.aiRacers) {
    if (ai.finished) continue;
    if (ai.stumbleTimer > 0) {
      ai.stumbleTimer -= dt;
      continue;
    }

    ai.animTime += dt * 10;
    const speed = BASE_RUN_SPEED * ai.speedMultiplier * (world.difficulty === 'nightmare' ? 1.18 : world.difficulty === 'hard' ? 1.09 : 1.0);
    ai.vx = speed;
    ai.facing = 1;

    // Look ahead for gaps or spikes
    const lookX = ai.x + ai.w + 34;
    const hasFloorAhead = solids.some(
      (s) => lookX >= s.x && lookX <= s.x + s.w && s.y >= ai.y + ai.h - 20 && s.y <= ai.y + ai.h + 120
    );
    const hasHazardAhead = world.hazards.some(
      (hz) =>
        !hz.erased &&
        hz.kind !== 'fake_spike' &&
        hz.currX > ai.x &&
        hz.currX < ai.x + 105 &&
        Math.abs(hz.currY - (ai.y + ai.h - 20)) < 70
    );

    if ((hasHazardAhead || !hasFloorAhead) && ai.grounded && Math.random() < ai.jumpSkill) {
      ai.vy = -JUMP_SPEED * 0.96;
      ai.grounded = false;
      ai.jumpsLeft = 1;
    } else if (!ai.grounded && ai.vy > 80 && !hasFloorAhead && ai.jumpsLeft > 0) {
      ai.vy = -DOUBLE_JUMP_SPEED;
      ai.jumpsLeft = 0;
    }

    ai.vy = Math.min(MAX_FALL_SPEED, ai.vy + GRAVITY * dt);

    ai.x += ai.vx * dt;
    const prevY = ai.y;
    ai.y += ai.vy * dt;
    ai.grounded = false;

    for (const s of solids) {
      if (!aabbOverlap(ai.x, ai.y, ai.w, ai.h, s.x, s.y, s.w, s.h)) continue;
      if (ai.vy >= 0 && prevY + ai.h <= s.y + 20) {
        ai.y = s.y - ai.h;
        ai.vy = 0;
        ai.grounded = true;
        if (s.refPlatform?.kind === 'bounce') {
          ai.vy = -Math.abs(s.refPlatform.bounceVy ?? 780);
          ai.grounded = false;
        }
      }
    }

    // Stumble if falling or hitting hazard
    if (ai.y > world.level.worldHeight + 40) {
      ai.x = Math.max(world.level.spawn.x, ai.x - 160);
      ai.y = 380;
      ai.vy = 0;
      ai.stumbleTimer = 0.7;
    }

    // Check reaching door
    if (ai.x + ai.w >= world.door.currX) {
      ai.finished = true;
      ai.finishTime = world.elapsedSec;
      world.raceFinishedCount += 1;
    }
  }
}

function updateParticles(world: GameWorld, dt: number) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      world.particles.splice(i, 1);
      continue;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.kind === 'chalk' || pt.kind === 'line') {
      pt.vy += 320 * dt;
    }
  }

  for (let i = world.toasts.length - 1; i >= 0; i--) {
    const t = world.toasts[i];
    t.life -= dt;
    t.y -= 18 * dt;
    if (t.life <= 0) {
      world.toasts.splice(i, 1);
    }
  }
}

export function computePlayerRaceRank(world: GameWorld): number {
  let rank = 1;
  if (world.remotePlayers && world.remotePlayers.length > 0) {
    for (const rp of world.remotePlayers) {
      if (rp.finished || rp.x > world.player.x) {
        rank++;
      }
    }
    return rank;
  }
  for (const ai of world.aiRacers) {
    if (ai.finished || ai.x > world.player.x) {
      rank++;
    }
  }
  return rank;
}
