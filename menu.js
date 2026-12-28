(() => {
  const stage = document.getElementById("menu-stage");
  if (!stage) return;

  // Keep the interaction breakpoint identical to the mobile layout in menu.css.
  const mobileQuery = window.matchMedia("(max-width: 700px)");
  const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const maxTilt = 5.5;
  const smoothing = 0.085;
  const edgePower = 1.65;
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let frame = 0;
  let trackingEnabled = false;
  let viewportWidth = document.documentElement.clientWidth;
  let viewportHeight = document.documentElement.clientHeight;

  function edgeResponse(value) {
    const magnitude = Math.min(1, Math.abs(value));
    return Math.sign(value) * Math.pow(magnitude, edgePower);
  }

  function animate() {
    currentX += (targetX - currentX) * smoothing;
    currentY += (targetY - currentY) * smoothing;
    stage.style.transform = `rotateX(${currentX.toFixed(3)}deg) rotateY(${currentY.toFixed(3)}deg)`;

    if (Math.abs(targetX - currentX) > 0.005 || Math.abs(targetY - currentY) > 0.005) {
      frame = requestAnimationFrame(animate);
    } else {
      currentX = targetX;
      currentY = targetY;
      stage.style.transform = `rotateX(${currentX.toFixed(3)}deg) rotateY(${currentY.toFixed(3)}deg)`;
      frame = 0;
    }
  }

  function scheduleAnimation() {
    if (!frame) frame = requestAnimationFrame(animate);
  }

  function updatePointer(event) {
    if (!trackingEnabled) return;

    const halfWidth = Math.max(1, viewportWidth / 2);
    const halfHeight = Math.max(1, viewportHeight / 2);
    const normalizedX = (event.clientX - halfWidth) / halfWidth;
    const normalizedY = (event.clientY - halfHeight) / halfHeight;

    // The response ramps up toward the viewport edges, with a hard tilt limit.
    targetY = edgeResponse(normalizedX) * maxTilt;
    targetX = -edgeResponse(normalizedY) * maxTilt;
    scheduleAnimation();
  }

  function resetPointer() {
    targetX = 0;
    targetY = 0;
    scheduleAnimation();
  }

  function updateViewportSize() {
    viewportWidth = document.documentElement.clientWidth;
    viewportHeight = document.documentElement.clientHeight;
  }

  function syncTrackingMode() {
    const shouldEnable =
      !mobileQuery.matches &&
      pointerQuery.matches &&
      !motionQuery.matches;

    if (shouldEnable === trackingEnabled) return;
    trackingEnabled = shouldEnable;

    if (!trackingEnabled) {
      // Cancel any in-flight tilt immediately when switching to mobile or
      // when the device no longer has a fine pointer / allows reduced motion.
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      targetX = targetY = currentX = currentY = 0;
      stage.style.transform = "rotateX(0deg) rotateY(0deg)";
    }
  }

  const resizeObserver = new ResizeObserver(updateViewportSize);
  resizeObserver.observe(document.documentElement);

  // The media-query change event is the same breakpoint signal CSS uses for
  // its mobile layout, so resizing and orientation changes toggle tracking.
  mobileQuery.addEventListener("change", syncTrackingMode);
  pointerQuery.addEventListener("change", syncTrackingMode);
  motionQuery.addEventListener("change", syncTrackingMode);

  document.documentElement.addEventListener("pointerover", updatePointer, { passive: true });
  window.addEventListener("pointermove", updatePointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", resetPointer);
  window.addEventListener("blur", resetPointer);
  window.addEventListener("resize", updateViewportSize, { passive: true });

  syncTrackingMode();
})();