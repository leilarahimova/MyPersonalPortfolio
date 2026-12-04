"use strict";

(() => {
  const arena = document.getElementById("snackArena");
  if (!arena) return;

  const playerElement = document.getElementById("snackPlayer");
  const collectibleElement = document.getElementById("snackCollectible");
  const scoreElement = document.getElementById("snackScore");
  const timeElement = document.getElementById("snackTime");
  const bestElement = document.getElementById("snackBest");
  const statusElement = document.getElementById("snackStatus");
  const hintElement = document.getElementById("snackArenaHint");
  const startButton = document.getElementById("snackStart");
  const restartButton = document.getElementById("snackRestart");
  const directions = new Set();
  const prizes = [
    { kind: "seed", icon: "🌻", label: "Sunflower seed", points: 1 },
    { kind: "cheese", icon: "🧀", label: "Cheese", points: 3 },
    { kind: "gold", icon: "✨", label: "Golden treat", points: 5 }
  ];
  const keyDirections = {
    ArrowUp: "up", w: "up",
    ArrowDown: "down", s: "down",
    ArrowLeft: "left", a: "left",
    ArrowRight: "right", d: "right"
  };
  const player = { x: 24, y: 24, width: 64, height: 58 };
  const collectible = { x: 0, y: 0, points: 0, label: "", active: false };
  const storageKey = "hamsterSnackHuntBest";
  let score = 0;
  let bestScore = 0;
  let isPlaying = false;
  let startTime = 0;
  let lastFrameTime = 0;
  let animationFrame = 0;
  let storageAvailable = true;

  try {
    const savedScore = Number.parseInt(window.localStorage.getItem(storageKey) || "0", 10);
    bestScore = Number.isFinite(savedScore) ? Math.max(0, savedScore) : 0;
  } catch (error) {
    storageAvailable = false;
  }
  bestElement.textContent = String(bestScore);

  function arenaSize() {
    return { width: arena.clientWidth, height: arena.clientHeight };
  }

  function setPlayerPosition(x, y) {
    const size = arenaSize();
    player.x = Math.max(10, Math.min(x, size.width - player.width - 10));
    player.y = Math.max(10, Math.min(y, size.height - player.height - 10));
    playerElement.style.left = `${player.x}px`;
    playerElement.style.top = `${player.y}px`;
  }

  function obstacleBounds() {
    const arenaRect = arena.getBoundingClientRect();
    return Array.from(arena.querySelectorAll("[data-obstacle]"), (obstacle) => {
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

  function placeCollectible() {
    const weightedRoll = Math.random() * 100;
    const prize = weightedRoll < 65 ? prizes[0] : weightedRoll < 90 ? prizes[1] : prizes[2];
    const size = arenaSize();

    const candidates = Array.from({ length: 60 }, () => ({
      x: 18 + Math.random() * Math.max(1, size.width - 60),
      y: 55 + Math.random() * Math.max(1, size.height - 105)
    }));
    for (let y = 55; y < size.height - 50; y += 48) {
      for (let x = 18; x < size.width - 48; x += 56) {
        candidates.push({ x, y });
      }
    }

    for (const { x, y } of candidates) {
      const nearPlayer = Math.abs(x - player.x) < 82 && Math.abs(y - player.y) < 78;
      if (!nearPlayer && !overlapsObstacle(x, y, 42, 42, 10)) {
        collectible.x = x;
        collectible.y = y;
        collectible.points = prize.points;
        collectible.label = prize.label;
        collectible.active = true;
        collectibleElement.dataset.kind = prize.kind;
        collectibleElement.textContent = prize.icon;
        collectibleElement.style.left = `${x}px`;
        collectibleElement.style.top = `${y}px`;
        collectibleElement.setAttribute("aria-label", `${prize.label}, ${prize.points} points`);
        collectibleElement.classList.add("is-visible");
        return;
      }
    }

    collectible.active = true;
    collectible.x = 18;
    collectible.y = 55;
    collectible.points = prize.points;
    collectible.label = prize.label;
    collectibleElement.dataset.kind = prize.kind;
    collectibleElement.textContent = prize.icon;
    collectibleElement.style.left = "18px";
    collectibleElement.style.top = "55px";
    collectibleElement.setAttribute("aria-label", `${prize.label}, ${prize.points} points`);
    collectibleElement.classList.add("is-visible");
  }

  function intersectsCollectible() {
    return collectible.active &&
      player.x < collectible.x + 42 &&
      player.x + player.width > collectible.x &&
      player.y < collectible.y + 42 &&
      player.y + player.height > collectible.y;
  }

  function updateBestScore() {
    if (score <= bestScore) return;
    bestScore = score;
    bestElement.textContent = String(bestScore);
    try {
      window.localStorage.setItem(storageKey, String(bestScore));
    } catch (error) {
      storageAvailable = false;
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

  function finishGame() {
    isPlaying = false;
    directions.clear();
    playerElement.classList.remove("is-running");
    collectible.active = false;
    collectibleElement.classList.remove("is-visible");
    hintElement.textContent = "Snack hunt complete";
    hintElement.hidden = false;
    startButton.disabled = false;
    startButton.textContent = "Play Again";
    statusElement.textContent = `Time's up! Final score: ${score}. ${storageAvailable ? `Best score: ${bestScore}.` : "High score storage is unavailable in this browser context."}`;
  }

  function collectPrize() {
    score += collectible.points;
    scoreElement.textContent = String(score);
    const message = `${collectible.label} collected: +${collectible.points} point${collectible.points === 1 ? "" : "s"}.`;
    updateBestScore();
    placeCollectible();
    statusElement.textContent = message;
  }

  function movePlayer(deltaSeconds, elapsedSeconds) {
    const direction = currentDirection();
    let horizontal = Number(direction.right) - Number(direction.left);
    let vertical = Number(direction.down) - Number(direction.up);
    if (!horizontal && !vertical) {
      playerElement.classList.remove("is-running");
      return;
    }

    const length = Math.hypot(horizontal, vertical);
    horizontal /= length;
    vertical /= length;
    const speed = 178 * (1 + Math.min(4, Math.floor(elapsedSeconds / 12)) * .1);
    const nextX = player.x + horizontal * speed * deltaSeconds;
    const nextY = player.y + vertical * speed * deltaSeconds;
    const size = arenaSize();
    const boundedX = Math.max(10, Math.min(nextX, size.width - player.width - 10));
    const boundedY = Math.max(10, Math.min(nextY, size.height - player.height - 10));

    let x = player.x;
    let y = player.y;
    if (!overlapsObstacle(boundedX, player.y, player.width, player.height, 3)) x = boundedX;
    if (!overlapsObstacle(x, boundedY, player.width, player.height, 3)) y = boundedY;
    setPlayerPosition(x, y);
    playerElement.classList.add("is-running");

    if (intersectsCollectible()) collectPrize();
  }

  function gameFrame(timestamp) {
    if (!isPlaying) return;
    if (!lastFrameTime) lastFrameTime = timestamp;
    const elapsedSeconds = (timestamp - startTime) / 1000;
    const deltaSeconds = Math.min((timestamp - lastFrameTime) / 1000, .05);
    lastFrameTime = timestamp;
    const remaining = Math.max(0, 60 - Math.floor(elapsedSeconds));
    timeElement.textContent = String(remaining);

    if (remaining === 0) {
      finishGame();
      return;
    }

    movePlayer(deltaSeconds, elapsedSeconds);
    animationFrame = window.requestAnimationFrame(gameFrame);
  }

  function startGame() {
    window.cancelAnimationFrame(animationFrame);
    directions.clear();
    score = 0;
    scoreElement.textContent = "0";
    timeElement.textContent = "60";
    setPlayerPosition(24, arena.clientHeight - player.height - 24);
    isPlaying = true;
    startTime = window.performance.now();
    lastFrameTime = startTime;
    startButton.disabled = true;
    startButton.textContent = "Game Running";
    hintElement.hidden = true;
    playerElement.classList.remove("is-running");
    placeCollectible();
    statusElement.textContent = storageAvailable
      ? "Go! The snacks are scattered around the field."
      : "Go! High score storage is unavailable in this browser context.";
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
    if (!isPlaying) return;
    setPlayerPosition(player.x, player.y);
    const size = arenaSize();
    if (collectible.active && (
      collectible.x + 42 > size.width - 10 ||
      collectible.y + 42 > size.height - 10 ||
      overlapsObstacle(collectible.x, collectible.y, 42, 42, 10)
    )) {
      placeCollectible();
    }
  });

  document.querySelectorAll(".snack-dpad [data-direction]").forEach((button) => {
    const direction = button.dataset.direction;
    const key = `${direction}:touch`;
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
  restartButton.addEventListener("click", startGame);
  setPlayerPosition(24, arena.clientHeight - player.height - 24);
})();
