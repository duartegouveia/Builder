# Relation Builder — Documentação da API

> Referência da API HTTP do projeto, para permitir que outras aplicações ou
> agentes de IA integrem com ele.

---

## 1. Endereço de produção e URL base

- **Deploy:** Replit Autoscale (build `npm run build`, run `node ./dist/index.cjs`).
- **Endereço de produção:** padrão `https://<nome-do-projeto>.replit.app` (ou
  domínio próprio). Não há domínio fixo no repositório — substituir pelo real após
  publicação.
- **URL base da API:** `<endereço>/api`
- **Desenvolvimento:** `http://localhost:5000/api`
- **Formato de dados:** JSON (`Content-Type: application/json`), salvo indicação em
  contrário (download de ficheiros e páginas HTML).
- **Autenticação:** não há autenticação por token/sessão. A identidade é passada
  como `username` (query ou body); a autorização é verificada por recurso (ex.:
  dono de um deck).

---

## 2. Resumo dos endpoints

| Método | Caminho | Finalidade |
|---|---|---|
| GET | `/api/sync/relations` | Lista relations sincronizadas |
| GET | `/api/sync/relations/:name/state` | Estado do servidor para uma relation |
| POST | `/api/sync/relations/:name/ops` | Ingerir lote de operações |
| POST | `/api/sync/_reset` | Limpar estado de sync (debug) |
| GET | `/api/progress` | Ler progresso das lições |
| POST | `/api/progress` | Guardar progresso (merge union) |
| POST | `/api/progress/_reset` | Repor progresso |
| GET | `/api/decks` | Listar decks visíveis |
| POST | `/api/decks` | Criar/atualizar deck (dono) |
| POST | `/api/decks/:id/favorite` | Marcar/desmarcar favorito |
| POST | `/api/decks/:id/favorites/seen` | Marcar roster como visto (dono) |
| DELETE | `/api/decks/:id` | Apagar deck (dono) |
| POST | `/api/decks/_reset` | Limpar decks (debug) |
| GET | `/api/feedback` | Listar feedback + resumo |
| POST | `/api/feedback` | Criar item de feedback |
| PATCH | `/api/feedback/:id` | Atualizar estado de um item |
| POST | `/api/feedback/_reset` | Limpar feedback (debug) |
| POST | `/api/validate` | Validar modelo (integridade) |
| GET | `/api/validate/exemplo` | Modelo de exemplo |
| GET | `/api/ai/models` | Listar modelos de IA |
| POST | `/api/ai/analyze` | Analisar uma relation com IA |
| POST | `/api/ai/compare-models` | Comparar modelos de IA (HTML) |
| GET | `/api/docs` | Listar documentos `.docx` |
| GET | `/api/docs/download/:filename` | Descarregar um documento |
| GET | `/api/docs/page` | Página HTML com links dos docs |
| GET | `/api/export/templates` | Listar templates de exportação |
| GET | `/api/export/template/:path` | Ler conteúdo de um template |

Adicionalmente, as integrações Replit expõem (quando ativas):
`GET/POST/DELETE /api/conversations` (+ `/messages`) e `POST /api/generate-image`.

---

## 3. Sincronização (`/api/sync`)

### GET `/api/sync/relations`
Lista as relations conhecidas pelo servidor.
```json
{ "relations": [ { "relation": "all_product", "recordCount": 12, "opCount": 30, "lastSyncAt": 1782957139130 } ] }
```

### GET `/api/sync/relations/:name/state`
Resumo do estado do servidor para a relation `:name`.

### POST `/api/sync/relations/:name/ops`
Ingere um lote de operações. Idempotente por `clientOpId`.

**Body (exemplo):**
```json
{
  "records": {
    "created": [ { "localId": -1, "cells": ["...", 100], "clientOpId": "c-1" } ],
    "updated": [ { "id": 5, "cells": ["...", 120], "clientOpId": "c-2" } ],
    "deleted": [ { "id": 7, "clientOpId": "c-3" } ]
  },
  "datapot": { "all": [ { "op": "set", "record": 5, "attribute": "price", "value": 120, "clientOpId": "d-1" } ] }
}
```

**Resposta:**
```json
{ "ok": true, "recordAcks": [ { "localId": -1, "serverId": 42 } ], "datapotAcks": [], "stateSummary": { "recordCount": 13, "opCount": 33 } }
```
- `recordAcks` remapeia os ids negativos (locais) para ids do servidor.
- Erros: `500 { "ok": false, "error": "..." }`.

### POST `/api/sync/_reset`
Limpa o estado in-memory (uso de teste/debug).

---

## 4. Progresso das lições (`/api/progress`)

### GET `/api/progress?username=<u>`
Devolve o progresso do utilizador (`""` = anónimo).
```json
{ "version": 3, "score": 120, "completedActions": ["a1","a2"], "completedLessons": ["l1"] }
```

### POST `/api/progress`
Guarda progresso; o servidor faz **merge union** (score máximo, conjuntos só
crescem).
```json
// body
{ "username": "ana", "score": 130, "completedActions": ["a3"] }
// resposta
{ "ok": true, "progress": { "version": 3, "score": 130, "completedActions": ["a1","a2","a3"], "completedLessons": ["l1"] } }
```

### POST `/api/progress/_reset`
- `{ "username": "ana" }` → repõe só esse utilizador.
- `{ "username": "" }` → repõe o balde anónimo.
- sem `username` → limpa tudo (debug).

---

## 5. Decks de formação (`/api/decks`)

### GET `/api/decks?username=<u>`
Lista decks do próprio + partilhados. `_favoriteRoster` só é incluído para o dono.
```json
{ "decks": [ { "id": "d1", "owner": "ana", "title": "...", "_shared": true, "updatedAt": 1782957139130 } ] }
```

### POST `/api/decks`
Cria/atualiza (requer ser dono).
```json
// body
{ "username": "ana", "deck": { "id": "d1", "title": "Agenda", "slides": [ ... ], "_shared": true } }
// resposta
{ "ok": true, "deck": { ... } }
```
Erros: `400 { "ok": false, "error": "invalid deck" }`.

### POST `/api/decks/:id/favorite`
```json
// body (favorite: true por omissão)
{ "username": "rui", "favorite": true }
// resposta
{ "ok": true, "count": 3, "favorited": true }
```

### POST `/api/decks/:id/favorites/seen`
Marca o roster de favoritos como visto pelo dono → `{ "ok": true }`.

### DELETE `/api/decks/:id?username=<u>`
Apaga (requer ser dono) → `{ "ok": true, "removed": true }`.

---

## 6. Feedback (`/api/feedback`)

### GET `/api/feedback?type=&state=&context=`
```json
{ "items": [ { "id": 1, "type": "bug", "content": "...", "state": "new", "receivedAt": "..." } ],
  "summary": { "total": 1, "byType": { "bug": 1 }, "byState": { "new": 1 } } }
```

### POST `/api/feedback`
```json
// body
{ "username": "ana", "type": "bug", "content": "erro ao guardar", "context": "relation", "dateTime": "2026-07-02T01:00:00Z" }
// resposta 201
{ "ok": true, "item": { "id": 2, "state": "new", ... } }
```

### PATCH `/api/feedback/:id`
```json
// body
{ "state": "resolved" }
// resposta
{ "ok": true, "item": { "id": 2, "state": "resolved", ... } }
```
`404` se o item não existir.

---

## 7. Validação de modelos (`/api/validate`)

### POST `/api/validate`
Corre as regras de integridade sobre um modelo. Aceita um objeto `relation`,
`{ "relation": {...} }`, `{ "relations": [...] }` ou um array de relations. Campo
opcional `language`/`idioma` (pt por omissão) controla o idioma do relatório.

**Body (exemplo):**
```json
{ "language": "pt", "relations": [ { "columns": { "name": "text" }, "items": [ ["A"] ] } ] }
```
**Resposta (exemplo):**
```json
{ "valido": true, "problemas": [], "resumo": { "erros": 0, "avisos": 0 } }
```
Erros de execução → `500 { "valido": false, "erro": "...", "detalhe": "..." }`.

### GET `/api/validate/exemplo?lang=pt`
Devolve o modelo de exemplo (`docs/exemplo-modelo-completo.json`) como JSON.

---

## 8. Inteligência Artificial (`/api/ai`)

### GET `/api/ai/models`
```json
{ "models": [ { "id": "gpt-4.1-mini", "name": "GPT-4.1 Mini", "company": "OpenAI", "provider": "openai" } ],
  "grouped": { "OpenAI": [ { "id": "gpt-4.1-mini", "name": "GPT-4.1 Mini", ... } ] } }
```

### POST `/api/ai/analyze`
Analisa uma relation (envia estrutura + até 50 linhas de amostra).
```json
// body
{ "question": "Quais os produtos com preço > 100?", "model": "gpt-4.1-mini",
  "relation": { "columns": { "name": "text", "price": "decimal" }, "items": [ ["A", 120] ] } }
```
Resposta — **filtro**:
```json
{ "type": "filter", "description": "Preço acima de 100",
  "conditions": [ { "column": "price", "operator": "gt", "value": 100 } ] }
```
Operadores: `equals|contains|gt|lt|gte|lte|isNull|isNotNull`.

Resposta — **texto**:
```json
{ "type": "answer", "text": "<p>Existe 1 produto acima de 100...</p>" }
```
Obrigatórios: `question` e `relation` (senão `400`). Se `model` for inválido, usa
o default (`gpt-4.1-mini`).

### POST `/api/ai/compare-models`
```json
// body
{ "models": [ { "name": "GPT-4.1", "company": "OpenAI" } ], "language": "pt", "useModel": "gpt-4.1-mini" }
// resposta
{ "html": "<table>...</table>" }
```

---

## 9. Documentos e templates

- **GET `/api/docs`** → `["Manual.docx", ...]` (404 se a pasta não existir).
- **GET `/api/docs/download/:filename`** → descarrega o `.docx` (bloqueia
  `..`/`/`/`\`; 404 se não existir).
- **GET `/api/docs/page`** → página HTML com links.
- **GET `/api/export/templates?name=&format=`** →
  `{ "templates": [ { "name": "...", "path": "generic/csv/...", "source": "generic" } ] }`.
- **GET `/api/export/template/:path`** → `{ "content": "..." }` (bloqueia path
  traversal; 400/404/500 conforme o caso).

---

## 10. Entidades manipuladas pela API

`users`, `decks` (+ `deck_favorites`, `deck_favorite_seen`), `progress`,
`feedback`, `sync_relations` (op-log das Relations). Ver `_tecnica.md` §4 para o
esquema completo.

---

## 11. Regras de validação

- **Sync:** exige nome de relation; deduplica por `clientOpId`.
- **IA analyze:** exige `question` e `relation`.
- **IA compare-models:** exige `models` (array não vazio).
- **Decks:** operações de escrita exigem `owner === username`.
- **Feedback:** campos capturados validados no storage; `PATCH` exige `state`.
- **Ficheiros:** proteção contra path traversal em docs/templates.
- **Insert schemas** gerados por `drizzle-zod` a partir de `shared/schema.ts`.

---

## 12. Códigos de erro

| Código | Significado |
|---|---|
| `200` | Sucesso |
| `201` | Criado (POST `/api/feedback`) |
| `400` | Pedido inválido (falta campo, JSON inválido, path inválido) |
| `404` | Recurso não encontrado (deck/feedback/ficheiro/exemplo) |
| `500` | Erro de servidor (falha de IA, BD, validação) |

O corpo de erro é tipicamente `{ "ok": false, "error": "..." }` ou, na validação,
`{ "valido": false, "erro": "...", "detalhe": "..." }`.

---

## 13. Fluxo típico de integração externa

1. `GET /api/ai/models` para escolher um modelo.
2. `POST /api/ai/analyze` com a relation e a pergunta → aplicar o `filter` ou
   mostrar o `answer`.
3. Para persistir alterações de dados: `POST /api/sync/relations/:name/ops` com o
   lote, usando `clientOpId` para segurança em retries, e aplicar `recordAcks`
   (remapear ids locais → ids do servidor).
4. `POST /api/validate` antes de gravar, para garantir integridade.

Exemplo (curl):
```bash
curl -s -X POST "$BASE/api/ai/analyze" \
  -H 'Content-Type: application/json' \
  -d '{"question":"total de linhas?","relation":{"columns":{"n":"text"},"items":[["a"],["b"]]}}'
```

---

## 14. Dependências externas chamadas pela API

- **OpenAI / OpenRouter** (via integrações Replit) — endpoints `/api/ai/*` e
  integrações `chat`/`image`/`audio`.
- **PostgreSQL** (Drizzle) — persistência.

---

## 15. Limitações atuais da API

- Sem autenticação/sessão; identidade só por `username`.
- Sem versionamento explícito (`/api/v1`).
- Sem rate limiting nem paginação nos endpoints de listagem.
- Endpoints `_reset` destinam-se a teste/debug.
- Respostas de IA dependem de serviços externos (latência/custo/variabilidade).
- Op-log de sync mantido in-memory com write-through (ver `_tecnica.md`).

---

## 16. Recomendações para a API como interface pública

- Introduzir **autenticação** (chaves de API ou sessão) e RBAC no servidor.
- Adicionar **versionamento** (`/api/v1/...`) e um contrato **OpenAPI/Swagger**.
- **Paginação, filtros e ordenação** nos endpoints de listagem.
- **Rate limiting** e **caching** nos endpoints de IA.
- Padronizar o **formato de erro** em toda a API.
- Remover/proteger os endpoints `_reset` fora de ambientes de teste.
