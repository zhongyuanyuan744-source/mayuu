const locationTrigger = document.querySelector("[data-location-trigger]");
const locationDetail = document.querySelector("#location-detail");

locationTrigger?.addEventListener("click", () => {
  const isOpen = locationTrigger.getAttribute("aria-expanded") === "true";
  locationTrigger.setAttribute("aria-expanded", String(!isOpen));
  locationTrigger.innerHTML = isOpen ? "VIEW LOCATION <span>↗</span>" : "HIDE LOCATION <span>↗</span>";

  if (locationDetail) {
    locationDetail.hidden = isOpen;
    if (!isOpen) locationDetail.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
});
