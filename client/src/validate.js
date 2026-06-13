/**
 * @file client/src/validate.js — In-app model validation page.
 *
 * Lets a domain expert paste or upload the JSON of a model and validate it via
 * POST /api/validate. Renders the válido/inválido result with errors (🔴),
 * warnings (🟡) and info (🔵) grouped per relation, including each issue's
 * "caminho". No validation logic lives here — it all runs server-side.
 */

const $ = (sel) => document.querySelector(sel);

const elInput = $('#json-input');
const elFile = $('#file-input');
const elResults = $('#results');
const elInputError = $('#input-error');
const btnValidate = $('#btn-validate');
const btnExample = $('#btn-example');
const btnClear = $('#btn-clear');

const ICONS = { erros: '🔴', avisos: '🟡', informacoes: '🔵' };

/** Holds the most recent validation result so it can be copied/downloaded. */
let lastResult = null;

/** Shows an input-level error message above the results. */
function showInputError(msg) {
  elInputError.textContent = msg;
  elInputError.hidden = false;
}

/** Clears the input-level error message. */
function clearInputError() {
  elInputError.textContent = '';
  elInputError.hidden = true;
}

/** Escapes a value for safe insertion as text content. */
function esc(value) {
  const div = document.createElement('div');
  div.textContent = value == null ? '' : String(value);
  return div.innerHTML;
}

/** Builds the <li> markup for a list of issues of one severity. */
function renderIssues(issues, severity) {
  return issues
    .map((issue) => `
      <li class="validate-issue">
        <span class="validate-issue-icon" aria-hidden="true">${ICONS[severity]}</span>
        <span class="validate-issue-body">
          <span class="validate-issue-msg">${esc(issue.mensagem)}</span>
          ${issue.caminho ? `<span class="validate-issue-path">${esc(issue.caminho)}</span>` : ''}
        </span>
      </li>`)
    .join('');
}

/** Renders one relation's report card. */
function renderRelation(rel) {
  const erros = rel.erros || [];
  const avisos = rel.avisos || [];
  const info = rel.informacoes || [];
  const total = erros.length + avisos.length + info.length;

  const body = total === 0
    ? '<div class="validate-relation-ok">Sem problemas encontrados. ✅</div>'
    : `<ul class="validate-issue-list">
        ${renderIssues(erros, 'erros')}
        ${renderIssues(avisos, 'avisos')}
        ${renderIssues(info, 'informacoes')}
      </ul>`;

  const statusClass = rel.valido ? 'is-valid' : 'is-invalid';
  const statusText = rel.valido ? 'Válida' : 'Inválida';

  return `
    <div class="validate-relation" data-testid="card-relation">
      <div class="validate-relation-header">
        <span class="validate-relation-name"><code>${esc(rel.nome)}</code></span>
        <span class="validate-relation-status ${statusClass}">${statusText}</span>
      </div>
      ${body}
    </div>`;
}

/** Builds a plain-text summary of a validation result. */
function buildReportText(result) {
  const lines = [];
  const statusText = result.valido ? 'Modelo válido' : 'Modelo inválido';
  const resumo = result.resumo || { relacoes: 0, erros: 0, avisos: 0, informacoes: 0 };

  lines.push('Validador de Modelo — Relatório');
  lines.push(`Estado: ${statusText}`);
  lines.push(`Relations: ${resumo.relacoes} | Erros: ${resumo.erros} | Avisos: ${resumo.avisos} | Info: ${resumo.informacoes}`);

  const sevLabel = { erros: 'ERRO', avisos: 'AVISO', informacoes: 'INFO' };
  (result.relacoes || []).forEach((rel) => {
    lines.push('');
    lines.push(`[${rel.nome}] — ${rel.valido ? 'Válida' : 'Inválida'}`);
    const groups = [
      ['erros', rel.erros || []],
      ['avisos', rel.avisos || []],
      ['informacoes', rel.informacoes || []],
    ];
    let any = false;
    groups.forEach(([sev, issues]) => {
      issues.forEach((issue) => {
        any = true;
        const path = issue.caminho ? ` (${issue.caminho})` : '';
        lines.push(`  ${sevLabel[sev]}: ${issue.mensagem}${path}`);
      });
    });
    if (!any) lines.push('  Sem problemas encontrados.');
  });

  return lines.join('\n');
}

/** Builds a pretty-printed JSON summary of a validation result. */
function buildReportJson(result) {
  return JSON.stringify(result, null, 2);
}

/** Triggers a client-side download of text content. */
function downloadReport(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Copies text to the clipboard, with a fallback for older browsers. */
async function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try {
    document.execCommand('copy');
  } finally {
    ta.remove();
  }
}

/** Builds the report action toolbar markup. */
function renderReportActions() {
  return `
    <div class="validate-report-actions" data-testid="report-actions">
      <button type="button" class="btn btn-outline btn-sm gap-2" data-report-action="copy-text" data-testid="button-copy-text">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        Copiar texto
      </button>
      <button type="button" class="btn btn-outline btn-sm gap-2" data-report-action="copy-json" data-testid="button-copy-json">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        Copiar JSON
      </button>
      <button type="button" class="btn btn-outline btn-sm gap-2" data-report-action="download-txt" data-testid="button-download-txt">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
        Descarregar .txt
      </button>
      <button type="button" class="btn btn-outline btn-sm gap-2" data-report-action="download-json" data-testid="button-download-json">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
        Descarregar .json
      </button>
      <button type="button" class="btn btn-outline btn-sm gap-2" data-report-action="print" data-testid="button-print">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
        Imprimir / Guardar PDF
      </button>
      <span class="validate-report-feedback" data-testid="text-report-feedback" role="status" aria-live="polite" hidden></span>
    </div>`;
}

/** Renders the full result returned by /api/validate. */
function renderResult(result) {
  if (result.mensagem && (!result.relacoes || result.relacoes.length === 0)) {
    lastResult = null;
    elResults.innerHTML = `<div class="card"><div class="validate-empty" data-testid="text-empty">${esc(result.mensagem)}</div></div>`;
    return;
  }

  const resumo = result.resumo || { relacoes: 0, erros: 0, avisos: 0, informacoes: 0 };
  const statusClass = result.valido ? 'is-valid' : 'is-invalid';
  const statusIcon = result.valido ? '✅' : '❌';
  const statusText = result.valido ? 'Modelo válido' : 'Modelo inválido';

  const summary = `
    <div class="validate-summary" data-testid="summary-result">
      <span class="validate-status ${statusClass}" data-testid="text-overall-status">
        <span aria-hidden="true">${statusIcon}</span> ${statusText}
      </span>
      <div class="validate-counts">
        <span class="validate-chip">${resumo.relacoes} relation(s)</span>
        <span class="validate-chip chip-error" data-testid="chip-erros">🔴 ${resumo.erros} erro(s)</span>
        <span class="validate-chip chip-warning" data-testid="chip-avisos">🟡 ${resumo.avisos} aviso(s)</span>
        <span class="validate-chip chip-info" data-testid="chip-informacoes">🔵 ${resumo.informacoes} info</span>
      </div>
    </div>`;

  const cards = (result.relacoes || []).map(renderRelation).join('');
  lastResult = result;
  const printHeader = `
    <div class="validate-print-header" data-testid="print-header" aria-hidden="true">
      <span class="validate-print-title">Validador de Modelo — Relatório</span>
      <span class="validate-print-date">${esc(new Date().toLocaleString('pt-PT'))}</span>
    </div>`;
  elResults.innerHTML = printHeader + summary + renderReportActions() + cards;
}

/** Brief feedback shown next to the report action buttons. */
function showReportFeedback(msg) {
  const el = elResults.querySelector('.validate-report-feedback');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showReportFeedback._t);
  showReportFeedback._t = setTimeout(() => {
    el.hidden = true;
    el.textContent = '';
  }, 2500);
}

/** Handles clicks on the report copy/download buttons (event delegation). */
async function handleReportAction(e) {
  const btn = e.target.closest('[data-report-action]');
  if (!btn || !lastResult) return;
  const action = btn.getAttribute('data-report-action');
  try {
    if (action === 'copy-text') {
      await copyToClipboard(buildReportText(lastResult));
      showReportFeedback('Texto copiado ✅');
    } else if (action === 'copy-json') {
      await copyToClipboard(buildReportJson(lastResult));
      showReportFeedback('JSON copiado ✅');
    } else if (action === 'download-txt') {
      downloadReport(buildReportText(lastResult), 'relatorio-validacao.txt', 'text/plain;charset=utf-8');
      showReportFeedback('Ficheiro .txt descarregado ✅');
    } else if (action === 'download-json') {
      downloadReport(buildReportJson(lastResult), 'relatorio-validacao.json', 'application/json;charset=utf-8');
      showReportFeedback('Ficheiro .json descarregado ✅');
    } else if (action === 'print') {
      window.print();
    }
  } catch (err) {
    showReportFeedback('Não foi possível copiar.');
  }
}

/** Renders a server-side failure (HTTP 500 etc.). */
function renderServerError(result) {
  const detalhe = result && result.detalhe ? `<div class="validate-issue-path">${esc(result.detalhe)}</div>` : '';
  const erro = (result && result.erro) || 'Falha ao validar o modelo.';
  lastResult = null;
  elResults.innerHTML = `<div class="card"><div class="validate-empty">❌ ${esc(erro)}${detalhe}</div></div>`;
}

/** Validates the current textarea content. */
async function validate() {
  clearInputError();
  const text = elInput.value.trim();
  if (!text) {
    showInputError('Cole ou carregue um JSON antes de validar.');
    return;
  }

  let payload;
  try {
    payload = JSON.parse(text);
  } catch (err) {
    showInputError('JSON inválido: ' + (err && err.message ? err.message : String(err)));
    elResults.innerHTML = '';
    return;
  }

  let lang = null;
  try {
    lang = window.localStorage.getItem('relation_lang');
  } catch (_) {
    lang = null;
  }
  if (lang && payload && typeof payload === 'object' && !Array.isArray(payload) && payload.language === undefined) {
    payload.language = lang;
  }

  btnValidate.disabled = true;
  const original = btnValidate.innerHTML;
  btnValidate.textContent = 'A validar…';

  try {
    const res = await fetch('/api/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await res.json();
    if (!res.ok || result.erro) {
      renderServerError(result);
    } else {
      renderResult(result);
    }
  } catch (err) {
    renderServerError({ erro: 'Não foi possível contactar o servidor.', detalhe: err && err.message ? err.message : String(err) });
  } finally {
    btnValidate.disabled = false;
    btnValidate.innerHTML = original;
  }
}

/** Loads the bundled example model into the textarea. */
async function loadExample() {
  clearInputError();
  btnExample.disabled = true;
  let lang = null;
  try {
    lang = window.localStorage.getItem('relation_lang');
  } catch (_) {
    lang = null;
  }
  try {
    const url = lang ? `/api/validate/exemplo?lang=${encodeURIComponent(lang)}` : '/api/validate/exemplo';
    const res = await fetch(url);
    if (!res.ok) {
      let serverMsg = '';
      try {
        const body = await res.json();
        serverMsg = body && body.erro ? body.erro : '';
      } catch (_) {
        serverMsg = '';
      }
      showInputError(serverMsg || 'Não foi possível carregar o exemplo.');
      return;
    }
    const raw = await res.text();
    try {
      elInput.value = JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      elInput.value = raw;
    }
  } catch (err) {
    showInputError('Não foi possível carregar o exemplo: ' + (err && err.message ? err.message : String(err)));
  } finally {
    btnExample.disabled = false;
  }
}

/** Reads an uploaded file into the textarea. */
function handleFile(file) {
  if (!file) return;
  clearInputError();
  const reader = new FileReader();
  reader.onload = () => {
    const raw = String(reader.result || '');
    try {
      elInput.value = JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      elInput.value = raw;
    }
  };
  reader.onerror = () => showInputError('Não foi possível ler o ficheiro.');
  reader.readAsText(file);
}

btnValidate.addEventListener('click', validate);
btnExample.addEventListener('click', loadExample);
btnClear.addEventListener('click', () => {
  elInput.value = '';
  elResults.innerHTML = '';
  lastResult = null;
  clearInputError();
  elInput.focus();
});
elResults.addEventListener('click', handleReportAction);
elFile.addEventListener('change', (e) => {
  handleFile(e.target.files && e.target.files[0]);
  e.target.value = '';
});
