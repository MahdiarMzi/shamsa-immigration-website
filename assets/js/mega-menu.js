/**
 * Header navigation behavior.
 *
 * This script runs after shared components are injected. It controls the sticky
 * header state, desktop mega-menu disclosure buttons, and the mobile full-screen
 * menu without changing the static navigation markup.
 */
function initMenus() {
  const header = document.querySelector("[data-site-header]");
  const toggle = document.querySelector("[data-menu-toggle]");
  const mobileMenu = document.querySelector("[data-mobile-menu]");

  if (header) {
    /* Switch the transparent hero header to the solid state after scroll. */
    const setScrolled = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    setScrolled();
    if (header.dataset.scrollReady !== "true") {
      window.addEventListener("scroll", setScrolled, { passive: true });
      header.dataset.scrollReady = "true";
    }
  }

  /* Desktop mega menus use aria-expanded so hover and click states stay aligned. */
  document.querySelectorAll(".has-mega > button").forEach((button) => {
    if (button.dataset.menuReady === "true") return;
    button.dataset.menuReady = "true";
    button.addEventListener("click", () => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      document.querySelectorAll(".has-mega > button").forEach((item) => {
        item.setAttribute("aria-expanded", "false");
      });
      button.setAttribute("aria-expanded", String(!expanded));
    });
  });

  if (toggle && mobileMenu) {
    if (toggle.dataset.menuReady === "true") return;
    toggle.dataset.menuReady = "true";

    /* Mobile menu state is stored on body so CSS can lock scroll and swap logos. */
    toggle.addEventListener("click", () => {
      const isOpen = document.body.classList.toggle("menu-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "بستن منو" : "باز کردن منو");
    });

    /* Close the mobile menu after a user chooses a link. */
    mobileMenu.addEventListener("click", (e) => {
      if (e.target.closest("a[href]")) {
        document.body.classList.remove("menu-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "باز کردن منو");
      }
    });
  }
}

document.addEventListener("components:ready", initMenus);

/* Clicking outside a desktop mega menu closes any open disclosure. */
document.addEventListener("click", (event) => {
  if (!event.target.closest(".has-mega")) {
    document.querySelectorAll(".has-mega > button").forEach((button) => {
      button.setAttribute("aria-expanded", "false");
    });
  }
});

/* Escape closes both desktop mega menus and the mobile menu for accessibility. */
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  document.querySelectorAll(".has-mega > button").forEach((button) => {
    button.setAttribute("aria-expanded", "false");
  });
  document.body.classList.remove("menu-open");
  const toggle = document.querySelector("[data-menu-toggle]");
  if (toggle) {
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "باز کردن منو");
  }
});
