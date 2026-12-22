/**
 * Tree-based field selector for advanced search.
 *
 * Replaces the flat column `<select>` / checkbox lists used throughout the
 * advanced search panel with a hierarchical tree whose nodes come from
 * composite attributes (`group` via `in_group`, and `bundle` via its members)
 * and whose leaves are the actually selectable fields. Bundle members are
 * selected by a dot-path into the bundle's structured value object.
 *
 * A "field reference" (ref) is therefore one of:
 *   - a number  → a plain column index into `st.columnNames` (top-level field
 *                 or a member of a visual `group`, which is still an independent
 *                 column at the data level);
 *   - a string  → a dot-path whose first segment is the bundle column NAME and
 *                 the remaining segments walk into the bundle value object
 *                 (e.g. "license.expiry" or "license.issuer.country").
 *
 * Because the path's head segment is a column NAME (not an index), string refs
 * are inherently portable across column reordering, so saved searches survive
 * round-tripping without falling back to column 0.
 */

import { getActiveKind } from '../core/column-introspection.js';

/* ----------------------------- model helpers ----------------------------- */

/** @returns {boolean} Whether `ref` is a bundle-member dot-path reference. */
export function isPathRef(ref) {
  return typeof ref === 'string' && ref.indexOf('.') >= 0;
}

/** @returns {Object|null} Column definition for column `name` in `st`. */
function colDefByName(st, name) {
  return st && st.relation && st.relation.columns ? st.relation.columns[name] : null;
}

/** @returns {string|null} The active attribute kind for a column definition. */
function activeKind(def) {
  if (!def || typeof def !== 'object') return null;
  const k = def.attribute_kind;
  if (Array.isArray(k)) return getActiveKind(def) || null;
  return typeof k === 'string' ? k : null;
}

/**
 * Returns the member descriptors of a bundle (structured) attribute definition.
 * Tolerant of shapes: prefers `def.bundle.members`, falls back to the
 * object-kind `def.object.properties` descriptor list. A member descriptor may
 * be a plain string (name only) or an object `{ name|key, label, type|attribute_kind|kind, members|properties }`.
 *
 * @param {Object} def - Column attribute definition.
 * @returns {Array} Array of member descriptors (possibly empty).
 */
export function getBundleMembers(def) {
  if (!def || typeof def !== 'object') return [];
  if (def.bundle && Array.isArray(def.bundle.members)) return def.bundle.members;
  if (def.object && Array.isArray(def.object.properties)) return def.object.properties;
  return [];
}

/** @returns {string} The member's name/key, or '' if undetermined. */
function memberName(m) {
  if (typeof m === 'string') return m;
  if (!m || typeof m !== 'object') return '';
  return m.name || m.key || '';
}

/** @returns {string} The member's data-type token (default 'string'). */
function memberKind(m) {
  if (typeof m === 'string') return 'string';
  if (!m || typeof m !== 'object') return 'string';
  const k = m.attribute_kind || m.type || m.kind;
  if (Array.isArray(k)) return k[0] || 'string';
  return k || 'string';
}

/** @returns {Array} The member's own sub-members (for nested bundles). */
function memberSubMembers(m) {
  if (!m || typeof m !== 'object') return [];
  if (Array.isArray(m.members)) return m.members;
  if (Array.isArray(m.properties)) return m.properties;
  return [];
}

/** @returns {string} A member's display label, falling back to its name. */
function memberLabel(m) {
  if (typeof m === 'string') return m;
  if (m && typeof m === 'object') {
    if (typeof m.label === 'string' && m.label) return m.label;
    if (typeof m.short_name === 'string' && m.short_name) return m.short_name;
  }
  return memberName(m);
}

/* --------------------------- reference resolution ------------------------ */

/**
 * Resolves the data-type token for a field reference.
 * @param {Object} st - Relation state.
 * @param {number|string} ref - Field reference (index or dot-path).
 * @returns {string} Type token (e.g. 'string', 'int', 'date'); 'string' fallback.
 */
export function getFieldRefType(st, ref) {
  if (typeof ref === 'number') {
    return (st.columnTypes && st.columnTypes[ref]) || 'string';
  }
  if (typeof ref === 'string') {
    const segs = ref.split('.');
    const idx = st.columnNames ? st.columnNames.indexOf(segs[0]) : -1;
    if (idx < 0) return 'string';
    if (segs.length === 1) return (st.columnTypes && st.columnTypes[idx]) || 'string';
    let members = getBundleMembers(colDefByName(st, segs[0]));
    let type = 'string';
    for (let i = 1; i < segs.length; i++) {
      const m = members.find(mm => memberName(mm) === segs[i]);
      if (!m) return 'string';
      type = memberKind(m);
      members = memberSubMembers(m);
    }
    return type;
  }
  return 'string';
}

/**
 * Resolves the value of a field reference within a data row, walking the bundle
 * value object by path for member references.
 *
 * @param {Array} row - Data row array.
 * @param {number|string} ref - Field reference (index or dot-path).
 * @param {Object} st - Relation state (used to resolve the path head to an index).
 * @returns {*} The resolved value, or undefined if unresolvable.
 */
export function getFieldRefValue(row, ref, st) {
  if (!row) return undefined;
  if (typeof ref === 'number') return row[ref];
  if (typeof ref === 'string') {
    const segs = ref.split('.');
    const idx = st.columnNames ? st.columnNames.indexOf(segs[0]) : -1;
    if (idx < 0) return undefined;
    let val = row[idx];
    for (let i = 1; i < segs.length; i++) {
      if (val == null || typeof val !== 'object') return undefined;
      val = val[segs[i]];
    }
    return val;
  }
  return undefined;
}

/**
 * Returns a stable, non-localized name/path for a field reference, used for
 * building default aggregation labels and other identifiers.
 * @param {Object} st - Relation state.
 * @param {number|string} ref - Field reference.
 * @returns {string} Column name (for index refs) or the dot-path (for path refs).
 */
export function getFieldRefName(st, ref) {
  if (typeof ref === 'number') return (st.columnNames && st.columnNames[ref]) || String(ref);
  return String(ref == null ? '' : ref);
}

/**
 * Returns a localized, breadcrumb-style label for a field reference.
 * @param {Object} st - Relation state.
 * @param {number|string} ref - Field reference.
 * @param {Function} [getAttDisplayName] - Optional `(st, idx) => string` localizer.
 * @returns {string} Display label.
 */
export function getFieldRefLabel(st, ref, getAttDisplayName) {
  if (typeof ref === 'number') {
    return getAttDisplayName ? getAttDisplayName(st, ref) : ((st.columnNames && st.columnNames[ref]) || '');
  }
  if (typeof ref === 'string') {
    const segs = ref.split('.');
    const idx = st.columnNames ? st.columnNames.indexOf(segs[0]) : -1;
    const head = (getAttDisplayName && idx >= 0) ? getAttDisplayName(st, idx) : segs[0];
    if (segs.length === 1) return head;
    return head + ' › ' + segs.slice(1).join(' › ');
  }
  return '';
}

/* ----------------------------- portability ------------------------------- */

/**
 * Converts a field reference to its portable (name/path) form for serialization.
 * @param {number|string} ref - Internal field reference.
 * @param {Object} st - Relation state.
 * @returns {string|number} Portable token.
 */
export function fieldRefToPortable(ref, st) {
  if (typeof ref === 'number') {
    return (st.columnNames && st.columnNames[ref] != null) ? st.columnNames[ref] : ref;
  }
  return ref; // path strings are already name-based and portable
}

/**
 * Converts a portable token back to an internal field reference.
 * Plain column names resolve to their current index; valid bundle paths are
 * kept as path strings. Unresolved tokens are returned unchanged rather than
 * silently collapsing to column 0.
 *
 * @param {string|number} token - Portable token.
 * @param {Object} st - Relation state.
 * @returns {number|string} Internal field reference.
 */
export function fieldRefFromPortable(token, st) {
  if (typeof token === 'number') return token;
  if (typeof token === 'string') {
    const idx = st.columnNames ? st.columnNames.indexOf(token) : -1;
    if (idx >= 0) return idx;
    if (token.indexOf('.') >= 0) {
      const head = token.split('.')[0];
      if (st.columnNames && st.columnNames.indexOf(head) >= 0) return token;
    }
    return token; // unresolved — preserved, never silent col 0
  }
  return token;
}

/**
 * Reports whether a field reference resolves against the current relation state.
 * Numeric refs must be in range; string refs must be a known column name or a
 * dot-path whose head is a known column. Used to surface "missing column"
 * feedback for portable pipelines loaded against a renamed/changed relation.
 *
 * @param {Object} st - Relation state.
 * @param {number|string} ref - Field reference to test.
 * @returns {boolean} True if the reference resolves to a real column/path.
 */
export function isFieldRefResolvable(st, ref) {
  if (typeof ref === 'number') {
    return !!(st.columnNames && ref >= 0 && ref < st.columnNames.length);
  }
  if (typeof ref === 'string') {
    if (!st.columnNames) return false;
    if (st.columnNames.indexOf(ref) >= 0) return true;
    if (ref.indexOf('.') >= 0) {
      const head = ref.split('.')[0];
      return st.columnNames.indexOf(head) >= 0;
    }
    return false;
  }
  return false;
}

// Execution needs stricter checks than the portable selector's head-only test.
export function validSearchField(st, ref) {
  if (!isFieldRefResolvable(st, ref)) return false;
  if (typeof ref === 'number') return Number.isInteger(ref);
  if (st.columnNames.includes(ref)) return true;
  const [head, ...path] = ref.split('.');
  let members = getBundleMembers(colDefByName(st, head));
  for (const part of path) {
    const member = members.find(m => memberName(m) === part);
    if (!member) return false;
    members = memberSubMembers(member);
  }
  return !members.length;
}

/* ------------------------------ tree model ------------------------------- */

/**
 * Builds the field tree model for a relation from its flat attribute list.
 * Container columns (`group`, `tabsheet`, `accordion`) become nodes whose
 * children are their member columns via `in_group` (recursively). Bundle
 * columns become nodes whose children are their members (recursively, as
 * dot-path leaves). Columns that are neither container members nor bundle
 * members appear as top-level leaves.
 *
 * Node shape:
 *   { kind:'group'|'tabsheet'|'accordion'|'bundle', label, colIdx, children:Node[] }
 *   { kind:'leaf', label, ref:(number|string), type }
 *
 * @param {Object} st - Relation state with `columnNames`, `columnTypes`, `relation.columns`.
 * @param {Object} [opts] - { getAttDisplayName }.
 * @returns {Array} Array of root nodes.
 */
export function buildFieldTree(st, opts) {
  opts = opts || {};
  const names = st.columnNames || [];
  const cols = (st.relation && st.relation.columns) || {};
  const getName = (idx) => opts.getAttDisplayName ? opts.getAttDisplayName(st, idx) : (names[idx] || '');

  function buildMemberNodes(members, basePath) {
    const out = [];
    (members || []).forEach(m => {
      const nm = memberName(m);
      if (!nm) return;
      const path = basePath + '.' + nm;
      const sub = memberSubMembers(m);
      if (sub && sub.length) {
        out.push({ kind: 'bundle', label: memberLabel(m), colIdx: -1, children: buildMemberNodes(sub, path) });
      } else {
        out.push({ kind: 'leaf', label: memberLabel(m), ref: path, type: memberKind(m) });
      }
    });
    return out;
  }

  function buildColumnNode(idx, visited) {
    const name = names[idx];
    const def = cols[name];
    const k = activeKind(def);
    if (k === 'group' || k === 'tabsheet' || k === 'accordion') {
      const children = [];
      if (!visited.has(name)) {
        const nextVisited = new Set(visited);
        nextVisited.add(name);
        names.forEach((cn, ci) => {
          const cdef = cols[cn];
          if (cdef && typeof cdef === 'object' && cdef.in_group === name) {
            children.push(buildColumnNode(ci, nextVisited));
          }
        });
      }
      return { kind: k, label: getName(idx), colIdx: idx, children };
    }
    if (k === 'bundle') {
      return { kind: 'bundle', label: getName(idx), colIdx: idx, children: buildMemberNodes(getBundleMembers(def), name) };
    }
    return { kind: 'leaf', label: getName(idx), ref: idx, type: (st.columnTypes && st.columnTypes[idx]) || 'string' };
  }

  const roots = [];
  names.forEach((name, idx) => {
    const def = cols[name];
    const inGroup = (def && typeof def === 'object') ? def.in_group : '';
    if (inGroup && cols[inGroup]) return; // placed under its parent group
    roots.push(buildColumnNode(idx, new Set()));
  });
  return roots;
}

/** @returns {number|string|null} The first selectable leaf ref in the tree, or null. */
export function firstLeafRef(st, opts) {
  const roots = buildFieldTree(st, opts);
  function walk(nodes) {
    for (const n of nodes) {
      if (n.kind === 'leaf') return n.ref;
      const r = walk(n.children || []);
      if (r !== null) return r;
    }
    return null;
  }
  return walk(roots);
}

/* --------------------------- selector component -------------------------- */

/** @returns {boolean} Whether a node subtree contains a leaf matching `term`. */
function nodeMatches(node, term) {
  if (!term) return true;
  const label = (node.label || '').toLowerCase();
  if (label.indexOf(term) >= 0) return true;
  if (node.children) return node.children.some(c => nodeMatches(c, term));
  return false;
}

/**
 * Renders the tree (ul/li) into a container element.
 * @private
 */
function renderTree(container, roots, ctx) {
  container.innerHTML = '';
  const term = (ctx.term || '').toLowerCase();

  function renderNodes(nodes, parentUl, depth) {
    nodes.forEach(node => {
      if (!nodeMatches(node, term)) return;
      const li = document.createElement('li');
      li.className = 'field-tree-item field-tree-' + node.kind;

      if (node.kind === 'leaf') {
        const leafBtn = document.createElement(ctx.multiple ? 'label' : 'button');
        leafBtn.className = 'field-tree-leaf';
        leafBtn.setAttribute('role', 'treeitem');
        if (ctx.multiple) {
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.className = 'field-tree-leaf-cb';
          cb.checked = ctx.isChecked ? ctx.isChecked(node.ref) : false;
          cb.addEventListener('change', () => ctx.onLeaf(node.ref, cb.checked));
          leafBtn.appendChild(cb);
          leafBtn.appendChild(document.createTextNode(' ' + node.label));
        } else {
          leafBtn.type = 'button';
          leafBtn.textContent = node.label;
          if (ctx.isChecked && ctx.isChecked(node.ref)) leafBtn.classList.add('selected');
          leafBtn.addEventListener('click', () => ctx.onLeaf(node.ref));
        }
        li.appendChild(leafBtn);
      } else {
        const row = document.createElement('div');
        row.className = 'field-tree-node-row';
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'field-tree-toggle';
        const childUl = document.createElement('ul');
        childUl.className = 'field-tree-children';
        const expanded = term ? true : (node._collapsed !== true);
        toggle.textContent = expanded ? '▾' : '▸';
        childUl.style.display = expanded ? '' : 'none';
        toggle.addEventListener('click', () => {
          const isOpen = childUl.style.display !== 'none';
          childUl.style.display = isOpen ? 'none' : '';
          toggle.textContent = isOpen ? '▸' : '▾';
          node._collapsed = isOpen;
        });
        const nodeLabel = document.createElement('span');
        nodeLabel.className = 'field-tree-node-label';
        nodeLabel.textContent = node.label;
        nodeLabel.addEventListener('click', () => toggle.click());
        row.appendChild(toggle);
        row.appendChild(nodeLabel);
        li.appendChild(row);
        renderNodes(node.children || [], childUl, depth + 1);
        li.appendChild(childUl);
      }
      parentUl.appendChild(li);
    });
  }

  const rootUl = document.createElement('ul');
  rootUl.className = 'field-tree-root';
  rootUl.setAttribute('role', 'tree');
  renderNodes(roots, rootUl, 0);
  if (!rootUl.children.length) {
    const empty = document.createElement('div');
    empty.className = 'field-tree-empty';
    empty.textContent = ctx.emptyText || '—';
    container.appendChild(empty);
  } else {
    container.appendChild(rootUl);
  }
}

/**
 * Creates a reusable tree field selector.
 *
 * Single mode: returns a wrapper containing a trigger button that opens a
 * dropdown with a search box and the field tree; selecting a leaf invokes
 * `onSelect(ref)` and closes the dropdown.
 *
 * Multiple mode: returns an inline container with a search box and a tree of
 * checkboxes; toggling a leaf invokes `onToggle(ref, checked)`.
 *
 * @param {Object} st - Relation state.
 * @param {Object} options
 * @param {boolean} [options.multiple=false] - Multi-select (checkbox) mode.
 * @param {number|string} [options.value] - Current ref (single mode).
 * @param {Array} [options.values] - Current refs (multiple mode).
 * @param {Function} [options.onSelect] - `(ref) => void` (single mode).
 * @param {Function} [options.onToggle] - `(ref, checked) => void` (multiple mode).
 * @param {Function} [options.getAttDisplayName] - Localizer `(st, idx) => string`.
 * @param {Function} [options.t] - Translation function for placeholders.
 * @param {string} [options.testid] - data-testid for the root.
 * @returns {HTMLElement} The selector root element.
 */
export function createFieldTreeSelector(st, options) {
  options = options || {};
  const tr = options.t || (x => x);
  const roots = buildFieldTree(st, { getAttDisplayName: options.getAttDisplayName });

  if (options.multiple) {
    const wrap = document.createElement('div');
    wrap.className = 'field-tree-selector field-tree-multiple';
    if (options.testid) wrap.setAttribute('data-testid', options.testid);

    const search = document.createElement('input');
    search.type = 'text';
    search.className = 'field-tree-search';
    search.placeholder = tr('relation.advsearch.field_search');
    wrap.appendChild(search);

    const treeBox = document.createElement('div');
    treeBox.className = 'field-tree-box';
    wrap.appendChild(treeBox);

    const ctx = {
      multiple: true,
      term: '',
      isChecked: (ref) => (options.values || []).some(v => v === ref),
      onLeaf: (ref, checked) => { if (options.onToggle) options.onToggle(ref, checked); },
      emptyText: tr('relation.advsearch.field_none')
    };
    renderTree(treeBox, roots, ctx);
    search.addEventListener('input', () => { ctx.term = search.value; renderTree(treeBox, roots, ctx); });
    return wrap;
  }

  const wrap = document.createElement('div');
  wrap.className = 'field-tree-selector field-tree-single';
  if (options.testid) wrap.setAttribute('data-testid', options.testid);

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'field-tree-trigger';
  const updateTriggerLabel = () => {
    const lbl = (options.value === undefined || options.value === null || options.value === '')
      ? tr('relation.advsearch.field_select')
      : getFieldRefLabel(st, options.value, options.getAttDisplayName);
    trigger.textContent = lbl + ' ▾';
    trigger.title = lbl;
  };
  updateTriggerLabel();
  wrap.appendChild(trigger);

  const dropdown = document.createElement('div');
  dropdown.className = 'field-tree-dropdown';
  dropdown.style.display = 'none';
  wrap.appendChild(dropdown);

  const search = document.createElement('input');
  search.type = 'text';
  search.className = 'field-tree-search';
  search.placeholder = tr('relation.advsearch.field_search');
  dropdown.appendChild(search);

  const treeBox = document.createElement('div');
  treeBox.className = 'field-tree-box';
  dropdown.appendChild(treeBox);

  const ctx = {
    multiple: false,
    term: '',
    isChecked: (ref) => ref === options.value,
    onLeaf: (ref) => {
      options.value = ref;
      updateTriggerLabel();
      close();
      if (options.onSelect) options.onSelect(ref);
    },
    emptyText: tr('relation.advsearch.field_none')
  };

  let clickRoot;
  function onDocClick(e) {
    if (!wrap.contains(e.target)) close();
  }
  function open() {
    dropdown.style.display = '';
    renderTree(treeBox, roots, ctx);
    search.value = '';
    ctx.term = '';
    setTimeout(() => search.focus(), 0);
    clickRoot = wrap.closest('.adv-search-panel') || document;
    clickRoot.addEventListener('click', onDocClick, true);
  }
  function close() {
    dropdown.style.display = 'none';
    clickRoot?.removeEventListener('click', onDocClick, true);
  }
  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    if (dropdown.style.display === 'none') open(); else close();
  });
  search.addEventListener('input', () => { ctx.term = search.value; renderTree(treeBox, roots, ctx); });
  search.addEventListener('click', (e) => e.stopPropagation());

  wrap._setValue = (ref) => { options.value = ref; updateTriggerLabel(); };
  return wrap;
}
