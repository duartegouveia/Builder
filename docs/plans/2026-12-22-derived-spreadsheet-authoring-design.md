# Calculated Spreadsheet Fields

## Goal

Create spreadsheet formula columns as validated, dynamic model definitions instead of immediately adding a blank calculated column that produces errors. Preserve the existing derived-column engine and make the whole-column scope clear when someone edits a formula.

## Current findings

- The spreadsheet toolbar's add action immediately creates a `derived` field with `mode: 'spreadsheet'` and an empty formula, appends a placeholder cell to every row, logs the operation, and rerenders.
- The spreadsheet engine already evaluates these formulas dynamically through the shared derived-cell path. Formula values are not stored in row data.
- The Structure editor currently offers only `expression` and `function` modes and persists `expression`/`fn` but not the spreadsheet `formula`; editing a spreadsheet-derived field there can lose its definition.
- Row edit rendering does not treat `editable: false` or derived kind as sufficient protection. Batch editing already excludes derived fields.

## Approved design

Replace the immediate add action with a non-mutating “Novo campo calculado” dialog. It collects a unique technical name, display title, result type, formula, and position; lists available fields by display name; and previews up to three records. Cancel leaves columns, row data, options, and the operation log unchanged.

Use the existing spreadsheet formula engine for preflight validation and preview. Reject an empty formula, unresolved references, and circular references before changing the relation. Show row-specific evaluation problems with the affected record and field. Do not use `eval` or the derived expression/function evaluators for spreadsheet formulas.

After confirmation, apply the definition and position once, preserving the established schema:

```js
{
  attribute_kind: ['derived'],
  derived: { mode: 'spreadsheet', formula, type, options: {} },
  editable: false
}
```

The engine continues to calculate values dynamically. Any row-array placeholders exist only to keep the relation's column shape aligned; never copy calculated results into row data. Refresh resolved column metadata, invalidate derived/formula caches, and redraw the Table and Spreadsheet consumers.

Allow editing the same spreadsheet definition from Structure and the formula bar. Structure must preserve `derived.formula` and expose spreadsheet mode without changing the existing expression/function behavior. Before saving a formula edit, show that it affects the entire column. Keep derived fields read-only in row forms and batch editing; batch editing already blocks them, so verify that guard while adding row-form protection.

## Data flow and error handling

1. Build the draft definition and prospective column position without mutating the live relation.
2. Validate syntax, references, and cycles with the spreadsheet engine against the prospective address model.
3. Preview representative rows and identify any row-specific calculation error by record and field.
4. On confirm, apply the derived definition once, refresh caches and consumers, and record one authoring operation.
5. On cancel or failed preflight, discard the draft and leave the relation and operation log unchanged.

Formula edits follow the same validation path. An invalid edit keeps the saved formula intact and shows the issue in the editor. A valid edit updates the column definition, clears caches, and refreshes dependent calculations.

## Verification

- Create “Dobro” after the price field with `=G1*2`; for prices 10, 20, 30, 40, 50, 60, verify dynamic results 20, 40, 60, 80, 100, 120.
- Change 10 to 12.5 and verify 25 in Table and Spreadsheet; add a row and verify the formula calculates for it.
- Reject empty, unresolved, and circular formulas before adding a column.
- Cancel creation and verify the relation retains its original 40 columns with no operation logged.
- Verify formula edits in Structure and the formula bar warn that the whole column changes, preserve a rejected draft, and refresh valid dependent results.
- Verify row and batch edit cannot change derived values directly.
- Add or update `node --test` coverage for preflight validation, atomic creation/cancel, dynamic evaluation, and read-only behavior; verify the UI locally with fictitious data and report actual commands, observations, and remaining gaps.
