/**
 * @file agenda-basics.js — Topic: navigating the Agenda / Calendar.
 *
 * Lens placement: interface = Agenda, level = intermediate,
 * features = agenda. Published as FOUR method-variant decks. The shared example
 * opens the Agenda tool page directly (no curated relation). Focus: five view
 * modes (year-grid, year-rows, month, week, day), dual-layer day cells,
 * drill-down navigation, current-date highlighting and multi-calendar support
 * across 12 calendar systems. See {@link module:material/decks/_method} for the
 * method factory.
 *
 * @module material/decks/agenda-basics
 */

import { buildTopicDecks } from './_method.js';
import { calendarGrid, drilldown, multiCalendar, agendaTeam } from './_illustrations.js';

/** Shared topic definition (same for all four methods). */
const BASE = {
  id: 'agenda-basics',
  interface: 'agenda',
  level: 'intermedio',
  features: ['agenda'],
  title: { pt: 'Agenda e Calendário', en: 'Agenda and Calendar' },
  subtitle: {
    pt: 'Navegar o tempo em vários sistemas de calendário.',
    en: 'Navigating time across multiple calendar systems.',
  },
  example: {
    tool: 'agenda',
    label: { pt: 'Abrir a Agenda', en: 'Open the Agenda' },
    href: '/agenda.html',
  },
};

/* ----------------------------------------------------------- Method content */

const demonstrativo = {
  estimatedMinutes: 12,
  subtitle: {
    pt: 'Demonstração ao vivo: do ano ao dia, e entre calendários.',
    en: 'Live demo: from the year to the day, and across calendars.',
  },
  handout: {
    pt: [
      'A Agenda tem cinco modos de vista: grelha de ano, ano em linhas, mês, semana e dia.',
      'As células de dia têm duas camadas, mostrando informação em dois níveis.',
      'Navega-se por aprofundamento: ano → mês → semana → dia.',
      'O dia atual fica sempre destacado em qualquer vista.',
      'A mesma data pode ser lida em 12 sistemas de calendário diferentes.',
    ],
    en: [
      'The Agenda has five view modes: year grid, year rows, month, week and day.',
      'Day cells have two layers, showing information at two levels.',
      'You navigate by drilling down: year → month → week → day.',
      'The current date is always highlighted in every view.',
      'The same date can be read in 12 different calendar systems.',
    ],
  },
  slides: [
    {
      id: 'intro',
      title: { pt: 'O que é a Agenda?', en: 'What is the Agenda?' },
      body: {
        pt: 'É uma vista do tempo que se adapta à escala que precisa — de um ano inteiro a um único dia — e que fala vários sistemas de calendário.',
        en: 'It is a view of time that adapts to the scale you need — from a whole year to a single day — and speaks several calendar systems.',
      },
      notes: {
        pt: 'Situe a ferramenta: quando precisamos de uma visão ampla e quando precisamos do detalhe de um dia.',
        en: 'Frame the tool: when we need a broad view and when we need the detail of a single day.',
      },
      method: { pt: 'Abra a Agenda e mostre o modo atual antes de explicar os restantes.', en: 'Open the Agenda and show the current mode before explaining the rest.' },
      seconds: 60,
    },
    {
      id: 'views',
      title: { pt: 'Os cinco modos de vista', en: 'The five view modes' },
      body: [
        { pt: 'Grelha de ano: todos os meses numa só grelha.', en: 'Year grid: every month in a single grid.' },
        { pt: 'Ano em linhas: cada mês numa linha contínua.', en: 'Year rows: each month as a continuous row.' },
        { pt: 'Mês, semana e dia: cada vez mais detalhe.', en: 'Month, week and day: progressively more detail.' },
      ],
      notes: {
        pt: 'Percorra os cinco modos ao vivo e comente para que serve cada um.',
        en: 'Cycle through the five modes live and comment on what each is for.',
      },
      method: { pt: 'Alterne entre os cinco modos mostrando a mesma data em cada um.', en: 'Switch between the five modes showing the same date in each.' },
      image: {
        svg: calendarGrid,
        alt: { pt: 'Calendário de mês com o dia atual destacado.', en: 'Month calendar with the current day highlighted.' },
        caption: { pt: 'Do ano ao dia, com o dia atual destacado.', en: 'From the year to the day, with today highlighted.' },
      },
      seconds: 120,
    },
    {
      id: 'drilldown',
      title: { pt: 'Navegar por aprofundamento', en: 'Drill-down navigation' },
      body: [
        { pt: 'Clique num mês na vista de ano para abrir esse mês.', en: 'Click a month in the year view to open that month.' },
        { pt: 'Do mês para a semana, da semana para o dia.', en: 'From month to week, from week to day.' },
        { pt: 'Cada nível mantém o contexto do anterior.', en: 'Each level keeps the context of the previous one.' },
      ],
      notes: {
        pt: 'Reforce que o aprofundamento mantém sempre a data escolhida em foco.',
        en: 'Stress that drilling down always keeps the chosen date in focus.',
      },
      method: { pt: 'Parta do ano e desça até um dia concreto, clique a clique.', en: 'Start from the year and drill down to a specific day, click by click.' },
      image: {
        svg: drilldown,
        alt: { pt: 'Três quadros do ano ao dia, com setas a aprofundar.', en: 'Three frames from year to day, with drill-down arrows.' },
        caption: { pt: 'Ano → mês → dia, mantendo o contexto.', en: 'Year → month → day, keeping the context.' },
      },
      seconds: 120,
    },
    {
      id: 'cells-and-today',
      title: { pt: 'Células de dia e o dia atual', en: 'Day cells and the current day' },
      body: [
        { pt: 'Cada célula de dia tem duas camadas de informação.', en: 'Each day cell has two layers of information.' },
        { pt: 'O dia atual está sempre destacado.', en: 'The current day is always highlighted.' },
        { pt: 'O destaque ajuda a orientar-se em qualquer vista.', en: 'The highlight helps you stay oriented in any view.' },
      ],
      notes: {
        pt: 'Aponte para uma célula e descreva a camada de cima e a de baixo.',
        en: 'Point at one cell and describe the top and the bottom layer.',
      },
      method: { pt: 'Mostre o dia de hoje destacado e passe por cima de uma célula para ver as duas camadas.', en: 'Show today highlighted and hover a cell to reveal both layers.' },
      seconds: 90,
    },
    {
      id: 'calendars',
      title: { pt: 'Vários sistemas de calendário', en: 'Multiple calendar systems' },
      body: [
        { pt: 'A mesma data existe em 12 sistemas de calendário.', en: 'The same date exists in 12 calendar systems.' },
        { pt: 'Trocar de calendário recalcula tudo automaticamente.', en: 'Switching calendar recalculates everything automatically.' },
        { pt: 'Útil para contextos culturais e históricos diferentes.', en: 'Useful for different cultural and historical contexts.' },
      ],
      notes: {
        pt: 'Troque o sistema de calendário ao vivo e mostre como a data muda de representação.',
        en: 'Switch the calendar system live and show how the date changes representation.',
      },
      method: { pt: 'Selecione dois ou três calendários e leia a mesma data em cada um.', en: 'Pick two or three calendars and read the same date in each.' },
      image: {
        svg: multiCalendar,
        alt: { pt: 'Várias páginas de calendário sobrepostas a marcar a mesma data.', en: 'Several overlapping calendar pages marking the same date.' },
        caption: { pt: 'A mesma data em 12 sistemas de calendário.', en: 'The same date across 12 calendar systems.' },
      },
      seconds: 90,
    },
  ],
};

const expositivo = {
  estimatedMinutes: 10,
  subtitle: {
    pt: 'Visão geral rápida das vistas e dos calendários.',
    en: 'A quick overview of the views and the calendars.',
  },
  handout: {
    pt: [
      'Cinco vistas: grelha de ano, ano em linhas, mês, semana, dia.',
      'Navegação por aprofundamento: ano → mês → semana → dia.',
      'Células de dia com duas camadas; dia atual sempre destacado.',
      '12 sistemas de calendário para a mesma data.',
    ],
    en: [
      'Five views: year grid, year rows, month, week, day.',
      'Drill-down navigation: year → month → week → day.',
      'Day cells with two layers; current day always highlighted.',
      '12 calendar systems for the same date.',
    ],
  },
  slides: [
    {
      id: 'overview',
      title: { pt: 'O essencial num minuto', en: 'The essentials in one minute' },
      body: [
        { pt: 'Cinco modos de vista, do ano ao dia.', en: 'Five view modes, from the year to the day.' },
        { pt: 'Escolhe-se a vista conforme a escala de tempo desejada.', en: 'You pick the view to match the time scale you want.' },
        { pt: 'O dia atual está sempre destacado.', en: 'The current day is always highlighted.' },
      ],
      notes: {
        pt: 'Fale de forma corrida; deixe os detalhes para o handout.',
        en: 'Speak in a flowing way; leave details for the handout.',
      },
      method: { pt: 'Exponha sem interagir com a ferramenta; ritmo rápido.', en: 'Present without interacting with the tool; keep the pace quick.' },
      image: {
        svg: calendarGrid,
        alt: { pt: 'Calendário de mês com o dia atual destacado.', en: 'Month calendar with the current day highlighted.' },
        caption: { pt: 'A vista certa para a escala certa.', en: 'The right view for the right scale.' },
      },
      seconds: 60,
    },
    {
      id: 'navigate',
      title: { pt: 'Aprofundar e detalhar', en: 'Drill down and detail' },
      body: [
        { pt: 'Ano → mês → semana → dia, clique a clique.', en: 'Year → month → week → day, click by click.' },
        { pt: 'Cada célula de dia tem duas camadas de informação.', en: 'Each day cell has two layers of information.' },
      ],
      notes: {
        pt: 'Resuma a lógica de navegação sem demonstrar.',
        en: 'Summarise the navigation logic without demonstrating.',
      },
      seconds: 60,
    },
    {
      id: 'recap',
      title: { pt: 'Para reter', en: 'Takeaways' },
      body: [
        { pt: 'A vista certa para a escala certa.', en: 'The right view for the right scale.' },
        { pt: 'A mesma data em 12 calendários.', en: 'The same date across 12 calendars.' },
      ],
      notes: {
        pt: 'Aponte para o exemplo como exploração autónoma.',
        en: 'Point to the example as self-paced exploration.',
      },
      seconds: 30,
    },
  ],
};

const desafio = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Os formandos navegam até uma data e trocam de vista.',
    en: 'Learners navigate to a date and switch its view.',
  },
  handout: {
    pt: [
      'Abra a Agenda.',
      'Desafio 1: a partir da vista de ano, aprofunde até 25 de dezembro deste ano.',
      'Desafio 2: veja esse dia na vista de semana e depois na vista de dia.',
      'Desafio 3: troque o sistema de calendário e leia a mesma data.',
      'Confirme: em que dia da semana cai essa data?',
    ],
    en: [
      'Open the Agenda.',
      'Challenge 1: from the year view, drill down to 25 December of this year.',
      'Challenge 2: see that day in the week view and then in the day view.',
      'Challenge 3: switch the calendar system and read the same date.',
      'Check: which weekday does that date fall on?',
    ],
  },
  slides: [
    {
      id: 'setup',
      title: { pt: 'Preparação', en: 'Setup' },
      body: {
        pt: 'Abra a Agenda na vista de ano. Vai navegar até uma data, trocar de vista e mudar de calendário.',
        en: 'Open the Agenda in the year view. You will navigate to a date, switch views and change calendar.',
      },
      notes: {
        pt: 'Garanta que todos começam na vista de ano antes de avançar.',
        en: 'Make sure everyone starts in the year view before moving on.',
      },
      method: { pt: 'Distribua o desafio e circule a apoiar individualmente.', en: 'Hand out the challenge and circulate to support individually.' },
      seconds: 120,
    },
    {
      id: 'challenge-1',
      title: { pt: 'Desafio 1 — Aprofundar', en: 'Challenge 1 — Drill down' },
      body: [
        { pt: 'Da vista de ano, chegue a 25 de dezembro.', en: 'From the year view, reach 25 December.' },
        { pt: 'Quantos cliques precisou para lá chegar?', en: 'How many clicks did it take to get there?' },
      ],
      notes: {
        pt: 'Resposta: tipicamente 3 (ano → mês → dia, ou via semana). Peça que comparem caminhos.',
        en: 'Answer: typically 3 (year → month → day, or via week). Ask them to compare paths.',
      },
      image: {
        svg: drilldown,
        alt: { pt: 'Três quadros do ano ao dia, com setas a aprofundar.', en: 'Three frames from year to day, with drill-down arrows.' },
        caption: { pt: 'Aprofunde do ano até ao dia escolhido.', en: 'Drill down from the year to the chosen day.' },
      },
      seconds: 240,
    },
    {
      id: 'challenge-2',
      title: { pt: 'Desafio 2 — Trocar de vista', en: 'Challenge 2 — Switch views' },
      body: [
        { pt: 'Veja a data na vista de semana e depois na de dia.', en: 'See the date in the week view and then in the day view.' },
        { pt: 'Em que dia da semana cai?', en: 'Which weekday does it fall on?' },
      ],
      notes: {
        pt: 'Resposta: depende do ano; confirme com a célula destacada na vista de semana.',
        en: 'Answer: depends on the year; confirm with the highlighted cell in the week view.',
      },
      seconds: 180,
    },
    {
      id: 'challenge-3',
      title: { pt: 'Desafio 3 — Mudar de calendário', en: 'Challenge 3 — Change calendar' },
      body: [
        { pt: 'Troque para outro sistema de calendário.', en: 'Switch to another calendar system.' },
        { pt: 'Como é representada a mesma data nesse sistema?', en: 'How is the same date represented in that system?' },
      ],
      notes: {
        pt: 'A data muda de representação mas refere o mesmo instante; confirme entre si.',
        en: 'The date changes representation but refers to the same instant; have them confirm together.',
      },
      seconds: 180,
    },
    {
      id: 'debrief',
      title: { pt: 'Discussão', en: 'Debrief' },
      body: {
        pt: 'Comparem caminhos e resultados. Que vista foi mais útil para cada passo?',
        en: 'Compare paths and results. Which view was most useful for each step?',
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
    pt: 'Em equipas, cada grupo compara a mesma data em calendários diferentes.',
    en: 'In teams, each group compares the same date across different calendars.',
  },
  handout: {
    pt: [
      'Formem grupos de 3-4 pessoas.',
      'Papéis: Piloto (mexe na ferramenta), Navegador (lê a tarefa), Relator (apresenta).',
      'Todos partem da mesma data (a definir pelo formador).',
      'Cada grupo recebe um sistema de calendário diferente para analisar.',
      'Cada Relator apresenta como essa data aparece no seu calendário.',
    ],
    en: [
      'Form groups of 3-4 people.',
      'Roles: Pilot (drives the tool), Navigator (reads the task), Reporter (presents).',
      'Everyone starts from the same date (set by the trainer).',
      'Each group gets a different calendar system to analyse.',
      'Each Reporter presents how that date appears in their calendar.',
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
        pt: 'Atribua um sistema de calendário diferente a cada grupo e fixe uma data comum.',
        en: 'Assign a different calendar system to each group and fix a common date.',
      },
      method: { pt: 'Defina papéis claros e a data comum antes de abrir a ferramenta.', en: 'Set clear roles and the common date before opening the tool.' },
      image: {
        svg: agendaTeam,
        alt: { pt: 'Três pessoas, cada uma com um calendário diferente.', en: 'Three people, each with a different calendar.' },
        caption: { pt: 'Cada equipa analisa um calendário diferente.', en: 'Each team analyses a different calendar.' },
      },
      seconds: 120,
    },
    {
      id: 'task',
      title: { pt: 'A tarefa', en: 'The task' },
      body: [
        { pt: 'Naveguem até à data comum por aprofundamento.', en: 'Navigate to the common date by drilling down.' },
        { pt: 'Troquem para o vosso sistema de calendário.', en: 'Switch to your calendar system.' },
        { pt: 'Registem como a data é representada nesse calendário.', en: 'Record how the date is represented in that calendar.' },
      ],
      notes: {
        pt: 'Circule pelos grupos e desbloqueie quem ficar preso na troca de calendário.',
        en: 'Circulate among groups and unblock anyone stuck switching calendars.',
      },
      seconds: 360,
    },
    {
      id: 'present',
      title: { pt: 'Apresentar', en: 'Present' },
      body: {
        pt: 'Cada Relator mostra a mesma data no seu calendário em 1 minuto.',
        en: 'Each Reporter shows the same date in their calendar in 1 minute.',
      },
      notes: {
        pt: 'Compare no fim: que calendários ficam mais próximos e quais mais afastados?',
        en: 'Compare at the end: which calendars stay closest and which diverge most?',
      },
      seconds: 240,
    },
    {
      id: 'wrap',
      title: { pt: 'Síntese', en: 'Wrap-up' },
      body: {
        pt: 'O mesmo instante no tempo tem muitas representações — a Agenda mostra-as lado a lado.',
        en: 'The same instant in time has many representations — the Agenda shows them side by side.',
      },
      notes: {
        pt: 'Ligue a atividade ao valor de trabalhar com vários sistemas de calendário.',
        en: 'Tie the activity to the value of working across multiple calendar systems.',
      },
      seconds: 60,
    },
  ],
};

/** @type {object[]} The four method-variant decks for this topic. */
export const AGENDA_DECKS = buildTopicDecks(BASE, {
  demonstrativo,
  expositivo,
  desafio,
  grupo,
});
