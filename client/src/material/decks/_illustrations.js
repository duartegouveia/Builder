/**
 * @file _illustrations.js — Lightweight, theme-aware inline SVG illustrations for decks.
 *
 * The project has no raster image asset pipeline (and raster images would not adapt
 * to the light/dark themes). Instead, deck slides reference these inline SVG
 * illustrations through the `image.svg` slide field rendered by
 * {@link module:material/deck-engine}. Every illustration is drawn entirely with the
 * shared CSS design tokens (`var(--primary)`, `var(--border)`, `var(--bg-surface)`,
 * `var(--bg-subtle)`, `var(--text-secondary)`), so it automatically follows whatever
 * theme/palette is active — no per-theme variants needed.
 *
 * Each export is a ready-to-render SVG string (built once at module load). They carry
 * no slide-specific text, only universal glyphs, so they are language-independent.
 *
 * This is content/config only — it does not change the slide engine, hub or example
 * launcher (the foundation).
 *
 * @module material/decks/_illustrations
 */

const VB = '0 0 240 160';

/**
 * Wraps inner SVG markup in a tokenised, responsive `<svg>` root.
 * @param {string} inner
 * @returns {string}
 */
function svg(inner) {
  return (
    '<svg viewBox="' + VB + '" xmlns="http://www.w3.org/2000/svg" class="mat-illus" ' +
    'preserveAspectRatio="xMidYMid meet" stroke-linecap="round" stroke-linejoin="round">' +
    inner +
    '</svg>'
  );
}

/** A single stylised person (head + shoulders) for the group-work illustration. */
function person(cx, cy, primary) {
  const c = primary ? 'var(--primary)' : 'var(--text-secondary)';
  const op = primary ? '1' : '0.5';
  return (
    '<g opacity="' + op + '">' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="12" fill="' + c + '"/>' +
    '<path d="M' + (cx - 20) + ' ' + (cy + 38) + ' q20 -26 40 0 z" fill="' + c + '"/>' +
    '</g>'
  );
}

/* ----------------------------------------------------- Relation Builder set */

/** A typed data table: accent header, rows of text/number/boolean cells. */
export const dataTable = svg(
  '<rect x="24" y="28" width="192" height="106" rx="12" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
  '<path d="M24 40 a12 12 0 0 1 12 -12 h168 a12 12 0 0 1 12 12 v16 h-192 z" fill="var(--primary)"/>' +
  '<rect x="36" y="36" width="44" height="8" rx="4" fill="#ffffff" opacity="0.9"/>' +
  '<rect x="104" y="36" width="40" height="8" rx="4" fill="#ffffff" opacity="0.9"/>' +
  '<rect x="168" y="36" width="36" height="8" rx="4" fill="#ffffff" opacity="0.9"/>' +
  '<line x1="96" y1="56" x2="96" y2="134" stroke="var(--border)" stroke-width="1.5"/>' +
  '<line x1="160" y1="56" x2="160" y2="134" stroke="var(--border)" stroke-width="1.5"/>' +
  [76, 96, 116].map((y) => '<line x1="24" y1="' + y + '" x2="216" y2="' + y + '" stroke="var(--border)" stroke-width="1.5"/>').join('') +
  [66, 86, 106, 126].map((cy) =>
    '<rect x="36" y="' + (cy - 4) + '" width="48" height="8" rx="4" fill="var(--text-secondary)" opacity="0.28"/>' +
    '<rect x="108" y="' + (cy - 4) + '" width="36" height="8" rx="4" fill="var(--primary)" opacity="0.35"/>' +
    '<circle cx="184" cy="' + cy + '" r="5" fill="var(--primary)"/>'
  ).join('')
);

/** Ascending sort bars next to a filter funnel. */
export const sortFilter = svg(
  [{ x: 28, h: 34 }, { x: 50, h: 52 }, { x: 72, h: 72 }, { x: 94, h: 94 }].map((b, i) =>
    '<rect x="' + b.x + '" y="' + (128 - b.h) + '" width="14" height="' + b.h + '" rx="4" fill="var(--primary)" opacity="' + (0.45 + i * 0.18) + '"/>'
  ).join('') +
  '<path d="M24 138 h92" stroke="var(--border)" stroke-width="2"/>' +
  '<polygon points="140,40 212,40 184,78 184,116 168,116 168,78" fill="var(--primary)" opacity="0.15" stroke="var(--primary)" stroke-width="2"/>' +
  '<line x1="150" y1="52" x2="202" y2="52" stroke="var(--primary)" stroke-width="2" opacity="0.7"/>' +
  '<line x1="158" y1="64" x2="194" y2="64" stroke="var(--primary)" stroke-width="2" opacity="0.7"/>' +
  '<circle cx="176" cy="138" r="4" fill="var(--primary)"/>'
);

/** A target with a checkmark and an incoming arrow (challenge / goal). */
export const target = svg(
  '<circle cx="118" cy="78" r="52" fill="none" stroke="var(--primary)" stroke-width="2" opacity="0.35"/>' +
  '<circle cx="118" cy="78" r="34" fill="none" stroke="var(--primary)" stroke-width="2" opacity="0.6"/>' +
  '<circle cx="118" cy="78" r="17" fill="var(--primary)"/>' +
  '<path d="M110 78 l6 6 l12 -14" fill="none" stroke="#ffffff" stroke-width="3"/>' +
  '<path d="M36 132 L102 90" stroke="var(--text-secondary)" stroke-width="2.5"/>' +
  '<path d="M94 84 l11 2 l-4 10 z" fill="var(--text-secondary)"/>'
);

/** Three people around a shared base line (group work). */
export const team = svg(
  '<path d="M40 134 q80 -30 160 0" fill="none" stroke="var(--border)" stroke-width="2"/>' +
  person(72, 86, false) + person(168, 86, false) + person(120, 66, true)
);

/* ---------------------------------------------------- Virtual Keyboard set */

/** A keyboard whose keys carry Unicode glyphs, some highlighted. */
export const keyboardKeys = (function () {
  const rows = [
    ['π', '\u03a3', '\u221e', '\u20ac', '\u00a9'],
    ['\u03b1', '\u03b2', '\u221a', '\u00b1', '\u2192'],
    ['\u00a7', '\u2713', '\u00b6', '\u00b5', '\u2206'],
  ];
  let keys = '';
  rows.forEach((row, r) => {
    row.forEach((ch, c) => {
      const x = 30 + c * 38;
      const y = 54 + r * 22;
      const hot = (r + c) % 4 === 0;
      keys +=
        '<rect x="' + x + '" y="' + y + '" width="30" height="18" rx="5" fill="' +
        (hot ? 'var(--primary)' : 'var(--bg-subtle)') + '" stroke="var(--border)" stroke-width="1"/>' +
        '<text x="' + (x + 15) + '" y="' + (y + 13) + '" text-anchor="middle" font-size="11" fill="' +
        (hot ? '#ffffff' : 'var(--text-secondary)') + '" font-family="inherit">' + ch + '</text>';
    });
  });
  return svg(
    '<rect x="18" y="42" width="204" height="80" rx="12" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' + keys
  );
})();

/** A magnifier over a pool of characters, highlighting one (search by name). */
export const searchGlass = (function () {
  const chars = ['A', 'π', '\u20ac', '\u03b2', '\u2211', '\u03b1', '\u00b5', '\u2713', '\u00a9', '\u00b6', '\u2192', '\u00b1', '\u00a7', '\u03a9', '\u2206'];
  let pool = '';
  let i = 0;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 5; c++) {
      const x = 34 + c * 36;
      const y = 48 + r * 38;
      pool += '<text x="' + x + '" y="' + y + '" font-size="16" fill="var(--text-secondary)" opacity="0.32" font-family="inherit">' + chars[i++] + '</text>';
    }
  }
  return svg(
    pool +
    '<circle cx="150" cy="70" r="38" fill="var(--bg-surface)" fill-opacity="0.45" stroke="var(--primary)" stroke-width="5"/>' +
    '<text x="150" y="78" text-anchor="middle" font-size="26" fill="var(--primary)" font-family="inherit">π</text>' +
    '<line x1="177" y1="97" x2="206" y2="126" stroke="var(--primary)" stroke-width="7"/>'
  );
})();

/** "abc" → "αβγ" tiles with an arrow (transliteration between scripts). */
export const transliterate = svg(
  '<rect x="26" y="52" width="64" height="56" rx="10" fill="var(--bg-subtle)" stroke="var(--border)" stroke-width="2"/>' +
  '<text x="58" y="88" text-anchor="middle" font-size="22" fill="var(--text-secondary)" font-family="inherit">abc</text>' +
  '<path d="M104 80 H150" stroke="var(--primary)" stroke-width="3"/>' +
  '<path d="M146 72 l13 8 l-13 8 z" fill="var(--primary)"/>' +
  '<rect x="166" y="52" width="64" height="56" rx="10" fill="var(--primary)"/>' +
  '<text x="198" y="88" text-anchor="middle" font-size="22" fill="#ffffff" font-family="inherit">\u03b1\u03b2\u03b3</text>'
);

/* ------------------------------------------------------------- Agenda set */

/** A month calendar with an accent header and one highlighted "today" cell. */
export const calendarGrid = (function () {
  let days = '';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 7; c++) {
      const x = 46 + c * 21;
      const y = 64 + r * 17;
      const today = r === 1 && c === 3;
      days +=
        '<rect x="' + x + '" y="' + y + '" width="15" height="12" rx="3" fill="' +
        (today ? 'var(--primary)' : 'var(--bg-subtle)') + '" stroke="' +
        (today ? 'var(--primary)' : 'var(--border)') + '" stroke-width="1"/>';
    }
  }
  return svg(
    '<line x1="64" y1="22" x2="64" y2="34" stroke="var(--text-secondary)" stroke-width="3"/>' +
    '<line x1="176" y1="22" x2="176" y2="34" stroke="var(--text-secondary)" stroke-width="3"/>' +
    '<rect x="34" y="30" width="172" height="104" rx="12" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
    '<path d="M34 42 a12 12 0 0 1 12 -12 h148 a12 12 0 0 1 12 12 v12 h-172 z" fill="var(--primary)"/>' +
    days
  );
})();

/** Three frames of decreasing scale (year → month → day) with arrows. */
export const drilldown = (function () {
  let yearDots = '';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      yearDots += '<circle cx="' + (34 + c * 11) + '" cy="' + (58 + r * 12) + '" r="2.5" fill="var(--text-secondary)" opacity="0.5"/>';
    }
  }
  let monthDots = '';
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      monthDots += '<rect x="' + (118 + c * 12) + '" y="' + (62 + r * 12) + '" width="8" height="8" rx="2" fill="var(--text-secondary)" opacity="0.45"/>';
    }
  }
  return svg(
    '<rect x="24" y="46" width="58" height="68" rx="8" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' + yearDots +
    '<path d="M88 80 H106" stroke="var(--primary)" stroke-width="2.5"/>' +
    '<path d="M102 74 l10 6 l-10 6 z" fill="var(--primary)"/>' +
    '<rect x="110" y="50" width="56" height="60" rx="8" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' + monthDots +
    '<path d="M172 80 H190" stroke="var(--primary)" stroke-width="2.5"/>' +
    '<path d="M186 74 l10 6 l-10 6 z" fill="var(--primary)"/>' +
    '<rect x="196" y="56" width="44" height="48" rx="8" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
    '<rect x="206" y="66" width="24" height="28" rx="4" fill="var(--primary)"/>'
  );
})();

/** Overlapping calendar pages marking the same date across systems. */
export const multiCalendar = svg(
  '<g transform="rotate(-7 118 86)"><rect x="58" y="42" width="118" height="88" rx="10" fill="var(--bg-subtle)" stroke="var(--border)" stroke-width="2"/></g>' +
  '<g transform="rotate(5 122 84)"><rect x="62" y="40" width="118" height="88" rx="10" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/></g>' +
  '<rect x="60" y="36" width="118" height="88" rx="10" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
  '<path d="M60 48 a10 10 0 0 1 10 -12 h98 a10 10 0 0 1 10 12 v8 h-118 z" fill="var(--primary)"/>' +
  '<circle cx="119" cy="92" r="16" fill="var(--primary)"/>' +
  '<path d="M119 82 l3.4 6.9 l7.6 1.1 l-5.5 5.4 l1.3 7.6 l-6.8 -3.6 l-6.8 3.6 l1.3 -7.6 l-5.5 -5.4 l7.6 -1.1 z" fill="#ffffff"/>'
);

/**
 * Map of every illustration, keyed by name (handy for tooling/validation).
 * @type {Object<string,string>}
 */
export const ILLUSTRATIONS = {
  dataTable,
  sortFilter,
  target,
  team,
  keyboardKeys,
  searchGlass,
  transliterate,
  calendarGrid,
  drilldown,
  multiCalendar,
};
