import OutlinedText from '../hero/OutlinedText.jsx';
import './TextScene.css';

/**
 * Reusable full-screen scene: a background (colour and/or photograph) with centred text.
 * Everything comes from the scene's entry in storyConfig.js.
 *
 * lines: array of lines (the exact line breaks of the design); each line is an array of
 * segments: a string, or { bold: 'text' }.
 * paragraphs (optional, instead of lines): several such line arrays, one paragraph each,
 * --paragraph-gap apart.
 * heading (optional): an outlined-text graphic { label, box, parts } from the design,
 * shown above the lines (label is the accessible text).
 * footer (optional): { text, href } a small line near the bottom of the screen, text then
 * the link (opens in a new tab); animated as data-anim="footer".
 * Elements with data-anim are animated by ScrollStory using scene.animations.
 */
export default function TextScene({ scene }) {
  const { background = {}, heading, lines = [], shadow, flowOnMobile, label, footer } = scene;
  const paragraphs = scene.paragraphs || [lines];

  const style = {
    '--scene-bg': background.color,
    '--scene-img-pos': background.position,
    '--scene-img-pos-mobile': background.positionMobile || background.position,
    // Descent geometry (see .scene__image--descent): image height/width, and the end view
    // [top, bottom] as fractions of the image height.
    ...(background.descent && {
      '--descent-aspect': background.descent.aspect,
      '--descent-fill': 1 / (background.descent.endView[1] - background.descent.endView[0]),
      '--descent-centre': (background.descent.endView[0] + background.descent.endView[1]) / 2,
    }),
    ...scene.style, // optional per-scene CSS variable overrides (e.g. '--text-size')
  };

  return (
    <section className="scene" style={style} aria-label={label}>
      {/* Background (colour + optional photo). data-slide: moved by 'slide' transitions. */}
      <div className="scene__bg" data-slide>
        {background.image && !background.descent && (
          <img className="scene__image" src={background.image} alt="" decoding="async" />
        )}
        {/* One tall image the camera travels down through, driven by animations.descent. */}
        {background.image && background.descent && (
          <img
            className="scene__image scene__image--descent"
            src={background.image}
            alt=""
            decoding="async"
            data-anim="descent"
          />
        )}
      </div>

      <div className="scene__content">
        {/* The whole text block (text + its soft shadow) moves as one: data-anim="text". */}
        <div className="scene__text-wrap" data-anim="text">
          {shadow && <div className="scene__shadow" aria-hidden="true" />}
          {heading && (
            <h2 className="scene__heading">
              <span className="visually-hidden">{heading.label}</span>
              <OutlinedText graphic={heading} className="scene__heading-art" />
            </h2>
          )}
          {paragraphs.map((paraLines, k) => (
            <p className={`scene__text${flowOnMobile ? ' scene__text--flow' : ''}`} key={k}>
              {paraLines.map((line, i) => (
                <span className="scene__line" key={i}>
                  {line.map((seg, j) =>
                    typeof seg === 'string' ? seg : <strong key={j}>{seg.bold}</strong>,
                  )}
                  {i < paraLines.length - 1 && ' '}
                </span>
              ))}
            </p>
          ))}
        </div>
      </div>

      {footer && (
        <p className="scene__footer" data-anim="footer">
          {footer.text}
          <a href={footer.href} target="_blank" rel="noopener noreferrer">
            {footer.href}
          </a>
        </p>
      )}
    </section>
  );
}
