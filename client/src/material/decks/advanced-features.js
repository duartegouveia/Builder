/**
 * @file advanced-features.js — Sample deck: advanced Relation Builder features.
 *
 * Primary lens: advanced features (pivot / analysis / RBAC). Level: advanced.
 * Interface: Relation Builder. Includes an example with a curated sales relation
 * suitable for pivot/analysis exploration.
 *
 * @module material/decks/advanced-features
 */

export const ADVANCED_FEATURES = {
  id: 'advanced-features',
  interface: 'relation',
  level: 'avancado',
  features: ['pivot', 'analysis', 'rbac'],
  title: { pt: 'Funcionalidades Avançadas', en: 'Advanced Features' },
  subtitle: {
    pt: 'Pivot, análise e controlo de acesso no Relation Builder.',
    en: 'Pivot, analysis and access control in the Relation Builder.',
  },
  estimatedMinutes: 12,
  example: {
    tool: 'relation',
    label: { pt: 'Abrir relação de vendas', en: 'Open sales relation' },
    relation: {
      pot: 'relation',
      name: 'material_sales',
      title: { pt: 'Vendas (exemplo)', en: 'Sales (sample)' },
      columns: {
        id: 'id',
        region: { attribute_kind: ['text'], name: { pt: 'Região', en: 'Region' } },
        product: { attribute_kind: ['text'], name: { pt: 'Produto', en: 'Product' } },
        quarter: { attribute_kind: ['text'], name: { pt: 'Trimestre', en: 'Quarter' } },
        units: { attribute_kind: ['int'], name: { pt: 'Unidades', en: 'Units' } },
        revenue: { attribute_kind: ['float'], name: { pt: 'Receita', en: 'Revenue' } },
      },
      items: [
        [1, 'Norte', 'Caderno A5', 'Q1', 120, 420.0],
        [2, 'Norte', 'Mochila', 'Q1', 30, 747.0],
        [3, 'Sul', 'Caderno A5', 'Q1', 90, 315.0],
        [4, 'Sul', 'Mochila', 'Q2', 45, 1120.5],
        [5, 'Centro', 'Calculadora', 'Q2', 60, 599.4],
        [6, 'Norte', 'Calculadora', 'Q2', 80, 799.2],
        [7, 'Sul', 'Auscultadores', 'Q3', 25, 487.5],
        [8, 'Centro', 'Mochila', 'Q3', 50, 1245.0],
      ],
    },
  },
  handout: {
    pt: [
      'A vista Pivot resume os dados por dimensões e medidas.',
      'A vista de Análise calcula estatísticas e correlações.',
      'O RBAC controla quem vê e edita cada coluna ou ação.',
    ],
    en: [
      'The Pivot view summarises data across dimensions and measures.',
      'The Analysis view computes statistics and correlations.',
      'RBAC controls who can see and edit each column or action.',
    ],
  },
  slides: [
    {
      id: 'intro',
      title: { pt: 'Para lá da tabela', en: 'Beyond the table' },
      body: {
        pt: 'Depois de dominar a tabela, o Relation Builder oferece vistas que transformam os mesmos dados em resumos e análises.',
        en: 'Once you master the table, the Relation Builder offers views that turn the same data into summaries and analysis.',
      },
      notes: {
        pt: 'Reforce que são os mesmos dados vistos de formas diferentes.',
        en: 'Emphasise these are the same data seen in different ways.',
      },
      seconds: 45,
    },
    {
      id: 'pivot',
      title: { pt: 'Vista Pivot', en: 'Pivot view' },
      body: [
        { pt: 'Escolha dimensões para linhas e colunas (região, trimestre).', en: 'Pick dimensions for rows and columns (region, quarter).' },
        { pt: 'Escolha uma medida e uma agregação (soma da receita).', en: 'Pick a measure and an aggregation (sum of revenue).' },
        { pt: 'Obtenha um resumo cruzado num instante.', en: 'Get a cross-tab summary instantly.' },
      ],
      notes: {
        pt: 'Use a relação de vendas para somar receita por região e trimestre.',
        en: 'Use the sales relation to sum revenue by region and quarter.',
      },
      method: { pt: 'Peça uma pergunta de negócio e responda com o pivot.', en: 'Ask for a business question and answer it with the pivot.' },
      seconds: 75,
    },
    {
      id: 'analysis',
      title: { pt: 'Vista de Análise', en: 'Analysis view' },
      body: [
        { pt: 'Estatísticas descritivas por coluna numérica.', en: 'Descriptive statistics per numeric column.' },
        { pt: 'Correlação entre pares de variáveis.', en: 'Correlation between pairs of variables.' },
      ],
      notes: {
        pt: 'Mostre a correlação entre unidades e receita.',
        en: 'Show the correlation between units and revenue.',
      },
      seconds: 75,
    },
    {
      id: 'rbac',
      title: { pt: 'Controlo de acesso (RBAC)', en: 'Access control (RBAC)' },
      body: [
        { pt: 'Defina papéis e permissões por coluna e por ação.', en: 'Define roles and permissions per column and per action.' },
        { pt: 'Esconda ou bloqueie dados sensíveis conforme o utilizador.', en: 'Hide or lock sensitive data depending on the user.' },
      ],
      notes: {
        pt: 'Explique um cenário: vendedores não veem margem, gestores sim.',
        en: 'Explain a scenario: salespeople can’t see margin, managers can.',
      },
      seconds: 75,
    },
    {
      id: 'recap',
      title: { pt: 'Resumo', en: 'Recap' },
      body: [
        { pt: 'Pivot para resumir.', en: 'Pivot to summarise.' },
        { pt: 'Análise para compreender.', en: 'Analysis to understand.' },
        { pt: 'RBAC para proteger.', en: 'RBAC to protect.' },
      ],
      notes: {
        pt: 'Termine ligando cada vista a uma necessidade real do público.',
        en: 'Close by tying each view to a real audience need.',
      },
      seconds: 30,
    },
  ],
};
