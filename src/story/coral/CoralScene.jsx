import { useLayoutEffect, useRef } from 'react';
import OutlinedText from '../../hero/OutlinedText.jsx';
import { EASINGS } from '../timeline.js';
import base from '../../assets/coral-base.webp';
import healthy from '../../assets/coral-healthy.webp';
import bleached from '../../assets/coral-bleached.webp';
import dead from '../../assets/coral-dead.webp';
import baseMobile from '../../assets/coral-base-mobile.webp';
import healthyMobile from '../../assets/coral-healthy-mobile.webp';
import bleachedMobile from '../../assets/coral-bleached-mobile.webp';
import deadMobile from '../../assets/coral-dead-mobile.webp';
import '../TextScene.css';
import './CoralScene.css';

/**
 * Scenes 10–13 (maket/Scene10–13.svg): one underwater photograph that never moves.
 *
 *   plate     The shared background: one image, placed exactly as in the designs (covers the
 *             screen, centred). It is never moved, scaled or swapped.
 *   overlays  Each coral highlight (healthy / bleached / dead) is a cut-out of only that
 *             coral and its glow, on the same pixel grid as the plate and inside the same
 *             box, so it lines up exactly. Only their opacity changes (data-anim in
 *             storyConfig.js), so one highlight fades back to normal as the next one appears.
 *   panels    Scene 10's centred panel, then one box for Scenes 11–13 that glides from one
 *             designed position/size to the next while its text crossfades.
 *
 * Everything is a pure function of scroll time, so scrolling up reverses it.
 *
 * Phones (under 768px wide) get the portrait photographs of maket/Scene10–13_mobile.png
 * instead, built the same way: Scene10_mobile's unlit photo as the plate, and a cut-out of
 * each lit coral from Scene11/12/13_mobile. Each image is a <picture>, so a browser loads
 * only the set it shows; CoralScene.css switches the plate's shape and the cut-outs' places.
 */

// The highlight cut-outs: [x, y, width, height] in px of the 1672 x 941 photograph, and of
// the 941 x 1671 phone photograph.
const PHOTO = { w: 1672, h: 941 };
const PHOTO_MOBILE = { w: 941, h: 1671 };
const PHONE_MEDIA = '(max-width: 767.98px)'; // same as CoralScene.css
const OVERLAYS = [
  { key: 'healthy', src: healthy, rect: [0, 346, 644, 595], mobile: healthyMobile, mobileRect: [0, 873, 486, 574] },
  { key: 'bleached', src: bleached, rect: [654, 449, 434, 296], mobile: bleachedMobile, mobileRect: [372, 768, 395, 353] },
  { key: 'dead', src: dead, rect: [999, 520, 673, 421], mobile: deadMobile, mobileRect: [566, 1045, 375, 626] },
];

/** CSS variables placing a cut-out in % of its photograph (desktop and phone). */
const placeVars = ([x, y, w, h], [mx, my, mw, mh]) => ({
  '--x': pct(x, PHOTO.w),
  '--y': pct(y, PHOTO.h),
  '--w': pct(w, PHOTO.w),
  '--h': pct(h, PHOTO.h),
  '--mx': pct(mx, PHOTO_MOBILE.w),
  '--my': pct(my, PHOTO_MOBILE.h),
  '--mw': pct(mw, PHOTO_MOBILE.w),
  '--mh': pct(mh, PHOTO_MOBILE.h),
});

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a, b, p) => a + (b - a) * p;
const pct = (v, of) => `${(v / of) * 100}%`;

export default function CoralScene({ scene, register }) {
  const rootRef = useRef(null);
  const { intro, box } = scene;

  useLayoutEffect(() => {
    const root = rootRef.current;
    const boxEl = root.querySelector('.coral-box');
    const ease = EASINGS[box.easing] || EASINGS.easeInOutCubic;
    let lastT = null;
    let last = '';

    const measure = () => {
      const W = root.clientWidth || window.innerWidth;
      const H = root.clientHeight || window.innerHeight;
      // The 1920 x 1180 composition fitted to the screen (exact at 1920 x 1180): panels.
      const g = Math.min(W / 1920, H / 1180);
      root.style.setProperty('--g', String(g));
      root.style.setProperty('--ox', String((W - 1920 * g) / 2));
      root.style.setProperty('--oy', String((H - 1180 * g) / 2));
      root.classList.toggle('coral--portrait', H > W);
    };

    // The box's designed rectangle at time t: it stays at the first panel's place, then
    // glides from one panel's place (and size) to the next during each move.
    const update = (t) => {
      lastT = t;
      let r = box.rects[box.moves[0].from];
      for (const m of box.moves) {
        const p = ease(clamp01((t - m.at[0]) / (m.at[1] - m.at[0])));
        if (p > 0) r = box.rects[m.from].map((v, i) => lerp(v, box.rects[m.to][i], p));
      }
      const key = r.map((v) => v.toFixed(2)).join(' ');
      if (key === last) return;
      last = key;
      ['--bx', '--by', '--bw', '--bh'].forEach((name, i) => boxEl.style.setProperty(name, r[i].toFixed(2)));
    };

    measure();
    update(0); // the box has its first place before the scene is ever shown
    lastT = null;
    register?.(update);
    const ro = new ResizeObserver(() => {
      measure();
      if (lastT !== null) update(lastT);
    });
    ro.observe(root);
    return () => ro.disconnect();
    // The scene config is static.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="scene coral" ref={rootRef} aria-label={scene.label}>
      {/* One plate, the photograph's own box: the base and every highlight share it. */}
      <div className="coral__plate" aria-hidden="true">
        <picture>
          <source media={PHONE_MEDIA} srcSet={baseMobile} />
          <img className="coral__photo" src={base} alt="" decoding="async" />
        </picture>
        {OVERLAYS.map(({ key, src, rect, mobile, mobileRect }) => (
          <picture key={key}>
            <source media={PHONE_MEDIA} srcSet={mobile} />
            <img
              className="coral__highlight"
              src={src}
              alt=""
              decoding="async"
              data-anim={`highlight-${key}`}
              style={placeVars(rect, mobileRect)}
            />
          </picture>
        ))}
      </div>

      {/* Scene 10: centred panel (same building blocks as Scenes 4 and 5). */}
      <div className="scene__content coral__intro" style={intro.style}>
        <div className="scene__text-wrap" data-anim="intro">
          <div className="scene__shadow" aria-hidden="true" />
          <h2 className="scene__heading">
            <span className="visually-hidden">{intro.heading.label}</span>
            <OutlinedText graphic={intro.heading} className="scene__heading-art" />
          </h2>
          <p className="scene__text scene__text--flow">
            {intro.lines.map((line, i) => (
              <span className="scene__line" key={i}>
                {line.map((seg, j) => (typeof seg === 'string' ? seg : <strong key={j}>{seg.bold}</strong>))}
                {i < intro.lines.length - 1 && ' '}
              </span>
            ))}
          </p>
        </div>
      </div>

      {/* Scenes 11–13: one box that moves between the designed places; its texts crossfade. */}
      <div className="coral-box" data-anim="box">
        {box.panels.map((panel) => (
          <div className="coral-box__text" key={panel.key} data-anim={`text-${panel.key}`}>
            <h3 className="coral-box__title">{panel.title}</h3>
            <p className="coral-box__body">
              {panel.lines.map((line, i) => (
                <span className="coral-box__line" key={i}>
                  {line}
                  {i < panel.lines.length - 1 && ' '}
                </span>
              ))}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
