/**
 * @file deck-editor.js — In-app editor for user-authored Material decks.
 *
 * Renders a full-screen form overlay that lets a teacher build or edit a deck (title,
 * subtitle, interface/level/features, timing, handout, optional example and a list of
 * slides with title/body/notes/method/timing) without touching code. On save the draft
 * is normalised and persisted through {@link module:material/custom-decks}. The same form
 * also exports the current draft as JSON.
 *
 * Plain DOM, no framework — consistent with the project's vanilla-JS stack.
 *
 * @module material/deck-editor
 */

import { getLang, tUI, L } from './i18n.js';
import { saveCustomDeck, toBilingual } from './custom-decks.js';
import { INTERFACE_LABELS, FEATURE_LABELS, LEVEL_ORDER } from './content-registry.js';

function el(tag, className, attrs) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (attrs) {
    Object.keys(attrs).forEach((k) => {
      if (k === 'text') node.textContent = attrs[k];
      else if (k === 'html') node.innerHTML = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
  }
  return node;
}

/** Joins an array body / single body into one multi-line string for a language. */
function bodyToText(body, lang) {
  if (body == null) return '';
  if (Array.isArray(body)) return body.map((b) => L(b, lang)).join('\n');
  return L(body, lang);
}

/** Splits a textarea's lines (per language) into a body: array of bullets or single. */
function textToBody(ptText, enText) {
  const ptLines = (ptText || '').split('\n').map((s) => s.trim());
  const enLines = (enText || '').split('\n').map((s) => s.trim());
  const n = Math.max(ptLines.length, enLines.length);
  const lines = [];
  for (let i = 0; i < n; i += 1) {
    const pt = ptLines[i] || '';
    const en = enLines[i] || '';
    if (pt || en) lines.push({ pt: pt || en, en: en || pt });
  }
  if (!lines.length) return undefined;
  if (lines.length === 1) return lines[0];
  return lines;
}

/** Builds a labelled bilingual text field (two inputs: PT / EN). */
function bilingualField(labelKey, value, opts) {
  opts = opts || {};
  const wrap = el('div', 'mat-ed__field');
  wrap.append(el('label', 'mat-ed__label', { text: tUI(labelKey) }));
  const row = el('div', 'mat-ed__bilingual');
  const bil = toBilingual(value);
  const make = (lng) => {
    const cell = el('div', 'mat-ed__lng');
    cell.append(el('span', 'mat-ed__lng-tag', { text: lng.toUpperCase() }));
    const input = opts.multiline
      ? el('textarea', 'mat-ed__input mat-ed__textarea', { rows: String(opts.rows || 2) })
      : el('input', 'mat-ed__input', { type: 'text' });
    input.value = bil[lng] || '';
    if (opts.placeholder) input.setAttribute('placeholder', opts.placeholder);
    cell.append(input);
    return { cell, input };
  };
  const pt = make('pt');
  const en = make('en');
  row.append(pt.cell, en.cell);
  wrap.append(row);
  return { wrap, ptInput: pt.input, enInput: en.input, get: () => ({ pt: pt.input.value, en: en.input.value }) };
}

/* -------------------------------------------------------------- Slide image */

/** Max upload size for an inlined (data URL) slide image. */
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/**
 * Builds the optional per-slide image editor: a URL field (or upload that inlines
 * the file as a data URL), bilingual alt text, an optional caption and a live preview.
 *
 * Teacher decks only carry a raster `src` (rendered via `<img>`, where embedded SVG
 * scripts are inert). Raw `svg` markup is intentionally unsupported here — see
 * {@link module:material/custom-decks~normalizeImage} for the security rationale.
 * @param {object} [img] - Existing `slide.image`.
 * @returns {{wrap:HTMLElement, get:()=>object|undefined}}
 */
function buildImageEditor(img) {
  img = img && typeof img === 'object' ? img : {};
  const wrap = el('div', 'mat-ed__field mat-ed__image', { 'data-testid': 'editor-slide-image' });
  wrap.append(el('label', 'mat-ed__label', { text: tUI('material.editor.slide_image') }));

  const srcRow = el('div', 'mat-ed__image-src');
  const srcInput = el('input', 'mat-ed__input', { type: 'text', 'data-testid': 'input-slide-image-src', placeholder: 'https://… / /assets/…' });
  if (typeof img.src === 'string') srcInput.value = img.src;
  const fileInput = el('input', 'mat-ed__image-file', { type: 'file', accept: 'image/*', 'data-testid': 'input-slide-image-file' });
  const btnUpload = el('button', 'btn btn-outline btn-sm', { type: 'button', 'data-testid': 'button-slide-image-upload', text: tUI('material.editor.image_upload') });
  const btnClear = el('button', 'btn btn-outline btn-sm', { type: 'button', 'data-testid': 'button-slide-image-clear', text: tUI('material.editor.image_clear') });
  btnUpload.addEventListener('click', () => fileInput.click());
  srcRow.append(srcInput, btnUpload, btnClear, fileInput);
  wrap.append(srcRow);

  const errLine = el('p', 'mat-ed__image-err', { style: 'display:none' });
  wrap.append(errLine);

  const preview = el('img', 'mat-ed__image-preview', { alt: '', style: 'display:none' });
  wrap.append(preview);

  function refreshPreview() {
    const src = srcInput.value.trim();
    if (src) {
      preview.src = src;
      preview.style.display = '';
    } else {
      preview.removeAttribute('src');
      preview.style.display = 'none';
    }
  }

  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      errLine.textContent = tUI('material.editor.image_too_large');
      errLine.style.display = '';
      fileInput.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      srcInput.value = String(reader.result || '');
      errLine.style.display = 'none';
      refreshPreview();
    };
    reader.onerror = () => {
      errLine.textContent = tUI('material.editor.image_read_error');
      errLine.style.display = '';
      srcInput.value = '';
      fileInput.value = '';
      refreshPreview();
    };
    reader.readAsDataURL(file);
  });

  btnClear.addEventListener('click', () => {
    srcInput.value = '';
    fileInput.value = '';
    errLine.style.display = 'none';
    refreshPreview();
  });

  srcInput.addEventListener('input', refreshPreview);

  const altField = bilingualField('material.editor.image_alt', img.alt);
  wrap.append(altField.wrap);
  const capField = bilingualField('material.editor.image_caption', img.caption);
  wrap.append(capField.wrap);

  refreshPreview();

  return {
    wrap,
    get() {
      const src = srcInput.value.trim();
      if (!src) return undefined;
      const out = { src };
      const alt = altField.get();
      if (alt.pt || alt.en) out.alt = alt;
      const cap = capField.get();
      if (cap.pt || cap.en) out.caption = cap;
      return out;
    },
  };
}

/* ---------------------------------------------------------------- Slide row */

function buildSlideEditor(slide, lang, handlers) {
  const card = el('div', 'mat-ed__slide', { 'data-testid': 'editor-slide' });

  const head = el('div', 'mat-ed__slide-head');
  const titleField = bilingualField('material.editor.slide_title', slide.title, { placeholder: tUI('material.editor.slide_title') });
  head.append(el('span', 'mat-ed__slide-num'));

  const tools = el('div', 'mat-ed__slide-tools');
  const btnUp = el('button', 'btn btn-outline btn-sm', { type: 'button', 'data-testid': 'button-slide-up', text: '↑' });
  const btnDown = el('button', 'btn btn-outline btn-sm', { type: 'button', 'data-testid': 'button-slide-down', text: '↓' });
  const btnDel = el('button', 'btn btn-outline btn-sm', { type: 'button', 'data-testid': 'button-slide-delete', text: '✕' });
  btnUp.addEventListener('click', () => handlers.move(card, -1));
  btnDown.addEventListener('click', () => handlers.move(card, 1));
  btnDel.addEventListener('click', () => handlers.remove(card));
  tools.append(btnUp, btnDown, btnDel);
  head.append(tools);
  card.append(head);

  card.append(titleField.wrap);

  const bodyField = bilingualField('material.editor.slide_body', null, { multiline: true, rows: 4, placeholder: tUI('material.editor.body_hint') });
  bodyField.ptInput.value = bodyToText(slide.body, 'pt');
  bodyField.enInput.value = bodyToText(slide.body, 'en');
  card.append(el('p', 'mat-ed__hint', { text: tUI('material.editor.body_hint') }));
  card.append(bodyField.wrap);

  const notesField = bilingualField('material.editor.slide_notes', slide.notes, { multiline: true, rows: 2 });
  card.append(notesField.wrap);

  const methodField = bilingualField('material.editor.slide_method', slide.method, { multiline: true, rows: 2 });
  card.append(methodField.wrap);

  const image = buildImageEditor(slide.image);
  card.append(image.wrap);

  const secWrap = el('div', 'mat-ed__field mat-ed__field--inline');
  secWrap.append(el('label', 'mat-ed__label', { text: tUI('material.editor.slide_seconds') }));
  const secInput = el('input', 'mat-ed__input mat-ed__input--num', { type: 'number', min: '0', step: '5' });
  if (slide.seconds) secInput.value = String(slide.seconds);
  secWrap.append(secInput);
  card.append(secWrap);

  card._read = () => {
    const t = titleField.get();
    const out = { title: t, body: textToBody(bodyField.ptInput.value, bodyField.enInput.value) };
    const notes = notesField.get();
    if (notes.pt || notes.en) out.notes = notes;
    const method = methodField.get();
    if (method.pt || method.en) out.method = method;
    const img = image.get();
    if (img) out.image = img;
    const sec = Number(secInput.value);
    if (Number.isFinite(sec) && sec > 0) out.seconds = sec;
    if (slide.id) out.id = slide.id;
    return out;
  };

  return card;
}

/* ------------------------------------------------------------------ Editor */

/**
 * Opens the deck editor overlay.
 * @param {object} [deck] - Existing deck to edit; omit to create a new one.
 * @param {object} [options]
 * @param {(deck:object)=>void} [options.onSaved] - Called with the saved deck.
 */
export function openDeckEditor(deck, options) {
  options = options || {};
  const lang = getLang();
  const isEdit = !!(deck && deck.id);
  const src = deck || {};

  const overlay = el('div', 'mat-ed-overlay', { 'data-testid': 'deck-editor-overlay' });
  const sheet = el('div', 'mat-ed', { 'data-testid': 'deck-editor' });

  // ----- Bar -----
  const bar = el('div', 'mat-ed__bar');
  bar.append(el('div', 'mat-ed__bar-title', { text: tUI(isEdit ? 'material.editor.title_edit' : 'material.editor.title_new') }));
  const barActions = el('div', 'mat-ed__bar-actions');
  const btnExport = el('button', 'btn btn-outline btn-sm', { type: 'button', 'data-testid': 'button-editor-export', text: tUI('material.editor.export') });
  const btnSave = el('button', 'btn btn-sm', { type: 'button', 'data-testid': 'button-editor-save', text: tUI('material.editor.save') });
  const btnCancel = el('button', 'btn btn-outline btn-sm', { type: 'button', 'data-testid': 'button-editor-cancel', text: tUI('material.editor.cancel') });
  barActions.append(btnExport, btnSave, btnCancel);
  bar.append(barActions);

  // ----- Body (scroll) -----
  const doc = el('div', 'mat-ed__doc');

  const errBox = el('div', 'mat-ed__errors', { 'data-testid': 'editor-errors', style: 'display:none' });
  doc.append(errBox);

  const titleField = bilingualField('material.editor.deck_title', src.title);
  doc.append(titleField.wrap);
  const subtitleField = bilingualField('material.editor.deck_subtitle', src.subtitle);
  doc.append(subtitleField.wrap);

  // interface + level + minutes (inline row)
  const metaRow = el('div', 'mat-ed__row');

  const ifWrap = el('div', 'mat-ed__field');
  ifWrap.append(el('label', 'mat-ed__label', { text: tUI('material.editor.interface') }));
  const ifSelect = el('select', 'mat-ed__input', { 'data-testid': 'select-interface' });
  Object.keys(INTERFACE_LABELS).forEach((k) => {
    const opt = el('option', null, { value: k, text: L(INTERFACE_LABELS[k], lang) });
    if ((src.interface || 'relation') === k) opt.selected = true;
    ifSelect.append(opt);
  });
  ifWrap.append(ifSelect);
  metaRow.append(ifWrap);

  const lvWrap = el('div', 'mat-ed__field');
  lvWrap.append(el('label', 'mat-ed__label', { text: tUI('material.editor.level') }));
  const lvSelect = el('select', 'mat-ed__input', { 'data-testid': 'select-level' });
  LEVEL_ORDER.forEach((k) => {
    const opt = el('option', null, { value: k, text: tUI('material.level.' + k) });
    if ((src.level || 'iniciacao') === k) opt.selected = true;
    lvSelect.append(opt);
  });
  lvWrap.append(lvSelect);
  metaRow.append(lvWrap);

  const minWrap = el('div', 'mat-ed__field');
  minWrap.append(el('label', 'mat-ed__label', { text: tUI('material.editor.minutes') }));
  const minInput = el('input', 'mat-ed__input mat-ed__input--num', { type: 'number', min: '0', step: '1', 'data-testid': 'input-minutes' });
  if (src.estimatedMinutes) minInput.value = String(src.estimatedMinutes);
  minWrap.append(minInput);
  metaRow.append(minWrap);

  doc.append(metaRow);

  // features (checkboxes)
  const featWrap = el('div', 'mat-ed__field');
  featWrap.append(el('label', 'mat-ed__label', { text: tUI('material.editor.features') }));
  const featBox = el('div', 'mat-ed__checks');
  const featInputs = {};
  Object.keys(FEATURE_LABELS).forEach((k) => {
    const id = 'feat-' + k;
    const lab = el('label', 'mat-ed__check', { for: id });
    const cb = el('input', null, { type: 'checkbox', id, 'data-testid': 'check-feature-' + k });
    if (Array.isArray(src.features) && src.features.indexOf(k) >= 0) cb.checked = true;
    featInputs[k] = cb;
    lab.append(cb, el('span', null, { text: L(FEATURE_LABELS[k], lang) }));
    featBox.append(lab);
  });
  featWrap.append(featBox);
  doc.append(featWrap);

  // example (optional href)
  const exField = bilingualField('material.editor.example_label', src.example && src.example.label);
  doc.append(el('h3', 'mat-ed__section', { text: tUI('material.editor.example') }));
  doc.append(exField.wrap);
  const exHrefWrap = el('div', 'mat-ed__field');
  exHrefWrap.append(el('label', 'mat-ed__label', { text: tUI('material.editor.example_href') }));
  const exHrefInput = el('input', 'mat-ed__input', { type: 'text', placeholder: '/relation.html', 'data-testid': 'input-example-href' });
  if (src.example && src.example.href) exHrefInput.value = src.example.href;
  exHrefWrap.append(exHrefInput);
  doc.append(exHrefWrap);
  // Preserve a curated relation example carried over from a duplicated built-in deck.
  const carriedRelation = src.example && src.example.relation ? src.example.relation : null;

  // handout (optional bullets)
  doc.append(el('h3', 'mat-ed__section', { text: tUI('material.editor.handout') }));
  const handoutField = bilingualField('material.editor.handout_bullets', null, { multiline: true, rows: 3, placeholder: tUI('material.editor.body_hint') });
  if (src.handout) {
    handoutField.ptInput.value = Array.isArray(src.handout.pt) ? src.handout.pt.join('\n') : '';
    handoutField.enInput.value = Array.isArray(src.handout.en) ? src.handout.en.join('\n') : '';
  }
  doc.append(el('p', 'mat-ed__hint', { text: tUI('material.editor.body_hint') }));
  doc.append(handoutField.wrap);

  // slides
  doc.append(el('h3', 'mat-ed__section', { text: tUI('material.editor.slides') }));
  const slidesWrap = el('div', 'mat-ed__slides', { 'data-testid': 'editor-slides' });
  doc.append(slidesWrap);

  const slideHandlers = {
    remove(card) {
      card.remove();
      renumber();
    },
    move(card, dir) {
      if (dir < 0 && card.previousElementSibling) {
        slidesWrap.insertBefore(card, card.previousElementSibling);
      } else if (dir > 0 && card.nextElementSibling) {
        slidesWrap.insertBefore(card.nextElementSibling, card);
      }
      renumber();
    },
  };

  function addSlide(slide) {
    const card = buildSlideEditor(slide || {}, lang, slideHandlers);
    slidesWrap.append(card);
    renumber();
  }

  function renumber() {
    Array.from(slidesWrap.children).forEach((card, i) => {
      const num = card.querySelector('.mat-ed__slide-num');
      if (num) num.textContent = tUI('material.editor.slide') + ' ' + (i + 1);
    });
  }

  (Array.isArray(src.slides) && src.slides.length ? src.slides : [{}]).forEach(addSlide);

  const btnAddSlide = el('button', 'btn btn-outline btn-sm mat-ed__add', { type: 'button', 'data-testid': 'button-add-slide', text: tUI('material.editor.add_slide') });
  btnAddSlide.addEventListener('click', () => addSlide());
  doc.append(btnAddSlide);

  sheet.append(bar, doc);
  overlay.append(sheet);
  document.body.appendChild(overlay);
  document.body.classList.add('mat-ed-open');

  // ----- Read / validate -----
  function collect() {
    const draft = {
      interface: ifSelect.value,
      level: lvSelect.value,
      title: titleField.get(),
      subtitle: subtitleField.get(),
      features: Object.keys(featInputs).filter((k) => featInputs[k].checked),
      slides: Array.from(slidesWrap.children).map((c) => c._read()),
    };
    if (isEdit) draft.id = src.id;
    const min = Number(minInput.value);
    if (Number.isFinite(min) && min > 0) draft.estimatedMinutes = min;
    const exLabel = exField.get();
    const exHref = exHrefInput.value.trim();
    if (exHref) draft.example = { label: exLabel, href: exHref };
    else if (carriedRelation) draft.example = { label: exLabel, relation: carriedRelation };
    const hPt = handoutField.ptInput.value.split('\n').map((s) => s.trim()).filter(Boolean);
    const hEn = handoutField.enInput.value.split('\n').map((s) => s.trim()).filter(Boolean);
    if (hPt.length || hEn.length) draft.handout = { pt: hPt, en: hEn };
    return draft;
  }

  function showErrors(errors) {
    const map = {
      missing_title: tUI('material.editor.err_title'),
      no_slides: tUI('material.editor.err_slides'),
      not_an_object: tUI('material.editor.err_generic'),
    };
    errBox.innerHTML = '';
    errors.forEach((e) => errBox.append(el('div', null, { text: map[e] || e })));
    errBox.style.display = '';
    errBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // Snapshot of the pristine draft; used to detect unsaved changes on close.
  let baseline = JSON.stringify(collect());
  function isDirty() { return JSON.stringify(collect()) !== baseline; }
  function markClean() { baseline = JSON.stringify(collect()); }

  function onBeforeUnload(e) {
    if (!isDirty()) return undefined;
    e.preventDefault();
    e.returnValue = '';
    return '';
  }

  function close() {
    overlay.remove();
    document.body.classList.remove('mat-ed-open');
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('beforeunload', onBeforeUnload);
  }
  function requestClose() {
    if (isDirty() && !window.confirm(tUI('material.editor.confirm_discard'))) return;
    close();
  }
  function onKey(e) { if (e.key === 'Escape') requestClose(); }

  btnSave.addEventListener('click', () => {
    const res = saveCustomDeck(collect());
    if (!res.ok) { showErrors(res.errors); return; }
    markClean();
    close();
    if (typeof options.onSaved === 'function') options.onSaved(res.deck);
  });

  btnExport.addEventListener('click', () => {
    const draft = collect();
    markClean();
    const exported = Object.assign({}, draft);
    delete exported._custom;
    const blob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = el('a', null, {
      href: url,
      download: (L(draft.title, lang) || 'deck').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') + '.json',
    });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  btnCancel.addEventListener('click', requestClose);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) requestClose(); });
  document.addEventListener('keydown', onKey);
  window.addEventListener('beforeunload', onBeforeUnload);
}
