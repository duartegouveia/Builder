import test from 'node:test';
import assert from 'node:assert/strict';
import { CDM_ENTITY_REGISTRY } from '../client/src/cdm/cdm-entities.js';
import { applyCdmI18n } from '../client/src/ui/cdm-menu.js';

const LOWER_PT_INTERIOR = new Set([
  'a', 'à', 'ao', 'aos', 'as', 'às', 'com', 'da', 'das', 'de', 'do', 'dos',
  'e', 'em', 'na', 'nas', 'no', 'nos', 'o', 'os', 'ou', 'para', 'pela',
  'pelas', 'pelo', 'pelos', 'por', 'sem', 'sob', 'sobre', 'um', 'uma',
  'uns', 'umas', 'até', 'após', 'entre', 'via', 'vs', 'perante', 'contra',
  'desde', 'durante', 'mediante', 'nem', 'num', 'numa', 'nuns', 'numas',
  'que', 'se',
]);

const UPPERCASE_ACRONYMS = new Set([
  'ID', 'SLA', 'KPI', 'URL', 'SIC', 'WBS', 'CDS', 'PSA', 'CFDA', 'PWP',
  'FIAS', 'GUID', 'DUNS', 'UTC', 'ISO', 'XML', 'FTP', 'MIME', 'UPS', 'BI',
  'ESS', 'V2', 'V3',
]);

// Words that are unambiguously English (not valid Portuguese words) and must not
// leak into Portuguese CDM entity titles or attribute display names.
const FORBIDDEN_ENGLISH_RE = /\b(Vendor|Customer|Employee|Worker|Address|Description|Account|Payment|Shipping|Revenue|Enabled|Language|First\s+Name|Last\s+Name|Start\s+Date|End\s+Date|Party\s+Number|Separate\s+Division|Known\s+As|Data\s+Area)\b/;

function validateTitleCasePt(label, context) {
  const issues = [];
  if (typeof label !== 'string' || !label.trim()) {
    issues.push(`${context}: empty or non-string PT label`);
    return issues;
  }
  if (label.includes('_')) {
    issues.push(`${context}: contains underscore in "${label}"`);
  }
  if (FORBIDDEN_ENGLISH_RE.test(label)) {
    issues.push(`${context}: contains untranslated English in "${label}"`);
  }

  const tokens = label.trim().split(/\s+/);
  for (let i = 0; i < tokens.length; i++) {
    const prev = i > 0 ? tokens[i - 1] : '';
    const isStart = i === 0 || prev === '-' || prev === '–' || prev === ':' || prev.endsWith(':');
    const raw = tokens[i];
    const m = raw.match(/^([(\["'«]*)(.*?)([)\]"'»,;:!?]*)$/);
    if (!m || !m[2]) continue;
    const [, pre, core] = m;
    const parts = core.split(/[/-]/).filter(Boolean);
    for (let p = 0; p < parts.length; p++) {
      const part = parts[p];
      if (/^\d/.test(part)) continue;
      const partStart = (isStart && p === 0) || (p === 0 && (pre.includes('(') || pre.includes('['))) || p > 0;
      const low = part.toLowerCase();
      const up = part.toUpperCase();

      if (UPPERCASE_ACRONYMS.has(up)) {
        if (part !== up) {
          issues.push(`${context}: acronym "${part}" must be uppercase "${up}" in "${label}"`);
        }
        continue;
      }

      if (!partStart && LOWER_PT_INTERIOR.has(low)) {
        if (part !== low) {
          issues.push(`${context}: interior preposition/article "${part}" must be lowercase in "${label}"`);
        }
      } else {
        if (part[0] !== part[0].toUpperCase()) {
          issues.push(`${context}: relevant word "${part}" must start uppercase in "${label}"`);
        }
      }
    }
  }
  return issues;
}

test('CDM menu PT i18n audit: 100% coverage, Title Case, no underscores, technical IDs intact', async () => {
  const entityKeys = Object.keys(CDM_ENTITY_REGISTRY);
  assert.equal(entityKeys.length, 376, 'Expected exactly 376 CDM entities');

  let totalColumns = 0;
  let idColumnsChecked = 0;
  let assocColumnsChecked = 0;
  const problems = [];

  for (const entityKey of entityKeys) {
    const rawEntity = CDM_ENTITY_REGISTRY[entityKey];
    const enriched = await applyCdmI18n(rawEntity, entityKey);

    // Technical identifiers must remain unchanged
    assert.equal(enriched.name, rawEntity.name, `${entityKey}: internal entity name must not change`);
    assert.deepEqual(
      Object.keys(enriched.columns),
      Object.keys(rawEntity.columns),
      `${entityKey}: internal column keys must not change`,
    );

    // Entity title & description in PT
    const titlePt = enriched.title && enriched.title.pt;
    const descPt = enriched._i18n_desc && enriched._i18n_desc.pt;
    problems.push(...validateTitleCasePt(titlePt, `${entityKey}.title.pt`));
    if (typeof descPt !== 'string' || !descPt.trim()) {
      problems.push(`${entityKey}._i18n_desc.pt: missing Portuguese entity description`);
    }

    // Every attribute (including id and associations)
    for (const [colName, rawColDef] of Object.entries(rawEntity.columns)) {
      totalColumns++;
      if (colName === 'id') idColumnsChecked++;
      if (typeof rawColDef === 'object' && rawColDef.attribute_kind && rawColDef.attribute_kind.includes('association')) {
        assocColumnsChecked++;
      }

      const colDef = enriched.columns[colName];
      if (!colDef || typeof colDef !== 'object') {
        problems.push(`${entityKey}.${colName}: column was not enriched into an object`);
        continue;
      }

      const displayPt = colDef.name && colDef.name.pt;
      const attrDescPt = colDef.description && colDef.description.pt;
      problems.push(...validateTitleCasePt(displayPt, `${entityKey}.${colName}.name.pt`));
      if (typeof attrDescPt !== 'string' || !attrDescPt.trim()) {
        problems.push(`${entityKey}.${colName}.description.pt: missing Portuguese attribute description`);
      }
    }
  }

  assert.equal(totalColumns, 6952, 'Expected exactly 6952 CDM columns across all 376 entities');
  assert.equal(idColumnsChecked, 376, 'Expected 376 id columns checked');
  assert.ok(assocColumnsChecked >= 350, `Expected >= 350 association columns checked, got ${assocColumnsChecked}`);

  assert.equal(
    problems.length,
    0,
    `Found ${problems.length} CDM PT i18n issue(s) (showing first 30):\n  ${problems.slice(0, 30).join('\n  ')}`,
  );
});

test('applyCdmI18n provides Portuguese fallback for unmapped id and association columns', async () => {
  const synthetic = {
    pot: 'relation',
    name: 'account',
    columns: {
      id: 'id',
      unmapped_assoc_col: {
        attribute_kind: ['association'],
        association: {
          cardinality_min: 0,
          cardinality_max: 1,
          counterparts: [{ counterpart_entity: 'contact', counterpart_association_att: 'x' }],
        },
      },
    },
  };
  const enriched = await applyCdmI18n(synthetic, 'account');
  assert.equal(enriched.columns.id.name.pt, 'ID');
  assert.ok(enriched.columns.id.description.pt.length > 0);
  assert.equal(enriched.columns.unmapped_assoc_col.name.pt, 'Contato');
  assert.ok(enriched.columns.unmapped_assoc_col.description.pt.includes('Contato'));
  assert.ok(!enriched.columns.unmapped_assoc_col.name.pt.includes('_'));
});
