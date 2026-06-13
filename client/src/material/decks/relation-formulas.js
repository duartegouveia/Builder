/**
 * @file relation-formulas.js — Topic: derived columns and formulas.
 *
 * Lens placement: interface = Relation Builder, level = intermediate,
 * features = formula. Published as FOUR method-variant decks
 * (demonstrativo / expositivo / desafio / grupo), all sharing one curated
 * "budget" live example whose base inputs feed two derived columns. See
 * {@link module:material/decks/_method} for the method factory and
 * {@link module:material/decks/relation-basics} for the gold-standard template.
 *
 * @module material/decks/relation-formulas
 */

import { buildTopicDecks } from './_method.js';
import { formulaFlow, formulaChallenge, formulaTeam } from './_illustrations.js';

/** Shared topic definition (same for all four methods). */
const BASE = {
  id: 'relation-formulas',
  interface: 'relation',
  level: 'intermedio',
  features: ['formula'],
  title: { pt: 'Colunas Derivadas e Fórmulas', en: 'Derived Columns and Formulas' },
  subtitle: {
    pt: 'Calcular valores automaticamente a partir de outras colunas.',
    en: 'Computing values automatically from other columns.',
  },
  example: {
    tool: 'relation',
    label: { pt: 'Abrir orçamento', en: 'Open budget' },
    relation: {
      pot: 'relation',
      name: 'material_orcamento',
      title: { pt: 'Orçamento (exemplo)', en: 'Budget (sample)' },
      columns: {
        id: 'id',
        artigo: { attribute_kind: ['text'], name: { pt: 'Artigo', en: 'Item' }, mandatory: true },
        quantidade: { attribute_kind: ['int'], name: { pt: 'Quantidade', en: 'Quantity' } },
        preco_unit: { attribute_kind: ['float'], name: { pt: 'Preço unit.', en: 'Unit price' } },
      },
      items: [
        [1, 'Resma de papel A4', 5, 4.2],
        [2, 'Caixa de canetas', 3, 6.5],
        [3, 'Agrafador', 2, 8.9],
        [4, 'Pacote de post-its', 10, 1.75],
        [5, 'Toner impressora', 1, 49.9],
        [6, 'Pasta de arquivo', 8, 2.3],
      ],
    },
  },
};

/* ----------------------------------------------------------- Method content */

const demonstrativo = {
  estimatedMinutes: 12,
  subtitle: {
    pt: 'Demonstração ao vivo: criar uma coluna que se calcula sozinha.',
    en: 'Live demo: creating a column that computes itself.',
  },
  handout: {
    pt: [
      'Uma coluna derivada calcula o seu valor a partir de outras colunas.',
      'A fórmula é uma expressão (mathjs) que referencia os nomes das colunas.',
      'Os valores derivados não se escrevem à mão — recalculam automaticamente.',
      'No exemplo: total = quantidade * preco_unit e total_c_iva = total * 1.23.',
    ],
    en: [
      'A derived column computes its value from other columns.',
      'The formula is an expression (mathjs) that references column names.',
      'Derived values are never typed by hand — they recompute automatically.',
      'In the example: total = quantidade * preco_unit and total_c_iva = total * 1.23.',
    ],
  },
  slides: [
    {
      id: 'intro',
      title: { pt: 'O que é uma coluna derivada?', en: 'What is a derived column?' },
      body: {
        pt: 'É uma coluna cujo valor não é introduzido, mas calculado a partir de outras colunas através de uma fórmula. Quando os dados de base mudam, o valor derivado atualiza-se sozinho.',
        en: 'A column whose value is not entered but computed from other columns through a formula. When the base data changes, the derived value updates itself.',
      },
      notes: {
        pt: 'Situe a ideia ligando-a à folha de cálculo que o público já conhece.',
        en: 'Anchor the idea by linking it to the spreadsheet the audience already knows.',
      },
      method: { pt: 'Abra o orçamento de exemplo e mostre as três colunas de base preenchidas.', en: 'Open the sample budget and show the three base columns filled in.' },
      seconds: 75,
    },
    {
      id: 'write-formula',
      title: { pt: 'Escrever a fórmula', en: 'Writing the formula' },
      body: [
        { pt: 'Crie a coluna "total" e defina a fórmula quantidade * preco_unit.', en: 'Create the "total" column and set the formula quantidade * preco_unit.' },
        { pt: 'A expressão usa os nomes das colunas como variáveis.', en: 'The expression uses column names as variables.' },
        { pt: 'O total aparece em todas as linhas, calculado de uma só vez.', en: 'The total appears on every row, computed all at once.' },
      ],
      notes: {
        pt: 'Sublinhe que não se escreve nenhum valor na coluna total — só a fórmula.',
        en: 'Stress that no value is typed in the total column — only the formula.',
      },
      method: { pt: 'Defina a fórmula ao vivo e mostre os totais a aparecerem instantaneamente.', en: 'Define the formula live and show the totals appearing instantly.' },
      image: {
        svg: formulaFlow,
        alt: { pt: 'Duas células de base que alimentam um nó ƒx e geram uma célula calculada.', en: 'Two base cells feeding an ƒx node and producing a computed cell.' },
        caption: { pt: 'A fórmula combina colunas de base num valor calculado.', en: 'The formula combines base columns into a computed value.' },
      },
      seconds: 105,
    },
    {
      id: 'operators',
      title: { pt: 'Operadores e referências', en: 'Operators and references' },
      body: [
        { pt: 'Operadores comuns: + - * / e parênteses para agrupar.', en: 'Common operators: + - * / and parentheses to group.' },
        { pt: 'Uma fórmula pode referenciar outra coluna derivada.', en: 'A formula can reference another derived column.' },
        { pt: 'Crie "total_c_iva" com a fórmula total * 1.23.', en: 'Create "total_c_iva" with the formula total * 1.23.' },
      ],
      notes: {
        pt: 'Mostre o encadeamento: total_c_iva depende de total, que depende das colunas de base.',
        en: 'Show the chain: total_c_iva depends on total, which depends on the base columns.',
      },
      method: { pt: 'Adicione a coluna do IVA e aponte para a cadeia de dependências.', en: 'Add the VAT column and point at the dependency chain.' },
      seconds: 105,
    },
    {
      id: 'recompute',
      title: { pt: 'Recalcular automaticamente', en: 'Recomputing automatically' },
      body: [
        { pt: 'Mude a quantidade de uma linha e observe os totais.', en: 'Change the quantity on one row and watch the totals.' },
        { pt: 'O "total" e o "total_c_iva" atualizam-se de imediato.', en: 'Both "total" and "total_c_iva" update immediately.' },
        { pt: 'Nunca há valores derivados desatualizados.', en: 'Derived values are never left stale.' },
      ],
      notes: {
        pt: 'Este é o momento-chave: edite uma quantidade e deixe o público ver a propagação.',
        en: 'This is the key moment: edit a quantity and let the audience see the propagation.',
      },
      method: { pt: 'Edite uma quantidade ao vivo e narre a propagação coluna a coluna.', en: 'Edit a quantity live and narrate the propagation column by column.' },
      seconds: 90,
    },
    {
      id: 'recap',
      title: { pt: 'Resumo', en: 'Recap' },
      body: [
        { pt: 'Colunas derivadas = fórmula em vez de digitação.', en: 'Derived columns = a formula instead of typing.' },
        { pt: 'Referenciam outras colunas e recalculam sozinhas.', en: 'They reference other columns and recompute by themselves.' },
        { pt: 'Os modelos limpam as colunas derivadas para recalcularem no novo contexto.', en: 'Templates clear derived columns so they recompute in the new context.' },
      ],
      notes: {
        pt: 'Reforce a vantagem: menos erros e dados sempre coerentes.',
        en: 'Reinforce the benefit: fewer errors and always-consistent data.',
      },
      seconds: 45,
    },
  ],
};

const expositivo = {
  estimatedMinutes: 10,
  subtitle: {
    pt: 'Visão geral rápida das colunas derivadas e fórmulas.',
    en: 'A quick lecture-style overview of derived columns and formulas.',
  },
  handout: {
    pt: [
      'Coluna derivada = valor calculado por fórmula, não digitado.',
      'A fórmula (mathjs) referencia outras colunas pelo nome.',
      'Quando uma coluna de base muda, a derivada recalcula.',
      'Os modelos limpam as colunas derivadas para recalcularem no novo contexto.',
    ],
    en: [
      'Derived column = a value computed by a formula, not typed.',
      'The formula (mathjs) references other columns by name.',
      'When a base column changes, the derived one recomputes.',
      'Templates clear derived columns so they recompute in the new context.',
    ],
  },
  slides: [
    {
      id: 'overview',
      title: { pt: 'O essencial num minuto', en: 'The essentials in one minute' },
      body: [
        { pt: 'Algumas colunas guardam-se; outras calculam-se.', en: 'Some columns are stored; others are computed.' },
        { pt: 'A coluna derivada tem uma fórmula que referencia outras colunas.', en: 'A derived column has a formula that references other columns.' },
        { pt: 'Exemplo: total = quantidade * preco_unit.', en: 'Example: total = quantidade * preco_unit.' },
      ],
      notes: {
        pt: 'Fale de forma corrida; não interaja com a ferramenta nesta variante.',
        en: 'Speak in a flowing way; do not interact with the tool in this variant.',
      },
      method: { pt: 'Exposição contínua, sem demonstração ao vivo.', en: 'Continuous exposition, no live demo.' },
      image: {
        svg: formulaFlow,
        alt: { pt: 'Duas células de base que alimentam um nó ƒx e geram uma célula calculada.', en: 'Two base cells feeding an ƒx node and producing a computed cell.' },
        caption: { pt: 'Algumas colunas guardam-se; outras calculam-se por fórmula.', en: 'Some columns are stored; others are computed by formula.' },
      },
      seconds: 60,
    },
    {
      id: 'operators-recompute',
      title: { pt: 'Operadores e recálculo', en: 'Operators and recomputation' },
      body: [
        { pt: 'Operadores: + - * / e parênteses; pode encadear derivadas.', en: 'Operators: + - * / and parentheses; you can chain derived columns.' },
        { pt: 'Mudar um valor de base recalcula tudo o que depende dele.', en: 'Changing a base value recomputes everything that depends on it.' },
      ],
      notes: {
        pt: 'Mencione que a ferramenta usa mathjs para avaliar as expressões.',
        en: 'Mention that the tool uses mathjs to evaluate the expressions.',
      },
      seconds: 60,
    },
    {
      id: 'recap',
      title: { pt: 'Para reter', en: 'Takeaways' },
      body: [
        { pt: 'Não digite o que pode ser calculado.', en: 'Do not type what can be computed.' },
        { pt: 'Fórmulas mantêm os dados coerentes e sem erros manuais.', en: 'Formulas keep data consistent and free of manual errors.' },
      ],
      notes: {
        pt: 'Aponte o exemplo do orçamento como exploração posterior.',
        en: 'Point to the budget example as later exploration.',
      },
      seconds: 30,
    },
  ],
};

const desafio = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Os formandos criam colunas derivadas no orçamento de exemplo.',
    en: 'Learners create derived columns in the sample budget.',
  },
  handout: {
    pt: [
      'Abra o orçamento de exemplo.',
      'Desafio 1: crie a coluna "total" com a fórmula quantidade * preco_unit.',
      'Desafio 2: crie a coluna "total_c_iva" com a fórmula total * 1.23.',
      'Desafio 3: mude uma quantidade e confirme que os totais recalculam.',
      'Confirme: qual é o artigo com maior total com IVA?',
    ],
    en: [
      'Open the sample budget.',
      'Challenge 1: create the "total" column with the formula quantidade * preco_unit.',
      'Challenge 2: create the "total_c_iva" column with the formula total * 1.23.',
      'Challenge 3: change a quantity and confirm the totals recompute.',
      'Check: which item has the highest total with VAT?',
    ],
  },
  slides: [
    {
      id: 'setup',
      title: { pt: 'Preparação', en: 'Setup' },
      body: {
        pt: 'Abra o orçamento de exemplo. Vai criar duas colunas calculadas e testar o recálculo automático.',
        en: 'Open the sample budget. You will create two computed columns and test automatic recomputation.',
      },
      notes: {
        pt: 'Confirme que todos abriram o exemplo com as três colunas de base.',
        en: 'Make sure everyone opened the example with the three base columns.',
      },
      method: { pt: 'Distribua o desafio e circule a apoiar individualmente.', en: 'Hand out the challenge and circulate to support individually.' },
      image: {
        svg: formulaChallenge,
        alt: { pt: 'Um nó ƒx a produzir um resultado, com uma bandeira de objetivo.', en: 'An ƒx node producing a result, with a goal flag.' },
        caption: { pt: 'Três desafios sobre colunas calculadas.', en: 'Three challenges on computed columns.' },
      },
      seconds: 120,
    },
    {
      id: 'challenge-1',
      title: { pt: 'Desafio 1 — Total', en: 'Challenge 1 — Total' },
      body: [
        { pt: 'Crie a coluna "total" com a fórmula quantidade * preco_unit.', en: 'Create the "total" column with the formula quantidade * preco_unit.' },
        { pt: 'Qual o total da resma de papel A4?', en: 'What is the total for the A4 paper ream?' },
      ],
      notes: {
        pt: 'Resposta: 5 * 4,20 = 21,00. Confirmem entre si.',
        en: 'Answer: 5 * 4.20 = 21.00. Have them confirm with each other.',
      },
      seconds: 240,
    },
    {
      id: 'challenge-2',
      title: { pt: 'Desafio 2 — Total com IVA', en: 'Challenge 2 — Total with VAT' },
      body: [
        { pt: 'Crie a coluna "total_c_iva" com a fórmula total * 1.23.', en: 'Create the "total_c_iva" column with the formula total * 1.23.' },
        { pt: 'Repare que esta fórmula referencia outra coluna derivada.', en: 'Notice this formula references another derived column.' },
      ],
      notes: {
        pt: 'Resposta para o papel: 21,00 * 1,23 = 25,83.',
        en: 'Answer for the paper: 21.00 * 1.23 = 25.83.',
      },
      seconds: 240,
    },
    {
      id: 'challenge-3',
      title: { pt: 'Desafio 3 — Recalcular', en: 'Challenge 3 — Recompute' },
      body: [
        { pt: 'Mude a quantidade do toner de 1 para 2.', en: 'Change the toner quantity from 1 to 2.' },
        { pt: 'Os dois totais atualizaram-se sem editar nada na coluna?', en: 'Did both totals update without editing anything in the column?' },
      ],
      notes: {
        pt: 'Resposta: total passa a 99,80 e total_c_iva a 122,75. O artigo de maior total c/ IVA é o toner.',
        en: 'Answer: total becomes 99.80 and total_c_iva 122.75. The highest total with VAT is the toner.',
      },
      seconds: 180,
    },
    {
      id: 'debrief',
      title: { pt: 'Discussão', en: 'Debrief' },
      body: {
        pt: 'Comparem fórmulas e resultados. O que aconteceria se digitassem o total à mão?',
        en: 'Compare formulas and results. What would happen if you typed the total by hand?',
      },
      notes: {
        pt: 'Conclua: valores manuais ficam desatualizados; a fórmula não.',
        en: 'Conclude: manual values go stale; the formula does not.',
      },
      seconds: 120,
    },
  ],
};

const grupo = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Em equipas, cada grupo modela uma parte do orçamento com fórmulas.',
    en: 'In teams, each group models part of the budget with formulas.',
  },
  handout: {
    pt: [
      'Formem grupos de 3-4 pessoas.',
      'Papéis: Piloto (mexe na ferramenta), Navegador (lê a tarefa), Relator (apresenta).',
      'Cada grupo cria uma coluna derivada diferente sobre o orçamento.',
      'Sugestões: total, total com IVA, desconto de 10%, total final.',
      'Cada Relator apresenta a fórmula e demonstra o recálculo.',
    ],
    en: [
      'Form groups of 3-4 people.',
      'Roles: Pilot (drives the tool), Navigator (reads the task), Reporter (presents).',
      'Each group creates a different derived column on the budget.',
      'Suggestions: total, total with VAT, 10% discount, final total.',
      'Each Reporter presents the formula and demonstrates the recomputation.',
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
        pt: 'Atribua fórmulas diferentes: total, total c/ IVA, desconto, total final.',
        en: 'Assign different formulas: total, total with VAT, discount, final total.',
      },
      method: { pt: 'Defina papéis e a fórmula de cada grupo antes de abrir a ferramenta.', en: 'Set roles and each group’s formula before opening the tool.' },
      image: {
        svg: formulaTeam,
        alt: { pt: 'Uma barra de orçamento dividida em três partes sob três figuras.', en: 'A budget bar split into three parts under three figures.' },
        caption: { pt: 'Cada grupo cria uma coluna derivada diferente.', en: 'Each group creates a different derived column.' },
      },
      seconds: 120,
    },
    {
      id: 'work',
      title: { pt: 'Mãos à obra', en: 'Get to work' },
      body: [
        { pt: 'Criem a vossa coluna derivada com a respetiva fórmula.', en: 'Create your derived column with its formula.' },
        { pt: 'Referenciem outras colunas (incluindo derivadas).', en: 'Reference other columns (including derived ones).' },
        { pt: 'Mudem um valor de base e verifiquem o recálculo.', en: 'Change a base value and check the recomputation.' },
      ],
      notes: {
        pt: 'Circule e ajude com a sintaxe das expressões mathjs.',
        en: 'Circulate and help with the mathjs expression syntax.',
      },
      seconds: 360,
    },
    {
      id: 'present',
      title: { pt: 'Apresentar', en: 'Present' },
      body: {
        pt: 'Cada Relator mostra a fórmula e edita um valor para demonstrar o recálculo.',
        en: 'Each Reporter shows the formula and edits a value to demonstrate the recomputation.',
      },
      notes: {
        pt: 'Compare como as derivadas se encadeiam entre grupos (desconto → total final).',
        en: 'Compare how the derived columns chain across groups (discount → final total).',
      },
      seconds: 240,
    },
    {
      id: 'wrap',
      title: { pt: 'Síntese', en: 'Wrap-up' },
      body: {
        pt: 'Juntos, construímos um orçamento completo onde nada calculável é digitado à mão.',
        en: 'Together, we built a full budget where nothing computable is typed by hand.',
      },
      notes: {
        pt: 'Ligue à vantagem de dados coerentes e à limpeza de derivadas nos modelos.',
        en: 'Tie to the benefit of consistent data and to templates clearing derived columns.',
      },
      seconds: 60,
    },
  ],
};

/** @type {object[]} The four method-variant decks for this topic. */
export const FORMULAS_DECKS = buildTopicDecks(BASE, {
  demonstrativo,
  expositivo,
  desafio,
  grupo,
});
