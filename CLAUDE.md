# CLAUDE.md

A 3D showcase website: a portfolio piece the owner will link from their portfolio and elsewhere.
Status: concept chosen ("Anatomy of Time": a mechanical watch that opens layer by layer on scroll; dark, luxurious; bilingual EN/FA). Storyboard approved: `docs/storyboard.md`. Models are in `assets/models`, sources in `docs/credits.md`. Plan step 3 done: `npm run dev` renders the watch with studio lighting. Camera and scale live in `src/config/scene.ts`. The site uses `public/models/watch.glb`, generated from the original by `npm run model:split` (35 named parts; origin at the dial centre, +z out of the dial, so moving a part along z explodes the watch). The hands show local time. The gears turn on their own (`GEAR_MOTIONS` in `src/config/scene.ts`), so the canvas draws every frame unless motion is reduced. Metal parts do not use the model's noisy textures: their finish (Geneva stripes, turned wheels, pearls) is made in a shader that also draws brushed lines and imitates lamps close by, so flat plates do not look like grey card (`src/config/finishes.ts`, `src/lib/metalFinish.ts`), and `KeyLight` casts the shadows between layers. The look follows photos of the real watch (Fossil Grant ME3099, used only as a reference, never in the site): cream minute ring, bright brushed bezel with dark bands (the light curtain in `StudioLights`), rubies drawn as rings (`jewels` in `src/config/finishes.ts`), slightly domed glass (`src/components/partMaterials.tsx`). Joints and holes are darkened by a height map of the closed watch, measured once when the model has loaded and faded out as the watch opens (`src/lib/contactShadows.ts`). The strap's grain is a tile drawn by `npm run model:leather`, applied in `src/lib/strapLeather.ts`; its grain is kept faint because the real strap is almost smooth, and its stitches are a part of their own (`stitching`), in a darker shade of each leather (`thread` in `STRAP_COLORS`). The name on the buckle's arm is a picture made from the dial's logo by `npm run model:engraving` and cut into the metal in the same shader. Plan step 4 done: all five scenes are tied to scroll (`src/lib/storyAnimation.ts` writes to `src/lib/stage.ts`, the canvas reads it; camera shots in `src/config/scene.ts`, section lengths in `src/config/story.ts`). Plan step 5 started: `/en` and `/fa` routes with a mirrored layout (`src/app/[lang]`; all words in `src/dictionaries`, languages in `src/config/locales.ts`; `/` redirects to `/en`). Typography done: each language has a title and a text font (`src/app/fonts.ts`, classes `font-display` and `font-sans`). Titles grow with the screen (`--text-title` in `globals.css`), and every text but the first comes in line by line (`revealTexts` in `src/lib/storyAnimation.ts`; lines only, because Persian letters must stay joined). On wide screens `StoryProgress` shows one tick per scene; each links to the point where that scene is complete (`restsAt` in `src/config/story.ts`). Loading state done: `LoadingDial` waits in the watch's place and `SceneBoundary` catches a failed model (`src/lib/loadState.ts`). Model compression done (`scripts/compress-model.mjs`, run by `model:split`): positions keep their unit because the shaders depend on it. Step 5 is complete. Plan step 6 started: frame rate measured and tuned (`AdaptiveResolution` lowers the canvas resolution on slow devices and raises it again when they are smooth, see `src/lib/resolutionControl.ts`; simplifying the strap was tried and dropped because it damaged its edges). The solid layers are drawn from near to far (`SOLID_LAYERS` in `src/components/Watch.tsx`), so metal hidden behind the dial costs little; keep `WATCH_LAYERS` in front-to-back order. Unknown addresses get `src/app/global-not-found.tsx` (with a rewrite in `next.config.ts` for one-word addresses). Deployed: every push to `master` on GitHub (`salarkarimibag-cmd/anatomy-of-time`) publishes to Vercel at https://anatomy-of-time-chi.vercel.app (`SITE_URL` in `src/config/site.ts`; `anatomy-of-time.vercel.app` is someone else's site). Link previews: `npm run social:images` photographs the first scene for each language into `public/social`. Desktop approved. Plan step 7 (mobile): upright screens have their own camera shots (`SHOTS.portrait` in `src/config/scene.ts`) with the watch above the text; CSS uses the `portrait:` variant for the same switch, and the canvas is sticky there instead of fixed. Each text fades as it starts to rise there, so it never crosses the watch (`fadeLeavingTexts` in `src/lib/storyAnimation.ts`). Picking a strap colour turns the watch once around while the leather and the wall behind it change colour (`src/lib/strapChange.ts`; each strap's wall colours are in `STRAP_COLORS`, and the first one's `wall` is repeated in `globals.css`). The colour buttons are pieces of that leather: one grey picture, also made by `npm run model:leather`, laid over each colour (`src/components/StrapPicker.tsx`). Under the mouse a button rises, a light crosses it and a minute track opens around it; the track stays around the chosen one, and on touch screens choosing plays the same light. The studio light glides slowly and the watch leans towards the mouse or finger, both off with reduced motion (`src/lib/liveliness.ts`). Turned by hand or leaning, the watch goes back to its own position after `IDLE_SECONDS` without input (`src/lib/handTurn.ts`). The wall behind the watch (glow in the strap's colour, minute track, film grain) is one shader, `src/lib/backdropMaterial.ts`; its circles are kept small enough not to cross the text.

Checks: `npm run typecheck` and `npm run lint`. The project is a Git repository: commit after the owner confirms a step.

## Working rules

The owner is learning web development.

1. Reply in Persian. Explain every change in detail: the problem, why it matters, what the fix does line by line, and the name of the concept involved.
2. Write clean, standard code: no dead code, no leftover `console.log`, no unexplained magic numbers.
3. One step at a time. Explain and confirm each step before starting the next.

## Plan

1. Pick the concept (start from `docs/ideas.md`; look at the reference sites together).
2. Write the storyboard: what each scroll section shows and what the 3D object does there.
3. Scaffold the project and render one object with good lighting.
4. Tie the camera/object to scroll.
5. Add content, typography, a loading state and polish.
6. Desktop performance pass, then deploy.
7. Mobile: decide what to simplify, only after desktop is approved.

Desktop comes first, but keep text in the DOM rather than inside the canvas, and keep camera positions in one config file, so that step 7 does not become a rewrite.

## Stack

Next.js, React Three Fiber + drei, Tailwind, GSAP ScrollTrigger, Lenis. The owner already uses Next.js, React and Tailwind in `../portfolio` and `../novashop`. Check current docs for versions and compatibility before installing.

## Constraints

- Use only 3D models, fonts and images whose licence allows public use; record the source of each.
- Do not present a fictional brand as a real client. Label it a concept project.
- Respect `prefers-reduced-motion`.
