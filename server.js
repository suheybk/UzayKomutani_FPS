const http = require('http');
const os = require('os');
const path = require('path');
const express = require('express');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 3077;
const app = express();

// Serve static game files
app.use(express.static(path.join(__dirname, 'public')));
// Serve Three.js locally so the game works offline without CDN dependency
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules', 'three', 'build')));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, rooms: rooms.size });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Room state: roomCode -> { code, hostId, chapter, phase, players: Map<id, playerState>, enemyDamageBuffer }
const rooms = new Map();
let nextPlayerNum = 1;

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function broadcastRoom(room, payload, excludeId = null) {
  const raw = JSON.stringify(payload);
  for (const [id, p] of room.players.entries()) {
    if (id === excludeId) continue;
    if (p.ws && p.ws.readyState === 1) {
      p.ws.send(raw);
    }
  }
}

function serializeRoomPlayers(room) {
  const list = [];
  for (const [id, p] of room.players.entries()) {
    list.push({
      id,
      name: p.name,
      isHost: id === room.hostId,
      mode: p.mode,
      shipType: p.shipType,
      pos: p.pos,
      rot: p.rot,
      hp: p.hp,
      kills: p.kills,
      isCommander: p.isCommander
    });
  }
  return list;
}

wss.on('connection', (ws) => {
  const playerId = `P${nextPlayerNum++}`;
  let currentRoom = null;

  ws.send(JSON.stringify({ type: 'welcome', id: playerId }));

  ws.on('message', (rawMsg) => {
    let msg;
    try {
      msg = JSON.parse(rawMsg.toString());
    } catch {
      return;
    }

    switch (msg.type) {
      case 'create_room': {
        leaveCurrentRoom();
        const code = generateRoomCode();
        const room = {
          code,
          hostId: playerId,
          chapter: Number(msg.chapter) || 1,
          stage: 0,
          players: new Map()
        };
        const player = {
          ws,
          id: playerId,
          name: String(msg.name || 'Tilki Pilot').slice(0, 18),
          mode: 'foot',
          shipType: 'fighter',
          pos: [0, 2, 0],
          rot: [0, 0, 0],
          hp: 100,
          kills: 0,
          isCommander: false
        };
        room.players.set(playerId, player);
        rooms.set(code, room);
        currentRoom = room;

        ws.send(JSON.stringify({
          type: 'room_joined',
          code,
          isHost: true,
          hostId: playerId,
          chapter: room.chapter,
          players: serializeRoomPlayers(room)
        }));
        break;
      }

      case 'join_room': {
        const code = String(msg.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          ws.send(JSON.stringify({
            type: 'error_msg',
            message: `"${code}" kodlu oda bulunamadı!`
          }));
          return;
        }
        if (room.players.size >= 6) {
          ws.send(JSON.stringify({
            type: 'error_msg',
            message: 'Bu oda dolu (en fazla 6 pilot).'
          }));
          return;
        }

        leaveCurrentRoom();
        const player = {
          ws,
          id: playerId,
          name: String(msg.name || 'Kanat Dostu').slice(0, 18),
          mode: 'foot',
          shipType: 'fighter',
          pos: [4, 2, 4],
          rot: [0, 0, 0],
          hp: 100,
          kills: 0,
          isCommander: false
        };
        room.players.set(playerId, player);
        currentRoom = room;

        ws.send(JSON.stringify({
          type: 'room_joined',
          code,
          isHost: false,
          hostId: room.hostId,
          chapter: room.chapter,
          stage: room.stage,
          players: serializeRoomPlayers(room)
        }));

        broadcastRoom(room, {
          type: 'player_joined',
          player: {
            id: player.id,
            name: player.name,
            isHost: false,
            mode: player.mode,
            shipType: player.shipType,
            pos: player.pos,
            rot: player.rot,
            hp: player.hp,
            kills: player.kills,
            isCommander: player.isCommander
          }
        }, playerId);
        break;
      }

      case 'state': {
        if (!currentRoom) return;
        const p = currentRoom.players.get(playerId);
        if (!p) return;
        p.mode = msg.mode || p.mode;
        p.shipType = msg.shipType || p.shipType;
        p.pos = msg.pos || p.pos;
        p.rot = msg.rot || p.rot;
        p.hp = typeof msg.hp === 'number' ? msg.hp : p.hp;
        p.kills = typeof msg.kills === 'number' ? msg.kills : p.kills;
        p.isCommander = Boolean(msg.isCommander);

        broadcastRoom(currentRoom, {
          type: 'player_state',
          id: playerId,
          name: p.name,
          mode: p.mode,
          shipType: p.shipType,
          pos: p.pos,
          rot: p.rot,
          hp: p.hp,
          kills: p.kills,
          isCommander: p.isCommander
        }, playerId);
        break;
      }

      case 'shoot': {
        if (!currentRoom) return;
        broadcastRoom(currentRoom, {
          type: 'player_shoot',
          id: playerId,
          weapon: msg.weapon, // 'electric' | 'laser' | 'torpedo'
          origin: msg.origin,
          target: msg.target
        }, playerId);
        break;
      }

      case 'mission_sync': {
        if (!currentRoom) return;
        if (typeof msg.chapter === 'number') currentRoom.chapter = msg.chapter;
        if (typeof msg.stage === 'number') currentRoom.stage = msg.stage;
        broadcastRoom(currentRoom, {
          type: 'mission_sync',
          from: playerId,
          chapter: currentRoom.chapter,
          stage: currentRoom.stage,
          event: msg.event || null,
          progress: msg.progress || null
        }, playerId);
        break;
      }

      case 'enemy_hit': {
        if (!currentRoom) return;
        broadcastRoom(currentRoom, {
          type: 'enemy_hit',
          from: playerId,
          enemyId: msg.enemyId,
          damage: msg.damage
        }, playerId);
        break;
      }

      case 'chat': {
        if (!currentRoom) return;
        const p = currentRoom.players.get(playerId);
        broadcastRoom(currentRoom, {
          type: 'chat',
          from: playerId,
          name: p ? p.name : 'Pilot',
          text: String(msg.text || '').slice(0, 140)
        });
        break;
      }

      case 'leave_room': {
        leaveCurrentRoom();
        break;
      }
    }
  });

  function leaveCurrentRoom() {
    if (!currentRoom) return;
    currentRoom.players.delete(playerId);
    const leftRoom = currentRoom;
    currentRoom = null;

    if (leftRoom.players.size === 0) {
      rooms.delete(leftRoom.code);
      return;
    }

    if (leftRoom.hostId === playerId) {
      const nextHost = leftRoom.players.keys().next().value;
      leftRoom.hostId = nextHost;
      broadcastRoom(leftRoom, {
        type: 'host_changed',
        hostId: nextHost
      });
    }

    broadcastRoom(leftRoom, {
      type: 'player_left',
      id: playerId
    });
  }

  ws.on('close', leaveCurrentRoom);
});

function getLanAddresses() {
  const ifaces = os.networkInterfaces();
  const addrs = [];
  for (const name of Object.keys(ifaces)) {
    for (const iface of ifaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        addrs.push(iface.address);
      }
    }
  }
  return addrs;
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n================================================`);
  console.log(`  UZAY KOMUTANI: YILDIZ TILKISI (3D PC FPS)`);
  console.log(`  Yerel Adres : http://localhost:${PORT}`);
  const lans = getLanAddresses();
  for (const ip of lans) {
    console.log(`  Ağ (Co-op)  : http://${ip}:${PORT}`);
  }
  console.log(`================================================\n`);
});
