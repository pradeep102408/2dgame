(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Canvas & Core Constants (1280x720 fixed internal resolution)
  // ---------------------------------------------------------------------------
  const CANVAS_WIDTH = 1280;
  const CANVAS_HEIGHT = 720;
  const SLAG_SURFACE_Y = 556;
  const GRATE_X = 278;
  const CHUTE_X = 1205;
  const NOZZLE_PIVOT_X = 236;
  const NOZZLE_PIVOT_Y = 472;

  const STATE = {
    TITLE: "TITLE",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    GAMEOVER: "GAMEOVER",
  };

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // Offscreen static backdrop so heavy foundry architecture draws in one blit
  const backdropCanvas = document.createElement("canvas");
  backdropCanvas.width = CANVAS_WIDTH;
  backdropCanvas.height = CANVAS_HEIGHT;
  const bctx = backdropCanvas.getContext("2d");

  // ---------------------------------------------------------------------------
  // Procedural Foundry Audio (Web Audio API - zero external assets)
  // ---------------------------------------------------------------------------
  class FoundryAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.muted = false;
      this.volume = 0.85;
      this.noiseBuffer = null;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume;
        this.masterGain.connect(this.ctx.destination);
        this.noiseBuffer = this._createNoiseBuffer();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    setVolume(vol) {
      this.volume = clamp(vol, 0, 1);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      }
    }

    _outputNode() {
      return this.masterGain || this.ctx.destination;
    }

    playUiClick() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(gain);
      gain.connect(this._outputNode());
      osc.start(now);
      osc.stop(now + 0.07);
    }

    _createNoiseBuffer() {
      const length = this.ctx.sampleRate * 1.0;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    playBellowsBlast(superGust = false) {
      if (this.muted || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(superGust ? 680 : 480, now);
      filter.frequency.exponentialRampToValueAtTime(160, now + 0.28);
      filter.Q.value = superGust ? 1.4 : 1.8;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(superGust ? 0.24 : 0.16, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this._outputNode());
      src.start(now);
      src.stop(now + 0.32);

      // Low mechanical thump of leather bellows closing
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(superGust ? 115 : 92, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      oscGain.gain.setValueAtTime(0.14, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(oscGain);
      oscGain.connect(this._outputNode());
      osc.start(now);
      osc.stop(now + 0.16);
    }

    playSteamVent() {
      if (this.muted || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(1500, now);
      filter.frequency.exponentialRampToValueAtTime(750, now + 0.38);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this._outputNode());
      src.start(now);
      src.stop(now + 0.44);
    }

    playSlagShatter() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.14);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this._outputNode());
      osc.start(now);
      osc.stop(now + 0.16);
    }

    playOreRefine() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.045);
        gain.gain.setValueAtTime(0.001, now + idx * 0.045);
        gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.045 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.24);
        osc.connect(gain);
        gain.connect(this._outputNode());
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.26);
      });
    }

    playDamage() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.24);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this._outputNode());
      osc.start(now);
      osc.stop(now + 0.28);
    }
  }

  const audio = new FoundryAudio();

  // ---------------------------------------------------------------------------
  // Foundry Levels & Persistent Settings
  // ---------------------------------------------------------------------------
  const LEVELS = [
    {
      id: "shift-1",
      code: "SHIFT 01",
      name: "Crucible Ignition",
      difficulty: "STANDARD",
      startShift: 1,
      speedMul: 1.0,
      heatDecay: 3.4,
      desc: "Balanced molten pour rate. Ideal for warming up the foundry bellows.",
    },
    {
      id: "shift-2",
      code: "SHIFT 02",
      name: "Iron Clinker Surge",
      difficulty: "MEDIUM",
      startShift: 2,
      speedMul: 1.15,
      heatDecay: 4.0,
      desc: "Armored 2-hit clinkers enter early with faster slag river flow.",
    },
    {
      id: "shift-3",
      code: "SHIFT 03",
      name: "Sulfur Fume Pit",
      difficulty: "HARD",
      startShift: 3,
      speedMul: 1.28,
      heatDecay: 4.5,
      desc: "Brisk furnace cooling and heavier slag waves. Watch for gas pockets.",
    },
    {
      id: "shift-4",
      code: "SHIFT 05",
      name: "Hellfire Meltdown",
      difficulty: "EXTREME",
      startShift: 5,
      speedMul: 1.44,
      heatDecay: 5.1,
      desc: "Relentless high-speed slag torrent for master smelter operators.",
    },
  ];

  const settings = {
    sfxEnabled: true,
    volume: 85,
    screenShake: true,
    lavaIntensity: "intense",
  };

  try {
    const rawSettings = localStorage.getItem("moltenSlagSettings");
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      if (typeof parsed.sfxEnabled === "boolean") settings.sfxEnabled = parsed.sfxEnabled;
      if (Number.isFinite(parsed.volume)) settings.volume = Math.max(0, Math.min(100, parsed.volume));
      if (typeof parsed.screenShake === "boolean") settings.screenShake = parsed.screenShake;
      if (parsed.lavaIntensity === "normal" || parsed.lavaIntensity === "intense") {
        settings.lavaIntensity = parsed.lavaIntensity;
      }
    }
  } catch {
    // Ignore storage restrictions
  }

  audio.muted = !settings.sfxEnabled;
  audio.setVolume(settings.volume / 100);

  // ---------------------------------------------------------------------------
  // Game & Atmosphere State
  // ---------------------------------------------------------------------------
  const game = {
    state: STATE.TITLE,
    selectedLevelId: LEVELS[0].id,
    activeLevel: LEVELS[0],
    menuPanel: "home",
    time: 0,
    fps: 60,
    frameCount: 0,
    score: 0,
    highScore: 0,
    combo: 0,
    maxCombo: 0,
    shift: 1,
    slagCleared: 0,
    ingotsRefined: 0,

    // Furnace & Bellows vitals
    heat: 56, // 0..100, optimal forge zone: 40..80
    pressure: 100, // 0..100, spent per blast
    integrity: 100, // 0..100
    overheatTimer: 0,

    // Bellows animation & aim
    aimAngle: -0.14,
    targetAimAngle: -0.14,
    bellowsCompression: 0, // 0 = expanded, 1 = compressed
    bellowsPulse: 0,
    blastCooldown: 0,
    ventCooldown: 0,
    ventVisualTimer: 0,
    shakeTimer: 0,
    shakeIntensity: 0,

    // Spawners & entities
    spawnTimer: 1.0,
    entities: [],
    gusts: [],
    particles: [],
    ambientEmbers: [],
    lavaBubbles: [],
    floatingTexts: [],

    // UI hitboxes (canvas coordinates)
    buttons: {
      start: { x: 470, y: 468, w: 340, h: 64 },
      retry: { x: 470, y: 468, w: 340, h: 56 },
      gameOverMenu: { x: 470, y: 534, w: 340, h: 40 },
      pauseMenu: { x: 515, y: 402, w: 250, h: 42 },
      mute: { x: 1184, y: 20, w: 74, h: 32 },
    },
  };

  try {
    const saved = Number(localStorage.getItem("moltenSlagHighScore"));
    if (Number.isFinite(saved) && saved > 0) game.highScore = saved;
  } catch {
    // Ignore storage restrictions
  }

  const input = {
    keys: new Set(),
    mouseX: 760,
    mouseY: 430,
    mouseActive: false,
    hoverStart: false,
    hoverSecondary: false,
    hoverMute: false,
  };

  // ---------------------------------------------------------------------------
  // Utility Helpers
  // ---------------------------------------------------------------------------
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function pointInRect(px, py, rect) {
    return (
      px >= rect.x &&
      px <= rect.x + rect.w &&
      py >= rect.y &&
      py <= rect.y + rect.h
    );
  }

  function drawRoundedRect(context, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + w, y, x + w, y + h, radius);
    context.arcTo(x + w, y + h, x, y + h, radius);
    context.arcTo(x, y + h, x, y, radius);
    context.arcTo(x, y, x + w, y, radius);
    context.closePath();
  }

  // ---------------------------------------------------------------------------
  // Pre-render Static Dark Industrial Foundry Backdrop
  // ---------------------------------------------------------------------------
  function buildFoundryBackdrop() {
    // Deep smoky cavern gradient
    const skyGrad = bctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    skyGrad.addColorStop(0, "#0a090b");
    skyGrad.addColorStop(0.45, "#151113");
    skyGrad.addColorStop(0.82, "#231510");
    skyGrad.addColorStop(1, "#120c0a");
    bctx.fillStyle = skyGrad;
    bctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Distant soot-stained furnace masonry wall
    bctx.fillStyle = "#161214";
    bctx.fillRect(0, 96, CANVAS_WIDTH, 470);

    const brickW = 64;
    const brickH = 26;
    for (let row = 0; row < 18; row++) {
      const y = 96 + row * brickH;
      const offset = (row % 2) * (brickW / 2);
      for (let col = -1; col < 22; col++) {
        const x = col * brickW + offset;
        const shade = 16 + ((row * 7 + col * 13) % 9);
        bctx.fillStyle = `rgb(${shade + 6}, ${shade + 1}, ${shade})`;
        bctx.fillRect(x + 2, y + 2, brickW - 4, brickH - 4);
      }
    }

    // Back-wall Blast Furnace Dome & Flue (center-right)
    bctx.save();
    const archGrad = bctx.createLinearGradient(740, 120, 740, 560);
    archGrad.addColorStop(0, "#1d1819");
    archGrad.addColorStop(1, "#2a1b16");
    bctx.fillStyle = archGrad;
    bctx.beginPath();
    bctx.moveTo(580, 560);
    bctx.lineTo(580, 290);
    bctx.arc(820, 290, 240, Math.PI, 0, false);
    bctx.lineTo(1060, 560);
    bctx.closePath();
    bctx.fill();
    bctx.lineWidth = 10;
    bctx.strokeStyle = "#312927";
    bctx.stroke();

    // Inner recessed furnace firebox cavity
    const fireCavGrad = bctx.createRadialGradient(820, 440, 20, 820, 440, 220);
    fireCavGrad.addColorStop(0, "#4c1b0c");
    fireCavGrad.addColorStop(0.6, "#24110e");
    fireCavGrad.addColorStop(1, "#120c0c");
    bctx.fillStyle = fireCavGrad;
    bctx.beginPath();
    bctx.moveTo(645, 560);
    bctx.lineTo(645, 325);
    bctx.arc(820, 325, 175, Math.PI, 0, false);
    bctx.lineTo(995, 560);
    bctx.closePath();
    bctx.fill();

    // Heavy iron exhaust stack above the furnace
    bctx.fillStyle = "#1c1819";
    bctx.fillRect(755, 0, 130, 130);
    bctx.fillStyle = "#2b2423";
    bctx.fillRect(745, 108, 150, 18);
    bctx.restore();

    // Upper Foundry Catwalk & Railings
    bctx.fillStyle = "#121012";
    bctx.fillRect(0, 162, CANVAS_WIDTH, 14);
    bctx.strokeStyle = "#2b2524";
    bctx.lineWidth = 3;
    bctx.beginPath();
    bctx.moveTo(0, 126);
    bctx.lineTo(CANVAS_WIDTH, 126);
    bctx.moveTo(0, 144);
    bctx.lineTo(CANVAS_WIDTH, 144);
    for (let x = 24; x < CANVAS_WIDTH; x += 64) {
      bctx.moveTo(x, 126);
      bctx.lineTo(x, 162);
    }
    bctx.stroke();

    // Heavy Overhead Steel Gantry I-Beam
    const beamGrad = bctx.createLinearGradient(0, 0, 0, 74);
    beamGrad.addColorStop(0, "#242022");
    beamGrad.addColorStop(0.5, "#171416");
    beamGrad.addColorStop(1, "#2f2826");
    bctx.fillStyle = beamGrad;
    bctx.fillRect(0, 0, CANVAS_WIDTH, 68);
    bctx.fillStyle = "#0e0c0d";
    bctx.fillRect(0, 16, CANVAS_WIDTH, 34);

    // Rivets along top gantry
    bctx.fillStyle = "#3c3330";
    for (let x = 24; x < CANVAS_WIDTH; x += 48) {
      bctx.beginPath();
      bctx.arc(x, 8, 3, 0, Math.PI * 2);
      bctx.arc(x, 59, 3, 0, Math.PI * 2);
      bctx.fill();
    }

    // Vertical Riveted Structural Steel Columns
    const columns = [38, 355, 1140];
    columns.forEach((cx) => {
      const colGrad = bctx.createLinearGradient(cx, 0, cx + 44, 0);
      colGrad.addColorStop(0, "#1c1819");
      colGrad.addColorStop(0.5, "#2c2524");
      colGrad.addColorStop(1, "#141112");
      bctx.fillStyle = colGrad;
      bctx.fillRect(cx, 68, 44, 512);

      bctx.fillStyle = "#3a312e";
      for (let ry = 88; ry < 565; ry += 42) {
        bctx.beginPath();
        bctx.arc(cx + 8, ry, 2.5, 0, Math.PI * 2);
        bctx.arc(cx + 36, ry, 2.5, 0, Math.PI * 2);
        bctx.fill();
      }
    });

    // Diagonal Corner Gussets
    bctx.fillStyle = "#211c1c";
    bctx.beginPath();
    bctx.moveTo(82, 68);
    bctx.lineTo(154, 68);
    bctx.lineTo(82, 140);
    bctx.closePath();
    bctx.fill();

    bctx.beginPath();
    bctx.moveTo(1140, 68);
    bctx.lineTo(1068, 68);
    bctx.lineTo(1140, 140);
    bctx.closePath();
    bctx.fill();

    // Right-side Smelter Pour Chute
    bctx.fillStyle = "#282120";
    bctx.beginPath();
    bctx.moveTo(1145, 290);
    bctx.lineTo(1280, 250);
    bctx.lineTo(1280, 415);
    bctx.lineTo(1175, 430);
    bctx.closePath();
    bctx.fill();
    bctx.strokeStyle = "#413632";
    bctx.lineWidth = 4;
    bctx.stroke();

    // Glowing inner throat of the pour chute
    const chuteGlow = bctx.createLinearGradient(1170, 320, 1280, 360);
    chuteGlow.addColorStop(0, "#ff7b1c");
    chuteGlow.addColorStop(1, "#7c1905");
    bctx.fillStyle = chuteGlow;
    bctx.beginPath();
    bctx.moveTo(1182, 340);
    bctx.lineTo(1280, 315);
    bctx.lineTo(1280, 388);
    bctx.lineTo(1190, 405);
    bctx.closePath();
    bctx.fill();

    // Left Bellows Stone Pedestal & Hearth Grate Barrier
    bctx.fillStyle = "#221d1c";
    bctx.fillRect(0, 528, 305, 192);
    bctx.fillStyle = "#332a28";
    bctx.fillRect(0, 520, 310, 14);

    // Hearth Iron Grate (protects the left side; slag crusts jam against this)
    bctx.fillStyle = "#39302e";
    bctx.fillRect(GRATE_X - 8, 368, 18, 188);
    bctx.fillStyle = "#52443e";
    for (let gy = 382; gy < 548; gy += 28) {
      bctx.fillRect(GRATE_X - 10, gy, 22, 6);
    }

    // Lower Foundry Floor Decking (beneath the molten slag channel)
    const floorGrad = bctx.createLinearGradient(0, 620, 0, CANVAS_HEIGHT);
    floorGrad.addColorStop(0, "#241d1b");
    floorGrad.addColorStop(0.25, "#191515");
    floorGrad.addColorStop(1, "#0d0b0b");
    bctx.fillStyle = floorGrad;
    bctx.fillRect(280, 622, CANVAS_WIDTH - 280, 98);

    // Heavy iron curb bordering the slag channel
    bctx.fillStyle = "#352c29";
    bctx.fillRect(280, 614, CANVAS_WIDTH - 280, 12);
    bctx.fillStyle = "#4d3e38";
    for (let rx = 310; rx < CANVAS_WIDTH; rx += 56) {
      bctx.fillRect(rx, 617, 14, 6);
    }
  }

  // ---------------------------------------------------------------------------
  // Ambient & Gameplay Particle Spawners
  // ---------------------------------------------------------------------------
  function seedAmbientEmbers() {
    game.ambientEmbers = [];
    for (let i = 0; i < 64; i++) {
      game.ambientEmbers.push({
        x: rand(280, CANVAS_WIDTH - 30),
        y: rand(120, SLAG_SURFACE_Y),
        vx: rand(-18, 18),
        vy: rand(-65, -22),
        size: rand(1.4, 3.8),
        life: rand(0, 1),
        speed: rand(0.25, 0.72),
      });
    }
  }

  function seedLavaBubbles() {
    game.lavaBubbles = [];
    for (let i = 0; i < 16; i++) {
      game.lavaBubbles.push({
        x: rand(310, CANVAS_WIDTH - 40),
        y: rand(SLAG_SURFACE_Y + 4, SLAG_SURFACE_Y + 44),
        r: rand(4, 14),
        phase: rand(0, 1),
        speed: rand(0.35, 0.9),
      });
    }
  }

  function spawnParticle(opts) {
    game.particles.push({
      x: opts.x,
      y: opts.y,
      vx: opts.vx || 0,
      vy: opts.vy || 0,
      size: opts.size || 3,
      life: 0,
      maxLife: opts.maxLife || 0.6,
      color: opts.color || "#ff9436",
      gravity: opts.gravity !== undefined ? opts.gravity : 240,
      drag: opts.drag !== undefined ? opts.drag : 0.98,
      type: opts.type || "spark",
    });
  }

  function spawnFloatingText(x, y, text, color = "#ffd166") {
    game.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0,
      maxLife: 0.95,
    });
  }

  function addShake(intensity, duration = 0.2) {
    if (!settings.screenShake) return;
    game.shakeIntensity = Math.max(game.shakeIntensity, intensity);
    game.shakeTimer = Math.max(game.shakeTimer, duration);
  }

  // ---------------------------------------------------------------------------
  // Session Lifecycle
  // ---------------------------------------------------------------------------
  function getLevelById(levelId) {
    return LEVELS.find((lvl) => lvl.id === levelId) || LEVELS[0];
  }

  function resetRun() {
    const level = getLevelById(game.selectedLevelId);
    game.activeLevel = level;
    game.score = 0;
    game.combo = 0;
    game.maxCombo = 0;
    game.shift = level.startShift;
    game.slagCleared = 0;
    game.ingotsRefined = 0;

    game.heat = 58;
    game.pressure = 100;
    game.integrity = 100;
    game.overheatTimer = 0;

    game.bellowsCompression = 0;
    game.bellowsPulse = 0;
    game.blastCooldown = 0;
    game.ventCooldown = 0;
    game.ventVisualTimer = 0;
    game.shakeTimer = 0;
    game.shakeIntensity = 0;

    game.spawnTimer = 0.85;
    game.entities = [];
    game.gusts = [];
    game.particles = [];
    game.floatingTexts = [];
  }

  function startGame(levelId) {
    if (levelId) {
      game.selectedLevelId = levelId;
    }
    audio.unlock();
    resetRun();
    game.state = STATE.PLAYING;
    syncMenuOverlay();
    spawnFloatingText(480, 310, `${game.activeLevel.code}: IGNITED!`, "#ffb347");
  }

  function returnToMainMenu() {
    resetRun();
    game.state = STATE.TITLE;
    setMenuPanel("home");
    syncMenuOverlay();
  }

  function endGame() {
    game.state = STATE.GAMEOVER;
    if (game.score > game.highScore) {
      game.highScore = game.score;
      try {
        localStorage.setItem("moltenSlagHighScore", String(game.highScore));
      } catch {
        // Ignore storage errors
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Player Actions: Bellows Air Blast & Steam Vent
  // ---------------------------------------------------------------------------
  function triggerBlast() {
    if (game.state !== STATE.PLAYING) return;
    if (game.blastCooldown > 0 || game.pressure < 14) {
      if (game.pressure < 14 && game.blastCooldown <= 0) {
        spawnFloatingText(220, 390, "LOW PRESSURE!", "#ff7043");
        game.blastCooldown = 0.2;
      }
      return;
    }

    audio.unlock();
    const superGust = game.pressure >= 72;
    game.pressure = clamp(game.pressure - (superGust ? 28 : 20), 0, 100);
    game.heat = clamp(game.heat + (superGust ? 9.5 : 6.5), 0, 100);
    game.bellowsCompression = 1;
    game.bellowsPulse = 1;
    game.blastCooldown = 0.22;

    const nozzleLen = 78;
    const tipX = NOZZLE_PIVOT_X + Math.cos(game.aimAngle) * nozzleLen;
    const tipY = NOZZLE_PIVOT_Y + Math.sin(game.aimAngle) * nozzleLen;
    const speed = superGust ? 980 : 820;

    game.gusts.push({
      x: tipX,
      y: tipY,
      vx: Math.cos(game.aimAngle) * speed,
      vy: Math.sin(game.aimAngle) * speed,
      angle: game.aimAngle,
      radius: superGust ? 48 : 36,
      power: superGust ? 2 : 1,
      superGust,
      life: 0,
      maxLife: 0.72,
      hitIds: new Set(),
    });

    // Nozzle blast embers & wind streaks
    const count = superGust ? 24 : 15;
    for (let i = 0; i < count; i++) {
      const spread = rand(-0.24, 0.24);
      const pSpeed = rand(340, superGust ? 880 : 690);
      spawnParticle({
        x: tipX,
        y: tipY,
        vx: Math.cos(game.aimAngle + spread) * pSpeed,
        vy: Math.sin(game.aimAngle + spread) * pSpeed,
        size: rand(2, superGust ? 5.5 : 4.2),
        maxLife: rand(0.24, 0.52),
        color: i % 3 === 0 ? "#fff2c6" : superGust ? "#ff7722" : "#ffaa3b",
        gravity: 90,
        drag: 0.96,
      });
    }

    if (superGust) addShake(5, 0.14);
    audio.playBellowsBlast(superGust);
  }

  function triggerSteamVent() {
    if (game.state !== STATE.PLAYING) return;
    if (game.ventCooldown > 0) return;

    audio.unlock();
    game.ventCooldown = 0.9;
    game.ventVisualTimer = 0.55;
    game.heat = clamp(game.heat - 22, 0, 100);
    game.pressure = clamp(game.pressure + 26, 0, 100);
    audio.playSteamVent();

    // Release rising steam plumes across the hearth
    for (let i = 0; i < 36; i++) {
      spawnParticle({
        x: rand(260, 1080),
        y: rand(420, 540),
        vx: rand(-65, 95),
        vy: rand(-290, -140),
        size: rand(10, 24),
        maxLife: rand(0.45, 0.85),
        color: "rgba(218, 228, 236, 0.65)",
        gravity: -40,
        drag: 0.96,
        type: "steam",
      });
    }

    // Neutralize any Volatile Gas Pockets currently on the field
    let purgedCount = 0;
    for (const ent of game.entities) {
      if (ent.kind === "gas" && !ent.dead) {
        ent.dead = true;
        purgedCount++;
        const pts = 180 * getHeatMultiplier();
        awardScore(pts);
        spawnFloatingText(ent.x, ent.y - 18, `PURGED +${pts}`, "#8be9fd");
        for (let i = 0; i < 14; i++) {
          spawnParticle({
            x: ent.x,
            y: ent.y,
            vx: rand(-140, 140),
            vy: rand(-180, 80),
            size: rand(3, 7),
            maxLife: 0.45,
            color: "#9ef0ff",
            gravity: -20,
          });
        }
      }
    }

    if (purgedCount === 0) {
      spawnFloatingText(240, 380, "STEAM VENTED", "#cfe8f3");
    }
  }

  // ---------------------------------------------------------------------------
  // Entity Spawning & Scoring
  // ---------------------------------------------------------------------------
  let nextEntityId = 1;

  function getHeatMultiplier() {
    return game.heat >= 40 && game.heat <= 80 ? 2 : 1;
  }

  function awardScore(points) {
    game.combo += 1;
    if (game.combo > game.maxCombo) game.maxCombo = game.combo;
    const comboBonus = Math.min(game.combo - 1, 10) * 15;
    game.score += points + comboBonus;
    game.shift = game.activeLevel.startShift + Math.floor(game.score / 1800);
  }

  function spawnFoundryEntity() {
    const roll = Math.random();
    const speedScale = (1 + (game.shift - 1) * 0.12) * game.activeLevel.speedMul;

    if (roll < 0.52) {
      // Cooling Slag Crust floating down the molten river
      game.entities.push({
        id: nextEntityId++,
        kind: "slag",
        x: CHUTE_X,
        y: rand(500, 542),
        vx: -rand(92, 136) * speedScale,
        vy: 0,
        baseY: rand(496, 540),
        bobPhase: rand(0, Math.PI * 2),
        radius: rand(26, 33),
        hp: 1,
        maxHp: 1,
        rot: rand(0, Math.PI * 2),
        rotSpeed: rand(-1.6, 1.6),
        dead: false,
      });
    } else if (roll < 0.74) {
      // Heavy Iron Clinker (airborne/tumbling, takes 2 hits or 1 super-gust)
      const hp = game.shift >= 2 ? 2 : 1;
      game.entities.push({
        id: nextEntityId++,
        kind: "clinker",
        x: CHUTE_X,
        y: rand(365, 455),
        vx: -rand(86, 122) * speedScale,
        vy: rand(-12, 12),
        baseY: rand(375, 455),
        bobPhase: rand(0, Math.PI * 2),
        radius: 36,
        hp,
        maxHp: hp,
        rot: rand(0, Math.PI * 2),
        rotSpeed: rand(-1.1, 1.1),
        dead: false,
      });
    } else if (roll < 0.9) {
      // Pure Ore Ingot (blast with bellows to refine & heal integrity!)
      game.entities.push({
        id: nextEntityId++,
        kind: "ore",
        x: CHUTE_X,
        y: rand(355, 495),
        vx: -rand(105, 145) * speedScale,
        vy: 0,
        baseY: rand(360, 490),
        bobPhase: rand(0, Math.PI * 2),
        radius: 24,
        hp: 1,
        maxHp: 1,
        rot: rand(0, Math.PI * 2),
        rotSpeed: rand(-2, 2),
        dead: false,
      });
    } else {
      // Volatile Gas Pocket (DO NOT fire-blast! Use Steam Vent Shift/Right-Click)
      game.entities.push({
        id: nextEntityId++,
        kind: "gas",
        x: rand(680, 1140),
        y: SLAG_SURFACE_Y - 10,
        vx: -rand(45, 75),
        vy: -rand(34, 52),
        baseY: SLAG_SURFACE_Y,
        bobPhase: rand(0, Math.PI * 2),
        radius: 28,
        hp: 1,
        maxHp: 1,
        rot: 0,
        rotSpeed: 0,
        dead: false,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Update Loop
  // ---------------------------------------------------------------------------
  function update(dt) {
    game.time += dt;
    game.frameCount++;

    // Always animate ambient embers (on Title, Playing, Game Over)
    const activeEmberCount = settings.lavaIntensity === "intense" ? game.ambientEmbers.length : 38;
    for (let i = 0; i < activeEmberCount; i++) {
      const ember = game.ambientEmbers[i];
      ember.x += ember.vx * dt + Math.sin(game.time * 2 + ember.y * 0.03) * 14 * dt;
      ember.y += ember.vy * dt;
      ember.life += ember.speed * dt;
      if (ember.y < 70 || ember.life >= 1) {
        ember.x = rand(285, CANVAS_WIDTH - 40);
        ember.y = rand(SLAG_SURFACE_Y - 8, SLAG_SURFACE_Y + 12);
        ember.life = 0;
        ember.vy = rand(-68, -24);
      }
    }

    // Animate molten lava bubbles along the slag channel
    const bubbleCount = settings.lavaIntensity === "intense" ? game.lavaBubbles.length : 8;
    for (let i = 0; i < bubbleCount; i++) {
      const b = game.lavaBubbles[i];
      b.phase += b.speed * dt;
      b.x -= 28 * dt;
      if (b.phase >= 1 || b.x < 300) {
        b.phase = 0;
        b.x = rand(320, CANVAS_WIDTH - 40);
        b.y = rand(SLAG_SURFACE_Y + 4, SLAG_SURFACE_Y + 46);
        b.r = rand(4, 15);
      }
    }

    // Update particles & floating text even after Game Over for smooth settle
    updateParticles(dt);
    updateFloatingTexts(dt);

    if (game.shakeTimer > 0) {
      game.shakeTimer = Math.max(0, game.shakeTimer - dt);
      if (game.shakeTimer === 0) game.shakeIntensity = 0;
    }

    if (game.state === STATE.TITLE) {
      // Gentle idle breathing of the bellows and warm furnace glow on the Main Menu
      game.heat = 64 + Math.sin(game.time * 1.4) * 12;
      game.bellowsCompression = 0.16 + Math.sin(game.time * 1.9) * 0.14;
      game.aimAngle = -0.14 + Math.sin(game.time * 0.9) * 0.05;
      return;
    }

    if (game.state !== STATE.PLAYING) return;

    // Aiming via Keyboard or Mouse
    let keyAimDelta = 0;
    if (input.keys.has("ArrowUp") || input.keys.has("KeyW")) keyAimDelta -= 1;
    if (input.keys.has("ArrowDown") || input.keys.has("KeyS")) keyAimDelta += 1;

    if (keyAimDelta !== 0) {
      input.mouseActive = false;
      game.targetAimAngle = clamp(
        game.targetAimAngle + keyAimDelta * 1.35 * dt,
        -0.58,
        0.34
      );
    } else if (input.mouseActive) {
      const dx = Math.max(60, input.mouseX - NOZZLE_PIVOT_X);
      const dy = input.mouseY - NOZZLE_PIVOT_Y;
      game.targetAimAngle = clamp(Math.atan2(dy, dx), -0.58, 0.34);
    }
    game.aimAngle = lerp(game.aimAngle, game.targetAimAngle, 1 - Math.exp(-16 * dt));

    // Cooldowns & Bellows recovery
    game.blastCooldown = Math.max(0, game.blastCooldown - dt);
    game.ventCooldown = Math.max(0, game.ventCooldown - dt);
    game.ventVisualTimer = Math.max(0, game.ventVisualTimer - dt);
    game.bellowsCompression = lerp(
      game.bellowsCompression,
      0,
      1 - Math.exp(-9 * dt)
    );
    game.bellowsPulse = Math.max(0, game.bellowsPulse - dt * 3.5);

    // Boiler pressure & heat physics
    game.pressure = clamp(game.pressure + 34 * dt, 0, 100);
    const baseDecay = game.activeLevel ? game.activeLevel.heatDecay : 3.4;
    game.heat = clamp(game.heat - (baseDecay + (game.shift - 1) * 0.28) * dt, 0, 100);

    // Extreme heat or cold damages integrity
    if (game.heat >= 96) {
      game.overheatTimer += dt;
      if (game.overheatTimer >= 0.65) {
        game.overheatTimer = 0;
        applyIntegrityDamage(7, "OVERPRESSURE! VENT [SHIFT]");
      }
    } else if (game.heat <= 6) {
      game.overheatTimer += dt;
      if (game.overheatTimer >= 0.8) {
        game.overheatTimer = 0;
        applyIntegrityDamage(6, "SLAG FREEZING! STOKE!");
      }
    } else {
      game.overheatTimer = 0;
    }

    // Spawn incoming slag/clinkers/ores/gas
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      spawnFoundryEntity();
      const interval = Math.max(0.68, 1.65 - (game.shift - 1) * 0.11);
      game.spawnTimer = rand(interval * 0.8, interval * 1.15);
    }

    // Update Air Gust projectiles
    for (const gust of game.gusts) {
      gust.x += gust.vx * dt;
      gust.y += gust.vy * dt;
      gust.radius += (gust.superGust ? 46 : 32) * dt;
      gust.life += dt;

      // Trailing wind sparks
      if (Math.random() < 0.65) {
        spawnParticle({
          x: gust.x - Math.cos(gust.angle) * 18,
          y: gust.y - Math.sin(gust.angle) * 18 + rand(-gust.radius * 0.4, gust.radius * 0.4),
          vx: gust.vx * 0.25,
          vy: rand(-25, 25),
          size: rand(1.6, 3.2),
          maxLife: 0.22,
          color: gust.superGust ? "#ffd591" : "#ff9b42",
          gravity: 20,
        });
      }

      // Check collision with entities
      for (const ent of game.entities) {
        if (ent.dead || gust.hitIds.has(ent.id)) continue;
        const dist = Math.hypot(ent.x - gust.x, ent.y - gust.y);
        if (dist <= gust.radius + ent.radius) {
          gust.hitIds.add(ent.id);
          handleGustHit(gust, ent);
        }
      }
    }
    game.gusts = game.gusts.filter(
      (g) => g.life < g.maxLife && g.x < CANVAS_WIDTH + 90 && g.y > -60 && g.y < CANVAS_HEIGHT
    );

    // Update Foundry Entities
    for (const ent of game.entities) {
      if (ent.dead) continue;
      ent.x += ent.vx * dt;
      ent.rot += ent.rotSpeed * dt;
      ent.bobPhase += dt * 3.2;

      if (ent.kind === "gas") {
        ent.y += ent.vy * dt;
        ent.x += Math.sin(ent.bobPhase) * 22 * dt;
        if (ent.y < 140) ent.dead = true;
      } else {
        ent.y = ent.baseY + Math.sin(ent.bobPhase) * 6;
      }

      // Reached the left Foundry Grate?
      if (ent.x - ent.radius <= GRATE_X + 10) {
        ent.dead = true;
        if (ent.kind === "ore") {
          // Missed refining the ore, no penalty but resets combo
          game.combo = 0;
          spawnFloatingText(GRATE_X + 35, ent.y - 16, "ORE LOST", "#aaa");
        } else {
          const dmg = ent.kind === "clinker" ? 16 : 11;
          applyIntegrityDamage(dmg, "GRATE JAMMED!");
        }
      }
    }
    game.entities = game.entities.filter((e) => !e.dead);
  }

  function handleGustHit(gust, ent) {
    if (ent.kind === "gas") {
      // Fanning volatile gas with fire causes a flashback explosion!
      ent.dead = true;
      applyIntegrityDamage(14, "GAS FLASHBACK! USE [SHIFT]");
      for (let i = 0; i < 22; i++) {
        spawnParticle({
          x: ent.x,
          y: ent.y,
          vx: rand(-260, 260),
          vy: rand(-260, 220),
          size: rand(4, 9),
          maxLife: 0.5,
          color: i % 2 === 0 ? "#b8ff3b" : "#ff6b2b",
          gravity: 160,
        });
      }
      return;
    }

    if (ent.kind === "ore") {
      ent.dead = true;
      game.ingotsRefined += 1;
      game.integrity = clamp(game.integrity + 5, 0, 100);
      const pts = 300 * getHeatMultiplier();
      awardScore(pts);
      audio.playOreRefine();
      spawnFloatingText(ent.x, ent.y - 20, `REFINED +${pts}`, "#ffe066");
      for (let i = 0; i < 24; i++) {
        spawnParticle({
          x: ent.x,
          y: ent.y,
          vx: rand(-190, 240),
          vy: rand(-260, 110),
          size: rand(2.5, 5.5),
          maxLife: rand(0.35, 0.7),
          color: i % 2 === 0 ? "#fff5b8" : "#ffcc33",
          gravity: 340,
        });
      }
      return;
    }

    // Slag Crust or Iron Clinker
    ent.hp -= gust.power;
    ent.x += 58; // Knockback toward furnace
    if (ent.hp <= 0) {
      ent.dead = true;
      game.slagCleared += 1;
      const basePts = ent.kind === "clinker" ? 220 : 120;
      const pts = basePts * getHeatMultiplier();
      awardScore(pts);
      audio.playSlagShatter();
      addShake(3.5, 0.1);
      spawnFloatingText(
        ent.x,
        ent.y - 18,
        `+${pts}${getHeatMultiplier() === 2 ? " x2" : ""}`,
        "#ff9e44"
      );

      for (let i = 0; i < 20; i++) {
        spawnParticle({
          x: ent.x,
          y: ent.y,
          vx: rand(-160, 280),
          vy: rand(-270, 90),
          size: rand(2.5, 6),
          maxLife: rand(0.3, 0.65),
          color: i % 3 === 0 ? "#5a4b46" : "#ff6d1f",
          gravity: 420,
        });
      }
    } else {
      // Cracked armor on Heavy Clinker
      audio.playSlagShatter();
      spawnFloatingText(ent.x, ent.y - 20, "CRACKED!", "#ffbb66");
      for (let i = 0; i < 10; i++) {
        spawnParticle({
          x: ent.x,
          y: ent.y,
          vx: rand(-120, 160),
          vy: rand(-160, 40),
          size: rand(2, 4.5),
          maxLife: 0.35,
          color: "#ff9933",
          gravity: 360,
        });
      }
    }
  }

  function applyIntegrityDamage(amount, label) {
    game.integrity = clamp(game.integrity - amount, 0, 100);
    game.combo = 0;
    addShake(8, 0.24);
    audio.playDamage();
    spawnFloatingText(GRATE_X + 70, 340, label, "#ff4d4d");
    if (game.integrity <= 0) {
      endGame();
    }
  }

  function updateParticles(dt) {
    for (const p of game.particles) {
      p.life += dt;
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    game.particles = game.particles.filter((p) => p.life < p.maxLife);
  }

  function updateFloatingTexts(dt) {
    for (const ft of game.floatingTexts) {
      ft.life += dt;
      ft.y -= 42 * dt;
    }
    game.floatingTexts = game.floatingTexts.filter((ft) => ft.life < ft.maxLife);
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------
  function render() {
    ctx.save();

    // Subtle impact screen shake
    if (game.shakeTimer > 0 && game.shakeIntensity > 0) {
      const mag = game.shakeIntensity * (game.shakeTimer / 0.24);
      ctx.translate(rand(-mag, mag), rand(-mag, mag));
    }

    // 1. Static industrial foundry architecture
    ctx.drawImage(backdropCanvas, 0, 0);

    // 2. Dynamic furnace firebox glow (pulses with heat)
    renderFurnaceGlow();

    // 3. Hanging foundry chains & overhead crane hook
    renderHangingChains();

    // 4. Flowing molten slag river
    renderMoltenSlagRiver();

    // 5. Ambient rising embers
    renderAmbientEmbers();

    // 6. Aim guide (while playing)
    if (game.state === STATE.PLAYING) {
      renderAimGuide();
    }

    // 7. Entities (slag crusts, iron clinkers, ores, gas pockets)
    renderEntities();

    // 8. Air blast gusts
    renderGusts();

    // 9. Articulated Mechanical Bellows & Tuyere Nozzle
    renderBellowsAssembly();

    // 10. Dynamic Sparks, Steam & Floating Combat Text
    renderParticles();
    renderFloatingTexts();

    // 11. Foreground vignette
    renderFoundryVignette();

    ctx.restore();

    // 12. HUD & Overlays (unshaken)
    if (game.state === STATE.TITLE) {
      if (!document.getElementById("mainMenu")) {
        renderTitleScreen();
      }
    } else if (game.state === STATE.PLAYING) {
      renderHUD();
    } else if (game.state === STATE.PAUSED) {
      renderHUD();
      renderPauseOverlay();
    } else if (game.state === STATE.GAMEOVER) {
      renderHUD();
      renderGameOverOverlay();
    }

    // Sound toggle pill (top-right, hidden while DOM main menu is visible)
    if (game.state !== STATE.TITLE || !document.getElementById("mainMenu")) {
      renderMuteButton();
    }
  }

  function renderFurnaceGlow() {
    const heatNorm = game.heat / 100;
    const pulse = 0.85 + Math.sin(game.time * 4.2) * 0.15;
    const radius = 240 + heatNorm * 140;

    const glow = ctx.createRadialGradient(820, 460, 20, 820, 460, radius);
    glow.addColorStop(0, `rgba(255, 162, 54, ${(0.28 + heatNorm * 0.25) * pulse})`);
    glow.addColorStop(0.5, `rgba(235, 78, 16, ${(0.14 + heatNorm * 0.16) * pulse})`);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.fillStyle = glow;
    ctx.fillRect(460, 170, 720, 440);

    // Chute pour stream of liquid slag
    const streamGrad = ctx.createLinearGradient(1195, 368, 1185, SLAG_SURFACE_Y + 10);
    streamGrad.addColorStop(0, "#ffe49e");
    streamGrad.addColorStop(0.45, "#ff7b1c");
    streamGrad.addColorStop(1, "#c82d08");
    ctx.fillStyle = streamGrad;

    const wobble = Math.sin(game.time * 11) * 3;
    ctx.beginPath();
    ctx.moveTo(1188, 368);
    ctx.lineTo(1214, 364);
    ctx.quadraticCurveTo(1204 + wobble, 470, 1198, SLAG_SURFACE_Y + 10);
    ctx.lineTo(1176, SLAG_SURFACE_Y + 10);
    ctx.quadraticCurveTo(1182 + wobble, 465, 1188, 368);
    ctx.closePath();
    ctx.fill();
  }

  function renderHangingChains() {
    const chains = [
      { x: 525, len: 155, hook: true },
      { x: 1030, len: 120, hook: false },
    ];
    for (const c of chains) {
      const sway = Math.sin(game.time * 1.4 + c.x * 0.01) * 7;
      ctx.save();
      ctx.strokeStyle = "#3a312e";
      ctx.lineWidth = 4;
      for (let y = 68; y < 68 + c.len; y += 16) {
        const t = (y - 68) / c.len;
        const cx = c.x + sway * t;
        ctx.beginPath();
        ctx.ellipse(cx, y + 6, 4.5, 7.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (c.hook) {
        const hx = c.x + sway;
        const hy = 68 + c.len + 10;
        ctx.strokeStyle = "#4d403b";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(hx, hy + 10, 11, -Math.PI * 0.6, Math.PI * 1.15);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function renderMoltenSlagRiver() {
    const heatFactor = clamp(game.heat / 100, 0.15, 1);

    // Base molten pool
    const slagGrad = ctx.createLinearGradient(0, SLAG_SURFACE_Y - 12, 0, 622);
    slagGrad.addColorStop(0, heatFactor > 0.35 ? "#ffae38" : "#c74814");
    slagGrad.addColorStop(0.35, "#ef5311");
    slagGrad.addColorStop(1, "#701406");
    ctx.fillStyle = slagGrad;
    ctx.fillRect(280, SLAG_SURFACE_Y, CANVAS_WIDTH - 280, 64);

    // Animated wavy surface crust + glowing convection veins
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(280, SLAG_SURFACE_Y);
    for (let x = 280; x <= CANVAS_WIDTH; x += 24) {
      const wave =
        Math.sin(x * 0.024 + game.time * 3.4) * 3.5 +
        Math.cos(x * 0.055 - game.time * 2.1) * 2;
      ctx.lineTo(x, SLAG_SURFACE_Y + wave);
    }
    ctx.lineTo(CANVAS_WIDTH, SLAG_SURFACE_Y + 14);
    ctx.lineTo(280, SLAG_SURFACE_Y + 14);
    ctx.closePath();
    ctx.fillStyle = "rgba(255, 224, 130, 0.55)";
    ctx.fill();

    // Glowing molten streaks flowing left
    ctx.fillStyle = "rgba(255, 236, 168, 0.35)";
    for (let i = 0; i < 8; i++) {
      const offset = ((game.time * 85 + i * 145) % 980);
      const sx = CANVAS_WIDTH - offset;
      const sy = SLAG_SURFACE_Y + 16 + (i % 3) * 12;
      drawRoundedRect(ctx, sx, sy, 58, 5, 2.5);
      ctx.fill();
    }

    // Bubbling molten lava domes
    const bubbleCount = settings.lavaIntensity === "intense" ? game.lavaBubbles.length : 8;
    for (let i = 0; i < bubbleCount; i++) {
      const b = game.lavaBubbles[i];
      const swell = Math.sin(b.phase * Math.PI);
      const rad = b.r * swell;
      if (rad <= 0.5) continue;
      const bubGrad = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, rad);
      bubGrad.addColorStop(0, "rgba(255, 244, 175, 0.92)");
      bubGrad.addColorStop(0.65, "rgba(255, 132, 24, 0.72)");
      bubGrad.addColorStop(1, "rgba(180, 32, 6, 0)");
      ctx.fillStyle = bubGrad;
      ctx.beginPath();
      ctx.arc(b.x, b.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderAmbientEmbers() {
    ctx.save();
    const activeEmberCount = settings.lavaIntensity === "intense" ? game.ambientEmbers.length : 38;
    for (let i = 0; i < activeEmberCount; i++) {
      const ember = game.ambientEmbers[i];
      const alpha = Math.sin(ember.life * Math.PI) * 0.85;
      ctx.fillStyle = `rgba(255, ${Math.floor(120 + ember.life * 90)}, 40, ${alpha})`;
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderAimGuide() {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 190, 95, 0.24)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.moveTo(
      NOZZLE_PIVOT_X + Math.cos(game.aimAngle) * 84,
      NOZZLE_PIVOT_Y + Math.sin(game.aimAngle) * 84
    );
    ctx.lineTo(
      NOZZLE_PIVOT_X + Math.cos(game.aimAngle) * 420,
      NOZZLE_PIVOT_Y + Math.sin(game.aimAngle) * 420
    );
    ctx.stroke();
    ctx.restore();
  }

  function renderBellowsAssembly() {
    ctx.save();

    // Steel mount frame behind bellows
    ctx.fillStyle = "#2b2321";
    ctx.fillRect(36, 396, 206, 130);
    ctx.strokeStyle = "#483b36";
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 396, 206, 130);

    // Rotatable Brass Tuyere Blast Nozzle
    ctx.save();
    ctx.translate(NOZZLE_PIVOT_X, NOZZLE_PIVOT_Y);
    ctx.rotate(game.aimAngle);

    const nozzleGrad = ctx.createLinearGradient(0, -18, 0, 18);
    nozzleGrad.addColorStop(0, "#7c5832");
    nozzleGrad.addColorStop(0.5, "#b78349");
    nozzleGrad.addColorStop(1, "#4d351d");
    ctx.fillStyle = nozzleGrad;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(74, -11);
    ctx.lineTo(74, 11);
    ctx.lineTo(0, 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#2b1d11";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glowing nozzle mouth
    const mouthGlow = 0.3 + game.bellowsPulse * 0.7;
    ctx.fillStyle = `rgba(255, 135, 36, ${mouthGlow})`;
    ctx.fillRect(72, -10, 6, 20);
    ctx.restore();

    // Articulated Leather Accordion Pleats
    const comp = game.bellowsCompression;
    const hingeX = 220;
    const hingeY = 472;
    const backX = 62;
    const topY = lerp(388, 444, comp);
    const botY = lerp(522, 496, comp);

    // Pleats
    const pleats = 5;
    for (let i = 0; i < pleats; i++) {
      const t0 = i / pleats;
      const t1 = (i + 1) / pleats;
      const x0 = lerp(backX, hingeX, t0);
      const x1 = lerp(backX, hingeX, t1);
      const yt0 = lerp(topY, hingeY - 12, t0);
      const yb0 = lerp(botY, hingeY + 12, t0);
      const yt1 = lerp(topY, hingeY - 12, t1);
      const yb1 = lerp(botY, hingeY + 12, t1);

      ctx.fillStyle = i % 2 === 0 ? "#4a2518" : "#341910";
      ctx.beginPath();
      ctx.moveTo(x0, yt0);
      ctx.lineTo(x1, yt1);
      ctx.lineTo(x1, yb1);
      ctx.lineTo(x0, yb0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1d0e09";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Upper & Lower Heavy Oak/Iron Paddles
    ctx.strokeStyle = "#6c4830";
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(backX - 18, topY - 4);
    ctx.lineTo(hingeX, hingeY - 14);
    ctx.moveTo(backX - 12, botY + 4);
    ctx.lineTo(hingeX, hingeY + 14);
    ctx.stroke();

    // Brass Pivot Bolt
    ctx.fillStyle = "#c8964e";
    ctx.beginPath();
    ctx.arc(NOZZLE_PIVOT_X, NOZZLE_PIVOT_Y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#261a10";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Analog Pressure Dial mounted on left pedestal
    const dialX = 116;
    const dialY = 588;
    ctx.fillStyle = "#1a1515";
    ctx.beginPath();
    ctx.arc(dialX, dialY, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#6d584b";
    ctx.stroke();

    const needleAngle = lerp(-Math.PI * 0.85, Math.PI * 0.15, game.pressure / 100);
    ctx.strokeStyle = game.pressure >= 72 ? "#ff9824" : "#e3d6c8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(dialX, dialY);
    ctx.lineTo(dialX + Math.cos(needleAngle) * 24, dialY + Math.sin(needleAngle) * 24);
    ctx.stroke();

    ctx.fillStyle = "#d9a55b";
    ctx.beginPath();
    ctx.arc(dialX, dialY, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function renderEntities() {
    for (const ent of game.entities) {
      ctx.save();
      ctx.translate(ent.x, ent.y);

      if (ent.kind === "slag") {
        ctx.rotate(ent.rot);
        ctx.fillStyle = "#2d2524";
        ctx.strokeStyle = "#ff6d1f";
        ctx.lineWidth = 3;
        drawJaggedRock(ctx, ent.radius, 7);
        ctx.fill();
        ctx.stroke();

        // Glowing internal crack
        ctx.strokeStyle = "#ffae3d";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, -8);
        ctx.lineTo(3, 2);
        ctx.lineTo(12, -5);
        ctx.stroke();
      } else if (ent.kind === "clinker") {
        ctx.rotate(ent.rot);
        ctx.fillStyle = ent.hp > 1 ? "#3e3638" : "#562f28";
        ctx.strokeStyle = ent.hp > 1 ? "#918380" : "#ff8533";
        ctx.lineWidth = 3.5;
        drawJaggedRock(ctx, ent.radius, 9);
        ctx.fill();
        ctx.stroke();

        // Armor rivets / core glow
        ctx.fillStyle = ent.hp > 1 ? "#ffb74d" : "#ff4d1a";
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === "ore") {
        ctx.rotate(ent.rot);
        const oreGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, ent.radius + 14);
        oreGlow.addColorStop(0, "rgba(255, 240, 140, 0.7)");
        oreGlow.addColorStop(1, "rgba(255, 190, 40, 0)");
        ctx.fillStyle = oreGlow;
        ctx.beginPath();
        ctx.arc(0, 0, ent.radius + 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffd54f";
        ctx.strokeStyle = "#fff8d6";
        ctx.lineWidth = 2.5;
        drawJaggedRock(ctx, ent.radius, 6);
        ctx.fill();
        ctx.stroke();
      } else if (ent.kind === "gas") {
        const pulse = 1 + Math.sin(game.time * 8 + ent.id) * 0.1;
        const r = ent.radius * pulse;
        const gasGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, r + 10);
        gasGrad.addColorStop(0, "rgba(184, 255, 72, 0.88)");
        gasGrad.addColorStop(0.6, "rgba(104, 196, 48, 0.55)");
        gasGrad.addColorStop(1, "rgba(60, 120, 20, 0)");
        ctx.fillStyle = gasGrad;
        ctx.beginPath();
        ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(218, 255, 140, 0.75)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  function drawJaggedRock(context, radius, points) {
    context.beginPath();
    for (let i = 0; i < points; i++) {
      const a = (i / points) * Math.PI * 2;
      const r = radius * (i % 2 === 0 ? 1.0 : 0.78);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
  }

  function renderGusts() {
    for (const gust of game.gusts) {
      const alpha = 1 - gust.life / gust.maxLife;
      ctx.save();
      ctx.translate(gust.x, gust.y);
      ctx.rotate(gust.angle);

      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, gust.radius);
      grad.addColorStop(
        0,
        gust.superGust
          ? `rgba(255, 240, 190, ${0.75 * alpha})`
          : `rgba(255, 178, 86, ${0.6 * alpha})`
      );
      grad.addColorStop(1, "rgba(255, 100, 24, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, gust.radius * 1.15, gust.radius * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();

      // Air-shock crescents
      ctx.strokeStyle = `rgba(255, 232, 185, ${0.65 * alpha})`;
      ctx.lineWidth = gust.superGust ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.arc(-8, 0, gust.radius * 0.68, -0.85, 0.85);
      ctx.stroke();
      ctx.restore();
    }
  }

  function renderParticles() {
    for (const p of game.particles) {
      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (p.type === "steam" ? 1 + p.life : 1), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function renderFloatingTexts() {
    ctx.save();
    ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = "center";
    for (const ft of game.floatingTexts) {
      const alpha = 1 - ft.life / ft.maxLife;
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  function renderFoundryVignette() {
    const vig = ctx.createRadialGradient(
      CANVAS_WIDTH * 0.52,
      CANVAS_HEIGHT * 0.5,
      360,
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      820
    );
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(4, 3, 4, 0.62)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  // ---------------------------------------------------------------------------
  // Title Screen & HUD Rendering
  // ---------------------------------------------------------------------------
  function renderTitleScreen() {
    ctx.save();

    // Subtle dark scrim so title typography commands the foundry scene
    ctx.fillStyle = "rgba(10, 8, 8, 0.54)";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Industrial Steel Plaque behind Title
    drawRoundedRect(ctx, 240, 134, 800, 446, 10);
    ctx.fillStyle = "rgba(19, 15, 15, 0.88)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#524139";
    ctx.stroke();

    // Corner rivets on plaque
    ctx.fillStyle = "#7a6357";
    [
      [258, 152],
      [1022, 152],
      [258, 562],
      [1022, 562],
    ].forEach(([rx, ry]) => {
      ctx.beginPath();
      ctx.arc(rx, ry, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Overline label
    ctx.textAlign = "center";
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = "#e08e45";
    ctx.fillText("BLAST FURNACE NO. 04  //  1280×720 FOUNDRY ENGINE", CANVAS_WIDTH / 2, 186);

    // Main Game Title: MOLTEN-SLAG BELLOWS
    const titleGrad = ctx.createLinearGradient(0, 210, 0, 286);
    titleGrad.addColorStop(0, "#fff4d2");
    titleGrad.addColorStop(0.45, "#ffb142");
    titleGrad.addColorStop(1, "#e84a17");

    ctx.font = '900 64px "Impact", "Segoe UI Black", system-ui, sans-serif';
    ctx.shadowColor = "rgba(255, 106, 24, 0.65)";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
    ctx.fillText("MOLTEN-SLAG BELLOWS", CANVAS_WIDTH / 2 + 3, 266);
    ctx.fillStyle = titleGrad;
    ctx.fillText("MOLTEN-SLAG BELLOWS", CANVAS_WIDTH / 2, 263);
    ctx.shadowBlur = 0;

    // Subtitle
    ctx.font = '500 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = "#cfc3b8";
    ctx.fillText(
      "Stoke the crucible, shatter cooling slag crusts, and vent volatile furnace fumes.",
      CANVAS_WIDTH / 2,
      308
    );

    // Controls summary row
    const boxes = [
      { key: "MOUSE / W-S", desc: "Aim Tuyere" },
      { key: "SPACE / CLICK", desc: "Pump Air Blast" },
      { key: "SHIFT / R-CLICK", desc: "Steam Vent" },
    ];
    boxes.forEach((b, i) => {
      const bx = 292 + i * 244;
      drawRoundedRect(ctx, bx, 344, 212, 82, 6);
      ctx.fillStyle = "rgba(34, 27, 25, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "#473933";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = '700 14px "Consolas", monospace';
      ctx.fillStyle = "#ffb142";
      ctx.fillText(b.key, bx + 106, 376);

      ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = "#dfd5cc";
      ctx.fillText(b.desc, bx + 106, 405);
    });

    // Start Button
    const btn = game.buttons.start;
    const pulse = 0.82 + Math.sin(game.time * 4.5) * 0.18;
    const btnGrad = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
    btnGrad.addColorStop(0, input.hoverStart ? "#ff9b36" : "#ea761c");
    btnGrad.addColorStop(1, input.hoverStart ? "#cf4611" : "#a82f0a");

    drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 8);
    ctx.fillStyle = btnGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = `rgba(255, 224, 150, ${pulse})`;
    ctx.stroke();

    ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = "#fff7e8";
    ctx.fillText("IGNITE BELLOWS", CANVAS_WIDTH / 2, btn.y + 40);

    // Loop active & High score footer
    ctx.font = '600 13px "Consolas", monospace';
    ctx.fillStyle = "#9d8f84";
    const statusText = `LOOP ACTIVE (${game.fps} FPS)  |  PRESS SPACE OR CLICK TO START` +
      (game.highScore > 0 ? `  |  BEST: ${game.highScore}` : "");
    ctx.fillText(statusText, CANVAS_WIDTH / 2, 560);

    ctx.restore();
  }

  function renderHUD() {
    ctx.save();

    // Top HUD Bar
    ctx.fillStyle = "rgba(14, 11, 11, 0.82)";
    ctx.fillRect(0, 0, CANVAS_WIDTH, 72);
    ctx.strokeStyle = "#3a2f2b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 72);
    ctx.lineTo(CANVAS_WIDTH, 72);
    ctx.stroke();

    // Left: Integrity Bar
    renderMeter(24, 16, 220, 18, game.integrity / 100, "HEARTH INTEGRITY",
      game.integrity > 35 ? "#ff8b2c" : "#ff3b30");

    // Heat Bar with Forge Zone marker (40%..80%)
    renderHeatMeter(272, 16, 250, 18);

    // Bellows Pressure Bar
    renderMeter(550, 16, 190, 18, game.pressure / 100,
      game.pressure >= 72 ? "AIR PRESSURE (SUPER)" : "AIR PRESSURE",
      game.pressure >= 72 ? "#ffd166" : "#6ec6ff");

    // Center-Right: Score, Combo, Shift
    ctx.textAlign = "left";
    ctx.font = '700 12px "Consolas", monospace';
    ctx.fillStyle = "#a39488";
    ctx.fillText(`SHIFT ${String(game.shift).padStart(2, "0")}`, 774, 24);
    ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = "#ffe5b4";
    ctx.fillText(String(game.score).padStart(6, "0"), 774, 54);

    ctx.font = '700 12px "Consolas", monospace';
    ctx.fillStyle = "#a39488";
    ctx.fillText("COMBO", 930, 24);
    ctx.font = '800 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = game.combo >= 3 ? "#ffb142" : "#d8ccc2";
    ctx.fillText(`${game.combo}x`, 930, 54);

    ctx.font = '700 12px "Consolas", monospace';
    ctx.fillStyle = "#a39488";
    ctx.fillText("FORGE BONUS", 1026, 24);
    ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = getHeatMultiplier() === 2 ? "#7bed9f" : "#9c8f86";
    ctx.fillText(`${getHeatMultiplier()}x`, 1026, 54);

    // Bottom subtle control reminder
    ctx.textAlign = "center";
    ctx.font = '600 13px "Consolas", monospace';
    ctx.fillStyle = "rgba(214, 200, 188, 0.75)";
    ctx.fillText(
      "[SPACE / L-CLICK] Blast Slag & Refine Ore   |   [SHIFT / R-CLICK] Steam Vent (Purges Gas & Heat)   |   [P] Pause",
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT - 16
    );

    ctx.restore();
  }

  function renderMeter(x, y, w, h, ratio, label, fillColor) {
    ctx.textAlign = "left";
    ctx.font = '700 11px "Consolas", monospace';
    ctx.fillStyle = "#b8aa9e";
    ctx.fillText(label, x, y + 4);

    const barY = y + 12;
    drawRoundedRect(ctx, x, barY, w, h, 4);
    ctx.fillStyle = "#1f1918";
    ctx.fill();
    ctx.strokeStyle = "#443733";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const fillW = Math.max(0, (w - 4) * clamp(ratio, 0, 1));
    if (fillW > 0) {
      drawRoundedRect(ctx, x + 2, barY + 2, fillW, h - 4, 3);
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
  }

  function renderHeatMeter(x, y, w, h) {
    const ratio = clamp(game.heat / 100, 0, 1);
    const inZone = getHeatMultiplier() === 2;
    const barY = y + 12;

    ctx.textAlign = "left";
    ctx.font = '700 11px "Consolas", monospace';
    ctx.fillStyle = inZone ? "#7bed9f" : "#b8aa9e";
    ctx.fillText(
      inZone ? "CRUCIBLE HEAT (FORGE 2x)" : "CRUCIBLE HEAT",
      x,
      y + 4
    );

    drawRoundedRect(ctx, x, barY, w, h, 4);
    ctx.fillStyle = "#1f1918";
    ctx.fill();

    // Optimal Forge Zone highlight (40%..80%)
    ctx.fillStyle = "rgba(123, 237, 159, 0.16)";
    ctx.fillRect(x + w * 0.4, barY + 2, w * 0.4, h - 4);

    const fillW = Math.max(0, (w - 4) * ratio);
    if (fillW > 0) {
      drawRoundedRect(ctx, x + 2, barY + 2, fillW, h - 4, 3);
      ctx.fillStyle =
        game.heat >= 90 ? "#ff3b30" : inZone ? "#ffa502" : "#5dade2";
      ctx.fill();
    }

    ctx.strokeStyle = "#443733";
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, x, barY, w, h, 4);
    ctx.stroke();
  }

  function renderMuteButton() {
    const btn = game.buttons.mute;
    ctx.save();
    drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 5);
    ctx.fillStyle = input.hoverMute ? "#3a2f2c" : "#241d1b";
    ctx.fill();
    ctx.strokeStyle = "#564741";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = '700 12px "Consolas", monospace';
    ctx.fillStyle = audio.muted ? "#ff7675" : "#dfd5cc";
    ctx.fillText(audio.muted ? "MUTE" : "SFX ON", btn.x + btn.w / 2, btn.y + 20);
    ctx.restore();
  }

  function renderPauseOverlay() {
    ctx.save();
    ctx.fillStyle = "rgba(8, 7, 7, 0.68)";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    drawRoundedRect(ctx, 415, 235, 450, 240, 10);
    ctx.fillStyle = "#1a1515";
    ctx.fill();
    ctx.strokeStyle = "#5c4940";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = '900 40px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = "#ffcb77";
    ctx.fillText("FOUNDRY PAUSED", CANVAS_WIDTH / 2, 312);

    ctx.font = '600 16px "Consolas", monospace';
    ctx.fillStyle = "#cfc3b8";
    ctx.fillText("Press [P] or [ESC] to resume shift", CANVAS_WIDTH / 2, 362);

    const btn = game.buttons.pauseMenu;
    drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 6);
    ctx.fillStyle = input.hoverSecondary ? "#3b2c27" : "#281f1d";
    ctx.fill();
    ctx.strokeStyle = input.hoverSecondary ? "#ffa24c" : "#624e45";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.font = '700 15px "Consolas", monospace';
    ctx.fillStyle = "#f2e2d2";
    ctx.fillText("MAIN MENU [Q]", CANVAS_WIDTH / 2, btn.y + 26);
    ctx.restore();
  }

  function renderGameOverOverlay() {
    ctx.save();
    ctx.fillStyle = "rgba(8, 6, 6, 0.74)";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    drawRoundedRect(ctx, 360, 162, 560, 434, 10);
    ctx.fillStyle = "#191414";
    ctx.fill();
    ctx.strokeStyle = "#6c392b";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = '900 46px "Impact", "Segoe UI Black", system-ui, sans-serif';
    ctx.fillStyle = "#ff5e3a";
    ctx.fillText("HEARTH EXTINGUISHED", CANVAS_WIDTH / 2, 236);

    ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = "#d5c8be";
    ctx.fillText(`FINAL SCORE: ${game.score}   |   BEST: ${game.highScore}`, CANVAS_WIDTH / 2, 290);

    ctx.font = '600 15px "Consolas", monospace';
    ctx.fillStyle = "#b0a297";
    ctx.fillText(`SLAG CLEARED: ${game.slagCleared}`, CANVAS_WIDTH / 2, 342);
    ctx.fillText(`ORE REFINED: ${game.ingotsRefined}`, CANVAS_WIDTH / 2, 372);
    ctx.fillText(`MAX COMBO: ${game.maxCombo}x   |   SHIFT REACHED: ${game.shift}`, CANVAS_WIDTH / 2, 402);

    const btn = game.buttons.retry;
    drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 8);
    ctx.fillStyle = input.hoverStart ? "#ff9234" : "#d95b16";
    ctx.fill();
    ctx.strokeStyle = "#ffd89b";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = "#fff8ee";
    ctx.fillText("REKINDLE FURNACE", CANVAS_WIDTH / 2, btn.y + 35);

    const menuBtn = game.buttons.gameOverMenu;
    drawRoundedRect(ctx, menuBtn.x, menuBtn.y, menuBtn.w, menuBtn.h, 6);
    ctx.fillStyle = input.hoverSecondary ? "#3b2c27" : "#271e1c";
    ctx.fill();
    ctx.strokeStyle = input.hoverSecondary ? "#ffa24c" : "#624e45";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = '700 15px "Consolas", monospace';
    ctx.fillStyle = "#ead9c9";
    ctx.fillText("RETURN TO MAIN MENU [Q]", CANVAS_WIDTH / 2, menuBtn.y + 25);
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Input Handling
  // ---------------------------------------------------------------------------
  function getCanvasPos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  }

  function bindEvents() {
    window.addEventListener("keydown", (e) => {
      input.keys.add(e.code);

      if (e.code === "KeyM") {
        settings.sfxEnabled = !settings.sfxEnabled;
        audio.muted = !settings.sfxEnabled;
        saveSettings();
        syncSettingsUI();
        return;
      }

      if (e.code === "KeyQ" && (game.state === STATE.PAUSED || game.state === STATE.GAMEOVER)) {
        returnToMainMenu();
        return;
      }

      if (e.code === "KeyP" || e.code === "Escape") {
        if (game.state === STATE.TITLE && game.menuPanel !== "home") {
          audio.playUiClick();
          setMenuPanel("home");
          return;
        }
        if (game.state === STATE.PLAYING) game.state = STATE.PAUSED;
        else if (game.state === STATE.PAUSED) game.state = STATE.PLAYING;
        return;
      }

      if (e.code === "Space" || e.code === "Enter") {
        if (game.state === STATE.TITLE) {
          const activeTag = document.activeElement ? document.activeElement.tagName : "";
          const insideMenu = document.activeElement && document.activeElement.closest("#mainMenu");
          if (insideMenu && (activeTag === "BUTTON" || activeTag === "INPUT")) {
            return;
          }
          if (game.menuPanel === "home") {
            e.preventDefault();
            startGame();
          }
          return;
        }

        e.preventDefault();
        if (game.state === STATE.GAMEOVER) {
          startGame();
        } else if (game.state === STATE.PLAYING && e.code === "Space") {
          triggerBlast();
        }
        return;
      }

      if ((e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyE") &&
          game.state === STATE.PLAYING) {
        e.preventDefault();
        triggerSteamVent();
      }
    });

    window.addEventListener("keyup", (e) => {
      input.keys.delete(e.code);
    });

    canvas.addEventListener("mousemove", (e) => {
      const pos = getCanvasPos(e.clientX, e.clientY);
      input.mouseX = pos.x;
      input.mouseY = pos.y;
      input.mouseActive = true;
      input.hoverMute = pointInRect(pos.x, pos.y, game.buttons.mute);
      input.hoverStart =
        (game.state === STATE.TITLE && pointInRect(pos.x, pos.y, game.buttons.start)) ||
        (game.state === STATE.GAMEOVER && pointInRect(pos.x, pos.y, game.buttons.retry));
      input.hoverSecondary =
        (game.state === STATE.PAUSED && pointInRect(pos.x, pos.y, game.buttons.pauseMenu)) ||
        (game.state === STATE.GAMEOVER && pointInRect(pos.x, pos.y, game.buttons.gameOverMenu));
    });

    canvas.addEventListener("mousedown", (e) => {
      audio.unlock();
      const pos = getCanvasPos(e.clientX, e.clientY);

      if (pointInRect(pos.x, pos.y, game.buttons.mute)) {
        settings.sfxEnabled = !settings.sfxEnabled;
        audio.muted = !settings.sfxEnabled;
        saveSettings();
        syncSettingsUI();
        return;
      }

      if (e.button === 2) {
        if (game.state === STATE.PLAYING) triggerSteamVent();
        return;
      }

      if (game.state === STATE.TITLE && pointInRect(pos.x, pos.y, game.buttons.start)) {
        startGame();
      } else if (game.state === STATE.PAUSED && pointInRect(pos.x, pos.y, game.buttons.pauseMenu)) {
        audio.playUiClick();
        returnToMainMenu();
      } else if (
        game.state === STATE.GAMEOVER &&
        pointInRect(pos.x, pos.y, game.buttons.retry)
      ) {
        startGame();
      } else if (
        game.state === STATE.GAMEOVER &&
        pointInRect(pos.x, pos.y, game.buttons.gameOverMenu)
      ) {
        audio.playUiClick();
        returnToMainMenu();
      } else if (game.state === STATE.PLAYING && e.button === 0) {
        triggerBlast();
      }
    });

    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  // ---------------------------------------------------------------------------
  // Main Menu DOM Integration (Play, Level Selection, How to Play, Settings)
  // ---------------------------------------------------------------------------
  function saveSettings() {
    try {
      localStorage.setItem("moltenSlagSettings", JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }

  function setMenuPanel(panelName) {
    game.menuPanel = panelName;
    const panels = {
      home: document.getElementById("menuHome"),
      levels: document.getElementById("panelLevels"),
      howto: document.getElementById("panelHowToPlay"),
      settings: document.getElementById("panelSettings"),
    };
    Object.entries(panels).forEach(([key, el]) => {
      if (!el) return;
      const active = key === panelName;
      el.classList.toggle("is-hidden", !active);
      el.setAttribute("aria-hidden", active ? "false" : "true");
    });
  }

  function syncMenuOverlay() {
    const overlay = document.getElementById("mainMenu");
    if (!overlay) return;
    const isTitle = game.state === STATE.TITLE;
    overlay.classList.toggle("is-hidden", !isTitle);

    const levelBadge = document.getElementById("menuLevelBadge");
    if (levelBadge) {
      const lvl = getLevelById(game.selectedLevelId);
      levelBadge.textContent = `${lvl.code}: ${lvl.name.toUpperCase()}`;
    }

    const bestBadge = document.getElementById("menuBestBadge");
    if (bestBadge) {
      bestBadge.textContent = `BEST SCORE: ${game.highScore}`;
    }

    const settingsBestText = document.getElementById("settingsBestText");
    if (settingsBestText) {
      settingsBestText.textContent = `Current high score: ${game.highScore}`;
    }
  }

  function renderLevelGrid() {
    const grid = document.getElementById("levelGrid");
    if (!grid) return;
    grid.innerHTML = "";

    LEVELS.forEach((lvl) => {
      const card = document.createElement("div");
      card.className = "level-card" + (lvl.id === game.selectedLevelId ? " is-selected" : "");

      const top = document.createElement("div");
      top.className = "level-card-top";
      top.innerHTML = `<span class="level-code">${lvl.code}</span><span class="level-diff">${lvl.difficulty}</span>`;

      const name = document.createElement("div");
      name.className = "level-name";
      name.textContent = lvl.name;

      const desc = document.createElement("p");
      desc.className = "level-desc";
      desc.textContent = lvl.desc;

      const actions = document.createElement("div");
      actions.className = "level-actions";

      const btnSelect = document.createElement("button");
      btnSelect.type = "button";
      btnSelect.className = "foundry-btn-small";
      btnSelect.textContent = lvl.id === game.selectedLevelId ? "SELECTED" : "SELECT";
      btnSelect.addEventListener("click", () => {
        audio.unlock();
        audio.playUiClick();
        game.selectedLevelId = lvl.id;
        renderLevelGrid();
        syncMenuOverlay();
      });

      const btnDeploy = document.createElement("button");
      btnDeploy.type = "button";
      btnDeploy.className = "foundry-btn-small btn-deploy";
      btnDeploy.textContent = "PLAY SHIFT";
      btnDeploy.addEventListener("click", () => {
        audio.unlock();
        audio.playUiClick();
        startGame(lvl.id);
      });

      actions.append(btnSelect, btnDeploy);
      card.append(top, name, desc, actions);
      grid.appendChild(card);
    });
  }

  function syncSettingsUI() {
    const toggleSfx = document.getElementById("toggleSfx");
    const rangeVolume = document.getElementById("rangeVolume");
    const volumeValue = document.getElementById("volumeValue");
    const toggleShake = document.getElementById("toggleShake");
    const toggleLavaFx = document.getElementById("toggleLavaFx");

    if (toggleSfx) {
      toggleSfx.textContent = settings.sfxEnabled ? "ON" : "OFF";
      toggleSfx.classList.toggle("is-on", settings.sfxEnabled);
    }
    if (rangeVolume) rangeVolume.value = String(settings.volume);
    if (volumeValue) volumeValue.textContent = `${settings.volume}%`;
    if (toggleShake) {
      toggleShake.textContent = settings.screenShake ? "ON" : "OFF";
      toggleShake.classList.toggle("is-on", settings.screenShake);
    }
    if (toggleLavaFx) {
      const intense = settings.lavaIntensity === "intense";
      toggleLavaFx.textContent = intense ? "INTENSE" : "NORMAL";
      toggleLavaFx.classList.toggle("is-on", intense);
    }
    syncMenuOverlay();
  }

  function bindMenuUI() {
    const btnPlay = document.getElementById("btnPlay");
    const btnLevels = document.getElementById("btnLevels");
    const btnHowToPlay = document.getElementById("btnHowToPlay");
    const btnSettings = document.getElementById("btnSettings");

    if (btnPlay) {
      btnPlay.addEventListener("click", () => {
        audio.unlock();
        audio.playUiClick();
        startGame(game.selectedLevelId);
      });
    }
    if (btnLevels) {
      btnLevels.addEventListener("click", () => {
        audio.unlock();
        audio.playUiClick();
        renderLevelGrid();
        setMenuPanel("levels");
      });
    }
    if (btnHowToPlay) {
      btnHowToPlay.addEventListener("click", () => {
        audio.unlock();
        audio.playUiClick();
        setMenuPanel("howto");
      });
    }
    if (btnSettings) {
      btnSettings.addEventListener("click", () => {
        audio.unlock();
        audio.playUiClick();
        syncSettingsUI();
        setMenuPanel("settings");
      });
    }

    document.querySelectorAll("[data-back]").forEach((btn) => {
      btn.addEventListener("click", () => {
        audio.unlock();
        audio.playUiClick();
        setMenuPanel("home");
      });
    });

    const toggleSfx = document.getElementById("toggleSfx");
    if (toggleSfx) {
      toggleSfx.addEventListener("click", () => {
        audio.unlock();
        settings.sfxEnabled = !settings.sfxEnabled;
        audio.muted = !settings.sfxEnabled;
        if (settings.sfxEnabled) audio.playUiClick();
        saveSettings();
        syncSettingsUI();
      });
    }

    const rangeVolume = document.getElementById("rangeVolume");
    if (rangeVolume) {
      rangeVolume.addEventListener("input", (e) => {
        audio.unlock();
        settings.volume = Number(e.target.value);
        audio.setVolume(settings.volume / 100);
        saveSettings();
        syncSettingsUI();
      });
    }

    const toggleShake = document.getElementById("toggleShake");
    if (toggleShake) {
      toggleShake.addEventListener("click", () => {
        audio.unlock();
        audio.playUiClick();
        settings.screenShake = !settings.screenShake;
        saveSettings();
        syncSettingsUI();
      });
    }

    const toggleLavaFx = document.getElementById("toggleLavaFx");
    if (toggleLavaFx) {
      toggleLavaFx.addEventListener("click", () => {
        audio.unlock();
        audio.playUiClick();
        settings.lavaIntensity = settings.lavaIntensity === "intense" ? "normal" : "intense";
        saveSettings();
        syncSettingsUI();
      });
    }

    const btnResetScore = document.getElementById("btnResetScore");
    if (btnResetScore) {
      btnResetScore.addEventListener("click", () => {
        audio.unlock();
        audio.playUiClick();
        game.highScore = 0;
        try {
          localStorage.removeItem("moltenSlagHighScore");
        } catch {
          // Ignore storage errors
        }
        syncSettingsUI();
      });
    }

    renderLevelGrid();
    syncSettingsUI();
    setMenuPanel("home");
    syncMenuOverlay();
  }

  // ---------------------------------------------------------------------------
  // Main Game Loop Initialization
  // ---------------------------------------------------------------------------
  let lastTimestamp = 0;
  let fpsAccumulator = 0;
  let fpsFrames = 0;

  function gameLoop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const rawDt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    const dt = Math.min(rawDt, 0.05);

    fpsAccumulator += rawDt;
    fpsFrames++;
    if (fpsAccumulator >= 0.5) {
      game.fps = Math.round(fpsFrames / fpsAccumulator);
      fpsAccumulator = 0;
      fpsFrames = 0;
    }

    update(dt);
    render();
    window.requestAnimationFrame(gameLoop);
  }

  function init() {
    buildFoundryBackdrop();
    seedAmbientEmbers();
    seedLavaBubbles();
    bindEvents();
    bindMenuUI();
    window.requestAnimationFrame(gameLoop);
  }

  init();
})();
