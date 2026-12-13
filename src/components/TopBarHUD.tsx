import React from 'react';
import { Pause, PenTool, RotateCcw, HelpCircle, Volume2, VolumeX } from 'lucide-react';
import { LevelDef } from '../types/game';

interface TopBarHUDProps {
  level: LevelDef;
  elapsedSec: number;
  remainingSec?: number;
  livesLeft?: number;
  maxLives?: number;
  endlessDistance?: number;
  collectedCount: number;
  totalCollectibles: number;
  raceRank?: number;
  totalRacers?: number;
  muted: boolean;
  onBackToEditor?: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
  onPause: () => void;
  onShowHint: () => void;
}

export const TopBarHUD: React.FC<TopBarHUDProps> = ({
  level,
  elapsedSec,
  remainingSec,
  livesLeft,
  maxLives,
  endlessDistance,
  collectedCount,
  totalCollectibles,
  raceRank,
  totalRacers,
  muted,
  onBackToEditor,
  onToggleMute,
  onRestart,
  onPause,
  onShowHint,
}) => {
  const modeLabel =
    level.mode === 'classic'
      ? '经典闯关'
      : level.mode === 'puzzle'
      ? '脑洞解谜'
      : level.mode === 'race'
      ? '竞速比赛'
      : level.mode === 'hell'
      ? '炼狱挑战'
      : level.mode === 'speedrun'
      ? '限时逃生'
      : level.mode === 'reverse'
      ? '倒装跑酷'
      : level.mode === 'betray'
      ? '骗你没商量'
      : level.mode === 'zero_g'
      ? '失重翻车'
      : '无尽草稿';

  const isLowTime = remainingSec !== undefined && remainingSec <= 5;

  return (
    <>
      {/* Slim Top Bar (~44px) leaving >=93% viewport for canvas */}
      <header className="h-11 w-full px-3 sm:px-5 bg-[#FAF8F2]/95 border-b-2 border-zinc-900 flex items-center justify-between gap-4 shrink-0 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-bold text-sm sm:text-base text-zinc-900 truncate whitespace-nowrap">
            {level.title}
          </span>
          <span className="text-zinc-400 hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-xs font-medium text-zinc-600 hidden sm:inline whitespace-nowrap">
            {modeLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onBackToEditor && (
            <button
              type="button"
              onClick={onBackToEditor}
              className="h-8 px-2.5 text-xs font-bold text-amber-900 bg-amber-100 border border-zinc-900 rounded hover:bg-amber-200 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>返回编辑</span>
            </button>
          )}
          <button
            type="button"
            onClick={onShowHint}
            title="本关提示"
            className="h-8 px-2.5 text-xs font-semibold text-zinc-800 bg-white border border-zinc-900 rounded hover:bg-amber-50 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">提示</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? '开启声音' : '静音'}
            className="h-8 w-8 text-zinc-800 bg-white border border-zinc-900 rounded hover:bg-zinc-100 transition-colors flex items-center justify-center shrink-0 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onRestart}
            title="重开本关 (R)"
            className="h-8 px-2.5 text-xs font-semibold text-zinc-800 bg-white border border-zinc-900 rounded hover:bg-zinc-100 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">重开</span>
          </button>

          <button
            type="button"
            onClick={onPause}
            title="暂停 (P)"
            className="h-8 px-2.5 text-xs font-bold text-white bg-zinc-900 border border-zinc-900 rounded hover:bg-zinc-800 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Pause className="w-3.5 h-3.5" />
            <span>暂停</span>
          </button>
        </div>
      </header>

      {/* Top-Right Mini Floating Panel: Level Index, Timer/Countdown, Collected/Distance (+ Lives / Race Rank) */}
      <div
        className="fixed top-14 right-3 z-20 pointer-events-none select-none bg-[#FAF8F2]/92 border-2 border-zinc-900 rounded-md px-3 py-1.5 shadow-[2px_2px_0px_#18181B]"
        aria-label="关卡状态面板"
      >
        <div className="flex items-center gap-3 text-xs font-bold text-zinc-900 font-mono-tabular whitespace-nowrap">
          <span>关卡 {level.indexLabel}</span>
          <span className="text-zinc-400" aria-hidden="true">
            |
          </span>
          {remainingSec !== undefined ? (
            <span className={isLowTime ? 'text-red-600' : 'text-amber-700'}>
              剩余 {remainingSec.toFixed(1)}s
            </span>
          ) : (
            <span>{elapsedSec.toFixed(1)}s</span>
          )}
          <span className="text-zinc-400" aria-hidden="true">
            |
          </span>
          {level.isEndless ? (
            <span className="text-emerald-700">已跑 {Math.floor(endlessDistance ?? 0)}m</span>
          ) : (
            <span>
              收集 {collectedCount}/{totalCollectibles}
            </span>
          )}
          {livesLeft !== undefined && maxLives !== undefined && (
            <>
              <span className="text-zinc-400" aria-hidden="true">
                |
              </span>
              <span className={livesLeft <= 1 ? 'text-red-600' : 'text-rose-700'}>
                生命 {livesLeft}/{maxLives}
              </span>
            </>
          )}
          {raceRank !== undefined && totalRacers !== undefined && (
            <>
              <span className="text-zinc-400" aria-hidden="true">
                |
              </span>
              <span className="text-amber-700">
                第{raceRank}/{totalRacers}名
              </span>
            </>
          )}
        </div>
      </div>
    </>
  );
};
