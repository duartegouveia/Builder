import { EditorView, basicSetup } from 'codemirror';
import { EditorState } from '@codemirror/state';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { oneDark } from '@codemirror/theme-one-dark';

const LANGUAGE_EXTENSIONS = {
  javascript: javascript,
  python: python,
  js: javascript,
  py: python
};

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

export function getCodeTemplates(language) {
  return CODE_TEMPLATES[language] || CODE_TEMPLATES.javascript;
}

export function getSupportedLanguages() {
  return ['javascript', 'python'];
}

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
