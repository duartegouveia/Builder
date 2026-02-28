import { state, relationInstances, unregisterRelation } from '../core/state.js';

let _deps = {};

export function setAIDeps(deps) {
  _deps = deps;
}

function el(selector, st) {
  return _deps.el ? _deps.el(selector, st) : null;
}

function t(k) {
  return (_deps.t || function(x) { return x; })(k);
}

function showToast(msg, type) {
  if (_deps.showToast) _deps.showToast(msg, type);
}

function askAI(question, st) {
  if (_deps.askAI) return _deps.askAI(question, st);
}

function initRelationInstance(container, data, options) {
  if (_deps.initRelationInstance) return _deps.initRelationInstance(container, data, options);
  return null;
}

export function renderAiPromptsList(st) {
  const aiView = st.container ? st.container.querySelector('.view-ai') : el('.view-ai', st);
  if (!aiView) return;
  const listContainer = aiView.querySelector('.ai-prompts-list');
  if (!listContainer) return;

  if (!st.relation.ai_prompts) st.relation.ai_prompts = [];
  const prompts = st.relation.ai_prompts;

  if (prompts.length === 0) {
    listContainer.innerHTML = `<p class="text-muted-foreground" style="font-size: 0.8rem; margin: 0;">${t('relation.ai.no_saved_prompts')}</p>`;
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
    listContainer.innerHTML = `<p class="text-muted-foreground" style="font-size: 0.8rem; margin: 0;">${t('relation.ai.no_saved_prompts')}</p>`;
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
    clonedData.rel_options.groupByColumns = [];
    clonedData.rel_options.sortCriteria = clonedData.rel_options.sortCriteria || [];
    clonedData.rel_options.filters = clonedData.rel_options.filters || {};
    clonedData.rel_options.formatting = clonedData.rel_options.formatting || {};
    if (clonedData.rel_options.uiState) {
      clonedData.rel_options.uiState.groupByColumns = [];
    }
  }
  const histState = initRelationInstance(histContainer, clonedData, { showJsonEditor: false, isNested: true });
  histContainer.dataset.relationUid = histState.uid;

  st._aiHistoryState = histState;
}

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

let _aiModelsCache = null;
let _aiModelsFetchPromise = null;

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
