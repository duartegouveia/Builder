/**
 * @file experiment-calc.js
 * @description Experimental measurement calculator with uncertainty/error propagation.
 * Provides a UI for defining measured variables (with instrument type, resolution,
 * and uncertainty), entering a mathematical expression, and computing the propagated
 * uncertainty using the GUM (Guide to the Expression of Uncertainty in Measurement)
 * partial-derivative method. Uses mathjs for symbolic differentiation via `error-utils.js`.
 *
 * Architecture: Vanilla JS with imperative DOM rendering. A single `state` object holds
 * all variables, the expression, computation result, and UI toggle state. Each mutation
 * triggers a full re-render of the affected sections (variables list and/or result panel).
 *
 * Patterns: Module-level singleton state, innerHTML-based rendering with event re-attachment,
 * custom dropdown (select-trigger / select-content) without native <select>.
 *
 * Issues / Refactoring notes:
 * - Re-renders the entire variables list on every change (no diffing), which re-attaches
 *   all event listeners. Fine for small variable counts but would not scale.
 * - `generateId` uses `Math.random` — not cryptographically secure, but acceptable here
 *   since IDs are ephemeral and local.
 * - No input sanitization on the expression string — relies on mathjs to reject invalid input.
 * - The `init` function does not guard against being called multiple times (would add
 *   duplicate listeners on the add-variable button and expression input).
 * - `renderVariables` builds HTML via template literals with user-supplied variable names
 *   embedded directly — potential XSS if variable names contained HTML, though in practice
 *   names are short symbols entered by the user themselves.
 */
import './styles.css';
import { computePropagation, calculateUncertainty } from './lib/error-utils.js';

/**
 * Application state singleton. Holds all mutable state for the calculator:
 * - `variables`: array of measured variable definitions (id, name, value, type, resolution, uncertainty)
 * - `expression`: the mathematical expression string entered by the user
 * - `result`: the most recent computation result (or null if invalid/empty)
 * - `showSteps`: whether the per-variable breakdown panel is expanded
 * @type {{variables: Array<{id: string, name: string, value: number, type: string, resolution: number, uncertainty: number}>, expression: string, result: object|null, showSteps: boolean}}
 */
const state = {
  variables: [
    { id: '1', name: 'x', value: 10, type: 'analog', resolution: 0.1, uncertainty: 0.05 },
    { id: '2', name: 'y', value: 5, type: 'digital', resolution: 0.01, uncertainty: 0.01 },
  ],
  expression: 'x * y^2',
  result: null,
  showSteps: false
};

/**
 * Generates a short random alphanumeric ID string (9 characters, base-36).
 * Used as ephemeral identifiers for variable entries within the current session.
 *
 * @returns {string} A 9-character random string (e.g., "k7f2m9x1p")
 *
 * @note Uses `Math.random` — not suitable for cryptographic or collision-critical
 *       purposes, but sufficient for local UI element identification.
 */
function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

/**
 * Recalculates the propagated uncertainty for the current expression and variables.
 * Updates `state.result` with the computation output or sets it to null on failure.
 *
 * Pre-conditions checked before computation:
 * - Expression must be non-empty
 * - At least one variable must exist
 * - All variable names must be unique (duplicate names → result set to null)
 *
 * Delegates to `computePropagation` from `error-utils.js` which performs symbolic
 * differentiation and GUM error propagation.
 *
 * @returns {void} Mutates `state.result` in place.
 *
 * @note Errors from mathjs (parse failures, undefined variables) are caught and
 *       logged to console; `state.result` is set to null so the UI shows the
 *       placeholder message.
 */
function recalculate() {
  try {
    if (!state.expression || state.variables.length === 0) {
      state.result = null;
      return;
    }
    
    const names = state.variables.map(v => v.name);
    if (new Set(names).size !== names.length) {
      state.result = null;
      return;
    }

    state.result = computePropagation(state.expression, state.variables);
  } catch (err) {
    console.error(err);
    state.result = null;
  }
}

/**
 * Renders the variables list into the `#variables-container` DOM element.
 * Builds the full HTML for all variables using template literals and sets it via
 * `innerHTML`, then calls `attachVariableListeners` to wire up event handlers.
 *
 * Each variable row includes:
 * - Symbol (name) input
 * - Numeric value input
 * - Equipment type dropdown (analog / digital / custom)
 * - Remove button (disabled when only one variable remains)
 * - Resolution input (disabled for non-custom types, since it's instrument-defined)
 * - Uncertainty display (read-only for analog/digital, editable for custom)
 *
 * @returns {void} Mutates the DOM directly.
 *
 * @note Full re-render on every call — all previous event listeners on child elements
 *       are discarded when innerHTML is overwritten, replaced by `attachVariableListeners`.
 * @note Variable names are interpolated into HTML without escaping — safe only because
 *       the user controls all input in this single-user calculator context.
 */
function renderVariables() {
  const container = document.getElementById('variables-container');
  if (!container) return;

  const typeLabels = {
    'analog': 'Analog (1/2 div)',
    'digital': 'Digital (1 div)',
    'custom': 'Custom'
  };

  container.innerHTML = state.variables.map((variable, idx) => `
    <div class="p-4 transition-colors" style="${idx < state.variables.length - 1 ? 'border-bottom: 1px solid var(--border);' : ''}">
      <div class="flex flex-col gap-4">
        <div class="exp-variable-grid">
          <div style="grid-column: span 2;">
            <label class="label text-xs text-muted-foreground font-mono">Symbol</label>
            <input 
              type="text"
              value="${variable.name}" 
              class="input font-mono font-bold text-center"
              style="background-color: rgba(0,0,0,0.02); border-color: transparent; margin-top: 4px;"
              data-id="${variable.id}"
              data-field="name"
              data-testid="input-name-${variable.id}"
            >
          </div>
          <div style="grid-column: span 4;">
            <label class="label text-xs text-muted-foreground font-mono">Value</label>
            <input 
              type="number"
              value="${variable.value}"
              class="input font-mono"
              style="background-color: rgba(0,0,0,0.02); margin-top: 4px;"
              data-id="${variable.id}"
              data-field="value"
              data-testid="input-value-${variable.id}"
            >
          </div>
          <div style="grid-column: span 5;">
            <label class="label text-xs text-muted-foreground font-mono">Equipment Type</label>
            <div style="margin-top: 4px;" class="relative">
              <button class="select-trigger" data-id="${variable.id}" data-testid="select-type-${variable.id}">
                <span>${typeLabels[variable.type]}</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="opacity: 0.5;"><path d="m6 9 6 6 6-6"/></svg>
              </button>
              <div class="select-content" data-select-id="${variable.id}">
                <div class="select-item" data-value="analog">Analog (1/2 div)</div>
                <div class="select-item" data-value="digital">Digital (1 div)</div>
                <div class="select-item" data-value="custom">Custom</div>
              </div>
            </div>
          </div>
          <div style="grid-column: span 1; display: flex; justify-content: flex-end; align-items: flex-end;">
            <button 
              class="btn btn-ghost btn-icon-sm text-muted-foreground"
              data-remove-id="${variable.id}"
              ${state.variables.length <= 1 ? 'disabled' : ''}
              style="${state.variables.length <= 1 ? 'opacity: 0.3;' : ''}"
              data-testid="button-remove-${variable.id}"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
            </button>
          </div>
        </div>

        <div class="exp-resolution-grid">
          <div style="grid-column: span 5;">
            <label class="label text-xs text-muted-foreground">Resolution / Scale Division</label>
            <div class="relative mt-1">
              <input 
                type="number"
                value="${variable.resolution}"
                class="input font-mono text-sm"
                style="height: 32px; padding-right: 32px;"
                ${variable.type === 'custom' ? 'disabled' : ''}
                data-id="${variable.id}"
                data-field="resolution"
                data-testid="input-resolution-${variable.id}"
              >
              <span class="absolute text-xs text-muted-foreground" style="right: 8px; top: 50%; transform: translateY(-50%);">unit</span>
            </div>
          </div>
          
          <div style="grid-column: span 2; display: flex; justify-content: center;">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--muted-foreground); opacity: 0.5; margin-top: 20px;"><path d="m9 18 6-6-6-6"/></svg>
          </div>

          <div style="grid-column: span 5;">
            <label class="label text-xs text-muted-foreground flex items-center gap-1">
              Uncertainty (s<sub>${variable.name}</sub>)
              ${variable.type !== 'custom' ? '<span class="badge badge-secondary" style="font-size: 10px; height: 16px; padding: 0 4px;">Auto</span>' : ''}
            </label>
            <div class="relative mt-1">
              <span class="absolute text-muted-foreground" style="left: 8px; top: 50%; transform: translateY(-50%); font-style: italic;">+/-</span>
              <input 
                type="number"
                value="${variable.uncertainty}"
                class="input font-mono text-sm"
                style="height: 32px; padding-left: 24px; ${variable.type !== 'custom' ? 'background-color: rgba(0,0,0,0.03); color: var(--muted-foreground);' : ''}"
                ${variable.type !== 'custom' ? 'readonly' : ''}
                data-id="${variable.id}"
                data-field="uncertainty"
                data-testid="input-uncertainty-${variable.id}"
              >
            </div>
          </div>
        </div>
      </div>
    </div>
  `).join('');

  attachVariableListeners();
}

/**
 * Renders the computation result into the `#result-container` DOM element.
 * If `state.result` is non-null, displays:
 * - The computed value (4 significant figures)
 * - The propagated uncertainty (2 significant figures)
 * - An expandable "Breakdown" section showing per-variable contributions:
 *   symbolic partial derivative, evaluated derivative value, and percentage
 *   contribution to total squared error
 *
 * If `state.result` is null (no valid computation), displays a placeholder message.
 *
 * Also attaches a click listener to the "Breakdown" toggle button to flip
 * `state.showSteps` and re-render.
 *
 * @returns {void} Mutates the DOM directly.
 *
 * @note The contribution percentage is computed as `(step.contribution / totalError²) * 100`,
 *       which correctly represents each variable's share of the total variance.
 * @note Potential issue: if `state.result.error` is 0 (all derivatives are zero or all
 *       uncertainties are zero), the contribution percentage calculation divides by zero,
 *       producing `NaN%` or `Infinity%` in the display.
 */
function renderResult() {
  const container = document.getElementById('result-container');
  if (!container) return;

  if (state.result) {
    container.innerHTML = `
      <div class="space-y-6 animate-fade-in">
        <div class="exp-result-box">
          <div class="text-sm text-muted-foreground uppercase tracking-wider font-medium">Result</div>
          <div class="exp-result-value" data-testid="text-result-value">
            ${state.result.value.toPrecision(4)}
          </div>
          <div class="exp-result-error" data-testid="text-result-error">
            <span>+/-</span>
            <span style="color: var(--error-500);">${state.result.error.toPrecision(2)}</span>
          </div>
        </div>

        <div class="space-y-2">
          <button id="btn-toggle-steps" class="btn btn-ghost w-full" style="justify-content: space-between;" data-testid="button-toggle-steps">
            <span class="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
              Breakdown
            </span>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform: ${state.showSteps ? 'rotate(180deg)' : 'rotate(0)'}; transition: transform 0.15s;"><path d="m6 9 6 6 6-6"/></svg>
          </button>

          ${state.showSteps ? `
            <div class="animate-fade-in">
              <div class="space-y-3 pt-2">
                ${state.result.steps.map(step => `
                  <div class="exp-step-item">
                    <div class="flex justify-between items-baseline">
                      <span class="font-mono font-bold">df/d${step.variable}</span>
                      <span class="font-mono text-muted-foreground">= ${step.derivativeValue.toPrecision(3)}</span>
                    </div>
                    <div class="text-xs text-muted-foreground mt-1 font-mono" style="opacity: 0.8;">
                      ${step.symbolicDerivative}
                    </div>
                    <div class="text-xs mt-1" style="color: var(--error-500);">
                      Contribution: ${(step.contribution / Math.pow(state.result.error, 2) * 100).toFixed(1)}%
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;

    document.getElementById('btn-toggle-steps')?.addEventListener('click', () => {
      state.showSteps = !state.showSteps;
      renderResult();
    });
  } else {
    container.innerHTML = `
      <div class="flex items-center justify-center text-muted-foreground text-sm italic border border-dashed rounded-xl" style="height: 160px; background-color: rgba(0,0,0,0.02);">
        Enter a valid expression...
      </div>
    `;
  }
}

/**
 * Attaches event listeners to all interactive elements within the rendered variables list.
 * Called after every `renderVariables()` since innerHTML replacement destroys previous listeners.
 *
 * Binds the following:
 * - `[data-field="name"]` and `[data-field="value"]` inputs: on change, update the variable
 *   (parsing numeric values for the "value" field)
 * - `[data-field="resolution"]` inputs: on change, update resolution
 * - `[data-field="uncertainty"]` inputs: on change, update uncertainty (only effective for
 *   custom-type variables since analog/digital are read-only)
 * - `[data-remove-id]` buttons: on click, remove the variable
 * - `.select-trigger` buttons: on click, toggle the custom dropdown visibility, closing
 *   any other open dropdowns
 * - `.select-item` elements: on click, update the variable's type to the selected value
 *
 * @returns {void}
 *
 * @note Uses broad `querySelectorAll` selectors that match any element in the document
 *       with these data attributes — safe here because this is a standalone page, but
 *       could conflict if embedded alongside other components using the same attributes.
 */
function attachVariableListeners() {
  document.querySelectorAll('[data-field="name"], [data-field="value"]').forEach(input => {
    input.addEventListener('change', (e) => {
      const id = e.target.dataset.id;
      const field = e.target.dataset.field;
      let value = e.target.value;
      if (field === 'value') value = parseFloat(value) || 0;
      updateVariable(id, field, value);
    });
  });

  document.querySelectorAll('[data-field="resolution"]').forEach(input => {
    input.addEventListener('change', (e) => {
      updateVariable(e.target.dataset.id, 'resolution', parseFloat(e.target.value) || 0);
    });
  });

  document.querySelectorAll('[data-field="uncertainty"]').forEach(input => {
    input.addEventListener('change', (e) => {
      updateVariable(e.target.dataset.id, 'uncertainty', parseFloat(e.target.value) || 0);
    });
  });

  document.querySelectorAll('[data-remove-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      removeVariable(btn.dataset.removeId);
    });
  });

  document.querySelectorAll('.select-trigger').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      const content = document.querySelector(`[data-select-id="${id}"]`);
      document.querySelectorAll('.select-content.show').forEach(c => {
        if (c !== content) c.classList.remove('show');
      });
      content?.classList.toggle('show');
    });
  });

  document.querySelectorAll('.select-item').forEach(item => {
    item.addEventListener('click', () => {
      const content = item.closest('.select-content');
      const id = content?.dataset.selectId;
      if (id) {
        updateVariable(id, 'type', item.dataset.value);
      }
    });
  });
}

/**
 * Updates a single field of a variable identified by its ID, then recalculates
 * and re-renders both the variables list and the result panel.
 *
 * Special behavior for type/resolution changes on non-custom instruments:
 * automatically recalculates the uncertainty using `calculateUncertainty`
 * (analog → resolution/2, digital → resolution).
 *
 * @param {string} id - The unique ID of the variable to update
 * @param {string} field - The field name to update ('name', 'value', 'type', 'resolution', 'uncertainty')
 * @param {string|number} value - The new value for the field
 * @returns {void} Mutates `state.variables` in place, then triggers re-render.
 *
 * @note Creates a new array via `.map` (immutable update pattern at the array level),
 *       but the overall state mutation is still imperative.
 */
function updateVariable(id, field, value) {
  state.variables = state.variables.map(v => {
    if (v.id !== id) return v;
    
    const updated = { ...v, [field]: value };
    
    if (field === 'type' || field === 'resolution') {
      if (updated.type !== 'custom') {
        updated.uncertainty = calculateUncertainty(updated.type, updated.resolution);
      }
    }
    
    return updated;
  });
  
  recalculate();
  renderVariables();
  renderResult();
}

/**
 * Adds a new variable to the state with a default configuration and re-renders.
 * Automatically picks the next available single-letter symbol name from the candidates
 * list ['z', 't', 'm', 'v', 'a', 'b', 'c'], falling back to 'varN' if all are taken.
 *
 * New variables default to analog type with resolution=1 and uncertainty=0.5 (= 1/2).
 *
 * @returns {void} Mutates `state.variables` by pushing a new entry, then triggers
 *          recalculation and full re-render.
 *
 * @note The candidate list is limited to 7 names; for large variable counts, names
 *       become generic ('var3', 'var4', etc.). The candidate list intentionally avoids
 *       'x' and 'y' since they are used in the default initial state.
 */
function addVariable() {
  const usedNames = state.variables.map(v => v.name);
  const candidates = ['z', 't', 'm', 'v', 'a', 'b', 'c'];
  const nextName = candidates.find(n => !usedNames.includes(n)) || 'var' + (state.variables.length + 1);

  state.variables.push({
    id: generateId(),
    name: nextName,
    value: 0,
    type: 'analog',
    resolution: 1,
    uncertainty: 0.5
  });
  
  recalculate();
  renderVariables();
  renderResult();
}

/**
 * Removes a variable by its ID from the state and re-renders.
 * The UI prevents removal when only one variable remains (button is disabled),
 * but this function does not enforce that constraint — it will happily remove
 * the last variable if called directly.
 *
 * @param {string} id - The unique ID of the variable to remove
 * @returns {void} Mutates `state.variables` via filter, then triggers
 *          recalculation and full re-render.
 */
function removeVariable(id) {
  state.variables = state.variables.filter(v => v.id !== id);
  recalculate();
  renderVariables();
  renderResult();
}

/**
 * Initializes the calculator application. Called once on DOMContentLoaded.
 *
 * Sets up:
 * - Click listener on `#btn-add-variable` to add new variables
 * - Input listener on `#input-expression` for live expression updates
 * - Document-level click listener to close any open custom dropdowns
 *   (implements "click outside to close" behavior for the equipment type selector)
 * - Initial calculation and rendering of both variables and result panels
 *
 * @returns {void}
 *
 * @note No guard against multiple invocations — calling init() twice would add
 *       duplicate listeners to the add-variable button and expression input.
 *       Not a practical concern since DOMContentLoaded fires only once.
 */
function init() {
  document.getElementById('btn-add-variable')?.addEventListener('click', addVariable);
  
  document.getElementById('input-expression')?.addEventListener('input', (e) => {
    state.expression = e.target.value;
    recalculate();
    renderResult();
  });
  
  document.addEventListener('click', () => {
    document.querySelectorAll('.select-content.show').forEach(c => {
      c.classList.remove('show');
    });
  });
  
  recalculate();
  renderVariables();
  renderResult();
}

document.addEventListener('DOMContentLoaded', init);
