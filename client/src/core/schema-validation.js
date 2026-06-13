/**
 * @module core/schema-validation
 * @description Shared shape and factory for *schema-level* validation errors produced at
 * relation-init time by the lookup, association, and pointer validators.
 *
 * These are configuration/integrity problems with the relation's attribute definitions
 * (a lookup path that points nowhere, an association whose counterpart entity is missing,
 * a pointer to an undefined target). They are distinct from per-row *field* validation
 * (see core/field-validation.js), which checks user-entered values.
 *
 * Previously each validator only logged to `console.error`, so callers could not detect
 * or surface failures. Now each validator returns an array of these structured objects,
 * which relation-builder aggregates onto the relation instance state and surfaces as a
 * warning marker + tooltip on the affected column header.
 */

/**
 * @constant {Object} SCHEMA_SEVERITY
 * Severity levels for schema validation errors.
 */
export const SCHEMA_SEVERITY = {
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info',
};

/**
 * Builds a structured schema-validation error object.
 *
 * @param {Object} opts
 * @param {string} opts.code - Stable machine code (e.g. 'lookup_no_path').
 * @param {string} [opts.severity='error'] - One of SCHEMA_SEVERITY.
 * @param {string} opts.relation - Name of the relation being validated.
 * @param {string} opts.attribute - Column/attribute name the error belongs to.
 * @param {string} opts.messageKey - i18n key for the human-readable message.
 * @param {Object} [opts.params={}] - Interpolation params for the i18n message.
 * @param {string} [opts.message] - Plain fallback message when no translation is available.
 * @returns {{code:string, severity:string, relation:string, attribute:string, messageKey:string, params:Object, message:string}}
 */
export function makeSchemaError({ code, severity = SCHEMA_SEVERITY.ERROR, relation, attribute, messageKey, params = {}, message = '' }) {
  return { code, severity, relation, attribute, messageKey, params, message };
}
