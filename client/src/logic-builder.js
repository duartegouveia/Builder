import './styles.css';

/**
 * OPERATOR_CONFIG — Registry of all node types supported by the logic builder.
 *
 * Each entry maps a type string to its configuration:
 * - `label` {string} — Display label shown in the UI for this operator/leaf.
 * - `min` {number|null} — Minimum number of child operands (null = no minimum). Absent for leaf types.
 * - `max` {number|null} — Maximum number of child operands (null = unlimited). Absent for leaf types.
 * - `default` {number} — Default number of children created when the node is first instantiated.
 *
 * Categories:
 * - Leaf types: VARIABLE, INTEGER, FLOAT, TEXT, MULTILINE, BOOLEAN — terminal nodes with user-editable values.
 * - Logic operators: AND, OR (n-ary), XOR, IMP, BIC (binary), NOT (unary).
 * - Math n-ary: ADD, MUL — accept unlimited operands.
 * - Math binary: SUB, DIV, POW, IDIV, MOD — exactly 2 operands.
 * - Math unary: ABS, SIN, COS, TAN, ASIN, ACOS, ATAN, SEC, CSC, SINH, COSH — exactly 1 operand.
 * - Math ternary: SUM (Σ), PROD (Π) — exactly 3 operands (variable, start, end).
 *
 * Issue: Leaf types lack `min`/`max` properties, so `isOperatorType()` relies on their absence
 * to distinguish leaves from operators. This implicit convention could break if a leaf type
 * accidentally receives `min` or `max`.
 */
const OPERATOR_CONFIG = {
  // Leaf types
  'VARIABLE': { label: 'Variable' },
  'INTEGER': { label: 'Integer' },
  'FLOAT': { label: 'Float' },
  'TEXT': { label: 'Text' },
  'MULTILINE': { label: 'Multiline Text' },
  'BOOLEAN': { label: 'Boolean' },
  // Logic operators
  'AND': { label: 'AND', min: null, max: null, default: 2 },
  'OR': { label: 'OR', min: null, max: null, default: 2 },
  'XOR': { label: 'XOR', min: 2, max: 2 },
  'IMP': { label: '=>', min: 2, max: 2 },
  'BIC': { label: '<=>', min: 2, max: 2 },
  'NOT': { label: 'NOT', min: 1, max: 1 },
  // Math n-ary operators
  'ADD': { label: '+', min: null, max: null, default: 2 },
  'MUL': { label: '×', min: null, max: null, default: 2 },
  // Math binary operators
  'SUB': { label: '−', min: 2, max: 2 },
  'DIV': { label: '÷', min: 2, max: 2 },
  'POW': { label: '^', min: 2, max: 2 },
  'IDIV': { label: 'div', min: 2, max: 2 },
  'MOD': { label: 'mod', min: 2, max: 2 },
  // Math unary operators
  'ABS': { label: '|x|', min: 1, max: 1 },
  'SIN': { label: 'sin', min: 1, max: 1 },
  'COS': { label: 'cos', min: 1, max: 1 },
  'TAN': { label: 'tan', min: 1, max: 1 },
  'ASIN': { label: 'arcsin', min: 1, max: 1 },
  'ACOS': { label: 'arccos', min: 1, max: 1 },
  'ATAN': { label: 'arctan', min: 1, max: 1 },
  'SEC': { label: 'sec', min: 1, max: 1 },
  'CSC': { label: 'csc', min: 1, max: 1 },
  'SINH': { label: 'sinh', min: 1, max: 1 },
  'COSH': { label: 'cosh', min: 1, max: 1 },
  // Math ternary operators
  'SUM': { label: 'Σ', min: 3, max: 3 },
  'PROD': { label: 'Π', min: 3, max: 3 },
};

/**
 * Global application state for all logic builder instances.
 *
 * - `builders` {Object<string, Object>} — Map of builder key to root node data object.
 *   Each key (e.g. 'and', 'or', 'dynamic') identifies a separate builder instance.
 * - `truthValues` {Object<string, boolean>} — Current truth assignments for named variables,
 *   used by the dynamic builder's evaluation engine.
 * - `nodeRegistry` {Object<string, Object<string, Object>>} — Two-level map: builderKey → nodeId → nodeData.
 *   Provides O(1) lookup of any node by its ID within a builder, avoiding tree traversal.
 */
const state = {
  builders: {},
  truthValues: {},
  nodeRegistry: {}
};

/**
 * Generates a short random alphanumeric identifier for tree nodes.
 * Uses base-36 encoding of Math.random(), producing a 9-character string.
 *
 * Issue: Uses `substr` (deprecated) instead of `substring`. Not cryptographically secure,
 * but sufficient for UI node identification. Collision probability is low for typical
 * expression sizes but not zero.
 *
 * @returns {string} A 9-character random alphanumeric ID.
 */
function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

/**
 * Clones a DOM `<template>` element by its ID and returns the first child element.
 * Uses the template's `content` DocumentFragment for efficient cloning.
 *
 * Issue: No null check on `document.getElementById(id)` — will throw if the template
 * element does not exist in the DOM.
 *
 * @param {string} id - The DOM element ID of the `<template>` to clone.
 * @returns {HTMLElement} The cloned first child element of the template.
 */
function cloneTemplate(id) {
  const tpl = document.getElementById(id);
  return tpl.content.cloneNode(true).firstElementChild;
}

/**
 * Auto-resizes a textarea element to fit its content, up to a maximum height of 200px.
 * Adds/removes the 'has-scroll' CSS class when content exceeds the max height,
 * enabling scroll-based overflow styling. Triggers a deferred label position update
 * via `requestAnimationFrame` since the textarea height change may affect surrounding layout.
 *
 * Pattern: Reset height to 'auto' first to get accurate scrollHeight, then clamp to maxHeight.
 *
 * @param {HTMLTextAreaElement} textarea - The textarea element to resize.
 */
function autoResizeTextarea(textarea) {
  textarea.style.height = 'auto';
  const maxHeight = 200;
  const newHeight = Math.min(textarea.scrollHeight, maxHeight);
  textarea.style.height = newHeight + 'px';
  
  if (textarea.scrollHeight > maxHeight) {
    textarea.classList.add('has-scroll');
  } else {
    textarea.classList.remove('has-scroll');
  }
  
  requestAnimationFrame(updateAllLabelPositions);
}

/**
 * Determines whether a given type string represents an operator (as opposed to a leaf node).
 * Operators are identified by having `min` or `max` properties defined in OPERATOR_CONFIG.
 *
 * Note: Relies on the convention that leaf types omit `min`/`max` from their config entries.
 * The check uses `!== undefined` which correctly handles `null` values (used for unbounded operators).
 *
 * @param {string} type - The node type string (e.g. 'AND', 'VARIABLE', 'TEXT').
 * @returns {boolean} True if the type is an operator with child constraints, false for leaf types.
 */
function isOperatorType(type) {
  const config = OPERATOR_CONFIG[type];
  return config && (config.min !== undefined || config.max !== undefined);
}

/**
 * Creates a new node data object for the given type, including a unique ID and
 * type-appropriate default properties.
 *
 * For leaf types (VARIABLE, TEXT, MULTILINE, BOOLEAN, INTEGER, FLOAT):
 *   - `children` is set to `undefined` (no child slots).
 *   - A type-specific value field is initialized (textValue, booleanValue, integerValue, floatValue).
 *
 * For operator types:
 *   - `children` is initialized as an empty array.
 *   - The `default` count from OPERATOR_CONFIG determines how many VARIABLE child nodes are
 *     auto-created (e.g., AND defaults to 2 children).
 *   - `minChildren` and `maxChildren` are copied from the config to enforce arity constraints.
 *
 * Recursively creates child nodes via `createNodeData('VARIABLE')` for operator defaults.
 *
 * @param {string} type - The node type to create (must be a key in OPERATOR_CONFIG).
 * @returns {Object} The new node data object with properties: id, type, children, value fields, minChildren, maxChildren.
 */
function createNodeData(type) {
  const config = OPERATOR_CONFIG[type];
  const isTextType = type === 'TEXT' || type === 'MULTILINE' || type === 'VARIABLE';
  const isBooleanType = type === 'BOOLEAN';
  const isIntegerType = type === 'INTEGER';
  const isFloatType = type === 'FLOAT';
  const isLeafType = isTextType || isBooleanType || isIntegerType || isFloatType;
  
  const node = {
    id: generateId(),
    type,
    children: isLeafType ? undefined : [],
    textValue: isTextType ? '' : undefined,
    booleanValue: isBooleanType ? false : undefined,
    integerValue: isIntegerType ? '' : undefined,
    floatValue: isFloatType ? '' : undefined,
    minChildren: config?.min ?? null,
    maxChildren: config?.max ?? null,
  };

  const defaultCount = config?.default ?? node.minChildren ?? 0;
  if (node.children && defaultCount > 0) {
    for (let i = 0; i < defaultCount; i++) {
      node.children.push(createNodeData('VARIABLE'));
    }
  }

  return node;
}

/**
 * Wrapper for `createNodeData` used during initialization.
 * Currently a direct pass-through with no additional logic.
 *
 * Refactoring note: This function is redundant — could be replaced by `createNodeData` directly.
 * Likely exists as a semantic alias or placeholder for future init-specific logic.
 *
 * @param {string} type - The node type to create.
 * @returns {Object} The new node data object (same as `createNodeData`).
 */
function createInitialNodeData(type) {
  return createNodeData(type);
}

/**
 * Registers a node (and all its descendants recursively) in the flat node registry
 * for fast O(1) lookups by node ID within a builder.
 *
 * The registry structure is `state.nodeRegistry[builderKey][nodeId] = nodeData`.
 * This avoids repeated tree traversals when looking up nodes by ID during event handling.
 *
 * @param {string} builderKey - The builder instance key (e.g. 'dynamic', 'and').
 * @param {Object} nodeData - The node data object to register (must have `id` and optionally `children`).
 */
function registerNode(builderKey, nodeData) {
  if (!state.nodeRegistry[builderKey]) {
    state.nodeRegistry[builderKey] = {};
  }
  state.nodeRegistry[builderKey][nodeData.id] = nodeData;
  if (nodeData.children) {
    nodeData.children.forEach(child => registerNode(builderKey, child));
  }
}

/**
 * Retrieves a node's data object from the registry by builder key and node ID.
 * Returns undefined if the builder or node is not registered.
 *
 * @param {string} builderKey - The builder instance key.
 * @param {string} nodeId - The unique node identifier.
 * @returns {Object|undefined} The node data object, or undefined if not found.
 */
function getNodeData(builderKey, nodeId) {
  return state.nodeRegistry[builderKey]?.[nodeId];
}

/**
 * Recursively searches the expression tree to find the parent of a node with the given ID.
 * Returns both the parent node and the child's index within the parent's children array.
 *
 * Uses depth-first traversal. Returns null if the child is not found in the subtree.
 *
 * @param {Object} rootNode - The root node to search from (must have `children` array).
 * @param {string} childId - The ID of the child node to find the parent of.
 * @returns {{ parent: Object, index: number }|null} Parent info, or null if not found.
 */
function findParentNode(rootNode, childId) {
  if (!rootNode.children) return null;
  for (let i = 0; i < rootNode.children.length; i++) {
    if (rootNode.children[i].id === childId) {
      return { parent: rootNode, index: i };
    }
    const found = findParentNode(rootNode.children[i], childId);
    if (found) return found;
  }
  return null;
}

/**
 * Builds the DOM representation for a leaf node (VARIABLE, TEXT, MULTILINE, BOOLEAN,
 * INTEGER, FLOAT, or EMPTY).
 *
 * Each leaf type uses a different HTML template:
 * - EMPTY: placeholder node with no input.
 * - VARIABLE/TEXT: text input field bound to `textValue`.
 * - INTEGER: number input bound to `integerValue`.
 * - FLOAT: number input bound to `floatValue`.
 * - MULTILINE: textarea bound to `textValue`, with auto-resize on initial render.
 * - BOOLEAN: checkbox with a T/F label that toggles color classes.
 *
 * A type-selector popover is prepended to each node for type switching.
 * A remove button is appended if the node is removable (canRemove && parentId).
 *
 * Issue: If `type` does not match any known leaf type, `nodeEl` will be undefined,
 * causing errors when setting `dataset` properties. No fallback or validation.
 *
 * @param {Object} nodeData - The leaf node's data (id, type, value fields).
 * @param {string} builderKey - The builder instance key.
 * @param {boolean} canRemove - Whether a remove button should be shown.
 * @param {string|null} parentId - The parent node's ID (needed for remove action).
 * @param {number|null} childIndex - This node's index in the parent's children array.
 * @returns {HTMLElement} The fully constructed DOM element for this leaf node.
 */
function buildLeafNodeDOM(nodeData, builderKey, canRemove, parentId, childIndex) {
  const type = nodeData.type;
  let nodeEl;
  
  if (type === 'EMPTY') {
    nodeEl = cloneTemplate('tpl-node-empty');
  } else if (type === 'VARIABLE') {
    nodeEl = cloneTemplate('tpl-node-variable');
    nodeEl.querySelector('input').value = nodeData.textValue || '';
  } else if (type === 'INTEGER') {
    nodeEl = cloneTemplate('tpl-node-integer');
    nodeEl.querySelector('input').value = nodeData.integerValue || '';
  } else if (type === 'FLOAT') {
    nodeEl = cloneTemplate('tpl-node-float');
    nodeEl.querySelector('input').value = nodeData.floatValue || '';
  } else if (type === 'TEXT') {
    nodeEl = cloneTemplate('tpl-node-text');
    nodeEl.querySelector('input').value = nodeData.textValue || '';
  } else if (type === 'MULTILINE') {
    nodeEl = cloneTemplate('tpl-node-multiline');
    const textarea = nodeEl.querySelector('textarea');
    textarea.value = nodeData.textValue || '';
    setTimeout(() => autoResizeTextarea(textarea), 0);
  } else if (type === 'BOOLEAN') {
    nodeEl = cloneTemplate('tpl-node-boolean');
    const checkbox = nodeEl.querySelector('input[type="checkbox"]');
    const label = nodeEl.querySelector('.bool-label');
    checkbox.checked = nodeData.booleanValue || false;
    label.textContent = nodeData.booleanValue ? '1=True' : '0=False';
    label.classList.toggle('text-success', nodeData.booleanValue);
    label.classList.toggle('text-error', !nodeData.booleanValue);
  }
  
  nodeEl.dataset.nodeId = nodeData.id;
  nodeEl.dataset.builder = builderKey;
  
  const selector = cloneTemplate('tpl-type-selector');
  selector.dataset.nodeId = nodeData.id;
  selector.dataset.builder = builderKey;
  nodeEl.insertBefore(selector, nodeEl.firstChild);
  
  if (canRemove && parentId) {
    const removeBtn = cloneTemplate('tpl-remove-btn');
    removeBtn.dataset.parentId = parentId;
    removeBtn.dataset.childIndex = childIndex;
    removeBtn.dataset.builder = builderKey;
    nodeEl.appendChild(removeBtn);
  }
  
  return nodeEl;
}

/**
 * Builds a single row within an operator node's children grid.
 * Each row contains a content cell that holds the child node's DOM (built recursively via `buildNodeDOM`).
 *
 * @param {Object} nodeData - The parent operator node's data.
 * @param {string} builderKey - The builder instance key.
 * @param {Object} childData - The child node's data to render in this row.
 * @param {number} childIndex - The child's index within the parent's children array.
 * @param {boolean} canRemoveChild - Whether the child can be removed (based on min-children constraint).
 * @returns {HTMLElement} The row DOM element containing the child node.
 */
function buildRowDOM(nodeData, builderKey, childData, childIndex, canRemoveChild) {
  const row = cloneTemplate('tpl-row-grid');
  row.dataset.rowIndex = childIndex;
  
  const contentCell = row.querySelector('.logic-content-cell');
  contentCell.appendChild(buildNodeDOM(childData, builderKey, false, canRemoveChild, nodeData.id, childIndex));
  
  return row;
}

/**
 * Builds the DOM representation for an operator node (AND, OR, NOT, ADD, etc.).
 *
 * Layout structure:
 * - An operator container with a rows container and an add-child area.
 * - For 0 children: shows an empty row with the operator label.
 * - For 1 child: shows the child row with the operator label beside it.
 * - For 2+ children: shows child rows separated by operator label cells (e.g. "AND" between rows).
 * - An "add child" button is shown if the operator hasn't reached its max children count.
 *
 * For non-root operator nodes, the operator element is wrapped in a `.logic-node` div that
 * also contains a type-selector popover and an optional remove button. Root operators
 * get the `is-root` CSS class and no wrapper.
 *
 * Pattern: Recursive rendering — child rows call `buildNodeDOM` which may call this function
 * again for nested operators, creating the visual tree structure.
 *
 * @param {Object} nodeData - The operator node's data (type, children, min/maxChildren).
 * @param {string} builderKey - The builder instance key.
 * @param {boolean} isRoot - Whether this is the root node of the builder (affects wrapping and styling).
 * @param {boolean} canRemove - Whether this node can be removed from its parent.
 * @param {string|null} parentId - The parent node's ID (null for root).
 * @param {number|null} childIndex - This node's index in the parent's children array.
 * @returns {HTMLElement} The fully constructed DOM element (either the operator element or its wrapper).
 */
function buildOperatorNodeDOM(nodeData, builderKey, isRoot, canRemove, parentId, childIndex) {
  const config = OPERATOR_CONFIG[nodeData.type];
  const children = nodeData.children || [];
  const childCount = children.length;
  
  const operatorEl = cloneTemplate('tpl-node-operator');
  operatorEl.dataset.nodeId = nodeData.id;
  operatorEl.dataset.builder = builderKey;
  
  if (isRoot) {
    operatorEl.classList.add('is-root');
  }
  
  const rowsContainer = operatorEl.querySelector('.logic-rows-container');
  const addArea = operatorEl.querySelector('.logic-add-area');
  
  operatorEl.querySelector('.logic-operator-container').dataset.childCount = childCount;
  
  if (childCount === 0) {
    const row = cloneTemplate('tpl-row-grid');
    row.classList.add('logic-row-empty');
    rowsContainer.appendChild(row);
    
    const label = cloneTemplate('tpl-label-cell');
    label.textContent = config.label;
    rowsContainer.appendChild(label);
  } else if (childCount === 1) {
    const canRemoveChild = nodeData.minChildren == null || childCount > nodeData.minChildren;
    const row = buildRowDOM(nodeData, builderKey, children[0], 0, canRemoveChild);
    rowsContainer.appendChild(row);
    
    const label = cloneTemplate('tpl-label-cell');
    label.textContent = config.label;
    rowsContainer.appendChild(label);
  } else {
    const canRemoveChild = nodeData.minChildren == null || childCount > nodeData.minChildren;
    for (let i = 0; i < childCount; i++) {
      const row = buildRowDOM(nodeData, builderKey, children[i], i, canRemoveChild);
      rowsContainer.appendChild(row);
      
      const isLast = i === childCount - 1;
      if (!isLast) {
        const label = cloneTemplate('tpl-label-cell');
        label.textContent = config.label;
        label.dataset.afterRow = i;
        rowsContainer.appendChild(label);
      }
    }
  }
  
  const maxChildren = nodeData.maxChildren ?? config.max ?? null;
  const canAdd = maxChildren == null || childCount < maxChildren;
  if (canAdd) {
    const addBtn = cloneTemplate('tpl-add-btn');
    addBtn.dataset.nodeId = nodeData.id;
    addBtn.dataset.builder = builderKey;
    addArea.appendChild(addBtn);
  }
  
  if (!isRoot) {
    const wrapper = document.createElement('div');
    wrapper.className = 'logic-node';
    wrapper.dataset.nodeId = nodeData.id;
    wrapper.dataset.builder = builderKey;
    
    const selectorWrap = document.createElement('div');
    selectorWrap.className = 'mt-2 flex flex-col gap-1 items-center';
    const selector = cloneTemplate('tpl-type-selector');
    selector.dataset.nodeId = nodeData.id;
    selector.dataset.builder = builderKey;
    selectorWrap.appendChild(selector);
    wrapper.appendChild(selectorWrap);
    
    wrapper.appendChild(operatorEl);
    
    if (canRemove && parentId) {
      const removeWrap = document.createElement('div');
      removeWrap.className = 'mt-2';
      removeWrap.dataset.role = 'child-remove';
      const removeBtn = cloneTemplate('tpl-remove-btn');
      removeBtn.dataset.parentId = parentId;
      removeBtn.dataset.childIndex = childIndex;
      removeBtn.dataset.builder = builderKey;
      removeWrap.appendChild(removeBtn);
      wrapper.appendChild(removeWrap);
    }
    
    return wrapper;
  }
  
  return operatorEl;
}

/**
 * Dispatches DOM construction to either `buildOperatorNodeDOM` or `buildLeafNodeDOM`
 * based on the node's type. Acts as the main entry point for recursive tree rendering.
 *
 * @param {Object} nodeData - The node data object to render.
 * @param {string} builderKey - The builder instance key.
 * @param {boolean} [isRoot=false] - Whether this is the root node.
 * @param {boolean} [canRemove=true] - Whether this node can be removed.
 * @param {string|null} [parentId=null] - The parent node's ID.
 * @param {number|null} [childIndex=null] - This node's index in the parent's children.
 * @returns {HTMLElement} The constructed DOM element for this node.
 */
function buildNodeDOM(nodeData, builderKey, isRoot = false, canRemove = true, parentId = null, childIndex = null) {
  if (isOperatorType(nodeData.type)) {
    return buildOperatorNodeDOM(nodeData, builderKey, isRoot, canRemove, parentId, childIndex);
  } else {
    return buildLeafNodeDOM(nodeData, builderKey, canRemove, parentId, childIndex);
  }
}

/**
 * Performs a full render of a single builder instance identified by its key.
 * Clears the node registry for the builder, re-registers all nodes from the root,
 * clears the container DOM, and rebuilds the entire tree.
 *
 * Called during initialization and after root-level type changes that require a full re-render.
 *
 * @param {string} key - The builder instance key (e.g. 'dynamic', 'and').
 */
function initialRender(key) {
  const container = document.getElementById(`builder-${key}`);
  const nodeData = state.builders[key];
  if (!container || !nodeData) return;
  
  state.nodeRegistry[key] = {};
  registerNode(key, nodeData);
  
  container.innerHTML = '';
  container.appendChild(buildNodeDOM(nodeData, key, true));
}

/**
 * Renders all builder instances stored in `state.builders` and updates the
 * evaluation display for the dynamic builder.
 *
 * Called once during initialization after all builders are created.
 */
function renderAllBuilders() {
  Object.keys(state.builders).forEach(initialRender);
  updateEvaluation();
}

/**
 * Extracts all unique variable names from the expression tree by traversing all nodes.
 * A "variable" is any TEXT, MULTILINE, or VARIABLE node that has a non-empty `textValue`.
 *
 * Uses a Set to deduplicate, returns a sorted array for consistent display order
 * in the variables toggle panel.
 *
 * @param {Object} node - The root node of the expression tree to extract variables from.
 * @returns {string[]} Sorted array of unique variable names found in the tree.
 */
function extractVariables(node) {
  const vars = new Set();
  
  const traverse = (n) => {
    if ((n.type === 'TEXT' || n.type === 'MULTILINE' || n.type === 'VARIABLE') && n.textValue) {
      vars.add(n.textValue);
    }
    if (n.children) {
      n.children.forEach(traverse);
    }
  };
  
  traverse(node);
  return Array.from(vars).sort();
}

/**
 * Recursively evaluates a logic/math expression tree against a set of variable truth values.
 *
 * Leaf nodes:
 * - TEXT/MULTILINE/VARIABLE: looks up `textValue` in the `values` map; defaults to false.
 * - BOOLEAN: returns the node's `booleanValue`.
 * - EMPTY: returns false.
 *
 * Operator nodes evaluate their children recursively and apply the operator:
 * - AND: true if all children are true (empty AND = false).
 * - OR: true if any child is true.
 * - XOR: true if an odd number of children are true (generalized XOR).
 * - IMP (implication): ¬A ∨ B.
 * - BIC (biconditional): A ↔ B (both same value).
 * - NOT: negation of first child (empty NOT = true).
 *
 * Issue: Math operators (ADD, SUB, MUL, etc.) are not handled — they fall through
 * to the default case and return false. The evaluation engine only supports boolean logic.
 * Issue: `evaluateLogic` name is misleading since OPERATOR_CONFIG includes math operators
 * that this function cannot evaluate.
 *
 * @param {Object} node - The node to evaluate.
 * @param {Object<string, boolean>} values - Map of variable names to their truth values.
 * @returns {boolean} The evaluation result (always boolean, even for math operators which return false).
 */
function evaluateLogic(node, values) {
  if (node.type === 'TEXT' || node.type === 'MULTILINE' || node.type === 'VARIABLE') {
    return values[node.textValue || ''] || false;
  }
  
  if (node.type === 'BOOLEAN') {
    return node.booleanValue || false;
  }
  
  if (node.type === 'EMPTY') return false;
  
  const childResults = node.children?.map(c => evaluateLogic(c, values)) || [];
  
  switch (node.type) {
    case 'AND':
      return childResults.length > 0 && childResults.every(r => r);
    case 'OR':
      return childResults.some(r => r);
    case 'XOR':
      return childResults.filter(r => r).length % 2 === 1;
    case 'IMP':
      if (childResults.length < 2) return false;
      return !childResults[0] || childResults[1];
    case 'BIC':
      if (childResults.length < 2) return false;
      return childResults[0] === childResults[1];
    case 'NOT':
      if (childResults.length === 0) return true;
      return !childResults[0];
    default:
      return false;
  }
}

/**
 * Updates the evaluation result display and variable toggle buttons for the 'dynamic' builder.
 *
 * Steps:
 * 1. Extracts all variables from the dynamic builder's expression tree.
 * 2. Evaluates the tree against current truth value assignments.
 * 3. Updates the result badge DOM element with TRUE/FALSE text and styling.
 * 4. Rebuilds the variable toggle panel: each variable gets a button showing its name
 *    and current truth value (T/F), color-coded green/red.
 *
 * Called after any change to the dynamic builder's tree or variable truth values.
 * Silently returns if no dynamic builder exists.
 */
function updateEvaluation() {
  const dynamicNode = state.builders['dynamic'];
  if (!dynamicNode) return;
  
  const variables = extractVariables(dynamicNode);
  const result = evaluateLogic(dynamicNode, state.truthValues);
  
  const resultEl = document.getElementById('logic-result');
  if (resultEl) {
    resultEl.textContent = result ? 'TRUE' : 'FALSE';
    resultEl.className = `logic-result-badge ${result ? 'is-true' : 'is-false'}`;
  }
  
  const varContainer = document.getElementById('variables-toggle-container');
  if (varContainer) {
    if (variables.length === 0) {
      varContainer.innerHTML = '<p class="text-sm text-muted-foreground italic">Add text variables to evaluate...</p>';
    } else {
      varContainer.innerHTML = '';
      variables.forEach(v => {
        const btn = cloneTemplate('tpl-variable-btn');
        const isTrue = state.truthValues[v] || false;
        btn.classList.add(isTrue ? 'is-true' : 'is-false');
        btn.dataset.var = v;
        btn.querySelector('.var-name').textContent = v;
        btn.querySelector('.var-separator').style.cssText = `height: 12px; width: 1px; margin: 0 0.25rem; background-color: ${isTrue ? 'var(--success-400)' : 'var(--error-400)'}; opacity: 0.3;`;
        const valEl = btn.querySelector('.var-value');
        valEl.textContent = isTrue ? 'T' : 'F';
        valEl.classList.add(isTrue ? 'text-success' : 'text-error');
        varContainer.appendChild(btn);
      });
    }
  }
}

/**
 * Updates the text content of all operator label cells within a rows container
 * to match the current operator's label from OPERATOR_CONFIG, then recalculates
 * their vertical positions.
 *
 * Called after an operator type change to refresh the displayed operator symbols.
 *
 * @param {HTMLElement} rowsContainer - The `.logic-rows-container` element containing label cells.
 * @param {Object} nodeData - The operator node's data (used to look up the label in OPERATOR_CONFIG).
 */
function updateOperatorLabels(rowsContainer, nodeData) {
  const config = OPERATOR_CONFIG[nodeData.type];
  const labels = rowsContainer.querySelectorAll('.logic-label-cell');
  
  labels.forEach(label => {
    label.textContent = config.label;
  });
  
  updateLabelPositions(rowsContainer);
}

/**
 * Recalculates and sets the vertical `top` position of operator label cells so they
 * appear centered between their associated operand rows.
 *
 * Handles two layout modes:
 * - Single child (or fewer): label is vertically centered within the single row's bounds.
 * - Multiple children: each label (identified by `data-after-row` index) is positioned
 *   at the vertical midpoint between its preceding row's bottom edge and the next row's
 *   top edge.
 *
 * Accepts either a specific `.logic-rows-container` element, a parent element to search
 * within, or the entire `document` for a global update.
 *
 * Pattern: Uses `:scope >` selectors to target only direct children, avoiding interference
 * from nested operator containers in recursive expression trees.
 *
 * @param {HTMLElement|Document} container - The container to search for rows containers.
 *   Can be a `.logic-rows-container` itself, a parent element, or `document`.
 */
function updateLabelPositions(container) {
  if (!container) container = document;
  
  let rowsContainers;
  if (container.classList && container.classList.contains('logic-rows-container')) {
    rowsContainers = [container];
  } else if (container.querySelectorAll) {
    rowsContainers = container.querySelectorAll('.logic-rows-container');
  } else {
    rowsContainers = [container];
  }
  
  rowsContainers.forEach(rowsContainer => {
    const rows = Array.from(rowsContainer.querySelectorAll(':scope > .logic-row-grid'));
    const labels = Array.from(rowsContainer.querySelectorAll(':scope > .logic-label-cell'));
    
    labels.forEach((label, i) => {
      if (rows.length <= 1) {
        const row = rows[0];
        if (row) {
          const rowTop = row.offsetTop;
          const rowHeight = row.offsetHeight;
          const labelHeight = label.offsetHeight;
          label.style.top = (rowTop + (rowHeight - labelHeight) / 2) + 'px';
        }
      } else {
        const afterRowIndex = parseInt(label.dataset.afterRow, 10);
        const currentRow = rows[afterRowIndex];
        const nextRow = rows[afterRowIndex + 1];
        
        if (currentRow && nextRow) {
          const currentRowBottom = currentRow.offsetTop + currentRow.offsetHeight;
          const nextRowTop = nextRow.offsetTop;
          const labelHeight = label.offsetHeight;
          const midPoint = (currentRowBottom + nextRowTop) / 2;
          label.style.top = (midPoint - labelHeight / 2) + 'px';
        }
      }
    });
  });
}

/**
 * Convenience function that recalculates label positions for all rows containers
 * in the entire document. Delegates to `updateLabelPositions(document)`.
 *
 * Frequently called via `requestAnimationFrame` after layout-affecting changes
 * (textarea resize, child add/remove, window resize).
 */
function updateAllLabelPositions() {
  updateLabelPositions(document);
}

/**
 * Synchronizes the remove buttons on all child rows of an operator node based on
 * whether children can currently be removed (respecting `minChildren` constraints).
 *
 * For each child row:
 * - If removal is allowed (`canRemove`):
 *   - For operator children: ensures a remove-wrap div exists with the correct child index.
 *   - For leaf children: ensures a direct remove button exists with the correct child index.
 * - If removal is not allowed: removes any existing remove buttons/wraps.
 *
 * Called after adding or removing children to update the UI state of all sibling rows.
 *
 * @param {HTMLElement} rowsContainer - The `.logic-rows-container` holding the child rows.
 * @param {Object} nodeData - The parent operator's data (children array, minChildren).
 * @param {string} builderKey - The builder instance key.
 */
function updateRemoveButtons(rowsContainer, nodeData, builderKey) {
  const childCount = nodeData.children?.length ?? 0;
  const canRemove = nodeData.minChildren == null || childCount > nodeData.minChildren;
  
  const rows = rowsContainer.querySelectorAll('.logic-row-grid');
  rows.forEach((row, i) => {
    const contentCell = row.querySelector('.logic-content-cell');
    const nodeEl = contentCell.firstElementChild;
    if (!nodeEl) return;
    
    const childNodeData = nodeData.children?.[i];
    const isOperator = childNodeData && isOperatorType(childNodeData.type);
    
    const removeWrap = nodeEl.querySelector(':scope > [data-role="child-remove"]');
    const directBtn = nodeEl.querySelector(':scope > .remove-child-btn');
    
    if (canRemove) {
      if (isOperator) {
        if (removeWrap) {
          const btn = removeWrap.querySelector('.remove-child-btn');
          if (btn) btn.dataset.childIndex = i;
        } else {
          const newWrap = document.createElement('div');
          newWrap.className = 'mt-2';
          newWrap.dataset.role = 'child-remove';
          const removeBtn = cloneTemplate('tpl-remove-btn');
          removeBtn.dataset.parentId = nodeData.id;
          removeBtn.dataset.childIndex = i;
          removeBtn.dataset.builder = builderKey;
          newWrap.appendChild(removeBtn);
          nodeEl.appendChild(newWrap);
        }
      } else {
        if (directBtn) {
          directBtn.dataset.childIndex = i;
        } else {
          const removeBtn = cloneTemplate('tpl-remove-btn');
          removeBtn.dataset.parentId = nodeData.id;
          removeBtn.dataset.childIndex = i;
          removeBtn.dataset.builder = builderKey;
          nodeEl.appendChild(removeBtn);
        }
      }
    } else {
      if (removeWrap) removeWrap.remove();
      if (directBtn) directBtn.remove();
    }
  });
}

/**
 * Shows or hides the "add child" button in an operator node's add area based on
 * whether the operator has reached its maximum number of children.
 *
 * If adding is allowed and no button exists, creates one from the template.
 * If adding is not allowed and a button exists, removes it.
 *
 * @param {HTMLElement} addArea - The `.logic-add-area` element within the operator container.
 * @param {Object} nodeData - The operator node's data (children, maxChildren).
 * @param {string} builderKey - The builder instance key.
 */
function updateAddButton(addArea, nodeData, builderKey) {
  const config = OPERATOR_CONFIG[nodeData.type];
  const childCount = nodeData.children?.length ?? 0;
  const maxChildren = nodeData.maxChildren ?? config.max ?? null;
  const canAdd = maxChildren == null || childCount < maxChildren;
  
  const existingBtn = addArea.querySelector('.add-child-btn');
  
  if (canAdd && !existingBtn) {
    const addBtn = cloneTemplate('tpl-add-btn');
    addBtn.dataset.nodeId = nodeData.id;
    addBtn.dataset.builder = builderKey;
    addArea.appendChild(addBtn);
  } else if (!canAdd && existingBtn) {
    existingBtn.remove();
  }
}

/**
 * Handles changing a node's type (e.g., from VARIABLE to AND, or from OR to XOR).
 *
 * Steps:
 * 1. Creates a new node data object for the new type, preserving the old node's ID.
 * 2. If both old and new types are operators, transfers existing children to the new node.
 * 3. Pads children up to the new type's default count with VARIABLE nodes.
 * 4. Truncates children if they exceed the new type's max count.
 * 5. Updates the node registry with the new data.
 * 6. If the changed node is the root: replaces the builder's root and does a full re-render.
 * 7. If the changed node is a child: finds its parent, updates the parent's children array,
 *    and does an in-place DOM replacement of just this node.
 * 8. Re-evaluates the dynamic builder if applicable.
 *
 * Issue: When switching from an operator to a leaf type, any existing children are silently
 * discarded (newNodeData.children will be undefined, so the transfer check fails).
 * No confirmation prompt for this destructive action.
 *
 * @param {string} builderKey - The builder instance key.
 * @param {string} nodeId - The ID of the node to change.
 * @param {string} newType - The new type to apply (must be a key in OPERATOR_CONFIG).
 */
function handleNodeTypeChange(builderKey, nodeId, newType) {
  const oldNodeData = getNodeData(builderKey, nodeId);
  if (!oldNodeData) return;
  
  const newNodeData = createNodeData(newType);
  newNodeData.id = nodeId;
  
  if (oldNodeData.children && newNodeData.children) {
    newNodeData.children = [...oldNodeData.children];
  }
  
  if (newNodeData.children) {
    const config = OPERATOR_CONFIG[newType];
    const defaultCount = config?.default ?? newNodeData.minChildren ?? 0;
    while (newNodeData.children.length < defaultCount) {
      newNodeData.children.push(createNodeData('VARIABLE'));
    }
    if (newNodeData.maxChildren != null && newNodeData.children.length > newNodeData.maxChildren) {
      newNodeData.children = newNodeData.children.slice(0, newNodeData.maxChildren);
    }
  }
  
  state.nodeRegistry[builderKey][nodeId] = newNodeData;
  
  const rootNode = state.builders[builderKey];
  if (rootNode.id === nodeId) {
    state.builders[builderKey] = newNodeData;
    initialRender(builderKey);
  } else {
    const parentInfo = findParentNode(rootNode, nodeId);
    if (parentInfo) {
      parentInfo.parent.children[parentInfo.index] = newNodeData;
      
      const oldEl = document.querySelector(`[data-node-id="${nodeId}"][data-builder="${builderKey}"]`);
      if (oldEl) {
        const canRemove = parentInfo.parent.minChildren == null || parentInfo.parent.children.length > parentInfo.parent.minChildren;
        const newEl = buildNodeDOM(newNodeData, builderKey, false, canRemove, parentInfo.parent.id, parentInfo.index);
        oldEl.replaceWith(newEl);
        
        newNodeData.children?.forEach(child => registerNode(builderKey, child));
      }
    }
  }
  
  if (builderKey === 'dynamic') updateEvaluation();
}

/**
 * Handles adding a new VARIABLE child to an operator node.
 *
 * Steps:
 * 1. Creates a new VARIABLE node and appends it to the parent's children array.
 * 2. Registers the new node in the node registry.
 * 3. Finds the operator's DOM container and updates the child count data attribute.
 * 4. If the new child count exceeds 3 and the operator is in horizontal mode, switches to
 *    vertical layout (removes horizontal dividers and the `is-horizontal` class).
 * 5. Rebuilds all operator label cells to maintain correct positioning between rows.
 * 6. Handles special cases: first child (removes empty placeholder), subsequent children
 *    (appends row and inter-row labels).
 * 7. Updates remove buttons on all children and the add button visibility.
 * 8. If in horizontal mode, rebuilds horizontal dividers between rows.
 * 9. Schedules a label position recalculation via requestAnimationFrame.
 *
 * Issue: The `config` variable is redeclared inside the horizontal divider block (line 633),
 * shadowing the outer `config` declaration (line 600). This is functionally harmless
 * (same value) but is poor practice and may confuse linters.
 *
 * @param {string} builderKey - The builder instance key.
 * @param {string} nodeId - The ID of the operator node to add a child to.
 */
function handleAddChild(builderKey, nodeId) {
  const nodeData = getNodeData(builderKey, nodeId);
  if (!nodeData || !nodeData.children) return;
  
  const newChild = createNodeData('VARIABLE');
  nodeData.children.push(newChild);
  registerNode(builderKey, newChild);
  
  const operatorContainer = document.querySelector(`[data-node-id="${nodeId}"][data-builder="${builderKey}"] .logic-operator-container`);
  if (!operatorContainer) return;
  
  const rowsContainer = operatorContainer.querySelector('.logic-rows-container');
  const addArea = operatorContainer.querySelector('.logic-add-area');
  const childCount = nodeData.children.length;
  
  operatorContainer.dataset.childCount = childCount;
  
  if (childCount > 3 && operatorContainer.classList.contains('is-horizontal')) {
    operatorContainer.classList.remove('is-horizontal');
    operatorContainer.querySelectorAll('.logic-horizontal-divider').forEach(d => d.remove());
  }
  
  rowsContainer.querySelectorAll('.logic-label-cell').forEach(l => l.remove());
  const config = OPERATOR_CONFIG[nodeData.type];
  
  if (childCount === 1) {
    const emptyRow = rowsContainer.querySelector('.logic-row-empty');
    if (emptyRow) emptyRow.remove();
    
    const canRemoveChild = nodeData.minChildren == null || childCount > nodeData.minChildren;
    const newRow = buildRowDOM(nodeData, builderKey, newChild, 0, canRemoveChild);
    rowsContainer.appendChild(newRow);
    
    const label = cloneTemplate('tpl-label-cell');
    label.textContent = config.label;
    rowsContainer.appendChild(label);
  } else {
    const canRemoveChild = nodeData.minChildren == null || childCount > nodeData.minChildren;
    const newRow = buildRowDOM(nodeData, builderKey, newChild, childCount - 1, canRemoveChild);
    rowsContainer.appendChild(newRow);
    
    const allRows = rowsContainer.querySelectorAll('.logic-row-grid');
    allRows.forEach((row, i) => {
      row.dataset.rowIndex = i;
      if (i < childCount - 1) {
        const label = cloneTemplate('tpl-label-cell');
        label.textContent = config.label;
        label.dataset.afterRow = i;
        row.after(label);
      }
    });
    
    updateRemoveButtons(rowsContainer, nodeData, builderKey);
    
    if (operatorContainer.classList.contains('is-horizontal')) {
      const config = OPERATOR_CONFIG[nodeData.type];
      operatorContainer.querySelectorAll('.logic-horizontal-divider').forEach(d => d.remove());
      const rows = rowsContainer.querySelectorAll('.logic-row-grid');
      rows.forEach((row, i) => {
        if (i < rows.length - 1) {
          const divider = cloneTemplate('tpl-horizontal-divider');
          divider.querySelector('.logic-horizontal-label').textContent = config.label;
          row.after(divider);
        }
      });
    }
  }
  
  requestAnimationFrame(() => {
    updateLabelPositions(rowsContainer);
  });
  updateAddButton(addArea, nodeData, builderKey);
  
  if (builderKey === 'dynamic') updateEvaluation();
}

/**
 * Recursively removes a node and all its descendants from the node registry.
 * Called before removing a child from a parent's children array to prevent
 * orphaned registry entries and potential memory leaks.
 *
 * @param {string} builderKey - The builder instance key.
 * @param {Object} nodeData - The node to unregister (along with all descendants).
 */
function unregisterNodeRecursive(builderKey, nodeData) {
  if (!nodeData) return;
  delete state.nodeRegistry[builderKey][nodeData.id];
  if (nodeData.children) {
    nodeData.children.forEach(child => unregisterNodeRecursive(builderKey, child));
  }
}

/**
 * Handles removing a child node from an operator node at the specified index.
 *
 * Steps:
 * 1. Unregisters the removed child (and its descendants) from the node registry.
 * 2. Splices the child from the parent's children array.
 * 3. Removes the corresponding row DOM element.
 * 4. Rebuilds all inter-row operator label cells to maintain correct positioning.
 * 5. Handles special cases:
 *    - 0 children remaining: shows an empty placeholder row with the operator label.
 *    - 1 child remaining: shows a single label, updates remove buttons.
 *    - 2+ children remaining: re-indexes rows and rebuilds labels and remove buttons.
 * 6. Schedules label position recalculation.
 * 7. Updates the add button visibility.
 * 8. Re-evaluates the dynamic builder if applicable.
 *
 * @param {string} builderKey - The builder instance key.
 * @param {string} parentId - The ID of the parent operator node.
 * @param {number} childIndex - The index of the child to remove in the parent's children array.
 */
function handleRemoveChild(builderKey, parentId, childIndex) {
  const parentData = getNodeData(builderKey, parentId);
  if (!parentData || !parentData.children) return;
  
  const removedChild = parentData.children[childIndex];
  if (removedChild) {
    unregisterNodeRecursive(builderKey, removedChild);
  }
  
  parentData.children.splice(childIndex, 1);
  
  const operatorContainer = document.querySelector(`[data-node-id="${parentId}"][data-builder="${builderKey}"] .logic-operator-container`);
  if (!operatorContainer) return;
  
  const rowsContainer = operatorContainer.querySelector('.logic-rows-container');
  const addArea = operatorContainer.querySelector('.logic-add-area');
  const rows = rowsContainer.querySelectorAll('.logic-row-grid');
  const childCount = parentData.children.length;
  
  operatorContainer.dataset.childCount = childCount;
  
  if (rows[childIndex]) {
    rows[childIndex].remove();
  }
  
  rowsContainer.querySelectorAll('.logic-label-cell').forEach(l => l.remove());
  
  const config = OPERATOR_CONFIG[parentData.type];
  
  if (childCount === 0) {
    const emptyRow = cloneTemplate('tpl-row-grid');
    emptyRow.classList.add('logic-row-empty');
    rowsContainer.appendChild(emptyRow);
    
    const label = cloneTemplate('tpl-label-cell');
    label.textContent = config.label;
    rowsContainer.appendChild(label);
  } else if (childCount === 1) {
    const label = cloneTemplate('tpl-label-cell');
    label.textContent = config.label;
    rowsContainer.appendChild(label);
    
    updateRemoveButtons(rowsContainer, parentData, builderKey);
  } else {
    const remainingRows = rowsContainer.querySelectorAll('.logic-row-grid');
    remainingRows.forEach((row, i) => {
      row.dataset.rowIndex = i;
      if (i < childCount - 1) {
        const label = cloneTemplate('tpl-label-cell');
        label.textContent = config.label;
        label.dataset.afterRow = i;
        row.after(label);
      }
    });
    
    updateRemoveButtons(rowsContainer, parentData, builderKey);
  }
  
  requestAnimationFrame(() => {
    updateLabelPositions(rowsContainer);
  });
  
  updateAddButton(addArea, parentData, builderKey);
  
  if (builderKey === 'dynamic') updateEvaluation();
}

/**
 * Sets up global event delegation for all logic builder interactions.
 * Uses a single set of document-level listeners (click, input, change) to handle
 * events from dynamically created DOM elements, avoiding per-element listener binding.
 *
 * Click handlers (in priority order):
 * 1. **Popover trigger** (`.popover-trigger`): Toggles the type-selector popover,
 *    closing any other open popovers. Uses `stopPropagation` to prevent the
 *    catch-all closer from immediately closing it.
 * 2. **Type select button** (`.type-select-btn`): Changes a node's type via
 *    `handleNodeTypeChange`, reading the new type from `data-type`.
 * 3. **Add child button** (`.add-child-btn`): Adds a new VARIABLE child via `handleAddChild`.
 * 4. **Remove child button** (`.remove-child-btn`): Removes a child via `handleRemoveChild`.
 * 5. **Variable toggle button** (`.toggle-var-btn`): Toggles a variable's truth value
 *    and re-evaluates.
 * 6. **Layout toggle button** (`.layout-toggle-btn`): Toggles an operator between horizontal
 *    and vertical layout, managing horizontal divider elements.
 * 7. **Catch-all**: Closes any open popovers.
 *
 * Input handler:
 * - `.node-text-input`: Updates the node data's field (identified by `data-field` attribute)
 *   and triggers re-evaluation for the dynamic builder.
 * - `.node-textarea-input`: Updates `textValue`, auto-resizes the textarea, and recalculates
 *   label positions.
 *
 * Change handler:
 * - `.node-checkbox-input`: Updates `booleanValue`, toggles the T/F label text and color classes.
 *
 * Pattern: Event delegation with `closest()` lookups. Each handler reads node/builder IDs
 * from `data-*` attributes on the target or its ancestors.
 */
function setupEventDelegation() {
  document.addEventListener('click', (e) => {
    const popoverTrigger = e.target.closest('.popover-trigger');
    if (popoverTrigger) {
      e.stopPropagation();
      const popover = popoverTrigger.closest('.popover-container');
      const content = popover?.querySelector('.popover-content');
      
      document.querySelectorAll('.popover-content.show').forEach(c => {
        if (c !== content) c.classList.remove('show');
      });
      
      content?.classList.toggle('show');
      return;
    }
    
    const typeBtn = e.target.closest('.type-select-btn');
    if (typeBtn) {
      e.stopPropagation();
      const popover = typeBtn.closest('.popover-container');
      const nodeId = popover?.dataset.nodeId;
      const builder = popover?.dataset.builder;
      const newType = typeBtn.dataset.type;
      if (nodeId && builder && newType) {
        handleNodeTypeChange(builder, nodeId, newType);
      }
      return;
    }
    
    const addBtn = e.target.closest('.add-child-btn');
    if (addBtn) {
      const { nodeId, builder } = addBtn.dataset;
      if (nodeId && builder) {
        handleAddChild(builder, nodeId);
      }
      return;
    }
    
    const removeBtn = e.target.closest('.remove-child-btn');
    if (removeBtn) {
      const { parentId, childIndex, builder } = removeBtn.dataset;
      if (parentId && childIndex !== undefined && builder) {
        handleRemoveChild(builder, parentId, parseInt(childIndex));
      }
      return;
    }
    
    const varBtn = e.target.closest('.toggle-var-btn');
    if (varBtn) {
      const varName = varBtn.dataset.var;
      state.truthValues[varName] = !state.truthValues[varName];
      updateEvaluation();
      return;
    }
    
    const layoutBtn = e.target.closest('.layout-toggle-btn');
    if (layoutBtn) {
      const container = layoutBtn.closest('.logic-operator-container');
      if (container) {
        const isHorizontal = container.classList.toggle('is-horizontal');
        const rowsContainer = container.querySelector('.logic-rows-container');
        const nodeEl = container.closest('[data-node-id]');
        const nodeId = nodeEl?.dataset.nodeId;
        const builder = nodeEl?.dataset.builder;
        const nodeData = nodeId && builder ? getNodeData(builder, nodeId) : null;
        const config = nodeData ? OPERATOR_CONFIG[nodeData.type] : null;
        
        if (isHorizontal && config) {
          container.querySelectorAll('.logic-horizontal-divider').forEach(d => d.remove());
          const rows = rowsContainer.querySelectorAll('.logic-row-grid');
          rows.forEach((row, i) => {
            if (i < rows.length - 1) {
              const divider = cloneTemplate('tpl-horizontal-divider');
              divider.querySelector('.logic-horizontal-label').textContent = config.label;
              row.after(divider);
            }
          });
        } else {
          container.querySelectorAll('.logic-horizontal-divider').forEach(d => d.remove());
        }
      }
      return;
    }
    
    document.querySelectorAll('.popover-content.show').forEach(c => {
      c.classList.remove('show');
    });
  });
  
  document.addEventListener('input', (e) => {
    const input = e.target.closest('.node-text-input');
    if (input) {
      const nodeId = input.closest('[data-node-id]')?.dataset.nodeId;
      const builder = input.closest('[data-builder]')?.dataset.builder;
      const field = input.dataset.field;
      if (nodeId && builder && field) {
        const nodeData = getNodeData(builder, nodeId);
        if (nodeData) {
          nodeData[field] = input.value;
        }
        if (builder === 'dynamic') updateEvaluation();
      }
      return;
    }
    
    const textarea = e.target.closest('.node-textarea-input');
    if (textarea) {
      const nodeId = textarea.closest('[data-node-id]')?.dataset.nodeId;
      const builder = textarea.closest('[data-builder]')?.dataset.builder;
      if (nodeId && builder) {
        const nodeData = getNodeData(builder, nodeId);
        if (nodeData) {
          nodeData.textValue = textarea.value;
        }
        autoResizeTextarea(textarea);
        updateAllLabelPositions();
        if (builder === 'dynamic') updateEvaluation();
      }
      return;
    }
  });
  
  document.addEventListener('change', (e) => {
    const checkbox = e.target.closest('.node-checkbox-input');
    if (checkbox) {
      const nodeId = checkbox.closest('[data-node-id]')?.dataset.nodeId;
      const builder = checkbox.closest('[data-builder]')?.dataset.builder;
      if (nodeId && builder) {
        const nodeData = getNodeData(builder, nodeId);
        if (nodeData) {
          nodeData.booleanValue = checkbox.checked;
        }
        const label = checkbox.closest('label')?.querySelector('.bool-label');
        if (label) {
          label.textContent = checkbox.checked ? '1=True' : '0=False';
          label.classList.toggle('text-success', checkbox.checked);
          label.classList.toggle('text-error', !checkbox.checked);
        }
        if (builder === 'dynamic') updateEvaluation();
      }
      return;
    }
  });
}

/**
 * Exports the dynamic builder's expression tree as a JSON file download.
 * Creates a Blob from the serialized tree data and triggers a browser download
 * using a temporary anchor element.
 *
 * The exported file is named 'logic_tree.json' with pretty-printed JSON (2-space indent).
 * Revokes the object URL immediately after triggering the download to free memory.
 *
 * Issue: No error handling if `state.builders['dynamic']` is undefined.
 * Issue: The download filename is hardcoded — no option for the user to choose a name.
 */
function handleExport() {
  const data = JSON.stringify(state.builders['dynamic'], null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'logic_tree.json';
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Sets up observers to keep operator label positions synchronized with layout changes.
 *
 * Uses two observer types:
 * 1. **ResizeObserver**: Watches all `.logic-row-grid` elements for size changes.
 *    When a row's dimensions change (e.g., due to content changes or window resize),
 *    triggers a deferred label position update via `requestAnimationFrame`.
 *
 * 2. **MutationObserver**: Watches all `.logic-section` elements for child list changes
 *    (subtree). When new DOM nodes are added, automatically registers new `.logic-row-grid`
 *    elements with the ResizeObserver, and triggers a label position update.
 *
 * Pattern: Combines ResizeObserver + MutationObserver for comprehensive layout tracking.
 * The MutationObserver ensures that dynamically added rows (from add-child operations)
 * are automatically observed for resize events.
 */
function setupResizeObserver() {
  const resizeObserver = new ResizeObserver((entries) => {
    requestAnimationFrame(updateAllLabelPositions);
  });
  
  const mutationObserver = new MutationObserver((mutations) => {
    let shouldUpdate = false;
    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === 1) {
            const rows = node.querySelectorAll ? node.querySelectorAll('.logic-row-grid') : [];
            rows.forEach(row => resizeObserver.observe(row));
            if (node.classList?.contains('logic-row-grid')) {
              resizeObserver.observe(node);
            }
          }
        });
        shouldUpdate = true;
      }
    }
    if (shouldUpdate) {
      requestAnimationFrame(updateAllLabelPositions);
    }
  });
  
  document.querySelectorAll('.logic-row-grid').forEach(row => {
    resizeObserver.observe(row);
  });
  
  document.querySelectorAll('.logic-section').forEach(section => {
    mutationObserver.observe(section, { childList: true, subtree: true });
  });
}

/**
 * Application entry point. Initializes all logic builder instances and sets up
 * the interactive environment.
 *
 * Steps:
 * 1. Creates pre-configured builder instances for each operator type (AND, OR, XOR, etc.)
 *    plus a 'dynamic' builder starting as an EMPTY node.
 * 2. Sets up global event delegation for all user interactions.
 * 3. Renders all builders into their respective container elements.
 * 4. Schedules a deferred label position update and resize observer setup via requestAnimationFrame
 *    (ensures DOM is fully painted before measuring positions).
 * 5. Attaches the export button handler.
 *
 * The pre-configured builders serve as static examples/demos of each operator type,
 * while the 'dynamic' builder is the interactive workspace where users build expressions.
 */
function init() {
  state.builders = {
    'and': createInitialNodeData('AND'),
    'or': createInitialNodeData('OR'),
    'xor': createInitialNodeData('XOR'),
    'imp': createInitialNodeData('IMP'),
    'bic': createInitialNodeData('BIC'),
    'not': createInitialNodeData('NOT'),
    'add': createInitialNodeData('ADD'),
    'mul': createInitialNodeData('MUL'),
    'sub': createInitialNodeData('SUB'),
    'div': createInitialNodeData('DIV'),
    'pow': createInitialNodeData('POW'),
    'sin': createInitialNodeData('SIN'),
    'sum': createInitialNodeData('SUM'),
    'dynamic': createNodeData('EMPTY')
  };
  
  setupEventDelegation();
  renderAllBuilders();
  
  requestAnimationFrame(() => {
    updateAllLabelPositions();
    setupResizeObserver();
  });
  
  document.getElementById('btn-export')?.addEventListener('click', handleExport);
}

document.addEventListener('DOMContentLoaded', init);
