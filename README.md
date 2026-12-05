# Spacetime Black Hole Lab

Build a premium, visually striking scientific web app called SPACETIME LAB. The user explicitly wants the visual design and interface to match the reference image shown in the chat: a cinematic, realistic, dark space-science simulation interface, not a generic SaaS dashboard and not a static landing page.

VISUAL DIRECTION (highest priority):
- Deep near-black / midnight-navy background, subtle starfield, restrained cyan/ice-blue highlights, warm amber/orange light only around energetic astrophysical objects, occasional violet accents.
- Premium observatory / spacecraft instrument aesthetic: precise typography, fine hairline borders, translucent dark glass panels, compact telemetry, subtle glow, generous negative space, layered depth.
- Main hero should feel like looking into a live scientific simulation: a large, beautiful, realistic black hole with a luminous accretion disk, gravitational lensing / warped background stars, subtle volumetric-looking glow and particles. Use Three.js/WebGL with procedural geometry, shaders/materials and animated particles. No stock-photo hero, no cartoon, no flat illustration, no static screenshot.
- The central 3D scene must animate continuously and smoothly, with a restrained cinematic camera drift, rotating accretion disk, moving particles and animated background stars. Respect prefers-reduced-motion and provide pause/resume.
- Make the interface feel close to a high-end 3D space simulation control room: crisp, sophisticated, detailed, readable, not cluttered. Desktop-first but responsive.

APP STRUCTURE:
1. Full-screen dashboard shell. Left vertical navigation rail with SPACETIME LAB identity and sections: Overview, Gravity Lab, Black Holes, Quantum Vacuum, Relativity, Experiments. Active state clearly visible. Top bar with status indicator LIVE SIMULATION, breadcrumb/title, and settings/control affordance.
2. Main overview hero: large Three.js black-hole simulation occupying most of the viewport. Overlay minimal labels and a few live telemetry readouts (simulation time, central mass, spin, gravitational radius) in glass panels. Values must be clearly marked as illustrative/default simulation parameters, not observational measurements.
3. Simulation control panel integrated at the side or lower edge: sliders for black-hole mass and spin, a speed slider, pause/play, reset, and toggle for lensing / grid overlay. These controls must actually affect the rendered scene or displayed model state; do not create inert controls.
4. Beneath hero: four elegant module cards for Gravity Lab, Quantum Vacuum, Relativity, and Experiments, each with a distinct small visual treatment and concise description. Navigation should switch active section / content; provide a polished initial implementation for each section, not dead links.
5. Add a compact educational insight panel explaining what is being visualized and clearly distinguish simplified visualization from a full numerical-relativity calculation. Include one equation panel for Schwarzschild radius r_s = 2GM/c^2 with symbol definitions and units.
6. Add a responsive layout, polished hover/focus states, accessible contrast, loading fallback if WebGL unavailable, and graceful error handling.

TECHNICAL REQUIREMENTS:
- React + TypeScript + Tailwind + shadcn/ui using the default Lovable stack.
- Use Three.js (and @react-three/fiber / drei only if appropriate and compatible) for the actual live 3D scene. Implement real scene objects, lighting, materials, animation loop, resizing and cleanup. Avoid a single static image pretending to be 3D.
- Build reusable components and keep code organized. Use Lucide icons. Use CSS for glass panels and subtle ambient gradients.
- The app must run without external API keys or paid image-generation credits. Prefer procedural Three.js visuals over generated images.
- Do not claim 8K rendering. Optimize for smooth performance on ordinary desktop hardware, with adaptive pixel ratio and quality settings.
- Ensure all controls work, no placeholder buttons, no fake telemetry that changes randomly without meaning, no lorem ipsum.
- Finish with a coherent, complete, polished first version. Run type checks/build checks if available and fix errors.

IMPORTANT: Prioritize matching the cinematic dark scientific simulation aesthetic from the reference image over adding many features. The black-hole 3D hero and the overall interface quality are the centerpiece.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/01eac083-624f-4a3c-a2af-72813f80031e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
