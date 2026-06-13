/**
 * @file error-propagator.js — Commercial topic: "Propagação de erros sem dor de cabeça".
 *
 * Primary lens: interface (Error Propagator). Level: intermediate. Feature tags: formula,
 * analysis. Aimed at a scientific/lab audience that is tired of computing partial derivatives
 * by hand to propagate measurement uncertainty. The live example opens the Error Propagator
 * page directly via an href (no inline relation). Ships four coherent time variants
 * (2/5/10/20 min) via {@link module:material/topic}.
 *
 * @module material/topics/error-propagator
 */

import { defineTopic } from '../topic.js';

/** href-based live example reused by every variant. */
const ERROR_PROPAGATOR_EXAMPLE = {
  tool: 'error-propagator',
  label: { pt: 'Abrir o Propagador de Erros', en: 'Open the Error Propagator' },
  href: '/logic.html',
};

const HANDOUT = {
  pt: [
    'Escreva a fórmula e os valores medidos com incerteza — a incerteza propagada sai sozinha.',
    'Diferenciação simbólica: as derivadas parciais são feitas por si, sem erros de cálculo.',
    'Veja quanto cada variável contribui para a incerteza total e onde investir em precisão.',
    'Resultados com algarismos significativos corretos, prontos para o relatório ou o paper.',
  ],
  en: [
    'Type the formula and your measured values with uncertainty — the propagated uncertainty comes out on its own.',
    'Symbolic differentiation: the partial derivatives are done for you, with no algebra slips.',
    'See how much each variable contributes to the total uncertainty and where to invest in precision.',
    'Results with the right significant figures, ready for your report or paper.',
  ],
};

export const ERROR_PROPAGATOR_TOPIC = defineTopic({
  id: 'error-propagator',
  interface: 'error-propagator',
  level: 'intermedio',
  features: ['formula', 'analysis'],
  title: {
    pt: 'Propagação de erros sem dor de cabeça',
    en: 'Error propagation without the headache',
  },
  subtitle: {
    pt: 'A fórmula entra, a incerteza certa sai.',
    en: 'The formula goes in, the right uncertainty comes out.',
  },
  example: ERROR_PROPAGATOR_EXAMPLE,
  handout: HANDOUT,
  variants: {
    /* ----------------------------------------------------------------- 2 min */
    2: {
      subtitle: {
        pt: 'O fim das derivadas parciais à mão.',
        en: 'The end of partial derivatives by hand.',
      },
      slides: [
        {
          id: 'hook',
          title: { pt: 'Quanto vale o seu resultado?', en: 'How good is your result?' },
          body: {
            pt: 'Mediu a massa e o volume, dividiu e obteve a densidade. Mas qual é a incerteza? A maioria adivinha — ou perde uma tarde com derivadas parciais.',
            en: 'You measured mass and volume, divided, and got the density. But what is the uncertainty? Most people guess — or lose an afternoon on partial derivatives.',
          },
          notes: {
            pt: 'Abra com a dor universal do laboratório: o valor sem a barra de erro não vale nada.',
            en: 'Open with the universal lab pain: a value without an error bar is worth nothing.',
          },
          seconds: 35,
        },
        {
          id: 'payoff',
          title: { pt: 'A incerteza, calculada por si', en: 'The uncertainty, computed for you' },
          body: [
            { pt: 'Escreva ρ = m / V e introduza m e V com a respetiva incerteza.', en: 'Type ρ = m / V and enter m and V with their uncertainties.' },
            { pt: 'O propagador deriva, combina e dá-lhe σρ em segundos.', en: 'The propagator differentiates, combines and gives you σρ in seconds.' },
          ],
          notes: {
            pt: 'Mostre o resultado a aparecer já com algarismos significativos corretos.',
            en: 'Show the result appearing already with the correct significant figures.',
          },
          seconds: 50,
        },
        {
          id: 'cta',
          title: { pt: 'Experimente com a sua fórmula', en: 'Try it with your own formula' },
          body: {
            pt: 'Abra o Propagador de Erros e cole a expressão do seu próximo relatório.',
            en: 'Open the Error Propagator and paste the expression from your next report.',
          },
          notes: {
            pt: 'Termine com o botão "Abrir o Propagador de Erros" projetado. Convite direto.',
            en: 'End with the "Open the Error Propagator" button on screen. A direct invitation.',
          },
          seconds: 35,
        },
      ],
    },
    /* ----------------------------------------------------------------- 5 min */
    5: {
      slides: [
        {
          id: 'problem',
          title: { pt: 'O cálculo que todos adiam', en: 'The calculation everyone postpones' },
          body: {
            pt: 'Propagar incerteza obriga a derivar a fórmula em ordem a cada variável, elevar ao quadrado, somar e tirar a raiz. É aborrecido e é fácil enganar-se.',
            en: 'Propagating uncertainty means differentiating the formula with respect to each variable, squaring, summing and taking the root. It is tedious and easy to get wrong.',
          },
          notes: { pt: 'Ancore na dor: o erro mais comum num relatório é a propagação mal feita.', en: 'Anchor on the pain: the most common mistake in a report is botched propagation.' },
          seconds: 55,
        },
        {
          id: 'formula-in',
          title: { pt: 'Escreva a fórmula como a pensa', en: 'Write the formula the way you think it' },
          body: [
            { pt: 'E_c = ½·m·v² — exatamente como no caderno.', en: 'E_k = ½·m·v² — exactly as in your notebook.' },
            { pt: 'Introduza cada variável com o valor medido e a incerteza.', en: 'Enter each variable with its measured value and uncertainty.' },
          ],
          notes: { pt: 'Use a energia cinética: toda a gente reconhece e tem duas variáveis.', en: 'Use kinetic energy: everyone recognises it and it has two variables.' },
          seconds: 65,
        },
        {
          id: 'symbolic',
          title: { pt: 'Derivadas simbólicas, sem erros', en: 'Symbolic derivatives, no slips' },
          body: {
            pt: 'O motor diferencia a expressão simbolicamente. Vê as derivadas parciais explícitas — não uma caixa negra.',
            en: 'The engine differentiates the expression symbolically. You see the explicit partial derivatives — not a black box.',
          },
          notes: { pt: 'Mostre ∂E_c/∂m e ∂E_c/∂v a aparecerem escritas.', en: 'Show ∂E_k/∂m and ∂E_k/∂v written out on screen.' },
          method: { pt: 'Peça ao público para confirmar uma das derivadas de cabeça.', en: 'Ask the audience to confirm one of the derivatives in their head.' },
          seconds: 70,
        },
        {
          id: 'contributions',
          title: { pt: 'Quem manda na incerteza', en: 'What dominates the uncertainty' },
          body: {
            pt: 'Veja a contribuição de cada variável para o total. Descobre logo se vale a pena medir melhor a massa ou a velocidade.',
            en: 'See each variable\'s contribution to the total. You immediately learn whether to measure the mass or the velocity better.',
          },
          notes: { pt: 'Realce que isto transforma a propagação numa decisão experimental.', en: 'Stress that this turns propagation into an experimental decision.' },
          seconds: 60,
        },
        {
          id: 'cta',
          title: { pt: 'Mãos à obra', en: 'Get hands-on' },
          body: {
            pt: 'Abra o Propagador de Erros e propague a incerteza da sua última medição.',
            en: 'Open the Error Propagator and propagate the uncertainty of your latest measurement.',
          },
          notes: { pt: 'Deixe um desafio concreto que a ferramenta resolve em segundos.', en: 'Leave a concrete challenge the tool solves in seconds.' },
          seconds: 50,
        },
      ],
    },
    /* ---------------------------------------------------------------- 10 min */
    10: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'O que é o Propagador de Erros?', en: 'What is the Error Propagator?' },
          body: {
            pt: 'Uma ferramenta que recebe uma fórmula e valores medidos com incerteza e devolve a incerteza propagada — com as derivadas parciais feitas por si.',
            en: 'A tool that takes a formula and measured values with uncertainty and returns the propagated uncertainty — with the partial derivatives done for you.',
          },
          notes: { pt: 'Situe a ferramenta no fluxo de trabalho do laboratório.', en: 'Place the tool in the lab workflow.' },
          seconds: 60,
        },
        {
          id: 'why-hard',
          title: { pt: 'Porque é que dói fazer à mão', en: 'Why doing it by hand hurts' },
          body: [
            { pt: 'Cada variável exige uma derivada parcial diferente.', en: 'Each variable demands a different partial derivative.' },
            { pt: 'Um sinal trocado contamina o resultado todo.', en: 'One flipped sign contaminates the whole result.' },
            { pt: 'E ainda há que arredondar aos algarismos certos.', en: 'And then there is rounding to the right figures.' },
          ],
          notes: { pt: 'Reconheça a competência da sala, mas mostre quanto tempo isto consome.', en: 'Acknowledge the room\'s skill, but show how much time this eats.' },
          seconds: 75,
        },
        {
          id: 'example',
          title: { pt: 'Exemplo: densidade de um sólido', en: 'Example: density of a solid' },
          body: {
            pt: 'ρ = m / V. Mede m = 50,0 ± 0,2 g e V = 20,0 ± 0,3 cm³. Quer ρ e a sua incerteza, não só o quociente.',
            en: 'ρ = m / V. You measure m = 50.0 ± 0.2 g and V = 20.0 ± 0.3 cm³. You want ρ and its uncertainty, not just the quotient.',
          },
          notes: { pt: 'Use números concretos para a sala acompanhar o cálculo.', en: 'Use concrete numbers so the room can follow the calculation.' },
          seconds: 75,
        },
        {
          id: 'symbolic',
          title: { pt: 'Diferenciação simbólica', en: 'Symbolic differentiation' },
          body: [
            { pt: '∂ρ/∂m = 1/V e ∂ρ/∂V = −m/V².', en: '∂ρ/∂m = 1/V and ∂ρ/∂V = −m/V².' },
            { pt: 'A ferramenta mostra as derivadas, não as esconde.', en: 'The tool shows the derivatives, it does not hide them.' },
          ],
          notes: { pt: 'Compare as derivadas mostradas com as do quadro.', en: 'Compare the shown derivatives with the ones on the board.' },
          method: { pt: 'Convide alguém a deduzir ∂ρ/∂V e confirme no ecrã.', en: 'Invite someone to derive ∂ρ/∂V and confirm on screen.' },
          seconds: 85,
        },
        {
          id: 'combine',
          title: { pt: 'Combinar em quadratura', en: 'Combining in quadrature' },
          body: {
            pt: 'σρ = √[(∂ρ/∂m · σm)² + (∂ρ/∂V · σV)²]. A ferramenta soma as contribuições independentes por si.',
            en: 'σρ = √[(∂ρ/∂m · σm)² + (∂ρ/∂V · σV)²]. The tool sums the independent contributions for you.',
          },
          notes: { pt: 'Explique a soma em quadratura sem assustar: é a fórmula-padrão.', en: 'Explain the sum in quadrature without scaring anyone: it is the standard formula.' },
          seconds: 80,
        },
        {
          id: 'contributions',
          title: { pt: 'Contribuição por variável', en: 'Per-variable contribution' },
          body: {
            pt: 'Vê que o volume domina a incerteza. Conclusão imediata: meça V com mais cuidado e ganhará mais do que afinando m.',
            en: 'You see the volume dominates the uncertainty. Immediate conclusion: measure V more carefully and you gain more than by refining m.',
          },
          notes: { pt: 'Este é o momento "aha": a propagação vira estratégia experimental.', en: 'This is the "aha" moment: propagation becomes experimental strategy.' },
          seconds: 75,
        },
        {
          id: 'recap',
          title: { pt: 'Resumo e próximo passo', en: 'Recap and next step' },
          body: [
            { pt: 'Fórmula + valores com incerteza = incerteza propagada.', en: 'Formula + values with uncertainty = propagated uncertainty.' },
            { pt: 'Derivadas simbólicas visíveis e contribuições por variável.', en: 'Visible symbolic derivatives and per-variable contributions.' },
            { pt: 'Abra o exemplo e propague a sua própria fórmula.', en: 'Open the example and propagate your own formula.' },
          ],
          notes: { pt: 'Convide à exploração imediata com a fórmula da sala.', en: 'Invite immediate exploration with the room\'s own formula.' },
          seconds: 65,
        },
      ],
    },
    /* ---------------------------------------------------------------- 20 min */
    20: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'Um número sem incerteza não é ciência', en: 'A number without uncertainty is not science' },
          body: {
            pt: 'No laboratório, o resultado é a estimativa mais a sua incerteza. Sem a barra de erro, ninguém sabe se duas medições concordam ou se um efeito é real.',
            en: 'In the lab, the result is the estimate plus its uncertainty. Without the error bar, nobody knows if two measurements agree or if an effect is real.',
          },
          notes: { pt: 'Ganhe a sala pelo rigor: a incerteza é o que separa dados de opinião.', en: 'Win the room with rigour: uncertainty is what separates data from opinion.' },
          seconds: 80,
        },
        {
          id: 'status-quo',
          title: { pt: 'Como se faz hoje (e porque falha)', en: 'How it is done today (and why it fails)' },
          body: [
            { pt: 'Deriva-se a fórmula à mão, variável a variável.', en: 'You differentiate the formula by hand, variable by variable.' },
            { pt: 'Copia-se para a calculadora e arredonda-se a olho.', en: 'You copy it into the calculator and round by eye.' },
            { pt: 'Um erro silencioso passa direto para o relatório.', en: 'A silent error slips straight into the report.' },
          ],
          notes: { pt: 'Descreva o ritual sem julgar — toda a sala já o viveu.', en: 'Describe the ritual without judging — the whole room has lived it.' },
          seconds: 90,
        },
        {
          id: 'promise',
          title: { pt: 'A promessa do propagador', en: 'The propagator\'s promise' },
          body: {
            pt: 'Escreve a fórmula uma vez, introduz os valores com incerteza, e a ferramenta trata da álgebra, da combinação e do arredondamento.',
            en: 'You write the formula once, enter the values with uncertainty, and the tool handles the algebra, the combination and the rounding.',
          },
          notes: { pt: 'Enquadre como libertar tempo para a física, não para a aritmética.', en: 'Frame it as freeing time for the physics, not the arithmetic.' },
          seconds: 80,
        },
        {
          id: 'example-setup',
          title: { pt: 'Caso prático: densidade', en: 'Worked case: density' },
          body: {
            pt: 'ρ = m / V, com m = 50,0 ± 0,2 g e V = 20,0 ± 0,3 cm³. Vamos levar este exemplo até ao fim.',
            en: 'ρ = m / V, with m = 50.0 ± 0.2 g and V = 20.0 ± 0.3 cm³. We will take this example all the way through.',
          },
          notes: { pt: 'Anuncie que este exemplo nos acompanha nos próximos slides.', en: 'Announce that this example will stay with us for the next slides.' },
          seconds: 80,
        },
        {
          id: 'formula-entry',
          title: { pt: 'Escrever a fórmula', en: 'Entering the formula' },
          body: [
            { pt: 'A notação é a natural: m, V, potências, raízes, funções.', en: 'The notation is the natural one: m, V, powers, roots, functions.' },
            { pt: 'Cada símbolo torna-se uma variável com valor e incerteza.', en: 'Each symbol becomes a variable with a value and an uncertainty.' },
          ],
          notes: { pt: 'Mostre o reconhecimento automático das variáveis a partir da fórmula.', en: 'Show the automatic recognition of variables from the formula.' },
          method: { pt: 'Peça à sala que dite a fórmula seguinte para introduzir ao vivo.', en: 'Ask the room to dictate the next formula to enter live.' },
          seconds: 100,
        },
        {
          id: 'symbolic',
          title: { pt: 'Derivadas parciais simbólicas', en: 'Symbolic partial derivatives' },
          body: [
            { pt: '∂ρ/∂m = 1/V; ∂ρ/∂V = −m/V².', en: '∂ρ/∂m = 1/V; ∂ρ/∂V = −m/V².' },
            { pt: 'São mostradas explicitamente, prontas a auditar.', en: 'They are shown explicitly, ready to audit.' },
            { pt: 'Sem caixa negra: confia porque vê.', en: 'No black box: you trust it because you see it.' },
          ],
          notes: { pt: 'Sublinhe a transparência: o revisor pode verificar tudo.', en: 'Stress transparency: a reviewer can check everything.' },
          seconds: 100,
        },
        {
          id: 'quadrature',
          title: { pt: 'Soma em quadratura', en: 'Summing in quadrature' },
          body: {
            pt: 'σρ = √[(σm/V)² + (m·σV/V²)²]. Para variáveis independentes, é assim que as incertezas se combinam — e a ferramenta fá-lo sem falhas.',
            en: 'σρ = √[(σm/V)² + (m·σV/V²)²]. For independent variables, this is how uncertainties combine — and the tool does it flawlessly.',
          },
          notes: { pt: 'Mencione o pressuposto de independência das variáveis.', en: 'Mention the assumption that variables are independent.' },
          seconds: 90,
        },
        {
          id: 'contributions',
          title: { pt: 'Onde investir em precisão', en: 'Where to invest in precision' },
          body: {
            pt: 'O painel mostra que o volume responde por cerca de 80% da incerteza. Melhorar V tem muito mais impacto do que melhorar m.',
            en: 'The panel shows the volume accounts for about 80% of the uncertainty. Improving V has far more impact than improving m.',
          },
          notes: { pt: 'Este é o argumento de venda mais forte: decisões, não só números.', en: 'This is the strongest selling point: decisions, not just numbers.' },
          method: { pt: 'Pergunte: "onde gastariam o próximo euro de equipamento?"', en: 'Ask: "where would you spend the next euro of equipment?"' },
          seconds: 100,
        },
        {
          id: 'sig-figs',
          title: { pt: 'Algarismos significativos certos', en: 'The right significant figures' },
          body: {
            pt: 'O resultado sai como ρ = 2,50 ± 0,04 g/cm³ — arredondado pelas regras corretas, sem dígitos fantasma.',
            en: 'The result comes out as ρ = 2.50 ± 0.04 g/cm³ — rounded by the correct rules, with no phantom digits.',
          },
          notes: { pt: 'Realce que isto evita o erro clássico de reportar dígitos a mais.', en: 'Stress that this avoids the classic mistake of reporting too many digits.' },
          seconds: 80,
        },
        {
          id: 'beyond',
          title: { pt: 'Para além do exemplo simples', en: 'Beyond the simple example' },
          body: [
            { pt: 'Funciona com qualquer fórmula: trigonometria, logaritmos, potências.', en: 'It works with any formula: trigonometry, logarithms, powers.' },
            { pt: 'Várias variáveis e expressões compostas sem esforço extra.', en: 'Many variables and compound expressions with no extra effort.' },
            { pt: 'Da energia cinética às leis dos gases — a mesma rotina.', en: 'From kinetic energy to the gas laws — the same routine.' },
          ],
          notes: { pt: 'Generalize para mostrar que cobre o trabalho real, não só demos.', en: 'Generalise to show it covers real work, not just demos.' },
          seconds: 90,
        },
        {
          id: 'recap',
          title: { pt: 'Do quadro ao resultado fiável', en: 'From the board to a trustworthy result' },
          body: [
            { pt: 'Escreve a fórmula; introduz valores com incerteza.', en: 'Write the formula; enter values with uncertainty.' },
            { pt: 'Derivadas visíveis, quadratura, contribuições e algarismos certos.', en: 'Visible derivatives, quadrature, contributions and the right figures.' },
            { pt: 'Abra o Propagador de Erros e use-o na sua próxima medição.', en: 'Open the Error Propagator and use it on your next measurement.' },
          ],
          notes: { pt: 'Feche com um convite claro e a ferramenta à mão.', en: 'Close with a clear invitation and the tool at hand.' },
          seconds: 70,
        },
      ],
    },
  },
});
