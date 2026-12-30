(() => {
  const root = document.documentElement;
  const toggle = document.getElementById("theme-toggle");

  const syncThemeButton = () => {
    if (!toggle) return;
    const dark = root.dataset.theme === "dark";
    toggle.textContent = dark ? "Light" : "Dark";
    toggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  };

  if (toggle) {
    syncThemeButton();
    toggle.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try {
        localStorage.setItem("dw-theme", next);
      } catch (_) {}
      syncThemeButton();
    });
  }

  const copyButton = document.getElementById("copy-build");
  const buildCode = document.getElementById("build-commands");
  if (copyButton && buildCode) {
    const label = copyButton.textContent;
    let timer = 0;
    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(buildCode.textContent.trim());
        copyButton.textContent = "Copied";
      } catch (_) {
        copyButton.textContent = "Select and copy";
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        copyButton.textContent = label;
      }, 1600);
    });
  }
})();
