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

  function updatePointer(event) {
    const bounds = stage.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    targetY = (x - 0.5) * maxTilt * 2;
    targetX = (0.5 - y) * maxTilt * 2;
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
