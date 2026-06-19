/**
 * Static component loader.
 *
 * The site is intentionally framework-free. Shared fragments such as the
 * header, footer, trust bar, CTA, and FAQ block are injected into matching
 * placeholder elements to keep repeated static pages maintainable.
 */
const componentTargets = [
  ["site-header", "components/header.html"],
  ["site-footer", "components/footer.html"],
  ["trust-bar", "components/trust-bar.html"],
  ["cta-block", "components/cta-block.html"],
  ["faq-block", "components/faq-block.html"]
];

async function loadComponent(id, path) {
  const target = document.getElementById(id);
  if (!target) return;

  /*
   * Pages live at different depths: root, /pages, /blog, and /legal.
   * Components store root-relative data-route/data-asset-src values, and the
   * loader rewrites them at runtime so the same HTML fragment works everywhere.
   */
  const base = window.location.pathname.includes("/pages/") ||
    window.location.pathname.includes("/blog/") ||
    window.location.pathname.includes("/legal/")
    ? "../"
    : "";

  try {
    const response = await fetch(`${base}${path}`);
    if (!response.ok) throw new Error(`Unable to load ${path}`);
    target.innerHTML = await response.text();

    /* Rewrite internal navigation targets after injection. */
    target.querySelectorAll("[data-route]").forEach((link) => {
      link.setAttribute("href", `${base}${link.dataset.route}`);
    });

    /* Rewrite shared assets such as header/footer logos for page depth. */
    target.querySelectorAll("[data-asset-src]").forEach((img) => {
      img.setAttribute("src", `${base}${img.dataset.assetSrc}`);
    });

    /* Component-specific scripts can initialize after each fragment arrives. */
    document.dispatchEvent(new CustomEvent("component:loaded", { detail: { id } }));
  } catch (error) {
    target.innerHTML = "";
    console.warn(error);
  }
}

/* Signal when every requested shared component has finished loading. */
Promise.all(componentTargets.map(([id, path]) => loadComponent(id, path))).then(() => {
  document.dispatchEvent(new CustomEvent("components:ready"));
});
