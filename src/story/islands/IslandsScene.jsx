import { useLayoutEffect, useRef } from 'react';
import OutlinedText from '../../hero/OutlinedText.jsx';
import { EASINGS } from '../timeline.js';
import { ISLANDS, GROUP_BOX } from './islandsData.js';
import '../TextScene.css';
import './IslandsScene.css';

/**
 * Scenes 5–9 (maket/Scene5–9.svg) on one layer: the same 121 island elements throughout.
 *
 *   fall      Scene 5: each island enters from above the screen at its own moment and
 *             falls, decelerating into its scattered place (Scene5.svg) while drifting
 *             sideways into place; the French Polynesia panel follows.
 *   gather    Scene 5 → 6: each island travels from its scattered place to its slot in the
 *             group (same shape; pairs in islandsData.js), at slightly different moments.
 *   group     Scenes 6–9, stationary. Highlighting = opacity of the atoll / solid groups and
 *             the labels (data-anim, timed in storyConfig.js like every other scene).
 *
 * All positions are a pure function of scroll time, so scrolling up reverses everything.
 * Random-looking variation comes from a fixed seed per island: identical on every visit.
 */

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a, b, p) => a + (b - a) * p;

/** Deterministic per-island numbers in [0, 1) (mulberry32). */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Seeds of the three textured ("dissolving") islands' noise in Scene5.svg.
const DISSOLVE_SEEDS = [8149, 615, 615];

export default function IslandsScene({ scene, register }) {
  const rootRef = useRef(null);
  const { islands: motion, labels = {}, panel } = scene;

  useLayoutEffect(() => {
    const root = rootRef.current;
    // Indexed by island (the DOM groups them by type, so DOM order differs).
    const nodes = ISLANDS.map((_, i) => root.querySelector(`[data-island="${i}"]`));
    const plainNodes = nodes.map((n) => n.querySelector('[data-plain]'));
    const textureNodes = nodes.map((n) => n.querySelector('[data-texture]'));
    const islandsGroup = root.querySelector('.islands__all');

    // Fixed per-island variation: fall timing, start position, spin; gather timing.
    const vary = ISLANDS.map((_, i) => {
      const r = seeded(1000 + i * 7919);
      return { fallStart: r(), fallEnd: r(), startX: r(), startY: r(), spin: r(), gather: r() };
    });

    let layout = null;
    let lastT = null;
    let lastReduce = false;
    const lastTransform = [];
    const lastFade = [];

    const measure = () => {
      const W = root.clientWidth || window.innerWidth;
      const H = root.clientHeight || window.innerHeight;
      const portrait = W < 1024 && H > W;
      let g;
      let ox;
      let oy;
      if (portrait) {
        // Group alone at the top; the labels go below it (see IslandsScene.css).
        const [bx, by, bw, bh] = GROUP_BOX;
        g = Math.min((0.9 * W) / bw, (0.52 * H) / bh);
        ox = W / 2 - (bx + bw / 2) * g;
        oy = 0.08 * H - by * g;
        root.style.setProperty('--label-left', `${(W - bw * g) / 2}px`);
        root.style.setProperty('--label-top', `${0.08 * H + bh * g + Math.max(20, 0.03 * H)}px`);
      } else {
        // The 1920 x 1180 composition, scaled to fit and centred (exact at 1920 x 1180).
        g = Math.min(W / 1920, H / 1180);
        ox = (W - 1920 * g) / 2;
        oy = (H - 1180 * g) / 2;
      }
      root.style.setProperty('--g', String(g));
      root.style.setProperty('--ox', String(ox));
      root.style.setProperty('--oy', String(oy));
      root.classList.toggle('islands--portrait', portrait);
      layout = { W, H, g, ox, oy };
      lastTransform.length = 0;
    };

    const update = (t, { reduceMotion = false } = {}) => {
      lastT = t;
      lastReduce = reduceMotion;
      if (!layout) measure();
      const { W, H, g, ox, oy } = layout;
      const { fall, gather } = motion;
      const ease = EASINGS[fall.easing] || EASINGS.easeOutQuad;
      const gatherEase = EASINGS[gather.easing] || EASINGS.easeInOutCubic;

      // Reduced motion: no falling; the scattered islands fade in where they belong.
      islandsGroup.style.opacity = reduceMotion
        ? String(clamp01((t - fall.start[0]) / (fall.end[0] - fall.start[0])))
        : '';

      ISLANDS.forEach((isl, i) => {
        const v = vary[i];
        // Scene 5: scattered position (fractions of the screen, so it fills any screen).
        const sx5 = (isl.cs[0] / 1920) * W;
        const sy5 = (isl.cs[1] / 1180) * H;
        let x = sx5;
        let y = sy5;
        let rot = 0;
        let settled = 1; // 0 while falling → 1 once in its Scene 5 place

        if (!reduceMotion) {
          const a = lerp(fall.start[0], fall.start[1], v.fallStart);
          const b = lerp(fall.end[0], fall.end[1], v.fallEnd);
          const u = clamp01((t - a) / (b - a));
          if (u < 1) {
            const sx = Math.min(Math.max(sx5 + (v.startX - 0.5) * fall.spreadX * W, 0.04 * W), 0.96 * W);
            const sy = -40 * g - v.startY * fall.spreadY * H; // above the top edge
            y = lerp(sy, sy5, ease(u)); // falls, then slows down into its place
            x = lerp(sx, sx5, EASINGS.easeInOutSine(clamp01((u - fall.driftFrom) / (1 - fall.driftFrom))));
            rot = (v.spin - 0.5) * 2 * fall.spin * (1 - EASINGS.easeOutCubic(u));
          }
          settled = EASINGS.easeInOutSine(clamp01((u - 0.6) / 0.4));
        }

        // Scene 5 → 6: from its scattered place to its slot in the group.
        const g0 = lerp(gather.start[0], gather.start[1], v.gather);
        const p = gatherEase(clamp01((t - g0) / gather.duration));
        if (p > 0) {
          x = lerp(x, ox + isl.c[0] * g, p);
          y = lerp(y, oy + isl.c[1] * g, p);
        }

        const tf = `translate(${x.toFixed(2)} ${y.toFixed(2)})${rot ? ` rotate(${rot.toFixed(2)})` : ''} scale(${g.toFixed(5)})`;
        if (tf !== lastTransform[i]) {
          lastTransform[i] = tf;
          nodes[i].setAttribute('transform', tf);
        }
        // The three textured islands of Scene5.svg: textured while scattered, plain in the group.
        const tex = settled * (1 - p);
        if (isl.dissolve && tex !== lastFade[i]) {
          lastFade[i] = tex;
          plainNodes[i].style.opacity = String(1 - tex);
          textureNodes[i].style.opacity = String(0.6 * tex); // as in Scene5.svg
        }
      });
    };

    measure();
    register?.(update);
    const ro = new ResizeObserver(() => {
      measure();
      if (lastT !== null) update(lastT, { reduceMotion: lastReduce });
    });
    ro.observe(root);
    return () => ro.disconnect();
    // The scene config is static.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  let dissolveIndex = 0;
  const renderIsland = (isl, i) => {
    if (!isl.dissolve) {
      return (
        <g key={i} data-island={i} className={`island island--${isl.t}`}>
          <path d={isl.d} />
        </g>
      );
    }
    const f = dissolveIndex++;
    return (
      <g key={i} data-island={i} className={`island island--${isl.t}`}>
        <path d={isl.d} data-plain />
        <path d={isl.d} data-texture filter={`url(#island-dissolve-${f})`} style={{ opacity: 0 }} />
      </g>
    );
  };

  const renderLines = (lines) =>
    lines.map((line, i) => (
      <span className="islands-label__line" key={i}>
        {line}
        {i < lines.length - 1 && ' '}
      </span>
    ));

  const renderLabel = (key, label) =>
    label && (
      <div className={`islands-label islands-label--${label.anchor || 'top'}`} key={key} style={{ '--label-y': label.y }}>
        <div className="islands-label__inner" data-anim={`label-${key}`}>
          {label.kicker && <p className="islands-label__kicker">{label.kicker}</p>}
          <h3 className="islands-label__title">{label.title}</h3>
          <p className="islands-label__text">{renderLines(label.lines)}</p>
        </div>
      </div>
    );

  return (
    <section className="scene islands" ref={rootRef} aria-label={scene.label}>
      <div className="islands__bg" />

      <svg className="islands__svg" aria-hidden="true" focusable="false">
        <defs>
          {DISSOLVE_SEEDS.map((seed, f) => (
            <filter key={f} id={`island-dissolve-${f}`} x="-50%" y="-50%" width="200%" height="200%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.25 0.25" numOctaves="3" seed={seed} />
              <feDisplacementMap in="SourceGraphic" scale="18" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          ))}
        </defs>
        <g className="islands__all">
          {/* Same paint order as the designs: solid islands, then atolls. */}
          <g className="islands__solids" data-anim="solids">
            {ISLANDS.map((isl, i) => (isl.t === 's' ? renderIsland(isl, i) : null))}
          </g>
          <g className="islands__atolls" data-anim="atolls">
            {ISLANDS.map((isl, i) => (isl.t === 'a' ? renderIsland(isl, i) : null))}
          </g>
        </g>
      </svg>

      {Object.entries(labels).map(([key, label]) => renderLabel(key, label))}

      {/* Scene 5 panel: same building blocks as Scene 4 (shadow, outlined heading, text). */}
      {panel && (
        <div className="scene__content islands__panel" style={panel.style}>
          <div className="scene__text-wrap" data-anim="panel">
            <div className="scene__shadow" aria-hidden="true" />
            <h2 className="scene__heading">
              <span className="visually-hidden">{panel.heading.label}</span>
              <OutlinedText graphic={panel.heading} className="scene__heading-art" />
            </h2>
            <p className="scene__text scene__text--flow">
              {panel.lines.map((line, i) => (
                <span className="scene__line" key={i}>
                  {line.map((seg, j) => (typeof seg === 'string' ? seg : <strong key={j}>{seg.bold}</strong>))}
                </span>
              ))}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
