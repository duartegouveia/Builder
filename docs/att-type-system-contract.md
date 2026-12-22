# The Att / Type System Contract

This document formalizes the attribute (Att) and type system used by the Relation
Builder. It is the conceptual contract behind `client/src/core/constants.js`
(`ATT_KIND_MAP`, `DEFAULT_ATT`) and `client/src/core/kind-registry.js`
(`KIND_REGISTRY` and the capability layer).

It answers three questions:

1. How a bare basic type (e.g. `"string"`) expands into a full **Att** object.
2. What every field on `DEFAULT_ATT` means.
3. How `ATT_KIND_MAP` and `KIND_REGISTRY` differ and how they work together.

---

## 1. From basic type to Att

Every column in a relation is described by an **Att** (attribute) object. The Att
carries the column's kind, its labels, its visibility flags, its validation rules,
its demo-data hints, and its DataPot epistemic flags.

A column can be authored in shorthand — for example just a kind string such as
`"text"` or `"association"` — but internally the system always works with a fully
expanded Att. Expansion means: start from `DEFAULT_ATT`, then overlay whatever the
author specified.

```
authored shorthand            expanded Att
------------------            ------------
"text"               ->       { ...DEFAULT_ATT, attribute_kind: ['text'] }
{ name: 'Price',     ->       { ...DEFAULT_ATT, name: 'Price',
  attribute_kind:                  attribute_kind: ['number'], mandatory: true }
  ['number'],
  mandatory: true }
```

Key points of the expansion contract:

- **`attribute_kind` is always an array.** The default is `['text']`. The *first*
  element is the primary kind; additional elements are reserved for composite/multi
  scenarios. Single-kind columns therefore look like `['number']`, `['association']`,
  etc.
- **A kind is not the same as a type.** The authored kind (e.g. `checkbox`) is
  resolved to an internal **type token** (e.g. `boolean`) via `ATT_KIND_MAP`. Most
  rendering and editing branches switch on the resolved *type*, not the raw kind.
- **Unknown kinds resolve to themselves.** `resolveKindType('widget')` returns
  `'widget'`, so callers always get a usable string even for kinds outside the map.
- **Kind-specific sub-config objects are NOT part of `DEFAULT_ATT`.** Config blocks
  such as `number`, `group`, `tabsheet`, `object`, `html`, `button`, `qr_code`,
  `gps`, `credit_card`, `bank_account`, `regexp`, `guid`, `ulid` are initialized
  separately by their own default-config constants when the kind requires them.

---

## 2. `DEFAULT_ATT` field reference

`DEFAULT_ATT` (in `client/src/core/constants.js`) is the canonical baseline for
every Att. Fields are grouped by purpose below.

### Kind & identity
| Field | Default | Meaning |
| --- | --- | --- |
| `attribute_kind` | `['text']` | Array of kind identifiers; element 0 is the primary kind. |
| `entity` | `''` | Schema.org / domain entity this attribute represents (optional). |
| `entity_as` | `''` | Alias/role for the entity when the same entity appears more than once. |
| `name` | `''` | Internal column name (the key used in row data and serialization). |
| `short_name` | `''` | Compact label for narrow layouts. |

### Labels & presentation
| Field | Default | Meaning |
| --- | --- | --- |
| `show_label` | `true` | Whether the column label is shown. |
| `label_prefix` | `''` | Text rendered before the label. |
| `label_suffix` | `''` | Text rendered after the label. |
| `label_field_orientation` | `'horizontal'` | Label-vs-field layout direction. |
| `display_orientation` | `'vertical'` | Field content layout direction. |
| `show_description` | `true` | Whether the description is shown. |
| `description` | `''` | Human-readable help text. |
| `prefix` | `''` | Text rendered before the *value* (e.g. a currency symbol). |
| `suffix` | `''` | Text rendered after the *value* (e.g. a unit). |
| `interface_width` | `''` | Optional explicit column/field width hint. |
| `class` | `[]` | Extra CSS classes applied to the field. |

### Behaviour flags
| Field | Default | Meaning |
| --- | --- | --- |
| `visible` | `true` | Master visibility switch for the column. |
| `readonly` | `false` | If true, the column renders but is never editable. |
| `autocomplete` | `false` | Enables autocomplete behaviour where supported. |
| `save_to_database` | `true` | If false, the value is transient (never persisted). |
| `mandatory` | `false` | Value is required. |
| `recommended` | `false` | Value is recommended. Legacy `recomended` is accepted when reading older models. |
| `multiple` | `false` | The column holds multiple values. |
| `default_value` | `null` | Initial value for new rows. |

### Length & format constraints
| Field | Default | Meaning |
| --- | --- | --- |
| `length_max` | `null` | Maximum length/size, or null for unbounded. |
| `length_min` | `null` | Minimum length/size, or null. |
| `validation_regex` | `null` | Optional regex the value must match. |
| `validations` | `[]` | Array of structured validation rule descriptors (see field-validation). |
| `conditions` | `[]` | Array of conditional-logic descriptors. |

### Relational
| Field | Default | Meaning |
| --- | --- | --- |
| `association` | `null` | Association config for `association`/relational kinds. |
| `options_source` | `null` | Source for select/radio option lists. |
| `unique_in_relation` | `false` | Value must be unique across the whole relation. |
| `unique_in_multiple` | `false` | Value must be unique within a multi-value cell. |
| `in_group` | `''` | Name of a group-kind column this attribute belongs to (empty = ungrouped). |

### DataPot epistemic flags
These activate the DataPot epistemic layer for the attribute (see the master plan
in `docs/datapot-epistemic-layer-master-plan.md`):
`datapot_show_attribute_details`, `datapot_temporal`, `datapot_objective`,
`datapot_subjective`, `datapot_subjective_fuzzy_belief`,
`datapot_subjective_justified`, `datapot_subjective_justified_fuzzy_belief`.
All default to `false`.

### Demo-data hints
| Field | Default | Meaning |
| --- | --- | --- |
| `demo_data_use_ai` | `true` | Allow AI-generated demo values for this column. |
| `demo_data_relevant_attributes` | `[]` | Other columns to consider when generating demo data. |
| `demo_data_skip` | `false` | Skip this column during demo generation. |
| `demo_data_fn` | `null` | Custom generator function/descriptor. |
| `demo_data_distributions` | `null` | Distribution config for generated values. |

### Per-mode visibility
A family of `visible_in_*` booleans (all default `true`) gates whether the column
appears in a given UI mode: `visible_in_view`, `visible_in_edit`, `visible_in_new`,
`visible_in_advanced_search`, `visible_in_delete`, `visible_in_copy`,
`visible_in_multi_copy`, `visible_in_multi_delete`, `visible_in_multi_view`,
`visible_in_multi_edit`, `visible_in_multi_merge`, `visible_in_multi_group_edit`,
`visible_in_export_pdf`, `visible_in_export_excel`, `visible_in_export_csv`.

---

## 3. `ATT_KIND_MAP` vs `KIND_REGISTRY`

These two structures play different roles and should not be confused.

### `ATT_KIND_MAP` — the kind enumeration and type resolver
- Location: `client/src/core/constants.js`.
- Shape: `{ <kind>: <internal type token> }`.
- It is the **exhaustive list of every supported kind** in the system. If a kind is
  not a key here, it is not "known".
- It maps each kind to the internal type the rendering/editing code switches on.
  Many entries self-map (`'group' -> 'group'`); some normalize
  (`'checkbox' -> 'boolean'`, `'association' -> 'relation'`, `'media' -> 'file'`).
- Categories covered: basic data types, rich types (file/textarea/html/i18n/code),
  relational (association/pointer/lookup), UI-only (group/button/tabsheet/range),
  multi-value variants (`multi_*`), identifiers (guid/ulid/fid/isbn/credit_card/
  bank_account/regular_expression), the full set of mathematical-expression
  operators (numeric, logical, set-theory), and audit kinds.

### `KIND_REGISTRY` — per-kind behaviour for *specialized* kinds only
- Location: `client/src/core/kind-registry.js`.
- Shape: `{ <kind>: { validate, format, parse, generate, ... } }`.
- It holds **custom logic** only for kinds that need it: `guid`, `ulid`,
  `credit_card`, `bank_account`, `isbn`, `regular_expression`, `fid`.
- Standard kinds (`string`, `number`, `date`, …) are NOT registered here; they are
  handled directly by the rendering/validation code. Absence from `KIND_REGISTRY`
  does **not** mean a kind is unknown — `ATT_KIND_MAP` is the source of truth for
  what is known.

### The capability layer (canonical lookup)
`kind-registry.js` is the single canonical place to ask what a kind can do. It
imports `ATT_KIND_MAP` (and the kind-set constants) from `constants.js` — a
one-directional dependency, so there is no import cycle.

| Function | Returns |
| --- | --- |
| `getAllKinds()` | `string[]` — every kind key in `ATT_KIND_MAP` (the canonical enumeration). |
| `resolveKindType(kind)` | the internal type token; unknown kinds resolve to themselves. |
| `getKindCapabilities(kind)` | `{ kind, type, known, render, edit, validate, calculate }`. |

`getKindCapabilities` is the contract every consumer should agree on:

- `known` — kind exists in `ATT_KIND_MAP`.
- `render` — every known kind produces a cell/field rendering.
- `edit` — kind yields a user-editable input. False for containers
  (`group`/`tabsheet`/`accordion`), `button`, and audit kinds
  (`created_by`/`last_modified_by`/`created_when`/`last_modified_when`).
- `validate` — kind has value-level validation, either via a registered `validate`
  method in `KIND_REGISTRY` or because its resolved type is one of the
  built-in validatable types (`number`, `email`, `tel`, `url`, `i18n`, `object`).
- `calculate` — kind is a computable expression (numeric / proposition / set kind)
  or the derived `lookup` kind.

### How they fit together
```
author kind  ──ATT_KIND_MAP──▶  internal type  ──▶  render/edit branch
     │                                                     ▲
     └──KIND_REGISTRY──▶ specialized validate/format/parse ┘
     │
     └──getKindCapabilities()──▶ {known, render, edit, validate, calculate}
```

A consumer that needs to know *whether* and *how* to handle a kind should call
`getKindCapabilities(kind)` rather than re-deriving the answer from `ATT_KIND_MAP`,
`KIND_REGISTRY`, or hardcoded kind lists. This keeps every module in agreement.
