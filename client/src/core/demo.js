import { DEFAULT_REL_OPTIONS } from './constants.js';

let _deps = {};

export function setDemoDeps(deps) {
  _deps = deps;
}

function generateRandomString(length = 8) {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function generateRandomValue(type, nestedRelationSchema = null) {
  switch (type) {
    case 'boolean':
      return Math.random() > 0.5;
    case 'string':
      const names = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry', 'Iris', 'Jack'];
      return names[Math.floor(Math.random() * names.length)] + '_' + generateRandomString(4);
    case 'textarea':
      const lines = Math.floor(Math.random() * 3) + 1;
      let text = '';
      for (let i = 0; i < lines; i++) {
        text += 'Line ' + (i + 1) + ': ' + generateRandomString(12) + '\n';
      }
      return text.trim();
    case 'number': {
      const val = parseFloat((Math.random() * 1000).toFixed(2));
      return { input: String(val), value: val, error: null };
    }
    case 'int':
      return Math.floor(Math.random() * 1000) - 500;
    case 'float':
      return parseFloat((Math.random() * 1000 - 500).toFixed(3));
    case 'date':
      const d = new Date(Date.now() - Math.floor(Math.random() * 365 * 24 * 60 * 60 * 1000));
      return d.toISOString().split('T')[0];
    case 'datetime':
      const dt = new Date(Date.now() - Math.floor(Math.random() * 365 * 24 * 60 * 60 * 1000));
      return dt.toISOString().replace('T', ' ').substring(0, 19);
    case 'time':
      const h = String(Math.floor(Math.random() * 24)).padStart(2, '0');
      const m = String(Math.floor(Math.random() * 60)).padStart(2, '0');
      const s = String(Math.floor(Math.random() * 60)).padStart(2, '0');
      return `${h}:${m}:${s}`;
    case 'password': {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
      let pw = '';
      for (let i = 0; i < 10 + Math.floor(Math.random() * 6); i++) pw += chars[Math.floor(Math.random() * chars.length)];
      return pw;
    }
    case 'email': {
      const domains = ['gmail.com', 'outlook.com', 'yahoo.com', 'empresa.pt', 'example.org', 'mail.com'];
      const firstNames = ['ana', 'carlos', 'maria', 'jose', 'pedro', 'sofia', 'joao', 'rita', 'miguel', 'beatriz'];
      const lastNames = ['silva', 'santos', 'ferreira', 'pereira', 'oliveira', 'costa', 'rodrigues', 'martins'];
      return firstNames[Math.floor(Math.random() * firstNames.length)] + '.' + lastNames[Math.floor(Math.random() * lastNames.length)] + Math.floor(Math.random() * 100) + '@' + domains[Math.floor(Math.random() * domains.length)];
    }
    case 'tel': {
      const prefixes = ['+351 91', '+351 92', '+351 93', '+351 96', '+44 7', '+34 6', '+33 6', '+49 15'];
      const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
      let num = '';
      for (let i = 0; i < 7; i++) num += Math.floor(Math.random() * 10);
      return prefix + num;
    }
    case 'url': {
      const sites = ['https://www.example.com', 'https://docs.empresa.pt', 'https://github.com/user/repo', 'https://pt.wikipedia.org/wiki/Artigo', 'https://www.google.com/maps', 'https://api.service.io/v2', 'https://blog.tech.org/post'];
      return sites[Math.floor(Math.random() * sites.length)] + '/' + generateRandomString(6);
    }
    case 'search': {
      const terms = ['dados científicos', 'análise estatística', 'machine learning', 'base de dados', 'inteligência artificial', 'visualização de dados', 'algoritmo genético', 'rede neural', 'processamento de texto', 'computação distribuída'];
      return terms[Math.floor(Math.random() * terms.length)];
    }
    case 'color': {
      const colors = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c', '#e67e22', '#34495e', '#16a085', '#c0392b', '#2980b9', '#27ae60', '#f1c40f', '#8e44ad'];
      return colors[Math.floor(Math.random() * colors.length)];
    }
    case 'radio':
      return null;
    case 'file':
      return null;
    case 'guid':
      return _deps.generateGuid ? _deps.generateGuid() : null;
    case 'ulid':
      return _deps.generateUlid ? _deps.generateUlid() : null;
    case 'fid':
      return null;
    case 'relation':
      if (nestedRelationSchema) {
        const defaultCounter = { value: 1 };
        return generateNestedRelation(nestedRelationSchema, defaultCounter);
      }
      return null;
    default:
      return null;
  }
}

function generateNestedRelation(schema, idCounter) {
  const numRows = Math.floor(Math.random() * 4) + 1; // 1-4 rows
  const columnNames = Object.keys(schema.columns);
  const columnTypes = Object.values(schema.columns);
  const items = [];
  
  for (let i = 0; i < numRows; i++) {
    const row = columnTypes.map((type, idx) => {
      const colName = columnNames[idx];
      if (type === 'id' || colName === 'id') {
        return String(idCounter.value++);
      }
      if (Math.random() < 0.1) return null; // 10% nulls
      return generateRandomValue(type);
    });
    items.push(row);
  }
  
  return {
    pot: 'relation',
    columns: schema.columns,
    options: schema.options || {},
    rel_options: { ...DEFAULT_REL_OPTIONS },
    items: items
  };
}

export function generateDemoRelation() {
  const resolveColumnKind = _deps.resolveColumnKind;
  const isAttObject = _deps.isAttObject;
  const isMultiType = _deps.isMultiType;
  const getMultiBaseType = _deps.getMultiBaseType;
  const isAuditAtt = _deps.isAuditAtt;
  const getAuditKind = _deps.getAuditKind;
  const createEmptyFileRelation = _deps.createEmptyFileRelation;
  const generateGuid = _deps.generateGuid;
  const generateUlid = _deps.generateUlid;
  const gregorianToJDN = _deps.gregorianToJDN;

  const ordersSchema = {
    columns: {
      id: 'id',
      product: 'string',
      quantity: 'int',
      price: 'float'
    }
  };
  
  const tagsSchema = {
    columns: {
      id: 'id',
      tag_name: 'string',
      priority: 'int'
    }
  };
  
  const columns = {
    id: 'id',
    guid_col: {
      attribute_kind: ['guid'],
      name: { pt: 'GUID', en: 'GUID', es: 'GUID', fr: 'GUID', it: 'GUID', de: 'GUID' }
    },
    ulid_col: {
      attribute_kind: ['ulid'],
      name: { pt: 'ULID', en: 'ULID', es: 'ULID', fr: 'ULID', it: 'ULID', de: 'ULID' }
    },
    fid_col: {
      attribute_kind: ['fid'],
      name: { pt: 'Identificador Amigável', en: 'Friendly ID', es: 'ID Amigable', fr: 'ID Convivial', it: 'ID Amichevole', de: 'Freundliche ID' },
      fid: {
        segments: [
          { type: 'literal', value: 'X' },
          { type: 'sequence', padding: 3 }
        ],
        scope: 'relation'
      }
    },
    name: {
      attribute_kind: ['text'],
      name: {"pt":"Nome Completo","en":"Full Name"},
      short_name: 'Nome',
      mandatory: true,
      interface_width: 'long',
      description: {"pt":"Nome completo do utilizador","en":"Full user name"},
      length_min: 2,
      length_max: 100
    },
    country: 'select',
    active: 'boolean',
    score: {
      attribute_kind: ['number'],
      name: 'Pontuação',
      short_name: 'Pts',
      suffix: 'pontos',
      interface_width: 'short',
      recomended: true,
      description: 'Pontuação acumulada',
      number: {
        group: 'N0',
        min: 0,
        max: 10000,
        show_thousands_separator: true,
        decimal_units: 0
      }
    },
    birth_date: 'date',
    created_at: {
      attribute_kind: ['date'],
      name: 'Data de Criação',
      short_name: 'Criado',
      readonly: true,
      visible_in_edit: false,
      visible_in_new: false
    },
    start_time: 'time',
    notes: {
      attribute_kind: ['textarea'],
      name: 'Notas',
      interface_width: 'long',
      show_description: true,
      description: 'Observações e notas adicionais'
    },
    password: {
      attribute_kind: ['password'],
      name: 'Palavra-passe',
      mandatory: true,
      visible_in_view: false,
      visible_in_delete: false,
      length_min: 8
    },
    email: {
      attribute_kind: ['text'],
      name: 'Email',
      short_name: 'Email',
      mandatory: true,
      autocomplete: true,
      label_prefix: '📧 '
    },
    phone: 'tel',
    website: 'url',
    search_terms: 'search',
    fav_color: 'color',
    priority_level: 'radio',
    attachments: 'file',
    priority: {
      attribute_kind: ['range'],
      name: 'Priority',
      short_name: 'Prio',
      range: { min: 0, max: 10 }
    },
    ref_company_type: {
      attribute_kind: ['pointer'],
      name: {"pt":"Tipo de Empresa","en":"Company Type Ref"},
      short_name: 'Tipo',
      pointer: {
        targets: [
          { target_entity: 'company_type', target_display_atts: [] }
        ],
        cardinality_min: 0,
        cardinality_max: 1
      }
    },
    multi_names: 'multi_string',
    multi_scores: 'multi_int',
    multi_measures: 'multi_float',
    multi_flags: 'multi_boolean',
    multi_dates: 'multi_date',
    multi_emails: 'multi_email',
    multi_colors: 'multi_color',
    multi_notes: {
      attribute_kind: ['textarea'],
      name: 'Notas Múltiplas',
      short_name: 'MNotas',
      multiple: true,
      interface_width: 'long'
    },
    multi_score_att: {
      attribute_kind: ['number'],
      name: 'Pontuações',
      short_name: 'MPts',
      multiple: true,
      suffix: 'pts',
      number: {
        group: 'R',
        decimal_units: 2,
        show_spin_buttons: true,
        step: 0.5
      }
    },
    full_date: {
      attribute_kind: ['date'],
      kind: 'datetime',
      name: { pt: 'Data Completa', en: 'Full Date', es: 'Fecha Completa', fr: 'Date Complète', it: 'Data Completa', de: 'Volles Datum' },
      short_name: { pt: 'DtCompl', en: 'FullDt' },
      date: {
        calendar_s: [
          {
            calendar: 'gregorian',
            title: { pt: 'Gregoriano', en: 'Gregorian', es: 'Gregoriano', fr: 'Grégorien', it: 'Gregoriano', de: 'Gregorianisch' },
            active: true,
            min_unit: 'year',
            max_unit: 'second'
          },
          {
            calendar: 'gregorian_swatchbeats',
            title: { pt: 'Gregoriano (Swatch Beats)', en: 'Gregorian (Swatch Beats)', es: 'Gregoriano (Swatch Beats)', fr: 'Grégorien (Swatch Beats)', it: 'Gregoriano (Swatch Beats)', de: 'Gregorianisch (Swatch Beats)' },
            active: true,
            min_unit: 'year',
            max_unit: 'centibeat'
          },
          {
            calendar: 'chinese',
            title: { pt: 'Chinês', en: 'Chinese', es: 'Chino', fr: 'Chinois', it: 'Cinese', de: 'Chinesisch' },
            active: true,
            min_unit: 'cycle',
            max_unit: 'second'
          },
          {
            calendar: 'japanese',
            title: { pt: 'Japonês', en: 'Japanese', es: 'Japonés', fr: 'Japonais', it: 'Giapponese', de: 'Japanisch' },
            active: true,
            min_unit: 'era',
            max_unit: 'second'
          },
          {
            calendar: 'hijri',
            title: { pt: 'Hijri (Islâmico)', en: 'Hijri (Islamic)', es: 'Hijri (Islámico)', fr: 'Hijri (Islamique)', it: 'Hijri (Islamico)', de: 'Hijri (Islamisch)' },
            active: true,
            min_unit: 'year',
            max_unit: 'second'
          },
          {
            calendar: 'rumi',
            title: { pt: 'Rumi (Otomano)', en: 'Rumi (Ottoman)', es: 'Rumi (Otomano)', fr: 'Roumi (Ottoman)', it: 'Rumi (Ottomano)', de: 'Rumi (Osmanisch)' },
            active: true,
            min_unit: 'year',
            max_unit: 'second'
          },
          {
            calendar: 'french_republican',
            title: { pt: 'Republicano Francês', en: 'French Republican', es: 'Republicano Francés', fr: 'Républicain Français', it: 'Repubblicano Francese', de: 'Französisch Republikanisch' },
            active: true,
            min_unit: 'year',
            max_unit: 'decimal_second'
          }
        ]
      }
    },
    orders: 'relation',
    tags: 'relation',
    audit_created_by: {
      attribute_kind: ['created_by'],
      name: { pt: 'Criado por', en: 'Created by', es: 'Creado por', fr: 'Créé par', it: 'Creato da', de: 'Erstellt von' }
    },
    audit_created_when: {
      attribute_kind: ['created_when'],
      name: { pt: 'Data de criação', en: 'Creation date', es: 'Fecha de creación', fr: 'Date de création', it: 'Data di creazione', de: 'Erstellungsdatum' }
    },
    audit_modified_by: {
      attribute_kind: ['last_modified_by'],
      name: { pt: 'Modificado por', en: 'Modified by', es: 'Modificado por', fr: 'Modifié par', it: 'Modificato da', de: 'Geändert von' }
    },
    audit_modified_when: {
      attribute_kind: ['last_modified_when'],
      name: { pt: 'Data de modificação', en: 'Modification date', es: 'Fecha de modificación', fr: 'Date de modification', it: 'Data di modifica', de: 'Änderungsdatum' }
    }
  };
  
  const ordersIdCounter = { value: 1 };
  const tagsIdCounter = { value: 1 };
  
  const options = {
    country: {
      pt: '🇵🇹 Portugal',
      es: '🇪🇸 España',
      fr: '🇫🇷 France',
      de: '🇩🇪 Deutschland',
      it: '🇮🇹 Italia',
      uk: '🇬🇧 United Kingdom',
      us: '🇺🇸 United States',
      br: '🇧🇷 Brasil',
      jp: '🇯🇵 Japan',
      cn: '🇨🇳 China'
    },
    priority_level: {
      low: '🟢 Baixa',
      medium: '🟡 Média',
      high: '🟠 Alta',
      critical: '🔴 Crítica'
    },
    'relation.single_item_mode': [ 'dialog', 'right', 'bottom' ]
  };
  
  const rel_options = {
    editable: false,
    show_stats: true,
    show_multicheck: true,
    show_natural_order: true,
    show_id: true,
    show_column_kind: true,
    show_hierarchy: true,
    hierarchy_column: 'parent',
    single_item_mode: 'dialog',
    label_field_top_down: true,
    OnDoubleClickAction: 'view',
    general_view_options: ['Table', 'Cards', 'Agenda', 'Pivot', 'Analysis', 'AI', 'Saved', 'Structure'],
    general_always_visible_options: ['New', 'New Fast', 'Advanced Search', 'Remove Duplicates', 'Paper Form', 'Select One', 'Select Many', 'Choose Many', 'Import from File', 'Export to file', 'Integrity Check', 'Output State', 'Output State Full', 'Relation JSON'],
    general_line_options: ['View', 'Edit', 'Copy', 'New', 'New Fast', 'Delete', 'Paper Form'],
    general_multi_options: ['Invert Page', 'Invert All', 'Remove Checked', 'Remove Unchecked', 'Multi View', 'Multi Edit', 'Multi Copy', 'Multi Delete', 'Group Edit', 'Merge']
  };
  
  const countryKeys = Object.keys(options.country);
  
  const columnKeys = Object.keys(columns);
  const columnTypes = Object.values(columns);
  const items = [];
  
  for (let i = 0; i < 50; i++) {
    const row = columnTypes.map((type, idx) => {
      const colName = columnKeys[idx];
      if (colName === 'id') return String(i + 1);
      if (colName === 'guid_col') return generateGuid();
      if (colName === 'ulid_col') return generateUlid();
      if (colName === 'fid_col') return 'X' + String(i + 1).padStart(3, '0');
      
      if (isAttObject(type) && isAuditAtt(type)) {
        const kind = getAuditKind(type);
        if (kind === 'created_by' || kind === 'last_modified_by') {
          const users = ['DuarteGouveia', 'Admin', 'JohnDoe', 'MariaSilva'];
          return users[Math.floor(Math.random() * users.length)];
        }
        if (kind === 'created_when' || kind === 'last_modified_when') {
          const d = new Date(Date.now() - Math.floor(Math.random() * 90 * 24 * 60 * 60 * 1000));
          return d.toISOString().slice(0, 19).replace('T', ' ');
        }
        return null;
      }
      
      if (Math.random() < 0.05) return null; // 5% nulls
      
      const resolvedType = resolveColumnKind(type);
      
      if (resolvedType === 'relation') {
        if (colName === 'orders') {
          return generateNestedRelation(ordersSchema, ordersIdCounter);
        } else if (colName === 'tags') {
          return generateNestedRelation(tagsSchema, tagsIdCounter);
        }
      }
      
      if (resolvedType === 'select' && colName === 'country') {
        return countryKeys[Math.floor(Math.random() * countryKeys.length)];
      }
      
      if (resolvedType === 'radio' && options[colName]) {
        const keys = Object.keys(options[colName]);
        return keys[Math.floor(Math.random() * keys.length)];
      }
      
      if (resolvedType === 'file') {
        return createEmptyFileRelation();
      }
      
      if (resolvedType === 'range' && colName === 'priority') {
        return Math.round(Math.random() * 10 * 10) / 10;
      }
      
      if (isAttObject(type) && Array.isArray(type.attribute_kind) && type.attribute_kind.includes('date') && type.date && Array.isArray(type.date.calendar_s)) {
        const d = new Date(Date.now() - Math.floor(Math.random() * 365 * 2 * 24 * 60 * 60 * 1000));
        const year = d.getFullYear();
        const month = d.getMonth() + 1;
        const day = d.getDate();
        const hour = d.getHours();
        const minute = d.getMinutes();
        const second = d.getSeconds();
        const jdn = gregorianToJDN(year, month, day);
        const timeFrac = (hour + minute / 60 + second / 3600) / 24;
        return {
          numeric: jdn + timeFrac,
          calendar: 'gregorian',
          components: { year, month, day, hour, minute, second }
        };
      }
      
      if (resolvedType === 'pointer' && colName === 'ref_company_type') {
        const targetId = String(Math.floor(Math.random() * 3) + 1);
        return {
          pot: 'relation',
          guid: '',
          name: '',
          columns: { id: 'id', entity: 'string', foreign_key: 'string' },
          rel_options: { editable: false },
          items: [['1', 'company_type', targetId]]
        };
      }

      if (isMultiType(resolvedType)) {
        const baseType = getMultiBaseType(resolvedType);
        const count = Math.floor(Math.random() * 4) + 1;
        return Array.from({ length: count }, () => generateRandomValue(baseType));
      }

      const attDef = isAttObject(type) ? type : null;
      if (attDef && attDef.multiple) {
        const baseKind = resolveColumnKind(type);
        const count = Math.floor(Math.random() * 4) + 1;
        return Array.from({ length: count }, () => generateRandomValue(baseKind));
      }
      
      return generateRandomValue(resolvedType);
    });
    items.push(row);
  }
  
  return {
    pot: 'relation',
    guid: '',
    name: '',
    columns: columns,
    options: options,
    rel_options: rel_options,
    items: items
  };
}
