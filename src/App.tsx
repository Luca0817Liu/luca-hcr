import { useCallback, useEffect, useMemo, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { ALL_LEVELS, LEVEL_MAP, MAIN_LEVELS } from './data/levels';
import { SKINS } from './data/skins';
import {
  GameMode,
  LevelClearResult,
  LevelDef,
  QualityLevel,
  SaveData,
  ScreenView,
} from './types/game';
import {
  deleteCustomLevelInSave,
  isLevelUnlocked,
  loadSaveData,
  recordLevelCompletion,
  unlockHiddenLevelInSave,
  upsertCustomLevelInSave,
  writeSaveData,
} from './storage/saveSystem';
import { createStarterCustomLevel } from './storage/levelShareCodec';
import { soundEngine } from './audio/soundEngine';
import { HomeView } from './components/HomeView';
import { TopBarHUD } from './components/TopBarHUD';
import { GameCanvas } from './components/GameCanvas';
import { PauseModal } from './components/PauseModal';
import { ResultModal } from './components/ResultModal';
import { LevelAtlasDrawer } from './components/LevelAtlasDrawer';
import { SkinShopModal } from './components/SkinShopModal';
import { GuideModal } from './components/GuideModal';
import { LevelEditorView } from './components/LevelEditorView';
import { ShareCodeModal } from './components/ShareCodeModal';

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [view, setView] = useState<ScreenView>('HOME');
  const [currentLevelId, setCurrentLevelId] = useState<string>('m1');
  const [editorLevel, setEditorLevel] = useState<LevelDef>(() => createStarterCustomLevel());
  const [isPlaytestingEditor, setIsPlaytestingEditor] = useState<boolean>(false);
  const [activeOverrideLevel, setActiveOverrideLevel] = useState<LevelDef | null>(null);
  const [runKey, setRunKey] = useState<number>(1);
  const [paused, setPaused] = useState<boolean>(false);
  const [clearResult, setClearResult] = useState<LevelClearResult | null>(null);

  const [showAtlas, setShowAtlas] = useState(false);
  const [showSkins, setShowSkins] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showShareImport, setShowShareImport] = useState(false);
  const [showHintBox, setShowHintBox] = useState(false);

  const [unlockNotice, setUnlockNotice] = useState<{ title: string; reason: string } | null>(null);

  const [hudData, setHudData] = useState<{
    elapsedSec: number;
    collectedCount: number;
    totalCollectibles: number;
    raceRank?: number;
    totalRacers?: number;
  }>({
    elapsedSec: 0,
    collectedCount: 0,
    totalCollectibles: 0,
  });

  const currentLevel = useMemo(() => {
    const raw =
      activeOverrideLevel && activeOverrideLevel.id === currentLevelId
        ? activeOverrideLevel
        : save.customLevels.find((c) => c.id === currentLevelId) ??
          LEVEL_MAP[currentLevelId] ??
          MAIN_LEVELS[0];

    if (raw.mode === 'race' && (!raw.aiRacers || raw.aiRacers.length === 0)) {
      return {
        ...raw,
        aiRacers: [
          {
            id: 'ai_custom_1',
            name: '草稿一号',
            color: '#2563EB',
            speedMultiplier: 0.96,
            jumpSkill: 0.85,
            takesShortcut: false,
          },
          {
            id: 'ai_custom_2',
            name: '红笔闪电',
            color: '#DC2626',
            speedMultiplier: 1.04,
            jumpSkill: 0.9,
            takesShortcut: true,
          },
          {
            id: 'ai_custom_3',
            name: '慢悠涂鸦',
            color: '#059669',
            speedMultiplier: 0.88,
            jumpSkill: 0.8,
            takesShortcut: false,
          },
        ],
      };
    }
    return raw;
  }, [activeOverrideLevel, currentLevelId, save.customLevels]);

  const equippedSkin = useMemo(
    () => SKINS.find((s) => s.id === save.equippedSkinId) ?? SKINS[0],
    [save.equippedSkinId]
  );

  // Sync audio settings & BGM
  useEffect(() => {
    soundEngine.setSettings({
      muted: save.settings.muted,
      bgmVolume: save.settings.bgmVolume,
      sfxVolume: save.settings.sfxVolume,
    });
  }, [save.settings.muted, save.settings.bgmVolume, save.settings.sfxVolume]);

  useEffect(() => {
    if (view === 'PLAYING' && !paused && !clearResult && !save.settings.muted) {
      soundEngine.startBgm(currentLevel.mode);
    } else {
      soundEngine.stopBgm();
    }
    return () => {
      soundEngine.stopBgm();
    };
  }, [view, paused, clearResult, currentLevel.mode, save.settings.muted]);

  const startLevel = useCallback((levelId: string, override?: LevelDef, fromEditor = false) => {
    soundEngine.unlock();
    setActiveOverrideLevel(override ?? null);
    setIsPlaytestingEditor(fromEditor);
    setCurrentLevelId(levelId);
    setRunKey((k) => k + 1);
    setPaused(false);
    setClearResult(null);
    setShowHintBox(false);
    setShowAtlas(false);
    setView('PLAYING');
  }, []);

  const handleStartMode = useCallback(
    (mode: GameMode) => {
      soundEngine.unlock();
      if (mode === 'classic') {
        const classicLevels = MAIN_LEVELS.filter((l) => l.mode === 'classic');
        const nextClassic =
          classicLevels.find((l) => isLevelUnlocked(l.id, save) && !save.levelRecords[l.id]?.completed) ||
          classicLevels[0];
        startLevel(nextClassic.id);
      } else if (mode === 'puzzle') {
        const puzzleLevels = MAIN_LEVELS.filter((l) => l.mode === 'puzzle');
        const nextPuzzle =
          puzzleLevels.find((l) => isLevelUnlocked(l.id, save) && !save.levelRecords[l.id]?.completed) ||
          puzzleLevels[0];
        startLevel(nextPuzzle.id);
      } else {
        const raceLevels = MAIN_LEVELS.filter((l) => l.mode === 'race');
        const nextRace =
          raceLevels.find((l) => isLevelUnlocked(l.id, save) && !save.levelRecords[l.id]?.completed) ||
          raceLevels[0];
        startLevel(nextRace.id);
      }
    },
    [save, startLevel]
  );

  const handleOpenEditor = useCallback((levelToEdit?: LevelDef) => {
    soundEngine.stopBgm();
    if (levelToEdit) {
      setEditorLevel(structuredClone(levelToEdit));
    } else if (save.customLevels.length > 0 && !editorLevel.platforms.length) {
      setEditorLevel(structuredClone(save.customLevels[0]));
    }
    setShowAtlas(false);
    setView('EDITOR');
  }, [editorLevel.platforms.length, save.customLevels]);

  const handleSaveCustomLevel = useCallback((level: LevelDef) => {
    setEditorLevel(structuredClone(level));
    setSave((prev) => upsertCustomLevelInSave(prev, level));
  }, []);

  const handleDeleteCustomLevel = useCallback((levelId: string) => {
    setSave((prev) => deleteCustomLevelInSave(prev, levelId));
  }, []);

  const handlePlaytestFromEditor = useCallback(
    (level: LevelDef) => {
      setEditorLevel(structuredClone(level));
      startLevel(level.id, level, true);
    },
    [startLevel]
  );

  const handleBackToEditor = useCallback(() => {
    setPaused(false);
    setClearResult(null);
    setView('EDITOR');
  }, []);

  const handleToggleMute = useCallback(() => {
    setSave((prev) => {
      const next: SaveData = {
        ...prev,
        settings: { ...prev.settings, muted: !prev.settings.muted },
      };
      writeSaveData(next);
      return next;
    });
  }, []);

  const handleChangeQuality = useCallback((quality: QualityLevel) => {
    setSave((prev) => {
      const next: SaveData = {
        ...prev,
        settings: { ...prev.settings, quality },
      };
      writeSaveData(next);
      return next;
    });
  }, []);

  const handleChangeTouchMode = useCallback((showTouchControls: 'auto' | 'on' | 'off') => {
    setSave((prev) => {
      const next: SaveData = {
        ...prev,
        settings: { ...prev.settings, showTouchControls },
      };
      writeSaveData(next);
      return next;
    });
  }, []);

  const handleUnlockHiddenLevel = useCallback((levelId: string, reason: string) => {
    setSave((prev) => {
      const { nextSave, wasNew } = unlockHiddenLevelInSave(prev, levelId);
      if (wasNew) {
        soundEngine.playUnlock();
        const lvl = LEVEL_MAP[levelId];
        setUnlockNotice({
          title: `发现隐藏关卡：${lvl?.title ?? levelId}`,
          reason,
        });
        window.setTimeout(() => {
          setUnlockNotice(null);
        }, 4200);
      }
      return nextSave;
    });
  }, []);

  const handleEnterSecretLevel = useCallback(
    (levelId: string) => {
      startLevel(levelId);
    },
    [startLevel]
  );

  const handleLevelComplete = useCallback(
    (summary: {
      timeSec: number;
      deaths: number;
      collectedIds: string[];
      chalksCount: number;
      starsCount: number;
      raceRank?: number;
      totalRacers?: number;
      usedShortcutInRace: boolean;
    }) => {
      let starsEarned = 1;
      const onPar = summary.timeSec <= currentLevel.parTimeSec;
      const winRace = summary.raceRank === undefined || summary.raceRank === 1;
      if (onPar && summary.deaths <= 1 && winRace) {
        starsEarned = 3;
      } else if (summary.timeSec <= currentLevel.parTimeSec * 1.65 && summary.deaths <= 3) {
        starsEarned = 2;
      }

      setSave((prev) => {
        const { nextSave, result } = recordLevelCompletion(prev, {
          levelId: currentLevel.id,
          timeSec: summary.timeSec,
          deaths: summary.deaths,
          starsEarned,
          collectedIds: summary.collectedIds,
          chalksInRun: summary.chalksCount,
          starsInRun: summary.starsCount,
          raceRank: summary.raceRank,
          totalRacers: summary.totalRacers,
          usedShortcutInRace: summary.usedShortcutInRace,
          rewardSkinId: currentLevel.rewardSkinId,
        });
        setClearResult(result);
        return nextSave;
      });
    },
    [currentLevel]
  );

  const handleEquipSkin = useCallback((skinId: string) => {
    setSave((prev) => {
      if (!prev.unlockedSkins.includes(skinId)) return prev;
      const next: SaveData = { ...prev, equippedSkinId: skinId };
      writeSaveData(next);
      return next;
    });
  }, []);

  const handleTogglePerk = useCallback(
    (perkKey: 'trail' | 'shield' | 'speed' | 'tripleJump' | 'magnet') => {
      setSave((prev) => {
        if (!prev.unlockedPerks[perkKey]) return prev;
        const next: SaveData = {
          ...prev,
          equippedPerks: {
            ...prev.equippedPerks,
            [perkKey]: !prev.equippedPerks[perkKey],
          },
        };
        writeSaveData(next);
        return next;
      });
    },
    []
  );

  const nextLevelId = useMemo(() => {
    if (isPlaytestingEditor) return null;
    const idx = ALL_LEVELS.findIndex((l) => l.id === currentLevel.id);
    if (idx === -1) return null;
    const mainIdx = MAIN_LEVELS.findIndex((l) => l.id === currentLevel.id);
    if (mainIdx !== -1 && mainIdx + 1 < MAIN_LEVELS.length) {
      return MAIN_LEVELS[mainIdx + 1].id;
    }
    return null;
  }, [currentLevel.id, isPlaytestingEditor]);

  return (
    <div className="h-dvh w-screen overflow-hidden bg-[#FAF8F2] text-zinc-900">
      {view === 'HOME' ? (
        <HomeView
          save={save}
          onStartMode={handleStartMode}
          onOpenEditor={() => handleOpenEditor()}
          onOpenShareImport={() => setShowShareImport(true)}
          onOpenAtlas={() => setShowAtlas(true)}
          onOpenSkins={() => setShowSkins(true)}
          onOpenGuide={() => setShowGuide(true)}
          onToggleMute={handleToggleMute}
          onChangeQuality={handleChangeQuality}
        />
      ) : view === 'EDITOR' ? (
        <LevelEditorView
          initialLevel={editorLevel}
          savedCustomLevels={save.customLevels}
          skin={equippedSkin}
          quality={save.settings.quality}
          onSaveCustomLevel={handleSaveCustomLevel}
          onDeleteCustomLevel={handleDeleteCustomLevel}
          onPlaytest={handlePlaytestFromEditor}
          onBackHome={() => setView('HOME')}
        />
      ) : (
        <div className="h-dvh w-screen flex flex-col overflow-hidden relative">
          <TopBarHUD
            level={currentLevel}
            elapsedSec={hudData.elapsedSec}
            collectedCount={hudData.collectedCount}
            totalCollectibles={hudData.totalCollectibles}
            raceRank={hudData.raceRank}
            totalRacers={hudData.totalRacers}
            muted={save.settings.muted}
            onBackToEditor={isPlaytestingEditor ? handleBackToEditor : undefined}
            onToggleMute={handleToggleMute}
            onRestart={() => startLevel(currentLevel.id, activeOverrideLevel ?? undefined, isPlaytestingEditor)}
            onPause={() => setPaused((p) => !p)}
            onShowHint={() => setShowHintBox((h) => !h)}
          />

          <GameCanvas
            level={currentLevel}
            runKey={runKey}
            paused={paused || Boolean(clearResult) || showAtlas}
            skin={equippedSkin}
            perks={save.equippedPerks}
            quality={save.settings.quality}
            showTouchMode={save.settings.showTouchControls}
            onHudUpdate={setHudData}
            onUnlockHiddenLevel={handleUnlockHiddenLevel}
            onEnterSecretLevel={handleEnterSecretLevel}
            onLevelComplete={handleLevelComplete}
            onTogglePause={() => {
              if (!clearResult) setPaused((p) => !p);
            }}
            onQuickRestart={() =>
              startLevel(currentLevel.id, activeOverrideLevel ?? undefined, isPlaytestingEditor)
            }
          />

          {/* Compact Non-Blocking Hint Popup */}
          {showHintBox && !paused && !clearResult && (
            <div className="fixed top-14 left-3 z-30 max-w-xs bg-[#FAF8F2] sketch-box-sm rounded-lg p-3 text-xs text-zinc-800 space-y-1.5">
              <div className="flex items-center justify-between font-extrabold text-amber-800">
                <span>本关脑洞提示</span>
                <button
                  type="button"
                  onClick={() => setShowHintBox(false)}
                  className="text-zinc-500 hover:text-zinc-900 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="leading-relaxed">{currentLevel.hintText}</p>
            </div>
          )}

          {/* Hidden Level Unlock Toast */}
          {unlockNotice && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-amber-50 sketch-box rounded-lg px-4 py-2.5 flex items-center gap-2.5 shadow-lg">
              <Sparkles className="w-4 h-4 text-amber-700 shrink-0" />
              <div className="text-xs">
                <div className="font-extrabold text-zinc-900">{unlockNotice.title}</div>
                <div className="text-zinc-700">{unlockNotice.reason}</div>
              </div>
            </div>
          )}

          {paused && !clearResult && (
            <PauseModal
              level={currentLevel}
              quality={save.settings.quality}
              muted={save.settings.muted}
              showTouchMode={save.settings.showTouchControls}
              onResume={() => setPaused(false)}
              onRestart={() =>
                startLevel(currentLevel.id, activeOverrideLevel ?? undefined, isPlaytestingEditor)
              }
              onGoHome={() => {
                setPaused(false);
                setView('HOME');
              }}
              onOpenAtlas={() => setShowAtlas(true)}
              onBackToEditor={isPlaytestingEditor ? handleBackToEditor : undefined}
              onChangeQuality={handleChangeQuality}
              onToggleMute={handleToggleMute}
              onChangeTouchMode={handleChangeTouchMode}
            />
          )}

          {clearResult && (
            <ResultModal
              level={currentLevel}
              result={clearResult}
              hasNextLevel={Boolean(nextLevelId)}
              onNextLevel={() => {
                if (nextLevelId) startLevel(nextLevelId);
              }}
              onReplay={() =>
                startLevel(currentLevel.id, activeOverrideLevel ?? undefined, isPlaytestingEditor)
              }
              onGoHome={() => {
                setClearResult(null);
                setView('HOME');
              }}
              onBackToEditor={isPlaytestingEditor ? handleBackToEditor : undefined}
            />
          )}
        </div>
      )}

      {showAtlas && (
        <LevelAtlasDrawer
          save={save}
          currentLevelId={view === 'PLAYING' ? currentLevel.id : undefined}
          onSelectLevel={(id) => startLevel(id)}
          onEditCustomLevel={(lvl) => handleOpenEditor(lvl)}
          onDeleteCustomLevel={handleDeleteCustomLevel}
          onClose={() => setShowAtlas(false)}
        />
      )}

      {showSkins && (
        <SkinShopModal
          save={save}
          onEquipSkin={handleEquipSkin}
          onTogglePerk={handleTogglePerk}
          onClose={() => setShowSkins(false)}
        />
      )}

      {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}

      {showShareImport && (
        <ShareCodeModal
          onImportToEditor={(imported) => {
            handleSaveCustomLevel(imported);
            setShowShareImport(false);
            handleOpenEditor(imported);
          }}
          onPlayImported={(imported) => {
            handleSaveCustomLevel(imported);
            setShowShareImport(false);
            startLevel(imported.id, imported, false);
          }}
          onClose={() => setShowShareImport(false)}
        />
      )}
    </div>
  );
}
