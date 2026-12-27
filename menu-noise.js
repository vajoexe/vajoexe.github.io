(() => {
  const buttons = [...document.querySelectorAll(".menu-link")];
  if (!buttons.length) return;

  // This deliberately matches /js/noise.js: Math.random() grayscale pixels,
  // alpha 10, refreshed at 45 FPS. One shared square source is drawn through
  // each button's own clipped canvas, keeping noise off every other surface.
  const noise = document.createElement("canvas");
  const ctx = noise.getContext("2d");
  const frameInterval = 1000 / 45;
  let lastFrame = 0;
  let noiseSize = 1;

  const layers = buttons.map(button => {
    const layer = document.createElement("canvas");
    layer.className = "menu-link__noise";
    layer.setAttribute("aria-hidden", "true");
    button.prepend(layer);
    return { button, layer, context: layer.getContext("2d") };
  });

  function resize() {
    noiseSize = Math.max(1, ...layers.flatMap(({ button }) => [
      Math.ceil(button.clientWidth),
      Math.ceil(button.clientHeight)
    ]));
    noise.width = noiseSize;
    noise.height = noiseSize;

    for (const { button, layer } of layers) {
      const width = Math.max(1, Math.ceil(button.clientWidth));
      const height = Math.max(1, Math.ceil(button.clientHeight));
      if (layer.width !== width || layer.height !== height) {
        layer.width = width;
        layer.height = height;
      }
    }
  }

  function draw(timestamp) {
    requestAnimationFrame(draw);
    if (timestamp - lastFrame < frameInterval) return;
    lastFrame = timestamp;

    const image = ctx.createImageData(noise.width, noise.height);
    const data = image.data;

    for (let i = 0; i < data.length; i += 4) {
      const value = Math.random() * 255;
      data[i] = value;
      data[i + 1] = value;
      data[i + 2] = value;
      data[i + 3] = 10;
    }

    ctx.putImageData(image, 0, 0);

    for (const { button, layer, context } of layers) {
      const width = Math.max(1, Math.ceil(button.clientWidth));
      const height = Math.max(1, Math.ceil(button.clientHeight));
      if (layer.width !== width || layer.height !== height) {
        layer.width = width;
        layer.height = height;
      }
      context.clearRect(0, 0, width, height);
      context.drawImage(noise, 0, 0, noiseSize, noiseSize, 0, 0, width, height);
    }
  }

  const observer = new ResizeObserver(resize);
  for (const { button } of layers) observer.observe(button);
  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(draw);
})();
