// ─── Constants & Defaults ─────────────────────────────────────────────
// Central registry of application-wide constants, default configurations, and reference data.
// Consumed by virtually every module in the application: relation-builder.js, integrity.js,
// structure.js, row-operations.js, cell-renderers.js, demo.js, schema.js, and more.
//
// Registry gaps / issues found during inspection:
// 1. COLUMN_TYPES is a legacy list (id, boolean, string, textarea, int, float, date, datetime,
//    time, relation, select, color) that does not cover the full ATT_KIND_MAP. It appears unused
//    or only partially used — consider deprecating or expanding.
// 2. ATT_KIND_MAP maps kind identifiers to internal type tokens. Many entries map to themselves
//    (e.g., 'group' → 'group'). The map serves as an exhaustive registry of all supported kinds
//    including mathematical/logical expression kinds. All ATT_KIND_MAP entries should have
//    corresponding translation keys in relation-translations.js.
// 3. DEFAULT_ATT contains all attribute-level defaults. Every property here should also appear
//    in KNOWN_ATT_KEYS (integrity.js) for validation. Kind-specific sub-config objects
//    (number, tabsheet, object, html, button, qr_code, gps, credit_card, bank_account, regexp,
//    guid, ulid, group) are stored at runtime on the attribute but not in DEFAULT_ATT itself —
//    they are initialized on demand.
// 4. DEFAULT_REL_OPTIONS.order.Coluna_Order uses mixed Portuguese/English naming — consider
//    renaming for consistency.
// 5. EXPRESSION_OPERATOR_REGISTRY duplicates `not_contained_in` and `not_strictly_contained_in`
//    both using infix '⊄' — the latter should likely be '⊄' vs '⊊' for strict non-containment.
// 6. `modulus` is registered in ATT_KIND_MAP (alongside NUMERIC_EXPRESSION_KINDS and
//    EXPRESSION_OPERATOR_REGISTRY) so it can be selected as an attribute kind in the UI
//    and participate in expression validation and rendering.
//
// Canonical type registry: ATT_KIND_MAP is the raw data table (kind identifier → internal
// type token). The canonical *accessor* layer lives in `core/kind-registry.js`, which
// imports ATT_KIND_MAP and layers per-kind capabilities (render/edit/validate/calculate)
// plus the specialized operation definitions (guid, isbn, …) on top. Consumers should
// prefer kind-registry's getAllKinds()/resolveKindType()/getKindCapabilities() rather than
// reading ATT_KIND_MAP directly, so there is a single source of truth for kind metadata.

/**
 * @constant {string[]} ALL_FILES_JS
 * Complete registry of all JavaScript source files in `client/src/`.
 * Used by the Structure view's file browser, code inspection tools, and file-listing utilities.
 * Each entry is a relative path from `client/src/`.
 * Must be kept in sync with actual files on disk — missing entries cause files to be invisible
 * in the Structure view file listing.
 */
export const ALL_FILES_JS = [
  'relation-builder.js',
  'relation-translations.js',
  'relation-agenda.js',
  'touch-tooltip.js',
  'virtual-keyboard.js',
  'calendar-engine.js',
  'entities_as_json.js',
  'dictionaries.js',
  'unicode-data.js',
  'core/constants.js',
  'core/state.js',
  'core/utils.js',
  'core/color-harmony.js',
  'core/kind-registry.js',
  'core/logger.js',
  'core/validation.js',
  'core/field-validation.js',
  'core/rbac.js',
  'core/math-analysis.js',
  'core/hierarchy.js',
  'core/associations.js',
  'core/lookups.js',
  'core/pointers.js',
  'core/audit.js',
  'core/options.js',
  'core/statistics.js',
  'core/demo.js',
  'core/filtering.js',
  'core/sorting.js',
  'core/manual-order.js',
  'core/conditional.js',
  'ui/color-wheel.js',
  'ui/charts.js',
  'ui/menu-engine.js',
  'ui/theme-manager.js',
  'ui/advanced-search.js',
  'ui/column-menu.js',
  'ui/row-operations.js',
  'ui/selection-dialogs.js',
  'ui/multi-operations.js',
  'ui/cell-renderers.js',
  'ui/cell-editors.js',
  'ui/accordion.js',
  'views/pivot.js',
  'views/correlation.js',
  'views/clustering.js',
  'views/matrix.js',
  'views/ai.js',
  'views/saved.js',
  'views/structure.js',
  'views/structurepot-view.js',
  'views/cards.js',
  'kinds/expression.js',
  'kinds/multi-kind.js',
  'kinds/guid.js',
  'kinds/ulid.js',
  'kinds/credit-card.js',
  'kinds/bank-account.js',
  'kinds/isbn.js',
  'kinds/regexp.js',
  'kinds/fid.js',
  'data/export.js',
  'data/import.js',
  'data/integrity.js',
  'data/parsers.js',
  'data/schema.js',
  'data/actionpot.js',
  'data/structurepot.js',
  'schema/schema-thing.js',
  'schema/schema-action.js',
  'schema/schema-biochementity.js',
  'schema/schema-creativework.js',
  'schema/schema-event.js',
  'schema/schema-intangible.js',
  'schema/schema-medicalentity.js',
  'schema/schema-organization.js',
  'schema/schema-person.js',
  'schema/schema-place.js',
  'schema/schema-product.js',
  'schema/schema-taxon.js',
  'schema/schema-registry.js',
  'core/inheritance.js',
  'core/templates.js',
  'ui/schema-nav.js',
  'ui/cdm-menu.js',
  'cdm/cdm-entities.js',
  'cdm/cdm-entities-common.js',
  'cdm/cdm-i18n.js',
  'cdm/cdm-i18n-common.js',
  'agenda.js',
  'code-editor.js',
  'experiment-calc.js',
  'logic-builder.js',
  'lib/error-utils.js',
];

/**
 * @constant {string[]} ALL_FILES_CSS
 * Complete registry of all CSS source files in `client/src/`.
 * Used by the Structure view's file browser and theme management utilities.
 * Each entry is a relative path from `client/src/`.
 * Must be kept in sync with actual CSS files on disk.
 */
export const ALL_FILES_CSS = [
  'styles.css',
  'css/tokens.css',
  'css/surfaces.css',
  'css/relation.css',
  'css/relation-table.css',
  'css/relation-nav.css',
  'css/relation-table-core.css',
  'css/relation-pagination.css',
  'css/relation-column-menu.css',
  'css/relation-stats.css',
  'css/relation-row-ops.css',
  'css/relation-ai.css',
  'css/relation-cards.css',
  'css/relation-theme-picker.css',
  'css/relation-views.css',
  'css/relation-instance.css',
  'css/relation-help.css',
  'css/relation-search.css',
  'css/relation-mobile.css',
  'css/relation-options.css',
  'css/relation-widgets.css',
  'css/relation-colors.css',
  'css/relation-agenda.css',
  'css/relation-kinds.css',
  'css/relation-menu-engine.css',
  'css/relation-cdm.css',
  'css/relation-rbac.css',
  'css/relation-dark.css',
  'css/virtual-keyboard.css',
];

/**
 * @constant {Array<{id: string, label: Object}>} VISUAL_STYLES
 * Available visual style presets for the relation table UI.
 * Each style adjusts spacing, font, and contrast characteristics.
 * Labels are i18n objects with keys for pt, en, es, fr, it, de.
 * Consumed by theme-manager.js and the options panel in relation-builder.js.
 */
export const VISUAL_STYLES = [
  { id: 'default', label: { pt: 'Padrão', en: 'Default', es: 'Estándar', fr: 'Standard', it: 'Standard', de: 'Standard' } },
  { id: 'compact', label: { pt: 'Compacto', en: 'Compact', es: 'Compacto', fr: 'Compact', it: 'Compatto', de: 'Kompakt' } },
  { id: 'soft', label: { pt: 'Suave', en: 'Soft', es: 'Suave', fr: 'Doux', it: 'Morbido', de: 'Weich' } },
  { id: 'high-contrast', label: { pt: 'Alto Contraste', en: 'High Contrast', es: 'Alto Contraste', fr: 'Haut Contraste', it: 'Alto Contrasto', de: 'Hoher Kontrast' } },
  { id: 'spacious', label: { pt: 'Espaçoso', en: 'Spacious', es: 'Espacioso', fr: 'Spacieux', it: 'Spazioso', de: 'Geräumig' } },
  { id: 'monospace', label: { pt: 'Monoespaçado', en: 'Monospace', es: 'Monoespaciado', fr: 'Monospace', it: 'Monospaziato', de: 'Monospace' } },
];

/**
 * @constant {Array<{group: string, groupLabel: Object, themes: Array}>} VISUAL_THEMES
 * Grouped color theme definitions for the relation table UI.
 * Organized by category (colors, seasons, mood). Each theme specifies a color harmony
 * strategy (analogous, triadic, split-complementary, compound, shades) and a palette of
 * 5 base colors. Consumed by theme-manager.js and color-harmony.js for palette generation.
 */
export const VISUAL_THEMES = [
  {
    group: 'colors',
    groupLabel: { pt: 'Cores', en: 'Colors', es: 'Colores', fr: 'Couleurs', it: 'Colori', de: 'Farben' },
    themes: [
      { id: 'warm', label: { pt: 'Quente', en: 'Warm', es: 'Cálido', fr: 'Chaud', it: 'Caldo', de: 'Warm' }, strategy: 'analogous', colors: ['#d97706', '#ea580c', '#dc2626', '#ca8a04', '#92400e'] },
      { id: 'cool', label: { pt: 'Frio', en: 'Cool', es: 'Frío', fr: 'Froid', it: 'Freddo', de: 'Kühl' }, strategy: 'triadic', colors: ['#4f46e5', '#0d9488', '#dc2626', '#7c3aed', '#0284c7'] },
      { id: 'ocean', label: { pt: 'Oceano', en: 'Ocean', es: 'Océano', fr: 'Océan', it: 'Oceano', de: 'Ozean' }, strategy: 'analogous', colors: ['#0ea5e9', '#0891b2', '#2563eb', '#06b6d4', '#6366f1'] },
      { id: 'forest', label: { pt: 'Floresta', en: 'Forest', es: 'Bosque', fr: 'Forêt', it: 'Foresta', de: 'Wald' }, strategy: 'split-complementary', colors: ['#16a34a', '#b45309', '#7c3aed', '#0d9488', '#ca8a04'] },
      { id: 'rose', label: { pt: 'Rosa', en: 'Rose', es: 'Rosa', fr: 'Rose', it: 'Rosa', de: 'Rosa' }, strategy: 'compound', colors: ['#e11d48', '#be185d', '#7c3aed', '#ea580c', '#0891b2'] },
      { id: 'violet', label: { pt: 'Violeta', en: 'Violet', es: 'Violeta', fr: 'Violet', it: 'Viola', de: 'Violett' }, strategy: 'triadic', colors: ['#7c3aed', '#0d9488', '#d97706', '#ec4899', '#2563eb'] },
      { id: 'slate', label: { pt: 'Ardósia', en: 'Slate', es: 'Pizarra', fr: 'Ardoise', it: 'Ardesia', de: 'Schiefer' }, strategy: 'shades', colors: ['#475569', '#64748b', '#334155', '#94a3b8', '#1e293b'] },
    ]
  },
  {
    group: 'seasons',
    groupLabel: { pt: 'Estações', en: 'Seasons', es: 'Estaciones', fr: 'Saisons', it: 'Stagioni', de: 'Jahreszeiten' },
    themes: [
      { id: 'spring', label: { pt: 'Primavera', en: 'Spring', es: 'Primavera', fr: 'Printemps', it: 'Primavera', de: 'Frühling' }, strategy: 'analogous', colors: ['#10b981', '#ec4899', '#a855f7', '#84cc16', '#06b6d4'] },
      { id: 'summer', label: { pt: 'Verão', en: 'Summer', es: 'Verano', fr: 'Été', it: 'Estate', de: 'Sommer' }, strategy: 'split-complementary', colors: ['#f97316', '#06b6d4', '#eab308', '#ef4444', '#0ea5e9'] },
      { id: 'autumn', label: { pt: 'Outono', en: 'Autumn', es: 'Otoño', fr: 'Automne', it: 'Autunno', de: 'Herbst' }, strategy: 'analogous', colors: ['#b45309', '#92400e', '#991b1b', '#854d0e', '#65a30d'] },
      { id: 'winter', label: { pt: 'Inverno', en: 'Winter', es: 'Invierno', fr: 'Hiver', it: 'Inverno', de: 'Winter' }, strategy: 'split-complementary', colors: ['#06b6d4', '#6366f1', '#8b5cf6', '#0ea5e9', '#94a3b8'] },
    ]
  },
  {
    group: 'mood',
    groupLabel: { pt: 'Atmosfera', en: 'Mood', es: 'Ambiente', fr: 'Ambiance', it: 'Atmosfera', de: 'Stimmung' },
    themes: [
      { id: 'zen', label: { pt: 'Zen', en: 'Zen', es: 'Zen', fr: 'Zen', it: 'Zen', de: 'Zen' }, strategy: 'shades', colors: ['#6b7280', '#78866b', '#8b7355', '#5b7a8a', '#9ca3af'] },
      { id: 'retro', label: { pt: 'Retro', en: 'Retro', es: 'Retro', fr: 'Rétro', it: 'Retrò', de: 'Retro' }, strategy: 'compound', colors: ['#a16207', '#166534', '#0e7490', '#c2410c', '#a21caf'] },
    ]
  },
];

/**
 * @constant {number[]} FONT_SCALE_STEPS
 * Available font scale percentages for UI zoom control.
 * Consumed by theme-manager.js font size picker.
 */
export const FONT_SCALE_STEPS = [75, 85, 90, 95, 100, 105, 110, 120, 130, 150];

/**
 * @constant {number} FONT_SCALE_DEFAULT
 * Default font scale percentage (100% = base size). Used as initial value for font scaling.
 */
export const FONT_SCALE_DEFAULT = 100;

/**
 * @constant {string[]} COLUMN_TYPES
 * Legacy list of basic column types. Does NOT cover the full range of ATT_KIND_MAP kinds.
 * Appears to be a holdover from an earlier version of the schema — many newer kinds
 * (group, pointer, lookup, expression kinds, etc.) are absent.
 * Consider deprecating in favor of ATT_KIND_MAP keys.
 * Consumed by: parsers.js column type detection (limited usage).
 */
export const COLUMN_TYPES = ['id', 'boolean', 'string', 'textarea', 'int', 'float', 'date', 'datetime', 'time', 'relation', 'select', 'color'];

/**
 * @constant {Object<string, string>} ALL_LANGUAGES
 * Complete map of ISO 639-1 language codes to their native language names.
 * The first 6 entries (pt, en, es, fr, it, de) are the primary supported languages
 * for the application UI. The remaining entries support i18n attribute values and
 * the virtual keyboard's language selector.
 * Consumed by: relation-translations.js, virtual-keyboard.js, i18n kind rendering,
 * structure.js language pickers, and export modules.
 */
export const ALL_LANGUAGES = {
  pt: 'Português', en: 'English', es: 'Español', fr: 'Français', it: 'Italiano', de: 'Deutsch',
  af: 'Afrikaans', ak: 'Akan', am: 'አማርኛ', an: 'Aragonés', ar: 'العربية', as: 'অসমীয়া',
  ay: 'Aymar aru', az: 'Azərbaycan', ba: 'Башҡортса', be: 'Беларуская', bg: 'Български',
  bh: 'भोजपुरी', bi: 'Bislama', bm: 'Bamanankan', bn: 'বাংলা', bo: 'བོད་སྐད',
  br: 'Brezhoneg', bs: 'Bosanski', ca: 'Català', ce: 'Нохчийн', co: 'Corsu',
  cs: 'Čeština', cu: 'Словѣньскъ', cv: 'Чӑвашла', cy: 'Cymraeg', da: 'Dansk',
  dv: 'ދިވެހި', dz: 'རྫོང་ཁ', ee: 'Eʋegbe', el: 'Ελληνικά', eo: 'Esperanto',
  et: 'Eesti', eu: 'Euskara', fa: 'فارسی', ff: 'Fulfulde', fi: 'Suomi',
  fj: 'Vosa Vakaviti', fo: 'Føroyskt', fy: 'Frysk', ga: 'Gaeilge', gd: 'Gàidhlig',
  gl: 'Galego', gn: 'Avañeʼẽ', gu: 'ગુજરાતી', gv: 'Gaelg', ha: 'Hausa',
  he: 'עברית', hi: 'हिन्दी', ho: 'Hiri Motu', hr: 'Hrvatski', ht: 'Kreyòl ayisyen',
  hu: 'Magyar', hy: 'Հայերեն', hz: 'Otjiherero', ia: 'Interlingua', id: 'Bahasa Indonesia',
  ie: 'Interlingue', ig: 'Igbo', ii: 'ꆈꌠ꒿', ik: 'Iñupiaq', io: 'Ido',
  is: 'Íslenska', ja: '日本語', jv: 'Basa Jawa', ka: 'ქართული', kg: 'KiKongo',
  ki: 'Gĩkũyũ', kj: 'Kuanyama', kk: 'Қазақша', kl: 'Kalaallisut', km: 'ភាសាខ្មែរ',
  kn: 'ಕನ್ನಡ', ko: '한국어', kr: 'Kanuri', ks: 'कॉशुर', ku: 'Kurdî',
  kv: 'Коми', kw: 'Kernewek', ky: 'Кыргызча', la: 'Latina', lb: 'Lëtzebuergesch',
  lg: 'Luganda', li: 'Limburgs', ln: 'Lingála', lo: 'ລາວ', lt: 'Lietuvių',
  lu: 'Tshiluba', lv: 'Latviešu', mg: 'Malagasy', mh: 'Kajin M̧ajeļ', mi: 'Te Reo Māori',
  mk: 'Македонски', ml: 'മലയാളം', mn: 'Монгол', mr: 'मराठी', ms: 'Bahasa Melayu',
  mt: 'Malti', my: 'ဗမာစာ', na: 'Dorerin Naoero', nb: 'Norsk bokmål', nd: 'isiNdebele',
  ne: 'नेपाली', ng: 'Owambo', nl: 'Nederlands', nn: 'Norsk nynorsk', no: 'Norsk',
  nr: 'isiNdebele', nv: 'Diné bizaad', ny: 'Chichewa', oc: 'Occitan', oj: 'ᐊᓂᔑᓈᐯᒧᐎᓐ',
  om: 'Afaan Oromoo', or: 'ଓଡ଼ିଆ', os: 'Ирон æвзаг', pa: 'ਪੰਜਾਬੀ', pi: 'पालि',
  pl: 'Polski', ps: 'پښتو', qu: 'Runa Simi', rm: 'Rumantsch', rn: 'Ikirundi',
  ro: 'Română', ru: 'Русский', rw: 'Ikinyarwanda', sa: 'संस्कृतम्', sc: 'Sardu',
  sd: 'سنڌي', se: 'Davvisámegiella', sg: 'Sängö', si: 'සිංහල', sk: 'Slovenčina',
  sl: 'Slovenščina', sm: 'Gagana Samoa', sn: 'chiShona', so: 'Soomaali', sq: 'Shqip',
  sr: 'Српски', ss: 'SiSwati', st: 'Sesotho', su: 'Basa Sunda', sv: 'Svenska',
  sw: 'Kiswahili', ta: 'தமிழ்', te: 'తెలుగు', tg: 'Тоҷикӣ', th: 'ไทย',
  ti: 'ትግርኛ', tk: 'Türkmençe', tl: 'Tagalog', tn: 'Setswana', to: 'Lea faka-Tonga',
  tr: 'Türkçe', ts: 'Xitsonga', tt: 'Татарча', tw: 'Twi', ty: 'Reo Tahiti',
  ug: 'ئۇيغۇرچە', uk: 'Українська', ur: 'اردو', uz: 'Oʻzbekcha', ve: 'Tshivenḓa',
  vi: 'Tiếng Việt', vo: 'Volapük', wa: 'Walon', wo: 'Wolof', xh: 'isiXhosa',
  yi: 'ייִדיש', yo: 'Yorùbá', za: 'Saɯ cueŋƅ', zh: '中文', zu: 'isiZulu'
};

/**
 * Reads the recommended-field flag from current and legacy relation models.
 * New and normalized schemas use `recommended`; `recomended` remains read-only
 * compatibility for older saved data.
 */
export function isAttributeRecommended(att) {
  return !!(att && (att.recommended !== undefined ? att.recommended : att.recomended));
}

/**
 * Returns a canonical attribute config, migrating the legacy misspelling.
 * The legacy property is deliberately not written back to saved models.
 */
export function canonicalizeRecommendedAttribute(att) {
  if (!att || typeof att !== 'object' || Array.isArray(att)) return att;
  const canonical = { ...att };
  if (canonical.recommended === undefined && canonical.recomended !== undefined) {
    canonical.recommended = canonical.recomended;
  }
  delete canonical.recomended;
  return canonical;
}

/**
 * @constant {Object<string, string>} ATT_KIND_MAP
 * Exhaustive mapping of attribute kind identifiers to their internal type tokens.
 * Serves as the canonical registry of all supported attribute kinds in the system.
 * Categories include:
 *   - Basic data types: text, checkbox, color, date, number, password, etc.
 *   - Rich types: media/file, textarea, html, i18n, code
 *   - Relational: association, pointer, lookup
 *   - UI-only: group, button, tabsheet, range
 *   - Multi-value variants: multi_text, multi_string, multi_int, etc.
 *   - Identifiers: guid, ulid, fid, isbn, credit_card, bank_account, regular_expression
 *   - Mathematical expressions: all numeric, logical, set-theory, and algebraic operators
 *   - Audit: created_by, last_modified_by, created_when, last_modified_when
 * Consumed by: kind-registry.js (kind resolution), cell-renderers.js, cell-editors.js,
 * row-operations.js, structure.js, demo.js, and virtually all rendering/editing modules.
 * Note: Many entries self-map (e.g., 'group' → 'group') while some normalize
 * (e.g., 'checkbox' → 'boolean', 'association' → 'relation').
 */
export const ATT_KIND_MAP = {
  'text': 'string',
  'checkbox': 'boolean',
  'color': 'color',
  'date': 'date',
  'number': 'number',
  'password': 'password',
  'media': 'file',
  'file': 'file',
  'radio_button': 'radio',
  'association': 'relation',
  'search': 'search',
  'select': 'select',
  'textarea': 'textarea',
  'range': 'range',
  'button': 'button',
  'gps': 'gps',
  'html': 'html',
  'lookup': 'lookup',
  'derived': 'derived',
  'multi_text': 'multi_text',
  'multi_string': 'multi_string',
  'multi_int': 'multi_int',
  'multi_float': 'multi_float',
  'multi_boolean': 'multi_boolean',
  'multi_date': 'multi_date',
  'multi_datetime': 'multi_datetime',
  'multi_time': 'multi_time',
  'multi_select': 'multi_select',
  'multi_textarea': 'multi_textarea',
  'multi_email': 'multi_email',
  'multi_tel': 'multi_tel',
  'multi_url': 'multi_url',
  'multi_color': 'multi_color',
  'multi_search': 'multi_search',
  'qr_code': 'qr_code',
  'tabsheet': 'tabsheet',
  'accordion': 'accordion',
  'pointer': 'pointer',
  'object': 'object',
  'group': 'group',
  'bundle': 'bundle',
  'email': 'email',
  'tel': 'tel',
  'url': 'url',
  'i18n': 'i18n',
  'created_by': 'string',
  'last_modified_by': 'string',
  'created_when': 'string',
  'last_modified_when': 'string',
  'guid': 'guid',
  'ulid': 'ulid',
  'credit_card': 'credit_card',
  'bank_account': 'bank_account',
  'isbn': 'isbn',
  'regular_expression': 'regular_expression',
  'fid': 'fid',
  'code': 'code',
  'set': 'set',
  'bag': 'bag',
  'tuple': 'tuple',
  'variable': 'variable',
  'constant': 'constant',
  'addition': 'addition',
  'subtraction': 'subtraction',
  'multiplication': 'multiplication',
  'division': 'division',
  'exponentiation': 'exponentiation',
  'square_root': 'square_root',
  'nth_root': 'nth_root',
  'modulus': 'modulus',
  'negation_sign': 'negation_sign',
  'sine': 'sine',
  'cosine': 'cosine',
  'tangent': 'tangent',
  'arcsine': 'arcsine',
  'arccosine': 'arccosine',
  'arctangent': 'arctangent',
  'cosecant': 'cosecant',
  'secant': 'secant',
  'cotangent': 'cotangent',
  'arccosecant': 'arccosecant',
  'arcsecant': 'arcsecant',
  'arccotangent': 'arccotangent',
  'sinh': 'sinh',
  'cosh': 'cosh',
  'tanh': 'tanh',
  'coth': 'coth',
  'sech': 'sech',
  'csch': 'csch',
  'arcsinh': 'arcsinh',
  'arccosh': 'arccosh',
  'arctanh': 'arctanh',
  'arccoth': 'arccoth',
  'arcsech': 'arcsech',
  'arccsch': 'arccsch',
  'natural_log': 'natural_log',
  'logarithm': 'logarithm',
  'derivative': 'derivative',
  'integral': 'integral',
  'summation': 'summation',
  'product_op': 'product_op',
  'factorial': 'factorial',
  'parentheses': 'parentheses',
  'equals': 'equals',
  'not_equals': 'not_equals',
  'greater_than': 'greater_than',
  'less_than': 'less_than',
  'greater_or_equal': 'greater_or_equal',
  'less_or_equal': 'less_or_equal',
  'not': 'not',
  'and': 'and',
  'or': 'or',
  'xor': 'xor',
  'implies': 'implies',
  'equivalent': 'equivalent',
  'belongs_to': 'belongs_to',
  'not_belongs_to': 'not_belongs_to',
  'contained_in': 'contained_in',
  'not_contained_in': 'not_contained_in',
  'strictly_contained_in': 'strictly_contained_in',
  'not_strictly_contained_in': 'not_strictly_contained_in',
  'contains': 'contains',
  'strictly_contains': 'strictly_contains',
  'universal_quantifier': 'universal_quantifier',
  'existential_quantifier': 'existential_quantifier',
  'monomial': 'monomial',
  'polynomial': 'polynomial',
  'floor': 'floor',
  'ceiling': 'ceiling',
  'min': 'min',
  'max': 'max',
  'gcd': 'gcd',
  'lcm': 'lcm',
  'binomial_coefficient': 'binomial_coefficient',
  'percentage': 'percentage',
  'union_set': 'union_set',
  'intersection_set': 'intersection_set',
  'set_difference': 'set_difference',
  'complement': 'complement',
  'cartesian_product': 'cartesian_product',
  'power_set': 'power_set',
  'cardinality': 'cardinality',
  'empty_set': 'empty_set',
  'interval': 'interval',
  'function_application': 'function_application',
  'function_definition': 'function_definition',
  'composition': 'composition',
  'partial_derivative': 'partial_derivative',
  'limit': 'limit',
  'vector': 'vector',
  'matrix': 'matrix',
  'determinant': 'determinant',
  'transpose': 'transpose',
  'dot_product': 'dot_product',
  'cross_product': 'cross_product',
  'nand': 'nand',
  'nor': 'nor',
  'tautology': 'tautology',
  'contradiction': 'contradiction',
  'unique_existence': 'unique_existence',
  'pi': 'pi',
  'euler_number': 'euler_number',
  'imaginary_unit': 'imaginary_unit',
  'number_set': 'number_set'
};

/**
 * @constant {Object} DEFAULT_ATT
 * Default values for every attribute-level property in a relation column definition.
 * When a new attribute is created or an existing one is loaded, missing properties are
 * filled from this object. Each key here should also be listed in KNOWN_ATT_KEYS
 * (integrity.js) for validation coverage.
 *
 * Key property groups:
 *   - Identity: name, entity, entity_as, short_name
 *   - Display: visible, show_label, display_orientation, label_field_orientation,
 *     label_prefix, label_suffix, show_description, description, interface_width, class
 *   - Behavior: readonly, autocomplete, save_to_database, mandatory, recommended,
 *     multiple, unique_in_relation, unique_in_multiple, validation_regex, options_source
 *   - Defaults & validation: default_value, length_max, length_min, validations, conditions
 *   - Demo data: demo_data_use_ai, demo_data_relevant_attributes, demo_data_skip,
 *     demo_data_fn, demo_data_distributions
 *   - Visibility flags: visible_in_view, visible_in_edit, visible_in_new, etc.
 *   - Datapot epistemic: datapot_show_attribute_details, datapot_temporal, datapot_objective,
 *     datapot_subjective, datapot_subjective_fuzzy_belief, datapot_subjective_justified, etc.
 *   - Grouping: in_group (references a group-kind column name, empty = no group)
 *   - Kind type: attribute_kind (array, default ['text'])
 *
 * Note: Kind-specific sub-config objects (number, group, tabsheet, object, html, button,
 * qr_code, gps, credit_card, bank_account, regexp, guid, ulid) are NOT included here —
 * they are initialized separately via their respective default config constants.
 *
 * Consumed by: relation-builder.js (column initialization), schema.js (serialization
 * filtering), integrity.js (validation), structure.js (editor defaults).
 */
export const DEFAULT_ATT = {
  attribute_kind: ['text'],
  entity: '',
  entity_as: '',
  visible: true,
  readonly: false,
  autocomplete: false,
  save_to_database: true,
  display_orientation: 'vertical',
  label_field_orientation: 'horizontal',
  show_label: true,
  name: '',
  label_prefix: '',
  label_suffix: '',
  omit_label_in_composite: false,
  show_description: true,
  description: '',
  short_name: '',
  interface_width: '',
  mandatory: false,
  recommended: false,
  prefix: '',
  suffix: '',
  class: [],
  datapot_show_attribute_details: false,
  datapot_temporal: false,
  datapot_objective: false,
  datapot_subjective: false,
  datapot_subjective_fuzzy_belief: false,
  datapot_subjective_justified: false,
  datapot_subjective_justified_fuzzy_belief: false,
  default_value: null,
  length_max: null,
  length_min: null,
  demo_data_use_ai: true,
  demo_data_relevant_attributes: [],
  demo_data_skip: false,
  demo_data_fn: null,
  demo_data_distributions: null,
  validations: [],
  conditions: [],
  visible_in_view: true,
  visible_in_edit: true,
  visible_in_new: true,
  visible_in_advanced_search: true,
  visible_in_delete: true,
  visible_in_copy: true,
  visible_in_multi_copy: true,
  visible_in_multi_delete: true,
  visible_in_multi_view: true,
  visible_in_multi_edit: true,
  visible_in_multi_merge: true,
  visible_in_multi_group_edit: true,
  visible_in_export_pdf: true,
  visible_in_export_excel: true,
  visible_in_export_csv: true,
  multiple: false,
  association: null,
  unique_in_relation: false,
  unique_in_multiple: false,
  validation_regex: null,
  options_source: null,
  in_group: ''
};

/**
 * @constant {Object} DEFAULT_GROUP_CONFIG
 * Default sub-configuration for attributes with kind 'group'.
 * Groups are visual-only containers that organize other attributes in forms.
 * - orientation: 'horizontal' (flex-row) or 'vertical' (flex-column) layout
 * - dynamic_items: array of member attribute names, auto-populated at init time
 *   by resolveGroupDynamicItems() from attributes that reference this group via in_group
 * Consumed by: row-operations.js (form rendering), structure.js (group editor),
 * resolveGroupDynamicItems() in utils.js.
 */
export const DEFAULT_GROUP_CONFIG = {
  orientation: 'horizontal',
  dynamic_items: []
};

/**
 * @constant {string[]} CONTAINER_KINDS
 * Att kinds that act as visual-only layout containers (no data-model correspondence).
 * They group other attributes referenced via `in_group` and auto-populate their own
 * `dynamic_items` array through resolveGroupDynamicItems(). All three are skipped as
 * data fields in card/grid views and dispatched to dedicated container renderers.
 * - group: flex row/column container
 * - tabsheet: tabbed container (one tab per member)
 * - accordion: collapsible panel container
 */
export const CONTAINER_KINDS = ['group', 'tabsheet', 'accordion'];

/**
 * @constant {Object} DEFAULT_TABSHEET_CONFIG
 * Default sub-configuration for attributes with kind 'tabsheet'.
 * Tabsheets are visual-only containers that organize member attributes into tabs.
 * - dynamic_items: array of member attribute names, auto-populated at init time
 *   by resolveGroupDynamicItems() from attributes that reference this tabsheet via in_group
 * - position: where the tab bar is rendered ('top' or 'left')
 * Consumed by: row-operations.js (form rendering), structure.js (tabsheet editor),
 * resolveGroupDynamicItems() in utils.js.
 */
export const DEFAULT_TABSHEET_CONFIG = {
  position: 'top',
  dynamic_items: []
};

/**
 * @constant {Object} DEFAULT_ACCORDION_CONFIG
 * Default sub-configuration for attributes with kind 'accordion'.
 * Accordions are visual-only collapsible containers that organize member attributes.
 * - collapsed: initial collapsed state of the panel
 * - dynamic_items: array of member attribute names, auto-populated at init time
 *   by resolveGroupDynamicItems() from attributes that reference this accordion via in_group
 * Consumed by: row-operations.js (form rendering), structure.js (accordion editor),
 * resolveGroupDynamicItems() in utils.js.
 */
export const DEFAULT_ACCORDION_CONFIG = {
  collapsed: false,
  dynamic_items: []
};

/**
 * @constant {Object} DEFAULT_NUMBER_CONFIG
 * Default sub-configuration for attributes with kind 'number'.
 * Defines numeric constraints and display options:
 *   - group: mathematical number set ('N', 'Z', 'Q', 'R', 'C', etc.) — see NUMBER_GROUPS
 *   - min/max: value range constraints (null = unbounded)
 *   - continuous/step: continuity and increment step for range inputs
 *   - decimal_units: number of decimal places to display (null = auto)
 *   - autoincrement: whether the value auto-increments on new rows
 *   - autoincrement_max: tracks the current max value for auto-increment
 *   - show_thousands_separator: display formatting flag
 *   - show_spin_buttons: whether to show +/- spin buttons
 *   - associated_error: linked error/uncertainty value
 * Consumed by: cell-editors.js (number input rendering), cell-renderers.js,
 * structure.js (number config editor), validation.js (range checks).
 */
export const DEFAULT_NUMBER_CONFIG = {
  group: 'R',
  min: null,
  max: null,
  continuous: null,
  step: null,
  decimal_units: null,
  autoincrement: false,
  autoincrement_max: null,
  show_thousands_separator: false,
  show_spin_buttons: false,
  associated_error: null
};

/**
 * @constant {Object} DEFAULT_LOOKUP_ELIGIBILITY
 * Default eligibility rules for lookup attributes, controlling which target records
 * are valid choices for a lookup reference. Stored under `att.lookup.eligibility`.
 *   - prevent_cycles: reject a target that would make a record its own ancestor
 *     (e.g. Pessoa.pai → Pessoa.pai → … looping back). Reuses Set-based protection.
 *   - exclude_self: reject a target that is the same record as the one being edited
 *     (a direct one-step self-reference).
 *   - target_filters: array of `{ column, op, value }` conditions the target record must
 *     satisfy to be eligible. Supported ops: 'eq', 'ne', 'in', 'not_in', 'truthy', 'falsy'.
 * Consumed by: core/lookups.js (getLookupEligibility, validateLookupConstraints),
 * validation.js (runRowValidations integration), structure.js (config editor).
 */
export const DEFAULT_LOOKUP_ELIGIBILITY = {
  prevent_cycles: true,
  exclude_self: true,
  target_filters: []
};

/**
 * @constant {Object} DEFAULT_DERIVED_CONFIG
 * Default sub-configuration for attributes with kind 'derived'. Stored under `att.derived`.
 *
 * A derived (calculated) field's canonical form is a JavaScript function authored at
 * modeling time; the simple alternative is a mathjs expression (a one-line function).
 * The returned value is displayed read-only using the att's presentation `type`/`options`
 * — a derived field has no appearance of its own.
 *
 *   - mode: 'expression' (mathjs, simple mode) | 'function' (general JS function body)
 *   - expression: mathjs expression string evaluated against the record's scalar fields
 *     (used when mode === 'expression')
 *   - fn: JavaScript function body string evaluated with the derived context bound to
 *     `ctx` (and `context`); may use `if`/loops and must `return` a value. A body with no
 *     `return` is treated as a single expression (used when mode === 'function')
 *   - type: presentation/value type used to render the result (e.g. 'string', 'number',
 *     'boolean', 'date'); the derived field reuses the renderer for this type
 *   - options: presentation options forwarded to the renderer (kind-specific)
 *   - use_ui_state: when true, the live UI state is exposed on the context as `ctx.uiState`
 *   - cache: when true, computed values are cached and invalidated by declared
 *     dependencies (cache is only an optimization — it never changes the result)
 *   - dependencies: declared inputs the function reads, used to key/invalidate the cache:
 *       - atts: attribute names in the current record that the function depends on
 *       - relations: other entity/relation names the function depends on
 *
 * Consumed by: core/derived.js (evaluation/recompute), relation-builder.js + views/cards.js
 * (read-only rendering), core/kind-registry.js (capability flags).
 */
export const DEFAULT_DERIVED_CONFIG = {
  mode: 'expression',
  expression: '',
  fn: '',
  formula: '',
  type: 'string',
  options: {},
  use_ui_state: false,
  cache: false,
  dependencies: { atts: [], relations: [] }
};

/**
 * @constant {string[]} NUMBER_GROUPS
 * Valid mathematical number set identifiers for the number kind's `group` property.
 * Covers: Natural (N, N0), Integer (Z and variants), Rational (Q and variants),
 * Real (R and variants), and Complex (C) number sets.
 * The '+'/'-' suffixes denote positive/negative subsets; '0+' / '0-' include zero.
 * Consumed by: structure.js (number group dropdown), validation.js (input validation
 * based on the selected number set — e.g., Z rejects decimals, N rejects negatives).
 */
export const NUMBER_GROUPS = ['N', 'N0', 'Z', 'Z+', 'Z-', 'Z0+', 'Z0-', 'Q', 'Q+', 'Q-', 'Q0+', 'Q0-', 'R', 'R+', 'R-', 'R0+', 'R0-', 'C'];

/**
 * @constant {Object} OBJECT_PROPERTY_DESCRIPTOR_DEFAULTS
 * Default sub-configuration for attributes with kind 'object'.
 * Controls how structured/nested object values are edited and displayed:
 *   - key_mode: 'free' (any key) or 'fixed' (predefined keys only)
 *   - value_constraint: 'json_primitive' restricts values to JSON primitives
 *   - max_depth: maximum nesting depth for nested objects (default 3)
 *   - display_mode: 'vertical' or 'horizontal' layout for property editors
 *   - properties: array of predefined property descriptors (for fixed key mode)
 * Consumed by: cell-editors.js (object editor), cell-renderers.js (object display),
 * structure.js (object config editor).
 */
export const OBJECT_PROPERTY_DESCRIPTOR_DEFAULTS = {
  key_mode: 'free',
  value_constraint: 'json_primitive',
  max_depth: 3,
  display_mode: 'vertical',
  properties: []
};

/**
 * @constant {Set<string>} NUMERIC_EXPRESSION_KINDS
 * Set of all attribute kinds that represent numeric mathematical expressions.
 * Used to define valid child term types in EXPRESSION_OPERATOR_REGISTRY.
 * Includes arithmetic operators, trigonometric functions (and their inverses/hyperbolics),
 * logarithms, calculus operators, constants (pi, e, i), and algebraic structures.
 * Consumed by: expression.js (expression tree validation and rendering),
 * EXPRESSION_OPERATOR_REGISTRY (terms constraints).
 */
export const NUMERIC_EXPRESSION_KINDS = new Set([
  'variable', 'constant', 'addition', 'subtraction', 'multiplication', 'division',
  'exponentiation', 'square_root', 'nth_root', 'modulus', 'negation_sign',
  'sine', 'cosine', 'tangent', 'arcsine', 'arccosine', 'arctangent',
  'cosecant', 'secant', 'cotangent', 'arccosecant', 'arcsecant', 'arccotangent',
  'sinh', 'cosh', 'tanh', 'coth', 'sech', 'csch',
  'arcsinh', 'arccosh', 'arctanh', 'arccoth', 'arcsech', 'arccsch',
  'natural_log', 'logarithm', 'derivative', 'integral', 'summation', 'product_op',
  'factorial', 'parentheses', 'pi', 'euler_number', 'imaginary_unit',
  'monomial', 'polynomial', 'floor', 'ceiling', 'min', 'max',
  'gcd', 'lcm', 'binomial_coefficient', 'percentage',
  'function_application', 'partial_derivative', 'limit',
  'dot_product', 'cross_product', 'determinant'
]);

/**
 * @constant {Set<string>} PROPOSITION_KINDS
 * Set of all attribute kinds that represent logical propositions / boolean expressions.
 * Includes comparison operators, logical connectives (and, or, not, xor, implies, etc.),
 * set membership/containment predicates, and quantifiers.
 * Used as valid child term types for logical operators in EXPRESSION_OPERATOR_REGISTRY.
 * Consumed by: expression.js (expression tree validation and rendering).
 */
export const PROPOSITION_KINDS = new Set([
  'equals', 'not_equals', 'greater_than', 'less_than', 'greater_or_equal', 'less_or_equal',
  'not', 'and', 'or', 'xor', 'implies', 'equivalent',
  'belongs_to', 'not_belongs_to', 'contained_in', 'not_contained_in',
  'strictly_contained_in', 'not_strictly_contained_in', 'contains', 'strictly_contains',
  'universal_quantifier', 'existential_quantifier', 'unique_existence',
  'tautology', 'contradiction', 'nand', 'nor'
]);

/**
 * @constant {Set<string>} SET_KINDS
 * Set of all attribute kinds that represent set-theory expressions.
 * Includes set operations (union, intersection, difference, complement, Cartesian product,
 * power set), set properties (cardinality, empty set), intervals, and variables.
 * Used as valid child term types for set operators in EXPRESSION_OPERATOR_REGISTRY.
 * Consumed by: expression.js (expression tree validation and rendering).
 */
export const SET_KINDS = new Set([
  'number_set', 'empty_set', 'union_set', 'intersection_set', 'set_difference',
  'complement', 'cartesian_product', 'power_set', 'interval', 'variable'
]);

/**
 * @constant {Object} EXPRESSION_OPERATOR_REGISTRY
 * Comprehensive registry of all mathematical/logical expression operators and their metadata.
 * Each entry defines:
 *   - arity: [min, max] number of child operands (0 = leaf/constant, Infinity = variadic)
 *   - infix/prefix/suffix: display symbols for rendering the expression
 *   - prefix_i18n: localized prefix symbols (for operators with language-dependent notation)
 *   - identity: identity element for variadic operators (e.g., 0 for addition, 1 for multiplication)
 *   - terms: Set of valid child kind types (NUMERIC_EXPRESSION_KINDS, PROPOSITION_KINDS, or SET_KINDS)
 *   - result: output type when different from input ('proposition' for comparison operators)
 *   - symbol: fixed symbol for nullary constants (π, e, i, ∅, ⊤, ⊥)
 *   - leaf: true for leaf nodes that hold raw values (monomial, polynomial, constant, variable, matrix)
 *   - values: named value map for enumerable constants (number_set: ℕ, ℤ, ℚ, ℝ, ℂ)
 *
 * Known issue: `not_contained_in` and `not_strictly_contained_in` both use infix '⊄'.
 * The latter should likely use '⊊' or another distinct symbol for strict non-containment.
 *
 * Consumed by: expression.js (expression tree building, validation, and MathML/LaTeX rendering),
 * logic-builder.js (logical expression construction UI).
 */
export const EXPRESSION_OPERATOR_REGISTRY = {
  addition: { arity: [0, Infinity], infix: '+', identity: 0, terms: NUMERIC_EXPRESSION_KINDS },
  subtraction: { arity: [2, 2], infix: '−', terms: NUMERIC_EXPRESSION_KINDS },
  multiplication: { arity: [0, Infinity], infix: '×', identity: 1, terms: NUMERIC_EXPRESSION_KINDS },
  division: { arity: [2, 2], prefix: '', infix: '/', terms: NUMERIC_EXPRESSION_KINDS },
  exponentiation: { arity: [2, 2], terms: NUMERIC_EXPRESSION_KINDS },
  square_root: { arity: [1, 1], prefix: '√', terms: NUMERIC_EXPRESSION_KINDS },
  nth_root: { arity: [2, 2], terms: NUMERIC_EXPRESSION_KINDS },
  modulus: { arity: [1, 1], prefix: '|', suffix: '|', terms: NUMERIC_EXPRESSION_KINDS },
  negation_sign: { arity: [1, 1], prefix: '−', terms: NUMERIC_EXPRESSION_KINDS },
  pi: { arity: [0, 0], symbol: 'π' },
  euler_number: { arity: [0, 0], symbol: 'e' },
  imaginary_unit: { arity: [0, 0], symbol: 'i' },
  number_set: { arity: [0, 0], values: { natural: 'ℕ', integer: 'ℤ', rational: 'ℚ', real: 'ℝ', complex: 'ℂ' } },
  sine: { arity: [1, 1], prefix_i18n: { pt: 'sen(', en: 'sin(', es: 'sen(', fr: 'sin(', it: 'sen(', de: 'sin(' }, suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  cosine: { arity: [1, 1], prefix: 'cos(', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  tangent: { arity: [1, 1], prefix_i18n: { pt: 'tg(', en: 'tan(', es: 'tg(', fr: 'tg(', it: 'tg(', de: 'tan(' }, suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  arcsine: { arity: [1, 1], prefix_i18n: { pt: 'arcsen(', en: 'arcsin(', es: 'arcsen(', fr: 'arcsin(', it: 'arcsen(', de: 'arcsin(' }, suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  arccosine: { arity: [1, 1], prefix: 'arccos(', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  arctangent: { arity: [1, 1], prefix_i18n: { pt: 'arctg(', en: 'arctan(', es: 'arctg(', fr: 'arctg(', it: 'arctg(', de: 'arctan(' }, suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  cosecant: { arity: [1, 1], prefix_i18n: { pt: 'cossec(', en: 'csc(', es: 'csc(', fr: 'csc(', it: 'csc(', de: 'csc(' }, suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  secant: { arity: [1, 1], prefix: 'sec(', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  cotangent: { arity: [1, 1], prefix_i18n: { pt: 'cotg(', en: 'cot(', es: 'cot(', fr: 'cot(', it: 'cot(', de: 'cot(' }, suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  arccosecant: { arity: [1, 1], prefix_i18n: { pt: 'arccossec(', en: 'arccsc(', es: 'arccsc(', fr: 'arccsc(', it: 'arccsc(', de: 'arccsc(' }, suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  arcsecant: { arity: [1, 1], prefix: 'arcsec(', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  arccotangent: { arity: [1, 1], prefix_i18n: { pt: 'arccotg(', en: 'arccot(', es: 'arccot(', fr: 'arccot(', it: 'arccot(', de: 'arccot(' }, suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  sinh: { arity: [1, 1], prefix: 'sinh(', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  cosh: { arity: [1, 1], prefix: 'cosh(', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  tanh: { arity: [1, 1], prefix_i18n: { pt: 'tgh(', en: 'tanh(', es: 'tgh(', fr: 'tgh(', it: 'tgh(', de: 'tanh(' }, suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  coth: { arity: [1, 1], prefix_i18n: { pt: 'cotgh(', en: 'coth(', es: 'coth(', fr: 'coth(', it: 'coth(', de: 'coth(' }, suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  sech: { arity: [1, 1], prefix: 'sech(', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  csch: { arity: [1, 1], prefix_i18n: { pt: 'cossech(', en: 'csch(', es: 'csch(', fr: 'csch(', it: 'csch(', de: 'csch(' }, suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  arcsinh: { arity: [1, 1], prefix: 'arcsinh(', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  arccosh: { arity: [1, 1], prefix: 'arccosh(', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  arctanh: { arity: [1, 1], prefix_i18n: { pt: 'arctgh(', en: 'arctanh(', es: 'arctgh(', fr: 'arctgh(', it: 'arctgh(', de: 'arctanh(' }, suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  arccoth: { arity: [1, 1], prefix_i18n: { pt: 'arccotgh(', en: 'arccoth(', es: 'arccoth(', fr: 'arccoth(', it: 'arccoth(', de: 'arccoth(' }, suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  arcsech: { arity: [1, 1], prefix: 'arcsech(', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  arccsch: { arity: [1, 1], prefix_i18n: { pt: 'arccossech(', en: 'arccsch(', es: 'arccsch(', fr: 'arccsch(', it: 'arccsch(', de: 'arccsch(' }, suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  natural_log: { arity: [1, 1], prefix: 'ln(', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  logarithm: { arity: [2, 2], prefix_i18n: { pt: 'log', en: 'log', es: 'log', fr: 'log', it: 'log', de: 'log' }, terms: NUMERIC_EXPRESSION_KINDS },
  derivative: { arity: [2, 2], terms: NUMERIC_EXPRESSION_KINDS },
  integral: { arity: [2, 4], terms: NUMERIC_EXPRESSION_KINDS },
  summation: { arity: [4, 4], prefix: '∑', terms: NUMERIC_EXPRESSION_KINDS },
  product_op: { arity: [4, 4], prefix: '∏', terms: NUMERIC_EXPRESSION_KINDS },
  factorial: { arity: [1, 1], suffix: '!', terms: NUMERIC_EXPRESSION_KINDS },
  parentheses: { arity: [1, 1], prefix: '(', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  equals: { arity: [2, 2], infix: '=', terms: NUMERIC_EXPRESSION_KINDS, result: 'proposition' },
  not_equals: { arity: [2, 2], infix: '≠', terms: NUMERIC_EXPRESSION_KINDS, result: 'proposition' },
  greater_than: { arity: [2, 2], infix: '>', terms: NUMERIC_EXPRESSION_KINDS, result: 'proposition' },
  less_than: { arity: [2, 2], infix: '<', terms: NUMERIC_EXPRESSION_KINDS, result: 'proposition' },
  greater_or_equal: { arity: [2, 2], infix: '≥', terms: NUMERIC_EXPRESSION_KINDS, result: 'proposition' },
  less_or_equal: { arity: [2, 2], infix: '≤', terms: NUMERIC_EXPRESSION_KINDS, result: 'proposition' },
  not: { arity: [1, 1], prefix: '¬', terms: PROPOSITION_KINDS },
  and: { arity: [0, Infinity], infix: '∧', identity: true, terms: PROPOSITION_KINDS },
  or: { arity: [0, Infinity], infix: '∨', identity: false, terms: PROPOSITION_KINDS },
  xor: { arity: [2, 2], infix: '⊕', terms: PROPOSITION_KINDS },
  implies: { arity: [2, 2], infix: '⇒', terms: PROPOSITION_KINDS },
  equivalent: { arity: [2, 2], infix: '⇔', terms: PROPOSITION_KINDS },
  belongs_to: { arity: [2, 2], infix: '∈', result: 'proposition' },
  not_belongs_to: { arity: [2, 2], infix: '∉', result: 'proposition' },
  contained_in: { arity: [2, 2], infix: '⊆', terms: SET_KINDS, result: 'proposition' },
  not_contained_in: { arity: [2, 2], infix: '⊄', terms: SET_KINDS, result: 'proposition' },
  strictly_contained_in: { arity: [2, 2], infix: '⊂', terms: SET_KINDS, result: 'proposition' },
  not_strictly_contained_in: { arity: [2, 2], infix: '⊄', terms: SET_KINDS, result: 'proposition' },
  contains: { arity: [2, 2], infix: '⊇', terms: SET_KINDS, result: 'proposition' },
  strictly_contains: { arity: [2, 2], infix: '⊃', terms: SET_KINDS, result: 'proposition' },
  universal_quantifier: { arity: [2, 4], prefix: '∀' },
  existential_quantifier: { arity: [2, 4], prefix: '∃' },
  unique_existence: { arity: [2, 4], prefix: '∃!' },
  monomial: { arity: [0, 0], leaf: true },
  polynomial: { arity: [0, 0], leaf: true },
  floor: { arity: [1, 1], prefix: '⌊', suffix: '⌋', terms: NUMERIC_EXPRESSION_KINDS },
  ceiling: { arity: [1, 1], prefix: '⌈', suffix: '⌉', terms: NUMERIC_EXPRESSION_KINDS },
  min: { arity: [2, Infinity], prefix_i18n: { pt: 'mín(', en: 'min(', es: 'mín(', fr: 'min(', it: 'min(', de: 'min(' }, infix: ',', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  max: { arity: [2, Infinity], prefix_i18n: { pt: 'máx(', en: 'max(', es: 'máx(', fr: 'max(', it: 'max(', de: 'max(' }, infix: ',', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  gcd: { arity: [2, Infinity], prefix_i18n: { pt: 'mdc(', en: 'gcd(', es: 'mcd(', fr: 'pgcd(', it: 'mcd(', de: 'ggT(' }, infix: ',', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  lcm: { arity: [2, Infinity], prefix_i18n: { pt: 'mmc(', en: 'lcm(', es: 'mcm(', fr: 'ppcm(', it: 'mcm(', de: 'kgV(' }, infix: ',', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  binomial_coefficient: { arity: [2, 2], prefix: 'C(', infix: ',', suffix: ')', terms: NUMERIC_EXPRESSION_KINDS },
  percentage: { arity: [1, 1], suffix: '%', terms: NUMERIC_EXPRESSION_KINDS },
  union_set: { arity: [2, Infinity], infix: '∪', terms: SET_KINDS },
  intersection_set: { arity: [2, Infinity], infix: '∩', terms: SET_KINDS },
  set_difference: { arity: [2, 2], infix: '∖', terms: SET_KINDS },
  complement: { arity: [1, 1], suffix: 'ᶜ', terms: SET_KINDS },
  cartesian_product: { arity: [2, Infinity], infix: '×', terms: SET_KINDS },
  power_set: { arity: [1, 1], prefix: '℘(', suffix: ')', terms: SET_KINDS },
  cardinality: { arity: [1, 1], prefix: '|', suffix: '|', terms: SET_KINDS },
  empty_set: { arity: [0, 0], symbol: '∅' },
  interval: { arity: [2, 2], terms: NUMERIC_EXPRESSION_KINDS },
  function_application: { arity: [2, Infinity], terms: NUMERIC_EXPRESSION_KINDS },
  function_definition: { arity: [3, 3] },
  composition: { arity: [2, Infinity], infix: '∘' },
  partial_derivative: { arity: [2, 2] },
  limit: { arity: [3, 3], prefix: 'lim' },
  vector: { arity: [1, Infinity], terms: NUMERIC_EXPRESSION_KINDS },
  matrix: { arity: [0, 0], leaf: true },
  determinant: { arity: [1, 1], prefix: 'det(', suffix: ')' },
  transpose: { arity: [1, 1], suffix: 'ᵀ' },
  dot_product: { arity: [2, 2], infix: '·' },
  cross_product: { arity: [2, 2], infix: '×' },
  nand: { arity: [2, 2], infix: '⊼', terms: PROPOSITION_KINDS },
  nor: { arity: [2, 2], infix: '⊽', terms: PROPOSITION_KINDS },
  tautology: { arity: [0, 0], symbol: '⊤' },
  contradiction: { arity: [0, 0], symbol: '⊥' },
  constant: { arity: [0, 0], leaf: true },
  variable: { arity: [0, 0], leaf: true }
};

/**
 * @constant {Object<string, {name: string, colors: string[]}>} COLOR_PALETTES
 * Named color palette collections for the color picker UI.
 * Each palette provides a curated set of hex color values grouped by mood/intensity:
 * pastel, vivid, dark, neutral, warm, cool, danger, highlight.
 * Consumed by: color-wheel.js (palette display), cell-editors.js (color kind quick picks),
 * theme-manager.js (palette selection).
 */
export const COLOR_PALETTES = {
  pastel: {
    name: 'Pastel',
    colors: ['#ffd1dc', '#ffeeba', '#d4edda', '#d1ecf1', '#e2d4f0', '#ffe0b2', '#c8e6c9', '#bbdefb', '#f8bbd0', '#e1bee7']
  },
  vivid: {
    name: 'Vivid',
    colors: ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']
  },
  dark: {
    name: 'Dark',
    colors: ['#991b1b', '#9a3412', '#854d0e', '#166534', '#115e59', '#1e40af', '#5b21b6', '#9d174d', '#0e7490', '#3f6212']
  },
  neutral: {
    name: 'Neutral',
    colors: ['#f5f5f5', '#d4d4d4', '#a3a3a3', '#737373', '#404040']
  },
  warm: {
    name: 'Warm',
    colors: ['#fde68a', '#f59e0b', '#d97706', '#b45309', '#dc2626']
  },
  cool: {
    name: 'Cool',
    colors: ['#cffafe', '#22d3ee', '#0891b2', '#0e7490', '#164e63']
  },
  danger: {
    name: 'Danger',
    colors: ['#fde047', '#f97316', '#dc2626', '#9333ea']
  },
  highlight: {
    name: 'Highlight',
    colors: ['#ff0000', '#ff8000', '#ffff00', '#00ff00', '#00ffff', '#0080ff', '#8000ff']
  }
};

/**
 * @constant {Object} NAMED_COLORS_RELATION
 * Pre-built relation definition containing all 139 CSS named colors organized by chromatic group.
 * Structure mirrors a standard relation with columns (id, hex, name as i18n, panel, x, y)
 * and items array. The `panel` field assigns each color to a chromatic group:
 * reds, yellow_orange_brown, light_blues_greens, greens, dark_blues, purple_violet, grays.
 * The x/y coordinates are used for 2D color scatter plot positioning.
 * All color names are provided in 6 languages (pt, en, es, fr, it, de).
 * Consumed by: color-wheel.js (named color browser), cell-renderers.js (color name lookup),
 * and the colors visualization view.
 */
export const NAMED_COLORS_RELATION = {
  name: "named_colors",
  title: { pt: "Grupos cromáticos CSS", en: "CSS Chromatic Groups", es: "Grupos cromáticos CSS", fr: "Groupes chromatiques CSS", it: "Gruppi cromatici CSS", de: "CSS-Farbgruppen" },
  columns: { id: "id", hex: "string", name: "i18n", panel: "string", x: "float", y: "float" },
  items: [
    [1,"#CD5C5C",{pt:"Vermelho Indiano",en:"Indian Red",es:"Rojo Indio",fr:"Rouge Indien",it:"Rosso Indiano",de:"Indischrot"},"reds",43,50],
    [2,"#F08080",{pt:"Coral Claro",en:"Light Coral",es:"Coral Claro",fr:"Corail Clair",it:"Corallo Chiaro",de:"Helles Korall"},"reds",60,56],
    [3,"#FA8072",{pt:"Salmão",en:"Salmon",es:"Salmón",fr:"Saumon",it:"Salmone",de:"Lachs"},"reds",58,65],
    [4,"#E9967A",{pt:"Salmão Escuro",en:"Dark Salmon",es:"Salmón Oscuro",fr:"Saumon Foncé",it:"Salmone Scuro",de:"Dunkler Lachs"},"reds",62,66],
    [5,"#FFA07A",{pt:"Salmão Claro",en:"Light Salmon",es:"Salmón Claro",fr:"Saumon Clair",it:"Salmone Chiaro",de:"Heller Lachs"},"reds",66,75],
    [6,"#DC143C",{pt:"Carmesim",en:"Crimson",es:"Carmesí",fr:"Cramoisi",it:"Cremisi",de:"Karmesinrot"},"reds",23,41],
    [7,"#FF0000",{pt:"Vermelho",en:"Red",es:"Rojo",fr:"Rouge",it:"Rosso",de:"Rot"},"reds",10,73],
    [8,"#B22222",{pt:"Tijolo Refratário",en:"Fire Brick",es:"Ladrillo",fr:"Brique de Feu",it:"Mattone",de:"Schamottstein"},"reds",17,49],
    [9,"#8B0000",{pt:"Vermelho Escuro",en:"Dark Red",es:"Rojo Oscuro",fr:"Rouge Foncé",it:"Rosso Scuro",de:"Dunkelrot"},"reds",1,42],
    [10,"#FFC0CB",{pt:"Rosa",en:"Pink",es:"Rosa",fr:"Rose",it:"Rosa",de:"Rosa"},"reds",88,48],
    [11,"#FFB6C1",{pt:"Rosa Claro",en:"Light Pink",es:"Rosa Claro",fr:"Rose Clair",it:"Rosa Chiaro",de:"Hellrosa"},"reds",85,49],
    [12,"#FF69B4",{pt:"Rosa Quente",en:"Hot Pink",es:"Rosa Intenso",fr:"Rose Vif",it:"Rosa Acceso",de:"Leuchtendes Rosa"},"reds",67,24],
    [13,"#FF1493",{pt:"Rosa Profundo",en:"Deep Pink",es:"Rosa Profundo",fr:"Rose Profond",it:"Rosa Intenso",de:"Tiefrosa"},"reds",43,7],
    [14,"#C71585",{pt:"Violeta Vermelho Médio",en:"Medium Violet Red",es:"Rojo Violeta Medio",fr:"Rouge Violet Moyen",it:"Rosso Viola Medio",de:"Mittelviolettrot"},"reds",36,0],
    [15,"#DB7093",{pt:"Violeta Vermelho Pálido",en:"Pale Violet Red",es:"Rojo Violeta Pálido",fr:"Rouge Violet Pâle",it:"Rosso Viola Pallido",de:"Blassviolettrot"},"reds",59,34],
    [16,"#FF6347",{pt:"Tomate",en:"Tomato",es:"Tomate",fr:"Tomate",it:"Pomodoro",de:"Tomate"},"reds",44,77],
    [17,"#FF7F50",{pt:"Coral",en:"Coral",es:"Coral",fr:"Corail",it:"Corallo",de:"Koralle"},"reds",51,83],
    [18,"#FF4500",{pt:"Vermelho Alaranjado",en:"Orange Red",es:"Rojo Anaranjado",fr:"Rouge Orangé",it:"Rosso Arancio",de:"Orangerot"},"reds",24,100],
    [19,"#800000",{pt:"Castanho Avermelhado",en:"Maroon",es:"Granate",fr:"Marron",it:"Granata",de:"Kastanienbraun"},"reds",0,40],
    [20,"#FFE4E1",{pt:"Rosa Enevoado",en:"Misty Rose",es:"Rosa Brumoso",fr:"Rose Brumeux",it:"Rosa Nebbioso",de:"Altrosa"},"reds",100,51],
    [21,"#FFF0F5",{pt:"Lavanda Rosada",en:"Lavender Blush",es:"Lavanda Rosada",fr:"Lavande Rosée",it:"Lavanda Rosata",de:"Lavendelhauch"},"reds",95,46],
    [22,"#FF8C00",{pt:"Laranja Escuro",en:"Dark Orange",es:"Naranja Oscuro",fr:"Orange Foncé",it:"Arancione Scuro",de:"Dunkelorange"},"yellow_orange_brown",15,64],
    [23,"#FFA500",{pt:"Laranja",en:"Orange",es:"Naranja",fr:"Orange",it:"Arancione",de:"Orange"},"yellow_orange_brown",20,71],
    [24,"#FFD700",{pt:"Ouro",en:"Gold",es:"Oro",fr:"Or",it:"Oro",de:"Gold"},"yellow_orange_brown",28,87],
    [25,"#FFFF00",{pt:"Amarelo",en:"Yellow",es:"Amarillo",fr:"Jaune",it:"Giallo",de:"Gelb"},"yellow_orange_brown",35,100],
    [26,"#FFFFE0",{pt:"Amarelo Claro",en:"Light Yellow",es:"Amarillo Claro",fr:"Jaune Clair",it:"Giallo Chiaro",de:"Hellgelb"},"yellow_orange_brown",96,41],
    [27,"#FFFACD",{pt:"Chiffon de Limão",en:"Lemon Chiffon",es:"Gasa de Limón",fr:"Mousseline de Citron",it:"Chiffon Limone",de:"Zitronenchiffon"},"yellow_orange_brown",90,45],
    [28,"#FAFAD2",{pt:"Amarelo Dourado Claro",en:"Light Goldenrod Yellow",es:"Amarillo Vara de Oro Claro",fr:"Jaune Verge d'Or Clair",it:"Giallo Verga d'Oro Chiaro",de:"Helles Goldrutengelb"},"yellow_orange_brown",91,42],
    [29,"#FFEFD5",{pt:"Chicote de Papaia",en:"Papaya Whip",es:"Látigo de Papaya",fr:"Fouet de Papaye",it:"Frusta di Papaya",de:"Papayacreme"},"yellow_orange_brown",90,39],
    [30,"#FFE4B5",{pt:"Mocassim",en:"Moccasin",es:"Mocasín",fr:"Mocassin",it:"Mocassino",de:"Mokassin"},"yellow_orange_brown",79,44],
    [31,"#FFDAB9",{pt:"Pêssego",en:"Peach Puff",es:"Soplo de Melocotón",fr:"Bouffée de Pêche",it:"Soffio di Pesca",de:"Pfirsich"},"yellow_orange_brown",79,40],
    [32,"#EEE8AA",{pt:"Dourado Pálido",en:"Pale Goldenrod",es:"Vara de Oro Pálido",fr:"Verge d'Or Pâle",it:"Verga d'Oro Pallido",de:"Blasse Goldrutenfarbe"},"yellow_orange_brown",76,44],
    [33,"#F0E68C",{pt:"Caqui",en:"Khaki",es:"Caqui",fr:"Kaki",it:"Kaki",de:"Khaki"},"yellow_orange_brown",68,52],
    [34,"#BDB76B",{pt:"Caqui Escuro",en:"Dark Khaki",es:"Caqui Oscuro",fr:"Kaki Foncé",it:"Kaki Scuro",de:"Dunkles Khaki"},"yellow_orange_brown",47,33],
    [35,"#FFF8DC",{pt:"Seda de Milho",en:"Cornsilk",es:"Seda de Maíz",fr:"Soie de Maïs",it:"Seta di Mais",de:"Maisseide"},"yellow_orange_brown",93,40],
    [36,"#FFEBCD",{pt:"Amêndoa Branqueada",en:"Blanched Almond",es:"Almendra Blanqueada",fr:"Amande Blanchie",it:"Mandorla Sbiancata",de:"Blanchierte Mandel"},"yellow_orange_brown",87,40],
    [37,"#FFE4C4",{pt:"Bisque",en:"Bisque",es:"Bisque",fr:"Bisque",it:"Bisque",de:"Bisque"},"yellow_orange_brown",83,40],
    [38,"#FFDEAD",{pt:"Branco Navajo",en:"Navajo White",es:"Blanco Navajo",fr:"Blanc Navajo",it:"Bianco Navajo",de:"Navajoweiß"},"yellow_orange_brown",76,44],
    [39,"#F5DEB3",{pt:"Trigo",en:"Wheat",es:"Trigo",fr:"Blé",it:"Grano",de:"Weizen"},"yellow_orange_brown",77,40],
    [40,"#DEB887",{pt:"Madeira Robusta",en:"Burly Wood",es:"Madera Robusta",fr:"Bois Robuste",it:"Legno Robusto",de:"Kräftiges Holz"},"yellow_orange_brown",57,34],
    [41,"#D2B48C",{pt:"Bronzeado",en:"Tan",es:"Bronceado",fr:"Hâle",it:"Abbronzatura",de:"Hellbraun"},"yellow_orange_brown",57,29],
    [42,"#BC8F8F",{pt:"Castanho Rosado",en:"Rosy Brown",es:"Marrón Rosado",fr:"Brun Rosé",it:"Marrone Rosato",de:"Rosébraun"},"yellow_orange_brown",50,11],
    [43,"#F4A460",{pt:"Castanho Areia",en:"Sandy Brown",es:"Marrón Arena",fr:"Brun Sable",it:"Marrone Sabbia",de:"Sandbraun"},"yellow_orange_brown",45,43],
    [44,"#DAA520",{pt:"Dourado",en:"Goldenrod",es:"Vara de Oro",fr:"Verge d'Or",it:"Verga d'Oro",de:"Goldrute"},"yellow_orange_brown",26,54],
    [45,"#B8860B",{pt:"Dourado Escuro",en:"Dark Goldenrod",es:"Vara de Oro Oscuro",fr:"Verge d'Or Foncé",it:"Verga d'Oro Scuro",de:"Dunkle Goldrute"},"yellow_orange_brown",12,42],
    [46,"#CD853F",{pt:"Peru",en:"Peru",es:"Perú",fr:"Pérou",it:"Perù",de:"Peru"},"yellow_orange_brown",28,33],
    [47,"#D2691E",{pt:"Chocolate",en:"Chocolate",es:"Chocolate",fr:"Chocolat",it:"Cioccolato",de:"Schokolade"},"yellow_orange_brown",14,34],
    [48,"#8B4513",{pt:"Castanho Sela",en:"Saddle Brown",es:"Marrón Silla",fr:"Brun Selle",it:"Marrone Sella",de:"Sattelbraun"},"yellow_orange_brown",0,8],
    [49,"#A0522D",{pt:"Siena",en:"Sienna",es:"Siena",fr:"Sienne",it:"Siena",de:"Siena"},"yellow_orange_brown",11,11],
    [50,"#A52A2A",{pt:"Castanho",en:"Brown",es:"Marrón",fr:"Brun",it:"Marrone",de:"Braun"},"yellow_orange_brown",4,0],
    [51,"#FDF5E6",{pt:"Renda Antiga",en:"Old Lace",es:"Encaje Antiguo",fr:"Dentelle Ancienne",it:"Pizzo Antico",de:"Alte Spitze"},"yellow_orange_brown",95,36],
    [52,"#FAF0E6",{pt:"Linho",en:"Linen",es:"Lino",fr:"Lin",it:"Lino",de:"Leinen"},"yellow_orange_brown",94,34],
    [53,"#FAEBD7",{pt:"Branco Antigo",en:"Antique White",es:"Blanco Antiguo",fr:"Blanc Antique",it:"Bianco Antico",de:"Antikweiß"},"yellow_orange_brown",89,36],
    [54,"#F5F5DC",{pt:"Bege",en:"Beige",es:"Beige",fr:"Beige",it:"Beige",de:"Beige"},"yellow_orange_brown",92,37],
    [55,"#FFFAF0",{pt:"Branco Floral",en:"Floral White",es:"Blanco Floral",fr:"Blanc Floral",it:"Bianco Floreale",de:"Blumenweiß"},"yellow_orange_brown",99,35],
    [56,"#FFFFF0",{pt:"Marfim",en:"Ivory",es:"Marfil",fr:"Ivoire",it:"Avorio",de:"Elfenbein"},"yellow_orange_brown",100,37],
    [57,"#FFF5EE",{pt:"Concha",en:"Seashell",es:"Concha",fr:"Coquillage",it:"Conchiglia",de:"Muschel"},"yellow_orange_brown",98,34],
    [58,"#00FFFF",{pt:"Água / Ciano",en:"Aqua / Cyan",es:"Agua / Cian",fr:"Eau / Cyan",it:"Acqua / Ciano",de:"Aqua / Cyan"},"light_blues_greens",23,100],
    [59,"#E0FFFF",{pt:"Ciano Claro",en:"Light Cyan",es:"Cian Claro",fr:"Cyan Clair",it:"Ciano Chiaro",de:"Helles Cyan"},"light_blues_greens",95,50],
    [60,"#AFEEEE",{pt:"Turquesa Pálido",en:"Pale Turquoise",es:"Turquesa Pálido",fr:"Turquoise Pâle",it:"Turchese Pallido",de:"Blasses Türkis"},"light_blues_greens",76,48],
    [61,"#7FFFD4",{pt:"Água-Marinha",en:"Aquamarine",es:"Aguamarina",fr:"Aigue-Marine",it:"Acquamarina",de:"Aquamarin"},"light_blues_greens",60,54],
    [62,"#40E0D0",{pt:"Turquesa",en:"Turquoise",es:"Turquesa",fr:"Turquoise",it:"Turchese",de:"Türkis"},"light_blues_greens",36,55],
    [63,"#48D1CC",{pt:"Turquesa Médio",en:"Medium Turquoise",es:"Turquesa Medio",fr:"Turquoise Moyen",it:"Turchese Medio",de:"Mittleres Türkis"},"light_blues_greens",37,46],
    [64,"#00CED1",{pt:"Turquesa Escuro",en:"Dark Turquoise",es:"Turquesa Oscuro",fr:"Turquoise Foncé",it:"Turchese Scuro",de:"Dunkles Türkis"},"light_blues_greens",14,63],
    [65,"#20B2AA",{pt:"Verde Mar Claro",en:"Light Sea Green",es:"Verde Mar Claro",fr:"Vert Mer Clair",it:"Verde Mare Chiaro",de:"Helles Meergrün"},"light_blues_greens",19,29],
    [66,"#5F9EA0",{pt:"Azul Cadete",en:"Cadet Blue",es:"Azul Cadete",fr:"Bleu Cadet",it:"Blu Cadetto",de:"Kadettenblau"},"light_blues_greens",36,3],
    [67,"#008B8B",{pt:"Ciano Escuro",en:"Dark Cyan",es:"Cian Oscuro",fr:"Cyan Foncé",it:"Ciano Scuro",de:"Dunkles Cyan"},"light_blues_greens",2,9],
    [68,"#008080",{pt:"Azul-Petróleo",en:"Teal",es:"Verde Azulado",fr:"Sarcelle",it:"Foglia di Tè",de:"Blaugrün"},"light_blues_greens",0,0],
    [69,"#B0E0E6",{pt:"Azul Pó",en:"Powder Blue",es:"Azul Polvo",fr:"Bleu Poudre",it:"Blu Polvere",de:"Taubenblau"},"light_blues_greens",74,39],
    [70,"#ADD8E6",{pt:"Azul Claro",en:"Light Blue",es:"Azul Claro",fr:"Bleu Clair",it:"Azzurro",de:"Hellblau"},"light_blues_greens",73,36],
    [71,"#87CEFA",{pt:"Azul Céu Claro",en:"Light Sky Blue",es:"Azul Cielo Claro",fr:"Bleu Ciel Clair",it:"Azzurro Cielo Chiaro",de:"Helles Himmelblau"},"light_blues_greens",61,49],
    [72,"#87CEEB",{pt:"Azul Céu",en:"Sky Blue",es:"Azul Cielo",fr:"Bleu Ciel",it:"Azzurro Cielo",de:"Himmelblau"},"light_blues_greens",60,43],
    [73,"#00BFFF",{pt:"Azul Céu Profundo",en:"Deep Sky Blue",es:"Azul Cielo Profundo",fr:"Bleu Ciel Profond",it:"Azzurro Cielo Profondo",de:"Tiefes Himmelblau"},"light_blues_greens",17,76],
    [74,"#B0C4DE",{pt:"Azul Aço Claro",en:"Light Steel Blue",es:"Azul Acero Claro",fr:"Bleu Acier Clair",it:"Azzurro Acciaio Chiaro",de:"Helles Stahlblau"},"light_blues_greens",71,25],
    [75,"#F0F8FF",{pt:"Azul Alice",en:"Alice Blue",es:"Azul Alicia",fr:"Bleu Alice",it:"Blu Alice",de:"Aliceblau"},"light_blues_greens",99,44],
    [76,"#F0FFFF",{pt:"Azul Celeste",en:"Azure",es:"Azur",fr:"Azur",it:"Azzurro Chiaro",de:"Azurblau"},"light_blues_greens",100,46],
    [77,"#ADFF2F",{pt:"Amarelo Esverdeado",en:"Green Yellow",es:"Amarillo Verdoso",fr:"Jaune Vert",it:"Giallo Verde",de:"Grüngelb"},"greens",51,5],
    [78,"#7FFF00",{pt:"Chartreuse",en:"Chartreuse",es:"Chartreuse",fr:"Chartreuse",it:"Chartreuse",de:"Chartreuse"},"greens",35,8],
    [79,"#7CFC00",{pt:"Verde Gramado",en:"Lawn Green",es:"Verde Césped",fr:"Vert Pelouse",it:"Verde Prato",de:"Rasengrün"},"greens",35,9],
    [80,"#00FF00",{pt:"Lima",en:"Lime",es:"Lima",fr:"Citron Vert",it:"Lime",de:"Limette"},"greens",15,55],
    [81,"#32CD32",{pt:"Verde Lima",en:"Lime Green",es:"Verde Lima",fr:"Vert Citron",it:"Verde Lime",de:"Limonengrün"},"greens",27,48],
    [82,"#98FB98",{pt:"Verde Pálido",en:"Pale Green",es:"Verde Pálido",fr:"Vert Pâle",it:"Verde Pallido",de:"Blassgrün"},"greens",67,44],
    [83,"#90EE90",{pt:"Verde Claro",en:"Light Green",es:"Verde Claro",fr:"Vert Clair",it:"Verde Chiaro",de:"Hellgrün"},"greens",63,44],
    [84,"#00FA9A",{pt:"Verde Primavera Médio",en:"Medium Spring Green",es:"Verde Primavera Medio",fr:"Vert Printemps Moyen",it:"Verde Primavera Medio",de:"Mittleres Frühlingsgrün"},"greens",42,100],
    [85,"#00FF7F",{pt:"Verde Primavera",en:"Spring Green",es:"Verde Primavera",fr:"Vert Printemps",it:"Verde Primavera",de:"Frühlingsgrün"},"greens",38,92],
    [86,"#3CB371",{pt:"Verde Mar Médio",en:"Medium Sea Green",es:"Verde Mar Medio",fr:"Vert Mer Moyen",it:"Verde Mare Medio",de:"Mittleres Meergrün"},"greens",38,61],
    [87,"#2E8B57",{pt:"Verde Mar",en:"Sea Green",es:"Verde Mar",fr:"Vert Mer",it:"Verde Mare",de:"Meergrün"},"greens",27,56],
    [88,"#228B22",{pt:"Verde Floresta",en:"Forest Green",es:"Verde Bosque",fr:"Vert Forêt",it:"Verde Foresta",de:"Waldgrün"},"greens",15,45],
    [89,"#008000",{pt:"Verde",en:"Green",es:"Verde",fr:"Vert",it:"Verde",de:"Grün"},"greens",3,47],
    [90,"#006400",{pt:"Verde Escuro",en:"Dark Green",es:"Verde Oscuro",fr:"Vert Foncé",it:"Verde Scuro",de:"Dunkelgrün"},"greens",0,45],
    [91,"#9ACD32",{pt:"Amarelo Verde",en:"Yellow Green",es:"Verde Amarillo",fr:"Vert Jaune",it:"Verde Giallo",de:"Gelbgrün"},"greens",44,10],
    [92,"#6B8E23",{pt:"Verde Oliva Escuro",en:"Olive Drab",es:"Oliva Apagado",fr:"Olive Terne",it:"Oliva Spento",de:"Olivgraubraun"},"greens",28,19],
    [93,"#808000",{pt:"Oliva",en:"Olive",es:"Oliva",fr:"Olive",it:"Oliva",de:"Oliv"},"greens",23,0],
    [94,"#556B2F",{pt:"Verde Oliva Escuro",en:"Dark Olive Green",es:"Verde Oliva Oscuro",fr:"Vert Olive Foncé",it:"Verde Oliva Scuro",de:"Dunkles Olivgrün"},"greens",23,28],
    [95,"#66CDAA",{pt:"Água-Marinha Média",en:"Medium Aquamarine",es:"Aguamarina Media",fr:"Aigue-Marine Moyenne",it:"Acquamarina Media",de:"Mittleres Aquamarin"},"greens",57,64],
    [96,"#8FBC8F",{pt:"Verde Mar Escuro",en:"Dark Sea Green",es:"Verde Mar Oscuro",fr:"Vert Mer Foncé",it:"Verde Mare Scuro",de:"Dunkles Meergrün"},"greens",58,40],
    [97,"#F0FFF0",{pt:"Orvalho de Mel",en:"Honeydew",es:"Rocío de Miel",fr:"Rosée de Miel",it:"Rugiada di Miele",de:"Honigtau"},"greens",97,38],
    [98,"#F5FFFA",{pt:"Creme de Menta",en:"Mint Cream",es:"Crema de Menta",fr:"Crème de Menthe",it:"Crema di Menta",de:"Minzcreme"},"greens",100,39],
    [99,"#1E90FF",{pt:"Azul Esquiva",en:"Dodger Blue",es:"Azul Evasor",fr:"Bleu Dodger",it:"Blu Dodger",de:"Dodgerblau"},"dark_blues",86,34],
    [100,"#6495ED",{pt:"Azul Centáurea",en:"Cornflower Blue",es:"Azul Aciano",fr:"Bleu Bleuet",it:"Blu Fiordaliso",de:"Kornblumenblau"},"dark_blues",100,67],
    [101,"#4682B4",{pt:"Azul Aço",en:"Steel Blue",es:"Azul Acero",fr:"Bleu Acier",it:"Blu Acciaio",de:"Stahlblau"},"dark_blues",74,88],
    [102,"#4169E1",{pt:"Azul Real",en:"Royal Blue",es:"Azul Real",fr:"Bleu Royal",it:"Blu Reale",de:"Königsblau"},"dark_blues",74,55],
    [103,"#0000FF",{pt:"Azul",en:"Blue",es:"Azul",fr:"Bleu",it:"Blu",de:"Blau"},"dark_blues",28,0],
    [104,"#0000CD",{pt:"Azul Médio",en:"Medium Blue",es:"Azul Medio",fr:"Bleu Moyen",it:"Blu Medio",de:"Mittelblau"},"dark_blues",17,29],
    [105,"#00008B",{pt:"Azul Escuro",en:"Dark Blue",es:"Azul Oscuro",fr:"Bleu Foncé",it:"Blu Scuro",de:"Dunkelblau"},"dark_blues",2,68],
    [106,"#000080",{pt:"Azul Marinha",en:"Navy",es:"Azul Marino",fr:"Bleu Marine",it:"Blu Marina",de:"Marineblau"},"dark_blues",0,74],
    [107,"#191970",{pt:"Azul Meia-Noite",en:"Midnight Blue",es:"Azul Medianoche",fr:"Bleu de Minuit",it:"Blu Mezzanotte",de:"Mitternachtsblau"},"dark_blues",11,95],
    [108,"#7B68EE",{pt:"Azul Ardósia Médio",en:"Medium Slate Blue",es:"Azul Pizarra Medio",fr:"Bleu Ardoise Moyen",it:"Blu Ardesia Medio",de:"Mittleres Schieferblau"},"dark_blues",90,65],
    [109,"#6A5ACD",{pt:"Azul Ardósia",en:"Slate Blue",es:"Azul Pizarra",fr:"Bleu Ardoise",it:"Blu Ardesia",de:"Schieferblau"},"dark_blues",73,77],
    [110,"#483D8B",{pt:"Azul Ardósia Escuro",en:"Dark Slate Blue",es:"Azul Pizarra Oscuro",fr:"Bleu Ardoise Foncé",it:"Blu Ardesia Scuro",de:"Dunkles Schieferblau"},"dark_blues",41,100],
    [111,"#E6E6FA",{pt:"Lavanda",en:"Lavender",es:"Lavanda",fr:"Lavande",it:"Lavanda",de:"Lavendel"},"purple_violet",100,8],
    [112,"#D8BFD8",{pt:"Cardo",en:"Thistle",es:"Cardo",fr:"Chardon",it:"Cardo",de:"Distel"},"purple_violet",83,8],
    [113,"#DDA0DD",{pt:"Ameixa",en:"Plum",es:"Ciruela",fr:"Prune",it:"Prugna",de:"Pflaume"},"purple_violet",77,22],
    [114,"#EE82EE",{pt:"Violeta",en:"Violet",es:"Violeta",fr:"Violet",it:"Viola",de:"Violett"},"purple_violet",74,44],
    [115,"#DA70D6",{pt:"Orquídea",en:"Orchid",es:"Orquídea",fr:"Orchidée",it:"Orchidea",de:"Orchidee"},"purple_violet",63,36],
    [116,"#FF00FF",{pt:"Fúcsia / Magenta",en:"Fuchsia / Magenta",es:"Fucsia / Magenta",fr:"Fuchsia / Magenta",it:"Fucsia / Magenta",de:"Fuchsie / Magenta"},"purple_violet",45,100],
    [117,"#BA55D3",{pt:"Orquídea Média",en:"Medium Orchid",es:"Orquídea Media",fr:"Orchidée Moyenne",it:"Orchidea Media",de:"Mittlere Orchidee"},"purple_violet",50,34],
    [118,"#9370DB",{pt:"Roxo Médio",en:"Medium Purple",es:"Púrpura Medio",fr:"Pourpre Moyen",it:"Porpora Medio",de:"Mittleres Lila"},"purple_violet",52,12],
    [119,"#663399",{pt:"Roxo Rebeca",en:"Rebecca Purple",es:"Púrpura Rebeca",fr:"Pourpre Rébecca",it:"Porpora Rebecca",de:"Rebeccalila"},"purple_violet",21,0],
    [120,"#8A2BE2",{pt:"Azul Violeta",en:"Blue Violet",es:"Azul Violeta",fr:"Bleu Violet",it:"Blu Viola",de:"Blauviolett"},"purple_violet",33,35],
    [121,"#9400D3",{pt:"Violeta Escuro",en:"Dark Violet",es:"Violeta Oscuro",fr:"Violet Foncé",it:"Viola Scuro",de:"Dunkles Violett"},"purple_violet",22,50],
    [122,"#9932CC",{pt:"Orquídea Escura",en:"Dark Orchid",es:"Orquídea Oscura",fr:"Orchidée Foncée",it:"Orchidea Scura",de:"Dunkle Orchidee"},"purple_violet",35,32],
    [123,"#8B008B",{pt:"Magenta Escuro",en:"Dark Magenta",es:"Magenta Oscuro",fr:"Magenta Foncé",it:"Magenta Scuro",de:"Dunkles Magenta"},"purple_violet",12,28],
    [124,"#800080",{pt:"Roxo",en:"Purple",es:"Púrpura",fr:"Pourpre",it:"Porpora",de:"Lila"},"purple_violet",9,21],
    [125,"#4B0082",{pt:"Índigo",en:"Indigo",es:"Índigo",fr:"Indigo",it:"Indaco",de:"Indigo"},"purple_violet",0,2],
    [126,"#FFFFFF",{pt:"Branco",en:"White",es:"Blanco",fr:"Blanc",it:"Bianco",de:"Weiß"},"grays",100,43],
    [127,"#FFFAFA",{pt:"Neve",en:"Snow",es:"Nieve",fr:"Neige",it:"Neve",de:"Schnee"},"grays",99,30],
    [128,"#F8F8FF",{pt:"Branco Fantasma",en:"Ghost White",es:"Blanco Fantasma",fr:"Blanc Fantôme",it:"Bianco Fantasma",de:"Geisterweiß"},"grays",98,57],
    [129,"#F5F5F5",{pt:"Branco Fumo",en:"White Smoke",es:"Humo Blanco",fr:"Blanc Fumée",it:"Bianco Fumo",de:"Rauchiges Weiß"},"grays",96,41],
    [130,"#DCDCDC",{pt:"Gainsboro",en:"Gainsboro",es:"Gainsboro",fr:"Gainsboro",it:"Gainsboro",de:"Gainsboro"},"grays",86,37],
    [131,"#D3D3D3",{pt:"Cinza Claro",en:"Light Gray / Grey",es:"Gris Claro",fr:"Gris Clair",it:"Grigio Chiaro",de:"Hellgrau"},"grays",83,36],
    [132,"#C0C0C0",{pt:"Prata",en:"Silver",es:"Plata",fr:"Argent",it:"Argento",de:"Silber"},"grays",75,32],
    [133,"#A9A9A9",{pt:"Cinza Escuro",en:"Dark Gray / Grey",es:"Gris Oscuro",fr:"Gris Foncé",it:"Grigio Scuro",de:"Dunkelgrau"},"grays",66,29],
    [134,"#808080",{pt:"Cinza",en:"Gray / Grey",es:"Gris",fr:"Gris",it:"Grigio",de:"Grau"},"grays",50,22],
    [135,"#696969",{pt:"Cinza Esbatido",en:"Dim Gray / Grey",es:"Gris Tenue",fr:"Gris Terne",it:"Grigio Fioco",de:"Mattgrau"},"grays",41,18],
    [136,"#778899",{pt:"Cinza Ardósia Claro",en:"Lt Slate Gray / Grey",es:"Gris Pizarra Claro",fr:"Gris Ardoise Clair",it:"Grigio Ardesia Chiaro",de:"Helles Schiefergrau"},"grays",53,100],
    [137,"#708090",{pt:"Cinza Ardósia",en:"Slate Gray / Grey",es:"Gris Pizarra",fr:"Gris Ardoise",it:"Grigio Ardesia",de:"Schiefergrau"},"grays",50,94],
    [138,"#2F4F4F",{pt:"Cinza Ardósia Escuro",en:"Dk Slate Gray / Grey",es:"Gris Pizarra Oscuro",fr:"Gris Ardoise Foncé",it:"Grigio Ardesia Scuro",de:"Dunkles Schiefergrau"},"grays",27,91],
    [139,"#000000",{pt:"Preto",en:"Black",es:"Negro",fr:"Noir",it:"Nero",de:"Schwarz"},"grays",0,0]
  ]
};

/**
 * @constant {Object} DEFAULT_REL_OPTIONS
 * Default relation-level options controlling behavior, layout, and feature availability.
 * Applied when creating a new relation or loading one without explicit options.
 *
 * Key property groups:
 *   - Editing: editable (master edit toggle)
 *   - Table display: show_multicheck, show_natural_order, show_id, show_column_kind, show_stats
 *   - Hierarchy: show_hierarchy, hierarchy_column, hierarchy_childs_column, hierarchy_show_column,
 *     hierarchy_root_value, hierarchy_initial_value
 *   - Inheritance: show_is_a, is_a_column, can_be_column
 *   - Templates: show_templates
 *   - Cardinality: cardinality_min, cardinality_max
 *   - UI behavior: single_item_mode, label_field_top_down, OnDoubleClickAction
 *   - Menu configuration: general_view_options, general_always_visible_options,
 *     general_line_options, general_multi_options
 *   - Feature toggles: show_filter_comparison, show_filter_criteria, show_filter_topn,
 *     show_filter_outliers, show_binning, show_derived_columns, show_cartesian_product,
 *     show_formatting, show_groupby, kind_specific
 *   - State: columns_visible, sortCriteria, filters, formatting, groupByColumns
 *   - Data integrity: unique_candidate_keys
 *   - Ordering: order (DragDrop_Order, Coluna_Order)
 *   - Drill-down: drill_down_rel_options
 *
 * Note: `order.Coluna_Order` uses mixed Portuguese/English naming ('Coluna' = column in PT).
 *
 * Consumed by: relation-builder.js (initRelationInstance), options.js (options panel),
 * structure.js (options editor), schema.js (serialization).
 */
export const DEFAULT_REL_OPTIONS = {
  editable: false,
  spreadsheet_editable: false,
  show_multicheck: false,
  show_natural_order: false,
  show_id: true,
  show_column_kind: true,
  show_stats: true,
  show_hierarchy: false,
  hierarchy_column: 'parent',
  hierarchy_childs_column: 'childs',
  hierarchy_show_column: '',
  hierarchy_root_value: '',
  hierarchy_initial_value: null,
  show_is_a: false,
  is_a_column: 'is_a',
  can_be_column: 'can_be',
  is_a_parent: null,
  can_be_children: [],
  show_templates: true,
  cardinality_min: 0,
  cardinality_max: null,
  single_item_mode: 'dialog',
  label_field_top_down: true,
  OnDoubleClickAction: 'view',
  composite_storage_mode: 'default',
  general_view_options: ['Table', 'Spreadsheet', 'Cards', 'Agenda', 'Pivot', 'Analysis', 'AI', 'Saved', 'Structure'],
  general_always_visible_options: ['New', 'New Fast', 'Advanced Search', 'Paper Form', 'Import from File', 'Export to file', 'Give Feedback', 'Lessons'],
  general_superadmin_options: ['Integrity Check', 'Superadmin Menu', 'Schema Menu', 'CDM Menu', 'Epistemic Menu', 'Output State', 'Output State Full', 'Select One', 'Select Many', 'Choose Many', 'Remove Duplicates', 'Relation JSON', 'Generate Demo Data'],
  general_line_options: ['View', 'Edit', 'Copy', 'New', 'New Fast', 'Delete', 'Paper Form'],
  general_multi_options: ['Invert Page', 'Invert All', 'Remove Checked', 'Remove Unchecked', 'Multi View', 'Multi Edit', 'Multi Copy', 'Multi Delete', 'Group Edit', 'Merge', 'Clear Outside Page'],
  show_filter_comparison: true,
  show_filter_criteria: true,
  show_filter_topn: true,
  show_filter_outliers: true,
  show_binning: true,
  show_derived_columns: true,
  show_cartesian_product: true,
  show_formatting: true,
  show_groupby: true,
  kind_specific: true,
  columns_visible: null,
  sortCriteria: [],
  filters: {},
  formatting: {},
  groupByColumns: [],
  ssFormats: {},
  ssRowHeights: {},
  savedSearches: [],
  unique_candidate_keys: [],
  manual_order: [],
  order: {
    DragDrop_Order: true,
    Coluna_Order: 'order'
  },
  drill_down_rel_options: null
};

/**
 * @constant {string[]} TEMPLATE_ALWAYS_VISIBLE_OPS
 * Template-related action options that are gated by the relation's
 * `show_templates` flag. They are appended to the actions menu when templates
 * are enabled and stripped out when disabled, regardless of what the relation's
 * `general_always_visible_options` checklist lists.
 */
export const TEMPLATE_ALWAYS_VISIBLE_OPS = ['Template Manage', 'Template Enter', 'Template Exit', 'Template Apply'];

/**
 * Resolves the effective `show_templates` flag for a relation being loaded,
 * applying the legacy migration in one place so every load path agrees.
 *
 * Rules:
 *   1. An explicit `show_templates` value (true or false) always wins.
 *   2. Otherwise, if the persisted `general_always_visible_options` checklist
 *      still lists any template op (older relations baked them into the default
 *      checklist), the flag defaults to true so those actions don't silently
 *      vanish now that templates are gated by the flag.
 *   3. Otherwise it falls back to the standard default (true) — templates are on
 *      by default for every relation.
 *
 * Used by every rel_options load/merge path (parseRelation, initRelationInstance)
 * so the parse→init ordering can't defeat the migration.
 * @param {object} parsedRelOptions - The raw, pre-merge rel_options from input
 * @returns {boolean} The effective show_templates flag
 */
export function resolveShowTemplatesFlag(parsedRelOptions) {
  if (!parsedRelOptions) return DEFAULT_REL_OPTIONS.show_templates;
  if (parsedRelOptions.show_templates !== undefined) return parsedRelOptions.show_templates;
  const checklist = parsedRelOptions.general_always_visible_options;
  if (Array.isArray(checklist) && checklist.some(op => TEMPLATE_ALWAYS_VISIBLE_OPS.includes(op))) {
    return true;
  }
  return DEFAULT_REL_OPTIONS.show_templates;
}

/**
 * Shallow-clones a default value so callers never share (and mutate) the
 * arrays/objects baked into DEFAULT_REL_OPTIONS.
 * @param {*} val - A default value from DEFAULT_REL_OPTIONS
 * @returns {*} A safe-to-mutate copy (or the value itself for primitives)
 */
function cloneRelOptionDefault(val) {
  if (Array.isArray(val)) return [...val];
  if (val && typeof val === 'object') return { ...val };
  return val;
}

/**
 * Merges a relation's persisted rel_options over DEFAULT_REL_OPTIONS, applying
 * defaults for every missing/null field. This is the single source of truth for
 * the rel_options merge so every load path (parseRelation, initRelationInstance)
 * preserves exactly the same set of saved options — no path can silently drop a
 * field (e.g. inheritance/hierarchy settings) by forgetting to list it.
 *
 * Every key declared in DEFAULT_REL_OPTIONS is carried through; default
 * arrays/objects are cloned so the shared DEFAULT_REL_OPTIONS is never mutated.
 * The `show_templates` flag is resolved via resolveShowTemplatesFlag to keep the
 * legacy migration consistent. Non-DEFAULT keys (e.g. the deserialized `uiState`)
 * are left to the caller to apply on top of the returned object.
 *
 * When templates are enabled, the four template ops (Manage/Enter/Exit/Apply) are
 * seeded into `general_always_visible_options` additively — they are appended only
 * if missing, so a relation's existing actions are never removed and the Structure
 * checklist shows them pre-checked. A user can still uncheck them per relation (the
 * effective menu reads the live checklist, see getEffectiveAlwaysVisibleOptions),
 * and an explicit `show_templates: false` skips the seeding entirely.
 *
 * @param {object} parsedRelOptions - The raw, pre-merge rel_options from input
 * @returns {object} A fresh, fully-populated rel_options object
 */
export function mergeRelOptions(parsedRelOptions) {
  const src = parsedRelOptions || {};
  const merged = {};
  for (const key of Object.keys(DEFAULT_REL_OPTIONS)) {
    if (key === 'show_templates') {
      merged.show_templates = resolveShowTemplatesFlag(src);
      continue;
    }
    merged[key] = src[key] ?? cloneRelOptionDefault(DEFAULT_REL_OPTIONS[key]);
  }
  merged.savedSearches = Array.isArray(src.savedSearches) ? structuredClone(src.savedSearches) : [];
  if (merged.show_templates) {
    if (!Array.isArray(merged.general_always_visible_options)) {
      merged.general_always_visible_options = [];
    }
    for (const op of TEMPLATE_ALWAYS_VISIBLE_OPS) {
      if (!merged.general_always_visible_options.includes(op)) {
        merged.general_always_visible_options.push(op);
      }
    }
  }
  return merged;
}

/**
 * @constant {Object} DEFAULT_UI_STATE
 * Default transient UI state for a relation instance.
 * Unlike DEFAULT_REL_OPTIONS (which is saved with the relation), UI state is ephemeral
 * and represents the current viewing/interaction state. It can optionally be persisted
 * via the Saved Views feature.
 *
 * Key properties:
 *   - Navigation: currentView, pageSize, currentPage, cardsPageSize, cardsCurrentPage
 *   - Selection: selectedRows (serialized as Array, converted to Set at runtime),
 *     highlightedRow, selectedColumns
 *   - Sorting/filtering: sortCriteria, filters, formatting, quickSearchText
 *   - Grouping: groupByColumns, groupedData, groupAllKeepVisible, expandedGroups,
 *     groupBySelectedValues
 *   - Views: pivotConfig, diagramNodes, analysisResult, advancedSearch
 *   - Computed indices: filteredIndices, sortedIndices
 *   - Hierarchy: currentHierarchyValue, showAllDescendants
 *   - Layout: manualResizeHeight, columns_visible
 *
 * Consumed by: state.js (state initialization), relation-builder.js (view switching),
 * filtering.js, sorting.js, pagination, and all view modules.
 */
export const DEFAULT_UI_STATE = {
  currentView: 'table',
  pageSize: 10,
  currentPage: 1,
  manualResizeHeight: null,
  cardsPageSize: 12,
  cardsCurrentPage: 1,
  selectedRows: [],        // Array for JSON serialization (converted to Set at runtime)
  highlightedRow: null,    // Currently highlighted/focused row index
  sortCriteria: [],
  filters: {},
  formatting: {},
  ssFormats: {},           // Spreadsheet per-cell formatting keyed by "rowIdx:colIdx"
  ssRowHeights: {},        // Spreadsheet per-row heights keyed by relation rowIdx
  groupByColumns: [],
  groupedData: null,
  groupAllKeepVisible: false,
  expandedGroups: [],      // Array for JSON serialization (converted to Set at runtime)
  groupBySelectedValues: {},
  selectedColumns: [],     // Array for JSON serialization (converted to Set at runtime)
  pivotConfig: { rowColumn: null, colColumn: null, values: [] },
  diagramNodes: [],
  filteredIndices: [],
  sortedIndices: [],
  quickSearchText: '',     // Quick search filter text
  currentHierarchyValue: null,  // Current hierarchy level (null = use hierarchy_root_value from rel_options)
  showAllDescendants: false,    // When true, show all descendants not just direct children
  columns_visible: null,
  analysisResult: null,
  advancedSearch: null,
  advancedSearchApplied: null
};

/**
 * @constant {Set<string>} CARDINALITY_BLOCKED_ALWAYS_VISIBLE
 * Set of always-visible toolbar action IDs that should be disabled when the relation
 * has reached its cardinality_max (maximum number of rows).
 * Prevents creating new rows or importing data that would exceed the limit.
 * Consumed by: relation-builder.js (toolbar rendering, action enablement).
 */
export const CARDINALITY_BLOCKED_ALWAYS_VISIBLE = new Set(['new-row', 'new-fast-row', 'import-file']);

/**
 * @constant {Set<string>} CARDINALITY_BLOCKED_LINE
 * Set of per-row action IDs that should be disabled when the relation has reached
 * its cardinality_max. Prevents row copy and new row creation at the line level.
 * Consumed by: relation-builder.js (row context menu rendering).
 */
export const CARDINALITY_BLOCKED_LINE = new Set(['copy-row', 'new-row', 'new-fast-row', 'insert-above', 'insert-below']);

/**
 * @constant {Set<string>} CARDINALITY_BLOCKED_MULTI
 * Set of multi-row action IDs that should be disabled when the relation has reached
 * its cardinality_max. Prevents bulk copy operations that would exceed the limit.
 * Consumed by: multi-operations.js (multi-action menu rendering).
 */
export const CARDINALITY_BLOCKED_MULTI = new Set(['multi-copy']);

/**
 * @constant {string[]} AUDIT_ATTRIBUTE_KINDS
 * List of attribute kind identifiers that represent audit/tracking fields.
 * These are auto-populated system fields recording who created/modified a record and when.
 * Used to identify audit columns for special handling: they are typically readonly,
 * auto-filled, and excluded from user editing forms.
 * Consumed by: audit.js (audit field population), cell-editors.js (readonly enforcement),
 * row-operations.js (form field skipping for audit kinds).
 */
export const AUDIT_ATTRIBUTE_KINDS = ['created_by', 'last_modified_by', 'created_when', 'last_modified_when'];

