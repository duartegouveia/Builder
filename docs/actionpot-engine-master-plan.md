---
title: Actionpot Engine — plano-mestre (não implementar de uma vez)
---
# Actionpot Engine — Plano Geral

## What & Why
Introduzir os **actionpots**: uma forma evoluída de função. Onde uma função
clássica corre já com esforço máximo e devolve um único resultado, um actionpot
é configurado como **classe** que descreve uma funcionalidade pretendida, com:
- várias **implementações (estratégias)** versionadas, multi-paradigma e
  multi-linguagem (conceptualmente; só JavaScript corre de facto nesta versão);
- **instâncias** com **máquina de estados**;
- **modos de execução** (eager / lazy / at-will / scheduled);
- **resultados por subscrição** (padrão subscriber-notification) em vez de um
  único retorno — incluindo múltiplos resultados de precisão crescente;
- **efeitos colaterais simulados**, só aplicados quando aceites, materializados
  como operações `set` no op-log dos DataPots;
- **undo** por novo `set` com os valores anteriores no mesmo `btime`.

O motor de actionpots **assenta por cima da camada DataPot** existente
(`client/src/data/datapot.js`): efeitos colaterais e leitura temporal de
datasets reutilizam o op-log (`set` / `btime` / `get` / time_blocks). O motor é
um módulo próprio que **depende** destas primitivas, **não as duplica**.

Este é um **plano-mestre**, à semelhança de
`docs/datapot-epistemic-layer-master-plan.md`. Não deve ser implementado de uma
só vez — está fatiado em várias tarefas independentes. O objetivo deste
documento é **fixar o modelo, a arquitetura e a sequência**.

## Direção fixada (decisões do utilizador)
- **Estratégias multi-paradigma/multi-linguagem são conceptuais**: o modelo
  regista estratégias, versões, paradigma, linguagem e pseudocódigo, mas **só
  estratégias em JavaScript correm de facto** nesta versão.
- **Sem UI**: apenas motor interno + API JS.
- **Assenta por cima da camada DataPot**: efeitos e datasets temporais
  reutilizam o op-log; o motor depende das primitivas DataPot.
- **Código gerado por IA é só gerado/guardado** como estratégia (pseudocódigo →
  IA → variante de estratégia), **não executa** nesta versão.
- **Persistência fica em memória** (como os DataPots); ids negativos para tudo o
  que ainda não foi sincronizado.

## Done looks like
Quando todas as fatias estiverem implementadas:
- Define-se um actionpot (classe) com nome, descrição, especificação de
  parâmetros (incluindo quais são mínimos/obrigatórios para arrancar), modo de
  execução por omissão e histórico de tempos de execução das instâncias.
- Registam-se várias **estratégias** por actionpot, cada uma versionada e com
  paradigma/linguagem/pseudocódigo; o motor pode escolher a melhor estratégia em
  função dos parâmetros conhecidos (`selectionHint`).
- Criam-se **instâncias** com máquina de estados; os parâmetros podem ser
  passados de uma vez ou incrementalmente; cada instância tem datasets, efeitos,
  resultados e subscritores.
- A execução de uma estratégia **não muta dados**; regista **efeitos simulados**.
  Só ao **aceitar** é que os efeitos viram operações `set` no op-log dos DataPots
  com o `btime` de execução desejado. O **undo** é um novo `set` com os valores
  anteriores no mesmo `btime`.
- Os **resultados** são entregues por **subscrição**: subscritores tardios
  recebem resultados já produzidos; pode haver múltiplos resultados e precisão
  crescente; a subscrição pode pedir margem de erro ou número de resultados.
- Os **modos de execução** funcionam: eager, lazy, at-will (pool com
  prioridades), scheduled (lazy→eager via média + 2×desvio-padrão do histórico).
- Tudo funciona puramente em memória; a sincronização troca ids negativos por
  definitivos.

## Out of scope (deste plano-mestre)
- Execução real de estratégias noutras linguagens que não JavaScript.
- Geração de código por IA que **execute** (apenas se gera/guarda como
  estratégia).
- Esquema PostgreSQL final e migração — mantém-se tudo em memória.
- Inferência/otimização automática avançada na seleção de estratégias além do
  `selectionHint` declarativo.

---

## Modelo conceptual

### Função vs Actionpot
- Uma **função** corre já com esforço máximo e devolve **um único** resultado.
- Um **actionpot** é configurado como **classe**: descreve uma funcionalidade
  pretendida, cria **instâncias**, tem **máquina de estados**, **modos de
  execução** e notifica **múltiplos resultados** por **subscrição**.

### Definição de Actionpot
- `id` — negativo enquanto in-memory; positivo quando sincronizado.
- `name`, `description`.
- `params` — especificação de parâmetros: cada parâmetro com `{ name,
  description?, required }`. `required=true` marca os parâmetros **mínimos /
  obrigatórios** para a instância poder arrancar.
- `defaultMode` — modo de execução por omissão (eager / lazy / at-will /
  scheduled).
- `strategies` — registo de estratégias (ver abaixo).
- `executionHistory` — histórico de tempos (durações) de execução das instâncias,
  base para o modo `scheduled` (média + 2×desvio-padrão).

### Estratégias (strategy pattern)
A mesma funcionalidade tem **várias implementações**: recursiva, funcional,
imperativa, em linguagens diferentes — **versionadas** ao longo do tempo.
Conhecer os parâmetros pode favorecer outra estratégia/versão mais eficiente
(`selectionHint`). Pseudocódigo é uma estratégia que pode alimentar geração por
IA. Cada estratégia:
- `id` — identificador da família de estratégia.
- `version` — versão dessa estratégia. O par **(id + version)** é único por
  actionpot.
- `paradigm` — paradigma (livre/conceptual: recursivo, funcional, imperativo…).
- `language` — linguagem (conceptual; só `js` corre de facto).
- `kind` — `'js'` (guarda **função**) ou `'pseudocode'` (guarda **texto**).
- `implementation` — função (kind `js`) ou string de pseudocódigo (kind
  `pseudocode`).
- `selectionHint` — pista declarativa para a escolha de estratégia em função dos
  parâmetros conhecidos.

### Instância
Chamada concreta de um actionpot:
- `id` — negativo enquanto in-memory.
- `actionpot_id` — referência à definição.
- `state` — estado da máquina de estados (esta fatia fixa apenas o estado
  inicial; a máquina completa chega na fatia seguinte).
- `params` — slot para parâmetros (passados de uma vez ou incrementalmente).
- `datasets` — datasets associados com referência temporal (`atime` / `btime`),
  lidos via op-log dos DataPots.
- `effects` — efeitos simulados (só aplicados ao aceitar).
- `results` — resultados produzidos (entregues por subscrição).
- `subscribers` — subscritores das notificações de resultado.

### Modos de execução
- **eager** — arranca imediatamente (default opcional).
- **lazy** — só executa quando um resultado é pedido.
- **at-will** — pool com prioridades; o motor escolhe quando correr.
- **scheduled** — começa lazy e passa a eager quando o tempo previsto de
  execução (média + 2×desvio-padrão do `executionHistory`) o justifica.

### Resultados por subscrição
Padrão **subscriber-notification**: subscritores **tardios** recebem resultados
**já produzidos**; pode haver **múltiplos** resultados e **precisão crescente**;
a subscrição pode pedir **margem de erro** ou **número de resultados**.

### Efeitos simulados + accept + undo
A execução **não muta** dados; **regista efeitos**. Só ao **aceitar** é que os
efeitos viram operações `set` no op-log dos DataPots, com o `btime` de execução
desejado. O **undo** é um novo `set` com os valores anteriores **no mesmo
btime** (não é rollback transacional).

### Persistência: registos globais em memória
- Um **registo global** de actionpots e um de instâncias.
- Ids negativos (mesma convenção dos DataPots) para tudo o que ainda não foi
  sincronizado; a sincronização (fatia futura) troca-os por definitivos.

---

## Steps (fatias de implementação sugeridas)

Cada step corresponde a uma futura tarefa independente, na ordem proposta.

1. **Plano-mestre + fundação do motor (em memória)** *(esta fatia)* —
   `docs/actionpot-engine-master-plan.md`; módulo do motor com a **definição de
   actionpot** (params, params mínimos, modo por omissão, histórico de
   durações), o **registo de estratégias** (version/paradigm/language/kind/
   implementation/selectionHint; unicidade id+version), o **esqueleto de
   instância** (refs + slots vazios) e os **registos globais** com alocador de
   ids negativos. Testes unitários cobrem criação de actionpot, registo de
   estratégias e criação de instância. **Sem execução, sem UI.**

2. **Máquina de estados da instância + parâmetros incrementais** — transições de
   estado válidas; passagem de parâmetros de uma vez ou incrementalmente;
   verificação de parâmetros mínimos antes de poder arrancar.

3. **Execução de estratégias JavaScript** — escolher e correr uma estratégia
   `js`; registar a **duração** no `executionHistory`; produzir resultados sem
   mutar dados (efeitos simulados ficam em `effects`).

4. **Resultados por subscrição** — padrão subscriber-notification; entrega a
   subscritores tardios; múltiplos resultados; pedidos com margem de erro /
   número de resultados.

5. **Efeitos simulados + accept + undo** — materializar efeitos aceites como
   `set` no op-log dos DataPots com `btime`; undo por novo `set` com valores
   anteriores.

6. **Datasets temporais** — associar datasets a instâncias com `atime` / `btime`,
   lidos via `get` / time_blocks dos DataPots.

7. **Modos lazy / at-will / scheduled** — execução diferida; pool com
   prioridades; transição lazy→eager por média + 2×desvio-padrão do histórico.

8. **Seleção de estratégia por parâmetros** — usar `selectionHint` e os
   parâmetros conhecidos para escolher a estratégia/versão mais eficiente.

9. **Geração de estratégias por IA** — pseudocódigo → IA → nova variante de
   estratégia (apenas gerar/guardar; não executa).

10. **Sincronização in-memory ↔ servidor** — troca de ids negativos por
    definitivos para actionpots, instâncias e referências.

11. **UI + i18n** — superfícies de UI do motor e strings nos 6 idiomas.

---

## API JS do motor (`client/src/data/actionpot.js`)

Esta secção documenta a **API JavaScript** do motor já implementado (fatias
1–7). Tudo vive em memória, é importável em Node (`import { … } from
'../client/src/data/actionpot.js'`) e assenta nas primitivas DataPot. Os
exemplos formam, em conjunto, o fluxo ponta-a-ponta exercitado por
`tests/actionpot-integration.test.js`.

### Constantes

- `EXECUTION_MODES` — `{ EAGER, LAZY, AT_WILL, SCHEDULED }` (+ `EXECUTION_MODE_VALUES`).
- `STRATEGY_KINDS` — `{ JS, PSEUDOCODE, GENERATED }` (+ `STRATEGY_KIND_VALUES`).
  Só `JS` executa; `PSEUDOCODE`/`GENERATED` guardam texto e nunca correm.
- `INSTANCE_STATES` — `created → collecting_params → ready → running → done`,
  mais `pooled`/`deferred` (estados de espera de at_will/scheduled) e
  `cancelled`. `INSTANCE_TRANSITIONS` é o mapa de transições válidas;
  `RUNNABLE_START_STATES` = `{ ready, pooled, deferred }`.

### Registo, definição e estratégias

- `createActionpotRegistry({ clock? } = {})` → registo global (actionpots +
  instâncias + pool pendente + relógio injetável). `setClock(reg, fn)` troca a
  fonte de tempo (todo o agendamento lê `reg.clock()`).
- `bindDatapotRegistry(apReg, dpReg)` — liga o registo DataPot que o motor lê
  (valores anteriores) e escreve (ops `set` ao aceitar/desfazer). Também pode ser
  passado por chamada a `acceptEffects`/`undoEffect` via `options.datapotRegistry`.
- `createActionpotDefinition({ name, description?, params?, defaultMode? })` cria
  a "classe". `params` é uma lista de `{ name, description?, required? }` (ou
  nomes simples); `required:true` marca os **parâmetros mínimos** para arrancar.
  `defaultMode` é um de `EXECUTION_MODES` (por omissão `lazy`).
- `registerActionpot(reg, defOrSpec)` regista a definição (aceita o spec
  diretamente) e atribui-lhe um **id negativo**. `getActionpot(reg, id)`.
- `addStrategy(def, { id, version, kind, implementation, paradigm?, language?,
  selectionHint? })` — `(id + version)` é único por actionpot; uma estratégia
  `js` guarda **função**, `pseudocode`/`generated` guardam **texto**.
  `getStrategy(def, id, version)`, `strategyKey(id, version)`.
- `recordExecutionDuration(def, ms)` acrescenta uma duração ao
  `executionHistory` (base do modo `scheduled`); `predictedExecutionTime(def)` =
  média + 2×desvio-padrão (populacional), ou `null` sem histórico.
- `getRequiredParamNames(def)`.

```js
const apReg = createActionpotRegistry();
bindDatapotRegistry(apReg, dpReg); // dpReg = createDatapotRegistry()
const def = registerActionpot(apReg, {
  name: 'RecalcSalary', defaultMode: EXECUTION_MODES.LAZY,
  params: [{ name: 'employee', required: true }, { name: 'rate', required: true }]
});
addStrategy(def, {
  id: 'raise', version: '1', kind: STRATEGY_KINDS.JS, selectionHint: 10,
  implementation: (params, ctx) => {
    const cur = ctx.readDataset('asOf', params.employee, 'salary');
    const raised = cur * (1 + params.rate);
    ctx.emit(Math.round(raised / 100) * 100, { error: 50 }); // estimativa grosseira
    ctx.emit(raised, { error: 0 });                          // precisa
    ctx.effect({ relation: 'salaries', record: params.employee,
      attribute: 'salary', value: raised,
      btime: { since: '2026-07-01T00:00:00.000Z', until: null } });
  }
});
```

### Instâncias, parâmetros e máquina de estados

- `createInstance(reg, actionpotId)` → instância (id negativo) no estado
  `created`; arranca a máquina de estados e a auto-seleção de estratégia.
  `getInstance(reg, id)`, `instancesForActionpot(reg, id)`.
- `setInstanceParam(reg, inst|id, name, value)` /
  `setInstanceParams(reg, inst|id, obj)` — passagem **incremental** ou em lote;
  a transição para `ready` acontece automaticamente quando os parâmetros mínimos
  ficam satisfeitos. `getInstanceParams(inst)`, `getMissingRequiredParams`,
  `hasMinimumParams`.
- `transitionInstance(inst, state)` / `cancelInstance(inst)` /
  `canTransition(from, to)` — controlo explícito da máquina de estados.
- Seleção de estratégia: `computePreferredStrategy(def, params)`,
  `selectPreferredStrategy(reg, inst|id)`, `getPreferredStrategy(reg, inst|id)`
  (a preferida é recomputada a partir do `selectionHint` sempre que os
  parâmetros mudam).

### Datasets temporais

- `addDataset(reg, inst|id, { entity, name?, atime?, btime?, perspective? })` —
  liga um dataset só-de-leitura (id negativo). `atime` faz **viagem no tempo**
  (reconstrói o op-log como estava visível nesse instante); `btime` escolhe o
  instante de validade do valor escalar lido. O `name` por omissão é a entidade
  e tem de ser único; não se pode ligar datasets depois de `running`/terminal.
- Leitura: `makeDatasetReader`, `getDatasetReader(reg, inst|id, name, options?)`,
  `readDataset(reg, inst|id, name, record, attribute, options?)`. O reader expõe
  `.get(record, attribute, { btime? })` e `.getTimeBlocks(record, attribute)`,
  reutilizando `getTimeBlocks` do DataPot.
- Dentro da estratégia: `ctx.dataset(name)` e `ctx.readDataset(name, rec, attr)`.

### Execução e modos

- `runInstance(reg, inst|id, options?)` → **Promise** que resolve na instância
  quando `done` (ou rejeita se a estratégia falhar, registando
  `inst.runError`). A transição `→ running` é **síncrona** antes de qualquer
  `await`, pelo que uma segunda chamada concorrente é rejeitada (sem duplo run).
  `options`:
  - omitido → seleção **automática** (estratégia preferida pelo `selectionHint`);
  - `{ strategy: { id, version } }` → estratégia **única explícita**;
  - `{ strategies: [{ id, version }, …] }` ou `{ race: true }` → **corrida**
    multi-estratégia em paralelo. Todos os resultados chegam aos mesmos
    subscritores; `inst.raceWinner = { id, version, durationMs }` é a primeira a
    concluir; estratégias não-`js` são ignoradas; só rejeita se **todas**
    falharem.
- Modos não-eager (tempo lido sempre via `reg.clock()`):
  - **lazy** — descansa em `ready`; `demandResult(reg, inst|id)` dispara o run
    (devolve a Promise) ou regista a procura para correr quando ficar pronta.
  - **at_will** — vai para `pooled` na pool pendente;
    `serviceScheduler(reg, { slack })` corre os pooled quando há folga.
    `setInstancePriority(reg, inst|id, n)`, `getPendingInstances(reg)`.
  - **scheduled** — vai para `deferred`; em cada `serviceScheduler(reg, {…})` é
    promovida a run quando a espera (`clock() - enqueuedAt`) atinge
    `predictedExecutionTime(def)`; sob folga dreva com prioridade sobre at_will.
  - `serviceScheduler(reg, { slack?, now?, max? })` é o **tick** simulável:
    fase 1 promove deferred por tempo (independente de folga); fase 2, com
    folga, dreva a pool por ordem de prioridade até `max`.

### Resultados por subscrição

- A estratégia produz resultados via `ctx.emit(value, meta?)` (0..N ao longo do
  tempo). `meta.error` é a margem de erro/precisão (menor = melhor). Cada
  resultado é guardado em `inst.results` (`getResults(inst)`), o log durável que
  alimenta o replay.
- `subscribe(reg, inst|id, options|callback, callback?)` → handle
  `{ id, unsubscribe(), closed, delivered }`. Critérios:
  - `{ count: n }` — entrega todos; fecha após `n` entregas;
  - `{ errorMargin: m }` — entrega só resultados com `error <= m`; fecha no
    primeiro;
  - ambos — fecha após `n` correspondências; nenhum — nunca fecha sozinho.
  Subscritores **tardios** (mesmo após `done`) recebem o backlog por replay,
  respeitando o critério.

### Efeitos simulados, accept e undo

- Durante o run a estratégia declara efeitos com `ctx.effect({ relation, record,
  attribute, value, btime?|executionTime?, attributeFlags?, actor? })` — apenas
  **bufferizados** em `inst.effects`; o op-log DataPot fica intocado. O valor
  anterior é capturado **na declaração** (`getLatestValue`). `getEffects(inst)`,
  `getPendingEffects(inst)`.
- `acceptEffects(reg, inst|id, options?)` — materializa cada efeito pendente como
  uma op `set` no op-log com o `btime` do efeito; é **idempotente** (salta os já
  aplicados). Por omissão os efeitos usam `datapot_temporal:true` (carregam
  sempre btime).
- `undoEffect(reg, inst|id, effectId, options?)` — emite uma **nova** op `set`
  com o valor anterior **no mesmo btime** (não é rollback transacional); limpa
  para `null` se não havia valor anterior. Rejeita efeitos
  desconhecidos/não-aceites/já-desfeitos.

### Geração de estratégias por IA (generate-only)

- `generateStrategyFromPseudocode(reg, defOrId, sourceRef, { ask?, version?,
  language?, context?, model? })` — assíncrona; a `sourceRef` tem de ser
  `pseudocode`. Chama `options.ask` (mockável; por omissão faz POST a
  `/api/ai/analyze`), extrai o código com `extractGeneratedCode` e regista uma
  nova variante `generated` (`version = String(srcVer)+'+ai'`,
  `generated:true`, `generatedFrom`). **Generate-only**: variantes `generated`
  guardam-se mas **nunca** executam. Auxiliares: `buildPseudocodePrompt`,
  `extractGeneratedCode`.

### Fluxo ponta-a-ponta (resumo)

`registerActionpot` → `addStrategy` (várias versões) → `createInstance` →
`setInstanceParam(s)` incremental (até `ready`) → `addDataset` (referência
temporal) → `subscribe` (incl. tardia / por margem de erro) →
`runInstance` (eager / `{ strategies }` em corrida) → resultados por subscrição →
`acceptEffects` (viram ops `set`) → `undoEffect`. Os modos lazy/at_will/scheduled
combinam-se num único registo conduzido por `demandResult` + `serviceScheduler`
com relógio injetável.

## Relevant files
- `docs/datapot-epistemic-layer-master-plan.md` — plano-mestre irmão (estilo).
- `client/src/data/datapot.js` — primitivas DataPot reutilizadas (op-log,
  `createNegativeIdAllocator`, `setOp`, `get`).
- `client/src/data/actionpot.js` — módulo do motor de actionpots (esta fatia).
- `client/src/core/constants.js` — registo `ALL_FILES_JS`.
