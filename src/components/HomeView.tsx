import React from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  Calendar,
  Flame,
  HelpCircle,
  Infinity as InfinityIcon,
  Palette,
  PenTool,
  Play,
  RotateCcw,
  Share2,
  Shuffle,
  Sparkles,
  Timer,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DifficultyLevel, GameMode, QualityLevel, SaveData } from '../types/game';
import { ALL_LEVELS } from '../data/levels';
import { SKINS } from '../data/skins';

interface HomeViewProps {
  save: SaveData;
  onStartMode: (mode: GameMode) => void;
  onStartDaily: () => void;
  onStartRandom: () => void;
  onOpenEditor: () => void;
  onOpenShareImport: () => void;
  onOpenMultiplayer: () => void;
  onOpenAtlas: () => void;
  onOpenSkins: () => void;
  onOpenGuide: () => void;
  onToggleMute: () => void;
  onChangeQuality: (q: QualityLevel) => void;
  onChangeDifficulty: (d: DifficultyLevel) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  save,
  onStartMode,
  onStartDaily,
  onStartRandom,
  onOpenEditor,
  onOpenShareImport,
  onOpenMultiplayer,
  onOpenAtlas,
  onOpenSkins,
  onOpenGuide,
  onToggleMute,
  onChangeQuality,
  onChangeDifficulty,
}) => {
  const currentSkin = SKINS.find((s) => s.id === save.equippedSkinId) ?? SKINS[0];
  const completedCount = Object.values(save.levelRecords).filter((r) => r.completed).length;

  return (
    <div className="paper-sketch-bg h-dvh w-screen overflow-y-auto flex flex-col">
      {/* Top Bar: 3 clean zones */}
      <header className="w-full max-w-6xl mx-auto px-5 py-4 flex items-center justify-between gap-8 shrink-0">
        <span className="text-lg sm:text-xl font-extrabold tracking-tight text-zinc-900 whitespace-nowrap shrink-0">
          火柴人脑洞大冒险
        </span>

        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-zinc-700">
          <button
            type="button"
            onClick={onOpenAtlas}
            className="hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            关卡图鉴
          </button>
          <button
            type="button"
            onClick={onOpenEditor}
            className="hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            关卡编辑器
          </button>
          <button
            type="button"
            onClick={onOpenSkins}
            className="hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            皮肤库
          </button>
          <button
            type="button"
            onClick={onOpenGuide}
            className="hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            操作说明
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={save.settings.muted ? '取消静音' : '静音'}
            className="h-9 w-9 bg-white sketch-btn rounded-md flex items-center justify-center cursor-pointer"
          >
            {save.settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => onStartMode('classic')}
            className="h-9 px-4 bg-zinc-900 text-white text-sm font-bold rounded-md hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            立即开始
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-5 py-4 sm:py-8 flex flex-col justify-center gap-6 sm:gap-8">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Hero Copy & Mode Selector */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm font-semibold text-zinc-600 font-mono-tabular">
                <span>
                  星星 {save.totalStars} · 粉笔 {save.totalChalks} · 已通关 {completedCount}/{ALL_LEVELS.length} · 无尽最佳 {save.endlessBestDistance}m
                </span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-zinc-900 leading-tight text-balance">
                黑线火柴人的
                <br />
                反套路素描大冒险
              </h1>
              <p className="text-sm sm:text-base text-zinc-600 max-w-xl leading-relaxed">
                九大玩法自由切换：经典、脑洞、竞速、炼狱、限时、无尽，以及反套路倒装跑酷、骗你没商量与失重翻车！
              </p>

              {/* Difficulty Toggle */}
              <div className="flex items-center gap-2 pt-0.5 text-xs font-bold text-zinc-700">
                <span>机关难度:</span>
                {(['normal', 'hard', 'nightmare'] as DifficultyLevel[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onChangeDifficulty(d)}
                    className={`px-2.5 py-1 rounded border text-xs font-bold cursor-pointer transition-colors ${
                      save.settings.difficulty === d
                        ? d === 'nightmare'
                          ? 'bg-red-700 text-white border-red-800'
                          : 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-900'
                    }`}
                  >
                    {d === 'normal' ? '普通' : d === 'hard' ? '困难 +24%' : '地狱 +48%'}
                  </button>
                ))}
              </div>
            </div>

            {/* Six Core Mode Entry Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => onStartMode('classic')}
                className="sketch-btn bg-white rounded-lg p-3.5 text-left flex flex-col gap-1.5 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm sm:text-base font-extrabold text-zinc-900 whitespace-nowrap">经典闯关</span>
                  <Play className="w-4 h-4 text-zinc-900 shrink-0" />
                </div>
                <p className="text-xs text-zinc-600 leading-snug">
                  横版跳跃、摆锤齿轮与虚线塌陷板。
                </p>
              </button>

              <button
                type="button"
                onClick={() => onStartMode('puzzle')}
                className="sketch-btn bg-amber-50 rounded-lg p-3.5 text-left flex flex-col gap-1.5 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm sm:text-base font-extrabold text-zinc-900 whitespace-nowrap">脑洞解谜</span>
                  <Sparkles className="w-4 h-4 text-amber-700 shrink-0" />
                </div>
                <p className="text-xs text-zinc-700 leading-snug">
                  改文字、拖橡皮、拆假门反常识通关。
                </p>
              </button>

              <button
                type="button"
                onClick={() => onStartMode('race')}
                className="sketch-btn bg-white rounded-lg p-3.5 text-left flex flex-col gap-1.5 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm sm:text-base font-extrabold text-zinc-900 whitespace-nowrap">竞速比赛</span>
                  <Trophy className="w-4 h-4 text-zinc-900 shrink-0" />
                </div>
                <p className="text-xs text-zinc-600 leading-snug">
                  多位 AI 同场比拼路线与近道。
                </p>
              </button>

              <button
                type="button"
                onClick={() => onStartMode('hell')}
                className="sketch-btn bg-rose-50 rounded-lg p-3.5 text-left flex flex-col gap-1.5 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm sm:text-base font-extrabold text-rose-900 whitespace-nowrap">炼狱挑战</span>
                  <Flame className="w-4 h-4 text-rose-700 shrink-0" />
                </div>
                <p className="text-xs text-rose-800/90 leading-snug">
                  限命高难精密跳台与连环陷阱。
                </p>
              </button>

              <button
                type="button"
                onClick={() => onStartMode('speedrun')}
                className="sketch-btn bg-sky-50 rounded-lg p-3.5 text-left flex flex-col gap-1.5 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm sm:text-base font-extrabold text-sky-900 whitespace-nowrap">限时逃生</span>
                  <Timer className="w-4 h-4 text-sky-700 shrink-0" />
                </div>
                <p className="text-xs text-sky-800/90 leading-snug">
                  倒计时归零前冲出燃烧草稿纸。
                </p>
              </button>

              <button
                type="button"
                onClick={() => onStartMode('endless')}
                className="sketch-btn bg-emerald-50 rounded-lg p-3.5 text-left flex flex-col gap-1.5 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm sm:text-base font-extrabold text-emerald-900 whitespace-nowrap">无尽草稿</span>
                  <InfinityIcon className="w-4 h-4 text-emerald-700 shrink-0" />
                </div>
                <p className="text-xs text-emerald-800/90 leading-snug">
                  无限随机生成，越跑越难刷新纪录。
                </p>
              </button>

              <button
                type="button"
                onClick={() => onStartMode('reverse')}
                className="sketch-btn bg-indigo-50 rounded-lg p-3.5 text-left flex flex-col gap-1.5 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm sm:text-base font-extrabold text-indigo-900 whitespace-nowrap">倒装跑酷</span>
                  <ArrowLeftRight className="w-4 h-4 text-indigo-700 shrink-0" />
                </div>
                <p className="text-xs text-indigo-800/90 leading-snug">
                  终点在左边？方向键还反了！
                </p>
              </button>

              <button
                type="button"
                onClick={() => onStartMode('betray')}
                className="sketch-btn bg-orange-50 rounded-lg p-3.5 text-left flex flex-col gap-1.5 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm sm:text-base font-extrabold text-orange-900 whitespace-nowrap">骗你没商量</span>
                  <AlertTriangle className="w-4 h-4 text-orange-700 shrink-0" />
                </div>
                <p className="text-xs text-orange-800/90 leading-snug">
                  全员撒谎，连终点门都会跑路。
                </p>
              </button>

              <button
                type="button"
                onClick={() => onStartMode('zero_g')}
                className="sketch-btn bg-fuchsia-50 rounded-lg p-3.5 text-left flex flex-col gap-1.5 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm sm:text-base font-extrabold text-fuchsia-900 whitespace-nowrap">失重翻车</span>
                  <RotateCcw className="w-4 h-4 text-fuchsia-700 shrink-0" />
                </div>
                <p className="text-xs text-fuchsia-800/90 leading-snug">
                  定时翻转重力，天花板才是路。
                </p>
              </button>
            </div>

            {/* Fresh Daily, Random & Online Multiplayer Row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenMultiplayer}
                className="h-9 px-3.5 sketch-btn bg-violet-100 rounded-md text-xs font-extrabold text-violet-950 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-violet-800" />
                <span>多人联机比赛</span>
              </button>
              <button
                type="button"
                onClick={onStartDaily}
                className="h-9 px-3.5 sketch-btn bg-white rounded-md text-xs font-extrabold text-zinc-900 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-amber-700" />
                <span>每日更新挑战</span>
              </button>
              <button
                type="button"
                onClick={onStartRandom}
                className="h-9 px-3.5 sketch-btn bg-white rounded-md text-xs font-extrabold text-zinc-900 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5 text-sky-700" />
                <span>随机生成新关卡</span>
              </button>
            </div>
          </div>

          {/* Right Sketchbook Illustration Card */}
          <div className="lg:col-span-5 bg-white sketch-box rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <span className="text-sm font-bold text-zinc-900">当前出战涂鸦体</span>
              <span className="text-xs font-semibold text-zinc-600">{currentSkin.name}</span>
            </div>

            {/* Hand-drawn SVG doodle scene */}
            <div className="relative flex-1 min-h-44 paper-sketch-bg border border-zinc-300 rounded-lg overflow-hidden flex items-center justify-center p-4">
              <svg viewBox="0 0 320 170" className="w-full h-full max-w-xs" aria-label="火柴人素描草稿预览">
                {/* Notebook floor line */}
                <path d="M 15 142 Q 160 139 305 143" stroke="#18181B" strokeWidth="3" fill="none" strokeLinecap="round" />
                {/* Dashed fake floor doodle */}
                <path d="M 185 112 L 245 112" stroke="#52525B" strokeWidth="2.5" strokeDasharray="6 5" fill="none" />
                {/* Interactive word sign doodle */}
                <rect x="30" y="34" width="112" height="30" fill="#FEF3C7" stroke="#18181B" strokeWidth="2" />
                <text x="42" y="54" fontSize="13" fontWeight="bold" fill="#18181B">此路</text>
                <text x="72" y="54" fontSize="13" fontWeight="bold" fill="#B45309" textDecoration="line-through">不</text>
                <text x="90" y="54" fontSize="13" fontWeight="bold" fill="#18181B">通！</text>
                <line x1="86" y1="64" x2="86" y2="140" stroke="#71717A" strokeWidth="2" />
                {/* Goal Door */}
                <rect x="255" y="76" width="38" height="65" fill="#FEF3C7" stroke="#18181B" strokeWidth="2.4" />
                <path d="M 263 96 A 11 11 0 0 1 285 96" stroke="#18181B" strokeWidth="2" fill="none" />
                <circle cx="286" cy="112" r="2.5" fill="#18181B" />
                {/* Stickman preview */}
                <g transform="translate(155, 108)">
                  <circle cx="0" cy="-18" r="10" fill="#FFFFFF" stroke={currentSkin.strokeColor} strokeWidth="3" />
                  <circle cx="4" cy="-19" r="1.8" fill={currentSkin.strokeColor} />
                  <line x1="0" y1="-8" x2="0" y2="14" stroke={currentSkin.strokeColor} strokeWidth="3" strokeLinecap="round" />
                  <line x1="0" y1="-2" x2="-11" y2="8" stroke={currentSkin.strokeColor} strokeWidth="2.6" strokeLinecap="round" />
                  <line x1="0" y1="-2" x2="12" y2="5" stroke={currentSkin.strokeColor} strokeWidth="2.6" strokeLinecap="round" />
                  <line x1="0" y1="14" x2="-9" y2="33" stroke={currentSkin.strokeColor} strokeWidth="2.8" strokeLinecap="round" />
                  <line x1="0" y1="14" x2="10" y2="32" stroke={currentSkin.strokeColor} strokeWidth="2.8" strokeLinecap="round" />
                  {currentSkin.accessory === 'crown' && (
                    <path d="M -7 -28 L -8 -36 L -2 -32 L 0 -37 L 3 -32 L 8 -36 L 7 -28 Z" fill="#FBBF24" stroke="#18181B" strokeWidth="1.5" />
                  )}
                  {currentSkin.accessory === 'headband' && (
                    <path d="M -10 -22 L 10 -22 M -10 -22 L -18 -19" stroke={currentSkin.secondaryColor} strokeWidth="3" strokeLinecap="round" />
                  )}
                  {currentSkin.accessory === 'scarf' && (
                    <path d="M -6 -8 L 6 -8 M -4 -8 L -14 -2" stroke={currentSkin.secondaryColor} strokeWidth="3.2" strokeLinecap="round" />
                  )}
                  {currentSkin.accessory === 'halo' && (
                    <ellipse cx="0" cy="-33" rx="8" ry="3" fill="none" stroke={currentSkin.secondaryColor} strokeWidth="2" />
                  )}
                  {currentSkin.accessory === 'ninja' && (
                    <>
                      <rect x="-10" y="-19" width="20" height="8" fill={currentSkin.strokeColor} />
                      <path d="M -10 -22 L 10 -22 M -10 -22 L -20 -18" stroke={currentSkin.secondaryColor} strokeWidth="3" strokeLinecap="round" />
                      <circle cx="4" cy="-19" r="1.8" fill="#FFFFFF" />
                    </>
                  )}
                  {currentSkin.accessory === 'wizard_hat' && (
                    <>
                      <path d="M -14 -24 L 14 -24 L 2 -43 Z" fill={currentSkin.strokeColor} stroke="#18181B" strokeWidth="1.6" />
                      <line x1="-7" y1="-27" x2="7" y2="-27" stroke={currentSkin.secondaryColor} strokeWidth="2.4" />
                    </>
                  )}
                  {currentSkin.accessory === 'cat_ears' && (
                    <>
                      <path d="M -8 -24 L -11 -35 L -2 -27 M 2 -27 L 11 -35 L 8 -24" fill="#FFFFFF" stroke={currentSkin.strokeColor} strokeWidth="2.2" strokeLinejoin="round" />
                      <line x1="7" y1="-16" x2="14" y2="-17" stroke={currentSkin.secondaryColor} strokeWidth="1.5" />
                      <line x1="7" y1="-13" x2="14" y2="-12" stroke={currentSkin.secondaryColor} strokeWidth="1.5" />
                    </>
                  )}
                  {currentSkin.accessory === 'visor' && (
                    <rect x="-1" y="-23" width="12" height="5" fill={currentSkin.secondaryColor} stroke="#18181B" strokeWidth="1.6" />
                  )}
                </g>
              </svg>
            </div>

            {/* Bottom Utility Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenEditor}
                  className="h-9 px-3 bg-amber-50 sketch-btn rounded-md text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>关卡编辑器</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenShareImport}
                  className="h-9 px-3 bg-white sketch-btn rounded-md text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>导入分享码</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAtlas}
                  className="h-9 px-3 bg-white sketch-btn rounded-md text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>关卡图鉴</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSkins}
                  className="h-9 px-3 bg-white sketch-btn rounded-md text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>皮肤与能力</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenGuide}
                  className="h-9 px-3 bg-white sketch-btn rounded-md text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>操作说明</span>
                </button>
              </div>

              <div className="flex items-center gap-1 text-xs font-semibold text-zinc-700">
                <span>画质:</span>
                {(['high', 'medium', 'low'] as QualityLevel[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onChangeQuality(q)}
                    className={`px-2 py-1 rounded border text-xs font-bold cursor-pointer ${
                      save.settings.quality === q
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-900'
                    }`}
                  >
                    {q === 'high' ? '高' : q === 'medium' ? '中' : '低'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
