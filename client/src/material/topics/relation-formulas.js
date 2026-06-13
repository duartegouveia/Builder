/**
 * @file relation-formulas.js — Commercial topic: "Colunas que se calculam sozinhas".
 *
 * Primary lens: feature (derived/computed columns & formulas). Level: intermediate.
 * Feature tags: formula, table. Carries an inline curated orders relation that the
 * foundation example launcher opens in a new Relation Builder tab, with a pre-computed
 * `total` column so the example is self-consistent. Ships four coherent time variants
 * (2/5/10/20 min) via {@link module:material/topic}.
 *
 * Narrative: stop copy-pasting formulas down a column — define once, applies to every
 * row, recalculates on edit. References other columns, keeps totals consistent and
 * removes manual error.
 *
 * @module material/topics/relation-formulas
 */

import { defineTopic } from '../topic.js';

/**
 * Curated orders relation reused by every variant's live example.
 *
 * The `total` column holds a sensible pre-computed value
 * (quantity × unit_price × (1 − discount/100)) so the sample is internally consistent
 * before the audience even touches a formula.
 */
const ORDERS_EXAMPLE = {
  tool: 'relation',
  label: { pt: 'Abrir encomendas', en: 'Open orders' },
  relation: {
    pot: 'relation',
    name: 'material_orders',
    title: { pt: 'Encomendas (exemplo)', en: 'Orders (sample)' },
    columns: {
      id: 'id',
      customer: { attribute_kind: ['text'], name: { pt: 'Cliente', en: 'Customer' }, mandatory: true },
      quantity: { attribute_kind: ['int'], name: { pt: 'Quantidade', en: 'Quantity' } },
      unit_price: { attribute_kind: ['float'], name: { pt: 'Preço unitário', en: 'Unit price' } },
      discount: { attribute_kind: ['float'], name: { pt: 'Desconto %', en: 'Discount %' } },
      total: { attribute_kind: ['float'], name: { pt: 'Total', en: 'Total' } },
    },
    items: [
      [1, 'Padaria Sol', 12, 4.5, 0, 54.0],
      [2, 'Café Lisboa', 30, 2.2, 10, 59.4],
      [3, 'Mercearia Vale', 8, 12.0, 5, 91.2],
      [4, 'Talho Central', 25, 6.4, 0, 160.0],
      [5, 'Florista Aurora', 6, 15.0, 15, 76.5],
      [6, 'Livraria Norte', 40, 3.75, 20, 120.0],
      [7, 'Restaurante Mar', 18, 9.9, 12, 156.82],
    ],
  },
};

const HANDOUT = {
  pt: [
    'Defina a fórmula uma vez; aplica-se a todas as linhas, do primeiro ao último registo.',
    'As colunas referenciam outras colunas — quantidade × preço × desconto, sem copiar nada.',
    'Edite um valor e o total recalcula-se na hora; nunca fica desatualizado.',
    'Adeus erros de copy-paste: a regra é a mesma para toda a coluna.',
  ],
  en: [
    'Define the formula once; it applies to every row, from the first record to the last.',
    'Columns reference other columns — quantity × price × discount, with nothing copied.',
    'Edit a value and the total recalculates instantly; it is never stale.',
    'Goodbye copy-paste errors: the rule is identical across the whole column.',
  ],
};

export const RELATION_FORMULAS = defineTopic({
  id: 'relation-formulas',
  interface: 'relation',
  level: 'intermedio',
  features: ['formula', 'table'],
  title: { pt: 'Colunas que se calculam sozinhas', en: 'Columns that calculate themselves' },
  subtitle: {
    pt: 'Defina a fórmula uma vez; os totais tratam de si próprios.',
    en: 'Define the formula once; the totals take care of themselves.',
  },
  example: ORDERS_EXAMPLE,
  handout: HANDOUT,
  variants: {
    /* ----------------------------------------------------------------- 2 min */
    2: {
      subtitle: { pt: 'O fim do arrastar a fórmula.', en: 'The end of dragging the formula down.' },
      slides: [
        {
          id: 'hook',
          title: { pt: 'Quantas linhas é que a fórmula esqueceu?', en: 'How many rows did the formula miss?' },
          body: {
            pt: 'Adicionou uma encomenda no fim da tabela e o total da folha continua igual. A fórmula não desceu até lá — e ninguém reparou.',
            en: 'You added an order at the bottom of the table and the sheet total stayed the same. The formula never reached that row — and nobody noticed.',
          },
          notes: {
            pt: 'Abra com o medo real: o número que apresenta pode estar errado por uma célula esquecida.',
            en: 'Open with the real fear: the number you present may be wrong because of one forgotten cell.',
          },
          seconds: 30,
        },
        {
          id: 'payoff',
          title: { pt: 'Uma regra, a coluna inteira', en: 'One rule, the entire column' },
          body: [
            { pt: 'Total = quantidade × preço × (1 − desconto). Define-se uma vez.', en: 'Total = quantity × price × (1 − discount). Defined once.' },
            { pt: 'Vale para todas as linhas — e para as que vierem depois.', en: 'Applies to every row — and to every row added later.' },
          ],
          notes: {
            pt: 'Mostre a coluna Total já calculada na relação de encomendas e altere uma quantidade ao vivo.',
            en: 'Show the already-computed Total column in the orders relation and change a quantity live.',
          },
          seconds: 50,
        },
        {
          id: 'cta',
          title: { pt: 'Veja o total a corrigir-se', en: 'Watch the total fix itself' },
          body: {
            pt: 'Abra o exemplo de encomendas, mude um preço e veja o total acertar-se sozinho.',
            en: 'Open the orders example, change a price and watch the total correct itself.',
          },
          notes: {
            pt: 'Termine com o botão "Abrir encomendas" no ecrã. Convite direto.',
            en: 'End with the "Open orders" button on screen. A direct invitation.',
          },
          seconds: 40,
        },
      ],
    },
    /* ----------------------------------------------------------------- 5 min */
    5: {
      slides: [
        {
          id: 'problem',
          title: { pt: 'O preço escondido do copy-paste', en: 'The hidden cost of copy-paste' },
          body: {
            pt: 'Arrastar uma fórmula por mil linhas parece inofensivo até ao dia em que uma falha. Aí, o relatório mente e a culpa é de quem o assinou.',
            en: 'Dragging a formula across a thousand rows seems harmless until the day one row breaks. Then the report lies, and whoever signed it takes the blame.',
          },
          notes: { pt: 'Ancore na responsabilidade: quem apresenta os números responde por eles.', en: 'Anchor on accountability: whoever presents the numbers answers for them.' },
          seconds: 50,
        },
        {
          id: 'define-once',
          title: { pt: 'Definir uma vez, valer sempre', en: 'Define once, applies always' },
          body: [
            { pt: 'A fórmula vive na coluna, não em cada célula.', en: 'The formula lives in the column, not in each cell.' },
            { pt: 'Linhas novas herdam o cálculo automaticamente.', en: 'New rows inherit the calculation automatically.' },
            { pt: 'Não há células "esquecidas" no fim da tabela.', en: 'There are no "forgotten" cells at the bottom of the table.' },
          ],
          notes: { pt: 'Acrescente uma linha nova ao vivo e mostre o Total a aparecer já calculado.', en: 'Add a new row live and show the Total appearing already calculated.' },
          method: { pt: 'Peça ao público uma encomenda inventada e introduza-a na hora.', en: 'Ask the audience for a made-up order and enter it on the spot.' },
          seconds: 70,
        },
        {
          id: 'references',
          title: { pt: 'Colunas que falam entre si', en: 'Columns that talk to each other' },
          body: [
            { pt: 'O Total lê a Quantidade, o Preço unitário e o Desconto.', en: 'Total reads Quantity, Unit price and Discount.' },
            { pt: 'Mude qualquer um e o resultado acompanha.', en: 'Change any of them and the result follows.' },
          ],
          notes: { pt: 'Altere o Desconto de uma linha e mostre o Total a reagir.', en: 'Change the Discount on one row and show Total reacting.' },
          seconds: 60,
        },
        {
          id: 'consistency',
          title: { pt: 'Totais que nunca ficam velhos', en: 'Totals that never go stale' },
          body: {
            pt: 'Cada edição recalcula na hora. O que está no ecrã é sempre o número verdadeiro, não uma fotografia de ontem.',
            en: 'Every edit recalculates instantly. What is on screen is always the true number, not a snapshot from yesterday.',
          },
          notes: { pt: 'Reforce a ideia de "fonte viva": os dados estão sempre certos.', en: 'Reinforce the "living source" idea: the data is always correct.' },
          seconds: 60,
        },
        {
          id: 'cta',
          title: { pt: 'Faça as contas mexerem', en: 'Make the maths move' },
          body: {
            pt: 'Abra as encomendas e responda: qual o cliente com maior valor depois do desconto?',
            en: 'Open the orders and answer: which customer has the highest value after discount?',
          },
          notes: { pt: 'Deixe uma pergunta concreta que a coluna calculada responde de imediato.', en: 'Leave a concrete question the computed column answers at once.' },
          seconds: 40,
        },
      ],
    },
    /* ---------------------------------------------------------------- 10 min */
    10: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'O que é uma coluna calculada?', en: 'What is a computed column?' },
          body: {
            pt: 'Uma coluna cujo valor não é escrito à mão — é derivado de outras colunas por uma fórmula que define apenas uma vez.',
            en: 'A column whose value is not typed by hand — it is derived from other columns by a formula you define only once.',
          },
          notes: { pt: 'Situe o conceito antes do detalhe: a coluna trabalha por si.', en: 'Place the concept before the detail: the column works for you.' },
          seconds: 60,
        },
        {
          id: 'pain',
          title: { pt: 'Onde a folha de cálculo falha', en: 'Where the spreadsheet falls short' },
          body: [
            { pt: 'Fórmulas arrastadas que param a meio.', en: 'Dragged formulas that stop halfway.' },
            { pt: 'Cópias com referências erradas após mover colunas.', en: 'Copies with broken references after moving columns.' },
            { pt: 'Totais que ninguém se lembra de atualizar.', en: 'Totals nobody remembers to refresh.' },
          ],
          notes: { pt: 'Liste dores que toda a gente reconhece de uma folha grande.', en: 'List pains everyone recognises from a large sheet.' },
          seconds: 70,
        },
        {
          id: 'define',
          title: { pt: 'Definir a fórmula da coluna', en: 'Defining the column formula' },
          body: {
            pt: 'No exemplo, o Total = Quantidade × Preço unitário × (1 − Desconto/100). Escreve-se uma vez e fica a valer para a coluna toda.',
            en: 'In the example, Total = Quantity × Unit price × (1 − Discount/100). You write it once and it holds for the whole column.',
          },
          notes: { pt: 'Mostre a fórmula no editor de coluna e leia-a em voz alta.', en: 'Show the formula in the column editor and read it aloud.' },
          method: { pt: 'Escreva a fórmula passo a passo com o público.', en: 'Type the formula step by step with the audience.' },
          seconds: 90,
        },
        {
          id: 'references',
          title: { pt: 'Referenciar outras colunas', en: 'Referencing other columns' },
          body: [
            { pt: 'Use o nome da coluna, não a posição da célula.', en: 'Use the column name, not the cell position.' },
            { pt: 'Reordenar colunas nunca parte a fórmula.', en: 'Reordering columns never breaks the formula.' },
          ],
          notes: { pt: 'Explique a diferença entre referência por nome e por célula.', en: 'Explain the difference between reference by name and by cell.' },
          seconds: 80,
        },
        {
          id: 'recalculate',
          title: { pt: 'Recalcular ao editar', en: 'Recalculate on edit' },
          body: {
            pt: 'Mude a quantidade de uma encomenda e o Total acerta-se no mesmo instante — sem F9, sem "atualizar".',
            en: 'Change an order quantity and the Total adjusts in the same instant — no F9, no "refresh".',
          },
          notes: { pt: 'Edite uma quantidade e aponte para o Total a mudar.', en: 'Edit a quantity and point at the Total changing.' },
          seconds: 80,
        },
        {
          id: 'trust',
          title: { pt: 'Confiança nos números', en: 'Confidence in the numbers' },
          body: [
            { pt: 'Uma regra única elimina a divergência entre linhas.', en: 'A single rule removes divergence between rows.' },
            { pt: 'Os totais que apresenta estão sempre certos.', en: 'The totals you present are always correct.' },
          ],
          notes: { pt: 'Ligue a coluna calculada à reputação de quem apresenta.', en: "Connect the computed column to the presenter's reputation." },
          seconds: 70,
        },
        {
          id: 'recap',
          title: { pt: 'Resumo e próximo passo', en: 'Recap and next step' },
          body: [
            { pt: 'Defina a fórmula uma vez, para a coluna inteira.', en: 'Define the formula once, for the entire column.' },
            { pt: 'Referencie colunas por nome; recalcula ao editar.', en: 'Reference columns by name; recalculates on edit.' },
            { pt: 'Abra o exemplo e mexa nos valores.', en: 'Open the example and play with the values.' },
          ],
          notes: { pt: 'Convide à exploração imediata com a relação de encomendas.', en: 'Invite immediate exploration with the orders relation.' },
          seconds: 50,
        },
      ],
    },
    /* ---------------------------------------------------------------- 20 min */
    20: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'A fórmula que se perdeu pelo caminho', en: 'The formula that got lost along the way' },
          body: {
            pt: 'Toda a equipa já viveu isto: o total da folha estava certo na sexta e errado na segunda, porque alguém colou linhas a meio sem esticar a fórmula.',
            en: 'Every team has lived this: the sheet total was right on Friday and wrong on Monday, because someone pasted rows in the middle without stretching the formula.',
          },
          notes: { pt: 'História partilhada: ganhe a sala com empatia antes da solução.', en: 'A shared story: win the room with empathy before the solution.' },
          seconds: 70,
        },
        {
          id: 'concept',
          title: { pt: 'A ideia central: a regra vive na coluna', en: 'The core idea: the rule lives in the column' },
          body: {
            pt: 'Em vez de cem cópias da mesma conta, há uma única regra associada à coluna. A célula deixa de guardar a fórmula; passa a mostrar o resultado.',
            en: 'Instead of a hundred copies of the same calculation, there is a single rule attached to the column. The cell no longer stores the formula; it shows the result.',
          },
          notes: { pt: 'Enquadre como mudança de modelo mental, não só uma funcionalidade.', en: 'Frame it as a shift in mental model, not just a feature.' },
          seconds: 80,
        },
        {
          id: 'anatomy',
          title: { pt: 'Anatomia de uma encomenda', en: 'Anatomy of an order' },
          body: [
            { pt: 'Quantidade e Preço unitário são introduzidos à mão.', en: 'Quantity and Unit price are entered by hand.' },
            { pt: 'Desconto % ajusta o valor final por linha.', en: 'Discount % adjusts the final value per row.' },
            { pt: 'Total é derivado — nunca digitado.', en: 'Total is derived — never typed.' },
          ],
          notes: { pt: 'Percorra as colunas da relação de encomendas uma a uma.', en: 'Walk through the orders relation columns one by one.' },
          seconds: 80,
        },
        {
          id: 'write-formula',
          title: { pt: 'Escrever a fórmula', en: 'Writing the formula' },
          body: {
            pt: 'Total = Quantidade × Preço unitário × (1 − Desconto/100). Escreve-se no editor da coluna e fica imediatamente válida para todas as linhas.',
            en: 'Total = Quantity × Unit price × (1 − Discount/100). You write it in the column editor and it instantly applies to every row.',
          },
          notes: { pt: 'Escreva a fórmula ao vivo, devagar, comentando cada operador.', en: 'Write the formula live, slowly, commenting on each operator.' },
          method: { pt: 'Peça ao público que dite a fórmula consigo.', en: 'Ask the audience to dictate the formula with you.' },
          seconds: 100,
        },
        {
          id: 'references',
          title: { pt: 'Referências por nome, não por célula', en: 'References by name, not by cell' },
          body: [
            { pt: 'A fórmula chama "Quantidade", não "B2".', en: 'The formula calls "Quantity", not "B2".' },
            { pt: 'Mover ou renomear colunas mantém tudo ligado.', en: 'Moving or renaming columns keeps everything connected.' },
            { pt: 'A intenção fica legível para quem ler depois.', en: 'The intent stays readable for whoever reads it later.' },
          ],
          notes: { pt: 'Reordene colunas ao vivo e mostre que a fórmula aguenta.', en: 'Reorder columns live and show the formula holds.' },
          seconds: 90,
        },
        {
          id: 'recalc',
          title: { pt: 'Recálculo automático em ação', en: 'Automatic recalculation in action' },
          body: {
            pt: 'Mude a Quantidade de 12 para 20 e veja o Total saltar no momento. Sem botão de atualizar, sem cópias por refazer.',
            en: 'Change the Quantity from 12 to 20 and watch the Total jump instantly. No refresh button, no copies to redo.',
          },
          notes: { pt: 'Faça a edição e deixe a sala ver o número mudar sozinho.', en: 'Make the edit and let the room watch the number change on its own.' },
          seconds: 90,
        },
        {
          id: 'new-rows',
          title: { pt: 'Linhas novas, já calculadas', en: 'New rows, already calculated' },
          body: {
            pt: 'Acrescente uma encomenda e o Total aparece preenchido antes de tocar nele. A fórmula nunca fica para trás.',
            en: 'Add an order and the Total shows up filled before you touch it. The formula never lags behind.',
          },
          notes: { pt: 'Adicione uma linha real e mostre o Total a nascer calculado.', en: 'Add a real row and show the Total being born computed.' },
          seconds: 80,
        },
        {
          id: 'error-removal',
          title: { pt: 'Onde os erros deixam de caber', en: 'Where errors no longer fit' },
          body: [
            { pt: 'Sem fórmulas divergentes entre linhas.', en: 'No divergent formulas between rows.' },
            { pt: 'Sem células manuais que contradizem a regra.', en: 'No manual cells contradicting the rule.' },
            { pt: 'Uma só verdade de cálculo, auditável.', en: 'One single, auditable calculation truth.' },
          ],
          notes: { pt: 'Mostre que não há como "esquecer" uma linha com a regra na coluna.', en: 'Show there is no way to "forget" a row with the rule on the column.' },
          seconds: 90,
        },
        {
          id: 'aggregate',
          title: { pt: 'Do total da linha ao total geral', en: 'From row total to grand total' },
          body: {
            pt: 'Com cada linha sempre correta, somar a coluna Total dá um valor em que pode confiar — e que se mantém certo a cada edição.',
            en: 'With every row always correct, summing the Total column gives a value you can trust — one that stays correct on every edit.',
          },
          notes: { pt: 'Some a coluna Total e relacione com a confiança nos relatórios.', en: 'Sum the Total column and tie it to trust in reports.' },
          seconds: 80,
        },
        {
          id: 'scenarios',
          title: { pt: 'Cenários "e se"', en: '"What if" scenarios' },
          body: {
            pt: 'Suba o desconto de uma campanha e veja o impacto em todos os clientes ao mesmo tempo. A tabela torna-se uma calculadora viva.',
            en: 'Raise a campaign discount and see the impact across all customers at once. The table becomes a living calculator.',
          },
          notes: { pt: 'Faça uma simulação rápida alterando o Desconto de várias linhas.', en: 'Run a quick simulation by changing the Discount on several rows.' },
          seconds: 90,
        },
        {
          id: 'recap',
          title: { pt: 'Da fórmula frágil à coluna robusta', en: 'From fragile formula to robust column' },
          body: [
            { pt: 'Uma regra na coluna substitui mil cópias na folha.', en: 'One rule on the column replaces a thousand copies in the sheet.' },
            { pt: 'Referências por nome; recálculo imediato; erro humano fora.', en: 'References by name; instant recalculation; human error out.' },
            { pt: 'Abra o exemplo e construa a sua primeira coluna calculada hoje.', en: 'Open the example and build your first computed column today.' },
          ],
          notes: { pt: 'Feche com um convite claro e a relação de encomendas à mão.', en: 'Close with a clear invitation and the orders relation at hand.' },
          seconds: 80,
        },
      ],
    },
  },
});
