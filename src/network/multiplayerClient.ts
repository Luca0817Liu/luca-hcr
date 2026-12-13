export type MultiplayerPhase = 'lobby' | 'countdown' | 'racing' | 'finished';

export interface MultiplayerPlayer {
  id: string;
  name: string;
  color: string;
  accessory: string;
  ready: boolean;
  connected: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  animTime: number;
  finished: boolean;
  finishTimeSec: number | null;
  deaths: number;
}

export interface MultiplayerRoom {
  code: string;
  hostId: string;
  levelId: string;
  phase: MultiplayerPhase;
  serverNow: number;
  countdownStartAt: number | null;
  raceStartAt: number | null;
  players: MultiplayerPlayer[];
}

export interface PublicRoomSummary {
  code: string;
  hostName: string;
  levelId: string;
  phase: MultiplayerPhase;
  playerCount: number;
  maxPlayers: number;
  createdAt: number;
}

export interface PlayerProfile {
  name: string;
  color: string;
  accessory: string;
}

export type RemotePlayerDelta = {
  id: string;
  name: string;
  color: string;
  accessory: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  animTime: number;
  finished: boolean;
  finishTimeSec: number | null;
  deaths: number;
};

const CLIENT_ID_KEY = 'stickman_mp_client_id';
const NICKNAME_KEY = 'stickman_mp_nickname';

export function getOrCreateClientId(): string {
  try {
    const existing = sessionStorage.getItem(CLIENT_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const id = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(CLIENT_ID_KEY, id);
    return id;
  } catch {
    return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function loadSavedNickname(): string {
  try {
    const saved = localStorage.getItem(NICKNAME_KEY);
    if (saved && saved.trim()) return saved.trim().slice(0, 14);
  } catch {
    // ignore storage errors
  }
  const suffix = Math.floor(10 + Math.random() * 89);
  return `涂鸦侠${suffix}`;
}

export function saveNickname(name: string) {
  try {
    localStorage.setItem(NICKNAME_KEY, name.trim().slice(0, 14));
  } catch {
    // ignore storage errors
  }
}

export async function fetchPublicRooms(): Promise<PublicRoomSummary[]> {
  try {
    const res = await fetch('/api/rooms', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = (await res.json()) as { rooms?: PublicRoomSummary[] };
    return Array.isArray(data.rooms) ? data.rooms : [];
  } catch {
    return [];
  }
}

type ConnectionListener = (connected: boolean) => void;
type RoomListener = (room: MultiplayerRoom | null) => void;
type ErrorListener = (message: string | null) => void;
type DeltaListener = (player: RemotePlayerDelta) => void;
type CountdownListener = (payload: { countdownStartAt: number; raceStartAt: number; levelId: string }) => void;
type RaceStartListener = (payload: { raceStartAt: number }) => void;
type FinishListener = (payload: { playerId: string; name: string; finishTimeSec: number; deaths: number }) => void;

export class MultiplayerClient {
  public readonly clientId: string;
  private ws: WebSocket | null = null;
  private connected = false;
  private manualClose = false;
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;
  private currentRoom: MultiplayerRoom | null = null;
  private lastJoinPayload: Record<string, unknown> | null = null;
  private serverOffsetMs = 0;

  private connListeners = new Set<ConnectionListener>();
  private roomListeners = new Set<RoomListener>();
  private errListeners = new Set<ErrorListener>();
  private deltaListeners = new Set<DeltaListener>();
  private countdownListeners = new Set<CountdownListener>();
  private raceStartListeners = new Set<RaceStartListener>();
  private finishListeners = new Set<FinishListener>();

  constructor() {
    this.clientId = getOrCreateClientId();
  }

  public getRoom(): MultiplayerRoom | null {
    return this.currentRoom;
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public getServerNow(): number {
    return Date.now() + this.serverOffsetMs;
  }

  public onConnectionChange(fn: ConnectionListener) {
    this.connListeners.add(fn);
    fn(this.connected);
    return () => {
      this.connListeners.delete(fn);
    };
  }

  public onRoomChange(fn: RoomListener) {
    this.roomListeners.add(fn);
    fn(this.currentRoom);
    return () => {
      this.roomListeners.delete(fn);
    };
  }

  public onError(fn: ErrorListener) {
    this.errListeners.add(fn);
    return () => {
      this.errListeners.delete(fn);
    };
  }

  public onRemoteDelta(fn: DeltaListener) {
    this.deltaListeners.add(fn);
    return () => {
      this.deltaListeners.delete(fn);
    };
  }

  public onCountdown(fn: CountdownListener) {
    this.countdownListeners.add(fn);
    return () => {
      this.countdownListeners.delete(fn);
    };
  }

  public onRaceStart(fn: RaceStartListener) {
    this.raceStartListeners.add(fn);
    return () => {
      this.raceStartListeners.delete(fn);
    };
  }

  public onPlayerFinished(fn: FinishListener) {
    this.finishListeners.add(fn);
    return () => {
      this.finishListeners.delete(fn);
    };
  }

  private emitConnection(state: boolean) {
    this.connected = state;
    this.connListeners.forEach((fn) => fn(state));
  }

  private emitRoom(room: MultiplayerRoom | null) {
    this.currentRoom = room;
    this.roomListeners.forEach((fn) => fn(room));
  }

  private emitError(msg: string | null) {
    this.errListeners.forEach((fn) => fn(msg));
  }

  public connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.manualClose = false;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.onopen = () => {
      this.emitConnection(true);
      this.emitError(null);
      if (this.lastJoinPayload) {
        this.sendRaw(this.lastJoinPayload);
      }
      if (this.pingTimer) window.clearInterval(this.pingTimer);
      this.pingTimer = window.setInterval(() => {
        this.sendRaw({ type: 'ping' });
      }, 20000);
    };

    ws.onmessage = (event) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(event.data));
      } catch {
        return;
      }

      const type = msg.type;
      if (typeof msg.serverNow === 'number') {
        this.serverOffsetMs = msg.serverNow - Date.now();
      }

      if (type === 'pong') return;

      if (type === 'room:error') {
        this.emitError(typeof msg.message === 'string' ? msg.message : '联机操作失败');
        return;
      }

      if (type === 'room:left') {
        this.lastJoinPayload = null;
        this.emitRoom(null);
        return;
      }

      if (type === 'room:state' && msg.room) {
        const room = msg.room as MultiplayerRoom;
        if (typeof room.serverNow === 'number') {
          this.serverOffsetMs = room.serverNow - Date.now();
        }
        this.emitError(null);
        this.emitRoom(room);
        return;
      }

      if (type === 'room:countdown') {
        this.countdownListeners.forEach((fn) =>
          fn({
            countdownStartAt: Number(msg.countdownStartAt),
            raceStartAt: Number(msg.raceStartAt),
            levelId: String(msg.levelId || 'm5'),
          })
        );
        return;
      }

      if (type === 'room:race_start') {
        this.raceStartListeners.forEach((fn) =>
          fn({ raceStartAt: Number(msg.raceStartAt) })
        );
        return;
      }

      if (type === 'player:updated' && msg.player) {
        const p = msg.player as RemotePlayerDelta;
        if (p.id !== this.clientId) {
          this.deltaListeners.forEach((fn) => fn(p));
        }
        return;
      }

      if (type === 'player:finished') {
        this.finishListeners.forEach((fn) =>
          fn({
            playerId: String(msg.playerId),
            name: String(msg.name || '玩家'),
            finishTimeSec: Number(msg.finishTimeSec || 0),
            deaths: Number(msg.deaths || 0),
          })
        );
      }
    };

    ws.onclose = () => {
      this.emitConnection(false);
      if (this.pingTimer) {
        window.clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
      if (!this.manualClose) {
        this.reconnectTimer = window.setTimeout(() => {
          this.connect();
        }, 1800);
      }
    };

    ws.onerror = () => {
      this.emitError('联机连接中断，正在重连...');
    };
  }

  public disconnect() {
    this.manualClose = true;
    this.lastJoinPayload = null;
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingTimer) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.emitConnection(false);
  }

  private sendRaw(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public createRoom(profile: PlayerProfile, levelId = 'm5') {
    this.connect();
    const payload = {
      type: 'room:join',
      clientId: this.clientId,
      createIfMissing: true,
      levelId,
      name: profile.name,
      color: profile.color,
      accessory: profile.accessory,
    };
    this.lastJoinPayload = payload;
    this.sendRaw(payload);
  }

  public joinRoom(roomCode: string, profile: PlayerProfile) {
    this.connect();
    const payload = {
      type: 'room:join',
      clientId: this.clientId,
      roomCode: roomCode.toUpperCase().trim(),
      createIfMissing: false,
      name: profile.name,
      color: profile.color,
      accessory: profile.accessory,
    };
    this.lastJoinPayload = payload;
    this.sendRaw(payload);
  }

  public leaveRoom() {
    this.lastJoinPayload = null;
    this.sendRaw({ type: 'room:leave' });
    this.emitRoom(null);
  }

  public setLevel(levelId: string) {
    this.sendRaw({ type: 'room:set_level', levelId });
  }

  public setReady(ready: boolean) {
    this.sendRaw({ type: 'room:ready', ready });
  }

  public startRace() {
    this.sendRaw({ type: 'room:start' });
  }

  public rematch() {
    this.sendRaw({ type: 'room:rematch' });
  }

  public sendPlayerState(state: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: 1 | -1;
    grounded: boolean;
    animTime: number;
    deaths: number;
  }) {
    this.sendRaw({
      type: 'player:state',
      ...state,
    });
  }

  public sendPlayerFinish(timeSec: number, deaths: number) {
    this.sendRaw({
      type: 'player:finish',
      timeSec,
      deaths,
    });
  }
}

export const multiplayerClient = new MultiplayerClient();
