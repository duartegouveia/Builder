/**
 * @file relation-analytics.js — Topic: correlation and clustering on numeric data.
 *
 * Lens placement: interface = Relation Builder, level = advanced,
 * features = analysis + correlation + clustering. Published as FOUR
 * method-variant decks (demonstrativo / expositivo / desafio / grupo), all
 * sharing one curated "samples" live example where height and weight are
 * positively correlated and a few natural clusters are visible. See
 * {@link module:material/decks/_method} for the method factory and
 * {@link module:material/decks/relation-basics} for the gold-standard template.
 *
 * @module material/decks/relation-analytics
 */

import { buildTopicDecks } from './_method.js';
import { scatterCorrelation, clusters, analyticsTeam } from './_illustrations.js';

/** Shared topic definition (same for all four methods). */
const BASE = {
  id: 'relation-analytics',
  interface: 'relation',
  level: 'avancado',
  features: ['analysis', 'correlation', 'clustering'],
  title: { pt: 'Correlação e Clustering', en: 'Correlation and Clustering' },
  subtitle: {
    pt: 'Descobrir relações e grupos nos dados numéricos.',
    en: 'Discovering relationships and groups in numeric data.',
  },
  example: {
    tool: 'relation',
    label: { pt: 'Abrir amostras', en: 'Open samples' },
    relation: {
      pot: 'relation',
      name: 'material_amostras',
      title: { pt: 'Amostras (exemplo)', en: 'Samples (example)' },
      columns: {
        id: 'id',
        amostra: { attribute_kind: ['text'], name: { pt: 'Amostra', en: 'Sample' }, mandatory: true },
        altura: { attribute_kind: ['float'], name: { pt: 'Altura (cm)', en: 'Height (cm)' } },
        peso: { attribute_kind: ['float'], name: { pt: 'Peso (kg)', en: 'Weight (kg)' } },
        idade: { attribute_kind: ['int'], name: { pt: 'Idade', en: 'Age' } },
      },
      items: [
        [1, 'A-01', 152.0, 48.0, 12],
        [2, 'A-02', 158.0, 52.0, 13],
        [3, 'A-03', 161.0, 55.0, 14],
        [4, 'B-01', 170.0, 65.0, 28],
        [5, 'B-02', 174.0, 70.0, 31],
        [6, 'B-03', 178.0, 74.0, 34],
        [7, 'B-04', 181.0, 79.0, 37],
        [8, 'C-01', 165.0, 60.0, 58],
        [9, 'C-02', 168.0, 63.0, 62],
        [10, 'C-03', 172.0, 68.0, 66],
      ],
    },
  },
};

/* ----------------------------------------------------------- Method content */

const demonstrativo = {
  estimatedMinutes: 15,
  subtitle: {
    pt: 'Demonstração ao vivo: correlação e clustering na relação de amostras.',
    en: 'Live demo: correlation and clustering in the samples relation.',
  },
  handout: {
    pt: [
      'A correlação mede como duas colunas numéricas variam em conjunto.',
      'O coeficiente de Pearson vai de -1 (inversa) a +1 (direta), passando por 0 (sem relação linear).',
      'Correlação não implica causalidade.',
      'O clustering agrupa linhas semelhantes a partir de várias colunas numéricas.',
      'Acompanhe na relação de amostras enquanto o formador demonstra.',
    ],
    en: [
      'Correlation measures how two numeric columns vary together.',
      "Pearson's coefficient ranges from -1 (inverse) to +1 (direct), with 0 meaning no linear relation.",
      'Correlation does not imply causation.',
      'Clustering groups similar rows from several numeric columns.',
      'Follow along in the samples relation while the trainer demonstrates.',
    ],
  },
  slides: [
    {
      id: 'intro',
      title: { pt: 'Análise de dados numéricos', en: 'Analysing numeric data' },
      body: {
        pt: 'A vista de Análise procura padrões nas colunas numéricas: relações entre pares de colunas (correlação) e grupos de linhas parecidas (clustering).',
        en: 'The Analysis view looks for patterns in numeric columns: relationships between pairs of columns (correlation) and groups of similar rows (clustering).',
      },
      notes: {
        pt: 'Situe os dois objetivos antes de abrir a ferramenta: relação entre colunas vs. grupos de linhas.',
        en: 'Frame the two goals before opening the tool: relationship between columns vs. groups of rows.',
      },
      method: { pt: 'Abra a relação de amostras e mostre as colunas altura, peso e idade.', en: 'Open the samples relation and show the height, weight and age columns.' },
      seconds: 75,
    },
    {
      id: 'correlation',
      title: { pt: 'Correlação de Pearson', en: 'Pearson correlation' },
      body: [
        { pt: 'O sinal indica a direção: positivo sobe junto, negativo sobe em sentido contrário.', en: 'The sign shows direction: positive rises together, negative moves the opposite way.' },
        { pt: 'O valor absoluto indica a força: perto de 1 é forte, perto de 0 é fraco.', en: 'The absolute value shows strength: near 1 is strong, near 0 is weak.' },
        { pt: 'Altura e peso sobem juntas — correlação positiva forte.', en: 'Height and weight rise together — a strong positive correlation.' },
      ],
      notes: {
        pt: 'Calcule a correlação altura~peso ao vivo e leia o coeficiente próximo de +1.',
        en: 'Compute the height~weight correlation live and read the coefficient near +1.',
      },
      method: { pt: 'Selecione altura e peso na vista de Análise e mostre o coeficiente real.', en: 'Select height and weight in the Analysis view and show the actual coefficient.' },
      image: {
        svg: scatterCorrelation,
        alt: { pt: 'Gráfico de dispersão com uma linha de tendência ascendente.', en: 'Scatter plot with an upward trend line.' },
        caption: { pt: 'Pontos a subir juntos indicam correlação positiva.', en: 'Points rising together indicate positive correlation.' },
      },
      seconds: 105,
    },
    {
      id: 'causation',
      title: { pt: 'Correlação não é causalidade', en: 'Correlation is not causation' },
      body: [
        { pt: 'Duas colunas correlacionadas podem não ter relação de causa-efeito.', en: 'Two correlated columns may have no cause-and-effect link.' },
        { pt: 'Pode existir uma terceira variável a explicar ambas.', en: 'A third variable may explain both of them.' },
        { pt: 'Use a correlação para levantar hipóteses, não para as provar.', en: 'Use correlation to raise hypotheses, not to prove them.' },
      ],
      notes: {
        pt: 'Dê um contraexemplo do quotidiano para fixar a ideia.',
        en: 'Give an everyday counterexample to anchor the idea.',
      },
      seconds: 75,
    },
    {
      id: 'clustering',
      title: { pt: 'Agrupar com clustering', en: 'Grouping with clustering' },
      body: [
        { pt: 'O clustering reúne linhas semelhantes com base em várias colunas numéricas.', en: 'Clustering brings together similar rows based on several numeric columns.' },
        { pt: 'Escolha as colunas (features) que fazem sentido para o agrupamento.', en: 'Choose the columns (features) that make sense for the grouping.' },
        { pt: 'Nas amostras surgem grupos naturais por altura, peso e idade.', en: 'In the samples, natural groups emerge by height, weight and age.' },
      ],
      notes: {
        pt: 'Corra o clustering com altura, peso e idade e mostre 2-3 grupos a formarem-se.',
        en: 'Run clustering with height, weight and age and show 2-3 groups forming.',
      },
      method: { pt: 'Atribua cada linha ao seu grupo ao vivo e leia a composição de cada cluster.', en: 'Assign each row to its group live and read each cluster’s membership.' },
      image: {
        svg: clusters,
        alt: { pt: 'Três conjuntos de pontos rodeados por círculos tracejados.', en: 'Three sets of dots ringed by dashed circles.' },
        caption: { pt: 'O clustering reúne linhas semelhantes em grupos.', en: 'Clustering gathers similar rows into groups.' },
      },
      seconds: 105,
    },
    {
      id: 'recap',
      title: { pt: 'Resumo', en: 'Recap' },
      body: [
        { pt: 'Correlação: relação entre duas colunas (sinal + força).', en: 'Correlation: relationship between two columns (sign + strength).' },
        { pt: 'Clustering: grupos de linhas semelhantes em várias colunas.', en: 'Clustering: groups of similar rows across several columns.' },
        { pt: 'Interprete sempre com cuidado: padrão não é prova.', en: 'Always interpret with care: a pattern is not a proof.' },
      ],
      notes: {
        pt: 'Convide o público a explorar outras combinações de colunas no exemplo.',
        en: 'Invite the audience to explore other column combinations in the example.',
      },
      seconds: 40,
    },
  ],
};

const expositivo = {
  estimatedMinutes: 10,
  subtitle: {
    pt: 'Visão geral rápida de correlação e clustering, em formato de exposição.',
    en: 'A quick lecture-style overview of correlation and clustering.',
  },
  handout: {
    pt: [
      'Correlação = como duas colunas variam em conjunto (Pearson, de -1 a +1).',
      'Sinal = direção; valor absoluto = força da relação.',
      'Correlação não prova causalidade.',
      'Clustering = grupos de linhas semelhantes a partir de várias colunas numéricas.',
    ],
    en: [
      'Correlation = how two columns vary together (Pearson, from -1 to +1).',
      'Sign = direction; absolute value = strength of the relationship.',
      'Correlation does not prove causation.',
      'Clustering = groups of similar rows from several numeric columns.',
    ],
  },
  slides: [
    {
      id: 'overview',
      title: { pt: 'O essencial num minuto', en: 'The essentials in one minute' },
      body: [
        { pt: 'A análise procura relações entre colunas e grupos de linhas.', en: 'Analysis looks for relationships between columns and groups of rows.' },
        { pt: 'Correlação compara duas colunas; clustering agrupa muitas linhas.', en: 'Correlation compares two columns; clustering groups many rows.' },
        { pt: 'Ambas funcionam sobre colunas numéricas.', en: 'Both work on numeric columns.' },
      ],
      notes: {
        pt: 'Fale de forma corrida; deixe os detalhes para o handout.',
        en: 'Speak in a flowing way; leave details for the handout.',
      },
      method: { pt: 'Exponha sem interagir com a ferramenta; ritmo rápido.', en: 'Present without interacting with the tool; keep the pace quick.' },
      image: {
        svg: scatterCorrelation,
        alt: { pt: 'Gráfico de dispersão com uma linha de tendência ascendente.', en: 'Scatter plot with an upward trend line.' },
        caption: { pt: 'Correlação compara colunas; clustering agrupa linhas.', en: 'Correlation compares columns; clustering groups rows.' },
      },
      seconds: 60,
    },
    {
      id: 'reading',
      title: { pt: 'Ler correlação e clusters', en: 'Reading correlation and clusters' },
      body: [
        { pt: 'Pearson perto de +1 ou -1 é forte; perto de 0 é fraco.', en: 'Pearson near +1 or -1 is strong; near 0 is weak.' },
        { pt: 'Os clusters dependem das colunas escolhidas como features.', en: 'Clusters depend on the columns chosen as features.' },
        { pt: 'Cuidado: correlação não é causa, e clusters não são verdades fixas.', en: 'Beware: correlation is not cause, and clusters are not fixed truths.' },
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
        { pt: 'Correlação mede relação entre duas colunas.', en: 'Correlation measures the relationship between two columns.' },
        { pt: 'Clustering descobre grupos de linhas semelhantes.', en: 'Clustering discovers groups of similar rows.' },
      ],
      notes: {
        pt: 'Aponte para o exemplo das amostras como trabalho autónomo.',
        en: 'Point to the samples example as self-paced work.',
      },
      seconds: 30,
    },
  ],
};

const desafio = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Os formandos analisam a relação de amostras com correlação e clustering.',
    en: 'Learners analyse the samples relation with correlation and clustering.',
  },
  handout: {
    pt: [
      'Abra a relação de amostras do exemplo.',
      'Desafio 1: calcule a correlação entre altura e peso. Que sinal e força?',
      'Desafio 2: calcule a correlação entre idade e altura. É mais fraca?',
      'Desafio 3: corra o clustering com altura, peso e idade e identifique os grupos.',
      'Confirme: que linhas caem no mesmo cluster e porquê?',
    ],
    en: [
      'Open the samples relation.',
      'Challenge 1: compute the correlation between height and weight. What sign and strength?',
      'Challenge 2: compute the correlation between age and height. Is it weaker?',
      'Challenge 3: run clustering with height, weight and age and identify the groups.',
      'Check: which rows fall in the same cluster and why?',
    ],
  },
  slides: [
    {
      id: 'setup',
      title: { pt: 'Preparação', en: 'Setup' },
      body: {
        pt: 'Abra a relação de amostras. Vai medir correlações e formar grupos sozinho(a) e comparar resultados no fim.',
        en: 'Open the samples relation. You will measure correlations and form groups on your own and compare results at the end.',
      },
      notes: {
        pt: 'Garanta que todos abriram o exemplo e localizam a vista de Análise.',
        en: 'Make sure everyone opened the example and can find the Analysis view.',
      },
      method: { pt: 'Distribua o desafio e circule a apoiar individualmente.', en: 'Hand out the challenge and circulate to support individually.' },
      image: {
        svg: scatterCorrelation,
        alt: { pt: 'Gráfico de dispersão com uma linha de tendência ascendente.', en: 'Scatter plot with an upward trend line.' },
        caption: { pt: 'Vai medir correlações e formar grupos nas amostras.', en: 'You will measure correlations and form groups in the samples.' },
      },
      seconds: 120,
    },
    {
      id: 'challenge-1',
      title: { pt: 'Desafio 1 — Altura e peso', en: 'Challenge 1 — Height and weight' },
      body: [
        { pt: 'Calcule a correlação entre altura e peso.', en: 'Compute the correlation between height and weight.' },
        { pt: 'Qual o sinal? É forte ou fraca?', en: 'What is the sign? Is it strong or weak?' },
      ],
      notes: {
        pt: 'Resposta: positiva e muito forte (coeficiente próximo de +1).',
        en: 'Answer: positive and very strong (coefficient near +1).',
      },
      seconds: 180,
    },
    {
      id: 'challenge-2',
      title: { pt: 'Desafio 2 — Idade e altura', en: 'Challenge 2 — Age and height' },
      body: [
        { pt: 'Calcule a correlação entre idade e altura.', en: 'Compute the correlation between age and height.' },
        { pt: 'Compare a força com a do Desafio 1.', en: 'Compare its strength with Challenge 1.' },
      ],
      notes: {
        pt: 'Resposta: muito mais fraca; a idade varia sem acompanhar a altura. Bom mote para falar de causalidade.',
        en: 'Answer: much weaker; age varies without tracking height. A good cue to discuss causation.',
      },
      seconds: 180,
    },
    {
      id: 'challenge-3',
      title: { pt: 'Desafio 3 — Clustering', en: 'Challenge 3 — Clustering' },
      body: [
        { pt: 'Corra o clustering com altura, peso e idade.', en: 'Run clustering with height, weight and age.' },
        { pt: 'Quantos grupos surgem? Que amostras ficam juntas?', en: 'How many groups appear? Which samples stay together?' },
      ],
      notes: {
        pt: 'Resposta: 3 grupos — A (jovens, mais baixos), B (adultos, mais altos/pesados), C (mais velhos, intermédios).',
        en: 'Answer: 3 groups — A (young, shorter), B (adults, taller/heavier), C (older, intermediate).',
      },
      image: {
        svg: clusters,
        alt: { pt: 'Três conjuntos de pontos rodeados por círculos tracejados.', en: 'Three sets of dots ringed by dashed circles.' },
        caption: { pt: 'Que amostras caem no mesmo cluster e porquê?', en: 'Which samples fall in the same cluster and why?' },
      },
      seconds: 180,
    },
    {
      id: 'debrief',
      title: { pt: 'Discussão', en: 'Debrief' },
      body: {
        pt: 'Comparem coeficientes e grupos. Que relação foi mais forte? Que features mudaram os clusters?',
        en: 'Compare coefficients and groups. Which relationship was strongest? Which features changed the clusters?',
      },
      notes: {
        pt: 'Reforce: correlação forte não prova causa; mudar features muda os clusters.',
        en: 'Reinforce: a strong correlation does not prove cause; changing features changes the clusters.',
      },
      seconds: 120,
    },
  ],
};

const grupo = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Em equipas, cada grupo investiga uma pergunta sobre as amostras.',
    en: 'In teams, each group investigates one question about the samples.',
  },
  handout: {
    pt: [
      'Formem grupos de 3-4 pessoas.',
      'Papéis: Piloto (mexe na ferramenta), Navegador (lê a tarefa), Relator (apresenta).',
      'Cada grupo recebe um par de colunas para correlacionar e um conjunto de features para clustering.',
      'Produzam: o coeficiente de correlação e a descrição dos grupos encontrados.',
      'Cada Relator apresenta a conclusão e diz se vê (ou não) causalidade.',
    ],
    en: [
      'Form groups of 3-4 people.',
      'Roles: Pilot (drives the tool), Navigator (reads the task), Reporter (presents).',
      'Each group gets a pair of columns to correlate and a set of features for clustering.',
      'Produce: the correlation coefficient and a description of the groups found.',
      'Each Reporter presents the conclusion and says whether they see causation (or not).',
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
        pt: 'Atribua pares diferentes a cada grupo (altura~peso, idade~peso, idade~altura) e features distintas para clustering.',
        en: 'Assign different pairs to each group (height~weight, age~weight, age~height) and distinct features for clustering.',
      },
      method: { pt: 'Defina papéis claros antes de abrir a ferramenta.', en: 'Set clear roles before opening the tool.' },
      image: {
        svg: analyticsTeam,
        alt: { pt: 'Uma dispersão com linha de tendência ladeada por três figuras.', en: 'A scatter with a trend line flanked by three figures.' },
        caption: { pt: 'Cada grupo investiga um par de colunas e um conjunto de features.', en: 'Each group investigates a pair of columns and a set of features.' },
      },
      seconds: 120,
    },
    {
      id: 'work',
      title: { pt: 'Mãos à obra', en: 'Get to work' },
      body: [
        { pt: 'Calculem a correlação do vosso par de colunas.', en: 'Compute the correlation for your pair of columns.' },
        { pt: 'Corram o clustering com as features atribuídas.', en: 'Run clustering with the assigned features.' },
        { pt: 'Descrevam os grupos: o que têm em comum?', en: 'Describe the groups: what do they have in common?' },
      ],
      notes: {
        pt: 'Circule pelos grupos e ajude a interpretar coeficientes e composição dos clusters.',
        en: 'Circulate among groups and help interpret coefficients and cluster membership.',
      },
      seconds: 360,
    },
    {
      id: 'present',
      title: { pt: 'Apresentar', en: 'Present' },
      body: {
        pt: 'Cada Relator partilha o coeficiente, os grupos encontrados e se há indício de causalidade.',
        en: 'Each Reporter shares the coefficient, the groups found and whether there is any hint of causation.',
      },
      notes: {
        pt: 'Compare resultados: que par teve a correlação mais forte? Que features deram grupos mais nítidos?',
        en: 'Compare results: which pair had the strongest correlation? Which features gave the clearest groups?',
      },
      seconds: 240,
    },
    {
      id: 'wrap',
      title: { pt: 'Síntese', en: 'Wrap-up' },
      body: {
        pt: 'Juntos, vimos como correlação e clustering revelam estrutura nos dados — sempre com leitura crítica.',
        en: 'Together, we saw how correlation and clustering reveal structure in data — always read critically.',
      },
      notes: {
        pt: 'Ligue a atividade ao valor de explorar dados antes de tirar conclusões.',
        en: 'Tie the activity to the value of exploring data before drawing conclusions.',
      },
      seconds: 60,
    },
  ],
};

/** @type {object[]} The four method-variant decks for this topic. */
export const ANALYTICS_DECKS = buildTopicDecks(BASE, {
  demonstrativo,
  expositivo,
  desafio,
  grupo,
});
