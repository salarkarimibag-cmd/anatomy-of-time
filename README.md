# Anatomy of Time

A mechanical watch that opens layer by layer as you scroll. Built with Next.js and React Three Fiber, in English and Persian.

[![The first scene: a watch with a burgundy strap beside the title](public/social/en.jpg)](https://anatomy-of-time-chi.vercel.app)

**[See it live](https://anatomy-of-time-chi.vercel.app)** · [Persian version](https://anatomy-of-time-chi.vercel.app/fa) · [My portfolio](https://salarkarimi.vercel.app)

> This is an unofficial concept project. It is not affiliated with or endorsed by Fossil or Miyota.

## What you can do

- Scroll to take the watch apart and put it back together.
- Pick one of five strap colours. The room changes colour with it.
- Drag the watch, or use the arrow keys, to turn it.
- Turn on the sound. The ticking follows the balance wheel you see.
- Read the time: the hands show your local time.

## How it works

**Scrolling and 3D stay apart.** GSAP writes the state of the scene to one plain object, [`stage`](src/lib/stage.ts), and the canvas reads it on every frame. Scrolling never re-renders a React component. All camera positions are in [one config file](src/config/scene.ts).

**The metal is drawn in a shader.** Brushed lines, Geneva stripes and turned wheels are computed instead of stored as pictures, so they stay sharp up close ([`metalFinish.ts`](src/lib/metalFinish.ts)).

**The sound has no audio files.** Every tick is three short knocks built with the Web Audio API. The sound and the wheels read the same clock, so they stay together ([`soundParts.ts`](src/lib/soundParts.ts), [`watchSound.ts`](src/lib/watchSound.ts)).

**The picture adapts to the device.** If the frame rate drops, the canvas lowers its resolution, and tries a sharper one again once things run smoothly ([`resolutionControl.ts`](src/lib/resolutionControl.ts)).

**The model is prepared by a script.** It splits the original into named parts, drops what the site does not need and compresses the rest, from 12.2 MB to 3.1 MB ([`split-watch.mjs`](scripts/split-watch.mjs)).

**It works for more people.** All text is real HTML, everything can be reached with the keyboard, and `prefers-reduced-motion` replaces the movement with still scenes. The Persian version is a mirrored right-to-left layout with its own fonts.

## Built with

Next.js 16, React 19, TypeScript, three.js, React Three Fiber, drei, GSAP ScrollTrigger, Lenis and Tailwind CSS 4.

## Run it yourself

You need Node.js 20.9 or newer.

```bash
git clone https://github.com/salarkarimibag-cmd/anatomy-of-time.git
cd anatomy-of-time
npm install
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run build` | Builds the site for production |
| `npm run typecheck` | Checks the types |
| `npm run lint` | Checks the code style |
| `npm run model:split` | Makes the site's model from the original |

## Credits

- **3D model:** [Reloj Foxil](https://sketchfab.com/3d-models/reloj-foxil-1e339c1702954544bc505984fdbc3941) by Roberto Domínguez, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), modified for this site.
- **Fonts:** Gilda Display, Jost, Noto Naskh Arabic and Estedad, all under the [SIL Open Font License 1.1](https://openfontlicense.org).

The full list of changes and sources is in [docs/credits.md](docs/credits.md) (in Persian).
