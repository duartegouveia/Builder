export const SCHEMA_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Action",
  "title": {
    "en": "Action",
    "pt": "ação",
    "es": "acción",
    "it": "azione",
    "de": "Aktion",
    "fr": "action"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
      "name": {
        "en": "startTime"
      },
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
      "name": {
        "en": "endTime"
      },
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
      "name": {
        "en": "location"
      },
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
      "name": {
        "en": "actionStatus"
      },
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
      "name": {
        "en": "actionProcess"
      },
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
      "name": {
        "en": "agent"
      },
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
      "name": {
        "en": "error"
      },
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
      "name": {
        "en": "instrument"
      },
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
      "name": {
        "en": "object"
      },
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
      "name": {
        "en": "participant"
      },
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
      "name": {
        "en": "provider"
      },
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
      "name": {
        "en": "result"
      },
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
      "name": {
        "en": "target"
      },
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
    "pt": "ação de alcançar",
    "es": "acción de lograr",
    "it": "azione di raggiungere",
    "de": "Erfolgsaktion",
    "fr": "action de réalisation"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
    "pt": "ação de perder",
    "es": "acción de perder",
    "it": "azione di perdere",
    "de": "Verlieraktion",
    "fr": "action de perdre"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "winner"
      },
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
    "pt": "ação de empatar",
    "es": "acción de empatar",
    "it": "azione di pareggio",
    "de": "Unentschieden-Aktion",
    "fr": "action de nul"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de ganhar",
    "es": "acción de ganar",
    "it": "azione di vincere",
    "de": "Gewinnaktion",
    "fr": "action de gagner"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "loser"
      },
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
    "pt": "ação de avaliar",
    "es": "acción de evaluar",
    "it": "azione di valutare",
    "de": "Bewertungsaktion",
    "fr": "action d'évaluation"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
    "pt": "ação de escolher",
    "es": "acción de elegir",
    "it": "azione di scegliere",
    "de": "Auswahlaktion",
    "fr": "action de choix"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
      "name": {
        "en": "actionOption"
      },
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
    "pt": "ação de votar",
    "es": "acción de votar",
    "it": "azione di votare",
    "de": "Abstimmungsaktion",
    "fr": "action de vote"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "candidate"
      },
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
    "pt": "ação de ignorar",
    "es": "acción de ignorar",
    "it": "azione di ignorare",
    "de": "Ignorieraktion",
    "fr": "action d'ignorer"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de reagir",
    "es": "acción de reaccionar",
    "it": "azione di reagire",
    "de": "Reaktionsaktion",
    "fr": "action de réagir"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
    "pt": "ação de concordar",
    "es": "acción de acordar",
    "it": "azione di concordare",
    "de": "Zustimmungsaktion",
    "fr": "action d'accord"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de discordar",
    "es": "acción de discrepar",
    "it": "azione di disaccordo",
    "de": "Ablehnungsaktion",
    "fr": "action de désaccord"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de não gostar",
    "es": "acción de no gustar",
    "it": "azione di non gradire",
    "de": "Nichtgefallen-Aktion",
    "fr": "action de ne pas aimer"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de apoiar",
    "es": "acción de respaldar",
    "it": "azione di sostenere",
    "de": "Befürwortungsaktion",
    "fr": "action d'approbation"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "endorsee"
      },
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
    "pt": "ação de gostar",
    "es": "acción de gustar",
    "it": "azione di piacere",
    "de": "Gefallensaktion",
    "fr": "action d'aimer"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de querer",
    "es": "acción de querer",
    "it": "azione di volere",
    "de": "Wunschaktion",
    "fr": "action de vouloir"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de revisar",
    "es": "acción de revisar",
    "it": "azione di revisione",
    "de": "Überprüfungsaktion",
    "fr": "action de révision"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "resultReview"
      },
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
    "pt": "ação de consumir",
    "es": "acción de consumir",
    "it": "azione di consumare",
    "de": "Konsumaktion",
    "fr": "action de consommer"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
      "name": {
        "en": "actionAccessibilityRequirement"
      },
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
      "name": {
        "en": "expectsAcceptanceOf"
      },
      "title": {
        "en": "Expects Acceptance Of",
        "pt": "Espera Aceitação De",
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
    "pt": "ação de beber",
    "es": "acción de beber",
    "it": "azione di bere",
    "de": "Trinkaktion",
    "fr": "action de boire"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de comer",
    "es": "acción de comer",
    "it": "azione di mangiare",
    "de": "Essensaktion",
    "fr": "action de manger"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de instalar",
    "es": "acción de instalar",
    "it": "azione di installare",
    "de": "Installationsaktion",
    "fr": "action d'installation"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de ouvir",
    "es": "acción de escuchar",
    "it": "azione di ascoltare",
    "de": "Hör-Aktion",
    "fr": "action d'écoute"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de jogar",
    "es": "acción de jugar",
    "it": "azione di giocare",
    "de": "Spielaktion",
    "fr": "action de jouer"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "gameAvailabilityType"
      },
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
    "pt": "ação de ler",
    "es": "acción de leer",
    "it": "azione di leggere",
    "de": "Leseaktion",
    "fr": "action de lire"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de usar",
    "es": "acción de usar",
    "it": "azione di usare",
    "de": "Nutzungsaktion",
    "fr": "action d'utiliser"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
    "pt": "ação de usar",
    "es": "acción de vestir",
    "it": "azione di indossare",
    "de": "Trageaktion",
    "fr": "action de porter"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de ver",
    "es": "acción de ver",
    "it": "azione di visualizzare",
    "de": "Betrachtungsaktion",
    "fr": "action de voir"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de assistir",
    "es": "acción de mirar",
    "it": "azione di guardare",
    "de": "Beobachtungsaktion",
    "fr": "action de regarder"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de controlar",
    "es": "acción de controlar",
    "it": "azione di controllo",
    "de": "Kontrollaktion",
    "fr": "action de contrôle"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
    "pt": "ação de ativar",
    "es": "acción de activar",
    "it": "azione di attivare",
    "de": "Aktivierungsaktion",
    "fr": "action d'activation"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de autenticar",
    "es": "acción de autenticar",
    "it": "azione di autenticare",
    "de": "Authentifizierungsaktion",
    "fr": "action d'authentification"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de desativar",
    "es": "acción de desactivar",
    "it": "azione di disattivare",
    "de": "Deaktivierungsaktion",
    "fr": "action de désactivation"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de login",
    "es": "acción de iniciar sesión",
    "it": "azione di login",
    "de": "Login-Aktion",
    "fr": "action de connexion"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de redefinir senha",
    "es": "acción de restablecer contraseña",
    "it": "azione di reimpostare la password",
    "de": "Passwort zurücksetzen",
    "fr": "action de réinitialisation de mot de passe"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de retomar",
    "es": "acción de reanudar",
    "it": "azione di riprendere",
    "de": "Fortsetzungsaktion",
    "fr": "action de reprendre"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de suspender",
    "es": "acción de suspender",
    "it": "azione di sospendere",
    "de": "Sperrungsaktion",
    "fr": "action de suspendre"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
    "pt": "ação de criar",
    "es": "acción de crear",
    "it": "azione di creare",
    "de": "Erstellungsaktion",
    "fr": "action de créer"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
    "pt": "ação de cozinhar",
    "es": "acción de cocinar",
    "it": "azione di cucinare",
    "de": "Kochaktion",
    "fr": "action de cuisiner"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "foodEstablishment"
      },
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
      "name": {
        "en": "foodEvent"
      },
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
      "name": {
        "en": "recipe"
      },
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
    "pt": "ação de desenhar",
    "es": "acción de dibujar",
    "it": "azione di disegnare",
    "de": "Zeichenaktion",
    "fr": "action de dessiner"
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "inLanguage"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "deliveryMethod"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
      "name": {
        "en": "about"
      },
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
      "name": {
        "en": "inLanguage"
      },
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
      "name": {
        "en": "recipient"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "question"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "resultComment"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
      "name": {
        "en": "event"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "additionalNumberOfGuests"
      },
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
      "name": {
        "en": "comment"
      },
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
      "name": {
        "en": "rsvpResponse"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "event"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "resultComment"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "followee"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "event"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "event"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
      "name": {
        "en": "fromLocation"
      },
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
      "name": {
        "en": "toLocation"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "distance"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "recipient"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
      "name": {
        "en": "scheduledTime"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
      "name": {
        "en": "audience"
      },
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
      "name": {
        "en": "event"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "exerciseType"
      },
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
      "name": {
        "en": "distance"
      },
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
      "name": {
        "en": "diet"
      },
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
      "name": {
        "en": "exerciseCourse"
      },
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
      "name": {
        "en": "exercisePlan"
      },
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
      "name": {
        "en": "exerciseRelatedDiet"
      },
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
      "name": {
        "en": "fromLocation"
      },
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
      "name": {
        "en": "opponent"
      },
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
      "name": {
        "en": "sportsActivityLocation"
      },
      "title": {
        "en": "Sports Activity Location",
        "pt": "Local de Atividade Esportiva",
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
      "name": {
        "en": "sportsEvent"
      },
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
      "name": {
        "en": "sportsTeam"
      },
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
      "name": {
        "en": "toLocation"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "entertainmentBusiness"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "query"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "startOffset"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "eduQuestionType"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
      "name": {
        "en": "price"
      },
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
      "name": {
        "en": "priceCurrency"
      },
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
      "name": {
        "en": "priceSpecification"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "seller"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "deliveryMethod"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "recipient"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "landlord"
      },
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
      "name": {
        "en": "realEstateAgent"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "buyer"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "recipient"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
      "name": {
        "en": "fromLocation"
      },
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
      "name": {
        "en": "toLocation"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "lender"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "price"
      },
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
      "name": {
        "en": "priceCurrency"
      },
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
      "name": {
        "en": "priceSpecification"
      },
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
      "name": {
        "en": "recipient"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "recipient"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "borrower"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "amount"
      },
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
      "name": {
        "en": "beneficiaryBank"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "deliveryMethod"
      },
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
      "name": {
        "en": "sender"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "recipient"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "deliveryMethod"
      },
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
      "name": {
        "en": "recipient"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
      "name": {
        "en": "targetCollection"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "can_be"
      },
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
      "name": {
        "en": "toLocation"
      },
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "en": "id"
      },
      "title": {
        "en": "ID"
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "is_a"
      },
      "title": {
        "en": "Is A",
        "pt": "É Um",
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
      "name": {
        "en": "replacee"
      },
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
      "name": {
        "en": "replacer"
      },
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
