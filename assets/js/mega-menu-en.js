function initEnglishMenus() {
  const header = document.querySelector("[data-site-header]");
  const toggle = document.querySelector("[data-menu-toggle]");
  const mobileMenu = document.querySelector("[data-mobile-menu]");

  if (header) {
    const setScrolled = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
    setScrolled();
    if (header.dataset.scrollReady !== "true") {
      window.addEventListener("scroll", setScrolled, { passive: true });
      header.dataset.scrollReady = "true";
    }
  }

  document.querySelectorAll(".has-mega > button").forEach((button) => {
    if (button.dataset.menuReady === "true") return;
    button.dataset.menuReady = "true";
    button.addEventListener("click", () => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      document.querySelectorAll(".has-mega > button").forEach((item) => item.setAttribute("aria-expanded", "false"));
      button.setAttribute("aria-expanded", String(!expanded));
    });
  });

  if (toggle && mobileMenu && toggle.dataset.menuReady !== "true") {
    toggle.dataset.menuReady = "true";
    toggle.addEventListener("click", () => {
      const isOpen = document.body.classList.toggle("menu-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    });
    mobileMenu.addEventListener("click", (event) => {
      if (event.target.closest("a[href]")) {
        document.body.classList.remove("menu-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open menu");
      }
    });
  }
}

document.addEventListener("components:ready", initEnglishMenus);
document.addEventListener("click", (event) => {
  if (!event.target.closest(".has-mega")) {
    document.querySelectorAll(".has-mega > button").forEach((button) => button.setAttribute("aria-expanded", "false"));
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  document.querySelectorAll(".has-mega > button").forEach((button) => button.setAttribute("aria-expanded", "false"));
  document.body.classList.remove("menu-open");
  const toggle = document.querySelector("[data-menu-toggle]");
  if (toggle) {
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
  }
});
