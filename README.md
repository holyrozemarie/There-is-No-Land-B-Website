# SHORELINE: scrollytelling site

React + Vite + CSS. Design sources live in `../maket/` (scenes) and `../hero.svg` (title scene).
They are only read, never modified.

## Run

Requires Node.js 20.19+ (or 22.12+).

```
npm install
npm run dev       # local dev server
npm run build     # production build in dist/
npm run preview   # serve the production build
```

## Story architecture (`src/story/`)

The title scene (`STORY.lead`) is **not sticky**: it is one screen of normal page flow that
scrolls away while the pinned stage rises behind it. Story time runs from −1 (page top) to 0
(stage pinned), and animations may use negative times to start during that rise.
After it, one tall scroll track holds **one sticky full-screen stage**. Every scene is a full-screen
layer on that stage. Scroll position alone sets each layer's opacity and its elements'
animations, so scrolling back up reverses everything exactly. There is no autoplay.

- `storyConfig.js` is **the one place to edit**: scene order, content, backgrounds, images,
  timing and animations. Its header comment documents every setting.
  - `hold`: how long a scene stays on screen after its enter transition. This also sets when the next transition begins.
  - `enter.type`: `'fade'` (crossfade), or `'slide'` (page-scroll: the previous scene moves up and out while this scene's background rises from below; nothing fades), or `'continue'` (no background of its own: shown over the previous scene, which stays as its background).
  - `enter.length`: how long the transition into a scene lasts.
  - `enter.incoming` / `enter.outgoing` (`fade` only): which part of that transition the new scene fades in over, and which part the previous one fades out over (overlapping windows).
  - `animations`: scroll-driven element animations, given as one segment or a list of segments. Offsets `y` are in screen heights.
    The text blocks use `textEntranceExit`: they rise from below the screen into the designed position, stay still to be read, then rise up and out (0.7 screen each way, over 0.9 screens of scroll; peak speed ≈ 1.5× the page's).
    Scene 2's text first rides up with the rising stage at page speed, then decelerates into place.
- Desktop line breaks are the design's: each line in `lines` is its own non-wrapping block (≥ 1024 px).
- `ScrollStory.jsx`: the track, the stage, and a `requestAnimationFrame` scroll engine.
  It writes styles directly to the DOM, so scrolling never re-renders React.
- `timeline.js`: the pure timing maths and easing functions.
- `TextScene.jsx` / `.css`: a reusable scene with a colour or photo background and centred text
  (Figtree Light 300 with Bold 700 for emphasis, measured from the designs).

**Adding Scene 4+:** append an entry to `STORY.scenes`. A `type: 'text'` scene needs no new code.
For a custom layout, pass a React component as `component`. Any element inside it with a
`data-anim="name"` attribute can be animated through that scene's `animations.name`.

## Scenes

1. **Title** (`src/hero/`, from `hero.svg`): unchanged design and load fade-in.
   On the stage, its 1920×1180 composition is cover-fitted. Portrait screens under 1024 px use
   its mobile layout ("There Is No" / "Land B", stacked labels).
2. **Intro** (`maket/Scene2.svg`): `#171B21` background with two centred lines of text.
   Its pinned stage rises behind the title scene as the page scrolls.
3. **Shorelines** (`maket/Scene3.svg`): centred text with a bold "Shorelines", over the top
   (the ocean surface) of `maket/OceanforScroll.png` (`src/assets/ocean-descent.webp`, full
   image, WebP quality 92). `src/assets/shorelines-ocean.webp` (Scene3.svg's own photo) is no
   longer used.
   - **Descent to Scene 4:** the same tall image moves straight up as you scroll, so the surface
     leaves through the top and deep water fills the screen: no crossfade, no zoom, and the
     image is never stretched. It is one image on Scene 3's layer, driven by the
     `descent` animation (`progress` 0 → 1, written to the CSS variable `--progress`). The
     geometry lives in `.scene__image--descent`: the image is as tall as needed to cover the
     screen and ends with `Scene4.svg`'s exact view centred.
4. **Why these islands** (`maket/Scene4.svg`): deep water (the end of the descent), the design's outlined
   condensed heading ("Why the Solomon Islands / and French Polynesia?") above three lines of text.
   It is still a `type: 'text'` scene: `TextScene` takes an optional `heading` (an outlined
   graphic, sized in em so it scales with the body text and shrinks to fit narrow screens).
   - `src/story/scene4Heading.js`: generated from `Scene4.svg`. Do not edit it by hand.
   - Its transition type is `'continue'`: it has no background of its own and sits over
     Scene 3, whose descending image stays underneath. The story is 6.05 screens plus the
     title screen.

## Title scene details

- `src/hero/heroPaths.js`: generated from `hero.svg` (outlined typography and wave paths). Do not edit it by hand.
- **Top label** "Where shoreline moved over 1999–2023": live text (not the outlines, since its
  wording differs from `hero.svg`). It uses the original label's type: Figtree Light 32px at
  1920, uppercase, `#9FBED3`, same baseline. It is centred on the headline, and on phones it
  breaks after "moved". `TOP_LABEL` in `heroPaths.js` is no longer used.
- `src/assets/ocean.webp`: the hero photo (image2 of `hero.svg`), WebP quality 92.
- **Animation:** the text only fades in (opacity 0 → 1, 1.4 s, once) after the photo has decoded.
  The artwork is never animated. If the visitor's system asks for reduced motion, the text shows immediately.
- **Accessibility:** the outlined SVG text is `aria-hidden`. Screen readers get real text in visually hidden spans.
