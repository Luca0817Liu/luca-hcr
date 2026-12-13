import React from 'react';
import { Lock, PenTool, Play, Star, Trash2, X } from 'lucide-react';
import { BETRAY_LEVELS, HELL_LEVELS, MAIN_LEVELS, REVERSE_LEVELS, SPEEDRUN_LEVELS, ZERO_G_LEVELS } from '../data/levels';
import { LevelDef, SaveData } from '../types/game';
import { isLevelUnlocked } from '../storage/saveSystem';

interface LevelAtlasDrawerProps {
  save: SaveData;
  currentLevelId?: string;
  onSelectLevel: (levelId: string) => void;
  onEditCustomLevel?: (level: LevelDef) => void;
  onDeleteCustomLevel?: (levelId: string) => void;
  onClose: () => void;
}

export const LevelAtlasDrawer: React.FC<LevelAtlasDrawerProps> = ({
  save,
  currentLevelId,
  onSelectLevel,
  onEditCustomLevel,
  onDeleteCustomLevel,
  onClose,
}) => {
  const renderSection = (title: string, levels: LevelDef[], isSecretGroup = false) => {
    const visibleLevels = isSecretGroup ? levels.filter((lvl) => isLevelUnlocked(lvl.id, save)) : levels;
    if (visibleLevels.length === 0) return null;

    return (
      <section className="space-y-2.5">
        <h3 className="text-xs font-extrabold text-zinc-500 tracking-wide">
          {isSecretGroup ? `${title}（已发现 ${visibleLevels.length} 关）` : title}
        </h3>
        <div className="space-y-2">
          {visibleLevels.map((lvl) => {
            const unlocked = isLevelUnlocked(lvl.id, save);
            const rec = save.levelRecords[lvl.id];
            const isCurrent = currentLevelId === lvl.id;

          return (
            <button
              key={lvl.id}
              type="button"
              disabled={!unlocked}
              onClick={() => onSelectLevel(lvl.id)}
              className={`w-full text-left p-3 rounded-lg border-2 transition-colors flex items-center justify-between gap-3 ${
                unlocked
                  ? isCurrent
                    ? 'bg-amber-50 border-zinc-900 cursor-pointer'
                    : 'bg-white border-zinc-900 hover:bg-amber-50/60 cursor-pointer'
                  : 'bg-zinc-100 border-zinc-300 text-zinc-400 cursor-not-allowed'
              }`}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 text-sm font-extrabold">
                  <span className="font-mono-tabular">{lvl.code}</span>
                  <span className="truncate">
                    {unlocked ? lvl.title : isSecretGroup ? '未发现的神秘草稿' : lvl.title}
                  </span>
                </div>
                <div className="text-xs text-zinc-500 truncate">
                  {unlocked ? lvl.subtitle : `解锁条件：${lvl.unlockConditionDesc}`}
                </div>
                {unlocked && rec?.completed && (
                  <div className="text-xs font-mono-tabular text-zinc-700 pt-0.5">
                    最佳 {rec.bestTimeSec?.toFixed(1)}s · 失误 {rec.bestDeaths ?? 0}
                    {rec.bestDeaths === 0 ? ' · 无伤' : ''}
                    {rec.bestRank ? ` · 第${rec.bestRank}名` : ''}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {unlocked ? (
                  <>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            (rec?.stars ?? 0) >= s
                              ? 'text-amber-500 fill-amber-400'
                              : 'text-zinc-300 fill-zinc-100'
                          }`}
                        />
                      ))}
                    </div>
                    <Play className="w-4 h-4 text-zinc-900" />
                  </>
                ) : (
                  <Lock className="w-4 h-4 text-zinc-400" />
                )}
              </div>
            </button>
          );
        })}
        </div>
      </section>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-900/40 backdrop-blur-xs flex justify-end">
      <aside className="w-full max-w-md h-full bg-[#FAF8F2] border-l-2 border-zinc-900 flex flex-col">
        <div className="px-5 py-4 border-b-2 border-zinc-900 flex items-center justify-between bg-white">
          <div>
            <h2 className="text-lg font-extrabold text-zinc-900">关卡图鉴</h2>
            <p className="text-xs text-zinc-500">主线闯关 · 炼狱挑战 · 限时逃生 · 自制关卡</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭图鉴"
            className="w-8 h-8 rounded border border-zinc-900 bg-white flex items-center justify-center hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {renderSection(`主线关卡（${MAIN_LEVELS.length} 关）`, MAIN_LEVELS, false)}
          {renderSection(`反套路·倒装跑酷（${REVERSE_LEVELS.length} 关）`, REVERSE_LEVELS, false)}
          {renderSection(`反套路·骗你没商量（${BETRAY_LEVELS.length} 关）`, BETRAY_LEVELS, false)}
          {renderSection(`反套路·失重翻车（${ZERO_G_LEVELS.length} 关）`, ZERO_G_LEVELS, false)}
          {renderSection(`炼狱挑战（${HELL_LEVELS.length} 关 · 限命高难）`, HELL_LEVELS, false)}
          {renderSection(`限时逃生（${SPEEDRUN_LEVELS.length} 关 · 倒计时）`, SPEEDRUN_LEVELS, false)}

          {save.customLevels.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-xs font-extrabold text-zinc-500 tracking-wide">
                自制与分享码关卡（{save.customLevels.length}）
              </h3>
              <div className="space-y-2">
                {save.customLevels.map((lvl) => (
                  <div
                    key={lvl.id}
                    className="p-3 rounded-lg border-2 border-zinc-900 bg-white flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectLevel(lvl.id)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2 text-sm font-extrabold text-zinc-900">
                        <span className="font-mono-tabular">{lvl.code}</span>
                        <span className="truncate">{lvl.title}</span>
                      </div>
                      <div className="text-xs text-zinc-500 truncate">
                        {lvl.mode === 'puzzle' ? '脑洞解谜' : lvl.mode === 'race' ? '竞速比赛' : '经典闯关'} · 长度 {lvl.worldWidth}
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {onEditCustomLevel && (
                        <button
                          type="button"
                          onClick={() => onEditCustomLevel(lvl)}
                          title="在编辑器中修改"
                          className="p-1.5 rounded border border-zinc-900 bg-amber-50 hover:bg-amber-100 cursor-pointer"
                        >
                          <PenTool className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectLevel(lvl.id)}
                        title="游玩"
                        className="p-1.5 rounded border border-zinc-900 bg-white hover:bg-zinc-100 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                      {onDeleteCustomLevel && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomLevel(lvl.id)}
                          title="删除"
                          className="p-1.5 rounded border border-zinc-300 bg-white text-zinc-500 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
};
