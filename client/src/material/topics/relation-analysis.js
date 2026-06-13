/**
 * @file relation-analysis.js — Commercial topic: "Análise sem sair da tabela".
 *
 * Primary lens: interface (Relation Builder). Level: advanced. Feature tags: pivot,
 * correlation, clustering, matrix, analysis. Carries an inline curated sales relation that
 * the foundation example launcher opens in a new Relation Builder tab, ready to be pivoted,
 * correlated, clustered and viewed as a matrix. Ships four coherent time variants
 * (2/5/10/20 min) via {@link module:material/topic}.
 *
 * The story: a flat table already holds the answers — pivot, correlation, clustering and the
 * matrix view turn it into insight without ever exporting to another tool.
 *
 * @module material/topics/relation-analysis
 */

import { defineTopic } from '../topic.js';

/** Curated sales relation reused by every variant's live example. */
const SALES_EXAMPLE = {
  tool: 'relation',
  label: { pt: 'Abrir dados de vendas', en: 'Open sales data' },
  relation: {
    pot: 'relation',
    name: 'material_sales',
    title: { pt: 'Vendas (exemplo)', en: 'Sales (sample)' },
    columns: {
      id: 'id',
      region: { attribute_kind: ['text'], name: { pt: 'Região', en: 'Region' }, mandatory: true },
      product: { attribute_kind: ['text'], name: { pt: 'Produto', en: 'Product' } },
      month: { attribute_kind: ['text'], name: { pt: 'Mês', en: 'Month' } },
      units: { attribute_kind: ['int'], name: { pt: 'Unidades', en: 'Units' } },
      revenue: { attribute_kind: ['float'], name: { pt: 'Receita', en: 'Revenue' } },
      satisfaction: { attribute_kind: ['int'], name: { pt: 'Satisfação', en: 'Satisfaction' } },
    },
    items: [
      [1, 'Norte', 'Caderno A5', 'Janeiro', 120, 420.0, 8],
      [2, 'Norte', 'Mochila', 'Janeiro', 30, 747.0, 9],
      [3, 'Sul', 'Caderno A5', 'Janeiro', 80, 280.0, 7],
      [4, 'Sul', 'Mochila', 'Fevereiro', 45, 1120.5, 9],
      [5, 'Centro', 'Caderno A5', 'Fevereiro', 60, 210.0, 6],
      [6, 'Centro', 'Mochila', 'Fevereiro', 20, 498.0, 8],
      [7, 'Norte', 'Caderno A5', 'Março', 150, 525.0, 9],
      [8, 'Sul', 'Mochila', 'Março', 55, 1370.0, 10],
    ],
  },
};

const HANDOUT = {
  pt: [
    'A resposta já está na tabela — falta só a lente certa para a ver.',
    'Pivot cruza dimensões e agrega em segundos, sem fórmulas.',
    'Correlação revela que variáveis andam juntas; clustering encontra segmentos naturais.',
    'A vista matriz condensa tudo num mapa de calor — decisão à distância de um clique.',
  ],
  en: [
    'The answer is already in the table — you just need the right lens to see it.',
    'Pivot crosses dimensions and aggregates in seconds, no formulas.',
    'Correlation reveals which variables move together; clustering finds natural segments.',
    'The matrix view condenses it all into a heat-map — a decision one click away.',
  ],
};

export const RELATION_ANALYSIS = defineTopic({
  id: 'relation-analysis',
  interface: 'relation',
  level: 'avancado',
  features: ['pivot', 'correlation', 'clustering', 'matrix', 'analysis'],
  title: { pt: 'Análise sem sair da tabela', en: 'Analysis without leaving the table' },
  subtitle: {
    pt: 'Do registo bruto ao insight, sem exportar para lado nenhum.',
    en: 'From raw rows to insight, without exporting anywhere.',
  },
  example: SALES_EXAMPLE,
  handout: HANDOUT,
  variants: {
    /* ----------------------------------------------------------------- 2 min */
    2: {
      subtitle: { pt: 'O insight a um clique de distância.', en: 'Insight one click away.' },
      slides: [
        {
          id: 'hook',
          title: { pt: 'Pare de exportar para o Excel', en: 'Stop exporting to Excel' },
          body: {
            pt: 'Copiar, colar, fazer uma tabela dinâmica noutro programa e rezar para não partir nada. E se a análise vivesse já onde estão os dados?',
            en: 'Copy, paste, build a pivot in another program and pray nothing breaks. What if the analysis already lived where the data is?',
          },
          notes: {
            pt: 'Abra com o ritual cansativo do export. Vinte segundos, tom provocador.',
            en: 'Open with the tiring export ritual. Twenty seconds, a provocative tone.',
          },
          seconds: 30,
        },
        {
          id: 'payoff',
          title: { pt: 'Quatro lentes, zero exportações', en: 'Four lenses, zero exports' },
          body: [
            { pt: 'Pivot: cruze região × produto e some a receita.', en: 'Pivot: cross region × product and sum revenue.' },
            { pt: 'Correlação, clustering e matriz na mesma tabela.', en: 'Correlation, clustering and matrix on the same table.' },
          ],
          notes: {
            pt: 'Abra os dados de vendas e faça um pivot ao vivo: região nas linhas, receita no valor.',
            en: 'Open the sales data and pivot live: region on rows, revenue as the value.',
          },
          seconds: 50,
        },
        {
          id: 'cta',
          title: { pt: 'Veja por si', en: 'See for yourself' },
          body: {
            pt: 'Abra os dados de vendas e descubra que região rende mais — em segundos.',
            en: 'Open the sales data and find which region earns most — in seconds.',
          },
          notes: {
            pt: 'Feche com o botão "Abrir dados de vendas" projetado. Convite direto.',
            en: 'End with the "Open sales data" button on screen. A direct invitation.',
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
          title: { pt: 'A tabela já sabe a resposta', en: 'The table already knows the answer' },
          body: {
            pt: 'Cada linha de vendas é um facto. Espalhados, são ruído; cruzados, são estratégia. O que falta não são mais dados — é a lente certa.',
            en: 'Every sales row is a fact. Scattered, they are noise; crossed, they are strategy. What is missing is not more data — it is the right lens.',
          },
          notes: { pt: 'Ancore na ideia de que o valor já está lá, por revelar.', en: 'Anchor on the idea that the value is already there, waiting to be revealed.' },
          seconds: 50,
        },
        {
          id: 'pivot',
          title: { pt: 'Pivot: cruzar e agregar', en: 'Pivot: cross and aggregate' },
          body: [
            { pt: 'Região nas linhas, mês nas colunas, receita no valor.', en: 'Region on rows, month on columns, revenue as the value.' },
            { pt: 'Some, conte ou faça média — tudo sem uma única fórmula.', en: 'Sum, count or average — all without a single formula.' },
          ],
          notes: { pt: 'Construa o pivot ao vivo e troque a agregação de soma para média.', en: 'Build the pivot live and switch the aggregation from sum to average.' },
          method: { pt: 'Peça à sala que escolha que dimensão pôr nas colunas.', en: 'Ask the room to pick which dimension goes on the columns.' },
          seconds: 70,
        },
        {
          id: 'correlation',
          title: { pt: 'Correlação: o que anda junto', en: 'Correlation: what moves together' },
          body: {
            pt: 'Mais unidades trazem mais receita — mas até que ponto? A correlação põe um número nessa intuição e desmascara as falsas.',
            en: 'More units bring more revenue — but how strongly? Correlation puts a number on that hunch and unmasks the false ones.',
          },
          notes: { pt: 'Mostre a correlação entre Unidades e Receita e comente o valor.', en: 'Show the correlation between Units and Revenue and comment on the value.' },
          seconds: 60,
        },
        {
          id: 'clustering-matrix',
          title: { pt: 'Segmentos e mapa de calor', en: 'Segments and heat-map' },
          body: [
            { pt: 'Clustering agrupa vendas parecidas em segmentos naturais.', en: 'Clustering groups similar sales into natural segments.' },
            { pt: 'A vista matriz condensa tudo num mapa de calor legível.', en: 'The matrix view condenses it all into a readable heat-map.' },
          ],
          notes: { pt: 'Alterne para a matriz e deixe a sala apontar o ponto mais quente.', en: 'Switch to the matrix and let the room point at the hottest cell.' },
          seconds: 70,
        },
        {
          id: 'cta',
          title: { pt: 'A sua vez', en: 'Your turn' },
          body: {
            pt: 'Abra os dados de vendas e responda: que produto cresce mês após mês?',
            en: 'Open the sales data and answer: which product grows month after month?',
          },
          notes: { pt: 'Deixe uma pergunta concreta que as quatro lentes conseguem responder.', en: 'Leave a concrete question the four lenses can answer.' },
          seconds: 50,
        },
      ],
    },
    /* ---------------------------------------------------------------- 10 min */
    10: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'Análise onde vivem os dados', en: 'Analysis where the data lives' },
          body: {
            pt: 'O Relation Builder não pára na tabela. Pivot, correlação, clustering e matriz transformam registos em decisões sem sair da ferramenta.',
            en: 'The Relation Builder does not stop at the table. Pivot, correlation, clustering and matrix turn records into decisions without leaving the tool.',
          },
          notes: { pt: 'Posicione a análise como continuação natural da tabela, não um extra.', en: 'Position analysis as the natural continuation of the table, not an add-on.' },
          seconds: 60,
        },
        {
          id: 'pivot-build',
          title: { pt: 'Construir um pivot', en: 'Building a pivot' },
          body: [
            { pt: 'Arraste Região para as linhas e Mês para as colunas.', en: 'Drag Region to rows and Month to columns.' },
            { pt: 'Escolha Receita como valor e a agregação como soma.', en: 'Choose Revenue as the value and sum as the aggregation.' },
            { pt: 'A grelha preenche-se sozinha, com totais incluídos.', en: 'The grid fills itself in, totals included.' },
          ],
          notes: { pt: 'Construa o pivot passo a passo na relação de vendas.', en: 'Build the pivot step by step on the sales relation.' },
          method: { pt: 'Convide alguém a trocar a dimensão das linhas e comparar.', en: 'Invite someone to swap the row dimension and compare.' },
          seconds: 90,
        },
        {
          id: 'aggregations',
          title: { pt: 'Agregações que contam histórias', en: 'Aggregations that tell stories' },
          body: [
            { pt: 'Soma para volume; média para desempenho típico.', en: 'Sum for volume; average for typical performance.' },
            { pt: 'Contagem para frequência; máximo/mínimo para extremos.', en: 'Count for frequency; max/min for extremes.' },
          ],
          notes: { pt: 'Troque entre soma e média e comente como a leitura muda.', en: 'Switch between sum and average and comment on how the reading changes.' },
          seconds: 70,
        },
        {
          id: 'correlation',
          title: { pt: 'Correlação: medir a relação', en: 'Correlation: measuring the relationship' },
          body: {
            pt: 'Unidades vendidas e receita sobem juntas? E a satisfação acompanha? A correlação dá um número de -1 a 1 a cada par de variáveis.',
            en: 'Do units sold and revenue rise together? Does satisfaction follow? Correlation gives a number from -1 to 1 to each pair of variables.',
          },
          notes: { pt: 'Compare a correlação Unidades–Receita com Satisfação–Receita.', en: 'Compare the Units–Revenue correlation with Satisfaction–Revenue.' },
          seconds: 80,
        },
        {
          id: 'clustering',
          title: { pt: 'Clustering: segmentos naturais', en: 'Clustering: natural segments' },
          body: [
            { pt: 'O algoritmo agrupa registos parecidos sem rótulos prévios.', en: 'The algorithm groups similar records with no prior labels.' },
            { pt: 'Descubra "campeões", "promessas" e "a recuperar".', en: 'Discover "champions", "promising" and "to recover".' },
          ],
          notes: { pt: 'Execute o clustering e batize cada segmento com a sala.', en: 'Run the clustering and name each segment with the room.' },
          seconds: 80,
        },
        {
          id: 'matrix',
          title: { pt: 'Vista matriz: o mapa de calor', en: 'Matrix view: the heat-map' },
          body: {
            pt: 'Linhas, colunas e cor por intensidade. Numa só grelha, vê onde vende muito, onde estagna e onde há fuga.',
            en: 'Rows, columns and colour by intensity. In a single grid, you see where you sell a lot, where you stall and where you leak.',
          },
          notes: { pt: 'Mostre a matriz Região × Produto colorida pela receita.', en: 'Show the Region × Product matrix coloured by revenue.' },
          seconds: 80,
        },
        {
          id: 'recap',
          title: { pt: 'Da tabela à decisão', en: 'From table to decision' },
          body: [
            { pt: 'Pivot para resumir, correlação para explicar.', en: 'Pivot to summarise, correlation to explain.' },
            { pt: 'Clustering para segmentar, matriz para ver tudo.', en: 'Clustering to segment, matrix to see it all.' },
            { pt: 'Abra os dados de vendas e percorra as quatro lentes.', en: 'Open the sales data and walk through the four lenses.' },
          ],
          notes: { pt: 'Convide à exploração imediata com o exemplo curado.', en: 'Invite immediate exploration with the curated example.' },
          seconds: 60,
        },
      ],
    },
    /* ---------------------------------------------------------------- 20 min */
    20: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'O relatório que nunca chega', en: 'The report that never arrives' },
          body: {
            pt: 'Pede-se um número simples e a resposta demora dias: exportar, limpar, cruzar noutra ferramenta. A informação envelhece antes de decidir.',
            en: 'You ask for a simple number and the answer takes days: export, clean, cross in another tool. The information ages before you can decide.',
          },
          notes: { pt: 'História partilhada: a lentidão entre pergunta e resposta. Empatia primeiro.', en: 'A shared story: the lag between question and answer. Empathy first.' },
          seconds: 80,
        },
        {
          id: 'thesis',
          title: { pt: 'A tese: análise junto aos dados', en: 'The thesis: analysis next to the data' },
          body: {
            pt: 'Se a análise vive na mesma tabela, não há cópias desatualizadas nem passos perdidos. Pergunta e resposta acontecem no mesmo sítio.',
            en: 'If the analysis lives in the same table, there are no stale copies and no lost steps. Question and answer happen in the same place.',
          },
          notes: { pt: 'Enquadre "sem exportar" como a vantagem central de toda a sessão.', en: 'Frame "no exporting" as the central advantage of the whole session.' },
          seconds: 70,
        },
        {
          id: 'data',
          title: { pt: 'Conhecer os dados de vendas', en: 'Getting to know the sales data' },
          body: [
            { pt: 'Dimensões: região, produto e mês.', en: 'Dimensions: region, product and month.' },
            { pt: 'Medidas: unidades, receita e satisfação.', en: 'Measures: units, revenue and satisfaction.' },
          ],
          notes: { pt: 'Abra a relação e distinga dimensões (para cruzar) de medidas (para agregar).', en: 'Open the relation and distinguish dimensions (to cross) from measures (to aggregate).' },
          seconds: 80,
        },
        {
          id: 'pivot-build',
          title: { pt: 'Pivot: cruzar dimensões', en: 'Pivot: crossing dimensions' },
          body: [
            { pt: 'Região nas linhas, mês nas colunas.', en: 'Region on rows, month on columns.' },
            { pt: 'Receita no valor, agregada por soma.', en: 'Revenue as the value, aggregated by sum.' },
            { pt: 'Totais de linha e coluna aparecem de borla.', en: 'Row and column totals appear for free.' },
          ],
          notes: { pt: 'Construa o pivot ao vivo e leia o total por região.', en: 'Build the pivot live and read the total per region.' },
          method: { pt: 'Peça à sala uma pergunta de negócio e responda-a com o pivot.', en: 'Ask the room a business question and answer it with the pivot.' },
          seconds: 100,
        },
        {
          id: 'pivot-aggregations',
          title: { pt: 'Mudar a pergunta, mudar a agregação', en: 'Change the question, change the aggregation' },
          body: {
            pt: 'Soma responde "quanto?"; média responde "que típico?"; contagem responde "quantas vezes?". A mesma grelha, três histórias.',
            en: 'Sum answers "how much?"; average answers "how typical?"; count answers "how often?". The same grid, three stories.',
          },
          notes: { pt: 'Alterne agregações sobre o mesmo pivot e comente cada leitura.', en: 'Cycle aggregations over the same pivot and comment on each reading.' },
          seconds: 80,
        },
        {
          id: 'correlation',
          title: { pt: 'Correlação: o que move o quê', en: 'Correlation: what moves what' },
          body: [
            { pt: 'Unidades e receita: forte e positiva, como esperado.', en: 'Units and revenue: strong and positive, as expected.' },
            { pt: 'Satisfação e receita: surpresas valem ouro.', en: 'Satisfaction and revenue: surprises are worth gold.' },
          ],
          notes: { pt: 'Mostre a matriz de correlação e destaque o par mais forte.', en: 'Show the correlation matrix and highlight the strongest pair.' },
          seconds: 90,
        },
        {
          id: 'correlation-caution',
          title: { pt: 'Correlação não é causa', en: 'Correlation is not causation' },
          body: {
            pt: 'Duas variáveis podem subir juntas por acaso ou por um terceiro fator. A ferramenta mede; a interpretação é sua.',
            en: 'Two variables can rise together by chance or because of a third factor. The tool measures; the interpretation is yours.',
          },
          notes: { pt: 'Dê um exemplo de correlação espúria para gerar pensamento crítico.', en: 'Give a spurious-correlation example to spark critical thinking.' },
          seconds: 70,
        },
        {
          id: 'clustering',
          title: { pt: 'Clustering: encontrar segmentos', en: 'Clustering: finding segments' },
          body: [
            { pt: 'Sem rótulos, o algoritmo agrupa o que é parecido.', en: 'With no labels, the algorithm groups what is alike.' },
            { pt: 'Vendas de alto volume e alta satisfação destacam-se.', en: 'High-volume, high-satisfaction sales stand out.' },
            { pt: 'Cada segmento merece uma ação diferente.', en: 'Each segment deserves a different action.' },
          ],
          notes: { pt: 'Execute o clustering e batize cada grupo com a sala.', en: 'Run the clustering and name each group with the room.' },
          method: { pt: 'Distribua um segmento por cada grupo de participantes para discutir a ação.', en: 'Assign a segment to each participant group to debate the action.' },
          seconds: 100,
        },
        {
          id: 'matrix',
          title: { pt: 'Vista matriz: tudo num olhar', en: 'Matrix view: everything at a glance' },
          body: {
            pt: 'Região × produto, colorida pela receita. O olho encontra o ponto quente e o ponto frio antes de ler um único número.',
            en: 'Region × product, coloured by revenue. The eye finds the hot spot and the cold spot before reading a single number.',
          },
          notes: { pt: 'Mostre a matriz colorida e deixe a sala apontar onde investir.', en: 'Show the coloured matrix and let the room point where to invest.' },
          seconds: 90,
        },
        {
          id: 'decision',
          title: { pt: 'Da análise à decisão', en: 'From analysis to decision' },
          body: [
            { pt: 'Pivot diz onde; correlação diz porquê.', en: 'Pivot says where; correlation says why.' },
            { pt: 'Clustering diz a quem; matriz diz o quê primeiro.', en: 'Clustering says to whom; matrix says what first.' },
            { pt: 'Junte as quatro e tem um plano, não só um gráfico.', en: 'Combine the four and you have a plan, not just a chart.' },
          ],
          notes: { pt: 'Costure as quatro lentes numa única recomendação de negócio.', en: 'Stitch the four lenses into a single business recommendation.' },
          seconds: 90,
        },
        {
          id: 'recap',
          title: { pt: 'Sem exportar, sem desculpas', en: 'No exporting, no excuses' },
          body: [
            { pt: 'Quatro lentes vivem na mesma tabela.', en: 'Four lenses live in the same table.' },
            { pt: 'Dados sempre atuais, análise sempre à mão.', en: 'Always-current data, analysis always at hand.' },
            { pt: 'Abra os dados de vendas e tire a sua primeira conclusão hoje.', en: 'Open the sales data and draw your first conclusion today.' },
          ],
          notes: { pt: 'Feche com um convite claro e o exemplo à mão.', en: 'Close with a clear invitation and the example at hand.' },
          seconds: 60,
        },
      ],
    },
  },
});
