// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { initGallery } from "../src/gallery.ts";
import { applyThemeColor } from "../src/theme.ts";
import { DEVICES } from "../src/screens.ts";

function tabs(): HTMLButtonElement[] {
  return [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
}
function thumbs(): HTMLButtonElement[] {
  return [...document.querySelectorAll<HTMLButtonElement>(".thumb")];
}
function pressed(): number[] {
  return thumbs().flatMap((t, i) => (t.getAttribute("aria-pressed") === "true" ? [i] : []));
}
function key(el: HTMLElement, k: string): void {
  el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
}
function at<T>(list: readonly T[], i: number): T {
  const v = list[i];
  if (v === undefined) throw new Error(`no item ${String(i)}`);
  return v;
}

beforeEach(() => {
  document.body.innerHTML = "<div data-gallery><p>fallback</p></div>";
  initGallery();
});

describe("initGallery", () => {
  it("replaces the fallback with one tab per device, the first selected", () => {
    expect(document.body.textContent).not.toContain("fallback");
    expect(tabs()).toHaveLength(DEVICES.length);
    expect(tabs().map((t) => t.getAttribute("aria-selected"))).toEqual(
      DEVICES.map((_, i) => String(i === 0)),
    );
    expect(tabs().map((t) => t.tabIndex)).toEqual(DEVICES.map((_, i) => (i === 0 ? 0 : -1)));
    expect(thumbs()).toHaveLength(at(DEVICES, 0).screens.length);
    expect(pressed()).toEqual([0]);
  });

  it("announces caption changes politely", () => {
    expect(document.querySelector(".shot-caption")?.getAttribute("aria-live")).toBe("polite");
  });

  it("lazy-loads thumbnails", () => {
    for (const img of document.querySelectorAll(".thumb img")) {
      expect(img.getAttribute("loading")).toBe("lazy");
      expect(img.getAttribute("decoding")).toBe("async");
    }
  });

  it("switches device on tab click and resets to the first screen", () => {
    const second = at(DEVICES, 1);
    at(tabs(), 1).click();
    expect(at(tabs(), 1).getAttribute("aria-selected")).toBe("true");
    expect(at(tabs(), 0).getAttribute("aria-selected")).toBe("false");
    expect(document.querySelector<HTMLElement>(".gallery")?.dataset.device).toBe(second.id);
    expect(thumbs()).toHaveLength(second.screens.length);
    expect(pressed()).toEqual([0]);
    expect(document.querySelector<HTMLImageElement>(".shot")?.src).toContain(`/${second.id}/`);
  });

  it("moves between tabs with the arrow keys, wrapping, and focuses the target", () => {
    const first = at(tabs(), 0);
    key(first, "ArrowRight");
    expect(document.activeElement).toBe(at(tabs(), 1));
    expect(at(tabs(), 1).getAttribute("aria-selected")).toBe("true");
    key(at(tabs(), 1), "ArrowLeft");
    key(at(tabs(), 0), "ArrowLeft");
    expect(document.activeElement).toBe(at(tabs(), DEVICES.length - 1));
    key(at(tabs(), DEVICES.length - 1), "Home");
    expect(document.activeElement).toBe(at(tabs(), 0));
    key(at(tabs(), 0), "End");
    expect(document.activeElement).toBe(at(tabs(), DEVICES.length - 1));
  });

  it("ignores other keys", () => {
    const ev = new KeyboardEvent("keydown", { key: "a", bubbles: true, cancelable: true });
    at(tabs(), 0).dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
    expect(at(tabs(), 0).getAttribute("aria-selected")).toBe("true");
  });

  it("shows the clicked screen and keeps focus on the same thumbnail button", () => {
    const target = at(thumbs(), 2);
    target.focus();
    target.click();
    expect(document.activeElement).toBe(target);
    expect(thumbs()[2]).toBe(target);
    expect(pressed()).toEqual([2]);
    const screen = at(at(DEVICES, 0).screens, 2);
    expect(document.querySelector(".shot-caption strong")?.textContent).toBe(screen.title);
    expect(document.querySelector<HTMLImageElement>(".shot")?.src).toContain(`${screen.id}.png`);
  });

  it("does nothing without a gallery container or devices", () => {
    document.body.innerHTML = "";
    expect(() => {
      initGallery();
    }).not.toThrow();
    document.body.innerHTML = "<div data-gallery>x</div>";
    initGallery([]);
    expect(document.body.textContent).toBe("x");
  });
});

describe("applyThemeColor", () => {
  it("sets every theme-color meta to the chosen colour and drops the media query", () => {
    document.head.innerHTML =
      '<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">' +
      '<meta name="theme-color" content="#0f0d16" media="(prefers-color-scheme: dark)">';
    applyThemeColor("dark");
    for (const m of document.querySelectorAll("meta[name=theme-color]")) {
      expect(m.getAttribute("content")).toBe("#0f0d16");
      expect(m.hasAttribute("media")).toBe(false);
    }
  });
});
