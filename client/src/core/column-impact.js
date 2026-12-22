import { getDerivedConfig } from './derived.js';
import { inspectDerivedDependencies } from './spreadsheet-engine.js';
import { getAtt } from './column-introspection.js';

export function calculatedInfo(st, index) {
  const config = getDerivedConfig(getAtt(st, index));
  if (!config) return null;
  const refs = inspectDerivedDependencies(st, index, config);
  const formula = config.mode === 'spreadsheet' ? config.formula :
    config.mode === 'function' ? config.fn : config.expression;
  return { ...refs, formula, type: config.type, relations: config.dependencies.relations };
}

/** Include indirect consumers and distinguish opaque formulas from known references. */
export function columnImpact(st, sources, t) {
  const affected = new Set(sources);
  const unknown = [];
  const graph = st.columnNames.map((name, i) => {
    const info = calculatedInfo(st, i);
    if (info?.uncertain || info?.unresolved.length) unknown.push(name);
    const inputs = new Set(info?.names);
    const lookup = getAtt(st, i)?.lookup?.path;
    if (lookup) inputs.add(lookup.split('.')[0]);
    return { name, inputs };
  });
  for (const [key, indices] of Object.entries(st.columnDependencies || {})) {
    for (const index of indices) graph[index]?.inputs.add(key);
  }
  for (const key of affected) {
    for (const { name, inputs } of graph) if (inputs.has(key)) affected.add(name);
  }
  const dependents = [...affected].filter(name => !sources.includes(name));
  return '\n' + t('relation.structure.impact') + ' ' + (dependents.join(', ') || '—') +
    (unknown.length ? '\n' + t('relation.structure.uncertain') + ' ' + unknown.join(', ') : '');
}
