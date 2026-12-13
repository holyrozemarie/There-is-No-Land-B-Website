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
      // Last scene: the text leaves at 2.75 and the photograph stays until the end (2.85).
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
        // 4.55; reading t 4.55 → 5.05; exits t 5.05 → 5.95; the story ends at t 6.05.
        text: textEntranceExit({ enter: [0.45, 1.35], exit: [1.85, 2.75] }),
      },
    },
  ],
};
