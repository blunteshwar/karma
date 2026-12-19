# Shyam Electronics — website

Live: https://blunteshwar.github.io/shyam-electronics/

Single-page, static website for **Shyam Electronics** (Sonu Kumar), BH-Block 647A, Shalimar Bagh, Delhi-110088.
All business details come from the shop's business card.

## Stack

Plain HTML/CSS/JS, no build step.

- [GSAP](https://gsap.com) 3.15 + ScrollTrigger + SplitText (vendored in `assets/vendor/`, GSAP standard no-charge license)
- [Lenis](https://github.com/darkroomengineering/lenis) smooth scrolling (vendored, MIT — see `assets/vendor/LICENSE-lenis.txt`)
- Google Fonts: Lobster, Outfit, JetBrains Mono (OFL)
- All artwork is original inline SVG/CSS/canvas.

## Features

- CRT "power-on" preloader and an animated hero TV that goes from static to a clear picture (tap it to repair again)
- Canvas PCB-trace background with travelling signal pulses and a pointer spotlight
- Service cards with 3D tilt, scroll-velocity marquee, scroll-scrubbed statement text
- Interactive remote control that drives a mini TV (buttons, keyboard arrows, swipe)
- Pinned horizontal "How it works" on desktop, stacked on mobile
- Click-to-call, WhatsApp message builders, directions link and a keyless Google Maps embed
- Mobile-first with a sticky Call / WhatsApp / Directions bar
- Respects `prefers-reduced-motion` (no smooth scroll, preloader or decorative animation); works without JS

## Run locally

```sh
python3 -m http.server 4321
# open http://localhost:4321
```

## Deploy (GitHub Pages)

Deployed from the `main` branch root (Settings → Pages → Deploy from a branch → `main` / `/ (root)`). Pushing to `main` redeploys. All asset paths are relative so the site works under `/shyam-electronics/`. `.nojekyll` is included.

## Placeholders

Not on the business card, so intentionally left out or marked:

- **Shop timings** — `index.html` shows "Please call ahead to confirm timings" (see the `PLACEHOLDER` comment).
- No reviews, ratings, prices, years of experience or customer counts are shown.
