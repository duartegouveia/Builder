/**
 * @file relation-validation.js — Topic: field validation in the Relation Builder.
 *
 * Lens placement: interface = Relation Builder, level = intermediate,
 * features = validation + table. Published as FOUR method-variant decks
 * (demonstrativo / expositivo / desafio / grupo), all sharing one curated
 * "registrations" live example. The teaching focus is the three-severity model
 * (correction / warning / error) and the declarative rule descriptors that live
 * on each attribute as plain data — no code, no eval. See
 * {@link module:material/decks/_method} for the method factory and
 * {@link module:material/content-registry} for the deck schema.
 *
 * @module material/decks/relation-validation
 */

import { buildTopicDecks } from './_method.js';
import { validationChecks, validationChallenge, validationTeam } from './_illustrations.js';

/** Shared topic definition (same for all four methods). */
const BASE = {
  id: 'relation-validation',
  interface: 'relation',
  level: 'intermedio',
  features: ['validation', 'table'],
  title: { pt: 'Validações de Campo', en: 'Field Validation' },
  subtitle: {
    pt: 'Garantir dados corretos com regras de validação.',
    en: 'Keeping data correct with validation rules.',
  },
  example: {
    tool: 'relation',
    label: { pt: 'Abrir relação de inscrições', en: 'Open registrations relation' },
    relation: {
      pot: 'relation',
      name: 'material_inscricoes',
      title: { pt: 'Inscrições (exemplo)', en: 'Registrations (sample)' },
      columns: {
        id: 'id',
        nome: { attribute_kind: ['text'], name: { pt: 'Nome', en: 'Name' }, mandatory: true },
        email: { attribute_kind: ['text'], name: { pt: 'Email', en: 'Email' } },
        idade: { attribute_kind: ['int'], name: { pt: 'Idade', en: 'Age' } },
        data_inicio: { attribute_kind: ['date'], name: { pt: 'Data início', en: 'Start date' } },
        data_fim: { attribute_kind: ['date'], name: { pt: 'Data fim', en: 'End date' } },
      },
      items: [
        [1, 'Ana Silva', 'ana.silva@exemplo.pt', 28, '2026-01-10', '2026-01-12'],
        [2, 'Bruno Costa', 'bruno.costa@exemplo.pt', 41, '2026-02-03', '2026-02-05'],
        [3, 'Carla Mendes', 'carla.mendes@exemplo.pt', 19, '2026-03-15', '2026-03-15'],
        [4, 'Diogo Ferreira', 'diogo.ferreira@exemplo.pt', 35, '2026-04-20', '2026-04-23'],
        [5, 'Eva Rodrigues', 'eva.rodrigues@exemplo.pt', 52, '2026-05-08', '2026-05-10'],
        [6, 'Filipe Santos', 'filipe.santos@exemplo.pt', 24, '2026-06-01', '2026-06-04'],
      ],
    },
  },
};

/* ----------------------------------------------------------- Method content */

const demonstrativo = {
  estimatedMinutes: 15,
  subtitle: {
    pt: 'Demonstração ao vivo: cada severidade de validação em ação.',
    en: 'Live demo: each validation severity in action.',
  },
  handout: {
    pt: [
      'As validações garantem que os dados gravados são coerentes e fiáveis.',
      'Há três severidades: correção (corrige sozinha), aviso (suspeito mas permitido) e erro (bloqueia a gravação).',
      'As regras são dados declarativos em att.validations — não há código nem eval.',
      'Tipos de regra: required, length, range, regex, compare_field, in_list, trim, uppercase, …',
      'mandatory = obrigatório (erro); recommended = aconselhado (aviso se vazio).',
      'Acompanhe na relação de inscrições enquanto o formador demonstra cada caso.',
    ],
    en: [
      'Validation keeps saved data coherent and trustworthy.',
      'There are three severities: correction (auto-fixes), warning (suspicious but allowed) and error (blocks saving).',
      'Rules are declarative data on att.validations — no code, no eval.',
      'Rule types: required, length, range, regex, compare_field, in_list, trim, uppercase, …',
      'mandatory = required (error); recommended = advised (warning if empty).',
      'Follow along in the registrations relation while the trainer demonstrates each case.',
    ],
  },
  slides: [
    {
      id: 'why',
      title: { pt: 'Porquê validar campos?', en: 'Why validate fields?' },
      body: {
        pt: 'Sem validação, qualquer valor entra na tabela: emails malformados, idades impossíveis ou datas trocadas. As regras de validação travam o lixo antes de ser gravado.',
        en: 'Without validation, any value enters the table: malformed emails, impossible ages or swapped dates. Validation rules stop the rubbish before it is saved.',
      },
      notes: {
        pt: 'Situe o problema com um exemplo do dia a dia do público antes de abrir a ferramenta.',
        en: 'Frame the problem with an example from the audience’s daily work before opening the tool.',
      },
      method: { pt: 'Abra a relação de inscrições e mostre a tabela real com dados válidos.', en: 'Open the registrations relation and show the real table with valid data.' },
      seconds: 75,
    },
    {
      id: 'severities',
      title: { pt: 'As três severidades', en: 'The three severities' },
      body: [
        { pt: 'Correção: o valor é ajustado sozinho (ex.: remover espaços, pôr em maiúsculas).', en: 'Correction: the value is auto-adjusted (e.g. trim spaces, uppercase).' },
        { pt: 'Aviso: valor suspeito mas permitido (ex.: campo recomendado deixado vazio).', en: 'Warning: suspicious but allowed value (e.g. a recommended field left empty).' },
        { pt: 'Erro: valor inválido que bloqueia a gravação.', en: 'Error: invalid value that blocks saving.' },
      ],
      notes: {
        pt: 'Sublinhe: só o erro impede gravar; correções e avisos aparecem como toasts.',
        en: 'Stress: only the error prevents saving; corrections and warnings appear as toasts.',
      },
      method: { pt: 'Edite o nome com espaços à volta e mostre a correção automática (trim) ao gravar.', en: 'Edit a name with surrounding spaces and show the automatic correction (trim) on save.' },
      image: {
        svg: validationChecks,
        alt: { pt: 'Três campos marcados com selos de sucesso, aviso e erro.', en: 'Three fields tagged with success, warning and error badges.' },
        caption: { pt: 'As três severidades: correção, aviso e erro.', en: 'The three severities: correction, warning and error.' },
      },
      seconds: 120,
    },
    {
      id: 'rules-as-data',
      title: { pt: 'Regras como dados', en: 'Rules as data' },
      body: [
        { pt: 'Cada atributo tem uma lista att.validations com descritores.', en: 'Each attribute has an att.validations list of descriptors.' },
        { pt: 'Exemplos: { type: "required" }, { type: "range", min: 16, max: 65 }.', en: 'Examples: { type: "required" }, { type: "range", min: 16, max: 65 }.' },
        { pt: 'Email: { type: "trim" }, { type: "lowercase" }, { type: "regex", pattern: "…" }.', en: 'Email: { type: "trim" }, { type: "lowercase" }, { type: "regex", pattern: "…" }.' },
      ],
      notes: {
        pt: 'Reforce que são apenas dados declarativos — sem código arbitrário nem eval.',
        en: 'Reinforce that these are plain declarative data — no arbitrary code, no eval.',
      },
      method: { pt: 'Mostre as validations de "idade" e tente gravar uma idade de 200 para ver o erro.', en: 'Show the "age" validations and try saving an age of 200 to trigger the error.' },
      seconds: 120,
    },
    {
      id: 'cross-field',
      title: { pt: 'Regras entre campos', en: 'Cross-field rules' },
      body: [
        { pt: 'compare_field compara um campo com outro (ex.: data_fim >= data_inicio).', en: 'compare_field compares one field with another (e.g. end date >= start date).' },
        { pt: 'required_if torna um campo obrigatório consoante outro campo.', en: 'required_if makes a field required depending on another field.' },
        { pt: 'mandatory dá erro se vazio; recommended dá apenas aviso.', en: 'mandatory errors when empty; recommended only warns.' },
      ],
      notes: {
        pt: 'Mostre a regra data_fim >= data_inicio e o erro quando invertidas.',
        en: 'Show the end date >= start date rule and the error when they are swapped.',
      },
      method: { pt: 'Edite uma inscrição pondo a data de fim antes da de início e mostre a gravação bloqueada.', en: 'Edit a registration putting the end date before the start date and show the blocked save.' },
      seconds: 120,
    },
    {
      id: 'recap',
      title: { pt: 'Resumo', en: 'Recap' },
      body: [
        { pt: 'Três severidades: correção, aviso e erro.', en: 'Three severities: correction, warning and error.' },
        { pt: 'Só o erro bloqueia; o resto informa por toast.', en: 'Only the error blocks; the rest informs via toast.' },
        { pt: 'Regras configuram-se como dados em att.validations.', en: 'Rules are configured as data on att.validations.' },
      ],
      notes: {
        pt: 'Convide o público a inspecionar as validations do exemplo a seguir.',
        en: 'Invite the audience to inspect the example’s validations next.',
      },
      seconds: 30,
    },
  ],
};

const expositivo = {
  estimatedMinutes: 10,
  subtitle: {
    pt: 'Visão geral rápida do modelo de validação, em exposição.',
    en: 'A quick lecture-style overview of the validation model.',
  },
  handout: {
    pt: [
      'Validação = manter os dados corretos antes de gravar.',
      'Severidades: correção (auto), aviso (permitido), erro (bloqueia).',
      'Regras declarativas em att.validations: required, length, range, regex, compare_field, …',
      'mandatory dá erro; recommended dá aviso.',
    ],
    en: [
      'Validation = keep data correct before saving.',
      'Severities: correction (auto), warning (allowed), error (blocks).',
      'Declarative rules on att.validations: required, length, range, regex, compare_field, …',
      'mandatory errors; recommended warns.',
    ],
  },
  slides: [
    {
      id: 'overview',
      title: { pt: 'O essencial num minuto', en: 'The essentials in one minute' },
      body: [
        { pt: 'As validações protegem a qualidade dos dados.', en: 'Validation protects data quality.' },
        { pt: 'Correções ajustam, avisos alertam, erros bloqueiam.', en: 'Corrections adjust, warnings alert, errors block.' },
        { pt: 'Tudo se configura como dados, sem programar.', en: 'Everything is configured as data, with no programming.' },
      ],
      notes: {
        pt: 'Fale de forma corrida; deixe os detalhes para o handout.',
        en: 'Speak in a flowing way; leave details for the handout.',
      },
      method: { pt: 'Exponha sem interagir com a ferramenta; ritmo rápido.', en: 'Present without interacting with the tool; keep the pace quick.' },
      image: {
        svg: validationChecks,
        alt: { pt: 'Três campos marcados com selos de sucesso, aviso e erro.', en: 'Three fields tagged with success, warning and error badges.' },
        caption: { pt: 'Correções ajustam, avisos alertam, erros bloqueiam.', en: 'Corrections adjust, warnings alert, errors block.' },
      },
      seconds: 60,
    },
    {
      id: 'rules',
      title: { pt: 'Tipos de regra', en: 'Rule types' },
      body: [
        { pt: 'required, length, range, regex para um único campo.', en: 'required, length, range, regex for a single field.' },
        { pt: 'compare_field e required_if relacionam campos entre si.', en: 'compare_field and required_if relate fields to each other.' },
        { pt: 'trim, uppercase, lowercase corrigem o valor automaticamente.', en: 'trim, uppercase, lowercase auto-correct the value.' },
      ],
      notes: {
        pt: 'Mencione que cada regra pode sobrepor a severidade base.',
        en: 'Mention each rule can override its base severity.',
      },
      seconds: 60,
    },
    {
      id: 'recap',
      title: { pt: 'Para reter', en: 'Takeaways' },
      body: [
        { pt: 'Só o erro impede gravar; corrige e avisa o resto.', en: 'Only the error prevents saving; the rest corrects and warns.' },
        { pt: 'As regras são dados declarativos, fáceis de manter.', en: 'Rules are declarative data, easy to maintain.' },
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
    pt: 'Os formandos provocam e interpretam cada severidade na relação de inscrições.',
    en: 'Learners trigger and interpret each severity in the registrations relation.',
  },
  handout: {
    pt: [
      'Abra a relação de inscrições do exemplo.',
      'Desafio 1: edite um nome com espaços à volta e veja a correção (trim).',
      'Desafio 2: deixe o email vazio e observe o tipo de mensagem.',
      'Desafio 3: ponha a data de fim antes da data de início e tente gravar.',
      'Confirme: que severidades bloquearam a gravação e quais apenas avisaram?',
    ],
    en: [
      'Open the sample registrations relation.',
      'Challenge 1: edit a name with surrounding spaces and see the correction (trim).',
      'Challenge 2: leave the email empty and observe the type of message.',
      'Challenge 3: put the end date before the start date and try to save.',
      'Check: which severities blocked the save and which only warned?',
    ],
  },
  slides: [
    {
      id: 'setup',
      title: { pt: 'Preparação', en: 'Setup' },
      body: {
        pt: 'Abra a relação de inscrições. Vai provocar de propósito cada severidade e identificar como reagir a ela.',
        en: 'Open the registrations relation. You will deliberately trigger each severity and identify how to react to it.',
      },
      notes: {
        pt: 'Garanta que todos abriram o exemplo antes de avançar.',
        en: 'Make sure everyone has opened the example before moving on.',
      },
      method: { pt: 'Distribua o desafio e circule a apoiar individualmente.', en: 'Hand out the challenge and circulate to support individually.' },
      image: {
        svg: validationChallenge,
        alt: { pt: 'Um campo validado com selo de êxito, ao lado de uma bandeira de objetivo.', en: 'A validated field with a success badge, beside a goal flag.' },
        caption: { pt: 'Provoque cada severidade de propósito.', en: 'Deliberately trigger each severity.' },
      },
      seconds: 120,
    },
    {
      id: 'challenge-1',
      title: { pt: 'Desafio 1 — Correção', en: 'Challenge 1 — Correction' },
      body: [
        { pt: 'Edite um nome com espaços antes e depois do texto e grave.', en: 'Edit a name with spaces before and after the text and save.' },
        { pt: 'O que aconteceu ao valor? A gravação foi bloqueada?', en: 'What happened to the value? Was the save blocked?' },
      ],
      notes: {
        pt: 'Resposta: o trim remove os espaços automaticamente; toast de correção; grava na mesma.',
        en: 'Answer: trim removes the spaces automatically; correction toast; it still saves.',
      },
      seconds: 180,
    },
    {
      id: 'challenge-2',
      title: { pt: 'Desafio 2 — Aviso', en: 'Challenge 2 — Warning' },
      body: [
        { pt: 'Deixe o email (campo recomendado) vazio e grave.', en: 'Leave the email (a recommended field) empty and save.' },
        { pt: 'Que mensagem surgiu? Foi possível gravar?', en: 'What message appeared? Were you able to save?' },
      ],
      notes: {
        pt: 'Resposta: recommended gera apenas um aviso (toast); a gravação é permitida.',
        en: 'Answer: recommended produces only a warning (toast); saving is allowed.',
      },
      seconds: 180,
    },
    {
      id: 'challenge-3',
      title: { pt: 'Desafio 3 — Erro', en: 'Challenge 3 — Error' },
      body: [
        { pt: 'Ponha a data de fim antes da data de início e tente gravar.', en: 'Put the end date before the start date and try to save.' },
        { pt: 'Tente também apagar o nome (campo obrigatório).', en: 'Also try clearing the name (a mandatory field).' },
      ],
      notes: {
        pt: 'Resposta: compare_field e required dão erro; a gravação fica bloqueada até corrigir.',
        en: 'Answer: compare_field and required raise errors; saving stays blocked until fixed.',
      },
      seconds: 180,
    },
    {
      id: 'debrief',
      title: { pt: 'Discussão', en: 'Debrief' },
      body: {
        pt: 'Comparem o comportamento de cada severidade. Qual bloqueou? Qual corrigiu? Qual apenas avisou?',
        en: 'Compare the behaviour of each severity. Which blocked? Which corrected? Which only warned?',
      },
      notes: {
        pt: 'Conclua mapeando cada caso à severidade: erro vs aviso vs correção.',
        en: 'Conclude by mapping each case to its severity: error vs warning vs correction.',
      },
      seconds: 120,
    },
  ],
};

const grupo = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Em equipas, cada grupo desenha as regras de validação de um campo.',
    en: 'In teams, each group designs the validation rules for one field.',
  },
  handout: {
    pt: [
      'Formem grupos de 3-4 pessoas.',
      'Papéis: Piloto (mexe na ferramenta), Navegador (lê a tarefa), Relator (apresenta).',
      'Cada grupo fica responsável por um campo (nome, email, idade, datas).',
      'Proponham as regras desse campo em att.validations e a severidade de cada uma.',
      'Cada Relator apresenta as regras escolhidas e justifica as severidades.',
    ],
    en: [
      'Form groups of 3-4 people.',
      'Roles: Pilot (drives the tool), Navigator (reads the task), Reporter (presents).',
      'Each group owns one field (name, email, age, dates).',
      'Propose that field’s rules in att.validations and the severity of each one.',
      'Each Reporter presents the chosen rules and justifies the severities.',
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
        pt: 'Atribua um campo diferente a cada grupo (nome, email, idade, datas).',
        en: 'Assign a different field to each group (name, email, age, dates).',
      },
      method: { pt: 'Defina papéis claros antes de abrir a ferramenta.', en: 'Set clear roles before opening the tool.' },
      image: {
        svg: validationTeam,
        alt: { pt: 'Três linhas de campo, cada uma com um avatar e um selo de regra.', en: 'Three field rows, each with an avatar and a rule badge.' },
        caption: { pt: 'Cada grupo desenha as regras de um campo.', en: 'Each group designs the rules for one field.' },
      },
      seconds: 120,
    },
    {
      id: 'task',
      title: { pt: 'A tarefa', en: 'The task' },
      body: [
        { pt: 'Listem que valores são válidos e inválidos para o vosso campo.', en: 'List which values are valid and invalid for your field.' },
        { pt: 'Escolham regras (required, length, range, regex, compare_field, …).', en: 'Choose rules (required, length, range, regex, compare_field, …).' },
        { pt: 'Decidam a severidade de cada regra: correção, aviso ou erro.', en: 'Decide each rule’s severity: correction, warning or error.' },
      ],
      notes: {
        pt: 'Circule pelos grupos e desafie escolhas de severidade pouco claras.',
        en: 'Circulate among groups and challenge unclear severity choices.',
      },
      seconds: 360,
    },
    {
      id: 'present',
      title: { pt: 'Apresentar', en: 'Present' },
      body: {
        pt: 'Cada Relator apresenta as regras do seu campo e porque escolheu cada severidade.',
        en: 'Each Reporter presents their field’s rules and why each severity was chosen.',
      },
      notes: {
        pt: 'Compare critérios: quando faz sentido avisar em vez de bloquear?',
        en: 'Compare criteria: when does it make sense to warn instead of block?',
      },
      seconds: 240,
    },
    {
      id: 'wrap',
      title: { pt: 'Síntese', en: 'Wrap-up' },
      body: {
        pt: 'Juntos, construímos um conjunto coerente de validações para toda a relação de inscrições.',
        en: 'Together, we built a coherent set of validations for the whole registrations relation.',
      },
      notes: {
        pt: 'Ligue a atividade ao valor de dados fiáveis e fáceis de manter.',
        en: 'Tie the activity to the value of reliable, maintainable data.',
      },
      seconds: 60,
    },
  ],
};

/** @type {object[]} The four method-variant decks for this topic. */
export const VALIDATION_DECKS = buildTopicDecks(BASE, {
  demonstrativo,
  expositivo,
  desafio,
  grupo,
});
