/**
 * @file views/ai.js — AI View module
 *
 * Provides the AI assistant view for a relation instance, including:
 * - User prompt management (save, list, filter by scope, delete)
 * - AI model selection (fetched from server, cached globally)
 * - AI question submission via text input or voice recognition
 * - AI conversation history stored as a nested sub-relation
 *
 * Patterns:
 * - Uses a dependency-injection (`_deps`) pattern shared across all view modules,
 *   giving access to `el`, `t`, `showToast`, `askAI`, and `initRelationInstance`
 *   without direct imports from the main builder (avoids circular deps).
 * - AI history is modelled as a full relation embedded in `st.relation.ai_history`,
 *   rendered via `initRelationInstance` inside a container div. The nested relation
 *   is tracked by UID and cleaned up on re-render.
 * - AI models are fetched once from `/api/ai/models` and cached in module-level
 *   variables (`_aiModelsCache`, `_aiModelsFetchPromise`) to avoid repeated network calls.
 *
 * Issues / observations:
 * - `addAiHistoryEntry` generates IDs by decrementing from the current minimum,
 *   starting at -1. This means all history IDs are negative, which works but is
 *   unconventional; a simple incrementing counter or UUID would be clearer.
 * - `renderAiPromptsList` uses `.title` for the unescaped text but `.title` is the
 *   HTML-entity-escaped version (`&quot;` etc.), so tooltip rendering may show raw
 *   entities depending on browser.
 * - Event listeners on voice/submit buttons are re-bound by cloning nodes on each
 *   `initAIView` call. This avoids duplicate handlers but discards any externally
 *   attached listeners.
 * - No error handling on the `askAI` call — errors are expected to be handled inside
 *   the injected `askAI` dependency.
 * - `fetchAIModels` swallows network errors silently, returning a hardcoded fallback
 *   model list. Consider logging the error for debugging.
 */

import { state, relationInstances, unregisterRelation } from '../core/state.js';

/** @type {Object} Dependency-injected helpers set via {@link setAIDeps}. */
let _deps = {};

/**
 * Registers external dependencies required by this module.
 * Called once during application bootstrap from the main relation builder.
 *
 * @param {Object} deps - Map of dependency functions.
 * @param {Function} [deps.el] - Scoped element selector `(selector, st) => Element|null`.
 * @param {Function} [deps.t] - Translation function `(key) => string`.
 * @param {Function} [deps.showToast] - Toast notification `(msg, type) => void`.
 * @param {Function} [deps.askAI] - Sends a question to the AI backend `(question, st) => void`.
 * @param {Function} [deps.initRelationInstance] - Creates a nested relation instance.
 */
export function setAIDeps(deps) {
  _deps = deps;
}

/**
 * Scoped DOM element selector — delegates to injected `_deps.el`.
 *
 * @param {string} selector - CSS selector string.
 * @param {Object} st - Relation state (used for scoping).
 * @returns {Element|null} The matched element, or null.
 */
function el(selector, st) {
  return _deps.el ? _deps.el(selector, st) : null;
}

/**
 * Translation helper — delegates to injected `_deps.t`.
 * Falls back to returning the key unchanged if no translator is set.
 *
 * @param {string} k - Translation key.
 * @returns {string} Translated string.
 */
function t(k) {
  return (_deps.t || function(x) { return x; })(k);
}

/**
 * Toast notification helper — delegates to injected `_deps.showToast`.
 *
 * @param {string} msg - Message to display.
 * @param {string} type - Toast type ('info', 'success', 'warning', 'error').
 */
function showToast(msg, type) {
  if (_deps.showToast) _deps.showToast(msg, type);
}

/**
 * Sends a question to the AI engine — delegates to injected `_deps.askAI`.
 *
 * @param {string} question - The user's question text.
 * @param {Object} st - Relation state providing context for the AI.
 * @returns {*} Whatever the injected askAI returns (typically a Promise or undefined).
 */
function askAI(question, st) {
  if (_deps.askAI) return _deps.askAI(question, st);
}

/**
 * Creates and initialises a nested relation instance — delegates to injected `_deps.initRelationInstance`.
 *
 * @param {HTMLElement} container - DOM container for the relation.
 * @param {Object} data - Relation data (columns, items, rel_options, etc.).
 * @param {Object} options - Initialisation options (e.g. `{ isNested: true }`).
 * @returns {Object|null} The initialised relation state, or null if dependency unavailable.
 */
function initRelationInstance(container, data, options) {
  if (_deps.initRelationInstance) return _deps.initRelationInstance(container, data, options);
  return null;
}

/**
 * Renders the saved AI prompts list inside the AI view panel.
 *
 * Reads `st.relation.ai_prompts` and filters by the currently selected scope
 * radio button ('everyone' or 'you'). For 'you' scope, additionally filters by
 * `window.currentUser`.
 *
 * Each prompt item shows a scope icon (👤 / 🌐), the prompt text (truncated via
 * CSS, full text in tooltip), and a delete button. Clicking the text copies it
 * into the question input field.
 *
 * Re-renders the full list on every call (no diffing). Attaches fresh click
 * handlers on each render.
 *
 * @param {Object} st - Relation state containing `relation.ai_prompts`.
 */
export function renderAiPromptsList(st) {
  const aiView = st.container ? st.container.querySelector('.view-ai') : el('.view-ai', st);
  if (!aiView) return;
  const listContainer = aiView.querySelector('.ai-prompts-list');
  if (!listContainer) return;

  if (!st.relation.ai_prompts) st.relation.ai_prompts = [];
  const prompts = st.relation.ai_prompts;

  if (prompts.length === 0) {
    listContainer.innerHTML = `<p class="text-muted-foreground" style="font-size: var(--text-base); margin: 0;">${t('relation.ai.no_saved_prompts')}</p>`;
    return;
  }

  const scopeRadio = aiView.querySelector('.ai-prompts-scope-radio:checked');
  const scopeFilter = scopeRadio ? scopeRadio.value : 'everyone';
  const currentUser = window.currentUser || '';
  let items;
  if (scopeFilter === 'you') {
    items = prompts.filter(p => p.scope === 'you' && p.user === currentUser);
  } else {
    items = prompts.filter(p => p.scope === 'everyone');
  }

  if (items.length === 0) {
    listContainer.innerHTML = `<p class="text-muted-foreground" style="font-size: var(--text-base); margin: 0;">${t('relation.ai.no_saved_prompts')}</p>`;
    return;
  }

  listContainer.innerHTML = items.map((p, idx) => {
    const origIdx = prompts.indexOf(p);
    const scopeIcon = p.scope === 'you' ? '👤' : '🌐';
    const escapedText = p.text.replace(/"/g, '&quot;').replace(/</g, '&lt;');
    return `<div class="ai-prompt-item" data-idx="${origIdx}">
      <span class="ai-prompt-scope-icon" title="${p.scope === 'you' ? t('relation.ai.scope_you') : t('relation.ai.scope_everyone')}">${scopeIcon}</span>
      <span class="ai-prompt-text" title="${escapedText}">${escapedText}</span>
      <button class="ai-prompt-delete" data-idx="${origIdx}" title="${t('relation.ai.prompt_deleted')}">✕</button>
    </div>`;
  }).join('');

  listContainer.querySelectorAll('.ai-prompt-text').forEach(span => {
    span.addEventListener('click', () => {
      const input = aiView.querySelector('.ai-question');
      if (input) input.value = span.title;
    });
  });

  listContainer.querySelectorAll('.ai-prompt-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.idx);
      st.relation.ai_prompts.splice(idx, 1);
      renderAiPromptsList(st);
      showToast(t('relation.ai.prompt_deleted'), 'info');
    });
  });
}

/**
 * Ensures the AI history sub-relation exists on the relation state.
 *
 * If `st.relation.ai_history` is not yet defined, creates a default relation
 * definition with columns: id, datetime, engine, user, question, answer.
 * The sub-relation is configured as read-only (`editable: false`) with limited
 * view/line options.
 *
 * Column titles are provided in 6 languages (pt, en, es, fr, it, de).
 *
 * @param {Object} st - Relation state.
 * @returns {Object} The `ai_history` relation data object (created or existing).
 */
export function ensureAiHistoryRelation(st) {
  if (!st.relation.ai_history) {
    st.relation.ai_history = {
      pot: 'relation',
      guid: '',
      name: 'ai_history',
      title: { pt: 'Histórico IA', en: 'AI History', es: 'Historial IA', fr: 'Historique IA', it: 'Cronologia IA', de: 'KI-Verlauf' },
      columns: {
        id: 'id',
        datetime: {
          attribute_kind: ['datetime'],
          name: { pt: 'Data/Hora', en: 'Date/Time', es: 'Fecha/Hora', fr: 'Date/Heure', it: 'Data/Ora', de: 'Datum/Uhrzeit' }
        },
        engine: {
          attribute_kind: ['text'],
          name: { pt: 'Motor AI', en: 'AI Engine', es: 'Motor IA', fr: 'Moteur IA', it: 'Motore IA', de: 'KI-Motor' }
        },
        user: {
          attribute_kind: ['text'],
          name: { pt: 'Utilizador', en: 'User', es: 'Usuario', fr: 'Utilisateur', it: 'Utente', de: 'Benutzer' }
        },
        question: {
          attribute_kind: ['textarea'],
          name: { pt: 'Pergunta', en: 'Question', es: 'Pregunta', fr: 'Question', it: 'Domanda', de: 'Frage' }
        },
        answer: {
          attribute_kind: ['html'],
          name: { pt: 'Resposta', en: 'Answer', es: 'Respuesta', fr: 'Réponse', it: 'Risposta', de: 'Antwort' }
        }
      },
      rel_options: {
        editable: false,
        show_multicheck: true,
        show_natural_order: false,
        show_id: false,
        show_column_kind: false,
        show_stats: false,
        cardinality_min: 0,
        cardinality_max: null,
        general_view_options: [],
        general_always_visible_options: ['Select One', 'Select Many'],
        general_line_options: ['View', 'Delete'],
        general_multi_options: ['Invert Page', 'Invert All', 'Remove Checked', 'Multi View', 'Multi Delete']
      },
      items: [],
      log: []
    };
  }
  return st.relation.ai_history;
}

/**
 * Renders (or re-renders) the AI history as a nested relation table.
 *
 * Cleans up any previously rendered history relation instance (by UID), then
 * deep-clones the history data and initialises a new nested relation via
 * `initRelationInstance`. The cloned data has group-by cleared and default
 * sort/filter/formatting ensured.
 *
 * Stores the nested state reference in `st._aiHistoryState` for later use
 * (e.g., by `addAiHistoryEntry`).
 *
 * @param {Object} st - Parent relation state.
 */
export function renderAiHistoryRelation(st) {
  const aiView = st.container ? st.container.querySelector('.view-ai') : el('.view-ai', st);
  if (!aiView) return;
  const histContainer = aiView.querySelector('.ai-history-container');
  if (!histContainer) return;

  const histRel = ensureAiHistoryRelation(st);

  const oldUid = histContainer.dataset.relationUid;
  if (oldUid) {
    relationInstances.delete(oldUid);
    unregisterRelation(oldUid);
  }
  histContainer.innerHTML = '';

  const clonedData = JSON.parse(JSON.stringify(histRel));
  if (clonedData.rel_options) {
    // View state lives in uiState (the live source of truth); reset the AI
    // history view to a clean, ungrouped default there.
    if (!clonedData.rel_options.uiState) clonedData.rel_options.uiState = {};
    const ui = clonedData.rel_options.uiState;
    ui.groupByColumns = [];
    ui.sortCriteria = ui.sortCriteria || [];
    ui.filters = ui.filters || {};
    ui.formatting = ui.formatting || {};
  }
  const histState = initRelationInstance(histContainer, clonedData, { showJsonEditor: false, isNested: true });
  histContainer.dataset.relationUid = histState.uid;

  st._aiHistoryState = histState;
}

/**
 * Adds a new entry to the AI conversation history and re-renders the history table.
 *
 * Generates a negative auto-decrementing ID (starts at -1, decrements for each
 * new entry). Timestamps the entry with the current date/time in ISO-like format
 * (YYYY-MM-DD HH:MM:SS). Pushes a new row array matching the history relation's
 * column order: [id, datetime, engine, user, question, answer].
 *
 * Note: IDs are always negative, which is unconventional but functional since the
 * history relation is ephemeral (not persisted to a database with auto-increment).
 *
 * @param {Object} st - Parent relation state.
 * @param {string} question - The question that was asked.
 * @param {string} answer - The AI-generated answer (may contain HTML).
 * @param {string} [engine] - The AI engine/model used (defaults to 'gpt-4.1-mini').
 */
export function addAiHistoryEntry(st, question, answer, engine) {
  const histRel = ensureAiHistoryRelation(st);
  const nextId = histRel.items.length > 0
    ? Math.min(...histRel.items.map(r => r[0])) - 1
    : -1;
  const now = new Date();
  const dtStr = now.toISOString().replace('T', ' ').substring(0, 19);
  histRel.items.push([nextId, dtStr, engine || 'gpt-4.1-mini', window.currentUser || '', question, answer]);
  renderAiHistoryRelation(st);
}

/**
 * Module-level cache for the AI models list fetched from `/api/ai/models`.
 * Once populated, subsequent calls to {@link fetchAIModels} return immediately.
 * @type {Object|null}
 */
let _aiModelsCache = null;

/**
 * In-flight fetch promise, used to deduplicate concurrent requests.
 * @type {Promise|null}
 */
let _aiModelsFetchPromise = null;

/**
 * Fetches the list of available AI models from the server.
 *
 * Uses module-level caching: the first successful call stores the result in
 * `_aiModelsCache`; subsequent calls return the cache immediately. Concurrent
 * calls while a fetch is in-flight share the same promise (`_aiModelsFetchPromise`).
 *
 * On network error, silently falls back to a hardcoded single-model list
 * (`gpt-4.1-mini`). The cache is NOT set on failure, so the next call will
 * retry the fetch.
 *
 * @returns {Promise<Object>} Resolves to `{ models: Array, grouped: Object }` where
 *   `grouped` maps company names to arrays of model objects `{ id, name, company }`.
 */
export function fetchAIModels() {
  if (_aiModelsCache) return Promise.resolve(_aiModelsCache);
  if (_aiModelsFetchPromise) return _aiModelsFetchPromise;
  _aiModelsFetchPromise = fetch('/api/ai/models')
    .then(r => r.json())
    .then(data => {
      _aiModelsCache = data;
      _aiModelsFetchPromise = null;
      return data;
    })
    .catch(() => {
      _aiModelsFetchPromise = null;
      return { models: [{ id: 'gpt-4.1-mini', name: 'GPT-4.1 Mini', company: 'OpenAI' }], grouped: { 'OpenAI': [{ id: 'gpt-4.1-mini', name: 'GPT-4.1 Mini', company: 'OpenAI' }] } };
    });
  return _aiModelsFetchPromise;
}

/**
 * Populates a `<select>` element with AI model options grouped by company.
 *
 * Fetches models via {@link fetchAIModels}, then builds `<optgroup>` elements
 * for each company containing `<option>` elements for each model. Pre-selects
 * the model stored in `localStorage` under key `'relation_ai_model'`, defaulting
 * to `'gpt-4.1-mini'`.
 *
 * Attaches a `change` listener to persist the user's selection to localStorage.
 *
 * Uses a `_modelsPopulated` flag on the element to prevent duplicate population
 * if called multiple times with the same element.
 *
 * @param {HTMLSelectElement} selectEl - The `<select>` element to populate.
 */
export function populateModelSelect(selectEl) {
  if (!selectEl || selectEl._modelsPopulated) return;
  selectEl._modelsPopulated = true;
  const saved = localStorage.getItem('relation_ai_model') || 'gpt-4.1-mini';
  fetchAIModels().then(data => {
    if (!data || !data.grouped) return;
    selectEl.innerHTML = '';
    for (const [company, models] of Object.entries(data.grouped)) {
      const optgroup = document.createElement('optgroup');
      optgroup.label = company;
      for (const m of models) {
        const opt = document.createElement('option');
        opt.value = m.id;
        opt.textContent = m.name;
        if (m.id === saved) opt.selected = true;
        optgroup.appendChild(opt);
      }
      selectEl.appendChild(optgroup);
    }
    if (!selectEl.querySelector(`option[value="${saved}"]`)) {
      selectEl.value = selectEl.options[0]?.value || 'gpt-4.1-mini';
    }
    selectEl.addEventListener('change', () => {
      localStorage.setItem('relation_ai_model', selectEl.value);
    });
  });
}

/**
 * Initialises the AI view panel for a relation instance.
 *
 * Performs the following setup:
 * 1. Ensures `ai_prompts` array exists on the relation.
 * 2. Populates the AI model `<select>` dropdown.
 * 3. Sets a placeholder message in the response area if empty.
 * 4. Renders the saved prompts list and attaches scope-filter radio listeners.
 * 5. Wires up the "Save Prompt" button with duplicate detection.
 * 6. Clones and re-attaches the question input and submit button to clear old
 *    event listeners, then binds click and Enter-key handlers for AI submission.
 * 7. Sets up Web Speech API voice recognition if supported by the browser,
 *    including start/stop toggle and language selection.
 * 8. Renders the AI history sub-relation table.
 *
 * The clone-and-replace pattern for inputs/buttons ensures no duplicate handlers
 * accumulate across multiple `initAIView` calls (e.g., when switching views).
 *
 * @param {Object} [st=state] - Relation state to initialise the AI view for.
 *   Defaults to the global `state` import.
 */
export function initAIView(st = state) {
  const aiView = st.container ? st.container.querySelector('.view-ai') : el('.view-ai', st);
  if (!aiView) return;

  if (!st.relation.ai_prompts) st.relation.ai_prompts = [];

  const modelSelect = aiView.querySelector('.ai-model-select');
  populateModelSelect(modelSelect);

  const responseDiv = aiView.querySelector('.ai-response');
  if (responseDiv && !responseDiv.innerHTML.trim()) {
    responseDiv.innerHTML = '<p class="text-muted-foreground" style="font-style:italic;" data-i18n="relation.ai.response_placeholder">' + t('relation.ai.response_placeholder') + '</p>';
  }

  renderAiPromptsList(st);

  aiView.querySelectorAll('.ai-prompts-scope-radio').forEach(radio => {
    radio.addEventListener('change', () => renderAiPromptsList(st));
  });

  const savePromptBtn = aiView.querySelector('.btn-ai-save-prompt');
  if (savePromptBtn) {
    const newBtn = savePromptBtn.cloneNode(true);
    savePromptBtn.parentNode.replaceChild(newBtn, savePromptBtn);
    newBtn.addEventListener('click', () => {
      const input = aiView.querySelector('.ai-question');
      const text = input ? input.value.trim() : '';
      if (!text) {
        showToast(t('relation.ai.prompt_empty'), 'warning');
        return;
      }
      const exists = st.relation.ai_prompts.some(p => p.text === text);
      if (exists) {
        showToast(t('relation.ai.prompt_exists'), 'warning');
        return;
      }
      const scopeSelect = aiView.querySelector('.ai-prompt-scope-select');
      const scope = scopeSelect ? scopeSelect.value : 'everyone';
      const entry = { text, scope };
      if (scope === 'you') entry.user = window.currentUser || '';
      st.relation.ai_prompts.push(entry);
      renderAiPromptsList(st);
      showToast(t('relation.ai.prompt_saved'), 'success');
    });
  }

  const input = aiView.querySelector('.ai-question');
  const submitBtn = aiView.querySelector('.btn-ai-ask');
  const voiceBtn = aiView.querySelector('.btn-ai-voice');
  const languageSelect = aiView.querySelector('.voice-language');

  if (input && submitBtn) {
    const newInput = input.cloneNode(true);
    input.parentNode.replaceChild(newInput, input);

    const newSubmitBtn = submitBtn.cloneNode(true);
    submitBtn.parentNode.replaceChild(newSubmitBtn, submitBtn);

    newSubmitBtn.addEventListener('click', () => {
      const question = newInput.value.trim();
      if (question) {
        askAI(question, st);
      }
    });

    newInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        const question = newInput.value.trim();
        if (question) {
          askAI(question, st);
        }
      }
    });

    if (voiceBtn && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const newVoiceBtn = voiceBtn.cloneNode(true);
      voiceBtn.parentNode.replaceChild(newVoiceBtn, voiceBtn);

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      let recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        const currentInput = aiView.querySelector('.ai-question');
        if (currentInput) currentInput.value = transcript;
        newVoiceBtn.classList.remove('recording');
      };

      recognition.onerror = () => {
        newVoiceBtn.classList.remove('recording');
      };

      recognition.onend = () => {
        newVoiceBtn.classList.remove('recording');
      };

      newVoiceBtn.addEventListener('click', () => {
        if (newVoiceBtn.classList.contains('recording')) {
          recognition.stop();
          newVoiceBtn.classList.remove('recording');
        } else {
          const lang = languageSelect ? languageSelect.value : 'pt-PT';
          recognition.lang = lang;
          recognition.start();
          newVoiceBtn.classList.add('recording');
        }
      });
    }
  }

  renderAiHistoryRelation(st);
}
