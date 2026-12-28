let surface = null;
let context = null;
let width = 1;
let height = 1;

function resize(nextWidth, nextHeight) {
  width = Math.max(1, nextWidth);
  height = Math.max(1, nextHeight);
  surface = new OffscreenCanvas(width, height);
  context = surface.getContext("2d");
}

function render() {
  if (!surface || !context) return;

  const image = context.createImageData(width, height);
  const data = image.data;

  for (let i = 0; i < data.length; i += 4) {
    const value = Math.random() * 255;
    data[i] = value;
    data[i + 1] = value;
    data[i + 2] = value;
    data[i + 3] = 10;
  }

  context.putImageData(image, 0, 0);
  const bitmap = surface.transferToImageBitmap();
  postMessage({ bitmap, width, height }, [bitmap]);
}

onmessage = event => {
  const { type, width: nextWidth, height: nextHeight } = event.data;
  if (type === "resize") {
    resize(nextWidth, nextHeight);
    render();
  }
};

setInterval(render, 1000 / 45);
