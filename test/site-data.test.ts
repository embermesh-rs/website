import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEVICES as SPEC } from "../scripts/lib/screens.mjs";
import { BOARDS, statusText } from "../src/boards.ts";
import { DOCS_LINKS, FIRMWARE_VERSION, SITE_URL } from "../src/config.ts";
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

describe("boards", () => {
  it("has a complete entry for every board", () => {
    expect(BOARDS.length).toBeGreaterThan(0);
    for (const b of BOARDS) {
      for (const v of [b.name, b.chip, b.radio, b.roles]) expect(v.trim()).not.toBe("");
    }
    expect(new Set(BOARDS.map((b) => b.name)).size).toBe(BOARDS.length);
  });
  it("words the status for every board", () => {
    for (const b of BOARDS) {
      const text = statusText(b);
      expect(text).toMatch(b.status === "released" ? /^Released/ : /^Development/);
      if (b.statusNote) expect(text).toContain(b.statusNote);
    }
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
  it("complies with the CSP on every page: no inline script or style", async () => {
    for (const f of ["index.html", "404.html"]) {
      const html = renderTemplate(await readFile(path.join(import.meta.dirname, "..", f), "utf8"));
      expect(html, f).not.toMatch(/<style|\sstyle=|\son[a-z]+=|<script(?![^>]*\ssrc=)/i);
    }
  });
  it("takes the version and site URL from config", async () => {
    const html = renderTemplate(
      await readFile(path.join(import.meta.dirname, "..", "index.html"), "utf8"),
    );
    expect(html).toContain(FIRMWARE_VERSION);
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}"`);
    expect(html).toContain(`property="og:image" content="${SITE_URL}og.png"`);
  });
  it("labels every board cell for the stacked mobile layout", () => {
    const rows = boardRows().split("</tr>").filter(Boolean);
    expect(rows).toHaveLength(BOARDS.length);
    for (const row of rows) expect(row.match(/<td data-label="[^"]+"/g)).toHaveLength(4);
  });
  it("has the theme script file the pages load", async () => {
    expect((await stat(path.join(publicDir, "theme-init.js"))).isFile()).toBe(true);
  });
});
