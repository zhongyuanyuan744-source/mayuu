const assetRoot = "../../assets/";

const characterAssets = {
  default: { label: "DEFAULT UU", basic: `${assetRoot}image-1素人uu.png` },
  warmBalanced: {
    label: "WARM / BALANCED UU",
    skin: "warm",
    body: "balanced",
    hair: "short-dark",
    basic: `${assetRoot}image-2黄种人匀称uu素衣版.png`,
    styled: `${assetRoot}image-5黄种人匀称uu装扮版.png`,
  },
  darkSoft: {
    label: "DEEP / SOFT UU",
    skin: "deep",
    body: "soft",
    hair: "volume-curl",
    basic: `${assetRoot}image-3黑种人丰满uu素衣版.png`,
    styled: `${assetRoot}image-6黑种人丰满uu装扮版.png`,
  },
  lightElongated: {
    label: "LIGHT / ELONGATED UU",
    skin: "light",
    body: "elongated",
    hair: "long-soft",
    basic: `${assetRoot}image-4白种人高瘦uu素衣版.png`,
    styled: `${assetRoot}image-7白种人高瘦uu装扮版.png`,
  },
};

const state = { identity: "default", selectedSkin: null, selectedBody: null, selectedHair: null, selectedOutfit: "basic", panel: null, stream: null, photoUrl: null, renderToken: 0 };
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const screens = { scan: $('[data-screen="scan"]'), creator: $('[data-screen="creator"]'), confirmation: $('[data-screen="confirmation"]'), keychain: $('[data-screen="keychain"]') };
const image = $('[data-character-image]');
const confirmationImage = $('[data-confirmation-image]');
const caption = $('[data-character-caption]');
const panel = $('[data-floating-panel]');
const backdrop = $('[data-panel-close]');
const video = $('[data-camera]');
const canvas = $('[data-scan-canvas]');
const placeholder = $('[data-scan-placeholder]');
const scanStatus = $('[data-scan-status]');
const scanPhoto = $('[data-scan-photo]');
const captureButton = $('[data-action="capture"]');
const retakeButton = $('[data-action="retake"]');
const continueButton = $('[data-action="continue"]');
const personalReference = $('[data-personal-reference]');
const personalPhoto = $('[data-personal-photo]');

function showScreen(name) {
  document.body.dataset.activeScreen = name;
  Object.entries(screens).forEach(([key, node]) => {
    const active = key === name;
    node.classList.toggle("is-active", active);
    node.setAttribute("aria-hidden", String(!active));
  });
}

function currentAsset() {
  const item = characterAssets[state.identity];
  return item[state.selectedOutfit] || item.basic;
}

function selectIdentity(identity) {
  const item = characterAssets[identity];
  state.identity = identity;
  state.selectedSkin = item.skin || null;
  state.selectedBody = item.body || null;
  state.selectedHair = item.hair || null;
  if (!item[state.selectedOutfit]) state.selectedOutfit = "basic";
}

function renderCharacter() {
  const token = ++state.renderToken;
  const nextAsset = currentAsset();
  const item = characterAssets[state.identity];
  window.dispatchEvent(new CustomEvent("mayuu:asset", { detail: { identity: state.identity, outfit: state.selectedOutfit } }));
  $$('[data-preset]').forEach((button) => button.classList.toggle("is-active", button.dataset.preset === state.identity && (button.dataset.outfit || "basic") === state.selectedOutfit));
  image.alt = `${item.label} ${state.selectedOutfit}`;
  caption.textContent = `${item.label} / ${state.selectedOutfit.toUpperCase()}`;
  confirmationImage.src = nextAsset;
  if (image.getAttribute("src") === nextAsset) {
    return;
  }
  const preload = new Image();
  preload.onload = () => {
    if (token !== state.renderToken) return;
    image.classList.add("is-changing");
    window.setTimeout(() => {
      if (token !== state.renderToken) return;
      image.src = nextAsset;
      requestAnimationFrame(() => image.classList.remove("is-changing"));
    }, 140);
  };
  preload.onerror = () => { scanStatus.textContent = "A MAYUU IMAGE COULD NOT LOAD"; };
  preload.src = nextAsset;
}

const panelOptions = {
  skin: {
    title: "SKIN TONE",
    options: [
      ["lightElongated", "LIGHT", "Porcelain"],
      ["warmBalanced", "WARM", "Wheat"],
      ["darkSoft", "DEEP", "Brown"],
    ],
  },
  body: {
    title: "BODY SHAPE",
    options: [
      ["lightElongated", "ELONGATED", "Longer limbs"],
      ["warmBalanced", "BALANCED", "Even proportions"],
      ["darkSoft", "SOFT", "Rounder presence"],
    ],
  },
  hair: {
    title: "HAIR RHYTHM",
    options: [
      ["lightElongated", "LONG SOFT", "Light / flowing"],
      ["warmBalanced", "SHORT BOB", "Dark / compact"],
      ["darkSoft", "VOLUME CURL", "Full / generous"],
    ],
  },
  outfit: {
    title: "OUTFIT",
    options: [
      ["basic", "BASIC", "Simple base clothing"],
      ["styled", "STYLED", "Designed MAYUU look"],
    ],
  },
};

function closePanel() {
  state.panel = null;
  panel.classList.remove("is-open");
  backdrop.classList.remove("is-open");
  $$('[data-panel]').forEach((button) => button.classList.remove("is-active"));
}

function openPanel(name) {
  if (state.panel === name) { closePanel(); return; }
  state.panel = name;
  $$('[data-panel]').forEach((button) => button.classList.toggle("is-active", button.dataset.panel === name));
  const config = panelOptions[name];
  panel.innerHTML = `<div class="panel-head"><h3>${config.title}</h3><button class="panel-close" type="button" data-panel-close-button aria-label="Close panel">×</button></div><div class="panel-options panel-options--${name}"></div><p class="panel-context">${name === "outfit" ? "Style stays with the UU you chose." : "Every UU carries her own skin, form and hair."}</p>`;
  const options = panel.querySelector(".panel-options");
  config.options.forEach(([value, label, detail]) => {
    const selected = name === "outfit" ? value === state.selectedOutfit : value === state.identity;
    const src = name === "outfit" ? characterAssets[state.identity][value] || characterAssets[state.identity].basic : characterAssets[value].basic;
    const button = document.createElement("button");
    button.className = `panel-option panel-option--${name}${selected ? " is-active" : ""}`;
    button.type = "button";
    button.setAttribute("aria-pressed", String(selected));
    if (name === "skin") {
      button.innerHTML = `<span class="tone-swatch tone-swatch--${value}"><span aria-hidden="true">✓</span></span><b>${label}</b><small>${detail}</small>`;
    } else if (name === "hair") {
      button.innerHTML = `<span class="hair-portrait"><img src="${src}" alt="${label} hairstyle" /></span><b>${label}</b><small>${detail}</small>`;
    } else {
      button.innerHTML = `<img src="${src}" alt="${label}" /><b>${label}</b><small>${detail}</small>`;
    }
    if (name === "outfit" && value === "styled" && state.identity === "default") {
      button.disabled = true;
      button.title = "Choose a UU body first";
    }
    button.addEventListener("click", () => {
      if (name === "outfit") state.selectedOutfit = value;
      else selectIdentity(value);
      renderCharacter();
      state.panel = null;
      openPanel(name);
    });
    options.appendChild(button);
  });
  panel.classList.add("is-open");
  backdrop.classList.add("is-open");
  panel.querySelector("[data-panel-close-button]").addEventListener("click", closePanel);
}

async function openCamera() {
  try {
    stopCamera();
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera unavailable");
    state.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
    video.srcObject = state.stream;
    video.hidden = false;
    scanPhoto.hidden = true;
    placeholder.hidden = true;
    captureButton.hidden = false;
    retakeButton.hidden = true;
    continueButton.hidden = true;
    scanStatus.textContent = "FRAME YOURSELF, THEN TAKE A PHOTO";
  } catch (error) {
    scanStatus.textContent = "CAMERA UNAVAILABLE / USE A PHOTO OR SKIP";
  }
}

function stopCamera() {
  state.stream?.getTracks().forEach((track) => track.stop());
  state.stream = null;
  video.srcObject = null;
  video.hidden = true;
}

function showPhoto(src) {
  scanPhoto.src = src;
  scanPhoto.hidden = false;
  personalPhoto.src = src;
  personalReference.hidden = false;
  placeholder.hidden = true;
  captureButton.hidden = true;
  retakeButton.hidden = false;
  continueButton.hidden = false;
  scanStatus.textContent = "YOUR PHOTO IS READY / CONTINUE WHEN YOU ARE";
}

function capturePhoto() {
  if (!state.stream || !video.videoWidth) { scanStatus.textContent = "CAMERA IS STARTING / TRY AGAIN"; return; }
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
  showPhoto(canvas.toDataURL("image/jpeg", 0.9));
  stopCamera();
}

function usePhoto(file) {
  if (!file) return;
  stopCamera();
  if (state.photoUrl) URL.revokeObjectURL(state.photoUrl);
  state.photoUrl = URL.createObjectURL(file);
  showPhoto(state.photoUrl);
}

function goToCreator() {
  stopCamera();
  closePanel();
  showScreen("creator");
  renderCharacter();
}

function initStageDepth() {
  const creator = screens.creator;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || matchMedia("(pointer: coarse)").matches) return;
  let pending = 0;
  creator.addEventListener("pointermove", (event) => {
    if (!creator.classList.contains("is-active")) return;
    const x = (event.clientX / creator.clientWidth - 0.5) * 2;
    const y = (event.clientY / creator.clientHeight - 0.5) * 2;
    if (pending) cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      creator.style.setProperty("--depth-x", `${(x * 7).toFixed(2)}px`);
      creator.style.setProperty("--depth-y", `${(y * 5).toFixed(2)}px`);
      creator.style.setProperty("--light-x", `${(50 + x * 7).toFixed(2)}%`);
    });
  });
  creator.addEventListener("pointerleave", () => {
    creator.style.setProperty("--depth-x", "0px");
    creator.style.setProperty("--depth-y", "0px");
    creator.style.setProperty("--light-x", "50%");
  });
}

$$('[data-panel]').forEach((button) => button.addEventListener("click", () => openPanel(button.dataset.panel)));
backdrop.addEventListener("click", closePanel);
$$('[data-preset]').forEach((button) => button.addEventListener("click", () => { selectIdentity(button.dataset.preset); state.selectedOutfit = button.dataset.outfit || "basic"; closePanel(); renderCharacter(); }));
$('[data-action="camera"]').addEventListener("click", openCamera);
$('[data-action="capture"]').addEventListener("click", capturePhoto);
$('[data-action="retake"]').addEventListener("click", openCamera);
$('[data-action="continue"]').addEventListener("click", goToCreator);
$('[data-action="skip"]').addEventListener("click", goToCreator);
$('[data-action="save"]').addEventListener("click", () => {
  closePanel();
  confirmationImage.src = currentAsset();
  const saved = { identity: state.identity, skin: state.selectedSkin, body: state.selectedBody, hair: state.selectedHair, outfit: state.selectedOutfit, asset: currentAsset(), savedAt: new Date().toISOString() };
  try {
    localStorage.setItem("mayuu-saved-character", JSON.stringify(saved));
    $('[data-save-status]').textContent = "SAVED ON THIS DEVICE";
  } catch (_) {
    $('[data-save-status]').textContent = "YOUR VERSION IS READY";
  }
  showScreen("confirmation");
});
$('[data-action="edit"]').addEventListener("click", () => showScreen("creator"));
$('[data-action="keychain"]').addEventListener("click", () => {
  $('[data-keychain-character]').src = currentAsset();
  $('[data-keychain-status]').textContent = "";
  showScreen("keychain");
});
$('[data-action="back-to-uu"]').addEventListener("click", () => showScreen("confirmation"));
$('[data-action="confirm-keychain"]').addEventListener("click", () => {
  try {
    localStorage.setItem("mayuu-keychain-idea", JSON.stringify({ identity: state.identity, outfit: state.selectedOutfit, savedAt: new Date().toISOString() }));
    $('[data-keychain-status]').textContent = "KEYCHAIN IDEA SAVED ON THIS DEVICE";
  } catch (_) {
    $('[data-keychain-status]').textContent = "YOUR KEYCHAIN IDEA IS READY";
  }
});
$('[data-photo-input]').addEventListener("change", (event) => { usePhoto(event.target.files[0]); event.target.value = ""; });

showScreen("scan");
renderCharacter();
initStageDepth();
const entry = new URLSearchParams(window.location.search);
if (window.location.hash === "#creator-shell" && characterAssets[entry.get("state")] && entry.get("state") !== "default") {
  selectIdentity(entry.get("state"));
  state.selectedOutfit = entry.get("outfit") === "styled" ? "styled" : "basic";
  goToCreator();
}
