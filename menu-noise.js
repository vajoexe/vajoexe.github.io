(() => {
  const shell = document.querySelector(".menu-shell");
  if (!shell) return;

  const canvas = document.createElement("canvas");
  canvas.className = "menu-noise";
  Object.assign(canvas.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "3"
  });
  shell.appendChild(canvas);

  const frameInterval = 1000 / 45;
  let lastFrame = 0;
  let animationFrame = 0;

  function resize() {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(shell.clientWidth * scale));
    const height = Math.max(1, Math.round(shell.clientHeight * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  function runFallback() {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    resize();

    function draw(timestamp) {
      animationFrame = requestAnimationFrame(draw);
      if (timestamp - lastFrame < frameInterval) return;
      lastFrame = timestamp;

      const image = ctx.createImageData(canvas.width, canvas.height);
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

    animationFrame = requestAnimationFrame(draw);
  }

  async function runWebGPU() {
    if (!navigator.gpu) return false;
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return false;
    const device = await adapter.requestDevice();
    if (!device) return false;

    const context = canvas.getContext("webgpu");
    if (!context) return false;

    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device, format, alphaMode: "premultiplied" });

    const shader = device.createShaderModule({
      code: `
        struct GrainUniforms {
          frame: f32,
          _padding0: f32,
          _padding1: f32,
          _padding2: f32,
        };

        @group(0) @binding(0)
        var<uniform> uniforms: GrainUniforms;

        @vertex
        fn vertexMain(@builtin(vertex_index) index: u32) -> @builtin(position) vec4<f32> {
          var positions = array<vec2<f32>, 3>(
            vec2<f32>(-1.0, -1.0),
            vec2<f32>( 3.0, -1.0),
            vec2<f32>(-1.0,  3.0)
          );
          return vec4<f32>(positions[index], 0.0, 1.0);
        }

        @fragment
        fn fragmentMain(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
          let pixel = floor(position.xy);
          let seed = dot(pixel, vec2<f32>(12.9898, 78.233)) + uniforms.frame * 37.719;
          let value = fract(sin(seed) * 43758.5453);
          let alpha = 10.0 / 255.0;
          return vec4<f32>(vec3<f32>(value) * alpha, alpha);
        }
      `
    });

    const uniforms = device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });

    const pipeline = device.createRenderPipeline({
      layout: "auto",
      vertex: { module: shader, entryPoint: "vertexMain" },
      fragment: {
        module: shader,
        entryPoint: "fragmentMain",
        targets: [{
          format,
          blend: {
            color: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" },
            alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" }
          }
        }]
      },
      primitive: { topology: "triangle-list" }
    });

    const bindGroup = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: uniforms } }]
    });

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(shell);

    let frame = 0;
    function draw(timestamp) {
      animationFrame = requestAnimationFrame(draw);
      if (timestamp - lastFrame < frameInterval) return;
      lastFrame = timestamp;
      frame += 1;

      device.queue.writeBuffer(uniforms, 0, new Float32Array([frame, 0, 0, 0]));
      const encoder = device.createCommandEncoder();
      const pass = encoder.beginRenderPass({
        colorAttachments: [{
          view: context.getCurrentTexture().createView(),
          clearValue: { r: 0, g: 0, b: 0, a: 0 },
          loadOp: "clear",
          storeOp: "store"
        }]
      });
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, bindGroup);
      pass.draw(3);
      pass.end();
      device.queue.submit([encoder.finish()]);
    }

    animationFrame = requestAnimationFrame(draw);
    return true;
  }

  window.addEventListener("resize", resize);
  resize();

  runWebGPU().then(available => {
    if (!available) runFallback();
  }).catch(() => runFallback());
})();
