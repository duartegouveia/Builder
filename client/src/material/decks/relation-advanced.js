/**
 * @file relation-advanced.js — Topic: advanced features of the Relation Builder.
 *
 * Lens placement: interface = Relation Builder, level = advanced,
 * features = pivot + analysis + rbac. Published as FOUR method-variant decks
 * (demonstrativo / expositivo / desafio / grupo), all sharing one curated
 * "sales" live example. The same data is explored three ways: pivot, analysis
 * and access control. See {@link module:material/decks/_method} for the method
 * factory and {@link module:material/decks/relation-basics} for the template.
 *
 * @module material/decks/relation-advanced
 */

import { buildTopicDecks } from './_method.js';
import { pivotTable, accessControl, pivotChallenge, viewsTeam } from './_illustrations.js';

/** Shared topic definition (same for all four methods). */
const BASE = {
  id: 'relation-advanced',
  interface: 'relation',
  level: 'avancado',
  features: ['pivot', 'analysis', 'rbac'],
  title: { pt: 'Funcionalidades Avançadas', en: 'Advanced Features' },
  subtitle: {
    pt: 'Pivot, análise e controlo de acesso no Relation Builder.',
    en: 'Pivot, analysis and access control in the Relation Builder.',
  },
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
        [2, 'Norte', 'Mochila', 'Q2', 45, 1120.5],
        [3, 'Sul', 'Calculadora', 'Q1', 80, 799.2],
        [4, 'Sul', 'Auscultadores', 'Q3', 60, 1170.0],
        [5, 'Centro', 'Caderno A5', 'Q2', 200, 700.0],
        [6, 'Centro', 'Mochila', 'Q3', 30, 747.0],
        [7, 'Norte', 'Calculadora', 'Q3', 95, 949.05],
        [8, 'Sul', 'Caderno A5', 'Q1', 150, 525.0],
      ],
    },
  },
};

/* ----------------------------------------------------------- Method content */

const demonstrativo = {
  estimatedMinutes: 15,
  subtitle: {
    pt: 'Demonstração ao vivo: os mesmos dados vistos de três formas.',
    en: 'Live demo: the same data seen three ways.',
  },
  handout: {
    pt: [
      'A vista Pivot resume os dados cruzando dimensões com uma medida agregada.',
      'A vista Análise calcula estatísticas descritivas e correlações entre colunas numéricas.',
      'O controlo de acesso (RBAC) define o que cada papel pode ver e fazer.',
      'A mesma relação de vendas serve para pivot, análise e permissões.',
    ],
    en: [
      'The Pivot view summarises data by crossing dimensions with an aggregated measure.',
      'The Analysis view computes descriptive statistics and correlations between numeric columns.',
      'Access control (RBAC) defines what each role can see and do.',
      'The same sales relation drives pivot, analysis and permissions.',
    ],
  },
  slides: [
    {
      id: 'intro',
      title: { pt: 'Três vistas, uma tabela', en: 'Three views, one table' },
      body: {
        pt: 'Para além da tabela, o Relation Builder oferece vistas avançadas: Pivot para resumir, Análise para medir e Controlo de Acesso para proteger. Vamos usar a mesma relação de vendas em todas.',
        en: 'Beyond the table, the Relation Builder offers advanced views: Pivot to summarise, Analysis to measure and Access Control to protect. We will use the same sales relation across all of them.',
      },
      notes: {
        pt: 'Situe estas vistas como o passo seguinte depois de dominar tabela e filtros.',
        en: 'Frame these views as the next step after mastering the table and filters.',
      },
      method: { pt: 'Abra a relação de vendas e mostre a tabela crua antes de avançar.', en: 'Open the sales relation and show the raw table before moving on.' },
      seconds: 60,
    },
    {
      id: 'pivot',
      title: { pt: 'Vista Pivot', en: 'Pivot view' },
      body: [
        { pt: 'Escolha dimensões para linhas (Região) e colunas (Trimestre).', en: 'Pick dimensions for rows (Region) and columns (Quarter).' },
        { pt: 'Escolha uma medida (Receita) e uma agregação (soma).', en: 'Pick a measure (Revenue) and an aggregation (sum).' },
        { pt: 'O resultado é uma tabela cruzada com totais por linha e coluna.', en: 'The result is a cross-tab with row and column totals.' },
      ],
      notes: {
        pt: 'A soma da receita por Região × Trimestre revela onde se vende mais.',
        en: 'Summing revenue by Region × Quarter reveals where most is sold.',
      },
      method: { pt: 'Construa o pivot Região × Trimestre com soma da receita ao vivo.', en: 'Build the Region × Quarter pivot with sum of revenue live.' },
      image: {
        svg: pivotTable,
        alt: { pt: 'Tabela cruzada com totais por linha e por coluna realçados.', en: 'Cross-tab with highlighted row and column totals.' },
        caption: { pt: 'O pivot resume os dados numa tabela cruzada com totais.', en: 'The pivot summarises data into a cross-tab with totals.' },
      },
      seconds: 150,
    },
    {
      id: 'analysis',
      title: { pt: 'Vista Análise', en: 'Analysis view' },
      body: [
        { pt: 'Estatísticas descritivas por coluna numérica (média, mínimo, máximo, desvio).', en: 'Descriptive statistics per numeric column (mean, min, max, deviation).' },
        { pt: 'Correlação entre pares de variáveis (Unidades vs Receita).', en: 'Correlation between variable pairs (Units vs Revenue).' },
        { pt: 'Identifique relações que a tabela sozinha esconde.', en: 'Spot relationships the table alone hides.' },
      ],
      notes: {
        pt: 'Mostre que mais unidades nem sempre significa mais receita (produtos diferentes).',
        en: 'Show that more units does not always mean more revenue (different products).',
      },
      method: { pt: 'Abra a Análise e leia a média de receita e a correlação Unidades–Receita.', en: 'Open Analysis and read the revenue mean and the Units–Revenue correlation.' },
      seconds: 150,
    },
    {
      id: 'rbac',
      title: { pt: 'Controlo de acesso (RBAC)', en: 'Access control (RBAC)' },
      body: [
        { pt: 'Papéis (ex.: Vendedor, Gestor) com permissões por coluna e por ação.', en: 'Roles (e.g. Salesperson, Manager) with permissions per column and per action.' },
        { pt: 'Dados sensíveis podem ser escondidos ou bloqueados por utilizador.', en: 'Sensitive data can be hidden or locked per user.' },
        { pt: 'Cenário: o Vendedor não vê a margem; o Gestor vê tudo.', en: 'Scenario: the Salesperson cannot see margin; the Manager sees everything.' },
      ],
      notes: {
        pt: 'Explique a diferença entre esconder (não ver) e bloquear (ver mas não editar).',
        en: 'Explain the difference between hiding (cannot see) and locking (can see but not edit).',
      },
      method: { pt: 'Alterne entre o papel Vendedor e Gestor e mostre a coluna sensível a desaparecer.', en: 'Switch between the Salesperson and Manager role and show the sensitive column disappear.' },
      image: {
        svg: accessControl,
        alt: { pt: 'Escudo com um cadeado a representar controlo de acesso.', en: 'A shield with a padlock representing access control.' },
        caption: { pt: 'RBAC: papéis decidem quem vê e altera cada coluna.', en: 'RBAC: roles decide who sees and edits each column.' },
      },
      seconds: 150,
    },
    {
      id: 'recap',
      title: { pt: 'Resumo', en: 'Recap' },
      body: [
        { pt: 'Pivot resume; Análise mede; RBAC protege.', en: 'Pivot summarises; Analysis measures; RBAC protects.' },
        { pt: 'A mesma relação alimenta as três vistas.', en: 'The same relation feeds all three views.' },
        { pt: 'Combine-as para passar de dados em bruto a decisões seguras.', en: 'Combine them to move from raw data to safe decisions.' },
      ],
      notes: {
        pt: 'Convide o público a explorar o exemplo de vendas logo a seguir.',
        en: 'Invite the audience to explore the sales example right afterwards.',
      },
      seconds: 30,
    },
  ],
};

const expositivo = {
  estimatedMinutes: 10,
  subtitle: {
    pt: 'Visão geral rápida das três vistas avançadas.',
    en: 'A quick overview of the three advanced views.',
  },
  handout: {
    pt: [
      'Pivot = cruzar dimensões com uma medida agregada (ex.: soma da receita).',
      'Análise = estatísticas descritivas e correlações entre colunas numéricas.',
      'RBAC = papéis com permissões por coluna e por ação.',
      'As três vistas partem da mesma relação de vendas.',
    ],
    en: [
      'Pivot = cross dimensions with an aggregated measure (e.g. sum of revenue).',
      'Analysis = descriptive statistics and correlations between numeric columns.',
      'RBAC = roles with permissions per column and per action.',
      'All three views start from the same sales relation.',
    ],
  },
  slides: [
    {
      id: 'overview',
      title: { pt: 'O essencial num minuto', en: 'The essentials in one minute' },
      body: [
        { pt: 'Pivot resume os dados numa tabela cruzada.', en: 'Pivot summarises the data into a cross-tab.' },
        { pt: 'Análise mede tendências e relações entre colunas.', en: 'Analysis measures trends and relationships between columns.' },
        { pt: 'RBAC decide quem vê e altera o quê.', en: 'RBAC decides who sees and changes what.' },
      ],
      notes: {
        pt: 'Fale de forma corrida; deixe os detalhes para o handout.',
        en: 'Speak in a flowing way; leave details for the handout.',
      },
      method: { pt: 'Exponha sem interagir com a ferramenta; ritmo rápido.', en: 'Present without interacting with the tool; keep the pace quick.' },
      image: {
        svg: pivotTable,
        alt: { pt: 'Tabela cruzada com totais por linha e por coluna realçados.', en: 'Cross-tab with highlighted row and column totals.' },
        caption: { pt: 'Pivot, Análise e RBAC trabalham sobre a mesma tabela.', en: 'Pivot, Analysis and RBAC work over the same table.' },
      },
      seconds: 60,
    },
    {
      id: 'pivot-analysis',
      title: { pt: 'Pivot e Análise', en: 'Pivot and Analysis' },
      body: [
        { pt: 'No pivot escolhe linhas, colunas, medida e agregação.', en: 'In the pivot you choose rows, columns, measure and aggregation.' },
        { pt: 'Na análise lê médias, extremos e correlações.', en: 'In analysis you read means, extremes and correlations.' },
      ],
      notes: {
        pt: 'Dê o exemplo de Região × Trimestre com soma da receita sem demonstrar.',
        en: 'Give the Region × Quarter sum-of-revenue example without demonstrating.',
      },
      seconds: 60,
    },
    {
      id: 'recap',
      title: { pt: 'Para reter', en: 'Takeaways' },
      body: [
        { pt: 'Resumir, medir e proteger — três vistas, uma tabela.', en: 'Summarise, measure and protect — three views, one table.' },
        { pt: 'RBAC esconde ou bloqueia dados sensíveis por papel.', en: 'RBAC hides or locks sensitive data per role.' },
      ],
      notes: {
        pt: 'Aponte para o exemplo de vendas como trabalho autónomo.',
        en: 'Point to the sales example as self-paced work.',
      },
      seconds: 30,
    },
  ],
};

const desafio = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Os formandos resolvem tarefas concretas na relação de vendas.',
    en: 'Learners solve concrete tasks in the sales relation.',
  },
  handout: {
    pt: [
      'Abra a relação de vendas do exemplo.',
      'Desafio 1: pivot Região × Trimestre com soma da receita.',
      'Desafio 2: na análise, qual a média de unidades e a correlação Unidades–Receita?',
      'Desafio 3: configure um papel "Vendedor" sem acesso à coluna Receita.',
      'Confirme: qual a região com maior receita total?',
    ],
    en: [
      'Open the sample sales relation.',
      'Challenge 1: pivot Region × Quarter with sum of revenue.',
      'Challenge 2: in analysis, what is the mean of units and the Units–Revenue correlation?',
      'Challenge 3: configure a "Salesperson" role with no access to the Revenue column.',
      'Check: which region has the highest total revenue?',
    ],
  },
  slides: [
    {
      id: 'setup',
      title: { pt: 'Preparação', en: 'Setup' },
      body: {
        pt: 'Abra a relação de vendas. Vai resolver desafios de pivot, análise e acesso e comparar resultados no fim.',
        en: 'Open the sales relation. You will solve pivot, analysis and access challenges and compare results at the end.',
      },
      notes: {
        pt: 'Garanta que todos abriram o exemplo antes de avançar.',
        en: 'Make sure everyone has opened the example before moving on.',
      },
      method: { pt: 'Distribua o desafio e circule a apoiar individualmente.', en: 'Hand out the challenge and circulate to support individually.' },
      image: {
        svg: pivotChallenge,
        alt: { pt: 'Uma tabela dinâmica com totais ao lado de uma bandeira de objetivo.', en: 'A pivot cross-tab with totals beside a goal flag.' },
        caption: { pt: 'Três desafios: pivot, análise e acesso.', en: 'Three challenges: pivot, analysis and access.' },
      },
      seconds: 120,
    },
    {
      id: 'challenge-1',
      title: { pt: 'Desafio 1 — Pivot', en: 'Challenge 1 — Pivot' },
      body: [
        { pt: 'Crie um pivot com Região nas linhas e Trimestre nas colunas.', en: 'Create a pivot with Region in rows and Quarter in columns.' },
        { pt: 'Use soma da receita como medida. Qual a célula mais alta?', en: 'Use sum of revenue as the measure. Which is the highest cell?' },
      ],
      notes: {
        pt: 'Resposta: a célula mais alta é Sul no Q1 (≈ 1324,2, soma de dois registos); no total, o Sul lidera a receita (≈ 2494,2).',
        en: 'Answer: the highest cell is South in Q1 (≈ 1324.2, sum of two records); overall, South leads on revenue (≈ 2494.2).',
      },
      seconds: 240,
    },
    {
      id: 'challenge-2',
      title: { pt: 'Desafio 2 — Análise', en: 'Challenge 2 — Analysis' },
      body: [
        { pt: 'Abra a análise e leia a média de unidades.', en: 'Open analysis and read the mean of units.' },
        { pt: 'A correlação Unidades–Receita é forte ou fraca?', en: 'Is the Units–Revenue correlation strong or weak?' },
      ],
      notes: {
        pt: 'Média de unidades = 97,5. A correlação é fraca: produtos caros vendem poucas unidades.',
        en: 'Mean of units = 97.5. The correlation is weak: expensive products sell few units.',
      },
      seconds: 180,
    },
    {
      id: 'challenge-3',
      title: { pt: 'Desafio 3 — Acesso', en: 'Challenge 3 — Access' },
      body: [
        { pt: 'Crie um papel "Vendedor" sem acesso à coluna Receita.', en: 'Create a "Salesperson" role with no access to the Revenue column.' },
        { pt: 'Inicie sessão com esse papel e confirme que a coluna desaparece.', en: 'Sign in with that role and confirm the column disappears.' },
      ],
      notes: {
        pt: 'O Vendedor deixa de ver Receita; o Gestor continua a ver tudo.',
        en: 'The Salesperson no longer sees Revenue; the Manager still sees everything.',
      },
      image: {
        svg: accessControl,
        alt: { pt: 'Escudo com um cadeado a representar controlo de acesso.', en: 'A shield with a padlock representing access control.' },
        caption: { pt: 'Crie um papel que esconde a coluna Receita.', en: 'Create a role that hides the Revenue column.' },
      },
      seconds: 180,
    },
    {
      id: 'debrief',
      title: { pt: 'Discussão', en: 'Debrief' },
      body: {
        pt: 'Comparem respostas e dificuldades. Qual vista foi mais útil para decidir?',
        en: 'Compare answers and difficulties. Which view was most useful for deciding?',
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
    pt: 'Em equipas, cada grupo domina uma das três vistas avançadas.',
    en: 'In teams, each group masters one of the three advanced views.',
  },
  handout: {
    pt: [
      'Formem grupos de 3-4 pessoas.',
      'Papéis: Piloto (mexe na ferramenta), Navegador (lê a tarefa), Relator (apresenta).',
      'Cada grupo recebe uma vista: Pivot, Análise ou Controlo de Acesso.',
      'Produzam uma conclusão concreta a partir da relação de vendas.',
      'Cada Relator apresenta o que a sua vista revelou.',
    ],
    en: [
      'Form groups of 3-4 people.',
      'Roles: Pilot (drives the tool), Navigator (reads the task), Reporter (presents).',
      'Each group gets one view: Pivot, Analysis or Access Control.',
      'Produce a concrete conclusion from the sales relation.',
      'Each Reporter presents what their view revealed.',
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
        pt: 'Atribua uma vista diferente a cada grupo (Pivot, Análise, Controlo de Acesso).',
        en: 'Assign a different view to each group (Pivot, Analysis, Access Control).',
      },
      method: { pt: 'Defina papéis claros antes de abrir a ferramenta.', en: 'Set clear roles before opening the tool.' },
      image: {
        svg: viewsTeam,
        alt: { pt: 'Três mini-vistas (tabela, pivot e cartões), cada uma com uma figura.', en: 'Three mini-views (table, pivot and cards), each topped by a figure.' },
        caption: { pt: 'Cada grupo explora uma vista: Pivot, Análise ou Acesso.', en: 'Each group explores one view: Pivot, Analysis or Access.' },
      },
      seconds: 120,
    },
    {
      id: 'task',
      title: { pt: 'A tarefa', en: 'The task' },
      body: [
        { pt: 'Pivot: encontrem a melhor combinação Região × Trimestre.', en: 'Pivot: find the best Region × Quarter combination.' },
        { pt: 'Análise: descrevam as colunas numéricas e uma correlação.', en: 'Analysis: describe the numeric columns and one correlation.' },
        { pt: 'Acesso: definam papéis Vendedor e Gestor com vistas diferentes.', en: 'Access: define Salesperson and Manager roles with different views.' },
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
        pt: 'Cada Relator partilha a conclusão da sua vista em 1 minuto.',
        en: 'Each Reporter shares their view’s conclusion in 1 minute.',
      },
      notes: {
        pt: 'Ligue as três apresentações: a mesma tabela, três leituras complementares.',
        en: 'Tie the three presentations together: the same table, three complementary readings.',
      },
      seconds: 240,
    },
    {
      id: 'wrap',
      title: { pt: 'Síntese', en: 'Wrap-up' },
      body: {
        pt: 'Juntos vimos como resumir, medir e proteger os mesmos dados de vendas.',
        en: 'Together we saw how to summarise, measure and protect the same sales data.',
      },
      notes: {
        pt: 'Ligue a atividade ao valor de escolher a vista certa para cada decisão.',
        en: 'Tie the activity to the value of choosing the right view for each decision.',
      },
      seconds: 60,
    },
  ],
};

/** @type {object[]} The four method-variant decks for this topic. */
export const ADVANCED_DECKS = buildTopicDecks(BASE, {
  demonstrativo,
  expositivo,
  desafio,
  grupo,
});
