import * as THREE from 'three';
import { SoundEngine } from './audio.js';
import {
  createAATurretModel,
  createElectricBlasterModel,
  createEnemySpaceShipModel,
  createFoxPilotModel,
  createOldEscapeShipModel,
  createRescueShipModel,
  createRobotSoldierModel,
  createStarFighterModel
} from './models.js';
import { EffectsManager } from './effects.js';
import { buildEnvironment } from './environments.js';
import { CHAPTERS } from './story.js';
import { MultiplayerClient } from './multiplayer.js';

// ---------- PC-ONLY CHECK ----------
function isMobileOrTouchOnly() {
  const ua = navigator.userAgent || '';
  const mobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const coarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  return mobileUA || (coarsePointer && !finePointer);
}

class UzayKomutaniGame {
  constructor() {
    this.sound = new SoundEngine();
    this.clock = new THREE.Clock();

    // Game state
    this.running = false;
    this.paused = false;
    this.pointerLocked = false;
    this.mode = 'foot'; // 'foot' | 'ship'
    this.cameraMode = 'fps'; // 'fps' | 'tps'  (toggled with C)
    this.shipType = 'fighter'; // 'old' | 'fighter'
    this.isCommander = false;

    this.chapter = 1;
    this.stage = 0;
    this.cinematicLock = false;
    this.woundedState = false;

    // Player stats
    this.playerName = 'Tilki Pilot';
    this.hp = 100;
    this.maxHp = 100;
    this.energy = 100;
    this.kills = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.playerPos = new THREE.Vector3(0, 0, 22);
    this.playerVel = new THREE.Vector3();
    this.onGround = true;
    this.fireCooldown = 0;
    this.torpedoCooldown = 0;
    this.gunRecoil = 0;
    this.screenShake = 0;
    this.shipRoll = 0;
    this.shipSpeed = 38;

    // Input
    this.keys = {};
    this.mouseDownLeft = false;
    this.mouseDownRight = false;

    // World entities
    this.env = null;
    this.enemies = [];
    this.interactables = []; // { id, label, pos, mesh, radius, onUse, done }
    this.rescueShip = null;
    this.escapePortal = null;
    this.hangarShipPreview = null;
    this.buildPartsDone = 0;
    this.buildPartsNeeded = 4;
    this.remotePlayers = new Map(); // id -> { data, footMesh, shipMesh, oldShipMesh }

    this.enemyIdCounter = 1;

    this.initDOM();
    if (isMobileOrTouchOnly()) {
      this.dom.pcOnlyScreen.classList.remove('hidden');
      this.dom.mainMenu.classList.add('hidden');
      return;
    }

    this.initThree();
    this.initMultiplayer();
    this.bindEvents();
    this.animate();
  }

  initDOM() {
    const $ = (id) => document.getElementById(id);
    this.dom = {
      canvasWrap: $('canvasWrap'),
      pcOnlyScreen: $('pcOnlyScreen'),
      mainMenu: $('mainMenu'),
      pauseMenu: $('pauseMenu'),
      victoryScreen: $('victoryScreen'),
      hud: $('hud'),
      cockpitOverlay: $('cockpitOverlay'),
      injuryVignette: $('injuryVignette'),
      damageFlash: $('damageFlash'),
      electricFlash: $('electricFlash'),
      chapterBanner: $('chapterBanner'),
      bannerCode: $('bannerCode'),
      bannerTitle: $('bannerTitle'),
      bannerSub: $('bannerSub'),

      playerNameInput: $('playerNameInput'),
      chapterSelect: $('chapterSelect'),
      roomCodeInput: $('roomCodeInput'),
      menuError: $('menuError'),
      btnSolo: $('btnSolo'),
      btnCreateRoom: $('btnCreateRoom'),
      btnJoinRoom: $('btnJoinRoom'),
      btnResume: $('btnResume'),
      btnNextChapterDebug: $('btnNextChapterDebug'),
      btnExitMenu: $('btnExitMenu'),
      btnEndlessMode: $('btnEndlessMode'),
      btnReplayMenu: $('btnReplayMenu'),

      hpBar: $('hpBar'),
      hpText: $('hpText'),
      energyBar: $('energyBar'),
      energyLabel: $('energyLabel'),
      camBadge: $('camBadge'),
      modeBadge: $('modeBadge'),
      rankBadge: $('rankBadge'),
      objectiveTitle: $('objectiveTitle'),
      objectiveDesc: $('objectiveDesc'),
      objectiveProgress: $('objectiveProgress'),
      interactPrompt: $('interactPrompt'),
      radioBox: $('radioBox'),
      radioSpeaker: $('radioSpeaker'),
      radioText: $('radioText'),
      hitMarker: $('hitMarker'),
      crosshair: $('crosshair'),
      roomBadge: $('roomBadge'),
      squadList: $('squadList'),
      radarCanvas: $('radarCanvas'),
      killsText: $('killsText'),
      chatFeed: $('chatFeed')
    };
    this.radarCtx = this.dom.radarCanvas.getContext('2d');
  }

  initThree() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 1400);
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.dom.canvasWrap.appendChild(this.renderer.domElement);

    this.effects = new EffectsManager(this.scene);

    // Local Player 3D Models
    this.rebuildLocalModels(false);

    // Subtle preview backdrop for Main Menu
    this.loadEnvironment('earth_orbit');
    this.camera.position.set(0, 12, 34);
    this.camera.lookAt(0, 0, -60);
  }

  rebuildLocalModels(commander) {
    if (this.localFoxMesh) this.scene.remove(this.localFoxMesh);
    if (this.localFighterMesh) this.scene.remove(this.localFighterMesh);
    if (this.localOldShipMesh) this.scene.remove(this.localOldShipMesh);
    if (this.fpsGunHolder) this.camera.remove(this.fpsGunHolder);

    // 3rd-person Fox Pilot body
    this.localFoxMesh = createFoxPilotModel({ isCommander: commander });
    this.localFoxMesh.visible = false;
    this.scene.add(this.localFoxMesh);

    // 3rd-person Hero Blue-White Star Fighter
    this.localFighterMesh = createStarFighterModel({ isCommander: commander, buildStage: 4 });
    this.localFighterMesh.visible = false;
    this.scene.add(this.localFighterMesh);

    // Old Rusty Escape Ship
    this.localOldShipMesh = createOldEscapeShipModel();
    this.localOldShipMesh.visible = false;
    this.scene.add(this.localOldShipMesh);

    // 1st-person Electric Blaster viewmodel attached to camera
    this.fpsGunHolder = new THREE.Group();
    const fpsGun = createElectricBlasterModel(commander);
    fpsGun.scale.setScalar(1.1);
    fpsGun.position.set(0.32, -0.26, -0.58);
    // Fox gloved hand holding grip
    const paw = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.14, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xd98434, roughness: 0.75 })
    );
    paw.position.set(0.32, -0.42, -0.4);
    this.fpsGunHolder.add(fpsGun, paw);
    this.fpsGunMesh = fpsGun;
    this.fpsGunHolder.visible = false;
    this.camera.add(this.fpsGunHolder);
  }

  initMultiplayer() {
    this.mp = new MultiplayerClient({
      onRoomJoined: (msg) => {
        this.dom.menuError.textContent = '';
        this.dom.roomBadge.textContent = `CO-OP ODA: ${msg.code} ${msg.isHost ? '(LİDER)' : ''}`;
        this.dom.roomBadge.classList.remove('hidden');
        for (const p of msg.players) {
          if (p.id !== this.mp.playerId) this.addRemotePlayer(p);
        }
        this.updateSquadUI();
        this.startCampaign(msg.chapter || 1);
      },
      onPlayerJoined: (player) => {
        this.addRemotePlayer(player);
        this.pushChat(`${player.name} filoya katıldı!`);
        this.updateSquadUI();
      },
      onPlayerLeft: (id) => {
        const rp = this.remotePlayers.get(id);
        if (rp) {
          this.pushChat(`${rp.data.name} ayrıldı.`);
          this.scene.remove(rp.footMesh);
          this.scene.remove(rp.shipMesh);
          this.scene.remove(rp.oldShipMesh);
          this.remotePlayers.delete(id);
          this.updateSquadUI();
        }
      },
      onHostChanged: (isHost) => {
        if (this.mp.roomCode) {
          this.dom.roomBadge.textContent = `CO-OP ODA: ${this.mp.roomCode} ${isHost ? '(LİDER)' : ''}`;
        }
      },
      onPlayerState: (msg) => {
        const rp = this.remotePlayers.get(msg.id);
        if (!rp) return;
        rp.data = { ...rp.data, ...msg };
        rp.targetPos.set(msg.pos[0], msg.pos[1], msg.pos[2]);
        rp.targetRot.set(msg.rot[0], msg.rot[1], msg.rot[2]);
        this.updateSquadUI();
      },
      onPlayerShoot: (msg) => {
        const o = new THREE.Vector3(...msg.origin);
        const t = new THREE.Vector3(...msg.target);
        if (msg.weapon === 'electric') {
          this.effects.spawnElectricArc(o, t, 0x5cf5ff, 0.16);
        } else {
          const dir = t.clone().sub(o).normalize();
          this.effects.spawnLaserBolt(o, dir, {
            color: msg.weapon === 'torpedo' ? 0xffcc33 : 0x38ffaa,
            speed: 220,
            damage: 0,
            fromPlayer: false,
            isTorpedo: msg.weapon === 'torpedo'
          });
        }
      },
      onMissionSync: (msg) => {
        if (msg.chapter !== this.chapter) {
          this.loadChapter(msg.chapter, false);
        } else if (msg.event === 'advance_stage' && msg.stage > this.stage) {
          this.advanceStage(false);
        }
      },
      onEnemyHit: (msg) => {
        const enemy = this.enemies.find((e) => e.id === msg.enemyId);
        if (enemy) this.damageEnemy(enemy, msg.damage, false);
      },
      onChat: (msg) => {
        this.pushChat(`${msg.name}: ${msg.text}`);
      },
      onError: (text) => {
        this.dom.menuError.textContent = text;
      },
      onDisconnect: () => {
        if (this.running && this.mp.roomCode) {
          this.pushChat('Sunucu bağlantısı kesildi (tek oyunculu devam ediyor).');
        }
      }
    });
  }

  addRemotePlayer(p) {
    if (this.remotePlayers.has(p.id)) return;
    const footMesh = createFoxPilotModel({ isAlly: true, isCommander: p.isCommander });
    const shipMesh = createStarFighterModel({ isCommander: p.isCommander, buildStage: 4 });
    const oldShipMesh = createOldEscapeShipModel();
    footMesh.visible = false;
    shipMesh.visible = false;
    oldShipMesh.visible = false;
    this.scene.add(footMesh, shipMesh, oldShipMesh);

    this.remotePlayers.set(p.id, {
      data: p,
      footMesh,
      shipMesh,
      oldShipMesh,
      targetPos: new THREE.Vector3(...(p.pos || [0, 2, 0])),
      targetRot: new THREE.Vector3(...(p.rot || [0, 0, 0]))
    });
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Menu buttons
    this.dom.btnSolo.addEventListener('click', () => {
      this.playerName = this.dom.playerNameInput.value.trim() || 'Tilki Pilot';
      const ch = Number(this.dom.chapterSelect.value) || 1;
      this.dom.roomBadge.classList.add('hidden');
      this.startCampaign(ch);
    });

    this.dom.btnCreateRoom.addEventListener('click', async () => {
      this.playerName = this.dom.playerNameInput.value.trim() || 'Tilki Pilot';
      const ch = Number(this.dom.chapterSelect.value) || 1;
      this.dom.menuError.textContent = 'Oda oluşturuluyor...';
      try {
        await this.mp.createRoom(this.playerName, ch);
      } catch (err) {
        this.dom.menuError.textContent = err.message;
      }
    });

    this.dom.btnJoinRoom.addEventListener('click', async () => {
      this.playerName = this.dom.playerNameInput.value.trim() || 'Kanat Dostu';
      const code = this.dom.roomCodeInput.value.trim().toUpperCase();
      if (!code) {
        this.dom.menuError.textContent = 'Lütfen 4 haneli oda kodunu gir!';
        return;
      }
      this.dom.menuError.textContent = 'Odaya bağlanılıyor...';
      try {
        await this.mp.joinRoom(this.playerName, code);
      } catch (err) {
        this.dom.menuError.textContent = err.message;
      }
    });

    this.dom.btnResume.addEventListener('click', () => this.resumeGame());
    this.dom.btnNextChapterDebug.addEventListener('click', () => {
      const next = this.chapter < 6 ? this.chapter + 1 : 1;
      this.loadChapter(next, true);
      this.resumeGame();
    });
    this.dom.btnExitMenu.addEventListener('click', () => this.returnToMainMenu());
    this.dom.btnEndlessMode.addEventListener('click', () => {
      this.dom.victoryScreen.classList.add('hidden');
      this.startEndlessCommanderPatrol();
    });
    this.dom.btnReplayMenu.addEventListener('click', () => this.returnToMainMenu());

    // Pointer lock handling
    this.renderer.domElement.addEventListener('click', () => {
      if (this.running && !this.paused && !this.pointerLocked) {
        this.renderer.domElement.requestPointerLock?.();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
      if (!this.pointerLocked && this.running && !this.paused && this.dom.victoryScreen.classList.contains('hidden')) {
        this.pauseGame();
      }
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (!this.running || this.paused) return;

      // C KEY: Toggle 1st-Person (FPS) / 3rd-Person (TPS) Camera!
      if (e.code === 'KeyC' && !e.repeat) {
        this.cameraMode = this.cameraMode === 'fps' ? 'tps' : 'fps';
        this.sound.playCameraToggle();
        this.updateCameraBadge();
      }

      // E KEY: Interact (Build ship part / Board ship / Launch)
      if (e.code === 'KeyE' && !e.repeat && !this.cinematicLock) {
        this.tryInteract();
      }

      // Q KEY: Heavy Torpedo in Ship mode
      if (e.code === 'KeyQ' && !e.repeat && this.mode === 'ship') {
        this.fireTorpedo();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    // Mouse look & fire
    window.addEventListener('mousemove', (e) => {
      if (!this.running || this.paused || !this.pointerLocked) return;
      const sens = this.mode === 'ship' ? 0.0022 : 0.0021;
      this.yaw -= e.movementX * sens;
      this.pitch -= e.movementY * sens;
      const maxPitch = this.mode === 'ship' ? 1.2 : 1.38;
      this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
    });

    window.addEventListener('mousedown', (e) => {
      if (!this.running || this.paused || !this.pointerLocked) return;
      if (e.button === 0) this.mouseDownLeft = true;
      if (e.button === 2) {
        this.mouseDownRight = true;
        if (this.mode === 'ship') this.fireTorpedo();
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDownLeft = false;
      if (e.button === 2) this.mouseDownRight = false;
    });

    window.addEventListener('contextmenu', (e) => {
      if (this.running) e.preventDefault();
    });
  }

  startCampaign(startChapter = 1) {
    this.running = true;
    this.paused = false;
    this.kills = 0;
    this.dom.mainMenu.classList.add('hidden');
    this.dom.pauseMenu.classList.add('hidden');
    this.dom.victoryScreen.classList.add('hidden');
    this.dom.hud.classList.remove('hidden');
    this.loadChapter(startChapter, false);
    this.renderer.domElement.requestPointerLock?.();
  }

  pauseGame() {
    this.paused = true;
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.dom.pauseMenu.classList.remove('hidden');
  }

  resumeGame() {
    this.paused = false;
    this.dom.pauseMenu.classList.add('hidden');
    this.renderer.domElement.requestPointerLock?.();
  }

  returnToMainMenu() {
    this.running = false;
    this.paused = false;
    document.exitPointerLock?.();
    this.dom.hud.classList.add('hidden');
    this.dom.pauseMenu.classList.add('hidden');
    this.dom.victoryScreen.classList.add('hidden');
    this.dom.cockpitOverlay.classList.add('hidden');
    this.dom.mainMenu.classList.remove('hidden');
    this.clearMissionEntities();
    this.loadEnvironment('earth_orbit');
  }

  // ---------- ENVIRONMENT & MISSION MANAGEMENT ----------
  loadEnvironment(envName) {
    if (this.env) {
      this.scene.remove(this.env.group);
    }
    this.env = buildEnvironment(this.scene, envName);
  }

  clearMissionEntities() {
    for (const e of this.enemies) this.scene.remove(e.mesh);
    this.enemies = [];
    for (const inter of this.interactables) {
      if (inter.mesh) this.scene.remove(inter.mesh);
      if (inter.beacon) this.scene.remove(inter.beacon);
    }
    this.interactables = [];
    if (this.rescueShip) {
      this.scene.remove(this.rescueShip);
      this.rescueShip = null;
    }
    if (this.escapePortal) {
      this.scene.remove(this.escapePortal);
      this.escapePortal = null;
    }
    if (this.hangarShipPreview) {
      this.scene.remove(this.hangarShipPreview);
      this.hangarShipPreview = null;
    }
    this.effects.clearAll();
  }

  showBanner(code, title, subtitle) {
    this.dom.bannerCode.textContent = code;
    this.dom.bannerTitle.textContent = title;
    this.dom.bannerSub.textContent = subtitle;
    this.dom.chapterBanner.classList.remove('hidden');
    this.dom.chapterBanner.classList.add('show');
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => {
      this.dom.chapterBanner.classList.remove('show');
      setTimeout(() => this.dom.chapterBanner.classList.add('hidden'), 500);
    }, 3600);
  }

  showRadio(speaker, text, duration = 6500) {
    this.dom.radioSpeaker.textContent = speaker;
    this.dom.radioText.textContent = text;
    this.dom.radioBox.classList.remove('hidden');
    clearTimeout(this.radioTimer);
    this.radioTimer = setTimeout(() => {
      this.dom.radioBox.classList.add('hidden');
    }, duration);
  }

  setObjective(title, desc, progress = '') {
    this.dom.objectiveTitle.textContent = title;
    this.dom.objectiveDesc.textContent = desc;
    this.dom.objectiveProgress.textContent = progress;
  }

  updateCameraBadge() {
    this.dom.camBadge.textContent =
      this.cameraMode === 'fps'
        ? '[C] KAMERA: 1. ŞAHIS (FPS)'
        : '[C] KAMERA: 3. ŞAHIS (TPS)';
    this.dom.modeBadge.textContent =
      this.mode === 'foot'
        ? (this.isCommander ? 'SİLAH: KOMUTAN ELEKTRİK TABANCASI' : 'SİLAH: ELEKTRİK TABANCASI')
        : (this.shipType === 'old' ? 'ARAÇ: ESKİ KAÇIŞ GEMİSİ' : 'ARAÇ: MAVİ-BEYAZ SAVAŞ GEMİSİ');
    this.dom.rankBadge.textContent = this.isCommander ? 'RÜTBE: UZAY KOMUTANI' : 'RÜTBE: TİLKİ PİLOT';
    this.dom.rankBadge.classList.toggle('commander', this.isCommander);
  }

  // ---------- LOAD EACH OF THE 6 STORY CHAPTERS ----------
  loadChapter(num, broadcast = true) {
    this.chapter = num;
    this.stage = 0;
    this.cinematicLock = false;
    this.woundedState = false;
    this.dom.injuryVignette.classList.add('hidden');
    this.clearMissionEntities();

    const wasCommander = this.isCommander;
    this.isCommander = num >= 6;
    if (this.isCommander !== wasCommander) {
      this.rebuildLocalModels(this.isCommander);
    }

    this.hp = this.maxHp = this.isCommander ? 150 : 100;
    this.energy = 100;

    const ch = CHAPTERS[num - 1];
    this.showBanner(ch.code, ch.title, ch.subtitle);
    this.showRadio(ch.introRadio.speaker, ch.introRadio.text, 7500);
    if (broadcast) this.mp.sendMissionSync(num, 0, 'chapter_start');

    if (num === 1) this.setupChapter1Stage0();
    else if (num === 2) this.setupChapter2Stage0();
    else if (num === 3) this.setupChapter3Stage0();
    else if (num === 4) this.setupChapter4Stage0();
    else if (num === 5) this.setupChapter5Stage0();
    else if (num === 6) this.setupChapter6Stage0();

    this.updateCameraBadge();
  }

  // CHAPTER 1 - Stage 0: Earth Invasion on Foot -> Reach Old Escape Ship
  setupChapter1Stage0() {
    this.loadEnvironment('earth_ruins');
    this.mode = 'foot';
    this.playerPos.set(0, 0, 28);
    this.yaw = 0;
    this.pitch = 0;

    // Spawn 5 Invading Robot Soldiers blocking the launchpad
    const spawns = [
      [-10, -4], [10, -4], [0, -16], [-14, -28], [14, -28]
    ];
    spawns.forEach(([x, z]) => this.spawnGroundRobot(x, z, { hp: 65 }));

    // Old Rusty Escape Ship waiting on launchpad at (0, 1.8, -42)
    const oldShip = createOldEscapeShipModel();
    oldShip.position.set(0, 1.8, -42);
    this.scene.add(oldShip);

    this.addInteractable({
      id: 'board_old_ship',
      label: '[E] Eski Uzay Gemisine Bin ve Dünyadan Kaç',
      pos: new THREE.Vector3(0, 1.8, -42),
      mesh: oldShip,
      radius: 8.5,
      onUse: () => {
        if (this.enemies.length > 0) {
          this.showRadio('TİLKİ PİLOT', `Önce pistteki kalan ${this.enemies.length} robotu elektrik tabancamla temizlemeliyim!`, 3500);
          return;
        }
        this.sound.playBuildPart();
        this.advanceStage(true);
      }
    });

    this.setObjective(
      'BÖLÜM 1: DÜNYADAN KAÇIŞ',
      'Elektrik tabancanla istilacı robotları durdur ve pistteki eski uzay gemisine [E] ile bin!',
      'Kalan Robot: 5'
    );
  }

  // CHAPTER 1 - Stage 1: Flying Old Escape Ship out of Earth Orbit
  setupChapter1Stage1() {
    this.clearMissionEntities();
    this.loadEnvironment('earth_orbit');
    this.mode = 'ship';
    this.shipType = 'old';
    this.hp = this.maxHp = 100;
    this.playerPos.set(0, 0, 60);
    this.yaw = 0;
    this.pitch = 0;
    this.updateCameraBadge();

    this.showRadio(
      'TİLKİ PİLOT',
      'Eski gemi zor havalandı! Peşimizdeki robot avcılarını vurup öndeki mavi Uzay Karargahı geçidine ulaşmalıyım!',
      6500
    );

    // Spawn 5 pursuing Robot Space Fighters
    for (let i = 0; i < 5; i++) {
      this.spawnSpaceEnemy(
        (i - 2) * 28,
        (Math.random() - 0.5) * 35,
        -60 - i * 22,
        'robot'
      );
    }

    // Escape warp gate ahead
    const gate = new THREE.Mesh(
      new THREE.TorusGeometry(16, 1.6, 12, 32),
      new THREE.MeshBasicMaterial({ color: 0x38f2ff })
    );
    gate.position.set(0, 8, -230);
    this.scene.add(gate);
    this.escapePortal = gate;

    this.setObjective(
      'UZAYA KAÇIŞ',
      'Peşindeki robot gemilerini yok et ve mavi Uzay Karargahı geçidinden geç!',
      'Kalan Düşman: 5'
    );
  }

  // CHAPTER 2 - Stage 0: Space HQ Hangar -> Assemble New Blue-White Star Fighter!
  setupChapter2Stage0() {
    this.loadEnvironment('space_hq');
    this.mode = 'foot';
    this.playerPos.set(0, 0, 22);
    this.yaw = 0;
    this.pitch = 0;

    // Holographic build platform with our Star Fighter starting at stage 0
    this.buildPartsDone = 0;
    this.buildPartsNeeded = 4;
    this.hangarShipPreview = createStarFighterModel({ isCommander: false, buildStage: 0 });
    this.hangarShipPreview.position.set(0, 2.2, -4);
    this.scene.add(this.hangarShipPreview);

    const parts = [
      { id: 'part_1', name: '1/4: Ana Gövde ve Kokpiti Monte Et', pos: new THREE.Vector3(-14, 1.2, 6) },
      { id: 'part_2', name: '2/4: Mavi Kanat Stabilizatörlerini Tak', pos: new THREE.Vector3(14, 1.2, 6) },
      { id: 'part_3', name: '3/4: Çift Plazma Motorlarını Kur', pos: new THREE.Vector3(-14, 1.2, -14) },
      { id: 'part_4', name: '4/4: İkiz Lazer Silahlarını Bağla', pos: new THREE.Vector3(14, 1.2, -14) }
    ];

    parts.forEach((part) => {
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 1.6, 2.2),
        new THREE.MeshStandardMaterial({
          color: 0x2052e8,
          emissive: 0x0b3599,
          roughness: 0.3,
          metalness: 0.6
        })
      );
      crate.position.copy(part.pos);
      this.scene.add(crate);

      this.addInteractable({
        id: part.id,
        label: `[E] ${part.name}`,
        pos: part.pos,
        mesh: crate,
        radius: 5.5,
        onUse: (inter) => {
          inter.done = true;
          this.scene.remove(inter.mesh);
          if (inter.beacon) this.scene.remove(inter.beacon);
          this.buildPartsDone++;
          this.hangarShipPreview.userData.setBuildStage(this.buildPartsDone);
          this.effects.spawnElectricArc(this.playerPos.clone().add(new THREE.Vector3(0, 1.4, 0)), new THREE.Vector3(0, 2.5, -4), 0x38f2ff, 0.35);
          this.sound.playBuildPart();

          if (this.buildPartsDone >= this.buildPartsNeeded) {
            this.sound.playFanfare();
            this.showRadio(
              'TİLKİ PİLOT',
              'Harika! Yeni mavi-beyaz savaş gemim tamamen hazır! Ortadaki gemiye yaklaşıp [E] ile kokpite bineyim ve robotlara saldırıya geçeyim!',
              7000
            );
            this.addInteractable({
              id: 'launch_new_fighter',
              label: '[E] Yeni Mavi-Beyaz Savaş Gemisine Bin ve Saldırıya Geç!',
              pos: new THREE.Vector3(0, 2.2, -4),
              mesh: null,
              radius: 8.5,
              onUse: () => {
                this.sound.playFanfare();
                this.loadChapter(3, true);
              }
            });
            this.setObjective(
              'GEMİ HAZIR!',
              'Yeni mavi-beyaz savaş gemine yaklaş ve [E] tuşuyla fırlatmaya başla!',
              'İnşa: 4 / 4 Tamamlandı'
            );
          } else {
            this.setObjective(
              'YENİ UZAY GEMİSİNİ İNŞA ET',
              'Hangardaki parlayan mavi istasyonlara gidip [E] tuşuyla gemi parçalarını monte et.',
              `İnşa İlerlemesi: ${this.buildPartsDone} / 4`
            );
          }
        }
      });
    });

    this.setObjective(
      'BÖLÜM 2: YENİ UZAY GEMİSİNİ YAP',
      'Hangardaki 4 parlayan istasyona gidip [E] tuşuyla mavi-beyaz savaş gemini inşa et!',
      'İnşa İlerlemesi: 0 / 4'
    );
  }

  // CHAPTER 3 - Stage 0: Massive Space Counter-Attack -> Ship Battle -> Ship Explodes!
  setupChapter3Stage0() {
    this.loadEnvironment('earth_orbit');
    this.mode = 'ship';
    this.shipType = 'fighter';
    this.hp = this.maxHp = 120;
    this.playerPos.set(0, 10, 80);
    this.yaw = 0;
    this.pitch = 0;
    this.updateCameraBadge();

    // Wave 1: 6 Robot Space Fighters
    for (let i = 0; i < 6; i++) {
      this.spawnSpaceEnemy(
        (i - 2.5) * 32,
        (Math.random() - 0.5) * 40,
        -70 - i * 18,
        'robot'
      );
    }

    this.setObjective(
      'BÖLÜM 3: İLK KARŞI SALDIRI',
      'Yeni geminle Dünya yörüngesindeki robot savaş filosunu yok et! (Sol Tık: Lazer, Sağ Tık/Q: Torpido)',
      'Dalga 1 — Kalan Robot Gemisi: 6'
    );
  }

  setupChapter3Stage1() {
    this.showRadio(
      'TİLKİ PİLOT',
      'İlk dalga gitti! Ama devasa Robot Yörünge Kruvazörü ve takviye filosu geliyor... Çok kalabalıklar!',
      6500
    );
    // Spawn Cruiser + 4 Escorts
    this.spawnSpaceEnemy(0, 12, -165, 'robot_cruiser');
    for (let i = 0; i < 4; i++) {
      this.spawnSpaceEnemy((i - 1.5) * 38, (i % 2 === 0 ? 18 : -14), -125, 'robot');
    }
    this.setObjective(
      'YOĞUN UZAY SAVAŞI',
      'Robot Yörünge Kruvazörü ve eskortlarıyla savaş!',
      'Dalga 2 — Kruvazör & Filo'
    );
  }

  triggerShipExplosionSequence() {
    if (this.cinematicLock) return;
    this.cinematicLock = true;
    this.sound.playAlarm();
    this.showRadio(
      'TİLKİ PİLOT',
      'OLAMAZ! Robot filosunun aşırı yoğun ateşi motorları vurdu! Gövde kritik hasar aldı... GEMİ PATLIYOR! Aşağıya iniş yapıyorum!',
      5200
    );
    this.setObjective('KRİTİK HASAR!', 'Gemin patlıyor! Acil iniş kapsülü devreye girdi!', 'ACİL İNİŞ');

    // Dramatic multi-explosion sequence
    let ticks = 0;
    const interval = setInterval(() => {
      ticks++;
      this.screenShake = 1.4;
      this.sound.playExplosion(ticks >= 4);
      const offset = new THREE.Vector3(
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 6,
        (Math.random() - 0.5) * 8
      );
      this.effects.spawnExplosion(this.playerPos.clone().add(offset), ticks >= 4 ? 3.5 : 1.8, 0xff5511);
      this.flashDamage();

      if (ticks >= 5) {
        clearInterval(interval);
        setTimeout(() => {
          this.loadChapter(4, true);
        }, 1200);
      }
    }, 650);
  }

  // CHAPTER 4 - Stage 0: Crash-land on Earth -> Ground Combat with Electric Blaster -> Wounded -> Rescued!
  setupChapter4Stage0() {
    this.loadEnvironment('earth_crash');
    this.mode = 'foot';
    this.hp = this.maxHp = 100;
    this.playerPos.set(0, 0, 16);
    this.yaw = 0;
    this.pitch = 0;
    this.updateCameraBadge();

    // 7 aggressive Robot Soldiers surrounding the crash site
    const coords = [
      [-16, -8], [16, -8], [0, -18], [-22, -24], [22, -24], [-10, -34], [10, -34]
    ];
    coords.forEach(([x, z]) => this.spawnGroundRobot(x, z, { hp: 70 }));

    this.setObjective(
      'BÖLÜM 4: YERDE ÇARPIŞMA',
      'Elektrik atan tabancanla etrafını saran robot birlikleriyle çarpış! [C] ile karakter kamerasına geçebilirsin.',
      'Kalan Robot: 7'
    );
  }

  triggerWoundedAndRescueSequence() {
    if (this.cinematicLock) return;
    this.cinematicLock = true;
    this.woundedState = true;
    this.hp = 18;
    this.dom.injuryVignette.classList.remove('hidden');
    this.sound.playAlarm();
    this.flashDamage();

    this.showRadio(
      'TİLKİ PİLOT',
      'Agh... Ağır yaralandım! Çok fazla robot geliyor, daha fazla dayanamayacağım...',
      4000
    );
    this.setObjective('AĞIR YARALANDIN!', 'Yardım sinyali gönderildi... Gökyüzüne bak!', 'KURTARMA BEKLENİYOR');

    // Spawn Friendly Rescue Ship descending from the sky!
    this.rescueShip = createRescueShipModel();
    this.rescueShip.position.set(this.playerPos.x, 58, this.playerPos.z - 8);
    this.scene.add(this.rescueShip);

    setTimeout(() => {
      this.showRadio(
        'KURTARMA GEMİSİ',
        'Dayan Tilki Pilot! Dost kurtarma gemisi ulaştı! Robotları temizliyoruz, seni hemen çekim ışınıyla alıp Uzay Karargahına götürüyoruz!',
        5000
      );
      // Rescue ship blasts remaining enemies with green orbital bolts
      for (const e of [...this.enemies]) {
        this.effects.spawnElectricArc(
          this.rescueShip.position.clone(),
          e.mesh.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
          0x38ffaa,
          0.45
        );
        this.effects.spawnExplosion(e.mesh.position.clone(), 1.6, 0x38ffaa);
        this.scene.remove(e.mesh);
      }
      this.enemies = [];
      this.sound.playFanfare();
    }, 2600);

    setTimeout(() => {
      this.loadChapter(5, true);
    }, 7000);
  }

  // CHAPTER 5 - Stage 0: Rebuild Same Ship at Space HQ -> Space Assault -> Conquer Earth!
  setupChapter5Stage0() {
    this.loadEnvironment('space_hq_rebuild');
    this.mode = 'foot';
    this.hp = this.maxHp = 120;
    this.playerPos.set(0, 0, 22);
    this.yaw = 0;
    this.pitch = 0;
    this.updateCameraBadge();

    this.buildPartsDone = 0;
    this.buildPartsNeeded = 2;
    this.hangarShipPreview = createStarFighterModel({ isCommander: false, buildStage: 0 });
    this.hangarShipPreview.position.set(0, 2.2, -4);
    this.scene.add(this.hangarShipPreview);

    const consoles = [
      { id: 'rebuild_1', label: '[E] Gövde ve Mavi Kanatları Yeniden Kur (1/2)', pos: new THREE.Vector3(-12, 1.2, 2) },
      { id: 'rebuild_2', label: '[E] Motor ve Lazer Sistemini Aktifleştir (2/2)', pos: new THREE.Vector3(12, 1.2, 2) }
    ];

    consoles.forEach((c) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 1.8, 2.4),
        new THREE.MeshStandardMaterial({ color: 0x2052e8, emissive: 0x0e3da8 })
      );
      box.position.copy(c.pos);
      this.scene.add(box);

      this.addInteractable({
        id: c.id,
        label: c.label,
        pos: c.pos,
        mesh: box,
        radius: 6,
        onUse: (inter) => {
          inter.done = true;
          this.scene.remove(inter.mesh);
          if (inter.beacon) this.scene.remove(inter.beacon);
          this.buildPartsDone++;
          this.hangarShipPreview.userData.setBuildStage(this.buildPartsDone * 2);
          this.sound.playBuildPart();

          if (this.buildPartsDone >= 2) {
            this.sound.playFanfare();
            this.showRadio(
              'TİLKİ PİLOT',
              'Aynı mavi-beyaz savaş gemim yeniden doğdu! Şimdi uzaydan Dünya’ya saldırıp gezegenimizi fethetme zamanı!',
              6000
            );
            this.addInteractable({
              id: 'launch_earth_assault',
              label: '[E] Gemiye Bin — Dünya Fethi Taarruzunu Başlat!',
              pos: new THREE.Vector3(0, 2.2, -4),
              mesh: null,
              radius: 8.5,
              onUse: () => this.advanceStage(true)
            });
            this.setObjective('TAARRUZ HAZIR!', 'Gemine bin [E] ve Dünya’yı geri almak için yörüngeye çık!', 'Gemi Yeniden İnşa Edildi');
          } else {
            this.setObjective('AYNI GEMİYİ YENİDEN YAP', 'İkinci montaj istasyonunu aktifleştir [E].', 'İnşa: 1 / 2');
          }
        }
      });
    });

    this.setObjective(
      'BÖLÜM 5: GEMİYİ YENİDEN YAP',
      'Uzay Karargahında aynı mavi-beyaz gemini tekrar kur [E] ve Dünya fethine hazırlan!',
      'İnşa: 0 / 2'
    );
  }

  // CHAPTER 5 - Stage 1: Space-to-Earth Assault (Break Orbital Robot Defense)
  setupChapter5Stage1() {
    this.clearMissionEntities();
    this.loadEnvironment('earth_orbit');
    this.mode = 'ship';
    this.shipType = 'fighter';
    this.hp = this.maxHp = 150;
    this.playerPos.set(0, 14, 95);
    this.yaw = 0;
    this.pitch = 0;
    this.updateCameraBadge();

    this.showRadio(
      'TİLKİ PİLOT',
      'Dünya’ya geri döndük! Önce güçlü yörünge savunma filosunu ve Robot Komuta Kruvazörünü patlatıp Dünya atmosferine dalış yapacağız!',
      6500
    );

    const cruiser = this.spawnSpaceEnemy(0, 14, -155, 'robot_cruiser');
    cruiser.hp = cruiser.maxHp = 480;
    for (let i = 0; i < 6; i++) {
      const f = this.spawnSpaceEnemy((i - 2.5) * 32, (Math.random() - 0.5) * 38, -90 - i * 14, 'robot');
      f.hp = f.maxHp = 80;
    }

    this.setObjective(
      'DÜNYA FETHİ — 1/3: YÖRÜNGE TAARRUZU',
      'Güçlendirilmiş Robot savunma filosunu ve Yörünge Kruvazörünü yok et!',
      'Kalan Düşman: 7'
    );
  }

  // CHAPTER 5 - Stage 2: LOW-ALTITUDE EARTH AIR-TO-GROUND ASSAULT!
  setupChapter5Stage2() {
    this.clearMissionEntities();
    this.loadEnvironment('earth_low_altitude');
    this.mode = 'ship';
    this.shipType = 'fighter';
    this.hp = this.maxHp = 160;
    this.playerPos.set(0, 26, 175);
    this.yaw = 0;
    this.pitch = -0.1;
    this.updateCameraBadge();

    this.showBanner(
      'BÖLÜM 5 — ATMOSFER DALIŞI',
      'Alçak İrtifa Hava Taarruzu',
      'Uçağınla şehir üstünde alçaktan uç, uçaksavar kulelerini ve yerdeki robot birliklerini vur!'
    );
    this.showRadio(
      'TİLKİ PİLOT',
      'Dünya atmosferine girdik! Gökdelenlerin arasından alçaktan uçarak yerdeki robot ordusunu, 3 ağır uçaksavar kulesini ve devriye robot uçaklarını temizlemeliyiz! (Sağ Tık / Q ile alan hasarlı torpido at!)',
      8000
    );

    // 3 Heavy Anti-Air Robot Towers firing up into the sky
    this.spawnAATurret(-95, -35, { hp: 170 });
    this.spawnAATurret(95, -35, { hp: 170 });
    this.spawnAATurret(0, -130, { hp: 200 });

    // 8 Ground Robot Battalions marching across the city streets (scaled up so they are crisp targets from low altitude!)
    const groundSquads = [
      [-65, 65], [65, 65], [-105, 10], [105, 10],
      [-40, -55], [40, -55], [-75, -115], [75, -115]
    ];
    groundSquads.forEach(([x, z]) => {
      this.spawnGroundRobot(x, z, { hp: 95, airTargetScale: 2.35 });
    });

    // 4 Low-Altitude Robot Patrol Fighters weaving through the city skyline
    for (let i = 0; i < 4; i++) {
      const f = this.spawnSpaceEnemy((i - 1.5) * 75, 34 + (i % 2) * 18, -75 - i * 25, 'robot');
      f.hp = f.maxHp = 85;
      f.lowAltitude = true;
    }

    this.setObjective(
      'DÜNYA FETHİ — 2/3: ALÇAK İRTİFA SAVAŞI',
      'Uçağınla binaların arasından alçaktan uçarak 3 Uçaksavar Kulesini, yerdeki robot birliklerini ve hava devriyelerini yok et!',
      'Kalan Hedef: 15 (3 Kule • 8 Yer Robotu • 4 Uçak)'
    );
  }

  // CHAPTER 5 - Stage 3: Ground Battle Wave 1 at Earth Robot Citadel
  setupChapter5Stage3() {
    this.clearMissionEntities();
    this.loadEnvironment('earth_citadel');
    this.mode = 'foot';
    this.hp = this.maxHp = 140;
    this.playerPos.set(0, 0, 30);
    this.yaw = 0;
    this.pitch = 0;
    this.updateCameraBadge();

    this.showBanner(
      'BÖLÜM 5 — YER TAARRUZU',
      'Robot Kalesi Kuşatması',
      'İniş yaptık! Elektrik tabancanla kale savunma hattını yar!'
    );
    this.showRadio(
      'TİLKİ PİLOT',
      'Hava savunmasını çökerttik ve Robot Kalesine iniş yaptık! Ama burası ağır zırhlı robotlarla dolu... Önce ileri savunma hattını elektrik tabancamla yarmalıyım!',
      7000
    );

    // Wave 1: 8 Tough Armored Robot Soldiers
    const wave1 = [
      [-18, -4], [18, -4], [-12, -16], [12, -16],
      [-24, -26], [24, -26], [-8, -32], [8, -32]
    ];
    wave1.forEach(([x, z]) => this.spawnGroundRobot(x, z, { hp: 105 }));

    this.setObjective(
      'DÜNYA FETHİ — 3/3: KALE SAVUNMASI (DALGA 1)',
      'Ağır zırhlı 8 robot askerini elektrik tabancanla yok et!',
      'Dalga 1 — Kalan Robot: 8'
    );
  }

  // CHAPTER 5 - Stage 4: Final Boss Wave to Conquer Earth!
  setupChapter5Stage4() {
    this.sound.playAlarm();
    this.showRadio(
      'TİLKİ PİLOT',
      'İlk hat düştü! DİKKAT: Dev Robot İşgal Komutanı ve 4 elit muhafızı meydana çıktı! Onu devirirsek Dünya tamamen bizimdir!',
      7000
    );

    // Giant Robot Invasion Commander Mega-Boss + 4 Elite Guards
    this.spawnGroundRobot(0, -38, { hp: 560, isBoss: true });
    this.spawnGroundRobot(-16, -24, { hp: 115 });
    this.spawnGroundRobot(16, -24, { hp: 115 });
    this.spawnGroundRobot(-22, -10, { hp: 115 });
    this.spawnGroundRobot(22, -10, { hp: 115 });

    this.setObjective(
      'DÜNYAYI FETHET — FİNAL BOSS!',
      'Dev Robot İşgal Komutanını (560 HP) ve 4 elit muhafızını elektrik tabancanla yok et!',
      'Dalga 2 — Hedef: İşgal Komutanı (BOSS) + 4 Elit Muhafız'
    );
  }

  // CHAPTER 6 - Stage 0: Space Commander vs Space Pirate Evil Robot Fleet!
  setupChapter6Stage0() {
    this.loadEnvironment('deep_space_pirates');
    this.mode = 'ship';
    this.shipType = 'fighter';
    this.hp = this.maxHp = 160;
    this.playerPos.set(0, 12, 95);
    this.yaw = 0;
    this.pitch = 0;
    this.updateCameraBadge();
    this.sound.playFanfare();

    // Pirate Evil Robot Flagship + 6 Pirate Interceptors
    this.spawnSpaceEnemy(0, 18, -165, 'pirate_boss');
    for (let i = 0; i < 6; i++) {
      this.spawnSpaceEnemy(
        (i - 2.5) * 34,
        (Math.random() - 0.5) * 42,
        -80 - i * 16,
        'pirate'
      );
    }

    this.setObjective(
      'BÖLÜM 6: UZAY KOMUTANI — KORSAN FİLOSU',
      'Uzay korsanı kötü robot avcılarını ve Korsan Amiral Gemisini yok et!',
      'Korsan Robot Filosu: 7'
    );
  }

  // CHAPTER 6 - Stage 1: Pirate Robot Boarding Squads Attack Space HQ! (On-Foot Electric Blaster Finale)
  setupChapter6Stage1() {
    this.clearMissionEntities();
    this.loadEnvironment('space_hq_defense');
    this.mode = 'foot';
    this.hp = this.maxHp = 160;
    this.playerPos.set(0, 0, 24);
    this.yaw = 0;
    this.pitch = 0;
    this.updateCameraBadge();

    this.showRadio(
      'KOMUTAN TİLKİ',
      'Korsan Amiral Gemisi patladı ama son uzay korsanı robot birlikleri Uzay Karargahımıza çıkarma yaptı! Aşırı yüklü elektrik tabancamla karargahı koruyacağım!',
      7000
    );

    // Pirate Robot Boss + 6 Pirate Robot Troopers inside Space HQ Hangar
    this.spawnGroundRobot(0, -24, { hp: 360, isBoss: true, isPirate: true });
    const coords = [
      [-14, -18], [14, -18], [-20, -4], [20, -4], [-10, -10], [10, -10]
    ];
    coords.forEach(([x, z]) => this.spawnGroundRobot(x, z, { hp: 85, isPirate: true }));

    this.setObjective(
      'KARARGAH SAVUNMASI — FİNAL',
      'Uzay korsanı kötü robot birliklerini ve Korsan Robot Kaptanını yok et!',
      'Kalan Korsan Robotu: 7'
    );
  }

  startEndlessCommanderPatrol() {
    this.chapter = 6;
    this.stage = 99;
    this.isCommander = true;
    this.clearMissionEntities();
    this.loadEnvironment('deep_space_pirates');
    this.mode = 'ship';
    this.shipType = 'fighter';
    this.hp = this.maxHp = 180;
    this.playerPos.set(0, 10, 80);
    this.spawnEndlessPirateWave();
    this.showRadio('KOMUTAN TİLKİ', 'Sonsuz Komutan Uzay Devriyesi başladı! Tüm uzay korsanı robot birliklerini avla!', 5500);
    this.renderer.domElement.requestPointerLock?.();
  }

  spawnEndlessPirateWave() {
    this.spawnSpaceEnemy(0, 15, -155, 'pirate_boss');
    for (let i = 0; i < 6; i++) {
      this.spawnSpaceEnemy((i - 2.5) * 35, (Math.random() - 0.5) * 45, -90 - i * 14, 'pirate');
    }
    this.setObjective('SONSUZ KOMUTAN DEVRİYESİ', 'Uzay korsanı kötü robot dalgalarını yok et!', `Toplam İmha: ${this.kills}`);
  }

  advanceStage(broadcast = true) {
    this.stage++;
    if (broadcast) this.mp.sendMissionSync(this.chapter, this.stage, 'advance_stage');

    if (this.chapter === 1 && this.stage === 1) this.setupChapter1Stage1();
    else if (this.chapter === 3 && this.stage === 1) this.setupChapter3Stage1();
    else if (this.chapter === 5 && this.stage === 1) this.setupChapter5Stage1();
    else if (this.chapter === 5 && this.stage === 2) this.setupChapter5Stage2();
    else if (this.chapter === 5 && this.stage === 3) this.setupChapter5Stage3();
    else if (this.chapter === 5 && this.stage === 4) this.setupChapter5Stage4();
    else if (this.chapter === 6 && this.stage === 1) this.setupChapter6Stage1();
  }

  // ---------- SPAWN HELPERS ----------
  addInteractable(cfg) {
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0x38f2ff, transparent: true, opacity: 0.45 })
    );
    beacon.position.set(cfg.pos.x, cfg.pos.y + 6, cfg.pos.z);
    this.scene.add(beacon);
    this.interactables.push({ ...cfg, beacon, done: false });
  }

  spawnGroundRobot(x, z, opts = {}) {
    const { hp = 70, isBoss = false, isPirate = false, airTargetScale = 1 } = opts;
    const mesh = createRobotSoldierModel(isBoss, isPirate);
    if (airTargetScale !== 1) {
      mesh.scale.multiplyScalar(airTargetScale);
    }
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);

    const enemy = {
      id: `E${this.enemyIdCounter++}`,
      type: 'ground',
      isBoss,
      isPirate,
      hp,
      maxHp: hp,
      mesh,
      radius: (isBoss ? 3.2 : 1.35) * airTargetScale,
      height: (isBoss ? 6.2 : 2.35) * airTargetScale,
      speed: isBoss ? 5.2 : airTargetScale > 1 ? 8.5 : 6.6,
      fireTimer: 0.9 + Math.random() * 1.4,
      stunTimer: 0
    };
    this.enemies.push(enemy);
    return enemy;
  }

  spawnAATurret(x, z, opts = {}) {
    const { hp = 170 } = opts;
    const mesh = createAATurretModel();
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);

    const enemy = {
      id: `E${this.enemyIdCounter++}`,
      type: 'turret',
      isBoss: false,
      isPirate: false,
      hp,
      maxHp: hp,
      mesh,
      radius: 5.5,
      height: 8.5,
      speed: 0,
      fireTimer: 1.0 + Math.random() * 1.1,
      stunTimer: 0
    };
    this.enemies.push(enemy);
    return enemy;
  }

  spawnSpaceEnemy(x, y, z, variant = 'robot') {
    const isBoss = variant === 'robot_cruiser' || variant === 'pirate_boss';
    const mesh = createEnemySpaceShipModel(variant);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    const hp = isBoss ? 380 : variant === 'pirate' ? 80 : 60;
    const enemy = {
      id: `E${this.enemyIdCounter++}`,
      type: 'space',
      variant,
      isBoss,
      hp,
      maxHp: hp,
      mesh,
      radius: isBoss ? 12.0 : 4.2,
      speed: isBoss ? 14 : 30,
      orbitSeed: Math.random() * Math.PI * 2,
      fireTimer: 1.2 + Math.random() * 1.8
    };
    this.enemies.push(enemy);
    return enemy;
  }

  // ---------- INTERACTION & COMBAT ----------
  tryInteract() {
    let best = null;
    let bestDist = Infinity;
    for (const inter of this.interactables) {
      if (inter.done) continue;
      const d = this.playerPos.distanceTo(inter.pos);
      if (d <= inter.radius && d < bestDist) {
        best = inter;
        bestDist = d;
      }
    }
    if (best) best.onUse(best);
  }

  fireElectricPistol() {
    this.fireCooldown = this.isCommander ? 0.16 : 0.21;
    this.gunRecoil = 1.0;
    this.sound.playElectricShot(this.isCommander);

    // Subtle electric screen glow
    this.dom.electricFlash.classList.add('active');
    setTimeout(() => this.dom.electricFlash.classList.remove('active'), 85);

    // Ray from center of camera crosshair
    const rayOrigin = this.camera.position.clone();
    const rayDir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();

    // Compute visible muzzle start point
    const muzzleWorld = new THREE.Vector3();
    if (this.cameraMode === 'fps' && this.fpsGunMesh) {
      const mp = this.fpsGunMesh.getObjectByName('muzzlePoint');
      mp.getWorldPosition(muzzleWorld);
    } else {
      muzzleWorld.copy(this.playerPos).add(new THREE.Vector3(0, 1.45, 0)).addScaledVector(rayDir, 0.8);
    }

    // Check hit against ground enemies (generous hitbox sphere/cylinder along ray)
    let hitEnemy = null;
    let bestT = 135;
    for (const e of this.enemies) {
      const center = e.mesh.position.clone().add(new THREE.Vector3(0, e.height * 0.55, 0));
      const toCenter = center.clone().sub(rayOrigin);
      const proj = toCenter.dot(rayDir);
      if (proj < 0 || proj > bestT) continue;
      const closest = rayOrigin.clone().addScaledVector(rayDir, proj);
      const dist = closest.distanceTo(center);
      if (dist <= e.radius + 0.65) {
        bestT = proj;
        hitEnemy = e;
      }
    }

    const hitPoint = hitEnemy
      ? hitEnemy.mesh.position.clone().add(new THREE.Vector3(0, hitEnemy.height * 0.55, 0))
      : rayOrigin.clone().addScaledVector(rayDir, 95);

    const boltColor = this.isCommander ? 0xffe45c : 0x5cf5ff;
    this.effects.spawnElectricArc(muzzleWorld, hitPoint, boltColor, 0.17);
    this.mp.sendShoot('electric', muzzleWorld.toArray(), hitPoint.toArray());

    if (hitEnemy) {
      const dmg = this.isCommander ? 42 : 28;
      hitEnemy.stunTimer = 0.35; // Electric shock stun!
      this.damageEnemy(hitEnemy, dmg, true);

      // Commander Overcharged Chain-Lightning arcs to a nearby 2nd robot!
      if (this.isCommander) {
        const secondary = this.enemies.find(
          (other) => other !== hitEnemy && other.mesh.position.distanceTo(hitEnemy.mesh.position) < 14
        );
        if (secondary) {
          const p2 = secondary.mesh.position.clone().add(new THREE.Vector3(0, secondary.height * 0.55, 0));
          this.effects.spawnElectricArc(hitPoint, p2, 0x5cf5ff, 0.22);
          this.damageEnemy(secondary, 22, true);
        }
      }
    }
  }

  fireShipLasers() {
    this.fireCooldown = this.isCommander ? 0.12 : 0.15;
    this.sound.playShipLaser(this.isCommander);

    const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')).normalize();
    const right = new THREE.Vector3(1, 0, 0).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')).normalize();

    const aimTarget = this.playerPos.clone().addScaledVector(forward, 260);
    const color = this.shipType === 'old' ? 0xffaa33 : this.isCommander ? 0xffd93b : 0x38f2ff;

    for (const side of [-2.2, 2.2]) {
      const origin = this.playerPos.clone().addScaledVector(right, side).addScaledVector(forward, 2.5);
      const dir = aimTarget.clone().sub(origin).normalize();
      this.effects.spawnLaserBolt(origin, dir, {
        color,
        speed: 320,
        damage: this.isCommander ? 34 : 24,
        fromPlayer: true
      });
    }

    this.mp.sendShoot('laser', this.playerPos.toArray(), aimTarget.toArray());
  }

  fireTorpedo() {
    if (this.torpedoCooldown > 0 || this.energy < 30) return;
    this.torpedoCooldown = 2.0;
    this.energy -= 30;
    this.sound.playTorpedo();

    const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')).normalize();
    const origin = this.playerPos.clone().addScaledVector(forward, 4);
    this.effects.spawnLaserBolt(origin, forward, {
      color: 0xffcc22,
      speed: 220,
      damage: 110,
      fromPlayer: true,
      isTorpedo: true
    });
    this.mp.sendShoot('torpedo', origin.toArray(), origin.clone().addScaledVector(forward, 220).toArray());
  }

  damageEnemy(enemy, amount, broadcast = true) {
    enemy.hp -= amount;
    if (broadcast) {
      this.sound.playHitMarker();
      this.flashHitMarker();
      this.mp.sendEnemyHit(enemy.id, amount);
    }

    if (enemy.hp <= 0) {
      const idx = this.enemies.indexOf(enemy);
      if (idx !== -1) this.enemies.splice(idx, 1);
      this.scene.remove(enemy.mesh);
      this.kills++;
      this.dom.killsText.textContent = `İMHA: ${this.kills}`;

      const expColor = enemy.isPirate || enemy.variant?.startsWith('pirate') ? 0xd938ff : 0xff6622;
      this.effects.spawnExplosion(
        enemy.mesh.position.clone().add(new THREE.Vector3(0, enemy.type === 'ground' ? 1.5 : 0, 0)),
        enemy.isBoss ? 3.2 : enemy.type === 'space' ? 1.8 : 1.2,
        expColor
      );
      this.sound.playExplosion(enemy.isBoss);
      this.onEnemyDestroyed(enemy);
    }
  }

  onEnemyDestroyed(enemy) {
    const left = this.enemies.length;

    if (this.chapter === 1 && this.stage === 0) {
      this.dom.objectiveProgress.textContent =
        left > 0 ? `Kalan Robot: ${left}` : 'Pist Temizlendi! Eski Gemiye [E] ile Bin!';
      if (left === 0) {
        this.showRadio('TİLKİ PİLOT', 'Yol açıldı! Pistteki eski uzay gemisine koşup [E] tuşuyla kaçmalıyım!', 5000);
      }
    } else if (this.chapter === 1 && this.stage === 1) {
      this.dom.objectiveProgress.textContent =
        left > 0 ? `Kalan Düşman: ${left}` : 'Geçit Açık — Mavi Uzay Kapısından Geç!';
    } else if (this.chapter === 3 && this.stage === 0) {
      this.dom.objectiveProgress.textContent = `Dalga 1 — Kalan Robot Gemisi: ${left}`;
      if (left === 0) this.advanceStage(true);
    } else if (this.chapter === 3 && this.stage === 1) {
      this.dom.objectiveProgress.textContent = `Dalga 2 — Kalan Düşman: ${left}`;
      // After intense fighting (cruiser down or <= 2 enemies left), overwhelming ambush destroys our ship!
      if (enemy.isBoss || left <= 2) {
        this.triggerShipExplosionSequence();
      }
    } else if (this.chapter === 4 && this.stage === 0) {
      this.dom.objectiveProgress.textContent = `Kalan Robot: ${left}`;
      // After heroic ground stand with electric blaster, player gets wounded & rescued!
      if (left <= 2) {
        this.triggerWoundedAndRescueSequence();
      }
    } else if (this.chapter === 5 && this.stage === 1) {
      this.dom.objectiveProgress.textContent = `Kalan Düşman: ${left}`;
      if (left === 0) {
        this.sound.playFanfare();
        setTimeout(() => this.advanceStage(true), 1200);
      }
    } else if (this.chapter === 5 && this.stage === 2) {
      const turretsLeft = this.enemies.filter((e) => e.type === 'turret').length;
      const groundLeft = this.enemies.filter((e) => e.type === 'ground').length;
      const airLeft = this.enemies.filter((e) => e.type === 'space').length;
      this.dom.objectiveProgress.textContent =
        left > 0
          ? `Kalan Hedef: ${left} (${turretsLeft} Kule • ${groundLeft} Yer Robotu • ${airLeft} Uçak)`
          : 'ŞEHİR HAVA SAHASI TEMİZLENDİ! İNİŞ BAŞLIYOR!';
      if (left === 0) {
        this.sound.playFanfare();
        this.showRadio('TİLKİ PİLOT', 'Harika alçak uçuştu! Uçaksavarlar ve dış birlikler imha edildi. Şimdi Robot Kalesine iniş yapıyoruz!', 5000);
        setTimeout(() => this.advanceStage(true), 2200);
      }
    } else if (this.chapter === 5 && this.stage === 3) {
      this.dom.objectiveProgress.textContent = `Dalga 1 — Kalan Robot: ${left}`;
      if (left === 0) {
        this.sound.playFanfare();
        setTimeout(() => this.advanceStage(true), 1400);
      }
    } else if (this.chapter === 5 && this.stage === 4) {
      this.dom.objectiveProgress.textContent = left > 0 ? `Dalga 2 — Kalan Hedef: ${left}` : 'DÜNYA FETHEDİLDİ!';
      if (left === 0) {
        this.sound.playFanfare();
        this.showRadio(
          'TİLKİ PİLOT',
          'BAŞARDIK! Zorlu hava ve kara taarruzunun ardından robot ordusunu ezip Dünya’yı fethettik! Şimdi gözüm derin uzayda... Karargaha dönüp Komutan oluyorum!',
          6500
        );
        setTimeout(() => this.loadChapter(6, true), 4800);
      }
    } else if (this.chapter === 6 && this.stage === 0) {
      this.dom.objectiveProgress.textContent = `Kalan Korsan Gemisi: ${left}`;
      if (left === 0) {
        this.sound.playFanfare();
        setTimeout(() => this.advanceStage(true), 1400);
      }
    } else if (this.chapter === 6 && this.stage === 1) {
      this.dom.objectiveProgress.textContent = `Kalan Korsan Robotu: ${left}`;
      if (left === 0) {
        this.sound.playFanfare();
        this.showVictory();
      }
    } else if (this.chapter === 6 && this.stage === 99) {
      if (left === 0) {
        this.hp = Math.min(this.maxHp, this.hp + 50);
        this.sound.playFanfare();
        this.spawnEndlessPirateWave();
      }
    }
  }

  damagePlayer(amount) {
    if (this.cinematicLock) return;
    this.hp -= amount;
    this.screenShake = Math.max(this.screenShake, 0.45);
    this.flashDamage();

    // Story trigger in Chapter 3 Stage 1: if hull gets low during heavy battle, ship explodes cleanly into Ch4!
    if (this.chapter === 3 && this.stage === 1 && this.hp <= 22) {
      this.triggerShipExplosionSequence();
      return;
    }

    // Story trigger in Chapter 4: if wounded critically during ground stand, trigger Rescue Ship!
    if (this.chapter === 4 && this.stage === 0 && this.hp <= 24) {
      this.triggerWoundedAndRescueSequence();
      return;
    }

    if (this.hp <= 0) {
      // Respawn cleanly in current stage without breaking flow
      this.hp = this.maxHp;
      this.sound.playAlarm();
      this.showRadio('SİSTEM', 'Acil kalkan yenilendi! Mücadeleye devam et pilot!', 3500);
    }
  }

  showVictory() {
    this.cinematicLock = true;
    document.exitPointerLock?.();
    this.dom.victoryScreen.classList.remove('hidden');
  }

  flashDamage() {
    this.dom.damageFlash.classList.add('active');
    setTimeout(() => this.dom.damageFlash.classList.remove('active'), 180);
  }

  flashHitMarker() {
    this.dom.hitMarker.classList.add('active');
    setTimeout(() => this.dom.hitMarker.classList.remove('active'), 110);
  }

  // ---------- MAIN UPDATE LOOP ----------
  updateFootMovement(dt, t) {
    const moveSpeed = this.woundedState ? 4.2 : (this.keys['ShiftLeft'] || this.keys['ShiftRight']) ? 16.5 : 10.5;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const move = new THREE.Vector3();
    if (this.keys['KeyW']) move.add(forward);
    if (this.keys['KeyS']) move.sub(forward);
    if (this.keys['KeyD']) move.add(right);
    if (this.keys['KeyA']) move.sub(right);
    if (move.lengthSq() > 0) move.normalize().multiplyScalar(moveSpeed * dt);

    // Apply X and Z movement with building/wall collision
    const isHangar = this.chapter === 2 || (this.chapter === 5 && this.stage === 0) || (this.chapter === 6 && this.stage === 1);
    const bound = isHangar ? 33 : 66;

    const nextX = Math.max(-bound, Math.min(bound, this.playerPos.x + move.x));
    if (!this.collidesGround(nextX, this.playerPos.z)) this.playerPos.x = nextX;

    const nextZ = Math.max(-bound, Math.min(bound, this.playerPos.z + move.z));
    if (!this.collidesGround(this.playerPos.x, nextZ)) this.playerPos.z = nextZ;

    // Jump & gravity
    if (this.keys['Space'] && this.onGround && !this.woundedState) {
      this.playerVel.y = 9.5;
      this.onGround = false;
    }
    this.playerVel.y -= 24 * dt;
    this.playerPos.y += this.playerVel.y * dt;
    if (this.playerPos.y <= 0) {
      this.playerPos.y = 0;
      this.playerVel.y = 0;
      this.onGround = true;
    }

    // Update 3D Fox Pilot model
    this.localFoxMesh.position.copy(this.playerPos);
    this.localFoxMesh.rotation.y = this.yaw;

    // Walk & tail animation
    const moving = move.lengthSq() > 0.0001;
    const ud = this.localFoxMesh.userData;
    if (moving) {
      ud.leftLeg.rotation.x = Math.sin(t * 11) * 0.55;
      ud.rightLeg.rotation.x = -Math.sin(t * 11) * 0.55;
      ud.leftArm.rotation.x = -Math.sin(t * 11) * 0.4;
    } else {
      ud.leftLeg.rotation.x *= 0.85;
      ud.rightLeg.rotation.x *= 0.85;
      ud.leftArm.rotation.x *= 0.85;
    }
    ud.tailPivot.rotation.y = Math.sin(t * 5) * 0.28;

    // Camera positioning: FPS vs TPS (C key)
    this.localFighterMesh.visible = false;
    this.localOldShipMesh.visible = false;
    this.dom.cockpitOverlay.classList.add('hidden');

    if (this.cameraMode === 'fps') {
      this.localFoxMesh.visible = false;
      this.fpsGunHolder.visible = true;
      const bob = moving ? Math.sin(t * 11) * 0.06 : 0;
      this.camera.position.set(this.playerPos.x, this.playerPos.y + 1.68 + bob, this.playerPos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.set(this.pitch, this.yaw, 0);

      // Gun recoil & idle sway
      this.gunRecoil = Math.max(0, this.gunRecoil - dt * 7);
      this.fpsGunHolder.position.set(
        Math.cos(t * 5.5) * (moving ? 0.014 : 0.003),
        Math.sin(t * 11) * (moving ? 0.015 : 0.004) - this.gunRecoil * 0.025,
        this.gunRecoil * 0.08
      );
      this.fpsGunHolder.rotation.x = this.gunRecoil * 0.16;
    } else {
      // 3rd-Person (TPS) behind Fox Pilot!
      this.localFoxMesh.visible = true;
      this.fpsGunHolder.visible = false;
      const camEuler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
      const offset = new THREE.Vector3(0.85, 2.25, 4.6).applyEuler(camEuler);
      this.camera.position.copy(this.playerPos).add(offset);
      if (this.camera.position.y < 0.8) this.camera.position.y = 0.8;
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.set(this.pitch, this.yaw, 0);
    }

    // Firing electric blaster
    if (this.mouseDownLeft && this.fireCooldown <= 0 && !this.cinematicLock) {
      this.fireElectricPistol();
    }
  }

  collidesGround(x, z) {
    if (!this.env) return false;
    for (const c of this.env.colliders) {
      if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return true;
    }
    return false;
  }

  updateShipMovement(dt, t) {
    const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
    const forward = new THREE.Vector3(0, 0, -1).applyEuler(euler).normalize();
    const right = new THREE.Vector3(1, 0, 0).applyEuler(euler).normalize();
    const up = new THREE.Vector3(0, 1, 0);

    const boosting = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && this.energy > 5;
    let targetSpeed = this.shipType === 'old' ? 30 : 42;
    if (this.keys['KeyW']) targetSpeed += 26;
    if (this.keys['KeyS']) targetSpeed = 12;
    if (boosting) {
      targetSpeed += 42;
      this.energy = Math.max(0, this.energy - 28 * dt);
    }
    this.shipSpeed += (targetSpeed - this.shipSpeed) * Math.min(1, dt * 5);

    const vel = forward.clone().multiplyScalar(this.shipSpeed);
    let targetRoll = 0;
    if (this.keys['KeyA']) {
      vel.addScaledVector(right, -32);
      targetRoll = 0.48;
    }
    if (this.keys['KeyD']) {
      vel.addScaledVector(right, 32);
      targetRoll = -0.48;
    }
    if (this.keys['Space']) vel.addScaledVector(up, 24);
    if (this.keys['ControlLeft'] || this.keys['KeyX']) vel.addScaledVector(up, -24);

    const isAtmospheric = this.chapter === 5 && this.stage === 2;
    const prevPos = this.playerPos.clone();
    this.playerPos.addScaledVector(vel, dt);

    if (isAtmospheric) {
      // Thrilling low-altitude Earth airspace (skim right down to 7m above ground!)
      this.playerPos.x = Math.max(-255, Math.min(255, this.playerPos.x));
      this.playerPos.y = Math.max(7.5, Math.min(115, this.playerPos.y));
      this.playerPos.z = Math.max(-255, Math.min(255, this.playerPos.z));

      // Soft skyscraper collision deflection when flying low between city buildings
      if (this.env) {
        for (const c of this.env.colliders) {
          if (
            this.playerPos.y < c.maxY &&
            this.playerPos.x > c.minX &&
            this.playerPos.x < c.maxX &&
            this.playerPos.z > c.minZ &&
            this.playerPos.z < c.maxZ
          ) {
            this.playerPos.x = prevPos.x;
            this.playerPos.z = prevPos.z;
            this.playerPos.y = Math.min(115, this.playerPos.y + 6);
            this.damagePlayer(8);
            break;
          }
        }
      }
      this.dom.modeBadge.textContent = `ALÇAK UÇUŞ • İRTİFA: ${Math.round(this.playerPos.y)}m`;
    } else {
      // Keep within space combat sector
      this.playerPos.x = Math.max(-220, Math.min(220, this.playerPos.x));
      this.playerPos.y = Math.max(-95, Math.min(130, this.playerPos.y));
      this.playerPos.z = Math.max(-280, Math.min(200, this.playerPos.z));
    }

    this.shipRoll += (targetRoll - this.shipRoll) * Math.min(1, dt * 7);

    // Position active ship model
    this.localFoxMesh.visible = false;
    this.fpsGunHolder.visible = false;

    const activeShip = this.shipType === 'old' ? this.localOldShipMesh : this.localFighterMesh;
    const inactiveShip = this.shipType === 'old' ? this.localFighterMesh : this.localOldShipMesh;
    inactiveShip.visible = false;

    activeShip.position.copy(this.playerPos);
    activeShip.rotation.order = 'YXZ';
    activeShip.rotation.set(this.pitch, this.yaw, this.shipRoll);

    // Thruster flame flicker
    if (activeShip.userData.thrusterCones) {
      const fScale = boosting ? 1.9 + Math.sin(t * 40) * 0.3 : 1.0 + Math.sin(t * 25) * 0.15;
      activeShip.userData.thrusterCones.forEach((c) => c.scale.set(1, fScale, 1));
    }

    // Camera: FPS Cockpit vs TPS Chase Cam (C key!)
    if (this.cameraMode === 'fps') {
      activeShip.visible = false;
      this.dom.cockpitOverlay.classList.remove('hidden');
      this.camera.position.copy(this.playerPos);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.set(this.pitch, this.yaw, this.shipRoll * 0.35);
    } else {
      activeShip.visible = true;
      this.dom.cockpitOverlay.classList.add('hidden');
      const camOffset = new THREE.Vector3(0, 4.2, 13.5).applyEuler(euler);
      this.camera.position.copy(this.playerPos).add(camOffset);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.set(this.pitch - 0.08, this.yaw, this.shipRoll * 0.25);
    }

    // Firing ship lasers
    if (this.mouseDownLeft && this.fireCooldown <= 0 && !this.cinematicLock) {
      this.fireShipLasers();
    }

    // Check Escape Portal in Chapter 1 Stage 1
    if (this.escapePortal) {
      this.escapePortal.rotation.z += dt * 1.5;
      if (this.playerPos.distanceTo(this.escapePortal.position) < 22) {
        this.sound.playFanfare();
        this.loadChapter(2, true);
      }
    }
  }

  updateEnemies(dt, t) {
    for (const e of this.enemies) {
      if (e.type === 'turret') {
        // Heavy Anti-Air Robot Tower: tracks player's low-flying ship and fires twin upward AA volleys!
        const dist = this.playerPos.distanceTo(e.mesh.position);
        if (e.mesh.userData.head) {
          e.mesh.userData.head.lookAt(this.playerPos.x, Math.max(8, this.playerPos.y), this.playerPos.z);
        }
        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && dist < 240 && !this.cinematicLock) {
          e.fireTimer = 1.25 + Math.random() * 0.65;
          for (const side of [-1.2, 1.2]) {
            const origin = e.mesh.position.clone().add(new THREE.Vector3(side, 7.2, 0));
            const target = this.playerPos.clone().add(new THREE.Vector3(
              (Math.random() - 0.5) * 6,
              (Math.random() - 0.5) * 5,
              (Math.random() - 0.5) * 6
            ));
            const dir = target.sub(origin).normalize();
            this.effects.spawnLaserBolt(origin, dir, {
              color: 0xff2a3a,
              speed: 135,
              length: 5.0,
              radius: 0.24,
              damage: 10,
              fromPlayer: false
            });
          }
        }
      } else if (e.type === 'ground') {
        if (e.stunTimer > 0) {
          e.stunTimer -= dt;
          e.mesh.position.x += (Math.random() - 0.5) * 0.12;
          continue;
        }
        const toPlayer = this.playerPos.clone().sub(e.mesh.position);
        const fullDist = toPlayer.length();
        toPlayer.y = 0;
        const horizDist = toPlayer.length();
        e.mesh.lookAt(this.playerPos.x, 0, this.playerPos.z);

        const minStand = this.mode === 'ship' ? 24 : e.isBoss ? 14 : 11;
        if (horizDist > minStand) {
          toPlayer.normalize();
          e.mesh.position.addScaledVector(toPlayer, e.speed * dt);
        }

        // Robot shoots red/purple laser at player (including upward anti-aircraft fire when player is flying!)
        e.fireTimer -= dt;
        const maxRange = this.mode === 'ship' ? 190 : 75;
        if (e.fireTimer <= 0 && fullDist < maxRange && !this.cinematicLock) {
          e.fireTimer = e.isBoss ? 0.95 : this.mode === 'ship' ? 1.55 + Math.random() * 0.85 : 1.45 + Math.random() * 0.85;
          const volley = e.isBoss ? [-1.2, 1.2] : [0];
          for (const offset of volley) {
            const origin = e.mesh.position.clone().add(new THREE.Vector3(offset, e.height * 0.68, 0));
            const spread = this.mode === 'ship' ? 5.5 : 1.5;
            const aimY = this.mode === 'ship' ? this.playerPos.y : this.playerPos.y + 1.2;
            const target = new THREE.Vector3(
              this.playerPos.x + (Math.random() - 0.5) * spread,
              aimY + (Math.random() - 0.5) * (this.mode === 'ship' ? 4 : 0.6),
              this.playerPos.z + (Math.random() - 0.5) * spread
            );
            const dir = target.sub(origin).normalize();
            this.effects.spawnLaserBolt(origin, dir, {
              color: e.isPirate ? 0xd938ff : 0xff2838,
              speed: this.mode === 'ship' ? 115 : 64,
              length: this.mode === 'ship' ? 4.2 : 2.3,
              radius: this.mode === 'ship' ? 0.2 : 0.13,
              damage: e.isBoss ? 14 : 8,
              fromPlayer: false
            });
          }
        }
      } else {
        // Space fighter / Low-altitude patrol fighter / Cruiser AI
        const toPlayer = this.playerPos.clone().sub(e.mesh.position);
        const dist = toPlayer.length();
        if (e.isBoss) {
          e.mesh.position.x = Math.sin(t * 0.35 + e.orbitSeed) * 45;
          e.mesh.position.y = 14 + Math.cos(t * 0.45) * 14;
          e.mesh.lookAt(this.playerPos);
        } else {
          // Agile swooping orbit around combat zone
          const desired = this.playerPos.clone().add(new THREE.Vector3(
            Math.cos(t * 0.8 + e.orbitSeed) * 62,
            Math.sin(t * 1.1 + e.orbitSeed) * (e.lowAltitude ? 18 : 26),
            Math.sin(t * 0.7 + e.orbitSeed) * 62
          ));
          if (e.lowAltitude) {
            desired.y = Math.max(18, Math.min(82, desired.y));
          }
          const steer = desired.sub(e.mesh.position).normalize();
          e.mesh.position.addScaledVector(steer, e.speed * dt);
          if (e.lowAltitude) {
            e.mesh.position.y = Math.max(16, Math.min(90, e.mesh.position.y));
          }
          e.mesh.lookAt(this.playerPos);
        }

        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && dist < 240 && !this.cinematicLock) {
          e.fireTimer = e.isBoss ? 0.95 : 1.55 + Math.random() * 1.0;
          const origin = e.mesh.position.clone();
          const dir = this.playerPos.clone()
            .add(new THREE.Vector3((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7))
            .sub(origin)
            .normalize();
          this.effects.spawnLaserBolt(origin, dir, {
            color: e.variant?.startsWith('pirate') ? 0xd938ff : 0xff2a3a,
            speed: 145,
            length: 5.5,
            radius: 0.25,
            damage: e.isBoss ? 14 : 9,
            fromPlayer: false
          });
        }
      }
    }
  }

  updateProjectilesCollision() {
    for (let i = this.effects.projectiles.length - 1; i >= 0; i--) {
      const p = this.effects.projectiles[i];
      let remove = false;

      if (p.fromPlayer) {
        // Check direct impact with any enemy (ground, turret, or air/space)
        let directHit = null;
        for (const e of this.enemies) {
          const hitRadius = e.radius + (p.isTorpedo ? 5.5 : 2.1);
          const centerY = e.type === 'space' ? 0 : e.height * 0.5;
          const center = e.mesh.position.clone().add(new THREE.Vector3(0, centerY, 0));
          if (p.mesh.position.distanceTo(center) <= hitRadius) {
            directHit = e;
            break;
          }
        }

        // Also detonate torpedoes on ground impact during low-altitude atmospheric strafing!
        const hitGround =
          this.chapter === 5 &&
          this.stage === 2 &&
          p.mesh.position.y <= 0.8;

        if (directHit || hitGround) {
          if (directHit) this.damageEnemy(directHit, p.damage, true);
          if (p.isTorpedo) {
            const blastPos = p.mesh.position.clone();
            this.effects.spawnExplosion(blastPos, 3.2, 0xffaa22);
            this.sound.playExplosion(true);
            // Splash damage for bombing runs against ground robot squads & AA turrets!
            for (const other of [...this.enemies]) {
              if (other === directHit) continue;
              if (other.mesh.position.distanceTo(blastPos) <= 28) {
                this.damageEnemy(other, 75, true);
              }
            }
          }
          remove = true;
        }
      } else if (p.damage > 0) {
        const playerCenter = this.playerPos.clone().add(new THREE.Vector3(0, this.mode === 'foot' ? 1.1 : 0, 0));
        const pRadius = this.mode === 'ship' ? 4.2 : 1.3;
        if (p.mesh.position.distanceTo(playerCenter) <= pRadius) {
          this.damagePlayer(p.damage);
          remove = true;
        }
      }

      if (remove) {
        this.scene.remove(p.mesh);
        this.effects.projectiles.splice(i, 1);
      }
    }
  }

  updateInteractPrompt(t) {
    let closest = null;
    let bestD = Infinity;
    for (const inter of this.interactables) {
      if (inter.done) continue;
      if (inter.beacon) {
        inter.beacon.material.opacity = 0.28 + Math.sin(t * 5) * 0.16;
      }
      const d = this.playerPos.distanceTo(inter.pos);
      if (d <= inter.radius && d < bestD) {
        closest = inter;
        bestD = d;
      }
    }

    if (closest) {
      this.dom.interactPrompt.textContent = closest.label;
      this.dom.interactPrompt.classList.remove('hidden');
    } else {
      this.dom.interactPrompt.classList.add('hidden');
    }
  }

  updateRemotePlayers(dt) {
    for (const rp of this.remotePlayers.values()) {
      const active =
        rp.data.mode === 'foot'
          ? rp.footMesh
          : rp.data.shipType === 'old'
          ? rp.oldShipMesh
          : rp.shipMesh;

      rp.footMesh.visible = active === rp.footMesh;
      rp.shipMesh.visible = active === rp.shipMesh;
      rp.oldShipMesh.visible = active === rp.oldShipMesh;

      active.position.lerp(rp.targetPos, Math.min(1, dt * 12));
      active.rotation.order = 'YXZ';
      active.rotation.set(rp.targetRot.x, rp.targetRot.y, rp.targetRot.z);
    }
  }

  updateSquadUI() {
    const lines = [`<div class="sq-item me">★ ${this.playerName} (${Math.ceil(this.hp)} HP)</div>`];
    for (const rp of this.remotePlayers.values()) {
      lines.push(`<div class="sq-item">● ${rp.data.name} (${Math.ceil(rp.data.hp || 100)} HP)</div>`);
    }
    this.dom.squadList.innerHTML = lines.join('');
  }

  pushChat(text) {
    const el = document.createElement('div');
    el.className = 'chat-line';
    el.textContent = text;
    this.dom.chatFeed.appendChild(el);
    while (this.dom.chatFeed.children.length > 5) {
      this.dom.chatFeed.firstChild.remove();
    }
    setTimeout(() => el.remove(), 8000);
  }

  drawRadar() {
    const ctx = this.radarCtx;
    const w = this.dom.radarCanvas.width;
    const h = this.dom.radarCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = cx - 4;
    const range = this.mode === 'ship' ? 240 : 70;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(6, 18, 34, 0.78)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(56, 232, 255, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const plot = (worldPos, color, size = 3.2) => {
      const dx = worldPos.x - this.playerPos.x;
      const dz = worldPos.z - this.playerPos.z;
      // Rotate into player's forward heading
      const rx = (dx * cosY - dz * sinY) / range;
      const rz = (dx * sinY + dz * cosY) / range;
      const dist = Math.hypot(rx, rz);
      const scale = dist > 0.92 ? 0.92 / dist : 1;
      const px = cx + rx * scale * r;
      const py = cy + rz * scale * r;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, py, size, 0, Math.PI * 2);
      ctx.fill();
    };

    // Objective markers (cyan)
    for (const inter of this.interactables) {
      if (!inter.done) plot(inter.pos, '#38f2ff', 4.5);
    }
    if (this.escapePortal) plot(this.escapePortal.position, '#38f2ff', 5);

    // Allies (green)
    for (const rp of this.remotePlayers.values()) {
      plot(rp.targetPos, '#38ff88', 3.8);
    }

    // Enemies (amber for AA turrets, purple for pirates, red for robots)
    for (const e of this.enemies) {
      const col =
        e.type === 'turret'
          ? '#fbbf24'
          : e.isPirate || e.variant?.startsWith('pirate')
          ? '#d946ef'
          : '#ff3b4a';
      plot(e.mesh.position, col, e.isBoss ? 5.2 : e.type === 'turret' ? 4.6 : 3.2);
    }

    // Center player arrow
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 5);
    ctx.lineTo(cx - 4, cy + 4);
    ctx.lineTo(cx + 4, cy + 4);
    ctx.closePath();
    ctx.fill();
  }

  updateHUD() {
    const hpPct = Math.max(0, Math.min(100, (this.hp / this.maxHp) * 100));
    this.dom.hpBar.style.width = `${hpPct}%`;
    this.dom.hpBar.style.background =
      hpPct < 30 ? 'linear-gradient(90deg, #ff2233, #ff6644)' : 'linear-gradient(90deg, #10b981, #38f2ff)';
    this.dom.hpText.textContent = `${Math.max(0, Math.ceil(this.hp))} / ${this.maxHp}`;

    this.dom.energyBar.style.width = `${Math.max(0, Math.min(100, this.energy))}%`;
    this.dom.energyLabel.textContent = this.mode === 'ship' ? 'BOOST / TORPİDO ENERJİSİ' : 'ELEKTRİK ŞARJI';
    this.drawRadar();
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;

    if (this.env) {
      for (const fn of this.env.animated) fn(t, dt);
    }

    if (this.running && !this.paused) {
      this.fireCooldown = Math.max(0, this.fireCooldown - dt);
      this.torpedoCooldown = Math.max(0, this.torpedoCooldown - dt);
      this.energy = Math.min(100, this.energy + (this.mode === 'ship' ? 14 : 22) * dt);

      if (this.mode === 'foot') this.updateFootMovement(dt, t);
      else this.updateShipMovement(dt, t);

      // Rescue ship descent animation in Chapter 4
      if (this.rescueShip && this.rescueShip.position.y > 16) {
        this.rescueShip.position.y -= dt * 16;
      }

      this.updateEnemies(dt, t);
      this.effects.update(dt);
      this.updateProjectilesCollision();
      this.updateInteractPrompt(t);
      this.updateRemotePlayers(dt);

      // Camera shake decay
      if (this.screenShake > 0) {
        this.camera.position.x += (Math.random() - 0.5) * this.screenShake * 0.6;
        this.camera.position.y += (Math.random() - 0.5) * this.screenShake * 0.6;
        this.screenShake = Math.max(0, this.screenShake - dt * 2.4);
      }

      // Sync local state to multiplayer room
      this.mp.sendState({
        mode: this.mode,
        shipType: this.shipType,
        pos: this.playerPos.toArray(),
        rot: [this.pitch, this.yaw, this.shipRoll],
        hp: this.hp,
        kills: this.kills,
        isCommander: this.isCommander
      });

      this.updateHUD();
    } else if (!this.running) {
      // Gentle rotating camera on Main Menu backdrop
      this.camera.position.x = Math.sin(t * 0.15) * 42;
      this.camera.position.z = Math.cos(t * 0.15) * 42;
      this.camera.lookAt(0, -10, -80);
    }

    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new UzayKomutaniGame();
});
