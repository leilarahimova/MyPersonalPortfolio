"use strict";

(() => {
  const destinations = [
    { key: "home", label: "Home", href: "index.html", slot: 0 },
    { key: "projects", label: "Projects", href: "projects.html", slot: 72 },
    { key: "memories", label: "Memories", href: "memories.html", slot: 144 },
    { key: "hamster", label: "My Hamster", href: "hamster.html", slot: 216 },
    { key: "about", label: "About", href: "about.html", slot: 288 }
  ];

  const launcher = document.getElementById("wheelLauncher");
  if (!launcher) return;

  const labelPoints = {
    home: [50, 27],
    projects: [71.9, 42.9],
    memories: [63.5, 68.6],
    hamster: [36.5, 68.6],
    about: [28.1, 42.9]
  };

  function currentDestination() {
    const file = window.location.pathname.split("/").pop() || "index.html";
    return destinations.find((destination) => destination.href === file) || destinations[0];
  }

  function pointOnWheel(angle, radius) {
    const radians = angle * Math.PI / 180;
    return [
      (200 + Math.sin(radians) * radius).toFixed(2),
      (200 - Math.cos(radians) * radius).toFixed(2)
    ];
  }

  function sectorPath(slot) {
    const radius = 136;
    const [startX, startY] = pointOnWheel(slot - 36, radius);
    const [endX, endY] = pointOnWheel(slot + 36, radius);
    return `M 200 200 L ${startX} ${startY} A ${radius} ${radius} 0 0 1 ${endX} ${endY} Z`;
  }

  const dialog = document.createElement("dialog");
  dialog.id = "wheelDialog";
  dialog.className = "wheel-dialog";
  dialog.setAttribute("aria-labelledby", "wheelTitle");

  const sectorMarkup = destinations.map((destination) =>
    `<path class="wheel-segment" data-segment="${destination.key}" d="${sectorPath(destination.slot)}"></path>`
  ).join("");

  const linkMarkup = destinations.map((destination) => {
    const [left, top] = labelPoints[destination.key];
    return `<a class="wheel-label" data-page="${destination.key}" href="${destination.href}" style="left:${left}%;top:${top}%"><span class="wheel-label__text">${destination.label}</span></a>`;
  }).join("");

  dialog.innerHTML = `
    <div class="wheel-dialog__panel">
      <button class="wheel-dialog__close" type="button" aria-label="Close wheel navigation"><span aria-hidden="true">×</span></button>
      <p class="eyebrow">A little world to explore</p>
      <h2 id="wheelTitle">Where to next?</h2>
      <p class="wheel-dialog__intro">Choose a room and let the wheel carry you there.</p>
      <div class="wheel-stage">
        <div class="wheel-stand" aria-hidden="true"><span></span><i></i></div>
        <div class="wheel-assembly" id="wheelAssembly">
          <div class="wheel-rotor" aria-hidden="true">
            <svg class="wheel-face" viewBox="0 0 400 400" focusable="false">
              <defs>
                <radialGradient id="wheelSurface" cx="45%" cy="35%" r="70%">
                  <stop offset="0%" stop-color="#fffaf0"></stop>
                  <stop offset="100%" stop-color="#ead9bd"></stop>
                </radialGradient>
                <radialGradient id="wheelHighlight" cx="50%" cy="45%" r="70%">
                  <stop offset="0%" stop-color="#e7c98e"></stop>
                  <stop offset="100%" stop-color="#c99550"></stop>
                </radialGradient>
              </defs>
              <circle class="wheel-surface" cx="200" cy="200" r="137"></circle>
              ${sectorMarkup}
              <circle class="wheel-running-track" cx="200" cy="200" r="147"></circle>
              <circle class="wheel-running-track-highlight" cx="200" cy="200" r="147"></circle>
              <circle class="wheel-inner-track" cx="200" cy="200" r="137"></circle>
            </svg>
          </div>
          <div class="wheel-hamster-layer" id="wheelHamsterLayer" aria-hidden="true">
            <span class="wheel-contact-shadow"></span>
            <img class="wheel-hamster" id="wheelHamster" src="hamster/hamster in the wheel.png" alt="">
          </div>
          <img class="wheel-rim" src="hamster/hamster wheel rim.png" alt="">
          <nav class="wheel-label-orbit" id="wheelLabels" aria-label="Portfolio destinations">
            ${linkMarkup}
          </nav>
          <div class="wheel-hub" aria-hidden="true">
            <svg viewBox="0 0 48 48" focusable="false">
              <path d="M24 25c-5.8 0-10 3.3-10 7.2 0 3.4 3.5 5.2 10 5.2s10-1.8 10-5.2C34 28.3 29.8 25 24 25Z"></path>
              <ellipse cx="12.2" cy="20" rx="4.1" ry="5.3"></ellipse>
              <ellipse cx="21" cy="14" rx="4.1" ry="5.3"></ellipse>
              <ellipse cx="30" cy="14.5" rx="4.1" ry="5.3"></ellipse>
              <ellipse cx="37" cy="21" rx="4.1" ry="5.3"></ellipse>
            </svg>
          </div>
        </div>
      </div>
      <p class="wheel-status" id="wheelStatus" aria-live="polite">The highlighted room is where you are now.</p>
      <p class="wheel-key-help">Use the arrow keys to move between rooms, then press Enter.</p>
    </div>
  `;

  document.body.append(dialog);

  const wheelAssembly = dialog.querySelector("#wheelAssembly");
  const labelOrbit = dialog.querySelector("#wheelLabels");
  const hamsterLayer = dialog.querySelector("#wheelHamsterLayer");
  const hamster = dialog.querySelector("#wheelHamster");
  const status = dialog.querySelector("#wheelStatus");
  const closeButton = dialog.querySelector(".wheel-dialog__close");
  const destinationLabel = document.getElementById("currentDestination");
  const links = Array.from(dialog.querySelectorAll(".wheel-label"));
  const segments = Array.from(dialog.querySelectorAll(".wheel-segment"));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const currentPage = currentDestination();

  let wheelAngle = 180 - currentPage.slot;
  let animationFrame = 0;
  let animationToken = 0;
  let isAnimating = false;
  let isNavigating = false;

  function normalizeAngle(angle) {
    return ((angle % 360) + 360) % 360;
  }

  function differenceFromBottom(angle) {
    return Math.abs(((normalizeAngle(angle) - 180 + 540) % 360) - 180);
  }

  function destinationUnderHamster(angle) {
    return destinations.reduce((nearest, destination) => {
      const difference = differenceFromBottom(destination.slot + angle);
      return difference < nearest.difference ? { destination, difference } : nearest;
    }, { destination: destinations[0], difference: Infinity }).destination;
  }

  function updateWheel(angle) {
    wheelAngle = angle;
    wheelAssembly.style.transform = `rotate(${angle}deg)`;
    hamsterLayer.style.transform = `rotate(${-angle}deg)`;
    labelOrbit.style.setProperty("--wheel-angle", `${angle}deg`);

    const under = destinationUnderHamster(angle);
    segments.forEach((segment) => {
      segment.classList.toggle("is-under-hamster", segment.dataset.segment === under.key);
    });
    links.forEach((link) => {
      link.classList.toggle("is-under-hamster", link.dataset.page === under.key);
    });
  }

  function targetAngle(destination) {
    return 180 - destination.slot;
  }

  function shortestTurn(from, to) {
    return ((to - from + 540) % 360) - 180;
  }

  function destinationFromUrl(url) {
    if (url.origin !== window.location.origin) return null;
    const file = url.pathname.split("/").pop() || "index.html";
    return destinations.find((destination) => destination.href === file) || null;
  }

  function openWheel() {
    if (!dialog.open) dialog.showModal();
    launcher.setAttribute("aria-expanded", "true");
    const currentLink = dialog.querySelector(`[data-page="${currentPage.key}"]`);
    if (currentLink) currentLink.focus({ preventScroll: true });
  }

  function cancelSpin() {
    if (!isAnimating) return;
    isAnimating = false;
    animationToken += 1;
    window.cancelAnimationFrame(animationFrame);
    hamster.classList.remove("is-running");
    dialog.classList.remove("is-spinning");
    updateWheel(targetAngle(currentPage));
    status.textContent = "The highlighted room is where you are now.";
  }

  function startRoomTransition(destination) {
    isNavigating = true;
    sessionStorage.setItem("wheelRoomDestination", destination.key);
    dialog.close();
    document.body.classList.add("wheel-room-leaving");
    const delay = reducedMotion.matches ? 0 : 320;
    window.setTimeout(() => window.location.assign(destination.href), delay);
  }

  function moveToDestination(destination) {
    if (isAnimating || isNavigating) return;
    if (destination.key === currentPage.key) {
      if (dialog.open) dialog.close();
      return;
    }

    if (!dialog.open) openWheel();

    const token = ++animationToken;
    const initialAngle = wheelAngle;
    const delta = shortestTurn(initialAngle, targetAngle(destination));

    if (reducedMotion.matches || Math.abs(delta) < .1) {
      updateWheel(targetAngle(destination));
      completeTurn(destination);
      return;
    }

    isAnimating = true;
    dialog.classList.add("is-spinning");
    hamster.classList.add("is-running");
    status.textContent = `The wheel is turning toward ${destination.label}.`;

    const direction = Math.sign(delta);
    const overshoot = direction * Math.min(2.2, Math.abs(delta) * .014);
    const cruiseAngle = targetAngle(destination) + overshoot;
    const cruiseDelta = cruiseAngle - initialAngle;
    const cruiseDuration = 520 + Math.min(440, Math.abs(delta) * 2.4);
    const settleDuration = 180;
    let startTime = null;

    function animate(timestamp) {
      if (token !== animationToken) return;
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      let angle;
      let angularVelocity;

      if (elapsed < cruiseDuration) {
        const progress = elapsed / cruiseDuration;
        const eased = .5 - .5 * Math.cos(Math.PI * progress);
        angle = initialAngle + cruiseDelta * eased;
        angularVelocity = cruiseDelta * Math.PI * .5 * Math.sin(Math.PI * progress) / cruiseDuration;
      } else if (elapsed < cruiseDuration + settleDuration) {
        const progress = (elapsed - cruiseDuration) / settleDuration;
        const eased = .5 - .5 * Math.cos(Math.PI * progress);
        angle = cruiseAngle + (targetAngle(destination) - cruiseAngle) * eased;
        angularVelocity = (targetAngle(destination) - cruiseAngle) * Math.PI * .5 * Math.sin(Math.PI * progress) / settleDuration;
      } else {
        updateWheel(targetAngle(destination));
        hamster.style.setProperty("--stride-duration", ".62s");
        completeTurn(destination);
        return;
      }

      updateWheel(angle);
      const peakVelocity = Math.max(.001, Math.abs(cruiseDelta) * Math.PI * .5 / cruiseDuration);
      const speed = Math.min(1, Math.abs(angularVelocity) / peakVelocity);
      hamster.style.setProperty("--stride-duration", `${.62 - speed * .45}s`);
      animationFrame = window.requestAnimationFrame(animate);
    }

    animationFrame = window.requestAnimationFrame(animate);
  }

  function completeTurn(destination) {
    isAnimating = false;
    isNavigating = true;
    hamster.classList.remove("is-running");
    dialog.classList.remove("is-spinning");
    status.textContent = `${destination.label} is beneath the hamster. Following the wheel into this room.`;
    window.setTimeout(() => startRoomTransition(destination), reducedMotion.matches ? 0 : 170);
  }

  destinations.forEach((destination) => {
    const link = dialog.querySelector(`[data-page="${destination.key}"]`);
    if (destination.key === currentPage.key) link.setAttribute("aria-current", "page");
  });
  if (destinationLabel) destinationLabel.textContent = currentPage.label;
  updateWheel(wheelAngle);

  launcher.addEventListener("click", openWheel);
  closeButton.addEventListener("click", () => dialog.close());

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("close", () => {
    launcher.setAttribute("aria-expanded", "false");
    if (!isNavigating) cancelSpin();
  });

  dialog.addEventListener("keydown", (event) => {
    if (isAnimating || (event.key !== "ArrowRight" && event.key !== "ArrowLeft")) return;
    const focusedLink = event.target.closest(".wheel-label");
    if (!focusedLink) return;
    event.preventDefault();
    const index = links.indexOf(focusedLink);
    const direction = event.key === "ArrowRight" ? 1 : -1;
    links[(index + direction + links.length) % links.length].focus();
  });

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element)) return;
    const anchor = event.target.closest("a[href]");
    if (!anchor || anchor.target && anchor.target !== "_self" || anchor.hasAttribute("download")) return;

    const url = new URL(anchor.href, window.location.href);
    const destination = destinationFromUrl(url);
    if (!destination) return;
    if (destination.key === currentPage.key && url.hash) return;
    event.preventDefault();
    if (isAnimating || isNavigating) return;
    if (destination.key === currentPage.key) {
      if (dialog.open) dialog.close();
      return;
    }

    moveToDestination(destination);
  });

  const arrivingFrom = sessionStorage.getItem("wheelRoomDestination");
  if (arrivingFrom) {
    sessionStorage.removeItem("wheelRoomDestination");
    document.body.dataset.wheelArrival = arrivingFrom;
    document.body.classList.add("wheel-room-arriving");
    window.setTimeout(() => document.body.classList.remove("wheel-room-arriving"), 520);
  }
})();
