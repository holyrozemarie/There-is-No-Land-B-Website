/**
 * SHORELINE story: the one place to edit scenes, content and timing.
 *
 * Units for every time value: "screens" (1 = scrolling one viewport height).
 *
 * Per scene:
 *   hold   How long the scene stays on screen after its enter transition, before the next
 *          scene's transition begins.
 *   enter  The transition INTO this scene (not used by the first scene):
 *            type      'fade' (default) or 'slide' (page-scroll: the previous scene moves up
 *                      and out while this scene's background rises from below; no fading),
 *                      or 'continue' (no background of its own: shown over the previous
 *                      scene, which stays as its background).
 *            length    How long the transition lasts.
 *            incoming  'fade' only: [from, to] part of the transition (0..1) in which THIS scene fades in.
 *            outgoing  'fade' only: [from, to] part in which the PREVIOUS scene fades out.
 *            easing    Easing name from timeline.js EASINGS.
 *   animations   Scroll-driven element animations, keyed by the element's data-anim name.
 *                One segment or an array of segments: { start, end, easing, from, to }.
 *                start/end: screens from the start of the scene's enter transition.
 *                from/to: { opacity, y }; y in screens (1 = one viewport height, + = down).
 *
 * To add Scene 4+: append an object to `scenes`. A `type: 'text'` scene needs no new code;
 * any other scene can pass its own React component as `component`.
 */

import Hero from '../hero/Hero.jsx';
import oceanDescent from '../assets/ocean-descent.webp';
import { SCENE4_HEADING } from './scene4Heading.js';
import IslandsScene from './islands/IslandsScene.jsx';
import { SCENE5_HEADING } from './islands/scene5Heading.js';
import CoralScene from './coral/CoralScene.jsx';
import { SCENE10_HEADING } from './coral/scene10Heading.js';
import CircleScene from './circle/CircleScene.jsx';
import { SCENE14_HEADING } from './circle/scene14Heading.js';
import { SCENE25_HEADING } from './circle/scene25Heading.js';
import { FRENCH_POLYNESIA_CIRCLE, SOLOMON_ISLANDS_CIRCLE } from './circle/circleSets.js';
import WaterScene from './water/WaterScene.jsx';
import { SCENE44_HEADING } from './scene44Heading.js';

/**
 * Fade in with a subtle rise, then (optionally) fade out with a subtle lift. For labels.
 * show/hide: [start, end] in screens; rise: screens (0.04 = 4% of the screen height).
 */
const fadeLabel = ({ show, hide, rise = 0.04 }) => {
  const segments = [
    { start: show[0], end: show[1], easing: 'easeOutQuad', from: { opacity: 0, y: rise }, to: { opacity: 1, y: 0 } },
  ];
  if (hide) {
    segments.push({
      start: hide[0],
      end: hide[1],
      easing: 'easeInQuad',
      from: { opacity: 1, y: 0 },
      to: { opacity: 0, y: -rise / 2 },
    });
  }
  return segments;
};

/** Group brightness steps: [[start, end, from, to], ...] → opacity segments. */
const tone = (steps) =>
  steps.map(([start, end, from, to]) => ({
    start,
    end,
    easing: 'easeInOutSine',
    from: { opacity: from },
    to: { opacity: to },
  }));

/*
 * Scenes 5–9 timeline (screens from the islands scene's start, = the end of Scene 4).
 * Change the numbers here to retime any step; IslandsScene.jsx needs no change.
 */
const ISLANDS_TIMING = {
  dark: [0, 0.8], //            Scene 4 darkens to #171B21 (the scene's enter fade) …
  //                            … then 0.8 → 1.05 is the dark pause.
  fallStart: [1.05, 1.8], //    Scene 5: each island starts falling somewhere in this range
  fallEnd: [2.4, 2.9], //       … and settles into its scattered place somewhere in this range
  panel: { show: [2.6, 3.15], hide: [3.75, 4.05] }, //    Scene 5: French Polynesia panel
  gatherStart: [3.9, 4.25], //  Scene 5 → 6: each island leaves its scattered place here …
  gatherLength: 0.8, //         … and takes this long to reach its slot in the group
  //                            5.05 → 5.55: the finished group alone (Scene 6)
  atolls: { show: [5.55, 6.05], hide: [6.65, 6.95] }, //   Scene 7
  volcanic: { show: [6.9, 7.35], hide: [7.95, 8.2] }, //   Scene 8
  limestone: { show: [8.2, 8.65] }, //                     Scene 9 (stays to the end)
  end: 9.25, //                 Scene 10's fade-in starts here
};

/*
 * Scenes 10–13 timeline (screens from the coral scene's start, = the end of Scene 9).
 * The photograph never moves; only highlights (opacity) and panels change.
 */
const CORAL_TIMING = {
  fade: [0, 0.8], //                                Scene 9 → 10: the photograph fades in
  intro: { show: [0.55, 1.05], hide: [1.75, 2.05] }, // Scene 10 panel
  healthy: [1.95, 2.55], //                         Scene 10 → 11: healthy coral brightens …
  box: { show: [2.05, 2.5] }, //                    … and the panel box appears at its place
  textHealthy: { show: [2.2, 2.65], hide: [3.3, 3.55] },
  bleached: [3.4, 4.0], //                          Scene 11 → 12: healthy back to normal while
  //                                                bleached brightens; the box moves meanwhile
  textBleached: { show: [3.85, 4.25], hide: [4.85, 5.1] },
  dead: [4.95, 5.55], //                            Scene 12 → 13: same with dead coral
  textDead: { show: [5.4, 5.8] }, //                stays to the end
  end: 6.4, //                                      Scene 14's fade-in starts here
};

/*
 * Scenes 14–22 timeline (screens from the circle scene's start, = the end of Scene 13).
 */
const CIRCLE_TIMING = {
  fade: [0, 0.8], //                                Scene 13 → 14: the dark circle scene fades in
  intro: { show: [0.6, 1.1], hide: [2.0, 2.35] }, // Scene 14 panel
  shift: [2.15, 2.95], //                           Scene 14 → 15: the circle slides to its place
  left: [2.6, 3.05], //                             title + legend bars appear …
  // … and with them the Scene 15 legend wording. Scene15.svg now has the same wording as
  // Scene16.svg, so Scene 16's layer comes in over it while it stays, and it leaves only
  // then: no visible change.
  legend15: { show: [2.6, 3.05], hide: [4.25, 4.55] },
  legend16: [3.8, 4.25], //                         Scene 16 legend wording (stays to Scene 21)
  // Scenes 16–21: when each section lights up. Scene 15 → 16 also brings in the rings and
  // scale and dims the circle to 0.06; each later step returns the previous section to muted
  // while the next one lights up, and the centre labels swap at exactly the same time.
  // Same pace as Scenes 27–36: a section every 1.1 screens, 0.7-screen crossfades.
  sections: [
    [3.65, 4.25], //   16 Îles Sous-le-Vent
    [4.75, 5.45], //   17 Îles du Vent
    [5.85, 6.55], //   18 Îles Australes
    [6.95, 7.65], //   19 Îles Tuamotu (no m/year scale in Scene19.svg)
    [8.05, 8.75], //   20 Îles Marquises
    [9.15, 9.85], //   21 Îles Gambie
  ],
  noScale: 4, //                                    the section shown without the scale
  // Scene 21 → 22: the circle slides back to the centre and lights up completely; the
  // highlighting, rings, scale and left column leave; the summary label appears with the lit
  // circle (both during `fade`).
  final: { fade: [10.25, 11.05], shift: [10.35, 11.25] },
  end: 12.5, //                                     Scene 23's fade-in starts here
};

const CIRCLE_SECTION_1 = CIRCLE_TIMING.sections[0];
const CIRCLE_NO_SCALE = CIRCLE_TIMING.sections[CIRCLE_TIMING.noScale - 1];
const CIRCLE_AFTER_NO_SCALE = CIRCLE_TIMING.sections[CIRCLE_TIMING.noScale];
const CIRCLE_LEFT_OUT = [CIRCLE_TIMING.final.fade[0], CIRCLE_TIMING.final.fade[0] + 0.4];

/*
 * Scenes 25–37 timeline (screens from the Solomon circle scene's start, = the end of Scene 24).
 * Same rhythm as Scenes 14–22; the legend wording never changes, so the left column comes in
 * whole with Scene 26.
 */
const SOLOMON_TIMING = {
  fade: [0, 0.8], //                                Scene 24 → 25: the dark circle scene fades in
  intro: { show: [0.6, 1.1], hide: [2.0, 2.35] }, // Scene 25 panel
  shift: [2.15, 2.95], //                           Scene 25 → 26: the circle slides to its place
  left: [2.6, 3.15], //                             title + legend appear (stay to Scene 36)
  // Scenes 27–36: when each province lights up (Scene 26 → 27 also brings in the rings and
  // scale and dims the circle to 0.06), at the same pace as Scenes 16–21: a province every
  // 1.1 screens, with 0.7-screen crossfades.
  sections: [
    [3.65, 4.25], //   27 Choiseul
    [4.75, 5.45], //   28 Western
    [5.85, 6.55], //   29 Isabel
    [6.95, 7.65], //   30 Central
    [8.05, 8.75], //   31 Honiara
    [9.15, 9.85], //   32 Guadalcanal
    [10.25, 10.95], // 33 Malaita (no ±0.5 badges in Scene33.svg)
    [11.35, 12.05], // 34 Rennell and Bellona
    [12.45, 13.15], // 35 Makira Ulawa
    [13.55, 14.25], // 36 Temotu
  ],
  noMidScale: 7, //                                 the province shown without the ±0.5 badges
  // Scene 36 → 37: the circle slides back to the centre and lights up completely, with the
  // summary label (both during `fade`).
  final: { fade: [14.65, 15.45], shift: [14.75, 15.65] },
  end: 16.9, //                                     Scene 38's fade-in starts here
};

/*
 * Scenes 40–42. Scroll part (screens from the water scene's start, = the end of Scene 39):
 * the scene fades in, and once it is `trigger` screens in, the pouring sequence plays by
 * itself (scrolling back above `trigger` resets it; coming back plays it again).
 * Sequence part (`play`, in seconds from the trigger). All glasses fill at the same rate,
 * so the lower levels are reached first; the labels come in the moment the last glass (92)
 * is full.
 */
const WATER_POUR = 0.14; //  the four streams start falling from the top of the screen …
const WATER_FALL = 0.49; //  … and reach the glass bottoms this much later; the water starts rising
const WATER_RISE = 2.94; //  how long the fullest glass (92) takes to fill; the others take less
const WATER_FULL = WATER_POUR + WATER_FALL + WATER_RISE; // the last glass is full (3.57 s)
const WATER_TIMING = {
  fade: [0, 0.8], //   Scene 39 → 40: the title and empty glasses fade in
  trigger: 0.8, //     the sequence starts here (Scene 40 is fully faded in)
  // Scene 41 → 42 (scroll): the title gives way to Scene42.svg's text block and the labels
  // grow to their Scene 42 size, 1.7 screens after the trigger (the sequence is long over
  // at any normal reading pace). The title leaves in its first half, the text comes in in
  // its second.
  scene42: [2.5, 3.5],
  end: 4.7, //         Scene 43's fade-in starts here (1.2 screens to read Scene 42)
  play: {
    pour: WATER_POUR,
    fall: WATER_FALL,
    rise: WATER_RISE,
    tail: 0.35, //     when a glass is full, its stream's tail falls in, in this long
    settle: 0.77, //   ripples and bubbles calm down over this long (all calm at ~4.5 s)
    front: [0.56, 0.735], // Scene40's glass fronts → Scene41's (tinted bottoms) as the water lands
    labels: [WATER_FULL, WATER_FULL + 0.56], // the numbers and country labels fade in
    flowSpeed: 14, //  how fast the streams, ripples and bubbles move, per second
  },
};

/**
 * Opacity animations of a circle's section and label layers (Scenes 16–21, 27–36). Each
 * centre label has exactly its section's timing: they come in and go out together.
 */
const circleSteps = (timing = CIRCLE_TIMING) => {
  const s = timing.sections;
  const out = {};
  s.forEach((on, i) => {
    const off = s[i + 1] || timing.final.fade;
    out[`section-${i + 1}`] = highlight(on, off);
    out[`label-${i + 1}`] = highlight(on, off);
  });
  return out;
};

/** One highlight's opacity: in during `on`, back out during `off` (simultaneous with the next). */
const highlight = (on, off) =>
  tone(off ? [[on[0], on[1], 0, 1], [off[0], off[1], 1, 0]] : [[on[0], on[1], 0, 1]]);

/**
 * Text block entrance + exit (mirror images). Distances are in screens; 0.7 is enough to
 * put the whole block (with its shadow) fully below / above the screen.
 *   entrance  starts `enterDistance` below its final place and rises into it while fading
 *             in, decelerating into place (easeOutQuad);
 *   reading   stays still at the designed position between `enter[1]` and `exit[0]`;
 *   exit      rises `exitDistance` above its place while fading out, accelerating away
 *             (easeInQuad).
 * Peak speed of a move = 2 × distance ÷ duration (1 = the page's own scroll speed).
 *
 * `rideFrom` (optional): the block is already travelling up with the page (a stage that is
 * still rising) from `rideFrom` until `enter[0]`; it only fades in during that time, holding
 * its `enterDistance` offset. Choose enterDistance = duration ÷ 2 so it leaves the page's
 * motion at exactly page speed and then decelerates; there's no jolt when the stage pins.
 */
const textEntranceExit = ({ enter, exit, enterDistance = 0.7, exitDistance = 0.7, rideFrom }) => {
  const segments = [];
  const ridingOpacity = 0.6;
  if (rideFrom != null) {
    segments.push({
      start: rideFrom,
      end: enter[0],
      easing: 'linear',
      from: { opacity: 0, y: enterDistance },
      to: { opacity: ridingOpacity, y: enterDistance },
    });
  }
  segments.push(
    {
      start: enter[0],
      end: enter[1],
      easing: 'easeOutQuad',
      from: { opacity: rideFrom != null ? ridingOpacity : 0, y: enterDistance },
      to: { opacity: 1, y: 0 },
    },
    {
      start: exit[0],
      end: exit[1],
      easing: 'easeInQuad',
      from: { opacity: 1, y: 0 },
      to: { opacity: 0, y: -exitDistance },
    },
  );
  return segments;
};

export const STORY_DEFAULTS = {
  enter: {
    type: 'fade',
    length: 1,
    incoming: [0, 0.8],
    outgoing: [0.2, 1],
    easing: 'easeInOutSine',
  },
};

export const STORY = {
  // Scene 1: existing title scene (src/hero), unchanged. Not sticky: it is one screen of
  // normal page flow that scrolls away 1:1 while the pinned stage (Scene 2's dark
  // background) rises behind it. Story time runs from -1 (page top) to 0 (stage pinned).
  lead: {
    id: 'title',
    label: 'There Is No Land B',
    component: Hero,
  },

  scenes: [
    // Scene 2: introductory text (maket/Scene2.svg)
    {
      id: 'intro',
      label: 'Introduction',
      type: 'text',
      // From the stage pinning (t = 0) to Scene 3's transition starting.
      hold: 1.15,
      background: { color: '#171B21' },
      shadow: true, // soft blurred dark area behind the text, as in Scene2.svg
      lines: [
        ['Some land areas gradually disappear, while others emerge and expand.'],
        ['This is how islands change their shape, area, and position in relation to the ocean'],
      ],
      flowOnMobile: false, // each sentence starts on a new line at every size
      animations: {
        // Rides up with the rising stage while fading in (-0.3 → 0), then decelerates
        // into place from page speed (0 → 0.5); reading 0.5 → 0.95; exits 0.95 → 1.85
        // as Scene 3's photograph fades in (1.15 → 1.95).
        text: textEntranceExit({
          rideFrom: -0.3,
          enter: [0, 0.5],
          enterDistance: 0.25,
          exit: [0.95, 1.85],
        }),
      },
    },

    // Scene 3: Shorelines (maket/Scene3.svg)
    {
      id: 'shorelines',
      label: 'Shorelines',
      type: 'text',
      // Scene 4's transition starts 0.2 after this text begins to leave, as for Scene 2 → 3.
      hold: 1.25,
      enter: {
        length: 0.8,
        incoming: [0.35, 1], // photograph fades in once Scene 2's text is well on its way out
        outgoing: [0.5, 1], // Scene 2 fades out underneath, after its text has nearly left
      },
      // One continuous image (maket/OceanforScroll.png) shared with Scene 4: Scene 3 shows
      // its top (the surface); scrolling then descends through it to Scene 4's deep water.
      background: {
        color: '#171B21',
        image: oceanDescent,
        descent: {
          aspect: 1536 / 1024, // image height / width
          // Where the descent ends: rows 629.33–1258.67 of 1536, exactly Scene4.svg's view.
          endView: [629.33 / 1536, 1258.67 / 1536],
        },
      },
      shadow: true,
      lines: [
        ['Sea-level rise does not necessarily mean that all islands'],
        ['will shrink or disappear. ', { bold: 'Shorelines' }, ' are dynamic systems shaped'],
        ['by both natural processes and human activities'],
      ],
      flowOnMobile: true, // desktop keeps the designed line breaks; phones wrap naturally
      animations: {
        // Times from Scene 3's start (story t 1.15). Enters as the photograph settles
        // (t 1.6 → 2.5); reading t 2.5 → 3.0; exits above the screen (t 3.0 → 3.9)
        // while the view starts descending under the surface.
        text: textEntranceExit({ enter: [0.45, 1.35], exit: [1.85, 2.75] }),
        // The descent into Scene 4 (t 2.9 → 4.5): the image moves straight up, so the
        // surface leaves through the top and deep water fills the screen. At 16:10 the
        // image travels one screen in 1.6 screens of scroll (peak ≈ page speed); it eases
        // in and out so it starts and settles without a jolt. Scrolling up reverses it.
        descent: {
          start: 1.75,
          end: 3.35,
          easing: 'easeInOutSine',
          from: { progress: 0 },
          to: { progress: 1 },
        },
      },
    },

    // Scene 4: Why the Solomon Islands and French Polynesia? (maket/Scene4.svg)
    {
      id: 'why-these-islands',
      label: 'Why the Solomon Islands and French Polynesia',
      type: 'text',
      // The text leaves at 2.75; the islands scene starts at 2.85 (dark transition).
      hold: 2.05,
      // No background of its own: Scene 3's ocean image stays underneath and its descent
      // ends on exactly Scene4.svg's view. No crossfade.
      enter: { type: 'continue', length: 0.8 },
      background: { color: 'transparent' },
      shadow: true,
      heading: SCENE4_HEADING, // the design's outlined condensed headline (2 lines)
      lines: [
        ['Both are represented by extensive, reliable satellite records,'],
        ['making it possible to examine regional patterns as well as differences'],
        ['between individual island groups'],
      ],
      flowOnMobile: true,
      style: {
        // Measured from Scene4.svg (in em of the 36px body text): the blurred rectangle's
        // margins around heading + text, and the block sitting 11px below centre.
        '--shadow-inset': '-2.84em -2.26em -2.21em',
        '--text-offset': '0.315em',
      },
      animations: {
        // Times from Scene 4's start (story t 3.2): same rhythm as Scene 3. Enters t 3.65 →
        // 4.55; reading t 4.55 → 5.05; exits t 5.05 → 5.95; the islands scene starts at 6.05.
        text: textEntranceExit({ enter: [0.45, 1.35], exit: [1.85, 2.75] }),
      },
    },

    // Scenes 5–9 (maket/Scene5–9.svg), one layer, the same 121 island elements throughout
    // (islands/IslandsScene.jsx):
    //   5  islands fall into their scattered places; French Polynesia panel
    //   6  they gather into the group (no text)
    //   7  Atolls · 8  High volcanic islands · 9  OR Uplifted limestone islands
    {
      id: 'islands',
      label: 'Island types',
      component: IslandsScene,
      // Dark transition: the #171B21 scene fades in over Scene 4's deep water.
      enter: { type: 'fade', length: ISLANDS_TIMING.dark[1], incoming: [0, 1], outgoing: [0.5, 1] },
      hold: ISLANDS_TIMING.end - ISLANDS_TIMING.dark[1],
      islands: {
        fall: {
          start: ISLANDS_TIMING.fallStart,
          end: ISLANDS_TIMING.fallEnd,
          easing: 'easeOutQuad', // drops in from above, then keeps slowing down into place
          spreadX: 0.3, //  start x: up to ±15% of the screen width from its place
          spreadY: 0.3, //  start y: up to 30% of the screen height above the top edge
          driftFrom: 0.3, // sideways drift into place begins 30% into its fall
          spin: 18, //      max degrees of tilt while falling (0 once settled)
        },
        gather: {
          start: ISLANDS_TIMING.gatherStart,
          duration: ISLANDS_TIMING.gatherLength,
          easing: 'easeInOutCubic',
        },
      },
      labels: {
        // Positions measured from Scene7/8/9.svg (design px; see IslandsScene.css).
        atolls: {
          anchor: 'top',
          y: 259.5,
          title: 'Atolls',
          lines: ['ring-shaped coral reefs', 'enclosing or nearly enclosing', 'a central lagoon'],
        },
        volcanic: {
          anchor: 'bottom',
          y: 1009.9,
          title: 'High volcanic islands',
          lines: ['formed by volcanic activity,', 'with mountainous interiors', 'rising above sea level'],
        },
        limestone: {
          anchor: 'bottom',
          y: 1010,
          kicker: 'OR',
          title: 'Uplifted limestone islands',
          lines: [
            'formed from ancient coral reef',
            'limestone that has been raised',
            'above sea level by geological',
            'processes',
          ],
        },
      },
      panel: {
        heading: SCENE5_HEADING,
        // Bold as in Scene5.svg: "including 83–84 atolls".
        lines: [['comprises 118–121 islands, ', { bold: 'including 83–84 atolls' }]],
        style: {
          // Measured from Scene5.svg (em of the 36px text): blurred rectangle margins,
          // heading → text gap, and the block's 3.75px offset below centre.
          '--shadow-inset': '-2.861em -2.27em -2.653em',
          '--heading-gap': '0.814em',
          '--text-offset': '0.104em',
        },
      },
      animations: {
        // Scene 7: solid islands dim as the Atolls label appears (Scene7.svg), and return to
        // full brightness for Scene 8 (Scene8.svg).
        solids: tone([
          [ISLANDS_TIMING.atolls.show[0], ISLANDS_TIMING.atolls.show[1], 1, 0.4],
          [ISLANDS_TIMING.atolls.hide[0], ISLANDS_TIMING.volcanic.show[1], 0.4, 1],
        ]),
        // Scene 8: atolls dim (Scene8.svg) and stay dimmed in Scene 9 (Scene9.svg).
        atolls: tone([[ISLANDS_TIMING.atolls.hide[0], ISLANDS_TIMING.volcanic.show[1], 1, 0.4]]),
        ...Object.fromEntries(
          ['atolls', 'volcanic', 'limestone'].map((k) => [`label-${k}`, fadeLabel(ISLANDS_TIMING[k])]),
        ),
        panel: fadeLabel(ISLANDS_TIMING.panel),
      },
    },

    // Scenes 10–13 (maket/Scene10–13.svg), one layer (coral/CoralScene.jsx): one static
    // underwater photograph; the healthy, bleached and dead coral are highlighted in turn.
    {
      id: 'coral',
      label: 'Coral reef deterioration',
      component: CoralScene,
      // Simple opacity fade-in of the photograph over Scene 9: no movement or scaling.
      enter: { type: 'fade', length: CORAL_TIMING.fade[1], incoming: [0, 1], outgoing: [0.95, 1] },
      hold: CORAL_TIMING.end - CORAL_TIMING.fade[1],
      intro: {
        heading: SCENE10_HEADING,
        lines: [
          ['The islands of ', { bold: 'French Polynesia' }, ' are closely connected to the surrounding'],
          ['coral reefs. Reefs not only contribute to island formation by supplying'],
          ['sediment, but also act as natural barriers against ocean waves.'],
          ['Their protective function depends on the health of coral reef ecosystems'],
        ],
        style: {
          // Measured from Scene10.svg (em of the 36px text): blurred rectangle margins,
          // heading → text gap, and the block's offset below centre.
          '--shadow-inset': '-2.84em -2.24em -2.18em',
          '--heading-gap': '2.718em',
          '--text-offset': '0.343em',
        },
      },
      box: {
        // Designed rectangles [x, y, width, height] from Scene11/12/13.svg.
        rects: {
          healthy: [194, 274.957, 486, 290],
          bleached: [904, 305.91, 531, 252],
          dead: [1234, 548.867, 598, 252],
        },
        moves: [
          { from: 'healthy', to: 'bleached', at: CORAL_TIMING.bleached },
          { from: 'bleached', to: 'dead', at: CORAL_TIMING.dead },
        ],
        easing: 'easeInOutCubic',
        panels: [
          {
            key: 'healthy',
            title: 'healthy coral',
            lines: ['support marine biodiversity', 'and provide natural coastal', 'protection by reducing wave', 'energy'],
          },
          {
            key: 'bleached',
            title: 'bleached coral',
            lines: ['corals lose their symbiotic algae', 'due to environmental stress,', 'becoming white and weakened'],
          },
          {
            key: 'dead',
            title: 'dead coral',
            lines: [
              'corals die, leaving behind skeletons',
              'that gradually break down, reducing',
              "the reef's ability to protect the coast",
            ],
          },
        ],
      },
      animations: {
        intro: fadeLabel({ ...CORAL_TIMING.intro, rise: 0.03 }),
        'highlight-healthy': highlight(CORAL_TIMING.healthy, CORAL_TIMING.bleached),
        'highlight-bleached': highlight(CORAL_TIMING.bleached, CORAL_TIMING.dead),
        'highlight-dead': highlight(CORAL_TIMING.dead),
        box: fadeLabel({ ...CORAL_TIMING.box, rise: 0 }),
        'text-healthy': fadeLabel({ ...CORAL_TIMING.textHealthy, rise: 0.015 }),
        'text-bleached': fadeLabel({ ...CORAL_TIMING.textBleached, rise: 0.015 }),
        'text-dead': fadeLabel({ ...CORAL_TIMING.textDead, rise: 0.015 }),
      },
    },

    // Scenes 14–22 (maket/Scene14–22.svg), one layer (circle/CircleScene.jsx): the French
    // Polynesia circle, introduced behind a panel, its six sections highlighted in turn,
    // then the whole circle lit (Scene 22).
    {
      id: 'circle',
      label: 'French Polynesia: coastline change around the circle',
      component: CircleScene,
      circle: FRENCH_POLYNESIA_CIRCLE,
      enter: { type: 'fade', length: CIRCLE_TIMING.fade[1], incoming: [0, 1], outgoing: [0.95, 1] },
      hold: CIRCLE_TIMING.end - CIRCLE_TIMING.fade[1],
      intro: {
        heading: SCENE14_HEADING,
        lead: "The nation's coastline stretches for 8,317 km",
        lines: ['The six island groups split the circle', 'between them, in the order they lie', 'across the Pacific: west to east'],
        style: {
          // Measured from Scene14.svg (em of the 36px text): blurred rectangle margins,
          // heading → lead gap, and the block's offset below centre.
          '--shadow-inset': '-2.861em -2.229em -2.228em',
          '--heading-gap': '1.689em',
          '--text-offset': '0.317em',
        },
      },
      // The diagram's words, for screen readers (on screen they are outlines from the designs).
      text: [
        'Legend: the shoreline advanced; the shoreline retreated; faster; slower. Scale: +1, +0.5, -0.5, -1 m/year.',
        'Îles Sous-le-Vent: 663 km; 34%, 66%.',
        'Îles du Vent: 335 km; 56%, 44%.',
        'Îles Australes: 334 km; 41%, 59%.',
        'Îles Tuamotu: 6,137 km; 26%, 74%.',
        'Îles Marquises: 651 km; 62%, 38%.',
        'Îles Gambie: 200 km; 58%, 42%.',
        'French Polynesia: 8,317 km; 31% advanced, 69% retreated.',
      ],
      animations: {
        intro: fadeLabel({ ...CIRCLE_TIMING.intro, rise: 0.03 }),
        // Sideways place: 0 = centred (Scenes 14, 22), 1 = on the right (Scenes 15–21).
        shift: [
          { start: CIRCLE_TIMING.shift[0], end: CIRCLE_TIMING.shift[1], easing: 'easeInOutCubic', from: { progress: 0 }, to: { progress: 1 } },
          { start: CIRCLE_TIMING.final.shift[0], end: CIRCLE_TIMING.final.shift[1], easing: 'easeInOutCubic', from: { progress: 1 }, to: { progress: 0 } },
        ],
        // Whole circle: 0.1 (Scenes 14–15) → 0.06 (Scenes 16–21) → 1 (Scene 22), as in the designs.
        base: tone([
          [CIRCLE_SECTION_1[0], CIRCLE_SECTION_1[1], 0.1, 0.06],
          [CIRCLE_TIMING.final.fade[0], CIRCLE_TIMING.final.fade[1], 0.06, 1],
        ]),
        rings: highlight(CIRCLE_SECTION_1, CIRCLE_TIMING.final.fade),
        // The scale (the rings' m/year labels) comes and goes with the rings; it also leaves
        // with the switch to the section drawn without it, and comes back with the next one.
        scale: tone([
          [CIRCLE_SECTION_1[0], CIRCLE_SECTION_1[1], 0, 1],
          [CIRCLE_NO_SCALE[0], CIRCLE_NO_SCALE[1], 1, 0],
          [CIRCLE_AFTER_NO_SCALE[0], CIRCLE_AFTER_NO_SCALE[1], 0, 1],
          [CIRCLE_TIMING.final.fade[0], CIRCLE_TIMING.final.fade[1], 1, 0],
        ]),
        ...circleSteps(),
        // The summary label lights up with the whole circle.
        'label-all': highlight(CIRCLE_TIMING.final.fade),
        left: highlight(CIRCLE_TIMING.left, CIRCLE_LEFT_OUT),
        'legend-15': highlight(CIRCLE_TIMING.legend15.show, CIRCLE_TIMING.legend15.hide),
        'legend-16': highlight(CIRCLE_TIMING.legend16, CIRCLE_LEFT_OUT),
      },
    },

    // Scene 23: climate refugees (maket/Scene23.svg)
    {
      id: 'climate-refugees',
      label: 'Climate refugees',
      type: 'text',
      // The dark background fades in over Scene 22's circle; the text then rises in, as in
      // Scenes 2–4. Scene 24's transition starts 0.1 after this text has left.
      enter: { length: 0.8, incoming: [0, 1], outgoing: [0.5, 1] },
      hold: 2.05,
      background: { color: '#171B21' },
      shadow: true,
      lines: [
        ['Many atoll residents may become ', { bold: 'climate refugees' }],
        ['as their islands could become uninhabitable or even disappear entirely'],
      ],
      flowOnMobile: true,
      style: {
        // Measured from Scene23.svg (em of the 36px text): the blurred rectangle's margins.
        '--shadow-inset': '-1.667em -1.63em',
      },
      animations: {
        text: textEntranceExit({ enter: [0.45, 1.35], exit: [1.85, 2.75] }),
      },
    },

    // Scene 24: the Solomon Islands (maket/Scene24.svg)
    {
      id: 'solomon-islands',
      label: 'The Solomon Islands',
      type: 'text',
      // Same dark background as Scene 23, so no crossfade: shown over it. The text leaves at
      // 2.75; Scene 25's circle starts at 2.85.
      enter: { type: 'continue', length: 0.8 },
      hold: 2.05,
      background: { color: 'transparent' },
      shadow: true,
      lines: [
        ['Unlike French Polynesia which is dominated by flat coral atolls —'],
        ['the ', { bold: 'Solomon Islands' }, ' are mostly rugged, volcanic, and mountainous islands,'],
        ['with a smaller number of coral atolls and raised coral islands'],
      ],
      flowOnMobile: true,
      style: {
        // Measured from Scene24.svg (em of the 36px text): the blurred rectangle's margins.
        '--shadow-inset': '-1.69em -1.64em',
      },
      animations: {
        text: textEntranceExit({ enter: [0.45, 1.35], exit: [1.85, 2.75] }),
      },
    },

    // Scenes 25–37 (maket/Scene25–37.svg), one layer (circle/CircleScene.jsx, like Scenes
    // 14–22): the Solomon Islands circle, introduced behind a panel, its ten provinces
    // highlighted in turn, then the whole circle lit (Scene 37).
    {
      id: 'solomon-circle',
      label: 'Solomon Islands: coastline change around the circle',
      component: CircleScene,
      circle: SOLOMON_ISLANDS_CIRCLE,
      enter: { type: 'fade', length: SOLOMON_TIMING.fade[1], incoming: [0, 1], outgoing: [0.95, 1] },
      hold: SOLOMON_TIMING.end - SOLOMON_TIMING.fade[1],
      intro: {
        heading: SCENE25_HEADING,
        lead: "The nation's coastline stretches for 10,649 km",
        lines: ['The 10 provinces split the circle among them,', 'following the island chain from northwest to southeast'],
        style: {
          // Measured from Scene25.svg (em of the 36px text): blurred rectangle margins,
          // heading → lead gap, and the block's offset below centre.
          '--shadow-inset': '-2.854em -2.264em -2.214em',
          '--heading-gap': '1.977em',
          '--text-offset': '0.32em',
        },
      },
      // The diagram's words, for screen readers (on screen they are outlines from the designs).
      // The summary is Scene37.svg's as drawn (8,317 km there; Scene 25 says 10,649 km).
      text: [
        'Legend: the shoreline advanced; the shoreline retreated; faster; slower. Scale: +1, +0.5, -0.5, -1 m/year.',
        'Choiseul: 1,063 km; 59%, 41%.',
        'Western: 3,498 km; 57%, 43%.',
        'Isabel: 1,774 km; 59%, 41%.',
        'Central: 804 km; 55%, 45%.',
        'Honiara: 13 km; 76%, 24%.',
        'Guadalcanal: 511 km; 52%, 48%.',
        'Malaita: 1,361 km; 54%, 46%.',
        'Rennell and Bellona: 259 km; 88%, 12%.',
        'Makira Ulawa: 775 km; 61%, 39%.',
        'Temotu: 591 km; 62%, 38%.',
        'Solomon Islands: 8,317 km; 57% advanced, 43% retreated.',
      ],
      animations: {
        intro: fadeLabel({ ...SOLOMON_TIMING.intro, rise: 0.03 }),
        // Sideways place: 0 = centred (Scenes 25, 37), 1 = on the right (Scenes 26–36).
        shift: [
          { start: SOLOMON_TIMING.shift[0], end: SOLOMON_TIMING.shift[1], easing: 'easeInOutCubic', from: { progress: 0 }, to: { progress: 1 } },
          { start: SOLOMON_TIMING.final.shift[0], end: SOLOMON_TIMING.final.shift[1], easing: 'easeInOutCubic', from: { progress: 1 }, to: { progress: 0 } },
        ],
        // Whole circle: 0.1 (Scenes 25–26) → 0.06 (Scenes 27–36) → 1 (Scene 37).
        base: tone([
          [SOLOMON_TIMING.sections[0][0], SOLOMON_TIMING.sections[0][1], 0.1, 0.06],
          [SOLOMON_TIMING.final.fade[0], SOLOMON_TIMING.final.fade[1], 0.06, 1],
        ]),
        rings: highlight(SOLOMON_TIMING.sections[0], SOLOMON_TIMING.final.fade),
        // The scale (the rings' m/year labels) comes and goes with the rings.
        scale: highlight(SOLOMON_TIMING.sections[0], SOLOMON_TIMING.final.fade),
        // The ±0.5 badges also leave with the switch to Malaita (Scene 33) and come back with
        // the switch to the next province.
        'scale-mid': tone([
          [SOLOMON_TIMING.sections[0][0], SOLOMON_TIMING.sections[0][1], 0, 1],
          [...SOLOMON_TIMING.sections[SOLOMON_TIMING.noMidScale - 1], 1, 0],
          [...SOLOMON_TIMING.sections[SOLOMON_TIMING.noMidScale], 0, 1],
          [SOLOMON_TIMING.final.fade[0], SOLOMON_TIMING.final.fade[1], 1, 0],
        ]),
        ...circleSteps(SOLOMON_TIMING),
        // The summary label lights up with the whole circle.
        'label-all': highlight(SOLOMON_TIMING.final.fade),
        left: highlight(SOLOMON_TIMING.left, [SOLOMON_TIMING.final.fade[0], SOLOMON_TIMING.final.fade[0] + 0.4]),
      },
    },

    // Scene 38: the question (maket/Scene38.svg)
    {
      id: 'habitable-land',
      label: 'More habitable land?',
      type: 'text',
      // The dark background fades in over Scene 37's circle, as Scene 23 does over Scene 22.
      // The text leaves at 2.75; Scene 39's text starts at 2.85.
      enter: { length: 0.8, incoming: [0, 1], outgoing: [0.5, 1] },
      hold: 2.05,
      background: { color: '#171B21' },
      shadow: true,
      lines: [["Does an increase in an island’s area mean more habitable land?"]],
      flowOnMobile: true,
      style: {
        // Measured from Scene38.svg (em of the 36px text): the blurred rectangle's margins.
        '--shadow-inset': '-1.69em -1.753em -1.64em',
      },
      animations: {
        text: textEntranceExit({ enter: [0.45, 1.35], exit: [1.85, 2.75] }),
      },
    },

    // Scene 39: safer to live on? (maket/Scene39.svg)
    {
      id: 'safer-to-live-on',
      label: 'Safer to live on?',
      type: 'text',
      // Same dark background as Scene 38, so no crossfade: shown over it (as Scene 24 over 23).
      // The text leaves at 2.75; Scene 40 starts at 2.85.
      enter: { type: 'continue', length: 0.8 },
      hold: 2.05,
      background: { color: 'transparent' },
      shadow: true,
      lines: [
        ['Even if an island grows in size, this does not necessarily make it safer to live on,'],
        ['as such factors as access to clean drinking water can still pose significant challenges'],
      ],
      flowOnMobile: true,
      style: {
        // Measured from Scene39.svg (em of the 36px text): the blurred rectangle's margins.
        '--shadow-inset': '-1.69em -1.72em -1.644em',
        // The second line is 37.2em wide: room for it on one line, as designed.
        '--text-max': '38em',
      },
      animations: {
        text: textEntranceExit({ enter: [0.45, 1.35], exit: [1.85, 2.75] }),
      },
    },

    // Scenes 40–42 (maket/Scene40.svg → Scene41.svg → Scene42.svg), one layer
    // (water/WaterScene.jsx): once scrolled into, water is poured into the four empty glasses
    // by itself and rises to the levels of Scene41.svg; then the values and country labels
    // appear. Scrolling on brings Scene42.svg's text block in place of the title.
    {
      id: 'safe-water',
      label: 'Access to safe water',
      component: WaterScene,
      // Same dark background as Scene 39: the title and empty glasses fade in after its text
      // has left.
      enter: { type: 'fade', length: WATER_TIMING.fade[1], incoming: [0, 1], outgoing: [0.5, 1] },
      hold: WATER_TIMING.end - WATER_TIMING.fade[1],
      water: WATER_TIMING,
      text: [
        'Access to safe water. Population using safely managed drinking water services, %.',
        'French Polynesia: 92 (2000), 81.8 (2022).',
        'Solomon Islands: 78.7 (2000), 67.5 (2021).',
        'Over the following two decades, the share of the population with access to these services declined by 10.2 pp in French Polynesia and 11.2 pp in the Solomon Islands, relative to their respective 2000 levels.',
      ],
      // Once triggered, WaterScene plays the pouring, the glass-front swap and the labels by
      // itself (WATER_TIMING.play). The only scroll animation is Scene 41 → 42.
      animations: {
        step42: {
          start: WATER_TIMING.scene42[0],
          end: WATER_TIMING.scene42[1],
          easing: 'easeInOutSine',
          from: { progress: 0 },
          to: { progress: 1 },
        },
      },
    },

    // Scene 43: access was already lower (maket/Scene43.svg)
    {
      id: 'access-lower',
      label: 'Access was already lower in the Solomon Islands',
      type: 'text',
      // The dark background fades in over the glasses, as Scene 38 does over Scene 37's
      // circle. The text leaves at 2.75; Scene 44's text starts at 2.85.
      enter: { length: 0.8, incoming: [0, 1], outgoing: [0.5, 1] },
      hold: 2.05,
      background: { color: '#171B21' },
      shadow: true,
      lines: [
        ['At the beginning of the period, access was already considerably lower'],
        ['in the Solomon Islands than in French Polynesia'],
      ],
      flowOnMobile: true,
      style: {
        // Measured from Scene43.svg (em of the 36px text): the blurred rectangle's margins.
        '--shadow-inset': '-1.69em -1.689em -1.644em',
      },
      animations: {
        text: textEntranceExit({ enter: [0.45, 1.35], exit: [1.85, 2.75] }),
      },
    },

    // Scene 44: what shoreline change cannot tell us (maket/Scene44.svg)
    {
      id: 'cannot-tell-us',
      label: 'What shoreline change cannot tell us',
      type: 'text',
      // Same dark background as Scene 43, so no crossfade: shown over it (as Scene 24 over 23).
      enter: { type: 'continue', length: 0.8 },
      hold: 2.05,
      background: { color: 'transparent' },
      shadow: true,
      heading: SCENE44_HEADING, // the design's outlined condensed headline
      lines: [
        ['Satellite measurements show where the coast advances or retreats,'],
        ['but do not capture land elevation, flood exposure, freshwater availability'],
        ['or reef condition'],
      ],
      flowOnMobile: true,
      style: {
        // Measured from Scene44.svg (em of the 36px text): the blurred rectangle's margins,
        // the heading → text gap, and the block sitting 11.5px below centre.
        '--shadow-inset': '-2.841em -2.255em -2.2em',
        '--heading-gap': '1.794em',
        '--text-offset': '0.321em',
      },
      animations: {
        text: textEntranceExit({ enter: [0.45, 1.35], exit: [1.85, 2.75] }),
      },
    },

    // Scene 45: looking beyond the coastline (maket/Scene45.svg). The last scene.
    {
      id: 'beyond-the-coastline',
      label: 'Looking beyond the coastline',
      type: 'text',
      // Same dark background as Scene 44: shown over it.
      enter: { type: 'continue', length: 0.8 },
      hold: 1.6, // the text stays to the end of the page
      background: { color: 'transparent' },
      shadow: true,
      paragraphs: [
        [["Understanding an island's habitability requires looking beyond its coastline."]],
        [
          ['Freshwater resources, healthy ecosystems and the safety'],
          ['of local communities are equally important for sustaining life on islands'],
        ],
      ],
      footer: {
        text: 'Research and sources: ',
        href: 'https://github.com/holyrozemarie/Pacific-Dataviz-Challenge-2026',
      },
      flowOnMobile: true,
      style: {
        // Measured from Scene45.svg (em of the 36px text): the blurred rectangle's margins,
        // one line of space between the paragraphs, the block 1.8px above centre.
        '--shadow-inset': '-1.572em -1.739em -1.672em',
        '--paragraph-gap': '1.006em',
        '--text-offset': '-0.05em',
      },
      animations: {
        // Rises in like every text block before it; it does not leave (end of the story).
        text: {
          start: 0.45,
          end: 1.35,
          easing: 'easeOutQuad',
          from: { opacity: 0, y: 0.7 },
          to: { opacity: 1, y: 0 },
        },
        footer: fadeLabel({ show: [0.9, 1.4], rise: 0.02 }),
      },
    },
  ],
};
