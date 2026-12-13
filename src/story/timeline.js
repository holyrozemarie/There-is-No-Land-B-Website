/**
 * Scroll timeline maths (no React, no DOM).
 *
 * All times are in "screens": 1 = scrolling by one viewport height.
 *
 * Every scene after the first has an `enter` transition window that starts right after
 * the previous scene's `hold`:
 *
 *   scene A        |---- hold A ----|
 *   transition A→B                  |== enter B ==|
 *   scene B                                       |---- hold B ----|
 *
 * Transition types:
 *   'fade'   The incoming scene fades in and the outgoing one fades out, over overlapping
 *            parts of the window (`incoming` / `outgoing`).
 *   'slide'  Like scrolling a page: the outgoing scene moves up and out while the incoming
 *            scene's background rises from below. Their edges always touch, and nothing fades.
 *   'continue'  The incoming scene has no background of its own: its layer (just its
 *            content) appears on top of the previous scene, which stays visible underneath
 *            and keeps providing the background (e.g. one continuous image across scenes).
 */

export const EASINGS = {
  linear: (x) => x,
  easeInOutSine: (x) => -(Math.cos(Math.PI * x) - 1) / 2,
  easeInQuad: (x) => x * x,
  easeOutQuad: (x) => 1 - (1 - x) * (1 - x),
  easeInOutQuad: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
  easeInCubic: (x) => x * x * x,
  easeOutCubic: (x) => 1 - Math.pow(1 - x, 3),
  easeInOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
};

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** 0 → 1 as `u` goes from `from` to `to` (both fractions of a window). */
function ramp(u, [from, to], easing) {
  const ease = EASINGS[easing] || EASINGS.linear;
  if (to <= from) return u >= to ? 1 : 0;
  return ease(clamp01((u - from) / (to - from)));
}

/** Lay the scenes out on the scroll axis. */
export function buildTimeline(config) {
  const scenes = [];
  let t = 0;
  config.scenes.forEach((scene, i) => {
    const enterLength = i === 0 ? 0 : scene.enter.length;
    const start = t; // its enter window begins here (scene 0: at the very top)
    const visibleFrom = start + enterLength;
    const holdEnd = visibleFrom + scene.hold;
    scenes.push({ ...scene, start, enterLength, visibleFrom, holdEnd });
    t = holdEnd;
  });
  return { scenes, total: t };
}

/**
 * State of scene `i` at scroll time `t`:
 *   opacity  layer opacity (0..1)
 *   layerY   whole-layer offset in screens (negative = up), used when sliding out
 *   bgY      background offset in screens (positive = down), used when sliding in
 */
export function sceneState(timeline, i, t, defaults) {
  const s = timeline.scenes[i];
  const next = timeline.scenes[i + 1];
  let incoming = 1;
  let outgoing = 1;
  let layerY = 0;
  let bgY = 0;

  if (i > 0) {
    const e = { ...defaults.enter, ...s.enter };
    const u = (t - s.start) / s.enterLength;
    if (e.type === 'slide') {
      incoming = t >= s.start ? 1 : 0;
      bgY = 1 - ramp(u, [0, 1], e.easing);
    } else if (e.type === 'continue') {
      incoming = t >= s.start ? 1 : 0;
    } else {
      incoming = ramp(u, e.incoming, e.easing);
    }
  }

  if (next) {
    const e = { ...defaults.enter, ...next.enter };
    const u = (t - next.start) / next.enterLength;
    if (e.type === 'slide') {
      const p = ramp(u, [0, 1], e.easing);
      layerY = -p;
      outgoing = p >= 1 ? 0 : 1;
    } else if (e.type === 'continue') {
      // Stays as the next scene's background, and leaves together with it.
      outgoing = t < next.start ? 1 : sceneState(timeline, i + 1, t, defaults).opacity;
    } else {
      outgoing = 1 - ramp(u, e.outgoing, e.easing);
    }
  }

  return { opacity: incoming * outgoing, layerY, bgY };
}

/**
 * Value of an element animation at scroll time `t`.
 * An animation is one segment or an array of segments (e.g. entrance, then exit):
 *   { start, end, easing, from: { opacity, y }, to: { opacity, y } }
 * start/end: screens from the start of the scene's enter transition.
 * y: screens (1 = one viewport height; positive = down).
 * progress (optional, instead of opacity/y): a plain number written to the element's CSS
 * variable --progress, for effects whose geometry lives in CSS (e.g. the ocean descent).
 * Before the first segment the element holds its first `from`; between segments it holds
 * the previous `to`; after the last it holds the last `to`.
 */
export function elementState(sceneTimeline, anim, t, reduceMotion) {
  const segments = Array.isArray(anim) ? anim : [anim];
  const local = t - sceneTimeline.start;

  let seg = segments[0];
  let p = 0;
  for (const s of segments) {
    if (local < s.start) break;
    seg = s;
    p = ramp(local, [s.start, s.end], s.easing);
  }

  const from = seg.from || {};
  const to = seg.to || {};
  const mix = (a, b, fallback) => {
    const x = a ?? fallback;
    const y = b ?? fallback;
    return x + (y - x) * p;
  };
  if (from.progress != null || to.progress != null) {
    return { progress: mix(from.progress, to.progress, 0) };
  }
  return {
    opacity: mix(from.opacity, to.opacity, 1),
    y: reduceMotion ? 0 : mix(from.y, to.y, 0),
  };
}
