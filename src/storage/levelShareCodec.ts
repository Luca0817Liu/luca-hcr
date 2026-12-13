import { LevelDef } from '../types/game';

const SHARE_PREFIX = 'SMK1:';

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function createStarterCustomLevel(id?: string): LevelDef {
  return {
    id: id || `custom_${Date.now()}`,
    code: 'DIY',
    indexLabel: '自制',
    title: '我的脑洞草稿',
    subtitle: '玩家自制手绘关卡',
    category: 'main',
    mode: 'puzzle',
    worldWidth: 1600,
    worldHeight: 720,
    spawn: { x: 110, y: 500 },
    parTimeSec: 35,
    unlockConditionDesc: '自制关卡',
    hintText: '这是你亲手绘制的素描关卡，试着调整平台与文字机关吧！',
    platforms: [
      { id: 'c_g1', x: 0, y: 560, w: 620, h: 160, kind: 'solid' },
      { id: 'c_g2', x: 760, y: 560, w: 840, h: 160, kind: 'solid' },
    ],
    hazards: [],
    plaques: [],
    props: [],
    collectibles: [
      { id: 'c_s1', kind: 'star', x: 690, y: 460 },
    ],
    door: { x: 1440, y: 476, w: 54, h: 84, locked: false },
  };
}

export function encodeLevelShareCode(level: LevelDef): string {
  const payload: LevelDef = {
    ...level,
    category: 'main',
    code: 'DIY',
    indexLabel: '分享',
    unlockConditionDesc: '通过分享码导入',
  };
  const json = JSON.stringify(payload);
  return `${SHARE_PREFIX}${utf8ToBase64(json)}`;
}

export function decodeLevelShareCode(rawInput: string): { ok: true; level: LevelDef } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: '请输入关卡分享码' };
  }
  const encoded = trimmed.startsWith(SHARE_PREFIX) ? trimmed.slice(SHARE_PREFIX.length) : trimmed;
  try {
    const json = base64ToUtf8(encoded);
    const parsed = JSON.parse(json) as Partial<LevelDef>;
    if (
      !parsed ||
      typeof parsed.title !== 'string' ||
      !Array.isArray(parsed.platforms) ||
      !parsed.spawn ||
      !parsed.door
    ) {
      return { ok: false, error: '分享码格式无效或缺少必要关卡数据' };
    }

    const level: LevelDef = {
      id: `custom_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      code: 'DIY',
      indexLabel: '分享',
      title: parsed.title.slice(0, 24) || '导入的脑洞关',
      subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle.slice(0, 48) : '分享码导入关卡',
      category: 'main',
      mode: parsed.mode === 'classic' || parsed.mode === 'race' ? parsed.mode : 'puzzle',
      worldWidth: Math.max(1280, Math.min(3600, Number(parsed.worldWidth) || 1600)),
      worldHeight: 720,
      spawn: {
        x: Number(parsed.spawn.x) || 110,
        y: Number(parsed.spawn.y) || 500,
      },
      parTimeSec: Math.max(10, Number(parsed.parTimeSec) || 35),
      unlockConditionDesc: '分享码导入',
      hintText: typeof parsed.hintText === 'string' ? parsed.hintText : '探索创作者布置的机关与路径！',
      platforms: parsed.platforms,
      hazards: Array.isArray(parsed.hazards) ? parsed.hazards : [],
      plaques: Array.isArray(parsed.plaques) ? parsed.plaques : [],
      props: Array.isArray(parsed.props) ? parsed.props : [],
      collectibles: Array.isArray(parsed.collectibles) ? parsed.collectibles : [],
      door: parsed.door,
      fakeDoors: Array.isArray(parsed.fakeDoors) ? parsed.fakeDoors : [],
      aiRacers: Array.isArray(parsed.aiRacers) ? parsed.aiRacers : undefined,
    };
    return { ok: true, level };
  } catch {
    return { ok: false, error: '分享码解析失败，请确认完整复制了以 SMK1: 开头的分享码' };
  }
}
