/**
 * @file qa-text-relation.js — Virtual QA relation for the `text` attribute kind.
 *
 * Loaded only when the URL contains `?qa=text`. Provides a relation pre-populated
 * with several columns that each exercise a distinct configuration of the `text`
 * kind, plus a set of edge-case rows. Not registered in CDM, not persisted, and
 * does not appear in any menu.
 *
 * @module qa/qa-text-relation
 */

export const QA_TEXT_RELATION = {
  pot: 'relation',
  guid: '',
  name: 'qa_text',
  title: {
    en: 'QA — Text Attribute',
    pt: 'QA — Atributo Texto'
  },
  columns: {
    id: 'id',
    simple_text: {
      attribute_kind: ['text'],
      name: { en: 'Simple Text', pt: 'Texto Simples' },
      description: 'Plain text with no constraints.'
    },
    required_text: {
      attribute_kind: ['text'],
      name: { en: 'Required', pt: 'Obrigatório' },
      mandatory: true,
      description: 'Text marked as mandatory (cannot be empty).'
    },
    unique_text: {
      attribute_kind: ['text'],
      name: { en: 'Unique', pt: 'Único' },
      unique_in_relation: true,
      description: 'Text whose value must be unique across rows.'
    },
    default_text: {
      attribute_kind: ['text'],
      name: { en: 'With Default', pt: 'Com Omissão' },
      default_value: 'default value',
      description: 'Text pre-filled with a default value on new rows.'
    },
    minmax_text: {
      attribute_kind: ['text'],
      name: { en: 'Min/Max Length', pt: 'Comprimento Min/Máx' },
      length_min: 3,
      length_max: 20,
      description: 'Text with min length 3 and max length 20.'
    },
    regex_text: {
      attribute_kind: ['text'],
      name: { en: 'Regex (UPPERCASE)', pt: 'Regex (MAIÚSCULAS)' },
      validation_regex: '^[A-Z]{2,}$',
      description: 'Text validated against ^[A-Z]{2,}$ regex.'
    },
    prefix_suffix_text: {
      attribute_kind: ['text'],
      name: { en: 'Prefix/Suffix', pt: 'Prefixo/Sufixo' },
      prefix: '«',
      suffix: '»',
      description: 'Text rendered with surrounding prefix/suffix decoration.'
    },
    readonly_text: {
      attribute_kind: ['text'],
      name: { en: 'Readonly', pt: 'Só Leitura' },
      readonly: true,
      default_value: 'sealed',
      description: 'Text that cannot be edited via the UI.'
    },
    short_text: {
      attribute_kind: ['text'],
      name: { en: 'Short Width', pt: 'Largura Curta' },
      interface_width: 'short',
      description: 'Text rendered with the short interface width.'
    },
    long_text: {
      attribute_kind: ['text'],
      name: { en: 'Long Width', pt: 'Largura Longa' },
      interface_width: 'long',
      description: 'Text rendered with the long interface width.'
    },
    formatted_text: {
      attribute_kind: ['text'],
      name: { en: 'Formatted', pt: 'Formatado' },
      description: 'Text targeted by a conditional formatting rule (see rel_options.formatting).'
    }
  },
  options: {},
  rel_options: {
    editable: true,
    show_multicheck: true,
    show_natural_order: true,
    show_id: true,
    show_column_kind: true,
    show_stats: true,
    single_item_mode: 'dialog',
    label_field_top_down: true,
    OnDoubleClickAction: 'view',
    general_view_options: ['Table', 'Cards', 'Agenda', 'Pivot', 'Analysis', 'AI', 'Saved', 'Structure'],
    general_always_visible_options: [
      'New', 'New Fast', 'Advanced Search', 'Paper Form',
      'Import from File', 'Export to file', 'Integrity Check',
      'Generate Demo Data', 'Remove Duplicates'
    ],
    general_line_options: ['View', 'Edit', 'Copy', 'New', 'New Fast', 'Delete', 'Paper Form'],
    general_multi_options: [
      'Invert Page', 'Invert All', 'Remove Checked', 'Remove Unchecked',
      'Multi View', 'Multi Edit', 'Multi Copy', 'Multi Delete', 'Group Edit', 'Merge'
    ],
    formatting: {
      11: [
        {
          condition: { contains: 'flag' },
          style: { backgroundColor: '#fde68a', color: '#7c2d12', fontWeight: 'bold' }
        }
      ]
    },
    unique_candidate_keys: [['unique_text']]
  },
  items: [
    [1,  'hello world',                'alpha',     'alpha',   'default value', 'abc',                 'AB',     'plain', 'sealed', 'sx', 'lx', 'flag this row'],
    [2,  '',                           'beta',      'beta',    'default value', 'abcd',                'HELLO',  'core', 'sealed', 'sx', 'lx', 'normal'],
    [3,  'a very long string that should test wrapping behaviour and truncation in narrow columns or cards', 'gamma', 'gamma', 'default value', 'twelve chars', 'WORLD', 'wide', 'sealed', 'sx', 'lx', 'long entry'],
    [4,  'café São Tomé — açaí',       'delta',     'delta',   'default value', 'unicode',             'UNI',    'utf8', 'sealed', 'sx', 'lx', 'unicode 🚀'],
    [5,  '😀 emoji 🎉 row',            'epsilon',   'epsilon', 'default value', 'emoji',               'OK',     'emo',  'sealed', 'sx', 'lx', 'flag emoji'],
    [6,  '   spaces only   ',          'zeta',      'zeta',    'default value', '   ',                 'SPC',    'spc',  'sealed', 'sx', 'lx', 'normal'],
    [7,  '<script>alert(1)</script>',  'eta',       'eta',     'default value', '<b>x</b>',            'TAG',    'sec',  'sealed', 'sx', 'lx', 'flag xss'],
    [8,  '"quoted & special"',         'theta',     'theta',   'default value', 'q&a',                 'QA',     'esc',  'sealed', 'sx', 'lx', 'normal'],
    [9,  '12345',                      'iota',      'iota',    'default value', 'numeric',             'NUM',    'num',  'sealed', 'sx', 'lx', 'normal'],
    [10, 'مرحبا بالعالم',              'kappa',     'kappa',   'default value', 'rtl',                 'RTL',    'rtl',  'sealed', 'sx', 'lx', 'normal'],
    [11, 'duplicate-row',              'lambda',    'gamma',   'default value', 'dup',                 'DUP',    'dup',  'sealed', 'sx', 'lx', 'flag duplicate'],
    [12, 'tab\tand\nnewline',          'mu',        'mu',      'default value', 'whitespace',          'WS',     'ws',   'sealed', 'sx', 'lx', 'normal'],
    [13, 'mixed CASE Text 123',        'nu',        'nu',      'default value', 'mixed',               'MIX',    'mix',  'sealed', 'sx', 'lx', 'normal'],
    [14, null,                         'xi',        'xi',      'default value', null,                  null,     null,   'sealed', null, null, null],
    [15, 'leading-zero 007',           'omicron',   'omicron', 'default value', '007',                 'ZER',    'zer',  'sealed', 'sx', 'lx', 'normal']
  ],
  log: []
};
