import { getFilteredIndices, getSelectedRows } from '../core/state.js';
import { filterByQuickSearch } from '../core/filtering.js';

// Never serialize the source relation. Nested tables only contribute a count,
// matching the information used by the analysis endpoint.
function project(st, scope, fields) {
  const indices = scope === 'checked' ? getSelectedRows(st) : filterByQuickSearch(st, getFilteredIndices(st));
  const rows = st.relation.items || [];
  const cols = st.columnNames.map((_, i) => i).filter(i => !st.columnAtts[i]?._rbac_hidden && fields.has(st.columnNames[i]));
  const columns = Object.fromEntries(cols.map(i => [st.columnNames[i], st.columnTypes[i]]));
  const items = [];
  for (const index of indices) {
    if (!Number.isInteger(index)) continue;
    const row = st._advancedSearchVirtualRows?.get(index)?.row ?? rows[index];
    if (!Array.isArray(row)) continue;
    items.push(cols.map(i => {
      const value = row[i];
      return st.columnTypes[i] === 'relation' && value != null ? { rowCount: value.items?.length || 0 } : value;
    }));
  }
  return JSON.stringify({ name: st.relation.name || '', columns, items }, (key, value) => {
    if (value?.pot === 'relation') return { rowCount: value.items?.length || 0 };
    return value;
  });
}

function renderResult(container, result, apply, t) {
  const content = document.createElement('div');
  if (result.type === 'filter' && Array.isArray(result.conditions) && result.conditions.length) {
    const desc = result.conditions.map(c => `${c.column} ${c.operator} ${c.value ?? ''}`).join(' AND ');
    content.textContent = result.description || t('relation.ai.filter_suggestion');
    const filter = document.createElement('div');
    filter.className = 'ai-filter-result';
    filter.textContent = desc;
    const button = document.createElement('button');
    button.className = 'btn-apply-ai-filter';
    button.textContent = t('relation.ai.apply_filter');
    button.onclick = () => apply(result.conditions);
    filter.append(button);
    container.replaceChildren(content, filter);
    const history = document.createElement('span');
    history.textContent = result.description || desc;
    return history.innerHTML;
  }
  if (result.type !== 'answer' || typeof result.text !== 'string' || !result.text.trim()) throw new Error('Invalid answer');
  content.className = 'ai-response-content';
  // Keep formatting, but not active elements or attributes in the answer/history.
  const template = document.createElement('template');
  template.innerHTML = /<[a-z][\s\S]*>/i.test(result.text) ? result.text : result.text.replaceAll('\n', '<br>');
  for (const node of template.content.querySelectorAll('*')) {
    if (!/^(P|UL|OL|LI|STRONG|EM|B|I|BR|TABLE|THEAD|TBODY|TR|TH|TD|CODE|DIV|SPAN|H[1-6])$/.test(node.tagName)) node.replaceWith(...node.childNodes);
    else for (const attr of [...node.attributes]) node.removeAttribute(attr.name);
  }
  content.append(template.content);
  container.replaceChildren(content);
  return content.innerHTML;
}

const controllers = new WeakMap();

export function bindAiRequest(view, st, { t, addAiHistoryEntry, applyAIFilter }) {
  const previous = controllers.get(view);
  if (previous?.relation === st.relation) return previous.refresh();
  const $ = selector => view.querySelector(selector);
  const section = $('.ai-input-section');
  if (!section) return;
  const model = $('.ai-model-select');
  const input = $('.ai-question');
  const send = $('.btn-ai-ask');
  const scope = $('.ai-data-scope');
  const voice = $('.btn-ai-voice');
  const cancel = $('.btn-ai-cancel');
  const retry = $('.btn-ai-retry');
  const status = $('.ai-status');
  const fields = new Set(st.columnNames);
  const owner = st.relation;
  let snapshot, valid, active, recognition, message, retryAction;
  let destination;
  const current = () => st.relation === owner && (!st.container || st.container.contains(view));

  function announce(key, action = null) {
    message = key;
    status.textContent = key ? t(key) : '';
    retry.hidden = !action;
    retryAction = action;
    retry.onclick = action;
    updateButtons();
  }

  function updateButtons() {
    input.disabled = voice.disabled = scope.disabled = !!active;
    model.disabled = !!active || !model.options.length;
    for (const box of $('.ai-fields').children) box.firstChild.disabled = !!active;
    cancel.hidden = !active;
    send.disabled = !!active || !valid || !model.value || !input.value.trim() || !!recognition;
    retry.disabled = !!active || (retryAction === submit && send.disabled);
  }

  function preview() {
    valid = false;
    const table = $('.ai-preview table');
    table.replaceChildren();
    try {
      snapshot = project(st, scope.value, fields);
      const { name, columns, items } = JSON.parse(snapshot);
      const names = Object.keys(columns);
      const all = items.length > 0 && scope.value === 'filtered' && items.length === owner.items?.length;
      $('.ai-summary').textContent = `${name || t('relation.ai.unnamed')} · ${t('relation.ai.server')}: ${items.length}${all ? ` (${t('relation.ai.all')})` : ''} · ${t('relation.ai.fields')}: ${names.length}`;
      const opt = model.value && model.selectedOptions[0];
      $('.ai-destination').textContent = opt ? `${t('relation.ai.provider')}: ${opt.dataset.provider} · ${opt.textContent} · ${t('relation.ai.sample')}: ${Math.min(items.length, 50)}` : '';
      const head = table.createTHead().insertRow();
      for (const name of names) {
        const th = document.createElement('th');
        th.textContent = name;
        head.append(th);
      }
      const body = table.createTBody();
      for (const row of items.slice(0, 50)) {
        const tr = body.insertRow();
        for (const value of row) tr.insertCell().textContent = typeof value === 'string' ? value : JSON.stringify(value);
      }
      valid = !!items.length && !!names.length;
      if (!valid) {
        $('.ai-summary').textContent += ` · ${t('relation.ai.no_data')}`;
        table.replaceChildren();
      }
    } catch {
      $('.ai-summary').textContent = t('relation.ai.failed');
    }
    updateButtons();
  }

  function refresh() {
    send.title = t('relation.ai.send');
    send.setAttribute('aria-label', send.title);
    voice.setAttribute('aria-label', voice.title = t('relation.ai.voice_title'));
    scope.setAttribute('aria-label', t('relation.export.scope'));
    model.setAttribute('aria-label', t('relation.ai.model_label'));
    input.setAttribute('aria-label', t('relation.ai.question_label'));
    $('.ai-prompt-scope-select').setAttribute('aria-label', t('relation.ai.save_prompt'));
    cancel.textContent = t('relation.common.cancel');
    retry.textContent = t('relation.ai.retry');
    if (message) status.textContent = t(message);
    if (active) return;
    const choices = $('.ai-fields');
    choices.replaceChildren();
    for (const [index, name] of st.columnNames.entries()) {
      if (st.columnAtts[index]?._rbac_hidden) continue;
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = fields.has(name);
      box.onchange = () => {
        if (box.checked) fields.add(name); else fields.delete(name);
        preview();
      };
      label.append(box, name);
      choices.append(label);
    }
    preview();
  }

  // Abort also settles the UI immediately if a transport ignores the signal.
  function begin(ms, key, action) {
    const controller = new AbortController();
    const stop = reason => {
      if (active !== controller) return;
      clearTimeout(controller.timer);
      active = null;
      controller.abort();
      announce(reason, action);
      refresh();
    };
    active = controller;
    controller.timer = setTimeout(() => stop('relation.ai.timeout'), ms);
    cancel.onclick = () => stop('relation.ai.cancelled');
    announce(key);
    return controller;
  }

  function finish(controller, key, action) {
    clearTimeout(controller.timer);
    if (active !== controller) return;
    active = null;
    announce(key, action);
    refresh();
  }

  async function loadModels() {
    if (active) return;
    const request = begin(15000, 'relation.ai.loading', loadModels);
    try {
      const response = await fetch('/api/ai/models', { signal: request.signal });
      if (!response.ok) throw new Error();
      const { grouped } = await response.json();
      if (active !== request || !current()) return;
      const options = document.createDocumentFragment();
      const saved = destination?.id || localStorage.getItem('relation_ai_model');
      for (const [company, models] of Object.entries(grouped)) {
        const group = document.createElement('optgroup');
        group.label = company;
        for (const m of models) {
          if (!m.id || !m.provider || !m.name) continue;
          const opt = document.createElement('option');
          opt.value = m.id;
          opt.dataset.provider = m.provider;
          opt.textContent = m.name;
          opt.selected = m.id === saved;
          group.append(opt);
        }
        options.append(group);
      }
      model.replaceChildren(options);
      if (!model.value) throw new Error();
      if (saved && (saved !== model.value || (destination && destination.provider !== model.selectedOptions[0].dataset.provider))) {
        model.selectedIndex = -1;
        return finish(request, 'relation.ai.unavailable', loadModels);
      }
      finish(request, null);
    } catch {
      finish(request, 'relation.ai.unavailable', loadModels);
    }
  }

  async function submit() {
    if (active || recognition || !current()) return;
    const question = input.value.trim();
    const last = snapshot;
    preview();
    if (!valid || !question || !model.value) return;
    if (last !== snapshot) return announce('relation.ai.changed');
    const selected = model.value;
    const provider = model.selectedOptions[0].dataset.provider;
    destination = { id: selected, provider };
    const request = begin(60000, 'relation.ai.analyzing', submit);
    try {
      const response = await fetch('/api/ai/analyze', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: request.signal,
        body: JSON.stringify({ question, model: selected, provider, relation: JSON.parse(snapshot) }),
      });
      if (active !== request || !current()) return;
      if (response.status === 409) {
        model.replaceChildren();
        return finish(request, 'relation.ai.unavailable', loadModels);
      }
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (active !== request || !current()) return;
      const answer = renderResult($('.ai-response'), result, conditions => {
        applyAIFilter(conditions, st);
        preview();
      }, t);
      addAiHistoryEntry(st, question, answer, selected);
      finish(request, 'relation.ai.received');
    } catch {
      finish(request, 'relation.ai.failed', submit);
    }
  }

  input.oninput = updateButtons;
  input.onkeydown = e => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      if (!e.repeat) submit();
    }
  };
  send.onclick = submit;
  scope.onchange = preview;
  model.onchange = () => {
    localStorage.setItem('relation_ai_model', model.value);
    announce(null);
    preview();
  };
  voice.onclick = () => {
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) return announce('relation.ai.voice_unsupported', retryAction);
    const ended = () => {
      recognition = null;
      voice.classList.remove('recording');
      updateButtons();
    };
    try {
      if (recognition) return recognition.stop();
      recognition = new Speech();
      recognition.lang = $('.voice-language').value;
      recognition.onresult = event => {
        if (!active) input.value = event.results[0][0].transcript;
        updateButtons();
      };
      recognition.onerror = () => { ended(); announce('relation.ai.mic_denied', retryAction); };
      recognition.onend = ended;
      voice.classList.add('recording');
      updateButtons();
      recognition.start();
    } catch {
      ended();
      announce('relation.ai.voice_unsupported', retryAction);
    }
  };
  controllers.set(view, { relation: owner, refresh });
  section.addEventListener('languageChanged', refresh);
  refresh();
  loadModels();
}
