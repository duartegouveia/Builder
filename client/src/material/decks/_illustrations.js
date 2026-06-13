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

/** A compact avatar (small head + shoulders) for inline, per-row group glyphs. */
function avatar(cx, cy) {
  return (
    '<circle cx="' + cx + '" cy="' + (cy - 4) + '" r="6" fill="var(--primary)"/>' +
    '<path d="M' + (cx - 9) + ' ' + (cy + 10) + ' a9 9 0 0 1 18 0 z" fill="var(--primary)"/>'
  );
}

/** A goal flag on a pole, planted with its base at (x, baseY). Marks "the challenge". */
function flag(x, baseY) {
  const topY = baseY - 40;
  return (
    '<line x1="' + x + '" y1="' + baseY + '" x2="' + x + '" y2="' + topY + '" stroke="var(--text-secondary)" stroke-width="2.5"/>' +
    '<path d="M' + x + ' ' + topY + ' h28 l-8 9 l8 9 h-28 z" fill="var(--primary)"/>'
  );
}

/** A measured point with a vertical error bar (caps + dot). */
function errorBar(cx, cy, err, primary) {
  const c = primary ? 'var(--primary)' : 'var(--text-secondary)';
  return (
    '<line x1="' + cx + '" y1="' + (cy - err) + '" x2="' + cx + '" y2="' + (cy + err) + '" stroke="' + c + '" stroke-width="2.5"/>' +
    '<line x1="' + (cx - 8) + '" y1="' + (cy - err) + '" x2="' + (cx + 8) + '" y2="' + (cy - err) + '" stroke="' + c + '" stroke-width="2.5"/>' +
    '<line x1="' + (cx - 8) + '" y1="' + (cy + err) + '" x2="' + (cx + 8) + '" y2="' + (cy + err) + '" stroke="' + c + '" stroke-width="2.5"/>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="5" fill="' + c + '"/>'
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

/** Three figures, each writing in a different script (Latin / Greek / Han). */
export const keyboardTeam = svg(
  person(56, 72, false) + person(120, 66, true) + person(184, 72, false) +
  '<circle cx="56" cy="36" r="14" fill="var(--primary)" opacity="0.16" stroke="var(--primary)" stroke-width="2"/>' +
  '<text x="56" y="42" text-anchor="middle" font-size="14" fill="var(--primary)" font-family="inherit">A</text>' +
  '<circle cx="120" cy="30" r="14" fill="var(--primary)"/>' +
  '<text x="120" y="36" text-anchor="middle" font-size="14" fill="#ffffff" font-family="inherit">\u03b1</text>' +
  '<circle cx="184" cy="36" r="14" fill="var(--primary)" opacity="0.16" stroke="var(--primary)" stroke-width="2"/>' +
  '<text x="184" y="42" text-anchor="middle" font-size="14" fill="var(--primary)" font-family="inherit">\u6587</text>'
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

/** Three figures, each over a mini calendar marking a different date/system. */
export const agendaTeam = (function () {
  function miniCal(x, hotR, hotC) {
    let cells = '';
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const cx = x + 6 + c * 16;
        const cy = 88 + r * 14;
        const hot = r === hotR && c === hotC;
        cells +=
          '<rect x="' + cx + '" y="' + cy + '" width="12" height="10" rx="2" fill="' +
          (hot ? 'var(--primary)' : 'var(--bg-subtle)') + '" stroke="' +
          (hot ? 'var(--primary)' : 'var(--border)') + '" stroke-width="1"/>';
      }
    }
    return (
      '<rect x="' + x + '" y="68" width="58" height="62" rx="8" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
      '<path d="M' + x + ' 78 a8 8 0 0 1 8 -10 h42 a8 8 0 0 1 8 10 v4 h-58 z" fill="var(--primary)"/>' +
      cells
    );
  }
  return svg(
    person(50, 24, false) + person(120, 18, true) + person(190, 24, false) +
    miniCal(22, 0, 1) + miniCal(91, 1, 2) + miniCal(160, 2, 0)
  );
})();

/* ------------------------------------------- Advanced Relation Builder set */

/** A pivot cross-tab: header band plus highlighted totals row and column. */
export const pivotTable = (function () {
  const colLines = [66, 103, 140, 177];
  const rowLines = [48, 69, 90, 111];
  let grid = '';
  grid += '<rect x="177" y="48" width="37" height="84" fill="var(--primary)" opacity="0.16"/>';
  grid += '<rect x="26" y="111" width="188" height="21" fill="var(--primary)" opacity="0.16"/>';
  colLines.forEach((x) => { grid += '<line x1="' + x + '" y1="48" x2="' + x + '" y2="132" stroke="var(--border)" stroke-width="1.5"/>'; });
  rowLines.forEach((y) => { grid += '<line x1="26" y1="' + y + '" x2="214" y2="' + y + '" stroke="var(--border)" stroke-width="1.5"/>'; });
  [58, 79, 100].forEach((cy) => { grid += '<rect x="34" y="' + (cy - 3) + '" width="24" height="7" rx="3" fill="var(--text-secondary)" opacity="0.4"/>'; });
  [103, 140].forEach((x) => [58, 79, 100].forEach((cy) => { grid += '<rect x="' + (x + 8) + '" y="' + (cy - 3) + '" width="18" height="7" rx="3" fill="var(--primary)" opacity="0.35"/>'; }));
  [58, 79, 100, 121].forEach((cy) => { grid += '<rect x="185" y="' + (cy - 3) + '" width="20" height="7" rx="3" fill="var(--primary)" opacity="0.7"/>'; });
  [103, 140].forEach((x) => { grid += '<rect x="' + (x + 8) + '" y="118" width="18" height="7" rx="3" fill="var(--primary)" opacity="0.55"/>'; });
  return svg(
    '<rect x="26" y="28" width="188" height="104" rx="10" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
    '<path d="M26 40 a10 10 0 0 1 10 -12 h168 a10 10 0 0 1 10 12 v8 h-188 z" fill="var(--primary)"/>' +
    [80, 117, 154, 191].map((x) => '<rect x="' + x + '" y="32" width="22" height="7" rx="3" fill="#ffffff" opacity="0.9"/>').join('') +
    grid
  );
})();

/** A shield with a padlock — access control / RBAC. */
export const accessControl = svg(
  '<path d="M66 44 L120 26 L174 44 V78 C174 112 150 130 120 144 C90 130 66 112 66 78 Z" fill="var(--bg-surface)" stroke="var(--primary)" stroke-width="2.5"/>' +
  '<path d="M120 26 L174 44 V78 C174 112 150 130 120 144 Z" fill="var(--primary)" opacity="0.12"/>' +
  '<path d="M107 80 v-9 a13 13 0 0 1 26 0 v9" fill="none" stroke="var(--primary)" stroke-width="4"/>' +
  '<rect x="100" y="80" width="40" height="30" rx="6" fill="var(--primary)"/>' +
  '<circle cx="120" cy="92" r="5" fill="#ffffff"/>' +
  '<rect x="118" y="92" width="4" height="11" rx="2" fill="#ffffff"/>'
);

/* ----------------------------------------------- Formulas / derived set */

/** Two base cells feeding an ƒx node that outputs a computed result cell. */
export const formulaFlow = svg(
  '<rect x="22" y="50" width="40" height="34" rx="8" fill="var(--bg-subtle)" stroke="var(--border)" stroke-width="2"/>' +
  '<rect x="22" y="92" width="40" height="34" rx="8" fill="var(--bg-subtle)" stroke="var(--border)" stroke-width="2"/>' +
  '<text x="42" y="73" text-anchor="middle" font-size="16" fill="var(--text-secondary)" font-family="inherit">a</text>' +
  '<text x="42" y="115" text-anchor="middle" font-size="16" fill="var(--text-secondary)" font-family="inherit">b</text>' +
  '<path d="M62 67 q26 0 38 16" fill="none" stroke="var(--border)" stroke-width="2"/>' +
  '<path d="M62 109 q26 0 38 -16" fill="none" stroke="var(--border)" stroke-width="2"/>' +
  '<circle cx="120" cy="88" r="26" fill="var(--primary)" opacity="0.15" stroke="var(--primary)" stroke-width="2"/>' +
  '<text x="120" y="95" text-anchor="middle" font-size="22" fill="var(--primary)" font-family="inherit" font-style="italic">\u0192x</text>' +
  '<path d="M146 88 H182" stroke="var(--primary)" stroke-width="3"/>' +
  '<path d="M178 81 l11 7 l-11 7 z" fill="var(--primary)"/>' +
  '<rect x="190" y="70" width="38" height="36" rx="8" fill="var(--primary)"/>' +
  '<text x="209" y="93" text-anchor="middle" font-size="16" fill="#ffffff" font-family="inherit">=</text>'
);

/* --------------------------------------------- Analytics set (numbers) */

/** A scatter plot with a dashed trend line — positive correlation. */
export const scatterCorrelation = (function () {
  const pts = [[46, 118], [64, 108], [80, 112], [94, 96], [110, 92], [124, 84], [138, 74], [152, 78], [168, 58], [184, 52], [198, 44]];
  const dots = pts.map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.5" fill="var(--primary)" opacity="0.75"/>').join('');
  return svg(
    '<path d="M38 26 V132 H210" fill="none" stroke="var(--border)" stroke-width="2"/>' +
    '<line x1="44" y1="120" x2="200" y2="44" stroke="var(--primary)" stroke-width="2.5" stroke-dasharray="6 5" opacity="0.6"/>' +
    dots
  );
})();

/** Three dashed bubbles of dots — clusters of similar rows. */
export const clusters = (function () {
  function group(cx, cy, primary) {
    const c = primary ? 'var(--primary)' : 'var(--text-secondary)';
    let s = '<circle cx="' + cx + '" cy="' + cy + '" r="30" fill="' + c + '" opacity="0.1" stroke="' + c + '" stroke-width="1.5" stroke-dasharray="5 4"/>';
    [[-10, -6], [7, -10], [12, 7], [-6, 11], [2, 2]].forEach((d) => {
      s += '<circle cx="' + (cx + d[0]) + '" cy="' + (cy + d[1]) + '" r="4.5" fill="' + c + '" opacity="0.85"/>';
    });
    return s;
  }
  return svg(group(72, 56, true) + group(170, 62, false) + group(116, 116, true));
})();

/* -------------------------------------------------------- Validation set */

/** Three field rows tagged with success / warning / error badges. */
export const validationChecks = (function () {
  const rows = [
    { y: 42, color: 'var(--success)', icon: 'check' },
    { y: 80, color: 'var(--warning)', icon: 'warn' },
    { y: 118, color: 'var(--error)', icon: 'cross' },
  ];
  let out = '';
  rows.forEach((r) => {
    out += '<rect x="28" y="' + (r.y - 12) + '" width="150" height="24" rx="6" fill="var(--bg-subtle)" stroke="var(--border)" stroke-width="1.5"/>';
    out += '<rect x="38" y="' + (r.y - 4) + '" width="96" height="8" rx="4" fill="var(--text-secondary)" opacity="0.3"/>';
    out += '<circle cx="200" cy="' + r.y + '" r="14" fill="' + r.color + '"/>';
    if (r.icon === 'check') out += '<path d="M193 ' + r.y + ' l5 5 l10 -11" fill="none" stroke="#ffffff" stroke-width="2.5"/>';
    if (r.icon === 'warn') out += '<rect x="198.7" y="' + (r.y - 7) + '" width="2.6" height="9" rx="1.3" fill="#ffffff"/><circle cx="200" cy="' + (r.y + 6) + '" r="1.9" fill="#ffffff"/>';
    if (r.icon === 'cross') out += '<path d="M195 ' + (r.y - 5) + ' l10 10 M205 ' + (r.y - 5) + ' l-10 10" stroke="#ffffff" stroke-width="2.5"/>';
  });
  return svg(out);
})();

/* ----------------------------------------------------------- DataPot set */

/** Layered op-log sheets with a clock (atime) and a belief gauge. */
export const datapotTimeline = svg(
  '<g transform="rotate(-6 92 82)"><rect x="40" y="44" width="100" height="80" rx="10" fill="var(--bg-subtle)" stroke="var(--border)" stroke-width="2"/></g>' +
  '<rect x="44" y="40" width="100" height="80" rx="10" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
  [56, 72, 88, 104].map((y, i) =>
    '<circle cx="58" cy="' + y + '" r="4" fill="var(--primary)" opacity="' + (0.4 + i * 0.15) + '"/>' +
    '<rect x="70" y="' + (y - 4) + '" width="' + (54 - i * 6) + '" height="8" rx="4" fill="var(--text-secondary)" opacity="0.3"/>'
  ).join('') +
  '<circle cx="178" cy="62" r="22" fill="var(--bg-surface)" stroke="var(--primary)" stroke-width="2.5"/>' +
  '<path d="M178 48 V62 H190" fill="none" stroke="var(--primary)" stroke-width="2.5"/>' +
  '<rect x="150" y="98" width="56" height="14" rx="7" fill="var(--bg-subtle)" stroke="var(--border)" stroke-width="1.5"/>' +
  '<rect x="150" y="98" width="38" height="14" rx="7" fill="var(--primary)"/>'
);

/* ------------------------------------------------------------- Logic set */

/** A boolean expression tree: ∧ root over ∨ / ¬ nodes down to ✓ / ✗ leaves. */
export const logicTree = svg(
  '<path d="M106 52 L70 82 M134 52 L172 82" stroke="var(--border)" stroke-width="2"/>' +
  '<path d="M62 116 L46 132 M70 116 L90 132 M172 116 L172 132" stroke="var(--border)" stroke-width="2"/>' +
  '<circle cx="120" cy="38" r="20" fill="var(--primary)"/>' +
  '<text x="120" y="45" text-anchor="middle" font-size="18" fill="#ffffff" font-family="inherit">\u2227</text>' +
  '<circle cx="64" cy="98" r="18" fill="var(--primary)" opacity="0.16" stroke="var(--primary)" stroke-width="2"/>' +
  '<text x="64" y="105" text-anchor="middle" font-size="16" fill="var(--primary)" font-family="inherit">\u2228</text>' +
  '<circle cx="176" cy="98" r="18" fill="var(--primary)" opacity="0.16" stroke="var(--primary)" stroke-width="2"/>' +
  '<text x="176" y="105" text-anchor="middle" font-size="16" fill="var(--primary)" font-family="inherit">\u00ac</text>' +
  '<rect x="30" y="132" width="32" height="20" rx="5" fill="var(--success)"/>' +
  '<text x="46" y="146" text-anchor="middle" font-size="13" fill="#ffffff" font-family="inherit">\u2713</text>' +
  '<rect x="78" y="132" width="32" height="20" rx="5" fill="var(--error)"/>' +
  '<text x="94" y="146" text-anchor="middle" font-size="13" fill="#ffffff" font-family="inherit">\u2717</text>' +
  '<rect x="160" y="132" width="32" height="20" rx="5" fill="var(--success)"/>' +
  '<text x="176" y="146" text-anchor="middle" font-size="13" fill="#ffffff" font-family="inherit">\u2713</text>'
);

/* ------------------------------------------- Error propagation set */

/** Two measured points with error bars feeding a result with a larger bar. */
export const uncertaintyBars = (function () {
  function meas(cx, val, err, primary) {
    const c = primary ? 'var(--primary)' : 'var(--text-secondary)';
    return (
      '<line x1="' + cx + '" y1="' + (val - err) + '" x2="' + cx + '" y2="' + (val + err) + '" stroke="' + c + '" stroke-width="2.5"/>' +
      '<line x1="' + (cx - 8) + '" y1="' + (val - err) + '" x2="' + (cx + 8) + '" y2="' + (val - err) + '" stroke="' + c + '" stroke-width="2.5"/>' +
      '<line x1="' + (cx - 8) + '" y1="' + (val + err) + '" x2="' + (cx + 8) + '" y2="' + (val + err) + '" stroke="' + c + '" stroke-width="2.5"/>' +
      '<circle cx="' + cx + '" cy="' + val + '" r="5" fill="' + c + '"/>'
    );
  }
  return svg(
    '<path d="M40 24 V126 H210" fill="none" stroke="var(--border)" stroke-width="2"/>' +
    meas(72, 92, 22, false) +
    meas(116, 74, 16, false) +
    '<path d="M150 78 H176" stroke="var(--primary)" stroke-width="2.5"/>' +
    '<path d="M172 71 l11 7 l-11 7 z" fill="var(--primary)"/>' +
    meas(196, 70, 30, true) +
    '<text x="196" y="150" text-anchor="middle" font-size="14" fill="var(--primary)" font-family="inherit">\u00b1</text>'
  );
})();

/* ----------------------------------------- Challenge / group lead slides ----
 * Topic-specific art for the "desafio" (challenge) and "grupo" (group) method
 * variants. Each challenge pairs the topic's own glyph with a goal flag; each
 * group pairs it with collaborating figures. Same tokens, no language text.
 */

/* --- Relation Builder basics: table --- */

/** A typed table beside a goal flag — sort/filter challenges. */
export const tableChallenge = svg(
  '<rect x="22" y="34" width="150" height="96" rx="10" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
  '<path d="M22 46 a10 10 0 0 1 10 -12 h130 a10 10 0 0 1 10 12 v10 h-150 z" fill="var(--primary)"/>' +
  [70, 90, 110].map((y) => '<line x1="22" y1="' + y + '" x2="172" y2="' + y + '" stroke="var(--border)" stroke-width="1.5"/>').join('') +
  '<line x1="92" y1="56" x2="92" y2="130" stroke="var(--border)" stroke-width="1.5"/>' +
  [66, 86, 106].map((y) =>
    '<rect x="32" y="' + (y - 3) + '" width="42" height="7" rx="3.5" fill="var(--text-secondary)" opacity="0.3"/>' +
    '<rect x="102" y="' + (y - 3) + '" width="40" height="7" rx="3.5" fill="var(--primary)" opacity="0.4"/>'
  ).join('') +
  flag(200, 124)
);

/** A category-split table under three figures — group ownership by category. */
export const tableTeam = svg(
  person(56, 28, false) + person(120, 22, true) + person(184, 28, false) +
  '<rect x="26" y="76" width="188" height="58" rx="10" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
  '<rect x="34" y="84" width="54" height="42" rx="6" fill="var(--primary)" opacity="0.2"/>' +
  '<rect x="93" y="84" width="54" height="42" rx="6" fill="var(--primary)" opacity="0.38"/>' +
  '<rect x="152" y="84" width="54" height="42" rx="6" fill="var(--primary)" opacity="0.56"/>'
);

/* --- Advanced views: pivot / analysis / access --- */

/** A pivot cross-tab beside a goal flag — advanced-view challenges. */
export const pivotChallenge = svg(
  '<rect x="22" y="34" width="150" height="96" rx="10" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
  '<path d="M22 46 a10 10 0 0 1 10 -12 h130 a10 10 0 0 1 10 12 v8 h-150 z" fill="var(--primary)"/>' +
  '<rect x="140" y="54" width="32" height="76" fill="var(--primary)" opacity="0.16"/>' +
  '<rect x="22" y="112" width="150" height="18" fill="var(--primary)" opacity="0.16"/>' +
  [70, 90, 112].map((y) => '<line x1="22" y1="' + y + '" x2="172" y2="' + y + '" stroke="var(--border)" stroke-width="1.5"/>').join('') +
  [80, 110, 140].map((x) => '<line x1="' + x + '" y1="54" x2="' + x + '" y2="130" stroke="var(--border)" stroke-width="1.5"/>').join('') +
  flag(200, 124)
);

/** Three mini-view tiles (table / pivot / cards) each topped by a figure. */
export const viewsTeam = svg(
  person(50, 24, false) + person(120, 18, true) + person(190, 24, false) +
  '<rect x="22" y="68" width="58" height="62" rx="8" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
  '<path d="M22 78 a8 8 0 0 1 8 -10 h42 a8 8 0 0 1 8 10 v4 h-58 z" fill="var(--primary)"/>' +
  [92, 104, 116].map((y) => '<line x1="28" y1="' + y + '" x2="74" y2="' + y + '" stroke="var(--border)" stroke-width="1.5"/>').join('') +
  '<rect x="91" y="68" width="58" height="62" rx="8" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
  '<line x1="120" y1="74" x2="120" y2="124" stroke="var(--border)" stroke-width="1.5"/>' +
  '<line x1="91" y1="100" x2="149" y2="100" stroke="var(--border)" stroke-width="1.5"/>' +
  '<rect x="122" y="102" width="25" height="22" fill="var(--primary)" opacity="0.25"/>' +
  '<rect x="160" y="68" width="58" height="62" rx="8" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
  '<rect x="166" y="76" width="46" height="22" rx="5" fill="var(--primary)" opacity="0.2"/>' +
  '<rect x="166" y="102" width="46" height="22" rx="5" fill="var(--primary)" opacity="0.36"/>'
);

/* --- Formulas / derived columns --- */

/** An ƒx node computing a result, with a goal flag — formula challenges. */
export const formulaChallenge = svg(
  '<rect x="22" y="62" width="38" height="34" rx="8" fill="var(--bg-subtle)" stroke="var(--border)" stroke-width="2"/>' +
  '<text x="41" y="84" text-anchor="middle" font-size="15" fill="var(--text-secondary)" font-family="inherit">a</text>' +
  '<path d="M60 79 H88" stroke="var(--border)" stroke-width="2"/>' +
  '<circle cx="112" cy="79" r="24" fill="var(--primary)" opacity="0.15" stroke="var(--primary)" stroke-width="2"/>' +
  '<text x="112" y="86" text-anchor="middle" font-size="20" fill="var(--primary)" font-family="inherit" font-style="italic">\u0192x</text>' +
  '<path d="M136 79 H164" stroke="var(--primary)" stroke-width="3"/>' +
  '<path d="M160 72 l11 7 l-11 7 z" fill="var(--primary)"/>' +
  '<rect x="174" y="62" width="40" height="34" rx="8" fill="var(--primary)"/>' +
  '<text x="194" y="85" text-anchor="middle" font-size="16" fill="#ffffff" font-family="inherit">=</text>' +
  flag(194, 62)
);

/** A budget bar split into three parts under three figures, totalled by Σ. */
export const formulaTeam = svg(
  person(56, 26, false) + person(120, 20, true) + person(184, 26, false) +
  '<rect x="30" y="74" width="180" height="36" rx="9" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
  '<rect x="36" y="80" width="52" height="24" rx="5" fill="var(--primary)" opacity="0.25"/>' +
  '<rect x="94" y="80" width="52" height="24" rx="5" fill="var(--primary)" opacity="0.42"/>' +
  '<rect x="152" y="80" width="52" height="24" rx="5" fill="var(--primary)" opacity="0.6"/>' +
  '<text x="120" y="132" text-anchor="middle" font-size="17" fill="var(--primary)" font-family="inherit">\u03a3</text>'
);

/* --- Analytics: scatter / clusters --- */

/** A scatter plot under a magnifier — investigate one question about the data. */
export const analyticsChallenge = svg(
  '<path d="M36 26 V130 H208" fill="none" stroke="var(--border)" stroke-width="2"/>' +
  [[54, 116], [72, 108], [90, 110], [106, 98], [122, 92], [138, 100], [154, 84]].map(
    (p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.5" fill="var(--primary)" opacity="0.7"/>'
  ).join('') +
  '<circle cx="170" cy="70" r="26" fill="var(--bg-surface)" fill-opacity="0.5" stroke="var(--primary)" stroke-width="4.5"/>' +
  '<circle cx="170" cy="70" r="4.5" fill="var(--primary)"/>' +
  '<circle cx="180" cy="62" r="4.5" fill="var(--primary)"/>' +
  '<circle cx="161" cy="78" r="4.5" fill="var(--primary)"/>' +
  '<line x1="189" y1="89" x2="208" y2="108" stroke="var(--primary)" stroke-width="6"/>'
);

/** A scatter with a trend line, flanked by three figures investigating it. */
export const analyticsTeam = svg(
  person(56, 24, false) + person(120, 18, true) + person(184, 24, false) +
  '<path d="M40 70 V134 H208" fill="none" stroke="var(--border)" stroke-width="2"/>' +
  [[54, 126], [72, 120], [90, 122], [106, 112], [122, 106], [138, 112], [156, 98], [174, 102], [190, 88]].map(
    (p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.8" fill="var(--primary)" opacity="0.7"/>'
  ).join('') +
  '<line x1="48" y1="128" x2="196" y2="90" stroke="var(--primary)" stroke-width="2" stroke-dasharray="6 5" opacity="0.55"/>'
);

/* --- Validation rules --- */

/** A field row carrying a success badge, beside a goal flag — rule challenges. */
export const validationChallenge = svg(
  '<rect x="28" y="56" width="150" height="48" rx="10" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="2"/>' +
  '<rect x="40" y="66" width="64" height="9" rx="4.5" fill="var(--text-secondary)" opacity="0.35"/>' +
  '<rect x="40" y="84" width="92" height="9" rx="4.5" fill="var(--primary)" opacity="0.4"/>' +
  '<circle cx="156" cy="80" r="15" fill="var(--success)"/>' +
  '<path d="M148 80 l5 5 l11 -12" fill="none" stroke="#ffffff" stroke-width="2.6"/>' +
  flag(204, 104)
);

/** Three field rows, each with an owner avatar and a rule badge. */
export const validationTeam = svg(
  [42, 80, 118].map((y) =>
    avatar(40, y) +
    '<rect x="58" y="' + (y - 14) + '" width="120" height="28" rx="7" fill="var(--bg-surface)" stroke="var(--border)" stroke-width="1.5"/>' +
    '<rect x="68" y="' + (y - 4) + '" width="74" height="8" rx="4" fill="var(--text-secondary)" opacity="0.3"/>' +
    '<circle cx="194" cy="' + y + '" r="11" fill="var(--primary)"/>' +
    '<path d="M188 ' + y + ' l4 4 l9 -10" fill="none" stroke="#ffffff" stroke-width="2.2"/>'
  ).join('')
);

/* --- DataPot epistemic layer --- */

/** A belief gauge (truth ✓ … falsehood ✗) with a marker driven toward a flag. */
export const datapotChallenge = svg(
  '<rect x="36" y="76" width="168" height="20" rx="10" fill="var(--bg-subtle)" stroke="var(--border)" stroke-width="1.5"/>' +
  '<rect x="36" y="76" width="108" height="20" rx="10" fill="var(--primary)"/>' +
  '<path d="M48 86 l4 4 l8 -9" fill="none" stroke="#ffffff" stroke-width="2.4"/>' +
  '<path d="M182 81 l9 9 m0 -9 l-9 9" stroke="var(--text-secondary)" stroke-width="2.4"/>' +
  '<circle cx="144" cy="86" r="13" fill="var(--bg-surface)" stroke="var(--primary)" stroke-width="3"/>' +
  flag(144, 76)
);

/** Two figures facing off across confirm (✓) and refute (✗) badges. */
export const datapotTeam = svg(
  person(64, 72, true) + person(176, 72, false) +
  '<path d="M120 64 v18" stroke="var(--border)" stroke-width="2" stroke-dasharray="4 4"/>' +
  '<circle cx="104" cy="46" r="15" fill="var(--success)"/>' +
  '<path d="M97 46 l5 5 l11 -12" fill="none" stroke="#ffffff" stroke-width="2.5"/>' +
  '<circle cx="136" cy="46" r="15" fill="var(--error)"/>' +
  '<path d="M130 40 l12 12 m0 -12 l-12 12" stroke="#ffffff" stroke-width="2.5"/>'
);

/* --- Logic builder --- */

/** A boolean gate tree (∧ over ∨ / ¬) beside a goal flag — rule challenges. */
export const logicChallenge = svg(
  '<path d="M104 54 L74 84 M136 54 L166 84" stroke="var(--border)" stroke-width="2"/>' +
  '<circle cx="120" cy="42" r="20" fill="var(--primary)"/>' +
  '<text x="120" y="49" text-anchor="middle" font-size="18" fill="#ffffff" font-family="inherit">\u2227</text>' +
  '<circle cx="66" cy="98" r="18" fill="var(--primary)" opacity="0.16" stroke="var(--primary)" stroke-width="2"/>' +
  '<text x="66" y="105" text-anchor="middle" font-size="16" fill="var(--primary)" font-family="inherit">\u2228</text>' +
  '<circle cx="174" cy="98" r="18" fill="var(--primary)" opacity="0.16" stroke="var(--primary)" stroke-width="2"/>' +
  '<text x="174" y="105" text-anchor="middle" font-size="16" fill="var(--primary)" font-family="inherit">\u00ac</text>' +
  flag(208, 126)
);

/** Three figures, each holding one operator (∨ / ∧ / ¬) of a compound rule. */
export const logicTeam = svg(
  person(56, 72, false) + person(120, 66, true) + person(184, 72, false) +
  '<circle cx="56" cy="36" r="14" fill="var(--primary)" opacity="0.16" stroke="var(--primary)" stroke-width="2"/>' +
  '<text x="56" y="42" text-anchor="middle" font-size="14" fill="var(--primary)" font-family="inherit">\u2228</text>' +
  '<circle cx="120" cy="30" r="14" fill="var(--primary)"/>' +
  '<text x="120" y="36" text-anchor="middle" font-size="14" fill="#ffffff" font-family="inherit">\u2227</text>' +
  '<circle cx="184" cy="36" r="14" fill="var(--primary)" opacity="0.16" stroke="var(--primary)" stroke-width="2"/>' +
  '<text x="184" y="42" text-anchor="middle" font-size="14" fill="var(--primary)" font-family="inherit">\u00ac</text>'
);

/* --- Error propagation --- */

/** An input measurement propagating into a wider result, with a goal flag. */
export const errorChallenge = svg(
  '<path d="M36 24 V124 H206" fill="none" stroke="var(--border)" stroke-width="2"/>' +
  errorBar(76, 86, 22, false) +
  '<path d="M104 84 H140" stroke="var(--primary)" stroke-width="2.5"/>' +
  '<path d="M136 77 l11 7 l-11 7 z" fill="var(--primary)"/>' +
  errorBar(172, 80, 30, true) +
  flag(172, 44)
);

/** Several measurements with error bars under three figures — one formula each. */
export const errorTeam = svg(
  person(60, 26, false) + person(120, 20, true) + person(180, 26, false) +
  '<path d="M36 72 V134 H210" fill="none" stroke="var(--border)" stroke-width="2"/>' +
  errorBar(72, 110, 18, false) +
  errorBar(116, 102, 22, false) +
  errorBar(160, 96, 16, false) +
  errorBar(196, 100, 26, true)
);

/**
 * Map of every illustration, keyed by name (handy for tooling/validation).
 * @type {Object<string,string>}
 */
export const ILLUSTRATIONS = {
  dataTable,
  sortFilter,
  keyboardKeys,
  searchGlass,
  transliterate,
  keyboardTeam,
  calendarGrid,
  drilldown,
  multiCalendar,
  agendaTeam,
  pivotTable,
  accessControl,
  formulaFlow,
  scatterCorrelation,
  clusters,
  validationChecks,
  datapotTimeline,
  logicTree,
  uncertaintyBars,
  tableChallenge,
  tableTeam,
  pivotChallenge,
  viewsTeam,
  formulaChallenge,
  formulaTeam,
  analyticsChallenge,
  analyticsTeam,
  validationChallenge,
  validationTeam,
  datapotChallenge,
  datapotTeam,
  logicChallenge,
  logicTeam,
  errorChallenge,
  errorTeam,
};
