(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // HUD elements
  const worldNameEl = document.getElementById('world-name');
  const hpBarFill = document.getElementById('hp-bar-fill');
  const hpText = document.getElementById('hp-text');
  const waveText = document.getElementById('wave-text');
  const scoreText = document.getElementById('score-text');
  const overlay = document.getElementById('overlay');
  const overlayBadge = document.getElementById('overlay-badge');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayDesc = document.getElementById('overlay-desc');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');
  const muteBtn = document.getElementById('mute-btn');

  const W = 1024;
  const H = 576;

  // Load main assets + extracted monster & portal sprites
  const spritesDir = (window.GAME_ASSETS && window.GAME_ASSETS.spritesDir) || 'assets/sprites/';
  const SPRITE_NAMES = [
    'skeleton', 'goblin', 'bat', 'spider', 'orc',
    'slime_green', 'slime_purple', 'slime_blue', 'ice_elem', 'fire_elem',
    'dragon_red', 'dragon_blue', 'demon_lord', 'necromancer', 'stone_golem', 'treant',
    'portal_blue', 'portal_green', 'portal_purple', 'portal_fire', 'portal_dark', 'portal_void', 'portal_gold'
  ];

  const assets = {
    map: new Image(),
    girl: new Image(),
    sprites: {}
  };
  assets.map.src = (window.GAME_ASSETS && window.GAME_ASSETS.map) || 'assets/level1-map.jpg';
  assets.girl.src = (window.GAME_ASSETS && window.GAME_ASSETS.girl) || 'assets/archer-girl.png';
  SPRITE_NAMES.forEach((name) => {
    const img = new Image();
    img.src = `${spritesDir}${name}.png`;
    assets.sprites[name] = img;
  });

  // Web Audio Synthesizer
  let audioCtx = null;
  let muted = false;
  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }
  function playTone(freq, endFreq, dur, type = 'triangle', vol = 0.11) {
    if (muted || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }
  const sfx = {
    jump: () => playTone(220, 480, 0.14, 'sine', 0.12),
    land: () => playTone(120, 60, 0.08, 'triangle', 0.08),
    spear: () => playTone(620, 190, 0.11, 'sawtooth', 0.09),
    hit: () => playTone(180, 75, 0.09, 'square', 0.1),
    kill: () => playTone(320, 640, 0.16, 'triangle', 0.13),
    hurt: () => playTone(150, 55, 0.2, 'sawtooth', 0.16),
    pickup: () => playTone(520, 880, 0.18, 'sine', 0.12),
    portal: () => {
      playTone(300, 600, 0.2, 'sine', 0.14);
      setTimeout(() => playTone(600, 960, 0.25, 'triangle', 0.14), 110);
    },
    win: () => {
      playTone(440, 554, 0.15, 'triangle', 0.14);
      setTimeout(() => playTone(554, 659, 0.15, 'triangle', 0.14), 120);
      setTimeout(() => playTone(659, 880, 0.3, 'triangle', 0.16), 240);
    }
  };

  muteBtn.addEventListener('click', () => {
    muted = !muted;
    muteBtn.textContent = muted ? '🔇' : '🔊';
  });

  // 10 Rounds / 10 Worlds Configuration
  const WORLDS = [
    {
      round: 1,
      name: 'ساحة القلعة',
      useMapImg: true,
      bg: '#1c2430', floorA: '#5b6457', floorB: '#4c5449', accent: '#38bdf8', ambient: 'spark',
      exitPortal: 'portal_blue', exitPos: { x: 798, y: 165 },
      enemies: ['slime_green', 'slime_green', 'goblin', 'slime_green', 'goblin', 'slime_purple']
    },
    {
      round: 2,
      name: 'عالم الجليد',
      bg: '#0c192c', floorA: '#1e3a5f', floorB: '#284b76', accent: '#7dd3fc', ambient: 'snow',
      exitPortal: 'portal_green', exitPos: { x: 840, y: 200 },
      enemies: ['slime_blue', 'ice_elem', 'bat', 'slime_blue', 'ice_elem', 'bat', 'ice_elem']
    },
    {
      round: 3,
      name: 'غابة الأشباح',
      bg: '#0d1b12', floorA: '#1e3a24', floorB: '#27472c', accent: '#4ade80', ambient: 'firefly',
      exitPortal: 'portal_purple', exitPos: { x: 830, y: 190 },
      enemies: ['goblin', 'spider', 'goblin', 'spider', 'slime_green', 'treant']
    },
    {
      round: 4,
      name: 'كهف الظلام',
      bg: '#140f24', floorA: '#292042', floorB: '#332852', accent: '#c084fc', ambient: 'rune',
      exitPortal: 'portal_fire', exitPos: { x: 845, y: 210 },
      enemies: ['skeleton', 'slime_purple', 'bat', 'skeleton', 'spider', 'slime_purple', 'skeleton']
    },
    {
      round: 5,
      name: 'بوابة الجحيم',
      bg: '#230b09', floorA: '#451a14', floorB: '#572219', accent: '#fb923c', ambient: 'ember',
      exitPortal: 'portal_dark', exitPos: { x: 840, y: 190 },
      enemies: ['fire_elem', 'orc', 'fire_elem', 'orc', 'bat', 'demon_lord']
    },
    {
      round: 6,
      name: 'قلعة الهياكل',
      bg: '#13161f', floorA: '#2b3040', floorB: '#363c50', accent: '#a78bfa', ambient: 'rune',
      exitPortal: 'portal_blue', exitPos: { x: 840, y: 200 },
      enemies: ['skeleton', 'spider', 'skeleton', 'orc', 'spider', 'skeleton', 'necromancer']
    },
    {
      round: 7,
      name: 'عرين التنين الأزرق',
      bg: '#091526', floorA: '#173254', floorB: '#1f406b', accent: '#38bdf8', ambient: 'snow',
      exitPortal: 'portal_fire', exitPos: { x: 840, y: 200 },
      enemies: ['ice_elem', 'slime_blue', 'stone_golem', 'ice_elem', 'dragon_blue']
    },
    {
      round: 8,
      name: 'صحراء الحمم',
      bg: '#1f0d06', floorA: '#3d1c0f', floorB: '#4d2413', accent: '#f97316', ambient: 'ember',
      exitPortal: 'portal_void', exitPos: { x: 840, y: 200 },
      enemies: ['fire_elem', 'orc', 'fire_elem', 'spider', 'stone_golem', 'orc', 'fire_elem']
    },
    {
      round: 9,
      name: 'مملكة الفوضى',
      bg: '#120821', floorA: '#271345', floorB: '#321957', accent: '#e879f9', ambient: 'rune',
      exitPortal: 'portal_gold', exitPos: { x: 840, y: 200 },
      enemies: ['necromancer', 'spider', 'orc', 'slime_purple', 'bat', 'demon_lord']
    },
    {
      round: 10,
      name: 'عرش التنين الأحمر',
      bg: '#1c070a', floorA: '#3a1118', floorB: '#4a161f', accent: '#fbbf24', ambient: 'ember',
      exitPortal: null, exitPos: null,
      enemies: ['orc', 'fire_elem', 'skeleton', 'necromancer', 'dragon_red']
    }
  ];

  // Enemy Stats & Sprite Mapping
  const ENEMY_DEFS = {
    slime_green:  { sprite: 'slime_green',  hp: 32,  speed: 68,  size: 40, r: 15, dmg: 10, pts: 20,  flyZ: 0 },
    slime_purple: { sprite: 'slime_purple', hp: 42,  speed: 74,  size: 42, r: 16, dmg: 12, pts: 25,  flyZ: 0 },
    slime_blue:   { sprite: 'slime_blue',   hp: 40,  speed: 76,  size: 40, r: 15, dmg: 12, pts: 25,  flyZ: 0 },
    goblin:       { sprite: 'goblin',       hp: 50,  speed: 96,  size: 50, r: 16, dmg: 14, pts: 35,  flyZ: 0 },
    skeleton:     { sprite: 'skeleton',     hp: 58,  speed: 88,  size: 52, r: 16, dmg: 15, pts: 40,  flyZ: 0 },
    bat:          { sprite: 'bat',          hp: 38,  speed: 120, size: 46, r: 15, dmg: 12, pts: 35,  flyZ: 26 },
    spider:       { sprite: 'spider',       hp: 62,  speed: 110, size: 52, r: 17, dmg: 16, pts: 45,  flyZ: 0 },
    orc:          { sprite: 'orc',          hp: 95,  speed: 72,  size: 58, r: 20, dmg: 20, pts: 65,  flyZ: 0 },
    ice_elem:     { sprite: 'ice_elem',     hp: 75,  speed: 82,  size: 54, r: 18, dmg: 18, pts: 55,  flyZ: 8 },
    fire_elem:    { sprite: 'fire_elem',    hp: 82,  speed: 90,  size: 54, r: 18, dmg: 20, pts: 60,  flyZ: 8 },
    treant:       { sprite: 'treant',       hp: 210, speed: 56,  size: 86, r: 26, dmg: 24, pts: 150, flyZ: 0, boss: true },
    necromancer:  { sprite: 'necromancer',  hp: 220, speed: 68,  size: 86, r: 24, dmg: 24, pts: 170, flyZ: 0, boss: true },
    stone_golem:  { sprite: 'stone_golem',  hp: 260, speed: 50,  size: 92, r: 28, dmg: 26, pts: 190, flyZ: 0, boss: true },
    demon_lord:   { sprite: 'demon_lord',   hp: 310, speed: 64,  size: 96, r: 28, dmg: 28, pts: 240, flyZ: 0, boss: true },
    dragon_blue:  { sprite: 'dragon_blue',  hp: 360, speed: 70,  size: 106, r: 32, dmg: 30, pts: 300, flyZ: 14, boss: true },
    dragon_red:   { sprite: 'dragon_red',   hp: 480, speed: 72,  size: 116, r: 35, dmg: 34, pts: 500, flyZ: 14, boss: true }
  };

  // Walkable polygons for Round 1 (castle courtyard map)
  const CASTLE_POLYS = [
    [{ x: 118, y: 345 }, { x: 395, y: 175 }, { x: 650, y: 285 }, { x: 540, y: 400 }, { x: 265, y: 495 }, { x: 145, y: 425 }],
    [{ x: 455, y: 188 }, { x: 765, y: 115 }, { x: 930, y: 185 }, { x: 880, y: 270 }, { x: 615, y: 278 }, { x: 525, y: 228 }],
    [{ x: 530, y: 395 }, { x: 655, y: 310 }, { x: 888, y: 385 }, { x: 815, y: 475 }, { x: 595, y: 495 }, { x: 480, y: 445 }],
    [{ x: 135, y: 455 }, { x: 260, y: 455 }, { x: 230, y: 548 }, { x: 110, y: 525 }]
  ];

  function pointInPoly(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y;
      const xj = poly[j].x, yj = poly[j].y;
      const intersect = ((yi > py) !== (yj > py)) &&
        (px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function isWalkable(x, y) {
    if (currentWorld.useMapImg) {
      if (x < 24 || x > W - 24 || y < 24 || y > H - 24) return false;
      for (let i = 0; i < CASTLE_POLYS.length; i++) {
        if (pointInPoly(x, y, CASTLE_POLYS[i])) return true;
      }
      return false;
    }
    // Open arena bounds for Worlds 2-10
    return x >= 56 && x <= W - 56 && y >= 105 && y <= H - 48;
  }

  const CASTLE_OBSTACLES = [
    { x: 405, y: 265, rx: 42, ry: 18, h: 18 },
    { x: 465, y: 440, rx: 32, ry: 15, h: 16 },
    { x: 725, y: 255, rx: 46, ry: 18, h: 18 }
  ];

  const CASTLE_SPAWN_PORTALS = [
    { x: 342, y: 202, color: '#38bdf8' },
    { x: 798, y: 138, color: '#c084fc' },
    { x: 888, y: 190, color: '#fb923c' },
    { x: 884, y: 392, color: '#f97316' }
  ];

  const ARENA_SPAWN_POINTS = [
    { x: 120, y: 150 },
    { x: 890, y: 150 },
    { x: 890, y: 460 },
    { x: 120, y: 460 }
  ];

  // Game state
  let state = 'menu'; // 'menu' | 'playing' | 'won' | 'lost'
  let score = 0;
  let roundIdx = 0;
  let currentWorld = WORLDS[0];
  let spawnQueue = [];
  let spawnCooldown = 0;
  let exitPortalOpen = false;
  let warpFlash = 0;
  let bannerText = '';
  let bannerTimer = 0;
  let screenShake = 0;

  const player = {
    x: 375,
    y: 350,
    z: 0,
    vz: 0,
    speed: 235,
    hp: 100,
    maxHp: 100,
    aimAngle: 0,
    facing: 1,
    shootCooldown: 0,
    specialCooldown: 0,
    recoil: 0,
    walkCycle: 0,
    invuln: 0
  };

  let spears = [];
  let stuckSpears = [];
  let enemies = [];
  let crates = [];
  let pickups = [];
  let particles = [];
  let ambientParts = [];
  let floatingTexts = [];
  let worldDecor = [];

  const keys = {};
  const mouse = { x: 520, y: 350, down: false, active: false };
  const touchMove = { dx: 0, dy: 0 };

  function initAmbient(world) {
    ambientParts = [];
    for (let i = 0; i < 28; i++) {
      ambientParts.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1.5 + Math.random() * 2.5,
        sp: 18 + Math.random() * 35,
        phase: Math.random() * Math.PI * 2
      });
    }
    worldDecor = [];
    if (!world.useMapImg) {
      for (let i = 0; i < 10; i++) {
        worldDecor.push({
          x: 90 + Math.random() * (W - 180),
          y: 120 + Math.random() * (H - 190),
          r: 14 + Math.random() * 14
        });
      }
    }
  }

  function resetCrates() {
    if (currentWorld.useMapImg) {
      crates = [
        { x: 245, y: 335, hp: 3, r: 16 },
        { x: 560, y: 215, hp: 3, r: 16 },
        { x: 675, y: 425, hp: 3, r: 16 }
      ];
    } else {
      crates = [
        { x: 240, y: 230, hp: 3, r: 16 },
        { x: 760, y: 380, hp: 3, r: 16 },
        { x: 510, y: 170, hp: 3, r: 16 }
      ];
    }
  }

  function startRound(idx) {
    roundIdx = idx;
    currentWorld = WORLDS[roundIdx];
    worldNameEl.textContent = currentWorld.name;
    waveText.textContent = `${currentWorld.round} / ${WORLDS.length}`;
    exitPortalOpen = false;
    spears = [];
    stuckSpears = [];
    enemies = [];
    pickups = [];

    if (currentWorld.useMapImg) {
      player.x = 375;
      player.y = 350;
    } else {
      player.x = 180;
      player.y = 310;
    }
    player.z = 0;
    player.vz = 0;

    spawnQueue = [...currentWorld.enemies];
    spawnCooldown = 0.5;
    bannerText = `الجولة ${currentWorld.round}: ${currentWorld.name}`;
    bannerTimer = 2.4;
    resetCrates();
    initAmbient(currentWorld);
    updateHUD();
  }

  function resetGame() {
    score = 0;
    player.hp = 100;
    player.invuln = 0;
    player.shootCooldown = 0;
    player.specialCooldown = 0;
    player.recoil = 0;
    particles = [];
    floatingTexts = [];
    warpFlash = 0;
    startRound(0);
    state = 'playing';
    overlay.classList.remove('visible');
  }

  function updateHUD() {
    const pct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
    hpBarFill.style.width = `${pct}%`;
    hpText.textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;
    scoreText.textContent = score;
    waveText.textContent = `${currentWorld.round} / ${WORLDS.length}`;
  }

  function spawnParticles(x, y, z, color, count = 8, speed = 110) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.7) * speed;
      particles.push({
        x, y, z,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp * 0.65,
        vz: 40 + Math.random() * 90,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        color,
        size: 2.5 + Math.random() * 3
      });
    }
  }

  function addFloatingText(x, y, z, text, color = '#fbbf24') {
    floatingTexts.push({ x, y, z, text, color, life: 0.85 });
  }

  function spawnEnemy(type) {
    const d = ENEMY_DEFS[type];
    const spawns = currentWorld.useMapImg ? CASTLE_SPAWN_PORTALS : ARENA_SPAWN_POINTS;
    const sp = spawns[Math.floor(Math.random() * spawns.length)];
    enemies.push({
      type,
      sprite: d.sprite,
      x: sp.x + (Math.random() - 0.5) * 24,
      y: sp.y + 14 + (Math.random() - 0.5) * 18,
      z: d.flyZ,
      hp: d.hp,
      maxHp: d.hp,
      speed: d.speed,
      size: d.size,
      r: d.r,
      dmg: d.dmg,
      pts: d.pts,
      flyZ: d.flyZ,
      boss: !!d.boss,
      facing: 1,
      hitFlash: 0,
      bob: Math.random() * Math.PI * 2
    });
    spawnParticles(sp.x, sp.y + 10, 12, currentWorld.accent, 10, 90);
  }

  function fireSpear(angle, isSpecial = false) {
    const speed = isSpecial ? 700 : 640;
    const muzzleDist = 26;
    spears.push({
      x: player.x + Math.cos(angle) * muzzleDist,
      y: player.y + Math.sin(angle) * muzzleDist * 0.72,
      z: player.z + 24,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * 0.82,
      vz: 18,
      angle,
      dmg: isSpecial ? 28 : 24,
      life: 1.4,
      isSpecial
    });
  }

  function tryShoot(triple = false) {
    if (state !== 'playing') return;
    if (triple) {
      if (player.specialCooldown > 0) return;
      player.specialCooldown = 2.0;
      fireSpear(player.aimAngle - 0.18, true);
      fireSpear(player.aimAngle, true);
      fireSpear(player.aimAngle + 0.18, true);
      player.recoil = 1;
      sfx.spear();
      return;
    }
    if (player.shootCooldown > 0) return;
    player.shootCooldown = 0.21;
    fireSpear(player.aimAngle, false);
    player.recoil = 0.85;
    sfx.spear();
  }

  function tryJump() {
    if (state !== 'playing') return;
    if (player.z <= 0.5) {
      player.vz = 435;
      sfx.jump();
      spawnParticles(player.x, player.y, 0, '#d6d3d1', 6, 70);
    }
  }

  // Keyboard
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Space') {
      e.preventDefault();
      ensureAudio();
      tryJump();
    }
    if (e.code === 'KeyF' || e.code === 'KeyJ') {
      ensureAudio();
      tryShoot(false);
    }
    if (e.code === 'KeyE') {
      ensureAudio();
      tryShoot(true);
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  // Mouse
  function updateMousePos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((clientX - rect.left) / rect.width) * W;
    mouse.y = ((clientY - rect.top) / rect.height) * H;
    mouse.active = true;
  }
  canvas.addEventListener('mousemove', (e) => updateMousePos(e.clientX, e.clientY));
  canvas.addEventListener('mousedown', (e) => {
    ensureAudio();
    updateMousePos(e.clientX, e.clientY);
    if (e.button === 0) { mouse.down = true; tryShoot(false); }
    else if (e.button === 2) tryShoot(true);
  });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Mobile Touch Controls (Floating-origin joystick + action buttons)
  const touchControlsEl = document.getElementById('touch-controls');
  const touchToggleBtn = document.getElementById('touch-toggle-btn');
  const joystickZone = document.getElementById('joystick-zone');
  const joystickKnob = document.getElementById('joystick-knob');
  const touchJumpBtn = document.getElementById('touch-jump');
  const touchShootBtn = document.getElementById('touch-shoot');
  const touchTripleBtn = document.getElementById('touch-triple');

  let touchShootHeld = false;
  let joyTouchId = null;
  let joyMouseHeld = false;
  let joyOrigin = { x: 0, y: 0 };

  if ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900) {
    touchControlsEl.classList.add('visible');
  }
  touchToggleBtn.addEventListener('click', () => touchControlsEl.classList.toggle('visible'));

  function findTouchById(list, id) {
    for (let i = 0; i < list.length; i++) if (list[i].identifier === id) return list[i];
    return null;
  }

  function handleJoyMove(cx, cy) {
    const maxR = 36;
    let dx = cx - joyOrigin.x;
    let dy = cy - joyOrigin.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    touchMove.dx = dx / maxR;
    touchMove.dy = dy / maxR;
  }

  function resetJoy() {
    joyTouchId = null;
    joyMouseHeld = false;
    touchMove.dx = 0;
    touchMove.dy = 0;
    joystickKnob.style.transform = 'translate(0px, 0px)';
  }

  joystickZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    ensureAudio();
    if (joyTouchId !== null) return;
    const t = e.changedTouches[0];
    joyTouchId = t.identifier;
    // Use zone center as origin so tapping any direction moves immediately!
    const rect = joystickZone.getBoundingClientRect();
    joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    handleJoyMove(t.clientX, t.clientY);
  }, { passive: false });

  joystickZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (joyTouchId === null) return;
    const t = findTouchById(e.touches, joyTouchId);
    if (t) handleJoyMove(t.clientX, t.clientY);
  }, { passive: false });

  joystickZone.addEventListener('touchend', (e) => {
    if (joyTouchId !== null && findTouchById(e.changedTouches, joyTouchId)) resetJoy();
  });
  joystickZone.addEventListener('touchcancel', resetJoy);

  // Mouse drag support on joystick for desktop/emulator testing
  joystickZone.addEventListener('mousedown', (e) => {
    e.preventDefault();
    ensureAudio();
    joyMouseHeld = true;
    const rect = joystickZone.getBoundingClientRect();
    joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    handleJoyMove(e.clientX, e.clientY);
  });
  window.addEventListener('mousemove', (e) => {
    if (joyMouseHeld) handleJoyMove(e.clientX, e.clientY);
  });
  window.addEventListener('mouseup', () => {
    if (joyMouseHeld) resetJoy();
    touchShootHeld = false;
  });

  // Touch on canvas aims 360 degrees
  canvas.addEventListener('touchstart', (e) => {
    ensureAudio();
    const t = e.changedTouches[0];
    updateMousePos(t.clientX, t.clientY);
  }, { passive: true });
  canvas.addEventListener('touchmove', (e) => {
    const t = e.changedTouches[0];
    updateMousePos(t.clientX, t.clientY);
  }, { passive: true });

  touchJumpBtn.addEventListener('touchstart', (e) => {
    e.preventDefault(); ensureAudio(); touchJumpBtn.classList.add('pressed'); tryJump();
  }, { passive: false });
  touchJumpBtn.addEventListener('touchend', () => touchJumpBtn.classList.remove('pressed'));
  touchJumpBtn.addEventListener('touchcancel', () => touchJumpBtn.classList.remove('pressed'));
  touchJumpBtn.addEventListener('mousedown', (e) => { e.preventDefault(); ensureAudio(); tryJump(); });

  touchShootBtn.addEventListener('touchstart', (e) => {
    e.preventDefault(); ensureAudio(); touchShootHeld = true; touchShootBtn.classList.add('pressed'); tryShoot(false);
  }, { passive: false });
  const releaseShoot = () => { touchShootHeld = false; touchShootBtn.classList.remove('pressed'); };
  touchShootBtn.addEventListener('touchend', releaseShoot);
  touchShootBtn.addEventListener('touchcancel', releaseShoot);
  touchShootBtn.addEventListener('mousedown', (e) => { e.preventDefault(); ensureAudio(); touchShootHeld = true; tryShoot(false); });

  touchTripleBtn.addEventListener('touchstart', (e) => {
    e.preventDefault(); ensureAudio(); touchTripleBtn.classList.add('pressed'); tryShoot(true);
  }, { passive: false });
  touchTripleBtn.addEventListener('touchend', () => touchTripleBtn.classList.remove('pressed'));
  touchTripleBtn.addEventListener('touchcancel', () => touchTripleBtn.classList.remove('pressed'));
  touchTripleBtn.addEventListener('mousedown', (e) => { e.preventDefault(); ensureAudio(); tryShoot(true); });

  startBtn.addEventListener('click', () => { ensureAudio(); resetGame(); });
  restartBtn.addEventListener('click', () => { ensureAudio(); resetGame(); });

  function showOverlay(badge, title, desc, btnLabel, newState) {
    state = newState;
    overlayBadge.textContent = badge;
    overlayTitle.textContent = title;
    overlayDesc.textContent = desc;
    startBtn.textContent = btnLabel;
    overlay.classList.add('visible');
  }

  function collidesLowObstacle(x, y, z) {
    if (!currentWorld.useMapImg) return false;
    for (let i = 0; i < CASTLE_OBSTACLES.length; i++) {
      const o = CASTLE_OBSTACLES[i];
      if (z >= o.h) continue;
      const dx = (x - o.x) / o.rx;
      const dy = (y - o.y) / o.ry;
      if (dx * dx + dy * dy < 1) return true;
    }
    return false;
  }

  function findNearestEnemyAngle() {
    if (enemies.length === 0) return null;
    let best = null, bestD = Infinity;
    for (let i = 0; i < enemies.length; i++) {
      const d = Math.hypot(enemies[i].x - player.x, enemies[i].y - player.y);
      if (d < bestD) { bestD = d; best = enemies[i]; }
    }
    return best ? Math.atan2(best.y - player.y, best.x - player.x) : null;
  }

  function update(dt) {
    if (state !== 'playing') return;

    if (bannerTimer > 0) bannerTimer -= dt;
    if (warpFlash > 0) warpFlash = Math.max(0, warpFlash - dt * 1.6);
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 25);
    if (player.invuln > 0) player.invuln -= dt;
    if (player.shootCooldown > 0) player.shootCooldown -= dt;
    if (player.specialCooldown > 0) player.specialCooldown -= dt;
    if (player.recoil > 0) player.recoil = Math.max(0, player.recoil - dt * 5);

    // Ambient world particles
    ambientParts.forEach((p) => {
      p.phase += dt * 2;
      if (currentWorld.ambient === 'snow') {
        p.y += p.sp * dt;
        p.x += Math.sin(p.phase) * 15 * dt;
        if (p.y > H) { p.y = 0; p.x = Math.random() * W; }
      } else {
        p.y -= p.sp * 0.6 * dt;
        p.x += Math.cos(p.phase) * 12 * dt;
        if (p.y < 0) { p.y = H; p.x = Math.random() * W; }
      }
    });

    // 1. Movement
    let mx = touchMove.dx;
    let my = touchMove.dy;
    if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
    if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) my += 1;

    const mag = Math.hypot(mx, my);
    if (mag > 0.08) {
      mx /= Math.max(1, mag);
      my /= Math.max(1, mag);
      player.walkCycle += dt * 13;
      const nx = player.x + mx * player.speed * dt;
      const ny = player.y + my * player.speed * 0.8 * dt;

      if (isWalkable(nx, ny) && !collidesLowObstacle(nx, ny, player.z)) {
        player.x = nx;
        player.y = ny;
      } else {
        if (isWalkable(nx, player.y) && !collidesLowObstacle(nx, player.y, player.z)) player.x = nx;
        if (isWalkable(player.x, ny) && !collidesLowObstacle(player.x, ny, player.z)) player.y = ny;
      }
      if (!mouse.active) {
        player.aimAngle = Math.atan2(my, mx);
      }
    } else {
      player.walkCycle = 0;
    }

    // 2. Jump Physics
    if (player.z > 0 || player.vz !== 0) {
      player.z += player.vz * dt;
      player.vz -= 1180 * dt;
      if (player.z <= 0) {
        player.z = 0;
        player.vz = 0;
        sfx.land();
        spawnParticles(player.x, player.y, 0, '#a8a29e', 5, 55);
      }
    }

    // 3. 360 Aiming (Mouse/Touch or Auto-aim nearest enemy on mobile)
    if (mouse.active) {
      const bodyY = player.y - player.z - 22;
      player.aimAngle = Math.atan2(mouse.y - bodyY, mouse.x - player.x);
    } else if (touchShootHeld) {
      const near = findNearestEnemyAngle();
      if (near !== null) player.aimAngle = near;
    }
    player.facing = Math.cos(player.aimAngle) >= 0 ? 1 : -1;

    if (mouse.down || keys['KeyF'] || keys['KeyJ'] || touchShootHeld) {
      tryShoot(false);
    }
    touchTripleBtn.classList.toggle('cooldown', player.specialCooldown > 0);

    // 4. Round Spawning & Colored Portal Progression
    if (spawnQueue.length > 0) {
      spawnCooldown -= dt;
      if (spawnCooldown <= 0) {
        spawnEnemy(spawnQueue.shift());
        spawnCooldown = roundIdx >= 6 ? 1.05 : 1.2;
      }
    } else if (enemies.length === 0) {
      if (!currentWorld.exitPortal) {
        // Won Round 10!
        sfx.win();
        showOverlay(
          'بطلة العوالم العشرة! 🏆',
          'اكتملت جميع الجولات!',
          `هزمتِ التنين الأحمر وكل الوحوش في 10 عوالم! نقاطك: ${score}`,
          'العب مجدداً ↻',
          'won'
        );
        return;
      } else if (!exitPortalOpen) {
        exitPortalOpen = true;
        sfx.portal();
        bannerText = 'فتحت البوابة! ادخلي للعالم التالي 🌀';
        bannerTimer = 3.0;
        const ep = currentWorld.exitPos;
        spawnParticles(ep.x, ep.y, 20, currentWorld.accent, 22, 130);
      }
    }

    // Enter Colored Portal to next World!
    if (exitPortalOpen && currentWorld.exitPos) {
      const ep = currentWorld.exitPos;
      if (Math.hypot(player.x - ep.x, player.y - ep.y) < 38) {
        sfx.portal();
        warpFlash = 1.0;
        player.hp = Math.min(player.maxHp, player.hp + 25);
        score += 100;
        startRound(roundIdx + 1);
        return;
      }
    }

    // 5. Spears
    for (let i = spears.length - 1; i >= 0; i--) {
      const s = spears[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      s.vz -= 65 * dt;
      s.life -= dt;

      if (Math.random() < 0.6) {
        particles.push({
          x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 5,
          life: 0.16, maxLife: 0.16,
          color: s.isSpecial ? '#fbbf24' : '#7dd3fc', size: 2.5
        });
      }

      let removed = false;
      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        const dist = Math.hypot(s.x - e.x, (s.y - e.y) * 1.25);
        const zDiff = Math.abs(s.z - (e.z + 20));
        if (dist < e.r + 12 && zDiff < 38) {
          e.hp -= s.dmg;
          e.hitFlash = 0.12;
          e.x += Math.cos(s.angle) * (e.boss ? 4 : 10);
          e.y += Math.sin(s.angle) * (e.boss ? 3 : 7);
          sfx.hit();
          spawnParticles(s.x, s.y, s.z, currentWorld.accent, 8, 120);
          addFloatingText(e.x, e.y, e.z + 36, `-${s.dmg}`, '#fef08a');

          if (e.hp <= 0) {
            score += e.pts;
            sfx.kill();
            spawnParticles(e.x, e.y, e.z + 14, currentWorld.accent, 18, 150);
            addFloatingText(e.x, e.y, e.z + 44, `+${e.pts}`, '#4ade80');
            if (Math.random() < 0.3) pickups.push({ x: e.x, y: e.y, bob: 0 });
            enemies.splice(j, 1);
            updateHUD();
          }
          spears.splice(i, 1);
          removed = true;
          break;
        }
      }
      if (removed) continue;

      for (let c = crates.length - 1; c >= 0; c--) {
        const cr = crates[c];
        if (Math.hypot(s.x - cr.x, s.y - cr.y) < cr.r + 8 && s.z < 36) {
          cr.hp -= 1;
          sfx.hit();
          spawnParticles(cr.x, cr.y, 14, '#d97706', 7, 100);
          if (cr.hp <= 0) {
            score += 15;
            pickups.push({ x: cr.x, y: cr.y, bob: 0 });
            crates.splice(c, 1);
            updateHUD();
          }
          spears.splice(i, 1);
          removed = true;
          break;
        }
      }
      if (removed) continue;

      if (s.life <= 0 || s.z <= 0 || !isWalkable(s.x, s.y)) {
        stuckSpears.push({ x: s.x, y: s.y, z: Math.max(2, s.z), angle: s.angle, life: 2.0 });
        if (stuckSpears.length > 20) stuckSpears.shift();
        spears.splice(i, 1);
      }
    }

    for (let i = stuckSpears.length - 1; i >= 0; i--) {
      stuckSpears[i].life -= dt;
      if (stuckSpears[i].life <= 0) stuckSpears.splice(i, 1);
    }

    // 6. Enemies
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.hitFlash > 0) e.hitFlash -= dt;
      e.bob += dt * 7;

      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      e.facing = dx >= 0 ? 1 : -1;

      const nx = e.x + (dx / dist) * e.speed * dt;
      const ny = e.y + (dy / dist) * e.speed * 0.8 * dt;
      if (e.flyZ > 0 || isWalkable(nx, ny)) {
        e.x = nx; e.y = ny;
      } else {
        if (isWalkable(nx, e.y)) e.x = nx;
        if (isWalkable(e.x, ny)) e.y = ny;
      }

      if (player.invuln <= 0 && dist < e.r + 16 && Math.abs(player.z - e.flyZ) < 26) {
        player.hp = Math.max(0, player.hp - e.dmg);
        player.invuln = 0.85;
        screenShake = 6;
        sfx.hurt();
        spawnParticles(player.x, player.y, player.z + 20, '#ef4444', 10, 120);
        addFloatingText(player.x, player.y, player.z + 45, `-${e.dmg}`, '#ef4444');
        updateHUD();
        if (player.hp <= 0) {
          showOverlay(
            'انتهت المحاولة 💀',
            'سقطت حارسة القلعة',
            `وصلتِ إلى الجولة ${currentWorld.round} (${currentWorld.name}) وحققتِ ${score} نقطة.`,
            'إعادة المحاولة ↻',
            'lost'
          );
          return;
        }
      }
    }

    // 7. Pickups
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      p.bob += dt * 4;
      if (Math.hypot(player.x - p.x, player.y - p.y) < 30 && player.z < 26) {
        player.hp = Math.min(player.maxHp, player.hp + 25);
        sfx.pickup();
        addFloatingText(player.x, player.y, player.z + 42, '+25 صحة', '#4ade80');
        updateHUD();
        pickups.splice(i, 1);
      }
    }

    // 8. Particles & Floating Text
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.z = Math.max(0, pt.z + pt.vz * dt);
      pt.vz -= 260 * dt; pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.z += 28 * dt; ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }
  }

  function drawWorldBackground(time) {
    if (currentWorld.useMapImg && assets.map.complete && assets.map.naturalWidth > 0) {
      ctx.drawImage(assets.map, 0, 0, W, H);
      return;
    }

    // Procedural themed world arena for Rounds 2-10
    ctx.fillStyle = currentWorld.bg;
    ctx.fillRect(0, 0, W, H);

    // Arena floor tiles
    const tileSize = 48;
    for (let y = 96; y < H - 36; y += tileSize) {
      for (let x = 44; x < W - 44; x += tileSize) {
        const even = ((x / tileSize) + (y / tileSize)) % 2 === 0;
        ctx.fillStyle = even ? currentWorld.floorA : currentWorld.floorB;
        ctx.fillRect(x, y, tileSize - 2, tileSize - 2);
      }
    }

    // Border stone wall
    ctx.strokeStyle = currentWorld.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(44, 96, W - 88, H - 132);

    // Top wall parapet
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(44, 52, W - 88, 44);
    for (let x = 52; x < W - 64; x += 48) {
      ctx.fillStyle = currentWorld.floorB;
      ctx.fillRect(x, 42, 32, 20);
    }

    // Decorative stones/crystals
    worldDecor.forEach((d, idx) => {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y + 4, d.r, d.r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = idx % 2 === 0 ? currentWorld.accent : 'rgba(255,255,255,0.12)';
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(d.x, d.y - 4, d.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Ambient particles
    ambientParts.forEach((p) => {
      ctx.save();
      ctx.fillStyle = currentWorld.accent;
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(p.phase);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawExitPortal(time) {
    if (!exitPortalOpen || !currentWorld.exitPortal || !currentWorld.exitPos) return;
    const ep = currentWorld.exitPos;
    const pImg = assets.sprites[currentWorld.exitPortal];
    const pulse = 1 + 0.08 * Math.sin(time * 0.006);

    ctx.save();
    // Glowing ground ring
    ctx.strokeStyle = currentWorld.accent;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.ellipse(ep.x, ep.y + 8, 34 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (pImg && pImg.complete && pImg.naturalWidth > 0) {
      const pw = 66 * pulse;
      const ph = 86 * pulse;
      ctx.globalAlpha = 1;
      ctx.drawImage(pImg, ep.x - pw / 2, ep.y - ph + 14, pw, ph);
    }

    // Floating Arabic prompt above portal
    const bob = Math.sin(time * 0.006) * 5;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(`ادخلي البوابة ← الجولة ${currentWorld.round + 1}`, ep.x + 1, ep.y - 82 + bob + 1);
    ctx.fillStyle = '#fde047';
    ctx.fillText(`ادخلي البوابة ← الجولة ${currentWorld.round + 1}`, ep.x, ep.y - 82 + bob);
    ctx.restore();

    // Guide arrow near player pointing to portal
    const ang = Math.atan2(ep.y - player.y, ep.x - player.x);
    const gx = player.x + Math.cos(ang) * 48;
    const gy = player.y - player.z - 22 + Math.sin(ang) * 48;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(ang);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-4, -6);
    ctx.lineTo(-4, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawSpear(x, y, z, angle, isSpecial, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, 10, 4, angle, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(x, y - z);
    ctx.rotate(angle);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-16, -1.8, 26, 3.6);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(6, -2.5, 3, 5);
    ctx.fillStyle = isSpecial ? '#fde047' : '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(18, 0); ctx.lineTo(9, -4.5); ctx.lineTo(9, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = isSpecial ? '#f97316' : '#38bdf8';
    ctx.fillRect(-18, -3, 5, 6);
    ctx.restore();
  }

  function drawPlayer() {
    const px = player.x, py = player.y, pz = player.z;
    const shadowScale = Math.max(0.45, 1 - pz / 180);
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${0.42 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(px, py + 2, 22 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 360 aim ring
    ctx.save();
    ctx.translate(px, py - pz - 20);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 32, player.aimAngle - 0.55, player.aimAngle + 0.55);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(Math.cos(player.aimAngle) * 38, Math.sin(player.aimAngle) * 38, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const bobOffset = pz === 0 ? Math.abs(Math.sin(player.walkCycle)) * 4 : 0;
    const spriteSize = 74;

    ctx.save();
    if (player.invuln > 0 && Math.floor(player.invuln * 18) % 2 === 0) ctx.globalAlpha = 0.45;
    ctx.translate(px, py - pz - bobOffset - spriteSize * 0.42);
    ctx.scale(player.facing, 1);

    const tilt = Math.max(-0.24, Math.min(0.24, Math.sin(player.aimAngle) * 0.22));
    const walkTilt = pz === 0 ? Math.sin(player.walkCycle) * 0.05 : -0.06;
    ctx.rotate(tilt + walkTilt - player.recoil * 0.14);

    if (assets.girl.complete && assets.girl.naturalWidth > 0) {
      ctx.drawImage(assets.girl, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);
    }
    ctx.restore();
  }

  function drawEnemy(e) {
    const bobY = Math.sin(e.bob) * (e.flyZ > 0 ? 5 : 2.5);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + 3, e.r * 0.9, e.r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    const img = assets.sprites[e.sprite];
    ctx.save();
    ctx.translate(e.x, e.y - e.z - bobY - e.size * 0.42);
    ctx.scale(e.facing, 1);
    if (e.hitFlash > 0) ctx.filter = 'brightness(2.4)';

    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -e.size / 2, -e.size / 2, e.size, e.size);
    } else {
      ctx.fillStyle = currentWorld.accent;
      ctx.beginPath();
      ctx.arc(0, 0, e.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // HP bar
    if (e.hp < e.maxHp || e.boss) {
      const bw = e.boss ? 64 : e.r * 2;
      const by = e.y - e.z - e.size * 0.92 - 6;
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(e.x - bw / 2, by, bw, 5);
      ctx.fillStyle = e.boss ? '#fbbf24' : '#ef4444';
      ctx.fillRect(e.x - bw / 2, by, bw * Math.max(0, e.hp / e.maxHp), 5);
    }
  }

  function render(time) {
    ctx.save();
    if (screenShake > 0) {
      ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
    }

    drawWorldBackground(time);
    drawExitPortal(time);

    pickups.forEach((p) => {
      const by = Math.sin(p.bob) * 4;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 4, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(p.x, p.y - 10 + by);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.5, -5, 3, 10); ctx.fillRect(-5, -1.5, 10, 3);
      ctx.restore();
    });

    stuckSpears.forEach((s) => drawSpear(s.x, s.y, s.z, s.angle, false, Math.min(1, s.life)));

    const drawList = [];
    crates.forEach((c) => drawList.push({ y: c.y, fn: () => {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(c.x, c.y + 4, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#92400e'; ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2;
      ctx.fillRect(c.x - 13, c.y - 22, 26, 24); ctx.strokeRect(c.x - 13, c.y - 22, 26, 24);
      ctx.beginPath(); ctx.moveTo(c.x - 13, c.y - 22); ctx.lineTo(c.x + 13, c.y + 2); ctx.stroke();
      ctx.restore();
    }}));
    enemies.forEach((e) => drawList.push({ y: e.y, fn: () => drawEnemy(e) }));
    drawList.push({ y: player.y, fn: drawPlayer });
    drawList.sort((a, b) => a.y - b.y);
    drawList.forEach((item) => item.fn());

    spears.forEach((s) => drawSpear(s.x, s.y, s.z, s.angle, s.isSpecial, 1));

    particles.forEach((pt) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.z - pt.size / 2, pt.size, pt.size);
      ctx.restore();
    });

    floatingTexts.forEach((ft) => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life * 1.5);
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText(ft.text, ft.x + 1, ft.y - ft.z + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y - ft.z);
      ctx.restore();
    });

    if (bannerTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, bannerTimer);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(W / 2 - 170, 36, 340, 44);
      ctx.strokeStyle = currentWorld.accent;
      ctx.strokeRect(W / 2 - 170, 36, 340, 44);
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'center';
      ctx.fillText(bannerText, W / 2, 65);
      ctx.restore();
    }

    if (warpFlash > 0) {
      ctx.save();
      ctx.globalAlpha = warpFlash * 0.75;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    if (state === 'playing' && mouse.active) {
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 9, 0, Math.PI * 2);
      ctx.moveTo(mouse.x - 13, mouse.y); ctx.lineTo(mouse.x - 5, mouse.y);
      ctx.moveTo(mouse.x + 5, mouse.y); ctx.lineTo(mouse.x + 13, mouse.y);
      ctx.moveTo(mouse.x, mouse.y - 13); ctx.lineTo(mouse.x, mouse.y - 5);
      ctx.moveTo(mouse.x, mouse.y + 5); ctx.lineTo(mouse.x, mouse.y + 13);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render(now);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
