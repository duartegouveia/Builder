import { matchQuickSearch } from '../core/quick-search.js';

// Never registered as an instance: no project, provider, storage or sync hooks.
export function createPractice() {
  const items = ['Sol Azul', 'Sol Verde', 'Sol Rosa', 'Lua', 'Mar', 'Rio'].map((name, i) => [
    i + 1,
    name,
  ]);
  return {
    relation: { pot: 'relation', columns: { id: 'id', name: 'string' }, items },
    columnTypes: ['id', 'string'],
    rel_options: { show_id: true },
    selected: new Set(),
    sortCriteria: [],
    draft: '',
  };
}

const t = (k) => window.t?.(k) ?? k;
const button = (attrs, label) => `<button type="button" ${attrs}><span>${label}</span></button>`;
const cancel = () => button('class="practice-cancel"', t('relation.common.cancel'));
const nameLabel = () => t('relation.structure.header_name');

// Each step can also be entered directly after restoring server progress.
export function mountPractice(root, model, id, lesson, cancelAttempt) {
  const n = -Number(id);
  const rows = model.relation.items;
  const initial = new Map(rows);
  const selected = model.selected;
  const q = (s) => root.querySelector(s);
  const on = (selector, fn, type = 'click') => q(selector)?.addEventListener(type, fn);
  const added = () =>
    rows.length > initial.size && rows.some(([key]) => key != null && !initial.has(key));
  const states = { target: null, check: () => false };
  const table = () => {
    const list = q('tbody');
    if (!list) return;
    list.replaceChildren();
    const indices = matchQuickSearch(
      model,
      rows.map((_, i) => i),
      model.query || '',
      [0, 1],
    );
    model.filteredIndices = indices;
    indices.sort((a, b) => {
      for (const c of model.sortCriteria) {
        const diff = String(rows[a][c.column]).localeCompare(String(rows[b][c.column]));
        if (diff) return c.direction === 'asc' ? diff : -diff;
      }
      return 0;
    });
    for (const i of indices) {
      const [key, name] = rows[i];
      const tr = list.insertRow();
      if (['2', '18', '51'].includes(lesson)) {
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.className = 'row-select-checkbox';
        box.checked = selected.has(key);
        box.setAttribute('aria-label', name);
        box.onchange = () => (box.checked ? selected.add(key) : selected.delete(key));
        tr.insertCell().append(box);
      }
      tr.insertCell().textContent = key;
      tr.insertCell().textContent = name;
    }
    q('output').textContent = `${indices.length} / ${rows.length}`;
  };
  const selectable = ['2', '18', '51'].includes(lesson);
  const grid = `<output></output><table><thead><tr>${selectable ? '<th></th>' : ''}<th>ID</th><th>${nameLabel()}</th></tr></thead><tbody></tbody></table>`;
  const show = (html) => {
    root.innerHTML = html;
    table();
    if (lesson === '18' || lesson === '51')
      root.querySelectorAll('.row-select-checkbox').forEach((b) => (b.disabled = ![38, 89].includes(n)));
    on('.practice-cancel', cancelAttempt);
  };
  const check = (fn) => {
    states.check = fn;
  };
  if (n === 100) {
    show(
      button('class="practice-goal" aria-expanded="false"', `▸ ${t('relation.lessons.goal')}`) +
        '<div hidden></div>',
    );
    on('.practice-goal', (e) => {
      q('div').hidden = false;
      q('div').textContent = t('relation.lessons.selected') + ' → ' + t('relation.view.cards');
      e.currentTarget.setAttribute('aria-expanded', 'true');
    });
    check(() => !q('div').hidden);
  } else if (n === 1 || n === 38 || n === 88 || n === 89) {
    selected.clear();
    if (n === 89) rows.forEach(([k]) => selected.add(k));
    show(
      (n === 88
        ? `<label><input class="select-all-checkbox" type="checkbox"> ${t('relation.filter.select_all')}</label>`
        : '') + grid,
    );
    on(
      '.select-all-checkbox',
      (e) => {
        selected.clear();
        if (e.target.checked) rows.forEach(([k]) => selected.add(k));
        table();
      },
      'change',
    );
    check(() =>
      n === 88
        ? selected.size === rows.length
        : n === 89
          ? selected.size === rows.length - 1
          : selected.size > 0,
    );
  } else if (n === 2 || lesson === '20') {
    if (n === 2 && !selected.size) selected.add(rows[0][0]);
    const start = n === 50 ? 'cards' : 'table';
    const view = (key) => {
      q('.practice-view').dataset.active = key;
      q('.practice-view').innerHTML = key === 'table' ? grid : '';
      if (key === 'cards')
        for (const [k, name] of rows) {
          if (n === 2 && !selected.has(k)) continue;
          const card = document.createElement('article');
          card.textContent = `${k} · ${name}`;
          q('.practice-view').append(card);
        }
      table();
    };
    show(
      `<div class="view-tabs">${button('class="view-tab" data-view="table"', t('relation.view.table'))}${button('class="view-tab" data-view="cards"', t('relation.view.cards'))}</div><div class="practice-view"></div>`,
    );
    view(start);
    root.querySelectorAll('[data-view]').forEach(
      (b) =>
        (b.onclick = () => {
          view(b.dataset.view);
          b.setAttribute('aria-pressed', 'true');
        }),
    );
    check(() => (n === 48 ? !!q('[aria-pressed=true]') : q('.practice-view').dataset.active !== start));
  } else if (lesson === '13') {
    model.query = n === 26 ? 'sol' : '';
    show(
      `<input type="search" class="quick-search-input" aria-label="${t('relation.common.search')}" placeholder="${t('relation.common.search')}" value="${model.query}">` +
        button('class="quick-search-clear"', t('relation.common.clear_search')) +
        grid,
    );
    const input = q('input');
    const before = model.filteredIndices.length;
    on(
      'input',
      () => {
        model.query = input.value.trim().toLowerCase();
        table();
      },
      'input',
    );
    on('button', () => {
      model.query = input.value = '';
      table();
    });
    check(() =>
      n === 24
        ? document.activeElement === input
        : n === 25
          ? before > 3 && !!model.query && model.filteredIndices.length === 3
          : !model.query && model.filteredIndices.length === rows.length && before < rows.length,
    );
  } else if (lesson === '16' || lesson === '17') {
    const edit = lesson === '17';
    const old = edit ? rows[0][1] : '';
    const form = () => {
      show(
        `<label>${nameLabel()} <input class="practice-field" required></label>` +
          button('class="save-record"', t('relation.common.save')) +
          cancel() +
          grid,
      );
      const input = q('input');
      input.value = model.draft || (n === 34 ? 'Luna' : n === 37 ? 'Nova' : old);
      on(
        'input',
        () => {
          model.draft = input.value.trim();
        },
        'input',
      );
      const save = () => {
        const value = input.value.trim();
        if (!value || value === old || model.saved) return;
        if (edit) rows[0][1] = value;
        else rows.push([Math.max(...initial.keys()) + 1, value]);
        model.saved = true;
        show(grid);
      };
      if (n === 34 || n === 37) {
        on('.save-record', save);
        on(
          'input',
          (e) => {
            if (e.key === 'Enter') save();
          },
          'keydown',
        );
      } else q('.save-record').disabled = true;
    };
    if (n === 32 || n === 35) {
      show(edit ? grid : button('class="btn-new-quick"', '＋ ' + t('relation.rowops.new')) + grid);
      if (edit) {
        const tr = q('tbody tr');
        tr.className = 'practice-edit';
        tr.insertCell().innerHTML = button('', t('relation.rowops.edit'));
        on('tbody button', form);
        on('tbody tr', form, 'dblclick');
      } else on('button', form);
      check(() => !!q('.practice-field'));
    } else {
      form();
      check(() =>
        n === 33 || n === 36
          ? !!model.draft && model.draft !== old
          : model.saved && (edit ? rows[0][1] !== old : added()),
      );
    }
  } else if (lesson === '18' || lesson === '51') {
    if (!selected.size) selected.add(rows[0][0]);
    const keys = [...selected];
    const remove = () => {
      for (const key of keys) {
        const i = rows.findIndex((r) => r[0] === key);
        if (i >= 0) rows.splice(i, 1);
      }
      show(grid);
    };
    const confirm = () => {
      show(
        `<p>${t('relation.rowops.delete')} · ID ${keys.join(', ')}?</p>` +
          button(
            'class="practice-confirm" data-action="delete-selected"',
            t('relation.common.confirm'),
          ) +
          cancel() +
          grid,
      );
      on('.practice-confirm', remove);
    };
    if (n === 129) confirm();
    else {
      const action = lesson === '51' ? 'delete-selected' : 'delete-row';
      show(
        button('class="btn-row-ops"', t('relation.rowops.actions')) +
          `<div hidden>${button(`class="column-menu-item" data-action="${action}"`, t('relation.rowops.delete'))}</div>` +
          grid,
      );
      on('.btn-row-ops', () => (q('div').hidden = false));
      on('[data-action]', confirm);
      if (n === 91) q('div').hidden = false;
      if (n === 39) states.target = q('.btn-row-ops');
    }

    check(() =>
      n === 90
        ? q('div')?.hidden === false
        : n === 39
          ? !!q('.practice-confirm')
          : keys.every((k) => initial.has(k) && !rows.some((r) => r[0] === k)),
    );
  } else if (lesson === '55' || lesson === '54') {
    const file = lesson === '55';
    const sample = 'name\nLuna\nNova';
    // Reconstruct the same sample and mapping when resuming after a reload.
    if (file && n >= 107) model.csv ??= sample;
    if (file && n === 108) model.destination ??= 1;
    const open = () => {
      const first = file ? 106 : 102;
      const choose = file
        ? `<label>${t('relation.lessons.sample')} <select class="import-file-input"><option></option><option>treino.csv</option></select></label>`
        : button('class="practice-template"', 'Luna · Nova');
      show(
        (n <= first ? choose : '') +
          (n === 107
            ? `<label>name → <select class="import-mapping-dest"><option></option><option>${nameLabel()}</option></select></label>`
            : '') +
          '<pre></pre>' +
          button(
            file ? 'class="btn-import-execute"' : 'class="practice-apply"',
            t(file ? 'relation.import.confirm_btn' : 'relation.template.apply'),
          ) +
          cancel() +
          grid,
      );
      q('pre').textContent = file ? model.csv || '' : sample;
      on(
        '.import-file-input',
        (e) => {
          model.csv = e.target.value ? sample : '';
          q('pre').textContent = model.csv;
        },
        'change',
      );
      on(
        '.import-mapping-dest',
        (e) => {
          model.destination = e.target.selectedIndex;
        },
        'change',
      );
      on('.practice-template', (e) => e.currentTarget.setAttribute('aria-pressed', 'true'));
      const apply = q('.btn-import-execute,.practice-apply');
      apply.disabled = n !== 108 && n !== 103;
      apply.onclick = () => {
        let key = Math.max(...initial.keys());
        const names = file ? model.csv.split('\n').slice(1) : ['Luna', 'Nova'];
        for (const name of names) {
          const row = [++key];
          row[file ? model.destination : 1] = name;
          rows.push(row);
        }
        show(grid);
      };
    };
    if ([99, 104, 105].includes(n)) {
      show(
        button(
          `class="column-menu-item" data-action="${file ? 'import' : 'template-apply'}"`,
          t(file ? 'relation.rowops.import_file' : 'relation.template.apply'),
        ) + grid,
      );
      on('button', open);
      check(() => !!q('pre'));
    } else {
      open();
      check(() =>
        n === 102
          ? !!q('[aria-pressed=true]')
          : n === 106
            ? !!model.csv
            : n === 107
              ? model.destination === 1
              : added(),
      );
    }
  } else if (lesson === '22') {
    if (n === 56) {
      show(
        '<div class="practice-nav"><input aria-label="1" value="Sol"><input aria-label="2" value="Lua">' +
          button('', 'Tab →') +
          '</div>',
      );
      const [a, b] = root.querySelectorAll('input');
      states.target = a;
      on('button', () => b.focus());
      on(
        '.practice-nav',
        (e) => {
          if (
            ['Tab', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowLeft'].includes(e.key) &&
            !e.shiftKey &&
            e.target === a
          ) {
            e.preventDefault();
            (e.target === a ? b : a).focus();
          }
        },
        'keydown',
      );
      check(() => document.activeElement === b);
    } else {
      show(
        button('class="keyboard-help-badge"', 'ℹ ' + t('relation.shortcuts.help_badge')) +
          `<div class="practice-help" tabindex="0">Escape · Tab · ← → ${button('', 'Escape')}</div>`,
      );
      const help = q('.practice-help');
      help.hidden = n === 54;
      on('.keyboard-help-badge', () => (help.hidden = false));
      on('.keyboard-help-badge', () => (help.hidden = false), 'mouseover');
      on('.practice-help button', () => (help.hidden = true));
      on(
        '.practice-help',
        (e) => {
          if (e.key === 'Escape') help.hidden = true;
        },
        'keydown',
      );
      check(() => help.hidden === (n === 55));
    }
  } else if (lesson === '14' || lesson === '31') {
    const column = model.sortCriteria[0]?.column ?? 0;
    model.startColumn = column;
    const asc = { column, direction: 'asc' };
    model.sortCriteria =
      n === 29
        ? [{ ...asc, direction: 'desc' }]
        : n === 59
          ? [asc, { ...asc, column: 1 - column }]
          : [28, 58].includes(n)
            ? [asc]
            : [];
    show(
      (n === 59 ? button('class="practice-clear"', t('relation.sort.clear_all')) : '') +
        (n === 58 ? '<label><input type="checkbox"> Shift</label>' : '') +
        grid,
    );
    const headers = root.querySelectorAll('th');
    const refresh = () => {
      headers.forEach((h, column) => {
        const dir = model.sortCriteria.find((c) => c.column === column)?.direction;
        h.innerHTML = button(
          `class="relation-th-sortable" data-col="${column}"`,
          (column ? nameLabel() : 'ID') + (dir === 'asc' ? ' ↑' : dir ? ' ↓' : ''),
        );
        h.querySelector('button').onclick = (e) => {
          const multi = e.shiftKey || q('input')?.checked;
          model.sortCriteria = multi ? model.sortCriteria.filter((c) => c.column !== column) : [];
          if (dir !== 'desc') model.sortCriteria.push({ column, direction: dir ? 'desc' : 'asc' });
          refresh();
        };
      });
      table();
    };
    refresh();
    on('.practice-clear', () => {
      model.sortCriteria = [];
      refresh();
    });
    states.target = n === 58 ? headers[1 - column].firstChild : headers[column].firstChild;
    if (n === 59) states.target = q('.practice-clear');
  } else if (lesson === '3') {
    show(
      button('class="always-visible-trigger"', t('relation.rowops.actions')) +
        `<section class="always-visible-menu open">${button('class="column-menu-item"', t('relation.lessons.goal'))}</section><p hidden>${t('relation.lessons.practice')}</p>` +
        grid,
    );
    const menu = q('section');
    menu.hidden = n === 3;
    on('.always-visible-trigger', () => (menu.hidden = !menu.hidden));
    on('.column-menu-item', () => (q('p').hidden = false));
    root.onclick = (e) => {
      if (!e.target.closest('section,button')) menu.hidden = true;
    };
    if (n === 5) states.target = q('table');
    check(() => (n === 4 ? !q('p').hidden : menu.hidden === (n === 5)));
  }
  return states;
}
