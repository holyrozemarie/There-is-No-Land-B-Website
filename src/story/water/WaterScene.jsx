import { useLayoutEffect, useRef } from 'react';
import title from '../../assets/water/title.svg';
import years from '../../assets/water/years.svg';
import note from '../../assets/water/note.svg';
import glassBack from '../../assets/water/glass-back.svg';
import frontEmpty from '../../assets/water/glass-front-empty.svg';
import frontFull from '../../assets/water/glass-front-full.svg';
import values from '../../assets/water/values.svg';
import labelFp41 from '../../assets/water/label-fp-41.svg';
import labelSi41 from '../../assets/water/label-si-41.svg';
import labelFp42 from '../../assets/water/label-fp-42.svg';
import labelSi42 from '../../assets/water/label-si-42.svg';
import water1 from '../../assets/water/water-1.svg';
import water2 from '../../assets/water/water-2.svg';
import water3 from '../../assets/water/water-3.svg';
import water4 from '../../assets/water/water-4.svg';
import './WaterScene.css';

/**
 * Scenes 40–42 (maket/Scene40.svg → Scene41.svg, 1920 x 1180 designs): water is poured into
 * the four glasses. Scrolling into the scene (past scene.water.trigger) starts the sequence,
 * which then plays by itself on the clock (scene.water.play, seconds): pouring, filling,
 * settling, then the labels. Every frame is a pure function of the time since the trigger,
 * so it always plays the same. Scrolling back above the trigger (or away from the scene)
 * resets it to the empty glasses; coming back plays it again. With reduced motion, it jumps
 * straight to the final frame.
 *
 * Scene 41 → 42 is an ordinary scroll step (scene.animations.step42 → --progress on the
 * plate, read by WaterScene.css): the title and subtitle fade out while Scene42.svg's text
 * block fades in, and the country labels grow to their Scene 42 size (Scene42's own outlines
 * fade in over them, aligned at every moment). The glasses and values do not change.
 *
 * Layers, back to front, all cut from the designs (assets/water) and sharing their frame:
 *   title, years  title + subtitle (leave in Scene 42), year labels (never move)
 *   note          Scene42's text block (shadow, text, the blue "declined")
 *   glass-back    the inside of the four glasses
 *   water-N       Scene41's own water of glass N (body + surface), inside a box clipped to the
 *                 inside of the glass; it rises from below, so at the end it sits exactly as in
 *                 Scene41.svg
 *   fx            drawn here: the streams, the bubbles under them, the surface ripples
 *   glass-front   bottoms, highlights and outlines (Scene40's, swapped for Scene41's when the
 *                 water reaches the bottom: the full glass has a tinted bottom)
 *   values, labels   Scene41's numbers and country names; they come in when the water is
 *                 full (labels: Scene 41's and Scene 42's outlines of each name)
 *
 * The glasses, text and background never move. All glasses fill at the same rate (the same
 * flow), so the lower final levels are reached first, and their streams stop first.
 */

const DESIGN = { w: 1920, h: 1180 };
const BOTTOM = 921.9; //  inside bottom of every glass (the water's lowest line)
const INSIDE_TOP = 551.9; // inside top of every glass
// Glass left edges and the top of Scene41's water surface (its surface band), in design px.
// Levels: 92, 81.8 (French Polynesia 2000, 2022); 78.7, 67.5 (Solomon Islands 2000, 2021).
const GLASSES = [
  { x: 320, top: 579.35, src: water1 },
  { x: 530, top: 619.01, src: water2 },
  { x: 1210, top: 631.15, src: water3 },
  { x: 1420, top: 674.72, src: water4 },
];
const INNER = { dx: 4, w: 172 }; // the water's inside width (Scene41's water mask)
const WATER_BOX = { y: 540, w: 180, h: 400 }; // the water-N.svg frame (relative to its glass)
const FULL = Math.max(...GLASSES.map((g) => BOTTOM - g.top)); // the fullest glass's water height

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeIn = (p) => p * p;
const easeOut = (p) => 1 - (1 - p) * (1 - p);
const pct = (v, of) => `${(v / of) * 100}%`;

// Deterministic "random" numbers, so every moment of the sequence always looks the same.
const rand = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
};
const BUBBLES = 46;
const bubbleSeeds = GLASSES.map((_, i) => {
  const r = rand(4021 + i * 977);
  return Array.from({ length: BUBBLES }, () => ({
    u: r(), //          where in its cycle this bubble starts
    side: r() * 2 - 1, // left / right of the stream
    rad: 0.7 + r() * 1.6,
    speed: 0.7 + r() * 0.9,
    wob: r() * Math.PI * 2,
  }));
});

/** Water state of one glass at time t (seconds since the trigger). */
const glassState = (w, g, t) => {
  const height = BOTTOM - g.top;
  const riseStart = w.pour + w.fall;
  const riseEnd = riseStart + w.rise * (height / FULL); // same flow for every glass
  const level = height * clamp01((t - riseStart) / (riseEnd - riseStart)); // water height, px
  // Stream: its head falls from the top of the screen to the glass bottom, then it pours
  // until the glass is full; then its tail falls in after it.
  const head = clamp01((t - w.pour) / w.fall);
  const tail = clamp01((t - riseEnd) / w.tail);
  // Agitation of the surface (ripples, bubbles): full while pouring, settling afterwards.
  const pouring = t > riseStart && t < riseEnd + w.tail;
  const calm = clamp01((t - riseEnd - w.tail * 0.5) / w.settle);
  const agitation = t <= riseStart ? 0 : pouring ? 1 : 1 - easeOut(calm);
  return { height, level, head, tail, agitation, started: t >= w.pour, riseStart };
};

/** A wavy ribbon (the falling stream) between y0 and y1 around x = cx. */
const streamPath = (cx, y0, y1, phase, width) => {
  if (y1 - y0 < 1) return '';
  const steps = Math.max(2, Math.ceil((y1 - y0) / 14));
  const left = [];
  const right = [];
  for (let k = 0; k <= steps; k++) {
    const y = y0 + ((y1 - y0) * k) / steps;
    const x = cx + 1.5 * Math.sin(y / 41 + phase) + 0.7 * Math.sin(y / 13 - phase * 1.7);
    const hw = (width + 0.9 * Math.sin(y / 23 + phase * 2.1)) / 2;
    left.push(`${(x - hw).toFixed(2)} ${y.toFixed(2)}`);
    right.push(`${(x + hw).toFixed(2)} ${y.toFixed(2)}`);
  }
  return `M${left.join('L')}L${right.reverse().join('L')}Z`;
};

/** A thin wavy line along the stream (its highlight). */
const streamLine = (cx, y0, y1, phase, offset) => {
  if (y1 - y0 < 1) return '';
  const steps = Math.max(2, Math.ceil((y1 - y0) / 14));
  const pts = [];
  for (let k = 0; k <= steps; k++) {
    const y = y0 + ((y1 - y0) * k) / steps;
    const x = cx + offset + 1.5 * Math.sin(y / 41 + phase) + 0.7 * Math.sin(y / 13 - phase * 1.7) + 0.5 * Math.sin(y / 9 + phase * 3);
    pts.push(`${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `M${pts.join('L')}`;
};

/** The surface line with ripples: amplitude grows near the point where the stream lands. */
const ripplePath = (x0, x1, y, cx, amp, phase) => {
  const pts = [];
  for (let x = x0; x <= x1 + 0.01; x += 4) {
    const near = Math.exp(-((x - cx) ** 2) / 900);
    const dy = amp * (0.45 * Math.sin(x / 9 - phase * 1.3) + 0.35 * Math.sin(x / 4.3 + phase * 2.2)) * (0.5 + 1.5 * near);
    pts.push(`${x.toFixed(1)} ${(y + dy).toFixed(2)}`);
  }
  return `M${pts.join('L')}`;
};

export default function WaterScene({ scene, register }) {
  const rootRef = useRef(null);
  const timing = scene.water;
  const w = timing.play;
  // When the sequence is over: the last glass has settled and the labels are in.
  const DONE = Math.max(w.labels[1], w.pour + w.fall + w.rise + w.tail * 0.5 + w.settle);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const waters = [...root.querySelectorAll('.water__water')];
    const fades = {
      frontEmpty: root.querySelector('[data-water="front-empty"]'),
      frontFull: root.querySelector('[data-water="front-full"]'),
      values: root.querySelector('[data-water="values"]'),
      labels: root.querySelector('[data-water="labels"]'),
    };
    const fx = GLASSES.map((_, i) => ({
      stream: root.querySelector(`[data-fx="stream-${i}"]`),
      glow: root.querySelector(`[data-fx="glow-${i}"]`),
      shine: root.querySelector(`[data-fx="shine-${i}"]`),
      ripple: root.querySelector(`[data-fx="ripple-${i}"]`),
      foam: root.querySelector(`[data-fx="foam-${i}"]`),
      bubbles: [...root.querySelectorAll(`[data-fx="bubbles-${i}"] circle`)],
    }));
    let screenTop = -200; // the top of the screen in design px (the streams start above it)
    let lastT = -1; //       the frame on screen (seconds since the trigger; < 0: not started)
    let lastKey = '';
    let startedAt = null; // performance.now() of the trigger, or null when reset
    let raf = 0;

    const measure = () => {
      const W = root.clientWidth || window.innerWidth;
      const H = root.clientHeight || window.innerHeight;
      const portrait = H > W;
      // Desktop: the whole 1920 x 1180 design, fitted and centred. Portrait: fitted to the
      // glasses and text (x 290–1630), so they stay readable on phones.
      const box = portrait ? { x: 290, w: 1340 } : { x: 0, w: DESIGN.w };
      const g = Math.min(W / box.w, H / DESIGN.h);
      const ox = (W - box.w * g) / 2 - box.x * g;
      const oy = (H - DESIGN.h * g) / 2;
      root.style.setProperty('--plate-x', `${ox.toFixed(2)}px`);
      root.style.setProperty('--plate-y', `${oy.toFixed(2)}px`);
      root.style.setProperty('--plate-w', `${(DESIGN.w * g).toFixed(2)}px`);
      root.style.setProperty('--plate-h', `${(DESIGN.h * g).toFixed(2)}px`);
      screenTop = -oy / g - 40;
    };

    const setOpacity = (el, o) => {
      const v = clamp01(o).toFixed(3);
      if (el.style.opacity !== v) el.style.opacity = v;
    };

    /** Draws the frame at t seconds since the trigger (t < 0: the empty glasses). */
    const draw = (t) => {
      lastT = t;
      const key = `${t.toFixed(4)}|${screenTop.toFixed(1)}`;
      if (key === lastKey) return;
      lastKey = key;
      const phase = t * w.flowSpeed;

      // Scene40's glass fronts → Scene41's as the water lands; the labels after it settles.
      const front = (t - w.front[0]) / (w.front[1] - w.front[0]);
      setOpacity(fades.frontEmpty, 1 - front);
      setOpacity(fades.frontFull, front);
      const label = easeOut(clamp01((t - w.labels[0]) / (w.labels[1] - w.labels[0])));
      setOpacity(fades.values, label);
      setOpacity(fades.labels, label);

      GLASSES.forEach((g, i) => {
        const s = glassState(w, g, t);
        const surface = BOTTOM - s.level;
        // Water: Scene41's water, lowered by what is still missing (0 when full).
        const dy = s.height - s.level;
        waters[i].style.transform = dy > 0.01 ? `translate3d(0, ${((dy / WATER_BOX.h) * 100).toFixed(4)}%, 0)` : 'none';
        waters[i].style.visibility = s.level > 0.05 ? 'visible' : 'hidden';

        // Stream: from its top (screen top, then falling after the glass is full) to the
        // water (or, while its head falls, to the head).
        const cx = g.x + 90;
        const f = fx[i];
        const bottomY = s.level > 0 ? surface + 2 : screenTop + (BOTTOM - screenTop) * easeIn(s.head);
        const topY = screenTop + (surface - screenTop) * easeIn(s.tail);
        const showStream = s.started && s.tail < 1 && bottomY - topY > 1;
        const d = showStream ? streamPath(cx, topY, bottomY, phase, 9) : '';
        f.stream.setAttribute('d', d);
        f.glow.setAttribute('d', showStream ? streamPath(cx, topY, bottomY, phase, 15) : '');
        f.shine.setAttribute('d', showStream ? streamLine(cx, topY, bottomY, phase, -1.8) : '');

        // Surface ripples and foam where the stream lands (fade to nothing as it settles, so
        // the final frame is Scene41's own calm surface).
        const amp = s.agitation * (s.level > 3 ? 1 : 0);
        f.ripple.setAttribute('d', amp > 0.01 ? ripplePath(g.x + INNER.dx, g.x + INNER.dx + INNER.w, surface + 1.2, cx, 2.6 * amp, phase) : '');
        f.ripple.style.opacity = amp.toFixed(3);
        const landing = showStream && s.level > 0 ? 1 : 0;
        f.foam.setAttribute('cy', (surface + 2.5).toFixed(2));
        f.foam.style.opacity = (landing * 0.85).toFixed(3);

        // Bubbles: a plume under the landing point while pouring; afterwards they rise and go.
        const depth = Math.min(150, s.level * 0.8);
        const pour = s.tail < 1 ? 1 : 0;
        f.bubbles.forEach((b, j) => {
          const seed = bubbleSeeds[i][j];
          const cyc = (seed.u + phase * 0.05 * seed.speed) % 1; // 0 = at the surface, 1 = deepest
          let y;
          let o;
          if (pour) {
            y = surface + 4 + depth * cyc ** 0.85;
            o = Math.sin(Math.PI * cyc) * 0.85;
          } else {
            // rising back up while the water settles
            const rise = 1 - s.agitation;
            y = surface + 4 + depth * cyc ** 0.85 * (1 - rise);
            o = Math.sin(Math.PI * cyc) * 0.85 * s.agitation;
          }
          const spread = 3 + 20 * cyc;
          const x = cx + seed.side * spread + 1.5 * Math.sin(phase * 0.6 + seed.wob + cyc * 6);
          const visible = s.level > 6 && o > 0.02;
          b.setAttribute('cx', x.toFixed(2));
          b.setAttribute('cy', Math.min(y, BOTTOM - seed.rad).toFixed(2));
          b.style.opacity = visible ? o.toFixed(3) : '0';
        });
      });
    };

    // The clock: one frame per display frame until the sequence is over.
    const tick = () => {
      raf = 0;
      if (startedAt === null) return;
      const t = (performance.now() - startedAt) / 1000;
      draw(Math.min(t, DONE));
      if (t < DONE) raf = requestAnimationFrame(tick);
    };
    const start = (reduceMotion) => {
      if (reduceMotion) {
        startedAt = performance.now() - DONE * 1000; // straight to the final frame
        draw(DONE);
        return;
      }
      startedAt = performance.now();
      draw(0);
      raf = requestAnimationFrame(tick);
    };
    const reset = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      startedAt = null;
      draw(-1);
    };

    // The story hands this the scroll time (screens from the scene's start) while the scene
    // is visible: it only starts or resets the sequence, which never follows the scroll.
    const onScroll = (st, { reduceMotion } = {}) => {
      if (st < timing.trigger) {
        if (startedAt !== null) reset();
      } else if (startedAt === null) {
        start(reduceMotion);
      }
    };

    measure();
    draw(-1);
    register?.(onScroll);

    // Leaving the scene in one jump (e.g. back to the top) skips the calls above, so also
    // reset whenever the story hides this scene's layer.
    const layerEl = root.closest('.story__layer');
    const mo = layerEl
      ? new MutationObserver(() => {
          if (startedAt !== null && layerEl.style.visibility === 'hidden') reset();
        })
      : null;
    mo?.observe(layerEl, { attributes: true, attributeFilter: ['style'] });

    const ro = new ResizeObserver(() => {
      measure();
      lastKey = '';
      draw(lastT);
    });
    ro.observe(root);
    return () => {
      ro.disconnect();
      mo?.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
    // The scene config is static.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const layer = (src, part) => (
    <img className="water__layer" src={src} alt="" decoding="async" data-water={part} />
  );

  return (
    <section className="scene water" ref={rootRef} aria-label={scene.label}>
      <div className="water__plate" aria-hidden="true" data-anim="step42">
        {layer(title, 'title')}
        {layer(years)}
        {layer(glassBack)}
        {GLASSES.map((g) => (
          <div
            key={g.x}
            className="water__inside"
            style={{
              left: pct(g.x + INNER.dx, DESIGN.w),
              top: pct(INSIDE_TOP, DESIGN.h),
              width: pct(INNER.w, DESIGN.w),
              height: pct(BOTTOM - INSIDE_TOP, DESIGN.h),
            }}
          >
            <img
              className="water__water"
              src={g.src}
              alt=""
              decoding="async"
              style={{
                left: pct(-INNER.dx, INNER.w),
                top: pct(WATER_BOX.y - INSIDE_TOP, BOTTOM - INSIDE_TOP),
                width: pct(WATER_BOX.w, INNER.w),
                height: pct(WATER_BOX.h, BOTTOM - INSIDE_TOP),
              }}
            />
          </div>
        ))}

        <svg className="water__fx" viewBox={`0 0 ${DESIGN.w} ${DESIGN.h}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id="water-stream" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#d4f6ff" stopOpacity="0.75" />
              <stop offset="0.28" stopColor="#5cc7e3" stopOpacity="0.45" />
              <stop offset="0.6" stopColor="#2aa3c8" stopOpacity="0.38" />
              <stop offset="1" stopColor="#c6f1fb" stopOpacity="0.7" />
            </linearGradient>
            {GLASSES.map((g, i) => (
              <clipPath id={`water-inside-${i}`} key={g.x}>
                <rect x={g.x + INNER.dx} y={INSIDE_TOP} width={INNER.w} height={BOTTOM - INSIDE_TOP} />
              </clipPath>
            ))}
          </defs>
          {GLASSES.map((g, i) => (
            <g key={g.x}>
              <path data-fx={`glow-${i}`} fill="#7fd8ee" fillOpacity="0.12" />
              <path data-fx={`stream-${i}`} fill="url(#water-stream)" stroke="#e6fbff" strokeOpacity="0.55" strokeWidth="0.7" />
              <path data-fx={`shine-${i}`} stroke="#ffffff" strokeOpacity="0.75" strokeWidth="1" fill="none" />
              <g clipPath={`url(#water-inside-${i})`}>
                <g data-fx={`bubbles-${i}`} fill="#e9fbff" fillOpacity="0.35" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="0.6">
                  {bubbleSeeds[i].map((b, j) => (
                    <circle key={j} r={b.rad} cx={g.x + 90} cy={BOTTOM} style={{ opacity: 0 }} />
                  ))}
                </g>
                <path data-fx={`ripple-${i}`} stroke="#effdff" strokeOpacity="0.8" strokeWidth="1.1" fill="none" style={{ opacity: 0 }} />
                <ellipse data-fx={`foam-${i}`} cx={g.x + 90} cy={BOTTOM} rx="13" ry="2.6" fill="#f3fdff" fillOpacity="0.55" style={{ opacity: 0 }} />
              </g>
            </g>
          ))}
        </svg>

        {layer(frontEmpty, 'front-empty')}
        {layer(frontFull, 'front-full')}
        {layer(values, 'values')}
        <div className="water__labels" data-water="labels">
          <img className="water__layer water__label water__label--fp water__label--41" src={labelFp41} alt="" decoding="async" />
          <img className="water__layer water__label water__label--si water__label--41" src={labelSi41} alt="" decoding="async" />
          <img className="water__layer water__label water__label--fp water__label--42" src={labelFp42} alt="" decoding="async" />
          <img className="water__layer water__label water__label--si water__label--42" src={labelSi42} alt="" decoding="async" />
        </div>
        {layer(note, 'note')}
      </div>

      {/* The words of the chart, for screen readers (on screen they are outlines). */}
      <div className="visually-hidden">
        {scene.text.map((t, i) => (
          <p key={i}>{t}</p>
        ))}
      </div>
    </section>
  );
}
