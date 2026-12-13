/* Sculptural previews built from the seven approved UU images.
   Rotation is deliberately limited because their backs were not supplied. */
(() => {
  const canvas = document.querySelector("[data-character-model]");
  const stage = canvas?.closest(".character-stage");
  if (!canvas || !stage || !window.THREE || !THREE.GLTFLoader || !window.MAYUU_EMBEDDED_MODELS) return;
  window.MAYUU_3D_STATUS = "initializing";

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  } catch (_) {
    window.MAYUU_3D_STATUS = "WebGL unavailable";
    return;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const character = new THREE.Group();
  scene.add(character);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  camera.position.set(0, 0, 4);
  camera.lookAt(0, 0, 0);
  const loader = new THREE.GLTFLoader();
  const cache = new Map();
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let requestId = 0;
  let current = null;
  let targetX = 0;
  let targetY = 0;

  const modelKey = (identity, outfit) => {
    if (identity === "default") return "default";
    const prefix = { warmBalanced: "warm", darkSoft: "deep", lightElongated: "light" }[identity];
    return `${prefix}${outfit === "styled" ? "Styled" : "Basic"}`;
  };

  function sizeViewer() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const viewHeight = Math.max(2.28, 1.52 / (width / height));
    camera.top = viewHeight / 2;
    camera.bottom = -viewHeight / 2;
    camera.left = -viewHeight * width / height / 2;
    camera.right = viewHeight * width / height / 2;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function parseModel(key) {
    if (cache.has(key)) return Promise.resolve(cache.get(key));
    const encoded = window.MAYUU_EMBEDDED_MODELS[key];
    if (!encoded) return Promise.reject(new Error(`No UU model for ${key}`));
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return new Promise((resolve, reject) => {
      loader.parse(bytes.buffer, "", (gltf) => {
        gltf.scene.traverse((node) => {
          if (node.isMesh) {
            node.material.side = THREE.DoubleSide;
            node.material.needsUpdate = true;
          }
        });
        cache.set(key, gltf.scene);
        resolve(gltf.scene);
      }, reject);
    });
  }

  async function showModel(identity, outfit) {
    const key = modelKey(identity, outfit);
    const id = ++requestId;
    window.MAYUU_3D_STATUS = `loading ${key}`;
    stage.classList.remove("is-3d-ready");
    try {
      const model = await parseModel(key);
      if (id !== requestId) return;
      if (current) character.remove(current);
      current = model;
      current.rotation.set(0, 0, 0);
      character.add(current);
      sizeViewer();
      stage.classList.add("is-3d-ready");
      window.MAYUU_3D_STATUS = `ready ${key}`;
    } catch (error) {
      window.MAYUU_3D_STATUS = `error ${key}: ${error?.message || String(error)}`;
      console.warn("MAYUU 3D preview unavailable; using original image.", error);
    }
  }

  function animate() {
    if (stage.closest(".screen").classList.contains("is-active") && current) {
      current.rotation.y += (targetY - current.rotation.y) * (reducedMotion ? 1 : 0.1);
      current.rotation.x += (targetX - current.rotation.x) * (reducedMotion ? 1 : 0.1);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);
  }

  stage.addEventListener("pointermove", (event) => {
    if (reducedMotion || event.pointerType === "touch" && !event.buttons) return;
    const box = stage.getBoundingClientRect();
    targetY = Math.max(-0.22, Math.min(0.22, (event.clientX - box.left - box.width / 2) / box.width * 0.44));
    targetX = Math.max(-0.05, Math.min(0.05, (event.clientY - box.top - box.height / 2) / box.height * -0.1));
  });
  stage.addEventListener("pointerleave", () => { targetX = 0; targetY = 0; });
  window.addEventListener("mayuu:asset", (event) => showModel(event.detail.identity, event.detail.outfit));
  window.addEventListener("resize", sizeViewer);
  if (window.ResizeObserver) new ResizeObserver(sizeViewer).observe(stage);
  sizeViewer();
  showModel("default", "basic");
  animate();
})();
