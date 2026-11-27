// Portal Fun multiplayer server: serves the game and relays player state over WebSocket.
// Run locally: npm install && npm start   (then open http://localhost:3000)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const MAX_PLAYERS_PER_ROOM = 16;
const INDEX = path.join(__dirname, 'public', 'index.html');

const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
    res.end('ok');
  } else if (url === '/' || url === '/index.html') {
    fs.readFile(INDEX, (err, data) => {
      if (err) { res.writeHead(500); res.end('index.html missing'); return; }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(data);
    });
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });
const rooms = new Map();   // room name -> Map(id -> ws)
let counter = 0;

const send = (ws, obj) => { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); };
const others = (ws) => [...(rooms.get(ws.room) || new Map()).values()].filter((c) => c !== ws);

wss.on('connection', (ws) => {
  ws.id = (++counter).toString(36) + Math.random().toString(36).slice(2, 6);
  ws.room = null;
  ws.pres = {};
  ws.alive = true;
  ws.tokens = 80;
  ws.on('pong', () => { ws.alive = true; });

  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;

    if (m.t === 'join' && !ws.room) {
      const name = String(m.room || 'main').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || 'main';
      const room = rooms.get(name) || new Map();
      if (room.size >= MAX_PLAYERS_PER_ROOM) { send(ws, { t: 'full' }); ws.close(); return; }
      rooms.set(name, room);
      room.set(ws.id, ws);
      ws.room = name;
      send(ws, {
        t: 'snap',
        you: ws.id,
        peers: [...room.values()].map((c) => ({ id: c.id, presence: c.pres })),
      });
      for (const c of others(ws)) send(c, { t: 'join', id: ws.id });
      return;
    }

    if (m.t === 'p' && ws.room) {
      if (ws.tokens < 1) return;               // simple rate limit
      ws.tokens -= 1;
      const patch = m.patch;
      if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return;
      const keys = Object.keys(patch);
      if (keys.length > 20 || JSON.stringify(patch).length > 4096) return;
      for (const k of keys) {
        if (!/^[a-z]{1,3}$/.test(k)) return;
      }
      const next = { ...ws.pres };
      for (const k of keys) {
        if (patch[k] === null) delete next[k];
        else next[k] = patch[k];
      }
      if (JSON.stringify(next).length > 8192) return;
      ws.pres = next;
      for (const c of others(ws)) send(c, { t: 'p', id: ws.id, patch });
    }
  });

  ws.on('close', () => {
    if (!ws.room) return;
    const room = rooms.get(ws.room);
    if (!room) return;
    room.delete(ws.id);
    for (const c of room.values()) send(c, { t: 'left', id: ws.id });
    if (room.size === 0) rooms.delete(ws.room);
  });
});

// refill rate-limit tokens, and drop dead connections (also keeps Render's proxy from idling the socket)
setInterval(() => { for (const ws of wss.clients) ws.tokens = Math.min(80, ws.tokens + 40); }, 500);
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 25000);

server.listen(PORT, () => console.log('Portal Fun listening on port ' + PORT));
