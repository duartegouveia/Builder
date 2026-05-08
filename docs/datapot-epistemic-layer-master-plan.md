---
title: DataPot Epistemic Layer — plano-mestre (não implementar)
---
# DataPot Epistemic Layer — Plano Geral

## What & Why
Implementar a camada epistémica "DataPot" sobre os atributos da Relation Builder. Hoje existem 7 flags booleanas (`datapot_*`) por atributo, mas sem qualquer comportamento associado. Este plano define a fundação para que cada atributo possa registar **operações** (set, belief, justified, accept, reject, confirm, refute) com dimensões **temporal** (btime/atime), **objective**, **subjective** (com actores saying/believing/knowing), **fuzzy belief** (truth/falsehood) e **justified** (árvore de justificações).

O modelo permite ir muito além de uma BD convencional (que assume tudo objetivo e verdadeiro): regista crenças, contradições, ignorância, justificações em árvore e acordos sociais entre múltiplos actores.

Este é um **plano-mestre**. Não deve ser implementado de uma só vez — será fatiado em várias tarefas de implementação subsequentes. O objetivo aqui é **fixar o modelo, a arquitetura e a sequência**.

## Done looks like
Quando todas as fatias estiverem implementadas:
- Cada atributo com `datapot_show_attribute_details=true` mostra na UI de view/edit uma secção (escondida por omissão, expansível por caret) com a configuração do datapot e o histórico de operações desse atributo.
- Nas operações `new`/`edit` (e variantes), as opções de datapot aparecem **uma vez ao nível do registo** (partilhadas) e cada atributo pode **sobrepor** essas opções no seu próprio painel expansível. O `btime` é sempre ao nível do registo, nunca por atributo.
- O utilizador pode realizar operações `set` com dimensões temporais (since/until), objetivas e/ou subjetivas (com actores), registando truth/falsehood (belief) e justificações livres (justified).
- Em `view`/`multi_view` o caret de cada atributo abre o histórico de operações `set` desse (atributo, registo) e permite **adicionar** novas operações `belief` e `justified` sem sair do view.
- O `get` consegue devolver o valor "vigente" segundo várias perspetivas: combinada, por actor_believing, objetiva, e com filtros temporais sobre atime e btime.
- Operações com múltiplos `actors_saying` (atos sociais) ficam pendentes até atingir a **percentagem de aprovação configurada** (default 100%, decimais permitidos, ex.: 66,66%). Cada `actor_saying` que não foi quem registou pode **aceitar** (`accept`) ou **rejeitar** (`reject`) o ato; quem registou aceita implicitamente.
- Existe uma **vista de pendências sociais** (por relation e ao nível da aplicação) listando operações que aguardam `accept`/`reject` do utilizador atual enquanto actor_saying, com acesso ao registo, histórico, beliefs e justifications, e botões inline.
- Actores envolvidos como `actors_believing` ou `actors_knowing` (e que **não** são `actors_saying`) podem **confirmar** (`confirm`) ou **refutar** (`refute`) *à posteriori* qualquer operação subjective (set, belief ou justified). Estes atos são autónomos, **não afetam a validade** da op-alvo, não apagam nada e podem alternar (mas não repetir o último).
- Existe uma **timeline** horizontal por atributo (não Gantt) representando o time_block, com camadas (objective + por actor), zoom e modo "viajar no tempo" sobre atime.
- Tudo funciona puramente em memória sobre uma relation que nunca foi persistida; quando se sincroniza com o servidor, as chaves negativas são substituídas pelas chaves definitivas e propagadas a associations/lookups/pointers.

## Out of scope (deste plano)
- Esquema PostgreSQL final e migração — o servidor mantém-se in-memory; a sincronização com BD será desenhada quando o modelo em memória estiver estabilizado.
- Motor de inferência sobre crenças contraditórias entre actores (resolução automática de conflitos) — apenas se regista; a interpretação é do utilizador.
- Mudanças contínuas no tempo (por agora a timeline assume mudanças pontuais; o caso contínuo fica nota para futuro).

---

## Modelo conceptual

### Entidade `Datapot`
Cada par (registo da relation, atributo com qualquer flag `datapot_*` ativa) corresponde **conceptualmente** a um datapot. Pode ser derivado da chave (relation_id, record_id, attribute_name) sem necessidade de row própria.

### Tipos de operação (master-detail do datapot)
1. **`set`** — atribui um valor; única operação que cria valor.
2. **`belief`** — regista `(truth, falsehood)` ∈ [0,100]² associado a uma operação `set`.
3. **`justified`** — string livre. Parent pode ser `set`, `belief` ou outra `justified` (árvore tipo fórum).
4. **`accept`** — ato social: um actor que está em `actors_saying` (e não foi quem registou a op) **aceita** o ato. Conta para o `approval_threshold` e pode tornar a op-alvo válida. Aplicável a qualquer op subjective com múltiplos actors_saying (`set`, `belief`, `justified`).
5. **`reject`** — simétrico social de `accept`. Reduz a fração aprovada; se tornar matematicamente impossível atingir o threshold, a op-alvo é definitivamente inválida.
6. **`confirm`** — ato autónomo: um actor envolvido como `actors_believing` ou `actors_knowing` (e **não** como `actors_saying`) confirma à posteriori um ato subjective. **Não afeta a validade** da op-alvo. Sem consequências para o threshold.
7. **`refute`** — simétrico autónomo de `confirm`. Não apaga nada; apenas regista que o actor não concorda. Aplicável a `set`, `belief` ou `justified`. Pode alternar com `confirm` ao longo do tempo, desde que não repita o último estado.
8. **`get`** — não é persistida; é uma query parametrizada sobre as operações.

### Campos comuns a todas as operações persistidas
- `id` (negativo enquanto in-memory; positivo quando persistido)
- `datapot_ref` — (relation, record, attribute)
- `op_type` — `set` | `belief` | `justified` | `accept` | `reject` | `confirm` | `refute`
- `atime` — datetime do relógio do sistema; sempre presente; **nunca** se pode definir um btime para `accept`/`reject`/`confirm`/`refute` (são sempre "agora").
- `parent_id` — em `belief`, `justified`, `accept`, `reject`, `confirm` e `refute` (aponta para a op-alvo).
- `actor` — actor que efetua o ato (em `accept`/`reject`/`confirm`/`refute` é singular).

### Campos específicos de `set`
- `value` — valor tipado conforme o atributo.
- `btime` — `{ since: datetime|null, until: datetime|null }` — apenas se `datapot_temporal=true`. Constraint: se ambos definidos, `until >= since`. Semântica: `since` ≡ `>=`, `until` ≡ `<`. **Sempre definido ao nível do registo, nunca por atributo individual.**
- `actors_saying`, `actors_believing`, `actors_knowing` — apenas se `datapot_subjective=true`; actors_saying vazio ⇒ ato objective.
- `approval_threshold` — percentagem ∈ [0,100] (default 100, decimais permitidos) configurada no atributo. A operação só fica válida quando `( aceites / total_actors_saying ) * 100 ≥ threshold`. O actor que registou conta como aceite implícito. Se as rejeições tornarem matematicamente impossível atingir o threshold, a op fica definitivamente inválida.
- `decisions` — map `{ actor → 'pending' | 'accepted' | 'rejected' }` para cada `actor_saying` (derivado das ops `accept`/`reject` desse actor sobre esta op; o registador começa em `accepted`).

### Campos específicos de `belief`
- `parent_id` → `set`
- `truth` ∈ [0,100], `falsehood` ∈ [0,100]
- `actors_saying`, `actors_believing`, `actors_knowing`, `approval_threshold`, `decisions` (mesma semântica do `set`).

### Campos específicos de `justified`
- `parent_id` → `set` | `belief` | `justified`
- `text` — string livre
- `actors_saying`, `actors_believing`, `actors_knowing`, `approval_threshold`, `decisions` (idem).

### Campos específicos de `accept` / `reject` (atos sociais)
- `parent_id` → op subjective alvo (`set` | `belief` | `justified`) com múltiplos `actors_saying`.
- `actor` — deve estar em `actors_saying` da op-alvo e **não** ser quem a registou.
- Constraint: cada actor_saying só pode emitir um `accept`/`reject` por op-alvo (não pode mudar de ideias depois).
- Efeito: atualiza o `decisions` da op-alvo e recalcula validade contra `approval_threshold`.

### Campos específicos de `confirm` / `refute` (atos autónomos)
- `parent_id` → operação subjective alvo (`set` | `belief` | `justified`).
- `actor` — deve estar em `actors_believing` ou `actors_knowing` da op-alvo e **não** em `actors_saying`.
- Constraint: o último ato `confirm`/`refute` desse actor sobre essa op-alvo deve ser distinto do novo (não repetir).
- Efeito: apenas registo. **Não** afeta validade nem `decisions`.

### Semântica das 7 flags
| Flag | Efeito |
|---|---|
| `datapot_show_attribute_details` | Mostra na UI a secção expansível (caret) de detalhes do datapot para o atributo. Se `false`, datapot funciona internamente mas sem UI dedicada. |
| `datapot_temporal` | Permite `btime { since, until }` em `set` (definido ao nível do registo). Habilita filtros temporais e construção de time_blocks. |
| `datapot_objective` | Permite operações `set` sem `actors_saying` (factos objetivos). |
| `datapot_subjective` | Permite operações `set` com actores. Habilita `accept`/`reject` (sociais, contam para o threshold) e `confirm`/`refute` (autónomos, sem efeito na validade). |
| `datapot_subjective_fuzzy_belief` | Permite operações `belief`. Requer `datapot_subjective`. |
| `datapot_subjective_justified` (unificado) | Permite operações `justified` sobre `set`, `belief` ou outras `justified`. Requer `datapot_subjective`. |
| `datapot_subjective_justified_fuzzy_belief` | Comportamentalmente colapsada com `justified` (apenas amplia o tipo de parent permitido). Mantida na config para retro-compatibilidade. |

### Configuração adicional por atributo
- `approval_threshold` ∈ [0,100] com decimais; default `100`.

### Operação `get` — perspectivas
Por omissão, vista combinada de todos os actores. Parâmetros opcionais:
- **Filtro atime**: `{ since, until }`.
- **Filtro btime**: `{ since, until }` (aplicado depois, sobre o time_block).
- **Filtro por grupo de actor**: `actors_saying`, `actors_believing`, `actors_knowing`.
- **Perspectiva**:
  - `combined` (default)
  - `objective` (apenas operações sem actors_saying)
  - `by_actor_believing` (devolve um time_block por cada actor_believing distinto, sobreposto à camada objetiva)
- **Modo "viajar no tempo"**: `as_of_atime` — descarta todas as operações com `atime > as_of_atime`, permitindo reconstruir o time_block tal como era visto num momento anterior.

### Algoritmo de time_block (quando `datapot_temporal=true`)
1. Filtrar `set` ops válidas (atingiram `approval_threshold`) pelo atime e/ou `as_of_atime`.
2. Filtrar pela perspectiva/actores selecionados.
3. Inicializar bloco único `(-∞, +∞) → undefined`.
4. Aplicar cada `set` por ordem cronológica de atime: cada `set` com `btime { since, until }` divide/sobrepõe os blocos no intervalo `[since, until)` e atribui o novo `value`.
5. Aplicar filtro btime final (recortar blocos fora do intervalo).
6. Devolver lista de blocos `{ since, until, value, source_set_ids[] }` (mantendo as referências às ops que originaram cada bloco para a UI poder explorar).

### UI de Timeline
- **Barra horizontal** representando `(-∞, +∞)`; bordos representam o pior caso (-∞ esquerda, +∞ direita).
- A barra é **quebrável** (mudanças pontuais no tempo).
- **btimes** representados como intervalos ou momentos pontuais.
- **Hover/click** num segmento revela as `set` ops que contribuíram para aquele momento/intervalo (uma op pode sobrepor parcial ou totalmente outra).
- **Zoom in/out** sobre intervalos arbitrários.
- **Camadas sobrepostas**:
  - Camada `objective` (sempre primeira, se existir).
  - Camadas por actor (uma por actor_believing relevante), com toggles de visibilidade fáceis.
- **Modo "viajar no tempo" (atime)**: slider/seletor que define `as_of_atime`, recalculando a timeline tal como era vista nesse momento.

### Persistência: log de operações em memória + sincronização
- Cada relation tem um **log** de operações datapot **em memória**, separado dos dados "vivos".
- Operações novas têm `id` negativo (à semelhança das chaves negativas usadas para registos novos).
- Existe ação explícita de **sincronização** com o servidor que:
  1. Envia o log.
  2. Recebe os ids definitivos.
  3. Aplica internamente um `set`-de-substituição que troca cada id negativo (chave de registo, id de operação datapot, e referências a estes em associations/lookups/pointers) pelo id definitivo.
  4. Propaga a substituição a todas as relations ligadas.
- Antes da sincronização, **tudo** funciona (criar relation, registar set/belief/justified/confirm/refute, fazer get, ver UI, timeline) sem qualquer round-trip ao servidor.

### UX nas operações new / edit
- Painel partilhado de opções datapot ao nível do **registo**: btime (se algum atributo ativo tiver `datapot_temporal`), actors (se algum tiver `datapot_subjective`), threshold por omissão, etc.
- **Input de btime**: o utilizador escolhe entre **"momento" (at)** ou **"intervalo"**. Em modo "momento" introduz um único datetime e a operação grava `since = until = at`. Em modo "intervalo" introduz `since` e `until` separados. Cada um dos dois campos (`since`/`until`) tem uma **checkbox** ao lado:
  - Em `since`: "desde sempre" (`-∞`); quando marcada, esconde o campo datetime e a operação grava `since = null`.
  - Em `until`: "para sempre" (`+∞`); quando marcada, esconde o campo datetime e a operação grava `until = null`.
  - As checkboxes só fazem sentido em modo "intervalo" (em "momento" estão escondidas).
- Cada atributo com `datapot_show_attribute_details=true` tem um **caret ^** (escondido por omissão). Quando expandido, revela as suas opções específicas, podendo **sobrepor** as opções partilhadas, **exceto btime** (sempre ao nível do registo).
- Atributos só com `datapot_objective` (sem subjective) ignoram secções de actores; o painel adapta-se.
- Em `view` / `multi_view`, o caret revela **histórico de ops** + permite criar **belief**/**justified** (não set, porque view não cria valor), fazer **accept**/**reject** quando o utilizador é actor_saying pendente, e **confirm**/**refute** quando é actors_believing/knowing.

### Vista de pendências sociais
- Acessível ao nível da relation **e** ao nível da aplicação (todas as relations).
- Lista entradas com: relation/entidade, registo (com link), atributo, tipo de op (set/belief/justified), histórico, beliefs e justifications associados.
- Permite criar belief/justified sobre o item.
- Botões inline `accept` / `reject` (apenas para `actors_saying` ainda em `pending`).
- Atualiza `decisions` da op-alvo e recalcula validade contra `approval_threshold`. Quando atinge o threshold, a op torna-se válida (afeta `get`/time_blocks).

---

## Steps (fatias de implementação sugeridas)

Cada step corresponde a uma futura tarefa independente, na ordem proposta. **Não implementar nada agora.**

1. **Modelo de dados em memória + log de operações** — Estruturas JS para `Datapot`, ops (`set`, `belief`, `justified`, `accept`, `reject`, `confirm`, `refute`), log por relation, índices por (record, attribute). Suporte a ids negativos. Sem UI.

2. **Operação `set` objetiva + temporal** — Implementar `set` para `datapot_objective` e/ou `datapot_temporal`, validação `until >= since`, atribuição automática de `atime`. `get` simples (último valor sem perspetivas).

3. **Algoritmo de time_blocks no `get`** — Construção a partir de `set` ops válidas, filtros atime/btime, modo `as_of_atime`. Devolver blocos com `source_set_ids`.

4. **Camada subjective + actores + atos sociais `accept`/`reject` + threshold** — `actors_saying/believing/knowing` em `set`. Implementar `accept`/`reject` por actors_saying (excluindo registador, que é aceite implícito). `approval_threshold` configurável por atributo (decimais). Cálculo de validade. Perspectivas `combined`/`objective`/`by_actor_believing` no `get`.

5. **Atos autónomos `confirm` / `refute`** — Permitir a actors_believing/knowing (não saying) confirmar/refutar à posteriori `set`/`belief`/`justified`. Constraint de não-repetição. Sem efeito na validade. Sem btime.

6. **Operações `belief`** — Tipo `belief` (truth, falsehood) com parent `set`. Reusar mecânica de actores e threshold. `get` devolve beliefs por bloco/valor.

7. **Operações `justified` (unificadas)** — Tipo `justified` com `text` e parent `set`/`belief`/`justified`. Árvore. Reusar actores/threshold.

8. **UI de detalhes do datapot — painel partilhado + caret por atributo** — Em new/edit: opções partilhadas de registo + caret expansível por atributo com sobreposição (btime fica só no partilhado). Adaptar a config às flags ativas.

9. **UI em view/multi_view** — Caret por atributo mostra histórico de ops + permite criar `belief`/`justified`, fazer `accept`/`reject` (quando o utilizador é actor_saying pendente) e `confirm`/`refute` (quando é believing/knowing).

10. **Vista de pendências sociais (relation + aplicação)** — Lista de ops a aguardar `accept`/`reject` do utilizador, com acesso a contexto e ações inline.

11. **Timeline UI por atributo** — Barra horizontal `(-∞,+∞)`, segmentos quebráveis, hover/click revelando ops, zoom, camadas (objective + por actor) com toggles, modo "viajar no tempo" (slider de atime).

12. **Sincronização in-memory ↔ servidor com troca de ids negativos** — Endpoint backend, atribuição de ids definitivos, devolução de mapa de substituição. Cliente aplica `set`-de-substituição em registos, ops datapot e referências.

13. **i18n + documentação** — Strings nos 6 idiomas; documentação no `replit.md` da nova camada.

## Relevant files
- `client/src/core/constants.js:480-540`
- `client/src/data/integrity.js:75-100`
- `client/src/relation-builder.js:6180-6195`
- `client/src/data/schema.js`
- `client/src/views/structure.js`
- `client/src/ui/row-operations.js`
- `client/src/ui/multi-operations.js`
- `server/storage.js`
- `server/routes.js`
- `attached_assets/Pasted-Ficou-incompleto-Vou-completar-A-ideia-quando-necess-ri_1770918747168.txt`