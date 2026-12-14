/* MAYUU interaction layer.
 * The supplied character and brand images stay as independent HTML image layers.
 * This file adds restrained motion, progress, hover behavior, and selector states.
 */

let ambientParticles = [];
let pointer = { x: 0, y: 0 };

function setup() {
  const canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent("sketch-root");
  canvas.style("pointer-events", "none");

  for (let index = 0; index < 24; index += 1) {
    ambientParticles.push({
      x: random(windowWidth),
      y: random(windowHeight),
      size: random(1.5, 4.5),
      speed: random(0.08, 0.24),
      drift: random(-0.18, 0.18),
      phase: random(TWO_PI),
      alpha: random(20, 62),
    });
  }

  document.addEventListener("DOMContentLoaded", initMAYUU);
  if (document.readyState !== "loading") initMAYUU();
}

function draw() {
  clear();
  noStroke();

  ambientParticles.forEach((particle) => {
    particle.y -= particle.speed;
    particle.x += Math.sin(frameCount * 0.006 + particle.phase) * particle.drift;

    if (particle.y < -20) particle.y = height + 20;
    if (particle.x < -20) particle.x = width + 20;
    if (particle.x > width + 20) particle.x = -20;

    fill(183, 122, 135, particle.alpha);
    ellipse(particle.x, particle.y, particle.size, particle.size);
  });
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// Keep navigation and scene reveals working even if the decorative CDN script is blocked.
document.addEventListener('DOMContentLoaded',initMAYUU);
function initMAYUU() {
  if (document.body.dataset.mayuuReady === "true") return;
  document.body.dataset.mayuuReady = "true";

  const sections = [...document.querySelectorAll(".scene")];

  const sceneObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        const currentScene = entry.target.dataset.scene;
        document.body.dataset.scene = currentScene || "00";
      });
    },
    { threshold: 0.55 },
  );

  sections.forEach((section) => sceneObserver.observe(section));

  const logoSection = document.querySelector(".scene--logo");
  if (logoSection) {
    const logoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("is-visible");
        });
      },
      { threshold: 0.15 },
    );
    logoObserver.observe(logoSection);
  }

  document.querySelectorAll("[data-scroll]").forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  setupPointerParallax();
  setupCharacterTension();
}

function setupPointerParallax() {
  const parallaxItems = [...document.querySelectorAll("[data-depth]")];

  window.addEventListener("pointermove", (event) => {
    pointer.x = event.clientX / window.innerWidth - 0.5;
    pointer.y = event.clientY / window.innerHeight - 0.5;

    parallaxItems.forEach((item) => {
      const depth = Number(item.dataset.depth || 0);
      item.style.setProperty("--pointer-x", `${pointer.x * depth * 22}px`);
      item.style.setProperty("--pointer-y", `${pointer.y * depth * 14}px`);
    });
  });
}

function setupCharacterTension() {
  const meetScene = document.querySelector(".scene--meet");
  if (!meetScene) return;

  const angel = meetScene.querySelector(".character-side--angel");
  const devil = meetScene.querySelector(".character-side--devil");
  if (!angel || !devil) return;

  meetScene.addEventListener("pointermove", (event) => {
    const ratio = event.clientX / meetScene.clientWidth;
    const angelStrength = 0.85 + (1 - ratio) * 0.15;
    const devilStrength = 0.85 + ratio * 0.15;
    angel.style.opacity = angelStrength.toFixed(2);
    devil.style.opacity = devilStrength.toFixed(2);
  });

  meetScene.addEventListener("pointerleave", () => {
    angel.style.opacity = "1";
    devil.style.opacity = "1";
  });
}
