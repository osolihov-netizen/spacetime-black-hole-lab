// @lovable.dev/vite-tanstack-config already includes the required TanStack Start,
// React, Tailwind, Nitro and path-alias plugins. Keep this wrapper to avoid
// duplicate plugin registration.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  // The repository is hosted at /spacetime-black-hole-lab/ on GitHub Pages.
  vite: {
    base: "/spacetime-black-hole-lab/",
  },
  tanstackStart: {
    // Generate static HTML for every route linked from the home page.
    prerender: {
      enabled: true,
      crawlLinks: true,
      failOnError: true,
      retryCount: 0,
      concurrency: 2,
    },
  },
  nitro: {
    // GitHub Pages serves static files only; do not build a Node.js server.
    // This preset writes the site to .output/public and adds .nojekyll.
    preset: "github-pages",
  },
});
