import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Link2,
  LogOut,
  Play,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import {
  fetchPublicRooms,
  MultiplayerRoom,
  PublicRoomSummary,
  saveNickname,
} from '../network/multiplayerClient';
import { SkinDef } from '../types/game';
import { LEVEL_MAP } from '../data/levels';

export const MULTIPLAYER_TRACKS = [
  { id: 'm5', label: '05 · 综合竞速关' },
  { id: 'm8', label: '08 · 巅峰锦标赛' },
  { id: 'm12', label: '12 · 终章大师赛' },
  { id: 't1', label: 'T1 · 限时逃生关' },
  { id: 't2', label: 'T2 · 折返加速关' },
];

interface MultiplayerLobbyModalProps {
  connected: boolean;
  room: MultiplayerRoom | null;
  clientId: string;
  error: string | null;
  nickname: string;
  skin: SkinDef;
  initialJoinCode?: string;
  onNicknameChange: (name: string) => void;
  onCreateRoom: (levelId: string) => void;
  onJoinRoom: (code: string) => void;
  onLeaveRoom: () => void;
  onSetLevel: (levelId: string) => void;
  onToggleReady: (ready: boolean) => void;
  onStartRace: () => void;
  onClose: () => void;
}

export const MultiplayerLobbyModal: React.FC<MultiplayerLobbyModalProps> = ({
  connected,
  room,
  clientId,
  error,
  nickname,
  skin,
  initialJoinCode = '',
  onNicknameChange,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onSetLevel,
  onToggleReady,
  onStartRace,
  onClose,
}) => {
  const [joinCode, setJoinCode] = useState(initialJoinCode.toUpperCase());
  const [selectedLevel, setSelectedLevel] = useState('m5');
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  const refreshRooms = useCallback(async () => {
    setLoadingRooms(true);
    const list = await fetchPublicRooms();
    setPublicRooms(list);
    setLoadingRooms(false);
  }, []);

  useEffect(() => {
    if (!room) {
      refreshRooms();
      const timer = window.setInterval(refreshRooms, 5000);
      return () => window.clearInterval(timer);
    }
  }, [room, refreshRooms]);

  const isHost = room?.hostId === clientId;
  const me = room?.players.find((p) => p.id === clientId);

  const handleCopy = (type: 'code' | 'link') => {
    if (!room) return;
    const text =
      type === 'code'
        ? room.code
        : `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedType(type);
    window.setTimeout(() => setCopiedType(null), 1800);
  };

  const handleNameBlur = () => {
    const cleaned = nickname.trim() || '火柴人';
    onNicknameChange(cleaned);
    saveNickname(cleaned);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#FAF8F2] sketch-box rounded-xl overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b-2 border-zinc-900 bg-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-zinc-900" />
            <h2 className="text-lg font-extrabold text-zinc-900">
              {room ? `联机房间 · ${room.code}` : '多人联机竞速'}
            </h2>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded border ${
                connected
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-amber-50 text-amber-800 border-amber-300'
              }`}
            >
              {connected ? '已连接服务器' : '连接中...'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭联机大厅"
            className="h-8 w-8 rounded-md border border-zinc-300 hover:border-zinc-900 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {error && (
            <div className="px-3.5 py-2 rounded-lg bg-rose-50 border-2 border-rose-700 text-xs font-bold text-rose-800">
              {error}
            </div>
          )}

          {!room ? (
            <>
              {/* Profile Row */}
              <div className="bg-white sketch-box-sm rounded-lg p-3.5 flex flex-wrap items-center gap-3">
                <div
                  className="w-9 h-9 rounded-full border-2 flex items-center justify-center font-extrabold text-sm bg-white shrink-0"
                  style={{ borderColor: skin.strokeColor, color: skin.strokeColor }}
                >
                  {(nickname || '火').slice(0, 1)}
                </div>
                <label className="text-xs font-bold text-zinc-700 shrink-0" htmlFor="mp-nickname">
                  你的昵称
                </label>
                <input
                  id="mp-nickname"
                  type="text"
                  maxLength={14}
                  value={nickname}
                  onChange={(e) => onNicknameChange(e.target.value)}
                  onBlur={handleNameBlur}
                  placeholder="输入昵称"
                  className="flex-1 min-w-36 h-9 px-3 bg-[#FAF8F2] border-2 border-zinc-900 rounded-md text-sm font-bold text-zinc-900 focus:outline-none"
                />
                <span className="text-xs text-zinc-500 font-semibold">
                  当前皮肤：{skin.name}
                </span>
              </div>

              {/* Create / Join Split */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-amber-50 sketch-box-sm rounded-lg p-4 space-y-3">
                  <h3 className="text-sm font-extrabold text-zinc-900">创建新房间</h3>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-zinc-700" htmlFor="mp-track">
                      选择竞速赛道
                    </label>
                    <select
                      id="mp-track"
                      value={selectedLevel}
                      onChange={(e) => setSelectedLevel(e.target.value)}
                      className="w-full h-9 px-2.5 bg-white border-2 border-zinc-900 rounded-md text-xs font-bold text-zinc-900"
                    >
                      {MULTIPLAYER_TRACKS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      saveNickname(nickname || '火柴人');
                      onCreateRoom(selectedLevel);
                    }}
                    className="w-full h-10 bg-zinc-900 text-white rounded-md text-sm font-extrabold hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    创建房间并邀请好友
                  </button>
                </div>

                <div className="bg-white sketch-box-sm rounded-lg p-4 space-y-3">
                  <h3 className="text-sm font-extrabold text-zinc-900">输入房间码加入</h3>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-zinc-700" htmlFor="mp-code">
                      4 位房间号
                    </label>
                    <input
                      id="mp-code"
                      type="text"
                      maxLength={8}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="例如：AB3K"
                      className="w-full h-9 px-3 bg-[#FAF8F2] border-2 border-zinc-900 rounded-md text-sm font-extrabold tracking-widest uppercase text-zinc-900 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={joinCode.trim().length < 2}
                    onClick={() => {
                      saveNickname(nickname || '火柴人');
                      onJoinRoom(joinCode.trim());
                    }}
                    className="w-full h-10 sketch-btn bg-sky-100 rounded-md text-sm font-extrabold text-zinc-900 disabled:opacity-45 cursor-pointer"
                  >
                    加入房间
                  </button>
                </div>
              </div>

              {/* Public Rooms List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-zinc-900">
                    在线房间列表 ({publicRooms.length})
                  </h3>
                  <button
                    type="button"
                    onClick={refreshRooms}
                    className="text-xs font-bold text-zinc-700 hover:text-zinc-900 flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
                    <span>刷新</span>
                  </button>
                </div>

                {publicRooms.length === 0 ? (
                  <div className="bg-white border-2 border-dashed border-zinc-300 rounded-lg py-6 text-center text-xs font-semibold text-zinc-500">
                    暂无公开房间，点上方「创建房间」成为房主吧！
                  </div>
                ) : (
                  <div className="space-y-2">
                    {publicRooms.map((r) => {
                      const trackTitle = LEVEL_MAP[r.levelId]?.title ?? r.levelId;
                      return (
                        <div
                          key={r.code}
                          className="bg-white sketch-box-sm rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-sm font-extrabold text-zinc-900">
                              <span className="font-mono-tabular tracking-wider">{r.code}</span>
                              <span className="text-xs font-semibold text-zinc-600 truncate">
                                {r.hostName} · {trackTitle}
                              </span>
                            </div>
                            <div className="text-xs text-zinc-500 font-semibold">
                              {r.playerCount}/{r.maxPlayers} 人 ·{' '}
                              {r.phase === 'lobby' ? '等待中' : '比赛中'}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              saveNickname(nickname || '火柴人');
                              onJoinRoom(r.code);
                            }}
                            className="h-8 px-3 sketch-btn bg-amber-50 rounded-md text-xs font-extrabold text-zinc-900 shrink-0 cursor-pointer"
                          >
                            加入
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Inside Room Lobby */}
              <div className="bg-white sketch-box-sm rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-zinc-500">房间邀请码（发给不同浏览器/设备的好友）</div>
                  <div className="text-3xl font-extrabold tracking-[0.2em] font-mono-tabular text-zinc-900">
                    {room.code}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy('code')}
                    className="h-9 px-3 sketch-btn bg-white rounded-md text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedType === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedType === 'code' ? '已复制码' : '复制房间码'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy('link')}
                    className="h-9 px-3 sketch-btn bg-amber-50 rounded-md text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedType === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Link2 className="w-3.5 h-3.5" />}
                    <span>{copiedType === 'link' ? '已复制链接' : '复制邀请链接'}</span>
                  </button>
                </div>
              </div>

              {/* Track Selector */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold text-zinc-700">当前赛道：</span>
                {MULTIPLAYER_TRACKS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    disabled={!isHost}
                    onClick={() => onSetLevel(t.id)}
                    className={`px-2.5 py-1 rounded border text-xs font-bold transition-colors ${
                      room.levelId === t.id
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-700 border-zinc-300'
                    } ${isHost ? 'cursor-pointer hover:border-zinc-900' : 'opacity-80 cursor-default'}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Player Roster */}
              <div className="space-y-2">
                <div className="text-xs font-extrabold text-zinc-700">
                  房间成员 ({room.players.length}/8)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {room.players.map((p) => {
                    const isSelf = p.id === clientId;
                    const pHost = p.id === room.hostId;
                    return (
                      <div
                        key={p.id}
                        className={`rounded-lg px-3.5 py-2.5 border-2 flex items-center justify-between gap-2 ${
                          isSelf ? 'bg-amber-50/70 border-zinc-900' : 'bg-white border-zinc-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-extrabold bg-white shrink-0"
                            style={{ borderColor: p.color, color: p.color }}
                          >
                            {p.name.slice(0, 1)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1 text-sm font-extrabold text-zinc-900 truncate">
                              {pHost && <Crown className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                              <span className="truncate">{p.name}</span>
                              {isSelf && <span className="text-[11px] text-zinc-500">(我)</span>}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded border shrink-0 ${
                            pHost
                              ? 'bg-amber-100 text-amber-900 border-amber-400'
                              : p.ready
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-400'
                                : 'bg-zinc-100 text-zinc-600 border-zinc-300'
                          }`}
                        >
                          {pHost ? '房主' : p.ready ? '已准备' : '等待'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Bar */}
              <div className="pt-2 border-t border-zinc-300 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="h-10 px-4 sketch-btn bg-white rounded-md text-xs font-extrabold text-zinc-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>离开房间</span>
                </button>

                <div className="flex items-center gap-2.5">
                  {!isHost && (
                    <button
                      type="button"
                      onClick={() => onToggleReady(!me?.ready)}
                      className={`h-10 px-5 rounded-md text-sm font-extrabold sketch-btn cursor-pointer ${
                        me?.ready ? 'bg-emerald-100 text-emerald-900' : 'bg-white text-zinc-900'
                      }`}
                    >
                      {me?.ready ? '取消准备' : '准备就绪'}
                    </button>
                  )}
                  {isHost && (
                    <button
                      type="button"
                      onClick={onStartRace}
                      className="h-10 px-6 bg-zinc-900 text-white rounded-md text-sm font-extrabold hover:bg-zinc-800 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                      <span>开始比赛</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
