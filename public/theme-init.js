// Runs before first paint (render-blocking, same-origin: allowed by script-src 'self').
// Applies the saved theme so a visitor who chose a theme never sees a flash of the other one.
// Without a saved choice the page follows prefers-color-scheme through CSS alone.
try {
  const saved = localStorage.getItem("em-theme");
  if (saved === "light" || saved === "dark") {
    document.documentElement.dataset.theme = saved;
  }
} catch {
  // Storage can be blocked; the system theme applies.
}
