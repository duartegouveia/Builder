/**
 * @file error-propagation.js — Topic: uncertainty / error propagation.
 *
 * Lens placement: interface = Error Propagator, level = intermediate,
 * features = formula. Published as FOUR method-variant decks. The shared example
 * opens the Error Propagator tool page directly (no curated relation). See
 * {@link module:material/decks/_method} for the method factory.
 *
 * @module material/decks/error-propagation
 */

import { buildTopicDecks } from './_method.js';
import { uncertaintyBars, errorChallenge, errorTeam } from './_illustrations.js';

/** Shared topic definition (same for all four methods). */
const BASE = {
  id: 'error-propagation',
  interface: 'error-propagator',
  level: 'intermedio',
  features: ['formula'],
  title: { pt: 'Propagação de Incerteza', en: 'Error Propagation' },
  subtitle: {
    pt: 'Como a incerteza das medições se propaga nos cálculos.',
    en: 'How measurement uncertainty propagates through calculations.',
  },
  example: {
    tool: 'error-propagator',
    label: { pt: 'Abrir o Propagador de Erros', en: 'Open the Error Propagator' },
    href: '/logic.html',
  },
};

/* ----------------------------------------------------------- Method content */

const demonstrativo = {
  estimatedMinutes: 10,
  subtitle: {
    pt: 'Demonstração ao vivo: do problema ao resultado com incerteza.',
    en: 'Live demo: from the problem to the result with uncertainty.',
  },
  handout: {
    pt: [
      'Toda a medição tem uma incerteza associada.',
      'A incerteza propaga-se segundo as derivadas parciais da fórmula.',
      'A incerteza combina-se em quadratura para variáveis independentes.',
      'O Propagador de Erros calcula automaticamente a incerteza do resultado.',
    ],
    en: [
      'Every measurement carries an associated uncertainty.',
      'Uncertainty propagates according to the partial derivatives of the formula.',
      'Uncertainties combine in quadrature for independent variables.',
      'The Error Propagator computes the result uncertainty automatically.',
    ],
  },
  slides: [
    {
      id: 'why',
      title: { pt: 'Porquê propagar a incerteza?', en: 'Why propagate uncertainty?' },
      body: {
        pt: 'Quando combinamos várias medições numa fórmula, o resultado herda a incerteza de cada uma. Ignorá-la leva a conclusões erradas.',
        en: 'When we combine measurements in a formula, the result inherits each one’s uncertainty. Ignoring it leads to wrong conclusions.',
      },
      notes: {
        pt: 'Dê um exemplo concreto: medir uma área a partir de comprimento e largura.',
        en: 'Give a concrete example: measuring an area from length and width.',
      },
      method: { pt: 'Mostre uma régua e pergunte qual a incerteza de uma leitura.', en: 'Show a ruler and ask what the uncertainty of a reading is.' },
      seconds: 75,
    },
    {
      id: 'rule',
      title: { pt: 'A regra geral', en: 'The general rule' },
      body: [
        { pt: 'A incerteza combina-se em quadratura para variáveis independentes.', en: 'Uncertainties combine in quadrature for independent variables.' },
        { pt: 'Cada termo é a derivada parcial vezes a incerteza da variável.', en: 'Each term is the partial derivative times the variable’s uncertainty.' },
      ],
      notes: {
        pt: 'Não é preciso decorar fórmulas: a ferramenta faz as derivadas.',
        en: 'No need to memorise formulas: the tool does the derivatives.',
      },
      seconds: 75,
    },
    {
      id: 'tool',
      title: { pt: 'Usar o Propagador de Erros', en: 'Using the Error Propagator' },
      body: [
        { pt: 'Escreva a fórmula com as suas variáveis.', en: 'Write the formula with your variables.' },
        { pt: 'Indique o valor e a incerteza de cada variável.', en: 'Enter each variable’s value and uncertainty.' },
        { pt: 'Leia o resultado com a incerteza já calculada.', en: 'Read the result with its computed uncertainty.' },
      ],
      notes: {
        pt: 'Abra o exemplo e introduza A = c * l ao vivo.',
        en: 'Open the example and enter A = c * l live.',
      },
      method: { pt: 'Calcule a área de um retângulo medido e mostre a incerteza propagada.', en: 'Compute the area of a measured rectangle and show the propagated uncertainty.' },
      image: {
        svg: uncertaintyBars,
        alt: { pt: 'Barras com marcas de erro ± a representar a incerteza de cada medição.', en: 'Bars with ± error marks representing each measurement’s uncertainty.' },
        caption: { pt: 'Cada valor é uma medição ± a sua incerteza.', en: 'Each value is a measurement ± its uncertainty.' },
      },
      seconds: 90,
    },
    {
      id: 'recap',
      title: { pt: 'Resumo', en: 'Recap' },
      body: [
        { pt: 'Resultados sem incerteza são incompletos.', en: 'Results without uncertainty are incomplete.' },
        { pt: 'A propagação segue as derivadas parciais.', en: 'Propagation follows the partial derivatives.' },
        { pt: 'A ferramenta automatiza todo o cálculo.', en: 'The tool automates the whole calculation.' },
      ],
      notes: {
        pt: 'Reforce a ligação à prática laboratorial do público.',
        en: 'Reinforce the link to the audience’s lab practice.',
      },
      seconds: 30,
    },
  ],
};

const expositivo = {
  estimatedMinutes: 10,
  subtitle: {
    pt: 'Exposição rápida do conceito e da regra de propagação.',
    en: 'A quick lecture on the concept and the propagation rule.',
  },
  handout: {
    pt: [
      'Medição = valor ± incerteza.',
      'O erro propaga-se pelas derivadas parciais da fórmula.',
      'Variáveis independentes combinam-se em quadratura.',
      'A ferramenta calcula tudo a partir da fórmula que escrever.',
    ],
    en: [
      'Measurement = value ± uncertainty.',
      'Error propagates through the formula’s partial derivatives.',
      'Independent variables combine in quadrature.',
      'The tool computes everything from the formula you write.',
    ],
  },
  slides: [
    {
      id: 'concept',
      title: { pt: 'O conceito num minuto', en: 'The concept in one minute' },
      body: [
        { pt: 'Cada medição é um valor com uma margem.', en: 'Each measurement is a value with a margin.' },
        { pt: 'Combinar medições combina também as margens.', en: 'Combining measurements also combines the margins.' },
      ],
      notes: {
        pt: 'Mantenha o ritmo; não abra a ferramenta nesta variante.',
        en: 'Keep the pace; do not open the tool in this variant.',
      },
      method: { pt: 'Exposição contínua, sem demonstração ao vivo.', en: 'Continuous exposition, no live demo.' },
      seconds: 60,
    },
    {
      id: 'rule',
      title: { pt: 'A regra de propagação', en: 'The propagation rule' },
      body: [
        { pt: 'Derivada parcial × incerteza, termo a termo.', en: 'Partial derivative × uncertainty, term by term.' },
        { pt: 'Soma em quadratura para variáveis independentes.', en: 'Sum in quadrature for independent variables.' },
      ],
      notes: {
        pt: 'Sublinhe que a ferramenta faz as derivadas por si.',
        en: 'Stress that the tool does the derivatives for you.',
      },
      image: {
        svg: uncertaintyBars,
        alt: { pt: 'Barras com marcas de erro ± a representar a incerteza de cada medição.', en: 'Bars with ± error marks representing each measurement’s uncertainty.' },
        caption: { pt: 'Derivada parcial × incerteza, somada em quadratura.', en: 'Partial derivative × uncertainty, summed in quadrature.' },
      },
      seconds: 60,
    },
    {
      id: 'recap',
      title: { pt: 'Para reter', en: 'Takeaways' },
      body: [
        { pt: 'Reportar sempre valor ± incerteza.', en: 'Always report value ± uncertainty.' },
        { pt: 'Deixe o cálculo para a ferramenta.', en: 'Leave the calculation to the tool.' },
      ],
      notes: {
        pt: 'Aponte o exemplo como exercício posterior.',
        en: 'Point to the example as later practice.',
      },
      seconds: 30,
    },
  ],
};

const desafio = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Os formandos propagam a incerteza em problemas reais.',
    en: 'Learners propagate uncertainty in real problems.',
  },
  handout: {
    pt: [
      'Abra o Propagador de Erros.',
      'Desafio 1: área A = c · l, com c = 10,0 ± 0,1 e l = 5,0 ± 0,1.',
      'Desafio 2: densidade ρ = m / V, com m = 50,0 ± 0,5 e V = 20,0 ± 0,2.',
      'Compare a incerteza relativa de cada resultado.',
      'Qual variável domina a incerteza? Porquê?',
    ],
    en: [
      'Open the Error Propagator.',
      'Challenge 1: area A = w · l, with w = 10.0 ± 0.1 and l = 5.0 ± 0.1.',
      'Challenge 2: density ρ = m / V, with m = 50.0 ± 0.5 and V = 20.0 ± 0.2.',
      'Compare the relative uncertainty of each result.',
      'Which variable dominates the uncertainty? Why?',
    ],
  },
  slides: [
    {
      id: 'setup',
      title: { pt: 'Preparação', en: 'Setup' },
      body: {
        pt: 'Abra o Propagador de Erros. Vai resolver dois problemas e comparar as incertezas relativas.',
        en: 'Open the Error Propagator. You will solve two problems and compare the relative uncertainties.',
      },
      notes: {
        pt: 'Confirme que todos sabem escrever a fórmula e os valores.',
        en: 'Confirm everyone can enter the formula and values.',
      },
      method: { pt: 'Entregue os dados e deixe explorar antes de discutir.', en: 'Hand out the data and let them explore before discussing.' },
      image: {
        svg: errorChallenge,
        alt: { pt: 'Uma medição com barra de erro a propagar para um resultado, com bandeira.', en: 'A measurement with an error bar propagating into a result, with a flag.' },
        caption: { pt: 'Dois problemas para propagar a incerteza.', en: 'Two problems to propagate uncertainty.' },
      },
      seconds: 120,
    },
    {
      id: 'challenge-1',
      title: { pt: 'Desafio 1 — Área', en: 'Challenge 1 — Area' },
      body: [
        { pt: 'A = c · l, com c = 10,0 ± 0,1 e l = 5,0 ± 0,1.', en: 'A = w · l, with w = 10.0 ± 0.1 and l = 5.0 ± 0.1.' },
        { pt: 'Qual a incerteza absoluta e relativa de A?', en: 'What are the absolute and relative uncertainties of A?' },
      ],
      notes: {
        pt: 'A ≈ 50 com incerteza ≈ 1,1 (≈ 2,2%).',
        en: 'A ≈ 50 with uncertainty ≈ 1.1 (≈ 2.2%).',
      },
      seconds: 240,
    },
    {
      id: 'challenge-2',
      title: { pt: 'Desafio 2 — Densidade', en: 'Challenge 2 — Density' },
      body: [
        { pt: 'ρ = m / V, com m = 50,0 ± 0,5 e V = 20,0 ± 0,2.', en: 'ρ = m / V, with m = 50.0 ± 0.5 and V = 20.0 ± 0.2.' },
        { pt: 'Compare a incerteza relativa com a do Desafio 1.', en: 'Compare the relative uncertainty with Challenge 1.' },
      ],
      notes: {
        pt: 'As incertezas relativas (1% e 1%) somam-se em quadratura.',
        en: 'Relative uncertainties (1% and 1%) add in quadrature.',
      },
      seconds: 240,
    },
    {
      id: 'debrief',
      title: { pt: 'Discussão', en: 'Debrief' },
      body: {
        pt: 'Qual variável domina cada resultado? Como reduzir a incerteza?',
        en: 'Which variable dominates each result? How would you reduce the uncertainty?',
      },
      notes: {
        pt: 'Conclua: medir melhor a variável dominante rende mais.',
        en: 'Conclude: measuring the dominant variable better pays off most.',
      },
      seconds: 120,
    },
  ],
};

const grupo = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Em equipas, cada grupo propaga a incerteza de uma fórmula diferente.',
    en: 'In teams, each group propagates uncertainty for a different formula.',
  },
  handout: {
    pt: [
      'Formem grupos de 3-4 pessoas.',
      'Papéis: Piloto (introduz na ferramenta), Navegador (lê os dados), Relator (apresenta).',
      'Cada grupo recebe uma fórmula física diferente.',
      'Calculem o resultado e a sua incerteza; identifiquem a variável dominante.',
      'Cada Relator apresenta a fórmula e a conclusão.',
    ],
    en: [
      'Form groups of 3-4 people.',
      'Roles: Pilot (enters into the tool), Navigator (reads the data), Reporter (presents).',
      'Each group gets a different physics formula.',
      'Compute the result and its uncertainty; identify the dominant variable.',
      'Each Reporter presents the formula and the conclusion.',
    ],
  },
  slides: [
    {
      id: 'teams',
      title: { pt: 'Formar equipas', en: 'Form teams' },
      body: [
        { pt: 'Grupos de 3-4 com papéis definidos.', en: 'Groups of 3-4 with defined roles.' },
        { pt: 'Cada grupo recebe uma fórmula diferente.', en: 'Each group gets a different formula.' },
      ],
      notes: {
        pt: 'Sugestões: período do pêndulo, lei de Ohm, energia cinética, velocidade média.',
        en: 'Suggestions: pendulum period, Ohm’s law, kinetic energy, average speed.',
      },
      method: { pt: 'Atribua fórmulas distintas para comparar resultados no fim.', en: 'Assign distinct formulas to compare results at the end.' },
      image: {
        svg: errorTeam,
        alt: { pt: 'Várias medições com barras de erro sob três figuras.', en: 'Several measurements with error bars under three figures.' },
        caption: { pt: 'Cada grupo propaga a incerteza de uma fórmula diferente.', en: 'Each group propagates uncertainty for a different formula.' },
      },
      seconds: 120,
    },
    {
      id: 'work',
      title: { pt: 'Mãos à obra', en: 'Get to work' },
      body: [
        { pt: 'Escrevam a fórmula no Propagador de Erros.', en: 'Write the formula into the Error Propagator.' },
        { pt: 'Introduzam valores e incertezas plausíveis.', en: 'Enter plausible values and uncertainties.' },
        { pt: 'Identifiquem a variável que mais pesa na incerteza.', en: 'Identify the variable that weighs most on the uncertainty.' },
      ],
      notes: {
        pt: 'Circule e ajude com a notação das fórmulas.',
        en: 'Circulate and help with formula notation.',
      },
      seconds: 360,
    },
    {
      id: 'present',
      title: { pt: 'Apresentar', en: 'Present' },
      body: {
        pt: 'Cada Relator mostra a fórmula, o resultado e a variável dominante.',
        en: 'Each Reporter shows the formula, the result and the dominant variable.',
      },
      notes: {
        pt: 'Compare padrões: divisões e potências amplificam a incerteza.',
        en: 'Compare patterns: divisions and powers amplify uncertainty.',
      },
      seconds: 240,
    },
    {
      id: 'wrap',
      title: { pt: 'Síntese', en: 'Wrap-up' },
      body: {
        pt: 'A mesma regra serve qualquer fórmula — a ferramenta trata das derivadas.',
        en: 'The same rule serves any formula — the tool handles the derivatives.',
      },
      notes: {
        pt: 'Ligue à importância de reportar incertezas em relatórios.',
        en: 'Tie to the importance of reporting uncertainties in reports.',
      },
      seconds: 60,
    },
  ],
};

/** @type {object[]} The four method-variant decks for this topic. */
export const ERROR_PROPAGATION_DECKS = buildTopicDecks(BASE, {
  demonstrativo,
  expositivo,
  desafio,
  grupo,
});
