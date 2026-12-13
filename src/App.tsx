import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Trophy, X } from 'lucide-react';
import { ALL_LEVELS, BETRAY_LEVELS, HELL_LEVELS, LEVEL_MAP, MAIN_LEVELS, REVERSE_LEVELS, SPEEDRUN_LEVELS, ZERO_G_LEVELS } from './data/levels';
import { SKINS } from './data/skins';
import {
  DifficultyLevel,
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
import {
  createEndlessLevel,
  generateDailyOrRandomLevel,
  getTodaySeed,
} from './engine/proceduralGenerator';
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
import { MultiplayerLobbyModal } from './components/MultiplayerLobbyModal';
import {
  loadSavedNickname,
  multiplayerClient,
  MultiplayerRoom,
} from './network/multiplayerClient';
import { RemotePlayerRenderState } from './engine/physicsEngine';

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
  const [showMultiplayer, setShowMultiplayer] = useState(false);
  const [showHintBox, setShowHintBox] = useState(false);

  const [mpConnected, setMpConnected] = useState(false);
  const [mpRoom, setMpRoom] = useState<MultiplayerRoom | null>(null);
  const [mpError, setMpError] = useState<string | null>(null);
  const [mpNickname, setMpNickname] = useState<string>(() => loadSavedNickname());
  const [mpInitialJoinCode, setMpInitialJoinCode] = useState<string>('');
  const [mpActiveRace, setMpActiveRace] = useState<boolean>(false);
  const [mpCountdownNum, setMpCountdownNum] = useState<number | null>(null);
  const [mpLocalFinished, setMpLocalFinished] = useState<boolean>(false);
  const remotePlayersRef = useRef<RemotePlayerRenderState[]>([]);

  const [unlockNotice, setUnlockNotice] = useState<{ title: string; reason: string } | null>(null);

  const [hudData, setHudData] = useState<{
    elapsedSec: number;
    remainingSec?: number;
    livesLeft?: number;
    maxLives?: number;
    endlessDistance?: number;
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

  // Open multiplayer lobby automatically if URL contains ?room=XXXX
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      setMpInitialJoinCode(roomParam.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8));
      setShowMultiplayer(true);
      multiplayerClient.connect();
    }
  }, []);

  // Subscribe to WebSocket multiplayer events
  useEffect(() => {
    const unConn = multiplayerClient.onConnectionChange(setMpConnected);
    const unErr = multiplayerClient.onError(setMpError);

    const unRoom = multiplayerClient.onRoomChange((room) => {
      setMpRoom(room);
      if (!room) {
        remotePlayersRef.current = [];
        setMpActiveRace(false);
        setMpCountdownNum(null);
        setMpLocalFinished(false);
        return;
      }

      // Sync roster metadata into remotePlayersRef without resetting smooth x/y
      const existingById = new Map(remotePlayersRef.current.map((p) => [p.id, p]));
      remotePlayersRef.current = room.players
        .filter((p) => p.id !== multiplayerClient.clientId && (p.connected || p.finished))
        .map((p) => {
          const prev = existingById.get(p.id);
          return {
            id: p.id,
            name: p.name,
            color: p.color,
            accessory: p.accessory,
            x: prev ? prev.x : p.x,
            y: prev ? prev.y : p.y,
            targetX: p.x,
            targetY: p.y,
            vx: p.vx,
            vy: p.vy,
            facing: p.facing,
            grounded: p.grounded,
            animTime: p.animTime,
            finished: p.finished,
            finishTimeSec: p.finishTimeSec,
          };
        });

      // Return to lobby when host triggers rematch
      if (room.phase === 'lobby' && mpActiveRace) {
        setMpActiveRace(false);
        setMpCountdownNum(null);
        setMpLocalFinished(false);
        setClearResult(null);
        setShowMultiplayer(true);
      }
    });

    const unDelta = multiplayerClient.onRemoteDelta((delta) => {
      const list = remotePlayersRef.current;
      const found = list.find((p) => p.id === delta.id);
      if (found) {
        found.targetX = delta.x;
        found.targetY = delta.y;
        found.vx = delta.vx;
        found.vy = delta.vy;
        found.facing = delta.facing;
        found.grounded = delta.grounded;
        found.animTime = delta.animTime;
        found.finished = delta.finished;
        found.finishTimeSec = delta.finishTimeSec;
        found.color = delta.color;
        found.name = delta.name;
        found.accessory = delta.accessory;
      } else {
        list.push({
          id: delta.id,
          name: delta.name,
          color: delta.color,
          accessory: delta.accessory,
          x: delta.x,
          y: delta.y,
          targetX: delta.x,
          targetY: delta.y,
          vx: delta.vx,
          vy: delta.vy,
          facing: delta.facing,
          grounded: delta.grounded,
          animTime: delta.animTime,
          finished: delta.finished,
          finishTimeSec: delta.finishTimeSec,
        });
      }
    });

    const unCountdown = multiplayerClient.onCountdown(({ raceStartAt, levelId }) => {
      setShowMultiplayer(false);
      setMpActiveRace(true);
      setMpLocalFinished(false);
      setClearResult(null);
      startLevel(levelId, undefined, false);

      const updateCount = () => {
        const leftMs = raceStartAt - multiplayerClient.getServerNow();
        if (leftMs <= 0) {
          setMpCountdownNum(0);
          window.setTimeout(() => setMpCountdownNum(null), 550);
          return;
        }
        setMpCountdownNum(Math.ceil(leftMs / 1000));
        window.setTimeout(updateCount, 120);
      };
      updateCount();
    });

    const unRaceStart = multiplayerClient.onRaceStart(() => {
      setMpCountdownNum(0);
      window.setTimeout(() => setMpCountdownNum(null), 550);
    });

    return () => {
      unConn();
      unErr();
      unRoom();
      unDelta();
      unCountdown();
      unRaceStart();
    };
  }, [mpActiveRace, startLevel]);

  const handleOpenMultiplayer = useCallback(() => {
    soundEngine.unlock();
    multiplayerClient.connect();
    setShowMultiplayer(true);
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
      } else if (mode === 'race') {
        const raceLevels = MAIN_LEVELS.filter((l) => l.mode === 'race');
        const nextRace =
          raceLevels.find((l) => isLevelUnlocked(l.id, save) && !save.levelRecords[l.id]?.completed) ||
          raceLevels[0];
        startLevel(nextRace.id);
      } else if (mode === 'hell') {
        const nextHell =
          HELL_LEVELS.find((l) => isLevelUnlocked(l.id, save) && !save.levelRecords[l.id]?.completed) ||
          HELL_LEVELS[0];
        startLevel(nextHell.id);
      } else if (mode === 'speedrun') {
        const nextSpeed =
          SPEEDRUN_LEVELS.find((l) => isLevelUnlocked(l.id, save) && !save.levelRecords[l.id]?.completed) ||
          SPEEDRUN_LEVELS[0];
        startLevel(nextSpeed.id);
      } else if (mode === 'reverse') {
        const nextRev =
          REVERSE_LEVELS.find((l) => !save.levelRecords[l.id]?.completed) || REVERSE_LEVELS[0];
        startLevel(nextRev.id);
      } else if (mode === 'betray') {
        const nextLie =
          BETRAY_LEVELS.find((l) => !save.levelRecords[l.id]?.completed) || BETRAY_LEVELS[0];
        startLevel(nextLie.id);
      } else if (mode === 'zero_g') {
        const nextZg =
          ZERO_G_LEVELS.find((l) => !save.levelRecords[l.id]?.completed) || ZERO_G_LEVELS[0];
        startLevel(nextZg.id);
      } else if (mode === 'endless') {
        const endlessLvl = createEndlessLevel();
        startLevel(endlessLvl.id, endlessLvl, false);
      }
    },
    [save, startLevel]
  );

  const handleStartDaily = useCallback(() => {
    const { seed, dateStr } = getTodaySeed();
    const dailyLvl = generateDailyOrRandomLevel(seed, {
      id: `daily_${dateStr}`,
      code: 'DAY',
      indexLabel: '每日',
      title: `每日挑战 · ${dateStr}`,
      isDaily: true,
    });
    startLevel(dailyLvl.id, dailyLvl, false);
  }, [startLevel]);

  const handleStartRandom = useCallback(() => {
    const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
    const randLvl = generateDailyOrRandomLevel(seed, {
      id: `rand_${seed}`,
      code: 'RND',
      indexLabel: '随机',
    });
    startLevel(randLvl.id, randLvl, false);
  }, [startLevel]);

  const handleChangeDifficulty = useCallback((difficulty: DifficultyLevel) => {
    setSave((prev) => {
      const next: SaveData = {
        ...prev,
        settings: { ...prev.settings, difficulty },
      };
      writeSaveData(next);
      return next;
    });
  }, []);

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

      if (mpActiveRace) {
        if (!mpLocalFinished) {
          setMpLocalFinished(true);
          multiplayerClient.sendPlayerFinish(summary.timeSec, summary.deaths);
        }
        return;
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
    [currentLevel, mpActiveRace, mpLocalFinished]
  );

  const handleLevelFail = useCallback(
    (summary: {
      reason: string;
      timeSec: number;
      deaths: number;
      chalksCount: number;
      starsCount: number;
      endlessDistance?: number;
    }) => {
      setSave((prev) => {
        let isNewBestDistance = false;
        let nextSave = prev;
        if (summary.endlessDistance !== undefined) {
          if (summary.endlessDistance > prev.endlessBestDistance) {
            isNewBestDistance = true;
            nextSave = {
              ...prev,
              endlessBestDistance: summary.endlessDistance,
              totalChalks: prev.totalChalks + summary.chalksCount,
            };
            writeSaveData(nextSave);
          } else if (summary.chalksCount > 0) {
            nextSave = {
              ...prev,
              totalChalks: prev.totalChalks + summary.chalksCount,
            };
            writeSaveData(nextSave);
          }
        }
        setClearResult({
          levelId: currentLevel.id,
          timeSec: summary.timeSec,
          deaths: summary.deaths,
          starsEarned: 0,
          chalksCollected: summary.chalksCount,
          starsCollectedInLevel: summary.starsCount,
          failed: true,
          failReason: summary.reason,
          endlessDistance: summary.endlessDistance,
          isNewBestDistance,
          newlyUnlockedLevels: [],
          newlyUnlockedSkins: [],
          newlyUnlockedPerks: [],
        });
        return nextSave;
      });
    },
    [currentLevel.id]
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
    if (isPlaytestingEditor || clearResult?.failed || currentLevel.isEndless || currentLevel.isDailyRandom) {
      return null;
    }
    const mainIdx = MAIN_LEVELS.findIndex((l) => l.id === currentLevel.id);
    if (mainIdx !== -1 && mainIdx + 1 < MAIN_LEVELS.length) {
      return MAIN_LEVELS[mainIdx + 1].id;
    }
    const hellIdx = HELL_LEVELS.findIndex((l) => l.id === currentLevel.id);
    if (hellIdx !== -1 && hellIdx + 1 < HELL_LEVELS.length) {
      return HELL_LEVELS[hellIdx + 1].id;
    }
    const speedIdx = SPEEDRUN_LEVELS.findIndex((l) => l.id === currentLevel.id);
    if (speedIdx !== -1 && speedIdx + 1 < SPEEDRUN_LEVELS.length) {
      return SPEEDRUN_LEVELS[speedIdx + 1].id;
    }
    const revIdx = REVERSE_LEVELS.findIndex((l) => l.id === currentLevel.id);
    if (revIdx !== -1 && revIdx + 1 < REVERSE_LEVELS.length) {
      return REVERSE_LEVELS[revIdx + 1].id;
    }
    const lieIdx = BETRAY_LEVELS.findIndex((l) => l.id === currentLevel.id);
    if (lieIdx !== -1 && lieIdx + 1 < BETRAY_LEVELS.length) {
      return BETRAY_LEVELS[lieIdx + 1].id;
    }
    const zgIdx = ZERO_G_LEVELS.findIndex((l) => l.id === currentLevel.id);
    if (zgIdx !== -1 && zgIdx + 1 < ZERO_G_LEVELS.length) {
      return ZERO_G_LEVELS[zgIdx + 1].id;
    }
    return null;
  }, [clearResult?.failed, currentLevel.id, currentLevel.isDailyRandom, currentLevel.isEndless, isPlaytestingEditor]);

  return (
    <div className="h-dvh w-screen overflow-hidden bg-[#FAF8F2] text-zinc-900">
      {view === 'HOME' ? (
        <HomeView
          save={save}
          onStartMode={handleStartMode}
          onStartDaily={handleStartDaily}
          onStartRandom={handleStartRandom}
          onOpenEditor={() => handleOpenEditor()}
          onOpenShareImport={() => setShowShareImport(true)}
          onOpenMultiplayer={handleOpenMultiplayer}
          onOpenAtlas={() => setShowAtlas(true)}
          onOpenSkins={() => setShowSkins(true)}
          onOpenGuide={() => setShowGuide(true)}
          onToggleMute={handleToggleMute}
          onChangeQuality={handleChangeQuality}
          onChangeDifficulty={handleChangeDifficulty}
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
            remainingSec={hudData.remainingSec}
            livesLeft={hudData.livesLeft}
            maxLives={hudData.maxLives}
            endlessDistance={hudData.endlessDistance}
            collectedCount={hudData.collectedCount}
            totalCollectibles={hudData.totalCollectibles}
            raceRank={hudData.raceRank}
            totalRacers={hudData.totalRacers}
            muted={save.settings.muted}
            onBackToEditor={isPlaytestingEditor ? handleBackToEditor : undefined}
            onToggleMute={handleToggleMute}
            onRestart={() => {
              if (currentLevel.isEndless) {
                const fresh = createEndlessLevel();
                startLevel(fresh.id, fresh, false);
              } else {
                startLevel(currentLevel.id, activeOverrideLevel ?? undefined, isPlaytestingEditor);
              }
            }}
            onPause={() => setPaused((p) => !p)}
            onShowHint={() => setShowHintBox((h) => !h)}
          />

          <GameCanvas
            level={currentLevel}
            runKey={runKey}
            paused={paused || Boolean(clearResult) || showAtlas || showMultiplayer}
            skin={equippedSkin}
            perks={save.equippedPerks}
            quality={save.settings.quality}
            difficulty={save.settings.difficulty}
            showTouchMode={save.settings.showTouchControls}
            isMultiplayer={mpActiveRace}
            freezeMovement={mpActiveRace && (mpCountdownNum !== null && mpCountdownNum > 0 || mpLocalFinished)}
            remotePlayersRef={remotePlayersRef}
            onLocalStateSync={mpActiveRace ? (st) => multiplayerClient.sendPlayerState(st) : undefined}
            onHudUpdate={setHudData}
            onUnlockHiddenLevel={handleUnlockHiddenLevel}
            onEnterSecretLevel={handleEnterSecretLevel}
            onLevelComplete={handleLevelComplete}
            onLevelFail={handleLevelFail}
            onTogglePause={() => {
              if (!clearResult && !mpActiveRace) setPaused((p) => !p);
            }}
            onQuickRestart={() => {
              if (mpActiveRace) return;
              if (currentLevel.isEndless) {
                const fresh = createEndlessLevel();
                startLevel(fresh.id, fresh, false);
              } else {
                startLevel(currentLevel.id, activeOverrideLevel ?? undefined, isPlaytestingEditor);
              }
            }}
          />

          {/* Multiplayer 3-2-1-GO Countdown Overlay */}
          {mpActiveRace && mpCountdownNum !== null && (
            <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
              <div className="px-10 py-6 bg-[#FAF8F2]/95 sketch-box rounded-2xl text-6xl font-extrabold text-zinc-900 tracking-wider">
                {mpCountdownNum > 0 ? mpCountdownNum : 'GO!'}
              </div>
            </div>
          )}

          {/* Multiplayer Finish / Live Leaderboard Overlay */}
          {mpActiveRace && mpRoom && mpLocalFinished && (
            <div className="fixed inset-0 z-40 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4">
              <div className="w-full max-w-md bg-[#FAF8F2] sketch-box rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b-2 border-zinc-900 pb-2.5">
                  <div className="flex items-center gap-2 text-lg font-extrabold text-zinc-900">
                    <Trophy className="w-5 h-5 text-amber-600" />
                    <span>联机排名 · 房间 {mpRoom.code}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  {[...mpRoom.players]
                    .sort((a, b) => {
                      if (a.finished && b.finished) return (a.finishTimeSec ?? 999) - (b.finishTimeSec ?? 999);
                      if (a.finished) return -1;
                      if (b.finished) return 1;
                      return b.x - a.x;
                    })
                    .map((p, idx) => (
                      <div
                        key={p.id}
                        className={`px-3.5 py-2 rounded-lg border-2 flex items-center justify-between text-sm font-bold ${
                          p.id === multiplayerClient.clientId
                            ? 'bg-amber-50 border-zinc-900'
                            : 'bg-white border-zinc-300'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular w-5">{idx + 1}.</span>
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: p.color }}
                          />
                          <span>{p.name}</span>
                        </div>
                        <span className="font-mono-tabular text-xs text-zinc-700">
                          {p.finished && p.finishTimeSec !== null
                            ? `${p.finishTimeSec.toFixed(2)}s`
                            : '比赛中...'}
                        </span>
                      </div>
                    ))}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      multiplayerClient.leaveRoom();
                      setView('HOME');
                    }}
                    className="h-10 px-4 sketch-btn bg-white rounded-md text-xs font-extrabold cursor-pointer"
                  >
                    退出房间回首页
                  </button>
                  {mpRoom.hostId === multiplayerClient.clientId ? (
                    <button
                      type="button"
                      onClick={() => multiplayerClient.rematch()}
                      className="h-10 px-5 bg-zinc-900 text-white rounded-md text-xs font-extrabold cursor-pointer"
                    >
                      再来一局
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-zinc-500">等待房主发起下一局...</span>
                  )}
                </div>
              </div>
            </div>
          )}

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
              onRestart={() => {
                if (currentLevel.isEndless) {
                  const fresh = createEndlessLevel();
                  startLevel(fresh.id, fresh, false);
                } else {
                  startLevel(currentLevel.id, activeOverrideLevel ?? undefined, isPlaytestingEditor);
                }
              }}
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
              onReplay={() => {
                if (currentLevel.isEndless) {
                  const fresh = createEndlessLevel();
                  startLevel(fresh.id, fresh, false);
                } else {
                  startLevel(currentLevel.id, activeOverrideLevel ?? undefined, isPlaytestingEditor);
                }
              }}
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

      {showMultiplayer && (
        <MultiplayerLobbyModal
          connected={mpConnected}
          room={mpRoom}
          clientId={multiplayerClient.clientId}
          error={mpError}
          nickname={mpNickname}
          skin={equippedSkin}
          initialJoinCode={mpInitialJoinCode}
          onNicknameChange={setMpNickname}
          onCreateRoom={(levelId) => {
            multiplayerClient.createRoom(
              {
                name: mpNickname.trim() || '火柴人',
                color: equippedSkin.strokeColor,
                accessory: equippedSkin.accessory,
              },
              levelId
            );
          }}
          onJoinRoom={(code) => {
            multiplayerClient.joinRoom(code, {
              name: mpNickname.trim() || '火柴人',
              color: equippedSkin.strokeColor,
              accessory: equippedSkin.accessory,
            });
          }}
          onLeaveRoom={() => multiplayerClient.leaveRoom()}
          onSetLevel={(levelId) => multiplayerClient.setLevel(levelId)}
          onToggleReady={(ready) => multiplayerClient.setReady(ready)}
          onStartRace={() => multiplayerClient.startRace()}
          onClose={() => setShowMultiplayer(false)}
        />
      )}
    </div>
  );
}
