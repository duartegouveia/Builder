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

## Relevant files
- `docs/datapot-epistemic-layer-master-plan.md` — plano-mestre irmão (estilo).
- `client/src/data/datapot.js` — primitivas DataPot reutilizadas (op-log,
  `createNegativeIdAllocator`, `setOp`, `get`).
- `client/src/data/actionpot.js` — módulo do motor de actionpots (esta fatia).
- `client/src/core/constants.js` — registo `ALL_FILES_JS`.
