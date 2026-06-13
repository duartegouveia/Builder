/**
 * @file relation-basics.js — Topic: introduction to the Relation Builder.
 *
 * Lens placement: interface = Relation Builder, level = beginner,
 * features = table + filter. Published as FOUR method-variant decks
 * (demonstrativo / expositivo / desafio / grupo), all sharing one curated
 * "products" live example. This file is the gold-standard template for the other
 * topic files. See {@link module:material/decks/_method} for the method factory and
 * {@link module:material/content-registry} for the deck schema.
 *
 * @module material/decks/relation-basics
 */

import { buildTopicDecks } from './_method.js';
import { dataTable, sortFilter, tableChallenge, tableTeam } from './_illustrations.js';

/** Shared topic definition (same for all four methods). */
const BASE = {
  id: 'relation-basics',
  interface: 'relation',
  level: 'iniciacao',
  features: ['table', 'filter'],
  title: { pt: 'Conhecer o Relation Builder', en: 'Meet the Relation Builder' },
  subtitle: {
    pt: 'Uma volta guiada pela tabela de dados.',
    en: 'A guided tour of the data table.',
  },
  example: {
    tool: 'relation',
    label: { pt: 'Abrir relação de produtos', en: 'Open products relation' },
    relation: {
      pot: 'relation',
      name: 'material_products',
      title: { pt: 'Produtos (exemplo)', en: 'Products (sample)' },
      columns: {
        id: 'id',
        name: { attribute_kind: ['text'], name: { pt: 'Nome', en: 'Name' }, mandatory: true },
        category: { attribute_kind: ['text'], name: { pt: 'Categoria', en: 'Category' } },
        price: { attribute_kind: ['float'], name: { pt: 'Preço', en: 'Price' } },
        in_stock: { attribute_kind: ['boolean'], name: { pt: 'Em stock', en: 'In stock' } },
      },
      items: [
        [1, 'Caderno A5', 'Papelaria', 3.5, true],
        [2, 'Caneta gel', 'Papelaria', 1.2, true],
        [3, 'Mochila', 'Acessórios', 24.9, false],
        [4, 'Garrafa térmica', 'Acessórios', 12.0, true],
        [5, 'Calculadora', 'Eletrónica', 9.99, true],
        [6, 'Auscultadores', 'Eletrónica', 19.5, false],
      ],
    },
  },
};

/* ----------------------------------------------------------- Method content */

const demonstrativo = {
  estimatedMinutes: 10,
  subtitle: {
    pt: 'Demonstração ao vivo: o formador mostra cada passo na tabela.',
    en: 'Live demo: the trainer shows each step in the table.',
  },
  handout: {
    pt: [
      'O Relation Builder organiza dados em linhas e colunas tipadas.',
      'Cada coluna tem um tipo (texto, número, booleano, data, …).',
      'Pode ordenar, filtrar e agrupar a partir do cabeçalho da coluna.',
      'Acompanhe na relação de produtos enquanto o formador demonstra.',
    ],
    en: [
      'The Relation Builder organises data into typed rows and columns.',
      'Each column has a type (text, number, boolean, date, …).',
      'Sort, filter and group from the column header.',
      'Follow along in the products relation while the trainer demonstrates.',
    ],
  },
  slides: [
    {
      id: 'intro',
      title: { pt: 'O que é o Relation Builder?', en: 'What is the Relation Builder?' },
      body: {
        pt: 'É uma ferramenta para criar e manipular tabelas de dados ricas — semelhante a uma folha de cálculo, mas com colunas fortemente tipadas.',
        en: 'A tool to build and manipulate rich data tables — like a spreadsheet, but with strongly-typed columns.',
      },
      notes: {
        pt: 'Comece por situar a ferramenta no dia a dia do público antes de entrar em detalhes.',
        en: 'Start by relating the tool to the audience’s daily work before going into detail.',
      },
      method: { pt: 'Abra a relação de produtos do exemplo e mostre a tabela real.', en: 'Open the sample products relation and show the real table.' },
      image: {
        svg: dataTable,
        alt: { pt: 'Tabela com cabeçalho e linhas de dados tipados.', en: 'Table with a header and rows of typed data.' },
        caption: { pt: 'Dados em linhas e colunas tipadas.', en: 'Data in typed rows and columns.' },
      },
      seconds: 60,
    },
    {
      id: 'rows-columns',
      title: { pt: 'Linhas e colunas', en: 'Rows and columns' },
      body: [
        { pt: 'Cada linha é um registo (por exemplo, um produto).', en: 'Each row is a record (for example, a product).' },
        { pt: 'Cada coluna é um atributo desse registo.', en: 'Each column is an attribute of that record.' },
        { pt: 'A coluna "id" identifica cada registo de forma única.', en: 'The "id" column uniquely identifies each record.' },
      ],
      notes: {
        pt: 'Aponte para uma linha e leia os seus valores coluna a coluna.',
        en: 'Point to one row and read its values column by column.',
      },
      method: { pt: 'Acrescente um novo produto ao vivo para mostrar a criação de registos.', en: 'Add a new product live to show record creation.' },
      seconds: 90,
    },
    {
      id: 'types',
      title: { pt: 'Tipos de coluna', en: 'Column types' },
      body: [
        { pt: 'Texto para nomes e categorias.', en: 'Text for names and categories.' },
        { pt: 'Número para preços e quantidades.', en: 'Number for prices and quantities.' },
        { pt: 'Booleano para sim/não (em stock?).', en: 'Boolean for yes/no (in stock?).' },
      ],
      notes: {
        pt: 'Os tipos garantem validação automática dos valores.',
        en: 'Types provide automatic validation of values.',
      },
      method: { pt: 'Tente escrever texto no preço e mostre a validação a recusar.', en: 'Try typing text in the price and show the validation rejecting it.' },
      seconds: 90,
    },
    {
      id: 'filter',
      title: { pt: 'Ordenar e filtrar', en: 'Sort and filter' },
      body: [
        { pt: 'Clique no cabeçalho de uma coluna para abrir o menu.', en: 'Click a column header to open its menu.' },
        { pt: 'Ordene por preço, do mais barato ao mais caro.', en: 'Sort by price, cheapest to most expensive.' },
        { pt: 'Filtre apenas os produtos em stock.', en: 'Filter only products in stock.' },
      ],
      notes: {
        pt: 'Mostre o filtro "Em stock = verdadeiro" ao vivo.',
        en: 'Show the "In stock = true" filter live.',
      },
      method: { pt: 'Combine ordenação + filtro e comente o resultado em voz alta.', en: 'Combine sort + filter and narrate the result out loud.' },
      image: {
        svg: sortFilter,
        alt: { pt: 'Barras ordenadas ao lado de um funil de filtragem.', en: 'Sorted bars next to a filtering funnel.' },
        caption: { pt: 'Ordenar reorganiza; filtrar reduz ao que interessa.', en: 'Sorting reorders; filtering narrows to what matters.' },
      },
      seconds: 90,
    },
    {
      id: 'recap',
      title: { pt: 'Resumo', en: 'Recap' },
      body: [
        { pt: 'Dados tipados em linhas e colunas.', en: 'Typed data in rows and columns.' },
        { pt: 'Ordenar, filtrar e agrupar a partir do cabeçalho.', en: 'Sort, filter and group from the header.' },
        { pt: 'Experimente abrir o exemplo e explorar os filtros.', en: 'Try opening the example and exploring the filters.' },
      ],
      notes: {
        pt: 'Convide o público a abrir o exemplo logo após a apresentação.',
        en: 'Invite the audience to open the example right after the talk.',
      },
      seconds: 30,
    },
  ],
};

const expositivo = {
  estimatedMinutes: 10,
  subtitle: {
    pt: 'Visão geral rápida, em formato de exposição.',
    en: 'A quick lecture-style overview.',
  },
  handout: {
    pt: [
      'Relation Builder = tabelas de dados com colunas tipadas.',
      'Linha = registo; coluna = atributo; "id" = chave única.',
      'Tipos (texto, número, booleano) validam os valores automaticamente.',
      'Ordenação e filtros vivem no cabeçalho de cada coluna.',
    ],
    en: [
      'Relation Builder = data tables with typed columns.',
      'Row = record; column = attribute; "id" = unique key.',
      'Types (text, number, boolean) validate values automatically.',
      'Sorting and filters live in each column header.',
    ],
  },
  slides: [
    {
      id: 'overview',
      title: { pt: 'O essencial num minuto', en: 'The essentials in one minute' },
      body: [
        { pt: 'Uma tabela de dados com colunas fortemente tipadas.', en: 'A data table with strongly-typed columns.' },
        { pt: 'Linhas são registos; colunas são atributos.', en: 'Rows are records; columns are attributes.' },
        { pt: 'O "id" identifica cada registo.', en: 'The "id" identifies each record.' },
      ],
      notes: {
        pt: 'Fale de forma corrida; deixe os detalhes para o handout.',
        en: 'Speak in a flowing way; leave details for the handout.',
      },
      method: { pt: 'Exponha sem interagir com a ferramenta; ritmo rápido.', en: 'Present without interacting with the tool; keep the pace quick.' },
      image: {
        svg: dataTable,
        alt: { pt: 'Tabela com cabeçalho e linhas de dados tipados.', en: 'Table with a header and rows of typed data.' },
        caption: { pt: 'Linhas são registos; colunas são atributos tipados.', en: 'Rows are records; columns are typed attributes.' },
      },
      seconds: 60,
    },
    {
      id: 'types-and-filter',
      title: { pt: 'Tipos, ordenação e filtros', en: 'Types, sorting and filters' },
      body: [
        { pt: 'Cada tipo valida o que pode ser introduzido.', en: 'Each type validates what can be entered.' },
        { pt: 'O cabeçalho da coluna dá acesso a ordenar e filtrar.', en: 'The column header gives access to sort and filter.' },
      ],
      notes: {
        pt: 'Resuma sem demonstrar; mencione que há um exemplo para explorar.',
        en: 'Summarise without demonstrating; mention there is an example to explore.',
      },
      seconds: 60,
    },
    {
      id: 'recap',
      title: { pt: 'Para reter', en: 'Takeaways' },
      body: [
        { pt: 'Dados tipados, organizados em linhas e colunas.', en: 'Typed data organised in rows and columns.' },
        { pt: 'Ordenar e filtrar a partir do cabeçalho.', en: 'Sort and filter from the header.' },
      ],
      notes: {
        pt: 'Aponte para o exemplo como trabalho autónomo.',
        en: 'Point to the example as self-paced work.',
      },
      seconds: 30,
    },
  ],
};

const desafio = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Os formandos resolvem tarefas concretas na relação de produtos.',
    en: 'Learners solve concrete tasks in the products relation.',
  },
  handout: {
    pt: [
      'Abra a relação de produtos do exemplo.',
      'Desafio 1: ordene os produtos do mais caro para o mais barato.',
      'Desafio 2: filtre apenas os produtos fora de stock.',
      'Desafio 3: acrescente um produto novo respeitando os tipos.',
      'Confirme: quantos produtos da "Papelaria" estão em stock?',
    ],
    en: [
      'Open the sample products relation.',
      'Challenge 1: sort products from most to least expensive.',
      'Challenge 2: filter only out-of-stock products.',
      'Challenge 3: add a new product respecting the column types.',
      'Check: how many "Stationery" products are in stock?',
    ],
  },
  slides: [
    {
      id: 'setup',
      title: { pt: 'Preparação', en: 'Setup' },
      body: {
        pt: 'Abra a relação de produtos. Vai resolver pequenos desafios sozinho(a) e comparar resultados no fim.',
        en: 'Open the products relation. You will solve small challenges on your own and compare results at the end.',
      },
      notes: {
        pt: 'Garanta que todos abriram o exemplo antes de avançar.',
        en: 'Make sure everyone has opened the example before moving on.',
      },
      method: { pt: 'Distribua o desafio e circule a apoiar individualmente.', en: 'Hand out the challenge and circulate to support individually.' },
      seconds: 120,
    },
    {
      id: 'challenge-1',
      title: { pt: 'Desafio 1 — Ordenar', en: 'Challenge 1 — Sort' },
      body: [
        { pt: 'Ordene os produtos por preço, do mais caro ao mais barato.', en: 'Sort products by price, most to least expensive.' },
        { pt: 'Qual é o produto mais caro?', en: 'Which is the most expensive product?' },
      ],
      notes: {
        pt: 'Resposta: Mochila (24,90). Peça que confirmem entre si.',
        en: 'Answer: Backpack (24.90). Ask them to confirm with each other.',
      },
      image: {
        svg: tableChallenge,
        alt: { pt: 'Uma tabela tipada ao lado de uma bandeira de objetivo.', en: 'A typed table beside a goal flag.' },
        caption: { pt: 'Um desafio de cada vez, com objetivo claro.', en: 'One challenge at a time, with a clear goal.' },
      },
      seconds: 180,
    },
    {
      id: 'challenge-2',
      title: { pt: 'Desafio 2 — Filtrar', en: 'Challenge 2 — Filter' },
      body: [
        { pt: 'Filtre os produtos fora de stock.', en: 'Filter out-of-stock products.' },
        { pt: 'Quantos são? Quais as suas categorias?', en: 'How many are there? What are their categories?' },
      ],
      notes: {
        pt: 'Resposta: 2 (Mochila, Auscultadores).',
        en: 'Answer: 2 (Backpack, Headphones).',
      },
      seconds: 180,
    },
    {
      id: 'challenge-3',
      title: { pt: 'Desafio 3 — Criar', en: 'Challenge 3 — Create' },
      body: [
        { pt: 'Acrescente um produto novo com todos os campos.', en: 'Add a new product with every field.' },
        { pt: 'Tente um preço inválido e veja o que acontece.', en: 'Try an invalid price and see what happens.' },
      ],
      notes: {
        pt: 'Use o erro de validação como momento de aprendizagem.',
        en: 'Use the validation error as a teachable moment.',
      },
      seconds: 180,
    },
    {
      id: 'debrief',
      title: { pt: 'Discussão', en: 'Debrief' },
      body: {
        pt: 'Comparem respostas e dificuldades. O que foi mais fácil? O que correu mal?',
        en: 'Compare answers and difficulties. What was easiest? What went wrong?',
      },
      notes: {
        pt: 'Recolha 2-3 dúvidas comuns e responda a todos.',
        en: 'Collect 2-3 common doubts and answer them for everyone.',
      },
      seconds: 120,
    },
  ],
};

const grupo = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Em equipas, cada grupo apropria-se de uma parte da tabela.',
    en: 'In teams, each group takes ownership of part of the table.',
  },
  handout: {
    pt: [
      'Formem grupos de 3-4 pessoas.',
      'Papéis: Piloto (mexe na ferramenta), Navegador (lê a tarefa), Relator (apresenta).',
      'Cada grupo recebe uma categoria de produtos para analisar.',
      'Produzam: nº de produtos, preço médio e quantos em stock.',
      'Cada Relator apresenta as conclusões da sua categoria.',
    ],
    en: [
      'Form groups of 3-4 people.',
      'Roles: Pilot (drives the tool), Navigator (reads the task), Reporter (presents).',
      'Each group gets one product category to analyse.',
      'Produce: number of products, average price and how many in stock.',
      'Each Reporter presents their category’s findings.',
    ],
  },
  slides: [
    {
      id: 'teams',
      title: { pt: 'Formar equipas', en: 'Form teams' },
      body: [
        { pt: 'Grupos de 3-4 com papéis rotativos.', en: 'Groups of 3-4 with rotating roles.' },
        { pt: 'Piloto, Navegador e Relator.', en: 'Pilot, Navigator and Reporter.' },
      ],
      notes: {
        pt: 'Atribua categorias diferentes a cada grupo (Papelaria, Acessórios, Eletrónica).',
        en: 'Assign a different category to each group (Stationery, Accessories, Electronics).',
      },
      method: { pt: 'Defina papéis claros antes de abrir a ferramenta.', en: 'Set clear roles before opening the tool.' },
      image: {
        svg: tableTeam,
        alt: { pt: 'Três figuras sobre uma tabela dividida por categorias.', en: 'Three figures over a table split by category.' },
        caption: { pt: 'Piloto, Navegador e Relator em cada equipa.', en: 'Pilot, Navigator and Reporter in each team.' },
      },
      seconds: 120,
    },
    {
      id: 'task',
      title: { pt: 'A tarefa', en: 'The task' },
      body: [
        { pt: 'Filtrem pela vossa categoria.', en: 'Filter by your category.' },
        { pt: 'Contem produtos e calculem o preço médio.', en: 'Count products and compute the average price.' },
        { pt: 'Vejam quantos estão em stock.', en: 'See how many are in stock.' },
      ],
      notes: {
        pt: 'Circule pelos grupos e desbloqueie quem ficar preso.',
        en: 'Circulate among groups and unblock anyone stuck.',
      },
      seconds: 360,
    },
    {
      id: 'present',
      title: { pt: 'Apresentar', en: 'Present' },
      body: {
        pt: 'Cada Relator partilha as conclusões da sua categoria em 1 minuto.',
        en: 'Each Reporter shares their category’s findings in 1 minute.',
      },
      notes: {
        pt: 'Compare categorias no fim: qual tem o preço médio mais alto?',
        en: 'Compare categories at the end: which has the highest average price?',
      },
      seconds: 240,
    },
    {
      id: 'wrap',
      title: { pt: 'Síntese', en: 'Wrap-up' },
      body: {
        pt: 'Juntos, construímos uma visão completa da tabela a partir das partes de cada grupo.',
        en: 'Together, we built a full picture of the table from each group’s part.',
      },
      notes: {
        pt: 'Ligue a atividade ao valor de filtrar e agrupar dados.',
        en: 'Tie the activity to the value of filtering and grouping data.',
      },
      seconds: 60,
    },
  ],
};

/** @type {object[]} The four method-variant decks for this topic. */
export const RELATION_BASICS_DECKS = buildTopicDecks(BASE, {
  demonstrativo,
  expositivo,
  desafio,
  grupo,
});
