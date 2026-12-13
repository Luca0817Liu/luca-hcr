import React, { useEffect, useRef, useState } from 'react';
import {
  computePlayerRaceRank,
  createGameWorld,
  GameWorld,
  handleCanvasPointerDown,
  handleCanvasPointerMove,
  handleCanvasPointerUp,
  InputState,
  RemotePlayerRenderState,
  stepGameWorld,
  WorldCallbacks,
} from '../engine/physicsEngine';
import { renderGameWorld } from '../engine/sketchRenderer';
import { DifficultyLevel, LevelDef, QualityLevel, SkinDef } from '../types/game';

interface GameCanvasProps {
  level: LevelDef;
  runKey: number;
  paused: boolean;
  skin: SkinDef;
  perks: { trail: boolean; shield: boolean; speed: boolean; tripleJump: boolean; magnet: boolean };
  quality: QualityLevel;
  difficulty: DifficultyLevel;
  showTouchMode: 'auto' | 'on' | 'off';
  onHudUpdate: (data: {
    elapsedSec: number;
    remainingSec?: number;
    livesLeft?: number;
    maxLives?: number;
    endlessDistance?: number;
    collectedCount: number;
    totalCollectibles: number;
    raceRank?: number;
    totalRacers?: number;
  }) => void;
  onUnlockHiddenLevel: (levelId: string, reason: string) => void;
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
  onTogglePause: () => void;
  onQuickRestart: () => void;
  isMultiplayer?: boolean;
  freezeMovement?: boolean;
  remotePlayersRef?: React.MutableRefObject<RemotePlayerRenderState[]>;
  onLocalStateSync?: (state: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: 1 | -1;
    grounded: boolean;
    animTime: number;
    deaths: number;
  }) => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  level,
  runKey,
  paused,
  skin,
  perks,
  quality,
  difficulty,
  showTouchMode,
  onHudUpdate,
  onUnlockHiddenLevel,
  onEnterSecretLevel,
  onLevelComplete,
  onLevelFail,
  onTogglePause,
  onQuickRestart,
  isMultiplayer = false,
  freezeMovement = false,
  remotePlayersRef,
  onLocalStateSync,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<GameWorld | null>(null);
  const viewMetricsRef = useRef<{ scale: number; viewLogicalW: number }>({
    scale: 1,
    viewLogicalW: 1280,
  });

  const keysRef = useRef<{ left: boolean; right: boolean; jump: boolean }>({
    left: false,
    right: false,
    jump: false,
  });
  const pendingInputRef = useRef<{
    jumpJustPressed: boolean;
    interactJustPressed: boolean;
    dashJustPressed: boolean;
  }>({
    jumpJustPressed: false,
    interactJustPressed: false,
    dashJustPressed: false,
  });
  const touchMoveRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);

  // Latest callbacks in refs to avoid re-initializing loop
  const callbacksRef = useRef<WorldCallbacks>({
    onUnlockHiddenLevel,
    onEnterSecretLevel,
    onLevelComplete,
    onLevelFail,
  });
  callbacksRef.current = {
    onUnlockHiddenLevel,
    onEnterSecretLevel,
    onLevelComplete,
    onLevelFail,
  };

  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const skinRef = useRef(skin);
  skinRef.current = skin;
  const qualityRef = useRef(quality);
  qualityRef.current = quality;
  const isMpRef = useRef(isMultiplayer);
  isMpRef.current = isMultiplayer;
  const freezeRef = useRef(freezeMovement);
  freezeRef.current = freezeMovement;
  const onLocalSyncRef = useRef(onLocalStateSync);
  onLocalSyncRef.current = onLocalStateSync;

  useEffect(() => {
    const hasTouch =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 860);
    setIsTouchDevice(hasTouch);
  }, []);

  // Initialize new GameWorld when level or runKey changes
  useEffect(() => {
    worldRef.current = createGameWorld(level, perks, difficulty);
    if (isMpRef.current) {
      // Remove AI racers during real online multiplayer races
      worldRef.current.aiRacers = [];
    }
    keysRef.current = { left: false, right: false, jump: false };
    pendingInputRef.current = { jumpJustPressed: false, interactJustPressed: false, dashJustPressed: false };
    touchMoveRef.current = { left: false, right: false };
    onHudUpdate({
      elapsedSec: 0,
      remainingSec: level.timeLimitSec,
      livesLeft: level.maxLives,
      maxLives: level.maxLives,
      endlessDistance: level.isEndless ? 0 : undefined,
      collectedCount: 0,
      totalCollectibles: level.collectibles.length,
      raceRank: level.mode === 'race' ? 1 : undefined,
      totalRacers: level.mode === 'race' ? (level.aiRacers?.length ?? 0) + 1 : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level.id, runKey]);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const code = e.code;
      if (code === 'KeyA' || code === 'ArrowLeft') {
        keysRef.current.left = true;
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        keysRef.current.right = true;
      } else if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') {
        e.preventDefault();
        keysRef.current.jump = true;
        pendingInputRef.current.jumpJustPressed = true;
      } else if (code === 'KeyE') {
        pendingInputRef.current.interactJustPressed = true;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK') {
        pendingInputRef.current.dashJustPressed = true;
      } else if (code === 'KeyP' || code === 'Escape') {
        onTogglePause();
      } else if (code === 'KeyR') {
        onQuickRestart();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyA' || code === 'ArrowLeft') {
        keysRef.current.left = false;
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        keysRef.current.right = false;
      } else if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') {
        keysRef.current.jump = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onTogglePause, onQuickRestart]);

  // Main 60fps Game Loop + ResizeObserver
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssW = container.clientWidth;
    let cssH = container.clientHeight;

    const updateSize = () => {
      if (!container || !canvas) return;
      cssW = Math.max(320, container.clientWidth);
      cssH = Math.max(240, container.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, qualityRef.current === 'low' ? 1 : 2);
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    let rafId = 0;
    let lastTs = performance.now();
    let accumulator = 0;
    let hudSyncTimer = 0;
    let mpSyncTimer = 0;
    const FIXED_DT = 1 / 60;

    const tick = (now: number) => {
      const frameDt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const world = worldRef.current;
      if (world) {
        // Interpolate remote online players smoothly every frame
        if (isMpRef.current && remotePlayersRef) {
          const incoming = remotePlayersRef.current;
          for (const rp of incoming) {
            rp.x += (rp.targetX - rp.x) * Math.min(1, frameDt * 18);
            rp.y += (rp.targetY - rp.y) * Math.min(1, frameDt * 18);
          }
          world.remotePlayers = incoming;
        } else if (world.remotePlayers.length > 0) {
          world.remotePlayers = [];
        }

        if (!pausedRef.current) {
          accumulator += frameDt;
          while (accumulator >= FIXED_DT) {
            const frozen = freezeRef.current;
            const input: InputState = frozen
              ? {
                  left: false,
                  right: false,
                  jumpPressed: false,
                  jumpJustPressed: false,
                  interactJustPressed: false,
                  dashJustPressed: false,
                }
              : {
                  left: keysRef.current.left || touchMoveRef.current.left,
                  right: keysRef.current.right || touchMoveRef.current.right,
                  jumpPressed: keysRef.current.jump,
                  jumpJustPressed: pendingInputRef.current.jumpJustPressed,
                  interactJustPressed: pendingInputRef.current.interactJustPressed,
                  dashJustPressed: pendingInputRef.current.dashJustPressed,
                };
            pendingInputRef.current.jumpJustPressed = false;
            pendingInputRef.current.interactJustPressed = false;
            pendingInputRef.current.dashJustPressed = false;

            stepGameWorld(
              world,
              FIXED_DT,
              input,
              callbacksRef.current,
              viewMetricsRef.current.viewLogicalW
            );
            accumulator -= FIXED_DT;
          }

          if (isMpRef.current && onLocalSyncRef.current) {
            mpSyncTimer += frameDt;
            if (mpSyncTimer >= 0.05) {
              mpSyncTimer = 0;
              const p = world.player;
              onLocalSyncRef.current({
                x: Math.round(p.x * 10) / 10,
                y: Math.round(p.y * 10) / 10,
                vx: Math.round(p.vx * 10) / 10,
                vy: Math.round(p.vy * 10) / 10,
                facing: p.facing,
                grounded: p.grounded,
                animTime: Math.round(p.animTime * 100) / 100,
                deaths: world.deaths,
              });
            }
          }

          hudSyncTimer += frameDt;
          if (hudSyncTimer >= 0.08) {
            hudSyncTimer = 0;
            const collectedCount = world.collectibles.filter((c) => c.collected).length;
            const isRaceOrMp = world.level.mode === 'race' || isMpRef.current;
            const totalRacers = isMpRef.current
              ? world.remotePlayers.length + 1
              : world.level.mode === 'race'
                ? world.aiRacers.length + 1
                : undefined;
            onHudUpdate({
              elapsedSec: world.elapsedSec,
              remainingSec: world.remainingSec,
              livesLeft: world.livesLeft,
              maxLives: world.level.maxLives,
              endlessDistance: world.level.isEndless ? world.endlessDistance : undefined,
              collectedCount,
              totalCollectibles: world.collectibles.length,
              raceRank: isRaceOrMp ? computePlayerRaceRank(world) : undefined,
              totalRacers,
            });
          }
        }

        const metrics = renderGameWorld(
          ctx,
          world,
          cssW,
          cssH,
          skinRef.current,
          qualityRef.current
        );
        viewMetricsRef.current = {
          scale: metrics.scale,
          viewLogicalW: metrics.viewLogicalW,
        };
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [onHudUpdate]);

  // Convert client pointer to logical world coordinates
  const toWorldCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const world = worldRef.current;
    if (!canvas || !world) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scale = viewMetricsRef.current.scale || 1;
    const lx = (clientX - rect.left) / scale;
    const ly = (clientY - rect.top) / scale;
    return {
      x: lx + world.cameraX,
      y: ly,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pausedRef.current || !worldRef.current) return;
    const { x, y } = toWorldCoords(e.clientX, e.clientY);
    const handled = handleCanvasPointerDown(worldRef.current, x, y, callbacksRef.current);
    if (handled && worldRef.current.draggedPropId) {
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pausedRef.current || !worldRef.current) return;
    const { x, y } = toWorldCoords(e.clientX, e.clientY);
    handleCanvasPointerMove(worldRef.current, x, y);
  };

  const handlePointerUp = () => {
    if (!worldRef.current) return;
    handleCanvasPointerUp(worldRef.current);
  };

  // Virtual Joystick handlers for mobile
  const handleJoystickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    joyOriginRef.current = { x: cx, y: cy, pointerId: e.pointerId };
    updateJoystick(e.clientX, e.clientY);
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    if (!joyOriginRef.current) return;
    const dx = clientX - joyOriginRef.current.x;
    const dy = clientY - joyOriginRef.current.y;
    const maxR = 38;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clampedDist;
    const ky = Math.sin(angle) * clampedDist;
    setJoyKnob({ x: kx, y: ky });

    touchMoveRef.current.left = kx < -12;
    touchMoveRef.current.right = kx > 12;
  };

  const handleJoystickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    joyOriginRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    touchMoveRef.current.left = false;
    touchMoveRef.current.right = false;
  };

  const showTouchControls =
    showTouchMode === 'on' || (showTouchMode === 'auto' && isTouchDevice);

  return (
    <div ref={containerRef} className="relative flex-1 w-full h-full overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="block w-full h-full cursor-crosshair touch-none"
      />

      {/* Mobile Touch Controls */}
      {showTouchControls && !paused && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 sm:p-6 flex items-end justify-between z-10">
          {/* Left Virtual Joystick */}
          <div
            onPointerDown={handleJoystickDown}
            onPointerMove={(e) => {
              if (joyOriginRef.current?.pointerId === e.pointerId) {
                updateJoystick(e.clientX, e.clientY);
              }
            }}
            onPointerUp={handleJoystickUp}
            onPointerCancel={handleJoystickUp}
            className="pointer-events-auto relative w-28 h-28 rounded-full border-2 border-zinc-900/70 bg-white/65 backdrop-blur-xs flex items-center justify-center touch-none"
            aria-label="移动摇杆"
          >
            <div
              className="w-12 h-12 rounded-full border-2 border-zinc-900 bg-[#FAF8F2] shadow-[2px_2px_0px_#18181B]"
              style={{
                transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
              }}
            />
          </div>

          {/* Right Dash, Interact & Jump Buttons */}
          <div className="pointer-events-auto flex items-center gap-2.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                pendingInputRef.current.dashJustPressed = true;
              }}
              className="w-13 h-13 rounded-full border-2 border-zinc-900 bg-sky-100/90 text-zinc-900 font-bold text-xs shadow-[2px_2px_0px_#18181B] active:translate-y-0.5 touch-none"
            >
              冲刺
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                pendingInputRef.current.interactJustPressed = true;
              }}
              className="w-13 h-13 rounded-full border-2 border-zinc-900 bg-amber-100/90 text-zinc-900 font-bold text-xs shadow-[2px_2px_0px_#18181B] active:translate-y-0.5 touch-none"
            >
              交互
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                keysRef.current.jump = true;
                pendingInputRef.current.jumpJustPressed = true;
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                keysRef.current.jump = false;
              }}
              onPointerCancel={() => {
                keysRef.current.jump = false;
              }}
              className="w-16 h-16 rounded-full border-2 border-zinc-900 bg-white/90 text-zinc-900 font-bold text-base shadow-[2px_2px_0px_#18181B] active:translate-y-0.5 touch-none"
            >
              跳跃
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
