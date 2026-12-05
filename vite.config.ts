// @lovable.dev/vite-tanstack-config provides the TanStack Start, React,
// Tailwind, path-alias and Nitro plugins used by this project.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
    base: "/spacetime-black-hole-lab/",
  },
  tanstackStart: {
    // Generate the static route HTML using TanStack's own prerenderer.
    // Its preview server requires the regular Start server bundle.
    prerender: {
      enabled: true,
      crawlLinks: true,
      failOnError: true,
      retryCount: 0,
      concurrency: 2,
    },
  },
  nitro: {
    // Build a compatible server bundle for TanStack's prerender preview.
    // GitHub Pages receives only the generated static files in .output/public.
    preset: "node-server",
  },
});
