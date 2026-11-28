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
  const trail = document.getElementById("trail");
  const welcomeText = document.getElementById("welcomeText");
  const continueHint = document.getElementById("continueHint");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let completed = false;
  let startTime = null;
  let hintTimer = null;

  function finishIntro() {
    if (!completed) return;
    intro.classList.add("finished");
    document.body.classList.remove("intro-active");
    sessionStorage.setItem("portfolioIntroSeen", "true");
  }

  function revealReady() {
    completed = true;
    continueHint.classList.add("visible");
  }

  function runAnimation(timestamp) {
    if (!startTime) startTime = timestamp;
    const elapsed = timestamp - startTime;

    if (reduceMotion) {
      runner.style.left = "66%";
      welcomeText.classList.add("revealed");
      trail.classList.add("visible");
      revealReady();
      return;
    }

    const runDuration = 2700;
    const pauseDuration = 500;
    const revealDuration = 2200;
    const runEnd = runDuration;
    const pauseEnd = runEnd + pauseDuration;
    const revealEnd = pauseEnd + revealDuration;
    const progress = Math.min(elapsed / runDuration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    const endPosition = window.innerWidth < 680 ? 63 : 68;
    const startPosition = -22;

    if (elapsed < runEnd) {
      runner.classList.add("running");
      runner.classList.remove("paused");
      const position = startPosition + (endPosition - startPosition) * ease;
      runner.style.left = `${position}%`;
      trail.classList.add("visible");
    } else if (elapsed < pauseEnd) {
      runner.classList.remove("running");
      runner.classList.add("paused");
      runner.style.left = `${endPosition}%`;
    } else if (elapsed < revealEnd) {
      const revealProgress = (elapsed - pauseEnd) / revealDuration;
      welcomeText.classList.add("revealed");
      welcomeText.style.backgroundPosition = `${100 - revealProgress * 100}% 0`;
      trail.classList.add("visible");
    } else {
      welcomeText.style.backgroundPosition = "0 0";
      trail.classList.remove("visible");
      runner.classList.remove("running");
      if (!completed) revealReady();
      return;
    }

    requestAnimationFrame(runAnimation);
  }

  requestAnimationFrame(runAnimation);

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

  hintTimer = window.setTimeout(revealReady, 7000);
  intro.addEventListener("transitionend", () => {
    if (intro.classList.contains("finished")) window.clearTimeout(hintTimer);
  }, { once: true });
}

initializeIntro();

const stations = Array.from(document.querySelectorAll(".maze-station"));
const mazeHamster = document.getElementById("mazeHamster");
const xpValue = document.getElementById("xpValue");
const mazeStatus = document.getElementById("mazeStatus");
let currentStation = 0;

if (stations.length && mazeHamster && xpValue && mazeStatus) {
  const mobile = () => window.matchMedia("(max-width: 680px)").matches;
  const stationPositions = [
    mobile() ? { left: "9px", bottom: "18px" } : { left: "5%", bottom: "2px" },
    mobile() ? { left: "9px", bottom: "132px" } : { left: "31%", bottom: "2px" },
    mobile() ? { left: "9px", bottom: "243px" } : { left: "57%", bottom: "2px" },
    mobile() ? { left: "9px", bottom: "354px" } : { left: "78%", bottom: "2px" }
  ];
  const messages = [
    "Curiosity is the first turn in the trail.",
    "Learning grows through patient, small steps.",
    "Creation turns questions into something real.",
    "Growth comes from reflection and trying again."
  ];

  stations.forEach((station, index) => {
    station.addEventListener("click", () => {
      if (index !== currentStation) {
        mazeStatus.textContent = index < currentStation
          ? "This station is already part of your journey."
          : "Follow the numbered trail from station " + (currentStation + 1) + ".";
        return;
      }

      station.classList.add("completed");
      station.setAttribute("aria-pressed", "true");
      xpValue.textContent = String(index + 1);
      mazeStatus.textContent = messages[index];

      mazeHamster.style.left = stationPositions[index].left;
      mazeHamster.style.bottom = stationPositions[index].bottom;
      currentStation = index + 1;

      if (currentStation === stations.length) {
        mazeStatus.textContent = "Journey complete - curiosity, learning, creation, and growth all move together.";
      }
    });
  });

  window.addEventListener("resize", () => {
    stationPositions[0] = mobile() ? { left: "9px", bottom: "18px" } : { left: "5%", bottom: "2px" };
    stationPositions[1] = mobile() ? { left: "9px", bottom: "132px" } : { left: "31%", bottom: "2px" };
    stationPositions[2] = mobile() ? { left: "9px", bottom: "243px" } : { left: "57%", bottom: "2px" };
    stationPositions[3] = mobile() ? { left: "9px", bottom: "354px" } : { left: "78%", bottom: "2px" };
  });
}
