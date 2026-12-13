import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ALLOWED_TRACK_IDS = new Set([
  'm5', 'm8', 'm12', 't1', 't2', 'm1', 'm2', 'm3', 'm4', 'm6', 'm7', 'm9', 'm10', 'm11',
]);

const ALLOWED_ACCESSORIES = new Set([
  'none', 'scarf', 'crown', 'headband', 'halo', 'ninja', 'wizard_hat', 'cat_ears', 'visor',
]);

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

type RoomPhase = 'lobby' | 'countdown' | 'racing' | 'finished';

interface PlayerRecord {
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
  joinedAt: number;
}

interface Room {
  code: string;
  hostId: string;
  levelId: string;
  phase: RoomPhase;
  countdownStartAt: number | null;
  raceStartAt: number | null;
  players: Map<string, PlayerRecord>;
  sockets: Map<string, WebSocket>;
  countdownTimer?: ReturnType<typeof setTimeout>;
  cleanupTimer?: ReturnType<typeof setTimeout>;
  createdAt: number;
}

interface SocketMeta {
  clientId: string | null;
  roomCode: string | null;
}

const rooms = new Map<string, Room>();
const socketMeta = new WeakMap<WebSocket, SocketMeta>();

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return '火柴人';
  const cleaned = raw.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 14);
  return cleaned || '火柴人';
}

function sanitizeColor(raw: unknown): string {
  if (typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.trim())) {
    return raw.trim();
  }
  return '#18181B';
}

function sanitizeAccessory(raw: unknown): string {
  if (typeof raw === 'string' && ALLOWED_ACCESSORIES.has(raw)) {
    return raw;
  }
  return 'headband';
}

function normalizeRoomCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

function safeSend(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function serializeRoom(room: Room) {
  const players = Array.from(room.players.values())
    .filter((p) => p.connected || p.finished)
    .sort((a, b) => a.joinedAt - b.joinedAt)
    .map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      accessory: p.accessory,
      ready: p.ready,
      connected: p.connected,
      x: p.x,
      y: p.y,
      vx: p.vx,
      vy: p.vy,
      facing: p.facing,
      grounded: p.grounded,
      animTime: p.animTime,
      finished: p.finished,
      finishTimeSec: p.finishTimeSec,
      deaths: p.deaths,
    }));

  return {
    code: room.code,
    hostId: room.hostId,
    levelId: room.levelId,
    phase: room.phase,
    serverNow: Date.now(),
    countdownStartAt: room.countdownStartAt,
    raceStartAt: room.raceStartAt,
    players,
  };
}

function broadcastRoom(room: Room, payload: unknown, excludeClientId?: string) {
  const msg = JSON.stringify(payload);
  for (const [cid, ws] of room.sockets.entries()) {
    if (excludeClientId && cid === excludeClientId) continue;
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(msg);
    }
  }
}

function broadcastRoomState(room: Room) {
  broadcastRoom(room, {
    type: 'room:state',
    room: serializeRoom(room),
  });
}

function leaveCurrentRoom(ws: WebSocket) {
  const meta = socketMeta.get(ws);
  if (!meta || !meta.roomCode || !meta.clientId) return;

  const room = rooms.get(meta.roomCode);
  const clientId = meta.clientId;
  meta.roomCode = null;

  if (!room) return;

  const currentSock = room.sockets.get(clientId);
  if (currentSock === ws) {
    room.sockets.delete(clientId);
  }

  const player = room.players.get(clientId);
  if (player) {
    player.connected = false;
    player.ready = false;
  }

  // Reassign host if needed
  if (room.hostId === clientId) {
    const nextHost = Array.from(room.players.values()).find((p) => p.connected);
    if (nextHost) {
      room.hostId = nextHost.id;
    }
  }

  const connectedCount = Array.from(room.players.values()).filter((p) => p.connected).length;
  if (connectedCount === 0) {
    if (room.countdownTimer) clearTimeout(room.countdownTimer);
    if (room.cleanupTimer) clearTimeout(room.cleanupTimer);
    room.cleanupTimer = setTimeout(() => {
      const stillEmpty = Array.from(room.players.values()).every((p) => !p.connected);
      if (stillEmpty) rooms.delete(room.code);
    }, 60_000);
  } else {
    broadcastRoomState(room);
  }
}

function clampFinite(n: unknown, fallback: number, min: number, max: number): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Public room browser endpoint
  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values())
      .filter((r) => Array.from(r.players.values()).some((p) => p.connected))
      .map((r) => {
        const connectedPlayers = Array.from(r.players.values()).filter((p) => p.connected);
        const host = r.players.get(r.hostId);
        return {
          code: r.code,
          hostName: host?.name ?? '房主',
          levelId: r.levelId,
          phase: r.phase,
          playerCount: connectedPlayers.length,
          maxPlayers: 8,
          createdAt: r.createdAt,
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 20);

    res.json({ rooms: list });
  });

  if (isProd) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get(/^(?!\/api|\/ws).*/, (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    socketMeta.set(ws, { clientId: null, roomCode: null });

    ws.on('message', (rawBuf) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawBuf.toString());
      } catch {
        safeSend(ws, { type: 'room:error', message: '无效消息格式' });
        return;
      }

      const type = msg.type;
      const meta = socketMeta.get(ws)!;

      if (type === 'ping') {
        safeSend(ws, { type: 'pong', serverNow: Date.now() });
        return;
      }

      if (type === 'room:join') {
        const clientId =
          typeof msg.clientId === 'string' && msg.clientId.length >= 4
            ? msg.clientId.slice(0, 64)
            : `p_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

        const requestedCode = normalizeRoomCode(msg.roomCode);
        const createIfMissing = Boolean(msg.createIfMissing);
        const code = requestedCode || generateRoomCode();

        // Leave previous room if switching
        if (meta.roomCode && meta.roomCode !== code) {
          leaveCurrentRoom(ws);
        }

        let room = rooms.get(code);
        if (!room) {
          if (requestedCode && !createIfMissing) {
            safeSend(ws, { type: 'room:error', message: `房间 ${code} 不存在或已解散` });
            return;
          }
          const initialLevel =
            typeof msg.levelId === 'string' && ALLOWED_TRACK_IDS.has(msg.levelId)
              ? msg.levelId
              : 'm5';
          room = {
            code,
            hostId: clientId,
            levelId: initialLevel,
            phase: 'lobby',
            countdownStartAt: null,
            raceStartAt: null,
            players: new Map(),
            sockets: new Map(),
            createdAt: Date.now(),
          };
          rooms.set(code, room);
        }

        if (room.cleanupTimer) {
          clearTimeout(room.cleanupTimer);
          room.cleanupTimer = undefined;
        }

        const connectedOthers = Array.from(room.players.values()).filter(
          (p) => p.connected && p.id !== clientId
        ).length;
        if (connectedOthers >= 8) {
          safeSend(ws, { type: 'room:error', message: '房间已满（最多 8 人）' });
          return;
        }

        const existing = room.players.get(clientId);
        const name = sanitizeName(msg.name);
        const color = sanitizeColor(msg.color);
        const accessory = sanitizeAccessory(msg.accessory);

        if (existing) {
          existing.name = name;
          existing.color = color;
          existing.accessory = accessory;
          existing.connected = true;
        } else {
          room.players.set(clientId, {
            id: clientId,
            name,
            color,
            accessory,
            ready: false,
            connected: true,
            x: 80,
            y: 420,
            vx: 0,
            vy: 0,
            facing: 1,
            grounded: true,
            animTime: 0,
            finished: false,
            finishTimeSec: null,
            deaths: 0,
            joinedAt: Date.now(),
          });
        }

        // Replace stale socket if reconnecting with same clientId
        const prevHost = room.players.get(room.hostId);
        if (!prevHost || !prevHost.connected) {
          room.hostId = clientId;
        }

        room.sockets.set(clientId, ws);
        meta.clientId = clientId;
        meta.roomCode = code;

        safeSend(ws, { type: 'room:joined', clientId, code });
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:leave') {
        leaveCurrentRoom(ws);
        safeSend(ws, { type: 'room:left' });
        return;
      }

      if (!meta.roomCode || !meta.clientId) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const player = room.players.get(meta.clientId);
      if (!player) return;

      if (type === 'room:set_level') {
        if (room.hostId !== player.id || room.phase !== 'lobby') return;
        if (typeof msg.levelId === 'string' && ALLOWED_TRACK_IDS.has(msg.levelId)) {
          room.levelId = msg.levelId;
          broadcastRoomState(room);
        }
        return;
      }

      if (type === 'room:ready') {
        if (room.phase !== 'lobby') return;
        player.ready = typeof msg.ready === 'boolean' ? msg.ready : !player.ready;
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:start') {
        if (room.hostId !== player.id || room.phase !== 'lobby') return;
        room.phase = 'countdown';
        const now = Date.now();
        room.countdownStartAt = now;
        room.raceStartAt = now + 3000;

        for (const p of room.players.values()) {
          p.finished = false;
          p.finishTimeSec = null;
          p.deaths = 0;
          p.x = 80;
          p.y = 420;
          p.vx = 0;
          p.vy = 0;
          p.ready = false;
        }

        broadcastRoom(room, {
          type: 'room:countdown',
          countdownStartAt: room.countdownStartAt,
          raceStartAt: room.raceStartAt,
          serverNow: now,
          levelId: room.levelId,
        });
        broadcastRoomState(room);

        if (room.countdownTimer) clearTimeout(room.countdownTimer);
        room.countdownTimer = setTimeout(() => {
          if (room.phase !== 'countdown') return;
          room.phase = 'racing';
          broadcastRoom(room, {
            type: 'room:race_start',
            raceStartAt: room.raceStartAt,
            serverNow: Date.now(),
          });
          broadcastRoomState(room);
        }, 3000);
        return;
      }

      if (type === 'player:state') {
        if (room.phase !== 'racing' && room.phase !== 'countdown') return;
        player.x = clampFinite(msg.x, player.x, -2000, 30000);
        player.y = clampFinite(msg.y, player.y, -2000, 6000);
        player.vx = clampFinite(msg.vx, 0, -2500, 2500);
        player.vy = clampFinite(msg.vy, 0, -2500, 2500);
        player.facing = msg.facing === -1 ? -1 : 1;
        player.grounded = Boolean(msg.grounded);
        player.animTime = clampFinite(msg.animTime, 0, 0, 100000);
        player.deaths = Math.max(0, Math.floor(clampFinite(msg.deaths, player.deaths, 0, 9999)));

        broadcastRoom(
          room,
          {
            type: 'player:updated',
            player: {
              id: player.id,
              name: player.name,
              color: player.color,
              accessory: player.accessory,
              x: player.x,
              y: player.y,
              vx: player.vx,
              vy: player.vy,
              facing: player.facing,
              grounded: player.grounded,
              animTime: player.animTime,
              finished: player.finished,
              finishTimeSec: player.finishTimeSec,
              deaths: player.deaths,
            },
          },
          player.id
        );
        return;
      }

      if (type === 'player:finish') {
        if (room.phase !== 'racing' || player.finished) return;
        const serverElapsed = room.raceStartAt
          ? Math.max(0.1, (Date.now() - room.raceStartAt) / 1000)
          : clampFinite(msg.timeSec, 0.1, 0.1, 3600);
        player.finished = true;
        player.finishTimeSec = Number(serverElapsed.toFixed(2));
        player.deaths = Math.max(0, Math.floor(clampFinite(msg.deaths, player.deaths, 0, 9999)));

        const allFinished = Array.from(room.players.values())
          .filter((p) => p.connected)
          .every((p) => p.finished);

        if (allFinished) {
          room.phase = 'finished';
        }

        broadcastRoom(room, {
          type: 'player:finished',
          playerId: player.id,
          name: player.name,
          finishTimeSec: player.finishTimeSec,
          deaths: player.deaths,
        });
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:rematch') {
        if (room.hostId !== player.id) return;
        if (room.countdownTimer) {
          clearTimeout(room.countdownTimer);
          room.countdownTimer = undefined;
        }
        room.phase = 'lobby';
        room.countdownStartAt = null;
        room.raceStartAt = null;
        for (const p of room.players.values()) {
          p.finished = false;
          p.finishTimeSec = null;
          p.deaths = 0;
          p.ready = false;
        }
        broadcastRoomState(room);
        return;
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(ws);
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT} (ws: /ws, mode: ${isProd ? 'prod' : 'dev'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
