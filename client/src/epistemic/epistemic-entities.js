/**
 * Epistemic Menu entities.
 *
 * Three loadable relations (Conta Bancária, Tarefas, Agenda) whose every
 * attribute is a full DataPot: all `datapot_*` epistemic flags are enabled and
 * each carries a numeric `approval_threshold`. Names and descriptions (relation
 * title + per-attribute name/description) are localized in the six supported
 * languages (pt, en, es, fr, it, de) directly on the JSON, so loading them does
 * not depend on a separate i18n-merge step.
 *
 * Mirrors the CDM menu wiring (cdm-entities.js): each entry is a `pot:"relation"`
 * JSON registered into `all_entities` and reachable from the Epistemic Menu nav.
 */

/**
 * Builds a fully epistemic attribute definition: a kind plus localized
 * name/description and every DataPot flag enabled with an approval threshold.
 *
 * @param {string} kind         Attribute kind token (e.g. 'string', 'float').
 * @param {Object} name         Localized display name { pt, en, es, fr, it, de }.
 * @param {Object} description  Localized description { pt, en, es, fr, it, de }.
 * @param {number} [threshold=50] approval_threshold (0-100).
 * @returns {Object} Attribute config object.
 */
function dpAtt(kind, name, description, threshold) {
  return {
    attribute_kind: [kind],
    name: name,
    description: description,
    datapot_show_attribute_details: true,
    datapot_temporal: true,
    datapot_objective: true,
    datapot_subjective: true,
    datapot_subjective_fuzzy_belief: true,
    datapot_subjective_justified: true,
    datapot_subjective_justified_fuzzy_belief: true,
    approval_threshold: threshold == null ? 50 : threshold
  };
}

function idAtt(description) {
  return {
    attribute_kind: ['id'],
    name: { pt: 'ID', en: 'ID', es: 'ID', fr: 'ID', it: 'ID', de: 'ID' },
    description: description
  };
}

const EPISTEMIC_REL_OPTIONS = {
  editable: true,
  show_multicheck: true,
  show_natural_order: true,
  show_id: true,
  show_column_kind: true,
  show_stats: true,
  single_item_mode: false,
  label_field_top_down: false,
  label_field_orientation: 'horizontal',
  OnDoubleClickAction: 'edit'
};

export const EPISTEMIC_BANK_ACCOUNT_JSON = {
  pot: 'relation',
  guid: '',
  name: 'epistemic_bank_account',
  title: { pt: 'Conta Bancária', en: 'Bank Account', es: 'Cuenta Bancaria', fr: 'Compte Bancaire', it: 'Conto Bancario', de: 'Bankkonto' },
  _i18n_desc: {
    pt: 'Conta bancária com camada epistémica DataPot completa em cada atributo.',
    en: 'Bank account with a full DataPot epistemic layer on every attribute.',
    es: 'Cuenta bancaria con una capa epistémica DataPot completa en cada atributo.',
    fr: 'Compte bancaire avec une couche épistémique DataPot complète sur chaque attribut.',
    it: 'Conto bancario con un livello epistemico DataPot completo su ogni attributo.',
    de: 'Bankkonto mit einer vollständigen epistemischen DataPot-Ebene für jedes Attribut.'
  },
  columns: {
    id: idAtt({
      pt: 'Identificador único da conta bancária.',
      en: 'Unique identifier of the bank account.',
      es: 'Identificador único de la cuenta bancaria.',
      fr: 'Identifiant unique du compte bancaire.',
      it: 'Identificatore univoco del conto bancario.',
      de: 'Eindeutige Kennung des Bankkontos.'
    }),
    holder: dpAtt('string',
      { pt: 'Titular', en: 'Holder', es: 'Titular', fr: 'Titulaire', it: 'Intestatario', de: 'Inhaber' },
      { pt: 'Nome do titular da conta.', en: 'Name of the account holder.', es: 'Nombre del titular de la cuenta.', fr: 'Nom du titulaire du compte.', it: 'Nome dell\'intestatario del conto.', de: 'Name des Kontoinhabers.' }),
    accountNumber: dpAtt('string',
      { pt: 'Número de Conta (IBAN)', en: 'Account Number (IBAN)', es: 'Número de Cuenta (IBAN)', fr: 'Numéro de Compte (IBAN)', it: 'Numero di Conto (IBAN)', de: 'Kontonummer (IBAN)' },
      { pt: 'Número da conta ou IBAN.', en: 'Account number or IBAN.', es: 'Número de cuenta o IBAN.', fr: 'Numéro de compte ou IBAN.', it: 'Numero di conto o IBAN.', de: 'Kontonummer oder IBAN.' }),
    bank: dpAtt('string',
      { pt: 'Banco', en: 'Bank', es: 'Banco', fr: 'Banque', it: 'Banca', de: 'Bank' },
      { pt: 'Instituição bancária.', en: 'Banking institution.', es: 'Institución bancaria.', fr: 'Établissement bancaire.', it: 'Istituto bancario.', de: 'Bankinstitut.' }),
    balance: dpAtt('float',
      { pt: 'Saldo', en: 'Balance', es: 'Saldo', fr: 'Solde', it: 'Saldo', de: 'Saldo' },
      { pt: 'Saldo atual da conta.', en: 'Current account balance.', es: 'Saldo actual de la cuenta.', fr: 'Solde actuel du compte.', it: 'Saldo attuale del conto.', de: 'Aktueller Kontostand.' }),
    currency: dpAtt('string',
      { pt: 'Moeda', en: 'Currency', es: 'Moneda', fr: 'Devise', it: 'Valuta', de: 'Währung' },
      { pt: 'Moeda da conta.', en: 'Account currency.', es: 'Moneda de la cuenta.', fr: 'Devise du compte.', it: 'Valuta del conto.', de: 'Kontowährung.' }),
    accountType: dpAtt('select',
      { pt: 'Tipo de Conta', en: 'Account Type', es: 'Tipo de Cuenta', fr: 'Type de Compte', it: 'Tipo di Conto', de: 'Kontotyp' },
      { pt: 'Tipo de conta (corrente, poupança, etc.).', en: 'Account type (checking, savings, etc.).', es: 'Tipo de cuenta (corriente, ahorro, etc.).', fr: 'Type de compte (courant, épargne, etc.).', it: 'Tipo di conto (corrente, risparmio, ecc.).', de: 'Kontotyp (Giro-, Sparkonto usw.).' }),
    openingDate: dpAtt('date',
      { pt: 'Data de Abertura', en: 'Opening Date', es: 'Fecha de Apertura', fr: 'Date d\'Ouverture', it: 'Data di Apertura', de: 'Eröffnungsdatum' },
      { pt: 'Data de abertura da conta.', en: 'Date the account was opened.', es: 'Fecha de apertura de la cuenta.', fr: 'Date d\'ouverture du compte.', it: 'Data di apertura del conto.', de: 'Datum der Kontoeröffnung.' }),
    status: dpAtt('select',
      { pt: 'Estado', en: 'Status', es: 'Estado', fr: 'Statut', it: 'Stato', de: 'Status' },
      { pt: 'Estado da conta (ativa, fechada, etc.).', en: 'Account status (active, closed, etc.).', es: 'Estado de la cuenta (activa, cerrada, etc.).', fr: 'Statut du compte (actif, fermé, etc.).', it: 'Stato del conto (attivo, chiuso, ecc.).', de: 'Kontostatus (aktiv, geschlossen usw.).' })
  },
  options: {},
  rel_options: { ...EPISTEMIC_REL_OPTIONS },
  items: [],
  log: []
};

export const EPISTEMIC_TASKS_JSON = {
  pot: 'relation',
  guid: '',
  name: 'epistemic_tasks',
  title: { pt: 'Tarefas', en: 'Tasks', es: 'Tareas', fr: 'Tâches', it: 'Attività', de: 'Aufgaben' },
  _i18n_desc: {
    pt: 'Lista de tarefas com camada epistémica DataPot completa em cada atributo.',
    en: 'Task list with a full DataPot epistemic layer on every attribute.',
    es: 'Lista de tareas con una capa epistémica DataPot completa en cada atributo.',
    fr: 'Liste de tâches avec une couche épistémique DataPot complète sur chaque attribut.',
    it: 'Elenco di attività con un livello epistemico DataPot completo su ogni attributo.',
    de: 'Aufgabenliste mit einer vollständigen epistemischen DataPot-Ebene für jedes Attribut.'
  },
  columns: {
    id: idAtt({
      pt: 'Identificador único da tarefa.',
      en: 'Unique identifier of the task.',
      es: 'Identificador único de la tarea.',
      fr: 'Identifiant unique de la tâche.',
      it: 'Identificatore univoco dell\'attività.',
      de: 'Eindeutige Kennung der Aufgabe.'
    }),
    title: dpAtt('string',
      { pt: 'Título', en: 'Title', es: 'Título', fr: 'Titre', it: 'Titolo', de: 'Titel' },
      { pt: 'Título da tarefa.', en: 'Task title.', es: 'Título de la tarea.', fr: 'Titre de la tâche.', it: 'Titolo dell\'attività.', de: 'Aufgabentitel.' }),
    description: dpAtt('string',
      { pt: 'Descrição', en: 'Description', es: 'Descripción', fr: 'Description', it: 'Descrizione', de: 'Beschreibung' },
      { pt: 'Descrição detalhada da tarefa.', en: 'Detailed task description.', es: 'Descripción detallada de la tarea.', fr: 'Description détaillée de la tâche.', it: 'Descrizione dettagliata dell\'attività.', de: 'Detaillierte Aufgabenbeschreibung.' }),
    dueDate: dpAtt('date',
      { pt: 'Data Limite', en: 'Due Date', es: 'Fecha Límite', fr: 'Date d\'Échéance', it: 'Scadenza', de: 'Fälligkeitsdatum' },
      { pt: 'Data limite para concluir a tarefa.', en: 'Deadline for completing the task.', es: 'Fecha límite para completar la tarea.', fr: 'Date limite pour terminer la tâche.', it: 'Termine ultimo per completare l\'attività.', de: 'Frist zum Abschluss der Aufgabe.' }),
    priority: dpAtt('select',
      { pt: 'Prioridade', en: 'Priority', es: 'Prioridad', fr: 'Priorité', it: 'Priorità', de: 'Priorität' },
      { pt: 'Prioridade da tarefa (alta, média, baixa).', en: 'Task priority (high, medium, low).', es: 'Prioridad de la tarea (alta, media, baja).', fr: 'Priorité de la tâche (haute, moyenne, basse).', it: 'Priorità dell\'attività (alta, media, bassa).', de: 'Aufgabenpriorität (hoch, mittel, niedrig).' }),
    status: dpAtt('select',
      { pt: 'Estado', en: 'Status', es: 'Estado', fr: 'Statut', it: 'Stato', de: 'Status' },
      { pt: 'Estado da tarefa (pendente, em curso, concluída).', en: 'Task status (pending, in progress, done).', es: 'Estado de la tarea (pendiente, en curso, completada).', fr: 'Statut de la tâche (en attente, en cours, terminée).', it: 'Stato dell\'attività (in attesa, in corso, completata).', de: 'Aufgabenstatus (ausstehend, in Bearbeitung, erledigt).' }),
    assignee: dpAtt('string',
      { pt: 'Responsável', en: 'Assignee', es: 'Responsable', fr: 'Responsable', it: 'Assegnatario', de: 'Zuständig' },
      { pt: 'Pessoa responsável pela tarefa.', en: 'Person responsible for the task.', es: 'Persona responsable de la tarea.', fr: 'Personne responsable de la tâche.', it: 'Persona responsabile dell\'attività.', de: 'Für die Aufgabe verantwortliche Person.' }),
    doneDate: dpAtt('date',
      { pt: 'Data de Conclusão', en: 'Completion Date', es: 'Fecha de Finalización', fr: 'Date d\'Achèvement', it: 'Data di Completamento', de: 'Abschlussdatum' },
      { pt: 'Data em que a tarefa foi concluída.', en: 'Date the task was completed.', es: 'Fecha en que se completó la tarea.', fr: 'Date à laquelle la tâche a été achevée.', it: 'Data in cui l\'attività è stata completata.', de: 'Datum, an dem die Aufgabe abgeschlossen wurde.' })
  },
  options: {},
  rel_options: { ...EPISTEMIC_REL_OPTIONS },
  items: [],
  log: []
};

export const EPISTEMIC_AGENDA_JSON = {
  pot: 'relation',
  guid: '',
  name: 'epistemic_agenda',
  title: { pt: 'Agenda', en: 'Calendar', es: 'Agenda', fr: 'Agenda', it: 'Agenda', de: 'Kalender' },
  _i18n_desc: {
    pt: 'Agenda de eventos com camada epistémica DataPot completa em cada atributo.',
    en: 'Event calendar with a full DataPot epistemic layer on every attribute.',
    es: 'Agenda de eventos con una capa epistémica DataPot completa en cada atributo.',
    fr: 'Agenda d\'événements avec une couche épistémique DataPot complète sur chaque attribut.',
    it: 'Agenda di eventi con un livello epistemico DataPot completo su ogni attributo.',
    de: 'Veranstaltungskalender mit einer vollständigen epistemischen DataPot-Ebene für jedes Attribut.'
  },
  columns: {
    id: idAtt({
      pt: 'Identificador único do evento.',
      en: 'Unique identifier of the event.',
      es: 'Identificador único del evento.',
      fr: 'Identifiant unique de l\'événement.',
      it: 'Identificatore univoco dell\'evento.',
      de: 'Eindeutige Kennung der Veranstaltung.'
    }),
    title: dpAtt('string',
      { pt: 'Título', en: 'Title', es: 'Título', fr: 'Titre', it: 'Titolo', de: 'Titel' },
      { pt: 'Título do evento.', en: 'Event title.', es: 'Título del evento.', fr: 'Titre de l\'événement.', it: 'Titolo dell\'evento.', de: 'Titel der Veranstaltung.' }),
    description: dpAtt('string',
      { pt: 'Descrição', en: 'Description', es: 'Descripción', fr: 'Description', it: 'Descrizione', de: 'Beschreibung' },
      { pt: 'Descrição do evento.', en: 'Event description.', es: 'Descripción del evento.', fr: 'Description de l\'événement.', it: 'Descrizione dell\'evento.', de: 'Beschreibung der Veranstaltung.' }),
    start: dpAtt('datetime',
      { pt: 'Início', en: 'Start', es: 'Inicio', fr: 'Début', it: 'Inizio', de: 'Beginn' },
      { pt: 'Data e hora de início.', en: 'Start date and time.', es: 'Fecha y hora de inicio.', fr: 'Date et heure de début.', it: 'Data e ora di inizio.', de: 'Startdatum und -uhrzeit.' }),
    end: dpAtt('datetime',
      { pt: 'Fim', en: 'End', es: 'Fin', fr: 'Fin', it: 'Fine', de: 'Ende' },
      { pt: 'Data e hora de fim.', en: 'End date and time.', es: 'Fecha y hora de fin.', fr: 'Date et heure de fin.', it: 'Data e ora di fine.', de: 'Enddatum und -uhrzeit.' }),
    location: dpAtt('string',
      { pt: 'Local', en: 'Location', es: 'Lugar', fr: 'Lieu', it: 'Luogo', de: 'Ort' },
      { pt: 'Local do evento.', en: 'Event location.', es: 'Lugar del evento.', fr: 'Lieu de l\'événement.', it: 'Luogo dell\'evento.', de: 'Ort der Veranstaltung.' }),
    attendees: dpAtt('string',
      { pt: 'Participantes', en: 'Attendees', es: 'Participantes', fr: 'Participants', it: 'Partecipanti', de: 'Teilnehmer' },
      { pt: 'Participantes do evento.', en: 'Event attendees.', es: 'Participantes del evento.', fr: 'Participants à l\'événement.', it: 'Partecipanti all\'evento.', de: 'Teilnehmer der Veranstaltung.' }),
    recurrence: dpAtt('select',
      { pt: 'Recorrência', en: 'Recurrence', es: 'Recurrencia', fr: 'Récurrence', it: 'Ricorrenza', de: 'Wiederholung' },
      { pt: 'Padrão de recorrência (nenhum, diário, semanal, etc.).', en: 'Recurrence pattern (none, daily, weekly, etc.).', es: 'Patrón de recurrencia (ninguno, diario, semanal, etc.).', fr: 'Modèle de récurrence (aucun, quotidien, hebdomadaire, etc.).', it: 'Schema di ricorrenza (nessuno, giornaliero, settimanale, ecc.).', de: 'Wiederholungsmuster (keine, täglich, wöchentlich usw.).' })
  },
  options: {},
  rel_options: { ...EPISTEMIC_REL_OPTIONS },
  items: [],
  log: []
};

export const EPISTEMIC_ENTITY_REGISTRY = {
  bank_account: EPISTEMIC_BANK_ACCOUNT_JSON,
  tasks: EPISTEMIC_TASKS_JSON,
  agenda: EPISTEMIC_AGENDA_JSON
};

export const ALL_EPISTEMIC_ENTITIES = [
  EPISTEMIC_BANK_ACCOUNT_JSON,
  EPISTEMIC_TASKS_JSON,
  EPISTEMIC_AGENDA_JSON
];
