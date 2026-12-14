# EmberMesh website

The project website for EmberMesh (embermesh.dev): one static page plus a 404 page. Plain
TypeScript, HTML and CSS built with Vite, no runtime framework and no third-party requests. It
matches the tooling of the [web flasher](https://github.com/embermesh-rs/flasher) (Node 22+,
Vite, strict TypeScript, ESLint, Prettier, Vitest, self-hosted fonts).

The page works with JavaScript off: all content is in the HTML, the screenshot gallery falls back
to a plain captioned grid, and the theme follows the system. JavaScript adds the gallery tabs and
the light/dark toggle (the choice is kept in `localStorage`).

## Develop

```sh
npm ci
npm run dev          # dev server
npm run lint         # ESLint and Prettier check
npm run typecheck
npm test
npm run build        # writes dist/
npm run preview      # serves dist/
```

Where things are:

- `index.html`, `404.html`: the pages. The boards table, the footer docs links and the no-JS
  gallery are filled in at build time from the data modules (`src/render.ts`, run by a small Vite
  plugin in `vite.config.ts`).
- `src/config.ts`: the flasher and docs URLs. Docs paths are placeholders until docs.embermesh.dev
  exists; change them there only.
- `src/boards.ts`: the supported-boards table. `src/screens.ts`: gallery devices, screens and
  captions.
- `public/theme-init.js`: tiny render-blocking script that applies the saved theme before first
  paint (allowed by the CSP, `script-src 'self'`).
- `public/og.png`: the 1200x630 Open Graph image.

The site is served with this CSP, so the page uses no inline scripts or styles and loads nothing
from other origins:

```
default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'
```

## Refresh the screenshots

The screens come from the firmware's host simulators. You need a Rust toolchain (with the
`x86_64-unknown-linux-gnu` target) and checkouts of `embermesh` (`dev`) and of the T-Deck UI branch
(`feat/tdeck-ui`):

```sh
npm run screens -- --embermesh <path-to-embermesh-dev-checkout> --tdeck <path-to-tdeck-ui-checkout>
```

This runs the T1, T-Echo and T-Deck simulators into a temporary directory and copies the selected
screens into `public/screens/<device>/`. The selection (simulator file name to site name) lives in
`scripts/lib/screens.mjs`; captions live in `src/screens.ts`. If `oxipng` is installed the copies
are optimised losslessly. Add a screen by adding it to both files, then run `npm test`, which
checks that the two lists agree and that every image exists at the declared size.

T1 and T-Echo use the 1x render and are scaled with `image-rendering: pixelated`; the T-Deck uses
the `@3x` render.

## Deploy

The site ships as a Caddy container image and a Docker Swarm stack, the same way as the web
flasher. See `deploy/README.md`.
