(() => {
  const stage = document.getElementById("menu-stage");
  if (!stage || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Track across the full viewport, rather than only while the pointer is
  // directly over the menu. Read live viewport dimensions so the response
  // automatically follows resizes, zoom/layout changes, and orientation changes.
  const maxTilt = 5.5;
  const smoothing = 0.085;
  const edgePower = 1.65;
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let frame = 0;
  let viewportWidth = document.documentElement.clientWidth;
  let viewportHeight = document.documentElement.clientHeight;

  const resizeObserver = new ResizeObserver(() => {
    viewportWidth = document.documentElement.clientWidth;
    viewportHeight = document.documentElement.clientHeight;
  });
  resizeObserver.observe(document.documentElement);

  function edgeResponse(value) {
    const magnitude = Math.min(1, Math.abs(value));
    return Math.sign(value) * Math.pow(magnitude, edgePower);
  }

  function updatePointer(event) {
    const halfWidth = Math.max(1, viewportWidth / 2);
    const halfHeight = Math.max(1, viewportHeight / 2);
    const normalizedX = (event.clientX - halfWidth) / halfWidth;
    const normalizedY = (event.clientY - halfHeight) / halfHeight;

    // The response ramps up toward the viewport edges, with a stronger
    // change in the outer area and a hard limit to keep the tilt controlled.
    targetY = edgeResponse(normalizedX) * maxTilt;
    targetX = -edgeResponse(normalizedY) * maxTilt;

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

  // pointerover supplies coordinates when the pointer enters the newly loaded
  // document, including cases where it was already physically stationary
  // over the page during a reload. Browsers do not expose a general API for
  // querying the current pointer coordinates without a pointer event.
  document.documentElement.addEventListener("pointerover", updatePointer, { passive: true });
  window.addEventListener("pointermove", updatePointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", resetPointer);
  window.addEventListener("blur", resetPointer);
  window.addEventListener("resize", () => {
    viewportWidth = document.documentElement.clientWidth;
    viewportHeight = document.documentElement.clientHeight;
  }, { passive: true });
})();