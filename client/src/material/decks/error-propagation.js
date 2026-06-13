/**
 * @file error-propagation.js — Sample deck: uncertainty / error propagation.
 *
 * Primary lens: level (intermediate). Interface: Error Propagator.
 * The example opens the Error Propagator tool page directly.
 *
 * @module material/decks/error-propagation
 */

export const ERROR_PROPAGATION = {
  id: 'error-propagation',
  interface: 'error-propagator',
  level: 'intermedio',
  features: ['formula'],
  title: { pt: 'Propagação de Incerteza', en: 'Error Propagation' },
  subtitle: {
    pt: 'Como a incerteza das medições se propaga nos cálculos.',
    en: 'How measurement uncertainty propagates through calculations.',
  },
  estimatedMinutes: 10,
  example: {
    tool: 'error-propagator',
    label: { pt: 'Abrir o Propagador de Erros', en: 'Open the Error Propagator' },
    href: '/logic.html',
  },
  handout: {
    pt: [
      'Toda a medição tem uma incerteza associada.',
      'A incerteza propaga-se segundo as derivadas parciais da fórmula.',
      'O Propagador de Erros calcula automaticamente a incerteza do resultado.',
    ],
    en: [
      'Every measurement carries an associated uncertainty.',
      'Uncertainty propagates according to the partial derivatives of the formula.',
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
      method: { pt: 'Peça estimativas de incerteza antes de mostrar a resposta.', en: 'Ask for uncertainty estimates before revealing the answer.' },
      seconds: 60,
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
        pt: 'Abra o exemplo e introduza uma fórmula simples ao vivo.',
        en: 'Open the example and enter a simple formula live.',
      },
      seconds: 75,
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
