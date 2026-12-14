export type Theme = "light" | "dark";

export const STORAGE_KEY = "em-theme";

export function parseTheme(value: string | null): Theme | null {
  return value === "light" || value === "dark" ? value : null;
}

/** The saved choice wins; otherwise the system preference. */
export function effectiveTheme(saved: Theme | null, systemDark: boolean): Theme {
  return saved ?? (systemDark ? "dark" : "light");
}

export function otherTheme(t: Theme): Theme {
  return t === "dark" ? "light" : "dark";
}

function readSaved(): Theme | null {
  try {
    return parseTheme(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Wires the header toggle. The button is hidden in the HTML and only shown here. */
export function initTheme(): void {
  const button = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
  if (!button) return;
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const current = (): Theme => effectiveTheme(readSaved(), media.matches);
  const paint = (): void => {
    const other = otherTheme(current());
    button.textContent = other === "light" ? "Light" : "Dark";
    button.setAttribute("aria-label", `Switch to the ${other} theme`);
  };
  button.addEventListener("click", () => {
    const next = otherTheme(current());
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not saved (storage blocked); the choice still applies until the page closes.
    }
    paint();
  });
  media.addEventListener("change", paint);
  button.hidden = false;
  paint();
}
