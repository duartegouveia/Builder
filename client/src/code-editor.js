/**
 * @file code-editor.js
 * @description CodeMirror-based code editor component for embedding syntax-highlighted,
 * editable code blocks within the application. Supports JavaScript and Python with
 * dark mode theming, read-only mode, and change callbacks.
 *
 * Patterns: Factory pattern via `createCodeEditor` returning an API object with
 * getValue/setValue/destroy/setLanguage methods. Template registry for code scaffolding.
 *
 * Issues found:
 * - `setLanguage` uses `EditorState.reconfigure` which is not a standard compartment
 *   effect — this will throw at runtime. Should use a `Compartment` from `@codemirror/state`
 *   to properly reconfigure language extensions dynamically.
 * - No validation on `container` parameter — passing null/undefined will throw without
 *   a meaningful error message.
 * - `darkMode`, `readOnly`, and `onChange` set at creation time cannot be toggled later
 *   through the returned API.
 * - Only two languages supported; the `LANGUAGE_EXTENSIONS` map is not extensible
 *   without modifying source code.
 */

import { EditorView, basicSetup } from 'codemirror';
import { EditorState } from '@codemirror/state';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { oneDark } from '@codemirror/theme-one-dark';

/**
 * Map of language identifiers to their CodeMirror extension factory functions.
 * Supports aliases: 'js' → javascript, 'py' → python.
 * @type {Object<string, function>}
 */
const LANGUAGE_EXTENSIONS = {
  javascript: javascript,
  python: python,
  js: javascript,
  py: python
};

/**
 * Predefined code templates organized by language and structure type.
 * Used by `getCodeTemplates` to provide boilerplate snippets.
 * @type {Object<string, Object<string, string>>}
 */
const CODE_TEMPLATES = {
  javascript: {
    function: 'function name(param1, param2) {\n  \n  return null;\n}',
    class: 'class Name {\n  constructor() {\n    \n  }\n}',
    arrow: 'const name = (param1, param2) => {\n  \n  return null;\n};'
  },
  python: {
    function: 'def name(param1, param2):\n    \n    return None',
    class: 'class Name:\n    def __init__(self):\n        pass',
    lambda: 'name = lambda param1, param2: None'
  }
};

/**
 * Creates a CodeMirror 6 editor instance inside the given container element.
 *
 * Assembles a list of extensions based on options: basic setup, language mode,
 * dark theme, read-only state, change listener, and custom height styling.
 * Returns an API object for interacting with the editor.
 *
 * @param {HTMLElement} container - DOM element to mount the editor into.
 * @param {Object} [options={}] - Configuration options.
 * @param {string} [options.language='javascript'] - Language mode key (see LANGUAGE_EXTENSIONS).
 * @param {string} [options.value=''] - Initial editor content.
 * @param {function|null} [options.onChange=null] - Callback invoked with the full document string on every change.
 * @param {boolean} [options.readOnly=false] - Whether the editor is read-only.
 * @param {boolean} [options.darkMode=false] - Whether to apply the One Dark theme.
 * @param {string} [options.height='200px'] - CSS height for the editor.
 * @returns {{ view: EditorView, getValue: function(): string, setValue: function(string): void, destroy: function(): void, setLanguage: function(string): void }}
 *   API object with methods to get/set content, destroy the editor, and switch language.
 *
 * @note `setLanguage` uses `EditorState.reconfigure` which is not a standard compartment
 *   effect and will likely fail at runtime. A proper implementation should use a
 *   `Compartment` instance for the language extension.
 */
export function createCodeEditor(container, options = {}) {
  const {
    language = 'javascript',
    value = '',
    onChange = null,
    readOnly = false,
    darkMode = false,
    height = '200px'
  } = options;

  const extensions = [basicSetup];

  const langExt = LANGUAGE_EXTENSIONS[language];
  if (langExt) extensions.push(langExt());

  if (darkMode) extensions.push(oneDark);

  if (readOnly) {
    extensions.push(EditorState.readOnly.of(true));
  }

  if (onChange) {
    extensions.push(EditorView.updateListener.of(update => {
      if (update.docChanged) {
        onChange(update.state.doc.toString());
      }
    }));
  }

  extensions.push(EditorView.theme({
    '&': { height: height, border: '1px solid #ddd', borderRadius: '4px' },
    '.cm-scroller': { overflow: 'auto' }
  }));

  const state = EditorState.create({
    doc: value,
    extensions
  });

  const view = new EditorView({
    state,
    parent: container
  });

  return {
    view,
    getValue: () => view.state.doc.toString(),
    setValue: (newValue) => {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: newValue }
      });
    },
    destroy: () => view.destroy(),
    setLanguage: (newLang) => {
      const ext = LANGUAGE_EXTENSIONS[newLang];
      if (ext) {
        view.dispatch({
          effects: EditorState.reconfigure.of([basicSetup, ext()])
        });
      }
    }
  };
}

/**
 * Returns the code template set for a given language.
 * Falls back to JavaScript templates if the language is not found.
 *
 * @param {string} language - Language key (e.g., 'javascript', 'python').
 * @returns {Object<string, string>} Map of template names to code strings.
 */
export function getCodeTemplates(language) {
  return CODE_TEMPLATES[language] || CODE_TEMPLATES.javascript;
}

/**
 * Returns the list of supported programming languages.
 *
 * @returns {string[]} Array of canonical language names (not aliases).
 */
export function getSupportedLanguages() {
  return ['javascript', 'python'];
}

/**
 * Extracts a short identifier (function/class/variable name) from the first line
 * of a code snippet. Used for displaying a compact signature in UI elements.
 *
 * Uses regex matching to find named declarations:
 * - JavaScript: `function name`, `const name =`, `class Name`
 * - Python: `def name`, `class Name`
 *
 * Falls back to the first 40 characters of the first line with ellipsis if longer.
 *
 * @param {string} code - The code string to extract a signature from.
 * @param {string} language - Language key to determine which regex patterns to apply.
 * @returns {string} The extracted name or truncated first line; empty string if code is falsy.
 */
export function formatCodeSignature(code, language) {
  if (!code) return '';
  const lines = code.split('\n');
  const firstLine = lines[0] || '';
  if (language === 'javascript') {
    const match = firstLine.match(/(?:function\s+(\w+)|const\s+(\w+)\s*=|class\s+(\w+))/);
    if (match) return match[1] || match[2] || match[3];
  }
  if (language === 'python') {
    const match = firstLine.match(/(?:def\s+(\w+)|class\s+(\w+))/);
    if (match) return match[1] || match[2];
  }
  return firstLine.substring(0, 40) + (firstLine.length > 40 ? '...' : '');
}
