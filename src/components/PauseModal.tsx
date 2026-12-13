import React, { useState } from 'react';
import { BookOpen, Home, PenTool, Play, RotateCcw, HelpCircle } from 'lucide-react';
import { LevelDef, QualityLevel } from '../types/game';

interface PauseModalProps {
  level: LevelDef;
  quality: QualityLevel;
  muted: boolean;
  showTouchMode: 'auto' | 'on' | 'off';
  onResume: () => void;
  onRestart: () => void;
  onGoHome: () => void;
  onOpenAtlas: () => void;
  onBackToEditor?: () => void;
  onChangeQuality: (q: QualityLevel) => void;
  onToggleMute: () => void;
  onChangeTouchMode: (m: 'auto' | 'on' | 'off') => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  level,
  quality,
  muted,
  showTouchMode,
  onResume,
  onRestart,
  onGoHome,
  onOpenAtlas,
  onBackToEditor,
  onChangeQuality,
  onToggleMute,
  onChangeTouchMode,
}) => {
  const [showHint, setShowHint] = useState(false);

  return (
    <div className="fixed inset-0 z-40 bg-zinc-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#FAF8F2] sketch-box rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-zinc-300 pb-3">
          <div>
            <h2 className="text-xl font-extrabold text-zinc-900">游戏暂停</h2>
            <p className="text-xs font-medium text-zinc-600 mt-0.5">
              {level.title} · {level.subtitle}
            </p>
          </div>
        </div>

        {/* Main Actions */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onResume}
            className="sketch-btn bg-zinc-900 text-white rounded-lg py-2.5 px-4 text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>继续游戏</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="sketch-btn bg-white text-zinc-900 rounded-lg py-2.5 px-4 text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>重开本关</span>
          </button>

          {onBackToEditor ? (
            <button
              type="button"
              onClick={onBackToEditor}
              className="sketch-btn bg-amber-100 text-zinc-900 rounded-lg py-2.5 px-4 text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <PenTool className="w-4 h-4" />
              <span>返回编辑器</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAtlas}
              className="sketch-btn bg-white text-zinc-900 rounded-lg py-2.5 px-4 text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>关卡图鉴</span>
            </button>
          )}

          <button
            type="button"
            onClick={onGoHome}
            className="sketch-btn bg-white text-zinc-900 rounded-lg py-2.5 px-4 text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>返回首页</span>
          </button>
        </div>

        {/* Hint Accordion */}
        <div className="bg-white border border-zinc-300 rounded-lg p-3 space-y-2">
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-amber-800 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4" />
              <span>{showHint ? '收起本关思路提示' : '卡关了？点击查看本关提示'}</span>
            </span>
            <span>{showHint ? '▲' : '▼'}</span>
          </button>
          {showHint && <p className="text-xs text-zinc-700 leading-relaxed pt-1">{level.hintText}</p>}
        </div>

        {/* Settings */}
        <div className="space-y-2.5 text-xs font-semibold text-zinc-800 pt-1">
          <div className="flex items-center justify-between">
            <span>素描画质</span>
            <div className="flex items-center gap-1">
              {(['high', 'medium', 'low'] as QualityLevel[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onChangeQuality(q)}
                  className={`px-2.5 py-1 rounded border cursor-pointer ${
                    quality === q
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-white text-zinc-700 border-zinc-300'
                  }`}
                >
                  {q === 'high' ? '高' : q === 'medium' ? '中' : '低'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span>屏幕触控按键</span>
            <div className="flex items-center gap-1">
              {(['auto', 'on', 'off'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeTouchMode(mode)}
                  className={`px-2.5 py-1 rounded border cursor-pointer ${
                    showTouchMode === mode
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-white text-zinc-700 border-zinc-300'
                  }`}
                >
                  {mode === 'auto' ? '自动' : mode === 'on' ? '开启' : '关闭'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span>音效与背景音乐</span>
            <button
              type="button"
              onClick={onToggleMute}
              className="px-3 py-1 rounded border border-zinc-900 bg-white font-bold cursor-pointer"
            >
              {muted ? '已静音（点击开启）' : '开启中（点击静音）'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
