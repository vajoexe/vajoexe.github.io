const container = document.querySelector(".container");

const noise = document.createElement("canvas");
noise.style.position = "absolute";
noise.style.inset = "0";
noise.style.width = "100%";
noise.style.height = "100%";
noise.style.pointerEvents = "none";
noise.style.zIndex = "0";
noise.style.transform = "translate3d(0, 0, 0)";
noise.style.willChange = "transform";
noise.style.backfaceVisibility = "hidden";

container.appendChild(noise);

const ctx = noise.getContext("2d");

function resize() {
    noise.width = Math.max(1, container.clientWidth);
    noise.height = Math.max(1, container.clientHeight);
}

function drawOnMainThread() {
    let lastFrame = 0;
    const frameInterval = 1000 / 45;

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
    }

    requestAnimationFrame(draw);
}

let worker;
try {
    if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") {
        throw new Error("OffscreenCanvas workers are unavailable");
    }

    worker = new Worker("/js/noise-worker.js");
    worker.onmessage = event => {
        const { bitmap, width, height } = event.data;
        if (width !== noise.width || height !== noise.height) {
            bitmap.close();
            return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
    };
    worker.onerror = () => {
        worker.terminate();
        worker = null;
        drawOnMainThread();
    };
} catch {
    worker = null;
    drawOnMainThread();
}

function syncSize() {
    resize();
    if (worker) {
        worker.postMessage({
            type: "resize",
            width: noise.width,
            height: noise.height
        });
    }
}

window.addEventListener("resize", syncSize);
syncSize();
