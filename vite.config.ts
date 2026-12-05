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
    // TanStack's separate prerender hook imports dist/server/server.js.
    // Nitro's github-pages preset intentionally does not emit that server file.
    // Let Nitro perform the only prerender pass instead.
    prerender: {
      enabled: false,
    },
  },
  nitro: {
    // GitHub Pages serves static files only; do not build a Node.js server.
    // Nitro's crawler writes every discovered route into .output/public.
    preset: "github-pages",
    prerender: {
      routes: ["/"],
      crawlLinks: true,
      failOnError: true,
      ignoreStatusCodes: [404],
      concurrency: 2,
    },
  },
});
