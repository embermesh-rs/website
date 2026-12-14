import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { renderTemplate } from "./src/render.ts";

/** Fills the data-driven parts of the HTML (boards, docs links, gallery fallback) at build time. */
function templates(): Plugin {
  return {
    name: "em-templates",
    transformIndexHtml: { order: "pre", handler: (html) => renderTemplate(html) },
  };
}

export default defineConfig({
  plugins: [templates()],
  build: {
    target: "es2022",
    outDir: "dist",
    sourcemap: false,
    rolldownOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        notFound: resolve(import.meta.dirname, "404.html"),
      },
    },
  },
});
