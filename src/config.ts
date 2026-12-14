/** Site-wide links. The docs site does not exist yet, so every docs path is a placeholder. */
export const FLASHER_URL = "https://flasher.embermesh.dev/";
export const DOCS_BASE = "https://docs.embermesh.dev";
export const SITE_URL = "https://embermesh.dev/";
/** Firmware release the page advertises (four-part: MeshCore version plus EmberMesh revision). */
export const FIRMWARE_VERSION = "v1.19.0.1";

export interface DocsLink {
  label: string;
  /** Path under DOCS_BASE, with leading and trailing slash. */
  path: string;
}

/** Placeholder paths until the docs site is built: change them here, nowhere else. */
export const DOCS_HOME = "/";
export const DOCS_LINKS: readonly DocsLink[] = [
  { label: "Set up a node", path: "/guides/setup/" },
  { label: "CLI reference", path: "/reference/cli/" },
  { label: "Porting to a new board", path: "/guides/porting/" },
  { label: "Building companion apps", path: "/guides/companion-apps/" },
  { label: "Migrating from ZephCore", path: "/guides/migrating-from-zephcore/" },
];
/** Shown under "Project" in the footer. */
export const RELEASES_PATH = "/releases/";

export function docsUrl(path: string): string {
  return DOCS_BASE + path;
}
