// Legacy editor links share the same atelier and selection state.
if (location.hash === "#creator-shell") {
  location.replace("uu atelier.html" + location.search + location.hash);
}
/* MAYUU character creator.
 * The seven supplied PNGs are the only character assets used by the UI.
 * Identity properties are stored separately so future assets can become combinable.
 */

const mayuuCharacters = {
  default: {
    skin: "neutral",
    body: "default",
    hair: "neutral",
    basic: "assets/image-1素人uu.png",
  },
  warmBalanced: {
    skin: "warm",
    body: "balanced",
    hair: "short-bob",
    basic: "assets/image-2黄种人匀称uu素衣版.png",
    styled: "assets/image-5黄种人匀称uu装扮版.png",
  },
  darkSoft: {
    skin: "deep",
    body: "soft",
    hair: "volume-curl",
    basic: "assets/image-3黑种人丰满uu素衣版.png",
    styled: "assets/image-6黑种人丰满uu装扮版.png",
  },
  lightElongated: {
    skin: "light",
    body: "elongated",
    hair: "long-soft",
    basic: "assets/image-4白种人高瘦uu素衣版.png",
    styled: "assets/image-7白种人高瘦uu装扮版.png",
  },
};

let selectedSkin = "neutral";
let selectedBody = "default";
let selectedHair = "neutral";
let selectedOutfit = "basic";
let activePanel = null;
let selectedIdentity = "default";
let characterRenderToken = 0;
let toastTimer;
let activeFeaturePanel = null;
let cameraStream = null;
let scanTimer = null;
let savedCharacterState = null;

const identityLabels = {
  default: "DEFAULT UU",
  warmBalanced: "WARM / BALANCED",
  darkSoft: "DEEP / SOFT",
  lightElongated: "LIGHT / ELONGATED",
};

const bodyDetails = {
  default: "BASE / OPEN POSSIBILITY",
  warmBalanced: "BALANCED FORM / WARM TONE",
  darkSoft: "SOFT FORM / DEEP TONE",
  lightElongated: "ELONGATED FORM / LIGHT TONE",
};

const validRandomStates = [
  { identity: "default", outfit: "basic" },
  { identity: "warmBalanced", outfit: "basic" },
  { identity: "warmBalanced", outfit: "styled" },
  { identity: "darkSoft", outfit: "basic" },
  { identity: "darkSoft", outfit: "styled" },
  { identity: "lightElongated", outfit: "basic" },
  { identity: "lightElongated", outfit: "styled" },
];

// The garden has its own page. Only the active editor should load character assets.
document.addEventListener("DOMContentLoaded", () => {
  if (location.hash === "#creator-shell") return;
  if (document.querySelector("#creator-shell")) bootMAYUU();
  else startAmbientSketch();
});

async function bootMAYUU() {
  bindPanelTriggers();
  bindIdentityOptions();
  bindOutfitOptions();
  bindQuickPresets();
  bindRandomize();
  bindCompletionState();
  bindFeatureInteractions();
  bindGardenHome();
  initializeFromUrl();
  await verifyAllCharacterAssets();
  renderState();
  startAmbientSketch();
}

function bindGardenHome() {
  const gardenHome = document.querySelector("#shape-garden");
  const creatorShell = document.querySelector("#creator-shell");
  if (!gardenHome || !creatorShell) return;

  let isGardenHome = window.location.hash !== "#creator-shell";
  const syncGardenHome = () => document.body.classList.toggle("garden-home-active", isGardenHome);
  syncGardenHome();

  document.querySelector("[data-enter-creator]")?.addEventListener("click", (event) => {
    event.preventDefault();
    isGardenHome = false;
    syncGardenHome();
    history.replaceState(null, "", "#creator-shell");
    creatorShell.focus({ preventScroll: true });
  });

  document.querySelector(".garden-home-logo")?.addEventListener("click", (event) => {
    event.preventDefault();
    isGardenHome = true;
    syncGardenHome();
    window.location.href = event.currentTarget.getAttribute("href");
  });

}

function initializeFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const identity = params.get("state");
  const outfit = params.get("outfit") === "styled" ? "styled" : "basic";
  const panel = params.get("panel");
  if (identity && mayuuCharacters[identity]) applyIdentity(identity, outfit);
  if (["skin", "body", "hair", "outfit"].includes(panel)) activePanel = panel;
}

function allCharacterAssetPaths() {
  return Object.values(mayuuCharacters).flatMap((character) => Object.values(character).filter((value) => typeof value === "string" && value.includes("assets/")));
}

function verifyAllCharacterAssets() {
  const paths = [...new Set(allCharacterAssetPaths())];
  return Promise.all(paths.map((path) => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(path);
    image.onerror = () => reject(new Error(`MAYUU asset failed to load: ${path}`));
    image.src = path;
  }))).catch((error) => {
    showToast("A supplied MAYUU asset could not load.");
    console.error(error);
    return [];
  });
}

function bindPanelTriggers() {
  document.querySelectorAll("[data-panel-trigger]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const requestedPanel = trigger.dataset.panelTrigger;
      activePanel = activePanel === requestedPanel ? null : requestedPanel;
      renderPanels();
    });
  });

  document.querySelectorAll("[data-close-panel]").forEach((button) => {
    button.addEventListener("click", () => {
      activePanel = null;
      renderPanels();
    });
  });
}

function bindIdentityOptions() {
  document.querySelectorAll("[data-identity]").forEach((option) => {
    option.addEventListener("click", () => {
      applyIdentity(option.dataset.identity, "basic");
      renderState();
      showToast(`${identityLabels[selectedIdentity]} / BASIC`);
    });
  });
}

function bindOutfitOptions() {
  document.querySelectorAll("[data-outfit]").forEach((option) => {
    option.addEventListener("click", () => {
      if (selectedIdentity === "default") {
        activePanel = "body";
        renderPanels();
        showToast("Choose a body to explore different styles.");
        return;
      }
      selectedOutfit = option.dataset.outfit;
      renderState();
      showToast(`${identityLabels[selectedIdentity]} / ${selectedOutfit.toUpperCase()}`);
    });
  });
}

function bindQuickPresets() {
  document.querySelectorAll("[data-quick-preset]").forEach((button) => {
    button.addEventListener("click", () => {
      applyIdentity(button.dataset.quickPreset, button.dataset.quickOutfit || "basic");
      activePanel = null;
      renderState();
    });
  });
}

function bindRandomize() {
  document.querySelector("[data-randomize]")?.addEventListener("click", () => {
    const randomState = validRandomStates[Math.floor(Math.random() * validRandomStates.length)];
    applyIdentity(randomState.identity, randomState.outfit);
    activePanel = null;
    renderState();
    showToast(`EXPLORE / ${identityLabels[selectedIdentity]}`);
  });
}

function bindCompletionState() {
  const shell = document.querySelector(".creator-shell");
  const confirmation = document.querySelector("[data-confirmation]");
  if (!shell || !confirmation) return;

  document.querySelector("[data-complete]")?.addEventListener("click", () => {
    closeFeaturePanel();
    activePanel = null;
    renderPanels();
    shell.classList.add("is-complete");
    confirmation.setAttribute("aria-hidden", "false");
    showToast("THIS IS YOUR MAYUU");
  });

  document.querySelector("[data-back-to-edit]")?.addEventListener("click", () => {
    shell.classList.remove("is-complete");
    confirmation.setAttribute("aria-hidden", "true");
  });

  document.querySelector("[data-save-character]")?.addEventListener("click", (event) => {
    const savedCharacter = {
      identity: selectedIdentity,
      skin: selectedSkin,
      body: selectedBody,
      hair: selectedHair,
      outfit: selectedOutfit,
      asset: getCurrentCharacterAsset(),
      savedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem("mayuu-saved-character", JSON.stringify(savedCharacter));
      event.currentTarget.innerHTML = "CHARACTER SAVED <span>✓</span>";
      event.currentTarget.classList.add("is-saved");
      event.currentTarget.setAttribute("aria-label", "Character saved");
      showToast("CHARACTER SAVED.");
    } catch (error) {
      savedCharacterState = savedCharacter;
      event.currentTarget.innerHTML = "CHARACTER SAVED <span>✓</span>";
      event.currentTarget.classList.add("is-saved");
      event.currentTarget.setAttribute("aria-label", "Character saved for this session");
      showToast("CHARACTER SAVED FOR THIS SESSION.");
      console.warn("MAYUU character save unavailable.", error);
    }
  });
}

function bindFeatureInteractions() {
  document.querySelector("[data-scan-open]")?.addEventListener("click", () => openFeaturePanel("scan"));
  document.querySelector("[data-keychain-open]")?.addEventListener("click", () => openFeaturePanel("keychain"));

  document.querySelectorAll("[data-close-feature]").forEach((button) => {
    button.addEventListener("click", closeFeaturePanel);
  });

  document.querySelector("[data-upload-photo]")?.addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (file) readPhotoFile(file);
  });

  document.querySelector("[data-take-photo]")?.addEventListener("click", openCameraPreview);
  document.querySelector("[data-capture-photo]")?.addEventListener("click", captureCameraPhoto);
  document.querySelector("[data-edit-after-scan]")?.addEventListener("click", closeFeaturePanel);

  document.querySelector("[data-confirm-keychain]")?.addEventListener("click", () => {
    const actions = document.querySelector("[data-keychain-actions]");
    const confirmation = document.querySelector("[data-keychain-confirmation]");
    if (actions) actions.hidden = true;
    if (confirmation) confirmation.hidden = false;
    showToast("YOUR UU IS READY.");
  });

  document.querySelectorAll("[data-back-from-keychain]").forEach((button) => {
    button.addEventListener("click", closeFeaturePanel);
  });
}

function openFeaturePanel(panelName) {
  activePanel = null;
  renderPanels();
  if (activeFeaturePanel === "scan" && panelName !== "scan") resetScanPanel();
  if (panelName === "scan") resetScanPanel();
  if (panelName === "keychain") resetKeychainPanel();
  activeFeaturePanel = panelName;
  renderFeaturePanels();
  renderKeychainPreview();
}

function closeFeaturePanel() {
  stopCamera();
  window.clearTimeout(scanTimer);
  scanTimer = null;
  activeFeaturePanel = null;
  renderFeaturePanels();
}

function renderFeaturePanels() {
  document.querySelectorAll("[data-feature-panel]").forEach((panel) => {
    const isActive = panel.dataset.featurePanel === activeFeaturePanel;
    panel.setAttribute("aria-hidden", String(!isActive));
    panel.inert = !isActive;
    panel.classList.toggle("is-open", isActive);
  });
}

function resetScanPanel() {
  stopCamera();
  window.clearTimeout(scanTimer);
  scanTimer = null;
  const choice = document.querySelector("[data-scan-choice]");
  const camera = document.querySelector("[data-scan-camera]");
  const preview = document.querySelector("[data-scan-preview-wrap]");
  const status = document.querySelector("[data-scan-status]");
  const result = document.querySelector("[data-scan-result]");
  const upload = document.querySelector("[data-upload-photo]");
  const note = document.querySelector("[data-scan-note]");
  if (choice) choice.hidden = false;
  if (camera) camera.hidden = true;
  if (preview) preview.hidden = true;
  if (status) status.hidden = true;
  if (result) result.hidden = true;
  if (upload) upload.value = "";
  if (note) note.textContent = "Camera preview available in supported environments.";
}

function resetKeychainPanel() {
  const actions = document.querySelector("[data-keychain-actions]");
  const confirmation = document.querySelector("[data-keychain-confirmation]");
  if (actions) actions.hidden = false;
  if (confirmation) confirmation.hidden = true;
}

function readPhotoFile(file) {
  if (!file.type.startsWith("image/")) {
    showToast("Please choose an image file.");
    return;
  }
  const reader = new FileReader();
  reader.addEventListener("load", () => beginScan(file, reader.result));
  reader.readAsDataURL(file);
}

async function openCameraPreview() {
  const note = document.querySelector("[data-scan-note]");
  if (!navigator.mediaDevices?.getUserMedia) {
    if (note) note.textContent = "Camera preview available in supported environments.";
    showToast("Camera preview is not available here. Upload a photo instead.");
    return;
  }

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
    const video = document.querySelector("[data-camera-video]");
    const choice = document.querySelector("[data-scan-choice]");
    const camera = document.querySelector("[data-scan-camera]");
    if (video) video.srcObject = cameraStream;
    if (choice) choice.hidden = true;
    if (camera) camera.hidden = false;
    if (note) note.textContent = "A soft MAYUU interpretation, never an evaluation.";
  } catch (error) {
    if (note) note.textContent = "Camera preview available in supported environments.";
    showToast("Camera access was not available. Upload a photo instead.");
  }
}

function captureCameraPhoto() {
  const video = document.querySelector("[data-camera-video]");
  if (!video || !video.videoWidth) {
    showToast("Camera preview is still loading.");
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL("image/jpeg", .9);
  beginScan({ name: "camera-photo.jpg", size: dataUrl.length, type: "image/jpeg" }, dataUrl);
}

function beginScan(file, dataUrl) {
  stopCamera();
  const choice = document.querySelector("[data-scan-choice]");
  const camera = document.querySelector("[data-scan-camera]");
  const preview = document.querySelector("[data-scan-preview-wrap]");
  const previewImage = document.querySelector("[data-scan-preview]");
  const status = document.querySelector("[data-scan-status]");
  const result = document.querySelector("[data-scan-result]");
  if (choice) choice.hidden = true;
  if (camera) camera.hidden = true;
  if (previewImage) previewImage.src = dataUrl;
  if (preview) preview.hidden = false;
  if (status) status.hidden = false;
  if (result) result.hidden = true;
  window.clearTimeout(scanTimer);
  scanTimer = window.setTimeout(() => finishScan(file), 1250);
}

function finishScan(file) {
  const scanOptions = ["warmBalanced", "darkSoft", "lightElongated"];
  const source = `${file?.name || "your-photo"}:${file?.size || 0}`;
  const score = [...source].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  applyIdentity(scanOptions[score % scanOptions.length], "basic");
  renderState();
  const status = document.querySelector("[data-scan-status]");
  const result = document.querySelector("[data-scan-result]");
  if (status) status.hidden = true;
  if (result) result.hidden = false;
  showToast("YOUR MAYUU STARTING POINT");
}

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }
  const video = document.querySelector("[data-camera-video]");
  if (video) video.srcObject = null;
}

function renderKeychainPreview() {
  const image = document.querySelector("[data-keychain-image]");
  if (image) {
    image.src = "assets/image7-基础天使uu钥匙扣透明素材.png";
    image.alt = "MAYUU angel UU acrylic keychain preview";
  }
}

function applyIdentity(identity, outfit = "basic") {
  const character = mayuuCharacters[identity];
  if (!character) return;
  selectedIdentity = identity;
  selectedSkin = character.skin;
  selectedBody = character.body;
  selectedHair = character.hair;
  selectedOutfit = identity === "default" ? "basic" : outfit;
}

function getCurrentCharacterAsset() {
  const character = mayuuCharacters[selectedIdentity];
  if (!character) return mayuuCharacters.default.basic;
  return character[selectedOutfit] || character.basic;
}

function renderState() {
  renderCharacter();
  renderPanels();
  renderFeaturePanels();
  renderOutfitPreviews();
  renderQuickPresets();
  renderKeychainPreview();
}

function renderCharacter() {
  const image = document.querySelector("#character-image");
  if (!image) return;
  const nextPath = getCurrentCharacterAsset();
  if (image.getAttribute("src") === nextPath) return;
  const renderToken = ++characterRenderToken;
  image.classList.add("is-switching");
  window.setTimeout(() => {
    if (renderToken !== characterRenderToken) return;
    image.src = nextPath;
    image.alt = `${identityLabels[selectedIdentity]} ${selectedOutfit} MAYUU character`;
    requestAnimationFrame(() => image.classList.remove("is-switching"));
  }, 145);
}

function renderPanels() {
  document.querySelectorAll("[data-panel]").forEach((panel) => {
    const isActive = panel.dataset.panel === activePanel;
    panel.setAttribute("aria-hidden", String(!isActive));
    panel.inert = !isActive;
    panel.classList.toggle("is-open", isActive);
  });

  document.querySelectorAll("[data-panel-trigger]").forEach((trigger) => {
    const isActive = trigger.dataset.panelTrigger === activePanel;
    trigger.classList.toggle("is-active", isActive);
    trigger.setAttribute("aria-expanded", String(isActive));
  });

  document.querySelectorAll("[data-identity]").forEach((option) => {
    option.classList.toggle("is-selected", option.dataset.identity === selectedIdentity);
  });
  document.querySelectorAll("[data-outfit]").forEach((option) => {
    option.classList.toggle("is-selected", option.dataset.outfit === selectedOutfit && selectedIdentity !== "default");
  });
}

function renderOutfitPreviews() {
  const character = mayuuCharacters[selectedIdentity];
  document.querySelectorAll("[data-outfit-image]").forEach((image) => {
    image.src = character?.[image.dataset.outfitImage] || mayuuCharacters.default.basic;
  });
}

function renderQuickPresets() {
  document.querySelectorAll("[data-quick-preset]").forEach((button) => {
    const isIdentitySelected = button.dataset.quickPreset === selectedIdentity;
    const isOutfitSelected = !button.dataset.quickOutfit || button.dataset.quickOutfit === selectedOutfit;
    button.classList.toggle("is-selected", isIdentitySelected && isOutfitSelected);
  });
}

function showToast(message) {
  const toast = document.querySelector("[data-toast]");
  if (!toast) return;
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
}

function startAmbientSketch() {
  const canvas = document.querySelector("#ambient-canvas");
  if (!canvas) return;
  const context = canvas.getContext("2d");
  const particles = Array.from({ length: 20 }, () => ({
    x: Math.random(), y: Math.random(), radius: 1 + Math.random() * 2.5,
    speed: .00008 + Math.random() * .00014, drift: (Math.random() - .5) * .00018,
    phase: Math.random() * Math.PI * 2,
  }));

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * ratio;
    canvas.height = window.innerHeight * ratio;
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const draw = (time) => {
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles.forEach((particle) => {
      particle.y -= particle.speed;
      particle.x += Math.sin(time * .0004 + particle.phase) * particle.drift;
      if (particle.y < -.04) particle.y = 1.04;
      if (particle.x < -.04) particle.x = 1.04;
      if (particle.x > 1.04) particle.x = -.04;
      context.beginPath();
      context.fillStyle = "rgba(183, 122, 136, .24)";
      context.arc(particle.x * window.innerWidth, particle.y * window.innerHeight, particle.radius, 0, Math.PI * 2);
      context.fill();
    });
    window.requestAnimationFrame(draw);
  };

  resize();
  window.addEventListener("resize", resize);
  window.requestAnimationFrame(draw);
}
