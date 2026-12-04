"use strict";

document.body.classList.add("intro-active");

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

  const pageRegions = [
    document.getElementById("siteHeader"),
    document.getElementById("mainContent"),
    document.querySelector(".site-footer")
  ].filter(Boolean);
  pageRegions.forEach((region) => {
    region.inert = true;
    region.setAttribute("aria-hidden", "true");
  });
  intro.focus({ preventScroll: true });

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
      pageRegions.forEach((region) => {
        region.inert = false;
        region.removeAttribute("aria-hidden");
      });
      document.getElementById("mainContent").focus({ preventScroll: true });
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
    if (event.key === "Tab") {
      event.preventDefault();
      if (completed) continueHint.focus({ preventScroll: true });
      return;
    }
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
  const journeyEnd = document.getElementById("journeyEnd");
  let movementTimer = 0;
  let activeIndex = -1;
  let isMoving = false;

  function positionForStation(index) {
    const mazeBounds = maze.getBoundingClientRect();
    const stationBounds = stations[index].getBoundingClientRect();
    return {
      left: stationBounds.left - mazeBounds.left + 18,
      top: stationBounds.top - mazeBounds.top - 10
    };
  }

  function startPosition() {
    return {
      left: 24,
      top: maze.clientHeight - mazeHamster.offsetHeight - 24
    };
  }

  function moveHamster(position, onArrival) {
    let arrived = false;
    const finishMovement = () => {
      if (arrived) return;
      arrived = true;
      mazeHamster.removeEventListener("transitionend", handleTransitionEnd);
      window.clearTimeout(movementTimer);
      mazeHamster.classList.remove("is-moving");
      isMoving = false;
      onArrival();
    };
    const handleTransitionEnd = (event) => {
      if (event.target === mazeHamster && event.propertyName === "left") finishMovement();
    };

    window.clearTimeout(movementTimer);
    mazeHamster.removeEventListener("transitionend", handleTransitionEnd);
    mazeHamster.addEventListener("transitionend", handleTransitionEnd);
    isMoving = true;
    mazeHamster.classList.add("is-moving");
    mazeHamster.style.left = `${position.left}px`;
    mazeHamster.style.top = `${position.top}px`;
    movementTimer = window.setTimeout(finishMovement, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 760);
  }

  const initialPosition = startPosition();
  mazeHamster.style.left = `${initialPosition.left}px`;
  mazeHamster.style.top = `${initialPosition.top}px`;

  stations.forEach((station, index) => {
    station.addEventListener("click", () => {
      if (isMoving) return;

      if (index !== currentStation + 1) {
        const nextStation = stations[currentStation + 1];
        mazeStatus.textContent = index <= currentStation
          ? "This chapter is already part of your story. Follow the trail forward."
          : `Open “${nextStation.querySelector("strong").textContent}” first to continue the story.`;
        return;
      }

      activeIndex = index;
      mazeStatus.textContent = `The hamster is on its way to “${station.querySelector("strong").textContent}.”`;
      moveHamster(positionForStation(index), () => {
        station.classList.remove("is-next", "is-locked");
        station.classList.add("is-open");
        station.querySelector(".chapter-state").textContent = "CHAPTER UNLOCKED";
        station.querySelector(".chapter-story").setAttribute("aria-hidden", "false");
        station.setAttribute("aria-expanded", "true");
        station.removeAttribute("aria-disabled");
        xpValue.textContent = String(index + 1);
        currentStation = index;

        const nextStation = stations[index + 1];
        if (nextStation) {
          nextStation.classList.remove("is-locked");
          nextStation.classList.add("is-next");
          nextStation.setAttribute("aria-disabled", "false");
          mazeStatus.textContent = `“${station.querySelector("strong").textContent}” is now open. The next chapter is ready when you are.`;
        } else {
          mazeStatus.textContent = `“${station.querySelector("strong").textContent}” is now open. The story is still being written.`;
          if (journeyEnd) {
            journeyEnd.hidden = false;
            window.requestAnimationFrame(() => journeyEnd.classList.add("is-visible"));
          }
        }
      });
    });
  });

  window.addEventListener("resize", () => {
    window.requestAnimationFrame(() => {
      const position = isMoving
        ? positionForStation(activeIndex)
        : currentStation >= 0 ? positionForStation(currentStation) : startPosition();
      mazeHamster.style.left = `${position.left}px`;
      mazeHamster.style.top = `${position.top}px`;
    });
  });
}
