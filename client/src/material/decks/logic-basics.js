/**
 * @file logic-basics.js — Topic: building logical expressions visually.
 *
 * Lens placement: interface = Logic Builder, level = intermediate,
 * features = logic. Published as FOUR method-variant decks. The shared example
 * opens the Logic Builder, which lives at the index page ('/') — not to be
 * confused with the Error Propagator at '/logic.html'. See
 * {@link module:material/decks/_method} for the method factory.
 *
 * @module material/decks/logic-basics
 */

import { buildTopicDecks } from './_method.js';
import { logicTree, logicChallenge, logicTeam } from './_illustrations.js';

/** Shared topic definition (same for all four methods). */
const BASE = {
  id: 'logic-basics',
  interface: 'logic',
  level: 'intermedio',
  features: ['logic'],
  title: { pt: 'Logic Builder', en: 'Logic Builder' },
  subtitle: {
    pt: 'Construir expressões lógicas de forma visual.',
    en: 'Building logical expressions visually.',
  },
  example: {
    tool: 'logic',
    label: { pt: 'Abrir o Logic Builder', en: 'Open the Logic Builder' },
    href: '/',
  },
};

/* ----------------------------------------------------------- Method content */

const demonstrativo = {
  estimatedMinutes: 12,
  subtitle: {
    pt: 'Demonstração ao vivo: construir uma expressão lógica passo a passo.',
    en: 'Live demo: building a logical expression step by step.',
  },
  handout: {
    pt: [
      'Uma expressão lógica devolve sempre verdadeiro ou falso.',
      'As condições combinam-se com E (AND), OU (OR) e NÃO (NOT).',
      'Expressões podem ser aninhadas para representar regras complexas.',
      'O Logic Builder permite montar e avaliar a expressão visualmente.',
    ],
    en: [
      'A logical expression always evaluates to true or false.',
      'Conditions combine with AND, OR and NOT.',
      'Expressions can be nested to represent complex rules.',
      'The Logic Builder lets you assemble and evaluate the expression visually.',
    ],
  },
  slides: [
    {
      id: 'why',
      title: { pt: 'O que é uma expressão lógica?', en: 'What is a logical expression?' },
      body: {
        pt: 'É uma combinação de condições que, no fim, resulta apenas em verdadeiro ou falso — a base de filtros, regras e decisões automáticas.',
        en: 'It is a combination of conditions that ultimately resolves to just true or false — the basis of filters, rules and automated decisions.',
      },
      notes: {
        pt: 'Comece com um exemplo do dia a dia: "se chove E é fim de semana, fico em casa".',
        en: 'Start with an everyday example: "if it rains AND it is the weekend, I stay home".',
      },
      method: { pt: 'Abra o Logic Builder e mostre a tela vazia onde se monta a expressão.', en: 'Open the Logic Builder and show the empty canvas where the expression is assembled.' },
      seconds: 75,
    },
    {
      id: 'operators',
      title: { pt: 'E, OU e NÃO', en: 'AND, OR and NOT' },
      body: [
        { pt: 'E (AND): verdadeiro só quando ambas as condições são verdadeiras.', en: 'AND: true only when both conditions are true.' },
        { pt: 'OU (OR): verdadeiro quando pelo menos uma condição é verdadeira.', en: 'OR: true when at least one condition is true.' },
        { pt: 'NÃO (NOT): inverte o valor da condição.', en: 'NOT: inverts the value of the condition.' },
      ],
      notes: {
        pt: 'Use uma tabela de verdade simples para fixar cada operador.',
        en: 'Use a simple truth table to anchor each operator.',
      },
      method: { pt: 'Adicione duas condições e ligue-as primeiro com E, depois com OU, comentando a diferença.', en: 'Add two conditions and join them first with AND, then with OR, narrating the difference.' },
      image: {
        svg: logicTree,
        alt: { pt: 'Árvore de expressão com um nó E a unir duas condições e um nó NÃO.', en: 'Expression tree with an AND node joining two conditions and a NOT node.' },
        caption: { pt: '∧ exige ambas, ∨ basta uma, ¬ inverte.', en: '∧ requires both, ∨ needs one, ¬ inverts.' },
      },
      seconds: 90,
    },
    {
      id: 'nesting',
      title: { pt: 'Aninhar condições', en: 'Nesting conditions' },
      body: [
        { pt: 'Agrupe condições entre parênteses para controlar a ordem.', en: 'Group conditions with parentheses to control the order.' },
        { pt: '(A OU B) E C é diferente de A OU (B E C).', en: '(A OR B) AND C differs from A OR (B AND C).' },
        { pt: 'O Logic Builder mostra a estrutura em árvore.', en: 'The Logic Builder shows the structure as a tree.' },
      ],
      notes: {
        pt: 'Mostre como mover um grupo muda completamente o resultado.',
        en: 'Show how moving a group completely changes the result.',
      },
      method: { pt: 'Construa (A OU B) E C ao vivo e depois reorganize para evidenciar a diferença.', en: 'Build (A OR B) AND C live and then rearrange it to highlight the difference.' },
      seconds: 90,
    },
    {
      id: 'evaluate',
      title: { pt: 'Avaliar o resultado', en: 'Evaluating the result' },
      body: [
        { pt: 'Atribua valores verdadeiro/falso a cada condição.', en: 'Assign true/false values to each condition.' },
        { pt: 'O Logic Builder calcula o valor final da expressão.', en: 'The Logic Builder computes the final value of the expression.' },
        { pt: 'Experimente trocar valores e veja o resultado mudar.', en: 'Try flipping values and watch the result change.' },
      ],
      notes: {
        pt: 'Sublinhe que avaliar a expressão é como testar a regra antes de a usar.',
        en: 'Stress that evaluating the expression is like testing the rule before using it.',
      },
      method: { pt: 'Alterne os valores das condições e mostre o resultado a recalcular em tempo real.', en: 'Toggle the condition values and show the result recalculating in real time.' },
      seconds: 75,
    },
    {
      id: 'recap',
      title: { pt: 'Resumo', en: 'Recap' },
      body: [
        { pt: 'Expressões lógicas resultam sempre em verdadeiro ou falso.', en: 'Logical expressions always resolve to true or false.' },
        { pt: 'E, OU e NÃO combinam condições; os parênteses dão ordem.', en: 'AND, OR and NOT combine conditions; parentheses give order.' },
        { pt: 'Servem para filtros e regras de negócio.', en: 'They power filters and business rules.' },
      ],
      notes: {
        pt: 'Convide o público a abrir o exemplo e montar a sua própria regra.',
        en: 'Invite the audience to open the example and build their own rule.',
      },
      seconds: 30,
    },
  ],
};

const expositivo = {
  estimatedMinutes: 10,
  subtitle: {
    pt: 'Visão geral rápida da lógica booleana e dos operadores.',
    en: 'A quick overview of boolean logic and the operators.',
  },
  handout: {
    pt: [
      'Expressão lógica = condições combinadas que dão verdadeiro ou falso.',
      'Operadores: E (AND), OU (OR), NÃO (NOT).',
      'Parênteses definem a ordem de avaliação.',
      'Usos típicos: filtros, validações e regras de negócio.',
    ],
    en: [
      'Logical expression = combined conditions that yield true or false.',
      'Operators: AND, OR, NOT.',
      'Parentheses define the evaluation order.',
      'Typical uses: filters, validations and business rules.',
    ],
  },
  slides: [
    {
      id: 'overview',
      title: { pt: 'O essencial num minuto', en: 'The essentials in one minute' },
      body: [
        { pt: 'Tudo se reduz a verdadeiro ou falso.', en: 'Everything reduces to true or false.' },
        { pt: 'E exige tudo; OU basta uma; NÃO inverte.', en: 'AND requires all; OR needs one; NOT inverts.' },
        { pt: 'Condições simples constroem regras complexas.', en: 'Simple conditions build complex rules.' },
      ],
      notes: {
        pt: 'Fale de forma corrida; não abra a ferramenta nesta variante.',
        en: 'Speak in a flowing way; do not open the tool in this variant.',
      },
      method: { pt: 'Exposição contínua, sem demonstração ao vivo.', en: 'Continuous exposition, no live demo.' },
      image: {
        svg: logicTree,
        alt: { pt: 'Árvore de expressão com um nó E a unir duas condições e um nó NÃO.', en: 'Expression tree with an AND node joining two conditions and a NOT node.' },
        caption: { pt: 'Condições simples constroem regras complexas.', en: 'Simple conditions build complex rules.' },
      },
      seconds: 60,
    },
    {
      id: 'nesting-and-use',
      title: { pt: 'Aninhar e aplicar', en: 'Nesting and applying' },
      body: [
        { pt: 'Parênteses agrupam condições e mudam o resultado.', en: 'Parentheses group conditions and change the result.' },
        { pt: 'A mesma lógica filtra dados e valida formulários.', en: 'The same logic filters data and validates forms.' },
      ],
      notes: {
        pt: 'Mencione que o exemplo permite explorar isto depois.',
        en: 'Mention that the example lets them explore this afterwards.',
      },
      seconds: 60,
    },
    {
      id: 'recap',
      title: { pt: 'Para reter', en: 'Takeaways' },
      body: [
        { pt: 'E, OU e NÃO são os blocos fundamentais.', en: 'AND, OR and NOT are the fundamental blocks.' },
        { pt: 'Os parênteses determinam o sentido da regra.', en: 'Parentheses determine the meaning of the rule.' },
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
    pt: 'Os formandos constroem expressões que satisfazem condições dadas.',
    en: 'Learners build expressions that satisfy given conditions.',
  },
  handout: {
    pt: [
      'Abra o Logic Builder.',
      'Desafio 1: "maior de idade E com bilhete" — monte a expressão.',
      'Desafio 2: "sócio OU convidado, mas NÃO banido" — monte a expressão.',
      'Desafio 3: aninhe "(VIP OU imprensa) E acreditado".',
      'Verifique cada uma atribuindo valores e avaliando o resultado.',
    ],
    en: [
      'Open the Logic Builder.',
      'Challenge 1: "of legal age AND has ticket" — build the expression.',
      'Challenge 2: "member OR guest, but NOT banned" — build the expression.',
      'Challenge 3: nest "(VIP OR press) AND accredited".',
      'Check each one by assigning values and evaluating the result.',
    ],
  },
  slides: [
    {
      id: 'setup',
      title: { pt: 'Preparação', en: 'Setup' },
      body: {
        pt: 'Abra o Logic Builder. Vai montar três expressões a partir de condições escritas em linguagem natural e avaliá-las.',
        en: 'Open the Logic Builder. You will build three expressions from conditions written in plain language and evaluate them.',
      },
      notes: {
        pt: 'Confirme que todos sabem adicionar condições e operadores.',
        en: 'Confirm everyone can add conditions and operators.',
      },
      method: { pt: 'Distribua os desafios e circule a apoiar individualmente.', en: 'Hand out the challenges and circulate to support individually.' },
      image: {
        svg: logicChallenge,
        alt: { pt: 'Uma árvore de portas lógicas (∧ sobre ∨ / ¬) ao lado de uma bandeira.', en: 'A boolean gate tree (∧ over ∨ / ¬) beside a goal flag.' },
        caption: { pt: 'Três expressões a construir e avaliar.', en: 'Three expressions to build and evaluate.' },
      },
      seconds: 120,
    },
    {
      id: 'challenge-1',
      title: { pt: 'Desafio 1 — E', en: 'Challenge 1 — AND' },
      body: [
        { pt: '"Maior de idade E com bilhete" pode entrar.', en: '"Of legal age AND has ticket" may enter.' },
        { pt: 'Quem entra se tiver bilhete mas for menor?', en: 'Who enters if they have a ticket but are underage?' },
      ],
      notes: {
        pt: 'Resposta: maior E bilhete. Menor com bilhete → falso (não entra).',
        en: 'Answer: age AND ticket. Underage with ticket → false (does not enter).',
      },
      seconds: 180,
    },
    {
      id: 'challenge-2',
      title: { pt: 'Desafio 2 — OU e NÃO', en: 'Challenge 2 — OR and NOT' },
      body: [
        { pt: '"Sócio OU convidado" mas "NÃO banido".', en: '"Member OR guest" but "NOT banned".' },
        { pt: 'Um sócio banido pode entrar?', en: 'Can a banned member enter?' },
      ],
      notes: {
        pt: 'Resposta: (sócio OU convidado) E NÃO banido. Sócio banido → falso.',
        en: 'Answer: (member OR guest) AND NOT banned. Banned member → false.',
      },
      seconds: 180,
    },
    {
      id: 'challenge-3',
      title: { pt: 'Desafio 3 — Aninhar', en: 'Challenge 3 — Nesting' },
      body: [
        { pt: 'Monte "(VIP OU imprensa) E acreditado".', en: 'Build "(VIP OR press) AND accredited".' },
        { pt: 'Compare com "VIP OU (imprensa E acreditado)".', en: 'Compare with "VIP OR (press AND accredited)".' },
      ],
      notes: {
        pt: 'Os parênteses mudam quem é admitido — discuta os dois casos.',
        en: 'Parentheses change who is admitted — discuss both cases.',
      },
      seconds: 180,
    },
    {
      id: 'debrief',
      title: { pt: 'Discussão', en: 'Debrief' },
      body: {
        pt: 'Comparem as expressões. Onde os parênteses fizeram diferença? O que foi mais difícil de traduzir?',
        en: 'Compare the expressions. Where did parentheses make a difference? What was hardest to translate?',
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
    pt: 'Em equipas, cada grupo constrói e explica uma regra composta diferente.',
    en: 'In teams, each group builds and explains a different compound rule.',
  },
  handout: {
    pt: [
      'Formem grupos de 3-4 pessoas.',
      'Papéis: Piloto (mexe na ferramenta), Navegador (lê a tarefa), Relator (apresenta).',
      'Cada grupo recebe uma regra de negócio diferente para modelar.',
      'Construam a expressão, aninhem o necessário e avaliem alguns casos.',
      'Cada Relator explica a regra e demonstra um caso verdadeiro e um falso.',
    ],
    en: [
      'Form groups of 3-4 people.',
      'Roles: Pilot (drives the tool), Navigator (reads the task), Reporter (presents).',
      'Each group gets a different business rule to model.',
      'Build the expression, nest as needed and evaluate a few cases.',
      'Each Reporter explains the rule and demonstrates one true and one false case.',
    ],
  },
  slides: [
    {
      id: 'teams',
      title: { pt: 'Formar equipas', en: 'Form teams' },
      body: [
        { pt: 'Grupos de 3-4 com papéis definidos.', en: 'Groups of 3-4 with defined roles.' },
        { pt: 'Cada grupo recebe uma regra composta diferente.', en: 'Each group gets a different compound rule.' },
      ],
      notes: {
        pt: 'Sugestões: elegibilidade para desconto, acesso a uma área, aprovação de pedido, envio grátis.',
        en: 'Suggestions: discount eligibility, area access, request approval, free shipping.',
      },
      method: { pt: 'Atribua regras distintas para comparar abordagens no fim.', en: 'Assign distinct rules to compare approaches at the end.' },
      image: {
        svg: logicTeam,
        alt: { pt: 'Três figuras, cada uma com um operador (∨ / ∧ / ¬) de uma regra composta.', en: 'Three figures, each holding one operator (∨ / ∧ / ¬) of a compound rule.' },
        caption: { pt: 'Cada grupo modela uma regra composta diferente.', en: 'Each group models a different compound rule.' },
      },
      seconds: 120,
    },
    {
      id: 'work',
      title: { pt: 'Mãos à obra', en: 'Get to work' },
      body: [
        { pt: 'Traduzam a regra em condições simples.', en: 'Translate the rule into simple conditions.' },
        { pt: 'Combinem com E, OU e NÃO e aninhem onde precisar.', en: 'Combine with AND, OR and NOT and nest where needed.' },
        { pt: 'Testem casos verdadeiros e falsos.', en: 'Test true and false cases.' },
      ],
      notes: {
        pt: 'Circule pelos grupos e ajude a clarificar regras ambíguas.',
        en: 'Circulate among groups and help clarify ambiguous rules.',
      },
      seconds: 360,
    },
    {
      id: 'present',
      title: { pt: 'Apresentar', en: 'Present' },
      body: {
        pt: 'Cada Relator explica a regra, mostra a expressão e avalia um caso verdadeiro e um falso.',
        en: 'Each Reporter explains the rule, shows the expression and evaluates one true and one false case.',
      },
      notes: {
        pt: 'Compare estruturas: onde foi preciso aninhar? Onde bastou um E ou OU?',
        en: 'Compare structures: where was nesting needed? Where did a single AND or OR suffice?',
      },
      seconds: 240,
    },
    {
      id: 'wrap',
      title: { pt: 'Síntese', en: 'Wrap-up' },
      body: {
        pt: 'Com poucos operadores, modelámos regras de negócio bem diferentes — essa é a força da lógica.',
        en: 'With just a few operators, we modelled very different business rules — that is the power of logic.',
      },
      notes: {
        pt: 'Ligue a atividade ao uso de regras em filtros e validações.',
        en: 'Tie the activity to using rules in filters and validations.',
      },
      seconds: 60,
    },
  ],
};

/** @type {object[]} The four method-variant decks for this topic. */
export const LOGIC_DECKS = buildTopicDecks(BASE, {
  demonstrativo,
  expositivo,
  desafio,
  grupo,
});
