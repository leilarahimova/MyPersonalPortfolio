"use strict";

(() => {
  const canvas = document.getElementById("gameCanvas");
  if (!canvas) return;

  const context = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const SKY_GRAVITY = 460;
  const SKY_FLAP_IMPULSE = 350;
  const SKY_MAX_RISE_SPEED = -400;
  const SKY_MIN_FLAP_SPEED = -280;
  const SKY_MAX_FALL_SPEED = 300;
  const BURROW_STATE = { IDLE: "idle", WALKING: "walking" };
  const STORE_KEY = "leylaHamGameSaveV1";
  const SETTINGS_KEY = "leylaHamGameSettingsV1";
  const views = {
    map: document.getElementById("mapView"),
    store: document.getElementById("storeView"),
    play: document.getElementById("playView"),
    complete: document.getElementById("completeView"),
    failed: document.getElementById("failedView")
  };
  const ui = {
    currency: document.getElementById("walletCurrency"),
    xp: document.getElementById("walletXp"),
    hearts: document.getElementById("walletHearts"),
    level: document.getElementById("walletLevel"),
    stage: document.getElementById("stageMessage"),
    objective: document.getElementById("objectiveText"),
    score: document.getElementById("levelScore"),
    joystick: document.getElementById("playJoystick"),
    stick: document.getElementById("playJoystickStick"),
    tapHint: document.getElementById("tapHint"),
    toast: document.getElementById("gameToast"),
    pause: document.getElementById("pauseScreen"),
    storeGrid: document.getElementById("storeGrid"),
    storeMessage: document.getElementById("storeMessage"),
    settings: document.getElementById("settingsDialog"),
    soundSetting: document.getElementById("soundSetting"),
    motionSetting: document.getElementById("motionSetting"),
    soundButton: document.getElementById("soundButton")
  };
  const spritePaths = {
    l1Stand: "hamstergame/sprites/l1-stand.png",
    l1Walk1: "hamstergame/sprites/l1-walk-1.png",
    l1Walk2: "hamstergame/sprites/l1-walk-2.png",
    l1Underground1: "hamstergame/sprites/l1-underground-1.png",
    l1Underground2: "hamstergame/sprites/l1-underground-2.png",
    burrowDoor: "hamstergame/sprites/burrow-door.png",
    rock: "hamstergame/sprites/hazard-rock.png",
    spikes: "hamstergame/sprites/hazard-spikes.png",
    bomb: "hamstergame/sprites/hazard-bomb.png",
    spider: "hamstergame/sprites/hazard-spider.png",
    ghost: "hamstergame/sprites/hazard-ghost.png",
    coin: "hamstergame/sprites/collect-coin.png",
    star: "hamstergame/sprites/collect-star.png",
    key: "hamstergame/sprites/collect-key.png",
    cheese: "hamstergame/sprites/collect-cheese.png",
    xp: "hamstergame/sprites/collect-xp.png",
    gem: "hamstergame/sprites/collect-gem.png",
    skyHamster: "hamstergame/sprites/sky-hamster.png",
    pipe: "hamstergame/sprites/sky-pipe.png",
    skyCloud: "hamstergame/sprites/sky-cloud.png",
    skyStar: "hamstergame/sprites/sky-star.png",
    harvestHamster: "hamstergame/sprites/harvest-hamster.png",
    harvestCoin: "hamstergame/sprites/harvest-coin.png",
    harvestStar: "hamstergame/sprites/harvest-star.png",
    harvestCorn: "hamstergame/sprites/harvest-corn.png",
    harvestWheat: "hamstergame/sprites/harvest-wheat.png",
    harvestCheese: "hamstergame/sprites/harvest-cheese.png",
    harvestGem: "hamstergame/sprites/harvest-gem.png",
    harvestRock: "hamstergame/sprites/harvest-rock.png",
    harvestCrate: "hamstergame/sprites/harvest-crate.png",
    harvestBall: "hamstergame/sprites/harvest-spikedball.png",
    storeCorn: "hamstergame/sprites/store-corn.png",
    storeWheat: "hamstergame/sprites/store-wheat.png",
    storeCheese: "hamstergame/sprites/store-cheese.png",
    storeSeedBowl: "hamstergame/sprites/store-seed-bowl.png",
    storeWheel: "hamstergame/sprites/store-wheel.png",
    storeTunnel: "hamstergame/sprites/store-tunnel.png",
    storeWaterBottle: "hamstergame/sprites/store-water-bottle.png",
    storePlayhouse: "hamstergame/sprites/store-playhouse.png"
  };
  const sprites = Object.fromEntries(Object.entries(spritePaths).map(([name, src]) => {
    const image = new Image();
    image.src = src;
    image.addEventListener("error", () => announce(`Game art failed to load: ${src}`), { once: true });
    return [name, image];
  }));
  const achievements = [
    { id: "first-dig", title: "First Dig", icon: "⛏️", hint: "Break your first dirt tile." },
    { id: "tunnel-expert", title: "Tunnel Expert", icon: "🪨", hint: "Clear 60 dirt tiles." },
    { id: "sky-hamster", title: "Sky Hamster", icon: "🪽", hint: "Finish Cloudberry Skies." },
    { id: "snack-hunter", title: "Snack Hunter", icon: "🌽", hint: "Catch 15 good harvests." },
    { id: "treasure-collector", title: "Treasure Collector", icon: "💎", hint: "Find a sparkling gem." },
    { id: "millionaire", title: "Hamstreuro Millionaire", icon: "🪙", hint: "Save one million Hamstreuro." }
  ];
  const products = [
    { id: "corn-snack", name: "Corn Treats", category: "food", price: 10, icon: "🌽", image: "storeCorn", detail: "A golden handful for a happy hamster." },
    { id: "wheat-bundle", name: "Wheat Bundle", category: "food", price: 15, icon: "🌾", image: "storeWheat", detail: "Freshly gathered from the meadow." },
    { id: "cheese-nibbles", name: "Cheese Nibbles", category: "food", price: 20, icon: "🧀", image: "storeCheese", detail: "A very serious snack-time favorite." },
    { id: "seed-bowl", name: "Seed Bowl", category: "food", price: 25, icon: "🥣", image: "storeSeedBowl", detail: "A little bowl with a lot of crunch." },
    { id: "flower-patch", name: "Flower Patch", category: "decor", price: 40, icon: "🌼", detail: "A cheerful corner for the burrow." },
    { id: "forest-tree", name: "Tiny Forest Tree", category: "decor", price: 65, icon: "🌲", detail: "A shady landmark for your map." },
    { id: "cozy-nest", name: "Cozy Nest", category: "decor", price: 80, icon: "🪹", detail: "Extra-soft resting quarters." },
    { id: "wooden-wheel", name: "Wooden Wheel", category: "accessory", price: 100, icon: "🎡", image: "storeWheel", detail: "A classic wheel for the home base." },
    { id: "cloud-wings", name: "Cloud Wings", category: "accessory", price: 125, icon: "🪽", detail: "A little extra lift for your explorer." },
    { id: "cave-helmet", name: "Cave Helmet", category: "accessory", price: 140, icon: "⛑️", detail: "For carefully planned underground trips." },
    { id: "play-tunnel", name: "Play Tunnel", category: "accessory", price: 250, icon: "🛝", image: "storeTunnel", detail: "A colourful tunnel for dashing through at home." },
    { id: "water-bottle-set", name: "Water Bottle Set", category: "accessory", price: 300, icon: "🚰", image: "storeWaterBottle", detail: "A fresh little drink station for the burrow." },
    { id: "hamster-playhouse", name: "Hamster Playhouse", category: "decor", price: 450, icon: "🏠", image: "storePlayhouse", detail: "A cosy little home with room to explore." },
    { id: "golden-star", name: "Golden Star", category: "collectible", price: 175, icon: "🌟", image: "star", detail: "A bright keepsake from a brave run." },
    { id: "crystal-gem", name: "Burrow Crystal", category: "collectible", price: 220, icon: "💎", image: "gem", detail: "A rare sparkle from below the garden." }
  ];
  const initialSave = {
    version: 1,
    hamstreuro: 0,
    xp: 0,
    unlockedLevel: 1,
    completedLevels: [],
    purchased: [],
    achievements: [],
    totalCollected: 0
  };
  let currentLevel = 0;
  let playing = false;
  let paused = false;
  let rafId = 0;
  let previousTime = 0;
  let elapsedTime = 0;
  let toastTimer = 0;
  let audioContext = null;
  let activePointer = null;
  let joystick = { x: 0, y: 0 };
  let session = null;
  let scene = null;
  let save = loadSave();
  const settings = loadSettings();
  let soundEnabled = settings.soundEnabled;
  let reducedMotion = settings.reducedMotion;
  document.documentElement.classList.toggle("reduced-motion", reducedMotion);

  function loadSave() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (!parsed || parsed.version !== 1) return { ...initialSave };
      return {
        ...initialSave,
        ...parsed,
        hamstreuro: Math.max(0, Number(parsed.hamstreuro) || 0),
        xp: Math.max(0, Number(parsed.xp) || 0),
        unlockedLevel: Math.max(1, Math.min(3, Number(parsed.unlockedLevel) || 1)),
        completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels.filter((n) => [1, 2, 3].includes(n)) : [],
        purchased: Array.isArray(parsed.purchased) ? parsed.purchased.filter((id) => products.some((item) => item.id === id)) : [],
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements.filter((id) => achievements.some((item) => item.id === id)) : [],
        totalCollected: Math.max(0, Number(parsed.totalCollected) || 0)
      };
    } catch (error) {
      announce("Saved progress could not be read. A fresh game is ready.");
      return { ...initialSave };
    }
  }

  function loadSettings() {
    try {
      const parsed = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{"soundEnabled":false,"reducedMotion":false}');
      return {
        soundEnabled: Boolean(parsed && parsed.soundEnabled),
        reducedMotion: Boolean(parsed && parsed.reducedMotion)
      };
    } catch (error) {
      announce("Game settings could not be read; default settings are active.");
      return { soundEnabled: false, reducedMotion: false };
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(save));
      updateWallet();
      updateMap();
      updateAchievements();
      return true;
    } catch (error) {
      announce("Progress could not be saved in this browser.");
      return false;
    }
  }

  function persistSettings() {
    reducedMotion = ui.motionSetting.checked;
    document.documentElement.classList.toggle("reduced-motion", reducedMotion);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        soundEnabled,
        reducedMotion
      }));
    } catch (error) {
      announce("Game settings could not be saved in this browser.");
    }
  }

  function updateWallet() {
    ui.currency.textContent = save.hamstreuro.toLocaleString();
    ui.xp.textContent = save.xp.toLocaleString();
    ui.hearts.textContent = String(session ? session.hearts : 3);
    ui.level.textContent = currentLevel ? `Level ${currentLevel}` : "Map";
    ui.soundButton.textContent = soundEnabled ? "🔊" : "🔇";
    ui.soundButton.setAttribute("aria-pressed", String(soundEnabled));
    ui.soundButton.setAttribute("aria-label", soundEnabled ? "Turn sound off" : "Turn sound on");
  }

  function updateMap() {
    document.querySelectorAll("[data-open-level]").forEach((button) => {
      const level = Number(button.dataset.openLevel);
      const state = button.querySelector("[data-level-state]");
      const complete = save.completedLevels.includes(level);
      const unlocked = level <= save.unlockedLevel;
      button.disabled = !unlocked;
      button.classList.toggle("is-completed", complete);
      button.classList.toggle("is-unlocked", unlocked);
      state.textContent = complete ? "✓ TRAIL EXPLORED" : unlocked ? "✦ ENTER THE BURROW" : "VEILED BY FOG";
      button.setAttribute("aria-label", `Level ${level}, ${complete ? "completed" : unlocked ? "unlocked" : "locked"}`);
    });
  }

  function updateAchievements() {
    const list = document.getElementById("achievementList");
    list.replaceChildren();
    achievements.forEach((achievement) => {
      const li = document.createElement("li");
      const earned = save.achievements.includes(achievement.id);
      li.classList.toggle("is-earned", earned);
      li.title = achievement.hint;
      li.textContent = `${earned ? achievement.icon : "🔒"} ${achievement.title}`;
      list.appendChild(li);
    });
  }

  function awardAchievement(id) {
    if (save.achievements.includes(id)) return;
    const item = achievements.find((achievement) => achievement.id === id);
    if (!item) return;
    save.achievements.push(id);
    persist();
    announce(`${item.icon} Achievement unlocked: ${item.title}`);
    playSound(740);
  }

  function announce(message) {
    const toast = document.getElementById("gameToast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2300);
  }

  function showView(name) {
    Object.entries(views).forEach(([key, element]) => {
      element.hidden = key !== name;
    });
    if (name === "map") {
      currentLevel = 0;
      ui.level.textContent = "Map";
      ui.hearts.textContent = "3";
      updateMap();
      updateAchievements();
    } else {
      ui.level.textContent = currentLevel ? `Level ${currentLevel}` : "Map";
    }
  }

  function drawSprite(name, x, y, width, height, alpha) {
    const image = sprites[name];
    if (!image || !image.complete || !image.naturalWidth) return false;
    context.save();
    if (alpha !== undefined) context.globalAlpha = alpha;
    context.drawImage(image, x, y, width, height);
    context.restore();
    return true;
  }

  function drawSpriteMirrored(name, x, y, width, height, alpha) {
    const image = sprites[name];
    if (!image || !image.complete || !image.naturalWidth) return false;
    context.save();
    if (alpha !== undefined) context.globalAlpha = alpha;
    context.translate(x + width, y);
    context.scale(-1, 1);
    context.drawImage(image, 0, 0, width, height);
    context.restore();
    return true;
  }

  function startLevel(level) {
    if (level > save.unlockedLevel) {
      announce("Finish the previous trail to unlock this level.");
      return;
    }
    window.cancelAnimationFrame(rafId);
    currentLevel = level;
    elapsedTime = 0;
    previousTime = 0;
    paused = false;
    playing = true;
    session = { hearts: 3, coins: 0, xp: 0, bonuses: 0, score: 0, dug: 0, caught: 0, lastHit: -10 };
    joystick = { x: 0, y: 0 };
    resetJoystick();
    ui.pause.hidden = true;
    document.getElementById("levelKicker").textContent = `LEVEL ${level}`;
    document.getElementById("levelName").textContent = ["", "Burrow Below", "Cloudberry Skies", "Harvest Hop"][level];
    ui.tapHint.hidden = level !== 2;
    ui.joystick.hidden = level === 2;
    ui.objective.textContent = [
      "",
      "Use the joystick or Arrow/WASD to dig. Follow the glimmers to the key and old root door.",
      "Space or tap to flap. Collect stars in the pipe gaps for Hamstreuro and XP.",
      "Use the joystick or Arrow/WASD to catch 15 good harvests."
    ][level];
    ui.score.textContent = level === 2 ? "Stars: 0 · Gates: 0 / 8" : level === 3 ? "Harvests: 0 / 15" : "Bonuses: 0";
    ui.stage.textContent = level === 2 ? "Tap or press Space to flap!" : level === 1 ? "A faint glimmer marks the first hidden room." : "Catch the good things. Keep clear of the rest!";
    scene = createScene(level);
    showView("play");
    updateWallet();
    canvas.focus({ preventScroll: true });
    rafId = window.requestAnimationFrame(frame);
  }

  function createScene(level) {
    if (level === 1) {
      const terrain = createBurrowTerrain();
      return {
        player: { x: 480, y: 126, radius: 21, direction: 1, state: BURROW_STATE.IDLE, animationTime: 0 },
        ...terrain, particles: [], pickups: [], items: [
          { type: "key", x: 160, y: 270, value: 1 },
          { type: "coin", x: 340, y: 200, value: 4 },
          { type: "star", x: 510, y: 307, value: 8 },
          { type: "xp", x: 180, y: 437, value: 12 },
          { type: "cheese", x: 680, y: 396, value: 6 },
          { type: "gem", x: 765, y: 320, value: 18 },
          { type: "gem", x: 92, y: 510, value: 24, secret: true }
        ],
        hazards: [
          { type: "rock", x: 98, y: 365, radius: 25 },
          { type: "bomb", x: 580, y: 428, radius: 22 },
          { type: "spikes", x: 355, y: 483, radius: 28 },
          { type: "ghost", x: 630, y: 246, radius: 24 },
          { type: "spider", x: 407, y: 403, radius: 24 }
        ],
        hasKey: false,
        digCount: 0,
        hitCooldown: 0,
        doorOpenTime: 0,
        leaving: false,
        exitTimer: 0
      };
    }
    if (level === 2) {
      const gates = [];
      for (let i = 0; i < 8; i += 1) {
        const gapY = 105 + Math.random() * 190;
        const gap = 250;
        gates.push({
          x: 1020 + i * 320,
          gapY,
          gap,
          starY: gapY + 45 + Math.random() * (gap - 90),
          item: "skyStar",
          taken: false,
          passed: false
        });
      }
      return {
        player: { x: 226, y: 300, vy: 0, rotation: 0, radius: 25 },
        gates,
        scroll: 0, score: 0, started: false, skyBonuses: 0
      };
    }
    return {
      player: { x: 480, y: 523, radius: 27, direction: 1, vx: 0 },
      falling: [],
      spawnIn: .5,
      collected: 0,
      hitCooldown: 0,
      timer: 75,
      fieldOffset: 0
    };
  }

  function frame(timestamp) {
    if (!playing) return;
    const delta = previousTime ? Math.min((timestamp - previousTime) / 1000, .04) : 0;
    previousTime = timestamp;
    if (!paused) {
      elapsedTime += delta;
      if (currentLevel === 1) updateBurrow(delta);
      if (currentLevel === 2) updateSky(delta);
      if (currentLevel === 3) updateHarvest(delta);
    }
    renderScene();
    rafId = window.requestAnimationFrame(frame);
  }

  function createBurrowTerrain() {
    const cellSize = 4;
    const cols = W / cellSize;
    const rows = H / cellSize;
    const dirt = new Uint8Array(cols * rows);
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const surface = 38 + Math.sin(x * .045) * 1.4 + Math.sin(x * .013) * 1.8;
        if (y >= surface) dirt[y * cols + x] = 1;
      }
    }

    const soilCanvas = document.createElement("canvas");
    soilCanvas.width = W;
    soilCanvas.height = H;
    const soil = soilCanvas.getContext("2d");
    const ground = soil.createLinearGradient(0, 144, 0, H);
    ground.addColorStop(0, "#b47a45");
    ground.addColorStop(.24, "#95603a");
    ground.addColorStop(1, "#70482f");
    soil.fillStyle = ground;
    soil.beginPath();
    soil.moveTo(0, 154);
    for (let x = 0; x <= W; x += 24) {
      soil.lineTo(x, 152 + Math.sin(x * .018) * 5 + Math.sin(x * .051) * 2);
    }
    soil.lineTo(W, H);
    soil.lineTo(0, H);
    soil.closePath();
    soil.fill();
    for (let y = 170; y < H; y += 15) {
      for (let x = 8; x < W; x += 19) {
        const seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const random = seed - Math.floor(seed);
        soil.fillStyle = random > .72 ? "rgba(231,184,121,.18)" : "rgba(62,39,26,.12)";
        soil.beginPath();
        soil.ellipse(x + random * 11, y + random * 8, 1.3 + random * 2, .8 + random * 1.2, random, 0, Math.PI * 2);
        soil.fill();
      }
    }
    soil.fillStyle = "#81945c";
    soil.fillRect(0, 144, W, 13);
    soil.fillStyle = "#a9b878";
    soil.fillRect(0, 144, W, 4);
    for (let x = 7; x < W; x += 25) {
      soil.strokeStyle = x % 2 ? "#74894f" : "#91a66a";
      soil.lineWidth = 2;
      soil.beginPath();
      soil.moveTo(x, 149);
      soil.quadraticCurveTo(x + 4, 141, x + 7, 139 + (x % 3) * 2);
      soil.stroke();
    }

    return { cellSize, cols, rows, dirt, soilCanvas };
  }

  function carveBurrowAt(terrain, x, y, radius) {
    const cellSize = terrain.cellSize;
    const minX = Math.max(0, Math.floor((x - radius - 4) / cellSize));
    const maxX = Math.min(terrain.cols - 1, Math.ceil((x + radius + 4) / cellSize));
    const minY = Math.max(0, Math.floor((y - radius - 4) / cellSize));
    const maxY = Math.min(terrain.rows - 1, Math.ceil((y + radius + 4) / cellSize));
    for (let row = minY; row <= maxY; row += 1) {
      for (let col = minX; col <= maxX; col += 1) {
        const dx = (col + .5) * cellSize - x;
        const dy = (row + .5) * cellSize - y;
        const angle = Math.atan2(dy, dx);
        const edge = radius * (1 + .1 * Math.sin(angle * 4 + x * .027 + y * .019) + .05 * Math.sin(angle * 7 - y * .031));
        if (dx * dx + dy * dy < edge * edge) terrain.dirt[row * terrain.cols + col] = 0;
      }
    }

    const soil = terrain.soilCanvas.getContext("2d");
    soil.save();
    soil.globalCompositeOperation = "destination-out";
    soil.beginPath();
    for (let i = 0; i <= 36; i += 1) {
      const angle = i / 36 * Math.PI * 2;
      const edge = radius * (1 + .1 * Math.sin(angle * 4 + x * .027 + y * .019) + .05 * Math.sin(angle * 7 - y * .031));
      const px = x + Math.cos(angle) * edge;
      const py = y + Math.sin(angle) * edge * .94;
      if (i === 0) soil.moveTo(px, py);
      else soil.lineTo(px, py);
    }
    soil.closePath();
    soil.fill();
    soil.restore();
  }

  function isDirtAt(x, y) {
    const col = Math.floor(x / scene.cellSize);
    const row = Math.floor(y / scene.cellSize);
    return col >= 0 && row >= 0 && col < scene.cols && row < scene.rows &&
      scene.dirt[row * scene.cols + col] === 1;
  }

  function digNear(x, y) {
    const p = scene.player;
    const radius = 42;
    let cleared = 0;
    const cellSize = scene.cellSize;
    const minX = Math.max(0, Math.floor((x - radius - 4) / cellSize));
    const maxX = Math.min(scene.cols - 1, Math.ceil((x + radius + 4) / cellSize));
    const minY = Math.max(0, Math.floor((y - radius - 4) / cellSize));
    const maxY = Math.min(scene.rows - 1, Math.ceil((y + radius + 4) / cellSize));
    for (let row = minY; row <= maxY; row += 1) {
      for (let col = minX; col <= maxX; col += 1) {
        const index = row * scene.cols + col;
        if (!scene.dirt[index]) continue;
        const dx = (col + .5) * cellSize - x;
        const dy = (row + .5) * cellSize - y;
        const angle = Math.atan2(dy, dx);
        const edge = radius * (1 + .1 * Math.sin(angle * 4 + x * .027 + y * .019) + .05 * Math.sin(angle * 7 - y * .031));
        if (dx * dx + dy * dy >= edge * edge) continue;
        scene.dirt[index] = 0;
        cleared += 1;
      }
    }
    if (!cleared) return 0;
    carveBurrowAt(scene, x, y, radius);
    const debrisCount = Math.min(12, Math.ceil(cleared / 12));
    for (let i = 0; i < debrisCount; i += 1) {
      scene.particles.push({
        kind: i % 4 === 0 ? "dust" : "soil",
        x: x + (Math.random() - .5) * 30,
        y: y + (Math.random() - .5) * 28,
        vx: (Math.random() - .5) * 95,
        vy: -25 - Math.random() * 90,
        life: .38 + Math.random() * .38,
        maxLife: .76,
        size: 2 + Math.random() * 4,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - .5) * 8,
        color: ["#bd8b52", "#d0a16a", "#885638"][i % 3]
      });
    }
    scene.digCount += Math.max(1, Math.floor(cleared / 14));
    session.dug += Math.max(1, Math.floor(cleared / 14));
    session.score += Math.max(1, Math.floor(cleared / 14));
    if (!save.achievements.includes("first-dig")) awardAchievement("first-dig");
    if (scene.digCount >= 60) awardAchievement("tunnel-expert");
    if (scene.digCount % 10 < Math.max(1, Math.floor(cleared / 14))) playSound(210);
    ui.score.textContent = `Dirt cleared: ${scene.digCount}`;
    return cleared;
  }

  function burrowTouchesDirt(x, y) {
    const radius = scene.player.radius - 3;
    if (isDirtAt(x, y)) return true;
    for (let sample = 0; sample < 8; sample += 1) {
      const angle = sample * Math.PI / 4;
      if (isDirtAt(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius)) return true;
    }
    return false;
  }

  function updateBurrow(dt) {
    if (scene.leaving) {
      scene.exitTimer += dt;
      const p = scene.player;
      const progress = Math.min(1, dt * 3.2);
      p.x += (855 - p.x) * progress;
      p.y += (525 - p.y) * progress;
      p.direction = -1;
      setBurrowState(p, BURROW_STATE.WALKING, dt);
      scene.particles = scene.particles.filter((particle) => {
        particle.life -= dt;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vy += 90 * dt;
        particle.rotation += particle.spin * dt;
        return particle.life > 0;
      });
      if (scene.exitTimer >= (reducedMotion ? .18 : .82)) completeLevel();
      return;
    }
    const p = scene.player;
    scene.doorOpenTime = scene.hasKey ? Math.min(1, scene.doorOpenTime + dt / .6) : 0;
    const input = readDirection();
    const moving = Math.hypot(input.x, input.y) > .12;
    const speed = 180;
    const oldX = p.x;
    const oldY = p.y;
    const nextX = clamp(p.x + input.x * speed * dt, p.radius, W - p.radius);
    const nextY = clamp(p.y + input.y * speed * dt, p.radius, H - p.radius);
    if (Math.abs(input.x) > .12) p.direction = input.x < 0 ? -1 : 1;
    let dug = 0;
    if (moving && nextY > 152 && burrowTouchesDirt(nextX, nextY)) {
      dug = digNear(nextX, nextY);
    }
    if (!burrowTouchesDirt(nextX, p.y)) p.x = nextX;
    if (!burrowTouchesDirt(p.x, nextY)) p.y = nextY;
    if (p.y < 152) p.y = Math.min(nextY, 152);
    const moved = distance(oldX, oldY, p.x, p.y) > .1;
    const nextState = moved ? BURROW_STATE.WALKING : BURROW_STATE.IDLE;
    setBurrowState(p, nextState, dt);

    if (moving && (moved || dug)) {
      scene.particles = scene.particles.filter((particle) => {
        particle.life -= dt;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vy += 90 * dt;
        particle.rotation += particle.spin * dt;
        return particle.life > 0;
      });
    } else {
      scene.particles.length = 0;
    }
    scene.pickups = scene.pickups.filter((pickup) => {
      pickup.life -= dt;
      pickup.y -= 24 * dt;
      return pickup.life > 0;
    });
    scene.hitCooldown = Math.max(0, scene.hitCooldown - dt);
    collectBurrowItems();
    for (const hazard of scene.hazards) {
      if (distance(p.x, p.y, hazard.x, hazard.y) < p.radius + hazard.radius - 5) {
        takeHit(hazard.type);
        break;
      }
    }
    if (scene.hasKey && distance(p.x, p.y, 855, 535) < 70) {
      scene.leaving = true;
      scene.exitTimer = 0;
      ui.stage.textContent = "The old root door opens. Follow the golden light!";
      for (let i = 0; i < 16; i += 1) {
        scene.particles.push({
          kind: "dust",
          x: 855 + (Math.random() - .5) * 70,
          y: 525 + (Math.random() - .5) * 70,
          vx: (Math.random() - .5) * 80,
          vy: -25 - Math.random() * 65,
          life: .5 + Math.random() * .45,
          maxLife: .95,
          size: 2 + Math.random() * 5,
          rotation: 0,
          spin: 0,
          color: "#f4d18c"
        });
      }
      playSound(780);
    }
  }

  function setBurrowState(player, state, dt) {
    if (state === BURROW_STATE.IDLE) {
      player.state = state;
      player.animationTime = 0;
      return;
    }
    if (player.state === state) player.animationTime += dt;
    else {
      player.state = state;
      player.animationTime = 0;
    }
  }

  function collectBurrowItems() {
    scene.items = scene.items.filter((item) => {
      if (isDirtAt(item.x, item.y) ||
          distance(scene.player.x, scene.player.y, item.x, item.y) > 34) return true;
      scene.pickups.push({ x: item.x, y: item.y, life: .65, type: item.type });
      if (item.type === "key") {
        scene.hasKey = true;
        session.bonuses += 1;
        ui.stage.textContent = "Key found! The exit door is open.";
        announce("The key hums softly—the old root door is awake!");
        playSound(620);
      } else if (item.type === "xp") {
        awardXp(item.value);
        session.bonuses += 1;
      } else {
        awardCurrency(item.value, item.type === "gem" ? "Treasure gem" : item.type === "cheese" ? "Cheese bonus" : "Burrow bonus");
        session.bonuses += 1;
        if (item.type === "gem") awardAchievement("treasure-collector");
      }
      session.score += 1;
      if (item.secret) announce("Secret pocket found! A hidden crystal was waiting here.");
      ui.score.textContent = `Bonuses: ${session.bonuses}`;
      playSound(480 + session.bonuses * 35);
      return false;
    });
  }

  function takeHit(hazard) {
    if (scene.hitCooldown > 0) return;
    scene.hitCooldown = 1.1;
    session.hearts = Math.max(0, session.hearts - 1);
    updateWallet();
    announce(`Ouch! Watch for the ${hazard}. ${session.hearts} heart${session.hearts === 1 ? "" : "s"} left.`);
    playSound(130);
    if (currentLevel === 1) {
      scene.player.x = 480;
      scene.player.y = Math.max(110, scene.player.y - 28);
    }
    if (!session.hearts) failLevel("Out of hearts! The burrow trail is still there—try again.");
  }

  function updateSky(dt) {
    const s = scene;
    if (s.started) {
      s.scroll += 205 * dt;
      s.player.vy = clamp(s.player.vy + SKY_GRAVITY * dt, SKY_MAX_RISE_SPEED, SKY_MAX_FALL_SPEED);
      s.player.y += s.player.vy * dt;
      const targetRotation = clamp(s.player.vy / 780, -.34, .48);
      s.player.rotation += (targetRotation - s.player.rotation) * Math.min(1, dt * 5);
      for (const gate of s.gates) {
        const x = gate.x - s.scroll;
        if (!gate.taken && Math.abs(x + 46 - s.player.x) < 38 &&
            Math.abs(s.player.y - gate.starY) < 38) {
          gate.taken = true;
          s.skyBonuses += 1;
          awardCurrency(8, "Sky star");
          awardXp(8);
          session.bonuses += 1;
          ui.score.textContent = `Stars: ${s.skyBonuses} · Gates: ${s.score} / 8`;
          playSound(680);
        }
        if (!gate.passed && x + 96 < s.player.x) {
          gate.passed = true;
          s.score += 1;
          session.score = s.score;
          ui.score.textContent = `Stars: ${s.skyBonuses} · Gates: ${s.score} / 8`;
          if (s.score >= 8) {
            completeLevel();
            return;
          }
        }
        if (x < s.player.x + 22 && x + 76 > s.player.x - 22 &&
            (s.player.y - s.player.radius < gate.gapY ||
             s.player.y + s.player.radius > gate.gapY + gate.gap)) {
          failLevel("A cloud pipe clipped your wings. Give the sky another try.");
          return;
        }
      }
      if (s.player.y < 30) {
        s.player.y = 30;
        s.player.vy = Math.max(0, s.player.vy * .24);
      } else if (s.player.y > H - 30) {
        s.player.y = H - 30;
        s.player.vy = Math.min(0, s.player.vy * .24);
      }
    }
  }

  function flap() {
    if (!playing || paused || currentLevel !== 2 || !scene) return;
    scene.started = true;
    scene.player.vy = clamp(
      scene.player.vy - SKY_FLAP_IMPULSE,
      SKY_MAX_RISE_SPEED,
      SKY_MIN_FLAP_SPEED
    );
    ui.tapHint.hidden = true;
    ui.stage.textContent = "Nice and steady—collect the stars as you pass!";
    playSound(370);
  }

  function updateHarvest(dt) {
    const s = scene;
    s.timer -= dt;
    if (!reducedMotion) s.fieldOffset += 22 * dt;
    s.hitCooldown = Math.max(0, s.hitCooldown - dt);
    const input = readDirection();
    const targetVelocity = input.x * 310;
    const response = Math.abs(input.x) > .12 ? 15 : 19;
    s.player.vx += (targetVelocity - s.player.vx) * Math.min(1, response * dt);
    s.player.x = clamp(s.player.x + s.player.vx * dt, 40, W - 40);
    if ((s.player.x === 40 && s.player.vx < 0) || (s.player.x === W - 40 && s.player.vx > 0)) s.player.vx = 0;
    if (Math.abs(input.x) > .12) s.player.direction = input.x < 0 ? -1 : 1;
    s.spawnIn -= dt;
    if (s.spawnIn <= 0) {
      const bad = Math.random() < .32;
      const goodTypes = [
        ["harvestCoin", 5, 3], ["harvestCorn", 8, 4], ["harvestCheese", 7, 5],
        ["harvestWheat", 8, 4], ["harvestGem", 18, 12], ["harvestStar", 10, 7]
      ];
      const badTypes = [["harvestBall", "spiked ball"], ["harvestRock", "rock"], ["harvestCrate", "crate"]];
      const picked = (bad ? badTypes[Math.floor(Math.random() * badTypes.length)] : goodTypes[Math.floor(Math.random() * goodTypes.length)]);
      s.falling.push({
        image: picked[0],
        reward: bad ? 0 : picked[1],
        xp: bad ? 0 : picked[2],
        bad,
        x: 45 + Math.random() * (W - 90),
        y: -50,
        size: bad ? 54 : 40,
        speed: 115 + Math.random() * 75 + Math.min(120, s.collected * 5)
      });
      s.spawnIn = Math.max(.32, .78 - s.collected * .012);
    }

    s.falling = s.falling.filter((item) => {
      item.y += item.speed * dt;
      if (distance(s.player.x, s.player.y, item.x, item.y) < s.player.radius + item.size * .32) {
        if (item.bad) takeHit(item.image.replace("harvest", "").toLowerCase());
        else {
          s.collected += 1;
          session.caught = s.collected;
          session.bonuses += 1;
          session.score = s.collected;
          awardCurrency(item.reward, "Harvest bonus");
          awardXp(item.xp);
          if (item.image === "harvestGem") awardAchievement("treasure-collector");
          if (s.collected >= 15) {
            awardAchievement("snack-hunter");
            completeLevel();
          }
          ui.score.textContent = `Harvests: ${s.collected} / 15`;
          playSound(560);
        }
        return false;
      }
      return item.y < H + 55;
    });
    if (s.timer <= 0 && playing) failLevel("The harvest basket is empty for now. Take another run at it.");
  }

  function completeLevel() {
    if (!playing) return;
    playing = false;
    paused = false;
    window.cancelAnimationFrame(rafId);
    resetJoystick();
    const completionBonus = 60 + currentLevel * 20;
    awardCurrency(completionBonus, "Level completion bonus");
    awardXp(25 + currentLevel * 10);
    if (!save.completedLevels.includes(currentLevel)) save.completedLevels.push(currentLevel);
    if (currentLevel < 3) save.unlockedLevel = Math.max(save.unlockedLevel, currentLevel + 1);
    if (currentLevel === 2) awardAchievement("sky-hamster");
    persist();
    updateWallet();
    document.getElementById("completeHamster").src = currentLevel === 1 ? spritePaths.l1Stand : "hamster/staying hamster.png";
    document.getElementById("completeTitle").textContent = ["", "Burrow explored!", "Sky trail complete!", "Harvest gathered!"][currentLevel];
    document.getElementById("completeCopy").textContent = currentLevel === 3
      ? "Every treat was caught and the little harvest is safe."
      : "Your tiny explorer found the way through. New paths are waiting on the map.";
    document.getElementById("rewardXp").textContent = `+${session.xp}`;
    document.getElementById("rewardCoins").textContent = `+${session.coins}`;
    document.getElementById("rewardBonuses").textContent = String(session.bonuses);
    const nextButton = document.getElementById("nextLevelButton");
    nextButton.hidden = currentLevel >= 3;
    nextButton.textContent = currentLevel === 3 ? "Adventure complete" : `Next level ${currentLevel + 1} →`;
    showView("complete");
    playSound(820);
  }

  function failLevel(message) {
    if (!playing) return;
    playing = false;
    paused = false;
    window.cancelAnimationFrame(rafId);
    resetJoystick();
    updateWallet();
    document.getElementById("failedHamster").src = currentLevel === 1 ? spritePaths.l1Underground1 : "hamster/staying hamster.png";
    document.getElementById("failedCopy").textContent = message;
    showView("failed");
  }

  function renderScene() {
    if (!scene) return;
    context.clearRect(0, 0, W, H);
    if (currentLevel === 1) drawBurrow();
    else if (currentLevel === 2) drawSky();
    else if (currentLevel === 3) drawHarvest();
  }

  function drawBurrow() {
    const p = scene.player;
    const surface = context.createLinearGradient(0, 0, 0, 220);
    surface.addColorStop(0, "#f5e8cb");
    surface.addColorStop(.68, "#e7d0a6");
    surface.addColorStop(1, "#6d5139");
    context.fillStyle = surface;
    context.fillRect(0, 0, W, H);
    const caveShade = context.createLinearGradient(0, 160, 0, H);
    caveShade.addColorStop(0, "rgba(102,68,44,.12)");
    caveShade.addColorStop(.32, "rgba(51,39,31,.45)");
    caveShade.addColorStop(1, "rgba(35,31,29,.82)");
    context.fillStyle = caveShade;
    context.fillRect(0, 154, W, H - 154);
    for (let x = 34; x < W; x += 116) {
      const rootY = 156 + (x % 5) * 8;
      context.strokeStyle = "rgba(117,91,55,.21)";
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x, 145);
      context.bezierCurveTo(x + 15, rootY + 25, x - 8, rootY + 58, x + 7, rootY + 81);
      context.stroke();
    }
    const lantern = context.createRadialGradient(p.x, p.y, 14, p.x, p.y, 235);
    lantern.addColorStop(0, "rgba(255,222,157,.16)");
    lantern.addColorStop(1, "rgba(255,211,137,0)");
    context.fillStyle = lantern;
    context.fillRect(0, 144, W, H - 144);
    context.drawImage(scene.soilCanvas, 0, 0);

    scene.hazards.forEach((hazard) => {
      const covered = isDirtAt(hazard.x, hazard.y);
      context.fillStyle = covered ? "rgba(45,31,20,.2)" : "rgba(45,31,20,.13)";
      context.beginPath();
      context.ellipse(hazard.x, hazard.y + 16, 22, 7, 0, 0, Math.PI * 2);
      context.fill();
      drawSprite(hazard.type, hazard.x - 27, hazard.y - 25, 54, 50, covered ? .94 : 1);
    });
    scene.items.forEach((item) => {
      const covered = isDirtAt(item.x, item.y);
      const bob = covered || reducedMotion ? 0 : Math.sin(elapsedTime * 3.2 + item.x) * 3;
      const halo = covered ? 18 : 22 + Math.sin(elapsedTime * 4 + item.y) * 3;
      context.fillStyle = item.secret
        ? covered ? "rgba(113,211,211,.17)" : "rgba(113,211,211,.13)"
        : covered ? "rgba(255,231,171,.2)" : "rgba(255,231,171,.13)";
      context.beginPath();
      context.arc(item.x, item.y + bob, halo, 0, Math.PI * 2);
      context.fill();
      drawSprite(item.type, item.x - 17, item.y - 19 + bob, 34, 38);
      if (item.type === "key" && !scene.hasKey) {
        context.strokeStyle = "rgba(255,239,165,.68)";
        context.lineWidth = 2;
        context.beginPath();
        context.arc(item.x, item.y + bob, 26 + Math.sin(elapsedTime * 4) * 4, 0, Math.PI * 2);
        context.stroke();
      }
    });
    if (scene.hasKey) {
      const doorReveal = reducedMotion ? 1 : clamp(scene.doorOpenTime, 0, 1);
      const doorGlow = context.createRadialGradient(855, 520, 6, 855, 520, 115);
      doorGlow.addColorStop(0, `rgba(255,218,132,${.16 + doorReveal * .38})`);
      doorGlow.addColorStop(1, "rgba(255,218,132,0)");
      context.fillStyle = doorGlow;
      context.fillRect(735, 405, 240, 205);
      drawSprite("burrowDoor", 792, 460, 130, 110, doorReveal);
    }
    else {
      context.fillStyle = "#563c2b";
      context.beginPath();
      context.moveTo(808, 565);
      context.lineTo(808, 516);
      context.quadraticCurveTo(808, 474, 852, 474);
      context.quadraticCurveTo(896, 474, 896, 516);
      context.lineTo(896, 565);
      context.closePath();
      context.fill();
      context.fillStyle = "#d5ab66";
      context.beginPath();
      context.moveTo(818, 565);
      context.lineTo(818, 517);
      context.quadraticCurveTo(818, 486, 852, 486);
      context.quadraticCurveTo(886, 486, 886, 517);
      context.lineTo(886, 565);
      context.closePath();
      context.fill();
      context.fillStyle = "#5b3e28";
      context.beginPath();
      context.arc(873, 527, 4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#fff1bd";
      context.font = "bold 15px Georgia";
      context.textAlign = "center";
      context.fillText("SEALED", 852, 587);
    }

    scene.particles.forEach((particle) => {
      const alpha = clamp(particle.life / particle.maxLife, 0, 1);
      context.globalAlpha = alpha;
      if (particle.kind === "dust") {
        context.fillStyle = "rgba(244,215,169,.72)";
        context.beginPath();
        context.arc(particle.x, particle.y, particle.size * (1.7 - alpha * .5), 0, Math.PI * 2);
        context.fill();
      } else {
        context.save();
        context.translate(particle.x, particle.y);
        context.rotate(particle.rotation);
        context.fillStyle = particle.color;
        context.beginPath();
        context.moveTo(-particle.size, -particle.size * .6);
        context.lineTo(particle.size * .8, -particle.size);
        context.lineTo(particle.size, particle.size * .7);
        context.lineTo(-particle.size * .4, particle.size);
        context.closePath();
        context.fill();
        context.restore();
      }
      context.globalAlpha = 1;
    });
    scene.pickups.forEach((pickup) => {
      const alpha = clamp(pickup.life / .65, 0, 1);
      context.globalAlpha = alpha;
      context.strokeStyle = pickup.type === "gem" ? "#a4e7df" : "#ffe7a4";
      context.lineWidth = 2;
      context.beginPath();
      context.arc(pickup.x, pickup.y, 16 + (1 - alpha) * 21, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = "#fff5cf";
      context.font = "bold 17px Georgia";
      context.textAlign = "center";
      context.fillText("+", pickup.x, pickup.y - 18);
      context.globalAlpha = 1;
    });
    drawBurrowHamster(p);
    if (p.y >= 152) {
      context.fillStyle = "rgba(42,31,23,.28)";
      context.beginPath();
      context.ellipse(p.x, p.y + 22, 24, 6, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawBurrowHamster(player) {
    const walking = player.state === BURROW_STATE.WALKING;
    const frame = walking && !reducedMotion ? Math.floor(player.animationTime * 6) % 2 : 0;
    const sprite = walking ? frame ? "l1Walk2" : "l1Walk1" : "l1Stand";
    const width = walking ? 69 : 68;
    const height = walking ? 72 : 74;
    drawSpriteCentered(sprite, player.x, player.y, width, height, player.direction < 0);
  }

  function drawSpriteCentered(name, centerX, centerY, maxWidth, maxHeight, mirrored = false) {
    const image = sprites[name];
    if (!image || !image.complete || !image.naturalWidth) return false;
    const scale = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    const x = centerX - width / 2;
    const y = centerY - height / 2;
    return mirrored
      ? drawSpriteMirrored(name, x, y, width, height)
      : drawSprite(name, x, y, width, height);
  }

  function drawSky() {
    const s = scene;
    const sky = context.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#9ed5e4");
    sky.addColorStop(.58, "#c8e7e5");
    sky.addColorStop(1, "#f8e9c4");
    context.fillStyle = sky;
    context.fillRect(0, 0, W, H);
    context.fillStyle = "rgba(255,251,231,.72)";
    context.beginPath();
    context.arc(800, 90, 47, 0, Math.PI * 2);
    context.fill();
    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 250 - s.scroll * .18) % (W + 300) + W + 300) % (W + 300) - 120;
      const y = 85 + (i % 3) * 105;
      drawSprite("skyCloud", x, y, 132, 65, .72);
    }
    context.fillStyle = "#9bb785";
    context.beginPath();
    context.moveTo(0, 520);
    context.quadraticCurveTo(180, 445, 330, 520);
    context.quadraticCurveTo(540, 440, 720, 520);
    context.quadraticCurveTo(845, 458, 960, 505);
    context.lineTo(960, 600);
    context.lineTo(0, 600);
    context.fill();
    for (const gate of s.gates) {
      const x = gate.x - s.scroll;
      if (x > W + 110 || x < -110) continue;
      const upperHeight = gate.gapY;
      const lowerTop = gate.gapY + gate.gap;
      drawPipe(x, 0, 78, upperHeight, true);
      drawPipe(x, lowerTop, 78, H - lowerTop, false);
      if (!gate.taken) drawSprite(gate.item, x + 17, gate.starY - 21, 42, 42);
    }
    const wingLift = reducedMotion || !s.started ? 0 : Math.sin(elapsedTime * 12) * 2.5;
    context.save();
    context.translate(s.player.x, s.player.y + wingLift);
    if (!reducedMotion) context.rotate(s.player.rotation);
    drawSprite("skyHamster", -36, -34, 72, 68);
    context.restore();
    context.fillStyle = "#70543c";
    context.font = "bold 16px Trebuchet MS";
    context.textAlign = "right";
    context.fillText(`STARS ${s.skyBonuses}  ·  GATES ${s.score} / 8`, W - 24, 34);
  }

  function drawPipe(x, y, width, height, upper) {
    if (height <= 0) return;
    const image = sprites.pipe;
    if (image && image.complete && image.naturalWidth) {
      context.save();
      if (upper) {
        context.drawImage(image, x, y, width, height);
      } else {
        context.translate(x + width, y + height);
        context.scale(-1, -1);
        context.drawImage(image, 0, 0, width, height);
      }
      context.restore();
      return;
    }
    context.fillStyle = "#78c933";
    context.fillRect(x + 9, y, width - 18, height);
    context.fillRect(x, upper ? height - 31 : y, width, 31);
  }

  function drawHarvest() {
    const s = scene;
    const sky = context.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#f5e7c7");
    sky.addColorStop(.7, "#e8d7b6");
    sky.addColorStop(1, "#c8ae7e");
    context.fillStyle = sky;
    context.fillRect(0, 0, W, H);
    context.fillStyle = "#bdd29a";
    context.beginPath();
    context.moveTo(0, 370);
    context.quadraticCurveTo(170, 286, 330, 370);
    context.quadraticCurveTo(525, 285, 700, 362);
    context.quadraticCurveTo(827, 300, 960, 348);
    context.lineTo(960, 490);
    context.lineTo(0, 490);
    context.fill();
    context.fillStyle = "#91a86d";
    context.fillRect(0, 490, W, 110);
    for (let x = 12; x < W; x += 58) {
      const y = 486 + Math.sin((x + s.fieldOffset) * .032) * 4;
      context.strokeStyle = "#728955";
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x, 520);
      context.quadraticCurveTo(x + 7, y + 17, x + 2, y);
      context.stroke();
    }
    const walking = Math.abs(s.player.vx) > 16;
    const bob = walking && !reducedMotion ? Math.sin(elapsedTime * 11) * 2.5 : 0;
    if (s.player.direction < 0) drawSpriteMirrored("harvestHamster", s.player.x - 35, s.player.y - 62 + bob, 70, 76);
    else drawSprite("harvestHamster", s.player.x - 35, s.player.y - 62 + bob, 70, 76);
    for (const item of s.falling) {
      drawSprite(item.image, item.x - item.size / 2, item.y - item.size / 2, item.size, item.size);
    }
    context.fillStyle = "#70543c";
    context.font = "bold 16px Trebuchet MS";
    context.textAlign = "right";
    context.fillText(`TIME  ${Math.max(0, Math.ceil(s.timer))}`, W - 24, 34);
  }

  function readDirection() {
    const keys = window.hamGameKeys || {};
    let x = Number(Boolean(keys.right)) - Number(Boolean(keys.left));
    let y = Number(Boolean(keys.down)) - Number(Boolean(keys.up));
    if (Math.abs(joystick.x) > .12) x += joystick.x;
    if (Math.abs(joystick.y) > .12) y += joystick.y;
    const magnitude = Math.hypot(x, y);
    if (magnitude > 1) return { x: x / magnitude, y: y / magnitude };
    return { x, y };
  }

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function distance(x1, y1, x2, y2) { return Math.hypot(x1 - x2, y1 - y2); }

  function awardCurrency(amount, reason) {
    save.hamstreuro += amount;
    session.coins += amount;
    if (save.hamstreuro >= 1000000) awardAchievement("millionaire");
    persist();
    if (reason) ui.stage.textContent = `${reason}: +${amount} Hamstreuro`;
  }

  function awardXp(amount) {
    save.xp += amount;
    session.xp += amount;
    persist();
  }

  function changePause(value) {
    if (!playing) return;
    paused = value;
    ui.pause.hidden = !value;
    document.getElementById("pauseButton").innerHTML = value ? "▶ <span>Resume</span>" : "Ⅱ <span>Pause</span>";
    document.getElementById("pauseButton").setAttribute("aria-label", value ? "Resume game" : "Pause game");
    if (value) resetJoystick();
  }

  function resetJoystick() {
    activePointer = null;
    joystick = { x: 0, y: 0 };
    ui.stick.style.setProperty("--stick-x", "0px");
    ui.stick.style.setProperty("--stick-y", "0px");
    ui.joystick.classList.remove("is-active");
    ui.joystick.classList.add("is-returning");
  }

  function moveJoystick(clientX, clientY) {
    const bounds = ui.joystick.getBoundingClientRect();
    const maxOffset = Math.max(0, bounds.width / 2 - ui.stick.offsetWidth / 2 - 8);
    if (!maxOffset) return;
    const dx = clientX - (bounds.left + bounds.width / 2);
    const dy = clientY - (bounds.top + bounds.height / 2);
    const distanceFromCenter = Math.hypot(dx, dy);
    const scale = distanceFromCenter > maxOffset ? maxOffset / distanceFromCenter : 1;
    const offsetX = dx * scale;
    const offsetY = dy * scale;
    joystick = { x: offsetX / maxOffset, y: offsetY / maxOffset };
    ui.stick.style.setProperty("--stick-x", `${offsetX}px`);
    ui.stick.style.setProperty("--stick-y", `${offsetY}px`);
  }

  function playSound(frequency) {
    if (!soundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioContext = audioContext || new AudioContextClass();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.055, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .12);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + .12);
    } catch (error) {
      announce("Sound could not be played by this browser.");
    }
  }

  function renderStore(filter) {
    const category = filter || "all";
    ui.storeGrid.replaceChildren();
    products.filter((product) => category === "all" || product.category === category).forEach((product) => {
      const owned = save.purchased.includes(product.id);
      const item = document.createElement("article");
      item.className = "shop-item";
      const image = document.createElement("span");
      image.className = "shop-item__icon";
      if (product.image && spritePaths[product.image]) {
        const art = document.createElement("img");
        art.src = spritePaths[product.image];
        art.alt = "";
        art.width = 48;
        art.height = 48;
        art.className = "shop-item__image";
        art.addEventListener("error", () => {
          image.replaceChildren();
          image.textContent = product.icon;
        }, { once: true });
        image.appendChild(art);
      } else image.textContent = product.icon;
      const title = document.createElement("strong");
      title.textContent = product.name;
      const detail = document.createElement("small");
      detail.textContent = product.detail;
      const buy = document.createElement("button");
      buy.type = "button";
      buy.disabled = owned || save.hamstreuro < product.price;
      buy.textContent = owned ? "Owned ✓" : `Buy · ${product.price} 🪙`;
      buy.setAttribute("aria-label", owned ? `${product.name} already owned` : `Buy ${product.name} for ${product.price} Hamstreuro`);
      buy.addEventListener("click", () => purchase(product.id));
      item.append(image, title, detail, buy);
      ui.storeGrid.appendChild(item);
    });
  }

  function purchase(id) {
    const product = products.find((item) => item.id === id);
    if (!product || save.purchased.includes(id)) return;
    if (save.hamstreuro < product.price) {
      ui.storeMessage.textContent = "Not quite enough Hamstreuro yet. A little adventure might help.";
      return;
    }
    save.hamstreuro -= product.price;
    save.purchased.push(id);
    persist();
    renderStore(document.querySelector(".filter-chip.is-selected")?.dataset.storeFilter);
    ui.storeMessage.textContent = `${product.name} is yours! It will be waiting here next time.`;
    playSound(570);
  }

  function openSettings() {
    ui.soundSetting.checked = soundEnabled;
    ui.motionSetting.checked = reducedMotion;
    if (typeof ui.settings.showModal === "function") ui.settings.showModal();
    else ui.settings.setAttribute("open", "");
  }

  function bindEvents() {
    document.querySelectorAll("[data-open-level]").forEach((button) =>
      button.addEventListener("click", () => startLevel(Number(button.dataset.openLevel))));
    document.getElementById("openStore").addEventListener("click", () => {
      renderStore("all");
      showView("store");
    });
    document.querySelectorAll("[data-return-map]").forEach((button) =>
      button.addEventListener("click", () => {
        playing = false;
        window.cancelAnimationFrame(rafId);
        ui.pause.hidden = true;
        showView("map");
      }));
    document.getElementById("mapButton").addEventListener("click", () => {
      playing = false;
      window.cancelAnimationFrame(rafId);
      showView("map");
    });
    document.getElementById("nextLevelButton").addEventListener("click", () => startLevel(currentLevel + 1));
    document.getElementById("replayButton").addEventListener("click", () => startLevel(currentLevel));
    document.getElementById("retryButton").addEventListener("click", () => startLevel(currentLevel));
    document.getElementById("restartButton").addEventListener("click", () => startLevel(currentLevel));
    document.getElementById("pauseButton").addEventListener("click", () => changePause(!paused));
    document.getElementById("resumeButton").addEventListener("click", () => changePause(false));
    document.getElementById("settingsButton").addEventListener("click", openSettings);
    ui.soundButton.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      persistSettings();
      updateWallet();
      if (soundEnabled) playSound(620);
    });
    ui.soundSetting.addEventListener("change", () => {
      soundEnabled = ui.soundSetting.checked;
      persistSettings();
      updateWallet();
      if (soundEnabled) playSound(620);
    });
    ui.motionSetting.addEventListener("change", persistSettings);
    document.getElementById("resetSaveButton").addEventListener("click", () => {
      if (!window.confirm("Reset all HamGame currency, level progress, achievements, and purchases?")) return;
      save = { ...initialSave };
      persist();
      renderStore("all");
      ui.storeMessage.textContent = "Your game is fresh again. Level 1 is ready.";
    });
    document.querySelectorAll("[data-store-filter]").forEach((button) =>
      button.addEventListener("click", () => {
        document.querySelectorAll("[data-store-filter]").forEach((chip) => chip.classList.toggle("is-selected", chip === button));
        renderStore(button.dataset.storeFilter);
      }));
    canvas.addEventListener("pointerdown", (event) => {
      if (currentLevel === 2) {
        event.preventDefault();
        flap();
      }
    });
    document.addEventListener("keydown", (event) => {
      if (ui.settings.open) return;
      const keys = window.hamGameKeys || (window.hamGameKeys = {});
      const key = event.key.toLowerCase();
      if (["arrowup", "w"].includes(key)) keys.up = true;
      if (["arrowdown", "s"].includes(key)) keys.down = true;
      if (["arrowleft", "a"].includes(key)) keys.left = true;
      if (["arrowright", "d"].includes(key)) keys.right = true;
      if (currentLevel === 2 && (key === " " || key === "spacebar")) {
        event.preventDefault();
        flap();
      }
      if (key === "escape" && playing) changePause(!paused);
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    });
    document.addEventListener("keyup", (event) => {
      const keys = window.hamGameKeys || {};
      const key = event.key.toLowerCase();
      if (["arrowup", "w"].includes(key)) keys.up = false;
      if (["arrowdown", "s"].includes(key)) keys.down = false;
      if (["arrowleft", "a"].includes(key)) keys.left = false;
      if (["arrowright", "d"].includes(key)) keys.right = false;
    });
    window.addEventListener("blur", () => {
      window.hamGameKeys = {};
      resetJoystick();
    });
    ui.joystick.addEventListener("pointerdown", (event) => {
      if (!playing || paused || currentLevel === 2 || activePointer !== null) return;
      activePointer = event.pointerId;
      ui.joystick.classList.remove("is-returning");
      ui.joystick.classList.add("is-active");
      moveJoystick(event.clientX, event.clientY);
      event.preventDefault();
      if (typeof ui.joystick.setPointerCapture === "function") ui.joystick.setPointerCapture(event.pointerId);
    });
    window.addEventListener("pointermove", (event) => {
      if (event.pointerId !== activePointer) return;
      moveJoystick(event.clientX, event.clientY);
      event.preventDefault();
    });
    const releaseStick = (event) => {
      if (event.pointerId === activePointer) resetJoystick();
    };
    window.addEventListener("pointerup", releaseStick);
    window.addEventListener("pointercancel", releaseStick);
    ui.joystick.addEventListener("lostpointercapture", releaseStick);
    window.addEventListener("resize", () => {
      if (playing && currentLevel === 1 && scene.player) {
        scene.player.x = clamp(scene.player.x, scene.player.radius, W - scene.player.radius);
      }
    });
  }

  bindEvents();
  updateWallet();
  updateMap();
  updateAchievements();
  renderStore("all");
})();
