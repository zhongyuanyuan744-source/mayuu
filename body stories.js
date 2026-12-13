const storyCards = [...document.querySelectorAll("[data-story-card]")];
const toast = document.querySelector(".story-toast");

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
}

function setupStoryCards() {
  storyCards.forEach((card) => {
    card.querySelectorAll("[data-action]").forEach((button) => {
      button.addEventListener("click", () => {
        const action = button.dataset.action;

        if (action === "love") {
          const isLoved = button.classList.toggle("is-active");
          button.textContent = isLoved ? "LOVED" : "LOVE";
          showToast(isLoved ? "ADDED TO YOUR ARCHIVE" : "REMOVED FROM YOUR ARCHIVE");
          return;
        }

        if (action === "reply") {
          showToast("A quiet space for your story is opening soon.");
          return;
        }

        if (action === "view") {
          const isExpanded = card.classList.toggle("is-expanded");
          button.textContent = isExpanded ? "CLOSE STORY" : "VIEW STORY";
        }
      });
    });
  });
}

function setupResponseCloud() {
  document.querySelectorAll(".response-cloud button").forEach((button) => {
    button.addEventListener("click", () => {
      button.classList.toggle("is-selected");
    });
  });
}

function setupReveal() {
  if (!("IntersectionObserver" in window)) {
    storyCards.forEach((card) => card.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, activeObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        activeObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.18 },
  );

  storyCards.forEach((card) => observer.observe(card));
}

setupStoryCards();
setupResponseCloud();
setupReveal();
