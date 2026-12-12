# SHORELINE: hero scene

React + Vite + CSS. Built from `../hero.svg`, which is left untouched.

## Run

Requires Node.js 20.19+ (or 22.12+).

```
npm install
npm run dev       # local dev server
npm run build     # production build in dist/
npm run preview   # serve the production build
```

## How it is built

- `src/hero/heroPaths.js`: generated from `hero.svg`. It holds the original outlined typography (split into words) and the four wave paths. Do not edit it by hand.
- `src/assets/ocean.webp`: the only visible photo layer of the SVG (image2, 1875×839), WebP quality 92. The SVG's other two embedded photos are fully covered in the original, so they are not used.
- `src/hero/Hero.css`: every number comes from the 1920×1180 design.
  - **≥ 1024 px:** the original composition, scaled evenly by width.
  - **< 1024 px:** full-height hero, with the photo re-cropped (`object-fit: cover`) and the text centred.
  - **< 600 px:** the headline breaks into "There Is No" / "Land B", and the location labels stack.
- **Animation:** the text only fades in (opacity 0 → 1, 1.4 s, once), starting when the photo has decoded, with a 1.5 s fallback. The artwork is never animated or transformed. If the visitor's system asks for reduced motion, the text shows immediately.
- **Accessibility:** the outlined SVG text is `aria-hidden`. Screen readers get real text in visually hidden spans (the `<h1>` holds "There Is No Land B").
