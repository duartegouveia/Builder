# Relation Builder — Descrição Técnica

> Documento técnico dirigido a engenheiros de software e a agentes de IA que
> venham a manter ou melhorar este projeto.

---

## 1. Visão geral

O **Relation Builder** é uma aplicação web *multi-página* de **frontend em
JavaScript puro (vanilla)** empacotado com **Vite**, servido por um **backend
Node.js/Express**, com persistência em **PostgreSQL via Drizzle ORM** (para os
domínios duráveis) complementada por armazenamento **in-memory** e **IndexedDB /
localStorage** no cliente.

Restrições de projeto (ver `replit.md`):

- **Sem TypeScript** no código de aplicação — JavaScript simples. (Apenas os
  pontos de entrada `server/index.ts` e `script/build.ts` usam TS e são
  verificados por `npm run check`; o servidor corre via `tsx`.)
- **Sem React nem frameworks de frontend** — DOM puro.
- **Sem Tailwind** — CSS normal, com *design tokens* centralizados.

---

## 2. Stack tecnológica

| Camada | Tecnologia |
|---|---|
| Build / dev server | Vite; `esbuild`/`tsx` para o servidor |
| Frontend | HTML + CSS + JavaScript ES modules (vanilla) |
| Cálculo | `mathjs` (parsing, avaliação e derivação simbólica) |
| Backend | Node.js 20 + Express |
| ORM / BD | Drizzle ORM + PostgreSQL 16 (driver `pg` / Neon serverless) |
| IA | OpenAI e OpenRouter (integrações Replit) |
| Offline | Service Worker (PWA) + IndexedDB + localStorage |
| Testes | `node --test` (runner nativo) + `jsdom` |
| Deploy | Replit Autoscale (`npm run build` → `node ./dist/index.cjs`) |

Idiomas suportados na UI: **pt, en, es, fr, it, de**.

---

## 3. Estrutura do código

```
client/
  *.html                 # páginas (index=Logic, relation, agenda, keyboard,
                         #          logic, material, validate)
  public/
    manifest.webmanifest # PWA
    sw.js                # Service Worker (cache app-shell + código)
    icons/               # ícones PWA
    export/              # templates de exportação (genéricos + específicos)
  src/
    core/                # constants, state, utils, templates, derived, ...
    data/                # export/import, parsers (CSV/JSON/XML/HTML/ExcelXML),
                         # integrity, datapot, actionpot, offline-store, ...
    views/               # table, cards, pivot, spreadsheet, structure, analysis...
    ui/                  # color-wheel, charts, menu, theme, sync-panel,
                         # datapot-*, cdm-menu, ...
    kinds/               # tipos de dados especializados (expression, GUID, ...)
    cdm/                 # entidades Microsoft CDM (+ tabela i18n lazy)
    schemaorg/           # 916 entidades Schema.org (lazy-loaded)
    relation-translations.js  # dicionário i18n do Relation Builder
    pwa.js               # registo do service worker + botão de instalação

server/
  index.ts / index.js    # bootstrap Express
  routes.js              # registerRoutes(): monta sub-routers + endpoints docs/export/ai
  db.js                  # ligação Drizzle/Postgres
  storage.js             # MemStorage (users)
  ai-config.js           # catálogo de modelos de IA + defaults
  sync/                  # op-log de sincronização (router + storage)
  progress/              # progresso das lições
  decks/                 # decks de formação (Material)
  feedback/              # feedback dos utilizadores
  validate/              # validação de modelos (reutiliza integrity.js)
  replit_integrations/   # chat, audio, image, batch (OpenAI/OpenRouter)
  vite.js / static.js    # dev (Vite middleware) e produção (estáticos)

shared/
  schema.js              # tabelas Drizzle + zod (users, decks, deck_favorites,
                         # deck_favorite_seen, progress, feedback, sync_relations)
  models/                # modelos partilhados de exemplo (fora da compilação)

docs/                    # documentação, exemplos JSON, .docx servidos por /api/docs
tests/                   # testes node --test (unitários, browser e PostgreSQL)
script/                  # build.ts (Vite + esbuild), run-tests.js (runner por categoria)
scripts/                 # post-merge.sh (install + db:push)
```

---

## 4. Modelo de dados (PostgreSQL / Drizzle)

Definido em `shared/schema.js` e configurado em `drizzle.config.js` (ligação
partilhada em `server/db.js` via `@neondatabase/serverless` + `drizzle-orm`).
As tabelas usam colunas fixas para identidade e relações, e **`jsonb`** para
blobs normalizados (evolução de esquema simples).

| Tabela | Chave primária | Colunas e conteúdo principal |
|---|---|---|
| `users` | `id` (`varchar`, default `gen_random_uuid()`) | `username` (`text`, único, not null), `password` (`text`, not null), `display_name` (`text`, opcional) |
| `decks` | `id` (`text`) | `owner` (`text`, default `""`), `data` (`jsonb`, deck normalizado), `updated_at` (`bigint` ms) |
| `deck_favorites` | (`deck_id`, `username`) | `created_at` (`bigint` ms); estrela de um deck partilhado (contagem = nº de linhas) |
| `deck_favorite_seen` | (`deck_id`, `username`) | `seen_at` (`bigint` ms); instante em que o dono viu a lista de favoritos |
| `progress` | `username` (`text`, `""` = anónimo) | `data` (`jsonb`: `version`, `score`, `completedActions`, `completedLessons`), `updated_at` (`bigint` ms) |
| `feedback` | `id` (`integer`, `generatedAlwaysAsIdentity`) | `username`, `type`, `content`, `context`, `date_time`, `state` (default `"new"`), `received_at`, `updated_at` |
| `sync_relations` | `relation` (`text`) | `data` (`jsonb`: registos, op-log, dedupe e `lastSyncAt`), `updated_at` (`bigint` ms) |

Para aplicar o esquema a uma base de dados PostgreSQL, usa-se `npm run db:push`
(`drizzle-kit push`, que lê `DATABASE_URL`).

### Entidades de aplicação ("Relations")

O conceito central da UI é a **Relation** (tabela). Uma Relation não é uma tabela
SQL própria — é um objeto com `columns` (mapa nome→tipo/kind) e `items` (linhas
como arrays posicionais), com `rel_options` (vistas, RBAC, formatação, etc.).
Existem relações **bundled** (definidas em código: CDM, Schema.org, demo) e
**editáveis** pelo utilizador. O estado do lado do servidor vive apenas no op-log
de `sync_relations`; a fonte de verdade do cliente é o localStorage/IndexedDB.

---

## 5. Camadas conceptuais avançadas

Além das tabelas, o projeto tem duas camadas só-em-memória documentadas em
`docs/*.md`:

- **DataPot (camada epistémica)** — cada par (registo, atributo com flag
  `datapot_*`) é tratado como um "datapot" com tempo (`btime`/`atime`), crença
  fuzzy (`truth`/`falsehood`), atos sociais (`accept`/`reject`) e autónomos
  (`confirm`/`refute`), e justificação em árvore. Um **op-log por relation** é a
  fonte de verdade; `items` é uma projeção. UI em `client/src/ui/datapot-*`.
  Plano-mestre: `docs/datapot-epistemic-layer-master-plan.md`.
- **Actionpot** — "função configurável como classe": estratégias versionadas,
  instâncias com máquina de estados, modos de execução (eager/lazy/at-will/
  scheduled), resultados por subscrição e **efeitos simulados + accept/undo** que
  só ao aceitar viram operações `set` no op-log dos DataPots. Motor em
  `client/src/data/actionpot.js`. Plano-mestre:
  `docs/actionpot-engine-master-plan.md`.

---

## 6. Fluxos principais

1. **Carregar e editar uma Relation.** O cliente hidrata `all_entities` do
   IndexedDB no arranque; ao abrir/editar uma relation, guarda-a (debounced) no
   IndexedDB. As vistas (table/cards/pivot/spreadsheet/…) leem o estado e
   re-renderizam.
2. **Sincronização (manual).** O painel "Sincronizar" calcula as pendências
   diffando cada relation contra o último snapshot de sincronização (localStorage
   `relbuilder_sync_v1`) e faz `POST /api/sync/relations/:name/ops`. Não há
   auto-sync.
3. **Análise por IA.** `POST /api/ai/analyze` envia estrutura + amostra (até 50
   linhas) da relation e a pergunta; o modelo devolve um `answer` (HTML) ou um
   `filter` (condições aplicadas no cliente).
4. **Validação de modelo.** `POST /api/validate` corre as regras de integridade
   (`client/src/data/integrity.js`, reutilizadas via *harness* no servidor) e
   devolve um relatório traduzido.
5. **Formação (Material).** Decks são lidos/gravados em `/api/decks`; o progresso
   das lições em `/api/progress` (merge union: score máximo, conjuntos só crescem).
6. **Offline / PWA.** O service worker faz *cache-first* para `/assets/`
   com hash, ícones e manifest; *network-first* para HTML e módulos `/src` em dev.

---

## 7. Opções de engenharia

- **Vanilla-first por decisão de produto** (sem React/TS/Tailwind no código de
  app): estado em objetos JS + funções de render.
- **Multi-página** com um HTML por ferramenta, partilhando módulos `src/`.
- **Isolamento por domínio no servidor:** cada feature (`sync`, `progress`,
  `decks`, `feedback`, `validate`) é uma pasta com `router.js` + `storage.js`,
  para permitir troca de persistência/extração sem tocar no resto.
- **Regras de validação sem duplicação:** as regras vivem no cliente
  (`integrity.js`) e são reutilizadas no servidor via *harness* que shima os
  globais do browser.
- **Code-splitting para o primeiro paint:** tabelas i18n do CDM (~1.5MB) e
  entidades CDM/Schema.org são `import()` dinâmicos só quando necessários.
- **Persistência híbrida:** durável em Postgres para users/decks/progress/
  feedback/sync; op-log de sync mantém-se in-memory com *write-through*
  serializado e hidratação no arranque.
- **i18n com fallback:** `t()`/`tf()` recebem sempre um fallback pt/en, pelo que
  chaves em falta degradam graciosamente. Há testes de cobertura de chaves.

---

## 8. Transações e operações

- **Op-log de sincronização** (`server/sync/storage.js`): `ingestBatch` recebe
  lotes de operações de registo (created/updated/deleted) e ops DataPot;
  **deduplica por `clientOpId`** (idempotência em retries); as escritas em
  Postgres são serializadas por uma *promise chain* (`_writeChain`) para garantir
  ordem; no arranque `hydrateSyncStorage()` restaura os contadores de id
  (`_serverOpSeq`, `_serverRecordSeq`) a partir dos máximos persistidos.
- **Remapeamento de ids negativos:** o cliente cria registos com ids negativos
  (locais); ao serem confirmados (ack), as chaves estrangeiras recíprocas em
  outros registos são remapeadas do id local para o id do servidor.
- **Progresso** faz *merge* union no servidor (não sobrepõe: mantém o máximo).

---

## 9. Validação, autenticação, permissões e segurança

- **Validação de entrada:** endpoints de IA e sync validam campos obrigatórios; o
  `shared/schema.js` gera *insert schemas* com `drizzle-zod`.
- **Validação de modelo:** motor de integridade reutilizado via HTTP
  (`/api/validate`).
- **Autenticação:** existe a tabela `users` e um `MemStorage` para users; o modelo
  de utilizador identifica o autor (ex.: `owner` dos decks, `username` do
  progresso). Não há, nesta versão, um fluxo de login/sessão completo exposto.
- **Autorização:** verificada na camada de storage/router —
  - Decks: `saveDeck`/`deleteDeck` exigem `owner === viewer`.
  - Visibilidade: a flag `_shared` decide se um deck aparece para outros.
  - Privacidade: `_favoriteRoster` (quem marcou favorito) é removido das respostas
    a quem não é dono.
- **Segurança de ficheiros:** os endpoints `/api/docs/download/:filename` e
  `/api/export/template/:path` bloqueiam *path traversal* (`..`, absolutos,
  fora da base).
- **Segredos:** geridos como variáveis de ambiente (integrações Replit para
  OpenAI/OpenRouter); não estão no código.

---

## 10. Persistência de dados, verificação e testes

- **Servidor durável:** Postgres/Drizzle para `users`, `decks`,
  `deck_favorites`, `deck_favorite_seen`, `progress`, `feedback`,
  `sync_relations`. `npm run db:push` (drizzle-kit) aplica o esquema; corre
  automaticamente no `post-merge.sh`.
- **Servidor in-memory:** o op-log de sync mantém estado autoritativo em memória
  com *write-through* para Postgres e hidratação no arranque.
- **Cliente:** IndexedDB (`offline-store.js`, object store `relations`) para os
  dados das relations offline; localStorage para preferências e para o *baseline*
  do diff de sincronização (`relbuilder_sync_v1`).

### Comandos de verificação e testes

A instalação determinística de dependências utiliza `npm ci` sobre `package-lock.json`
(com todas as 760 entradas públicas normalizadas para `https://registry.npmjs.org/...`,
sem pacotes privados nem anfitriões internos, respeitando o registo configurado no
ambiente de execução).

Os passos de controlo estático, compilação e testes estão separados em scripts
independentes no `package.json`:

| Comando | Finalidade | Dependências externas |
|---|---|---|
| `npm run check` | Verificação estática TypeScript (`tsc --noEmit` com `tsconfig.json`, `strict: true`, `allowJs: true`, **`checkJs: false`**): valida os ficheiros `.ts` incluídos (`server/**/*.ts` e `script/**/*.ts`) e permite `script/run-tests.js`, `drizzle.config.js` e módulos `.js` importados no grafo sem verificar tipos em JS; exclui `server/replit_integrations`, `client/replit_integrations` e `shared/models` | Nenhuma |
| `npm run build` | Compilação completa (`tsx script/build.ts`: cliente Vite em `dist/public` + servidor esbuild em `dist/index.cjs`) | Nenhuma |
| `npm run test:unit` | Testes unitários e `jsdom` (exclui automaticamente testes de BD e de navegador) | Nenhuma |
| `npm run test:browser` | Testes em Chromium real abrangendo **edição inline** na folha (`spreadsheet-inline-edit-browser.test.js`), **treino de lições 61–68** (`lessons-sheet-browser.test.js`), **recuperação local / persistência** (`local-recovery-browser.test.js`) e **impressão A4/PDF** (`paper-form-print-browser.test.js`) | Chromium + `puppeteer-core` (+ `pdfjs-dist` na impressão; build `dist/public` prévio para edição inline) |
| `npm run test:db` | Testes que importam transitivamente `server/db.js` (sync, decks, progresso) | Base PostgreSQL descartável e isolada |
| `npm test` | Suíte completa (`node --test tests/`) | PostgreSQL (e Chromium se instalado) |

### Requisitos de Chromium e comportamento de *skip* (`test:browser`)

- **Binário do navegador**: resolvido por `PUPPETEER_EXECUTABLE_PATH` ou no `PATH`
  (`chromium`, `chromium-browser`, `google-chrome`, `google-chrome-stable`), em
  conjunto com `puppeteer-core` (e `pdfjs-dist` para a verificação de PDF de
  impressão).
- **Pré-requisito de build (`dist/public`)**: executar `npm run build` antes de
  `npm run test:browser`. Em particular, `tests/spreadsheet-inline-edit-browser.test.js`
  serve `dist/public/sheet-training.html` e faz *skip* se o ficheiro compilado não
  existir; `tests/lessons-sheet-browser.test.js` verifica a frescura de `dist/public`
  e invoca `npx vite build` automaticamente se necessário; `tests/local-recovery-browser.test.js`
  usa um servidor Vite em memória com perfis Chromium temporários descartáveis; e
  `tests/paper-form-print-browser.test.js` gera e inspeciona PDFs em memória.
- **Comportamento de *skip***: na ausência de Chromium, `puppeteer-core`,
  `pdfjs-dist` (para o teste de impressão) ou de `dist/public/sheet-training.html`
  (para o teste de edição inline), os testes afetados fazem *skip* limpo em vez de
  falhar, mantendo a execução verde em ambientes sem navegador.

### Executar os testes de PostgreSQL numa base descartável e isolada

Os testes de `npm run test:db` executam operações destrutivas sobre as tabelas
(`_reset`, remoção de registos de teste). Devem correr **exclusivamente** numa base
PostgreSQL descartável dedicada a testes e **nunca** apontar para produção.

1. Criar ou aprovisionar uma base PostgreSQL descartável dedicada para testes e
   definir `TEST_DATABASE_URL`:
   ```bash
   export TEST_DATABASE_URL="postgresql://user:pass@host:5432/relation_builder_test"
   ```
2. Aplicar o esquema Drizzle (`shared/schema.js`) nessa base descartável:
   ```bash
   DATABASE_URL="$TEST_DATABASE_URL" npm run db:push
   ```
3. Correr apenas os testes de PostgreSQL:
   ```bash
   npm run test:db
   ```

O runner (`script/run-tests.js`) dá prioridade a `TEST_DATABASE_URL` (passando-o
como `DATABASE_URL` aos processos filhos de teste sem alterar o ambiente atual),
**recusa executar** quando `NODE_ENV=production` ou `REPLIT_DEPLOYMENT=1`, e
recusa também se o URL de destino coincidir com `PRODUCTION_DATABASE_URL` (caso
definido). Todos os testes que acedem à BD fecham o pool no `after()` —
garantido pelo guarda estático `tests/db-pool-cleanup-guard.test.js`.

---

## 11. Integrações externas

- **OpenAI** e **OpenRouter** (integrações Replit já instaladas) para o assistente
  de IA e comparação de modelos. Catálogo e defaults em `server/ai-config.js`
  (default `gpt-4.1-mini`; inclui GPT-4.1, o3/o4-mini, Claude, Gemini, Llama,
  DeepSeek, Mistral, Qwen, Grok, etc.).
- **GitHub** (integração instalada).
- **mathjs** como dependência de cálculo.

---

## 12. Pontos fortes da arquitetura

- **Modularidade forte** no cliente e **isolamento por domínio** no servidor.
- **Sem lock-in de framework** no frontend; superfície de dependências pequena.
- **Idempotência e durabilidade** no fluxo de sincronização.
- **i18n robusto** com testes de cobertura de chaves.
- **PWA/offline** de primeira classe.
- **Reutilização de regras** (validação partilhada cliente/servidor).

---

## 13. Limitações técnicas atuais

- **Sem autenticação/sessão completa**: identidade baseada em `username`, sem
  login robusto nem controlo de acesso ao nível do transporte.
- **Op-log de sync in-memory** (com write-through): escolha deliberada para
  compatibilidade com testes; não é totalmente assíncrono.
- **Camadas DataPot/Actionpot são só-em-memória** e sem persistência dedicada
  própria (dependem do op-log/estado do cliente).
- **Ficheiros grandes**: apesar do code-splitting, o *bundle* inicial ainda é
  considerável (~2.1MB); vistas pesadas ainda não são carregadas de forma lazy.
- **Chamadas de IA dependem de serviços externos** e do respetivo custo/latência.
- **A suíte completa `node --test tests/`** pode ficar pendurada no fim (pool Neon
  aberto) — usar testes dirigidos + `npx vite build` para validação rápida.

---

## 14. Sugestões de melhoria futura

- Introduzir **autenticação/sessão** real (ex.: sessões assinadas) e RBAC ao nível
  do servidor.
- **Persistir DataPot/Actionpot** de forma durável, se passarem a ser críticos.
- **Lazy-load das vistas pesadas** (cards/spreadsheet/pivot) para baixar o primeiro
  paint, resolvendo a assincronia com os testes.
- **Migrar o op-log de sync** para totalmente assíncrono/particionado quando os
  testes deixarem de partilhar uma tabela única.
- **Testes E2E** de browser além dos `node --test`.
- **Rate limiting e caching** nos endpoints de IA.
- **Fechar o pool Neon** no teardown global dos testes para evitar o *hang*.
- **OpenAPI/Swagger** gerado para a API (ver `_api.md`).

---

## 15. Endereço da versão de produção

Deploy configurado para **Replit Autoscale** (`.replit`): build `npm run build`,
arranque `node ./dist/index.cjs`, porta interna 5000 → externa 80. O endereço
público segue o padrão `https://<nome-do-projeto>.replit.app` (ou domínio próprio).
Não há domínio fixo definido no repositório; substituir pelo endereço real após a
publicação.
