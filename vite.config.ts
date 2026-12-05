// The Lovable wrapper supplies TanStack Start, React, Tailwind and aliases.
// Nitro is deliberately disabled here: its github-pages preset removes the
// dist/server/server.js entry that TanStack's SPA shell prerender needs.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  nitro: false,
  vite: {
    base: "/spacetime-black-hole-lab/",
  },
  tanstackStart: {
    spa: {
      enabled: true,
      prerender: {
        outputPath: "/index.html",
        crawlLinks: false,
        retryCount: 0,
      },
    },
  },
});
