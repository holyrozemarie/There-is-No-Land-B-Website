import { useLayoutEffect, useRef } from 'react';
import { buildTimeline, sceneState, elementState } from './timeline.js';
import TextScene from './TextScene.jsx';
import './ScrollStory.css';

/**
 * Optional `story.lead`: a full-screen scene in normal page flow (not sticky) before the
 * track. It scrolls away 1:1 with the page while the pinned stage rises behind it.
 * Story time t runs from -1 (page top, lead fully visible) to 0 (stage pinned).
 *
 * Then one tall scroll track with one sticky full-screen stage.
 * Every scene is a full-screen layer on that stage; scroll position alone decides each
 * layer's opacity and its elements' scroll-driven animations, so scrolling back up
 * reverses everything exactly.
 */
export default function ScrollStory({ story, defaults }) {
  const trackRef = useRef(null);
  const unitRef = useRef(null);
  const stageRef = useRef(null);
  const layerRefs = useRef([]);
  // Optional per-scene frame updaters (custom scenes register one; see IslandsScene).
  const updaters = useRef([]);
  const timeline = buildTimeline(story);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const layers = layerRefs.current;
    const animated = layers.map((layer) =>
      [...layer.querySelectorAll('[data-anim]')].map((el) => ({ el, key: el.dataset.anim, last: '' })),
    );
    // Element that moves when a scene slides in (its background); falls back to the layer.
    const slideTargets = layers.map((layer) => layer.querySelector('[data-slide]'));
    const lastLayer = [];
    const lastBg = [];
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const minT = story.lead ? 1 : 0; // the lead scene is one screen tall
    let unit = 1; // scroll unit: 100svh in px
    let stageHeight = 1; // y offsets of animated elements are in stage heights
    let frame = 0;

    const measure = () => {
      unit = unitRef.current.offsetHeight || window.innerHeight;
      stageHeight = stage.offsetHeight || window.innerHeight;
    };

    const translate = (screens) =>
      screens ? `translate3d(0, ${(screens * 100).toFixed(3)}%, 0)` : 'none';

    const render = () => {
      frame = 0;
      // Negative while the lead scene is scrolling away and the stage is still rising.
      const t = Math.min(Math.max(-track.getBoundingClientRect().top / unit, -minT), timeline.total);
      const reduceMotion = motionQuery.matches;

      timeline.scenes.forEach((scene, i) => {
        const { opacity, layerY, bgY } = sceneState(timeline, i, t, defaults);
        const layer = layers[i];
        const target = slideTargets[i];
        const ownLayerY = target ? layerY : layerY + bgY;

        const layerStyle = `${opacity}|${ownLayerY}`;
        if (layerStyle !== lastLayer[i]) {
          lastLayer[i] = layerStyle;
          layer.style.opacity = String(opacity);
          layer.style.visibility = opacity > 0 ? 'visible' : 'hidden';
          layer.style.transform = translate(ownLayerY);
        }
        if (target && bgY !== lastBg[i]) {
          lastBg[i] = bgY;
          target.style.transform = translate(bgY);
        }
        if (opacity <= 0) return; // nothing to update on an invisible layer

        // Custom scenes: hand them their local scroll time (screens from their start).
        updaters.current[i]?.(t - scene.start, { reduceMotion });

        animated[i].forEach((item) => {
          const anim = scene.animations?.[item.key];
          if (!anim) return;
          const { opacity: o, y, progress } = elementState(scene, anim, t, reduceMotion);
          if (progress !== undefined) {
            const value = progress.toFixed(5);
            if (value !== item.last) {
              item.last = value;
              item.el.style.setProperty('--progress', value);
            }
            return;
          }
          const px = y * stageHeight;
          const style = `${o.toFixed(4)}|${px.toFixed(2)}`;
          if (style === item.last) return;
          item.last = style;
          item.el.style.opacity = o.toFixed(4);
          item.el.style.transform = px ? `translate3d(0, ${px.toFixed(2)}px, 0)` : 'none';
        });
      });
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    const onResize = () => {
      measure();
      schedule();
    };

    measure();
    render();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);
    motionQuery.addEventListener('change', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
      motionQuery.removeEventListener('change', schedule);
    };
    // The story config is static, so this runs once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const Lead = story.lead?.component;

  return (
    <>
      {Lead && (
        <div className="story__lead">
          <Lead scene={story.lead} />
        </div>
      )}

      <div className="story" ref={trackRef} style={{ '--story-length': timeline.total }}>
        {/* 1 screen tall, invisible: the scroll unit in px (matches the CSS track height). */}
        <div className="story__unit" ref={unitRef} aria-hidden="true" />

        <div className="story__stage" ref={stageRef}>
          {timeline.scenes.map((scene, i) => {
            const Scene = scene.component || TextScene;
            return (
              <div
                key={scene.id}
                className="story__layer"
                ref={(el) => (layerRefs.current[i] = el)}
                style={{ zIndex: i + 1, opacity: i === 0 ? 1 : 0, visibility: i === 0 ? 'visible' : 'hidden' }}
              >
                <Scene
                  scene={scene}
                  register={(fn) => {
                    updaters.current[i] = fn;
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
