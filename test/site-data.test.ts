import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEVICES as SPEC } from "../scripts/lib/screens.mjs";
import { BOARDS, statusText } from "../src/boards.ts";
import { DOCS_LINKS } from "../src/config.ts";
import { boardRows, escapeHtml, galleryFallback, renderTemplate } from "../src/render.ts";
import { DEVICES, screenAlt, screenUrl } from "../src/screens.ts";

const publicDir = path.join(import.meta.dirname, "..", "public");

/** Width and height from the PNG IHDR chunk. */
async function pngSize(file: string): Promise<{ width: number; height: number }> {
  const b = await readFile(file);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

describe("screens data", () => {
  it("lists the same ids as the copy script, in the same order", () => {
    for (const d of DEVICES) {
      expect(d.screens.map((s) => s.id)).toEqual(SPEC[d.id].pick.map((p) => p.id));
    }
  });

  it("has a committed image of the declared size for every screen", async () => {
    for (const d of DEVICES) {
      for (const s of d.screens) {
        const file = path.join(publicDir, screenUrl(d, s));
        expect(await pngSize(file), file).toEqual({ width: d.width, height: d.height });
      }
    }
  });

  it("commits no screen the data does not use", async () => {
    for (const d of DEVICES) {
      const files = readdir(path.join(publicDir, "screens", d.id));
      expect((await files).sort()).toEqual(d.screens.map((s) => `${s.id}.png`).sort());
    }
  });

  it("has alt text and a caption for every screen", () => {
    for (const d of DEVICES) {
      for (const s of d.screens) {
        expect(screenAlt(d, s).length).toBeGreaterThan(10);
        expect(s.caption).not.toBe("");
      }
    }
  });
});

function fail(): never {
  throw new Error("missing board");
}

describe("boards", () => {
  it("has the nine boards and flags the two development ones", () => {
    expect(BOARDS).toHaveLength(9);
    expect(BOARDS.filter((b) => b.status === "development").map((b) => b.name)).toEqual([
      "RAK4631 WisBlock core",
      "RAK3112 (RAK3312 core)",
    ]);
  });
  it("words the status", () => {
    expect(statusText(BOARDS.at(5) ?? fail())).toBe("Released (newest port)");
    expect(statusText(BOARDS.at(8) ?? fail())).toBe("Development and test only");
  });
});

describe("render", () => {
  it("escapes HTML", () => {
    expect(escapeHtml(`<a href="x">&</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
  });
  it("renders a row per board", () => {
    expect(boardRows().match(/<tr>/g)).toHaveLength(BOARDS.length);
  });
  it("renders every screen in the no-JavaScript fallback", () => {
    const total = DEVICES.reduce((n, d) => n + d.screens.length, 0);
    expect(galleryFallback().match(/<img /g)).toHaveLength(total);
  });
  it("fills the page templates and leaves no placeholder", async () => {
    for (const f of ["index.html", "404.html"]) {
      const html = renderTemplate(await readFile(path.join(import.meta.dirname, "..", f), "utf8"));
      expect(html).not.toMatch(/\{\{|<!--@/);
    }
  });
  it("points docs links at docs.embermesh.dev and the flasher at its own host", async () => {
    const html = renderTemplate(
      await readFile(path.join(import.meta.dirname, "..", "index.html"), "utf8"),
    );
    for (const l of DOCS_LINKS)
      expect(html).toContain(`href="https://docs.embermesh.dev${l.path}"`);
    expect(html).toContain('href="https://flasher.embermesh.dev/"');
    expect(html).not.toContain("github.com");
  });
  it("complies with the CSP: no inline script or style", async () => {
    const html = renderTemplate(
      await readFile(path.join(import.meta.dirname, "..", "index.html"), "utf8"),
    );
    expect(html).not.toMatch(/<style|\sstyle=|\son[a-z]+=|<script(?![^>]*\ssrc=)/i);
  });
  it("has the theme script file the pages load", async () => {
    expect((await stat(path.join(publicDir, "theme-init.js"))).isFile()).toBe(true);
  });
});
