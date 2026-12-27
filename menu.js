(() => {
  const stage = document.getElementById("menu-stage");
  if (!stage || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const maxTilt = 2.2;
  const smoothing = 0.075;
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let frame = 0;
  let planeWidth = stage.clientWidth;
  let planeHeight = stage.clientHeight;

  // Track the actual CSS plane dimensions, not a fixed viewport measurement.
  const resizeObserver = new ResizeObserver(() => {
    planeWidth = stage.clientWidth;
    planeHeight = stage.clientHeight;
  });
  resizeObserver.observe(stage);

  const clamp = value => Math.max(-maxTilt, Math.min(maxTilt, value));

  function updatePointer(event) {
    const bounds = stage.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;

    // Normalize pointer displacement by the live plane dimensions. The
    // response therefore remains proportional as the menu resizes.
    const normalizedX = (event.clientX - centerX) / Math.max(1, planeWidth);
    const normalizedY = (event.clientY - centerY) / Math.max(1, planeHeight);
    targetY = clamp(normalizedX * maxTilt * 2);
    targetX = clamp(-normalizedY * maxTilt * 2);

    if (!frame) frame = requestAnimationFrame(animate);
  }

  function resetPointer() {
    targetX = 0;
    targetY = 0;
    if (!frame) frame = requestAnimationFrame(animate);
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

  stage.addEventListener("pointermove", updatePointer);
  stage.addEventListener("pointerleave", resetPointer);
})();
