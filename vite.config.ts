// @lovable.dev/vite-tanstack-config provides the TanStack Start, React,
// Tailwind, path-alias and Nitro plugins used by this project.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
    base: "/spacetime-black-hole-lab/",
  },
  tanstackStart: {
    // GitHub Pages is static hosting. Nitro's github-pages preset below
    // generates the static HTML shell; skip TanStack's second prerender pass,
    // whose preview server expects dist/server/server.js and is incompatible
    // with Nitro's .output/server/index.mjs layout.
    spa: {
      enabled: true,
      prerender: {
        outputPath: "/index.html",
        crawlLinks: false,
        retryCount: 0,
      },
    },
    prerender: {
      enabled: false,
    },
  },
  nitro: {
    // Emit static files for GitHub Pages; no long-running Node server is deployed.
    preset: "github-pages",
  },
});
