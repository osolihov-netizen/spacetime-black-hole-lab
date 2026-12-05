// @lovable.dev/vite-tanstack-config provides the TanStack Start, React,
// Tailwind, path-alias and Nitro plugins used by this project.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
    base: "/spacetime-black-hole-lab/",
  },
  tanstackStart: {
    // GitHub Pages is static hosting: ship a client-rendered app shell instead
    // of asking the Nitro preview server to SSR every route during the build.
    spa: {
      enabled: true,
      prerender: {
        outputPath: "/index.html",
        crawlLinks: false,
        retryCount: 0,
      },
    },
  },
  nitro: {
    // Emit static files for GitHub Pages; no long-running Node server is deployed.
    preset: "github-pages",
  },
});
