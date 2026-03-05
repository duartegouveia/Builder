/**
 * Converts HSL (Hue, Saturation, Lightness) color values to RGB.
 *
 * Uses the standard HSL-to-RGB conversion algorithm:
 * 1. Computes chroma (C), secondary component (X), and match value (m)
 * 2. Maps to an RGB sector based on hue angle (6 sectors of 60°)
 * 3. Scales to 0–255 integer range
 *
 * @param {number} h - Hue in degrees (any value; normalized to 0–360 via modulo)
 * @param {number} s - Saturation (0–1; clamped)
 * @param {number} l - Lightness (0–1; clamped)
 * @returns {number[]} Array of [r, g, b] integers in 0–255 range
 *
 * Edge cases handled:
 * - Negative hue values are wrapped correctly via `((h % 360) + 360) % 360`
 * - Saturation and lightness are clamped to [0, 1]
 * - At s=0, produces grayscale regardless of hue
 * - At l=0 produces black, l=1 produces white
 */
export function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r, g, b;
  if (h < 60) { r = c; g = x; b = 0; }
  else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; }
  else { r = c; g = 0; b = x; }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

/**
 * Converts RGB color values to HSL.
 *
 * Uses the standard RGB-to-HSL conversion:
 * 1. Normalizes RGB from 0–255 to 0–1
 * 2. Finds min/max channel to compute lightness
 * 3. Computes saturation based on lightness midpoint
 * 4. Computes hue from the dominant channel
 *
 * @param {number} r - Red channel (0–255; not clamped — caller should ensure valid range)
 * @param {number} g - Green channel (0–255)
 * @param {number} b - Blue channel (0–255)
 * @returns {{ h: number, s: number, l: number }} HSL object with h in 0–359 (integer), s and l in 0–1 (float)
 *
 * Note: No input validation — values outside 0–255 will produce incorrect results.
 * The hue is rounded to integer, which loses sub-degree precision.
 */
export function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return { h: Math.round(h) % 360, s, l };
}

/**
 * Converts HSL color values directly to a hex color string.
 *
 * Delegates to `hslToRgb` for the conversion, then formats as `#rrggbb`.
 *
 * @param {number} h - Hue in degrees
 * @param {number} s - Saturation (0–1)
 * @param {number} l - Lightness (0–1)
 * @returns {string} Hex color string in lowercase, e.g. `'#ff8040'`
 */
export function hslToHex(h, s, l) {
  const [r, g, b] = hslToRgb(h, s, l);
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

/**
 * Converts a hex color string to HSL values.
 *
 * Supports both 3-character (`#abc`) and 6-character (`#aabbcc`) hex formats.
 * The `#` prefix is optional.
 *
 * @param {string} hex - Hex color string (e.g. `'#ff8040'`, `'ff8040'`, `'#f80'`)
 * @returns {{ h: number, s: number, l: number }} HSL object
 *
 * Note: No validation for invalid hex characters or wrong-length strings.
 * 8-character hex (with alpha) is not supported and will produce incorrect results.
 */
export function hexToHsl(hex) {
  hex = hex.replace('#', '');
  if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return rgbToHsl(r, g, b);
}

/**
 * Wraps a degree value into the 0–359 range using modulo arithmetic.
 * Handles negative values correctly.
 *
 * @param {number} deg - Angle in degrees (any value)
 * @returns {number} Wrapped angle in 0–359 range
 */
function wrap(deg) { return ((deg % 360) + 360) % 360; }

/**
 * Clamps a numeric value to a specified range.
 *
 * @param {number} v - Value to clamp
 * @param {number} min - Minimum bound
 * @param {number} max - Maximum bound
 * @returns {number} Clamped value
 */
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

/**
 * Generates a palette of 5 harmonious colors based on a base HSL color and a named strategy.
 *
 * Supported strategies and their hue relationships:
 * - `'analogous'` — base ± 30° and ± 60° (neighboring hues)
 * - `'monochromatic'` — same hue, lightness varied by ± 0.1 and ± 0.2 (clamped to 0.15–0.85)
 * - `'triadic'` — base, base+10°, +120°, +240°, +180° (note: not a pure triad — includes near-base and complement)
 * - `'complementary'` — base, +30°, +180° (complement), +150°, +210°
 * - `'split-complementary'` — base, +30°, +150°, +210°, +180°
 * - `'square'` — base, +90°, +180°, +270°, +45°
 * - `'compound'` — base, +30°, +180°, +210°, +150° (same colors as complementary, reordered)
 * - `'shades'` — same hue, fixed lightness values (0.35, 0.45, 0.55, 0.25, 0.65); ignores base lightness
 * - default — increments of 30° from base (0°, +30°, +60°, +90°, +120°)
 *
 * @param {number} baseHue - Base hue in degrees
 * @param {number} baseSat - Base saturation (0–1)
 * @param {number} baseLight - Base lightness (0–1)
 * @param {string} strategy - Harmony strategy name
 * @returns {Array<{ h: number, s: number, l: number, hex: string }>} Array of 5 color objects
 *
 * Note: 'compound' and 'complementary' produce the same set of colors in different order.
 * 'triadic' includes a near-base offset (+10°) and the complement (+180°), making it not a
 * classical triad. These are intentional design choices for the UI palette.
 */
export function generateHarmony(baseHue, baseSat, baseLight, strategy) {
  const h = baseHue;
  const s = baseSat;
  const l = baseLight;
  let colors;

  switch (strategy) {
    case 'analogous':
      colors = [
        { h: wrap(h), s, l },
        { h: wrap(h - 30), s, l },
        { h: wrap(h + 30), s, l },
        { h: wrap(h - 60), s, l },
        { h: wrap(h + 60), s, l },
      ];
      break;

    case 'monochromatic':
      colors = [
        { h, s, l: clamp(l, 0.15, 0.85) },
        { h, s, l: clamp(l - 0.1, 0.15, 0.85) },
        { h, s, l: clamp(l + 0.1, 0.15, 0.85) },
        { h, s, l: clamp(l - 0.2, 0.15, 0.85) },
        { h, s, l: clamp(l + 0.2, 0.15, 0.85) },
      ];
      break;

    case 'triadic':
      colors = [
        { h: wrap(h), s, l },
        { h: wrap(h + 10), s, l },
        { h: wrap(h + 120), s, l },
        { h: wrap(h + 240), s, l },
        { h: wrap(h + 180), s, l },
      ];
      break;

    case 'complementary':
      colors = [
        { h: wrap(h), s, l },
        { h: wrap(h + 30), s, l },
        { h: wrap(h + 180), s, l },
        { h: wrap(h + 150), s, l },
        { h: wrap(h + 210), s, l },
      ];
      break;

    case 'split-complementary':
      colors = [
        { h: wrap(h), s, l },
        { h: wrap(h + 30), s, l },
        { h: wrap(h + 150), s, l },
        { h: wrap(h + 210), s, l },
        { h: wrap(h + 180), s, l },
      ];
      break;

    case 'square':
      colors = [
        { h: wrap(h), s, l },
        { h: wrap(h + 90), s, l },
        { h: wrap(h + 180), s, l },
        { h: wrap(h + 270), s, l },
        { h: wrap(h + 45), s, l },
      ];
      break;

    case 'compound':
      colors = [
        { h: wrap(h), s, l },
        { h: wrap(h + 30), s, l },
        { h: wrap(h + 180), s, l },
        { h: wrap(h + 210), s, l },
        { h: wrap(h + 150), s, l },
      ];
      break;

    case 'shades':
      colors = [
        { h, s, l: 0.35 },
        { h, s, l: 0.45 },
        { h, s, l: 0.55 },
        { h, s, l: 0.25 },
        { h, s, l: 0.65 },
      ];
      break;

    default:
      colors = [
        { h: wrap(h), s, l },
        { h: wrap(h + 30), s, l },
        { h: wrap(h + 60), s, l },
        { h: wrap(h + 90), s, l },
        { h: wrap(h + 120), s, l },
      ];
  }

  return colors.map(c => ({
    h: c.h,
    s: c.s,
    l: c.l,
    hex: hslToHex(c.h, c.s, c.l)
  }));
}

/**
 * Array of available color harmony strategies with i18n labels.
 * Each entry has an `id` (used as the strategy key in `generateHarmony`)
 * and a `label` object with translations in pt, en, es, fr, it, de.
 *
 * @type {Array<{ id: string, label: { pt: string, en: string, es: string, fr: string, it: string, de: string } }>}
 */
export const HARMONY_STRATEGIES = [
  { id: 'analogous', label: { pt: 'Análogo', en: 'Analogous', es: 'Análogo', fr: 'Analogue', it: 'Analogo', de: 'Analog' } },
  { id: 'monochromatic', label: { pt: 'Monocromático', en: 'Monochromatic', es: 'Monocromático', fr: 'Monochromatique', it: 'Monocromatico', de: 'Monochromatisch' } },
  { id: 'triadic', label: { pt: 'Tríade', en: 'Triadic', es: 'Tríada', fr: 'Triadique', it: 'Triade', de: 'Triade' } },
  { id: 'complementary', label: { pt: 'Complementar', en: 'Complementary', es: 'Complementario', fr: 'Complémentaire', it: 'Complementare', de: 'Komplementär' } },
  { id: 'split-complementary', label: { pt: 'Split Complementar', en: 'Split Complementary', es: 'Complementario dividido', fr: 'Complémentaire divisé', it: 'Complementare diviso', de: 'Gespalten Komplementär' } },
  { id: 'square', label: { pt: 'Quadrado', en: 'Square', es: 'Cuadrado', fr: 'Carré', it: 'Quadrato', de: 'Quadrat' } },
  { id: 'compound', label: { pt: 'Composto', en: 'Compound', es: 'Compuesto', fr: 'Composé', it: 'Composto', de: 'Zusammengesetzt' } },
  { id: 'shades', label: { pt: 'Sombras', en: 'Shades', es: 'Sombras', fr: 'Ombres', it: 'Ombre', de: 'Schattierungen' } },
];

/**
 * Labels for the 5 color roles in a generated palette, with i18n translations.
 * Indexed 0–4 corresponding to the positions in `generateHarmony` output:
 * 0=Base, 1=Hover, 2=Titles, 3=Active, 4=Accent.
 *
 * @type {Object<number, { pt: string, en: string, es: string, fr: string, it: string, de: string }>}
 */
export const COLOR_ROLE_LABELS = {
  0: { pt: 'Base', en: 'Base', es: 'Base', fr: 'Base', it: 'Base', de: 'Basis' },
  1: { pt: 'Sobreposição', en: 'Hover', es: 'Resaltar', fr: 'Survol', it: 'Sorvolo', de: 'Hover' },
  2: { pt: 'Títulos', en: 'Titles', es: 'Títulos', fr: 'Titres', it: 'Titoli', de: 'Titel' },
  3: { pt: 'Activo', en: 'Active', es: 'Activo', fr: 'Actif', it: 'Attivo', de: 'Aktiv' },
  4: { pt: 'Acento', en: 'Accent', es: 'Acento', fr: 'Accent', it: 'Accento', de: 'Akzent' },
};

/**
 * Computes HSL color values from a point on a circular color wheel.
 *
 * Maps (x, y) coordinates relative to the wheel center to hue (angle) and saturation (distance).
 * Lightness is fixed at 0.5.
 *
 * @param {number} x - X coordinate of the point
 * @param {number} y - Y coordinate of the point
 * @param {number} cx - X coordinate of the wheel center
 * @param {number} cy - Y coordinate of the wheel center
 * @param {number} radius - Radius of the color wheel
 * @returns {{ h: number, s: number, l: number }} HSL object with h in 0–360, s clamped to 0–1, l fixed at 0.5
 *
 * Note: Lightness is always 0.5 — the color wheel only controls hue and saturation.
 * Points outside the wheel radius are clamped to s=1.
 */
export function hslFromWheelXY(x, y, cx, cy, radius) {
  const dx = x - cx, dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const angle = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
  const hue = angle;
  const sat = clamp(dist / radius, 0, 1);
  return { h: hue, s: sat, l: 0.5 };
}

/**
 * Computes the (x, y) position on a color wheel for a given hue and saturation.
 *
 * Inverse of `hslFromWheelXY` — converts HSL (hue as angle, saturation as distance)
 * back to canvas coordinates relative to the wheel center.
 *
 * @param {number} h - Hue in degrees (0–360)
 * @param {number} s - Saturation (0–1), maps to distance from center
 * @param {number} cx - X coordinate of the wheel center
 * @param {number} cy - Y coordinate of the wheel center
 * @param {number} radius - Radius of the color wheel
 * @returns {{ x: number, y: number }} Canvas coordinates for the color position
 */
export function wheelXYFromHsl(h, s, cx, cy, radius) {
  const rad = (h * Math.PI) / 180;
  const dist = s * radius;
  return { x: cx + Math.cos(rad) * dist, y: cy + Math.sin(rad) * dist };
}
