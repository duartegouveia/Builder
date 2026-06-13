# Relations as Set-Only DataPots — Design & Migration Plan

> ⚠️ **SUPERSEDED.** Esta redução *set-only* (sem `btime` nem subjectividade)
> **não** é a direção pretendida. Foi substituída pela camada epistémica
> completa descrita em `docs/datapot-epistemic-layer-master-plan.md` (temporal,
> subjective, social, fuzzy belief, justificação em árvore, timeline). Mantido
> apenas como referência histórica do mapeamento do estado atual (§1).

> Task #99 — planeamento. A implementação será dividida nas tasks listadas em §4.

## Objectivo

Unificar Relations e DataPot: cada Relation passa a SER um DataPot com um único
op-log de tipo `set`, sem subjectividade (`belief`, `justified`, `accept`,
`reject`, `confirm`, `refute`) e sem `btime`. Toda a mutação dos dados é uma
sequência de ops `set` sobre `(relation, record, attribute)`. O array `items`
torna-se uma projecção (reduce) do log.

## 1. Estado actual (mapeamento detalhado)

### 1.1 Estruturas de dados

- `relationsRegistry` (`client/src/core/state.js`) — array global de instâncias
  de relation; cada `st` referencia a `relation` persistida (`st.relation`)
  com o seu `items`, `columnNames`, `columnAtts`, `rel_options`, etc.
- `relation.items` — array 2D `Row[][]` indexado pelas colunas
  (`columnNames[i]`). É a fonte de verdade actual dos dados em memória.
- `datapot` registry (`client/src/data/datapot.js`) — `Map<relationKey,
  OpLog>` separado, com:
  - `ops[]` (chronological), `byId`, `byKey: Map<datapotKey, op[]>` indexado
    por `(record, attribute)`, `byParent`, `idAlloc` (ids negativos).
  - 7 `OP_TYPES`: `set`, `belief`, `justified`, `accept`, `reject`,
    `confirm`, `refute`.
  - `setOp` valida `value` e (para `datapot_temporal`) `btime { since, until
    }`; aceita também `datapot_subjective` com `actors_*` /
    `approval_threshold`.
- `sync-pending` (`client/src/data/sync-pending.js`) — calcula pendências
  por diff entre `relation.items` e um `baseline` (snapshot do último sync)
  guardado em `localStorage` (`relbuilder_sync_v1`). Mantém também uma
  `queue[]` de ops `create/update/delete` ao nível de registo, mais
  `ackedDpOpIds[]` para os ops DataPot. Existem dois pipelines paralelos:
  record-ops (computados por diff) e DataPot ops (vindos do log).
- Server (`server/sync/storage.js` + `router.js`) — bucket por relação com
  `records: Map<id, lastKnown>`, `ops[]`, dedupe por `clientOpId`.
  `ingestBatch` aceita `records.{created,updated,deleted}` e `datapot.all`.

### 1.2 Produtores (escritores) de `relation.items`

Cada um destes pontos terá de passar a emitir ops `set` em vez de mutar
`items` directamente (a projecção tratará de actualizar `items`):

| Categoria | Ficheiro · linha (representativa) | Notas |
|---|---|---|
| **Inserção UI** | `ui/row-operations.js:2815, 2463, 3103`; `ui/multi-operations.js:972`; `relation-builder.js:506`; `ui/selection-dialogs.js:236, 603` | `items.push(newRow)` → 1 op `set` por atributo preenchido (record id negativo). |
| **Edição célula** | `relation-builder.js:5593`; `ui/row-operations.js:3516, 3526, 3572, 3908`; `ui/column-menu.js:757, 793, 827` | `items[r][c] = v` → 1 op `set(record, attribute, v)`. |
| **Transformações de coluna** | `ui/column-menu.js:3008` (rank/dense rank); `views/clustering.js:984`; `core/associations.js:210` | Re-mapeia `items` → emitir N ops `set` ou marcar como derivada (ver §3.4). |
| **Apagamento** | `ui/row-operations.js:434, 2844`; `ui/multi-operations.js:822`; `relation-builder.js:1813`; `ui/selection-dialogs.js:619` | `items.splice` → 1 op `set(record, '__deleted__', true)`. |
| **Undo / saved** | `views/saved.js:263, 309, 383` | Restaurar snapshot é equivalente a re-emitir o estado: ou bien (a) gerar ops `set` que reflictam a diferença, ou (b) snapshot do log. Recomendado (a) para preservar histórico. |
| **Import / parsers** | `data/import.js:400`; `ui/row-operations.js:2494` | Cada linha importada → batch de ops `set` (record negativo). |
| **Filtros destrutivos / advsearch** | `ui/advanced-search.js:2596`; `relation-builder.js:1840`; `ui/selection-dialogs.js:106` | Hoje reescrevem `items`. Passa a emitir ops `set('__deleted__', true)` para os registos removidos, **ou** tornar a operação não-destrutiva (recomendado — usar a vista filtrada e não mutar). |
| **Templates / inheritance / CDM seeding** | `core/templates.js:165, 317, 333, 360, 368, 284`; `core/inheritance.js:349, 379, 436, 561, 583`; `entities_as_json.js:2705+` | Geram dados iniciais → seed ops `set` marcadas como já-acked (ver §3.1). |
| **Lessons / demo** | `ui/lesson-panel.js:708, 709, 735`; `core/demo.js:469, 1204` | Mesmas regras: cada `push` torna-se um batch de `set` ops; demo deve continuar não-persistente. |
| **AI / cell renderers** | `views/ai.js:317`; `ui/cell-renderers.js:1240, 1275, 1365, 1413, 1481, 1760, 1780` | Mantêm o mesmo padrão (push/splice em items) → traduzir para `set` ops. |

### 1.3 Pipeline actual de pendências

`recomputeRelation(st)` em `sync-pending.js`:
1. Estabelece baseline na primeira observação (`baseline.items = items`).
2. Diff `items` vs `baseline` → infere `create/update/delete` por id
   (negativo = create, positivo alterado = update, ausente = delete).
3. DataPot ops não-acked = `log.ops.filter(!acked)`.
4. Total pendente = `queue.length + datapotOps.length`.

## 2. Op-log unificado (desenho)

### 2.1 Forma do op `set` unificado

```js
{
  id: <localOpId, negativo até ack>,
  datapot_ref: { relation, record, attribute },
  op_type: 'set',
  value: <any | null | __TOMBSTONE__>,
  atime: '<ISO, system clock>',
  sessionId: '<sid persistente, ver sync-pending>',
  localOpId: <int monotónico por sessão>,
  parent_id: null,
  actor: null      // sempre null neste modelo
}
```

Campos removidos relativamente ao log actual: `btime`, `actors_saying`,
`actors_believing`, `actors_knowing`, `approval_threshold`. Op types
permitidos: **apenas** `set`.

### 2.2 Identidade de registo e tombstones

- `record` começa negativo (alocador análogo ao actual `_localIdSeq`); ack
  do servidor devolve `serverId` positivo. A projecção remapeia o record id
  em ops futuras pelo serverId (índice `byKey` é re-construído).
- `__deleted__` é um atributo reservado (string fixa) que NÃO faz parte de
  `columnNames`. Um `set('__deleted__', true)` é o tombstone do registo. A
  projecção exclui registos com tombstone activo.
- `set('__deleted__', false)` permite "ressuscitar" um registo (raro; usado
  por undo).

### 2.3 Ordenação determinística

Comparador entre ops (last-writer-wins por célula):
```
(atime ASC, sessionId ASC, localOpId ASC)
```
Permite reduzir o log de qualquer ordem sem ambiguidade entre clientes.
Para a projecção incremental basta o último `set` por `(record,
attribute)` segundo este comparador (já é o que o índice `byKey` faz, mas
sem tie-breaker).

### 2.4 Projecção `items ← log`

Função `projectItems(st, log)`:
1. Materializar `byRecord: Map<recordId, Map<attribute, value>>` percorrendo
   `log.ops` por ordem cronológica e mantendo só o último `set` por célula.
2. Excluir registos cujo último `set('__deleted__')` seja `true`.
3. Reconstruir `relation.items` na ordem dos `columnNames`, atribuindo `id`
   pelo recordId (positivo se já acked, negativo caso contrário).

Reprojecção incremental: cada novo `set` actualiza directamente a célula
correspondente em `items` (ou cria/remove a linha) sem percorrer o log
inteiro. A projecção completa é só usada (a) no boot e (b) após receber um
batch de ops do servidor.

### 2.5 Ack do servidor (ids)

Quando um op tem `record < 0` (id local) e é acked, o servidor responde
com `{ clientOpId, recordId: <serverId> }`. O cliente:
1. Re-mapeia `byRecord`/`byKey` substituindo `record` em todas as ops.
2. Actualiza `relation.items[r].id` para o serverId.
3. Marca o op como acked (lista `ackedLocalOpIds` em `localStorage`).

Ops `set` em atributos diferentes do mesmo record local com o mesmo
`record` (negativo) partilham a mesma re-atribuição.

## 3. Migração e compatibilidade

### 3.1 Seed de Relations existentes

Para cada relation já carregada (CDM seeds, parsers, templates, items
hard-coded), gerar ao boot ops `set` "sintéticas" com `atime = epoch` e
marcadas como já-acked (`ackedLocalOpIds` populado de imediato e
`baseline` do `sync-pending` apontado para esse estado). Resultado: o
contador de pendências começa a 0 mesmo para Relations pré-existentes.

Reaproveitar `entry.baseline.established` (já existente em
`sync-pending.js`) como gatilho da seed.

### 3.2 Painel Sincronizar

- Deixa de calcular diff `items ↔ baseline`; passa a listar
  `log.ops.filter(op => !ackedLocalOpIds.has(op.localOpId))`, agrupadas
  por `(record, attribute)` para apresentação humana ("3 alterações em
  Pessoa #-2: nome, email, …").
- Total pendente = nº de ops `set` por sincronizar (badge mantém a mesma
  semântica externa).
- Acks do servidor removem ops da lista pendente; nada a alterar na UX.

### 3.3 Painel DataPot e UI de subjectividade

- Para Relations, o painel DataPot deixa de mostrar:
  - Toggle `belief`/`justified`/`accept`/`reject`/`confirm`/`refute`.
  - Inputs de `btime` (modo momento/intervalo, -∞/+∞).
  - Inputs de actores e `approval_threshold`.
- Permanece (opcional) um caret por atributo para inspeccionar histórico
  de `set` ops (slice 9 do plano DataPot — pode ficar para tarefa
  separada). `attHasDatapotBehaviour` deixa de gatilhar UI de
  subjectividade.
- `setOp` é simplificado: remove ramos `datapot_subjective` e `btime`. O
  `datapot_objective` passa a ser implícito (todos os atributos são
  objectivos no novo modelo).

### 3.4 Servidor `/api/sync`

- Rotas mantêm-se (`/relations/:name/ops`).
- Payload simplifica para `{ ops: [setOp...] }`. O bucket passa a guardar
  apenas `ops[]` + `ackedClientOpIds`. A projecção `records` no servidor é
  derivada (mesma função `projectItems`).
- Resposta: `{ acks: [{ clientOpId, status: 'ok'|'duplicate', recordId? }]
  }`. `recordId` só presente quando o op cria um novo record (record local
  negativo visto pela primeira vez).
- `recordAcks.{created,updated,deleted}` desaparecem.

### 3.5 Pontos de risco

| Risco | Mitigação |
|---|---|
| **Undo/Redo (`saved.js`)** trata snapshots de `items`. | Re-implementar como diff entre snapshots gerando ops `set` compensatórias; ou guardar `snapshot.opLogTail` em vez de `snapshot.items`. |
| **Derived columns** lêem `items` para recalcular. | Continuam a ler `items` (a projecção); recalcular após cada ack/set local. Adicionar hook `onProjectionUpdated`. |
| **RBAC** valida sobre linhas. | Validar agora sobre op antes de inserir no log: `canSet(actor, relation, record, attribute)`. Mantém-se a checagem por linha indirectamente (uma rejeição = 0 ops). |
| **Exportadores (CSV/JSON/XML/HTML)** lêem `items`. | Sem alteração — continuam a ler a projecção. |
| **Filtros destrutivos** (`advsearch`/limpar duplicados). | Converter para emissões em batch de tombstones; expor confirmação UX explícita ("Vai gerar N ops `set`"). |
| **Performance** em relações grandes (>10k linhas). | Projecção incremental (não full-replay) + compaction futura (out-of-scope). |
| **Renomear coluna** colide com `attribute` no log. | Schema-ops continuam fora deste log (já confirmado em "Out of scope"). Em rename, o op-log mantém a chave antiga; criar mapa `attributeAliases` em `rel_options`. |
| **`__deleted__` colide com coluna do utilizador**. | Reservar prefixo `__` em `columnNames` (validação já existe parcialmente). |

## 4. Quebra em tasks de implementação

Ordem proposta (cada uma é uma task isolada com PR próprio).

1. **T-A · Projecção `items ← log` atrás de feature flag**
   *Dep:* —. Introduz `data/projection.js` com `projectItems` e
   `applySetIncremental`. Feature flag `RELATIONS_AS_DATAPOT=false` por
   defeito. Adiciona testes de equivalência: para cada relation aberta,
   `projectItems(log)` ≡ `relation.items` actual após seed.

2. **T-B · Seed automática de Relations existentes**
   *Dep:* T-A. Ao registar uma Relation, gera ops `set` sintéticas
   (atime=epoch, marcadas como acked) para cada célula não-vazia e
   regista-as em `ackedLocalOpIds`. Mantém `baseline` actual durante a
   coexistência.

3. **T-C · Migração dos escritores (record ops → set ops)**
   Sub-tasks por área (cada uma um PR):
   - C1 inserção UI (`row-operations`, `multi-operations`,
     `selection-dialogs`)
   - C2 edição célula (`relation-builder`, `column-menu`)
   - C3 apagamento + tombstone `__deleted__`
   - C4 import/parsers
   - C5 templates / inheritance / CDM seed
   - C6 lessons / demo / AI / cell-renderers
   Cada sub-task: substituir mutação directa por `recordSet(st, record,
   attribute, value)` que (a) emite op no log, (b) chama
   `applySetIncremental` para actualizar `items`. Sob feature flag.

4. **T-D · Simplificação de `sync-pending`**
   *Dep:* T-C completo. Remove diff `items ↔ baseline`; passa a contar
   ops não-acked. Mantém formato de `localStorage` retro-compatível
   durante uma versão (lê o campo antigo, escreve o novo).

5. **T-E · Servidor `set`-only**
   *Dep:* T-D. `/api/sync` aceita só `{ ops }`. Mantém endpoint legacy
   por uma versão (responde com `Deprecation:` header).

6. **T-F · UI DataPot — remover subjectividade e btime**
   *Dep:* T-A. Esconde radios `belief/justified/accept/...`, secção btime
   e secção actors no painel. Simplifica `setOp` (remove ramos
   `datapot_temporal`/`datapot_subjective`).

7. **T-G · Limpeza**
   *Dep:* T-A…F estáveis. Remover feature flag, código de baseline
   antigo, `OP_TYPES` redundantes, `validateBtime`, `validateActorList`,
   shape `recordAcks` no servidor. Actualizar `replit.md`.

Questões em aberto (não bloqueiam aprovação):
- Compactação periódica do log (snapshot + truncate) — futura task.
- Persistência server-side em Postgres/Drizzle — fora de âmbito.
- Migração de Relations exportadas (JSON dumps) que ainda transportem só
  `items` — funciona via T-B (seed automática no import).
