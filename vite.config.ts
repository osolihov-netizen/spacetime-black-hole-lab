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
    // The experiments then run in the browser; no server runtime is required.
    prerender: {
      enabled: true,
      crawlLinks: true,
      failOnError: true,
    },
    server: { entry: "server" },
  },
  nitro: {
    // Build the SSR service with Nitro's normal server preset. GitHub Pages
    // publishes only .output/public; the server bundle is not deployed.
    // The github_pages preset currently sends Nitro's final Vite environment
    // through an HTML SSR entry and fails under Vite 8/Rolldown.
    preset: "node-server",
  },
});
