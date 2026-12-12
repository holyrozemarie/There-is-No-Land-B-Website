/**
 * Renders one piece of the original outlined (vector) typography.
 * The viewBox is the glyphs' exact box in the 1920 x 1180 design space; the rendered
 * size is box size x the CSS scale variable --s, so every piece scales like the original.
 */
export default function OutlinedText({ graphic, className = '' }) {
  const [x, y, w, h] = graphic.box;
  return (
    <svg
      className={`outlined ${className}`.trim()}
      viewBox={`${x} ${y} ${w} ${h}`}
      style={{ '--w': w, '--h': h }}
      aria-hidden="true"
      focusable="false"
    >
      {graphic.parts.map((part, i) => (
        <path key={i} d={part.d} fill={part.fill} />
      ))}
    </svg>
  );
}
