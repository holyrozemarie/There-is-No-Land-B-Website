import { useLayoutEffect, useRef } from 'react';
import OutlinedText from '../../hero/OutlinedText.jsx';
import '../TextScene.css';
import './CircleScene.css';

/**
 * Scenes 14–22 (maket/Scene14–22.svg): the French Polynesia circle, and, with the same
 * component, Scenes 25–37 (maket/Scene25–37.svg): the Solomon Islands circle. The scene's
 * `circle` (circleSets.js) gives the layers and boxes; storyConfig.js gives the timing.
 *
 * The circle is one stack of layers cut from the designs (assets/circle, from
 * Scene15–22.svg; assets/solomon-circle, from Scene26–37.svg). Every layer has the same
 * viewBox and sits in the same box, so they line up exactly. French Polynesia:
 *   base        the whole circle, drawn once (Scene15.svg); only its opacity changes
 *               (0.1 in Scenes 14–15, 0.06 in 16–21, 1 in Scene 22: the whole circle lit)
 *   rings       dashed rings and inner circle (Scenes 16–21)
 *   scale       the m/year scale (Scenes 16–21, except 19, which leaves it out)
 *   section-N   one highlighted section (Scenes 16–21): bars, radial lines, outer arc
 *   label-N     that section's centre label; label-all: Scene 22's summary label
 * Scene 14 shows the circle centred behind the panel; Scene 14 → 15 slides the whole stack
 * to its place on the right (the same graphic, never replaced). Through Scenes 15–21 it never
 * moves: highlighting is only the opacity of the section layers (data-anim, storyConfig.js).
 * Scene 21 → 22 slides it back to the centre and lights the whole circle (Scene22.svg).
 *
 * Left column (title + legend) stays in one place through Scenes 15–21 (Scene16's place);
 * only the legend wording crossfades from Scene15's to Scene16's. It leaves for Scene 22.
 *
 * The Solomon Islands circle works the same way: Scene 25 = 14, 26 = 15, 27–36 = its ten
 * provinces, 37 = 22. Its legend wording never changes, and Scene 33 leaves out the ±0.5
 * badges of the scale (layer scale-mid).
 */

const DESIGN = { w: 1920, h: 1300 };

export default function CircleScene({ scene }) {
  const rootRef = useRef(null);
  const { intro, text, circle } = scene;
  const { layers, left, circleBox: CIRCLE_BOX, leftBox: LEFT_BOX } = circle;

  useLayoutEffect(() => {
    const root = rootRef.current;
    const set = (name, v) => root.style.setProperty(name, `${v.toFixed(2)}px`);

    const measure = () => {
      const W = root.clientWidth || window.innerWidth;
      const H = root.clientHeight || window.innerHeight;
      const portrait = H > W;
      if (portrait) {
        // Circle on top, centred; title + legend below it, scaled to the width.
        const cs = Math.min(0.94 * W, 0.52 * H);
        const cy = 0.05 * H;
        const lw = Math.min(0.86 * W, (LEFT_BOX[2] / LEFT_BOX[3]) * (0.9 * H - cy - cs));
        set('--circle-x', (W - cs) / 2);
        set('--circle-y', cy);
        set('--circle-size', cs);
        set('--left-x', (W - lw) / 2);
        set('--left-y', cy + cs + 0.02 * H);
        set('--left-w', lw);
        root.style.setProperty('--g', '1');
      } else {
        // The 1920 x 1300 composition fitted to the screen and centred.
        const g = Math.min(W / DESIGN.w, H / DESIGN.h);
        const ox = (W - DESIGN.w * g) / 2;
        const oy = (H - DESIGN.h * g) / 2;
        set('--circle-x', ox + CIRCLE_BOX[0] * g);
        set('--circle-y', oy + CIRCLE_BOX[1] * g);
        set('--circle-size', CIRCLE_BOX[2] * g);
        set('--left-x', ox + LEFT_BOX[0] * g);
        set('--left-y', oy + LEFT_BOX[1] * g);
        set('--left-w', LEFT_BOX[2] * g);
        root.style.setProperty('--g', String(g)); // Scene 14 panel text scales with it
      }
      root.classList.toggle('circle--portrait', portrait);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [CIRCLE_BOX, LEFT_BOX]);

  return (
    <section className="scene circle" ref={rootRef} aria-label={scene.label}>
      {/* The circle: one box, one stack of aligned layers; data-anim="shift" = its sideways
          place (Scene 14 and 22: centred; Scenes 15–21: on the right). */}
      <div className="circle__plate" data-anim="shift" aria-hidden="true">
        {layers.map(({ key, src }) => (
          <img key={key} className={`circle__layer circle__layer--${key}`} src={src} alt="" decoding="async" data-anim={key} />
        ))}
      </div>

      {/* Title + legend (Scenes 15–21 / 26–36). */}
      <div className="circle__left" aria-hidden="true">
        {left.map(({ key, src }) => (
          <img key={key} className="circle__layer" src={src} alt="" decoding="async" data-anim={key} />
        ))}
      </div>
      {/* The diagram's words for screen readers (the images above are outlines). */}
      <div className="visually-hidden">
        {text.map((t, i) => (
          <p key={i}>{t}</p>
        ))}
      </div>

      {/* Scene 14: centred panel (same building blocks as Scenes 4, 5 and 10). */}
      <div className="scene__content circle__intro" style={intro.style}>
        <div className="scene__text-wrap" data-anim="intro">
          <div className="scene__shadow" aria-hidden="true" />
          <h2 className="scene__heading">
            <span className="visually-hidden">{intro.heading.label}</span>
            <OutlinedText graphic={intro.heading} className="scene__heading-art" />
          </h2>
          <p className="scene__text circle__lead">{intro.lead}</p>
          <p className="scene__text scene__text--flow">
            {intro.lines.map((line, i) => (
              <span className="scene__line" key={i}>
                {line}
                {i < intro.lines.length - 1 && ' '}
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}
