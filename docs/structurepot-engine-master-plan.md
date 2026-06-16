---
title: Structurepot Engine — plano-mestre (direção fixada)
---
# Structurepot Engine — Plano Geral

## What & Why
Introduzir os **structurepots**: uma forma de modelar **estruturas** (todas as
estruturas possíveis) que **generaliza o conceito matemático de relação**,
trabalhando com **nós** e **arestas**. Onde uma relação matemática liga elementos
de conjuntos com cardinalidades fixas (0..1, 1..1, …), um structurepot:
- declara que **conjuntos** participam — relations/entidades inteiras **ou**
  conjuntos individuais de `text_options`/`color_options` (um `name` específico);
- declara **dimensões** (classes de aresta) que ligam esses conjuntos, com
  conjuntos "de"/"para", **simetria** e **cardinalidades mínima/máxima por lado**
  (mais poderoso que o 0..1: vários elementos distintos de cada lado);
- guarda as **instâncias de aresta** em relations normais (dois atributos
  `from`/`to` de pointers em `association 1:N`, com otimização para `association`
  simples quando a cardinalidade máxima de um lado é 1);
- herda a **camada temporal** dos DataPots (nós e arestas são relations) e ganha
  um eixo temporal estrutural com a criação/eliminação de registos-aresta, que
  permite **reconstruir e animar** ("filme") a evolução da estrutura.

O motor **assenta por cima** das primitivas existentes
(`client/src/core/associations.js`, `client/src/core/pointers.js`,
`client/src/core/options.js`, registo de entidades, `client/src/data/datapot.js`)
e **depende** delas, **não as duplica**.

Este é um **plano-mestre**, à semelhança de
`docs/datapot-epistemic-layer-master-plan.md` e
`docs/actionpot-engine-master-plan.md`. Ao contrário desses, **esta tarefa
entrega tudo de uma vez** (decisão do utilizador): motor + instâncias +
validação + visualização 2D (posições fixas e force-directed) + viagem no tempo +
i18n. O documento fixa o **modelo, a arquitetura e a sequência**.

## Direção fixada (decisões do utilizador)
- **Conjuntos (nós)**: cada conjunto é uma relation (entidade) inteira **ou** um
  conjunto individual de `text_options`/`color_options` (um `name` concreto, não
  o conjunto de conjuntos). Conjuntos matemáticos infinitos (ℕ, ℝ, ℤ, ℚ…) ficam
  **fora do âmbito** — quem quiser números concretos cria uma relation com esses
  registos.
- **Dimensão = classe de aresta**: declara conjuntos "de" e "para" (união de um
  ou vários conjuntos permitidos), pode ser **só partida**, **só chegada** ou
  **ambos** — **nunca nenhum dos dois em simultâneo**. O mesmo conjunto pode
  estar em partida e em chegada. Pode ser **simétrica** (A→B insere
  implicitamente B→A, desde que A e B pertençam a conjuntos autorizados de ambos
  os lados). Constrangimentos = **cardinalidade mínima e máxima por lado**.
- **Cardinalidade**: mínima por omissão **0** (arestas que não ligam a nenhum
  elemento desse lado); máxima por omissão **vazia** (sem limite). Sem conjuntos
  de partida → mín e máx do lado "de" são 0 (idem para chegada).
- **Instâncias (arestas concretas)**: qualquer relation pode ser o repositório,
  desde que tenha dois atributos `association 1:N` de pointers — `from` ("de") e
  `to` ("para"). **Otimização**: um só conjunto de partida + cardinalidade máx 1
  → pode usar-se `association` simples; idem para chegada.
- **Camada temporal**: nós e arestas, sendo relations, herdam atributos com
  DataPot temporal (`btime`/`atime`). A criação/eliminação de registos-aresta dá
  um eixo temporal estrutural que reconstrói e anima a evolução.
- **Persistência fica em memória** (como DataPots/Actionpots); ids negativos
  para tudo o que ainda não foi sincronizado.

## Done looks like
- Define-se um **structurepot**: escolher conjuntos (relations + conjuntos
  individuais de options) e declarar dimensões com conjuntos "de"/"para", flag de
  simetria e cardinalidades mín/máx por lado.
- **Liga-se cada dimensão** a uma relation-repositório de instâncias, mapeando os
  atributos `from`/`to` (com a otimização `association` simples quando card máx 1).
- As **arestas concretas** respeitam os constrangimentos da dimensão (conjuntos
  permitidos, cardinalidades, simetria); violações são **sinalizadas com
  severidade**.
- Existe uma **visualização 2D** nós-arestas com **dois modos**: posições fixas
  pré-definidas e layout automático tipo Gephi (force-directed sobre as arestas).
- A visualização suporta **viagem no tempo**: um controlo "as-of" reconstrói o
  estado num instante e reproduz um "filme" da evolução (nós/arestas a aparecer e
  desaparecer conforme criação/eliminação e `btime`).
- Todo o texto visível está traduzido nos seis idiomas (pt, en, es, fr, it, de),
  com fallback gracioso, no padrão DataPot/Actionpot.

## Out of scope
- Conjuntos matemáticos infinitos como conjuntos-base (ℕ, ℝ, …).
- Persistência server-side dedicada — mantém-se em memória (ids negativos).
- Geração por IA de estruturas/layouts.
- Edição direta de shapes no canvas do workspace (esta visualização é uma vista
  própria da app, não o canvas).

---

## Modelo conceptual

### Relação matemática vs Structurepot
- Uma **relação** liga elementos de conjuntos com cardinalidades fixas.
- Um **structurepot** generaliza: vários conjuntos-base, várias **dimensões**
  (classes de aresta) independentes, cardinalidades mín/máx por lado, simetria,
  e instâncias guardadas em relations com eixo temporal.

### Conjunto (nó)
- `kind` — `'relation'` ou `'options'`.
- `'relation'`: `entity` (nome da entidade/relation). Os elementos são os
  registos (resolvidos pelo registo de entidades, pela coluna `id`).
- `'options'`: `source { entity, name }` (um conjunto de `text_options`/
  `color_options` identificado por `name`, resolvido pelo mecanismo de options) ou
  `options { … }` inline. Os elementos são as **chaves** das options.
- `label` — rótulo legível opcional.

### Dimensão (classe de aresta)
- `id` — negativo enquanto in-memory.
- `name` — nome legível (obrigatório).
- `fromSets` / `toSets` — refs de conjuntos permitidos de cada lado (união). Pelo
  menos um dos lados tem de ser não-vazio (**nunca ambos vazios**).
- `symmetric` — se `true`, inserir A→B insere implicitamente B→A quando os
  endpoints pertencem a conjuntos autorizados de **ambos** os lados.
- `fromCard` / `toCard` — `{ min, max }`. `min` por omissão 0; `max` por omissão
  `null` (sem limite). Sem `fromSets` → `fromCard = { min: 0, max: 0 }` (idem
  para `toCard`).

### Instância de aresta (sobre uma relation-repositório)
- Uma relation qualquer guarda as arestas de uma dimensão.
- `repository` — nome/objeto da relation.
- `fromAttr` / `toAttr` — atributos que guardam os endpoints "de"/"para".
- `fromOptimized` / `toOptimized` — quando `true`, o atributo é um `association`
  simples (um endpoint) em vez de `association 1:N`; só permitido quando a
  cardinalidade máxima desse lado é 1.
- Cada linha da relation é uma aresta; os endpoints lêem-se pelos **acessores de
  tuplo** de associations/pointers (`getAssociationEntity` /
  `getAssociationForeignKey`, 3 e 4 colunas), nunca por índice fixo.

### Validação de constrangimentos
- **Pertença**: cada endpoint "de" pertence a um dos `fromSets`; cada endpoint
  "para" a um dos `toSets`. Caso contrário → `error`.
- **Cardinalidade**: nº de endpoints distintos de cada lado dentro de
  `[min, max]` (max `null` = sem limite) → `error` fora do intervalo.
- **Estrutural**: sem `fromSets` ⇒ lado "de" tem de estar vazio; idem "para".
- Severidades reutilizam o modelo existente (`SEVERITY` de
  `core/field-validation.js`).

### Camada temporal / "filme"
- Cada aresta pode ter metadados temporais: `created_atime`, `deleted_atime`
  (eixo estrutural) e `btime { since, until }` (validade, do DataPot).
- `reconstructStructureAsOf({ asOf, instant })`: uma aresta está **presente** num
  instante `instant` (validade) tal como conhecido em `asOf` (tempo de registo)
  quando `created_atime ≤ asOf`, `deleted_atime` ausente ou `> asOf`, e (se há
  `btime`) `instant ∈ btime`.
- A timeline estrutural são os instantes distintos de eventos (criações,
  eliminações, fronteiras `btime`), que conduzem os fotogramas do "filme".

### Visualização 2D
- `buildGraphModel(structurepot, edges)` → nós (por conjunto) + arestas (por
  dimensão).
- **Modo fixo**: posições determinísticas — conjuntos dispostos em círculo, nós
  de cada conjunto num sub-arranjo. Nós coloridos por conjunto; arestas por
  dimensão; rótulos legíveis.
- **Modo automático (Gephi-like)**: layout **force-directed** (repulsão entre
  todos os nós + atração ao longo das arestas), iterativo e determinístico
  (posições iniciais semeáveis). Alternância de modo na mesma vista.
- **Viagem no tempo**: controlo "as-of" + "play" que percorre os fotogramas da
  timeline estrutural, reusando os conceitos de scrub de `datapot-timeline.js`.
- Render reutiliza primitivas de canvas (ver `clustering.js`); o cálculo de
  layout é puro e testável, o desenho é protegido para ambientes sem canvas.

### Persistência: registos globais em memória
- Um **registo global** de structurepots; cada structurepot contém os seus
  conjuntos e dimensões, cada um com alocador de ids negativos.
- A sincronização (futura) troca negativos por definitivos.

---

## Steps (entregues nesta tarefa)
1. **Plano-mestre** *(este documento)*.
2. **Motor em memória** — `client/src/data/structurepot.js`: conjuntos,
   dimensões, structurepot + registo global, resolução de elementos via
   entidades/options (injetadas), ids negativos.
3. **Instâncias de aresta sobre relations** — leitura de endpoints por acessores
   de tuplo (3/4 colunas), otimização `association` simples, simetria na inserção.
4. **Validação de constrangimentos** — pertença, cardinalidades, regras
   estruturais; severidades reutilizando `SEVERITY`.
5. **Visualização 2D — posições fixas** — `client/src/views/structurepot-view.js`.
6. **Visualização 2D — layout automático** — force-directed + alternância.
7. **Viagem no tempo / filme** — `reconstructStructureAsOf` + timeline + play.
8. **i18n** — chaves `relation.structurepot.*` nos seis idiomas, fallback pt/en;
   guardas de i18n atualizadas se necessário.

## Relevant files
- `docs/datapot-epistemic-layer-master-plan.md`,
  `docs/actionpot-engine-master-plan.md` — planos-mestre irmãos (estilo).
- `client/src/core/associations.js`, `client/src/core/pointers.js` — acessores de
  tuplo dos endpoints.
- `client/src/core/options.js` — resolução de conjuntos de options.
- `client/src/core/field-validation.js` — modelo de `SEVERITY`.
- `client/src/data/datapot.js` — primitivas (op-log, `createNegativeIdAllocator`,
  `getTimeBlocks`/`btime`/`atime`) reutilizadas.
- `client/src/data/structurepot.js` — motor (esta tarefa).
- `client/src/views/structurepot-view.js` — visualização 2D temporal.
- `client/src/views/clustering.js`, `client/src/ui/datapot-timeline.js` — padrões
  de canvas e de scrub temporal reutilizados.
- `client/src/relation-translations.js` — i18n.
- `client/src/core/constants.js` — registo `ALL_FILES_JS`.
