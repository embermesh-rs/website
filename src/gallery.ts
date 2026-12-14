import { DEVICES, screenAlt, screenUrl, type Device } from "./screens.ts";

export type TabKey = "ArrowLeft" | "ArrowRight" | "Home" | "End";

/** Roving-tabindex arrow-key handling for a tablist; null for keys that do nothing. */
export function nextTabIndex(key: string, index: number, count: number): number | null {
  switch (key) {
    case "ArrowRight":
      return (index + 1) % count;
    case "ArrowLeft":
      return (index - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  attrs: Record<string, string> = {},
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

/** Replaces the no-JavaScript list in #gallery with the tabbed viewer. */
export function initGallery(devices: readonly Device[] = DEVICES): void {
  const root = document.querySelector<HTMLElement>("[data-gallery]");
  const first = devices[0];
  if (!root || !first) return;

  let device = first;
  let index = 0;

  const tablist = el("div", "tabs", { role: "tablist", "aria-label": "Device" });
  const tabs = devices.map((d) => {
    const b = el("button", "tab", {
      type: "button",
      role: "tab",
      id: `tab-${d.id}`,
      "aria-controls": "gallery-panel",
    });
    b.textContent = d.label;
    tablist.append(b);
    return b;
  });

  const panel = el("div", "gallery", { role: "tabpanel", id: "gallery-panel", tabindex: "0" });
  const frame = el("div", "frame");
  const shot = el("img", "shot");
  frame.append(shot);
  const caption = el("p", "shot-caption", { "aria-live": "polite" });
  const captionTitle = el("strong");
  const captionText = el("span", "mute");
  caption.append(captionTitle, " ", captionText);
  const main = el("div", "gallery-main");
  main.append(frame, caption);
  const noteEl = el("p", "mono note");
  const thumbsEl = el("div", "thumbs");
  const side = el("div", "gallery-side");
  side.append(noteEl, thumbsEl);
  panel.append(main, side);

  // Thumbnails are built once per device and kept, so a click only toggles aria-pressed and the
  // pressed button keeps keyboard focus. Switching device swaps which set is in the DOM.
  const thumbSets = devices.map((d) =>
    d.screens.map((s, i) => {
      const b = el("button", "thumb", { type: "button", "aria-label": s.title });
      const img = el("img", d.pixelated ? "pix" : "", {
        alt: "",
        src: screenUrl(d, s),
        loading: "lazy",
        decoding: "async",
      });
      img.width = d.width;
      img.height = d.height;
      b.append(img);
      b.addEventListener("click", () => {
        index = i;
        render();
      });
      return b;
    }),
  );
  let shown: Device | null = null;

  function render(): void {
    const screen = device.screens[index];
    if (!screen) return;
    tabs.forEach((t, i) => {
      const on = devices[i] === device;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panel.setAttribute("aria-labelledby", `tab-${device.id}`);
    panel.dataset.device = device.id;
    shot.className = device.pixelated ? "shot pix" : "shot";
    shot.width = device.width;
    shot.height = device.height;
    shot.src = screenUrl(device, screen);
    shot.alt = screenAlt(device, screen);
    captionTitle.textContent = screen.title;
    captionText.textContent = screen.caption;
    noteEl.textContent = device.note;
    const thumbs = thumbSets[devices.indexOf(device)] ?? [];
    if (shown !== device) {
      thumbsEl.replaceChildren(...thumbs);
      shown = device;
    }
    thumbs.forEach((b, i) => {
      b.setAttribute("aria-pressed", String(i === index));
    });
  }

  tabs.forEach((t, i) => {
    t.addEventListener("click", () => {
      const d = devices[i];
      if (!d) return;
      device = d;
      index = 0;
      render();
    });
    t.addEventListener("keydown", (e) => {
      const next = nextTabIndex(e.key, i, tabs.length);
      const target = next === null ? undefined : tabs[next];
      const d = next === null ? undefined : devices[next];
      if (!target || !d) return;
      e.preventDefault();
      device = d;
      index = 0;
      render();
      target.focus();
    });
  });

  root.replaceChildren(tablist, panel);
  render();
}
