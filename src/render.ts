import { BOARDS, statusText } from "./boards.ts";
import {
  DOCS_BASE,
  DOCS_HOME,
  DOCS_LINKS,
  FIRMWARE_VERSION,
  FLASHER_URL,
  RELEASES_PATH,
  SITE_URL,
  docsUrl,
} from "./config.ts";
import { DEVICES, screenAlt, screenUrl } from "./screens.ts";

/** Build-time HTML for the parts of the page that come from data modules. */

export function escapeHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function boardRows(): string {
  return BOARDS.map((b) => {
    const cls = b.status === "released" ? "ok" : "warn";
    return (
      `<tr><th scope="row">${escapeHtml(b.name)}</th><td data-label="Chip">${escapeHtml(b.chip)}</td>` +
      `<td data-label="Radio">${escapeHtml(b.radio)}</td><td data-label="Roles">${escapeHtml(b.roles)}</td>` +
      `<td data-label="Status"><span class="${cls}">${escapeHtml(statusText(b))}</span></td></tr>`
    );
  }).join("\n");
}

export function docsLinkItems(): string {
  return DOCS_LINKS.map(
    (l) => `<a href="${escapeHtml(docsUrl(l.path))}">${escapeHtml(l.label)}</a>`,
  ).join("\n");
}

/** Every screen of every device as a plain list: what the gallery looks like without JavaScript. */
export function galleryFallback(): string {
  return DEVICES.map((d) => {
    const items = d.screens
      .map(
        (s) =>
          `<li><figure><img class="${d.pixelated ? "pix" : ""}" src="${screenUrl(d, s)}" ` +
          `alt="${escapeHtml(screenAlt(d, s))}" width="${String(d.width)}" height="${String(d.height)}" loading="lazy">` +
          `<figcaption><strong>${escapeHtml(s.title)}</strong> ${escapeHtml(s.caption)}</figcaption></figure></li>`,
      )
      .join("\n");
    return (
      `<section class="fallback-device" data-device="${d.id}"><h3>${escapeHtml(d.label)}</h3>` +
      `<p class="mono note">${escapeHtml(d.note)}</p><ul class="fallback-grid">\n${items}\n</ul></section>`
    );
  }).join("\n");
}

export function renderTemplate(html: string): string {
  const values: Record<string, string> = {
    FLASHER_URL,
    FIRMWARE_VERSION,
    SITE_URL,
    OG_IMAGE_URL: SITE_URL + "og.png",
    DOCS_URL: DOCS_BASE + DOCS_HOME,
    RELEASES_URL: docsUrl(RELEASES_PATH),
  };
  const blocks: Record<string, string> = {
    BOARD_ROWS: boardRows(),
    DOCS_LINKS: docsLinkItems(),
    GALLERY_FALLBACK: galleryFallback(),
  };
  let out = html;
  for (const [k, v] of Object.entries(blocks)) out = out.replaceAll(`<!--@${k}-->`, v);
  for (const [k, v] of Object.entries(values)) out = out.replaceAll(`{{${k}}}`, escapeHtml(v));
  const left = /\{\{[A-Z_]+\}\}|<!--@[A-Z_]+-->/.exec(out);
  if (left) throw new Error(`unfilled template placeholder: ${left[0]}`);
  return out;
}
