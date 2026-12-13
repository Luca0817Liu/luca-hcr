import { LevelClearResult, LevelDef, SaveData } from '../types/game';
import { HELL_LEVELS, MAIN_LEVELS, SPEEDRUN_LEVELS } from '../data/levels';
import { SKINS } from '../data/skins';

const STORAGE_KEY = 'stickman_teaegg_save_v1';

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    totalChalks: 0,
    totalStars: 0,
    endlessBestDistance: 0,
    unlockedLevels: [],
    unlockedSkins: SKINS.filter((s) => s.unlockedByDefault).map((s) => s.id),
    equippedSkinId: 'classic_ink',
    equippedPerks: {
      trail: false,
      shield: false,
      speed: false,
      tripleJump: false,
      magnet: false,
    },
    unlockedPerks: {
      trail: false,
      shield: false,
      speed: false,
      tripleJump: false,
      magnet: false,
    },
    levelRecords: {},
    customLevels: [],
    settings: {
      quality: 'high',
      difficulty: 'normal',
      muted: false,
      bgmVolume: 0.25,
      sfxVolume: 0.45,
      showTouchControls: 'auto',
    },
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSave();
    return {
      ...defaults,
      ...parsed,
      endlessBestDistance: typeof parsed.endlessBestDistance === 'number' ? parsed.endlessBestDistance : 0,
      unlockedLevels: Array.isArray(parsed.unlockedLevels) ? parsed.unlockedLevels : defaults.unlockedLevels,
      unlockedSkins: Array.isArray(parsed.unlockedSkins)
        ? Array.from(new Set([...defaults.unlockedSkins, ...parsed.unlockedSkins]))
        : defaults.unlockedSkins,
      equippedPerks: { ...defaults.equippedPerks, ...(parsed.equippedPerks || {}) },
      unlockedPerks: { ...defaults.unlockedPerks, ...(parsed.unlockedPerks || {}) },
      levelRecords: parsed.levelRecords || {},
      customLevels: Array.isArray(parsed.customLevels) ? parsed.customLevels : [],
      settings: { ...defaults.settings, ...(parsed.settings || {}) },
    };
  } catch {
    return createDefaultSave();
  }
}

export function upsertCustomLevelInSave(save: SaveData, level: LevelDef): SaveData {
  const existsIdx = save.customLevels.findIndex((c) => c.id === level.id);
  const nextCustom = [...save.customLevels];
  if (existsIdx >= 0) {
    nextCustom[existsIdx] = level;
  } else {
    nextCustom.unshift(level);
  }
  const nextSave: SaveData = {
    ...save,
    customLevels: nextCustom,
  };
  writeSaveData(nextSave);
  return nextSave;
}

export function deleteCustomLevelInSave(save: SaveData, levelId: string): SaveData {
  const nextSave: SaveData = {
    ...save,
    customLevels: save.customLevels.filter((c) => c.id !== levelId),
  };
  writeSaveData(nextSave);
  return nextSave;
}

export function writeSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function isLevelUnlocked(levelId: string, save: SaveData): boolean {
  const mainIndex = MAIN_LEVELS.findIndex((l) => l.id === levelId);
  if (mainIndex !== -1) {
    if (mainIndex === 0) return true;
    const prevId = MAIN_LEVELS[mainIndex - 1].id;
    return Boolean(save.levelRecords[prevId]?.completed) || Boolean(save.levelRecords[levelId]?.completed);
  }
  const hellIndex = HELL_LEVELS.findIndex((l) => l.id === levelId);
  if (hellIndex !== -1) {
    if (hellIndex === 0) return true;
    const prevId = HELL_LEVELS[hellIndex - 1].id;
    return Boolean(save.levelRecords[prevId]?.completed) || Boolean(save.levelRecords[levelId]?.completed);
  }
  const speedIndex = SPEEDRUN_LEVELS.findIndex((l) => l.id === levelId);
  if (speedIndex !== -1) {
    if (speedIndex === 0) return true;
    const prevId = SPEEDRUN_LEVELS[speedIndex - 1].id;
    return Boolean(save.levelRecords[prevId]?.completed) || Boolean(save.levelRecords[levelId]?.completed);
  }
  return save.unlockedLevels.includes(levelId);
}

export function unlockHiddenLevelInSave(save: SaveData, levelId: string): { nextSave: SaveData; wasNew: boolean } {
  if (save.unlockedLevels.includes(levelId)) {
    return { nextSave: save, wasNew: false };
  }
  const nextSave: SaveData = {
    ...save,
    unlockedLevels: [...save.unlockedLevels, levelId],
  };
  writeSaveData(nextSave);
  return { nextSave, wasNew: true };
}

export function recordLevelCompletion(
  save: SaveData,
  params: {
    levelId: string;
    timeSec: number;
    deaths: number;
    starsEarned: number;
    collectedIds: string[];
    chalksInRun: number;
    starsInRun: number;
    raceRank?: number;
    totalRacers?: number;
    usedShortcutInRace?: boolean;
    rewardSkinId?: string;
  }
): { nextSave: SaveData; result: LevelClearResult } {
  const prevRec = save.levelRecords[params.levelId] || {
    completed: false,
    bestTimeSec: null,
    stars: 0,
    bestDeaths: null,
    bestRank: null,
    collectedIds: [],
  };

  const mergedCollected = Array.from(new Set([...prevRec.collectedIds, ...params.collectedIds]));
  const newlyCollectedCount = mergedCollected.length - prevRec.collectedIds.length;

  const nextRec = {
    completed: true,
    bestTimeSec: prevRec.bestTimeSec === null ? params.timeSec : Math.min(prevRec.bestTimeSec, params.timeSec),
    stars: Math.max(prevRec.stars, params.starsEarned),
    bestDeaths: prevRec.bestDeaths === null ? params.deaths : Math.min(prevRec.bestDeaths, params.deaths),
    bestRank:
      params.raceRank !== undefined
        ? prevRec.bestRank === null || prevRec.bestRank === undefined
          ? params.raceRank
          : Math.min(prevRec.bestRank, params.raceRank)
        : prevRec.bestRank ?? null,
    collectedIds: mergedCollected,
  };

  const nextRecords = {
    ...save.levelRecords,
    [params.levelId]: nextRec,
  };

  const unlockedLevels = [...save.unlockedLevels];
  const unlockedSkins = [...save.unlockedSkins];
  const unlockedPerks = { ...save.unlockedPerks };
  const equippedPerks = { ...save.equippedPerks };

  const newlyUnlockedLevels: string[] = [];
  const newlyUnlockedSkins: string[] = [];
  const newlyUnlockedPerks: string[] = [];

  const grantLevel = (id: string) => {
    if (!unlockedLevels.includes(id)) {
      unlockedLevels.push(id);
      newlyUnlockedLevels.push(id);
    }
  };
  const grantSkin = (id: string) => {
    if (!unlockedSkins.includes(id)) {
      unlockedSkins.push(id);
      newlyUnlockedSkins.push(id);
    }
  };

  // Reward skin bound to level
  if (params.rewardSkinId) {
    grantSkin(params.rewardSkinId);
  }

  // Check if first 5 main levels are completed -> unlock Hidden Level 5 (终极脑洞关)
  const firstFiveDone = ['m1', 'm2', 'm3', 'm4', 'm5'].every((id) => nextRecords[id]?.completed);
  if (firstFiveDone) {
    grantLevel('h5');
  }

  // Hidden Level 4: unlocked by finding shortcut in Level 5 & clearing
  if (params.levelId === 'm5' && params.usedShortcutInRace) {
    grantLevel('h4');
  }

  // Hidden Level 1 -> Trail perk
  if (params.levelId === 'h1' && !unlockedPerks.trail) {
    unlockedPerks.trail = true;
    equippedPerks.trail = true;
    newlyUnlockedPerks.push('线条拖尾特效');
  }
  // Hidden Level 3 -> Shield perk
  if (params.levelId === 'h3' && !unlockedPerks.shield) {
    unlockedPerks.shield = true;
    equippedPerks.shield = true;
    newlyUnlockedPerks.push('开局护盾');
  }
  // Hidden Level 4 -> Race Speed Boost perk
  if (params.levelId === 'h4' && !unlockedPerks.speed) {
    unlockedPerks.speed = true;
    equippedPerks.speed = true;
    newlyUnlockedPerks.push('竞速加速效果');
  }
  // Hidden Level 6 -> Triple Jump perk
  if (params.levelId === 'h6' && !unlockedPerks.tripleJump) {
    unlockedPerks.tripleJump = true;
    equippedPerks.tripleJump = true;
    newlyUnlockedPerks.push('三段滞空跳');
  }
  // Main Level 7 -> Magnet perk
  if (params.levelId === 'm7' && !unlockedPerks.magnet) {
    unlockedPerks.magnet = true;
    equippedPerks.magnet = true;
    newlyUnlockedPerks.push('粉笔磁铁');
  }

  // Recompute total stars from records
  const totalStars = Object.values(nextRecords).reduce((sum, r) => sum + (r.stars || 0), 0);
  if (totalStars >= 6) {
    grantSkin('cobalt_pen');
  }
  if (totalStars >= 10) {
    grantSkin('ninja_ink');
  }
  if (params.raceRank === 1) {
    grantSkin('vermilion_chalk');
  }

  const nextSave: SaveData = {
    ...save,
    totalChalks: save.totalChalks + newlyCollectedCount + params.chalksInRun,
    totalStars,
    unlockedLevels,
    unlockedSkins,
    unlockedPerks,
    equippedPerks,
    levelRecords: nextRecords,
  };

  writeSaveData(nextSave);

  return {
    nextSave,
    result: {
      levelId: params.levelId,
      timeSec: params.timeSec,
      deaths: params.deaths,
      starsEarned: params.starsEarned,
      chalksCollected: params.chalksInRun,
      starsCollectedInLevel: params.starsInRun,
      raceRank: params.raceRank,
      totalRacers: params.totalRacers,
      newlyUnlockedLevels,
      newlyUnlockedSkins,
      newlyUnlockedPerks,
    },
  };
}
