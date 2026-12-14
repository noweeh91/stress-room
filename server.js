'use strict';

const path = require('path');
const fs = require('fs');
const http = require('http');
const express = require('express');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const APP_DIR = __dirname;
const PUBLIC_DIR = path.join(APP_DIR, 'public');
const DATA_DIR = process.env.DATA_DIR || path.join(APP_DIR, 'data');
const STATS_FILE = path.join(DATA_DIR, 'stats.json');

const app = express();
app.disable('x-powered-by');

// --- stats (in memory, best-effort persisted) -------------------------------

const defaultStats = () => ({
  total: 0,
  rooms: {},
  weapons: {},
  items: {},
  since: Date.now(),
});

let stats = defaultStats();
try {
  if (fs.existsSync(STATS_FILE)) {
    const saved = JSON.parse(fs.readFileSync(STATS_FILE, 'utf8'));
    stats = Object.assign(defaultStats(), saved);
    stats.rooms = saved.rooms || {};
    stats.weapons = saved.weapons || {};
    stats.items = saved.items || {};
  }
} catch (err) {
  console.warn('[stats] could not read saved stats:', err.message);
}

let dirty = false;
let lastSave = 0;
function markDirty() {
  dirty = true;
  const now = Date.now();
  if (now - lastSave > 4000) saveSoon();
}
let saveTimer = null;
function saveSoon() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    lastSave = Date.now();
    if (!dirty) return;
    dirty = false;
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(STATS_FILE, JSON.stringify(stats));
    } catch (err) {
      // Free instances may have an ephemeral, read-only-ish disk. Totals still work in memory.
    }
  }, 1500);
}

// --- http ------------------------------------------------------------------

app.use(
  express.static(PUBLIC_DIR, {
    maxAge: 0,
    etag: true,
    setHeaders(res, filePath) {
      // always revalidate: a fresh deploy must reach everyone immediately
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    },
  })
);

app.get('/healthz', (req, res) => {
  res.json({
    ok: true,
    uptime: Math.round(process.uptime()),
    rooms: rooms.size,
    online: onlineCount(),
    total: stats.total,
  });
});

app.get('/api/stats', (req, res) => {
  res.json({
    total: stats.total,
    online: onlineCount(),
    rooms: Object.keys(stats.rooms).length,
    weapons: stats.weapons,
    items: stats.items,
    since: stats.since,
  });
});

app.get('/room/:code', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

const server = http.createServer(app);

// --- websocket -------------------------------------------------------------

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8 * 1024 });

/** roomCode -> Set<ws> */
const rooms = new Map();
let nextId = 1;

const WEAPONS = new Set(['bat', 'hammer', 'glove', 'pan']);
const ITEMS = new Set(['monitor', 'printer', 'plates', 'phone', 'pdfbox', 'sandbag']);

function cleanRoom(raw) {
  const code = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 20);
  return code || 'main';
}

function cleanName(raw) {
  return String(raw || '')
    .replace(/[\u0000-\u001f<>]/g, '')
    .trim()
    .slice(0, 14);
}

function cleanTag(raw) {
  return String(raw || '')
    .replace(/[\u0000-\u001f<>]/g, '')
    .trim()
    .slice(0, 24);
}

function onlineCount() {
  let n = 0;
  for (const set of rooms.values()) n += set.size;
  return n;
}

function roomCount(code) {
  const set = rooms.get(code);
  return set ? set.size : 0;
}

function roomMembers(code) {
  const set = rooms.get(code);
  if (!set) return [];
  const names = [];
  for (const client of set) if (client.displayName) names.push(client.displayName);
  return names.slice(0, 24);
}

function send(ws, payload) {
  if (ws.readyState === 1) {
    try {
      ws.send(JSON.stringify(payload));
    } catch (err) {
      /* ignore */
    }
  }
}

function broadcast(code, payload, exceptWs) {
  const set = rooms.get(code);
  if (!set) return;
  const raw = JSON.stringify(payload);
  for (const client of set) {
    if (client === exceptWs) continue;
    if (client.readyState === 1) {
      try {
        client.send(raw);
      } catch (err) {
        /* ignore */
      }
    }
  }
}

function broadcastPresence(code) {
  broadcast(code, {
    t: 'presence',
    room: code,
    count: roomCount(code),
    members: roomMembers(code),
    online: onlineCount(),
    total: stats.total,
    roomTotal: stats.rooms[code] || 0,
  });
}

function leaveRoom(ws) {
  if (!ws.room) return;
  const set = rooms.get(ws.room);
  if (set) {
    set.delete(ws);
    if (set.size === 0) rooms.delete(ws.room);
    else broadcastPresence(ws.room);
  }
  ws.room = null;
}

wss.on('connection', (ws, req) => {
  ws.id = nextId++;
  ws.isAlive = true;
  ws.room = null;
  ws.displayName = '';
  ws.hits = 0;
  ws.hitWindow = Date.now();
  ws.breaks = 0;
  ws.breakWindow = Date.now();

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch (err) {
      return;
    }
    if (!msg || typeof msg !== 'object') return;
    const now = Date.now();

    if (msg.t === 'join') {
      const code = cleanRoom(msg.room);
      const name = cleanName(msg.name) || `손님${ws.id}`;
      if (ws.room && ws.room !== code) leaveRoom(ws);
      ws.room = code;
      ws.displayName = name;
      if (!rooms.has(code)) rooms.set(code, new Set());
      rooms.get(code).add(ws);
      send(ws, {
        t: 'hello',
        id: ws.id,
        room: code,
        name,
        count: roomCount(code),
        online: onlineCount(),
        total: stats.total,
        roomTotal: stats.rooms[code] || 0,
        members: roomMembers(code),
      });
      broadcastPresence(code);
      return;
    }

    if (!ws.room) return;

    if (msg.t === 'rename') {
      const name = cleanName(msg.name);
      if (!name) return;
      ws.displayName = name;
      broadcastPresence(ws.room);
      return;
    }

    if (msg.t === 'hit') {
      // ~20 hits/s per client at most
      if (now - ws.hitWindow > 1000) {
        ws.hitWindow = now;
        ws.hits = 0;
      }
      if (++ws.hits > 22) return;
      const weapon = WEAPONS.has(msg.w) ? msg.w : 'bat';
      const x = Math.max(0, Math.min(1, Number(msg.x)));
      const y = Math.max(0, Math.min(1, Number(msg.y)));
      broadcast(
        ws.room,
        { t: 'hit', id: ws.id, name: ws.displayName, w: weapon, x, y },
        ws
      );
      return;
    }

    if (msg.t === 'break') {
      if (now - ws.breakWindow > 1000) {
        ws.breakWindow = now;
        ws.breaks = 0;
      }
      if (++ws.breaks > 4) return;
      const weapon = WEAPONS.has(msg.w) ? msg.w : 'bat';
      const item = ITEMS.has(msg.item) ? msg.item : 'monitor';
      const tag = cleanTag(msg.tag);
      const name = ws.displayName || '누군가';
      stats.total += 1;
      stats.rooms[ws.room] = (stats.rooms[ws.room] || 0) + 1;
      stats.weapons[weapon] = (stats.weapons[weapon] || 0) + 1;
      stats.items[item] = (stats.items[item] || 0) + 1;
      markDirty();
      broadcast(ws.room, {
        t: 'break',
        id: ws.id,
        name,
        item,
        w: weapon,
        tag,
        total: stats.total,
        roomTotal: stats.rooms[ws.room] || 0,
        at: Date.now(),
      });
      return;
    }

    if (msg.t === 'ping') {
      send(ws, { t: 'pong', at: now });
    }
  });

  ws.on('close', () => {
    leaveRoom(ws);
  });

  ws.on('error', () => {
    leaveRoom(ws);
  });

  send(ws, { t: 'welcome', id: ws.id, total: stats.total, online: onlineCount() });
});

// keep the pipes warm through proxies
const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    try {
      ws.ping();
    } catch (err) {
      /* ignore */
    }
  }
}, 30000);
heartbeat.unref?.();

function shutdown() {
  clearInterval(heartbeat);
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STATS_FILE, JSON.stringify(stats));
  } catch (err) {
    /* ignore */
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

server.listen(PORT, () => {
  console.log(`[stress-room] listening on :${PORT}`);
});
