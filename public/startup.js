try {
  const theme = localStorage.getItem("bulletproof-react-theme");
  if (theme === "dark" || theme === "light") document.documentElement.classList.add(theme);
} catch {
  // The startup stylesheet follows the system when storage is unavailable.
}

function showStartupFailure() {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", showStartupFailure, { once: true });
    return;
  }

  const fallback = document.getElementById("startup-failure");
  const heading = fallback?.querySelector("h1");
  if (!fallback?.hidden || !heading) return;

  fallback.hidden = false;
  const name = document.querySelector('meta[name="application-name"]')?.getAttribute("content");
  document.title = name ? heading.textContent + " | " + name : heading.textContent;
  heading.focus();
}

document.addEventListener("application-startup-failed", showStartupFailure);
document.addEventListener(
  "error",
  (event) => {
    if (
      event.target instanceof HTMLScriptElement &&
      event.target.type === "module" &&
      !document.getElementById("root")?.hasChildNodes()
    ) {
      showStartupFailure();
    }
  },
  true,
);
