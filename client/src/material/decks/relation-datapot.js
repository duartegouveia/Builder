/**
 * @file relation-datapot.js — Topic: the DataPot epistemic layer.
 *
 * Lens placement: interface = Relation Builder, level = advanced,
 * features = datapot. Published as FOUR method-variant decks
 * (demonstrativo / expositivo / desafio / grupo), all sharing one launcher that
 * opens the Relation Builder. This is an advanced topic: each pair (record,
 * attribute with a `datapot_*` flag) becomes a datapot, and a per-relation
 * op-log (set / belief / justified / accept / reject / confirm / refute) is the
 * source of truth — `items` is just a projection of that log. See
 * {@link module:material/decks/_method} for the method factory and
 * `docs/datapot-epistemic-layer-master-plan.md` for the underlying model.
 *
 * @module material/decks/relation-datapot
 */

import { buildTopicDecks } from './_method.js';
import { datapotTimeline, datapotChallenge, datapotTeam } from './_illustrations.js';

/** Shared topic definition (same for all four methods). */
const BASE = {
  id: 'relation-datapot',
  interface: 'relation',
  level: 'avancado',
  features: ['datapot'],
  title: { pt: 'Camada Epistémica DataPot', en: 'DataPot Epistemic Layer' },
  subtitle: {
    pt: 'Quem disse o quê, quando e com que grau de certeza.',
    en: 'Who said what, when, and with what degree of certainty.',
  },
  example: {
    tool: 'relation',
    label: { pt: 'Abrir o Relation Builder', en: 'Open the Relation Builder' },
    href: '/relation.html',
  },
};

/* ----------------------------------------------------------- Method content */

const demonstrativo = {
  estimatedMinutes: 18,
  subtitle: {
    pt: 'Demonstração ao vivo: de uma célula a um datapot com história e crença.',
    en: 'Live demo: from a single cell to a datapot with history and belief.',
  },
  handout: {
    pt: [
      'Cada par (registo, atributo com flag datapot_*) é, conceptualmente, um datapot.',
      'O datapot regista operações: set, belief, justified, accept, reject, confirm, refute.',
      'Dimensão temporal: btime (since/until do facto) vs atime (quando foi registado).',
      'Objetivo (sem actores) vs subjetivo (actores saying/believing/knowing).',
      'Atos sociais accept/reject contam para o approval_threshold; confirm/refute são autónomos.',
      'O op-log por relation é a fonte de verdade; items é apenas uma projeção. Sincronizar envia o log ao servidor.',
    ],
    en: [
      'Each pair (record, attribute with a datapot_* flag) is, conceptually, a datapot.',
      'A datapot records operations: set, belief, justified, accept, reject, confirm, refute.',
      'Temporal dimension: btime (the fact’s since/until) vs atime (when it was recorded).',
      'Objective (no actors) vs subjective (actors saying/believing/knowing).',
      'Social acts accept/reject count toward the approval_threshold; confirm/refute are autonomous.',
      'The per-relation op-log is the source of truth; items is only a projection. Sync sends the log to the server.',
    ],
  },
  slides: [
    {
      id: 'beyond-cells',
      title: { pt: 'Para além de células', en: 'Beyond cells' },
      body: {
        pt: 'Uma base de dados convencional assume que tudo é objetivo e verdadeiro. O DataPot transforma cada (registo, atributo) numa entidade epistémica que sabe quem afirmou o quê, quando e com que confiança.',
        en: 'A conventional database assumes everything is objective and true. DataPot turns each (record, attribute) into an epistemic entity that knows who claimed what, when, and with what confidence.',
      },
      notes: {
        pt: 'Situe o público: já dominam a tabela tipada; agora vamos enriquecer cada valor com história e autoria.',
        en: 'Frame the audience: they already know the typed table; now we enrich each value with history and authorship.',
      },
      method: { pt: 'Abra uma relation com um atributo com flag datapot_* e expanda o caret de detalhes de uma célula.', en: 'Open a relation with a datapot_* attribute and expand a cell’s details caret.' },
      seconds: 90,
    },
    {
      id: 'operations',
      title: { pt: 'As operações do datapot', en: 'The datapot operations' },
      body: [
        { pt: 'set — única operação que cria valor.', en: 'set — the only operation that creates a value.' },
        { pt: 'belief — atribui (truth, falsehood) a um set.', en: 'belief — attaches (truth, falsehood) to a set.' },
        { pt: 'justified — texto livre em árvore sobre set/belief/justified.', en: 'justified — free text in a tree over set/belief/justified.' },
        { pt: 'accept/reject, confirm/refute — atos sobre operações de outros.', en: 'accept/reject, confirm/refute — acts upon others’ operations.' },
      ],
      notes: {
        pt: 'Sublinhe que só set cria valor; tudo o resto comenta, qualifica ou avalia operações existentes.',
        en: 'Stress that only set creates value; everything else comments on, qualifies, or evaluates existing operations.',
      },
      method: { pt: 'Faça um set ao vivo e mostre o op-log a crescer no histórico do atributo.', en: 'Perform a set live and show the op-log growing in the attribute’s history.' },
      image: {
        svg: datapotTimeline,
        alt: { pt: 'Folhas empilhadas de um op-log, com um relógio e um medidor de crença.', en: 'Stacked op-log sheets with a clock and a belief gauge.' },
        caption: { pt: 'O op-log regista cada operação ao longo do tempo.', en: 'The op-log records each operation over time.' },
      },
      seconds: 120,
    },
    {
      id: 'temporal',
      title: { pt: 'Tempo: btime vs atime', en: 'Time: btime vs atime' },
      body: [
        { pt: 'atime: o relógio do sistema — quando a operação foi registada.', en: 'atime: the system clock — when the operation was recorded.' },
        { pt: 'btime { since, until }: o intervalo em que o facto é válido.', en: 'btime { since, until }: the interval during which the fact holds.' },
        { pt: 'since ≡ “>=”, until ≡ “<”; um momento grava since = until.', en: 'since ≡ “>=”, until ≡ “<”; a moment stores since = until.' },
      ],
      notes: {
        pt: 'btime existe só com datapot_temporal e é sempre ao nível do registo, nunca por atributo.',
        en: 'btime exists only with datapot_temporal and is always at record level, never per attribute.',
      },
      method: { pt: 'Registe dois sets do mesmo atributo com btimes diferentes e mostre a timeline a quebrar-se.', en: 'Record two sets of the same attribute with different btimes and show the timeline breaking into segments.' },
      seconds: 150,
    },
    {
      id: 'subjective',
      title: { pt: 'Objetivo vs subjetivo', en: 'Objective vs subjective' },
      body: [
        { pt: 'Sem actores_saying ⇒ facto objetivo.', en: 'No actors_saying ⇒ an objective fact.' },
        { pt: 'Com actores: saying (afirma), believing (crê), knowing (sabe).', en: 'With actors: saying (asserts), believing (believes), knowing (knows).' },
        { pt: 'accept/reject decidem a validade; confirm/refute apenas opinam.', en: 'accept/reject decide validity; confirm/refute merely opine.' },
      ],
      notes: {
        pt: 'Vários actors_saying ⇒ a operação fica pendente até atingir o approval_threshold (default 100%).',
        en: 'Multiple actors_saying ⇒ the operation stays pending until it reaches the approval_threshold (default 100%).',
      },
      method: { pt: 'Crie um set com dois actors_saying e mostre-o pendente na vista de pendências sociais.', en: 'Create a set with two actors_saying and show it pending in the social-pending view.' },
      seconds: 150,
    },
    {
      id: 'sync-recap',
      title: { pt: 'Op-log e Sincronizar', en: 'Op-log and Sync' },
      body: [
        { pt: 'O op-log por relation é a fonte de verdade; items é uma projeção.', en: 'The per-relation op-log is the source of truth; items is a projection.' },
        { pt: 'Tudo funciona em memória, com ids negativos, sem servidor.', en: 'Everything works in memory, with negative ids, without a server.' },
        { pt: 'Sincronizar envia o lote de operações e troca ids negativos por definitivos.', en: 'Sync sends the batch of operations and swaps negative ids for permanent ones.' },
      ],
      notes: {
        pt: 'Reforce: belief, justified, accept, reject, confirm e refute também viajam no mesmo lote.',
        en: 'Reinforce: belief, justified, accept, reject, confirm and refute also travel in the same batch.',
      },
      method: { pt: 'Carregue em Sincronizar e mostre os ids a passarem de negativos a definitivos.', en: 'Click Sync and show ids changing from negative to permanent.' },
      seconds: 90,
    },
  ],
};

const expositivo = {
  estimatedMinutes: 10,
  subtitle: {
    pt: 'Exposição rápida do modelo epistémico, sem demonstração ao vivo.',
    en: 'A quick lecture on the epistemic model, no live demo.',
  },
  handout: {
    pt: [
      'Datapot = (registo, atributo com flag datapot_*) com um op-log próprio.',
      'Operações: set (cria valor), belief, justified, accept/reject, confirm/refute.',
      'Tempo: atime (registo) vs btime (validade do facto).',
      'Objetivo (sem actores) vs subjetivo (saying/believing/knowing) com approval_threshold.',
      'Op-log é a fonte de verdade; items é projeção; Sincronizar persiste o lote.',
    ],
    en: [
      'Datapot = (record, attribute with a datapot_* flag) with its own op-log.',
      'Operations: set (creates value), belief, justified, accept/reject, confirm/refute.',
      'Time: atime (recording) vs btime (validity of the fact).',
      'Objective (no actors) vs subjective (saying/believing/knowing) with approval_threshold.',
      'The op-log is the source of truth; items is a projection; Sync persists the batch.',
    ],
  },
  slides: [
    {
      id: 'model',
      title: { pt: 'O modelo num minuto', en: 'The model in one minute' },
      body: [
        { pt: 'Cada (registo, atributo) pode ser um datapot com história.', en: 'Each (record, attribute) can be a datapot with history.' },
        { pt: 'Só set cria valor; as restantes operações qualificam-no.', en: 'Only set creates value; the other operations qualify it.' },
        { pt: 'O op-log é a verdade; a tabela visível é uma projeção.', en: 'The op-log is the truth; the visible table is a projection.' },
      ],
      notes: {
        pt: 'Fale de forma corrida; não abra a ferramenta nesta variante.',
        en: 'Speak in a flowing way; do not open the tool in this variant.',
      },
      method: { pt: 'Exposição contínua, sem interação com a ferramenta.', en: 'Continuous exposition, no interaction with the tool.' },
      seconds: 75,
    },
    {
      id: 'dimensions',
      title: { pt: 'Dimensões epistémicas', en: 'Epistemic dimensions' },
      body: [
        { pt: 'Temporal: btime do facto vs atime do registo.', en: 'Temporal: the fact’s btime vs the recording atime.' },
        { pt: 'Subjetiva: actores saying/believing/knowing e fuzzy belief (truth/falsehood).', en: 'Subjective: actors saying/believing/knowing and fuzzy belief (truth/falsehood).' },
        { pt: 'Social: accept/reject contam para o threshold; confirm/refute são autónomos.', en: 'Social: accept/reject count toward the threshold; confirm/refute are autonomous.' },
      ],
      notes: {
        pt: 'Mencione a justificação em árvore (justified) e a timeline por atributo.',
        en: 'Mention the justification tree (justified) and the per-attribute timeline.',
      },
      image: {
        svg: datapotTimeline,
        alt: { pt: 'Folhas empilhadas de um op-log, com um relógio e um medidor de crença.', en: 'Stacked op-log sheets with a clock and a belief gauge.' },
        caption: { pt: 'Tempo, subjetividade e atos sociais sobre o op-log.', en: 'Time, subjectivity and social acts over the op-log.' },
      },
      seconds: 75,
    },
    {
      id: 'recap',
      title: { pt: 'Para reter', en: 'Takeaways' },
      body: [
        { pt: 'Crença, contradição e ignorância tornam-se dados de primeira classe.', en: 'Belief, contradiction and ignorance become first-class data.' },
        { pt: 'Sincronizar envia o op-log e resolve os ids negativos.', en: 'Sync sends the op-log and resolves negative ids.' },
      ],
      notes: {
        pt: 'Aponte o Relation Builder como ambiente para explorar depois.',
        en: 'Point to the Relation Builder as the environment to explore later.',
      },
      seconds: 30,
    },
  ],
};

const desafio = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Os formandos modelam um caso epistémico real, passo a passo.',
    en: 'Learners model a real epistemic case, step by step.',
  },
  handout: {
    pt: [
      'Abra o Relation Builder e um atributo com flags datapot_temporal e datapot_subjective.',
      'Desafio 1: registe dois sets do mesmo atributo com btimes diferentes e leia a timeline.',
      'Desafio 2: registe um set subjetivo com dois actors_saying e approval_threshold 100%.',
      'Desafio 3: como segundo actor_saying, faça accept e observe a operação tornar-se válida.',
      'Desafio 4: como actor_believing, faça confirm e depois refute; verifique que a validade não muda.',
      'Confirme: que operações ficam pendentes para o próximo Sincronizar?',
    ],
    en: [
      'Open the Relation Builder and an attribute with datapot_temporal and datapot_subjective flags.',
      'Challenge 1: record two sets of the same attribute with different btimes and read the timeline.',
      'Challenge 2: record a subjective set with two actors_saying and an approval_threshold of 100%.',
      'Challenge 3: as the second actor_saying, accept it and watch the operation become valid.',
      'Challenge 4: as an actor_believing, confirm then refute; verify validity does not change.',
      'Check: which operations remain pending for the next Sync?',
    ],
  },
  slides: [
    {
      id: 'setup',
      title: { pt: 'Preparação', en: 'Setup' },
      body: {
        pt: 'Abra o Relation Builder com um atributo temporal e subjetivo. Vai construir um pequeno caso epistémico e comparar resultados no fim.',
        en: 'Open the Relation Builder with a temporal and subjective attribute. You will build a small epistemic case and compare results at the end.',
      },
      notes: {
        pt: 'Garanta que todos identificam o caret de detalhes e o op-log antes de avançar.',
        en: 'Make sure everyone can find the details caret and the op-log before moving on.',
      },
      method: { pt: 'Distribua o desafio e circule a apoiar individualmente.', en: 'Hand out the challenge and circulate to support individually.' },
      image: {
        svg: datapotChallenge,
        alt: { pt: 'Um medidor de crença (verdade ✓ … falsidade ✗) com marcador e bandeira.', en: 'A belief gauge (truth ✓ … falsehood ✗) with a marker and a flag.' },
        caption: { pt: 'Quatro desafios para modelar um caso epistémico.', en: 'Four challenges to model an epistemic case.' },
      },
      seconds: 120,
    },
    {
      id: 'challenge-temporal',
      title: { pt: 'Desafio 1 — Tempo', en: 'Challenge 1 — Time' },
      body: [
        { pt: 'Registe dois sets do mesmo atributo com btimes que se sobrepõem.', en: 'Record two sets of the same attribute with overlapping btimes.' },
        { pt: 'Que valor está vigente no intervalo de sobreposição?', en: 'Which value holds in the overlapping interval?' },
      ],
      notes: {
        pt: 'Resposta: vence o set com atime mais recente; mostre-o na timeline (segmento partido).',
        en: 'Answer: the set with the most recent atime wins; show it on the timeline (a split segment).',
      },
      seconds: 240,
    },
    {
      id: 'challenge-social',
      title: { pt: 'Desafio 2 e 3 — Ato social', en: 'Challenges 2 & 3 — Social act' },
      body: [
        { pt: 'Crie um set com dois actors_saying e threshold 100%.', en: 'Create a set with two actors_saying and a 100% threshold.' },
        { pt: 'Como segundo actor, faça accept. A operação fica válida?', en: 'As the second actor, accept it. Does the operation become valid?' },
      ],
      notes: {
        pt: 'Resposta: o registador conta como aceite implícito; com 1/2 a op está pendente, com 2/2 (após accept) torna-se válida.',
        en: 'Answer: the recorder counts as an implicit accept; at 1/2 it is pending, at 2/2 (after accept) it becomes valid.',
      },
      seconds: 240,
    },
    {
      id: 'challenge-autonomous',
      title: { pt: 'Desafio 4 — Ato autónomo', en: 'Challenge 4 — Autonomous act' },
      body: [
        { pt: 'Como actor_believing, faça confirm e depois refute da mesma operação.', en: 'As an actor_believing, confirm then refute the same operation.' },
        { pt: 'A validade da operação mudou? Pode repetir o mesmo ato?', en: 'Did the operation’s validity change? Can you repeat the same act?' },
      ],
      notes: {
        pt: 'Resposta: confirm/refute não afetam a validade nem o threshold; não pode repetir o último estado.',
        en: 'Answer: confirm/refute affect neither validity nor the threshold; you cannot repeat the last state.',
      },
      seconds: 180,
    },
    {
      id: 'debrief',
      title: { pt: 'Discussão', en: 'Debrief' },
      body: {
        pt: 'Que operações ficaram pendentes para o Sincronizar? Como distinguem atos sociais de atos autónomos?',
        en: 'Which operations stayed pending for Sync? How do you tell social acts from autonomous ones?',
      },
      notes: {
        pt: 'Reforce: todas as operações novas têm id negativo e viajam no mesmo lote ao sincronizar.',
        en: 'Reinforce: all new operations have negative ids and travel in the same batch when syncing.',
      },
      seconds: 120,
    },
  ],
};

const grupo = {
  estimatedMinutes: 20,
  subtitle: {
    pt: 'Em equipas, cada grupo encena uma controvérsia epistémica.',
    en: 'In teams, each group stages an epistemic controversy.',
  },
  handout: {
    pt: [
      'Formem grupos de 3-4 pessoas.',
      'Papéis: Piloto (mexe na ferramenta), Navegador (lê a tarefa), Relator (apresenta).',
      'Cada grupo escolhe um facto disputado (ex.: a data de uma decisão).',
      'Modelem: um set, beliefs com truth/falsehood divergentes e uma árvore de justified.',
      'Usem actores e um approval_threshold; resolvam com accept/reject e comentem com confirm/refute.',
      'Cada Relator apresenta o op-log resultante e o que ficou pendente para Sincronizar.',
    ],
    en: [
      'Form groups of 3-4 people.',
      'Roles: Pilot (drives the tool), Navigator (reads the task), Reporter (presents).',
      'Each group picks a disputed fact (e.g. the date of a decision).',
      'Model: one set, beliefs with diverging truth/falsehood, and a tree of justified.',
      'Use actors and an approval_threshold; resolve with accept/reject and comment with confirm/refute.',
      'Each Reporter presents the resulting op-log and what stayed pending for Sync.',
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
        pt: 'Sugira controvérsias distintas: data de um contrato, autoria de uma decisão, valor de uma medição.',
        en: 'Suggest distinct controversies: a contract date, the authorship of a decision, a measurement value.',
      },
      method: { pt: 'Defina papéis e atribua actores fictícios a cada grupo antes de começar.', en: 'Set roles and assign fictional actors to each group before starting.' },
      image: {
        svg: datapotTeam,
        alt: { pt: 'Duas figuras frente a frente entre selos de confirmar ✓ e refutar ✗.', en: 'Two figures facing off across confirm ✓ and refute ✗ badges.' },
        caption: { pt: 'Cada grupo encena uma controvérsia epistémica.', en: 'Each group stages an epistemic controversy.' },
      },
      seconds: 120,
    },
    {
      id: 'work',
      title: { pt: 'Mãos à obra', en: 'Get to work' },
      body: [
        { pt: 'Registem um set subjetivo com vários actores e um threshold.', en: 'Record a subjective set with several actors and a threshold.' },
        { pt: 'Acrescentem beliefs divergentes e uma árvore de justified.', en: 'Add diverging beliefs and a tree of justified.' },
        { pt: 'Resolvam com accept/reject; comentem com confirm/refute.', en: 'Resolve with accept/reject; comment with confirm/refute.' },
      ],
      notes: {
        pt: 'Circule e relembre: só set cria valor; o resto qualifica ou avalia.',
        en: 'Circulate and remind them: only set creates value; the rest qualifies or evaluates.',
      },
      seconds: 360,
    },
    {
      id: 'present',
      title: { pt: 'Apresentar', en: 'Present' },
      body: {
        pt: 'Cada Relator percorre o op-log do grupo: o que ficou válido, o que ficou pendente e porquê.',
        en: 'Each Reporter walks through their group’s op-log: what became valid, what stayed pending, and why.',
      },
      notes: {
        pt: 'Compare grupos: como diferentes thresholds mudam o desfecho da mesma controvérsia.',
        en: 'Compare groups: how different thresholds change the outcome of the same controversy.',
      },
      seconds: 240,
    },
    {
      id: 'wrap',
      title: { pt: 'Síntese', en: 'Wrap-up' },
      body: {
        pt: 'Juntos vemos como o op-log captura crença, acordo e contradição — e como Sincronizar fixa tudo no servidor.',
        en: 'Together we see how the op-log captures belief, agreement and contradiction — and how Sync commits it all to the server.',
      },
      notes: {
        pt: 'Ligue à ideia central: items é só uma projeção; a verdade vive no op-log.',
        en: 'Tie back to the core idea: items is just a projection; the truth lives in the op-log.',
      },
      seconds: 60,
    },
  ],
};

/** @type {object[]} The four method-variant decks for this topic. */
export const DATAPOT_DECKS = buildTopicDecks(BASE, {
  demonstrativo,
  expositivo,
  desafio,
  grupo,
});
