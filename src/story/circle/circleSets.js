/**
 * The two coastline circles, as layer sets for CircleScene.jsx. Each set's layers are cut from
 * the designs (assets/circle: maket/Scene15–22.svg; assets/solomon-circle: maket/Scene26–37.svg)
 * and share one viewBox per box, so stacked <img>s line up exactly.
 *
 *   layers      the circle, in paint order (data-anim = key)
 *   left        title + legend column (data-anim = key)
 *   circleBox   the circle's box in the 1920 x 1300 design, with the circle on the right
 *   leftBox     the left column's box (same 610 x 520 size in both sets)
 */
import fpBase from '../../assets/circle/base.svg';
import fpRings from '../../assets/circle/rings.svg';
import fpScale from '../../assets/circle/scale.svg';
import fpLabelAll from '../../assets/circle/label-all.svg';
import fpLeft from '../../assets/circle/left.svg';
import fpLegend15 from '../../assets/circle/legend-15.svg';
import fpLegend16 from '../../assets/circle/legend-16.svg';
import siBase from '../../assets/solomon-circle/base.svg';
import siRings from '../../assets/solomon-circle/rings.svg';
import siScaleOuter from '../../assets/solomon-circle/scale-outer.svg';
import siScaleMid from '../../assets/solomon-circle/scale-mid.svg';
import siLabelAll from '../../assets/solomon-circle/label-all.svg';
import siLeft from '../../assets/solomon-circle/left.svg';

/** section-N / label-N files → [{ key, src }] sorted by N. */
const numbered = (files, prefix) =>
  Object.entries(files)
    .map(([path, src]) => ({ n: Number(path.match(/-(\d+)\.svg$/)[1]), src }))
    .sort((a, b) => a.n - b.n)
    .map(({ n, src }) => ({ key: `${prefix}-${n}`, src }));

const glob = {
  fpSections: import.meta.glob('../../assets/circle/section-*.svg', { eager: true, import: 'default' }),
  fpLabels: import.meta.glob('../../assets/circle/label-[0-9]*.svg', { eager: true, import: 'default' }),
  siSections: import.meta.glob('../../assets/solomon-circle/section-*.svg', { eager: true, import: 'default' }),
  siLabels: import.meta.glob('../../assets/solomon-circle/label-[0-9]*.svg', { eager: true, import: 'default' }),
};

/** Scenes 14–22: French Polynesia, six island groups. */
export const FRENCH_POLYNESIA_CIRCLE = {
  layers: [
    { key: 'base', src: fpBase },
    { key: 'rings', src: fpRings },
    { key: 'scale', src: fpScale },
    ...numbered(glob.fpSections, 'section'),
    ...numbered(glob.fpLabels, 'label'),
    { key: 'label-all', src: fpLabelAll },
  ],
  left: [
    { key: 'left', src: fpLeft },
    { key: 'legend-15', src: fpLegend15 },
    { key: 'legend-16', src: fpLegend16 },
  ],
  circleBox: [700, 80, 1140, 1140],
  leftBox: [90, 420, 610, 520],
};

/** Scenes 25–37: the Solomon Islands, ten provinces. Scene33 leaves out the ±0.5 badges. */
export const SOLOMON_ISLANDS_CIRCLE = {
  layers: [
    { key: 'base', src: siBase },
    { key: 'rings', src: siRings },
    { key: 'scale', src: siScaleOuter },
    { key: 'scale-mid', src: siScaleMid },
    ...numbered(glob.siSections, 'section'),
    ...numbered(glob.siLabels, 'label'),
    { key: 'label-all', src: siLabelAll },
  ],
  left: [{ key: 'left', src: siLeft }],
  circleBox: [700, 80, 1140, 1140],
  leftBox: [90, 420, 610, 520], // the updated Scene26–36.svg: the same place as Scenes 16–21
};
