/**
 * DOM tests for the per-slide image editor in
 * client/src/material/deck-editor.js (Material deck authoring).
 *
 * The pure normalisation path is already covered in material-custom-decks.test.js;
 * these lock in the interactive editor form itself: the image section renders with
 * the URL / upload / clear controls plus alt + caption fields, an oversized upload
 * is rejected with the localized message (and the src stays empty), typing a
 * URL + alt + caption yields the expected `slide.image` object from the card's
 * read function, and the clear button removes the image again.
 *
 * A single jsdom window is installed as the ambient `window`/`document`; each test
 * opens a fresh editor and the DOM is reset between cases so state never leaks.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import { registerGlobalsTeardown } from './helpers/test-isolation.js';
registerGlobalsTeardown();

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost/' });
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
global.localStorage = dom.window.localStorage;

/**
 * Minimal FileReader stub: the editor only uses readAsDataURL + onload + result.
 * readAsDataURL synchronously yields a fixed data URL and invokes onload, which
 * mirrors a successful read of a small in-limit image.
 */
const DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';
class FakeFileReader {
  readAsDataURL() {
    this.result = DATA_URL;
    if (typeof this.onload === 'function') this.onload();
  }
}
global.FileReader = FakeFileReader;

const { openDeckEditor } = await import('../client/src/material/deck-editor.js');
const { tUI } = await import('../client/src/material/i18n.js');

/** Wipes the editor overlay (and any listeners' DOM) between tests. */
function resetDom() {
  dom.window.document.body.innerHTML = '';
  dom.window.document.body.className = '';
}

/** Opens an editor for `deck`, returning the first slide card + its image section. */
function openWithSlide(deck) {
  resetDom();
  openDeckEditor(deck);
  const card = dom.window.document.querySelector('[data-testid="editor-slide"]');
  const image = card.querySelector('[data-testid="editor-slide-image"]');
  return { card, image };
}

/** Dispatches a bubbling DOM event of `type` on `el`. */
function fire(el, type) {
  el.dispatchEvent(new dom.window.Event(type, { bubbles: true }));
}

/** The two text inputs (PT, EN) of a bilingual field wrapper. */
function bilingualInputs(fieldWrap) {
  return fieldWrap.querySelectorAll('.mat-ed__input');
}

/* ----------------------------------------------------------- section render */

test('image editor renders src, upload, clear, alt and caption controls', () => {
  const { image } = openWithSlide({ title: 'D', slides: [{ title: 'S' }] });

  assert.ok(image, 'image section is present');
  assert.ok(image.querySelector('[data-testid="input-slide-image-src"]'), 'URL input');
  assert.ok(image.querySelector('[data-testid="input-slide-image-file"]'), 'file upload input');
  assert.ok(image.querySelector('[data-testid="button-slide-image-upload"]'), 'upload button');
  assert.ok(image.querySelector('[data-testid="button-slide-image-clear"]'), 'clear button');

  // Two bilingual fields follow the controls: alt then caption (PT + EN each).
  const fields = image.querySelectorAll('.mat-ed__field');
  assert.equal(fields.length, 2, 'alt + caption fields');
  assert.equal(bilingualInputs(fields[0]).length, 2, 'alt has PT + EN inputs');
  assert.equal(bilingualInputs(fields[1]).length, 2, 'caption has PT + EN inputs');

  resetDom();
});

/* -------------------------------------------------------- oversized upload */

test('oversized upload is rejected with the localized message; src stays empty', () => {
  const { image } = openWithSlide({ title: 'D', slides: [{ title: 'S' }] });
  const srcInput = image.querySelector('[data-testid="input-slide-image-src"]');
  const fileInput = image.querySelector('[data-testid="input-slide-image-file"]');
  const errLine = image.querySelector('.mat-ed__image-err');

  // 3 MB > the 2 MB cap. The handler only reads file.size, so a stub suffices.
  const bigFile = { size: 3 * 1024 * 1024, name: 'big.png' };
  Object.defineProperty(fileInput, 'files', { value: [bigFile], configurable: true });
  fire(fileInput, 'change');

  assert.equal(errLine.textContent, tUI('material.editor.image_too_large'));
  assert.notEqual(errLine.style.display, 'none', 'error line is visible');
  assert.equal(srcInput.value, '', 'src input was not populated');

  resetDom();
});

/* ------------------------------------------------------ failed read */

test('a failed read shows the localized error message; src stays empty', () => {
  const { image } = openWithSlide({ title: 'D', slides: [{ title: 'S' }] });
  const srcInput = image.querySelector('[data-testid="input-slide-image-src"]');
  const fileInput = image.querySelector('[data-testid="input-slide-image-file"]');
  const errLine = image.querySelector('.mat-ed__image-err');

  // Swap in a FileReader whose readAsDataURL fails by invoking onerror.
  class FailingFileReader {
    readAsDataURL() {
      if (typeof this.onerror === 'function') this.onerror(new dom.window.Event('error'));
    }
  }
  global.FileReader = FailingFileReader;

  try {
    // 1 MB < the 2 MB cap, so the size check passes and the read is attempted.
    const smallFile = { size: 1024 * 1024, name: 'small.png' };
    Object.defineProperty(fileInput, 'files', { value: [smallFile], configurable: true });
    fire(fileInput, 'change');

    assert.equal(errLine.textContent, tUI('material.editor.image_read_error'));
    assert.notEqual(errLine.style.display, 'none', 'error line is visible');
    assert.equal(srcInput.value, '', 'src input stays empty after a failed read');
  } finally {
    global.FileReader = FakeFileReader;
  }

  resetDom();
});

/* ---------------------------------------------------- valid upload (read) */

test('an in-limit upload is read as a data URL into src, preview and slide.image', () => {
  const { card, image } = openWithSlide({ title: 'D', slides: [{ title: 'S' }] });
  const srcInput = image.querySelector('[data-testid="input-slide-image-src"]');
  const fileInput = image.querySelector('[data-testid="input-slide-image-file"]');
  const errLine = image.querySelector('.mat-ed__image-err');
  const preview = image.querySelector('.mat-ed__image-preview');

  assert.equal(srcInput.value, '', 'precondition: src empty');
  assert.equal(preview.style.display, 'none', 'precondition: preview hidden');

  // 1 MB < the 2 MB cap; the stubbed FileReader yields DATA_URL on read.
  const smallFile = { size: 1024 * 1024, name: 'small.png' };
  Object.defineProperty(fileInput, 'files', { value: [smallFile], configurable: true });
  fire(fileInput, 'change');

  assert.equal(srcInput.value, DATA_URL, 'src input populated with the data URL');
  assert.equal(errLine.style.display, 'none', 'no error shown');
  assert.equal(preview.getAttribute('src'), DATA_URL, 'preview points at the data URL');
  assert.notEqual(preview.style.display, 'none', 'preview is visible');

  const read = card._read();
  assert.equal(read.image.src, DATA_URL, 'slide.image carries the embedded data URL');

  resetDom();
});

/* --------------------------------------------------- url + alt + caption */

test('typing a URL + alt + caption yields the expected slide.image object', () => {
  const { card, image } = openWithSlide({ title: 'D', slides: [{ title: 'S' }] });
  const srcInput = image.querySelector('[data-testid="input-slide-image-src"]');
  const fields = image.querySelectorAll('.mat-ed__field');
  const [altPt, altEn] = bilingualInputs(fields[0]);
  const [capPt, capEn] = bilingualInputs(fields[1]);

  srcInput.value = '  https://x/y.png  ';
  fire(srcInput, 'input');
  altPt.value = 'um gráfico';
  altEn.value = 'a chart';
  capPt.value = 'Fonte: X';
  capEn.value = 'Source: X';

  const read = card._read();
  assert.deepEqual(read.image, {
    src: 'https://x/y.png',
    alt: { pt: 'um gráfico', en: 'a chart' },
    caption: { pt: 'Fonte: X', en: 'Source: X' },
  });

  resetDom();
});

test('an existing slide image preloads into the editor and round-trips', () => {
  const { card, image } = openWithSlide({
    title: 'D',
    slides: [{ title: 'S', image: { src: 'pic.png', alt: { pt: 'a', en: 'b' } } }],
  });
  const srcInput = image.querySelector('[data-testid="input-slide-image-src"]');
  assert.equal(srcInput.value, 'pic.png', 'src preloaded');

  const read = card._read();
  assert.equal(read.image.src, 'pic.png');
  assert.deepEqual(read.image.alt, { pt: 'a', en: 'b' });

  resetDom();
});

/* -------------------------------------------------------------- clear */

test('clear button removes the image (read returns no image)', () => {
  const { card, image } = openWithSlide({
    title: 'D',
    slides: [{ title: 'S', image: { src: 'pic.png', alt: { pt: 'a', en: 'b' } } }],
  });
  const srcInput = image.querySelector('[data-testid="input-slide-image-src"]');
  const btnClear = image.querySelector('[data-testid="button-slide-image-clear"]');

  assert.equal(srcInput.value, 'pic.png', 'precondition: image present');
  fire(btnClear, 'click');

  assert.equal(srcInput.value, '', 'src cleared');
  const read = card._read();
  assert.equal('image' in read, false, 'read() omits the image');

  resetDom();
});
