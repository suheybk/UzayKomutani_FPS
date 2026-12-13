// WebSocket Co-op Multiplayer Client
export class MultiplayerClient {
  constructor(callbacks) {
    this.cb = callbacks;
    this.ws = null;
    this.connected = false;
    this.playerId = null;
    this.roomCode = null;
    this.isHost = false;
    this.lastSendTime = 0;
  }

  connect() {
    return new Promise((resolve, reject) => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        resolve();
        return;
      }
      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${location.host}`;
      const ws = new WebSocket(url);
      this.ws = ws;

      const timer = setTimeout(() => {
        if (!this.connected) reject(new Error('Sunucu bağlantı zaman aşımı'));
      }, 4500);

      ws.onopen = () => {
        this.connected = true;
        clearTimeout(timer);
        resolve();
      };

      ws.onerror = () => {
        clearTimeout(timer);
        reject(new Error('Multiplayer sunucusuna bağlanılamadı'));
      };

      ws.onclose = () => {
        this.connected = false;
        this.cb.onDisconnect?.();
      };

      ws.onmessage = (ev) => {
        let msg;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }
        this.handleMessage(msg);
      };
    });
  }

  handleMessage(msg) {
    switch (msg.type) {
      case 'welcome':
        this.playerId = msg.id;
        break;
      case 'room_joined':
        this.roomCode = msg.code;
        this.isHost = msg.isHost;
        this.cb.onRoomJoined?.(msg);
        break;
      case 'player_joined':
        this.cb.onPlayerJoined?.(msg.player);
        break;
      case 'player_left':
        this.cb.onPlayerLeft?.(msg.id);
        break;
      case 'host_changed':
        this.isHost = msg.hostId === this.playerId;
        this.cb.onHostChanged?.(this.isHost);
        break;
      case 'player_state':
        this.cb.onPlayerState?.(msg);
        break;
      case 'player_shoot':
        this.cb.onPlayerShoot?.(msg);
        break;
      case 'mission_sync':
        this.cb.onMissionSync?.(msg);
        break;
      case 'enemy_hit':
        this.cb.onEnemyHit?.(msg);
        break;
      case 'chat':
        this.cb.onChat?.(msg);
        break;
      case 'error_msg':
        this.cb.onError?.(msg.message);
        break;
    }
  }

  send(payload) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  async createRoom(name, chapter = 1) {
    await this.connect();
    this.send({ type: 'create_room', name, chapter });
  }

  async joinRoom(name, code) {
    await this.connect();
    this.send({ type: 'join_room', name, code });
  }

  sendState(state) {
    if (!this.roomCode || !this.connected) return;
    const now = performance.now();
    if (now - this.lastSendTime < 50) return; // ~20 Hz sync
    this.lastSendTime = now;
    this.send({ type: 'state', ...state });
  }

  sendShoot(weapon, origin, target) {
    if (!this.roomCode || !this.connected) return;
    this.send({ type: 'shoot', weapon, origin, target });
  }

  sendMissionSync(chapter, stage, event = null, progress = null) {
    if (!this.roomCode || !this.connected) return;
    this.send({ type: 'mission_sync', chapter, stage, event, progress });
  }

  sendEnemyHit(enemyId, damage) {
    if (!this.roomCode || !this.connected) return;
    this.send({ type: 'enemy_hit', enemyId, damage });
  }

  sendChat(text) {
    if (!this.roomCode || !this.connected) return;
    this.send({ type: 'chat', text });
  }
}
