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
  const unlockElement = document.getElementById("legendaryUnlock");
  const directions = new Set();
  const keyDirections = {
    ArrowUp: "up", w: "up",
    ArrowDown: "down", s: "down",
    ArrowLeft: "left", a: "left",
    ArrowRight: "right", d: "right"
  };
  const powerups = [
    { kind: "speed", icon: "⚡", label: "Speed Boost" },
    { kind: "giant", icon: "🐹", label: "Giant Hamster Mode" },
    { kind: "magnet", icon: "🧲", label: "Magnet Treat" }
  ];
  const storageKeys = {
    best: "hamsterEscapeRunBest",
    legendary: "hamsterLegendaryUnlocked"
  };
  const player = { x: 20, y: 20, width: 66, height: 58 };
  const items = [];
  const effects = new Map();
  let cachedObstacles = [];
  let score = 0;
  let bestScore = 0;
  let lives = 3;
  let combo = 0;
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
  let legendaryUnlocked = false;

  try {
    const savedBest = Number.parseInt(window.localStorage.getItem(storageKeys.best) || "0", 10);
    bestScore = Number.isFinite(savedBest) ? Math.max(0, savedBest) : 0;
    legendaryUnlocked = window.localStorage.getItem(storageKeys.legendary) === "true";
  } catch (error) {
    storageAvailable = false;
  }
  bestElement.textContent = String(bestScore);
  unlockElement.hidden = !legendaryUnlocked;

  function arenaSize() {
    return { width: arena.clientWidth, height: arena.clientHeight };
  }

  function playerSize() {
    return effects.has("giant") ? { width: 90, height: 78 } : { width: 66, height: 58 };
  }

  function setPlayerPosition(x, y) {
    const size = arenaSize();
    const dimensions = playerSize();
    player.width = dimensions.width;
    player.height = dimensions.height;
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
    element.className = `escape-item${kind === "gold" ? " escape-item--gold" : ""}${kind === "power" ? " escape-item--power" : ""}`;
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
        showToast("HIGH SCORE COULD NOT BE SAVED");
      }
    }

    if (score >= 25 && !legendaryUnlocked) {
      legendaryUnlocked = true;
      unlockElement.hidden = false;
      try {
        window.localStorage.setItem(storageKeys.legendary, "true");
      } catch (error) {
        storageAvailable = false;
        showToast("LEGENDARY BADGE COULD NOT BE SAVED");
      }
      showToast("LEGENDARY HAMSTER STATUS UNLOCKED!");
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
    const durations = { speed: 6, giant: 6, magnet: 7 };
    effects.set(kind, elapsedSeconds + durations[kind]);
    playerElement.classList.toggle("is-fast", effects.has("speed"));
    playerElement.classList.toggle("is-giant", effects.has("giant"));
    playerElement.classList.toggle("is-magnet", effects.has("magnet"));
    if (kind === "giant") setPlayerPosition(player.x - 12, player.y - 10);
    updateEffectsLabel();
    showToast(`${powerups.find((powerup) => powerup.kind === kind).label.toUpperCase()}!`);
  }

  function expireEffects(elapsedSeconds) {
    let giantExpired = false;
    for (const [kind, endAt] of effects) {
      if (elapsedSeconds >= endAt) {
        effects.delete(kind);
        if (kind === "giant") giantExpired = true;
      }
    }
    if (giantExpired) setPlayerPosition(player.x + 12, player.y + 10);
    playerElement.classList.toggle("is-fast", effects.has("speed"));
    playerElement.classList.toggle("is-giant", effects.has("giant"));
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
    const points = (item.points + (effects.has("giant") ? 1 : 0)) * combo;
    score += points;
    scoreElement.textContent = String(score);
    updateBestScore();
    showToast(`${item.label.toUpperCase()} +${points}${combo > 1 ? ` · COMBO x${combo}` : ""}`);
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
    if (!horizontal && !vertical) {
      playerElement.classList.remove("is-running");
      collectNearbyItems(elapsedSeconds);
      return;
    }

    const length = Math.hypot(horizontal, vertical);
    horizontal /= length;
    vertical /= length;
    const difficulty = Math.floor(elapsedSeconds / 10) + 1;
    const speed = 180 * (1 + Math.min(5, difficulty - 1) * .1) * (effects.has("speed") ? 1.65 : 1);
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
    directions.clear();
    effects.clear();
    playerElement.classList.remove("is-running", "is-fast", "is-giant", "is-magnet");
    updateEffectsLabel();
    items.splice(0, items.length).forEach((item) => item.element.remove());
    startButton.disabled = false;
    startButton.textContent = "PLAY AGAIN";
    if (reason === "caught") {
      gameOverTitle.textContent = "The Escape Ends Here!";
      gameOverMessage.textContent = "Spiderhamster Needs More Training!";
    } else if (score < 5) {
      gameOverTitle.textContent = "Out of Snacks!";
      gameOverMessage.textContent = "The kitchen was close. The snack route was not.";
    } else {
      gameOverTitle.textContent = "The Escape Ends Here!";
      gameOverMessage.textContent = "The snack stash is safe. For now.";
    }
    gameOverElement.hidden = false;
  }

  function gameFrame(timestamp) {
    if (!isPlaying) return;
    const elapsedSeconds = (timestamp - startTime) / 1000;
    const deltaSeconds = Math.min((timestamp - lastFrameTime) / 1000, .05);
    lastFrameTime = timestamp;
    const remaining = Math.max(0, 60 - Math.floor(elapsedSeconds));
    const difficulty = Math.min(6, Math.floor(elapsedSeconds / 10) + 1);
    timeElement.textContent = String(remaining);
    difficultyElement.textContent = String(difficulty).padStart(2, "0");

    if (elapsedSeconds - lastSnackAt > 4.5 && combo > 0) {
      combo = 0;
      comboElement.textContent = "x1";
    }
    expireEffects(elapsedSeconds);
    movePlayer(deltaSeconds, elapsedSeconds);
    if (!isPlaying) return;

    const snackInterval = Math.max(.42, 1.2 - (difficulty - 1) * .13);
    if (elapsedSeconds >= nextSnackAt && items.filter((item) => item.kind !== "power").length < 4) {
      const golden = Math.random() < .12;
      addItem(golden ? "gold" : "snack", golden ? "✨" : "🌻", golden ? 5 : 1, golden ? "Golden snack" : "Sunflower seed");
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
    directions.clear();
    effects.clear();
    updateEffectsLabel();
    items.splice(0, items.length).forEach((item) => item.element.remove());
    score = 0;
    lives = 3;
    combo = 0;
    lastSnackAt = -Infinity;
    lastHitAt = -Infinity;
    scoreElement.textContent = "0";
    timeElement.textContent = "60";
    comboElement.textContent = "x1";
    livesElement.textContent = "♥♥♥";
    difficultyElement.textContent = "01";
    setPlayerPosition(18, arena.clientHeight - player.height - 18);
    isPlaying = true;
    startTime = window.performance.now();
    lastFrameTime = startTime;
    nextSnackAt = 0;
    nextPowerupAt = 7 + Math.random() * 4;
    gameOverElement.hidden = true;
    startOverlay.hidden = true;
    startButton.disabled = true;
    startButton.textContent = "ESCAPE IN PROGRESS";
    showToast(storageAvailable
      ? "GO! GRAB SNACKS. AVOID THE CLUTTER!"
      : "GO! HIGH SCORES CANNOT BE SAVED HERE.");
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

  window.addEventListener("blur", () => directions.clear());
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

  document.querySelectorAll(".escape-dpad [data-direction]").forEach((button) => {
    const key = `${button.dataset.direction}:touch`;
    button.addEventListener("pointerdown", (event) => {
      if (!isPlaying) return;
      event.preventDefault();
      directions.add(key);
      button.setPointerCapture(event.pointerId);
    });
    const release = () => directions.delete(key);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  });

  startButton.addEventListener("click", startGame);
  againButton.addEventListener("click", startGame);
  refreshObstacleBounds();
  setPlayerPosition(18, arena.clientHeight - player.height - 18);
})();
