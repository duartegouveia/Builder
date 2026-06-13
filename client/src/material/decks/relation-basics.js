/**
 * @file relation-basics.js — Sample deck: introduction to the Relation Builder.
 *
 * Primary lens: interface (Relation Builder). Level: beginner.
 * Carries an `example` config that opens the Relation Builder pre-loaded with a
 * curated products relation and sample rows. See {@link module:material/content-registry}
 * for the deck schema.
 *
 * @module material/decks/relation-basics
 */

export const RELATION_BASICS = {
  id: 'relation-basics',
  interface: 'relation',
  level: 'iniciacao',
  features: ['table', 'filter'],
  title: { pt: 'Conhecer o Relation Builder', en: 'Meet the Relation Builder' },
  subtitle: {
    pt: 'Uma volta guiada pela tabela de dados.',
    en: 'A guided tour of the data table.',
  },
  estimatedMinutes: 8,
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
  handout: {
    pt: [
      'O Relation Builder organiza dados em linhas e colunas tipadas.',
      'Cada coluna tem um tipo (texto, número, booleano, data, …).',
      'Pode ordenar, filtrar e agrupar a partir do cabeçalho da coluna.',
    ],
    en: [
      'The Relation Builder organises data into typed rows and columns.',
      'Each column has a type (text, number, boolean, date, …).',
      'Sort, filter and group from the column header.',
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
      method: { pt: 'Pergunte ao grupo onde usam tabelas hoje.', en: 'Ask the group where they use tables today.' },
      seconds: 45,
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
        pt: 'Use a relação de produtos do exemplo para mostrar registos reais.',
        en: 'Use the sample products relation to show real records.',
      },
      seconds: 60,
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
      method: { pt: 'Demonstre uma validação a falhar de propósito.', en: 'Demonstrate a validation failing on purpose.' },
      seconds: 60,
    },
    {
      id: 'filter',
      title: { pt: 'Ordenar e filtrar', en: 'Sort and filter' },
      body: [
        { pt: 'Clique no cabeçalho de uma coluna para abrir o menu.', en: 'Click a column header to open its menu.' },
        { pt: 'Filtre, por exemplo, apenas produtos em stock.', en: 'Filter, for example, only products in stock.' },
      ],
      notes: {
        pt: 'Mostre o filtro "Em stock = verdadeiro" ao vivo.',
        en: 'Show the "In stock = true" filter live.',
      },
      seconds: 60,
    },
    {
      id: 'recap',
      title: { pt: 'Resumo', en: 'Recap' },
      body: [
        { pt: 'Dados tipados em linhas e colunas.', en: 'Typed data in rows and columns.' },
        { pt: 'Ordenar, filtrar e agrupar a partir do cabeçalho.', en: 'Sort, filter and group from the header.' },
        { pt: 'Experimente abrir o exemplo e brincar com os filtros.', en: 'Try opening the example and playing with filters.' },
      ],
      notes: {
        pt: 'Convide o público a abrir o exemplo logo após a apresentação.',
        en: 'Invite the audience to open the example right after the talk.',
      },
      seconds: 30,
    },
  ],
};
