"use strict";

(() => {
  const canvas = document.getElementById("gameCanvas");
  if (!canvas) return;

  const context = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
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
    burrowHamster: "hamstergame/sprites/burrow-hamster.png",
    burrowDigger: "hamstergame/sprites/burrow-digger.png",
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
    skyCoin: "hamstergame/sprites/sky-coin.png",
    skyStar: "hamstergame/sprites/sky-star.png",
    skyCheese: "hamstergame/sprites/sky-cheese.png",
    skyXp: "hamstergame/sprites/sky-xp.png",
    skyRock: "hamstergame/sprites/sky-rock.png",
    skySpikes: "hamstergame/sprites/sky-spikes.png",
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
    storePlayhouse: "hamstergame/sprites/store-playhouse.png",
    runningRight: "hamster/running hamster.png",
    runningLeft: "hamster/running hamster mirror.png"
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
      state.textContent = complete ? "✓ COMPLETED" : unlocked ? "READY TO PLAY" : "🔒 LOCKED";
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
      "Use the joystick or Arrow/WASD to dig to the key and exit.",
      "Space or tap to flap. Avoid pipes, rocks, and spikes.",
      "Use the joystick or Arrow/WASD to catch 15 good harvests."
    ][level];
    ui.score.textContent = level === 2 ? "Gates: 0 / 8" : level === 3 ? "Harvests: 0 / 15" : "Bonuses: 0";
    ui.stage.textContent = level === 2 ? "Tap or press Space to flap!" : level === 1 ? "A key opens the burrow door." : "Catch the good things. Keep clear of the rest!";
    scene = createScene(level);
    showView("play");
    updateWallet();
    canvas.focus({ preventScroll: true });
    rafId = window.requestAnimationFrame(frame);
  }

  function createScene(level) {
    if (level === 1) {
      const cols = 30;
      const rows = 14;
      const dirt = Array.from({ length: rows }, () => Array(cols).fill(true));
      return {
        player: { x: 480, y: 118, radius: 22, direction: 1 },
        cols, rows, dirt, particles: [], items: [
          { type: "key", x: 160, y: 270, value: 1 },
          { type: "coin", x: 340, y: 200, value: 4 },
          { type: "star", x: 540, y: 295, value: 8 },
          { type: "xp", x: 180, y: 440, value: 12 },
          { type: "cheese", x: 680, y: 405, value: 6 },
          { type: "gem", x: 765, y: 325, value: 18 }
        ],
        hazards: [
          { type: "rock", x: 325, y: 235, radius: 25 },
          { type: "bomb", x: 620, y: 250, radius: 22 },
          { type: "spikes", x: 450, y: 385, radius: 28 },
          { type: "ghost", x: 705, y: 195, radius: 24 },
          { type: "spider", x: 370, y: 480, radius: 24 }
        ],
        hasKey: false,
        digCount: 0,
        hitCooldown: 0
      };
    }
    if (level === 2) {
      const gates = [];
      for (let i = 0; i < 8; i += 1) {
        const gapY = 150 + Math.random() * 220;
        gates.push({
          x: 1020 + i * 320,
          gapY,
          gap: 205,
          item: ["skyCoin", "skyStar", "skyCheese", "skyXp"][i % 4],
          taken: false,
          passed: false
        });
      }
      return {
        player: { x: 226, y: 300, vy: 0, radius: 25 },
        gates,
        hazards: [
          { type: "skyRock", x: 1370, y: 112, radius: 27 },
          { type: "skySpikes", x: 1870, y: 494, radius: 34 },
          { type: "skyRock", x: 2430, y: 115, radius: 27 },
          { type: "skySpikes", x: 2990, y: 492, radius: 34 }
        ],
        scroll: 0, score: 0, started: false, skyBonuses: 0
      };
    }
    return {
      player: { x: 480, y: 523, radius: 27, direction: 1 },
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

  function cellAt(x, y) {
    const col = Math.floor(x / 32);
    const row = Math.floor((y - 152) / 32);
    return { col, row };
  }

  function isDirtAt(x, y) {
    const cell = cellAt(x, y);
    return cell.row >= 0 && cell.row < scene.rows &&
      cell.col >= 0 && cell.col < scene.cols && scene.dirt[cell.row][cell.col];
  }

  function digNear(x, y) {
    let cleared = 0;
    const center = cellAt(x, y);
    for (let row = center.row - 1; row <= center.row + 1; row += 1) {
      for (let col = center.col - 1; col <= center.col + 1; col += 1) {
        if (row < 0 || row >= scene.rows || col < 0 || col >= scene.cols || !scene.dirt[row][col]) continue;
        scene.dirt[row][col] = false;
        cleared += 1;
        scene.particles.push({
          x: col * 32 + 16,
          y: 152 + row * 32 + 16,
          vx: (Math.random() - .5) * 70,
          vy: -Math.random() * 55,
          life: .42 + Math.random() * .28,
          size: 2 + Math.random() * 4
        });
      }
    }
    if (cleared) {
      scene.digCount += cleared;
      session.dug += cleared;
      session.score += cleared;
      if (!save.achievements.includes("first-dig")) awardAchievement("first-dig");
      if (scene.digCount >= 60) awardAchievement("tunnel-expert");
      if (scene.digCount % 10 < cleared) playSound(210);
      ui.score.textContent = `Dirt cleared: ${scene.digCount}`;
    }
  }

  function burrowTouchesDirt(x, y) {
    const r = scene.player.radius - 3;
    return isDirtAt(x - r, y - r) || isDirtAt(x + r, y - r) ||
      isDirtAt(x - r, y + r) || isDirtAt(x + r, y + r);
  }

  function updateBurrow(dt) {
    const p = scene.player;
    const input = readDirection();
    const speed = 180;
    const nextX = clamp(p.x + input.x * speed * dt, p.radius, W - p.radius);
    const nextY = clamp(p.y + input.y * speed * dt, p.radius, H - p.radius);
    if (input.x) p.direction = input.x < 0 ? -1 : 1;
    if (nextY > 152 && burrowTouchesDirt(nextX, nextY)) {
      digNear(nextX, nextY);
    }
    if (!burrowTouchesDirt(nextX, p.y)) p.x = nextX;
    if (!burrowTouchesDirt(p.x, nextY)) p.y = nextY;
    if (p.y < 152) p.y = Math.min(nextY, 152);

    scene.particles = scene.particles.filter((particle) => {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 90 * dt;
      return particle.life > 0;
    });
    scene.hitCooldown = Math.max(0, scene.hitCooldown - dt);
    collectBurrowItems();
    for (const hazard of scene.hazards) {
      if (distance(p.x, p.y, hazard.x, hazard.y) < p.radius + hazard.radius - 5) {
        takeHit(hazard.type);
        break;
      }
    }
    if (scene.hasKey && distance(p.x, p.y, 855, 535) < 70) completeLevel();
  }

  function collectBurrowItems() {
    scene.items = scene.items.filter((item) => {
      if (distance(scene.player.x, scene.player.y, item.x, item.y) > 34) return true;
      if (item.type === "key") {
        scene.hasKey = true;
        session.bonuses += 1;
        ui.stage.textContent = "Key found! The exit door is open.";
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
      s.scroll += 235 * dt;
      s.player.vy += 780 * dt;
      s.player.y += s.player.vy * dt;
      for (const gate of s.gates) {
        const x = gate.x - s.scroll;
        if (!gate.taken && Math.abs(x + 46 - s.player.x) < 38 &&
            Math.abs(s.player.y - (gate.gapY + gate.gap / 2)) < gate.gap * .48) {
          gate.taken = true;
          s.skyBonuses += 1;
          awardCurrency(gate.item === "skyStar" ? 9 : gate.item === "skyCheese" ? 6 : 4, "Sky treat");
          awardXp(5);
          session.bonuses += 1;
          playSound(680);
        }
        if (!gate.passed && x + 96 < s.player.x) {
          gate.passed = true;
          s.score += 1;
          session.score = s.score;
          ui.score.textContent = `Gates: ${s.score} / 8`;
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
      for (const hazard of s.hazards) {
        const x = hazard.x - s.scroll;
        if (x > -hazard.radius && x < W + hazard.radius &&
            distance(s.player.x, s.player.y, x, hazard.y) < s.player.radius + hazard.radius - 6) {
          failLevel(`A sky ${hazard.type === "skyRock" ? "rock" : "spike patch"} clipped your wings. Try another flight.`);
          return;
        }
      }
      if (s.player.y < 18 || s.player.y > H - 18) {
        failLevel("The clouds got a little too close. Flap again and find your rhythm.");
      }
    }
  }

  function flap() {
    if (!playing || paused || currentLevel !== 2 || !scene) return;
    scene.started = true;
    scene.player.vy = -320;
    ui.tapHint.hidden = true;
    ui.stage.textContent = "Nice and steady—8 gates to go!";
    playSound(370);
  }

  function updateHarvest(dt) {
    const s = scene;
    s.timer -= dt;
    if (!reducedMotion) s.fieldOffset += 22 * dt;
    s.hitCooldown = Math.max(0, s.hitCooldown - dt);
    const input = readDirection();
    s.player.x = clamp(s.player.x + input.x * 310 * dt, 40, W - 40);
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
    const dirtTop = 152;
    const colors = ["#9a6038", "#a76b3d", "#8d5734", "#b47742"];
    const p = scene.player;
    const sky = context.createLinearGradient(0, 0, 0, dirtTop + 40);
    sky.addColorStop(0, "#f7e8c9");
    sky.addColorStop(1, "#e5cb9e");
    context.fillStyle = sky;
    context.fillRect(0, 0, W, H);
    context.fillStyle = "#83a66e";
    context.fillRect(0, dirtTop - 14, W, 26);
    context.fillStyle = "#aec27c";
    context.fillRect(0, dirtTop - 14, W, 7);
    for (let x = 0; x < W; x += 22) {
      context.fillStyle = x % 2 ? "#72945f" : "#91ad72";
      context.beginPath();
      context.ellipse(x + 5, dirtTop - 10, 8, 4, -.35, 0, Math.PI * 2);
      context.fill();
    }
    for (let row = 0; row < scene.rows; row += 1) {
      for (let col = 0; col < scene.cols; col += 1) {
        if (!scene.dirt[row][col]) continue;
        const x = col * 32;
        const y = dirtTop + row * 32;
        context.fillStyle = colors[(row * 3 + col * 7) % colors.length];
        context.fillRect(x, y, 32, 32);
        context.fillStyle = "rgba(255,218,156,.16)";
        context.fillRect(x + 4 + (col % 4) * 3, y + 6 + (row % 3) * 5, 3, 2);
        context.fillStyle = "rgba(72,40,26,.17)";
        context.fillRect(x + 21 - (row % 3) * 4, y + 24 - (col % 4) * 3, 4, 3);
        context.strokeStyle = "rgba(79,45,29,.17)";
        context.strokeRect(x + .5, y + .5, 31, 31);
      }
    }
    context.fillStyle = "rgba(255,218,156,.12)";
    context.fillRect(0, dirtTop + 120, W, 3);
    if (scene.hasKey) drawSprite("burrowDoor", 792, 460, 130, 110);
    else {
      context.fillStyle = "#754a2e";
      context.fillRect(813, 475, 76, 86);
      context.fillStyle = "#d5ab66";
      context.fillRect(822, 483, 58, 72);
      context.fillStyle = "#5b3e28";
      context.beginPath();
      context.arc(872, 521, 4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#fff1bd";
      context.font = "bold 17px Georgia";
      context.textAlign = "center";
      context.fillText("KEY", 851, 577);
    }
    scene.hazards.forEach((hazard) => {
      drawSprite(hazard.type, hazard.x - 27, hazard.y - 25, 54, 50);
    });
    scene.items.forEach((item) => {
      drawSprite(item.type, item.x - 17, item.y - 19, 34, 38);
      if (item.type === "key" && !scene.hasKey) {
        context.strokeStyle = "rgba(255,239,165,.65)";
        context.beginPath();
        context.arc(item.x, item.y, 25 + Math.sin(elapsedTime * 4) * 3, 0, Math.PI * 2);
        context.stroke();
      }
    });
    scene.particles.forEach((particle) => {
      context.globalAlpha = Math.min(1, particle.life * 2);
      context.fillStyle = "#e8c48c";
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    });
    const input = readDirection();
    const moving = Math.abs(input.x) + Math.abs(input.y) > .12;
    const frame = reducedMotion ? 0 : Math.floor(elapsedTime * 12) % 2;
    const spriteName = moving && frame && p.y > dirtTop
      ? "burrowDigger"
      : moving ? (p.direction < 0 ? "runningLeft" : "runningRight") : "burrowHamster";
    drawSprite(spriteName, p.x - 27, p.y - 29, 54, 58);
    if (p.y >= dirtTop) {
      context.fillStyle = "rgba(63,39,26,.12)";
      context.beginPath();
      context.ellipse(p.x, p.y + 22, 23, 5, 0, 0, Math.PI * 2);
      context.fill();
    }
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
      if (!gate.taken) drawSprite(gate.item, x + 17, gate.gapY + gate.gap / 2 - 20, 42, 42);
    }
    for (const hazard of s.hazards) {
      const x = hazard.x - s.scroll;
      if (x > -70 && x < W + 70) drawSprite(hazard.type, x - 30, hazard.y - 27, 60, 54);
    }
    const wingLift = reducedMotion || !s.started ? 0 : Math.sin(elapsedTime * 17) * 3;
    drawSprite("skyHamster", s.player.x - 36, s.player.y - 34 + wingLift, 72, 68);
    context.fillStyle = "#70543c";
    context.font = "bold 16px Trebuchet MS";
    context.textAlign = "right";
    context.fillText(`GATES  ${s.score} / 8`, W - 24, 34);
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
    const direction = readDirection().x;
    if (direction) s.player.direction = direction < 0 ? -1 : 1;
    const hamster = direction ? (s.player.direction < 0 ? "runningLeft" : "runningRight") : "harvestHamster";
    drawSprite(hamster, s.player.x - 35, s.player.y - 62, 70, 76);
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
