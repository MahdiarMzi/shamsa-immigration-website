/**
 * Accessible FAQ accordion behavior.
 *
 * FAQ blocks can exist in page HTML or arrive later through components-loader.
 * Each button controls a panel via aria-controls and receives a one-time click
 * binding to avoid duplicate listeners.
 */
function initFaq() {
  document.querySelectorAll("[data-faq] .faq-item button").forEach((button) => {
    if (button.dataset.faqReady === "true") return;
    button.dataset.faqReady = "true";
    button.addEventListener("click", () => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      const nextState = !expanded;
      const panel = document.getElementById(button.getAttribute("aria-controls"));
      button.setAttribute("aria-expanded", String(nextState));
      if (panel) panel.hidden = !nextState;
    });
  });
}

/* Bind page-native FAQ blocks and shared FAQ components after injection. */
document.addEventListener("DOMContentLoaded", initFaq);
document.addEventListener("components:ready", initFaq);
