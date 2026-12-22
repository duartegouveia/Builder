/**
 * Schema.org Action hierarchy — all action types and their subtypes.
 * Entities: 116 (Action, AchieveAction, LoseAction, ..., UpdateAction, etc.)
 * Hierarchy parent: Thing
 * Format: Each entity is an exported JSON constant with { pot, guid, name, title, columns, rel_options, items }.
 * Columns use attribute_kind arrays, i18n titles/descriptions (en, pt, es, it, de, fr), and typed sub-configs (association, pointer).
 * Lines: ~10,717
 */
export const SCHEMA_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Action",
  "title": {
    "en": "Action",
    "pt": "Ação",
    "es": "Acción",
    "it": "Azione",
    "de": "Aktion",
    "fr": "Action"
  },
  "description": {
    "pt": "Ação realizada por um agente direto e eventuais participantes indiretos sobre um objeto, num determinado tempo e local."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Thing",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AchieveAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "AssessAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ConsumeAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ControlAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "CreateAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "FindAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "InteractAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MoveAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "OrganizeAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PlayAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SearchAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SeekToAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SolveMathAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TradeAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TransferAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "UpdateAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "startTime": {
      "attribute_kind": [
        "datetime",
        "text"
      ],
      "name": "startTime",
      "title": {
        "en": "Start Time",
        "pt": "Hora de Início",
        "es": "Hora de inicio",
        "it": "Ora di inizio",
        "de": "Startzeit",
        "fr": "Heure de début"
      },
      "description": {
        "en": "The startTime of something. For a reserved event or service (e.g. FoodEstablishmentReservation), the time that it is expected to start. For actions that span a period of time, when the action was performed. E.g. John wrote a book from *January* to December. For media, including audio and video, it's the time offset of the start of a clip within a larger file. Note that Event uses startDate/endDate instead of startTime/endTime, even when describing dates with times. This situation may be clarified in future revisions.",
        "pt": "A startTime de algo. Para um evento ou serviço reservado (por exemplo, FoodEstablishmentReservation), a hora em que se espera que comece. Para ações que abrangem um período de tempo, quando a ação foi realizada. Por exemplo, João escreveu um livro de *janeiro* a dezembro. Para mídia, incluindo áudio e vídeo, é o deslocamento de tempo do início de um clipe dentro de um arquivo maior. Observe que Event usa startDate/endDate em vez de startTime/endTime, mesmo ao descrever datas com horários. Esta situação pode ser esclarecida em futuras revisões.",
        "es": "La startTime de algo. Para un evento o servicio reservado (p. ej., FoodEstablishmentReservation), la hora en que se espera que comience. Para acciones que abarcan un período de tiempo, cuándo se realizó la acción. P. ej., John escribió un libro de *enero* a diciembre. Para medios, incluidos audio y video, es el desplazamiento de tiempo del inicio de un clip dentro de un archivo más grande. Tenga en cuenta que Event usa startDate/endDate en lugar de startTime/endTime, incluso al describir fechas con horas. Esta situación podría aclararse en futuras revisiones.",
        "it": "L'ora di inizio di qualcosa. Per un evento o servizio riservato (es. FoodEstablishmentReservation), l'ora in cui si prevede che inizi. Per azioni che si estendono su un periodo di tempo, quando l'azione è stata eseguita. Ad esempio, John ha scritto un libro da *gennaio* a dicembre. Per i media, inclusi audio e video, è lo scarto di tempo dell'inizio di una clip all'interno di un file più grande. Si noti che Event utilizza startDate/endDate invece di startTime/endTime, anche quando si descrivono date con orari. Questa situazione potrebbe essere chiarita in future revisioni.",
        "de": "Die Startzeit von etwas. Für ein reserviertes Ereignis oder einen Service (z.B. FoodEstablishmentReservation) die Zeit, zu der es voraussichtlich beginnt. Für Aktionen, die sich über einen bestimmten Zeitraum erstrecken, wann die Aktion ausgeführt wurde. Z.B. John schrieb ein Buch von *Januar* bis Dezember. Für Medien, einschließlich Audio und Video, ist es der Zeitversatz des Beginns eines Clips innerhalb einer größeren Datei. Beachten Sie, dass Event statt startTime/endTime startDate/endDate verwendet, selbst wenn Datumsangaben mit Uhrzeiten beschrieben werden. Diese Situation kann in zukünftigen Überarbeitungen geklärt werden.",
        "fr": "L'heure de début de quelque chose. Pour un événement ou un service réservé (par exemple, FoodEstablishmentReservation), l'heure à laquelle il est censé commencer. Pour les actions qui s'étendent sur une période, quand l'action a été effectuée. Par exemple, John a écrit un livre de *janvier* à décembre. Pour les médias, y compris l'audio et la vidéo, c'est le décalage temporel du début d'un clip dans un fichier plus grand. Notez qu'Event utilise startDate/endDate au lieu de startTime/endTime, même lorsque des dates avec heures sont décrites. Cette situation pourra être clarifiée lors de futures révisions."
      }
    },
    "endTime": {
      "attribute_kind": [
        "datetime",
        "text"
      ],
      "name": "endTime",
      "title": {
        "en": "End Time",
        "pt": "Hora de Término",
        "es": "Hora de Finalización",
        "it": "Ora di Fine",
        "de": "Endzeit",
        "fr": "Heure de Fin"
      },
      "description": {
        "en": "The endTime of something. For a reserved event or service (e.g. FoodEstablishmentReservation), the time that it is expected to end. For actions that span a period of time, when the action was performed. E.g. John wrote a book from January to *December*. For media, including audio and video, it's the time offset of the end of a clip within a larger file. Note that Event uses startDate/endDate instead of startTime/endTime, even when describing dates with times. This situation may be clarified in future revisions.",
        "pt": "A hora de término de algo. Para um evento ou serviço reservado (por exemplo, ReservaDeEstabelecimentoAlimentar), a hora em que se espera que termine. Para ações que abrangem um período de tempo, quando a ação foi realizada. Por exemplo, João escreveu um livro de janeiro a *dezembro*. Para mídia, incluindo áudio e vídeo, é o deslocamento de tempo do final de um clipe dentro de um arquivo maior. Observe que Event usa startDate/endDate em vez de startTime/endTime, mesmo ao descrever datas com horas. Esta situação pode ser esclarecida em futuras revisões.",
        "es": "La hora de finalización de algo. Para un evento o servicio reservado (por ejemplo, ReservaEnEstablecimientoDeAlimentos), la hora en que se espera que termine. Para acciones que abarcan un período de tiempo, cuando se realizó la acción. Por ejemplo, Juan escribió un libro de enero a *diciembre*. Para medios, incluidos audio y video, es el desplazamiento de tiempo del final de un clip dentro de un archivo más grande. Tenga en cuenta que Event usa startDate/endDate en lugar de startTime/endTime, incluso al describir fechas con horas. Esta situación puede ser aclarada en futuras revisiones.",
        "it": "L'ora di fine di qualcosa. Per un evento o servizio prenotato (ad esempio, PrenotazioneRistorante), l'ora in cui si prevede che termini. Per azioni che coprono un periodo di tempo, quando l'azione è stata eseguita. Ad esempio, John ha scritto un libro da gennaio a *dicembre*. Per i media, inclusi audio e video, è l'offset temporale della fine di una clip all'interno di un file più grande. Si noti che Event usa startDate/endDate invece di startTime/endTime, anche quando si descrivono date con orari. Questa situazione potrebbe essere chiarita in future revisioni.",
        "de": "Die Endzeit von etwas. Für ein reserviertes Ereignis oder einen reservierten Dienst (z.B. FoodEstablishmentReservation) die erwartete Endzeit. Für Aktionen, die einen Zeitraum umfassen, wann die Aktion ausgeführt wurde. Z.B. John schrieb ein Buch von Januar bis *Dezember*. Bei Medien, einschließlich Audio und Video, ist es der Zeitversatz des Endes eines Clips innerhalb einer größeren Datei. Beachten Sie, dass Event startDate/endDate anstelle von startTime/endTime verwendet, selbst wenn Datumsangaben mit Uhrzeiten beschrieben werden. Diese Situation könnte in zukünftigen Überarbeitungen geklärt werden.",
        "fr": "L'heure de fin de quelque chose. Pour un événement ou un service réservé (par exemple, RéservationÉtablissementAlimentaire), l'heure à laquelle il est censé se terminer. Pour les actions qui s'étendent sur une période de temps, quand l'action a été effectuée. Par exemple, John a écrit un livre de janvier à *décembre*. Pour les médias, y compris l'audio et la vidéo, c'est le décalage temporel de la fin d'un extrait dans un fichier plus grand. Notez que Event utilise startDate/endDate au lieu de startTime/endTime, même lorsque l'on décrit des dates avec des heures. Cette situation pourrait être clarifiée dans de futures révisions."
      }
    },
    "location": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "location",
      "title": {
        "en": "Location",
        "pt": "Localização",
        "es": "Ubicación",
        "it": "Posizione",
        "de": "Standort",
        "fr": "Lieu"
      },
      "description": {
        "en": "The location of, for example, where an event is happening, where an organization is located, or where an action takes place.",
        "pt": "A localização de, por exemplo, onde um evento está acontecendo, onde uma organização está localizada ou onde uma ação ocorre.",
        "es": "La ubicación de, por ejemplo, dónde está ocurriendo un evento, dónde se encuentra una organización o dónde tiene lugar una acción.",
        "it": "La posizione di, ad esempio, dove sta accadendo un evento, dove si trova un'organizzazione o dove si svolge un'azione.",
        "de": "Der Ort, an dem beispielsweise ein Ereignis stattfindet, eine Organisation ansässig ist oder eine Aktion stattfindet.",
        "fr": "L'emplacement de, par exemple, l'endroit où un événement se déroule, où une organisation est située ou où une action a lieu."
      },
      "pointer": {
        "target_entity": [
          "VirtualLocation",
          "Place",
          "PostalAddress"
        ]
      }
    },
    "actionStatus": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "actionStatus",
      "title": {
        "en": "Action Status",
        "pt": "Status da Ação",
        "es": "Estado de la Acción",
        "it": "Stato dell'Azione",
        "de": "Aktionsstatus",
        "fr": "Statut de l'action"
      },
      "description": {
        "en": "Indicates the current disposition of the Action.",
        "pt": "Indica a disposição atual da Ação.",
        "es": "Indica la disposición actual de la Acción.",
        "it": "Indica la disposizione attuale dell'Azione.",
        "de": "Gibt den aktuellen Status der Aktion an.",
        "fr": "Indique la disposition actuelle de l'Action."
      },
      "pointer": {
        "target_entity": "ActionStatusType"
      }
    },
    "actionProcess": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "actionProcess",
      "title": {
        "en": "Action Process",
        "pt": "Processo de Ação",
        "es": "Proceso de Acción",
        "it": "Processo di Azione",
        "de": "Aktionsprozess",
        "fr": "Processus d'action"
      },
      "description": {
        "en": "Description of the process by which the action was performed.",
        "pt": "Descrição do processo pelo qual a ação foi realizada.",
        "es": "Descripción del proceso por el cual se realizó la acción.",
        "it": "Descrizione del processo con cui è stata eseguita l'azione.",
        "de": "Beschreibung des Prozesses, durch den die Aktion ausgeführt wurde.",
        "fr": "Description du processus par lequel l'action a été réalisée."
      },
      "pointer": {
        "target_entity": "HowTo"
      }
    },
    "agent": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "agent",
      "title": {
        "en": "Agent",
        "pt": "Agente",
        "es": "Agente",
        "it": "Agente",
        "de": "Agent",
        "fr": "Agent"
      },
      "description": {
        "en": "The direct performer or driver of the action (animate or inanimate). E.g. *John* wrote a book.",
        "pt": "O executor direto ou impulsionador da ação (animado ou inanimado). Por exemplo, *João* escreveu um livro.",
        "es": "El ejecutante o motor directo de la acción (animado o inanimado). P. ej., *John* escribió un libro.",
        "it": "L'esecutore diretto o il motore dell'azione (animato o inanimato). Ad esempio, *John* ha scritto un libro.",
        "de": "Der direkte Ausführende oder Initiator der Aktion (belebt oder unbelebt). Z.B. *John* schrieb ein Buch.",
        "fr": "L'exécutant direct ou le moteur de l'action (animé ou inanimé). Par exemple, *John* a écrit un livre."
      },
      "pointer": {
        "target_entity": [
          "Organization",
          "Person"
        ]
      }
    },
    "error": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "error",
      "title": {
        "en": "Error",
        "pt": "Erro",
        "es": "Error",
        "it": "Errore",
        "de": "Fehler",
        "fr": "Erreur"
      },
      "description": {
        "en": "For failed actions, more information on the cause of the failure. Consider using the Error type.",
        "pt": "Para ações falhas, mais informações sobre a causa da falha. Considere usar o tipo Erro.",
        "es": "Para acciones fallidas, más información sobre la causa del fallo. Considere usar el tipo Error.",
        "it": "Per le azioni fallite, maggiori informazioni sulla causa del fallimento. Considera l'uso del tipo di errore.",
        "de": "Für fehlgeschlagene Aktionen, weitere Informationen zur Ursache des Fehlers. Erwägen Sie die Verwendung des Fehlertyps.",
        "fr": "Pour les actions échouées, plus d'informations sur la cause de l'échec. Considérez l'utilisation du type Erreur."
      },
      "pointer": {
        "target_entity": "Thing"
      }
    },
    "instrument": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "instrument",
      "title": {
        "en": "Instrument",
        "pt": "Instrumento",
        "es": "Instrumento",
        "it": "Strumento",
        "de": "Instrument",
        "fr": "Instrument"
      },
      "description": {
        "en": "The object that helped the agent perform the action. E.g. John wrote a book with *a pen*.",
        "pt": "O objeto que ajudou o agente a realizar a ação. Por exemplo, João escreveu um livro com *uma caneta*.",
        "es": "El objeto que ayudó al agente a realizar la acción. Por ejemplo, Juan escribió un libro con *un bolígrafo*.",
        "it": "L'oggetto che ha aiutato l'agente a compiere l'azione. Ad esempio, John ha scritto un libro con *una penna*.",
        "de": "Das Objekt, das dem Agenten geholfen hat, die Aktion auszuführen. Z.B. John schrieb ein Buch mit *einem Stift*.",
        "fr": "L'objet qui a aidé l'agent à accomplir l'action. Par exemple, John a écrit un livre avec *un stylo*."
      },
      "pointer": {
        "target_entity": "Thing"
      }
    },
    "object": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "object",
      "title": {
        "en": "Object",
        "pt": "Objeto",
        "es": "Objeto",
        "it": "Oggetto",
        "de": "Objekt",
        "fr": "Objet"
      },
      "description": {
        "en": "The object upon which the action is carried out, whose state is kept intact or changed. Also known as the semantic roles patient, affected or undergoer (which change their state) or theme (which doesn't). E.g. John read *a book*.",
        "pt": "O objeto sobre o qual a ação é realizada, cujo estado é mantido intacto ou alterado. Também conhecido como os papéis semânticos paciente, afetado ou sofredor (que mudam seu estado) ou tema (que não muda). Por exemplo, João leu *um livro*.",
        "es": "El objeto sobre el que se realiza la acción, cuyo estado se mantiene intacto o se modifica. También conocido como los roles semánticos paciente, afectado o el que sufre la acción (que cambian su estado) o tema (que no cambia). P. ej., John leyó *un libro*.",
        "it": "L'oggetto su cui viene eseguita l'azione, il cui stato viene mantenuto intatto o modificato. Conosciuto anche come i ruoli semantici paziente, affetto o subente (che cambiano il loro stato) o tema (che non cambia). Ad esempio, John ha letto *un libro*.",
        "de": "Das Objekt, auf das die Aktion ausgeführt wird und dessen Zustand intakt bleibt oder geändert wird. Auch bekannt als die semantischen Rollen Patient, Betroffener oder Leidender (die ihren Zustand ändern) oder Thema (das sich nicht ändert). Z.B. John las *ein Buch*.",
        "fr": "L'objet sur lequel l'action est effectuée, dont l'état est maintenu intact ou modifié. Également connu sous les rôles sémantiques de patient, d'affecté ou de subissant (qui changent leur état) ou de thème (qui ne change pas). Par exemple, John a lu *un livre*."
      },
      "pointer": {
        "target_entity": "Thing"
      }
    },
    "participant": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "participant",
      "title": {
        "en": "Participant",
        "pt": "Participante",
        "es": "Participante",
        "it": "Partecipante",
        "de": "Teilnehmer",
        "fr": "Participant"
      },
      "description": {
        "en": "Other co-agents that participated in the action indirectly. E.g. John wrote a book with *Steve*.",
        "pt": "Outros co-agentes que participaram na ação indiretamente. Por exemplo, João escreveu um livro com *Steve*.",
        "es": "Otros co-agentes que participaron en la acción indirectamente. Por ejemplo, Juan escribió un libro con *Steve*.",
        "it": "Altri co-agenti che hanno partecipato all'azione indirettamente. Ad esempio, John ha scritto un libro con *Steve*.",
        "de": "Andere Ko-Agenten, die indirekt an der Aktion teilgenommen haben. Z.B. John schrieb ein Buch mit *Steve*.",
        "fr": "Autres co-agents qui ont participé à l'action indirectement. Par exemple, John a écrit un livre avec *Steve*."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "Organization"
        ]
      }
    },
    "provider": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "provider",
      "title": {
        "en": "Provider",
        "pt": "Provedor",
        "es": "Proveedor",
        "it": "Fornitore",
        "de": "Anbieter",
        "fr": "Fournisseur"
      },
      "description": {
        "en": "The service provider, service operator, or service performer; the goods producer. Another party (a seller) may offer those services or goods on behalf of the provider. A provider may also serve as the seller.",
        "pt": "O provedor de serviço, operador de serviço ou executante de serviço; o produtor de bens. Outra parte (um vendedor) pode oferecer esses serviços ou bens em nome do provedor. Um provedor também pode servir como vendedor.",
        "es": "El proveedor de servicios, operador de servicios o ejecutante de servicios; el productor de bienes. Otra parte (un vendedor) puede ofrecer esos servicios o bienes en nombre del proveedor. Un proveedor también puede actuar como vendedor.",
        "it": "Il fornitore di servizi, l'operatore di servizi o l'esecutore di servizi; il produttore di beni. Un'altra parte (un venditore) può offrire tali servizi o beni per conto del fornitore. Un fornitore può anche fungere da venditore.",
        "de": "Der Dienstleister, Dienstleistungsbetreiber oder Leistungserbringer; der Warenproduzent. Eine andere Partei (ein Verkäufer) kann diese Dienstleistungen oder Waren im Namen des Anbieters anbieten. Ein Anbieter kann auch als Verkäufer fungieren.",
        "fr": "Le fournisseur de services, l'opérateur de services ou l'exécuteur de services ; le producteur de biens. Une autre partie (un vendeur) peut proposer ces services ou biens au nom du fournisseur. Un fournisseur peut également servir de vendeur."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "Organization"
        ]
      }
    },
    "result": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "result",
      "title": {
        "en": "Result",
        "pt": "Resultado",
        "es": "Resultado",
        "it": "Risultato",
        "de": "Ergebnis",
        "fr": "Résultat"
      },
      "description": {
        "en": "The result produced in the action. E.g. John wrote *a book*.",
        "pt": "O resultado produzido na ação. Por exemplo, João escreveu *um livro*.",
        "es": "El resultado producido en la acción. Por ejemplo, John escribió *un libro*.",
        "it": "Il risultato prodotto nell'azione. Ad esempio, John ha scritto *un libro*.",
        "de": "Das bei der Aktion erzeugte Ergebnis. Z.B. John schrieb *ein Buch*.",
        "fr": "Le résultat produit par l'action. Par exemple, John a écrit *un livre*."
      },
      "pointer": {
        "target_entity": "Thing"
      }
    },
    "target": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "target",
      "title": {
        "en": "Target",
        "pt": "Alvo",
        "es": "Objetivo",
        "it": "Obiettivo",
        "de": "Ziel",
        "fr": "Cible"
      },
      "description": {
        "en": "Indicates a target EntryPoint, or url, for an Action.",
        "pt": "Indica um EntryPoint alvo, ou URL, para uma Ação.",
        "es": "Indica un EntryPoint objetivo, o URL, para una Acción.",
        "it": "Indica un EntryPoint target, o URL, per un'Azione.",
        "de": "Gibt einen Ziel-EntryPoint oder eine URL für eine Aktion an.",
        "fr": "Indique un EntryPoint cible, ou URL, pour une Action."
      },
      "pointer": {
        "target_entity": "EntryPoint"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ACHIEVE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AchieveAction",
  "title": {
    "en": "Achieve Action",
    "pt": "Ação de Alcançar",
    "es": "Acción de lograr",
    "it": "Azione di raggiungere",
    "de": "Erfolgsaktion",
    "fr": "Action de réalisation"
  },
  "description": {
    "pt": "Ato de concluir com êxito ou atingir um objetivo, resultado ou meta anterior."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "LoseAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TieAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "WinAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_LOSE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LoseAction",
  "title": {
    "en": "Lose Action",
    "pt": "Ação de Perder",
    "es": "Acción de perder",
    "it": "Azione di perdere",
    "de": "Verlieraktion",
    "fr": "Action de perdre"
  },
  "description": {
    "pt": "Ato de ser derrotado ou não alcançar a vitória numa competição ou desafio."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AchieveAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "winner": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "winner",
      "title": {
        "en": "Winner",
        "pt": "Vencedor",
        "es": "Ganador",
        "it": "Vincitore",
        "de": "Gewinner",
        "fr": "Gagnant"
      },
      "description": {
        "en": "A sub property of participant. The winner of the action.",
        "pt": "Uma subpropriedade de participante. O vencedor da ação.",
        "es": "Una subpropiedad de participante. El ganador de la acción.",
        "it": "Una sotto-proprietà di partecipante. Il vincitore dell'azione.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der Gewinner der Aktion.",
        "fr": "Une sous-propriété de participant. Le gagnant de l'action."
      },
      "pointer": {
        "target_entity": "Person"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_TIE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TieAction",
  "title": {
    "en": "Tie Action",
    "pt": "Ação de Empatar",
    "es": "Acción de empatar",
    "it": "Azione di pareggio",
    "de": "Unentschieden-Aktion",
    "fr": "Action de nul"
  },
  "description": {
    "pt": "Ato de terminar uma competição ou jogo em empate."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AchieveAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_WIN_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "WinAction",
  "title": {
    "en": "Win Action",
    "pt": "Ação de Ganhar",
    "es": "Acción de ganar",
    "it": "Azione di vincere",
    "de": "Gewinnaktion",
    "fr": "Action de gagner"
  },
  "description": {
    "pt": "Ato de alcançar a vitória ou conquistar o primeiro lugar numa competição."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AchieveAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "loser": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "loser",
      "title": {
        "en": "Loser",
        "pt": "Perdedor",
        "es": "Perdedor",
        "it": "Perdente",
        "de": "Verlierer",
        "fr": "Perdant"
      },
      "description": {
        "en": "A sub property of participant. The loser of the action.",
        "pt": "Uma subpropriedade de participante. O perdedor da ação.",
        "es": "Una subpropiedad de participante. El perdedor de la acción.",
        "it": "Una sotto-proprietà di partecipante. Il perdente dell'azione.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der Verlierer der Aktion.",
        "fr": "Une sous-propriété de participant. Le perdant de l'action."
      },
      "pointer": {
        "target_entity": "Person"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ASSESS_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AssessAction",
  "title": {
    "en": "Assess Action",
    "pt": "Ação de Avaliar",
    "es": "Acción de evaluar",
    "it": "Azione di valutare",
    "de": "Bewertungsaktion",
    "fr": "Action d'évaluation"
  },
  "description": {
    "pt": "Ato de formar uma opinião, avaliação ou julgamento sobre um objeto ou situação."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ChooseAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "IgnoreAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ReactAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ReviewAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CHOOSE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ChooseAction",
  "title": {
    "en": "Choose Action",
    "pt": "Ação de Escolher",
    "es": "Acción de elegir",
    "it": "Azione di scegliere",
    "de": "Auswahlaktion",
    "fr": "Action de choix"
  },
  "description": {
    "pt": "Ato de expressar preferência ou selecionar uma opção entre várias alternativas."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AssessAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "VoteAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "actionOption": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "actionOption",
      "title": {
        "en": "Action Option",
        "pt": "Opção de Ação",
        "es": "Opción de Acción",
        "it": "Opzione Azione",
        "de": "Aktionsoption",
        "fr": "Option d'Action"
      },
      "description": {
        "en": "A sub property of object. The options subject to this action.",
        "pt": "Uma subpropriedade de objeto. As opções sujeitas a esta ação.",
        "es": "Una subpropiedad de objeto. Las opciones sujetas a esta acción.",
        "it": "Una sotto-proprietà di oggetto. Le opzioni soggette a questa azione.",
        "de": "Eine Untereigenschaft von Objekt. Die dieser Aktion unterliegenden Optionen.",
        "fr": "Une sous-propriété d'objet. Les options soumises à cette action."
      },
      "pointer": {
        "target_entity": "Thing"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_VOTE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "VoteAction",
  "title": {
    "en": "Vote Action",
    "pt": "Ação de Votar",
    "es": "Acción de votar",
    "it": "Azione di votare",
    "de": "Abstimmungsaktion",
    "fr": "Action de vote"
  },
  "description": {
    "pt": "Ato de expressar uma escolha formal através de voto numa eleição ou decisão."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ChooseAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "candidate": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "candidate",
      "title": {
        "en": "Candidate",
        "pt": "Candidato",
        "es": "Candidato",
        "it": "Candidato",
        "de": "Kandidat",
        "fr": "Candidat"
      },
      "description": {
        "en": "A sub property of object. The candidate subject of this action.",
        "pt": "Uma subpropriedade de objeto. O candidato sujeito a esta ação.",
        "es": "Una subpropiedad de objeto. El candidato sujeto a esta acción.",
        "it": "Una sotto-proprietà di oggetto. Il candidato soggetto a questa azione.",
        "de": "Eine Untereigenschaft von Objekt. Der dieser Aktion unterliegende Kandidat.",
        "fr": "Une sous-propriété d'objet. Le candidat sujet de cette action."
      },
      "pointer": {
        "target_entity": "Person"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_IGNORE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "IgnoreAction",
  "title": {
    "en": "Ignore Action",
    "pt": "Ação de Ignorar",
    "es": "Acción de ignorar",
    "it": "Azione di ignorare",
    "de": "Ignorieraktion",
    "fr": "Action d'ignorer"
  },
  "description": {
    "pt": "Ato de desconsiderar intencionalmente um objeto, notificação ou proposta."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AssessAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_REACT_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ReactAction",
  "title": {
    "en": "React Action",
    "pt": "Ação de Reagir",
    "es": "Acción de reaccionar",
    "it": "Azione di reagire",
    "de": "Reaktionsaktion",
    "fr": "Action de réagir"
  },
  "description": {
    "pt": "Ato de reagir ou responder emocionalmente a um objeto, conteúdo ou acontecimento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AssessAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AgreeAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DisagreeAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DislikeAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "EndorseAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LikeAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "WantAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_AGREE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AgreeAction",
  "title": {
    "en": "Agree Action",
    "pt": "Ação de Concordar",
    "es": "Acción de acordar",
    "it": "Azione di concordare",
    "de": "Zustimmungsaktion",
    "fr": "Action d'accord"
  },
  "description": {
    "pt": "Ato de expressar concordância ou opinião favorável relativamente a uma afirmação ou proposta."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ReactAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DISAGREE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DisagreeAction",
  "title": {
    "en": "Disagree Action",
    "pt": "Ação de Discordar",
    "es": "Acción de discrepar",
    "it": "Azione di disaccordo",
    "de": "Ablehnungsaktion",
    "fr": "Action de désaccord"
  },
  "description": {
    "pt": "Ato de expressar discordância relativamente a uma opinião, proposta ou afirmação."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ReactAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DISLIKE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DislikeAction",
  "title": {
    "en": "Dislike Action",
    "pt": "Ação de Não Gostar",
    "es": "Acción de no gustar",
    "it": "Azione di non gradire",
    "de": "Nichtgefallen-Aktion",
    "fr": "Action de ne pas aimer"
  },
  "description": {
    "pt": "Ato de expressar sentimento negativo ou desagrado em relação a um objeto ou conteúdo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ReactAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ENDORSE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "EndorseAction",
  "title": {
    "en": "Endorse Action",
    "pt": "Ação de Apoiar",
    "es": "Acción de respaldar",
    "it": "Azione di sostenere",
    "de": "Befürwortungsaktion",
    "fr": "Action d'approbation"
  },
  "description": {
    "pt": "Ato de manifestar apoio público ou recomendação a uma pessoa, entidade ou causa."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ReactAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "endorsee": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "endorsee",
      "title": {
        "en": "Endorsee",
        "pt": "Apoiado",
        "es": "Persona Apoyada",
        "it": "Aggiudicatario",
        "de": "Unterstützter",
        "fr": "Soutenu"
      },
      "description": {
        "en": "A sub property of participant. The person/organization being supported.",
        "pt": "Uma subpropriedade de participante. A pessoa/organização que está sendo apoiada.",
        "es": "Una subpropiedad de participante. La persona/organización que está siendo apoyada.",
        "it": "Una sotto-proprietà di partecipante. La persona/organizzazione supportata.",
        "de": "Eine Untereigenschaft von Teilnehmer. Die unterstützte Person/Organisation.",
        "fr": "Une sous-propriété de participant. La personne/organisation soutenue."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "Organization"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_LIKE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LikeAction",
  "title": {
    "en": "Like Action",
    "pt": "Ação de Gostar",
    "es": "Acción de gustar",
    "it": "Azione di piacere",
    "de": "Gefallensaktion",
    "fr": "Action d'aimer"
  },
  "description": {
    "pt": "Ato de expressar apreço ou sentimento positivo relativamente a um conteúdo ou item."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ReactAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_WANT_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "WantAction",
  "title": {
    "en": "Want Action",
    "pt": "Ação de Querer",
    "es": "Acción de querer",
    "it": "Azione di volere",
    "de": "Wunschaktion",
    "fr": "Action de vouloir"
  },
  "description": {
    "pt": "Ato de manifestar desejo ou interesse em adquirir ou experimentar um objeto."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ReactAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_REVIEW_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ReviewAction",
  "title": {
    "en": "Review Action",
    "pt": "Ação de Revisar",
    "es": "Acción de revisar",
    "it": "Azione di revisione",
    "de": "Überprüfungsaktion",
    "fr": "Action de révision"
  },
  "description": {
    "pt": "Ato de elaborar e publicar uma crítica ou avaliação sobre um produto, obra ou serviço."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AssessAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "resultReview": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "resultReview",
      "title": {
        "en": "Result Review",
        "pt": "Revisão do Resultado",
        "es": "Revisión del Resultado",
        "it": "Revisione del Risultato",
        "de": "Ergebnisüberprüfung",
        "fr": "Examen du Résultat"
      },
      "description": {
        "en": "A sub property of result. The review that resulted in the performing of the action.",
        "pt": "Uma subpropriedade de resultado. A revisão que resultou na execução da ação.",
        "es": "Una subpropiedad de resultado. La revisión que resultó en la realización de la acción.",
        "it": "Una sotto-proprietà di risultato. La revisione che ha portato all'esecuzione dell'azione.",
        "de": "Eine Untereigenschaft des Ergebnisses. Die Überprüfung, die zur Durchführung der Aktion führte.",
        "fr": "Une sous-propriété de résultat. L'examen qui a abouti à l'exécution de l'action."
      },
      "pointer": {
        "target_entity": "Review"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CONSUME_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ConsumeAction",
  "title": {
    "en": "Consume Action",
    "pt": "Ação de Consumir",
    "es": "Acción de consumir",
    "it": "Azione di consumare",
    "de": "Konsumaktion",
    "fr": "Action de consommer"
  },
  "description": {
    "pt": "Ato de ingerir, utilizar ou fruir de um produto, serviço ou conteúdo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "DrinkAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "EatAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "InstallAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ListenAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PlayGameAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ReadAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "UseAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ViewAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "WatchAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "actionAccessibilityRequirement": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "actionAccessibilityRequirement",
      "title": {
        "en": "Action Accessibility Requirement",
        "pt": "Requisito de Acessibilidade da Ação",
        "es": "Requisito de Accesibilidad de la Acción",
        "it": "Requisito di Accessibilità dell'Azione",
        "de": "Anforderungan der Barrierefreiheit der Aktion",
        "fr": "Exigence d'Accessibilité de l'Action"
      },
      "description": {
        "en": "A set of requirements that must be fulfilled in order to perform an Action. If more than one value is specified, fulfilling one set of requirements will allow the Action to be performed.",
        "pt": "Um conjunto de requisitos que devem ser cumpridos para realizar uma Ação. Se mais de um valor for especificado, o cumprimento de um conjunto de requisitos permitirá que a Ação seja realizada.",
        "es": "Un conjunto de requisitos que deben cumplirse para realizar una Acción. Si se especifica más de un valor, el cumplimiento de un conjunto de requisitos permitirá que la Acción se realice.",
        "it": "Un insieme di requisiti che devono essere soddisfatti per eseguire un'Azione. Se viene specificato più di un valore, il soddisfacimento di un insieme di requisiti consentirà di eseguire l'Azione.",
        "de": "Eine Reihe von Anforderungen, die erfüllt werden müssen, um eine Aktion auszuführen. Wenn mehr als ein Wert angegeben ist, ermöglicht die Erfüllung eines Satzes von Anforderungen die Ausführung der Aktion.",
        "fr": "Un ensemble d'exigences qui doivent être remplies pour effectuer une Action. Si plusieurs valeurs sont spécifiées, l'accomplissement d'un ensemble d'exigences permettra d'effectuer l'Action."
      },
      "pointer": {
        "target_entity": "ActionAccessSpecification"
      }
    },
    "expectsAcceptanceOf": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "expectsAcceptanceOf",
      "title": {
        "en": "Expects Acceptance Of",
        "pt": "Espera Aceitação de",
        "es": "Espera Aceptación De",
        "it": "Attende Accettazione Di",
        "de": "Erwartet Annahme von",
        "fr": "Attend l'Acceptation de"
      },
      "description": {
        "en": "An Offer which must be accepted before the user can perform the Action. For example, the user may need to buy a movie before being able to watch it.",
        "pt": "Uma Oferta que deve ser aceita antes que o usuário possa realizar a Ação. Por exemplo, o usuário pode precisar comprar um filme antes de poder assisti-lo.",
        "es": "Una Oferta que debe ser aceptada antes de que el usuario pueda realizar la Acción. Por ejemplo, el usuario puede necesitar comprar una película antes de poder verla.",
        "it": "Un'Offerta che deve essere accettata prima che l'utente possa eseguire l'Azione. Ad esempio, l'utente potrebbe aver bisogno di acquistare un film prima di poterlo guardare.",
        "de": "Ein Angebot, das angenommen werden muss, bevor der Benutzer die Aktion ausführen kann. Zum Beispiel muss der Benutzer möglicherweise einen Film kaufen, bevor er ihn ansehen kann.",
        "fr": "Une Offre qui doit être acceptée avant que l'utilisateur puisse effectuer l'Action. Par exemple, l'utilisateur devra peut-être acheter un film avant de pouvoir le regarder."
      },
      "pointer": {
        "target_entity": "Offer"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DRINK_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DrinkAction",
  "title": {
    "en": "Drink Action",
    "pt": "Ação de Beber",
    "es": "Acción de beber",
    "it": "Azione di bere",
    "de": "Trinkaktion",
    "fr": "Action de boire"
  },
  "description": {
    "pt": "Ato de ingerir líquidos ou bebidas."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ConsumeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_EAT_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "EatAction",
  "title": {
    "en": "Eat Action",
    "pt": "Ação de Comer",
    "es": "Acción de comer",
    "it": "Azione di mangiare",
    "de": "Essensaktion",
    "fr": "Action de manger"
  },
  "description": {
    "pt": "Ato de ingerir alimentos sólidos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ConsumeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_INSTALL_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "InstallAction",
  "title": {
    "en": "Install Action",
    "pt": "Ação de Instalar",
    "es": "Acción de instalar",
    "it": "Azione di installare",
    "de": "Installationsaktion",
    "fr": "Action d'installation"
  },
  "description": {
    "pt": "Ato de instalar uma aplicação, componente de software ou equipamento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ConsumeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_LISTEN_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ListenAction",
  "title": {
    "en": "Listen Action",
    "pt": "Ação de Ouvir",
    "es": "Acción de escuchar",
    "it": "Azione di ascoltare",
    "de": "Hör-Aktion",
    "fr": "Action d'écoute"
  },
  "description": {
    "pt": "Ato de consumir conteúdo sonoro ou áudio através da audição."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ConsumeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PLAY_GAME_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PlayGameAction",
  "title": {
    "en": "Play Game Action",
    "pt": "Ação de Jogar",
    "es": "Acción de jugar",
    "it": "Azione di giocare",
    "de": "Spielaktion",
    "fr": "Action de jouer"
  },
  "description": {
    "pt": "Ato de jogar um videojogo ou jogo interativo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ConsumeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "gameAvailabilityType": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "gameAvailabilityType",
      "title": {
        "en": "Game Availability Type",
        "pt": "Tipo de Disponibilidade do Jogo",
        "es": "Tipo de Disponibilidad del Juego",
        "it": "Tipo di Disponibilità del Gioco",
        "de": "Spielverfügbarkeitstyp",
        "fr": "Type de Disponibilité du Jeu"
      },
      "description": {
        "en": "Indicates the availability type of the game content associated with this action, such as whether it is a full version or a demo.",
        "pt": "Indica o tipo de disponibilidade do conteúdo do jogo associado a esta ação, como se é uma versão completa ou uma demonstração.",
        "es": "Indica el tipo de disponibilidad del contenido del juego asociado a esta acción, como si es una versión completa o una demo.",
        "it": "Indica il tipo di disponibilità del contenuto del gioco associato a questa azione, ad esempio se si tratta di una versione completa o di una demo.",
        "de": "Gibt den Verfügbarkeitstyp des mit dieser Aktion verbundenen Spielinhalts an, z. B. ob es sich um eine Vollversion oder eine Demo handelt.",
        "fr": "Indique le type de disponibilité du contenu du jeu associé à cette action, par exemple s'il s'agit d'une version complète ou d'une démo."
      },
      "pointer": {
        "target_entity": "GameAvailabilityEnumeration"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_READ_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ReadAction",
  "title": {
    "en": "Read Action",
    "pt": "Ação de Ler",
    "es": "Acción de leer",
    "it": "Azione di leggere",
    "de": "Leseaktion",
    "fr": "Action de lire"
  },
  "description": {
    "pt": "Ato de ler e consumir conteúdo escrito."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ConsumeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_USE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "UseAction",
  "title": {
    "en": "Use Action",
    "pt": "Ação de Usar",
    "es": "Acción de usar",
    "it": "Azione di usare",
    "de": "Nutzungsaktion",
    "fr": "Action d'utiliser"
  },
  "description": {
    "pt": "Ato de utilizar ou aplicar um objeto ou ferramenta para cumprir uma finalidade."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ConsumeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "WearAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_WEAR_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "WearAction",
  "title": {
    "en": "Wear Action",
    "pt": "Ação de Usar",
    "es": "Acción de vestir",
    "it": "Azione di indossare",
    "de": "Trageaktion",
    "fr": "Action de porter"
  },
  "description": {
    "pt": "Ato de vestir ou usar vestuário, calçado ou acessórios."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "UseAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_VIEW_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ViewAction",
  "title": {
    "en": "View Action",
    "pt": "Ação de Ver",
    "es": "Acción de ver",
    "it": "Azione di visualizzare",
    "de": "Betrachtungsaktion",
    "fr": "Action de voir"
  },
  "description": {
    "pt": "Ato de visualizar conteúdo estático ou informativo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ConsumeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_WATCH_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "WatchAction",
  "title": {
    "en": "Watch Action",
    "pt": "Ação de Assistir",
    "es": "Acción de mirar",
    "it": "Azione di guardare",
    "de": "Beobachtungsaktion",
    "fr": "Action de regarder"
  },
  "description": {
    "pt": "Ato de assistir a conteúdo audiovisual ou a um espetáculo ao vivo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ConsumeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CONTROL_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ControlAction",
  "title": {
    "en": "Control Action",
    "pt": "Ação de Controlar",
    "es": "Acción de controlar",
    "it": "Azione di controllo",
    "de": "Kontrollaktion",
    "fr": "Action de contrôle"
  },
  "description": {
    "pt": "Ato de exercer controlo sobre o estado ou operação de um dispositivo ou aplicação."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ActivateAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "AuthenticateAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DeactivateAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LoginAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ResetPasswordAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ResumeAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SuspendAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ACTIVATE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ActivateAction",
  "title": {
    "en": "Activate Action",
    "pt": "Ação de Ativar",
    "es": "Acción de activar",
    "it": "Azione di attivare",
    "de": "Aktivierungsaktion",
    "fr": "Action d'activation"
  },
  "description": {
    "pt": "Ato de iniciar ou colocar em funcionamento um dispositivo, aplicação ou serviço."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ControlAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_AUTHENTICATE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AuthenticateAction",
  "title": {
    "en": "Authenticate Action",
    "pt": "Ação de Autenticar",
    "es": "Acción de autenticar",
    "it": "Azione di autenticare",
    "de": "Authentifizierungsaktion",
    "fr": "Action d'authentification"
  },
  "description": {
    "pt": "Ato de comprovar a identidade ou credenciais para aceder a um sistema ou recurso."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ControlAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DEACTIVATE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DeactivateAction",
  "title": {
    "en": "Deactivate Action",
    "pt": "Ação de Desativar",
    "es": "Acción de desactivar",
    "it": "Azione di disattivare",
    "de": "Deaktivierungsaktion",
    "fr": "Action de désactivation"
  },
  "description": {
    "pt": "Ato de desligar, interromper ou desativar um dispositivo, conta ou serviço."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ControlAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_LOGIN_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LoginAction",
  "title": {
    "en": "Login Action",
    "pt": "Ação de Login",
    "es": "Acción de iniciar sesión",
    "it": "Azione di login",
    "de": "Login-Aktion",
    "fr": "Action de connexion"
  },
  "description": {
    "pt": "Ato de iniciar sessão num sistema ou serviço mediante autenticação."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ControlAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_RESET_PASSWORD_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ResetPasswordAction",
  "title": {
    "en": "Reset Password Action",
    "pt": "Ação de Redefinir Senha",
    "es": "Acción de restablecer contraseña",
    "it": "Azione di reimpostare la password",
    "de": "Passwort zurücksetzen",
    "fr": "Action de réinitialisation de mot de passe"
  },
  "description": {
    "pt": "Ato de redefinir ou recuperar a palavra-passe de acesso a uma conta."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ControlAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_RESUME_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ResumeAction",
  "title": {
    "en": "Resume Action",
    "pt": "Ação de Retomar",
    "es": "Acción de reanudar",
    "it": "Azione di riprendere",
    "de": "Fortsetzungsaktion",
    "fr": "Action de reprendre"
  },
  "description": {
    "pt": "Ato de retomar uma aplicação, reprodução ou processo anteriormente suspenso."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ControlAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SUSPEND_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SuspendAction",
  "title": {
    "en": "Suspend Action",
    "pt": "Ação de Suspender",
    "es": "Acción de suspender",
    "it": "Azione di sospendere",
    "de": "Sperrungsaktion",
    "fr": "Action de suspendre"
  },
  "description": {
    "pt": "Ato de pausar ou suspender temporariamente a execução de um dispositivo ou serviço."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ControlAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CREATE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CreateAction",
  "title": {
    "en": "Create Action",
    "pt": "Ação de Criar",
    "es": "Acción de crear",
    "it": "Azione di creare",
    "de": "Erstellungsaktion",
    "fr": "Action de créer"
  },
  "description": {
    "pt": "Ato de conceber, produzir ou dar origem a um objeto ou obra a partir de materiais ou ideias."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CookAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DrawAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "FilmAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PaintAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PhotographAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "WriteAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_COOK_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CookAction",
  "title": {
    "en": "Cook Action",
    "pt": "Ação de Cozinhar",
    "es": "Acción de cocinar",
    "it": "Azione di cucinare",
    "de": "Kochaktion",
    "fr": "Action de cuisiner"
  },
  "description": {
    "pt": "Ato de preparar ou confecionar alimentos e refeições."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CreateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "foodEstablishment": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "foodEstablishment",
      "title": {
        "en": "Food Establishment",
        "pt": "Estabelecimento Alimentar",
        "es": "Establecimiento de Comida",
        "it": "Stabilimento Alimentare",
        "de": "Gastronomiebetrieb",
        "fr": "Établissement de Restauration"
      },
      "description": {
        "en": "A sub property of location. The specific food establishment where the action occurred.",
        "pt": "Uma subpropriedade de localização. O estabelecimento alimentar específico onde a ação ocorreu.",
        "es": "Una subpropiedad de ubicación. El establecimiento de comida específico donde ocurrió la acción.",
        "it": "Una sotto-proprietà di posizione. Lo specifico stabilimento alimentare dove si è svolta l'azione.",
        "de": "Eine Untereigenschaft des Standorts. Der spezifische Gastronomiebetrieb, in dem die Aktion stattfand.",
        "fr": "Une sous-propriété de lieu. L'établissement de restauration spécifique où l'action a eu lieu."
      },
      "pointer": {
        "target_entity": [
          "Place",
          "FoodEstablishment"
        ]
      }
    },
    "foodEvent": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "foodEvent",
      "title": {
        "en": "Food Event",
        "pt": "Evento Alimentar",
        "es": "Evento de Comida",
        "it": "Evento Alimentare",
        "de": "Food-Event",
        "fr": "Événement Culinaire"
      },
      "description": {
        "en": "A sub property of location. The specific food event where the action occurred.",
        "pt": "Uma subpropriedade de localização. O evento alimentar específico onde a ação ocorreu.",
        "es": "Una subpropiedad de ubicación. El evento de comida específico donde ocurrió la acción.",
        "it": "Una sotto-proprietà di posizione. Lo specifico evento alimentare dove si è svolta l'azione.",
        "de": "Eine Untereigenschaft des Standorts. Das spezifische Food-Event, bei dem die Aktion stattfand.",
        "fr": "Une sous-propriété de lieu. L'événement culinaire spécifique où l'action a eu lieu."
      },
      "pointer": {
        "target_entity": "FoodEvent"
      }
    },
    "recipe": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "recipe",
      "title": {
        "en": "Recipe",
        "pt": "Receita",
        "es": "Receta",
        "it": "Ricetta",
        "de": "Rezept",
        "fr": "Recette"
      },
      "description": {
        "en": "A sub property of instrument. The recipe/instructions used to perform the action.",
        "pt": "Uma subpropriedade de instrumento. A receita/instruções usadas para realizar a ação.",
        "es": "Una subpropiedad de instrumento. La receta/instrucciones utilizadas para realizar la acción.",
        "it": "Una sotto-proprietà di strumento. La ricetta/istruzioni usate per eseguire l'azione.",
        "de": "Eine Untereigenschaft des Instruments. Das Rezept/die Anweisungen, die zur Durchführung der Aktion verwendet wurden.",
        "fr": "Une sous-propriété d'instrument. La recette/instructions utilisées pour effectuer l'action."
      },
      "pointer": {
        "target_entity": "Recipe"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DRAW_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DrawAction",
  "title": {
    "en": "Draw Action",
    "pt": "Ação de Desenhar",
    "es": "Acción de dibujar",
    "it": "Azione di disegnare",
    "de": "Zeichenaktion",
    "fr": "Action de dessiner"
  },
  "description": {
    "pt": "Ato de criar uma representação visual usando traços, linhas ou técnicas de desenho."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CreateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_FILM_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "FilmAction",
  "title": {
    "en": "Film Action",
    "pt": "Ação de Filme",
    "es": "Acción de Película",
    "it": "Azione del Film",
    "de": "Film-Aktion",
    "fr": "Action de Film"
  },
  "description": {
    "pt": "Ato de captar imagens em movimento e som para produzir um filme ou vídeo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CreateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PAINT_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PaintAction",
  "title": {
    "en": "Paint Action",
    "pt": "Ação de Pintar",
    "es": "Acción de Pintar",
    "it": "Azione di Dipingere",
    "de": "Malen-Aktion",
    "fr": "Action de Peindre"
  },
  "description": {
    "pt": "Ato de criar uma pintura aplicando pigmentos ou técnicas pictóricas sobre uma superfície."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CreateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PHOTOGRAPH_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PhotographAction",
  "title": {
    "en": "Photograph Action",
    "pt": "Ação de Fotografar",
    "es": "Acción de Fotografiar",
    "it": "Azione di Fotografare",
    "de": "Fotografieren-Aktion",
    "fr": "Action de Photographier"
  },
  "description": {
    "pt": "Ato de captar fotografias de um objeto, pessoa ou cena."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CreateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_WRITE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "WriteAction",
  "title": {
    "en": "Write Action",
    "pt": "Ação de Escrever",
    "es": "Acción de Escribir",
    "it": "Azione di Scrivere",
    "de": "Schreiben-Aktion",
    "fr": "Action d'Écrire"
  },
  "description": {
    "pt": "Ato de redigir ou compor uma obra escrita ou texto."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CreateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "inLanguage": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "inLanguage",
      "title": {
        "en": "In Language",
        "pt": "Em Língua",
        "es": "En Idioma",
        "it": "In Lingua",
        "de": "In Sprache",
        "fr": "En Langue"
      },
      "description": {
        "en": "The language of the content or performance or used in an action. Please use one of the language codes from the IETF BCP 47 standard.",
        "pt": "A língua do conteúdo ou desempenho ou utilizada numa ação. Por favor, use um dos códigos de língua do padrão IETF BCP 47.",
        "es": "El idioma del contenido o la actuación o utilizado en una acción. Por favor, use uno de los códigos de idioma del estándar IETF BCP 47.",
        "it": "La lingua del contenuto o della performance o utilizzata in un'azione. Si prega di utilizzare uno dei codici linguistici dello standard IETF BCP 47.",
        "de": "Die Sprache des Inhalts oder der Aufführung oder die in einer Aktion verwendete Sprache. Bitte verwenden Sie einen der Sprachcodes aus dem IETF BCP 47 Standard.",
        "fr": "La langue du contenu ou de la performance ou utilisée dans une action. Veuillez utiliser l'un des codes de langue de la norme IETF BCP 47."
      },
      "pointer": {
        "target_entity": "Language"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_FIND_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "FindAction",
  "title": {
    "en": "Find Action",
    "pt": "Ação de Encontrar",
    "es": "Acción de Encontrar",
    "it": "Azione di Trovare",
    "de": "Finden-Aktion",
    "fr": "Action de Trouver"
  },
  "description": {
    "pt": "Ato de procurar e localizar um objeto, informação ou resultado."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CheckAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DiscoverAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TrackAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CHECK_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CheckAction",
  "title": {
    "en": "Check Action",
    "pt": "Ação de Verificar",
    "es": "Acción de Verificar",
    "it": "Azione di Controllare",
    "de": "Prüfen-Aktion",
    "fr": "Action de Vérifier"
  },
  "description": {
    "pt": "Ato de inspecionar, verificar ou confirmar o estado ou a validade de um objeto."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "FindAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DISCOVER_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DiscoverAction",
  "title": {
    "en": "Discover Action",
    "pt": "Ação de Descobrir",
    "es": "Acción de Descubrir",
    "it": "Azione di Scoprire",
    "de": "Entdecken-Aktion",
    "fr": "Action de Découvrir"
  },
  "description": {
    "pt": "Ato de descobrir ou encontrar pela primeira vez um objeto, facto ou informação."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "FindAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_TRACK_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TrackAction",
  "title": {
    "en": "Track Action",
    "pt": "Ação de Rastrear",
    "es": "Acción de Rastreo",
    "it": "Azione di Tracciare",
    "de": "Verfolgen-Aktion",
    "fr": "Action de Suivre"
  },
  "description": {
    "pt": "Ato de acompanhar o progresso, localização ou estado de entrega de um objeto."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "FindAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "deliveryMethod": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "deliveryMethod",
      "title": {
        "en": "Delivery Method",
        "pt": "Método de Entrega",
        "es": "Método de Entrega",
        "it": "Metodo di Consegna",
        "de": "Liefermethode",
        "fr": "Méthode de Livraison"
      },
      "description": {
        "en": "A sub property of instrument. The method of delivery.",
        "pt": "Uma subpropriedade de instrumento. O método de entrega.",
        "es": "Una subpropiedad de instrumento. El método de entrega.",
        "it": "Una sotto-proprietà di strumento. Il metodo di consegna.",
        "de": "Eine Untereigenschaft des Instruments. Die Liefermethode.",
        "fr": "Une sous-propriété d'instrument. Le mode de livraison."
      },
      "pointer": {
        "target_entity": "DeliveryMethod"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_INTERACT_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "InteractAction",
  "title": {
    "en": "Interact Action",
    "pt": "Ação de Interagir",
    "es": "Acción de Interactuar",
    "it": "Azione di Interagire",
    "de": "Interagieren-Aktion",
    "fr": "Action d'Interagir"
  },
  "description": {
    "pt": "Ato de interagir com outras pessoas, organizações ou sistemas."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BefriendAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "CommunicateAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "FollowAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "JoinAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LeaveAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MarryAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "RegisterAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SubscribeAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "UnRegisterAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_BEFRIEND_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BefriendAction",
  "title": {
    "en": "Befriend Action",
    "pt": "Ação de Fazer Amizade",
    "es": "Acción de Entablar Amistad",
    "it": "Azione di Fare Amicizia",
    "de": "Anfreunden-Aktion",
    "fr": "Action de Se Lier d'Amitié"
  },
  "description": {
    "pt": "Ato de estabelecer uma relação de amizade ou ligação social com outra pessoa."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "InteractAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_COMMUNICATE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CommunicateAction",
  "title": {
    "en": "Communicate Action",
    "pt": "Ação de Comunicar",
    "es": "Acción de Comunicar",
    "it": "Azione di Comunicare",
    "de": "Kommunizieren-Aktion",
    "fr": "Action de Communiquer"
  },
  "description": {
    "pt": "Ato de transmitir informação, mensagens ou ideias a um destinatário."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "InteractAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AskAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "CheckInAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "CheckOutAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "CommentAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "InformAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "InviteAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ReplyAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ShareAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "about": {
      "attribute_kind": [
        "association"
      ],
      "name": "about",
      "title": {
        "en": "About",
        "pt": "Sobre",
        "es": "Sobre",
        "it": "Informazioni",
        "de": "Über",
        "fr": "À propos"
      },
      "description": {
        "en": "The subject matter of an object.",
        "pt": "O assunto de um objeto.",
        "es": "El tema de un objeto.",
        "it": "L'argomento di un oggetto.",
        "de": "Das Thema eines Objekts.",
        "fr": "Le sujet d'un objet."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Thing",
            "counterpart_association_att": "subjectOf"
          }
        ]
      }
    },
    "inLanguage": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "inLanguage",
      "title": {
        "en": "In Language",
        "pt": "Em Língua",
        "es": "En Idioma",
        "it": "In Lingua",
        "de": "In Sprache",
        "fr": "En Langue"
      },
      "description": {
        "en": "The language of the content or performance or used in an action. Please use one of the language codes from the IETF BCP 47 standard.",
        "pt": "A língua do conteúdo ou desempenho ou utilizada numa ação. Por favor, use um dos códigos de língua do padrão IETF BCP 47.",
        "es": "El idioma del contenido o la actuación o utilizado en una acción. Por favor, use uno de los códigos de idioma del estándar IETF BCP 47.",
        "it": "La lingua del contenuto o della performance o utilizzata in un'azione. Si prega di utilizzare uno dei codici linguistici dello standard IETF BCP 47.",
        "de": "Die Sprache des Inhalts oder der Aufführung oder die in einer Aktion verwendete Sprache. Bitte verwenden Sie einen der Sprachcodes aus dem IETF BCP 47 Standard.",
        "fr": "La langue du contenu ou de la performance ou utilisée dans une action. Veuillez utiliser l'un des codes de langue de la norme IETF BCP 47."
      },
      "pointer": {
        "target_entity": "Language"
      }
    },
    "recipient": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "recipient",
      "title": {
        "en": "Recipient",
        "pt": "Recipiente",
        "es": "Destinatario",
        "it": "Destinatario",
        "de": "Empfänger",
        "fr": "Destinataire"
      },
      "description": {
        "en": "A sub property of participant. The participant who is at the receiving end of the action.",
        "pt": "Uma subpropriedade de participante. O participante que está no lado receptor da ação.",
        "es": "Una subpropiedad de participante. El participante que está en el extremo receptor de la acción.",
        "it": "Una sotto-proprietà di partecipante. Il partecipante all'estremità ricevente dell'azione.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der Teilnehmer, der am Empfangsende der Aktion steht.",
        "fr": "Une sous-propriété de participant. Le participant qui est à l'extrémité réceptrice de l'action."
      },
      "pointer": {
        "target_entity": [
          "ContactPoint",
          "Person",
          "Organization",
          "Audience"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ASK_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AskAction",
  "title": {
    "en": "Ask Action",
    "pt": "Ação de Perguntar",
    "es": "Acción de Preguntar",
    "it": "Azione di Chiedere",
    "de": "Fragen-Aktion",
    "fr": "Action de Demander"
  },
  "description": {
    "pt": "Ato de formular uma pergunta a um destinatário com o objetivo de obter uma resposta."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CommunicateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "question": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "question",
      "title": {
        "en": "Question",
        "pt": "Pergunta",
        "es": "Pregunta",
        "it": "Domanda",
        "de": "Frage",
        "fr": "Question"
      },
      "description": {
        "en": "A sub property of object. A question.",
        "pt": "Uma subpropriedade de objeto. Uma pergunta.",
        "es": "Una subpropiedad de objeto. Una pregunta.",
        "it": "Una sotto-proprietà di oggetto. Una domanda.",
        "de": "Eine Untereigenschaft von Objekt. Eine Frage.",
        "fr": "Une sous-propriété de l'objet. Une question."
      },
      "pointer": {
        "target_entity": "Question"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CHECK_IN_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CheckInAction",
  "title": {
    "en": "Check In Action",
    "pt": "Ação de Check In",
    "es": "Acción de Check-In",
    "it": "Azione di Check-in",
    "de": "Check-In-Aktion",
    "fr": "Action de Check-in"
  },
  "description": {
    "pt": "Ato de comunicar a chegada ou presença num local, voo ou alojamento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CommunicateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CHECK_OUT_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CheckOutAction",
  "title": {
    "en": "Check Out Action",
    "pt": "Ação de Check Out",
    "es": "Acción de Check-Out",
    "it": "Azione di Check-out",
    "de": "Check-Out-Aktion",
    "fr": "Action de Check-out"
  },
  "description": {
    "pt": "Ato de comunicar a saída ou encerramento de estadia num local ou alojamento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CommunicateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_COMMENT_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CommentAction",
  "title": {
    "en": "Comment Action",
    "pt": "Ação de Comentar",
    "es": "Acción de Comentar",
    "it": "Azione di Commentare",
    "de": "Kommentieren-Aktion",
    "fr": "Action de Commenter"
  },
  "description": {
    "pt": "Ato de produzir e publicar um comentário sobre um conteúdo ou tema."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CommunicateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "resultComment": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "resultComment",
      "title": {
        "en": "Result Comment",
        "pt": "Comentário do Resultado",
        "es": "Comentario del Resultado",
        "it": "Commento del Risultato",
        "de": "Ergebnis-Kommentar",
        "fr": "Commentaire du Résultat"
      },
      "description": {
        "en": "A sub property of result. The Comment created or sent as a result of this action.",
        "pt": "Uma subpropriedade de resultado. O Comentário criado ou enviado como resultado desta ação.",
        "es": "Una subpropiedad de resultado. El Comentario creado o enviado como resultado de esta acción.",
        "it": "Una sotto-proprietà di risultato. Il commento creato o inviato come risultato di questa azione.",
        "de": "Eine Untereigenschaft von Ergebnis. Der Kommentar, der als Ergebnis dieser Aktion erstellt oder gesendet wurde.",
        "fr": "Une sous-propriété de résultat. Le commentaire créé ou envoyé à la suite de cette action."
      },
      "pointer": {
        "target_entity": "Comment"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_INFORM_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "InformAction",
  "title": {
    "en": "Inform Action",
    "pt": "Ação de Informar",
    "es": "Acción de Informar",
    "it": "Azione di Informare",
    "de": "Informieren-Aktion",
    "fr": "Action d'Informer"
  },
  "description": {
    "pt": "Ato de transmitir informação ou notificar um destinatário sobre factos ou eventos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CommunicateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ConfirmAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "RsvpAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "event": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "event",
      "title": {
        "en": "Event",
        "pt": "Evento",
        "es": "Evento",
        "it": "Evento",
        "de": "Veranstaltung",
        "fr": "Événement"
      },
      "description": {
        "en": "Upcoming or past event associated with this place, organization, or action.",
        "pt": "Evento futuro ou passado associado a este lugar, organização ou ação.",
        "es": "Evento futuro o pasado asociado a este lugar, organización o acción.",
        "it": "Evento futuro o passato associato a questo luogo, organizzazione o azione.",
        "de": "Zukünftiges oder vergangenes Ereignis, das mit diesem Ort, dieser Organisation oder Aktion verbunden ist.",
        "fr": "Événement à venir ou passé associé à ce lieu, cette organisation ou cette action."
      },
      "pointer": {
        "target_entity": "Event"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CONFIRM_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ConfirmAction",
  "title": {
    "en": "Confirm Action",
    "pt": "Ação de Confirmar",
    "es": "Acción de Confirmar",
    "it": "Azione di Confermare",
    "de": "Bestätigen-Aktion",
    "fr": "Action de Confirmer"
  },
  "description": {
    "pt": "Ato de notificar ou validar que um evento, reserva ou ação está confirmado."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "InformAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_RSVP_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "RsvpAction",
  "title": {
    "en": "Rsvp Action",
    "pt": "Ação de RSVP",
    "es": "Acción de RSVP",
    "it": "Azione di RSVP",
    "de": "RSVP-Aktion",
    "fr": "Action de RSVP"
  },
  "description": {
    "pt": "Ato de confirmar ou recusar presença em resposta a um convite para um evento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "InformAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "additionalNumberOfGuests": {
      "attribute_kind": [
        "number"
      ],
      "name": "additionalNumberOfGuests",
      "title": {
        "en": "Additional Number Of Guests",
        "pt": "Número Adicional de Convidados",
        "es": "Número Adicional de Invitados",
        "it": "Numero Aggiuntivo di Ospiti",
        "de": "Zusätzliche Anzahl Gäste",
        "fr": "Nombre de Convives Supplémentaires"
      },
      "description": {
        "en": "If responding yes, the number of guests who will attend in addition to the invitee.",
        "pt": "Se a resposta for sim, o número de convidados que comparecerão além do convidado principal.",
        "es": "Si la respuesta es sí, el número de invitados que asistirán además del invitado.",
        "it": "Se la risposta è sì, il numero di ospiti che parteciperanno oltre all'invitato.",
        "de": "Wenn 'Ja' geantwortet wird, die Anzahl der Gäste, die zusätzlich zum Eingeladenen teilnehmen werden.",
        "fr": "Si la réponse est oui, le nombre de convives qui participeront en plus de l'invité."
      }
    },
    "comment": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "comment",
      "title": {
        "en": "Comment",
        "pt": "Comentário",
        "es": "Comentario",
        "it": "Commento",
        "de": "Kommentar",
        "fr": "Commentaire"
      },
      "description": {
        "en": "Comments, typically from users.",
        "pt": "Comentários, tipicamente de usuários.",
        "es": "Comentarios, típicamente de usuarios.",
        "it": "Commenti, tipicamente dagli utenti.",
        "de": "Kommentare, typischerweise von Benutzern.",
        "fr": "Commentaires, généralement des utilisateurs."
      },
      "pointer": {
        "target_entity": "Comment"
      }
    },
    "rsvpResponse": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "rsvpResponse",
      "title": {
        "en": "Rsvp Response",
        "pt": "Resposta do RSVP",
        "es": "Respuesta del RSVP",
        "it": "Risposta RSVP",
        "de": "RSVP-Antwort",
        "fr": "Réponse RSVP"
      },
      "description": {
        "en": "The response (yes, no, maybe) to the RSVP.",
        "pt": "A resposta (sim, não, talvez) ao RSVP.",
        "es": "La respuesta (sí, no, quizás) al RSVP.",
        "it": "La risposta (sì, no, forse) all'RSVP.",
        "de": "Die Antwort (ja, nein, vielleicht) auf die RSVP-Anfrage.",
        "fr": "La réponse (oui, non, peut-être) au RSVP."
      },
      "pointer": {
        "target_entity": "RsvpResponseType"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_INVITE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "InviteAction",
  "title": {
    "en": "Invite Action",
    "pt": "Ação de Convidar",
    "es": "Acción de Invitar",
    "it": "Azione di Invitare",
    "de": "Einladen-Aktion",
    "fr": "Action d'Inviter"
  },
  "description": {
    "pt": "Ato de convidar um destinatário a participar num evento, grupo ou atividade."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CommunicateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "event": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "event",
      "title": {
        "en": "Event",
        "pt": "Evento",
        "es": "Evento",
        "it": "Evento",
        "de": "Veranstaltung",
        "fr": "Événement"
      },
      "description": {
        "en": "Upcoming or past event associated with this place, organization, or action.",
        "pt": "Evento futuro ou passado associado a este lugar, organização ou ação.",
        "es": "Evento futuro o pasado asociado a este lugar, organización o acción.",
        "it": "Evento futuro o passato associato a questo luogo, organizzazione o azione.",
        "de": "Zukünftiges oder vergangenes Ereignis, das mit diesem Ort, dieser Organisation oder Aktion verbunden ist.",
        "fr": "Événement à venir ou passé associé à ce lieu, cette organisation ou cette action."
      },
      "pointer": {
        "target_entity": "Event"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_REPLY_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ReplyAction",
  "title": {
    "en": "Reply Action",
    "pt": "Ação de Responder",
    "es": "Acción de Responder",
    "it": "Azione di Rispondere",
    "de": "Antworten-Aktion",
    "fr": "Action de Répondre"
  },
  "description": {
    "pt": "Ato de responder a uma mensagem, pergunta ou comentário recebido."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CommunicateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "resultComment": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "resultComment",
      "title": {
        "en": "Result Comment",
        "pt": "Comentário do Resultado",
        "es": "Comentario del Resultado",
        "it": "Commento del Risultato",
        "de": "Ergebnis-Kommentar",
        "fr": "Commentaire du Résultat"
      },
      "description": {
        "en": "A sub property of result. The Comment created or sent as a result of this action.",
        "pt": "Uma subpropriedade de resultado. O Comentário criado ou enviado como resultado desta ação.",
        "es": "Una subpropiedad de resultado. El Comentario creado o enviado como resultado de esta acción.",
        "it": "Una sotto-proprietà di risultato. Il commento creato o inviato come risultato di questa azione.",
        "de": "Eine Untereigenschaft von Ergebnis. Der Kommentar, der als Ergebnis dieser Aktion erstellt oder gesendet wurde.",
        "fr": "Une sous-propriété de résultat. Le commentaire créé ou envoyé à la suite de cette action."
      },
      "pointer": {
        "target_entity": "Comment"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SHARE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ShareAction",
  "title": {
    "en": "Share Action",
    "pt": "Ação de Compartilhar",
    "es": "Acción de Compartir",
    "it": "Azione di Condividere",
    "de": "Teilen-Aktion",
    "fr": "Action de Partager"
  },
  "description": {
    "pt": "Ato de partilhar conteúdo, informação ou um objeto com outras pessoas."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CommunicateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_FOLLOW_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "FollowAction",
  "title": {
    "en": "Follow Action",
    "pt": "Ação de Seguir",
    "es": "Acción de Seguir",
    "it": "Azione di Seguire",
    "de": "Folgen-Aktion",
    "fr": "Action de Suivre"
  },
  "description": {
    "pt": "Ato de acompanhar regularmente atualizações, publicações ou atividades de outra entidade."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "InteractAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "followee": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "followee",
      "title": {
        "en": "Followee",
        "pt": "Seguido",
        "es": "Seguido",
        "it": "Seguito",
        "de": "Gefolgte Person",
        "fr": "Suivi"
      },
      "description": {
        "en": "A sub property of object. The person or organization being followed.",
        "pt": "Uma subpropriedade de objeto. A pessoa ou organização que está sendo seguida.",
        "es": "Una subpropiedad de objeto. La persona u organización que está siendo seguida.",
        "it": "Una sotto-proprietà di oggetto. La persona o organizzazione seguita.",
        "de": "Eine Untereigenschaft von Objekt. Die gefolgte Person oder Organisation.",
        "fr": "Une sous-propriété de l'objet. La personne ou l'organisation suivie."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "Organization"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_JOIN_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "JoinAction",
  "title": {
    "en": "Join Action",
    "pt": "Ação de Juntar",
    "es": "Acción de Unirse",
    "it": "Azione di Unirsi",
    "de": "Beitreten-Aktion",
    "fr": "Action de Rejoindre"
  },
  "description": {
    "pt": "Ato de aderir ou juntar-se a um evento, grupo ou comunidade."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "InteractAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "event": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "event",
      "title": {
        "en": "Event",
        "pt": "Evento",
        "es": "Evento",
        "it": "Evento",
        "de": "Veranstaltung",
        "fr": "Événement"
      },
      "description": {
        "en": "Upcoming or past event associated with this place, organization, or action.",
        "pt": "Evento futuro ou passado associado a este lugar, organização ou ação.",
        "es": "Evento futuro o pasado asociado a este lugar, organización o acción.",
        "it": "Evento futuro o passato associato a questo luogo, organizzazione o azione.",
        "de": "Zukünftiges oder vergangenes Ereignis, das mit diesem Ort, dieser Organisation oder Aktion verbunden ist.",
        "fr": "Événement à venir ou passé associé à ce lieu, cette organisation ou cette action."
      },
      "pointer": {
        "target_entity": "Event"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_LEAVE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LeaveAction",
  "title": {
    "en": "Leave Action",
    "pt": "Ação de Sair",
    "es": "Acción de Salir",
    "it": "Azione di Lasciare",
    "de": "Verlassen-Aktion",
    "fr": "Action de Quitter"
  },
  "description": {
    "pt": "Ato de abandonar ou sair de um evento, grupo ou local."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "InteractAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "event": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "event",
      "title": {
        "en": "Event",
        "pt": "Evento",
        "es": "Evento",
        "it": "Evento",
        "de": "Veranstaltung",
        "fr": "Événement"
      },
      "description": {
        "en": "Upcoming or past event associated with this place, organization, or action.",
        "pt": "Evento futuro ou passado associado a este lugar, organização ou ação.",
        "es": "Evento futuro o pasado asociado a este lugar, organización o acción.",
        "it": "Evento futuro o passato associato a questo luogo, organizzazione o azione.",
        "de": "Zukünftiges oder vergangenes Ereignis, das mit diesem Ort, dieser Organisation oder Aktion verbunden ist.",
        "fr": "Événement à venir ou passé associé à ce lieu, cette organisation ou cette action."
      },
      "pointer": {
        "target_entity": "Event"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MARRY_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MarryAction",
  "title": {
    "en": "Marry Action",
    "pt": "Ação de Casar",
    "es": "Acción de Casarse",
    "it": "Azione di Sposarsi",
    "de": "Heiraten-Aktion",
    "fr": "Action de Se Marier"
  },
  "description": {
    "pt": "Ato de contrair matrimónio ou casamento com outra pessoa."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "InteractAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_REGISTER_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "RegisterAction",
  "title": {
    "en": "Register Action",
    "pt": "Ação de Registrar",
    "es": "Acción de Registrarse",
    "it": "Azione di Registrarsi",
    "de": "Registrieren-Aktion",
    "fr": "Action de S'inscrire"
  },
  "description": {
    "pt": "Ato de inscrever-se ou efetuar registo num serviço, evento ou comunidade."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "InteractAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SUBSCRIBE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SubscribeAction",
  "title": {
    "en": "Subscribe Action",
    "pt": "Ação de Assinar",
    "es": "Acción de Suscribirse",
    "it": "Azione di Iscriversi",
    "de": "Abonnieren-Aktion",
    "fr": "Action de S'abonner"
  },
  "description": {
    "pt": "Ato de subscrever atualizações, publicações ou um serviço recorrente."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "InteractAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_UN_REGISTER_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "UnRegisterAction",
  "title": {
    "en": "Un Register Action",
    "pt": "Ação de Cancelar Registro",
    "es": "Acción de Cancelar Registro",
    "it": "Azione di Annullare la Registrazione",
    "de": "Abmelden-Aktion",
    "fr": "Action de Se Désinscrire"
  },
  "description": {
    "pt": "Ato de cancelar a inscrição ou remover o registo de um serviço, evento ou comunidade."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "InteractAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MOVE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MoveAction",
  "title": {
    "en": "Move Action",
    "pt": "Ação de Mover",
    "es": "Acción de Mover",
    "it": "Azione di Spostare",
    "de": "Bewegen-Aktion",
    "fr": "Action de Déplacer"
  },
  "description": {
    "pt": "Ato de deslocar-se ou movimentar algo de um local para outro."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ArriveAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DepartAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TravelAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "fromLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "fromLocation",
      "title": {
        "en": "From Location",
        "pt": "De Localização",
        "es": "Desde la Ubicación",
        "it": "Da Luogo",
        "de": "Von Ort",
        "fr": "De l'emplacement"
      },
      "description": {
        "en": "A sub property of location. The original location of the object or the agent before the action.",
        "pt": "Uma subpropriedade de localização. A localização original do objeto ou do agente antes da ação.",
        "es": "Una subpropiedad de ubicación. La ubicación original del objeto o del agente antes de la acción.",
        "it": "Una sotto-proprietà di posizione. La posizione originale dell'oggetto o dell'agente prima dell'azione.",
        "de": "Eine Untereigenschaft von Ort. Der ursprüngliche Ort des Objekts oder des Akteurs vor der Aktion.",
        "fr": "Une sous-propriété de l'emplacement. L'emplacement d'origine de l'objet ou de l'agent avant l'action."
      },
      "pointer": {
        "target_entity": "Place"
      }
    },
    "toLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "toLocation",
      "title": {
        "en": "To Location",
        "pt": "Para Localização",
        "es": "Hacia la Ubicación",
        "it": "A Luogo",
        "de": "Zu Ort",
        "fr": "À l'emplacement"
      },
      "description": {
        "en": "A sub property of location. The final location of the object or the agent after the action.",
        "pt": "Uma subpropriedade de localização. A localização final do objeto ou do agente após a ação.",
        "es": "Una subpropiedad de ubicación. La ubicación final del objeto o del agente después de la acción.",
        "it": "Una sotto-proprietà di posizione. La posizione finale dell'oggetto o dell'agente dopo l'azione.",
        "de": "Eine Untereigenschaft von Ort. Der Endort des Objekts oder des Akteurs nach der Aktion.",
        "fr": "Une sous-propriété de l'emplacement. L'emplacement final de l'objet ou de l'agent après l'action."
      },
      "pointer": {
        "target_entity": "Place"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ARRIVE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ArriveAction",
  "title": {
    "en": "Arrive Action",
    "pt": "Ação de Chegar",
    "es": "Acción de Llegar",
    "it": "Azione di Arrivare",
    "de": "Ankommen-Aktion",
    "fr": "Action d'Arriver"
  },
  "description": {
    "pt": "Ato de chegar a um destino após uma deslocação a partir de um ponto de origem."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MoveAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DEPART_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DepartAction",
  "title": {
    "en": "Depart Action",
    "pt": "Ação de Partir",
    "es": "Acción de Partir",
    "it": "Azione di Partire",
    "de": "Abfahren-Aktion",
    "fr": "Action de Partir"
  },
  "description": {
    "pt": "Ato de partir de um local de origem em direção a um destino."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MoveAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_TRAVEL_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TravelAction",
  "title": {
    "en": "Travel Action",
    "pt": "Ação de Viajar",
    "es": "Acción de Viajar",
    "it": "Azione di Viaggiare",
    "de": "Reisen-Aktion",
    "fr": "Action de Voyager"
  },
  "description": {
    "pt": "Ato de viajar de uma origem para um destino através de um meio de transporte ou percurso."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MoveAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "distance": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "distance",
      "title": {
        "en": "Distance",
        "pt": "Distância",
        "es": "Distancia",
        "it": "Distanza",
        "de": "Entfernung",
        "fr": "Distance"
      },
      "description": {
        "en": "The distance travelled, e.g. exercising or travelling.",
        "pt": "A distância percorrida, por exemplo, durante exercícios ou viagens.",
        "es": "La distancia recorrida, por ejemplo, al hacer ejercicio o viajar.",
        "it": "La distanza percorsa, ad esempio durante l'esercizio fisico o il viaggio.",
        "de": "Die zurückgelegte Strecke, z.B. beim Sport oder Reisen.",
        "fr": "La distance parcourue, par exemple lors d'un exercice ou d'un voyage."
      },
      "pointer": {
        "target_entity": "Distance"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ORGANIZE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "OrganizeAction",
  "title": {
    "en": "Organize Action",
    "pt": "Ação de Organizar",
    "es": "Acción de Organizar",
    "it": "Azione di Organizzare",
    "de": "Organisieren-Aktion",
    "fr": "Action d'Organiser"
  },
  "description": {
    "pt": "Ato de manipular, estruturar ou coordenar objetos, tarefas ou eventos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AllocateAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ApplyAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "BookmarkAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PlanAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ALLOCATE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AllocateAction",
  "title": {
    "en": "Allocate Action",
    "pt": "Ação de Alocar",
    "es": "Acción de Asignar",
    "it": "Azione di Assegnare",
    "de": "Zuweisen-Aktion",
    "fr": "Action d'Attribuer"
  },
  "description": {
    "pt": "Ato de organizar tarefas ou recursos atribuindo-os a participantes ou finalidades."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "OrganizeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AcceptAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "AssignAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "AuthorizeAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "RejectAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ACCEPT_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AcceptAction",
  "title": {
    "en": "Accept Action",
    "pt": "Ação de Aceitar",
    "es": "Acción de Aceptar",
    "it": "Azione di Accettare",
    "de": "Akzeptieren-Aktion",
    "fr": "Action d'Accepter"
  },
  "description": {
    "pt": "Ato de aceitar ou comprometer-se a aceitar um objeto, oferta ou convite proposto por alguém."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AllocateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ASSIGN_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AssignAction",
  "title": {
    "en": "Assign Action",
    "pt": "Ação de Atribuir",
    "es": "Acción de Asignar",
    "it": "Azione di Assegnare",
    "de": "Zuweisen-Aktion",
    "fr": "Action d'Assigner"
  },
  "description": {
    "pt": "Ato de atribuir ou alocar uma tarefa, responsabilidade ou recurso a um destinatário."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AllocateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_AUTHORIZE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AuthorizeAction",
  "title": {
    "en": "Authorize Action",
    "pt": "Ação de Autorizar",
    "es": "Acción de Autorizar",
    "it": "Azione di Autorizzare",
    "de": "Autorisieren-Aktion",
    "fr": "Action d'Autoriser"
  },
  "description": {
    "pt": "Ato de conceder permissão ou autorização formal a um destinatário para executar algo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AllocateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "recipient": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "recipient",
      "title": {
        "en": "Recipient",
        "pt": "Recipiente",
        "es": "Destinatario",
        "it": "Destinatario",
        "de": "Empfänger",
        "fr": "Destinataire"
      },
      "description": {
        "en": "A sub property of participant. The participant who is at the receiving end of the action.",
        "pt": "Uma subpropriedade de participante. O participante que está no lado receptor da ação.",
        "es": "Una subpropiedad de participante. El participante que está en el extremo receptor de la acción.",
        "it": "Una sotto-proprietà di partecipante. Il partecipante all'estremità ricevente dell'azione.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der Teilnehmer, der am Empfangsende der Aktion steht.",
        "fr": "Une sous-propriété de participant. Le participant qui est à l'extrémité réceptrice de l'action."
      },
      "pointer": {
        "target_entity": [
          "ContactPoint",
          "Person",
          "Organization",
          "Audience"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_REJECT_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "RejectAction",
  "title": {
    "en": "Reject Action",
    "pt": "Ação de Rejeitar",
    "es": "Acción de Rechazar",
    "it": "Azione di Rifiutare",
    "de": "Ablehnen-Aktion",
    "fr": "Action de Rejeter"
  },
  "description": {
    "pt": "Ato de recusar uma proposta, convite, candidatura ou objeto."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AllocateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_APPLY_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ApplyAction",
  "title": {
    "en": "Apply Action",
    "pt": "Ação de Aplicar",
    "es": "Acción de Aplicar",
    "it": "Azione di Applicare",
    "de": "Anwenden-Aktion",
    "fr": "Action d'Appliquer"
  },
  "description": {
    "pt": "Ato de apresentar candidatura ou registo junto de uma organização para obter acesso ou participação."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "OrganizeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_BOOKMARK_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BookmarkAction",
  "title": {
    "en": "Bookmark Action",
    "pt": "Ação de Marcar",
    "es": "Acción de Marcar",
    "it": "Azione di Aggiungere ai Preferiti",
    "de": "Lesezeichen-Aktion",
    "fr": "Action de Marquer"
  },
  "description": {
    "pt": "Ato de guardar ou marcar um recurso ou conteúdo para fácil consulta posterior."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "OrganizeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PLAN_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PlanAction",
  "title": {
    "en": "Plan Action",
    "pt": "Plano de Ação",
    "es": "Plan de Acción",
    "it": "Piano d'azione",
    "de": "Aktionsplan",
    "fr": "Plan d'action"
  },
  "description": {
    "pt": "Ato de planear, agendar ou preparar a realização futura de uma atividade ou evento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "OrganizeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CancelAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ReserveAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ScheduleAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "scheduledTime": {
      "attribute_kind": [
        "date",
        "datetime"
      ],
      "name": "scheduledTime",
      "title": {
        "en": "Scheduled Time",
        "pt": "Tempo Programado",
        "es": "Tiempo Programado",
        "it": "Tempo Programmato",
        "de": "Geplante Zeit",
        "fr": "Heure Programmée"
      },
      "description": {
        "en": "The time the object is scheduled to.",
        "pt": "O tempo para o qual o objeto está programado.",
        "es": "El tiempo para el que el objeto está programado.",
        "it": "L'ora in cui l'oggetto è programmato.",
        "de": "Die Zeit, für die das Objekt geplant ist.",
        "fr": "L'heure à laquelle l'objet est programmé."
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CANCEL_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CancelAction",
  "title": {
    "en": "Cancel Action",
    "pt": "Ação de Cancelamento",
    "es": "Acción de Cancelar",
    "it": "Annulla Azione",
    "de": "Aktion abbrechen",
    "fr": "Action d'annulation"
  },
  "description": {
    "pt": "Ato de anular ou desistir de um plano, reserva ou compromisso previamente estabelecido."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "PlanAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_RESERVE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ReserveAction",
  "title": {
    "en": "Reserve Action",
    "pt": "Ação de Reserva",
    "es": "Acción de Reserva",
    "it": "Azione di Riserva",
    "de": "Aktion reservieren",
    "fr": "Action de réservation"
  },
  "description": {
    "pt": "Ato de efetuar uma reserva prévia de um serviço, bilhete, mesa ou alojamento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "PlanAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SCHEDULE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ScheduleAction",
  "title": {
    "en": "Schedule Action",
    "pt": "Ação de Agendamento",
    "es": "Acción de Programar",
    "it": "Azione di Pianificazione",
    "de": "Aktion planen",
    "fr": "Action de planification"
  },
  "description": {
    "pt": "Ato de agendar ou marcar a realização futura de uma tarefa, reunião ou evento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "PlanAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PLAY_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PlayAction",
  "title": {
    "en": "Play Action",
    "pt": "Ação de Reprodução",
    "es": "Reproducir Acción",
    "it": "Azione di gioco",
    "de": "Aktion abspielen",
    "fr": "Action de jeu"
  },
  "description": {
    "pt": "Ato de jogar, praticar desporto ou participar em atividades recreativas ou performativas."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ExerciseAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PerformAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "audience": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "audience",
      "title": {
        "en": "Audience",
        "pt": "Público",
        "es": "Audiencia",
        "it": "Pubblico",
        "de": "Zielgruppe",
        "fr": "Audience"
      },
      "description": {
        "en": "An intended audience, i.e. a group for whom something was created.",
        "pt": "Um público-alvo, ou seja, um grupo para o qual algo foi criado.",
        "es": "Una audiencia prevista, es decir, un grupo para el que se creó algo.",
        "it": "Un pubblico di destinazione, cioè un gruppo per il quale è stato creato qualcosa.",
        "de": "Eine beabsichtigte Zielgruppe, d.h. eine Gruppe, für die etwas erstellt wurde.",
        "fr": "Un public visé, c'est-à-dire un groupe pour lequel quelque chose a été créé."
      },
      "pointer": {
        "target_entity": "Audience"
      }
    },
    "event": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "event",
      "title": {
        "en": "Event",
        "pt": "Evento",
        "es": "Evento",
        "it": "Evento",
        "de": "Veranstaltung",
        "fr": "Événement"
      },
      "description": {
        "en": "Upcoming or past event associated with this place, organization, or action.",
        "pt": "Evento futuro ou passado associado a este lugar, organização ou ação.",
        "es": "Evento futuro o pasado asociado a este lugar, organización o acción.",
        "it": "Evento futuro o passato associato a questo luogo, organizzazione o azione.",
        "de": "Zukünftiges oder vergangenes Ereignis, das mit diesem Ort, dieser Organisation oder Aktion verbunden ist.",
        "fr": "Événement à venir ou passé associé à ce lieu, cette organisation ou cette action."
      },
      "pointer": {
        "target_entity": "Event"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_EXERCISE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ExerciseAction",
  "title": {
    "en": "Exercise Action",
    "pt": "Ação de Exercício",
    "es": "Aktion de Ejercicio",
    "it": "Azione di esercizio",
    "de": "Übungsaktion",
    "fr": "Action d'exercice"
  },
  "description": {
    "pt": "Ato de realizar exercício físico ou atividade desportiva para saúde ou recreio."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "PlayAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "exerciseType": {
      "attribute_kind": [
        "text"
      ],
      "name": "exerciseType",
      "title": {
        "en": "Exercise Type",
        "pt": "Tipo de Exercício",
        "es": "Tipo de Ejercicio",
        "it": "Tipo di Esercizio",
        "de": "Übungstyp",
        "fr": "Type d'Exercice"
      },
      "description": {
        "en": "Type(s) of exercise or activity, such as strength training, flexibility training, aerobics, cardiac rehabilitation, etc.",
        "pt": "Tipo(s) de exercício ou atividade, como treinamento de força, treinamento de flexibilidade, aeróbica, reabilitação cardíaca, etc.",
        "es": "Tipo(s) de ejercicio o actividad, como entrenamiento de fuerza, entrenamiento de flexibilidad, aeróbicos, rehabilitación cardíaca, etc.",
        "it": "Tipo(i) di esercizio o attività, come allenamento della forza, allenamento della flessibilità, aerobica, riabilitazione cardiaca, ecc.",
        "de": "Art(en) von Übungen oder Aktivitäten, wie Krafttraining, Flexibilitätstraining, Aerobic, Herzrehabilitation usw.",
        "fr": "Type(s) d'exercice ou d'activité, tels que l'entraînement en force, l'entraînement en flexibilité, l'aérobic, la réadaptation cardiaque, etc."
      }
    },
    "distance": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "distance",
      "title": {
        "en": "Distance",
        "pt": "Distância",
        "es": "Distancia",
        "it": "Distanza",
        "de": "Entfernung",
        "fr": "Distance"
      },
      "description": {
        "en": "The distance travelled, e.g. exercising or travelling.",
        "pt": "A distância percorrida, por exemplo, durante exercícios ou viagens.",
        "es": "La distancia recorrida, por ejemplo, al hacer ejercicio o viajar.",
        "it": "La distanza percorsa, ad esempio durante l'esercizio fisico o il viaggio.",
        "de": "Die zurückgelegte Strecke, z.B. beim Sport oder Reisen.",
        "fr": "La distance parcourue, par exemple lors d'un exercice ou d'un voyage."
      },
      "pointer": {
        "target_entity": "Distance"
      }
    },
    "diet": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "diet",
      "title": {
        "en": "Diet",
        "pt": "Dieta",
        "es": "Dieta",
        "it": "Dieta",
        "de": "Diät",
        "fr": "Régime"
      },
      "description": {
        "en": "A sub property of instrument. The diet used in this action.",
        "pt": "Uma subpropriedade de instrumento. A dieta usada nesta ação.",
        "es": "Una subpropiedad de instrumento. La dieta utilizada en esta acción.",
        "it": "Una sotto-proprietà di strumento. La dieta utilizzata in questa azione.",
        "de": "Eine Untereigenschaft von Instrument. Die in dieser Aktion verwendete Diät.",
        "fr": "Une sous-propriété de l'instrument. Le régime alimentaire utilisé dans cette action."
      },
      "pointer": {
        "target_entity": "Diet"
      }
    },
    "exerciseCourse": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "exerciseCourse",
      "title": {
        "en": "Exercise Course",
        "pt": "Curso de Exercício",
        "es": "Curso de Ejercicio",
        "it": "Corso di Esercizio",
        "de": "Übungskurs",
        "fr": "Parcours d'Exercice"
      },
      "description": {
        "en": "A sub property of location. The course where this action was taken.",
        "pt": "Uma subpropriedade de localização. O curso onde esta ação foi realizada.",
        "es": "Una subpropiedad de ubicación. El curso donde se realizó esta acción.",
        "it": "Una sotto-proprietà di posizione. Il percorso su cui è stata intrapresa questa azione.",
        "de": "Eine Untereigenschaft von Ort. Der Kurs, auf dem diese Aktion durchgeführt wurde.",
        "fr": "Une sous-propriété de l'emplacement. Le parcours où cette action a été effectuée."
      },
      "pointer": {
        "target_entity": "Place"
      }
    },
    "exercisePlan": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "exercisePlan",
      "title": {
        "en": "Exercise Plan",
        "pt": "Plano de Exercício",
        "es": "Plan de Ejercicio",
        "it": "Piano di Esercizio",
        "de": "Trainingsplan",
        "fr": "Plan d'Exercice"
      },
      "description": {
        "en": "A sub property of instrument. The exercise plan used on this action.",
        "pt": "Uma subpropriedade de instrumento. O plano de exercício utilizado nesta ação.",
        "es": "Una subpropiedad de instrumento. El plan de ejercicio utilizado en esta acción.",
        "it": "Una sotto-proprietà dello strumento. Il piano di esercizio utilizzato in questa azione.",
        "de": "Eine Untereigenschaft von Instrument. Der Übungsplan, der bei dieser Aktion verwendet wurde.",
        "fr": "Une sous-propriété d'instrument. Le plan d'exercice utilisé lors de cette action."
      },
      "pointer": {
        "target_entity": "ExercisePlan"
      }
    },
    "exerciseRelatedDiet": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "exerciseRelatedDiet",
      "title": {
        "en": "Exercise Related Diet",
        "pt": "Dieta Relacionada ao Exercício",
        "es": "Dieta Relacionada con el Ejercicio",
        "it": "Dieta Legata all'Esercizio",
        "de": "Sportbezogene Diät",
        "fr": "Régime Lié à l'Exercice"
      },
      "description": {
        "en": "A sub property of instrument. The diet used in this action.",
        "pt": "Uma subpropriedade de instrumento. A dieta usada nesta ação.",
        "es": "Una subpropiedad de instrumento. La dieta utilizada en esta acción.",
        "it": "Una sotto-proprietà di strumento. La dieta utilizzata in questa azione.",
        "de": "Eine Untereigenschaft von Instrument. Die in dieser Aktion verwendete Diät.",
        "fr": "Une sous-propriété de l'instrument. Le régime alimentaire utilisé dans cette action."
      },
      "pointer": {
        "target_entity": "Diet"
      }
    },
    "fromLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "fromLocation",
      "title": {
        "en": "From Location",
        "pt": "De Localização",
        "es": "Desde la Ubicación",
        "it": "Da Luogo",
        "de": "Von Ort",
        "fr": "De l'emplacement"
      },
      "description": {
        "en": "A sub property of location. The original location of the object or the agent before the action.",
        "pt": "Uma subpropriedade de localização. A localização original do objeto ou do agente antes da ação.",
        "es": "Una subpropiedad de ubicación. La ubicación original del objeto o del agente antes de la acción.",
        "it": "Una sotto-proprietà di posizione. La posizione originale dell'oggetto o dell'agente prima dell'azione.",
        "de": "Eine Untereigenschaft von Ort. Der ursprüngliche Ort des Objekts oder des Akteurs vor der Aktion.",
        "fr": "Une sous-propriété de l'emplacement. L'emplacement d'origine de l'objet ou de l'agent avant l'action."
      },
      "pointer": {
        "target_entity": "Place"
      }
    },
    "opponent": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "opponent",
      "title": {
        "en": "Opponent",
        "pt": "Oponente",
        "es": "Oponente",
        "it": "Avversario",
        "de": "Gegner",
        "fr": "Adversaire"
      },
      "description": {
        "en": "A sub property of participant. The opponent on this action.",
        "pt": "Uma subpropriedade de participante. O oponente nesta ação.",
        "es": "Una subpropiedad de participante. El oponente en esta acción.",
        "it": "Una sotto-proprietà di partecipante. L'avversario in questa azione.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der Gegner bei dieser Aktion.",
        "fr": "Une sous-propriété de participant. L'adversaire dans cette action."
      },
      "pointer": {
        "target_entity": "Person"
      }
    },
    "sportsActivityLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "sportsActivityLocation",
      "title": {
        "en": "Sports Activity Location",
        "pt": "Local de Atividade Desportiva",
        "es": "Ubicación de Actividad Deportiva",
        "it": "Luogo dell'Attività Sportiva",
        "de": "Sportaktivitätsort",
        "fr": "Lieu de l'Activité Sportive"
      },
      "description": {
        "en": "A sub property of location. The sports activity location where this action occurred.",
        "pt": "Uma subpropriedade de localização. O local da atividade esportiva onde esta ação ocorreu.",
        "es": "Una subpropiedad de ubicación. La ubicación de la actividad deportiva donde ocurrió esta acción.",
        "it": "Una sotto-proprietà di posizione. Il luogo dell'attività sportiva in cui si è svolta questa azione.",
        "de": "Eine Untereigenschaft von Ort. Der Ort der Sportaktivität, an dem diese Aktion stattfand.",
        "fr": "Une sous-propriété de l'emplacement. Le lieu de l'activité sportive où cette action a eu lieu."
      },
      "pointer": {
        "target_entity": "SportsActivityLocation"
      }
    },
    "sportsEvent": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "sportsEvent",
      "title": {
        "en": "Sports Event",
        "pt": "Evento Desportivo",
        "es": "Evento Deportivo",
        "it": "Evento Sportivo",
        "de": "Sportereignis",
        "fr": "Événement Sportif"
      },
      "description": {
        "en": "A sub property of location. The sports event where this action occurred.",
        "pt": "Uma subpropriedade de localização. O evento desportivo onde esta ação ocorreu.",
        "es": "Una subpropiedad de ubicación. El evento deportivo donde ocurrió esta acción.",
        "it": "Una sotto-proprietà della località. L'evento sportivo in cui si è verificata questa azione.",
        "de": "Eine Untereigenschaft von Ort. Das Sportereignis, bei dem diese Aktion stattfand.",
        "fr": "Une sous-propriété de localisation. L'événement sportif où cette action a eu lieu."
      },
      "pointer": {
        "target_entity": "SportsEvent"
      }
    },
    "sportsTeam": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "sportsTeam",
      "title": {
        "en": "Sports Team",
        "pt": "Equipa Desportiva",
        "es": "Equipo Deportivo",
        "it": "Squadra Sportiva",
        "de": "Sportteam",
        "fr": "Équipe Sportive"
      },
      "description": {
        "en": "A sub property of participant. The sports team that participated on this action.",
        "pt": "Uma subpropriedade de participante. A equipa desportiva que participou nesta ação.",
        "es": "Una subpropiedad de participante. El equipo deportivo que participó en esta acción.",
        "it": "Una sotto-proprietà del partecipante. La squadra sportiva che ha partecipato a questa azione.",
        "de": "Eine Untereigenschaft von Teilnehmer. Das Sportteam, das an dieser Aktion teilgenommen hat.",
        "fr": "Une sous-propriété de participant. L'équipe sportive qui a participé à cette action."
      },
      "pointer": {
        "target_entity": "SportsTeam"
      }
    },
    "toLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "toLocation",
      "title": {
        "en": "To Location",
        "pt": "Para Localização",
        "es": "Hacia la Ubicación",
        "it": "A Luogo",
        "de": "Zu Ort",
        "fr": "À l'emplacement"
      },
      "description": {
        "en": "A sub property of location. The final location of the object or the agent after the action.",
        "pt": "Uma subpropriedade de localização. A localização final do objeto ou do agente após a ação.",
        "es": "Una subpropiedad de ubicación. La ubicación final del objeto o del agente después de la acción.",
        "it": "Una sotto-proprietà di posizione. La posizione finale dell'oggetto o dell'agente dopo l'azione.",
        "de": "Eine Untereigenschaft von Ort. Der Endort des Objekts oder des Akteurs nach der Aktion.",
        "fr": "Une sous-propriété de l'emplacement. L'emplacement final de l'objet ou de l'agent après l'action."
      },
      "pointer": {
        "target_entity": "Place"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PERFORM_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PerformAction",
  "title": {
    "en": "Perform Action",
    "pt": "Executar Ação",
    "es": "Realizar Acción",
    "it": "Esegui azione",
    "de": "Aktion ausführen",
    "fr": "Exécuter l'action"
  },
  "description": {
    "pt": "Ato de participar ou atuar num espetáculo, concerto ou apresentação artística."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "PlayAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "entertainmentBusiness": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "entertainmentBusiness",
      "title": {
        "en": "Entertainment Business",
        "pt": "Negócio de Entretenimento",
        "es": "Negocio de Entretenimiento",
        "it": "Attività di Intrattenimento",
        "de": "Unterhaltungsgeschäft",
        "fr": "Entreprise de Divertissement"
      },
      "description": {
        "en": "A sub property of location. The entertainment business where the action occurred.",
        "pt": "Uma subpropriedade de localização. O negócio de entretenimento onde a ação ocorreu.",
        "es": "Una subpropiedad de ubicación. El negocio de entretenimiento donde ocurrió la acción.",
        "it": "Una sotto-proprietà della località. L'attività di intrattenimento dove si è verificata l'azione.",
        "de": "Eine Untereigenschaft von Ort. Das Unterhaltungsgeschäft, in dem die Aktion stattfand.",
        "fr": "Une sous-propriété de localisation. L'entreprise de divertissement où l'action a eu lieu."
      },
      "pointer": {
        "target_entity": "EntertainmentBusiness"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SEARCH_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SearchAction",
  "title": {
    "en": "Search Action",
    "pt": "Ação de Pesquisa",
    "es": "Acción de Búsqueda",
    "it": "Azione di ricerca",
    "de": "Suchaktion",
    "fr": "Action de recherche"
  },
  "description": {
    "pt": "Ato de pesquisar um objeto ou informação através de critérios ou consultas."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "query": {
      "attribute_kind": [
        "text"
      ],
      "name": "query",
      "title": {
        "en": "Query",
        "pt": "Consulta",
        "es": "Consulta",
        "it": "Query",
        "de": "Abfrage",
        "fr": "Requête"
      },
      "description": {
        "en": "A sub property of instrument. The query used on this action.",
        "pt": "Uma subpropriedade de instrumento. A consulta utilizada nesta ação.",
        "es": "Una subpropiedad de instrumento. La consulta utilizada en esta acción.",
        "it": "Una sotto-proprietà dello strumento. La query utilizzata in questa azione.",
        "de": "Eine Untereigenschaft von Instrument. Die bei dieser Aktion verwendete Abfrage.",
        "fr": "Une sous-propriété d'instrument. La requête utilisée lors de cette action."
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SEEK_TO_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SeekToAction",
  "title": {
    "en": "Seek To Action",
    "pt": "Buscar Ação para",
    "es": "Buscar Acción a",
    "it": "Cercare Azione a",
    "de": "Aktion suchen nach",
    "fr": "Rechercher l'action vers"
  },
  "description": {
    "pt": "Ato de avançar ou recuar a reprodução de um conteúdo multimédia para um ponto temporal específico."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "startOffset": {
      "attribute_kind": [
        "pointer",
        "number"
      ],
      "name": "startOffset",
      "title": {
        "en": "Start Offset",
        "pt": "Deslocamento Inicial",
        "es": "Desplazamiento de Inicio",
        "it": "Offset Iniziale",
        "de": "Start-Offset",
        "fr": "Décalage de Début"
      },
      "description": {
        "en": "The start time of the clip expressed as the number of seconds from the beginning of the work.",
        "pt": "A hora de início do clipe expressa como o número de segundos desde o início do trabalho.",
        "es": "La hora de inicio del clip expresada como el número de segundos desde el principio de la obra.",
        "it": "L'ora di inizio della clip espressa come il numero di secondi dall'inizio dell'opera.",
        "de": "Die Startzeit des Clips, ausgedrückt als die Anzahl der Sekunden vom Beginn des Werks.",
        "fr": "L'heure de début du clip, exprimée en nombre de secondes depuis le début de l'œuvre."
      },
      "pointer": {
        "target_entity": "HyperTocEntry"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SOLVE_MATH_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SolveMathAction",
  "title": {
    "en": "Solve Math Action",
    "pt": "Resolver Ação Matemática",
    "es": "Resolver Acción Matemática",
    "it": "Risolvere Azione Matematica",
    "de": "Mathematik-Aktion lösen",
    "fr": "Résoudre l'action mathématique"
  },
  "description": {
    "pt": "Ato de resolver um problema ou expressão matemática passo a passo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "eduQuestionType": {
      "attribute_kind": [
        "text"
      ],
      "name": "eduQuestionType",
      "title": {
        "en": "Edu Question Type",
        "pt": "Tipo de Pergunta Educacional",
        "es": "Tipo de Pregunta Educativa",
        "it": "Tipo di Domanda Educativa",
        "de": "Fragetyp (Bildung)",
        "fr": "Type de Question Éducative"
      },
      "description": {
        "en": "For questions that are part of learning resources (e.g. Quiz), eduQuestionType indicates the format of question being given. Example: \"Multiple choice\", \"Open ended\", \"Flashcard\".",
        "pt": "Para perguntas que fazem parte de recursos de aprendizagem (por exemplo, Quiz), eduQuestionType indica o formato da pergunta que está sendo dada. Exemplo: \"Múltipla escolha\", \"Resposta aberta\", \"Flashcard\".",
        "es": "Para preguntas que forman parte de recursos de aprendizaje (por ejemplo, Cuestionario), eduQuestionType indica el formato de la pregunta que se está planteando. Ejemplo: \"Opción múltiple\", \"Pregunta abierta\", \"Tarjeta didáctica\".",
        "it": "Per le domande che fanno parte di risorse di apprendimento (ad es. Quiz), eduQuestionType indica il formato della domanda che viene posta. Esempio: \"Scelta multipla\", \"Risposta aperta\", \"Flashcard\".",
        "de": "Für Fragen, die Teil von Lernressourcen sind (z. B. Quiz), gibt eduQuestionType das Format der gestellten Frage an. Beispiel: \"Multiple Choice\", \"Offene Frage\", \"Lernkarte\".",
        "fr": "Pour les questions faisant partie des ressources d'apprentissage (par exemple, Quiz), eduQuestionType indique le format de la question posée. Exemple: \"Choix multiple\", \"Question ouverte\", \"Flashcard\"."
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_TRADE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TradeAction",
  "title": {
    "en": "Trade Action",
    "pt": "Ação Comercial",
    "es": "Acción Comercial",
    "it": "Azione commerciale",
    "de": "Handelsaktion",
    "fr": "Action commerciale"
  },
  "description": {
    "pt": "Ato de participar numa transação comercial de troca de bens, serviços ou valores."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BuyAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "OrderAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PayAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PreOrderAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "QuoteAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "RentAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SellAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TipAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "price": {
      "attribute_kind": [
        "number",
        "text"
      ],
      "name": "price",
      "title": {
        "en": "Price",
        "pt": "Preço",
        "es": "Precio",
        "it": "Prezzo",
        "de": "Preis",
        "fr": "Prix"
      },
      "description": {
        "en": "The offer price of a product, or of a price component when attached to PriceSpecification and its subtypes. Usage guidelines: * Use the priceCurrency property (with standard formats: ISO 4217 currency format, e.g. \"USD\"; Ticker symbol for cryptocurrencies, e.g. \"BTC\"; well known names for Local Exchange Trading Systems (LETS) and other currency types, e.g. \"Ithaca HOUR\") instead of including ambiguous symbols such as '$' in the value. * Use '.' (Unicode 'FULL STOP' (U+002E)) rather than ',' to indicate a decimal point. Avoid using these symbols as a readability separator. * Note that both RDFa and Microdata syntax allow the use of a \"content=\" attribute for publishing simple machine-readable values alongside more human-friendly formatting. * Use values from 0123456789 (Unicode 'DIGIT ZERO' (U+0030) to 'DIGIT NINE' (U+0039)) rather than superficially similar Unicode symbols.",
        "pt": "O preço da oferta de um produto, ou de um componente de preço quando anexado a PriceSpecification e seus subtipos. Orientações de uso: * Use a propriedade priceCurrency (com formatos padrão: formato de moeda ISO 4217, por exemplo, \"USD\"; símbolo de ticker para criptomoedas, por exemplo, \"BTC\"; nomes conhecidos para sistemas de comércio de troca local (LETS) e outros tipos de moeda, por exemplo, \"Ithaca HOUR\") em vez de incluir símbolos ambíguos como '$' no valor. * Use '.' (Unicode 'FULL STOP' (U+002E)) em vez de ',' para indicar um ponto decimal. Evite usar esses símbolos como um separador de leitura. * Observe que as sintaxes RDFa e Microdata permitem o uso de um atributo \"content=\" para publicar valores simples legíveis por máquina ao lado de uma formatação mais amigável ao ser humano. * Use valores de 0123456789 (Unicode 'DIGIT ZERO' (U+0030) a 'DIGIT NINE' (U+0039)) em vez de símbolos Unicode superficialmente semelhantes.",
        "es": "El precio de oferta de un producto, o de un componente de precio cuando se adjunta a PriceSpecification y sus subtipos. Directrices de uso: * Use la propiedad priceCurrency (con formatos estándar: formato de moneda ISO 4217, por ejemplo, \"USD\"; símbolo bursátil para criptomonedas, por ejemplo, \"BTC\"; nombres conocidos para Sistemas de Intercambio Local (LETS) y otros tipos de moneda, por ejemplo, \"Ithaca HOUR\") en lugar de incluir símbolos ambiguos como '$' en el valor. * Use '.' (Unicode 'FULL STOP' (U+002E)) en lugar de ',' para indicar un punto decimal. Evite usar estos símbolos como separador de legibilidad. * Tenga en cuenta que tanto las sintaxis RDFa como Microdata permiten el uso de un atributo \"content=\" para publicar valores simples legibles por máquina junto con un formato más amigable para el ser humano. * Use valores de 0123456789 (Unicode 'DIGIT ZERO' (U+0030) a 'DIGIT NINE' (U+0039)) en lugar de símbolos Unicode superficialmente similares.",
        "it": "Il prezzo di offerta di un prodotto, o di un componente di prezzo quando allegato a PriceSpecification e ai suoi sottotipi. Linee guida d'uso: * Utilizzare la proprietà priceCurrency (con formati standard: formato valuta ISO 4217, ad esempio \"USD\"; simbolo ticker per le criptovalute, ad esempio \"BTC\"; nomi noti per i Local Exchange Trading Systems (LETS) e altri tipi di valuta, ad esempio \"Ithaca HOUR\") invece di includere simboli ambigui come '$' nel valore. * Utilizzare '.' (Unicode 'FULL STOP' (U+002E)) anziché ',' per indicare un punto decimale. Evitare di utilizzare questi simboli come separatore di leggibilità. * Si noti che sia la sintassi RDFa che Microdata consentono l'uso di un attributo \"content=\" per pubblicare valori semplici leggibili dalla macchina insieme a una formattazione più user-friendly. * Utilizzare valori da 0123456789 (Unicode 'DIGIT ZERO' (U+0030) a 'DIGIT NINE' (U+0039)) anziché simboli Unicode superficialmente simili.",
        "de": "Der Angebotspreis eines Produkts oder einer Preiskomponente, wenn er an PriceSpecification und ihre Untertypen angehängt ist. Nutzungsrichtlinien: * Verwenden Sie die Eigenschaft priceCurrency (mit Standardformaten: ISO 4217 Währungsformat, z. B. \"USD\"; Tickersymbol für Kryptowährungen, z. B. \"BTC\"; bekannte Namen für Local Exchange Trading Systems (LETS) und andere Währungstypen, z. B. \"Ithaca HOUR\"), anstatt mehrdeutige Symbole wie '$' im Wert einzuschließen. * Verwenden Sie '.' (Unicode 'FULL STOP' (U+002E)) anstelle von ',' zur Angabe einer Dezimalstelle. Vermeiden Sie die Verwendung dieser Symbole als Lesetrennzeichen. * Beachten Sie, dass sowohl die RDFa- als auch die Microdata-Syntax die Verwendung eines \"content=\"-Attributs zur Veröffentlichung einfacher maschinenlesbarer Werte neben einer menschenfreundlicheren Formatierung ermöglichen. * Verwenden Sie Werte von 0123456789 (Unicode 'DIGIT ZERO' (U+0030) bis 'DIGIT NINE' (U+0039)) anstelle von oberflächlich ähnlichen Unicode-Symbolen.",
        "fr": "Le prix d'offre d'un produit, ou d'un composant de prix lorsqu'il est attaché à PriceSpecification et à ses sous-types. Conseils d'utilisation : * Utilisez la propriété priceCurrency (avec les formats standard : format de devise ISO 4217, par exemple \"USD\" ; symbole boursier pour les crypto-monnaies, par exemple \"BTC\" ; noms connus pour les systèmes d'échange locaux (LETS) et d'autres types de devises, par exemple \"Ithaca HOUR\") au lieu d'inclure des symboles ambigus tels que '$' dans la valeur. * Utilisez '.' (Unicode 'FULL STOP' (U+002E)) plutôt que ',' pour indiquer une décimale. Évitez d'utiliser ces symboles comme séparateur de lisibilité. * Notez que les syntaxes RDFa et Microdata permettent toutes deux l'utilisation d'un attribut \"content=\" pour publier des valeurs simples lisibles par machine à côté d'un formatage plus convivial. * Utilisez des valeurs de 0123456789 (Unicode 'DIGIT ZERO' (U+0030) à 'DIGIT NINE' (U+0039)) plutôt que des symboles Unicode superficiellement similaires."
      },
      "value_suffix": "{{priceCurrency}}",
      "value_format": "ISO 4217"
    },
    "priceCurrency": {
      "attribute_kind": [
        "text"
      ],
      "name": "priceCurrency",
      "title": {
        "en": "Price Currency",
        "pt": "Moeda do Preço",
        "es": "Moneda del Precio",
        "it": "Valuta del Prezzo",
        "de": "Preiswährung",
        "fr": "Devise du Prix"
      },
      "description": {
        "en": "The currency of the price, or a price component when attached to PriceSpecification and its subtypes. Use standard formats: ISO 4217 currency format, e.g. \"USD\"; Ticker symbol for cryptocurrencies, e.g. \"BTC\"; well known names for Local Exchange Trading Systems (LETS) and other currency types, e.g. \"Ithaca HOUR\".",
        "pt": "A moeda do preço, ou um componente de preço quando anexado a PriceSpecification e seus subtipos. Use formatos padrão: formato de moeda ISO 4217, por exemplo, \"USD\"; símbolo de ticker para criptomoedas, por exemplo, \"BTC\"; nomes conhecidos para Local Exchange Trading Systems (LETS) e outros tipos de moeda, por exemplo, \"Ithaca HOUR\".",
        "es": "La moneda del precio, o un componente de precio cuando se adjunta a PriceSpecification y sus subtipos. Use formatos estándar: formato de moneda ISO 4217, por ejemplo, \"USD\"; símbolo bursátil para criptomonedas, por ejemplo, \"BTC\"; nombres conocidos para Sistemas de Intercambio Local (LETS) y otros tipos de moneda, por ejemplo, \"Ithaca HOUR\".",
        "it": "La valuta del prezzo, o un componente di prezzo quando allegato a PriceSpecification e ai suoi sottotipi. Utilizzare formati standard: formato valuta ISO 4217, ad esempio \"USD\"; simbolo ticker per le criptovalute, ad esempio \"BTC\"; nomi noti per i Local Exchange Trading Systems (LETS) e altri tipi di valuta, ad esempio \"Ithaca HOUR\".",
        "de": "Die Währung des Preises oder einer Preiskomponente, wenn sie an PriceSpecification und ihre Untertypen angehängt ist. Verwenden Sie Standardformate: ISO 4217 Währungsformat, z. B. \"USD\"; Tickersymbol für Kryptowährungen, z. B. \"BTC\"; bekannte Namen für Local Exchange Trading Systems (LETS) und andere Währungstypen, z. B. \"Ithaca HOUR\".",
        "fr": "La devise du prix, ou d'un composant de prix lorsqu'il est attaché à PriceSpecification et à ses sous-types. Utilisez les formats standard : format de devise ISO 4217, par exemple \"USD\" ; symbole boursier pour les crypto-monnaies, par exemple \"BTC\" ; noms connus pour les systèmes d'échange locaux (LETS) et d'autres types de devises, par exemple \"Ithaca HOUR\"."
      },
      "value_format": "ISO 4217"
    },
    "priceSpecification": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "priceSpecification",
      "title": {
        "en": "Price Specification",
        "pt": "Especificação de Preço",
        "es": "Especificación de Precio",
        "it": "Specificazione del Prezzo",
        "de": "Preisspezifikation",
        "fr": "Spécification de Prix"
      },
      "description": {
        "en": "One or more detailed price specifications, indicating the unit price and delivery or payment charges.",
        "pt": "Uma ou mais especificações de preço detalhadas, indicando o preço unitário e as taxas de entrega ou pagamento.",
        "es": "Una o más especificaciones de precio detalladas, que indican el precio unitario y los cargos de entrega o pago.",
        "it": "Una o più specifiche dettagliate del prezzo, che indicano il prezzo unitario e le spese di consegna o di pagamento.",
        "de": "Eine oder mehrere detaillierte Preisspezifikationen, die den Stückpreis sowie Liefer- oder Zahlungsgebühren angeben.",
        "fr": "Une ou plusieurs spécifications de prix détaillées, indiquant le prix unitaire et les frais de livraison ou de paiement."
      },
      "pointer": {
        "target_entity": "PriceSpecification"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_BUY_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BuyAction",
  "title": {
    "en": "Buy Action",
    "pt": "Ação de Compra",
    "es": "Acción de Compra",
    "it": "Azione di acquisto",
    "de": "Kaufaktion",
    "fr": "Action d'achat"
  },
  "description": {
    "pt": "Ato de adquirir propriedade ou acesso a um bem ou serviço em troca de pagamento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TradeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "seller": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "seller",
      "title": {
        "en": "Seller",
        "pt": "Vendedor",
        "es": "Vendedor",
        "it": "Venditore",
        "de": "Verkäufer",
        "fr": "Vendeur"
      },
      "description": {
        "en": "An entity which offers (sells / leases / lends / loans) the services / goods. A seller may also be a provider.",
        "pt": "Uma entidade que oferece (vende / aluga / empresta) os serviços / bens. Um vendedor também pode ser um provedor.",
        "es": "Una entidad que ofrece (vende / alquila / presta) los servicios / bienes. Un vendedor también puede ser un proveedor.",
        "it": "Un'entità che offre (vende / affitta / presta) i servizi / beni. Un venditore può anche essere un fornitore.",
        "de": "Eine Entität, die die Dienste / Waren anbietet (verkauft / vermietet / verleiht). Ein Verkäufer kann auch ein Anbieter sein.",
        "fr": "Une entité qui offre (vend / loue / prête) les services / biens. Un vendeur peut également être un fournisseur."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "Organization"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ORDER_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "OrderAction",
  "title": {
    "en": "Order Action",
    "pt": "Ação de Pedido",
    "es": "Acción de Pedido",
    "it": "Azione di ordine",
    "de": "Bestellaktion",
    "fr": "Action de commande"
  },
  "description": {
    "pt": "Ato de efetuar uma encomenda de bens ou serviços junto de um fornecedor."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TradeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "deliveryMethod": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "deliveryMethod",
      "title": {
        "en": "Delivery Method",
        "pt": "Método de Entrega",
        "es": "Método de Entrega",
        "it": "Metodo di Consegna",
        "de": "Liefermethode",
        "fr": "Méthode de Livraison"
      },
      "description": {
        "en": "A sub property of instrument. The method of delivery.",
        "pt": "Uma subpropriedade de instrumento. O método de entrega.",
        "es": "Una subpropiedad de instrumento. El método de entrega.",
        "it": "Una sotto-proprietà di strumento. Il metodo di consegna.",
        "de": "Eine Untereigenschaft des Instruments. Die Liefermethode.",
        "fr": "Une sous-propriété d'instrument. Le mode de livraison."
      },
      "pointer": {
        "target_entity": "DeliveryMethod"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PAY_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PayAction",
  "title": {
    "en": "Pay Action",
    "pt": "Ação de Pagamento",
    "es": "Acción de Pago",
    "it": "Azione di pagamento",
    "de": "Zahlungsaktion",
    "fr": "Action de paiement"
  },
  "description": {
    "pt": "Ato de efetuar um pagamento financeiro a um destinatário em troca de bens ou serviços."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TradeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "recipient": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "recipient",
      "title": {
        "en": "Recipient",
        "pt": "Recipiente",
        "es": "Destinatario",
        "it": "Destinatario",
        "de": "Empfänger",
        "fr": "Destinataire"
      },
      "description": {
        "en": "A sub property of participant. The participant who is at the receiving end of the action.",
        "pt": "Uma subpropriedade de participante. O participante que está no lado receptor da ação.",
        "es": "Una subpropiedad de participante. El participante que está en el extremo receptor de la acción.",
        "it": "Una sotto-proprietà di partecipante. Il partecipante all'estremità ricevente dell'azione.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der Teilnehmer, der am Empfangsende der Aktion steht.",
        "fr": "Une sous-propriété de participant. Le participant qui est à l'extrémité réceptrice de l'action."
      },
      "pointer": {
        "target_entity": [
          "ContactPoint",
          "Person",
          "Organization",
          "Audience"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PRE_ORDER_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PreOrderAction",
  "title": {
    "en": "Pre Order Action",
    "pt": "Ação de Pré-Venda",
    "es": "Acción de Pre-Pedido",
    "it": "Azione di pre-ordine",
    "de": "Vorbestellungsaktion",
    "fr": "Action de précommande"
  },
  "description": {
    "pt": "Ato de efetuar uma pré-encomenda de um produto antes do seu lançamento oficial."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TradeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_QUOTE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "QuoteAction",
  "title": {
    "en": "Quote Action",
    "pt": "Ação de Citação",
    "es": "Acción de Cita",
    "it": "Azione di citazione",
    "de": "Angebotsaktion",
    "fr": "Action de devis"
  },
  "description": {
    "pt": "Ato de solicitar ou apresentar uma estimativa de preço ou orçamento para bens ou serviços."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TradeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_RENT_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "RentAction",
  "title": {
    "en": "Rent Action",
    "pt": "Ação de Aluguel",
    "es": "Acción de Alquiler",
    "it": "Azione di affitto",
    "de": "Mietaktion",
    "fr": "Action de location"
  },
  "description": {
    "pt": "Ato de alugar um bem ou propriedade mediante pagamento durante um período acordado."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TradeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "landlord": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "landlord",
      "title": {
        "en": "Landlord",
        "pt": "Proprietário",
        "es": "Propietario",
        "it": "Padrone di Casa",
        "de": "Vermieter",
        "fr": "Propriétaire"
      },
      "description": {
        "en": "A sub property of participant. The owner of the real estate property.",
        "pt": "Uma subpropriedade de participante. O proprietário do imóvel.",
        "es": "Una subpropiedad de participante. El propietario del inmueble.",
        "it": "Una sotto-proprietà del partecipante. Il proprietario dell'immobile.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der Eigentümer der Immobilie.",
        "fr": "Une sous-propriété de participant. Le propriétaire du bien immobilier."
      },
      "pointer": {
        "target_entity": [
          "Organization",
          "Person"
        ]
      }
    },
    "realEstateAgent": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "realEstateAgent",
      "title": {
        "en": "Real Estate Agent",
        "pt": "Agente Imobiliário",
        "es": "Agente Inmobiliario",
        "it": "Agente Immobiliare",
        "de": "Immobilienmakler",
        "fr": "Agent Immobilier"
      },
      "description": {
        "en": "A sub property of participant. The real estate agent involved in the action.",
        "pt": "Uma subpropriedade de participante. O agente imobiliário envolvido na ação.",
        "es": "Una subpropiedad de participante. El agente inmobiliario involucrado en la acción.",
        "it": "Una sotto-proprietà del partecipante. L'agente immobiliare coinvolto nell'azione.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der an der Aktion beteiligte Immobilienmakler.",
        "fr": "Une sous-propriété de participant. L'agent immobilier impliqué dans l'action."
      },
      "pointer": {
        "target_entity": "RealEstateAgent"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SELL_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SellAction",
  "title": {
    "en": "Sell Action",
    "pt": "Ação de Venda",
    "es": "Acción de Venta",
    "it": "Azione di vendita",
    "de": "Verkaufsaktion",
    "fr": "Action de vente"
  },
  "description": {
    "pt": "Ato de transferir a propriedade de um bem ou serviço a um comprador em troca de pagamento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TradeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "buyer": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "buyer",
      "title": {
        "en": "Buyer",
        "pt": "Comprador",
        "es": "Comprador",
        "it": "Acquirente",
        "de": "Käufer",
        "fr": "Acheteur"
      },
      "description": {
        "en": "A sub property of participant. The participant/person/organization that bought the object.",
        "pt": "Uma subpropriedade de participante. O participante/pessoa/organização que comprou o objeto.",
        "es": "Una subpropiedad de participante. El participante/persona/organización que compró el objeto.",
        "it": "Una sotto-proprietà del partecipante. Il partecipante/persona/organizzazione che ha acquistato l'oggetto.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der Teilnehmer/die Person/Organisation, die das Objekt gekauft hat.",
        "fr": "Une sous-propriété de participant. Le participant/la personne/l'organisation qui a acheté l'objet."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "Organization"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_TIP_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TipAction",
  "title": {
    "en": "Tip Action",
    "pt": "Ação de Gorjeta",
    "es": "Acción de Propina",
    "it": "Azione di mancia",
    "de": "Trinkgeld-Aktion",
    "fr": "Action de pourboire"
  },
  "description": {
    "pt": "Ato de oferecer uma gratificação ou gorjeta em reconhecimento de um serviço prestado."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TradeAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "recipient": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "recipient",
      "title": {
        "en": "Recipient",
        "pt": "Recipiente",
        "es": "Destinatario",
        "it": "Destinatario",
        "de": "Empfänger",
        "fr": "Destinataire"
      },
      "description": {
        "en": "A sub property of participant. The participant who is at the receiving end of the action.",
        "pt": "Uma subpropriedade de participante. O participante que está no lado receptor da ação.",
        "es": "Una subpropiedad de participante. El participante que está en el extremo receptor de la acción.",
        "it": "Una sotto-proprietà di partecipante. Il partecipante all'estremità ricevente dell'azione.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der Teilnehmer, der am Empfangsende der Aktion steht.",
        "fr": "Une sous-propriété de participant. Le participant qui est à l'extrémité réceptrice de l'action."
      },
      "pointer": {
        "target_entity": [
          "ContactPoint",
          "Person",
          "Organization",
          "Audience"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_TRANSFER_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TransferAction",
  "title": {
    "en": "Transfer Action",
    "pt": "Ação de Transferência",
    "es": "Acción de Transferencia",
    "it": "Azione di trasferimento",
    "de": "Übertragungsaktion",
    "fr": "Action de transfert"
  },
  "description": {
    "pt": "Ato de transferir um objeto físico ou abstrato de uma origem para um destino."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BorrowAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DonateAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DownloadAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "GiveAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LendAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MoneyTransfer",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ReceiveAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ReturnAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SendAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TakeAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "fromLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "fromLocation",
      "title": {
        "en": "From Location",
        "pt": "De Localização",
        "es": "Desde la Ubicación",
        "it": "Da Luogo",
        "de": "Von Ort",
        "fr": "De l'emplacement"
      },
      "description": {
        "en": "A sub property of location. The original location of the object or the agent before the action.",
        "pt": "Uma subpropriedade de localização. A localização original do objeto ou do agente antes da ação.",
        "es": "Una subpropiedad de ubicación. La ubicación original del objeto o del agente antes de la acción.",
        "it": "Una sotto-proprietà di posizione. La posizione originale dell'oggetto o dell'agente prima dell'azione.",
        "de": "Eine Untereigenschaft von Ort. Der ursprüngliche Ort des Objekts oder des Akteurs vor der Aktion.",
        "fr": "Une sous-propriété de l'emplacement. L'emplacement d'origine de l'objet ou de l'agent avant l'action."
      },
      "pointer": {
        "target_entity": "Place"
      }
    },
    "toLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "toLocation",
      "title": {
        "en": "To Location",
        "pt": "Para Localização",
        "es": "Hacia la Ubicación",
        "it": "A Luogo",
        "de": "Zu Ort",
        "fr": "À l'emplacement"
      },
      "description": {
        "en": "A sub property of location. The final location of the object or the agent after the action.",
        "pt": "Uma subpropriedade de localização. A localização final do objeto ou do agente após a ação.",
        "es": "Una subpropiedad de ubicación. La ubicación final del objeto o del agente después de la acción.",
        "it": "Una sotto-proprietà di posizione. La posizione finale dell'oggetto o dell'agente dopo l'azione.",
        "de": "Eine Untereigenschaft von Ort. Der Endort des Objekts oder des Akteurs nach der Aktion.",
        "fr": "Une sous-propriété de l'emplacement. L'emplacement final de l'objet ou de l'agent après l'action."
      },
      "pointer": {
        "target_entity": "Place"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_BORROW_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BorrowAction",
  "title": {
    "en": "Borrow Action",
    "pt": "Ação de Empréstimo",
    "es": "Acción de Préstamo",
    "it": "Azione di prestito",
    "de": "Leihaktion",
    "fr": "Action d'emprunt"
  },
  "description": {
    "pt": "Ato de obter temporariamente um objeto de um credor com o compromisso de o devolver."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TransferAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "lender": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "lender",
      "title": {
        "en": "Lender",
        "pt": "Credor",
        "es": "Prestamista",
        "it": "Prestatore",
        "de": "Kreditgeber",
        "fr": "Prêteur"
      },
      "description": {
        "en": "A sub property of participant. The person that lends the object being borrowed.",
        "pt": "Uma subpropriedade de participante. A pessoa que empresta o objeto a ser emprestado.",
        "es": "Una subpropiedad de participante. La persona que presta el objeto que se va a pedir prestado.",
        "it": "Una sotto-proprietà del partecipante. La persona che presta l'oggetto che viene preso in prestito.",
        "de": "Eine Untereigenschaft von Teilnehmer. Die Person, die das auszuleihende Objekt verleiht.",
        "fr": "Une sous-propriété de participant. La personne qui prête l'objet emprunté."
      },
      "pointer": {
        "target_entity": [
          "Organization",
          "Person"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DONATE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DonateAction",
  "title": {
    "en": "Donate Action",
    "pt": "Ação de Doação",
    "es": "Acción de Donar",
    "it": "Azione di donazione",
    "de": "Spendenaktion",
    "fr": "Action de don"
  },
  "description": {
    "pt": "Ato de oferecer bens, serviços ou fundos gratuitamente a uma causa ou beneficiário."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TransferAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "price": {
      "attribute_kind": [
        "number",
        "text"
      ],
      "name": "price",
      "title": {
        "en": "Price",
        "pt": "Preço",
        "es": "Precio",
        "it": "Prezzo",
        "de": "Preis",
        "fr": "Prix"
      },
      "description": {
        "en": "The offer price of a product, or of a price component when attached to PriceSpecification and its subtypes. Usage guidelines: * Use the priceCurrency property (with standard formats: ISO 4217 currency format, e.g. \"USD\"; Ticker symbol for cryptocurrencies, e.g. \"BTC\"; well known names for Local Exchange Trading Systems (LETS) and other currency types, e.g. \"Ithaca HOUR\") instead of including ambiguous symbols such as '$' in the value. * Use '.' (Unicode 'FULL STOP' (U+002E)) rather than ',' to indicate a decimal point. Avoid using these symbols as a readability separator. * Note that both RDFa and Microdata syntax allow the use of a \"content=\" attribute for publishing simple machine-readable values alongside more human-friendly formatting. * Use values from 0123456789 (Unicode 'DIGIT ZERO' (U+0030) to 'DIGIT NINE' (U+0039)) rather than superficially similar Unicode symbols.",
        "pt": "O preço da oferta de um produto, ou de um componente de preço quando anexado a PriceSpecification e seus subtipos. Orientações de uso: * Use a propriedade priceCurrency (com formatos padrão: formato de moeda ISO 4217, por exemplo, \"USD\"; símbolo de ticker para criptomoedas, por exemplo, \"BTC\"; nomes conhecidos para sistemas de comércio de troca local (LETS) e outros tipos de moeda, por exemplo, \"Ithaca HOUR\") em vez de incluir símbolos ambíguos como '$' no valor. * Use '.' (Unicode 'FULL STOP' (U+002E)) em vez de ',' para indicar um ponto decimal. Evite usar esses símbolos como um separador de leitura. * Observe que as sintaxes RDFa e Microdata permitem o uso de um atributo \"content=\" para publicar valores simples legíveis por máquina ao lado de uma formatação mais amigável ao ser humano. * Use valores de 0123456789 (Unicode 'DIGIT ZERO' (U+0030) a 'DIGIT NINE' (U+0039)) em vez de símbolos Unicode superficialmente semelhantes.",
        "es": "El precio de oferta de un producto, o de un componente de precio cuando se adjunta a PriceSpecification y sus subtipos. Directrices de uso: * Use la propiedad priceCurrency (con formatos estándar: formato de moneda ISO 4217, por ejemplo, \"USD\"; símbolo bursátil para criptomonedas, por ejemplo, \"BTC\"; nombres conocidos para Sistemas de Intercambio Local (LETS) y otros tipos de moneda, por ejemplo, \"Ithaca HOUR\") en lugar de incluir símbolos ambiguos como '$' en el valor. * Use '.' (Unicode 'FULL STOP' (U+002E)) en lugar de ',' para indicar un punto decimal. Evite usar estos símbolos como separador de legibilidad. * Tenga en cuenta que tanto las sintaxis RDFa como Microdata permiten el uso de un atributo \"content=\" para publicar valores simples legibles por máquina junto con un formato más amigable para el ser humano. * Use valores de 0123456789 (Unicode 'DIGIT ZERO' (U+0030) a 'DIGIT NINE' (U+0039)) en lugar de símbolos Unicode superficialmente similares.",
        "it": "Il prezzo di offerta di un prodotto, o di un componente di prezzo quando allegato a PriceSpecification e ai suoi sottotipi. Linee guida d'uso: * Utilizzare la proprietà priceCurrency (con formati standard: formato valuta ISO 4217, ad esempio \"USD\"; simbolo ticker per le criptovalute, ad esempio \"BTC\"; nomi noti per i Local Exchange Trading Systems (LETS) e altri tipi di valuta, ad esempio \"Ithaca HOUR\") invece di includere simboli ambigui come '$' nel valore. * Utilizzare '.' (Unicode 'FULL STOP' (U+002E)) anziché ',' per indicare un punto decimale. Evitare di utilizzare questi simboli come separatore di leggibilità. * Si noti che sia la sintassi RDFa che Microdata consentono l'uso di un attributo \"content=\" per pubblicare valori semplici leggibili dalla macchina insieme a una formattazione più user-friendly. * Utilizzare valori da 0123456789 (Unicode 'DIGIT ZERO' (U+0030) a 'DIGIT NINE' (U+0039)) anziché simboli Unicode superficialmente simili.",
        "de": "Der Angebotspreis eines Produkts oder einer Preiskomponente, wenn er an PriceSpecification und ihre Untertypen angehängt ist. Nutzungsrichtlinien: * Verwenden Sie die Eigenschaft priceCurrency (mit Standardformaten: ISO 4217 Währungsformat, z. B. \"USD\"; Tickersymbol für Kryptowährungen, z. B. \"BTC\"; bekannte Namen für Local Exchange Trading Systems (LETS) und andere Währungstypen, z. B. \"Ithaca HOUR\"), anstatt mehrdeutige Symbole wie '$' im Wert einzuschließen. * Verwenden Sie '.' (Unicode 'FULL STOP' (U+002E)) anstelle von ',' zur Angabe einer Dezimalstelle. Vermeiden Sie die Verwendung dieser Symbole als Lesetrennzeichen. * Beachten Sie, dass sowohl die RDFa- als auch die Microdata-Syntax die Verwendung eines \"content=\"-Attributs zur Veröffentlichung einfacher maschinenlesbarer Werte neben einer menschenfreundlicheren Formatierung ermöglichen. * Verwenden Sie Werte von 0123456789 (Unicode 'DIGIT ZERO' (U+0030) bis 'DIGIT NINE' (U+0039)) anstelle von oberflächlich ähnlichen Unicode-Symbolen.",
        "fr": "Le prix d'offre d'un produit, ou d'un composant de prix lorsqu'il est attaché à PriceSpecification et à ses sous-types. Conseils d'utilisation : * Utilisez la propriété priceCurrency (avec les formats standard : format de devise ISO 4217, par exemple \"USD\" ; symbole boursier pour les crypto-monnaies, par exemple \"BTC\" ; noms connus pour les systèmes d'échange locaux (LETS) et d'autres types de devises, par exemple \"Ithaca HOUR\") au lieu d'inclure des symboles ambigus tels que '$' dans la valeur. * Utilisez '.' (Unicode 'FULL STOP' (U+002E)) plutôt que ',' pour indiquer une décimale. Évitez d'utiliser ces symboles comme séparateur de lisibilité. * Notez que les syntaxes RDFa et Microdata permettent toutes deux l'utilisation d'un attribut \"content=\" pour publier des valeurs simples lisibles par machine à côté d'un formatage plus convivial. * Utilisez des valeurs de 0123456789 (Unicode 'DIGIT ZERO' (U+0030) à 'DIGIT NINE' (U+0039)) plutôt que des symboles Unicode superficiellement similaires."
      },
      "value_suffix": "{{priceCurrency}}",
      "value_format": "ISO 4217"
    },
    "priceCurrency": {
      "attribute_kind": [
        "text"
      ],
      "name": "priceCurrency",
      "title": {
        "en": "Price Currency",
        "pt": "Moeda do Preço",
        "es": "Moneda del Precio",
        "it": "Valuta del Prezzo",
        "de": "Preiswährung",
        "fr": "Devise du Prix"
      },
      "description": {
        "en": "The currency of the price, or a price component when attached to PriceSpecification and its subtypes. Use standard formats: ISO 4217 currency format, e.g. \"USD\"; Ticker symbol for cryptocurrencies, e.g. \"BTC\"; well known names for Local Exchange Trading Systems (LETS) and other currency types, e.g. \"Ithaca HOUR\".",
        "pt": "A moeda do preço, ou um componente de preço quando anexado a PriceSpecification e seus subtipos. Use formatos padrão: formato de moeda ISO 4217, por exemplo, \"USD\"; símbolo de ticker para criptomoedas, por exemplo, \"BTC\"; nomes conhecidos para Local Exchange Trading Systems (LETS) e outros tipos de moeda, por exemplo, \"Ithaca HOUR\".",
        "es": "La moneda del precio, o un componente de precio cuando se adjunta a PriceSpecification y sus subtipos. Use formatos estándar: formato de moneda ISO 4217, por ejemplo, \"USD\"; símbolo bursátil para criptomonedas, por ejemplo, \"BTC\"; nombres conocidos para Sistemas de Intercambio Local (LETS) y otros tipos de moneda, por ejemplo, \"Ithaca HOUR\".",
        "it": "La valuta del prezzo, o un componente di prezzo quando allegato a PriceSpecification e ai suoi sottotipi. Utilizzare formati standard: formato valuta ISO 4217, ad esempio \"USD\"; simbolo ticker per le criptovalute, ad esempio \"BTC\"; nomi noti per i Local Exchange Trading Systems (LETS) e altri tipi di valuta, ad esempio \"Ithaca HOUR\".",
        "de": "Die Währung des Preises oder einer Preiskomponente, wenn sie an PriceSpecification und ihre Untertypen angehängt ist. Verwenden Sie Standardformate: ISO 4217 Währungsformat, z. B. \"USD\"; Tickersymbol für Kryptowährungen, z. B. \"BTC\"; bekannte Namen für Local Exchange Trading Systems (LETS) und andere Währungstypen, z. B. \"Ithaca HOUR\".",
        "fr": "La devise du prix, ou d'un composant de prix lorsqu'il est attaché à PriceSpecification et à ses sous-types. Utilisez les formats standard : format de devise ISO 4217, par exemple \"USD\" ; symbole boursier pour les crypto-monnaies, par exemple \"BTC\" ; noms connus pour les systèmes d'échange locaux (LETS) et d'autres types de devises, par exemple \"Ithaca HOUR\"."
      },
      "value_format": "ISO 4217"
    },
    "priceSpecification": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "priceSpecification",
      "title": {
        "en": "Price Specification",
        "pt": "Especificação de Preço",
        "es": "Especificación de Precio",
        "it": "Specificazione del Prezzo",
        "de": "Preisspezifikation",
        "fr": "Spécification de Prix"
      },
      "description": {
        "en": "One or more detailed price specifications, indicating the unit price and delivery or payment charges.",
        "pt": "Uma ou mais especificações de preço detalhadas, indicando o preço unitário e as taxas de entrega ou pagamento.",
        "es": "Una o más especificaciones de precio detalladas, que indican el precio unitario y los cargos de entrega o pago.",
        "it": "Una o più specifiche dettagliate del prezzo, che indicano il prezzo unitario e le spese di consegna o di pagamento.",
        "de": "Eine oder mehrere detaillierte Preisspezifikationen, die den Stückpreis sowie Liefer- oder Zahlungsgebühren angeben.",
        "fr": "Une ou plusieurs spécifications de prix détaillées, indiquant le prix unitaire et les frais de livraison ou de paiement."
      },
      "pointer": {
        "target_entity": "PriceSpecification"
      }
    },
    "recipient": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "recipient",
      "title": {
        "en": "Recipient",
        "pt": "Recipiente",
        "es": "Destinatario",
        "it": "Destinatario",
        "de": "Empfänger",
        "fr": "Destinataire"
      },
      "description": {
        "en": "A sub property of participant. The participant who is at the receiving end of the action.",
        "pt": "Uma subpropriedade de participante. O participante que está no lado receptor da ação.",
        "es": "Una subpropiedad de participante. El participante que está en el extremo receptor de la acción.",
        "it": "Una sotto-proprietà di partecipante. Il partecipante all'estremità ricevente dell'azione.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der Teilnehmer, der am Empfangsende der Aktion steht.",
        "fr": "Une sous-propriété de participant. Le participant qui est à l'extrémité réceptrice de l'action."
      },
      "pointer": {
        "target_entity": [
          "ContactPoint",
          "Person",
          "Organization",
          "Audience"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DOWNLOAD_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DownloadAction",
  "title": {
    "en": "Download Action",
    "pt": "Ação de Download",
    "es": "Acción de Descarga",
    "it": "Azione di download",
    "de": "Download-Aktion",
    "fr": "Action de téléchargement"
  },
  "description": {
    "pt": "Ato de transferir um ficheiro ou recurso digital de uma origem remota para um dispositivo local."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TransferAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_GIVE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "GiveAction",
  "title": {
    "en": "Give Action",
    "pt": "Ação de Dar",
    "es": "Acción de Dar",
    "it": "Azione di dare",
    "de": "Aktion geben",
    "fr": "Action de donner"
  },
  "description": {
    "pt": "Ato de transferir a posse de um objeto a um destinatário sem exigir contrapartida."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TransferAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "recipient": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "recipient",
      "title": {
        "en": "Recipient",
        "pt": "Recipiente",
        "es": "Destinatario",
        "it": "Destinatario",
        "de": "Empfänger",
        "fr": "Destinataire"
      },
      "description": {
        "en": "A sub property of participant. The participant who is at the receiving end of the action.",
        "pt": "Uma subpropriedade de participante. O participante que está no lado receptor da ação.",
        "es": "Una subpropiedad de participante. El participante que está en el extremo receptor de la acción.",
        "it": "Una sotto-proprietà di partecipante. Il partecipante all'estremità ricevente dell'azione.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der Teilnehmer, der am Empfangsende der Aktion steht.",
        "fr": "Une sous-propriété de participant. Le participant qui est à l'extrémité réceptrice de l'action."
      },
      "pointer": {
        "target_entity": [
          "ContactPoint",
          "Person",
          "Organization",
          "Audience"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_LEND_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LendAction",
  "title": {
    "en": "Lend Action",
    "pt": "Ação de Emprestar",
    "es": "Acción de Prestar",
    "it": "Azione di prestare",
    "de": "Leihaktion",
    "fr": "Action de prêter"
  },
  "description": {
    "pt": "Ato de ceder temporariamente um objeto a alguém sob condição de devolução."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TransferAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "borrower": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "borrower",
      "title": {
        "en": "Borrower",
        "pt": "Mutuário",
        "es": "Prestatario",
        "it": "Mutuatario",
        "de": "Kreditnehmer",
        "fr": "Emprunteur"
      },
      "description": {
        "en": "A sub property of participant. The person that borrows the object being lent.",
        "pt": "Uma subpropriedade de participante. A pessoa que pede emprestado o objeto que está sendo emprestado.",
        "es": "Una subpropiedad de participante. La persona que pide prestado el objeto que se está prestando.",
        "it": "Una sotto-proprietà del partecipante. La persona che prende in prestito l'oggetto che viene prestato.",
        "de": "Eine Untereigenschaft von Teilnehmer. Die Person, die das geliehene Objekt ausleiht.",
        "fr": "Une sous-propriété de participant. La personne qui emprunte l'objet prêté."
      },
      "pointer": {
        "target_entity": "Person"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MONEY_TRANSFER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MoneyTransfer",
  "title": {
    "en": "Money Transfer",
    "pt": "Transferência de Dinheiro",
    "es": "Transferencia de Dinero",
    "it": "Trasferimento di denaro",
    "de": "Geldüberweisung",
    "fr": "Transfert d'argent"
  },
  "description": {
    "pt": "Ato de transferir fundos monetários de uma conta ou entidade de origem para um beneficiário."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TransferAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "amount": {
      "attribute_kind": [
        "number",
        "pointer"
      ],
      "name": "amount",
      "title": {
        "en": "Amount",
        "pt": "Quantia",
        "es": "Cantidad",
        "it": "Importo",
        "de": "Betrag",
        "fr": "Montant"
      },
      "description": {
        "en": "The amount of money.",
        "pt": "A quantia de dinheiro.",
        "es": "La cantidad de dinero.",
        "it": "L'importo di denaro.",
        "de": "Der Geldbetrag.",
        "fr": "Le montant d'argent."
      },
      "pointer": {
        "target_entity": "MonetaryAmount"
      }
    },
    "beneficiaryBank": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "beneficiaryBank",
      "title": {
        "en": "Beneficiary Bank",
        "pt": "Banco Beneficiário",
        "es": "Banco Beneficiario",
        "it": "Banca Beneficiaria",
        "de": "Begünstigte Bank",
        "fr": "Banque Bénéficiaire"
      },
      "description": {
        "en": "A bank or bank’s branch, financial institution or international financial institution operating the beneficiary’s bank account or releasing funds for the beneficiary.",
        "pt": "Um banco ou agência bancária, instituição financeira ou instituição financeira internacional que opera a conta bancária do beneficiário ou libera fundos para o beneficiário.",
        "es": "Un banco o sucursal bancaria, institución financiera o institución financiera internacional que opera la cuenta bancaria del beneficiario o libera fondos para el beneficiario.",
        "it": "Una banca o filiale bancaria, istituzione finanziaria o istituzione finanziaria internazionale che gestisce il conto bancario del beneficiario o rilascia fondi per il beneficiario.",
        "de": "Eine Bank oder Bankfiliale, ein Finanzinstitut oder ein internationales Finanzinstitut, das das Bankkonto des Begünstigten betreibt oder Gelder für den Begünstigten freigibt.",
        "fr": "Une banque ou une succursale bancaire, une institution financière ou une institution financière internationale gérant le compte bancaire du bénéficiaire ou libérant des fonds pour le bénéficiaire."
      },
      "pointer": {
        "target_entity": "BankOrCreditUnion"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_RECEIVE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ReceiveAction",
  "title": {
    "en": "Receive Action",
    "pt": "Ação de Receber",
    "es": "Acción de Recibir",
    "it": "Azione di ricezione",
    "de": "Aktion empfangen",
    "fr": "Action de réception"
  },
  "description": {
    "pt": "Ato de receber fisicamente ou digitalmente um objeto proveniente de um remetente."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TransferAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "deliveryMethod": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "deliveryMethod",
      "title": {
        "en": "Delivery Method",
        "pt": "Método de Entrega",
        "es": "Método de Entrega",
        "it": "Metodo di Consegna",
        "de": "Liefermethode",
        "fr": "Méthode de Livraison"
      },
      "description": {
        "en": "A sub property of instrument. The method of delivery.",
        "pt": "Uma subpropriedade de instrumento. O método de entrega.",
        "es": "Una subpropiedad de instrumento. El método de entrega.",
        "it": "Una sotto-proprietà di strumento. Il metodo di consegna.",
        "de": "Eine Untereigenschaft des Instruments. Die Liefermethode.",
        "fr": "Une sous-propriété d'instrument. Le mode de livraison."
      },
      "pointer": {
        "target_entity": "DeliveryMethod"
      }
    },
    "sender": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "sender",
      "title": {
        "en": "Sender",
        "pt": "Remetente",
        "es": "Remitente",
        "it": "Mittente",
        "de": "Absender",
        "fr": "Expéditeur"
      },
      "description": {
        "en": "A sub property of participant. The participant who is at the sending end of the action.",
        "pt": "Uma subpropriedade de participante. O participante que está na extremidade de envio da ação.",
        "es": "Una subpropiedad de participante. El participante que está en el extremo emisor de la acción.",
        "it": "Una sotto-proprietà del partecipante. Il partecipante che è all'estremità mittente dell'azione.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der Teilnehmer, der am sendenden Ende der Aktion steht.",
        "fr": "Une sous-propriété de participant. Le participant qui est à l'extrémité d'envoi de l'action."
      },
      "pointer": {
        "target_entity": [
          "Organization",
          "Audience",
          "Person"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_RETURN_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ReturnAction",
  "title": {
    "en": "Return Action",
    "pt": "Ação de Retorno",
    "es": "Acción de Regreso",
    "it": "Azione di ritorno",
    "de": "Rückgabeaktion",
    "fr": "Action de retour"
  },
  "description": {
    "pt": "Ato de devolver um objeto previamente recebido, comprado ou emprestado ao seu remetente."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TransferAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "recipient": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "recipient",
      "title": {
        "en": "Recipient",
        "pt": "Recipiente",
        "es": "Destinatario",
        "it": "Destinatario",
        "de": "Empfänger",
        "fr": "Destinataire"
      },
      "description": {
        "en": "A sub property of participant. The participant who is at the receiving end of the action.",
        "pt": "Uma subpropriedade de participante. O participante que está no lado receptor da ação.",
        "es": "Una subpropiedad de participante. El participante que está en el extremo receptor de la acción.",
        "it": "Una sotto-proprietà di partecipante. Il partecipante all'estremità ricevente dell'azione.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der Teilnehmer, der am Empfangsende der Aktion steht.",
        "fr": "Une sous-propriété de participant. Le participant qui est à l'extrémité réceptrice de l'action."
      },
      "pointer": {
        "target_entity": [
          "ContactPoint",
          "Person",
          "Organization",
          "Audience"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SEND_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SendAction",
  "title": {
    "en": "Send Action",
    "pt": "Ação de Envio",
    "es": "Acción de Enviar",
    "it": "Azione di invio",
    "de": "Sendeaktion",
    "fr": "Action d'envoi"
  },
  "description": {
    "pt": "Ato de enviar ou despachar um objeto ou mensagem para um destinatário."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TransferAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "deliveryMethod": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "deliveryMethod",
      "title": {
        "en": "Delivery Method",
        "pt": "Método de Entrega",
        "es": "Método de Entrega",
        "it": "Metodo di Consegna",
        "de": "Liefermethode",
        "fr": "Méthode de Livraison"
      },
      "description": {
        "en": "A sub property of instrument. The method of delivery.",
        "pt": "Uma subpropriedade de instrumento. O método de entrega.",
        "es": "Una subpropiedad de instrumento. El método de entrega.",
        "it": "Una sotto-proprietà di strumento. Il metodo di consegna.",
        "de": "Eine Untereigenschaft des Instruments. Die Liefermethode.",
        "fr": "Une sous-propriété d'instrument. Le mode de livraison."
      },
      "pointer": {
        "target_entity": "DeliveryMethod"
      }
    },
    "recipient": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "recipient",
      "title": {
        "en": "Recipient",
        "pt": "Recipiente",
        "es": "Destinatario",
        "it": "Destinatario",
        "de": "Empfänger",
        "fr": "Destinataire"
      },
      "description": {
        "en": "A sub property of participant. The participant who is at the receiving end of the action.",
        "pt": "Uma subpropriedade de participante. O participante que está no lado receptor da ação.",
        "es": "Una subpropiedad de participante. El participante que está en el extremo receptor de la acción.",
        "it": "Una sotto-proprietà di partecipante. Il partecipante all'estremità ricevente dell'azione.",
        "de": "Eine Untereigenschaft von Teilnehmer. Der Teilnehmer, der am Empfangsende der Aktion steht.",
        "fr": "Une sous-propriété de participant. Le participant qui est à l'extrémité réceptrice de l'action."
      },
      "pointer": {
        "target_entity": [
          "ContactPoint",
          "Person",
          "Organization",
          "Audience"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_TAKE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TakeAction",
  "title": {
    "en": "Take Action",
    "pt": "Ação de Tomar",
    "es": "Acción de Tomar",
    "it": "Azione di prendere",
    "de": "Aktion nehmen",
    "fr": "Action de prendre"
  },
  "description": {
    "pt": "Ato de tomar posse ou apropriar-se de um objeto a partir de uma origem."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TransferAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_UPDATE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "UpdateAction",
  "title": {
    "en": "Update Action",
    "pt": "Ação de Atualização",
    "es": "Acción de Actualización",
    "it": "Azione di Aggiornamento",
    "de": "Aktualisierungsaktion",
    "fr": "Action de Mise à Jour"
  },
  "description": {
    "pt": "Ato de gerir e alterar o conteúdo ou estado de um objeto ou coleção."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Action",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AddAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DeleteAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ReplaceAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "targetCollection": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "targetCollection",
      "title": {
        "en": "Target Collection",
        "pt": "Coleção Alvo",
        "es": "Colección Objetivo",
        "it": "Collezione Target",
        "de": "Zielsammlung",
        "fr": "Collection Cible"
      },
      "description": {
        "en": "A sub property of object. The collection target of the action.",
        "pt": "Uma subpropriedade de objeto. A coleção alvo da ação.",
        "es": "Una subpropiedad de objeto. La colección objetivo de la acción.",
        "it": "Una sotto-proprietà dell'oggetto. La collezione target dell'azione.",
        "de": "Eine Untereigenschaft von Objekt. Die Zielsammlung der Aktion.",
        "fr": "Une sous-propriété d'objet. La collection cible de l'action."
      },
      "pointer": {
        "target_entity": "Thing"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ADD_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AddAction",
  "title": {
    "en": "Add Action",
    "pt": "Ação de Adicionar",
    "es": "Acción de Añadir",
    "it": "Azione di Aggiunta",
    "de": "Hinzufügeaktion",
    "fr": "Action d'Ajout"
  },
  "description": {
    "pt": "Ato de editar uma coleção adicionando-lhe um ou mais elementos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "UpdateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "InsertAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_INSERT_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "InsertAction",
  "title": {
    "en": "Insert Action",
    "pt": "Ação de Inserir",
    "es": "Acción de Inserción",
    "it": "Azione di Inserimento",
    "de": "Einfügeaktion",
    "fr": "Action d'Insertion"
  },
  "description": {
    "pt": "Ato de adicionar um elemento numa posição específica de uma coleção ordenada."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AddAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "can_be": {
      "attribute_kind": [
        "association"
      ],
      "name": "can_be",
      "title": {
        "en": "Can Be",
        "pt": "Pode Ser",
        "es": "Puede Ser",
        "it": "Può Essere",
        "de": "Kann Sein",
        "fr": "Peut Être"
      },
      "description": {
        "en": "Child types in the schema.org hierarchy.",
        "pt": "Tipos filho na hierarquia schema.org.",
        "es": "Tipos hijo en la jerarquía schema.org.",
        "it": "Tipi figlio nella gerarchia schema.org.",
        "de": "Kindtypen in der schema.org-Hierarchie.",
        "fr": "Types enfants dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AppendAction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PrependAction",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "toLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "toLocation",
      "title": {
        "en": "To Location",
        "pt": "Para Localização",
        "es": "Hacia la Ubicación",
        "it": "A Luogo",
        "de": "Zu Ort",
        "fr": "À l'emplacement"
      },
      "description": {
        "en": "A sub property of location. The final location of the object or the agent after the action.",
        "pt": "Uma subpropriedade de localização. A localização final do objeto ou do agente após a ação.",
        "es": "Una subpropiedad de ubicación. La ubicación final del objeto o del agente después de la acción.",
        "it": "Una sotto-proprietà di posizione. La posizione finale dell'oggetto o dell'agente dopo l'azione.",
        "de": "Eine Untereigenschaft von Ort. Der Endort des Objekts oder des Akteurs nach der Aktion.",
        "fr": "Une sous-propriété de l'emplacement. L'emplacement final de l'objet ou de l'agent après l'action."
      },
      "pointer": {
        "target_entity": "Place"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_APPEND_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AppendAction",
  "title": {
    "en": "Append Action",
    "pt": "Ação de Anexar",
    "es": "Acción de Anexar",
    "it": "Azione di Aggiunta",
    "de": "Anfügeaktion",
    "fr": "Action d'Ajout en Fin"
  },
  "description": {
    "pt": "Ato de inserir um elemento no final de uma coleção ordenada."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "InsertAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PREPEND_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PrependAction",
  "title": {
    "en": "Prepend Action",
    "pt": "Ação de Preceder",
    "es": "Acción de Anteponer",
    "it": "Azione di Anteposizione",
    "de": "Voranstellaktion",
    "fr": "Action d'Ajout en Début"
  },
  "description": {
    "pt": "Ato de inserir um elemento no início de uma coleção ordenada."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "InsertAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DELETE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DeleteAction",
  "title": {
    "en": "Delete Action",
    "pt": "Ação de Excluir",
    "es": "Acción de Eliminar",
    "it": "Azione di Eliminazione",
    "de": "Löschaktion",
    "fr": "Action de Suppression"
  },
  "description": {
    "pt": "Ato de remover ou eliminar um elemento de uma coleção ou sistema."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "UpdateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_REPLACE_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ReplaceAction",
  "title": {
    "en": "Replace Action",
    "pt": "Ação de Substituir",
    "es": "Acción de Reemplazar",
    "it": "Azione di Sostituzione",
    "de": "Ersetzungsaktion",
    "fr": "Action de Remplacement"
  },
  "description": {
    "pt": "Ato de editar uma coleção substituindo um elemento existente por outro."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "UpdateAction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "replacee": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "replacee",
      "title": {
        "en": "Replacee",
        "pt": "Substituído",
        "es": "Sustituido",
        "it": "Sostituito",
        "de": "Zu ersetzendes Objekt",
        "fr": "Remplacé"
      },
      "description": {
        "en": "A sub property of object. The object that is being replaced.",
        "pt": "Uma subpropriedade de um objeto. O objeto que está sendo substituído.",
        "es": "Una subpropiedad de objeto. El objeto que está siendo reemplazado.",
        "it": "Una sotto-proprietà di un oggetto. L'oggetto che viene sostituito.",
        "de": "Eine Untereigenschaft eines Objekts. Das Objekt, das ersetzt wird.",
        "fr": "Une sous-propriété d'un objet. L'objet qui est remplacé."
      },
      "pointer": {
        "target_entity": "Thing"
      }
    },
    "replacer": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "replacer",
      "title": {
        "en": "Replacer",
        "pt": "Substituinte",
        "es": "Sustituto",
        "it": "Sostituto",
        "de": "Ersetzendes Objekt",
        "fr": "Remplaçant"
      },
      "description": {
        "en": "A sub property of object. The object that replaces.",
        "pt": "Uma subpropriedade de um objeto. O objeto que substitui.",
        "es": "Una subpropiedad de objeto. El objeto que reemplaza.",
        "it": "Una sotto-proprietà di un oggetto. L'oggetto che sostituisce.",
        "de": "Eine Untereigenschaft eines Objekts. Das Objekt, das ersetzt.",
        "fr": "Une sous-propriété d'un objet. L'objet qui remplace."
      },
      "pointer": {
        "target_entity": "Thing"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};
