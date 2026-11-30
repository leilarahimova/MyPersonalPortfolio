"use strict";

document.body.classList.add("intro-active");

const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });

  navLinks.addEventListener("click", (event) => {
    if (event.target.matches("a")) {
      navLinks.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    }
  });
}

const year = document.getElementById("currentYear");
if (year) year.textContent = new Date().getFullYear();

function addAmbientHamsters(stage) {
  const layer = document.createElement("div");
  layer.className = "intro-ambience";
  layer.setAttribute("aria-hidden", "true");

  const lanes = [8, 19, 30, 67, 76, 85];
  const hamsters = Array.from({ length: 6 }, (_, index) => {
    const imagePath = `hamster/random hamsters/h${Math.floor(Math.random() * 6) + 1}.jpeg`;
    const duration = 17 + Math.random() * 11;
    const hamster = document.createElement("img");
    hamster.className = "intro-ambience__hamster";
    hamster.src = imagePath;
    hamster.alt = "";
    hamster.loading = "eager";
    hamster.decoding = "async";
    hamster.fetchPriority = "low";
    hamster.style.setProperty("--lane", `${lanes[index] + (Math.random() - .5) * 2}%`);
    hamster.style.setProperty("--duration", `${duration.toFixed(2)}s`);
    hamster.style.setProperty("--delay", `${(-Math.random() * duration).toFixed(2)}s`);
    hamster.style.setProperty("--hamster-mask", `url("../${imagePath}")`);
    hamster.style.animationDirection = Math.random() < .5 ? "alternate" : "alternate-reverse";
    layer.append(hamster);
    return hamster;
  });

  stage.prepend(layer);
  return hamsters;
}

function initializeIntro() {
  const intro = document.getElementById("intro");
  if (!intro) {
    document.body.classList.remove("intro-active");
    return;
  }

  if (sessionStorage.getItem("portfolioIntroSeen") === "true") {
    intro.classList.add("finished");
    document.body.classList.remove("intro-active");
    return;
  }

  const runner = document.getElementById("hamsterRunner");
  const stage = document.getElementById("welcomeStage");
  const welcomeCopy = document.getElementById("welcomeCopy");
  const trail = document.getElementById("trail");
  const welcomeText = document.getElementById("welcomeText");
  const continueHint = document.getElementById("continueHint");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ambientHamsters = addAmbientHamsters(stage);
  let completed = false;
  let startTime = null;
  let animationFrame = 0;

  function finishIntro() {
    if (!completed) return;
    completed = false;
    window.cancelAnimationFrame(animationFrame);
    const runnerWidth = runner.getBoundingClientRect().width;
    runner.dataset.pose = "running";
    runner.classList.add("running", "departing");
    runner.style.transform = `translate3d(${stage.clientWidth + runnerWidth}px, 0, 0)`;
    intro.classList.add("leaving");
    document.body.classList.add("world-arriving");
    sessionStorage.setItem("portfolioIntroSeen", "true");
    window.setTimeout(() => {
      intro.classList.add("finished");
      document.body.classList.remove("intro-active");
      window.setTimeout(() => document.body.classList.remove("world-arriving"), 950);
    }, 120);
  }

  function revealReady() {
    completed = true;
    ambientHamsters.forEach((hamster) => {
      hamster.style.animationPlayState = "paused";
    });
    continueHint.classList.add("visible");
    continueHint.tabIndex = 0;
    continueHint.focus({ preventScroll: true });
  }

  function runAnimation(timestamp) {
    if (!startTime) startTime = timestamp;
    const elapsed = timestamp - startTime;
    const stageWidth = stage.clientWidth;
    const runnerWidth = runner.getBoundingClientRect().width;
    const startX = -runnerWidth;
    const pauseX = (stageWidth - runnerWidth) / 2;
    const endX = stageWidth + runnerWidth * 0.15;

    if (reduceMotion) {
      runner.style.transform = `translate3d(${pauseX}px, 0, 0)`;
      welcomeText.style.clipPath = "inset(0 0 0 0)";
      revealReady();
      return;
    }

    const firstRun = 3600;
    const pauseDuration = 420;
    const secondRun = 3850;
    const pauseEnd = firstRun + pauseDuration;
    const animationEnd = pauseEnd + secondRun;
    let position;
    let moving = true;

    if (elapsed < firstRun) {
      const progress = Math.min(elapsed / firstRun, 1);
      const eased = progress * progress * (3 - 2 * progress);
      const variation = Math.sin(progress * Math.PI * 4) * .012 * Math.sin(progress * Math.PI);
      position = startX + (pauseX - startX) * (eased + variation);
    } else if (elapsed < pauseEnd) {
      position = pauseX;
      moving = false;
      runner.dataset.pose = "resting";
      runner.classList.remove("running");
    } else if (elapsed < animationEnd) {
      const progress = Math.min((elapsed - pauseEnd) / secondRun, 1);
      const eased = progress * progress * (3 - 2 * progress);
      const variation = Math.sin(progress * Math.PI * 4) * .012 * Math.sin(progress * Math.PI);
      position = pauseX + (endX - pauseX) * (eased + variation);
      runner.dataset.pose = "running";
    } else {
      position = endX;
      runner.style.transform = `translate3d(${position}px, 0, 0)`;
      welcomeText.style.clipPath = "inset(0 0 0 0)";
      trail.classList.remove("visible");
      runner.classList.remove("running");
      revealReady();
      return;
    }

    if (moving) {
      const bounce = -Math.abs(Math.sin(elapsed / 88)) * 6 - Math.abs(Math.sin(elapsed / 173)) * 2;
      runner.classList.add("running");
      runner.style.transform = `translate3d(${position}px, ${bounce}px, 0)`;
      trail.classList.add("visible");
    } else {
      runner.style.transform = `translate3d(${position}px, 0, 0)`;
      trail.classList.remove("visible");
    }

    const textBounds = welcomeCopy.getBoundingClientRect();
    const brushPoint = position + runnerWidth * .5;
    const reveal = Math.max(0, Math.min(1, (brushPoint - textBounds.left) / textBounds.width));
    welcomeText.style.clipPath = `inset(0 ${(1 - reveal) * 100}% 0 0)`;

    const runnerBounds = runner.getBoundingClientRect();
    trail.style.left = `${position - 68}px`;
    trail.style.top = `${runnerBounds.top + runnerBounds.height * .58}px`;
    animationFrame = window.requestAnimationFrame(runAnimation);
  }

  animationFrame = window.requestAnimationFrame(runAnimation);

  intro.addEventListener("click", () => {
    if (completed) finishIntro();
  });

  continueHint.addEventListener("click", (event) => {
    event.stopPropagation();
    if (completed) finishIntro();
  });

  window.addEventListener("keydown", (event) => {
    if (!completed) return;
    if (event.code === "Space" || event.code === "Enter") {
      event.preventDefault();
      finishIntro();
    }
  });
}

initializeIntro();

const stations = Array.from(document.querySelectorAll(".maze-station"));
const mazeHamster = document.getElementById("mazeHamster");
const xpValue = document.getElementById("xpValue");
const mazeStatus = document.getElementById("mazeStatus");
let currentStation = -1;

if (stations.length && mazeHamster && xpValue && mazeStatus) {
  const maze = document.getElementById("journeyMaze");
  const mobile = () => window.matchMedia("(max-width: 680px)").matches;
  const stories = [
    "I follow the questions that catch my attention; that is usually where a new idea begins.",
    "I love bringing my own touch to what I make, especially through visuals, editing, and little details.",
    "When I hit a tricky problem, I slow down, look closer, and try another way.",
    "I want to keep combining what I learn with what I love, and build something meaningful of my own."
  ];
  let movementTimer = 0;

  function positionForStation(index) {
    const mazeBounds = maze.getBoundingClientRect();
    const stationBounds = stations[index].getBoundingClientRect();
    const hamsterWidth = mazeHamster.offsetWidth;
    const hamsterHeight = mazeHamster.offsetHeight;

    if (mobile()) {
      return {
        left: 8,
        top: stationBounds.top - mazeBounds.top + (stationBounds.height - hamsterHeight) / 2
      };
    }

    return {
      left: stationBounds.left - mazeBounds.left + (stationBounds.width - hamsterWidth) / 2,
      top: maze.clientHeight - hamsterHeight - 4
    };
  }

  function startPosition() {
    if (mobile()) return positionForStation(0);

    const firstStop = positionForStation(0);
    return { left: Math.max(0, firstStop.left - 70), top: firstStop.top };
  }

  function moveHamster(position) {
    mazeHamster.classList.add("is-moving");
    mazeHamster.style.left = `${position.left}px`;
    mazeHamster.style.top = `${position.top}px`;
    window.clearTimeout(movementTimer);
    movementTimer = window.setTimeout(() => {
      mazeHamster.classList.remove("is-moving");
    }, 720);
  }

  const initialPosition = startPosition();
  mazeHamster.style.left = `${initialPosition.left}px`;
  mazeHamster.style.top = `${initialPosition.top}px`;

  stations.forEach((station, index) => {
    station.addEventListener("click", () => {
      if (index !== currentStation + 1) {
        const nextStation = stations[currentStation + 1];
        mazeStatus.textContent = index <= currentStation
          ? "You have already visited this stop. Your trail keeps moving forward."
          : `Follow the trail to ${nextStation.querySelector("strong").textContent} first.`;
        return;
      }

      station.classList.add("completed");
      station.setAttribute("aria-pressed", "true");
      xpValue.textContent = String(index + 1);
      mazeStatus.textContent = stories[index];
      moveHamster(positionForStation(index));
      currentStation = index;

      if (currentStation === stations.length - 1) {
        mazeStatus.textContent = `${stories[index]} That’s the future I’m working toward, one small step at a time.`;
      }
    });
  });

  window.addEventListener("resize", () => {
    window.requestAnimationFrame(() => {
      const position = currentStation >= 0 ? positionForStation(currentStation) : startPosition();
      mazeHamster.style.left = `${position.left}px`;
      mazeHamster.style.top = `${position.top}px`;
    });
  });
}
