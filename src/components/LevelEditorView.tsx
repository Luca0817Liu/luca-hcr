import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eraser,
  FolderOpen,
  Play,
  RotateCcw,
  Save,
  Share2,
  SlidersHorizontal,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  CollectibleDef,
  GameMode,
  HazardDef,
  InteractiveWordAction,
  LevelDef,
  PlatformDef,
  PropDef,
  QualityLevel,
  SkinDef,
  TextPlaqueDef,
} from '../types/game';
import { createGameWorld } from '../engine/physicsEngine';
import { renderGameWorld } from '../engine/sketchRenderer';
import { createStarterCustomLevel } from '../storage/levelShareCodec';
import { ShareCodeModal } from './ShareCodeModal';

type EditorTool =
  | 'solid'
  | 'fake_floor'
  | 'erasable_wall'
  | 'bounce'
  | 'oneway'
  | 'spike'
  | 'fake_spike'
  | 'gear'
  | 'pendulum'
  | 'plaque'
  | 'eraser_prop'
  | 'box'
  | 'key'
  | 'bridge_plank'
  | 'fan_up'
  | 'fan_right'
  | 'balloon'
  | 'trampoline_prop'
  | 'checkpoint'
  | 'switch_button'
  | 'chalk'
  | 'star'
  | 'spawn'
  | 'door'
  | 'delete';

interface ToolOption {
  id: EditorTool;
  label: string;
  group: 'platform' | 'hazard' | 'puzzle' | 'meta';
}

const TOOL_OPTIONS: ToolOption[] = [
  { id: 'solid', label: '实线平台', group: 'platform' },
  { id: 'fake_floor', label: '虚线假板', group: 'platform' },
  { id: 'erasable_wall', label: '可擦墨墙', group: 'platform' },
  { id: 'bounce', label: '弹簧垫', group: 'platform' },
  { id: 'oneway', label: '单向板', group: 'platform' },
  { id: 'spike', label: '尖刺', group: 'hazard' },
  { id: 'fake_spike', label: '假尖刺', group: 'hazard' },
  { id: 'gear', label: '齿轮', group: 'hazard' },
  { id: 'pendulum', label: '摆锤', group: 'hazard' },
  { id: 'plaque', label: '文字机关', group: 'puzzle' },
  { id: 'switch_button', label: '切换按钮', group: 'puzzle' },
  { id: 'fan_up', label: '鼓风机↑', group: 'puzzle' },
  { id: 'fan_right', label: '鼓风机→', group: 'puzzle' },
  { id: 'balloon', label: '气球', group: 'puzzle' },
  { id: 'trampoline_prop', label: '可拖弹簧', group: 'puzzle' },
  { id: 'eraser_prop', label: '橡皮擦', group: 'puzzle' },
  { id: 'box', label: '木箱', group: 'puzzle' },
  { id: 'key', label: '钥匙', group: 'puzzle' },
  { id: 'bridge_plank', label: '可拖木桥', group: 'puzzle' },
  { id: 'checkpoint', label: '存档旗', group: 'meta' },
  { id: 'chalk', label: '粉笔', group: 'meta' },
  { id: 'star', label: '星星', group: 'meta' },
  { id: 'spawn', label: '设起点', group: 'meta' },
  { id: 'door', label: '设终点门', group: 'meta' },
  { id: 'delete', label: '擦除删除', group: 'meta' },
];

interface LevelEditorViewProps {
  initialLevel: LevelDef;
  savedCustomLevels: LevelDef[];
  skin: SkinDef;
  quality: QualityLevel;
  onSaveCustomLevel: (level: LevelDef) => void;
  onDeleteCustomLevel: (levelId: string) => void;
  onPlaytest: (level: LevelDef) => void;
  onBackHome: () => void;
}

const SNAP_SIZE = 20;
const snap = (v: number) => Math.round(v / SNAP_SIZE) * SNAP_SIZE;

export const LevelEditorView: React.FC<LevelEditorViewProps> = ({
  initialLevel,
  savedCustomLevels,
  skin,
  quality,
  onSaveCustomLevel,
  onDeleteCustomLevel,
  onPlaytest,
  onBackHome,
}) => {
  const [draft, setDraft] = useState<LevelDef>(() => structuredClone(initialLevel));
  const [undoStack, setUndoStack] = useState<LevelDef[]>([]);
  const [activeTool, setActiveTool] = useState<EditorTool>('solid');
  const [cameraX, setCameraX] = useState(0);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [bindTrigger, setBindTrigger] = useState<string>(''); // '', 'sw_a', 'sw_b'
  const [showPlaquePanel, setShowPlaquePanel] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showLibraryModal, setShowLibraryModal] = useState(false);
  const [saveToast, setSaveToast] = useState('');

  // Plaque config state for newly placed plaques
  const [plaqueCfg, setPlaqueCfg] = useState<{
    text: string;
    alteredText: string;
    clickableToken: string;
    action: InteractiveWordAction;
    triggerId: string;
  }>({
    text: '前方提示：此路不通',
    alteredText: '前方提示：此路可通！',
    clickableToken: '不',
    action: 'erase_word',
    triggerId: 'sw_a',
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewMetricsRef = useRef<{ scale: number; viewLogicalW: number }>({
    scale: 1,
    viewLogicalW: 1280,
  });

  const dragDrawRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    currX: number;
    currY: number;
  } | null>(null);

  const hoverPosRef = useRef<{ x: number; y: number } | null>(null);

  const commitDraft = (updater: (prev: LevelDef) => LevelDef) => {
    setDraft((prev) => {
      setUndoStack((st) => [...st.slice(-24), structuredClone(prev)]);
      return updater(prev);
    });
  };

  const handleUndo = () => {
    setUndoStack((st) => {
      if (st.length === 0) return st;
      const last = st[st.length - 1];
      setDraft(last);
      return st.slice(0, -1);
    });
  };

  // Build preview GameWorld from draft
  const previewWorld = useMemo(() => {
    const w = createGameWorld(draft, { trail: false, shield: false, speed: false });
    w.transitionTimer = 0;
    w.cameraX = cameraX;
    return w;
  }, [draft, cameraX]);

  // Render canvas loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssW = container.clientWidth;
    let cssH = container.clientHeight;

    const resize = () => {
      if (!container || !canvas) return;
      cssW = Math.max(320, container.clientWidth);
      cssH = Math.max(240, container.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    const draw = () => {
      const metrics = renderGameWorld(ctx, previewWorld, cssW, cssH, skin, quality);
      viewMetricsRef.current = { scale: metrics.scale, viewLogicalW: metrics.viewLogicalW };

      // Draw editor overlays in logical world space
      ctx.save();
      ctx.scale(metrics.scale, metrics.scale);
      ctx.translate(-cameraX, 0);

      // Subtle grid points if snap is on
      if (snapEnabled) {
        ctx.fillStyle = 'rgba(24, 24, 27, 0.14)';
        const startGx = Math.floor(cameraX / 40) * 40;
        const endGx = cameraX + metrics.viewLogicalW + 40;
        for (let gx = startGx; gx < endGx; gx += 40) {
          for (let gy = 40; gy < 720; gy += 40) {
            ctx.fillRect(gx - 0.8, gy - 0.8, 1.6, 1.6);
          }
        }
      }

      // Spawn marker tag
      ctx.save();
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(draft.spawn.x - 4, draft.spawn.y - 4, 32, 56);
      ctx.setLineDash([]);
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#059669';
      ctx.fillText('起点', draft.spawn.x, draft.spawn.y - 10);
      ctx.restore();

      // Trigger link badges on linked platforms/hazards
      ctx.save();
      ctx.font = 'bold 11px monospace';
      for (const p of draft.platforms) {
        if (p.linkedTriggerId) {
          ctx.fillStyle = '#B45309';
          ctx.fillText(`⚡${p.linkedTriggerId}`, p.x + 4, p.y + 14);
        }
      }
      for (const h of draft.hazards) {
        if (h.linkedTriggerId) {
          ctx.fillStyle = '#B45309';
          ctx.fillText(`⚡${h.linkedTriggerId}`, h.x, h.y - 6);
        }
      }
      ctx.restore();

      // Live drag rectangle preview for platform drawing
      const dd = dragDrawRef.current;
      if (dd && dd.active) {
        const rx = Math.min(dd.startX, dd.currX);
        const ry = Math.min(dd.startY, dd.currY);
        const rw = Math.max(20, Math.abs(dd.currX - dd.startX));
        const rh = Math.max(18, Math.abs(dd.currY - dd.startY));
        ctx.save();
        ctx.fillStyle = 'rgba(217, 119, 6, 0.16)';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.restore();
      } else if (hoverPosRef.current && activeTool !== 'delete') {
        // Ghost cursor reticle
        const hx = hoverPosRef.current.x;
        const hy = hoverPosRef.current.y;
        ctx.save();
        ctx.strokeStyle = 'rgba(24, 24, 27, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(hx, hy, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [previewWorld, skin, quality, cameraX, snapEnabled, draft, activeTool]);

  const toWorldPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scale = viewMetricsRef.current.scale || 1;
    const rawX = (clientX - rect.left) / scale + cameraX;
    const rawY = (clientY - rect.top) / scale;
    return {
      x: snapEnabled ? snap(rawX) : Math.round(rawX),
      y: snapEnabled ? snap(rawY) : Math.round(rawY),
    };
  };

  const isDragDrawTool = (tool: EditorTool) =>
    tool === 'solid' ||
    tool === 'fake_floor' ||
    tool === 'erasable_wall' ||
    tool === 'bounce' ||
    tool === 'oneway' ||
    tool === 'spike' ||
    tool === 'fake_spike';

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toWorldPoint(e.clientX, e.clientY);

    if (activeTool === 'delete') {
      deleteAtPoint(x, y);
      return;
    }

    if (isDragDrawTool(activeTool)) {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragDrawRef.current = { active: true, startX: x, startY: y, currX: x, currY: y };
      return;
    }

    // Single click placement tools
    placeSingleAt(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toWorldPoint(e.clientX, e.clientY);
    hoverPosRef.current = { x, y };
    if (dragDrawRef.current?.active) {
      dragDrawRef.current.currX = x;
      dragDrawRef.current.currY = y;
    }
  };

  const handlePointerUp = () => {
    const dd = dragDrawRef.current;
    if (!dd || !dd.active) return;
    dragDrawRef.current = null;

    const rx = Math.min(dd.startX, dd.currX);
    const ry = Math.min(dd.startY, dd.currY);
    let rw = Math.abs(dd.currX - dd.startX);
    let rh = Math.abs(dd.currY - dd.startY);

    // If user just clicked without dragging, use sensible default dimensions
    if (rw < 20 && rh < 16) {
      if (activeTool === 'erasable_wall') {
        rw = 36;
        rh = 160;
      } else if (activeTool === 'spike' || activeTool === 'fake_spike') {
        rw = 80;
        rh = 26;
      } else if (activeTool === 'bounce') {
        rw = 80;
        rh = 22;
      } else {
        rw = 160;
        rh = 24;
      }
    } else {
      rw = Math.max(36, rw);
      rh = Math.max(20, rh);
    }

    const uid = `el_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    if (activeTool === 'spike' || activeTool === 'fake_spike') {
      const hz: HazardDef = {
        id: uid,
        kind: activeTool,
        x: rx,
        y: ry,
        w: rw,
        h: Math.min(40, Math.max(24, rh)),
        ...(bindTrigger
          ? { linkedTriggerId: bindTrigger, disableOnTrigger: true }
          : {}),
      };
      commitDraft((prev) => ({ ...prev, hazards: [...prev.hazards, hz] }));
    } else {
      const plat: PlatformDef = {
        id: uid,
        x: rx,
        y: ry,
        w: rw,
        h: rh,
        kind: activeTool as PlatformDef['kind'],
        ...(activeTool === 'bounce' ? { bounceVy: -780 } : {}),
        ...(bindTrigger
          ? { linkedTriggerId: bindTrigger, invertVisibilityOnTrigger: true }
          : {}),
      };
      commitDraft((prev) => ({ ...prev, platforms: [...prev.platforms, plat] }));
    }
  };

  const placeSingleAt = (x: number, y: number) => {
    const uid = `el_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    if (activeTool === 'spawn') {
      commitDraft((prev) => ({ ...prev, spawn: { x: x - 12, y: y - 48 } }));
    } else if (activeTool === 'door') {
      commitDraft((prev) => ({
        ...prev,
        door: { ...prev.door, x: x - 27, y: y - 84 },
      }));
    } else if (activeTool === 'gear') {
      const hz: HazardDef = {
        id: uid,
        kind: 'gear',
        x: x - 26,
        y: y - 26,
        w: 52,
        h: 52,
        spinSpeed: 2.6,
        ...(bindTrigger ? { linkedTriggerId: bindTrigger, disableOnTrigger: true } : {}),
      };
      commitDraft((prev) => ({ ...prev, hazards: [...prev.hazards, hz] }));
    } else if (activeTool === 'pendulum') {
      const hz: HazardDef = {
        id: uid,
        kind: 'pendulum',
        x: x - 18,
        y: y + 120,
        w: 36,
        h: 36,
        pivotX: x,
        pivotY: y,
        ropeLength: 160,
        swingAngle: 0.72,
        swingSpeed: 2.2,
      };
      commitDraft((prev) => ({ ...prev, hazards: [...prev.hazards, hz] }));
    } else if (activeTool === 'chalk' || activeTool === 'star') {
      const col: CollectibleDef = { id: uid, kind: activeTool, x, y };
      commitDraft((prev) => ({ ...prev, collectibles: [...prev.collectibles, col] }));
    } else if (activeTool === 'plaque') {
      const pq: TextPlaqueDef = {
        id: uid,
        x: x - 80,
        y: y - 20,
        text: plaqueCfg.text,
        alteredText: plaqueCfg.alteredText,
        clickableToken: plaqueCfg.clickableToken || undefined,
        action: plaqueCfg.action,
        triggerId:
          plaqueCfg.action === 'unlock_door' ? 'custom_door_unlock' : plaqueCfg.triggerId || 'sw_a',
        allowDirectClick: true,
      };
      commitDraft((prev) => ({
        ...prev,
        plaques: [...prev.plaques, pq],
        door:
          plaqueCfg.action === 'unlock_door'
            ? { ...prev.door, locked: true, linkedUnlockTriggerId: 'custom_door_unlock' }
            : prev.door,
      }));
    } else if (activeTool === 'eraser_prop') {
      const pr: PropDef = {
        id: uid,
        kind: 'eraser',
        x: x - 27,
        y: y - 18,
        w: 54,
        h: 36,
        draggable: true,
        label: '橡皮擦',
      };
      commitDraft((prev) => ({ ...prev, props: [...prev.props, pr] }));
    } else if (activeTool === 'box') {
      const pr: PropDef = {
        id: uid,
        kind: 'box',
        x: x - 27,
        y: y - 27,
        w: 54,
        h: 54,
        draggable: true,
      };
      commitDraft((prev) => ({ ...prev, props: [...prev.props, pr] }));
    } else if (activeTool === 'key') {
      const pr: PropDef = {
        id: uid,
        kind: 'key',
        x: x - 19,
        y: y - 14,
        w: 38,
        h: 28,
        draggable: true,
        linkedTriggerId: 'custom_door_unlock',
        label: '钥匙',
      };
      commitDraft((prev) => ({
        ...prev,
        props: [...prev.props, pr],
        door: { ...prev.door, locked: true, linkedUnlockTriggerId: 'custom_door_unlock' },
      }));
    } else if (activeTool === 'bridge_plank') {
      const pr: PropDef = {
        id: uid,
        kind: 'bridge_plank',
        x: x - 110,
        y: y - 11,
        w: 220,
        h: 22,
        draggable: true,
        label: '手绘木桥',
      };
      commitDraft((prev) => ({ ...prev, props: [...prev.props, pr] }));
    } else if (activeTool === 'fan_up') {
      const pr: PropDef = {
        id: uid,
        kind: 'fan',
        x: x - 22,
        y: y - 18,
        w: 44,
        h: 36,
        windDir: 'up',
        windPower: 1450,
        windRange: 250,
        ...(bindTrigger ? { linkedTriggerId: bindTrigger } : {}),
        label: '向上鼓风机',
      };
      commitDraft((prev) => ({ ...prev, props: [...prev.props, pr] }));
    } else if (activeTool === 'fan_right') {
      const pr: PropDef = {
        id: uid,
        kind: 'fan',
        x: x - 18,
        y: y - 22,
        w: 36,
        h: 44,
        windDir: 'right',
        windPower: 960,
        windRange: 260,
        ...(bindTrigger ? { linkedTriggerId: bindTrigger } : {}),
        label: '向右鼓风机',
      };
      commitDraft((prev) => ({ ...prev, props: [...prev.props, pr] }));
    } else if (activeTool === 'balloon') {
      const pr: PropDef = {
        id: uid,
        kind: 'balloon',
        x: x - 17,
        y: y - 21,
        w: 34,
        h: 42,
        draggable: true,
        label: '漂浮气球',
      };
      commitDraft((prev) => ({ ...prev, props: [...prev.props, pr] }));
    } else if (activeTool === 'trampoline_prop') {
      const pr: PropDef = {
        id: uid,
        kind: 'trampoline_prop',
        x: x - 33,
        y: y - 12,
        w: 66,
        h: 24,
        draggable: true,
        label: '可拖弹簧',
      };
      commitDraft((prev) => ({ ...prev, props: [...prev.props, pr] }));
    } else if (activeTool === 'checkpoint') {
      const pr: PropDef = {
        id: uid,
        kind: 'checkpoint',
        x: x - 14,
        y: y - 48,
        w: 28,
        h: 48,
        label: '存档旗',
      };
      commitDraft((prev) => ({ ...prev, props: [...prev.props, pr] }));
    } else if (activeTool === 'switch_button') {
      const pr: PropDef = {
        id: uid,
        kind: 'switch_button',
        x: x - 21,
        y: y - 20,
        w: 42,
        h: 20,
        linkedTriggerId: bindTrigger || 'sw_a',
        label: '切换按钮',
      };
      commitDraft((prev) => ({ ...prev, props: [...prev.props, pr] }));
    }
  };

  const deleteAtPoint = (x: number, y: number) => {
    const hitBox = (bx: number, by: number, bw: number, bh: number) =>
      x >= bx - 10 && x <= bx + bw + 10 && y >= by - 10 && y <= by + bh + 10;

    commitDraft((prev) => {
      // Check plaques first
      const pIdx = prev.plaques.findIndex((p) => hitBox(p.x, p.y, 180, 44));
      if (pIdx >= 0) {
        return { ...prev, plaques: prev.plaques.filter((_, i) => i !== pIdx) };
      }
      const colIdx = prev.collectibles.findIndex((c) => hitBox(c.x - 16, c.y - 16, 32, 32));
      if (colIdx >= 0) {
        return { ...prev, collectibles: prev.collectibles.filter((_, i) => i !== colIdx) };
      }
      const prIdx = prev.props.findIndex((pr) => hitBox(pr.x, pr.y, pr.w, pr.h));
      if (prIdx >= 0) {
        return { ...prev, props: prev.props.filter((_, i) => i !== prIdx) };
      }
      const hzIdx = prev.hazards.findIndex((hz) =>
        hz.kind === 'pendulum'
          ? hitBox((hz.pivotX ?? hz.x) - 20, (hz.pivotY ?? hz.y) - 20, 40, 200)
          : hitBox(hz.x, hz.y, hz.w, hz.h)
      );
      if (hzIdx >= 0) {
        return { ...prev, hazards: prev.hazards.filter((_, i) => i !== hzIdx) };
      }
      const platIdx = prev.platforms.findIndex((p) => hitBox(p.x, p.y, p.w, p.h));
      if (platIdx >= 0) {
        return { ...prev, platforms: prev.platforms.filter((_, i) => i !== platIdx) };
      }
      return prev;
    });
  };

  const handleSave = () => {
    onSaveCustomLevel(draft);
    setSaveToast('已保存到本地图鉴！');
    setTimeout(() => setSaveToast(''), 2200);
  };

  const maxCamX = Math.max(0, draft.worldWidth - viewMetricsRef.current.viewLogicalW);

  return (
    <div className="h-dvh w-screen flex flex-col overflow-hidden bg-[#FAF8F2] select-none">
      {/* Top Editor Bar */}
      <header className="h-12 w-full px-3 bg-white border-b-2 border-zinc-900 flex items-center justify-between gap-2 shrink-0 z-20 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBackHome}
            className="h-8 px-2.5 bg-white border border-zinc-900 rounded text-xs font-bold flex items-center gap-1 hover:bg-zinc-100 whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">首页</span>
          </button>

          <input
            type="text"
            value={draft.title}
            maxLength={20}
            onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
            aria-label="关卡名称"
            className="h-8 w-32 sm:w-44 px-2.5 bg-[#FAF8F2] border border-zinc-900 rounded text-xs font-extrabold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />

          <select
            value={draft.mode}
            onChange={(e) => setDraft((prev) => ({ ...prev, mode: e.target.value as GameMode }))}
            aria-label="玩法模式"
            className="h-8 px-2 bg-white border border-zinc-900 rounded text-xs font-bold cursor-pointer"
          >
            <option value="puzzle">脑洞解谜</option>
            <option value="classic">经典闯关</option>
            <option value="race">竞速比赛</option>
          </select>

          <select
            value={draft.worldWidth}
            onChange={(e) => setDraft((prev) => ({ ...prev, worldWidth: Number(e.target.value) }))}
            aria-label="画布长度"
            className="h-8 px-2 bg-white border border-zinc-900 rounded text-xs font-bold cursor-pointer hidden md:block"
          >
            <option value={1280}>单屏 1280</option>
            <option value={1600}>标准 1600</option>
            <option value={2200}>长图 2200</option>
            <option value={3200}>竞速长图 3200</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="撤销上一步"
            className="h-8 px-2.5 bg-white border border-zinc-900 rounded text-xs font-bold flex items-center gap-1 hover:bg-zinc-100 disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">撤销</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLibraryModal(true)}
            title="我的草稿库"
            className="h-8 px-2.5 bg-white border border-zinc-900 rounded text-xs font-bold flex items-center gap-1 hover:bg-zinc-100 whitespace-nowrap cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden md:inline">草稿库</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="h-8 px-2.5 bg-white border border-zinc-900 rounded text-xs font-bold flex items-center gap-1 hover:bg-amber-50 whitespace-nowrap cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">保存</span>
          </button>

          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className="h-8 px-2.5 bg-amber-50 border border-zinc-900 rounded text-xs font-bold flex items-center gap-1 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>分享码</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSaveCustomLevel(draft);
              onPlaytest(draft);
            }}
            className="h-8 px-3.5 bg-zinc-900 text-white border border-zinc-900 rounded text-xs font-extrabold flex items-center gap-1.5 hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>本地试玩</span>
          </button>
        </div>
      </header>

      {/* Main Editor Canvas Area */}
      <div ref={containerRef} className="relative flex-1 w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`block w-full h-full touch-none ${
            activeTool === 'delete' ? 'cursor-not-allowed' : 'cursor-crosshair'
          }`}
        />

        {/* Top-left quick helper strip (Snap + Trigger Bind + Door Lock toggle) */}
        <div className="absolute top-2.5 left-3 z-10 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSnapEnabled((s) => !s)}
            className={`h-7 px-2.5 rounded border text-xs font-bold cursor-pointer ${
              snapEnabled
                ? 'bg-zinc-900 text-white border-zinc-900'
                : 'bg-white/90 text-zinc-700 border-zinc-900'
            }`}
          >
            网格吸附: {snapEnabled ? '开' : '关'}
          </button>

          <select
            value={bindTrigger}
            onChange={(e) => setBindTrigger(e.target.value)}
            aria-label="绑定开关联动"
            className="h-7 px-2 bg-white/95 border border-zinc-900 rounded text-xs font-bold cursor-pointer"
          >
            <option value="">新放平台/刺：无联动</option>
            <option value="sw_a">联动开关 A (触发消失)</option>
            <option value="sw_b">联动开关 B (触发消失)</option>
          </select>

          <button
            type="button"
            onClick={() =>
              commitDraft((prev) => ({
                ...prev,
                door: {
                  ...prev.door,
                  locked: !prev.door.locked,
                  linkedUnlockTriggerId: !prev.door.locked ? 'custom_door_unlock' : undefined,
                },
              }))
            }
            className={`h-7 px-2.5 rounded border text-xs font-bold cursor-pointer ${
              draft.door.locked
                ? 'bg-amber-100 text-amber-900 border-zinc-900'
                : 'bg-white/90 text-zinc-800 border-zinc-900'
            }`}
          >
            终点门: {draft.door.locked ? '已上锁' : '开启'}
          </button>

          {activeTool === 'plaque' && (
            <button
              type="button"
              onClick={() => setShowPlaquePanel((v) => !v)}
              className="h-7 px-2.5 rounded border border-zinc-900 bg-amber-50 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>文字内容设置</span>
            </button>
          )}
        </div>

        {/* Camera Horizontal Pan Strip at Top-Right */}
        {maxCamX > 10 && (
          <div className="absolute top-2.5 right-3 z-10 bg-white/95 border border-zinc-900 rounded-md px-2 py-1 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCameraX((c) => Math.max(0, c - 240))}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-zinc-100 cursor-pointer"
              aria-label="画布左移"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="range"
              min={0}
              max={Math.ceil(maxCamX)}
              value={Math.min(cameraX, maxCamX)}
              onChange={(e) => setCameraX(Number(e.target.value))}
              aria-label="画布水平滚动"
              className="w-24 sm:w-32 accent-zinc-900 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setCameraX((c) => Math.min(maxCamX, c + 240))}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-zinc-100 cursor-pointer"
              aria-label="画布右移"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Save Confirmation Toast */}
        {saveToast && (
          <div className="absolute top-12 left-1/2 -translate-x-1/2 z-20 bg-zinc-900 text-white text-xs font-bold px-3.5 py-1.5 rounded-md shadow">
            {saveToast}
          </div>
        )}

        {/* Plaque Configuration Popover */}
        {showPlaquePanel && activeTool === 'plaque' && (
          <div className="absolute top-12 left-3 z-20 w-72 bg-[#FAF8F2] sketch-box-sm rounded-lg p-3.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between font-extrabold text-zinc-900">
              <span>文字机关属性（点选后在画布单击放置）</span>
              <button
                type="button"
                onClick={() => setShowPlaquePanel(false)}
                className="text-zinc-500 hover:text-zinc-900 cursor-pointer"
              >
                收起
              </button>
            </div>
            <label className="block space-y-1">
              <span className="font-bold text-zinc-700">初始文字</span>
              <input
                type="text"
                value={plaqueCfg.text}
                onChange={(e) => setPlaqueCfg((c) => ({ ...c, text: e.target.value }))}
                className="w-full px-2 py-1 bg-white border border-zinc-900 rounded"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-bold text-zinc-700">触发后文字</span>
              <input
                type="text"
                value={plaqueCfg.alteredText}
                onChange={(e) => setPlaqueCfg((c) => ({ ...c, alteredText: e.target.value }))}
                className="w-full px-2 py-1 bg-white border border-zinc-900 rounded"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="font-bold text-zinc-700">高亮字词</span>
                <input
                  type="text"
                  value={plaqueCfg.clickableToken}
                  onChange={(e) => setPlaqueCfg((c) => ({ ...c, clickableToken: e.target.value }))}
                  className="w-full px-2 py-1 bg-white border border-zinc-900 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-bold text-zinc-700">触发效果</span>
                <select
                  value={plaqueCfg.action}
                  onChange={(e) =>
                    setPlaqueCfg((c) => ({ ...c, action: e.target.value as InteractiveWordAction }))
                  }
                  className="w-full px-1.5 py-1 bg-white border border-zinc-900 rounded"
                >
                  <option value="erase_word">消除关联障碍</option>
                  <option value="unlock_door">解锁终点门</option>
                  <option value="flip_gravity">重力反转</option>
                  <option value="flip_controls">左右反转</option>
                </select>
              </label>
            </div>
            {(plaqueCfg.action === 'erase_word' || plaqueCfg.action === 'toggle_trigger') && (
              <label className="block space-y-1">
                <span className="font-bold text-zinc-700">关联开关组</span>
                <select
                  value={plaqueCfg.triggerId}
                  onChange={(e) => setPlaqueCfg((c) => ({ ...c, triggerId: e.target.value }))}
                  className="w-full px-2 py-1 bg-white border border-zinc-900 rounded"
                >
                  <option value="sw_a">开关 A (sw_a)</option>
                  <option value="sw_b">开关 B (sw_b)</option>
                </select>
              </label>
            )}
          </div>
        )}
      </div>

      {/* Bottom Compact Sketch Tool Palette */}
      <footer className="w-full bg-white border-t-2 border-zinc-900 px-3 py-2 shrink-0 z-20">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {TOOL_OPTIONS.map((tool) => {
            const active = activeTool === tool.id;
            const isDelete = tool.id === 'delete';
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  setActiveTool(tool.id);
                  if (tool.id === 'plaque') setShowPlaquePanel(true);
                }}
                className={`h-8 px-2.5 rounded border text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer transition-colors ${
                  active
                    ? isDelete
                      ? 'bg-red-600 text-white border-red-700'
                      : 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-[#FAF8F2] text-zinc-800 border-zinc-400 hover:border-zinc-900'
                }`}
              >
                {isDelete && <Eraser className="w-3.5 h-3.5" />}
                <span>{tool.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => commitDraft(() => createStarterCustomLevel(draft.id))}
            title="重置为初始底板"
            className="h-8 px-2.5 rounded border border-zinc-400 bg-white text-xs font-bold text-zinc-700 hover:border-zinc-900 whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer ml-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重置模板</span>
          </button>
        </div>
      </footer>

      {showShareModal && (
        <ShareCodeModal
          currentLevel={draft}
          onImportToEditor={(imported) => {
            commitDraft(() => imported);
            setCameraX(0);
          }}
          onPlayImported={(imported) => {
            setShowShareModal(false);
            onSaveCustomLevel(imported);
            onPlaytest(imported);
          }}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* Local Saved Drafts Library Modal */}
      {showLibraryModal && (
        <div className="fixed inset-0 z-50 bg-zinc-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#FAF8F2] sketch-box rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b-2 border-zinc-900 bg-white flex items-center justify-between">
              <h2 className="text-base font-extrabold text-zinc-900">我的本地关卡草稿</h2>
              <button
                type="button"
                onClick={() => setShowLibraryModal(false)}
                className="text-xs font-bold px-2 py-1 border border-zinc-900 rounded bg-white cursor-pointer"
              >
                关闭
              </button>
            </div>
            <div className="p-4 space-y-2.5 max-h-80 overflow-y-auto">
              <button
                type="button"
                onClick={() => {
                  const fresh = createStarterCustomLevel();
                  setDraft(fresh);
                  setUndoStack([]);
                  setCameraX(0);
                  setShowLibraryModal(false);
                }}
                className="w-full py-2.5 px-3 bg-zinc-900 text-white rounded-lg text-xs font-bold text-center cursor-pointer"
              >
                + 新建空白关卡草稿
              </button>

              {savedCustomLevels.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-6">暂无已保存的自制关卡，点击上方“保存”即可存入。</p>
              ) : (
                savedCustomLevels.map((lvl) => (
                  <div
                    key={lvl.id}
                    className="p-3 bg-white border-2 border-zinc-900 rounded-lg flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-zinc-900 truncate">{lvl.title}</div>
                      <div className="text-xs text-zinc-500">
                        {lvl.mode === 'puzzle' ? '脑洞解谜' : lvl.mode === 'race' ? '竞速比赛' : '经典闯关'} · 长度 {lvl.worldWidth}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setDraft(structuredClone(lvl));
                          setUndoStack([]);
                          setCameraX(0);
                          setShowLibraryModal(false);
                        }}
                        className="px-2.5 py-1.5 bg-amber-50 border border-zinc-900 rounded text-xs font-bold cursor-pointer"
                      >
                        编辑
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomLevel(lvl.id)}
                        aria-label="删除"
                        className="p-1.5 bg-white border border-zinc-300 rounded text-zinc-500 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
