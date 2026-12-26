// Starnet 備援連線伺服器（WebSocket 轉送）
// 只負責把同一個房間兩個人的訊息互相轉送，不存任何資料。
const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const rooms = new Map(); // code -> { host, guest }

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end(`Tennis Duel relay OK · rooms: ${rooms.size}\n`);
});

const wss = new WebSocketServer({ server, maxPayload: 16 * 1024 });

function send(ws, obj) {
  if (ws && ws.readyState === 1) ws.send(typeof obj === 'string' ? obj : JSON.stringify(obj));
}
function validCode(c) { return typeof c === 'string' && /^[A-Z0-9]{4,8}$/.test(c); }

wss.on('connection', ws => {
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', raw => {
    const text = raw.toString();
    let m = null;
    if (text.length < 200) { try { m = JSON.parse(text); } catch (e) { return; } }

    if (m && m.t === '_create') {
      if (!validCode(m.room)) return send(ws, { t: '_err', msg: '房間代碼格式錯誤' });
      if (rooms.has(m.room)) return send(ws, { t: '_err', msg: '這個代碼剛好被用了，請重新建立房間' });
      rooms.set(m.room, { host: ws, guest: null });
      ws.room = m.room; ws.role = 'host';
      return send(ws, { t: '_created', room: m.room });
    }
    if (m && m.t === '_join') {
      const r = validCode(m.room) && rooms.get(m.room);
      if (!r) return send(ws, { t: '_err', msg: '找不到這個房間（代碼打錯，或房主已離開）' });
      if (r.guest) return send(ws, { t: '_err', msg: '房間已經滿了' });
      r.guest = ws; ws.room = m.room; ws.role = 'guest';
      send(ws, { t: '_joined' });
      return send(r.host, { t: '_peer' });
    }
    // 其他訊息：原封不動轉給同房間的另一個人
    const r = ws.room && rooms.get(ws.room);
    if (!r) return;
    send(ws.role === 'host' ? r.guest : r.host, text);
  });

  ws.on('close', () => {
    const r = ws.room && rooms.get(ws.room);
    if (!r) return;
    if (ws.role === 'host') { send(r.guest, { t: '_left' }); if (r.guest) r.guest.room = null; rooms.delete(ws.room); }
    else if (r.guest === ws) { r.guest = null; send(r.host, { t: '_left' }); }
  });
});

// 每 25 秒檢查一次斷線的連線
setInterval(() => {
  wss.clients.forEach(ws => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false;
    try { ws.ping(); } catch (e) {}
  });
}, 25000);

server.listen(PORT, () => console.log('Tennis relay listening on ' + PORT));
