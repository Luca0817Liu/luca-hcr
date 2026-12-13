import { QualityLevel, SkinDef } from '../types/game';
import {
  GameWorld,
  isPlatformSolid,
  RemotePlayerRenderState,
  RuntimeAIRacer,
  RuntimeDoor,
  RuntimeHazard,
  RuntimePlaque,
  RuntimePlatform,
  RuntimeProp,
} from './physicsEngine';

function pseudoRand(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function drawSketchLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  seed: number,
  wobbleAmp: number,
  doubleStroke: boolean
) {
  const midX = (x1 + x2) / 2 + (pseudoRand(seed) - 0.5) * wobbleAmp * 2;
  const midY = (y1 + y2) / 2 + (pseudoRand(seed + 1.3) - 0.5) * wobbleAmp * 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, midY, x2, y2);
  ctx.stroke();

  if (doubleStroke) {
    ctx.save();
    ctx.globalAlpha *= 0.35;
    ctx.beginPath();
    ctx.moveTo(x1 + 0.8, y1 + 0.6);
    ctx.lineTo(x2 - 0.6, y2 + 0.8);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSketchRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  wobbleAmp: number,
  doubleStroke: boolean
) {
  drawSketchLine(ctx, x, y, x + w, y, seed + 1, wobbleAmp, doubleStroke);
  drawSketchLine(ctx, x + w, y, x + w, y + h, seed + 2, wobbleAmp, doubleStroke);
  drawSketchLine(ctx, x + w, y + h, x, y + h, seed + 3, wobbleAmp, doubleStroke);
  drawSketchLine(ctx, x, y + h, x, y, seed + 4, wobbleAmp, doubleStroke);
}

function isVisible(camX: number, viewW: number, x: number, w: number, pad = 140): boolean {
  return x + w >= camX - pad && x <= camX + viewW + pad;
}

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  canvasWidth: number,
  canvasHeight: number,
  skin: SkinDef,
  quality: QualityLevel
): { scale: number; offsetX: number; offsetY: number; viewLogicalW: number } {
  const logicalH = world.level.worldHeight; // 720
  const scale = canvasHeight / logicalH;
  const viewLogicalW = canvasWidth / scale;

  const wobbleTick = quality === 'high' ? Math.floor(world.elapsedSec * 5) : 0;
  const wobbleAmp = quality === 'low' ? 0 : quality === 'medium' ? 0.8 : 1.35;
  const doubleStroke = quality !== 'low';

  // 1. Paper Background
  ctx.fillStyle = '#FAF8F2';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  ctx.save();
  ctx.scale(scale, scale);

  // Subtle ruled notebook lines & paper grain (fixed in screen/world parallax)
  drawPaperBackdrop(ctx, world.cameraX, viewLogicalW, logicalH, quality);

  // Translate to world camera space
  ctx.save();
  ctx.translate(-world.cameraX, 0);

  // Left binding margin line at x=0 if minX < 0
  if ((world.level.minX ?? 0) < 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, logicalH);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Render Platforms (with frustum culling)
  for (let i = 0; i < world.platforms.length; i++) {
    const p = world.platforms[i];
    if (!isVisible(world.cameraX, viewLogicalW, p.currX, p.w)) continue;
    renderPlatform(ctx, p, world, i + wobbleTick * 0.1, wobbleAmp, doubleStroke);
  }

  // 3. Render Plaques (Interactive Tea-Egg Text Signs)
  for (const pl of world.plaques) {
    if (!isVisible(world.cameraX, viewLogicalW, pl.x, 300)) continue;
    renderPlaque(ctx, pl, world);
  }

  // 4. Render Props (Eraser, Crates, Planks, Plates, Portals)
  for (const pr of world.props) {
    if (pr.consumed) continue;
    if (!isVisible(world.cameraX, viewLogicalW, pr.currX, pr.w)) continue;
    renderProp(ctx, pr, world, wobbleAmp);
  }

  // 5. Render Fake Doors & Real Goal Door
  for (const fd of world.fakeDoors) {
    if (!isVisible(world.cameraX, viewLogicalW, fd.currX, fd.w)) continue;
    renderDoor(ctx, fd, world, true, wobbleAmp);
  }
  if (isVisible(world.cameraX, viewLogicalW, world.door.currX, world.door.w)) {
    renderDoor(ctx, world.door, world, false, wobbleAmp);
  }

  // 6. Render Hazards
  for (let i = 0; i < world.hazards.length; i++) {
    const hz = world.hazards[i];
    if (hz.erased) continue;
    if (!isVisible(world.cameraX, viewLogicalW, hz.currX, hz.w, 220)) continue;
    renderHazard(ctx, hz, world, i, wobbleAmp);
  }

  // 7. Render Collectibles (Chalks & Stars)
  for (const col of world.collectibles) {
    if (col.collected) continue;
    if (!isVisible(world.cameraX, viewLogicalW, col.currX - 20, 40)) continue;
    renderCollectible(ctx, col.currX, col.currY + Math.sin(col.bobPhase) * 4, col.kind);
  }

  // 8. Render AI Racers
  for (const ai of world.aiRacers) {
    if (!isVisible(world.cameraX, viewLogicalW, ai.x, ai.w)) continue;
    renderAIRacer(ctx, ai);
  }

  // 8.5 Render Online Remote Players
  if (world.remotePlayers && world.remotePlayers.length > 0) {
    for (const rp of world.remotePlayers) {
      if (!isVisible(world.cameraX, viewLogicalW, rp.x, 40)) continue;
      renderRemotePlayer(ctx, rp);
    }
  }

  // 9. Render Player Stickman
  renderPlayerStickman(ctx, world, skin);

  // 10. Render Particles & Floating Toasts
  renderParticlesAndToasts(ctx, world);

  ctx.restore(); // End world camera space

  // 11. Chalk Crumb Level Entrance Transition
  if (world.transitionTimer > 0) {
    const progress = world.transitionTimer / 0.45;
    ctx.save();
    ctx.fillStyle = `rgba(250, 248, 242, ${progress * 0.92})`;
    ctx.fillRect(0, 0, viewLogicalW, logicalH);
    ctx.fillStyle = '#18181B';
    for (let i = 0; i < 28; i++) {
      const cx = pseudoRand(i * 3.1) * viewLogicalW;
      const cy = pseudoRand(i * 7.7) * logicalH;
      ctx.beginPath();
      ctx.arc(cx, cy, 4 * progress, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore(); // End logical scale

  return { scale, offsetX: 0, offsetY: 0, viewLogicalW };
}

function drawPaperBackdrop(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  viewH: number,
  quality: QualityLevel
) {
  ctx.save();
  // Soft ruled sketchbook horizontal lines
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.045)';
  ctx.lineWidth = 1;
  const lineGap = 40;
  for (let y = 40; y < viewH; y += lineGap) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(viewW, y);
    ctx.stroke();
  }

  if (quality !== 'low') {
    // Vertical light grid lines scrolling slowly
    const gridGap = 40;
    const offsetX = -(camX % gridGap);
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.03)';
    for (let x = offsetX; x < viewW; x += gridGap) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, viewH);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function renderPlatform(
  ctx: CanvasRenderingContext2D,
  p: RuntimePlatform,
  world: GameWorld,
  seed: number,
  wobbleAmp: number,
  doubleStroke: boolean
) {
  if (p.kind === 'secret_crack') {
    if (p.state === 'erased') return;
    // Faint shimmer ONLY when player is close (<140px)
    const dist = Math.hypot(world.player.x - p.currX, world.player.y - p.currY);
    const nearGlow = Math.max(0, 1 - dist / 150);
    ctx.save();
    ctx.fillStyle = nearGlow > 0.1 ? `rgba(217, 119, 6, ${nearGlow * 0.18})` : '#EFECE4';
    ctx.fillRect(p.currX, p.currY, p.w, p.h);
    ctx.strokeStyle = nearGlow > 0.15 ? '#D97706' : '#18181B';
    ctx.lineWidth = 2;
    drawSketchRect(ctx, p.currX, p.currY, p.w, p.h, seed, wobbleAmp, doubleStroke);
    // Draw subtle hand-drawn crack zig-zag
    ctx.beginPath();
    ctx.moveTo(p.currX + p.w * 0.5, p.currY + 6);
    ctx.lineTo(p.currX + p.w * 0.25, p.currY + p.h * 0.35);
    ctx.lineTo(p.currX + p.w * 0.72, p.currY + p.h * 0.65);
    ctx.lineTo(p.currX + p.w * 0.4, p.currY + p.h - 6);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (!isPlatformSolid(p, world)) return;

  ctx.save();
  if (p.kind === 'fake_floor') {
    // Dashed sketch line!
    ctx.strokeStyle = p.state === 'crumbling' ? '#DC2626' : '#3F3F46';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(p.currX, p.currY, p.w, p.h);
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }

  if (p.kind === 'oneway') {
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 3;
    drawSketchLine(ctx, p.currX, p.currY + 2, p.currX + p.w, p.currY + 2, seed, wobbleAmp, doubleStroke);
    ctx.strokeStyle = '#71717A';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(p.currX + 4, p.currY + 10);
    ctx.lineTo(p.currX + p.w - 4, p.currY + 10);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (p.kind === 'erasable_wall') {
    ctx.fillStyle = 'rgba(24, 24, 27, 0.08)';
    ctx.fillRect(p.currX, p.currY, p.w, p.h);
    // Scribble crosshatch indicating erasable pencil/ink
    ctx.strokeStyle = '#27272A';
    ctx.lineWidth = 2;
    drawSketchRect(ctx, p.currX, p.currY, p.w, p.h, seed, wobbleAmp, doubleStroke);
    ctx.beginPath();
    for (let yy = p.currY + 12; yy < p.currY + p.h - 8; yy += 18) {
      ctx.moveTo(p.currX + 4, yy);
      ctx.lineTo(p.currX + p.w - 4, yy + 10);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (p.kind === 'bounce') {
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(p.currX, p.currY, p.w, p.h);
    drawSketchRect(ctx, p.currX, p.currY, p.w, p.h, seed, wobbleAmp, false);
    // Spring zigzag inside
    ctx.beginPath();
    ctx.moveTo(p.currX + 8, p.currY + p.h - 3);
    ctx.lineTo(p.currX + p.w * 0.35, p.currY + 4);
    ctx.lineTo(p.currX + p.w * 0.65, p.currY + p.h - 3);
    ctx.lineTo(p.currX + p.w - 8, p.currY + 4);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Standard solid / moving / breakable platform
  ctx.fillStyle = p.kind === 'moving' ? '#F4F4F5' : '#FFFFFF';
  ctx.fillRect(p.currX, p.currY, p.w, p.h);

  // Diagonal pencil hatching inside platform top strip
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.14)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let hx = p.currX + 6; hx < p.currX + p.w - 4; hx += 16) {
    ctx.moveTo(hx, p.currY + 2);
    ctx.lineTo(hx - 6, Math.min(p.currY + p.h - 2, p.currY + 14));
  }
  ctx.stroke();

  ctx.strokeStyle = p.kind === 'breakable' && p.state === 'crumbling' ? '#DC2626' : '#18181B';
  ctx.lineWidth = 2.5;
  drawSketchRect(ctx, p.currX, p.currY, p.w, p.h, seed, wobbleAmp, doubleStroke);

  if (p.kind === 'breakable') {
    ctx.beginPath();
    ctx.moveTo(p.currX + p.w * 0.45, p.currY);
    ctx.lineTo(p.currX + p.w * 0.52, p.currY + p.h * 0.6);
    ctx.lineTo(p.currX + p.w * 0.42, p.currY + p.h);
    ctx.stroke();
  }
  ctx.restore();
}

function renderPlaque(ctx: CanvasRenderingContext2D, pl: RuntimePlaque, world: GameWorld) {
  const displayText = pl.activated ? pl.alteredText : pl.text;
  const isHovered = world.hoverPlaqueId === pl.id;
  const distToPlayer = Math.hypot(world.player.x + 12 - (pl.x + 80), world.player.y + 24 - (pl.y + 16));
  const nearPlayer = distToPlayer < 130;

  ctx.save();
  ctx.font = 'bold 15px "Plus Jakarta Sans", "PingFang SC", sans-serif';
  const textW = ctx.measureText(displayText).width;
  const boxW = Math.max(165, textW + 30);
  const boxH = 38;

  // Sign post
  ctx.strokeStyle = '#71717A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pl.x + boxW / 2, pl.y + boxH);
  ctx.lineTo(pl.x + boxW / 2, pl.y + boxH + 18);
  ctx.stroke();

  // Glow on hover or activation
  if (isHovered || pl.glowTimer > 0 || (nearPlayer && pl.allowDirectClick)) {
    ctx.shadowColor = pl.activated ? 'rgba(217, 119, 6, 0.45)' : 'rgba(37, 99, 235, 0.35)';
    ctx.shadowBlur = isHovered ? 12 : 7;
  }

  ctx.fillStyle = pl.activated ? '#FEF3C7' : '#FFFFFF';
  ctx.fillRect(pl.x, pl.y, boxW, boxH);
  ctx.shadowBlur = 0;

  ctx.strokeStyle = pl.activated ? '#D97706' : isHovered ? '#2563EB' : '#18181B';
  ctx.lineWidth = isHovered ? 2.5 : 2;
  ctx.strokeRect(pl.x, pl.y, boxW, boxH);

  // Render text with clickable token highlighted subtly
  const token = !pl.activated ? pl.clickableToken : undefined;
  if (token && displayText.includes(token) && pl.allowDirectClick) {
    const idx = displayText.indexOf(token);
    const before = displayText.slice(0, idx);
    const after = displayText.slice(idx + token.length);

    let cursorX = pl.x + 15;
    const textY = pl.y + 24;

    ctx.fillStyle = '#18181B';
    ctx.fillText(before, cursorX, textY);
    cursorX += ctx.measureText(before).width;

    const tokW = ctx.measureText(token).width;
    ctx.fillStyle = isHovered ? '#DBEAFE' : '#FEF3C7';
    ctx.fillRect(cursorX - 2, pl.y + 7, tokW + 4, 22);
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cursorX - 2, pl.y + 7, tokW + 4, 22);

    ctx.fillStyle = '#B45309';
    ctx.fillText(token, cursorX, textY);
    cursorX += tokW;

    ctx.fillStyle = '#18181B';
    ctx.fillText(after, cursorX, textY);
  } else {
    ctx.fillStyle = pl.activated ? '#92400E' : '#18181B';
    ctx.fillText(displayText, pl.x + 15, pl.y + 24);
  }

  ctx.restore();
}

function renderProp(ctx: CanvasRenderingContext2D, pr: RuntimeProp, world: GameWorld, wobbleAmp: number) {
  const isHover = world.hoverPropId === pr.id || pr.isDragging;
  ctx.save();

  if (pr.kind === 'eraser') {
    if (isHover) {
      ctx.shadowColor = 'rgba(217, 119, 6, 0.5)';
      ctx.shadowBlur = 10;
    }
    // Classic two-tone sketch eraser (pink/white with black ink outline)
    ctx.fillStyle = '#FCA5A5';
    ctx.fillRect(pr.currX, pr.currY, pr.w * 0.45, pr.h);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(pr.currX + pr.w * 0.45, pr.currY, pr.w * 0.55, pr.h);
    ctx.strokeStyle = isHover ? '#D97706' : '#18181B';
    ctx.lineWidth = 2.2;
    drawSketchRect(ctx, pr.currX, pr.currY, pr.w, pr.h, 11, wobbleAmp * 0.5, false);
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = '#18181B';
    ctx.fillText('橡皮', pr.currX + 26, pr.currY + 22);
  } else if (pr.kind === 'box') {
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(pr.currX, pr.currY, pr.w, pr.h);
    ctx.strokeStyle = isHover ? '#D97706' : '#18181B';
    ctx.lineWidth = 2.3;
    drawSketchRect(ctx, pr.currX, pr.currY, pr.w, pr.h, 22, wobbleAmp * 0.6, false);
    // Cross diagonal inside crate
    ctx.beginPath();
    ctx.moveTo(pr.currX + 4, pr.currY + 4);
    ctx.lineTo(pr.currX + pr.w - 4, pr.currY + pr.h - 4);
    ctx.moveTo(pr.currX + pr.w - 4, pr.currY + 4);
    ctx.lineTo(pr.currX + 4, pr.currY + pr.h - 4);
    ctx.stroke();
  } else if (pr.kind === 'bridge_plank') {
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(pr.currX, pr.currY, pr.w, pr.h);
    ctx.strokeStyle = isHover ? '#2563EB' : '#18181B';
    ctx.lineWidth = 2.4;
    drawSketchRect(ctx, pr.currX, pr.currY, pr.w, pr.h, 33, wobbleAmp * 0.5, false);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#92400E';
    ctx.fillText('⇄ 可拖动木桥', pr.currX + pr.w / 2 - 42, pr.currY + 15);
  } else if (pr.kind === 'key') {
    ctx.strokeStyle = '#D97706';
    ctx.fillStyle = '#FEF3C7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pr.currX + 10, pr.currY + 14, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pr.currX + 18, pr.currY + 14);
    ctx.lineTo(pr.currX + 36, pr.currY + 14);
    ctx.lineTo(pr.currX + 36, pr.currY + 21);
    ctx.moveTo(pr.currX + 29, pr.currY + 14);
    ctx.lineTo(pr.currX + 29, pr.currY + 20);
    ctx.stroke();
  } else if (pr.kind === 'plate') {
    ctx.fillStyle = pr.active ? '#10B981' : '#EF4444';
    const h = pr.active ? 5 : pr.h;
    const y = pr.active ? pr.currY + (pr.h - 5) : pr.currY;
    ctx.fillRect(pr.currX, y, pr.w, h);
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2;
    ctx.strokeRect(pr.currX, y, pr.w, h);
  } else if (pr.kind === 'teleporter' || pr.kind === 'secret_portal') {
    // Completely invisible during gameplay; teleport collision still works
    ctx.restore();
    return;
  } else if (pr.kind === 'checkpoint') {
    // Flagpole + waving doodle flag
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(pr.currX + 8, pr.currY + pr.h);
    ctx.lineTo(pr.currX + 8, pr.currY);
    ctx.stroke();

    ctx.fillStyle = pr.active ? '#10B981' : '#E4E4E7';
    ctx.beginPath();
    ctx.moveTo(pr.currX + 8, pr.currY + 2);
    ctx.lineTo(pr.currX + pr.w + 4, pr.currY + 11 + Math.sin(world.elapsedSec * 5) * 2);
    ctx.lineTo(pr.currX + 8, pr.currY + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (pr.kind === 'switch_button') {
    ctx.fillStyle = pr.active ? '#10B981' : '#F59E0B';
    const bh = pr.active ? 8 : pr.h;
    const by = pr.active ? pr.currY + (pr.h - 8) : pr.currY;
    ctx.fillRect(pr.currX, by, pr.w, bh);
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2;
    ctx.strokeRect(pr.currX, by, pr.w, bh);
    ctx.font = 'bold 10px sans-serif';
    ctx.fillStyle = '#18181B';
    ctx.fillText(pr.active ? 'ON' : 'BTN', pr.currX + 6, by + (pr.active ? 7 : 12));
  } else if (pr.kind === 'trampoline_prop') {
    if (isHover) {
      ctx.shadowColor = 'rgba(217, 119, 6, 0.45)';
      ctx.shadowBlur = 8;
    }
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(pr.currX, pr.currY, pr.w, pr.h);
    ctx.strokeStyle = isHover ? '#2563EB' : '#D97706';
    ctx.lineWidth = 2.4;
    drawSketchRect(ctx, pr.currX, pr.currY, pr.w, pr.h, 55, wobbleAmp * 0.5, false);
    ctx.beginPath();
    ctx.moveTo(pr.currX + 8, pr.currY + pr.h - 2);
    ctx.lineTo(pr.currX + pr.w * 0.35, pr.currY + 4);
    ctx.lineTo(pr.currX + pr.w * 0.65, pr.currY + pr.h - 2);
    ctx.lineTo(pr.currX + pr.w - 8, pr.currY + 4);
    ctx.stroke();
  } else if (pr.kind === 'balloon') {
    if (isHover) {
      ctx.shadowColor = 'rgba(220, 38, 38, 0.35)';
      ctx.shadowBlur = 10;
    }
    const bx = pr.currX + pr.w / 2;
    const by = pr.currY + pr.h * 0.44 + Math.sin(world.elapsedSec * 3) * 2.5;
    ctx.fillStyle = '#FCA5A5';
    ctx.strokeStyle = isHover ? '#D97706' : '#18181B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(bx, by, pr.w * 0.46, pr.h * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Balloon string
    ctx.beginPath();
    ctx.moveTo(bx, by + pr.h * 0.44);
    ctx.quadraticCurveTo(bx - 5, by + pr.h * 0.72, bx + 2, by + pr.h * 0.95);
    ctx.stroke();
  } else if (pr.kind === 'fan') {
    const fanOff = pr.linkedTriggerId ? Boolean(world.triggers[pr.linkedTriggerId]) : false;
    const dir = pr.windDir ?? 'up';
    const range = pr.windRange ?? 240;

    // Fan casing
    ctx.fillStyle = '#E4E4E7';
    ctx.fillRect(pr.currX, pr.currY, pr.w, pr.h);
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2.2;
    drawSketchRect(ctx, pr.currX, pr.currY, pr.w, pr.h, 66, wobbleAmp * 0.4, false);

    // Spinning blades inside
    ctx.save();
    ctx.translate(pr.currX + pr.w / 2, pr.currY + pr.h / 2);
    ctx.rotate(fanOff ? 0 : world.elapsedSec * 14);
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.restore();

    // Animated wind lines
    if (!fanOff) {
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = -(world.elapsedSec * 130);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        if (dir === 'up') {
          const wx = pr.currX + 10 + i * ((pr.w - 20) / 2);
          ctx.moveTo(wx, pr.currY - 6);
          ctx.lineTo(wx, pr.currY - range);
        } else if (dir === 'right') {
          const wy = pr.currY + 8 + i * ((pr.h - 16) / 2);
          ctx.moveTo(pr.currX + pr.w + 6, wy);
          ctx.lineTo(pr.currX + pr.w + range, wy);
        } else {
          const wy = pr.currY + 8 + i * ((pr.h - 16) / 2);
          ctx.moveTo(pr.currX - 6, wy);
          ctx.lineTo(pr.currX - range, wy);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
  }

  ctx.restore();
}

function renderDoor(
  ctx: CanvasRenderingContext2D,
  door: RuntimeDoor,
  world: GameWorld,
  isFake: boolean,
  wobbleAmp: number
) {
  const unlocked =
    !door.locked ||
    (door.linkedUnlockTriggerId && Boolean(world.triggers[door.linkedUnlockTriggerId]));

  ctx.save();
  ctx.fillStyle = isFake && door.prankTriggered ? '#FEE2E2' : unlocked ? '#FEF3C7' : '#E4E4E7';
  ctx.fillRect(door.currX, door.currY, door.w, door.h);

  ctx.strokeStyle = isFake && door.prankTriggered ? '#DC2626' : '#18181B';
  ctx.lineWidth = 2.6;
  drawSketchRect(ctx, door.currX, door.currY, door.w, door.h, 77, wobbleAmp * 0.6, true);

  // Door arch / inner line
  ctx.beginPath();
  ctx.arc(door.currX + door.w / 2, door.currY + 26, door.w * 0.3, Math.PI, 0);
  ctx.stroke();

  // Doorknob
  ctx.fillStyle = '#18181B';
  ctx.beginPath();
  ctx.arc(door.currX + door.w - 11, door.currY + door.h * 0.56, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Padlock icon if locked
  if (!unlocked && !isFake) {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(door.currX + 17, door.currY + 42, 20, 16);
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2;
    ctx.strokeRect(door.currX + 17, door.currY + 42, 20, 16);
    ctx.beginPath();
    ctx.arc(door.currX + 27, door.currY + 42, 6, Math.PI, 0);
    ctx.stroke();
  }

  // Little running stickman legs on runaway door!
  const doorStopped = door.linkedStopTriggerId ? Boolean(world.triggers[door.linkedStopTriggerId]) : false;
  if (door.runsAway && !doorStopped) {
    const legSwing = Math.abs(door.vx) > 5 ? Math.sin(world.elapsedSec * 16) * 8 : 0;
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(door.currX + 16, door.currY + door.h);
    ctx.lineTo(door.currX + 14 + legSwing, door.currY + door.h + 12);
    ctx.moveTo(door.currX + 38, door.currY + door.h);
    ctx.lineTo(door.currX + 40 - legSwing, door.currY + door.h + 12);
    ctx.stroke();
  }

  // If fake door prank sprung, show spikes!
  if (isFake && door.prankTriggered) {
    ctx.fillStyle = '#DC2626';
    for (let sx = door.currX + 4; sx < door.currX + door.w - 8; sx += 12) {
      ctx.beginPath();
      ctx.moveTo(sx, door.currY + door.h);
      ctx.lineTo(sx + 6, door.currY + door.h - 22);
      ctx.lineTo(sx + 12, door.currY + door.h);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

function renderHazard(
  ctx: CanvasRenderingContext2D,
  hz: RuntimeHazard,
  world: GameWorld,
  idx: number,
  wobbleAmp: number
) {
  const isDisabled = hz.linkedTriggerId && hz.disableOnTrigger && world.triggers[hz.linkedTriggerId];
  if (isDisabled) return;

  const isSafeTurned = hz.linkedTriggerId && hz.turnSafeOnTrigger && world.triggers[hz.linkedTriggerId];

  ctx.save();
  if (hz.kind === 'spike' || hz.kind === 'fake_spike') {
    const spikeCount = Math.max(2, Math.floor(hz.w / 16));
    const sw = hz.w / spikeCount;

    if (isSafeTurned) {
      // Flattened safe doodle grass!
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < spikeCount; i++) {
        const sx = hz.currX + i * sw;
        ctx.moveTo(sx + 2, hz.currY + hz.h);
        ctx.quadraticCurveTo(sx + sw / 2, hz.currY + hz.h - 10, sx + sw - 2, hz.currY + hz.h);
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.strokeStyle = hz.kind === 'fake_spike' ? '#3F3F46' : '#18181B';
    ctx.fillStyle = hz.kind === 'fake_spike' ? 'rgba(63, 63, 70, 0.14)' : 'rgba(24, 24, 27, 0.85)';
    ctx.lineWidth = 2;
    for (let i = 0; i < spikeCount; i++) {
      const sx = hz.currX + i * sw;
      ctx.beginPath();
      if (hz.currY < 200) {
        // Ceiling spike pointing down
        ctx.moveTo(sx, hz.currY);
        ctx.lineTo(sx + sw / 2, hz.currY + hz.h);
        ctx.lineTo(sx + sw, hz.currY);
      } else {
        ctx.moveTo(sx, hz.currY + hz.h);
        ctx.lineTo(sx + sw / 2, hz.currY);
        ctx.lineTo(sx + sw, hz.currY + hz.h);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (hz.kind === 'pendulum') {
    const px = hz.pivotX ?? hz.x;
    const py = hz.pivotY ?? hz.y - 120;
    const cx = hz.currX + hz.w / 2;
    const cy = hz.currY + hz.h / 2;

    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(cx, cy);
    ctx.stroke();

    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx, cy, hz.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner crosshatch on pendulum weight
    ctx.beginPath();
    ctx.arc(cx, cy, hz.w * 0.25, 0, Math.PI * 2);
    ctx.stroke();
  } else if (hz.kind === 'gear') {
    const cx = hz.currX + hz.w / 2;
    const cy = hz.currY + hz.h / 2;
    const r = hz.w / 2;
    ctx.translate(cx, cy);
    ctx.rotate(hz.angle);

    ctx.strokeStyle = '#18181B';
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    const teeth = 8;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i * Math.PI) / teeth;
      const rad = i % 2 === 0 ? r : r * 0.72;
      const gx = Math.cos(a) * rad;
      const gy = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.stroke();
  } else if (hz.kind === 'falling_block') {
    ctx.fillStyle = '#FEE2E2';
    ctx.fillRect(hz.currX, hz.currY, hz.w, hz.h);
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2.4;
    drawSketchRect(ctx, hz.currX, hz.currY, hz.w, hz.h, idx + 40, wobbleAmp, false);
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#DC2626';
    ctx.fillText('!', hz.currX + hz.w / 2 - 3, hz.currY + hz.h / 2 + 5);
  }
  ctx.restore();
}

function renderCollectible(ctx: CanvasRenderingContext2D, x: number, y: number, kind: 'chalk' | 'star') {
  ctx.save();
  if (kind === 'star') {
    ctx.translate(x, y);
    ctx.fillStyle = '#FBBF24';
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? 13 : 6;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Chalk stub
    ctx.translate(x, y);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2;
    ctx.fillRect(-10, -5, 20, 10);
    ctx.strokeRect(-10, -5, 20, 10);
    ctx.fillStyle = '#60A5FA';
    ctx.fillRect(-10, -5, 6, 10);
  }
  ctx.restore();
}

function drawStickFigure(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  facing: 1 | -1,
  vx: number,
  vy: number,
  grounded: boolean,
  animTime: number,
  gravityDir: 1 | -1,
  strokeColor: string,
  secondaryColor: string,
  accessory: SkinDef['accessory']
) {
  ctx.save();
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx, cy);
  if (gravityDir === -1) ctx.scale(1, -1);

  const isMoving = Math.abs(vx) > 20;
  const swing = isMoving && grounded ? Math.sin(animTime) * 10 : !grounded ? 6 : 0;
  const bodyLean = isMoving ? facing * 2.5 : 0;

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Head
  const headY = -14;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(bodyLean, headY, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Expressive simple eyes
  ctx.fillStyle = strokeColor;
  ctx.beginPath();
  ctx.arc(bodyLean + facing * 3.2, headY - 1, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Accessories
  if (accessory === 'headband') {
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bodyLean - 8, headY - 4);
    ctx.lineTo(bodyLean + 8, headY - 4);
    ctx.moveTo(bodyLean - facing * 8, headY - 4);
    ctx.lineTo(bodyLean - facing * 15, headY - 1 + Math.sin(animTime) * 2);
    ctx.stroke();
  } else if (accessory === 'crown') {
    ctx.fillStyle = '#FBBF24';
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bodyLean - 6, headY - 8);
    ctx.lineTo(bodyLean - 7, headY - 15);
    ctx.lineTo(bodyLean - 2, headY - 11);
    ctx.lineTo(bodyLean, headY - 16);
    ctx.lineTo(bodyLean + 3, headY - 11);
    ctx.lineTo(bodyLean + 7, headY - 15);
    ctx.lineTo(bodyLean + 6, headY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (accessory === 'halo') {
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bodyLean, headY - 13, 7, 2.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (accessory === 'ninja') {
    // Ninja mask & flowing red tie
    ctx.fillStyle = strokeColor;
    ctx.fillRect(bodyLean - 8, headY - 1, 16, 7);
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(bodyLean - 8, headY - 3);
    ctx.lineTo(bodyLean + 8, headY - 3);
    ctx.moveTo(bodyLean - facing * 8, headY - 3);
    ctx.lineTo(bodyLean - facing * 17, headY + Math.sin(animTime * 1.4) * 3);
    ctx.stroke();
    // Bright eye slit
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(bodyLean + facing * 3.4, headY - 1.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (accessory === 'wizard_hat') {
    ctx.fillStyle = strokeColor;
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bodyLean - 12, headY - 6);
    ctx.lineTo(bodyLean + 12, headY - 6);
    ctx.lineTo(bodyLean + 2, headY - 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bodyLean - 6, headY - 9);
    ctx.lineTo(bodyLean + 6, headY - 9);
    ctx.stroke();
  } else if (accessory === 'cat_ears') {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bodyLean - 7, headY - 6);
    ctx.lineTo(bodyLean - 9, headY - 15);
    ctx.lineTo(bodyLean - 2, headY - 8);
    ctx.moveTo(bodyLean + 2, headY - 8);
    ctx.lineTo(bodyLean + 9, headY - 15);
    ctx.lineTo(bodyLean + 7, headY - 6);
    ctx.stroke();
    // Tiny whiskers
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bodyLean + facing * 6, headY + 2);
    ctx.lineTo(bodyLean + facing * 11, headY + 1);
    ctx.moveTo(bodyLean + facing * 6, headY + 4);
    ctx.lineTo(bodyLean + facing * 11, headY + 5);
    ctx.stroke();
  } else if (accessory === 'visor') {
    ctx.fillStyle = secondaryColor;
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 1.6;
    ctx.fillRect(bodyLean + (facing > 0 ? -1 : -8), headY - 4, 10, 4.5);
    ctx.strokeRect(bodyLean + (facing > 0 ? -1 : -8), headY - 4, 10, 4.5);
  }

  // Torso
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(bodyLean, headY + 8.5);
  ctx.lineTo(0, 7);
  ctx.stroke();

  // Scarf accessory
  if (accessory === 'scarf') {
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(bodyLean - 5, headY + 9);
    ctx.lineTo(bodyLean + 5, headY + 9);
    ctx.moveTo(bodyLean - facing * 3, headY + 9);
    ctx.lineTo(bodyLean - facing * 12, headY + 14 + Math.sin(animTime) * 2);
    ctx.stroke();
  }

  // Arms
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2.5;
  const armRaise = !grounded && vy < 0 ? -7 : 0;
  ctx.beginPath();
  ctx.moveTo(bodyLean * 0.5, -2);
  ctx.lineTo(-swing * 0.8 + facing * 4, 6 + armRaise);
  ctx.moveTo(bodyLean * 0.5, -2);
  ctx.lineTo(swing * 0.8 + facing * 4, 6 + armRaise);
  ctx.stroke();

  // Legs
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.lineTo(-swing, 23);
  ctx.moveTo(0, 7);
  ctx.lineTo(swing, 23);
  ctx.stroke();

  ctx.restore();
}

function renderPlayerStickman(ctx: CanvasRenderingContext2D, world: GameWorld, skin: SkinDef) {
  const pl = world.player;
  if (pl.invulnTimer > 0 && Math.floor(world.elapsedSec * 14) % 2 === 0) {
    ctx.save();
    ctx.globalAlpha = 0.45;
  } else {
    ctx.save();
  }

  let strokeColor = skin.strokeColor;
  if (skin.isRainbow) {
    const hue = Math.floor((world.elapsedSec * 90) % 360);
    strokeColor = `hsl(${hue}, 78%, 40%)`;
  }

  // Shield bubble if active
  if (pl.shieldActive) {
    ctx.save();
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.7)';
    ctx.fillStyle = 'rgba(219, 234, 254, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(pl.x + pl.w / 2, pl.y + pl.h / 2, 29, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawStickFigure(
    ctx,
    pl.x,
    pl.y,
    pl.w,
    pl.h,
    pl.facing,
    pl.vx,
    pl.vy,
    pl.grounded,
    pl.animTime,
    world.gravityDir,
    strokeColor,
    skin.secondaryColor,
    skin.accessory
  );

  ctx.restore();
}

function renderAIRacer(ctx: CanvasRenderingContext2D, ai: RuntimeAIRacer) {
  ctx.save();
  ctx.globalAlpha = 0.85;
  drawStickFigure(
    ctx,
    ai.x,
    ai.y,
    ai.w,
    ai.h,
    ai.facing,
    ai.vx,
    ai.vy,
    ai.grounded,
    ai.animTime,
    1,
    ai.color,
    ai.color,
    'headband'
  );
  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = ai.color;
  ctx.textAlign = 'center';
  ctx.fillText(ai.name, ai.x + ai.w / 2, ai.y - 10);
  ctx.restore();
}

function renderRemotePlayer(ctx: CanvasRenderingContext2D, rp: RemotePlayerRenderState) {
  const w = 22;
  const h = 44;
  ctx.save();
  ctx.globalAlpha = rp.finished ? 0.55 : 0.92;
  drawStickFigure(
    ctx,
    rp.x,
    rp.y,
    w,
    h,
    rp.facing,
    rp.vx,
    rp.vy,
    rp.grounded,
    rp.animTime,
    1,
    rp.color,
    rp.color,
    (rp.accessory as SkinDef['accessory']) || 'headband'
  );
  // Floating nickname pill above remote player
  ctx.font = 'bold 11px sans-serif';
  const label = rp.finished && rp.finishTimeSec !== null
    ? `${rp.name} (${rp.finishTimeSec.toFixed(1)}s)`
    : rp.name;
  const tw = ctx.measureText(label).width;
  const bx = rp.x + w / 2 - tw / 2 - 5;
  const by = rp.y - 26;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.strokeStyle = rp.color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw + 10, 16, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = rp.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rp.x + w / 2, by + 8.5);
  ctx.restore();
}

function renderParticlesAndToasts(ctx: CanvasRenderingContext2D, world: GameWorld) {
  for (const pt of world.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.strokeStyle = pt.color;
    if (pt.kind === 'line') {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x + Math.cos(pt.angle || 0) * 10, pt.y + Math.sin(pt.angle || 0) * 10);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const t of world.toasts) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, t.life);
    ctx.font = 'bold 14px "Plus Jakarta Sans", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#18181B';
    ctx.fillText(t.text, t.x, t.y);
    ctx.restore();
  }
}
