import React, { useState } from 'react';
import { Check, Copy, Download, Play, X } from 'lucide-react';
import { LevelDef } from '../types/game';
import { decodeLevelShareCode, encodeLevelShareCode } from '../storage/levelShareCodec';

interface ShareCodeModalProps {
  currentLevel?: LevelDef;
  onImportToEditor?: (level: LevelDef) => void;
  onPlayImported: (level: LevelDef) => void;
  onClose: () => void;
}

export const ShareCodeModal: React.FC<ShareCodeModalProps> = ({
  currentLevel,
  onImportToEditor,
  onPlayImported,
  onClose,
}) => {
  const shareCode = currentLevel ? encodeLevelShareCode(currentLevel) : '';
  const [copied, setCopied] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleCopy = async () => {
    if (!shareCode) return;
    try {
      await navigator.clipboard.writeText(shareCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleImport = (playNow: boolean) => {
    const res = decodeLevelShareCode(importInput);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setErrorMsg('');
    if (playNow) {
      onPlayImported(res.level);
    } else if (onImportToEditor) {
      onImportToEditor(res.level);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-900/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#FAF8F2] sketch-box rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b-2 border-zinc-900 bg-white flex items-center justify-between">
          <h2 className="text-base font-extrabold text-zinc-900">关卡分享码 · 导出与导入</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="w-8 h-8 rounded border border-zinc-900 bg-white flex items-center justify-center hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-sm">
          {currentLevel && (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-zinc-700">
                  导出当前关卡分享码（{currentLevel.title}）
                </h3>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="h-7 px-2.5 bg-zinc-900 text-white rounded text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? '已复制' : '复制分享码'}</span>
                </button>
              </div>
              <textarea
                readOnly
                value={shareCode}
                onFocus={(e) => e.target.select()}
                rows={3}
                className="w-full p-2.5 bg-white border-2 border-zinc-900 rounded-lg text-xs font-mono-tabular text-zinc-800 resize-none focus:outline-none"
              />
            </section>
          )}

          <section className="space-y-2">
            <h3 className="text-xs font-extrabold text-zinc-700">
              导入他人关卡分享码（SMK1:...）
            </h3>
            <textarea
              value={importInput}
              onChange={(e) => {
                setImportInput(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="在此粘贴以 SMK1: 开头的关卡分享码..."
              rows={3}
              className="w-full p-2.5 bg-white border-2 border-zinc-900 rounded-lg text-xs font-mono-tabular text-zinc-800 resize-none focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}

            <div className="flex items-center justify-end gap-2 pt-1">
              {onImportToEditor && (
                <button
                  type="button"
                  onClick={() => handleImport(false)}
                  className="sketch-btn bg-white text-zinc-900 rounded-lg px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>载入编辑器</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleImport(true)}
                className="sketch-btn bg-zinc-900 text-white rounded-lg px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>直接试玩</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
