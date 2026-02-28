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

export function hslToHex(h, s, l) {
  const [r, g, b] = hslToRgb(h, s, l);
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

export function hexToHsl(hex) {
  hex = hex.replace('#', '');
  if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return rgbToHsl(r, g, b);
}

function wrap(deg) { return ((deg % 360) + 360) % 360; }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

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

export const COLOR_ROLE_LABELS = {
  0: { pt: 'Base', en: 'Base', es: 'Base', fr: 'Base', it: 'Base', de: 'Basis' },
  1: { pt: 'Hover', en: 'Hover', es: 'Hover', fr: 'Survol', it: 'Hover', de: 'Hover' },
  2: { pt: 'Títulos', en: 'Titles', es: 'Títulos', fr: 'Titres', it: 'Titoli', de: 'Titel' },
  3: { pt: 'Activo', en: 'Active', es: 'Activo', fr: 'Actif', it: 'Attivo', de: 'Aktiv' },
  4: { pt: 'Acento', en: 'Accent', es: 'Acento', fr: 'Accent', it: 'Accento', de: 'Akzent' },
};

export function hslFromWheelXY(x, y, cx, cy, radius) {
  const dx = x - cx, dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const angle = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
  const hue = angle;
  const sat = clamp(dist / radius, 0, 1);
  return { h: hue, s: sat, l: 0.5 };
}

export function wheelXYFromHsl(h, s, cx, cy, radius) {
  const rad = (h * Math.PI) / 180;
  const dist = s * radius;
  return { x: cx + Math.cos(rad) * dist, y: cy + Math.sin(rad) * dist };
}
