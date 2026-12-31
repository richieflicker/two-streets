const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8787;
const MAX_CLIENTS = 200;
const files = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/room.js': ['room.js', 'text/javascript; charset=utf-8'],
};

const server = http.createServer((req, res) => {
  const file = files[req.url.split('?')[0]];
  if (!file) return res.writeHead(404).end('Not found');
  res.writeHead(200, { 'Content-Type': file[1], 'Cache-Control': 'no-cache' });
  fs.createReadStream(path.join(__dirname, 'public', file[0])).pipe(res);
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 2048 });
const rooms = new Map(); // name -> Set of sockets
const dirty = new Set();

wss.on('connection', (ws, req) => {
  if (wss.clients.size > MAX_CLIENTS) return ws.close(1013, 'Full');
  const name = (new URL(req.url, 'http://x').searchParams.get('room') || 'main').slice(0, 32);
  const members = rooms.get(name) || new Set();
  rooms.set(name, members.add(ws));
  ws.state = {};
  ws.alive = true;
  dirty.add(name);

  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => ws.terminate());
  ws.on('message', raw => {
    try {
      const patch = JSON.parse(raw);
      // only the two keys the game uses
      if ('here' in patch) ws.state.here = 1;
      if ('pl' in patch) ws.state.pl = patch.pl;
      dirty.add(name);
    } catch { /* ignore bad input */ }
  });
  ws.on('close', () => {
    members.delete(ws);
    if (!members.size) rooms.delete(name);
    dirty.add(name);
  });
});

// send each changed room at most 10 times a second
setInterval(() => {
  for (const name of dirty) {
    const members = [...(rooms.get(name) || [])];
    for (const me of members) {
      if (me.readyState !== 1) continue;
      me.send(JSON.stringify(members.map(p => ({ sameTab: p === me, presence: p.state }))));
    }
  }
  dirty.clear();
}, 100);

// drop phones that vanished without closing
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 15000);

server.listen(PORT, () => console.log(`Two streets on http://localhost:${PORT}`));
