import React from 'react';
import { Check, Lock, X } from 'lucide-react';
import { PERK_INFO, SKINS } from '../data/skins';
import { SaveData } from '../types/game';

interface SkinShopModalProps {
  save: SaveData;
  onEquipSkin: (skinId: string) => void;
  onTogglePerk: (perkKey: 'trail' | 'shield' | 'speed' | 'tripleJump' | 'magnet') => void;
  onClose: () => void;
}

export const SkinShopModal: React.FC<SkinShopModalProps> = ({
  save,
  onEquipSkin,
  onTogglePerk,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-zinc-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[88dvh] bg-[#FAF8F2] sketch-box rounded-xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b-2 border-zinc-900 bg-white flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-zinc-900">火柴人皮肤与涂鸦能力库</h2>
            <p className="text-xs text-zinc-600">通关主线或发现隐藏关即可自动解锁</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="w-8 h-8 rounded border border-zinc-900 bg-white flex items-center justify-center hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Skins Grid */}
          <section className="space-y-3">
            <h3 className="text-xs font-extrabold text-zinc-500">火柴人线条皮肤</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SKINS.map((sk) => {
                const unlocked = save.unlockedSkins.includes(sk.id);
                const equipped = save.equippedSkinId === sk.id;
                return (
                  <button
                    key={sk.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onEquipSkin(sk.id)}
                    className={`p-3.5 rounded-lg border-2 text-left flex items-center gap-3.5 transition-colors ${
                      unlocked
                        ? equipped
                          ? 'bg-amber-50 border-zinc-900 cursor-pointer'
                          : 'bg-white border-zinc-900 hover:bg-zinc-50 cursor-pointer'
                        : 'bg-zinc-100 border-zinc-300 text-zinc-400 cursor-not-allowed'
                    }`}
                  >
                    {/* Mini SVG Stickman */}
                    <div className="w-12 h-14 bg-[#FAF8F2] border border-zinc-300 rounded flex items-center justify-center shrink-0">
                      <svg viewBox="-20 -36 40 60" className="w-10 h-12">
                        <circle cx="0" cy="-16" r="8" fill="#FFF" stroke={unlocked ? sk.strokeColor : '#A1A1AA'} strokeWidth="2.5" />
                        <line x1="0" y1="-8" x2="0" y2="10" stroke={unlocked ? sk.strokeColor : '#A1A1AA'} strokeWidth="2.5" />
                        <line x1="0" y1="-2" x2="-9" y2="5" stroke={unlocked ? sk.strokeColor : '#A1A1AA'} strokeWidth="2.2" />
                        <line x1="0" y1="-2" x2="9" y2="5" stroke={unlocked ? sk.strokeColor : '#A1A1AA'} strokeWidth="2.2" />
                        <line x1="0" y1="10" x2="-7" y2="22" stroke={unlocked ? sk.strokeColor : '#A1A1AA'} strokeWidth="2.4" />
                        <line x1="0" y1="10" x2="7" y2="22" stroke={unlocked ? sk.strokeColor : '#A1A1AA'} strokeWidth="2.4" />
                        {sk.accessory === 'crown' && (
                          <path d="M -5 -24 L -6 -30 L 0 -27 L 6 -30 L 5 -24 Z" fill="#FBBF24" stroke="#18181B" strokeWidth="1.2" />
                        )}
                        {sk.accessory === 'headband' && (
                          <line x1="-8" y1="-20" x2="8" y2="-20" stroke={sk.secondaryColor} strokeWidth="2.8" />
                        )}
                        {sk.accessory === 'scarf' && (
                          <line x1="-6" y1="-8" x2="6" y2="-8" stroke={sk.secondaryColor} strokeWidth="3" />
                        )}
                        {sk.accessory === 'halo' && (
                          <ellipse cx="0" cy="-29" rx="7" ry="2.2" fill="none" stroke={sk.secondaryColor} strokeWidth="2" />
                        )}
                        {sk.accessory === 'ninja' && (
                          <>
                            <rect x="-8" y="-17" width="16" height="6" fill={unlocked ? sk.strokeColor : '#A1A1AA'} />
                            <path d="M -8 -20 L 8 -20 M -8 -20 L -15 -17" stroke={sk.secondaryColor} strokeWidth="2.4" strokeLinecap="round" />
                            <circle cx="3" cy="-17" r="1.4" fill="#FFFFFF" />
                          </>
                        )}
                        {sk.accessory === 'wizard_hat' && (
                          <>
                            <path d="M -11 -22 L 11 -22 L 1 -35 Z" fill={unlocked ? sk.strokeColor : '#A1A1AA'} stroke="#18181B" strokeWidth="1.2" />
                            <line x1="-5" y1="-24" x2="5" y2="-24" stroke={sk.secondaryColor} strokeWidth="2" />
                          </>
                        )}
                        {sk.accessory === 'cat_ears' && (
                          <>
                            <path d="M -7 -21 L -9 -30 L -2 -23 M 2 -23 L 9 -30 L 7 -21" fill="#FFF" stroke={unlocked ? sk.strokeColor : '#A1A1AA'} strokeWidth="1.8" strokeLinejoin="round" />
                            <line x1="6" y1="-15" x2="11" y2="-16" stroke={sk.secondaryColor} strokeWidth="1.2" />
                            <line x1="6" y1="-13" x2="11" y2="-12" stroke={sk.secondaryColor} strokeWidth="1.2" />
                          </>
                        )}
                        {sk.accessory === 'visor' && (
                          <rect x="-1" y="-20" width="10" height="4.5" fill={sk.secondaryColor} stroke="#18181B" strokeWidth="1.3" />
                        )}
                      </svg>
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold truncate">{sk.name}</span>
                        {equipped ? (
                          <span className="text-xs font-bold text-amber-800 flex items-center gap-0.5 shrink-0">
                            <Check className="w-3.5 h-3.5" /> 已装备
                          </span>
                        ) : !unlocked ? (
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                        ) : null}
                      </div>
                      <p className="text-xs text-zinc-600 leading-snug">
                        {unlocked ? sk.description : sk.unlockHint}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Perks Section */}
          <section className="space-y-3">
            <h3 className="text-xs font-extrabold text-zinc-500">隐藏关专属涂鸦能力</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PERK_INFO.map((pk) => {
                const unlocked = save.unlockedPerks[pk.key];
                const equipped = save.equippedPerks[pk.key];
                return (
                  <button
                    key={pk.key}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onTogglePerk(pk.key)}
                    className={`p-3.5 rounded-lg border-2 text-left flex flex-col justify-between gap-2 ${
                      unlocked
                        ? equipped
                          ? 'bg-amber-50 border-zinc-900 cursor-pointer'
                          : 'bg-white border-zinc-900 cursor-pointer'
                        : 'bg-zinc-100 border-zinc-300 text-zinc-400 cursor-not-allowed'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold">{pk.name}</span>
                        {!unlocked && <Lock className="w-3.5 h-3.5" />}
                      </div>
                      <p className="text-xs text-zinc-600 leading-snug">
                        {unlocked ? pk.desc : pk.unlockHint}
                      </p>
                    </div>
                    {unlocked && (
                      <div className="text-xs font-bold text-amber-800">
                        {equipped ? '已开启（点击关闭）' : '未开启（点击启用）'}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
