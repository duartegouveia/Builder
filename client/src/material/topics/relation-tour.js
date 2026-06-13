/**
 * @file relation-tour.js — Commercial topic: "Relation Builder, a visita guiada".
 *
 * Primary lens: interface (Relation Builder). Level: beginner. Feature tags: table, filter.
 * Carries an inline curated products relation that the foundation example launcher opens in a
 * new Relation Builder tab. Ships four coherent time variants (2/5/10/20 min) via
 * {@link module:material/topic}.
 *
 * This file is the reference/quality bar for every other commercial topic.
 *
 * @module material/topics/relation-tour
 */

import { defineTopic } from '../topic.js';

/** Curated products relation reused by every variant's live example. */
const PRODUCTS_EXAMPLE = {
  tool: 'relation',
  label: { pt: 'Abrir relação de produtos', en: 'Open products relation' },
  relation: {
    pot: 'relation',
    name: 'material_products',
    title: { pt: 'Produtos (exemplo)', en: 'Products (sample)' },
    columns: {
      id: 'id',
      name: { attribute_kind: ['text'], name: { pt: 'Nome', en: 'Name' }, mandatory: true },
      category: { attribute_kind: ['text'], name: { pt: 'Categoria', en: 'Category' } },
      price: { attribute_kind: ['float'], name: { pt: 'Preço', en: 'Price' } },
      stock: { attribute_kind: ['int'], name: { pt: 'Stock', en: 'Stock' } },
      in_stock: { attribute_kind: ['boolean'], name: { pt: 'Disponível', en: 'Available' } },
    },
    items: [
      [1, 'Caderno A5', 'Papelaria', 3.5, 120, true],
      [2, 'Caneta gel', 'Papelaria', 1.2, 0, false],
      [3, 'Mochila', 'Acessórios', 24.9, 14, true],
      [4, 'Garrafa térmica', 'Acessórios', 12.0, 0, false],
      [5, 'Calculadora', 'Eletrónica', 9.99, 47, true],
      [6, 'Auscultadores', 'Eletrónica', 19.5, 8, true],
      [7, 'Marcadores (4)', 'Papelaria', 4.75, 60, true],
      [8, 'Powerbank', 'Eletrónica', 29.0, 3, true],
    ],
  },
};

const HANDOUT = {
  pt: [
    'O Relation Builder transforma dados dispersos numa tabela viva e tipada.',
    'Cada coluna tem um tipo que valida os dados automaticamente.',
    'Ordene, filtre e agrupe a partir do cabeçalho — sem fórmulas.',
    'A mesma informação pode ser vista como tabela, cartões, agenda ou pivot.',
  ],
  en: [
    'The Relation Builder turns scattered data into a living, typed table.',
    'Each column has a type that validates the data automatically.',
    'Sort, filter and group from the header — no formulas needed.',
    'The same data can be seen as a table, cards, agenda or pivot.',
  ],
};

export const RELATION_TOUR = defineTopic({
  id: 'relation-tour',
  interface: 'relation',
  level: 'iniciacao',
  features: ['table', 'filter'],
  title: { pt: 'Relation Builder: a visita guiada', en: 'Relation Builder: the guided tour' },
  subtitle: {
    pt: 'De dados dispersos a decisões, em minutos.',
    en: 'From scattered data to decisions, in minutes.',
  },
  example: PRODUCTS_EXAMPLE,
  handout: HANDOUT,
  variants: {
    /* ----------------------------------------------------------------- 2 min */
    2: {
      subtitle: { pt: 'O essencial em dois minutos.', en: 'The essentials in two minutes.' },
      slides: [
        {
          id: 'hook',
          title: { pt: 'As suas folhas de cálculo mentem', en: 'Your spreadsheets are lying to you' },
          body: {
            pt: 'Datas que viram texto, preços com vírgulas a mais, "sim/não" escritos de cinco maneiras. O Relation Builder acaba com isso.',
            en: 'Dates that turn into text, prices with stray commas, "yes/no" written five different ways. The Relation Builder ends that.',
          },
          notes: {
            pt: 'Abra com a dor que toda a gente conhece: dados sujos. Vinte segundos, sem rodeios.',
            en: 'Open with the pain everyone knows: dirty data. Twenty seconds, no detours.',
          },
          seconds: 30,
        },
        {
          id: 'payoff',
          title: { pt: 'Dados que se defendem sozinhos', en: 'Data that defends itself' },
          body: [
            { pt: 'Colunas tipadas: o número é número, a data é data.', en: 'Typed columns: a number is a number, a date is a date.' },
            { pt: 'Filtre "em stock" com um clique no cabeçalho.', en: 'Filter "in stock" with one click on the header.' },
          ],
          notes: {
            pt: 'Mostre a relação de produtos e aplique o filtro Disponível = verdadeiro ao vivo.',
            en: 'Show the products relation and apply the Available = true filter live.',
          },
          seconds: 45,
        },
        {
          id: 'cta',
          title: { pt: 'Experimente agora', en: 'Try it now' },
          body: {
            pt: 'Abra o exemplo de produtos e filtre, ordene e agrupe à sua maneira.',
            en: 'Open the products example and filter, sort and group your way.',
          },
          notes: {
            pt: 'Termine com o botão "Abrir exemplo" projetado. Convite direto.',
            en: 'End with the "Open example" button on screen. A direct invitation.',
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
          title: { pt: 'O custo dos dados desarrumados', en: 'The cost of messy data' },
          body: {
            pt: 'Quando cada pessoa escreve à sua maneira, ninguém confia no relatório final. O problema não é a folha — é a falta de estrutura.',
            en: 'When everyone types things their own way, nobody trusts the final report. The problem is not the sheet — it is the lack of structure.',
          },
          notes: { pt: 'Ancore na confiança: dados em que não se confia não geram decisões.', en: 'Anchor on trust: data nobody trusts drives no decisions.' },
          seconds: 50,
        },
        {
          id: 'typed',
          title: { pt: 'Colunas com tipo', en: 'Typed columns' },
          body: [
            { pt: 'Texto, número inteiro, decimal, booleano, data…', en: 'Text, integer, decimal, boolean, date…' },
            { pt: 'O tipo valida cada valor no momento em que é introduzido.', en: 'The type validates each value the moment it is entered.' },
            { pt: 'Adeus "trinta euros" na coluna do preço.', en: 'Goodbye to "thirty euros" in the price column.' },
          ],
          notes: { pt: 'Tente escrever texto na coluna Preço para mostrar a validação a falhar.', en: 'Try typing text in the Price column to show validation failing.' },
          seconds: 70,
        },
        {
          id: 'filter',
          title: { pt: 'Ordenar e filtrar sem fórmulas', en: 'Sort and filter without formulas' },
          body: [
            { pt: 'Clique no cabeçalho para ordenar ascendente/descendente.', en: 'Click the header to sort ascending/descending.' },
            { pt: 'Filtre por categoria, por preço, por disponibilidade.', en: 'Filter by category, by price, by availability.' },
          ],
          notes: { pt: 'Filtre Categoria = Eletrónica e ordene por Preço descendente.', en: 'Filter Category = Electronics and sort by Price descending.' },
          method: { pt: 'Peça ao público que escolha o filtro a aplicar.', en: 'Ask the audience to choose the filter to apply.' },
          seconds: 70,
        },
        {
          id: 'views',
          title: { pt: 'A mesma verdade, várias vistas', en: 'One truth, many views' },
          body: {
            pt: 'Tabela para editar, cartões para apresentar, pivot para resumir. Os dados são os mesmos; muda só a lente.',
            en: 'Table to edit, cards to present, pivot to summarise. The data is the same; only the lens changes.',
          },
          notes: { pt: 'Alterne entre Tabela e Cartões para mostrar que é a mesma relação.', en: 'Switch between Table and Cards to show it is the same relation.' },
          seconds: 50,
        },
        {
          id: 'cta',
          title: { pt: 'Mãos à obra', en: 'Get hands-on' },
          body: {
            pt: 'Abra a relação de produtos e responda: que categoria está com menos stock?',
            en: 'Open the products relation and answer: which category is lowest on stock?',
          },
          notes: { pt: 'Deixe uma pergunta concreta que o exemplo consegue responder.', en: 'Leave a concrete question the example can answer.' },
          seconds: 40,
        },
      ],
    },
    /* ---------------------------------------------------------------- 10 min */
    10: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'O que é o Relation Builder?', en: 'What is the Relation Builder?' },
          body: {
            pt: 'Uma ferramenta para construir tabelas de dados ricas — como uma folha de cálculo, mas com colunas fortemente tipadas e vistas múltiplas.',
            en: 'A tool to build rich data tables — like a spreadsheet, but with strongly-typed columns and multiple views.',
          },
          notes: { pt: 'Situe a ferramenta no dia a dia antes de entrar em detalhe.', en: 'Place the tool in daily work before going into detail.' },
          seconds: 60,
        },
        {
          id: 'records',
          title: { pt: 'Linhas, colunas e identidade', en: 'Rows, columns and identity' },
          body: [
            { pt: 'Cada linha é um registo (um produto).', en: 'Each row is a record (a product).' },
            { pt: 'Cada coluna é um atributo desse registo.', en: 'Each column is an attribute of that record.' },
            { pt: 'A coluna "id" dá identidade única a cada registo.', en: 'The "id" column gives each record a unique identity.' },
          ],
          notes: { pt: 'Use a relação de produtos para apontar registos reais.', en: 'Use the products relation to point at real records.' },
          seconds: 70,
        },
        {
          id: 'types',
          title: { pt: 'Tipos que protegem os dados', en: 'Types that protect the data' },
          body: [
            { pt: 'Texto para nomes e categorias.', en: 'Text for names and categories.' },
            { pt: 'Inteiro para stock; decimal para preços.', en: 'Integer for stock; decimal for prices.' },
            { pt: 'Booleano para disponível/indisponível.', en: 'Boolean for available/unavailable.' },
          ],
          notes: { pt: 'Explique que o tipo é uma promessa que a ferramenta faz cumprir.', en: 'Explain the type is a promise the tool enforces.' },
          method: { pt: 'Demonstre uma validação a falhar de propósito.', en: 'Demonstrate a validation failing on purpose.' },
          seconds: 70,
        },
        {
          id: 'sort-filter',
          title: { pt: 'Ordenar e filtrar', en: 'Sort and filter' },
          body: [
            { pt: 'Ordene por qualquer coluna a partir do cabeçalho.', en: 'Sort by any column from the header.' },
            { pt: 'Filtre por valor, intervalo ou condição.', en: 'Filter by value, range or condition.' },
            { pt: 'Combine filtros para focar exatamente o que importa.', en: 'Combine filters to focus on exactly what matters.' },
          ],
          notes: { pt: 'Mostre Preço > 10 combinado com Disponível = verdadeiro.', en: 'Show Price > 10 combined with Available = true.' },
          seconds: 80,
        },
        {
          id: 'group',
          title: { pt: 'Agrupar para ver padrões', en: 'Group to see patterns' },
          body: {
            pt: 'Agrupe por Categoria e veja totais por grupo. Os padrões aparecem sem escrever uma única fórmula.',
            en: 'Group by Category and see totals per group. Patterns appear without writing a single formula.',
          },
          notes: { pt: 'Agrupe por Categoria ao vivo e comente o stock por grupo.', en: 'Group by Category live and comment on stock per group.' },
          seconds: 70,
        },
        {
          id: 'views',
          title: { pt: 'Tabela, cartões, agenda, pivot', en: 'Table, cards, agenda, pivot' },
          body: [
            { pt: 'Tabela: editar e rever em detalhe.', en: 'Table: edit and review in detail.' },
            { pt: 'Cartões: apresentar de forma visual.', en: 'Cards: present visually.' },
            { pt: 'Pivot: resumir e cruzar dimensões.', en: 'Pivot: summarise and cross dimensions.' },
          ],
          notes: { pt: 'Alterne entre vistas para reforçar "uma verdade, várias lentes".', en: 'Switch views to reinforce "one truth, many lenses".' },
          seconds: 70,
        },
        {
          id: 'recap',
          title: { pt: 'Resumo e próximo passo', en: 'Recap and next step' },
          body: [
            { pt: 'Dados tipados que se validam sozinhos.', en: 'Typed data that validates itself.' },
            { pt: 'Ordenar, filtrar e agrupar a partir do cabeçalho.', en: 'Sort, filter and group from the header.' },
            { pt: 'Abra o exemplo e explore as vistas.', en: 'Open the example and explore the views.' },
          ],
          notes: { pt: 'Convide à exploração imediata com o exemplo curado.', en: 'Invite immediate exploration with the curated example.' },
          seconds: 50,
        },
      ],
    },
    /* ---------------------------------------------------------------- 20 min */
    20: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'Porque é que os dados nos escapam', en: 'Why data slips through our fingers' },
          body: {
            pt: 'Começamos todos com boas intenções e uma folha vazia. Meses depois, ninguém sabe que coluna é qual nem em que confiar.',
            en: 'We all start with good intentions and a blank sheet. Months later, nobody knows which column is which or what to trust.',
          },
          notes: { pt: 'História partilhada: ganhe a sala com empatia antes da solução.', en: 'A shared story: win the room with empathy before the solution.' },
          seconds: 70,
        },
        {
          id: 'concept',
          title: { pt: 'A ideia central: estrutura primeiro', en: 'The core idea: structure first' },
          body: {
            pt: 'O Relation Builder pede-lhe que defina a forma dos dados antes de os encher. Essa pequena disciplina paga-se mil vezes.',
            en: 'The Relation Builder asks you to define the shape of the data before filling it. That small discipline pays back a thousandfold.',
          },
          notes: { pt: 'Enquadre a tipagem como um investimento, não burocracia.', en: 'Frame typing as an investment, not bureaucracy.' },
          seconds: 70,
        },
        {
          id: 'rows-columns',
          title: { pt: 'Linhas, colunas e identidade', en: 'Rows, columns and identity' },
          body: [
            { pt: 'Linha = registo; coluna = atributo.', en: 'Row = record; column = attribute.' },
            { pt: 'A coluna "id" garante que dois registos nunca se confundem.', en: 'The "id" column ensures two records are never confused.' },
          ],
          notes: { pt: 'Aponte a coluna id na relação de produtos.', en: 'Point at the id column in the products relation.' },
          seconds: 80,
        },
        {
          id: 'types',
          title: { pt: 'Um tipo para cada intenção', en: 'A type for every intent' },
          body: [
            { pt: 'Texto, inteiro, decimal, booleano, data, hora…', en: 'Text, integer, decimal, boolean, date, time…' },
            { pt: 'Cada tipo traz a sua própria validação.', en: 'Each type brings its own validation.' },
            { pt: 'Erros são apanhados na origem, não no relatório.', en: 'Errors are caught at the source, not in the report.' },
          ],
          notes: { pt: 'Mostre o seletor de tipo de uma coluna nova.', en: "Show a new column's type selector." },
          method: { pt: 'Crie uma coluna ao vivo e escolha o tipo com o público.', en: 'Create a column live and pick the type with the audience.' },
          seconds: 90,
        },
        {
          id: 'validation',
          title: { pt: 'Validação que evita dores de cabeça', en: 'Validation that saves headaches' },
          body: {
            pt: 'Obrigatoriedade, intervalos, unicidade. A relação recusa o que não faz sentido antes de gravar.',
            en: 'Required fields, ranges, uniqueness. The relation refuses what makes no sense before saving.',
          },
          notes: { pt: 'Tente gravar um registo sem o campo obrigatório Nome.', en: 'Try saving a record without the required Name field.' },
          seconds: 80,
        },
        {
          id: 'sort-filter',
          title: { pt: 'Ordenar e filtrar com precisão', en: 'Sort and filter with precision' },
          body: [
            { pt: 'Ordene por qualquer coluna; combine filtros.', en: 'Sort by any column; combine filters.' },
            { pt: 'Encontre, por exemplo, eletrónica abaixo de 20 € e em stock.', en: 'Find, say, electronics under €20 that are in stock.' },
          ],
          notes: { pt: 'Construa o filtro composto passo a passo.', en: 'Build the composite filter step by step.' },
          seconds: 90,
        },
        {
          id: 'conditional',
          title: { pt: 'Formatação condicional', en: 'Conditional formatting' },
          body: {
            pt: 'Realce a vermelho tudo o que está com stock zero. A tabela passa a falar por si.',
            en: 'Highlight everything with zero stock in red. The table starts to speak for itself.',
          },
          notes: { pt: 'Aplique uma regra de cor em Stock = 0 ao vivo.', en: 'Apply a colour rule on Stock = 0 live.' },
          seconds: 80,
        },
        {
          id: 'group',
          title: { pt: 'Agrupar e resumir', en: 'Group and summarise' },
          body: [
            { pt: 'Agrupe por Categoria para ver subtotais.', en: 'Group by Category to see subtotals.' },
            { pt: 'Conte registos, some preços, encontre extremos.', en: 'Count records, sum prices, find extremes.' },
          ],
          notes: { pt: 'Agrupe por Categoria e mostre os subtotais.', en: 'Group by Category and show subtotals.' },
          seconds: 80,
        },
        {
          id: 'views',
          title: { pt: 'Quatro vistas, uma fonte de verdade', en: 'Four views, one source of truth' },
          body: [
            { pt: 'Tabela para trabalhar.', en: 'Table to work.' },
            { pt: 'Cartões para apresentar.', en: 'Cards to present.' },
            { pt: 'Agenda para datas; Pivot para resumir.', en: 'Agenda for dates; Pivot to summarise.' },
          ],
          notes: { pt: 'Percorra as vistas mantendo a mesma relação aberta.', en: 'Cycle through views keeping the same relation open.' },
          seconds: 90,
        },
        {
          id: 'saved',
          title: { pt: 'Vistas guardadas e partilha', en: 'Saved views and sharing' },
          body: {
            pt: 'Guarde a combinação de filtros e ordenação favorita. Da próxima vez, está tudo como deixou — e pronto a partilhar.',
            en: 'Save your favourite combination of filters and sorting. Next time, everything is as you left it — and ready to share.',
          },
          notes: { pt: 'Mostre como guardar uma vista e voltar a ela.', en: 'Show how to save a view and return to it.' },
          seconds: 80,
        },
        {
          id: 'recap',
          title: { pt: 'Do caos à clareza', en: 'From chaos to clarity' },
          body: [
            { pt: 'Estrutura primeiro, confiança depois.', en: 'Structure first, trust after.' },
            { pt: 'Validação na origem; vistas para cada público.', en: 'Validation at the source; views for every audience.' },
            { pt: 'Abra o exemplo e construa a sua primeira relação hoje.', en: 'Open the example and build your first relation today.' },
          ],
          notes: { pt: 'Feche com um convite claro e o exemplo à mão.', en: 'Close with a clear invitation and the example at hand.' },
          seconds: 60,
        },
      ],
    },
  },
});
