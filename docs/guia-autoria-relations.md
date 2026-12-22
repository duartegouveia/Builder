# Guia de Autoria de Relations (JSON)

> **Para quem é este guia?** Para um especialista de domínio (jurista, contabilista,
> biólogo, gestor de catálogo…) que quer **descrever os seus dados e a forma como
> são apresentados** sem conhecer o código da aplicação. Tudo o que precisa é de
> escrever **JSON** seguindo as regras deste documento e, depois, **validá-lo** num
> endereço HTTP que lhe diz, em português, se está **válido** ou **inválido** e o que
> corrigir.

Índice:

1. [Conceitos essenciais](#1-conceitos-essenciais)
2. [A estrutura de uma Relation](#2-a-estrutura-de-uma-relation)
3. [Definir colunas](#3-definir-colunas)
4. [Catálogo de tipos (kinds)](#4-catálogo-de-tipos-kinds)
5. [Atributos com variantes (multi-kind) e anti-circularidade](#5-atributos-com-variantes-multi-kind-e-anti-circularidade)
6. [Validações](#6-validações)
7. [Agrupamento lógico e contentores visuais](#7-agrupamento-lógico-e-contentores-visuais)
8. [Visibilidade condicional (ShowHide) e SetValue](#8-visibilidade-condicional-showhide-e-setvalue)
9. [Labels, prefixos/sufixos e traduções (i18n)](#9-labels-prefixossufixos-e-traduções-i18n)
10. [Associações, pointer e herança IS-A](#10-associações-pointer-e-herança-is-a)
11. [Campos calculados (derived)](#11-campos-calculados-derived)
12. [Camada epistémica DataPot](#12-camada-epistémica-datapot)
13. [Apresentação: vistas, visibilidade, formatação, formulário em papel](#13-apresentação-vistas-visibilidade-formatação-formulário-em-papel)
14. [Os dados (items)](#14-os-dados-items)
15. [Validar o seu modelo (endpoint HTTP)](#15-validar-o-seu-modelo-endpoint-http)
16. [Erros, avisos e informações: como ler o resultado](#16-erros-avisos-e-informações-como-ler-o-resultado)
17. [Ficheiros de apoio](#17-ficheiros-de-apoio)
18. [Apêndices de referência](#18-apêndices-de-referência)

---

## 1. Conceitos essenciais

| Termo | O que é |
|---|---|
| **Relation** | Uma "tabela" com nome, colunas e linhas. É a unidade básica. No JSON, tem sempre `"pot": "relation"`. |
| **Coluna (atributo)** | A definição de um campo: o seu nome e o seu tipo (texto, número, data, ligação a outra Relation…). |
| **Item (registo)** | Uma linha de dados. É um **array** de valores, **na mesma ordem** das colunas. |
| **Associação** | Uma coluna que **liga** esta Relation a outra (ex.: um `Livro` liga-se ao seu `Autor`). |
| **Lookup** | Uma coluna que **vai buscar** um valor através de uma associação (ex.: mostrar o nome do autor dentro do livro). |
| **Apresentação (`rel_options`)** | Opções que controlam **como** a Relation é mostrada (vistas disponíveis, edição, hierarquia, etc.). |
| **Modelo** | Um conjunto de Relations interligadas que descrevem um domínio completo. |

A regra de ouro: **as colunas definem a forma; os items preenchem-na, sempre pela mesma
ordem das colunas.**

Como ler este guia: cada secção tem uma explicação simples e **exemplos JSON concretos**
que pode copiar. No fim (secção 15) está o endereço para **validar** tudo. Os apêndices
(secção 18) listam, geradas a partir do código, todas as opções aceites.

---

## 2. A estrutura de uma Relation

Uma Relation é um objeto JSON com estas chaves de topo:

```json
{
  "pot": "relation",
  "name": "autor",
  "title": { "pt": "Autores", "en": "Authors" },
  "columns": { "id": "id", "nome": "string" },
  "items": [ ["1", "Eça de Queirós"] ],
  "rel_options": { "editable": true }
}
```

Chaves de topo reconhecidas (qualquer outra chave gera **aviso**, não erro):

| Chave | Obrigatória? | Descrição |
|---|---|---|
| `pot` | **Sim** | Tem de ser exatamente `"relation"`. |
| `name` | Recomendada | Nome técnico da Relation. É por este nome que **outras Relations a referenciam** nas associações. Use minúsculas e sem espaços (ex.: `company_type`). |
| `title` | Não | Título legível, em **formato i18n**: um objeto com códigos de língua, ex.: `{ "pt": "Autores", "en": "Authors" }`. Se puser uma string simples, recebe um **aviso**. |
| `columns` | **Sim** | Objeto com as definições das colunas (ver secção 3). |
| `items` | **Sim** | Array de linhas. Pode ser `[]` (vazio) mas a chave tem de existir e ser um array. |
| `rel_options` | Não | Opções de apresentação (ver secção 13). |
| `guid` | Não | Identificador global opcional. |
| `options` | Não | Reservado. |
| `saved` | Não | Vistas guardadas. |
| `template_items` | Não | Objeto que associa cada nome de modelo a uma lista de linhas. Cada linha é um array. Aceita `{}`, listas vazias e, por exemplo, `{"Base": [[1, "Exemplo"]], "Vazio": []}`. |
| `log` | Não | Registo de operações. |

A lista canónica está no Apêndice F.

---

## 3. Definir colunas

`columns` é um objeto onde **a chave é o nome da coluna** e **o valor é o seu tipo**.
Há duas formas de declarar o tipo.

### 3.1 Forma simples (string)

Para campos comuns, basta indicar o tipo como texto:

```json
"columns": {
  "id": "id",
  "nome": "string",
  "idade": "int",
  "ativo": "boolean",
  "nascimento": "date"
}
```

A lista completa de tipos simples aceites está no **Apêndice A**. Os mais usados:

- `id` — identificador da linha (toda a Relation **devia** ter um; se não tiver, recebe um aviso).
- `string` — texto curto.
- `textarea` — texto longo.
- `int` — número inteiro.
- `float` — número decimal.
- `boolean` — verdadeiro/falso.
- `date`, `datetime`, `time` — datas e horas.
- `email`, `tel`, `url`, `color` — texto com formato específico.
- `select`, `radio` — escolha de uma lista de opções.

### 3.2 Forma detalhada (objeto)

Quando precisa de mais controlo (rótulo, obrigatoriedade, opções, associações…),
o tipo passa a ser um **objeto** com a chave `attribute_kind` (um array):

```json
"columns": {
  "estado": {
    "attribute_kind": ["select"],
    "name": "Estado civil",
    "mandatory": true,
    "options": ["Solteiro", "Casado", "Divorciado", "Viúvo"]
  }
}
```

Regras de uma coluna-objeto:

- `attribute_kind` é **obrigatório** e é um **array**. Cada valor tem de constar do **Apêndice B**.
- Pode declarar vários tipos no array (multi-tipo). Nesse caso, `_active_kind` indica o tipo ativo e tem de ser um dos declarados — ver secção 5.
- Todas as outras chaves têm de constar do **Apêndice C**; chaves desconhecidas geram um aviso/informação.
- Chaves úteis muito comuns: `name` (rótulo legível), `mandatory`, `recommended`,
  `readonly`, `description`, `default_value`, `options` (para `select`/`radio`),
  `visible` e os vários `visible_in_*` (controlam em que ecrãs a coluna aparece).

> **Atenção a um nome herdado:** a chave de "recomendado" escreve-se mesmo
> `recommended`. Modelos antigos com `recomended` continuam a ser lidos por compatibilidade. `mandatory`
> vazio dá **erro**; `recommended` vazio dá **aviso** (ver secção 6).

---

## 4. Catálogo de tipos (kinds)

Esta secção percorre as **famílias de tipos**. A forma simples (string) usa os nomes do
**Apêndice A**; a forma detalhada usa os `attribute_kind` do **Apêndice B**. Muitos tipos
têm uma sub-configuração própria (uma chave com o mesmo nome do tipo).

### 4.1 Texto e primitivos

```json
"columns": {
  "nome": { "attribute_kind": ["text"], "name": "Nome", "length_min": 2, "length_max": 120 },
  "observacoes": { "attribute_kind": ["textarea"], "name": "Observações" },
  "email": { "attribute_kind": ["email"], "name": "Email" },
  "telefone": { "attribute_kind": ["tel"], "name": "Telefone" },
  "site": { "attribute_kind": ["url"], "name": "Sítio web" },
  "cor": { "attribute_kind": ["color"], "name": "Cor" },
  "ativo": { "attribute_kind": ["checkbox"], "name": "Ativo" },
  "palavra_passe": { "attribute_kind": ["password"], "name": "Palavra-passe" }
}
```

`checkbox` corresponde ao tipo concreto `boolean`; `text` corresponde a `string`
(ver o mapa do Apêndice E).

### 4.2 Números, grupos numéricos (ℕ/ℤ/ℚ/ℝ) e intervalos

O tipo `number` aceita uma sub-configuração `number` que define o **conjunto numérico**,
limites, casas decimais e apresentação:

```json
"preco": {
  "attribute_kind": ["number"],
  "name": "Preço",
  "prefix": "€",
  "number": {
    "group": "R0+",
    "min": 0,
    "max": null,
    "decimal_units": 2,
    "show_thousands_separator": true,
    "show_spin_buttons": true,
    "step": 0.01
  }
}
```

Valores de `group` (conjunto a que o número pertence):

| Código | Conjunto |
|---|---|
| `N`, `N0` | Naturais (sem/com zero) |
| `Z`, `Z+`, `Z-`, `Z0+`, `Z0-` | Inteiros e suas variantes |
| `Q`, `Q+`, `Q-`, `Q0+`, `Q0-` | Racionais e suas variantes |
| `R`, `R+`, `R-`, `R0+`, `R0-` | Reais e suas variantes |
| `C` | Complexos |

O tipo `range` é um número apresentado como **deslizador** (slider):

```json
"prioridade": {
  "attribute_kind": ["range"],
  "name": "Prioridade",
  "range": { "min": 0, "max": 100 }
}
```

### 4.3 Datas e calendários

Uma coluna `date` detalhada deve incluir uma sub-configuração `date` com pelo menos um
calendário em `calendar_s` (senão recebe avisos). O identificador de calendário tem de
ser conhecido pela aplicação (ex.: `gregorian`):

```json
"data_nascimento": {
  "attribute_kind": ["date"],
  "name": "Data de nascimento",
  "date": { "calendar_s": [ { "calendar": "gregorian" } ] }
}
```

Pode listar vários calendários (multi-calendário). Cada entrada aceita `min_unit`/`max_unit`
para limitar a granularidade (ano, mês, dia, hora…).

### 4.4 Multi-valor (listas)

Os tipos `multi_*` guardam **vários valores** na mesma célula:

```json
"etiquetas": { "attribute_kind": ["multi_string"], "name": "Etiquetas" },
"datas_chave": { "attribute_kind": ["multi_date"], "name": "Datas-chave" }
```

A lista completa (`multi_text`, `multi_int`, `multi_select`, …) está nos Apêndices A e B.

### 4.5 Identificadores e formatos validados

```json
"ref": { "attribute_kind": ["guid"], "name": "GUID" },
"codigo": { "attribute_kind": ["ulid"], "name": "ULID" },
"livro_isbn": { "attribute_kind": ["isbn"], "name": "ISBN" },
"iban": { "attribute_kind": ["bank_account"], "name": "IBAN" },
"cartao": { "attribute_kind": ["credit_card"], "name": "Cartão" },
"padrao": { "attribute_kind": ["regular_expression"], "name": "Expressão regular" }
```

### 4.6 Conteúdo rico: `html`, `code`, `media`/`file`, `object`, `gps`, `qr_code`, `button`

```json
"descricao_rica": { "attribute_kind": ["html"], "name": "Descrição (HTML)", "html": {} },
"excerto": { "attribute_kind": ["code"], "name": "Excerto de código", "code": {} },
"anexo": { "attribute_kind": ["file"], "name": "Anexo" },
"foto": { "attribute_kind": ["media"], "name": "Imagem" },
"localizacao": { "attribute_kind": ["gps"], "name": "Localização", "gps": {} },
"etiqueta_qr": { "attribute_kind": ["qr_code"], "name": "QR", "qr_code": {} },
"acao": { "attribute_kind": ["button"], "name": "Ação", "button": {} }
```

O tipo `object` guarda **dados estruturados aninhados** (pares chave-valor ou
propriedades fixas):

```json
"metadados": {
  "attribute_kind": ["object"],
  "name": "Metadados",
  "object": { "key_mode": "free", "max_depth": 3, "display_mode": "vertical" }
}
```

### 4.7 Expressão, lógica e matemática

Os tipos do Apêndice A entre `variable` e `number_set` (ex.: `addition`, `summation`,
`and`, `or`, `belongs_to`, `matrix`…) representam **nós de expressão**. Servem para
montar fórmulas e proposições lógicas/matemáticas — usadas, por exemplo, em colunas
calculadas (ver secção 11). Uma fórmula é uma árvore de nós:

```json
"total": {
  "attribute_kind": ["addition"],
  "name": "Total",
  "expression": {
    "kind": "addition",
    "terms": [
      { "kind": "variable", "name": "preco" },
      { "kind": "variable", "name": "portes" }
    ]
  }
}
```

### 4.8 Tipos especiais relacionais e visuais

Estes têm secções próprias por serem centrais à modelação:

- `association` e `pointer` — ligações entre Relations → **secção 10**.
- `lookup` — valor obtido por travessia de associação → **secção 11**.
- `group`, `bundle`, `tabsheet`, `accordion` — agrupamento e contentores → **secção 7**.
- `showhide`/`setvalue` (chaves, não `attribute_kind`) — visibilidade condicional → **secção 8**.

A referência completa e canónica de **todos** os tipos está nos Apêndices A, B e E.

---

## 5. Atributos com variantes (multi-kind) e anti-circularidade

Por vezes um campo deve poder ser guardado de **mais do que uma maneira** — por
exemplo, o "formato" de um livro escrito como **texto livre** ou escolhido como
**número** de uma escala. Para isso, declare **vários tipos** no `attribute_kind` e
indique o tipo ativo em `_active_kind`:

```json
"formato": {
  "attribute_kind": ["text", "number"],
  "name": "Formato (texto ou número)",
  "_active_kind": "text"
}
```

Numa célula multi-kind, o valor é um **objeto** com o valor por tipo, ex.:
`{ "text": "brochura" }`. O validador reconhece estas células e **não** lhes aplica a
verificação de tipo primitivo.

Um caso muito comum de variante é **"guardar como texto OU como lookup"**: o utilizador
ou escreve o valor à mão, ou escolhe-o de outra entidade. Quando a variante é um `lookup`
(ou uma `association`), há que evitar **alvos inválidos**, em particular **circularidades**
(A aponta para B que volta a apontar para A). Essas regras vivem em `lookup.eligibility`:

```json
"responsavel": {
  "attribute_kind": ["text", "lookup"],
  "_active_kind": "lookup",
  "name": "Responsável",
  "lookup": {
    "path": "departamento.chefe",
    "eligibility": {
      "prevent_cycles": true,
      "exclude_self": true,
      "target_filters": []
    }
  }
}
```

- `prevent_cycles` — impede escolher um alvo que crie um ciclo.
- `exclude_self` — impede a entidade de se referenciar a si própria.
- `target_filters` — restringe os alvos elegíveis.

---

## 6. Validações

Cada coluna pode ter uma lista de **regras de validação reutilizáveis** em `validations`.
Cada regra é um objeto com um `type` e uma **severidade** que decide o que acontece:

| Severidade | Efeito |
|---|---|
| `error` (por omissão) | **Bloqueia** a gravação do registo. |
| `warning` | Mostra uma mensagem mas **deixa gravar**. |
| `correction` | **Corrige automaticamente** o valor (ex.: tirar espaços) e não bloqueia. |

Tipos de regra suportados:

```json
"validations": [
  { "type": "required", "severity": "error" },
  { "type": "required_if", "field": "tipo", "op": "==", "value": "empresa" },
  { "type": "length", "min": 2, "max": 50, "severity": "warning" },
  { "type": "range", "min": 0, "max": 100 },
  { "type": "regex", "pattern": "^[A-Z]{2}[0-9]+$", "flags": "i", "severity": "error" },
  { "type": "compare_field", "field": "data_fim", "op": ">=" },
  { "type": "in_list", "values": ["A", "B", "C"] },
  { "type": "not_in_list", "values": ["proibido"] },
  { "type": "trim", "collapse": true },
  { "type": "uppercase" },
  { "type": "lowercase" }
]
```

`trim`, `uppercase` e `lowercase` são **correções** (transformam o valor). Um `type`
desconhecido é tratado como erro explícito.

Além de `validations`, existem validações **declarativas** rápidas na própria coluna:

- `mandatory: true` — campo obrigatório (vazio → **erro**).
- `recommended: true` — campo recomendado (vazio → **aviso**).
- `length_min` / `length_max` — comprimento de texto.
- `unique_in_relation: true` — valor único na Relation.
- `unique_in_multiple` — unicidade combinada com outras colunas.
- Para números, os limites e o **grupo numérico** (ℕ/ℤ/ℚ/ℝ) em `number` (secção 4.2).

> **Exemplo combinado** (obrigatório + sem espaços + formato):
> ```json
> "email": {
>   "attribute_kind": ["text"],
>   "name": "Email",
>   "mandatory": true,
>   "validations": [
>     { "type": "trim" },
>     { "type": "lowercase" },
>     { "type": "regex", "pattern": "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", "severity": "error" }
>   ]
> }
> ```

---

## 7. Agrupamento lógico e contentores visuais

### 7.1 `group` — agrupar campos (sem dados próprios)

Um `group` é um **agrupamento visual** de outras colunas. Não guarda dados: os campos
membros continuam a ser colunas normais. A pertença declara-se de duas formas
complementares: cada membro com `in_group: "<nome_do_grupo>"`, e o grupo com a lista
`dynamic_items`.

```json
"preco":   { "attribute_kind": ["number"], "name": "Preço",  "number": { "group": "R0+" }, "in_group": "ficha_comercial" },
"iva":     { "attribute_kind": ["number"], "name": "IVA",    "number": { "group": "R0+" }, "in_group": "ficha_comercial" },
"ficha_comercial": {
  "attribute_kind": ["group"],
  "name": "Ficha comercial",
  "group": { "orientation": "horizontal", "dynamic_items": ["preco", "iva"] }
}
```

`orientation` pode ser `horizontal` ou `vertical`. Grupos podem ser aninhados.

### 7.2 `bundle` — agrupamento composto (com dados)

Um `bundle` guarda os seus membros como uma **estrutura própria**, dentro de
`bundle.members`:

```json
"morada": {
  "attribute_kind": ["bundle"],
  "name": "Morada",
  "bundle": {
    "members": [
      { "name": "rua",    "attribute_kind": ["text"] },
      { "name": "cidade", "attribute_kind": ["text"] },
      { "name": "cp",     "attribute_kind": ["text"] }
    ]
  }
}
```

Regra prática: use `group` quando os campos já existem como colunas e só quer
**organizá-los**; use `bundle` quando quer um **bloco coeso** que viaja junto.

### 7.3 `tabsheet` e `accordion` — contentores visuais

Organizam outros itens (incluindo grupos) em **separadores** ou **secções recolhíveis**.
Tal como o `group`, referenciam os membros em `dynamic_items`:

```json
"separadores": {
  "attribute_kind": ["tabsheet"],
  "name": "Separadores",
  "tabsheet": { "position": "top", "dynamic_items": ["ficha_comercial", "morada"] }
},
"detalhes": {
  "attribute_kind": ["accordion"],
  "name": "Detalhes",
  "accordion": { "collapsed": false, "dynamic_items": ["notas"] }
}
```

---

## 8. Visibilidade condicional (ShowHide) e SetValue

### 8.1 ShowHide — mostrar/esconder consoante outro campo

A chave `showhide` torna uma coluna visível ou invisível conforme o valor de **outras
colunas**. O validador confirma que as colunas referidas nas condições **existem**
(senão: **erro**).

```json
"num_paginas": {
  "attribute_kind": ["number"],
  "name": "Número de páginas",
  "number": { "group": "N" },
  "showhide": {
    "is_show": true,
    "conditions_and": [ { "column": "capa_dura", "value": ["true", "1", true] } ],
    "conditions_or": []
  }
}
```

- `is_show: true` → coluna **escondida por omissão**, aparece quando as condições se cumprem.
- `is_show: false` → coluna **visível por omissão**, esconde-se quando as condições se cumprem.
- Cada condição é `{ "column": "<coluna>", "value": [ ...valores aceites ] }` (OU dentro do array).
- `conditions_and` (todas têm de ser verdadeiras) e `conditions_or` (basta uma).

### 8.2 SetValue — preencher/limpar campos automaticamente

A chave `setvalue` é uma lista de regras que, quando as condições se cumprem,
**escrevem** ou **limpam** o valor de outras colunas (`target`). As colunas-alvo também
são verificadas (senão: **erro**).

```json
"nacionalidade": {
  "attribute_kind": ["select"],
  "name": "Nacionalidade",
  "options": ["Portugal", "Brasil", "Outra"],
  "setvalue": [
    {
      "conditions_and": [ { "column": "nacionalidade", "value": ["Portugal", "Brasil"] } ],
      "actions": [
        { "target": "lingua", "action": "set", "value": "Português" },
        { "target": "notas",  "action": "clear" }
      ]
    }
  ]
}
```

`action` é `"set"` (usa `value`) ou `"clear"`. O `target` pode ser uma coluna desta
Relation; em modelos com lookups, o efeito pode propagar-se a valores trazidos de outras
entidades.

---

## 9. Labels, prefixos/sufixos e traduções (i18n)

A aplicação suporta **seis línguas principais**: `pt`, `en`, `es`, `fr`, `it`, `de`
(o `title` e os valores i18n aceitam ainda outras línguas).

O **título** da Relation deve ser um objeto i18n:

```json
"title": { "pt": "Livros", "en": "Books", "es": "Libros", "fr": "Livres", "it": "Libri", "de": "Bücher" }
```

Numa coluna, o rótulo e a decoração controlam-se assim:

```json
"preco": {
  "attribute_kind": ["number"],
  "name": "Preço",
  "show_label": true,
  "label_prefix": "💶",
  "prefix": "€",
  "suffix": ",00",
  "description": "Preço de venda ao público"
}
```

- `name` / `display_name` — o rótulo legível.
- `label_prefix` / `label_suffix` — texto/ícone junto ao rótulo.
- `prefix` / `suffix` — texto colado ao **valor** (ex.: `€`, `%`).
- `show_label`, `show_description`, `label_field_orientation` — disposição do rótulo.

Para textos multilingues dentro dos dados, existe o tipo `i18n` (Apêndice B), cujo valor
é um objeto por língua, tal como o `title`.

---

## 10. Associações, pointer e herança IS-A

### 10.1 Associação (bidirecional)

Uma **associação** liga registos de uma Relation a registos de outra. As associações são
**bidirecionais**: se A aponta para B, **B tem de apontar de volta para A**. O validador
verifica isto e, se faltar o regresso, devolve um **erro**.

```json
"autor": {
  "attribute_kind": ["association"],
  "name": "Autor",
  "association": {
    "cardinality_min": 0,
    "cardinality_max": 1,
    "counterparts": [
      { "counterpart_entity": "autor", "counterpart_association_att": "livros" }
    ]
  }
}
```

Do **outro lado** (na Relation `autor`) tem de existir a contraparte:

```json
"livros": {
  "attribute_kind": ["association"],
  "name": "Livros",
  "association": {
    "cardinality_min": 0,
    "cardinality_max": null,
    "counterparts": [
      { "counterpart_entity": "livro", "counterpart_association_att": "autor" }
    ]
  }
}
```

- `counterpart_entity` — o **`name`** da Relation do outro lado.
- `counterpart_association_att` — a **coluna de associação** no outro lado que aponta de volta.
- `cardinality_min` / `cardinality_max` — quantos registos podem ser ligados (`null` = sem limite). Use `max: 1` para 1:1 ou N:1, `max: null` para 1:N ou N:N.

Checklist de uma associação correta:

1. A coluna tem `attribute_kind: ["association"]`.
2. Tem `association.counterparts` com pelo menos um item (senão: **aviso**).
3. Cada contraparte tem `counterpart_entity` **e** `counterpart_association_att` (senão: **erro**).
4. A Relation indicada em `counterpart_entity` existe no modelo enviado (senão: **aviso** — ver secção 15).
5. A coluna do outro lado existe, é uma associação, e aponta de volta para esta (senão: **erro**).

> **Filtros opcionais:** dentro de `association` pode existir `filters`, onde cada
> entrada é `{ "type": "values", "values": [...] }` ou
> `{ "type": "criteria", "criteria": { ... } }`. Outros formatos geram aviso.

### 10.2 Pointer (unidirecional)

Um `pointer` é uma referência **só num sentido** (não exige contraparte). Útil quando não
quer (ou não pode) manter o regresso do outro lado:

```json
"editora": {
  "attribute_kind": ["pointer"],
  "name": "Editora",
  "pointer": {
    "targets": [ { "target_entity": "editora" } ],
    "cardinality_min": 0,
    "cardinality_max": 1
  }
}
```

### 10.3 Herança IS-A (1:1 com a entidade-pai)

A herança **IS-A** diz que "um `autor` **é uma** `pessoa`". O registo filho fica ligado
1:1 a um registo na entidade-pai, partilhando um identificador escondido `_instance_id`.
Ativa-se em `rel_options` e exige uma coluna `is_a` cujo `default_value` é o `name` da
entidade-pai:

```json
"rel_options": {
  "show_is_a": true,
  "is_a_column": "is_a",
  "can_be_column": "can_be"
},
"columns": {
  "id": "id",
  "_instance_id": { "attribute_kind": ["guid"], "name": "ID de instância", "visible_in_list": false },
  "is_a":  { "attribute_kind": ["text"], "name": "É um(a)", "default_value": "pessoa", "readonly": true },
  "can_be": { "attribute_kind": ["text"], "name": "Pode ser" }
}
```

Regras verificadas:

- A coluna `is_a` deve existir; se faltar → **aviso**.
- O `default_value` de `is_a` (a entidade-pai) deve existir no modelo; se faltar → **aviso**.
- Referenciar-se a si própria como pai → **erro**.
- A coluna `_instance_id` deve existir; se faltar → **aviso** (será criada automaticamente quando criar registos — surge como **informação**).
- Cada `_instance_id` do filho deve ter linha correspondente na entidade-pai (senão: **aviso** de "órfão"); `_instance_id` repetidos no filho → **erro**.

A entidade-pai (`pessoa`) é uma Relation normal que **também** tem uma coluna
`_instance_id`, partilhada com os filhos.

#### Testar Especializar no laboratório com uma dupla fictícia (via Parse & Display)

A ação **Especializar** no menu de linha da tabela (ou da folha de cálculo) exige que a
entidade-pai tenha `show_is_a: true` e que pelo menos uma entidade filha esteja **registada**
no laboratório e configurada reciprocamente (`can_be_children` no pai e `is_a_parent` no filho,
ou através da vista **Estrutura → Filhos Possíveis (Can Be)**).

Para experimentar **Especializar** sem depender de entidades reais do modelo, carregue uma
dupla fictícia sequencialmente usando **Parse & Display** (primeiro o filho, para ficar
registado em memória; depois o pai):

1. Cole o JSON da entidade-filho no editor e clique em **Parse & Display**:

```json
{
  "pot": "relation",
  "name": "lab_autor",
  "columns": {
    "id": "id",
    "nome": "string",
    "genero_literario": "string"
  },
  "rel_options": {
    "show_is_a": true,
    "is_a_parent": "lab_pessoa"
  },
  "items": []
}
```

2. Em seguida, cole o JSON da entidade-pai e clique novamente em **Parse & Display**:

```json
{
  "pot": "relation",
  "name": "lab_pessoa",
  "columns": {
    "id": "id",
    "nome": "string"
  },
  "rel_options": {
    "show_is_a": true,
    "can_be_children": ["lab_autor"]
  },
  "items": [
    [1, "Ana Silva"]
  ]
}
```

3. Abra o menu de linha da linha `Ana Silva` na tabela e clique em **Especializar**:
   - O seletor mostra `lab_autor`.
   - Ao confirmar, a coluna `_instance_id` é provisionada automaticamente no pai e no filho,
     criando o registo correspondente em `lab_autor` com o mesmo `_instance_id`.
   - Uma segunda tentativa sobre a mesma linha assinala `lab_autor ✓` e bloqueia duplicados.
   - Se carregar apenas o pai sem registar primeiro uma entidade filha (ou com
     `can_be_children` vazio / não registado), **Especializar** apresenta um aviso a indicar
     o pré-requisito de configurar uma entidade filha registada em **Estrutura**.

---

## 11. Campos calculados (derived)

Um campo **calculado** não é escrito à mão: o seu valor é **derivado** de outros. Há três
mecanismos.

### 11.1 Lookup — trazer um valor por travessia de associação

Já visto na secção 10: a coluna `lookup` mostra um valor que vive **noutra Relation**,
atravessando uma associação local.

```json
"autor_nome": {
  "attribute_kind": ["lookup"],
  "name": "Nome do autor",
  "lookup": { "path": "autor.nome", "editable": false }
}
```

- `path` tem o formato `coluna_de_associacao.campo_no_destino` (pode ter mais saltos:
  `coluna.outra_assoc.campo`).
- `editable: false` torna-o só de leitura.
- As regras de elegibilidade/anti-circularidade vivem em `lookup.eligibility` (secção 5).

### 11.2 Expressão — fórmula sobre outros campos

Uma coluna pode ser derivada de uma **fórmula** (árvore de nós de expressão — secção 4.7).
Marca-se com `derived: true` e a fórmula em `expression`:

```json
"preco_total": {
  "attribute_kind": ["number"],
  "name": "Preço com IVA",
  "readonly": true,
  "derived": true,
  "expression": {
    "kind": "multiplication",
    "terms": [
      { "kind": "variable", "name": "preco" },
      { "kind": "addition", "terms": [
        { "kind": "constant", "value": 1 },
        { "kind": "variable", "name": "taxa_iva" }
      ] }
    ]
  }
}
```

> As chaves `derived`/`expression`/`formula` não constam da lista de chaves "conhecidas"
> do Apêndice C, por isso o validador assinala-as como **informação** (não erro nem
> aviso). São reconhecidas pelo motor de campos calculados da aplicação. Nos `items`,
> deixe a célula derivada **vazia** (`null`) — é recalculada automaticamente.

### 11.3 Contagens de hierarquia

Quando a Relation está em árvore (`rel_options.show_hierarchy`), pode contar
descendentes usando as colunas configuradas em `rel_options` (`hierarchy_column`,
`hierarchy_childs_column`). A coluna de contagem é tratada como derivada (deixe-a vazia
nos dados).

---

## 12. Camada epistémica DataPot

A aplicação pode tratar cada atributo como um **datapot** — uma camada que regista não só
*o valor*, mas *o que se sabe* sobre ele: quando vale (temporal), o que é objetivo, o que
diferentes atores acreditam/dizem, e a justificação. Para quem **modela**, isto resume-se
a **ligar flags** na coluna; o comportamento é tratado pela aplicação.

| Flag (chave da coluna) | Significado para quem modela |
|---|---|
| `datapot_show_attribute_details` | Mostra o painel de detalhes epistémicos do atributo. |
| `datapot_temporal` | O valor tem validade no tempo (linha temporal por atributo: início/fim). |
| `datapot_objective` | Regista a dimensão objetiva (o facto em si). |
| `datapot_subjective` | Regista quem **diz/acredita/sabe** o valor (atores). |
| `datapot_subjective_fuzzy_belief` | Crença difusa (graus de verdade/falsidade), não só sim/não. |
| `datapot_subjective_justified` | Guarda a **justificação** (em árvore) da crença. |
| `datapot_subjective_justified_fuzzy_belief` | Combina justificação **e** crença difusa. |

Exemplo:

```json
"notas": {
  "attribute_kind": ["textarea"],
  "name": "Notas editoriais",
  "datapot_temporal": true,
  "datapot_subjective": true,
  "datapot_subjective_fuzzy_belief": true
}
```

> O plano de referência desta camada está em `docs/datapot-epistemic-layer-master-plan.md`.
> Para a autoria, basta marcar as flags acima — todas constam do Apêndice C.

---

## 13. Apresentação: vistas, visibilidade, formatação, formulário em papel

`rel_options` controla **como** a Relation é apresentada. Todas as chaves são opcionais; o
que não indicar usa o valor por omissão. As mais úteis:

| Chave | Para quê |
|---|---|
| `editable` | Permite editar os dados na interface. |
| `show_id` | Mostra/esconde a coluna `id`. |
| `general_view_options` | Vistas disponíveis (`["Table","Cards","Agenda","Pivot","Analysis","Saved"]`). **Array** (senão: erro). |
| `general_line_options` | Ações por linha (`["View","Edit","Delete","Paper Form"]`). **Array**. |
| `general_always_visible_options` | Ações sempre visíveis (inclui `"Paper Form"`, `"Import from File"`…). **Array**. |
| `general_multi_options` | Ações sobre várias linhas. **Array**. |
| `show_hierarchy` + `hierarchy_show_column` | Apresentação em árvore. A coluna indicada **tem de existir** (senão: erro). |
| `show_is_a` | Ativa herança entre entidades (secção 10.3). |
| `formatting` | Formatação condicional (regras de cor/estilo por valor). |
| `order` | Ordenação manual (arrastar): `{ "DragDrop_Order": true, "Coluna_Order": "order" }`. |

**Vistas** (valores de `general_view_options`): `Table` (tabela), `Cards` (cartões),
`Agenda` (calendário), `Pivot` (tabela dinâmica), `Analysis` (análise), `Saved`
(vistas guardadas).

**Visibilidade por ecrã (na coluna):** os `visible_in_*` controlam onde cada coluna
aparece — `visible_in_list`, `visible_in_new`, `visible_in_edit`, `visible_in_view`,
`visible_in_advanced_search`, `visible_in_export_csv`, etc. (lista no Apêndice C). Útil,
por exemplo, para esconder `_instance_id` em todo o lado.

**Formulário em papel:** `"Paper Form"` (em `general_line_options` /
`general_always_visible_options`) gera uma versão imprimível do registo; combina com os
`visible_in_*` para escolher o que sai no papel.

**Importação:** `"Import from File"` (em `general_always_visible_options`) permite carregar
dados de ficheiro para a Relation.

A tabela completa, com **todos** os valores por omissão, está no **Apêndice D**.

---

## 14. Os dados (items)

`items` é um array de linhas. **Cada linha é um array** com **exatamente o mesmo número
de valores que o número de colunas**, e **pela mesma ordem**.

```json
"columns": { "id": "id", "titulo": "string", "ano": "int" },
"items": [
  ["1", "Os Maias", 1888],
  ["2", "A Relíquia", 1887]
]
```

Regras verificadas pelo validador:

- Se uma linha não for um array → **erro**.
- Se o número de valores não bater com o número de colunas → **erro**.
- Em colunas `int`/`float`/`range` com valor não numérico → **aviso**.
- Em colunas `boolean` com valor que não seja `true/false/0/1` → **aviso**.
- IDs repetidos na coluna `id` → **erro**.
- Células vazias (`null`, `""`) são ignoradas — é assim que se deixa um campo por preencher
  (e é o que se faz nas colunas **derivadas** e nos contentores `group`/`tabsheet`).

### Valores de associação nos dados

Numa célula de coluna de associação, o valor é uma **mini-Relation** que regista as
ligações:

```json
{
  "pot": "relation",
  "name": "",
  "columns": { "id": "id", "entity": "string", "foreign_key": "string" },
  "rel_options": { "editable": false },
  "items": [ ["-1", "livro", "1"] ]
}
```

Cada linha diz "ligado à `entity` X, registo de `foreign_key` Y". Sem ligação, use `null`.

### Valores multi-kind nos dados

Numa coluna com vários tipos (secção 5), a célula é um objeto com o valor por tipo, ex.:
`{ "text": "brochura" }`. Pode também ser `null`.

---

## 15. Validar o seu modelo (endpoint HTTP)

O servidor expõe um endereço que corre **exatamente a mesma verificação de integridade**
que a aplicação usa internamente (não há regras duplicadas) e devolve o resultado
**em português**.

- **Método:** `POST`
- **Endereço:** `/api/validate`
- **Cabeçalho:** `Content-Type: application/json`
- **Corpo:** o seu modelo. Aceita qualquer destes formatos:
  - uma única Relation: `{ "pot": "relation", ... }`
  - embrulhada: `{ "relation": { ... } }`
  - várias: `{ "relations": [ { ... }, { ... } ] }`
  - um array simples: `[ { ... }, { ... } ]`

Exemplo com `curl`:

```bash
curl -X POST http://localhost:5000/api/validate \
  -H 'Content-Type: application/json' \
  --data-binary @docs/exemplo-modelo-completo.json
```

Exemplo de resposta (resumida):

```json
{
  "valido": true,
  "resumo": { "relacoes": 4, "erros": 0, "avisos": 0, "informacoes": 10 },
  "relacoes": [
    { "nome": "livro", "valido": true, "erros": [], "avisos": [], "informacoes": [ { "caminho": "root", "mensagem": "..." } ] }
  ]
}
```

> **Envie as Relations que você criou — as entidades partilhadas já são conhecidas.**
> O validador constrói o universo de entidades começando pelo **catálogo de entidades
> incorporadas** que a aplicação já traz (entidades CDM applicationCommon como `account`
> ou `contact`, entidades de demonstração como `product`, e as entidades schema.org como
> `Person`) e só depois sobrepõe as Relations que você enviou. Assim, se uma associação
> ou herança apontar para uma dessas entidades partilhadas, ela é **reconhecida** (sem o
> antigo aviso "entidade não encontrada") e a bidirecionalidade continua a ser verificada
> contra ela — **sem precisar de a reenviar**.
>
> **As suas Relations têm sempre prioridade.** Se enviar uma Relation com o mesmo `name`
> de uma entidade incorporada, é a sua versão que é usada na validação (pode assim
> redefinir/estender uma entidade partilhada).
>
> **Continue a enviar o modelo inteiro de uma vez** para as suas próprias Relations: as
> associações entre Relations que você criou (incluindo o "regresso" bidirecional) só
> podem ser verificadas até ao fim se **todas** forem enviadas no mesmo pedido. Se
> referenciar uma Relation **sua** que não incluiu, obtém um **aviso** "entidade não
> encontrada" (não um erro).
>
> **Para desativar a fusão do catálogo incorporado**, junte `"incluirEntidadesBuiltin":
> false` (ou o alias em inglês `"includeBuiltins": false`) ao corpo do pedido — por
> exemplo `{ "incluirEntidadesBuiltin": false, "relations": [ ... ] }`. Nesse modo, só as
> Relations enviadas contam como universo e referências a entidades incorporadas voltam a
> gerar o aviso "entidade não encontrada". (Um corpo em array simples não tem onde colocar
> esta opção, por isso funde sempre o catálogo.)

---

## 16. Erros, avisos e informações: como ler o resultado

A resposta é um JSON com esta forma:

```json
{
  "valido": true,
  "resumo": { "relacoes": 2, "erros": 0, "avisos": 1, "informacoes": 3 },
  "relacoes": [
    {
      "nome": "livro",
      "valido": true,
      "erros": [],
      "avisos": [ { "caminho": "root", "mensagem": "..." } ],
      "informacoes": [ { "caminho": "root", "mensagem": "..." } ]
    }
  ]
}
```

Como interpretar:

- **`valido`** (no topo) é `true` **apenas quando não há nenhum erro** em todo o modelo.
  Avisos e informações **não** tornam o modelo inválido.
- **`erros`** (🔴 correções obrigatórias) — `pot` errado, linha com tamanho errado,
  associação sem regresso, IDs repetidos, condição/`target` que refere coluna inexistente,
  opção de vista que devia ser array, etc.
- **`avisos`** (🟡 recomendações) — coluna sem `id`, valor de tipo inesperado, chave
  desconhecida, entidade referenciada não incluída no pedido, herança sem coluna `is_a`, etc.
- **`informacoes`** (🔵 confirmações) — contagem de registos/colunas, nota de que
  `_instance_id` será criado automaticamente, chaves de campos calculados (`derived`/
  `expression`), etc.
- **`caminho`** localiza o problema (ex.: `root → registo #2 → "ano"`).

Se enviar um pedido sem nenhuma Relation, a resposta tem `valido: false` e um campo
`mensagem` a explicar os formatos aceites.

---

## 17. Ficheiros de apoio

Na pasta `docs/` encontra, a acompanhar este guia:

| Ficheiro | O que é |
|---|---|
| `relation.schema.json` | **JSON Schema** (Draft 2020-12) da estrutura de uma Relation. Pode ligá-lo ao seu editor para obter ajuda e validação enquanto escreve. |
| `template-relation-comentado.jsonc` | **Modelo comentado**: uma Relation de raiz com comentários a explicar cada campo. Copie e adapte. |
| `exemplo-modelo-completo.json` | **Exemplo ponta-a-ponta**: quatro Relations interligadas (`pessoa`, `autor`, `editora`, `livro`) com herança IS-A, associação bidirecional, pointer, lookup, campo calculado, grupos/contentores, validações, multi-kind, showhide/setvalue, flags DataPot e i18n. Validado pelo endpoint (0 erros, 0 avisos). |

> O JSON Schema cobre a **forma** do JSON. O endpoint `/api/validate` vai **mais longe**:
> verifica regras que o Schema não consegue exprimir (bidirecionalidade de associações,
> IDs únicos, coerência de hierarquia e herança, colunas referidas em showhide/setvalue,
> etc.). Use os dois em conjunto.

---

## 18. Apêndices de referência

Os apêndices seguintes são gerados a partir das **fontes canónicas** do código, para
que nunca divirjam da realidade da aplicação.

### Apêndice A — Tipos de coluna em texto simples (`KNOWN_COLUMN_KINDS`)

São 151 tipos aceites quando a coluna é definida como uma simples string (ex.: `"idade": "int"`). Fonte canónica: `KNOWN_COLUMN_KINDS` em `client/src/data/integrity.js`.

`id`, `string`, `int`, `float`, `boolean`, `textarea`, `relation`, `date`, `datetime`, `time`, `select`, `password`, `email`, `tel`, `url`, `search`, `color`, `radio`, `file`, `multi_text`, `multi_string`, `multi_int`, `multi_float`, `multi_boolean`, `multi_date`, `multi_datetime`, `multi_time`, `multi_select`, `multi_textarea`, `multi_email`, `multi_tel`, `multi_url`, `multi_color`, `multi_search`, `guid`, `ulid`, `credit_card`, `bank_account`, `isbn`, `regular_expression`, `fid`, `code`, `object`, `set`, `bag`, `tuple`, `sequence`, `variable`, `constant`, `addition`, `subtraction`, `multiplication`, `division`, `exponentiation`, `square_root`, `nth_root`, `modulus`, `negation_sign`, `sine`, `cosine`, `tangent`, `arcsine`, `arccosine`, `arctangent`, `cosecant`, `secant`, `cotangent`, `arccosecant`, `arcsecant`, `arccotangent`, `sinh`, `cosh`, `tanh`, `coth`, `sech`, `csch`, `arcsinh`, `arccosh`, `arctanh`, `arccoth`, `arcsech`, `arccsch`, `natural_log`, `logarithm`, `derivative`, `integral`, `summation`, `product_op`, `factorial`, `parentheses`, `equals`, `not_equals`, `greater_than`, `less_than`, `greater_or_equal`, `less_or_equal`, `not`, `and`, `or`, `xor`, `implies`, `equivalent`, `belongs_to`, `not_belongs_to`, `contained_in`, `not_contained_in`, `strictly_contained_in`, `not_strictly_contained_in`, `contains`, `strictly_contains`, `universal_quantifier`, `existential_quantifier`, `monomial`, `polynomial`, `floor`, `ceiling`, `min`, `max`, `gcd`, `lcm`, `binomial_coefficient`, `percentage`, `union_set`, `intersection_set`, `set_difference`, `complement`, `cartesian_product`, `power_set`, `cardinality`, `empty_set`, `interval`, `function_application`, `function_definition`, `composition`, `partial_derivative`, `limit`, `vector`, `matrix`, `determinant`, `transpose`, `dot_product`, `cross_product`, `nand`, `nor`, `tautology`, `contradiction`, `unique_existence`, `pi`, `euler_number`, `imaginary_unit`, `number_set`

### Apêndice B — Tipos de atributo (`attribute_kind`)

São 60 tipos aceites no array `attribute_kind` de uma coluna-objeto. Fonte canónica: `KNOWN_ATTRIBUTE_KINDS_LOOK_AND_BEHAVE` em `client/src/data/integrity.js`.

`text`, `checkbox`, `color`, `date`, `number`, `password`, `media`, `radio_button`, `association`, `search`, `select`, `textarea`, `range`, `button`, `file`, `gps`, `html`, `lookup`, `pointer`, `multi_text`, `multi_string`, `multi_int`, `multi_float`, `multi_boolean`, `multi_date`, `multi_datetime`, `multi_time`, `multi_select`, `multi_textarea`, `multi_email`, `multi_tel`, `multi_url`, `multi_color`, `multi_search`, `qr_code`, `tabsheet`, `accordion`, `object`, `group`, `bundle`, `set`, `bag`, `tuple`, `sequence`, `email`, `tel`, `url`, `i18n`, `created_by`, `last_modified_by`, `created_when`, `last_modified_when`, `guid`, `ulid`, `credit_card`, `bank_account`, `isbn`, `regular_expression`, `fid`, `code`

### Apêndice C — Chaves válidas de uma coluna-objeto (`KNOWN_ATT_KEYS`)

São 109 chaves reconhecidas dentro de uma coluna-objeto. Chaves desconhecidas geram uma informação/aviso, não um erro. Fonte canónica: `KNOWN_ATT_KEYS` em `client/src/data/integrity.js`.

`attribute_kind`, `name`, `short_name`, `association`, `lookup`, `pointer`, `range`, `date`, `label`, `field_decoration`, `validation`, `visibility`, `readonly`, `layout`, `new_fast`, `kind`, `display_name`, `multiple`, `entity`, `entity_as`, `visible`, `autocomplete`, `save_to_database`, `display_orientation`, `label_field_orientation`, `show_label`, `label_prefix`, `label_suffix`, `show_description`, `description`, `interface_width`, `mandatory`, `recommended`, `prefix`, `suffix`, `class`, `datapot_show_attribute_details`, `datapot_temporal`, `datapot_objective`, `datapot_subjective`, `calendar`, `min_unit`, `max_unit`, `datapot_subjective_fuzzy_belief`, `datapot_subjective_justified`, `datapot_subjective_justified_fuzzy_belief`, `visible_in_edit`, `visible_in_new`, `visible_in_view`, `visible_in_list`, `visible_in_delete`, `visible_in_copy`, `visible_in_advanced_search`, `visible_in_multi_copy`, `visible_in_multi_delete`, `visible_in_multi_view`, `visible_in_multi_edit`, `visible_in_multi_merge`, `visible_in_multi_group_edit`, `visible_in_export_csv`, `visible_in_export_pdf`, `visible_in_export_excel`, `cardinality_min`, `cardinality_max`, `counterparts`, `counterpart_display_atts`, `counterpart_visible_columns`, `_active_kind`, `options`, `unique_in_relation`, `unique_in_multiple`, `validation_regex`, `options_source`, `default_value`, `length_max`, `length_min`, `demo_data_use_ai`, `demo_data_relevant_attributes`, `demo_data_skip`, `demo_data_fn`, `demo_data_distributions`, `validations`, `conditions`, `number`, `group`, `tabsheet`, `accordion`, `object`, `html`, `button`, `qr_code`, `gps`, `credit_card`, `bank_account`, `regexp`, `guid`, `ulid`, `fid`, `isbn_sites`, `code`, `in_group`, `filters`, `allow_new`, `allow_new_fast`, `showhide`, `setvalue`, `multikind`, `element_kind`, `bundle`

### Apêndice D — Opções de apresentação (`rel_options`)

São 44 chaves reconhecidas em `rel_options` (mais `uiState`, de estado transitório). A tabela mostra cada chave e o seu valor por omissão. Fonte canónica: `DEFAULT_REL_OPTIONS` em `client/src/core/constants.js`.

| Chave | Valor por omissão |
|---|---|
| `editable` | `false` |
| `show_multicheck` | `false` |
| `show_natural_order` | `false` |
| `show_id` | `true` |
| `show_column_kind` | `true` |
| `show_stats` | `true` |
| `show_hierarchy` | `false` |
| `hierarchy_column` | `"parent"` |
| `hierarchy_childs_column` | `"childs"` |
| `hierarchy_show_column` | `""` |
| `hierarchy_root_value` | `""` |
| `hierarchy_initial_value` | `null` |
| `show_is_a` | `false` |
| `is_a_column` | `"is_a"` |
| `can_be_column` | `"can_be"` |
| `show_templates` | `false` |
| `cardinality_min` | `0` |
| `cardinality_max` | `null` |
| `single_item_mode` | `"dialog"` |
| `label_field_top_down` | `true` |
| `OnDoubleClickAction` | `"view"` |
| `general_view_options` | `["Table","Cards","Agenda","Pivot","Analysis","AI","Saved","Structure"]` |
| `general_always_visible_options` | `["New","New Fast","Advanced Search","Paper Form","Import from File","Export to file","Template Enter","Template Exit","Template Apply","Give Feedback","Lessons"]` |
| `general_superadmin_options` | `["Integrity Check","Superadmin Menu","Schema Menu","CDM Menu","Output State","Output State Full","Select One","Select Many","Choose Many","Remove Duplicates","Relation JSON","Generate Demo Data"]` |
| `general_line_options` | `["View","Edit","Copy","New","New Fast","Delete","Paper Form"]` |
| `general_multi_options` | `["Invert Page","Invert All","Remove Checked","Remove Unchecked","Multi View","Multi Edit","Multi Copy","Multi Delete","Group Edit","Merge"]` |
| `show_filter_comparison` | `true` |
| `show_filter_criteria` | `true` |
| `show_filter_topn` | `true` |
| `show_filter_outliers` | `true` |
| `show_binning` | `true` |
| `show_derived_columns` | `true` |
| `show_cartesian_product` | `true` |
| `show_formatting` | `true` |
| `show_groupby` | `true` |
| `kind_specific` | `true` |
| `columns_visible` | `null` |
| `sortCriteria` | `[]` |
| `filters` | `{}` |
| `formatting` | `{}` |
| `groupByColumns` | `[]` |
| `unique_candidate_keys` | `[]` |
| `order` | `{"DragDrop_Order":true,"Coluna_Order":"order"}` |
| `drill_down_rel_options` | `null` |

### Apêndice E — Mapa `attribute_kind` → tipo concreto (`ATT_KIND_MAP`)

Quando um `attribute_kind` é resolvido para o seu tipo de dados concreto, é usado este mapa. A maioria mapeia para si próprio; abaixo listam-se apenas os casos em que o destino difere da origem. Fonte canónica: `ATT_KIND_MAP` em `client/src/core/constants.js`.

| `attribute_kind` | tipo concreto |
|---|---|
| `text` | `string` |
| `checkbox` | `boolean` |
| `media` | `file` |
| `radio_button` | `radio` |
| `association` | `relation` |
| `created_by` | `string` |
| `last_modified_by` | `string` |
| `created_when` | `string` |
| `last_modified_when` | `string` |

### Apêndice F — Chaves de topo de uma Relation (`KNOWN_RELATION_KEYS`)

Fonte canónica: `KNOWN_RELATION_KEYS` em `client/src/data/integrity.js`.

`pot`, `name`, `guid`, `columns`, `items`, `options`, `rel_options`, `saved`, `log`, `title`, `template_items`
