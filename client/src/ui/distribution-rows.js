/**
 * Shared "distribution rows" editor used by both the demo-data "Generate data"
 * dialog (client/src/ui/advanced-search.js) and the column structure editor's
 * "Demo data distribution" section (client/src/views/structure.js).
 *
 * A numeric column's demo data can be driven by a *mix* of weighted statistical
 * distributions (blended via generateNumberFromDistributions). This module
 * renders the editable list of distribution rows — each with a type selector,
 * a blend weight, distribution-specific parameter inputs, an inline range
 * warning, and a remove button — plus an "add" button beneath them.
 *
 * It is intentionally dependency-free: the caller injects translation helpers
 * and the distribution metadata accessors so the module stays decoupled from
 * the demo core and the relation-builder DI graph.
 */

/**
 * Builds an editable list of weighted demo-distribution rows.
 *
 * @param {Object} opts
 * @param {string[]} [opts.distNames] - Available distribution names for the selector.
 * @param {Array<{type:string, weight?:number, params?:Object}>} [opts.presets]
 *   Saved distribution mix to pre-populate the rows with. When empty, a single
 *   blank row is shown.
 * @param {number|null} [opts.numberMin] - Column min (for the inline range warning).
 * @param {number|null} [opts.numberMax] - Column max (for the inline range warning).
 * @param {function(string):Array<Object>} opts.getDistributionParams
 *   Returns the parameter specs for a distribution name.
 * @param {function(string, Object, number, number):(Object|null)} [opts.getDistributionRangeWarning]
 *   Returns a range-clamp warning descriptor (or null) for the entered params.
 * @param {function(string):string} [opts.t] - Translation lookup.
 * @param {function(string, Object):string} [opts.tf] - Translation lookup with interpolation.
 * @param {function():void} [opts.onChange] - Fired whenever the rows change
 *   (type/weight/param edit, add, or remove). Used by callers that stage edits.
 * @returns {{
 *   element: HTMLElement,
 *   getDistributions: function():Array<{type:string, weight:number, params?:Object}>,
 *   setDisabled: function(boolean):void,
 *   addRow: function(Object=):Object
 * }}
 */
export function createDistributionRowsEditor(opts) {
  const o = opts || {};
  const distNames = Array.isArray(o.distNames) ? o.distNames : [];
  const presets = Array.isArray(o.presets) ? o.presets : [];
  // Column bounds are mutable so the caller's "Widen column range" quick-fix can
  // push them out (via setBounds) and have every row's advisory re-evaluate.
  let colMinVal = o.numberMin != null ? o.numberMin : null;
  let colMaxVal = o.numberMax != null ? o.numberMax : null;
  const getDistributionParams = o.getDistributionParams || function () { return []; };
  const getDistributionRangeWarning = o.getDistributionRangeWarning || function () { return null; };
  const t = o.t || function (x) { return x; };
  const tf = o.tf || function (x) { return x; };
  const onChange = typeof o.onChange === 'function' ? o.onChange : null;
  // Optional one-click widen handler. When provided, each row's range advisory
  // grows a "Widen column range" button that calls this with the row's current
  // distribution + params + bounds; the caller mutates the column bounds and
  // calls setBounds() to refresh the advisory.
  const onWidenRange = typeof o.onWidenRange === 'function' ? o.onWidenRange : null;

  // Disabled state is owned by this editor (e.g. the demo dialog's "skip column"
  // checkbox toggles it). When disabled, params/warnings hide and inputs lock.
  let disabled = false;

  const container = document.createElement('div');
  container.style.cssText = 'display:flex;flex-direction:column;gap:8px;padding:4px 0 8px 24px;';

  // Each entry: { updateRemoveVisible(bool), setDisabled(bool), getConfig(),
  //               updateValidity(bool), isEmptyType(), weightIsZero() }
  const distRows = [];

  // Mix-level advisory shown when every chosen distribution has a zero weight.
  // Such a mix is misleading: generation coerces each `weight || 1` back to 1,
  // so the "all zero" intent silently turns into an equal blend instead of
  // doing nothing.
  const mixWarnBox = document.createElement('div');
  mixWarnBox.style.cssText = 'display:none;font-size:11px;line-height:1.4;padding:2px 0 0 0;color:var(--color-warning,#e67e22);';

  function fireChange() {
    if (onChange) onChange();
    refreshValidation();
  }

  function updateRowChrome() {
    // Show remove buttons only when more than one row exists.
    for (const r of distRows) r.updateRemoveVisible(distRows.length > 1);
    refreshValidation();
  }

  // Re-evaluates per-row "no type selected" hints and the mix-level
  // "all weights are zero" warning, toggling their inline boxes. Returns the
  // validation snapshot so callers can gate a save on it.
  function refreshValidation() {
    const multiRow = distRows.length > 1;
    let typed = 0;
    let typedZero = 0;
    let emptyRows = 0;
    for (const r of distRows) {
      r.updateValidity(multiRow);
      if (r.isEmptyType()) {
        emptyRows++;
      } else {
        typed++;
        if (r.weightIsZero()) typedZero++;
      }
    }
    const allWeightsZero = typed > 0 && typedZero === typed;
    if (allWeightsZero && !disabled) {
      mixWarnBox.textContent = '⚠ ' + t('relation.demo.weights_all_zero');
      mixWarnBox.style.display = 'block';
    } else {
      mixWarnBox.style.display = 'none';
      mixWarnBox.textContent = '';
    }
    return { valid: !allWeightsZero, allWeightsZero, emptyRows };
  }

  function buildDistRow(preset) {
    const rowDiv = document.createElement('div');
    rowDiv.style.cssText = 'display:flex;flex-direction:column;gap:4px;border-left:2px solid var(--border-subtle,#eee);padding-left:8px;';

    const topLine = document.createElement('div');
    topLine.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;';

    const sel = document.createElement('select');
    sel.style.cssText = 'font-size:12px;padding:3px 4px;border:1px solid var(--border-subtle,#ccc);border-radius:4px;';
    sel.title = t('relation.demo.distribution_label');
    const optDefault = document.createElement('option');
    optDefault.value = '';
    optDefault.textContent = t('relation.demo.distribution_default');
    sel.appendChild(optDefault);
    for (const d of distNames) {
      const opt = document.createElement('option');
      opt.value = d;
      const label = t('relation.demo.distribution_' + d);
      opt.textContent = (label && label !== 'relation.demo.distribution_' + d) ? label : d;
      sel.appendChild(opt);
    }
    topLine.appendChild(sel);

    // Pre-select the saved distribution type when reopening with a default mix.
    // Unknown types (e.g. a distribution that was later removed) leave the
    // selector on its default empty option.
    if (preset && preset.type) {
      sel.value = preset.type;
      if (sel.value !== preset.type) sel.value = '';
    }

    const weightWrap = document.createElement('label');
    weightWrap.style.cssText = 'display:flex;align-items:center;gap:3px;font-size:11px;color:var(--text-muted,#888);';
    const weightSpan = document.createElement('span');
    weightSpan.textContent = t('relation.demo.weight_label');
    weightWrap.appendChild(weightSpan);
    const weightInp = document.createElement('input');
    weightInp.type = 'number';
    weightInp.min = '0';
    weightInp.step = 'any';
    weightInp.value = (preset && preset.weight != null && isFinite(preset.weight) && preset.weight >= 0) ? String(preset.weight) : '1';
    weightInp.style.cssText = 'width:64px;font-size:12px;padding:3px 4px;border:1px solid var(--border-subtle,#ccc);border-radius:4px;box-sizing:border-box;';
    weightWrap.appendChild(weightInp);
    topLine.appendChild(weightWrap);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.textContent = '✕';
    removeBtn.title = t('relation.demo.remove_distribution');
    removeBtn.style.cssText = 'font-size:12px;line-height:1;padding:2px 6px;border:1px solid var(--border-subtle,#ccc);border-radius:4px;background:var(--surface-base,#fff);cursor:pointer;color:var(--text-muted,#999);';
    topLine.appendChild(removeBtn);

    const paramsBox = document.createElement('div');
    paramsBox.style.cssText = 'display:none;flex-wrap:wrap;gap:10px;padding:2px 0 0 0;';
    // Inline advisory warning shown when this row's params fall outside the column's min/max.
    const warnBox = document.createElement('div');
    warnBox.style.cssText = 'display:none;font-size:11px;line-height:1.4;padding:4px 0 0 0;color:var(--color-warning,#e67e22);';
    // Inline hint shown when this row has no distribution type chosen (and is not
    // the sole default row), since such rows are silently dropped otherwise.
    const hintBox = document.createElement('div');
    hintBox.style.cssText = 'display:none;font-size:11px;line-height:1.4;padding:2px 0 0 0;color:var(--text-muted,#888);';
    let paramInputs = {};

    function currentParams() {
      const params = {};
      for (const key in paramInputs) {
        const v = parseFloat(paramInputs[key].input.value);
        if (!isNaN(v) && isFinite(v)) params[key] = v;
      }
      return params;
    }

    function updateRangeWarning() {
      warnBox.innerHTML = '';
      const dist = sel.value;
      if (!dist || disabled) {
        warnBox.style.display = 'none';
        return;
      }
      const params = currentParams();
      const w = getDistributionRangeWarning(dist, params, colMinVal, colMaxVal);
      if (!w) {
        warnBox.style.display = 'none';
        return;
      }
      // Bounded-support distributions (uniform/triangular) clamp an exact share
      // and quote a precise percentage; unbounded ones (normal/lognormal/…) can
      // only estimate it, so they use the "meaningful share" wording instead.
      const sfx = w.estimate ? 'est' : 'pct';
      let msg;
      if (w.belowMin && w.aboveMax) {
        msg = tf(`relation.demo.range_warning_${sfx}_both`, { pct: w.percent, min: w.colMin, max: w.colMax });
      } else if (w.aboveMax) {
        msg = tf(`relation.demo.range_warning_${sfx}_above`, { pct: w.percent, max: w.colMax });
      } else {
        msg = tf(`relation.demo.range_warning_${sfx}_below`, { pct: w.percent, min: w.colMin });
      }
      const msgSpan = document.createElement('span');
      msgSpan.textContent = '⚠ ' + msg;
      warnBox.appendChild(msgSpan);

      // Optional one-click quick-fix: widen the column bounds so nothing clamps.
      if (onWidenRange) {
        const widenBtn = document.createElement('button');
        widenBtn.type = 'button';
        widenBtn.className = 'distribution-widen-range';
        widenBtn.textContent = t('relation.demo.widen_range');
        widenBtn.style.cssText = 'margin-left:8px;font-size:11px;line-height:1;padding:2px 6px;border:1px solid var(--color-warning,#e67e22);border-radius:4px;background:var(--surface-base,#fff);cursor:pointer;color:var(--color-warning,#e67e22);';
        widenBtn.addEventListener('click', () => {
          if (disabled) return;
          onWidenRange({ dist, params: currentParams(), colMin: colMinVal, colMax: colMaxVal, warning: w });
        });
        warnBox.appendChild(widenBtn);
      }
      warnBox.style.display = 'block';
    }

    function renderParams() {
      paramsBox.innerHTML = '';
      paramInputs = {};
      const dist = sel.value;
      if (!dist || disabled) {
        paramsBox.style.display = 'none';
        updateRangeWarning();
        return;
      }
      const specs = getDistributionParams(dist);
      if (!specs || specs.length === 0) {
        paramsBox.style.display = 'none';
        updateRangeWarning();
        return;
      }
      paramsBox.style.display = 'flex';
      // When this row matches the saved default mix, seed its param inputs from
      // the persisted values instead of the distribution's generic defaults so
      // reopening shows the remembered mix.
      const presetParams = (preset && preset.type === dist && preset.params) ? preset.params : null;
      for (const spec of specs) {
        const field = document.createElement('label');
        field.style.cssText = 'display:flex;flex-direction:column;gap:2px;font-size:11px;color:var(--text-muted,#888);';
        const lblSpan = document.createElement('span');
        const lblKey = 'relation.demo.param_' + spec.key;
        const lblText = t(lblKey);
        lblSpan.textContent = (lblText && lblText !== lblKey) ? lblText : spec.key;
        field.appendChild(lblSpan);

        const presetVal = presetParams ? presetParams[spec.key] : undefined;
        const inp = document.createElement('input');
        if (spec.array) {
          inp.type = 'text';
          const arrVal = Array.isArray(presetVal) ? presetVal : (Array.isArray(spec.default) ? spec.default : []);
          inp.value = arrVal.join(', ');
          inp.style.cssText = 'width:130px;font-size:12px;padding:3px 4px;border:1px solid var(--border-subtle,#ccc);border-radius:4px;box-sizing:border-box;';
        } else {
          inp.type = 'number';
          inp.value = String((presetVal != null && isFinite(presetVal)) ? presetVal : spec.default);
          inp.step = spec.integer ? '1' : 'any';
          if (spec.min != null) inp.min = String(spec.min);
          if (spec.max != null) inp.max = String(spec.max);
          inp.style.cssText = 'width:84px;font-size:12px;padding:3px 4px;border:1px solid var(--border-subtle,#ccc);border-radius:4px;box-sizing:border-box;';
        }
        inp.addEventListener('input', () => { updateRangeWarning(); fireChange(); });
        field.appendChild(inp);
        paramInputs[spec.key] = { input: inp, spec };
        paramsBox.appendChild(field);
      }
      updateRangeWarning();
    }

    sel.addEventListener('change', () => { renderParams(); fireChange(); });
    weightInp.addEventListener('input', fireChange);

    rowDiv.appendChild(topLine);
    rowDiv.appendChild(paramsBox);
    rowDiv.appendChild(warnBox);
    rowDiv.appendChild(hintBox);

    const entry = {
      updateRemoveVisible(visible) {
        removeBtn.style.display = visible ? '' : 'none';
      },
      isEmptyType() {
        return !sel.value;
      },
      // True only when a finite weight of exactly 0 was entered. Blank/invalid
      // weights are treated as 1 (matching getConfig), so they don't count.
      weightIsZero() {
        const w = parseFloat(weightInp.value);
        return !isNaN(w) && isFinite(w) && w === 0;
      },
      updateValidity(multiRow) {
        if (!sel.value && multiRow && !disabled) {
          hintBox.textContent = 'ⓘ ' + t('relation.demo.row_no_type');
          hintBox.style.display = 'block';
        } else {
          hintBox.style.display = 'none';
          hintBox.textContent = '';
        }
      },
      setDisabled(d) {
        sel.disabled = d;
        weightInp.disabled = d;
        removeBtn.disabled = d;
        renderParams();
      },
      refreshWarning() {
        updateRangeWarning();
      },
      getConfig() {
        if (!sel.value) return null;
        const out = { type: sel.value };
        let w = parseFloat(weightInp.value);
        if (isNaN(w) || !isFinite(w) || w < 0) w = 1;
        out.weight = w;
        const params = {};
        let hasParams = false;
        for (const key in paramInputs) {
          const { input, spec } = paramInputs[key];
          if (spec.array) {
            const arr = String(input.value).split(',')
              .map(s => parseFloat(s.trim()))
              .filter(n => !isNaN(n) && isFinite(n));
            params[key] = arr.length > 0 ? arr : (Array.isArray(spec.default) ? spec.default.slice() : []);
          } else {
            let v = parseFloat(input.value);
            if (isNaN(v) || !isFinite(v)) v = spec.default;
            if (spec.min != null && v < spec.min) v = spec.min;
            if (spec.max != null && v > spec.max) v = spec.max;
            if (spec.integer) v = Math.round(v);
            params[key] = v;
          }
          hasParams = true;
        }
        if (hasParams) out.params = params;
        return out;
      }
    };

    removeBtn.addEventListener('click', () => {
      if (disabled) return;
      const idx = distRows.indexOf(entry);
      if (idx !== -1 && distRows.length > 1) {
        distRows.splice(idx, 1);
        rowDiv.remove();
        updateRowChrome();
        fireChange();
      }
    });

    renderParams();
    distRows.push(entry);
    // Keep rows grouped above the add button (and the mix-level warning that
    // follows it) once those exist; during initial construction they don't yet.
    if (typeof addBtn !== 'undefined' && addBtn && addBtn.parentNode === container) {
      container.insertBefore(rowDiv, addBtn);
    } else {
      container.appendChild(rowDiv);
    }
    return entry;
  }

  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.textContent = t('relation.demo.add_distribution');
  addBtn.style.cssText = 'align-self:flex-start;font-size:12px;padding:3px 8px;border:1px dashed var(--border-subtle,#ccc);border-radius:4px;background:var(--surface-base,#fff);cursor:pointer;color:var(--color-1,#4a90d9);';
  addBtn.addEventListener('click', () => {
    if (disabled) return;
    buildDistRow();
    updateRowChrome();
    fireChange();
  });

  // Pre-populate rows from the saved default mix; fall back to a single empty row.
  const validPresets = presets.filter(d => d && d.type);
  if (validPresets.length > 0) {
    for (const p of validPresets) buildDistRow(p);
  } else {
    buildDistRow();
  }
  container.appendChild(addBtn);
  container.appendChild(mixWarnBox);
  updateRowChrome();

  function setDisabled(d) {
    disabled = !!d;
    addBtn.disabled = disabled;
    for (const r of distRows) r.setDisabled(disabled);
    refreshValidation();
  }

  function getDistributions() {
    const out = [];
    for (const r of distRows) {
      const c = r.getConfig();
      if (c) out.push(c);
    }
    return out;
  }

  // Updates the column bounds used by every row's inline range advisory and
  // re-evaluates them. Called by the caller's "Widen column range" quick-fix
  // (and its undo) so the advisory hides after widening and re-shows on revert.
  function setBounds(min, max) {
    colMinVal = (min != null && isFinite(min)) ? min : null;
    colMaxVal = (max != null && isFinite(max)) ? max : null;
    for (const r of distRows) {
      if (typeof r.refreshWarning === 'function') r.refreshWarning();
    }
  }

  return {
    element: container,
    getDistributions,
    setDisabled,
    setBounds,
    addRow: buildDistRow,
    // Re-runs inline validation (updating the hint/warning boxes) and returns
    // { valid, allWeightsZero, emptyRows }. `valid` is false only for an
    // all-zero-weight mix, which callers can use to block saving as a default.
    getValidation: refreshValidation
  };
}
