import { useEffect, useRef, useState } from 'react';
import OutlinedText from './OutlinedText.jsx';
import {
  HEADLINE_LINE_1,
  HEADLINE_LINE_2,
  LOCATIONS,
  WAVES,
} from './heroPaths.js';
import oceanPhoto from '../assets/ocean.webp';
import './Hero.css';

// Start the text fade anyway if the photo takes longer than this to load.
const FADE_FALLBACK_MS = 1500;

export default function Hero() {
  const photoRef = useRef(null);
  const [ready, setReady] = useState(false);

  // Fade the text in once, after the photo has decoded, so the text never
  // appears over an empty background.
  useEffect(() => {
    let cancelled = false;
    const start = () => {
      if (!cancelled) setReady(true);
    };
    const timer = setTimeout(start, FADE_FALLBACK_MS);
    photoRef.current.decode().then(start, start);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return (
    <section className={`hero${ready ? ' is-ready' : ''}`}>
      {/* The 1920 x 1180 composition, cover-fitted to the full-screen stage. */}
      <div className="hero__canvas">
        {/* Static artwork: no animation or transforms are ever applied here. */}
        <div className="hero__art" aria-hidden="true">
          <div className="hero__photo">
            <img
              ref={photoRef}
              className="hero__photo-img"
              src={oceanPhoto}
              alt=""
              width="1875"
              height="839"
              fetchPriority="high"
              decoding="async"
            />
            <div className="hero__shade hero__shade--top" />
            <div className="hero__shade hero__shade--bottom" />
          </div>

          <svg
            className="hero__waves"
            viewBox="0 860 1920 320"
            preserveAspectRatio="xMidYMax slice"
            focusable="false"
          >
            {WAVES.map((wave, i) => (
              <path key={i} d={wave.d} fill={wave.fill} opacity={wave.opacity} />
            ))}
          </svg>
        </div>

        {/* Text: original outlined typography, faded in on load. */}
        <p className="hero__eyebrow hero-text">
          {/* Live text in the original label's typography (see .hero__eyebrow). */}
          <span className="hero__eyebrow-part">Where shoreline moved</span>{' '}
          <span className="hero__eyebrow-part">over 1999–2023</span>
        </p>

        <h1 className="hero__headline hero-text">
          <span className="visually-hidden">There Is No Land B</span>
          <OutlinedText graphic={HEADLINE_LINE_1} />
          <OutlinedText graphic={HEADLINE_LINE_2} />
        </h1>

        <ul className="hero__locations hero-text">
          <li>
            <span className="visually-hidden">Solomon Islands</span>
            <OutlinedText graphic={LOCATIONS[0]} />
          </li>
          <li>
            <span className="visually-hidden">French Polynesia</span>
            <OutlinedText graphic={LOCATIONS[1]} />
          </li>
        </ul>
      </div>
    </section>
  );
}
