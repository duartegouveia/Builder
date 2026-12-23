/**
 * @file agenda.js — Commercial topic: "Uma agenda para todos os calendários".
 *
 * Primary lens: interface (Agenda). Level: intermediate. Feature tags: calendar.
 * The Agenda is a multi-calendar interface with five view densities (year-grid,
 * year-rows, month, week, day) spanning twelve calendar systems (Gregorian,
 * Persian, Hebrew, Hijri, Hindu, Ethiopian, Coptic, Chinese, Japanese eras,
 * French Republican, and more). Its live example is href-based: the foundation
 * launcher opens /agenda.html directly. Ships four coherent time variants
 * (2/5/10/20 min) via {@link module:material/topic}.
 *
 * @module material/topics/agenda
 */

import { defineTopic } from '../topic.js';

/** Href-based live example reused by every variant. */
const AGENDA_EXAMPLE = {
  tool: 'agenda',
  label: { pt: 'Abrir a Agenda', en: 'Open the Agenda' },
  href: '/agenda.html',
};

const HANDOUT = {
  pt: [
    'Uma só agenda para doze sistemas de calendário — do gregoriano ao persa, hebraico ou hijri.',
    'Cinco densidades de vista: do ano inteiro num relance ao detalhe de um dia.',
    'Fins de semana e dias de descanso corretos para cada cultura, automaticamente.',
    'O dia de hoje sempre realçado, qualquer que seja o calendário escolhido.',
  ],
  en: [
    'One agenda for twelve calendar systems — from Gregorian to Persian, Hebrew or Hijri.',
    'Five view densities: from a whole year at a glance to the detail of a single day.',
    'Weekends and rest-days correct for each culture, automatically.',
    'Today is always highlighted, whichever calendar you choose.',
  ],
};

export const AGENDA_TOPIC = defineTopic({
  id: 'agenda',
  interface: 'agenda',
  level: 'intermedio',
  features: ['calendar'],
  title: {
    pt: 'Uma agenda para todos os calendários',
    en: 'One agenda for every calendar',
  },
  subtitle: {
    pt: 'Planeie entre culturas, sem perder o fio.',
    en: 'Plan across cultures, without losing the thread.',
  },
  example: AGENDA_EXAMPLE,
  handout: HANDOUT,
  variants: {
    /* ----------------------------------------------------------------- 2 min */
    2: {
      subtitle: {
        pt: 'O mundo não usa um só calendário.',
        en: 'The world does not run on one calendar.',
      },
      slides: [
        {
          id: 'hook',
          title: { pt: 'A reunião que ninguém marcou bem', en: 'The meeting nobody scheduled right' },
          body: {
            pt: 'Marcou para uma sexta — mas para o parceiro em Teerão é dia de descanso, e para o de Telavive o fim de semana já começou. Uma agenda só sua não chega.',
            en: 'You booked a Friday — but for your partner in Tehran it is a rest-day, and for the one in Tel Aviv the weekend has already begun. Your single calendar is not enough.',
          },
          notes: {
            pt: 'Abra com a dor universal: marcar entre fusos e culturas. Vinte segundos, direto ao ponto.',
            en: 'Open with the universal pain: scheduling across cultures. Twenty seconds, straight to the point.',
          },
          seconds: 30,
        },
        {
          id: 'payoff',
          title: { pt: 'Doze calendários, uma vista', en: 'Twelve calendars, one view' },
          body: [
            { pt: 'Gregoriano, persa, hebraico, hijri e muito mais, lado a lado.', en: 'Gregorian, Persian, Hebrew, Hijri and many more, side by side.' },
            { pt: 'Os dias de descanso de cada cultura aparecem certos, sem cálculos.', en: 'Each culture\u2019s rest-days show up correctly, with no maths.' },
          ],
          notes: {
            pt: 'Mostre a troca de calendário ao vivo e aponte o fim de semana a mudar de lugar.',
            en: 'Switch calendar live and point at the weekend moving position.',
          },
          seconds: 50,
        },
        {
          id: 'cta',
          title: { pt: 'Veja o seu mês noutro calendário', en: 'See your month in another calendar' },
          body: {
            pt: 'Abra a Agenda e troque do gregoriano para o persa. O mesmo mês, outra história.',
            en: 'Open the Agenda and switch from Gregorian to Persian. The same month, a different story.',
          },
          notes: {
            pt: 'Termine com o botão "Abrir a Agenda" projetado. Convite direto.',
            en: 'End with the "Open the Agenda" button on screen. A direct invitation.',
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
          title: { pt: 'Planear entre culturas', en: 'Planning across cultures' },
          body: {
            pt: 'Equipas globais vivem em calendários diferentes. Quando cada lado conta os dias à sua maneira, os prazos escorregam e os feriados surpreendem.',
            en: 'Global teams live in different calendars. When each side counts days its own way, deadlines slip and holidays catch you off guard.',
          },
          notes: { pt: 'Ancore na realidade do trabalho distribuído antes de mostrar a solução.', en: 'Anchor on the reality of distributed work before showing the solution.' },
          seconds: 50,
        },
        {
          id: 'systems',
          title: { pt: 'Doze sistemas de calendário', en: 'Twelve calendar systems' },
          body: [
            { pt: 'Gregoriano, persa, hebraico, hijri, hindu, etíope…', en: 'Gregorian, Persian, Hebrew, Hijri, Hindu, Ethiopian…' },
            { pt: 'Copta, chinês (aproximação), eras japonesas, republicano francês e mais.', en: 'Coptic, Chinese (approximation), Japanese eras, French Republican and more.' },
            { pt: 'A mesma data, traduzida instantaneamente para cada um.', en: 'The same date, instantly translated into each one.' },
          ],
          notes: { pt: 'Percorra o seletor de calendário e mostre a data de hoje em três sistemas.', en: 'Walk through the calendar selector and show today\u2019s date in three systems.' },
          seconds: 70,
        },
        {
          id: 'views',
          title: { pt: 'Do ano ao dia, num clique', en: 'From year to day, in one click' },
          body: [
            { pt: 'Grelha de ano e ano em linhas para o panorama.', en: 'Year-grid and year-rows for the big picture.' },
            { pt: 'Mês para o ritmo; semana e dia para o detalhe.', en: 'Month for rhythm; week and day for detail.' },
          ],
          notes: { pt: 'Alterne entre as cinco densidades para mostrar a mesma agenda a aproximar-se.', en: 'Switch across the five densities to show the same agenda zooming in.' },
          method: { pt: 'Peça ao público que escolha a vista para uma tarefa concreta.', en: 'Ask the audience to pick the view for a concrete task.' },
          seconds: 70,
        },
        {
          id: 'rest-days',
          title: { pt: 'Dias de descanso corretos', en: 'Correct rest-days' },
          body: {
            pt: 'Em vez de assumir sábado e domingo, a Agenda conhece o descanso de cada cultura — sexta, sábado ou domingo — e marca-o sozinha.',
            en: 'Instead of assuming Saturday and Sunday, the Agenda knows each culture\u2019s rest-day — Friday, Saturday or Sunday — and marks it for you.',
          },
          notes: { pt: 'Compare lado a lado o fim de semana gregoriano e o hijri.', en: 'Compare the Gregorian and Hijri weekend side by side.' },
          seconds: 60,
        },
        {
          id: 'cta',
          title: { pt: 'Experimente o seu calendário', en: 'Try your own calendar' },
          body: {
            pt: 'Abra a Agenda, escolha o calendário da sua equipa e veja o mês com os olhos deles.',
            en: 'Open the Agenda, choose your team\u2019s calendar and see the month through their eyes.',
          },
          notes: { pt: 'Deixe um convite prático ligado ao contexto do público.', en: 'Leave a practical invitation tied to the audience\u2019s context.' },
          seconds: 50,
        },
      ],
    },
    /* ---------------------------------------------------------------- 10 min */
    10: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'O que é a Agenda?', en: 'What is the Agenda?' },
          body: {
            pt: 'Uma interface de calendário que fala doze línguas de tempo. Escolhe o sistema, escolhe a densidade da vista, e o resto trata-se sozinho.',
            en: 'A calendar interface that speaks twelve languages of time. Pick the system, pick the view density, and the rest takes care of itself.',
          },
          notes: { pt: 'Situe a ferramenta antes de entrar nos pormenores.', en: 'Place the tool before diving into the details.' },
          seconds: 60,
        },
        {
          id: 'why',
          title: { pt: 'Porque é que um calendário não chega', en: 'Why one calendar is not enough' },
          body: [
            { pt: 'O parceiro persa conta o ano a partir de Nowruz.', en: 'The Persian partner counts the year from Nowruz.' },
            { pt: 'O cliente no Golfo descansa à sexta-feira.', en: 'The client in the Gulf rests on Friday.' },
            { pt: 'O feriado hebraico começa ao pôr do sol da véspera.', en: 'The Hebrew holiday begins at sundown the evening before.' },
          ],
          notes: { pt: 'Use exemplos concretos para tornar a diferença palpável.', en: 'Use concrete examples to make the difference tangible.' },
          seconds: 80,
        },
        {
          id: 'systems',
          title: { pt: 'Doze calendários ao seu dispor', en: 'Twelve calendars at your fingertips' },
          body: [
            { pt: 'Gregoriano, persa, hebraico, hijri, hindu, etíope.', en: 'Gregorian, Persian, Hebrew, Hijri, Hindu, Ethiopian.' },
            { pt: 'Copta, chinês (aproximação), eras japonesas, republicano francês.', en: 'Coptic, Chinese (approximation), Japanese eras, French Republican.' },
            { pt: 'Troque a qualquer momento, sem perder o sítio onde estava.', en: 'Switch at any moment, without losing your place.' },
          ],
          notes: { pt: 'Mostre a troca de sistema mantendo o mesmo dia em foco.', en: 'Show the system switch keeping the same day in focus.' },
          method: { pt: 'Convide alguém a nomear o seu calendário e abra-o ao vivo.', en: 'Invite someone to name their calendar and open it live.' },
          seconds: 90,
        },
        {
          id: 'view-overview',
          title: { pt: 'Cinco densidades de vista', en: 'Five view densities' },
          body: [
            { pt: 'Grelha de ano: doze meses de relance.', en: 'Year-grid: twelve months at a glance.' },
            { pt: 'Ano em linhas: o ano como uma faixa contínua.', en: 'Year-rows: the year as one continuous band.' },
            { pt: 'Mês, semana e dia para aproximar o foco.', en: 'Month, week and day to zoom the focus.' },
          ],
          notes: { pt: 'Percorra as cinco vistas pela mesma ordem que vai usar na demo.', en: 'Walk the five views in the same order you will use in the demo.' },
          seconds: 80,
        },
        {
          id: 'rest-days',
          title: { pt: 'Fins de semana que mudam de lugar', en: 'Weekends that move' },
          body: {
            pt: 'A Agenda não assume nada. Aplica o descanso certo de cada calendário — e isso aparece na cor das colunas, não numa nota de rodapé.',
            en: 'The Agenda assumes nothing. It applies each calendar\u2019s correct rest-day — and that shows in the column colour, not in a footnote.',
          },
          notes: { pt: 'Compare o fim de semana gregoriano com o de um calendário de descanso à sexta.', en: 'Compare the Gregorian weekend with a Friday-rest calendar.' },
          seconds: 70,
        },
        {
          id: 'today',
          title: { pt: 'O hoje sempre à vista', en: 'Today always in sight' },
          body: {
            pt: 'Em qualquer calendário e em qualquer vista, o dia de hoje fica realçado. Nunca perde a sua âncora no tempo.',
            en: 'In any calendar and any view, today stays highlighted. You never lose your anchor in time.',
          },
          notes: { pt: 'Aponte o realce de hoje ao saltar entre vistas e calendários.', en: 'Point at today\u2019s highlight while jumping between views and calendars.' },
          seconds: 70,
        },
        {
          id: 'recap',
          title: { pt: 'Resumo e próximo passo', en: 'Recap and next step' },
          body: [
            { pt: 'Doze calendários, cinco vistas, um só fluxo.', en: 'Twelve calendars, five views, one flow.' },
            { pt: 'Descanso e feriados corretos por cultura.', en: 'Correct rest-days and holidays per culture.' },
            { pt: 'Abra a Agenda e planeie o seu próximo mês.', en: 'Open the Agenda and plan your next month.' },
          ],
          notes: { pt: 'Feche com um convite à exploração imediata.', en: 'Close with an invitation to explore right away.' },
          seconds: 50,
        },
      ],
    },
    /* ---------------------------------------------------------------- 20 min */
    20: {
      slides: [
        {
          id: 'intro',
          title: { pt: 'O tempo não é universal', en: 'Time is not universal' },
          body: {
            pt: 'Todos achamos que sabemos em que dia estamos. Mas o "hoje" do seu colega em Adis Abeba, Teerão ou Quioto pode ter outro número, outro mês e outro ano.',
            en: 'We all think we know what day it is. But "today" for your colleague in Addis Ababa, Tehran or Kyoto may carry a different number, month and year.',
          },
          notes: { pt: 'Abra com surpresa: a mesma data, vários nomes. Ganhe a sala com curiosidade.', en: 'Open with surprise: the same date, many names. Win the room with curiosity.' },
          seconds: 80,
        },
        {
          id: 'cost',
          title: { pt: 'O custo de assumir um só calendário', en: 'The cost of assuming one calendar' },
          body: {
            pt: 'Prazos marcados em dias de descanso, lançamentos a colidir com feriados, convites que chegam num ano que o destinatário não reconhece. Tudo evitável.',
            en: 'Deadlines set on rest-days, launches clashing with holidays, invitations arriving in a year the recipient does not recognise. All avoidable.',
          },
          notes: { pt: 'Liste falhas reais e caras antes de oferecer a cura.', en: 'List real, costly failures before offering the cure.' },
          seconds: 80,
        },
        {
          id: 'concept',
          title: { pt: 'A ideia central: uma agenda poliglota', en: 'The core idea: a polyglot agenda' },
          body: {
            pt: 'Em vez de converter datas à mão, a Agenda guarda o instante e mostra-o no calendário que escolher. A verdade é uma; as representações são muitas.',
            en: 'Instead of converting dates by hand, the Agenda holds the instant and shows it in whichever calendar you choose. The truth is one; the representations are many.',
          },
          notes: { pt: 'Enquadre como "um instante, muitas leituras" — espelha o lema das outras ferramentas.', en: 'Frame it as "one instant, many readings" — mirrors the motto of the other tools.' },
          seconds: 80,
        },
        {
          id: 'systems',
          title: { pt: 'Os doze calendários', en: 'The twelve calendars' },
          body: [
            { pt: 'Solares e aproximação: gregoriano, persa, etíope, copta, chinês (aproximação).', en: 'Solar and approximation: Gregorian, Persian, Ethiopian, Coptic, Chinese (approximation).' },
            { pt: 'Lunissolares: hebraico, hindu.', en: 'Lunisolar: Hebrew, Hindu.' },
            { pt: 'Lunar e de eras: hijri, eras japonesas, republicano francês.', en: 'Lunar and era-based: Hijri, Japanese eras, French Republican.' },
          ],
          notes: { pt: 'Agrupe por tipo para que os doze sejam fáceis de recordar.', en: 'Group by type so the twelve are easy to remember.' },
          method: { pt: 'Peça à sala para escolher um e abra-o ao vivo para hoje.', en: 'Ask the room to choose one and open it live for today.' },
          seconds: 100,
        },
        {
          id: 'year-grid',
          title: { pt: 'Vista de ano: o panorama', en: 'Year view: the big picture' },
          body: [
            { pt: 'Grelha de ano: doze meses lado a lado.', en: 'Year-grid: twelve months side by side.' },
            { pt: 'Ano em linhas: o ano como uma faixa contínua para ver padrões.', en: 'Year-rows: the year as a continuous band to spot patterns.' },
          ],
          notes: { pt: 'Mostre como localizar feriados e trimestres num relance.', en: 'Show how to locate holidays and quarters at a glance.' },
          seconds: 90,
        },
        {
          id: 'month-week-day',
          title: { pt: 'Mês, semana e dia: o foco', en: 'Month, week and day: the focus' },
          body: [
            { pt: 'Mês para o ritmo das semanas.', en: 'Month for the rhythm of weeks.' },
            { pt: 'Semana para coordenar a equipa.', en: 'Week to coordinate the team.' },
            { pt: 'Dia para o detalhe ao minuto.', en: 'Day for minute-by-minute detail.' },
          ],
          notes: { pt: 'Aproxime progressivamente até ao dia, sempre na mesma data.', en: 'Zoom progressively down to the day, always on the same date.' },
          seconds: 90,
        },
        {
          id: 'rest-days',
          title: { pt: 'Descanso correto, por cultura', en: 'Correct rest-days, per culture' },
          body: {
            pt: 'Sexta no Golfo, sábado em Israel, domingo na Europa. A Agenda colore o descanso de cada calendário sem que tenha de pensar nisso.',
            en: 'Friday in the Gulf, Saturday in Israel, Sunday in Europe. The Agenda colours each calendar\u2019s rest-day without you having to think about it.',
          },
          notes: { pt: 'Alterne entre dois calendários e mostre as colunas de descanso a mudar.', en: 'Switch between two calendars and show the rest-day columns shifting.' },
          seconds: 90,
        },
        {
          id: 'today',
          title: { pt: 'A âncora do hoje', en: 'The anchor of today' },
          body: {
            pt: 'Salte de calendário em calendário, de vista em vista — o dia de hoje continua realçado. É a bússola que nunca perde o norte.',
            en: 'Jump from calendar to calendar, from view to view — today stays highlighted. It is the compass that never loses north.',
          },
          notes: { pt: 'Faça uma volta rápida por vistas e sistemas a apontar o realce.', en: 'Take a quick tour of views and systems pointing at the highlight.' },
          seconds: 80,
        },
        {
          id: 'workflow',
          title: { pt: 'Um fluxo, várias culturas', en: 'One flow, many cultures' },
          body: {
            pt: 'Marque uma data na sua vista preferida e confirme-a no calendário do destinatário antes de enviar. Menos mal-entendidos, mais confiança.',
            en: 'Set a date in your preferred view and confirm it in the recipient\u2019s calendar before sending. Fewer misunderstandings, more trust.',
          },
          notes: { pt: 'Demonstre o gesto de dupla verificação como hábito recomendado.', en: 'Demonstrate the double-check gesture as a recommended habit.' },
          seconds: 80,
        },
        {
          id: 'audience',
          title: { pt: 'Para quem é a Agenda', en: 'Who the Agenda is for' },
          body: [
            { pt: 'Equipas globais que coordenam fusos e culturas.', en: 'Global teams coordinating time zones and cultures.' },
            { pt: 'Educadores e historiadores que comparam calendários.', en: 'Educators and historians comparing calendars.' },
            { pt: 'Qualquer pessoa que planeia além do seu próprio calendário.', en: 'Anyone planning beyond their own calendar.' },
          ],
          notes: { pt: 'Ajude cada perfil a ver-se na ferramenta.', en: 'Help each profile see themselves in the tool.' },
          seconds: 70,
        },
        {
          id: 'recap',
          title: { pt: 'De um calendário para o mundo', en: 'From one calendar to the world' },
          body: [
            { pt: 'Doze sistemas, cinco vistas, uma só verdade temporal.', en: 'Twelve systems, five views, one temporal truth.' },
            { pt: 'Descanso, feriados e hoje sempre certos.', en: 'Rest-days, holidays and today always correct.' },
            { pt: 'Abra a Agenda e planeie o seu próximo mês entre culturas.', en: 'Open the Agenda and plan your next month across cultures.' },
          ],
          notes: { pt: 'Feche com um convite claro e a Agenda à mão.', en: 'Close with a clear invitation and the Agenda at hand.' },
          seconds: 60,
        },
      ],
    },
  },
});
