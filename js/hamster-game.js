"use strict";

(() => {
  const arena = document.getElementById("escapeArena");
  if (!arena) return;

  const playerElement = document.getElementById("escapePlayer");
  const itemsLayer = document.getElementById("escapeItems");
  const scoreElement = document.getElementById("escapeScore");
  const timeElement = document.getElementById("escapeTime");
  const comboElement = document.getElementById("escapeCombo");
  const livesElement = document.getElementById("escapeLives");
  const difficultyElement = document.getElementById("escapeDifficulty");
  const bestElement = document.getElementById("escapeBest");
  const toastElement = document.getElementById("escapeToast");
  const effectsElement = document.getElementById("escapeEffects");
  const gameOverElement = document.getElementById("escapeGameOver");
  const gameOverTitle = document.getElementById("escapeGameOverTitle");
  const gameOverMessage = document.getElementById("escapeGameOverMessage");
  const startOverlay = document.getElementById("escapeStartOverlay");
  const startButton = document.getElementById("escapeStart");
  const againButton = document.getElementById("escapeAgain");
  const unlockElement = document.getElementById("achievementCabinet");
  const joystickElement = document.getElementById("escapeJoystick");
  const joystickStick = document.getElementById("escapeJoystickStick");
  const directions = new Set();
  const keyDirections = {
    ArrowUp: "up", w: "up",
    ArrowDown: "down", s: "down",
    ArrowLeft: "left", a: "left",
    ArrowRight: "right", d: "right"
  };
  const powerups = [
    { kind: "speed", icon: "⚡", label: "Speed Boost" },
    { kind: "double", icon: "2×", label: "Double Points" },
    { kind: "magnet", icon: "🧲", label: "Magnet Treat" }
  ];
  const playerSprites = {
    right: "hamster/running hamster.png",
    left: "hamster/running hamster mirror.png"
  };
  const storageKeys = {
    best: "hamsterEscapeRunBest",
    lifetimeSnacks: "hamsterSnackDashLifetimeSnacks"
  };
  const player = { x: 20, y: 20, width: 66, height: 58 };
  const items = [];
  const effects = new Map();
  let playerFacing = "right";
  let cachedObstacles = [];
  let score = 0;
  let bestScore = 0;
  let lifetimeSnacks = 0;
  let lives = 3;
  let combo = 0;
  let level = 1;
  let lastSnackAt = -Infinity;
  let isPlaying = false;
  let startTime = 0;
  let lastFrameTime = 0;
  let nextSnackAt = 0;
  let nextPowerupAt = 0;
  let lastHitAt = -Infinity;
  let animationFrame = 0;
  let toastTimeout = 0;
  let storageAvailable = true;
  let activeJoystickInput = null;
  let joystickVector = { x: 0, y: 0 };

  try {
    const savedBest = Number.parseInt(window.localStorage.getItem(storageKeys.best) || "0", 10);
    const savedSnacks = Number.parseInt(window.localStorage.getItem(storageKeys.lifetimeSnacks) || "0", 10);
    bestScore = Number.isFinite(savedBest) ? Math.max(0, savedBest) : 0;
    lifetimeSnacks = Number.isFinite(savedSnacks) ? Math.max(0, savedSnacks) : 0;
  } catch (error) {
    storageAvailable = false;
  }
  bestElement.textContent = String(bestScore);
  updateAchievements();

  function arenaSize() {
    return { width: arena.clientWidth, height: arena.clientHeight };
  }

  function moveJoystick(clientX, clientY) {
    const bounds = joystickElement.getBoundingClientRect();
    const maxOffset = Math.max(0, bounds.width / 2 - joystickStick.offsetWidth / 2 - 8);
    if (!maxOffset) return;

    const deltaX = clientX - (bounds.left + bounds.width / 2);
    const deltaY = clientY - (bounds.top + bounds.height / 2);
    const distance = Math.hypot(deltaX, deltaY);
    const scale = distance > maxOffset ? maxOffset / distance : 1;
    const offsetX = deltaX * scale;
    const offsetY = deltaY * scale;
    joystickVector = { x: offsetX / maxOffset, y: offsetY / maxOffset };
    joystickStick.style.setProperty("--stick-x", `${offsetX}px`);
    joystickStick.style.setProperty("--stick-y", `${offsetY}px`);
  }

  function beginJoystick(input, clientX, clientY) {
    if (!isPlaying || activeJoystickInput) return false;
    activeJoystickInput = input;
    joystickElement.classList.remove("is-returning");
    joystickElement.classList.add("is-active");
    moveJoystick(clientX, clientY);
    return true;
  }

  function endJoystick(type, id) {
    if (!activeJoystickInput ||
        activeJoystickInput.type !== type ||
        activeJoystickInput.id !== id) return;
    resetJoystick();
  }

  function resetJoystick() {
    activeJoystickInput = null;
    joystickVector = { x: 0, y: 0 };
    joystickStick.style.setProperty("--stick-x", "0px");
    joystickStick.style.setProperty("--stick-y", "0px");
    joystickElement.classList.remove("is-active");
    joystickElement.classList.add("is-returning");
  }

  function clearControlInputs() {
    directions.clear();
    resetJoystick();
  }

  function setPlayerPosition(x, y) {
    const size = arenaSize();
    player.x = Math.max(8, Math.min(x, size.width - player.width - 8));
    player.y = Math.max(8, Math.min(y, size.height - player.height - 8));
    playerElement.style.width = `${player.width}px`;
    playerElement.style.height = `${player.height}px`;
    playerElement.style.left = `${player.x}px`;
    playerElement.style.top = `${player.y}px`;
  }

  function obstacleBounds() {
    return cachedObstacles;
  }

  function refreshObstacleBounds() {
    const arenaRect = arena.getBoundingClientRect();
    cachedObstacles = Array.from(arena.querySelectorAll("[data-obstacle]"), (obstacle) => {
      const bounds = obstacle.getBoundingClientRect();
      return {
        left: bounds.left - arenaRect.left - arena.clientLeft,
        top: bounds.top - arenaRect.top - arena.clientTop,
        right: bounds.right - arenaRect.left - arena.clientLeft,
        bottom: bounds.bottom - arenaRect.top - arena.clientTop
      };
    });
  }

  function overlapsObstacle(x, y, width, height, margin) {
    return obstacleBounds().some((obstacle) =>
      x < obstacle.right + margin &&
      x + width > obstacle.left - margin &&
      y < obstacle.bottom + margin &&
      y + height > obstacle.top - margin
    );
  }

  function overlapsPlayer(x, y, width, height, margin) {
    return x < player.x + player.width + margin &&
      x + width > player.x - margin &&
      y < player.y + player.height + margin &&
      y + height > player.y - margin;
  }

  function overlapsItem(x, y, width, height, margin) {
    return items.some((item) =>
      x < item.x + item.width + margin &&
      x + width > item.x - margin &&
      y < item.y + item.height + margin &&
      y + height > item.y - margin
    );
  }

  function findOpenPosition(width, height) {
    const size = arenaSize();
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const x = 14 + Math.random() * Math.max(1, size.width - width - 28);
      const y = 16 + Math.random() * Math.max(1, size.height - height - 32);
      if (!overlapsObstacle(x, y, width, height, 8) &&
          !overlapsPlayer(x, y, width, height, 24) &&
          !overlapsItem(x, y, width, height, 8)) {
        return { x, y };
      }
    }

    for (let y = 18; y < size.height - height - 8; y += 38) {
      for (let x = 14; x < size.width - width - 8; x += 42) {
        if (!overlapsObstacle(x, y, width, height, 8) &&
            !overlapsPlayer(x, y, width, height, 16) &&
            !overlapsItem(x, y, width, height, 8)) {
          return { x, y };
        }
      }
    }
    return null;
  }

  function addItem(kind, icon, points, label) {
    const position = findOpenPosition(40, 40);
    if (!position) return false;
    const element = document.createElement("span");
    element.className = `dash-item${kind === "cheese" ? " dash-item--cheese" : ""}${kind === "gold" ? " dash-item--gold" : ""}${kind === "power" ? " dash-item--power" : ""}`;
    element.textContent = icon;
    element.style.left = `${position.x}px`;
    element.style.top = `${position.y}px`;
    itemsLayer.appendChild(element);
    items.push({ x: position.x, y: position.y, width: 40, height: 40, kind, points, label, element });
    return true;
  }

  function removeItem(item) {
    const index = items.indexOf(item);
    if (index !== -1) items.splice(index, 1);
    item.element.remove();
  }

  function updateBestScore() {
    if (score > bestScore) {
      bestScore = score;
      bestElement.textContent = String(bestScore);
      try {
        window.localStorage.setItem(storageKeys.best, String(bestScore));
      } catch (error) {
        storageAvailable = false;
        return "PERSONAL BEST COULD NOT BE SAVED";
      }
    }
    return "";
  }

  function updateAchievements() {
    const collectorUnlocked = lifetimeSnacks >= 50;
    const legendUnlocked = lifetimeSnacks >= 100;
    const masterUnlocked = collectorUnlocked && legendUnlocked;
    const achievementStates = [
      [document.getElementById("achievementCollector"), collectorUnlocked, "Snack Collector"],
      [document.getElementById("achievementLegend"), legendUnlocked, "Hamster Legend"],
      [document.getElementById("achievementMaster"), masterUnlocked, "Cage Escape Master"]
    ];

    document.getElementById("lifetimeSnacks").textContent = String(lifetimeSnacks);
    unlockElement.hidden = !collectorUnlocked;
    for (const [element, unlocked, name] of achievementStates) {
      element.classList.toggle("is-unlocked", unlocked);
      element.setAttribute("aria-label", `${name} achievement, ${unlocked ? "unlocked" : "locked"}`);
      element.querySelector("b").textContent = unlocked ? "✓" : "🔒";
    }
  }

  function showToast(message) {
    toastElement.textContent = message;
    toastElement.classList.add("is-visible");
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => toastElement.classList.remove("is-visible"), 1650);
  }

  function updateEffectsLabel() {
    const active = Array.from(effects.keys()).map((kind) =>
      powerups.find((powerup) => powerup.kind === kind).label
    );
    effectsElement.textContent = active.length ? `ACTIVE: ${active.join(" · ")}` : "";
    effectsElement.hidden = active.length === 0;
  }

  function activatePowerup(kind, elapsedSeconds) {
    const durations = { speed: 6, double: 8, magnet: 7 };
    effects.set(kind, elapsedSeconds + durations[kind]);
    playerElement.classList.toggle("is-fast", effects.has("speed"));
    playerElement.classList.toggle("is-double", effects.has("double"));
    playerElement.classList.toggle("is-magnet", effects.has("magnet"));
    updateEffectsLabel();
    showToast(`${powerups.find((powerup) => powerup.kind === kind).label.toUpperCase()}!`);
  }

  function expireEffects(elapsedSeconds) {
    for (const [kind, endAt] of effects) {
      if (elapsedSeconds >= endAt) {
        effects.delete(kind);
      }
    }
    playerElement.classList.toggle("is-fast", effects.has("speed"));
    playerElement.classList.toggle("is-double", effects.has("double"));
    playerElement.classList.toggle("is-magnet", effects.has("magnet"));
    updateEffectsLabel();
  }

  function applyMagnet(deltaSeconds) {
    if (!effects.has("magnet")) return;
    for (const item of items) {
      if (item.kind === "power") continue;
      const dx = player.x + player.width / 2 - (item.x + item.width / 2);
      const dy = player.y + player.height / 2 - (item.y + item.height / 2);
      const distance = Math.hypot(dx, dy);
      if (distance > 175 || distance < 1) continue;
      const pull = Math.min(1, 150 * deltaSeconds / distance);
      item.x += dx * pull;
      item.y += dy * pull;
      item.element.style.left = `${item.x}px`;
      item.element.style.top = `${item.y}px`;
    }
  }

  function currentDirection() {
    return {
      up: Array.from(directions).some((direction) => direction.startsWith("up:")),
      down: Array.from(directions).some((direction) => direction.startsWith("down:")),
      left: Array.from(directions).some((direction) => direction.startsWith("left:")),
      right: Array.from(directions).some((direction) => direction.startsWith("right:"))
    };
  }

  function intersectsItem(item) {
    return player.x < item.x + item.width &&
      player.x + player.width > item.x &&
      player.y < item.y + item.height &&
      player.y + player.height > item.y;
  }

  function setPlayerDirection(horizontal) {
    if (!horizontal) return;
    const facing = horizontal < 0 ? "left" : "right";
    if (facing === playerFacing) return;
    playerFacing = facing;
    playerElement.src = playerSprites[facing];
    playerElement.alt = `Running hamster facing ${facing}`;
  }

  function collectItem(item, elapsedSeconds) {
    if (item.kind === "power") {
      activatePowerup(item.powerKind, elapsedSeconds);
      removeItem(item);
      return;
    }

    if (elapsedSeconds - lastSnackAt <= 4.5) combo = Math.min(5, combo + 1);
    else combo = 1;
    lastSnackAt = elapsedSeconds;
    comboElement.textContent = `x${combo}`;
    const points = item.points * combo * (effects.has("double") ? 2 : 1);
    score += points;
    scoreElement.textContent = String(score);
    lifetimeSnacks += 1;
    const announcements = [];
    try {
      window.localStorage.setItem(storageKeys.lifetimeSnacks, String(lifetimeSnacks));
    } catch (error) {
      storageAvailable = false;
      announcements.push("SNACK PROGRESS NOT SAVED");
    }
    updateAchievements();
    if (lifetimeSnacks === 50) announcements.push("SNACK COLLECTOR!");
    if (lifetimeSnacks === 100) announcements.push("HAMSTER LEGEND! ALL ACHIEVEMENTS COMPLETE!");
    const saveWarning = updateBestScore();
    if (saveWarning) announcements.push(saveWarning);
    const nextLevel = Math.floor(score / 10) + 1;
    if (nextLevel > level) {
      level = nextLevel;
      difficultyElement.textContent = String(level).padStart(2, "0");
      announcements.push(level >= 5 ? "LEGENDARY HAMSTER!" : level >= 3 ? "SNACK MASTER!" : "LEVEL COMPLETE!");
    }
    showToast(announcements.length
      ? announcements.join(" · ")
      : `${item.label.toUpperCase()} +${points}${combo > 1 ? ` · COMBO x${combo}` : ""}`);
    removeItem(item);
  }

  function collectNearbyItems(elapsedSeconds) {
    for (const item of [...items]) {
      if (intersectsItem(item)) collectItem(item, elapsedSeconds);
    }
  }

  function hitObstacle(elapsedSeconds) {
    if (elapsedSeconds - lastHitAt < 1.15) return false;
    lastHitAt = elapsedSeconds;
    lives = Math.max(0, lives - 1);
    livesElement.textContent = `${"♥".repeat(lives)}${"♡".repeat(3 - lives)}`;
    playerElement.classList.remove("is-running");
    setPlayerPosition(14, arena.clientHeight - player.height - 18);
    showToast("BONK! One heart down. Keep escaping!");
    return lives === 0;
  }

  function movePlayer(deltaSeconds, elapsedSeconds) {
    const direction = currentDirection();
    let horizontal = Number(direction.right) - Number(direction.left);
    let vertical = Number(direction.down) - Number(direction.up);
    if (Math.abs(joystickVector.x) > .18) horizontal += joystickVector.x;
    if (Math.abs(joystickVector.y) > .18) vertical += joystickVector.y;
    const movementStrength = Math.min(1, Math.hypot(horizontal, vertical));
    if (movementStrength < .18) {
      playerElement.classList.remove("is-running");
      collectNearbyItems(elapsedSeconds);
      return;
    }

    setPlayerDirection(horizontal);
    const length = Math.hypot(horizontal, vertical);
    horizontal /= length;
    vertical /= length;
    const speed = 180 * movementStrength * (1 + Math.min(5, level - 1) * .1) * (effects.has("speed") ? 1.65 : 1);
    const nextX = player.x + horizontal * speed * deltaSeconds;
    const nextY = player.y + vertical * speed * deltaSeconds;
    const size = arenaSize();
    const boundedX = Math.max(8, Math.min(nextX, size.width - player.width - 8));
    const boundedY = Math.max(8, Math.min(nextY, size.height - player.height - 8));
    let x = player.x;
    let y = player.y;
    let collided = false;

    if (overlapsObstacle(boundedX, player.y, player.width, player.height, 1)) collided = true;
    else x = boundedX;
    if (overlapsObstacle(x, boundedY, player.width, player.height, 1)) collided = true;
    else y = boundedY;

    setPlayerPosition(x, y);
    if (collided && hitObstacle(elapsedSeconds)) {
      finishGame("caught");
      return;
    }
    playerElement.classList.add("is-running");
    applyMagnet(deltaSeconds);
    collectNearbyItems(elapsedSeconds);
  }

  function finishGame(reason) {
    if (!isPlaying) return;
    isPlaying = false;
    clearControlInputs();
    effects.clear();
    playerElement.classList.remove("is-running", "is-fast", "is-double", "is-magnet");
    updateEffectsLabel();
    items.splice(0, items.length).forEach((item) => item.element.remove());
    startButton.disabled = false;
    startButton.textContent = "Dash again";
    if (reason === "caught") {
      gameOverTitle.textContent = "Caught Red-Pawed!";
      gameOverMessage.textContent = "That bowl was sneaky. The treat trail will still be here.";
    } else if (score >= 40) {
      gameOverTitle.textContent = "Legendary Hamster!";
      gameOverMessage.textContent = "The treat trail will be talked about for generations.";
    } else if (score >= 20) {
      gameOverTitle.textContent = "Snack Master!";
      gameOverMessage.textContent = "The snack cupboard has officially met its match.";
    } else if (score < 5) {
      gameOverTitle.textContent = "Out of Snacks!";
      gameOverMessage.textContent = "A quick rest, then back to the treat trail.";
    } else {
      gameOverTitle.textContent = "The Dash Is Done!";
      gameOverMessage.textContent = "A very respectable haul for one small hamster.";
    }
    gameOverElement.hidden = false;
  }

  function gameFrame(timestamp) {
    if (!isPlaying) return;
    const elapsedSeconds = (timestamp - startTime) / 1000;
    const deltaSeconds = Math.min((timestamp - lastFrameTime) / 1000, .05);
    lastFrameTime = timestamp;
    const remaining = Math.max(0, 60 - Math.floor(elapsedSeconds));
    const difficulty = level;
    timeElement.textContent = String(remaining);
    difficultyElement.textContent = String(difficulty).padStart(2, "0");

    if (elapsedSeconds - lastSnackAt > 4.5 && combo > 0) {
      combo = 0;
      comboElement.textContent = "x1";
    }
    expireEffects(elapsedSeconds);
    movePlayer(deltaSeconds, elapsedSeconds);
    if (!isPlaying) return;

    const snackInterval = Math.max(.4, 1.1 - (difficulty - 1) * .1);
    if (elapsedSeconds >= nextSnackAt && items.filter((item) => item.kind !== "power").length < 4) {
      const roll = Math.random();
      const kind = roll < .5 ? "seed" : roll < .79 ? "cheese" : roll < .9 ? "gold" : "seed";
      const snack = kind === "seed"
        ? { icon: "🌻", points: 1, label: "Sunflower seed" }
        : kind === "cheese"
          ? { icon: "🧀", points: 3, label: "Cheese" }
          : { icon: "✨", points: 5, label: "Golden treat" };
      addItem(kind, snack.icon, snack.points, snack.label);
      nextSnackAt = elapsedSeconds + snackInterval;
    }
    if (elapsedSeconds >= nextPowerupAt && !items.some((item) => item.kind === "power")) {
      const powerup = powerups[Math.floor(Math.random() * powerups.length)];
      const spawned = addItem("power", powerup.icon, 0, powerup.label);
      if (spawned) items[items.length - 1].powerKind = powerup.kind;
      nextPowerupAt = elapsedSeconds + 8 + Math.random() * 4;
    }

    if (remaining === 0) {
      finishGame("time");
      return;
    }
    animationFrame = window.requestAnimationFrame(gameFrame);
  }

  function startGame() {
    window.cancelAnimationFrame(animationFrame);
    clearControlInputs();
    effects.clear();
    updateEffectsLabel();
    items.splice(0, items.length).forEach((item) => item.element.remove());
    score = 0;
    lives = 3;
    combo = 0;
    level = 1;
    lastSnackAt = -Infinity;
    lastHitAt = -Infinity;
    scoreElement.textContent = "0";
    timeElement.textContent = "60";
    comboElement.textContent = "x1";
    livesElement.textContent = "♥♥♥";
    difficultyElement.textContent = "01";
    setPlayerDirection(1);
    setPlayerPosition(18, arena.clientHeight - player.height - 18);
    isPlaying = true;
    startTime = window.performance.now();
    lastFrameTime = startTime;
    nextSnackAt = 0;
    nextPowerupAt = 6 + Math.random() * 3;
    gameOverElement.hidden = true;
    startOverlay.hidden = true;
    startButton.disabled = true;
    startButton.textContent = "Snack dash in progress";
    showToast(storageAvailable
      ? "GO! GRAB TREATS AND DODGE THE BOWL!"
      : "GO! SAVED SCORES ARE UNAVAILABLE HERE.");
    animationFrame = window.requestAnimationFrame(gameFrame);
  }

  window.addEventListener("keydown", (event) => {
    if (!isPlaying) return;
    const direction = keyDirections[event.key] || keyDirections[event.key.toLowerCase()];
    if (!direction) return;
    event.preventDefault();
    directions.add(`${direction}:keyboard`);
  });

  window.addEventListener("keyup", (event) => {
    const direction = keyDirections[event.key] || keyDirections[event.key.toLowerCase()];
    if (direction) directions.delete(`${direction}:keyboard`);
  });

  window.addEventListener("blur", clearControlInputs);
  window.addEventListener("resize", () => {
    refreshObstacleBounds();
    if (!isPlaying) return;
    setPlayerPosition(player.x, player.y);
    for (const item of [...items]) {
      const size = arenaSize();
      if (item.x + item.width > size.width - 6 ||
          item.y + item.height > size.height - 6 ||
          overlapsObstacle(item.x, item.y, item.width, item.height, 5)) {
        removeItem(item);
      }
    }
  });

  joystickElement.addEventListener("pointerdown", (event) => {
    if (!beginJoystick({ type: "pointer", id: event.pointerId }, event.clientX, event.clientY)) return;
    event.preventDefault();
    if (typeof joystickElement.setPointerCapture === "function") {
      joystickElement.setPointerCapture(event.pointerId);
    }
  });

  window.addEventListener("pointermove", (event) => {
    if (!activeJoystickInput ||
        activeJoystickInput.type !== "pointer" ||
        activeJoystickInput.id !== event.pointerId) return;
    event.preventDefault();
    moveJoystick(event.clientX, event.clientY);
  });
  window.addEventListener("pointerup", (event) => endJoystick("pointer", event.pointerId));
  window.addEventListener("pointercancel", (event) => endJoystick("pointer", event.pointerId));
  joystickElement.addEventListener("lostpointercapture", (event) => endJoystick("pointer", event.pointerId));

  if (!window.PointerEvent) {
    joystickElement.addEventListener("touchstart", (event) => {
      if (!event.changedTouches.length) return;
      const touch = event.changedTouches[0];
      if (!beginJoystick({ type: "touch", id: touch.identifier }, touch.clientX, touch.clientY)) return;
      event.preventDefault();
    }, { passive: false });
    joystickElement.addEventListener("touchmove", (event) => {
      if (!activeJoystickInput || activeJoystickInput.type !== "touch") return;
      const touch = Array.from(event.changedTouches).find((candidate) =>
        candidate.identifier === activeJoystickInput.id);
      if (!touch) return;
      event.preventDefault();
      moveJoystick(touch.clientX, touch.clientY);
    }, { passive: false });

    const releaseTouches = (event) => {
      Array.from(event.changedTouches).forEach((touch) => endJoystick("touch", touch.identifier));
    };
    window.addEventListener("touchend", releaseTouches);
    window.addEventListener("touchcancel", releaseTouches);
  }

  startButton.addEventListener("click", startGame);
  againButton.addEventListener("click", startGame);
  refreshObstacleBounds();
  setPlayerPosition(18, arena.clientHeight - player.height - 18);
})();
