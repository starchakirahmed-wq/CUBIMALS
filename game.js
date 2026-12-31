(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // HUD elements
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

  // Logical game dimensions matching the level map (1024x576)
  const W = 1024;
  const H = 576;

  // Load images
  const assets = {
    map: new Image(),
    girl: new Image(),
    loaded: 0
  };
  assets.map.onload = () => { assets.loaded++; };
  assets.girl.onload = () => { assets.loaded++; };
  assets.map.src = (window.GAME_ASSETS && window.GAME_ASSETS.map) || 'assets/level1-map.jpg';
  assets.girl.src = (window.GAME_ASSETS && window.GAME_ASSETS.girl) || 'assets/archer-girl.png';

  // Web Audio Synthesizer (zero external files)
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
  function playTone(freq, endFreq, dur, type = 'triangle', vol = 0.12) {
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
    win: () => {
      playTone(440, 554, 0.15, 'triangle', 0.14);
      setTimeout(() => playTone(554, 659, 0.15, 'triangle', 0.14), 120);
      setTimeout(() => playTone(659, 880, 0.28, 'triangle', 0.16), 240);
    }
  };

  muteBtn.addEventListener('click', () => {
    muted = !muted;
    muteBtn.textContent = muted ? '🔇' : '🔊';
  });

  // Walkable polygons aligned to the castle courtyard artwork
  const WALKABLE_POLYS = [
    // Main Courtyard
    [
      { x: 118, y: 345 },
      { x: 395, y: 175 },
      { x: 650, y: 285 },
      { x: 540, y: 400 },
      { x: 265, y: 495 },
      { x: 145, y: 425 }
    ],
    // Upper Terrace & Stairs
    [
      { x: 455, y: 188 },
      { x: 765, y: 115 },
      { x: 930, y: 185 },
      { x: 880, y: 270 },
      { x: 615, y: 278 },
      { x: 525, y: 228 }
    ],
    // Lower-Right Path & Stairs
    [
      { x: 530, y: 395 },
      { x: 655, y: 310 },
      { x: 888, y: 385 },
      { x: 815, y: 475 },
      { x: 595, y: 495 },
      { x: 480, y: 445 }
    ],
    // Lower-Left Gate Arch
    [
      { x: 135, y: 455 },
      { x: 260, y: 455 },
      { x: 230, y: 548 },
      { x: 110, y: 525 }
    ]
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
    if (x < 24 || x > W - 24 || y < 24 || y > H - 24) return false;
    for (let i = 0; i < WALKABLE_POLYS.length; i++) {
      if (pointInPoly(x, y, WALKABLE_POLYS[i])) return true;
    }
    return false;
  }

  // Low jumpable ruins/barricades (can jump over when z > h)
  const JUMP_OBSTACLES = [
    { x: 405, y: 265, rx: 42, ry: 18, h: 18 },
    { x: 465, y: 440, rx: 32, ry: 15, h: 16 },
    { x: 725, y: 255, rx: 46, ry: 18, h: 18 }
  ];

  // Portals on the map
  const PORTALS = [
    { x: 342, y: 202, color: '#38bdf8', name: 'بوابة الجليد' },
    { x: 798, y: 138, color: '#c084fc', name: 'بوابة الظلام' },
    { x: 888, y: 190, color: '#fb923c', name: 'بوابة النار' },
    { x: 884, y: 392, color: '#f97316', name: 'البوابة السفلية' }
  ];

  // Game state
  let state = 'menu'; // 'menu' | 'playing' | 'won' | 'lost'
  let score = 0;
  let wave = 1;
  const MAX_WAVES = 3;
  let waveTimer = 0;
  let spawnQueue = [];
  let spawnCooldown = 0;
  let bannerText = '';
  let bannerTimer = 0;
  let screenShake = 0;

  // Player state
  const player = {
    x: 375,
    y: 350,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 225,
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
  let floatingTexts = [];

  // Input state
  const keys = {};
  const mouse = { x: 520, y: 350, down: false, rightDown: false, active: false };
  const touchMove = { dx: 0, dy: 0 };

  function resetCrates() {
    crates = [
      { x: 245, y: 335, hp: 3, maxHp: 3, r: 16 },
      { x: 560, y: 215, hp: 3, maxHp: 3, r: 16 },
      { x: 675, y: 425, hp: 3, maxHp: 3, r: 16 },
      { x: 830, y: 215, hp: 3, maxHp: 3, r: 16 }
    ];
  }

  function startWave(w) {
    wave = w;
    waveText.textContent = `${wave} / ${MAX_WAVES}`;
    bannerText = `الموجة ${wave}`;
    bannerTimer = 2.2;
    spawnQueue = [];
    if (w === 1) {
      for (let i = 0; i < 6; i++) spawnQueue.push('slime');
      for (let i = 0; i < 3; i++) spawnQueue.push('goblin');
    } else if (w === 2) {
      for (let i = 0; i < 5; i++) spawnQueue.push('goblin');
      for (let i = 0; i < 5; i++) spawnQueue.push('bat');
      for (let i = 0; i < 3; i++) spawnQueue.push('orc');
    } else {
      for (let i = 0; i < 4; i++) spawnQueue.push('bat');
      for (let i = 0; i < 5; i++) spawnQueue.push('orc');
      spawnQueue.push('boss');
    }
    spawnCooldown = 0.6;
  }

  function resetGame() {
    score = 0;
    player.x = 375;
    player.y = 350;
    player.z = 0;
    player.vx = 0;
    player.vy = 0;
    player.vz = 0;
    player.hp = 100;
    player.invuln = 0;
    player.shootCooldown = 0;
    player.specialCooldown = 0;
    player.recoil = 0;
    spears = [];
    stuckSpears = [];
    enemies = [];
    pickups = [];
    particles = [];
    floatingTexts = [];
    resetCrates();
    updateHUD();
    startWave(1);
    state = 'playing';
    overlay.classList.remove('visible');
  }

  function updateHUD() {
    const pct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
    hpBarFill.style.width = `${pct}%`;
    hpText.textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;
    scoreText.textContent = score;
    waveText.textContent = `${wave} / ${MAX_WAVES}`;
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
        size: 2 + Math.random() * 3
      });
    }
  }

  function addFloatingText(x, y, z, text, color = '#fbbf24') {
    floatingTexts.push({ x, y, z, text, color, life: 0.8 });
  }

  function spawnEnemy(type) {
    const portal = PORTALS[Math.floor(Math.random() * PORTALS.length)];
    const defs = {
      slime: { hp: 30, speed: 68, r: 15, dmg: 10, color: '#38bdf8', pts: 20, flyZ: 0 },
      goblin: { hp: 45, speed: 95, r: 15, dmg: 14, color: '#4ade80', pts: 35, flyZ: 0 },
      bat: { hp: 35, speed: 118, r: 14, dmg: 12, color: '#c084fc', pts: 40, flyZ: 28 },
      orc: { hp: 90, speed: 62, r: 20, dmg: 20, color: '#fb923c', pts: 65, flyZ: 0 },
      boss: { hp: 320, speed: 58, r: 30, dmg: 28, color: '#ef4444', pts: 250, flyZ: 0 }
    };
    const d = defs[type];
    enemies.push({
      type,
      x: portal.x + (Math.random() - 0.5) * 20,
      y: portal.y + 18 + (Math.random() - 0.5) * 14,
      z: d.flyZ,
      hp: d.hp,
      maxHp: d.hp,
      speed: d.speed,
      r: d.r,
      dmg: d.dmg,
      color: d.color,
      pts: d.pts,
      flyZ: d.flyZ,
      hitFlash: 0,
      bob: Math.random() * Math.PI * 2
    });
    spawnParticles(portal.x, portal.y + 10, 12, portal.color, 12, 95);
  }

  function fireSpear(angle, isSpecial = false) {
    const speed = isSpecial ? 680 : 620;
    const muzzleDist = 26;
    const sx = player.x + Math.cos(angle) * muzzleDist;
    const sy = player.y + Math.sin(angle) * muzzleDist * 0.72;
    const sz = player.z + 24;
    spears.push({
      x: sx,
      y: sy,
      z: sz,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * 0.82,
      vz: 18,
      angle,
      dmg: isSpecial ? 26 : 22,
      life: 1.4,
      isSpecial
    });
  }

  function tryShoot(triple = false) {
    if (state !== 'playing') return;
    if (triple) {
      if (player.specialCooldown > 0) return;
      player.specialCooldown = 2.2;
      fireSpear(player.aimAngle - 0.18, true);
      fireSpear(player.aimAngle, true);
      fireSpear(player.aimAngle + 0.18, true);
      player.recoil = 1;
      sfx.spear();
      return;
    }
    if (player.shootCooldown > 0) return;
    player.shootCooldown = 0.22;
    fireSpear(player.aimAngle, false);
    player.recoil = 0.85;
    sfx.spear();
  }

  function tryJump() {
    if (state !== 'playing') return;
    if (player.z <= 0.5) {
      player.vz = 430;
      sfx.jump();
      spawnParticles(player.x, player.y, 0, '#d6d3d1', 6, 70);
    }
  }

  // Keyboard listeners
  window.addEventListener('keydown', (e) => {
    const code = e.code;
    keys[code] = true;
    if (code === 'Space') {
      e.preventDefault();
      ensureAudio();
      tryJump();
    }
    if (code === 'KeyF' || code === 'KeyJ') {
      ensureAudio();
      tryShoot(false);
    }
    if (code === 'KeyE') {
      ensureAudio();
      tryShoot(true);
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // Mouse listeners
  function updateMousePos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((clientX - rect.left) / rect.width) * W;
    mouse.y = ((clientY - rect.top) / rect.height) * H;
    mouse.active = true;
  }

  canvas.addEventListener('mousemove', (e) => {
    updateMousePos(e.clientX, e.clientY);
  });

  canvas.addEventListener('mousedown', (e) => {
    ensureAudio();
    updateMousePos(e.clientX, e.clientY);
    if (e.button === 0) {
      mouse.down = true;
      tryShoot(false);
    } else if (e.button === 2) {
      tryShoot(true);
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Touch controls & HUD toggle
  const touchControlsEl = document.getElementById('touch-controls');
  const touchToggleBtn = document.getElementById('touch-toggle-btn');
  const joystickZone = document.getElementById('joystick-zone');
  const joystickKnob = document.getElementById('joystick-knob');
  const touchJumpBtn = document.getElementById('touch-jump');
  const touchShootBtn = document.getElementById('touch-shoot');
  const touchTripleBtn = document.getElementById('touch-triple');

  let touchShootHeld = false;
  let joyTouchId = null;
  let joyOrigin = { x: 0, y: 0 };

  // Auto-show on touch-capable devices
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
    touchControlsEl.classList.add('visible');
  }

  touchToggleBtn.addEventListener('click', () => {
    touchControlsEl.classList.toggle('visible');
  });

  function findTouchById(touchList, id) {
    for (let i = 0; i < touchList.length; i++) {
      if (touchList[i].identifier === id) return touchList[i];
    }
    return null;
  }

  joystickZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    ensureAudio();
    if (joyTouchId !== null) return;
    const t = e.changedTouches[0];
    joyTouchId = t.identifier;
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

  function resetJoy(e) {
    if (e && joyTouchId !== null && !findTouchById(e.changedTouches, joyTouchId)) return;
    joyTouchId = null;
    touchMove.dx = 0;
    touchMove.dy = 0;
    joystickKnob.style.transform = 'translate(0px, 0px)';
  }
  joystickZone.addEventListener('touchend', resetJoy);
  joystickZone.addEventListener('touchcancel', resetJoy);

  function handleJoyMove(cx, cy) {
    const maxR = 34;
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

  // Touch on canvas directly aims 360 degrees (and taps shoot)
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
    e.preventDefault();
    ensureAudio();
    touchJumpBtn.classList.add('pressed');
    tryJump();
  }, { passive: false });
  touchJumpBtn.addEventListener('touchend', () => touchJumpBtn.classList.remove('pressed'));
  touchJumpBtn.addEventListener('touchcancel', () => touchJumpBtn.classList.remove('pressed'));

  // Mouse click fallback for desktop testing of mobile buttons
  touchJumpBtn.addEventListener('mousedown', (e) => { e.preventDefault(); ensureAudio(); tryJump(); });

  touchShootBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    ensureAudio();
    touchShootHeld = true;
    touchShootBtn.classList.add('pressed');
    tryShoot(false);
  }, { passive: false });
  function releaseShoot() {
    touchShootHeld = false;
    touchShootBtn.classList.remove('pressed');
  }
  touchShootBtn.addEventListener('touchend', releaseShoot);
  touchShootBtn.addEventListener('touchcancel', releaseShoot);
  touchShootBtn.addEventListener('mousedown', (e) => { e.preventDefault(); ensureAudio(); touchShootHeld = true; tryShoot(false); });
  window.addEventListener('mouseup', () => { touchShootHeld = false; });

  touchTripleBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    ensureAudio();
    touchTripleBtn.classList.add('pressed');
    tryShoot(true);
  }, { passive: false });
  touchTripleBtn.addEventListener('touchend', () => touchTripleBtn.classList.remove('pressed'));
  touchTripleBtn.addEventListener('touchcancel', () => touchTripleBtn.classList.remove('pressed'));
  touchTripleBtn.addEventListener('mousedown', (e) => { e.preventDefault(); ensureAudio(); tryShoot(true); });

  startBtn.addEventListener('click', () => {
    ensureAudio();
    resetGame();
  });
  restartBtn.addEventListener('click', () => {
    ensureAudio();
    resetGame();
  });

  function showOverlay(badge, title, desc, btnLabel, newState) {
    state = newState;
    overlayBadge.textContent = badge;
    overlayTitle.textContent = title;
    overlayDesc.textContent = desc;
    startBtn.textContent = btnLabel;
    overlay.classList.add('visible');
  }

  function collidesLowObstacle(x, y, z) {
    for (let i = 0; i < JUMP_OBSTACLES.length; i++) {
      const o = JUMP_OBSTACLES[i];
      if (z >= o.h) continue;
      const dx = (x - o.x) / o.rx;
      const dy = (y - o.y) / o.ry;
      if (dx * dx + dy * dy < 1) return true;
    }
    return false;
  }

  function update(dt) {
    if (state !== 'playing') return;

    if (bannerTimer > 0) bannerTimer -= dt;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 25);
    if (player.invuln > 0) player.invuln -= dt;
    if (player.shootCooldown > 0) player.shootCooldown -= dt;
    if (player.specialCooldown > 0) player.specialCooldown -= dt;
    if (player.recoil > 0) player.recoil = Math.max(0, player.recoil - dt * 5);

    // 1. Player Movement (all directions)
    let mx = touchMove.dx;
    let my = touchMove.dy;
    if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
    if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) my += 1;

    const mag = Math.hypot(mx, my);
    if (mag > 0.05) {
      mx /= Math.max(1, mag);
      my /= Math.max(1, mag);
      player.walkCycle += dt * 13;
      const nx = player.x + mx * player.speed * dt;
      const ny = player.y + my * player.speed * 0.78 * dt;

      if (isWalkable(nx, ny) && !collidesLowObstacle(nx, ny, player.z)) {
        player.x = nx;
        player.y = ny;
      } else {
        if (isWalkable(nx, player.y) && !collidesLowObstacle(nx, player.y, player.z)) {
          player.x = nx;
        }
        if (isWalkable(player.x, ny) && !collidesLowObstacle(player.x, ny, player.z)) {
          player.y = ny;
        }
      }
      // If mouse hasn't been used, aim along movement direction
      if (!mouse.active) {
        player.aimAngle = Math.atan2(my, mx);
      }
    } else {
      player.walkCycle = 0;
    }

    // 2. Player Jump Physics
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

    // 3. Aiming 360 degrees
    if (mouse.active) {
      const bodyY = player.y - player.z - 22;
      player.aimAngle = Math.atan2(mouse.y - bodyY, mouse.x - player.x);
    }
    player.facing = Math.cos(player.aimAngle) >= 0 ? 1 : -1;

    // Auto-fire while holding left mouse, F, J, or touch shoot button
    if (mouse.down || keys['KeyF'] || keys['KeyJ'] || touchShootHeld) {
      tryShoot(false);
    }
    touchTripleBtn.classList.toggle('cooldown', player.specialCooldown > 0);

    // 4. Wave Spawning
    if (spawnQueue.length > 0) {
      spawnCooldown -= dt;
      if (spawnCooldown <= 0) {
        spawnEnemy(spawnQueue.shift());
        spawnCooldown = wave === 3 ? 0.95 : 1.15;
      }
    } else if (enemies.length === 0) {
      if (wave < MAX_WAVES) {
        startWave(wave + 1);
      } else {
        sfx.win();
        showOverlay(
          'انتصار! 🏆',
          'تم تطهير ساحة القلعة!',
          `أحسنت! أنهيت المرحلة الأولى بنجاح وحققت ${score} نقطة.`,
          'العب مجدداً ↻',
          'won'
        );
        return;
      }
    }

    // 5. Update Spears
    for (let i = spears.length - 1; i >= 0; i--) {
      const s = spears[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      s.vz -= 65 * dt;
      s.life -= dt;

      // Trail particle
      if (Math.random() < 0.6) {
        particles.push({
          x: s.x, y: s.y, z: s.z,
          vx: 0, vy: 0, vz: 5,
          life: 0.16, maxLife: 0.16,
          color: s.isSpecial ? '#fbbf24' : '#7dd3fc',
          size: 2.5
        });
      }

      let removed = false;

      // Hit enemies
      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        const dist = Math.hypot(s.x - e.x, (s.y - e.y) * 1.25);
        const zDiff = Math.abs(s.z - (e.z + 18));
        if (dist < e.r + 10 && zDiff < 34) {
          e.hp -= s.dmg;
          e.hitFlash = 0.12;
          // Knockback
          e.x += Math.cos(s.angle) * 10;
          e.y += Math.sin(s.angle) * 7;
          sfx.hit();
          spawnParticles(s.x, s.y, s.z, e.color, 8, 120);
          addFloatingText(e.x, e.y, e.z + 32, `-${s.dmg}`, '#fef08a');

          if (e.hp <= 0) {
            score += e.pts;
            sfx.kill();
            spawnParticles(e.x, e.y, e.z + 14, e.color, 16, 150);
            addFloatingText(e.x, e.y, e.z + 40, `+${e.pts}`, '#4ade80');
            if (Math.random() < 0.25) {
              pickups.push({ x: e.x, y: e.y, kind: 'hp', bob: 0 });
            }
            enemies.splice(j, 1);
            updateHUD();
          }
          spears.splice(i, 1);
          removed = true;
          break;
        }
      }
      if (removed) continue;

      // Hit crates
      for (let c = crates.length - 1; c >= 0; c--) {
        const cr = crates[c];
        if (Math.hypot(s.x - cr.x, s.y - cr.y) < cr.r + 8 && s.z < 36) {
          cr.hp -= 1;
          sfx.hit();
          spawnParticles(cr.x, cr.y, 14, '#d97706', 7, 100);
          if (cr.hp <= 0) {
            score += 15;
            pickups.push({ x: cr.x, y: cr.y, kind: 'hp', bob: 0 });
            crates.splice(c, 1);
            updateHUD();
          }
          spears.splice(i, 1);
          removed = true;
          break;
        }
      }
      if (removed) continue;

      // Hit wall / out of bounds / ground
      if (s.life <= 0 || s.z <= 0 || !isWalkable(s.x, s.y)) {
        stuckSpears.push({ x: s.x, y: s.y, z: Math.max(2, s.z), angle: s.angle, life: 2.2 });
        if (stuckSpears.length > 24) stuckSpears.shift();
        spawnParticles(s.x, s.y, Math.max(2, s.z), '#e5e7eb', 4, 60);
        spears.splice(i, 1);
      }
    }

    for (let i = stuckSpears.length - 1; i >= 0; i--) {
      stuckSpears[i].life -= dt;
      if (stuckSpears[i].life <= 0) stuckSpears.splice(i, 1);
    }

    // 6. Update Enemies
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.hitFlash > 0) e.hitFlash -= dt;
      e.bob += dt * 7;

      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = e.x + (dx / dist) * e.speed * dt;
      const ny = e.y + (dy / dist) * e.speed * 0.8 * dt;
      if (e.flyZ > 0 || isWalkable(nx, ny)) {
        e.x = nx;
        e.y = ny;
      } else {
        if (isWalkable(nx, e.y)) e.x = nx;
        if (isWalkable(e.x, ny)) e.y = ny;
      }

      // Player collision
      if (player.invuln <= 0 && dist < e.r + 16 && Math.abs(player.z - e.flyZ) < 22) {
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
            `حققت ${score} نقطة في الموجة ${wave}. حاولي القفز فوق الهجمات وإطلاق الرماح باستمرار!`,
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
      if (Math.hypot(player.x - p.x, player.y - p.y) < 28 && player.z < 24) {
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
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z = Math.max(0, pt.z + pt.vz * dt);
      pt.vz -= 260 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.z += 28 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }
  }

  function drawSpear(x, y, z, angle, isSpecial, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, 10, 4, angle, 0, Math.PI * 2);
    ctx.fill();

    // Spear body in air
    ctx.translate(x, y - z);
    ctx.rotate(angle);

    // Shaft
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-16, -1.8, 26, 3.6);
    // Gold ring
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(6, -2.5, 3, 5);
    // Spearhead
    ctx.fillStyle = isSpecial ? '#fde047' : '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(9, -4.5);
    ctx.lineTo(9, 4.5);
    ctx.closePath();
    ctx.fill();
    // Fletching
    ctx.fillStyle = isSpecial ? '#f97316' : '#38bdf8';
    ctx.fillRect(-18, -3, 5, 6);

    ctx.restore();
  }

  function drawPlayer() {
    const px = player.x;
    const py = player.y;
    const pz = player.z;

    // Ground shadow (shrinks as she jumps higher)
    const shadowScale = Math.max(0.45, 1 - pz / 180);
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${0.42 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(px, py + 2, 22 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 360-degree aiming ring & direction arrow on the ground/around body
    ctx.save();
    ctx.translate(px, py - pz - 20);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 32, player.aimAngle - 0.55, player.aimAngle + 0.55);
    ctx.stroke();

    // Aim pointer arrow
    const ax = Math.cos(player.aimAngle) * 38;
    const ay = Math.sin(player.aimAngle) * 38;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(ax, ay, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Character Sprite (with flip + dynamic body tilt in all directions + walk bob)
    const bobOffset = player.z === 0 ? Math.abs(Math.sin(player.walkCycle)) * 4 : 0;
    const spriteH = 74;
    const spriteW = 74;

    ctx.save();
    if (player.invuln > 0 && Math.floor(player.invuln * 18) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    ctx.translate(px, py - pz - bobOffset - spriteH * 0.42);
    ctx.scale(player.facing, 1);

    // Subtle body pitch/tilt toward aim direction + recoil
    const localSin = Math.sin(player.aimAngle);
    const tilt = Math.max(-0.24, Math.min(0.24, localSin * 0.22));
    const walkTilt = player.z === 0 ? Math.sin(player.walkCycle) * 0.05 : -0.06;
    ctx.rotate(tilt + walkTilt - player.recoil * 0.14);

    if (assets.girl.complete && assets.girl.naturalWidth > 0) {
      ctx.drawImage(assets.girl, -spriteW / 2, -spriteH / 2, spriteW, spriteH);
    } else {
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-16, -28, 32, 56);
    }
    ctx.restore();
  }

  function drawEnemy(e) {
    const bobY = Math.sin(e.bob) * (e.flyZ > 0 ? 5 : 2.5);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + 3, e.r * 0.9, e.r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(e.x, e.y - e.z - bobY - e.r * 0.7);
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;

    if (e.type === 'bat') {
      // Bat wings
      const wing = Math.sin(e.bob * 2.2) * 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-18, -6 + wing);
      ctx.lineTo(-10, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(10, 6);
      ctx.lineTo(18, -6 + wing);
      ctx.closePath();
      ctx.fill();
    } else {
      // Rounded pixel-monster body
      ctx.beginPath();
      ctx.arc(0, 0, e.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Angry eyes
    ctx.fillStyle = '#111827';
    ctx.fillRect(-6, -4, 4, 4);
    ctx.fillRect(2, -4, 4, 4);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-5, -3, 2, 2);
    ctx.fillRect(3, -3, 2, 2);

    // HP bar above enemy
    if (e.hp < e.maxHp) {
      const bw = e.r * 2;
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(-bw / 2, -e.r - 10, bw, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-bw / 2, -e.r - 10, bw * (e.hp / e.maxHp), 5);
    }
    ctx.restore();
  }

  function render(time) {
    ctx.save();
    if (screenShake > 0) {
      ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
    }

    // 1. Background Level Map
    if (assets.map.complete && assets.map.naturalWidth > 0) {
      ctx.drawImage(assets.map, 0, 0, W, H);
    } else {
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Subtle animated portal auras
    PORTALS.forEach((p, idx) => {
      const pulse = 0.25 + 0.12 * Math.sin(time * 0.004 + idx);
      ctx.save();
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = pulse;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 16, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // 3. Pickups
    pickups.forEach((p) => {
      const by = Math.sin(p.bob) * 4;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 4, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(p.x, p.y - 10 + by);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.5, -5, 3, 10);
      ctx.fillRect(-5, -1.5, 10, 3);
      ctx.restore();
    });

    // 4. Stuck spears
    stuckSpears.forEach((s) => {
      drawSpear(s.x, s.y, s.z, s.angle, false, Math.min(1, s.life));
    });

    // 5. Depth-sorted entities (crates, enemies, player)
    const drawList = [];
    crates.forEach((c) => drawList.push({ y: c.y, fn: () => {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + 4, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.fillRect(c.x - 13, c.y - 22, 26, 24);
      ctx.strokeRect(c.x - 13, c.y - 22, 26, 24);
      ctx.beginPath();
      ctx.moveTo(c.x - 13, c.y - 22);
      ctx.lineTo(c.x + 13, c.y + 2);
      ctx.stroke();
      ctx.restore();
    }}));
    enemies.forEach((e) => drawList.push({ y: e.y, fn: () => drawEnemy(e) }));
    drawList.push({ y: player.y, fn: drawPlayer });

    drawList.sort((a, b) => a.y - b.y);
    drawList.forEach((item) => item.fn());

    // 6. Active flying spears
    spears.forEach((s) => drawSpear(s.x, s.y, s.z, s.angle, s.isSpecial, 1));

    // 7. Particles
    particles.forEach((pt) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.z - pt.size / 2, pt.size, pt.size);
      ctx.restore();
    });

    // 8. Floating texts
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

    // 9. Wave banner
    if (bannerTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, bannerTimer);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.fillRect(W / 2 - 120, 40, 240, 44);
      ctx.strokeStyle = '#fbbf24';
      ctx.strokeRect(W / 2 - 120, 40, 240, 44);
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillStyle = '#fbbf24';
      ctx.textAlign = 'center';
      ctx.fillText(bannerText, W / 2, 69);
      ctx.restore();
    }

    // 10. Crosshair at mouse
    if (state === 'playing' && mouse.active) {
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 9, 0, Math.PI * 2);
      ctx.moveTo(mouse.x - 13, mouse.y);
      ctx.lineTo(mouse.x - 5, mouse.y);
      ctx.moveTo(mouse.x + 5, mouse.y);
      ctx.lineTo(mouse.x + 13, mouse.y);
      ctx.moveTo(mouse.x, mouse.y - 13);
      ctx.lineTo(mouse.x, mouse.y - 5);
      ctx.moveTo(mouse.x, mouse.y + 5);
      ctx.lineTo(mouse.x, mouse.y + 13);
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
