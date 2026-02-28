import { EXPRESSION_OPERATOR_REGISTRY, NUMERIC_EXPRESSION_KINDS, PROPOSITION_KINDS, SET_KINDS } from '../core/constants.js';

function superscript(val) {
  const map = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻', '+': '⁺', 'n': 'ⁿ' };
  return String(val).split('').map(c => map[c] || c).join('');
}

function subscript(val) {
  const map = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '-': '₋', '+': '₊' };
  return String(val).split('').map(c => map[c] || c).join('');
}

function renderExpressionValue(expr, lang) {
  if (!expr || typeof expr !== 'object') return String(expr || '');
  const kind = expr.kind;
  const op = EXPRESSION_OPERATOR_REGISTRY[kind];
  if (!op) return JSON.stringify(expr);
  if (op.symbol) return op.symbol;
  if (op.leaf) {
    if (kind === 'variable') return expr.name || 'x';
    if (kind === 'constant') return String(expr.value != null ? expr.value : '');
    if (kind === 'monomial') {
      const coef = expr.coefficient != null ? expr.coefficient : 1;
      const v = expr.variable || 'x';
      const exp = expr.exponent != null ? expr.exponent : 1;
      if (coef === 0) return '0';
      let s = '';
      if (coef !== 1 || exp === 0) s += coef;
      if (exp !== 0) { s += v; if (exp !== 1) s += superscript(exp); }
      return s;
    }
    if (kind === 'polynomial') {
      const terms = (expr.terms || []).slice().sort((a, b) => (b.exponent || 0) - (a.exponent || 0));
      return terms.map((t, i) => {
        let m = renderExpressionValue({ kind: 'monomial', ...t }, lang);
        if (i > 0 && !m.startsWith('−') && !m.startsWith('-')) m = '+ ' + m;
        return m;
      }).join(' ');
    }
    if (kind === 'matrix') return '[Matrix]';
    return JSON.stringify(expr);
  }
  lang = lang || window.currentLang || 'en';
  const prefix = op.prefix_i18n ? (op.prefix_i18n[lang] || op.prefix_i18n.en || op.prefix || '') : (op.prefix || '');
  const suffix = op.suffix || '';
  const infix = op.infix || '';
  const terms = expr.terms || [];
  if (terms.length === 0) return prefix + suffix;
  const rendered = terms.map(t => renderExpressionValue(t, lang));
  if (op.arity[1] === 1 && terms.length === 1) return prefix + rendered[0] + suffix;
  if (kind === 'exponentiation' && terms.length === 2) return rendered[0] + superscript(rendered[1]);
  if (kind === 'derivative' && terms.length === 2) return 'd/d' + rendered[1] + ' ' + rendered[0];
  if (kind === 'partial_derivative' && terms.length === 2) return '∂/∂' + rendered[1] + ' ' + rendered[0];
  if (kind === 'integral') {
    if (terms.length === 2) return '∫ ' + rendered[0] + ' d' + rendered[1];
    if (terms.length === 4) return '∫' + subscript(rendered[2]) + superscript(rendered[3]) + ' ' + rendered[0] + ' d' + rendered[1];
  }
  if (kind === 'summation' || kind === 'product_op') {
    const sym = kind === 'summation' ? '∑' : '∏';
    return sym + subscript(rendered[0] + '=' + rendered[1]) + superscript(rendered[2]) + ' ' + rendered[3];
  }
  if (kind === 'limit') return 'lim' + subscript(rendered[0] + '→' + rendered[1]) + ' ' + rendered[2];
  if (kind === 'logarithm') return prefix + subscript(rendered[0]) + '(' + rendered[1] + ')';
  if (kind === 'universal_quantifier' || kind === 'existential_quantifier' || kind === 'unique_existence') {
    const qSym = kind === 'universal_quantifier' ? '∀' : (kind === 'unique_existence' ? '∃!' : '∃');
    if (terms.length >= 4) return qSym + rendered[0] + ' ' + rendered[1] + ' ' + rendered[2] + ', ' + rendered[3];
    if (terms.length >= 2) return qSym + rendered[0] + ', ' + rendered[terms.length - 1];
    return qSym + rendered.join(', ');
  }
  if (kind === 'interval') {
    const cfg = expr.interval || {};
    const lb = cfg.left_bound || 'closed';
    const rb = cfg.right_bound || 'closed';
    const continental = ['pt', 'es', 'fr', 'it'].includes(lang);
    const left = lb === 'closed' ? '[' : (continental ? ']' : '(');
    const right = rb === 'closed' ? ']' : (continental ? '[' : ')');
    return left + rendered[0] + ', ' + rendered[1] + right;
  }
  if (kind === 'function_application') return rendered[0] + '(' + rendered.slice(1).join(', ') + ')';
  if (kind === 'function_definition') return rendered[0] + ' → ' + rendered[1] + ', x ↦ ' + rendered[2];
  if (kind === 'vector') return '(' + rendered.join(', ') + ')';
  if (infix) return rendered.join(' ' + infix + ' ');
  return prefix + rendered.join(', ') + suffix;
}

function isExpressionKind(kind) {
  return NUMERIC_EXPRESSION_KINDS.has(kind) || PROPOSITION_KINDS.has(kind) || SET_KINDS.has(kind);
}

export { renderExpressionValue, superscript, subscript, isExpressionKind };
