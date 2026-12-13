import React from 'react';
import { ArrowRight, Home, PenTool, RotateCcw, Star, Sparkles } from 'lucide-react';
import { LevelClearResult, LevelDef } from '../types/game';
import { LEVEL_MAP } from '../data/levels';
import { SKINS } from '../data/skins';

interface ResultModalProps {
  level: LevelDef;
  result: LevelClearResult;
  hasNextLevel: boolean;
  onNextLevel: () => void;
  onReplay: () => void;
  onGoHome: () => void;
  onBackToEditor?: () => void;
}

export const ResultModal: React.FC<ResultModalProps> = ({
  level,
  result,
  hasNextLevel,
  onNextLevel,
  onReplay,
  onGoHome,
  onBackToEditor,
}) => {
  return (
    <div className="fixed inset-0 z-40 bg-zinc-900/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#FAF8F2] sketch-box rounded-xl p-6 space-y-5">
        <div className="text-center space-y-2">
          <div className="text-xs font-bold text-amber-700">
            {level.indexLabel} · {level.title}
          </div>
          <h2 className={`text-2xl font-extrabold ${result.failed ? 'text-red-700' : 'text-zinc-900'}`}>
            {level.isEndless
              ? '无尽挑战结束'
              : result.failed
              ? result.failReason || '挑战失败'
              : '过关成功！'}
          </h2>

          {/* Star Rating (hide for failed / endless runs) */}
          {!result.failed && !level.isEndless && (
            <div className="flex items-center justify-center gap-3 py-2">
              {[1, 2, 3].map((idx) => {
                const earned = idx <= result.starsEarned;
                return (
                  <Star
                    key={idx}
                    className={`w-9 h-9 ${
                      earned ? 'text-amber-500 fill-amber-400' : 'text-zinc-300 fill-zinc-100'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Metrics */}
        <div className="bg-white border-2 border-zinc-900 rounded-lg p-4 grid grid-cols-2 gap-3 text-sm font-mono-tabular">
          {level.isEndless ? (
            <>
              <div>
                <div className="text-xs text-zinc-500 font-sans">本次距离</div>
                <div className="text-lg font-extrabold text-emerald-700">
                  {result.endlessDistance ?? 0} m
                  {result.isNewBestDistance && (
                    <span className="ml-1.5 text-xs text-amber-700">· 新纪录!</span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-500 font-sans">坚持用时</div>
                <div className="text-lg font-extrabold text-zinc-900">{result.timeSec.toFixed(1)}s</div>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="text-xs text-zinc-500 font-sans">通关用时</div>
                <div className="text-lg font-extrabold text-zinc-900">{result.timeSec.toFixed(2)}s</div>
              </div>
              <div>
                <div className="text-xs text-zinc-500 font-sans">失误次数</div>
                <div className="text-lg font-extrabold text-zinc-900">
                  {result.deaths} 次
                  {!result.failed && result.deaths === 0 && (
                    <span className="ml-1.5 text-xs font-extrabold text-emerald-700">· 无伤通关</span>
                  )}
                </div>
              </div>
            </>
          )}
          <div>
            <div className="text-xs text-zinc-500 font-sans">本关收集</div>
            <div className="text-base font-bold text-zinc-900">
              粉笔 {result.chalksCollected} · 星星 {result.starsCollectedInLevel}
            </div>
          </div>
          {result.raceRank !== undefined && result.totalRacers !== undefined && (
            <div>
              <div className="text-xs text-zinc-500 font-sans">竞速名次</div>
              <div className="text-lg font-extrabold text-amber-700">
                第 {result.raceRank} / {result.totalRacers} 名
              </div>
            </div>
          )}
        </div>

        {/* Unlock Notifications */}
        {(result.newlyUnlockedSkins.length > 0 ||
          result.newlyUnlockedPerks.length > 0) && (
          <div className="bg-amber-50 border-2 border-amber-700 rounded-lg p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
              <Sparkles className="w-4 h-4" />
              <span>解锁新内容！</span>
            </div>
            {result.newlyUnlockedSkins.map((skinId) => {
              const sk = SKINS.find((s) => s.id === skinId);
              return (
                <div key={skinId} className="text-xs font-semibold text-zinc-900">
                  新皮肤：{sk?.name ?? skinId}
                </div>
              );
            })}
            {result.newlyUnlockedPerks.map((perkName) => (
              <div key={perkName} className="text-xs font-semibold text-zinc-900">
                新能力：{perkName}（已自动装备）
              </div>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onGoHome}
            className="sketch-btn bg-white text-zinc-900 rounded-lg py-2.5 px-3 text-sm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>首页</span>
          </button>

          <button
            type="button"
            onClick={onReplay}
            className="sketch-btn bg-white text-zinc-900 rounded-lg py-2.5 px-4 text-sm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>重玩</span>
          </button>

          {onBackToEditor && (
            <button
              type="button"
              onClick={onBackToEditor}
              className="flex-1 sketch-btn bg-amber-100 text-zinc-900 rounded-lg py-2.5 px-4 text-sm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <PenTool className="w-4 h-4" />
              <span>返回编辑器</span>
            </button>
          )}

          {hasNextLevel && (
            <button
              type="button"
              onClick={onNextLevel}
              className="flex-1 sketch-btn bg-zinc-900 text-white rounded-lg py-2.5 px-4 text-sm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <span>下一关</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
