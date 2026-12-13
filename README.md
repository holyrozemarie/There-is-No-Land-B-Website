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
     Scene 3, whose descending image stays underneath (and leaves together with Scene 4).
5–9. **Islands** (`maket/Scene5–9.svg`), one custom scene, `src/story/islands/`:
   - **5** (`Scene5.svg`): after a dark pause, the islands fall from above into their
     scattered places; the "French Polynesia" panel appears over them.
   - **6** (`Scene6.svg`): the panel leaves; the same islands gather into the group (no text).
   - **7** (`Scene7.svg`) Atolls · **8** (`Scene8.svg`) High volcanic islands ·
     **9** (`Scene9.svg`) OR Uplifted limestone islands. The group stays still; only the
     highlighting (opacity 1 ↔ 0.4 of the atoll / solid groups) and the labels change.
   - `islandsData.js` (generated from Scene6.svg + Scene5.svg; do not edit): the 121 islands
     (84 atolls, 37 solid islands), each path centred on (0, 0), its slot in the group (`c`)
     and its scattered place (`cs`). Each scattered place was paired with an island of
     exactly the same shape, minimising total travel, so both layouts are exact.
   - `scene5Heading.js` (generated from Scene5.svg): the panel's outlined headline.
   - `IslandsScene.jsx`: the same 121 SVG elements throughout. ScrollStory calls its
     registered updater every frame with the scene's scroll time; every island's position
     is a pure function of that time (per-island variation comes from fixed seeds).
     Scattered positions are fractions of the screen, so they fill any screen. The three
     textured islands of Scene5.svg crossfade to plain as they join the group.
   - All timings: `ISLANDS_TIMING` in `storyConfig.js`.
   - Portrait screens under 1024 px: the group sits at the top and labels go below it.
10–13. **Coral** (`maket/Scene10–13.svg`), one custom scene, `src/story/coral/`:
   - The underwater photograph fades in over Scene 9 (opacity only), then never moves.
   - **10**: "Coral reef deterioration" panel (outlined heading from `scene10Heading.js`).
     **11** healthy · **12** bleached · **13** dead coral: the coral brightens while the
     previous one returns to normal at the same time; one panel box glides from each
     designed place and size to the next while its text crossfades.
   - The four design photos are separately generated variants (their water and reef
     texture differ slightly everywhere), so the site uses one shared base,
     `assets/coral-base.webp` (Scene 12's photo with its bleached highlight replaced by
     Scene 13's unlit coral: no coral highlighted), plus three cut-outs of only the lit
     coral and its glow (`coral-healthy/bleached/dead.webp`, soft-edged alpha, on the
     photo's own pixel grid). All four sit in one `.coral__plate` box placed like the
     designs (cover, centred), so they stay aligned at every size; only opacities change.
   - All timings: `CORAL_TIMING` in `storyConfig.js`.
   - Portrait screens: the box sits low and centred, sized by its text.
14–22. **French Polynesia circle** (`maket/Scene14–22.svg`, 1920 x 1300 designs), one custom
   scene, `src/story/circle/`:
   - **14**: the circle, dim and centred, behind the "French Polynesia" panel (outlined
     heading from `scene14Heading.js`, live text).
   - **15**: the panel leaves and the same circle slides to its place on the right; title
     and legend appear on the left.
   - **16** Îles Sous-le-Vent · **17** Îles du Vent · **18** Îles Australes ·
     **19** Îles Tuamotu · **20** Îles Marquises · **21** Îles Gambie: rings, scale and the
     first section light up; then each section returns to muted while the next one lights
     up, and the centre label swaps. Scene19.svg has no m/year scale, so it fades out there.
   - **22**: the highlighting, scale and left column leave, the circle slides back to the
     centre and lights up completely, with the "French Polynesia 8,317 km" summary label.
   - `src/assets/circle/*.svg`: layers cut from Scene15–22.svg, all with the same viewBox
     and stacked in one box, so they line up exactly: `base` (the whole circle, drawn once;
     its opacity goes 0.1 → 0.06 → 1 as in the designs; at 1 it is Scene 22's lit circle),
     `rings`, `scale`, `section-1…6` (one highlighted section each), `label-1…6` and
     `label-all` (centre labels); `left` (title + legend bars) and `legend-15/16` (the two
     legend wordings). Through Scenes 15–21 the circle never moves; only layer opacities
     change.
   - Scene15.svg has its title and legend 22.9 px higher than Scenes 16–21; the site keeps
     them at the Scene 16 place from Scene 15 on so they never move.
   - All timings: `CIRCLE_TIMING` in `storyConfig.js`.
   - Portrait screens: the circle sits on top, the title and legend below it.
   - The layer files and boxes of each circle are listed in `circle/circleSets.js`; the
     component is shared with Scenes 25–37.
23. **Climate refugees** (`maket/Scene23.svg`): text scene like Scene 2 (`type: 'text'`).
   The dark background fades in over Scene 22's circle; the text rises in and later leaves
   upwards.
24. **The Solomon Islands** (`maket/Scene24.svg`): same dark background (`'continue'`, no
   crossfade); the text rises in and later leaves upwards.
25–37. **Solomon Islands circle** (`maket/Scene25–37.svg`): the same `CircleScene` as Scenes
   14–22, with its own layers (`src/assets/solomon-circle/`, cut from Scene26–37.svg) and
   timing (`SOLOMON_TIMING`):
   - **25**: the dim circle, centred, behind the "Solomon Islands" panel (`scene25Heading.js`).
   - **26**: the circle slides to the right; title and legend appear (the legend wording
     never changes in these designs).
   - **27** Choiseul · **28** Western · **29** Isabel · **30** Central · **31** Honiara ·
     **32** Guadalcanal · **33** Malaita · **34** Rennell and Bellona · **35** Makira Ulawa ·
     **36** Temotu: one province lights up at a time, as in Scenes 16–21. The scale is two
     layers, `scale` (+1, −1 m/year) and `scale-mid` (±0.5): Scene33.svg leaves out the ±0.5
     badges, so `scale-mid` fades out for Malaita and back in for Rennell and Bellona.
   - **37**: the circle slides back to the centre and lights up, with the summary label.
38. **More habitable land?** (`maket/Scene38.svg`): text scene; its dark background fades in
   over Scene 37's circle, and the question rises in and later leaves upwards.
39. **Safer to live on?** (`maket/Scene39.svg`): the last scene. Same dark background
   (`'continue'`, no crossfade); the text rises in and stays to the end of the page. Its
   second line is 37.2em wide, so this scene allows a 38em text block (`--text-max`).
   The story is 72.45 screens plus the title screen.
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
