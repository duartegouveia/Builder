# Validações de Campo — Análise e Complemento

> Entregável da tarefa "Validações de Campo: Análise e Complemento".
> Documenta o que já existia, o que foi acrescentado e como configurar as
> novas regras. **Não** reescreve as validações existentes que já funcionavam.

## 1. Inventário do que já existia

### 1.1 `client/src/core/validation.js`
Biblioteca de validação de **formato/tipo** e de **restrições de unicidade**,
madura e funcional. Principais funções (reutilizadas, não reescritas):

| Função | Responsabilidade |
| --- | --- |
| `validateUniqueInRelation` | Valor único numa coluna da relação |
| `validateUniqueInMultiple` | Valores únicos dentro de um campo múltiplo |
| `validateCandidateKeys` | Chaves candidatas compostas (nível linha) |
| `validateRegex` | Regex legado por atributo (`att.validation_regex`) |
| `getNumberConfig` / `parseNumberInput` / `validateNumberValue` / `formatValidationError` | Parsing e validação numérica (grupo, min, max, contínuo/discreto, complexo) |

Validações de *kind* específicas vivem nos respetivos módulos
(`kinds/guid.js`, `kinds/ulid.js`, `kinds/isbn.js`, `kinds/credit-card.js`,
`kinds/bank-account.js`).

### 1.2 Lacunas identificadas (antes desta tarefa)
- **Sem modelo de severidade.** Todas as validações devolviam apenas strings de
  erro planas — não havia distinção entre *correção*, *aviso* e *erro*.
- **`runRowValidations` era código morto.** Exportada e importada, mas nunca
  chamada. A validação numérica só corria *inline* no `blur` do campo.
- **Os fluxos de gravação não bloqueavam.** Guardar um registo (novo ou edição)
  não passava por nenhuma validação agregada.
- **`att.mandatory` / `att.recommended` eram apenas visuais** (estilo do rótulo),
  sem efeito na gravação.
- **`length_min` / `length_max`** só definiam atributos HTML (`minlength` /
  `maxlength`), sem verificação na gravação.
- **`att.validations` / `att.conditions`** existiam no esquema (`DEFAULT_ATT`,
  `KNOWN_ATT_KEYS`) mas **nunca eram consumidos** — não havia motor de regras.

## 2. O que foi acrescentado

### 2.1 Modelo de três severidades
Novo módulo `client/src/core/field-validation.js` com a constante `SEVERITY`:

| Severidade | Significado | Bloqueia gravação? |
| --- | --- | --- |
| `correction` | O valor foi corrigido automaticamente (ex.: espaços removidos) | Não |
| `warning` | Valor suspeito mas permitido (ex.: cartão expirado, campo recomendado vazio) | Não |
| `error` | Valor inválido | **Sim** |

### 2.2 Biblioteca reutilizável e composável
`field-validation.js` expõe funções pequenas e combináveis:
- `evaluateRow(st, row, opts)` — avalia uma linha inteira (todas as colunas +
  chaves candidatas), aplica correções *in place* e devolve um resumo.
- `summarizeResults(results)` — agrupa resultados por severidade.
- `getSupportedRuleTypes()` — lista os tipos de regra suportados.
- `SEVERITY` — as três severidades.

As validações de formato/unicidade/número existentes são **reutilizadas** e
apenas etiquetadas com uma severidade — nenhuma foi reescrita.

**Erros explícitos:** uma regra configurada com um `type` desconhecido produz um
resultado de erro visível (`relation.fieldval.unknown_rule`) em vez de ser
silenciosamente ignorada.

### 2.3 Regras de contexto / cruzadas e de negócio (configuráveis)
O motor consome descritores **declarativos** em `att.validations` (um array de
objetos no esquema da relação). Sem `eval`, sem código arbitrário — apenas
dados. Tipos suportados:

| `type` | Parâmetros | Severidade base | Descrição |
| --- | --- | --- | --- |
| `required` | — | error | Obrigatório |
| `required_if` | `field`, `op?`, `value?` | error | Obrigatório se outro campo cumprir a condição (contexto/cruzado) |
| `length` | `min?`, `max?` | error | Comprimento da string |
| `range` | `min?`, `max?` | error | Intervalo numérico |
| `regex` | `pattern`, `flags?` | error | Padrão regex |
| `compare_field` | `field`, `op` | error | Compara com outro campo (ex.: data_fim `>=` data_inicio) |
| `in_list` | `values[]` | error | Tem de pertencer à lista |
| `not_in_list` | `values[]` | error | Não pode pertencer à lista |
| `trim` | `collapse?` | correction | Remove espaços (e colapsa internos se `collapse`) |
| `uppercase` | — | correction | Converte para maiúsculas |
| `lowercase` | — | correction | Converte para minúsculas |

Operadores (`op`) suportados em `required_if` / `compare_field`:
`=`, `==`, `!=`, `>`, `>=`, `<`, `<=`, e ainda `empty` / `not_empty` em
`required_if`. Cada regra aceita `severity` para sobrepor a severidade base
(ex.: tornar um `length` num `warning`).

Exemplo de configuração de atributo:
```json
{
  "name": "email",
  "validations": [
    { "type": "trim" },
    { "type": "lowercase" },
    { "type": "regex", "pattern": "^[^@]+@[^@]+\\.[^@]+$" }
  ]
}
```
```json
{
  "name": "data_fim",
  "validations": [
    { "type": "required_if", "field": "data_inicio", "op": "not_empty" },
    { "type": "compare_field", "field": "data_inicio", "op": ">=" }
  ]
}
```

### 2.4 Integração nos fluxos de gravação
`client/src/ui/row-operations.js`:
- **Novo registo** (`saveRecord`): após recolher o formulário corre
  `evaluateRow`. Correções e avisos são mostrados via *toast*; havendo erros, a
  gravação é abortada (`saveRecord` devolve `false`) e os dois botões
  ("Guardar" e "Guardar e novo") respeitam o aborto.
- **Edição**: captura uma cópia da linha original e dos *lookups* alterados;
  havendo erros, faz *rollback* da linha e dos *lookups* antes de abortar.

### 2.5 Internacionalização (6 idiomas)
Novas chaves `relation.fieldval.*` em `client/src/relation-translations.js`
nos 6 idiomas (pt, en, es, fr, it, de): rótulos de severidade e todas as
mensagens das regras acima.

## 3. Ficheiros tocados
- **Novo:** `client/src/core/field-validation.js`
- `client/src/ui/row-operations.js` (ligação aos fluxos de gravação)
- `client/src/relation-translations.js` (chaves i18n)
- `client/src/core/constants.js` (registo em `ALL_FILES_JS`)
- **Novo:** `docs/validacoes-analise.md` (este documento)

## 4. Fora de âmbito (conforme a tarefa)
- Reescrita das validações existentes que já funcionavam.
- *Integrity check* / verificação de integridade do esquema.
