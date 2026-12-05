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
    // The browser runs the experiments; GitHub Pages does not need a server.
    prerender: {
      enabled: true,
      crawlLinks: true,
      failOnError: true,
      retryCount: 0,
      concurrency: 1,
    },
    // Do not override the framework's generated server entry. The previous
    // custom "server" entry exported a fetch wrapper for a different runtime,
    // causing "server.fetch is not a function" during prerender on Nitro.
  },
  nitro: {
    // Build a Node-compatible preview server for TanStack's prerender step.
    // GitHub Pages receives only the generated static files from .output/public.
    preset: "node-server",
  },
});
