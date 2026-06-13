/**
 * @file logic-builder.js — Commercial topic: "Construa lógica que faz sentido".
 *
 * Primary lens: interface (Logic Builder). Level: intermediate. Feature tags: formula, logic.
 * Carries an href-based example that opens the Logic Builder so the audience can compose and
 * evaluate expressions live. Ships four coherent time variants (2/5/10/20 min) via
 * {@link module:material/topic}.
 *
 * @module material/topics/logic-builder
 */

import { defineTopic } from '../topic.js';

/** Href-based live example reused by every variant. */
const LOGIC_EXAMPLE = {
  tool: 'logic',
  label: { pt: 'Abrir o Logic Builder', en: 'Open the Logic Builder' },
  href: '/index.html',
};

const HANDOUT = {
  pt: [
    'O Logic Builder transforma regras emaranhadas de "se/então" numa estrutura visual clara.',
    'Componha condições e cálculos arrastando blocos — sem escrever código.',
    'Avalie a expressão ao vivo e veja o resultado mudar a cada ajuste.',
    'Mostre a lógica a quem não programa e ganhe acordo numa só conversa.',
  ],
  en: [
    'The Logic Builder turns tangled if/then rules into a clear visual structure.',
    'Compose conditions and calculations by arranging blocks — no code required.',
    'Evaluate the expression live and watch the result change with every tweak.',
    'Show the logic to non-programmers and reach agreement in a single conversation.',
  ],
};

export const LOGIC_BUILDER_TOPIC = defineTopic({
  id: 'logic-builder',
  interface: 'logic',
  level: 'intermedio',
  features: ['formula', 'logic'],
  title: { pt: 'Construa lógica que faz sentido', en: 'Build logic that makes sense' },
  subtitle: {
    pt: 'Regras complexas, visíveis e acordadas por toda a gente.',
    en: 'Complex rules, made visible and agreed by everyone.',
  },
  example: LOGIC_EXAMPLE,
  handout: HANDOUT,
  variants: {
    /* ----------------------------------------------------------------- 2 min */
    2: {
      subtitle: { pt: 'A lógica clara em dois minutos.', en: 'Clear logic in two minutes.' },
      slides: [
        {
          id: 'hook',
          title: { pt: 'A regra que ninguém consegue explicar', en: 'The rule nobody can explain' },
          body: {
            pt: 'Um "se/então" dentro de outro, dentro de outro. Funciona, mas ninguém se atreve a tocar. O Logic Builder torna essa lógica visível.',
            en: 'An if/then inside another, inside another. It works, but nobody dares touch it. The Logic Builder makes that logic visible.',
          },
          notes: {
            pt: 'Abra com a dor: lógica que só uma pessoa entende. Vinte segundos, sem rodeios.',
            en: 'Open with the pain: logic only one person understands. Twenty seconds, no detours.',
          },
          seconds: 30,
        },
        {
          id: 'payoff',
          title: { pt: 'Veja a lógica, não o código', en: 'See the logic, not the code' },
          body: [
            { pt: 'Condições e cálculos como blocos que encaixam.', en: 'Conditions and calculations as blocks that snap together.' },
            { pt: 'Avalie ao vivo e veja o resultado no momento.', en: 'Evaluate live and see the result instantly.' },
          ],
          notes: {
            pt: 'Mostre uma expressão a montar-se e o resultado a mudar em tempo real.',
            en: 'Show an expression being assembled and the result changing in real time.',
          },
          seconds: 45,
        },
        {
          id: 'cta',
          title: { pt: 'Experimente agora', en: 'Try it now' },
          body: {
            pt: 'Abra o Logic Builder e construa a sua primeira condição em segundos.',
            en: 'Open the Logic Builder and build your first condition in seconds.',
          },
          notes: {
            pt: 'Termine com o botão "Abrir o Logic Builder" projetado. Convite direto.',
            en: 'End with the "Open the Logic Builder" button on screen. A direct invitation.',
          },
          seconds: 30,
        },
      ],
    },
    /* ----------------------------------------------------------------- 5 min */
    5: {
      slides: [
        {
          id: 'problem',
          title: { pt: 'Quando as regras viram um nó', en: 'When rules become a knot' },
          body: {
            pt: 'Descontos, elegibilidade, aprovações — tudo escondido em fórmulas que ninguém revê. Quando algo falha, a culpa anda à procura de dono.',
            en: 'Discounts, eligibility, approvals — all buried in formulas nobody reviews. When something breaks, blame goes looking for an owner.',
          },
          notes: { pt: 'Ancore na confiança: lógica opaca trava decisões e gera medo de mudar.', en: 'Anchor on trust: opaque logic stalls decisions and breeds fear of change.' },
          seconds: 50,
        },
        {
          id: 'compose',
          title: { pt: 'Compor em vez de programar', en: 'Compose instead of program' },
          body: [
            { pt: 'Arraste condições, operadores e valores para a tela.', en: 'Drag conditions, operators and values onto the canvas.' },
            { pt: 'E/Ou, maior que, igual a — tudo legível à primeira.', en: 'And/Or, greater than, equals — all readable at a glance.' },
            { pt: 'A estrutura mostra a intenção, não a sintaxe.', en: 'The structure shows the intent, not the syntax.' },
          ],
          notes: { pt: 'Monte uma regra simples de elegibilidade ao vivo.', en: 'Build a simple eligibility rule live.' },
          seconds: 70,
        },
        {
          id: 'evaluate',
          title: { pt: 'Avaliar ao vivo', en: 'Evaluate live' },
          body: [
            { pt: 'Mude um valor de entrada e veja o resultado mudar.', en: 'Change an input value and watch the result change.' },
            { pt: 'Teste casos limite antes de pôr em produção.', en: 'Test edge cases before going to production.' },
          ],
          notes: { pt: 'Experimente um valor que faça a condição virar de verdadeiro para falso.', en: 'Try a value that flips the condition from true to false.' },
          method: { pt: 'Peça ao público o caso limite a testar.', en: 'Ask the audience for the edge case to test.' },
          seconds: 70,
        },
        {
          id: 'communicate',
          title: { pt: 'Falar a mesma língua', en: 'Speak the same language' },
          body: {
            pt: 'Negócio, finanças e produto olham para a mesma tela e concordam. A lógica deixa de viver só na cabeça de uma pessoa.',
            en: 'Business, finance and product look at the same canvas and agree. The logic stops living in just one person\'s head.',
          },
          notes: { pt: 'Sublinhe o valor de partilhar a lógica com não programadores.', en: 'Stress the value of sharing the logic with non-programmers.' },
          seconds: 50,
        },
        {
          id: 'cta',
          title: { pt: 'Mãos à obra', en: 'Get hands-on' },
          body: {
            pt: 'Abra o Logic Builder e recrie a regra mais confusa do seu dia a dia.',
            en: 'Open the Logic Builder and rebuild the most confusing rule from your daily work.',
          },
          notes: { pt: 'Deixe um desafio concreto que a ferramenta consegue resolver.', en: 'Leave a concrete challenge the tool can solve.' },
          seconds: 40,
        },
      ],
    },
    /* ---------------------------------------------------------------- 10 min */
    10: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'O que é o Logic Builder?', en: 'What is the Logic Builder?' },
          body: {
            pt: 'Uma forma visual de construir expressões lógicas e matemáticas — montar, avaliar e raciocinar sobre regras sem escrever código.',
            en: 'A visual way to build logical and mathematical expressions — assemble, evaluate and reason about rules without writing code.',
          },
          notes: { pt: 'Situe a ferramenta no dia a dia antes de entrar em detalhe.', en: 'Place the tool in daily work before going into detail.' },
          seconds: 60,
        },
        {
          id: 'blocks',
          title: { pt: 'Blocos que encaixam', en: 'Blocks that snap together' },
          body: [
            { pt: 'Valores, campos e constantes como peças de base.', en: 'Values, fields and constants as base pieces.' },
            { pt: 'Operadores lógicos e aritméticos para os ligar.', en: 'Logical and arithmetic operators to connect them.' },
            { pt: 'A árvore da expressão mostra a ordem e o âmbito.', en: 'The expression tree shows order and scope.' },
          ],
          notes: { pt: 'Aponte a estrutura em árvore enquanto monta a expressão.', en: 'Point at the tree structure as you build the expression.' },
          seconds: 70,
        },
        {
          id: 'conditions',
          title: { pt: 'Condições compostas, sem parênteses perdidos', en: 'Composite conditions, no lost parentheses' },
          body: [
            { pt: 'Combine E/Ou sem se perder na precedência.', en: 'Combine And/Or without getting lost in precedence.' },
            { pt: 'O agrupamento é visível, não adivinhado.', en: 'Grouping is visible, not guessed.' },
            { pt: 'Negue, aninhe e reorganize arrastando.', en: 'Negate, nest and rearrange by dragging.' },
          ],
          notes: { pt: 'Mostre como mover um bloco muda o agrupamento.', en: 'Show how moving a block changes the grouping.' },
          method: { pt: 'Construa uma condição com E e Ou misturados e peça ao público o resultado esperado.', en: 'Build a condition mixing And and Or and ask the audience the expected result.' },
          seconds: 80,
        },
        {
          id: 'math',
          title: { pt: 'Cálculo lado a lado com a lógica', en: 'Calculation alongside logic' },
          body: {
            pt: 'Some, multiplique, aplique percentagens e use o resultado dentro de uma condição. Lógica e matemática vivem na mesma expressão.',
            en: 'Add, multiply, apply percentages and use the result inside a condition. Logic and maths live in the same expression.',
          },
          notes: { pt: 'Calcule um desconto e use-o como limiar de uma condição.', en: 'Compute a discount and use it as the threshold of a condition.' },
          seconds: 70,
        },
        {
          id: 'evaluate',
          title: { pt: 'Avaliação ao vivo', en: 'Live evaluation' },
          body: [
            { pt: 'Cada alteração recalcula o resultado na hora.', en: 'Every change recalculates the result instantly.' },
            { pt: 'Veja que ramo decidiu o resultado final.', en: 'See which branch decided the final result.' },
          ],
          notes: { pt: 'Altere entradas e destaque o caminho que a expressão seguiu.', en: 'Change inputs and highlight the path the expression took.' },
          seconds: 80,
        },
        {
          id: 'share',
          title: { pt: 'Lógica que se explica sozinha', en: 'Logic that explains itself' },
          body: {
            pt: 'Em vez de descrever a regra por email, mostra-se. Quem aprova vê exatamente o que vai acontecer.',
            en: 'Instead of describing the rule over email, you show it. Approvers see exactly what will happen.',
          },
          notes: { pt: 'Reforce o ganho de comunicação com partes não técnicas.', en: 'Reinforce the communication gain with non-technical stakeholders.' },
          seconds: 70,
        },
        {
          id: 'recap',
          title: { pt: 'Resumo e próximo passo', en: 'Recap and next step' },
          body: [
            { pt: 'Lógica visível em vez de código escondido.', en: 'Visible logic instead of hidden code.' },
            { pt: 'Compor, avaliar e partilhar numa só tela.', en: 'Compose, evaluate and share on a single canvas.' },
            { pt: 'Abra o Logic Builder e recrie uma regra real.', en: 'Open the Logic Builder and rebuild a real rule.' },
          ],
          notes: { pt: 'Convide à exploração imediata com o exemplo.', en: 'Invite immediate exploration with the example.' },
          seconds: 50,
        },
      ],
    },
    /* ---------------------------------------------------------------- 20 min */
    20: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'Porque é que a lógica nos escapa', en: 'Why logic slips away from us' },
          body: {
            pt: 'Começa com uma regra simples. Depois vêm as exceções, e as exceções às exceções. A certa altura, ninguém ousa mexer.',
            en: 'It starts with a simple rule. Then come the exceptions, and the exceptions to the exceptions. At some point, nobody dares touch it.',
          },
          notes: { pt: 'História partilhada: ganhe a sala com empatia antes da solução.', en: 'A shared story: win the room with empathy before the solution.' },
          seconds: 70,
        },
        {
          id: 'concept',
          title: { pt: 'A ideia central: tornar a lógica visível', en: 'The core idea: make logic visible' },
          body: {
            pt: 'O Logic Builder pede-lhe que desenhe a regra como uma estrutura, não como texto. O que está visível pode ser revisto, discutido e melhorado.',
            en: 'The Logic Builder asks you to draw the rule as a structure, not as text. What is visible can be reviewed, discussed and improved.',
          },
          notes: { pt: 'Enquadre a visualização como uma ferramenta de confiança, não um enfeite.', en: 'Frame visualisation as a trust tool, not decoration.' },
          seconds: 70,
        },
        {
          id: 'building-blocks',
          title: { pt: 'As peças de base', en: 'The building blocks' },
          body: [
            { pt: 'Valores fixos, campos de dados e constantes.', en: 'Fixed values, data fields and constants.' },
            { pt: 'Operadores: lógicos, de comparação e aritméticos.', en: 'Operators: logical, comparison and arithmetic.' },
            { pt: 'Cada peça tem um lugar claro na expressão.', en: 'Each piece has a clear place in the expression.' },
          ],
          notes: { pt: 'Apresente a paleta de blocos disponíveis.', en: 'Introduce the palette of available blocks.' },
          seconds: 80,
        },
        {
          id: 'tree',
          title: { pt: 'A árvore da expressão', en: 'The expression tree' },
          body: {
            pt: 'Em vez de uma linha cheia de parênteses, vê uma árvore. O âmbito de cada operação é evidente — o que pertence a quê deixa de ser adivinhação.',
            en: 'Instead of a line full of parentheses, you see a tree. The scope of each operation is obvious — what belongs to what is no longer guesswork.',
          },
          notes: { pt: 'Compare a mesma regra em texto e em árvore.', en: 'Compare the same rule as text and as a tree.' },
          method: { pt: 'Mostre uma fórmula textual densa e reconstrua-a visualmente com o público.', en: 'Show a dense textual formula and rebuild it visually with the audience.' },
          seconds: 90,
        },
        {
          id: 'composing',
          title: { pt: 'Compor condições passo a passo', en: 'Composing conditions step by step' },
          body: [
            { pt: 'Comece por uma condição simples e válida.', en: 'Start with a single, valid condition.' },
            { pt: 'Adicione E/Ou para cobrir mais casos.', en: 'Add And/Or to cover more cases.' },
            { pt: 'Aninhe grupos para exceções específicas.', en: 'Nest groups for specific exceptions.' },
          ],
          notes: { pt: 'Construa uma regra de aprovação com vários níveis.', en: 'Build a multi-level approval rule.' },
          seconds: 90,
        },
        {
          id: 'math',
          title: { pt: 'Matemática dentro da lógica', en: 'Maths inside the logic' },
          body: {
            pt: 'Calcule um total, aplique uma margem e compare-a com um limiar — tudo na mesma expressão. A regra reflete o negócio, não um atalho técnico.',
            en: 'Compute a total, apply a margin and compare it to a threshold — all in one expression. The rule mirrors the business, not a technical shortcut.',
          },
          notes: { pt: 'Combine um cálculo de margem com uma decisão de aprovação.', en: 'Combine a margin calculation with an approval decision.' },
          seconds: 80,
        },
        {
          id: 'evaluate',
          title: { pt: 'Avaliar e depurar ao vivo', en: 'Evaluate and debug live' },
          body: [
            { pt: 'Introduza entradas e veja o resultado imediato.', en: 'Enter inputs and see the immediate result.' },
            { pt: 'Realce o ramo que determinou a decisão.', en: 'Highlight the branch that drove the decision.' },
            { pt: 'Encontre erros de raciocínio antes de produção.', en: 'Catch reasoning errors before production.' },
          ],
          notes: { pt: 'Mostre uma entrada que expõe um erro de lógica e corrija-o.', en: 'Show an input that exposes a logic error and fix it.' },
          seconds: 90,
        },
        {
          id: 'edge-cases',
          title: { pt: 'Casos limite sem surpresas', en: 'Edge cases without surprises' },
          body: {
            pt: 'Teste o zero, o vazio, o limite exato. Veja como a expressão se comporta em cada fronteira antes que um cliente o faça por si.',
            en: 'Test the zero, the empty, the exact boundary. See how the expression behaves at every edge before a customer does it for you.',
          },
          notes: { pt: 'Percorra dois ou três casos limite com o público.', en: 'Walk through two or three edge cases with the audience.' },
          seconds: 80,
        },
        {
          id: 'communicate',
          title: { pt: 'Comunicar a quem não programa', en: 'Communicating to non-programmers' },
          body: [
            { pt: 'A mesma tela serve negócio, finanças e produto.', en: 'The same canvas serves business, finance and product.' },
            { pt: 'A aprovação acontece com a regra à vista.', en: 'Approval happens with the rule in plain sight.' },
            { pt: 'Menos mal-entendidos, menos retrabalho.', en: 'Fewer misunderstandings, less rework.' },
          ],
          notes: { pt: 'Conte um caso em que mostrar a lógica encurtou uma decisão.', en: 'Tell a case where showing the logic shortened a decision.' },
          seconds: 80,
        },
        {
          id: 'reuse',
          title: { pt: 'Reutilizar e evoluir', en: 'Reuse and evolve' },
          body: {
            pt: 'Guarde a expressão, duplique-a para uma variante, ajuste um ramo. A lógica cresce sem voltar à estaca zero.',
            en: 'Save the expression, duplicate it for a variant, tweak one branch. The logic grows without starting from scratch.',
          },
          notes: { pt: 'Mostre como partir de uma regra existente para criar uma nova.', en: 'Show how to start from an existing rule to create a new one.' },
          seconds: 80,
        },
        {
          id: 'recap',
          title: { pt: 'Do nó à clareza', en: 'From knot to clarity' },
          body: [
            { pt: 'Lógica visível, revista e acordada.', en: 'Logic visible, reviewed and agreed.' },
            { pt: 'Avaliação ao vivo que apanha erros cedo.', en: 'Live evaluation that catches errors early.' },
            { pt: 'Abra o Logic Builder e construa a sua primeira regra hoje.', en: 'Open the Logic Builder and build your first rule today.' },
          ],
          notes: { pt: 'Feche com um convite claro e o exemplo à mão.', en: 'Close with a clear invitation and the example at hand.' },
          seconds: 60,
        },
      ],
    },
  },
});
