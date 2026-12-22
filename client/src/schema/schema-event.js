/**
 * Schema.org Event hierarchy — all event types and subtypes.
 * Entities: 36 (Event, BusinessEvent, MusicEvent, SportsEvent, UserInteraction, etc.)
 * Hierarchy parent: Thing
 * Format: Each entity is an exported JSON constant with { pot, guid, name, title, columns, rel_options, items }.
 * Columns use attribute_kind arrays, i18n titles/descriptions (en, pt, es, it, de, fr), and typed sub-configs (association, pointer).
 * Lines: ~4,257
 */
export const SCHEMA_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Event",
  "title": {
    "en": "Event",
    "pt": "Evento",
    "es": "Evento",
    "it": "Evento",
    "de": "Veranstaltung",
    "fr": "Événement"
  },
  "description": {
    "pt": "Um acontecimento que ocorre num determinado momento e local, como um concerto, conferência ou festival."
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
            "counterpart_entity": "BusinessEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ChildrensEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ComedyEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ConferenceEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "CourseInstance",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DanceEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DeliveryEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "EducationEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "EventSeries",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ExhibitionEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Festival",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "FoodEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Hackathon",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LiteraryEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MusicEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PerformingArtsEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PublicationEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SaleEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ScreeningEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SocialEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SportsEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TheaterEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "UserInteraction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "VisualArtsEvent",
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
    "keywords": {
      "attribute_kind": [
        "text",
        "pointer",
        "url"
      ],
      "name": "keywords",
      "title": {
        "en": "Keywords",
        "pt": "Palavras-chave",
        "es": "Palabras clave",
        "it": "Parole chiave",
        "de": "Schlüsselwörter",
        "fr": "Mots-clés"
      },
      "description": {
        "en": "Keywords or tags used to describe some item. Multiple textual entries in a keywords list are typically delimited by commas, or by repeating the property.",
        "pt": "Palavras-chave ou tags usadas para descrever um item. Múltiplas entradas textuais em uma lista de palavras-chave são tipicamente delimitadas por vírgulas, ou repetindo a propriedade.",
        "es": "Palabras clave o etiquetas utilizadas para describir un elemento. Las múltiples entradas textuales en una lista de palabras clave suelen estar delimitadas por comas o repitiendo la propiedad.",
        "it": "Parole chiave o tag utilizzati per descrivere un elemento. Le voci testuali multiple in un elenco di parole chiave sono tipicamente delimitate da virgole, o ripetendo la proprietà.",
        "de": "Keywords oder Tags, die zur Beschreibung eines Artikels verwendet werden. Mehrere texteingaben in einer Keyword-Liste werden typischerweise durch Kommas oder durch Wiederholung der Eigenschaft getrennt.",
        "fr": "Mots-clés ou balises utilisés pour décrire un élément. Les entrées textuelles multiples dans une liste de mots-clés sont généralement délimitées par des virgules ou par la répétition de la propriété."
      },
      "pointer": {
        "target_entity": "DefinedTerm"
      }
    },
    "composer": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "composer",
      "title": {
        "en": "Composer",
        "pt": "Compositor",
        "es": "Compositor",
        "it": "Compositore",
        "de": "Komponist",
        "fr": "Compositeur"
      },
      "description": {
        "en": "The person or organization who wrote a composition, or who is the composer of a work performed at some event.",
        "pt": "A pessoa ou organização que escreveu uma composição, ou que é o compositor de uma obra executada em algum evento.",
        "es": "La persona u organización que escribió una composición, o que es el compositor de una obra interpretada en algún evento.",
        "it": "La persona o l'organizzazione che ha scritto una composizione, o che è il compositore di un'opera eseguita in un evento.",
        "de": "Die Person oder Organisation, die eine Komposition geschrieben hat, oder die der Komponist eines Werkes ist, das bei einer Veranstaltung aufgeführt wurde.",
        "fr": "La personne ou l'organisation qui a écrit une composition, ou qui est le compositeur d'une œuvre exécutée lors d'un événement."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "Organization"
        ]
      }
    },
    "director": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "director",
      "title": {
        "en": "Director",
        "pt": "Diretor",
        "es": "Director",
        "it": "Regista",
        "de": "Regisseur",
        "fr": "Réalisateur"
      },
      "description": {
        "en": "A director of e.g. TV, radio, movie, video gaming etc. content, or of an event. Directors can be associated with individual items or with a series, episode, clip.",
        "pt": "Um diretor de, por exemplo, conteúdo de TV, rádio, cinema, videogames, etc., ou de um evento. Os diretores podem ser associados a itens individuais ou a uma série, episódio, clipe.",
        "es": "Un director de, por ejemplo, contenido de TV, radio, cine, videojuegos, etc., o de un evento. Los directores pueden asociarse con elementos individuales o con una serie, episodio, clip.",
        "it": "Un regista di, ad esempio, contenuti TV, radio, film, videogiochi ecc., o di un evento. I registi possono essere associati a singoli elementi o a una serie, episodio, clip.",
        "de": "Ein Regisseur von z.B. TV-, Radio-, Film-, Videospielinhalten etc. oder einer Veranstaltung. Regisseure können einzelnen Elementen oder einer Serie, Episode, einem Clip zugeordnet werden.",
        "fr": "Un réalisateur de, par exemple, contenu télévisuel, radiophonique, cinématographique, de jeux vidéo, etc., ou d'un événement. Les réalisateurs peuvent être associés à des éléments individuels ou à une série, un épisode, un clip."
      },
      "pointer": {
        "target_entity": "Person"
      }
    },
    "doorTime": {
      "attribute_kind": [
        "text",
        "datetime"
      ],
      "name": "doorTime",
      "title": {
        "en": "Door Time",
        "pt": "Hora de Abertura",
        "es": "Hora de Apertura",
        "it": "Ora di apertura",
        "de": "Einlasszeit",
        "fr": "Heure d'ouverture des portes"
      },
      "description": {
        "en": "The time admission will commence.",
        "pt": "A hora em que a admissão começará.",
        "es": "La hora en que comenzará la admisión.",
        "it": "L'ora in cui inizierà l'ammissione.",
        "de": "Die Zeit, zu der der Einlass beginnt.",
        "fr": "L'heure à laquelle l'admission commencera."
      }
    },
    "startDate": {
      "attribute_kind": [
        "datetime",
        "date"
      ],
      "name": "startDate",
      "title": {
        "en": "Start Date",
        "pt": "Data de Início",
        "es": "Fecha de Inicio",
        "it": "Data di Inizio",
        "de": "Startdatum",
        "fr": "Date de Début"
      },
      "description": {
        "en": "The start date and time of the item (in ISO 8601 date format).",
        "pt": "A data e hora de início do item (no formato de data ISO 8601).",
        "es": "La fecha y hora de inicio del elemento (en formato de fecha ISO 8601).",
        "it": "La data e l'ora di inizio dell'elemento (nel formato data ISO 8601).",
        "de": "Das Startdatum und die Startzeit des Elements (im ISO 8601 Datumsformat).",
        "fr": "La date et l'heure de début de l'élément (au format de date ISO 8601)."
      },
      "value_format": "ISO 8601"
    },
    "duration": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "duration",
      "title": {
        "en": "Duration",
        "pt": "Duração",
        "es": "Duración",
        "it": "Durata",
        "de": "Dauer",
        "fr": "Durée"
      },
      "description": {
        "en": "The duration of the item (movie, audio recording, event, etc.) in ISO 8601 duration format.",
        "pt": "A duração do item (filme, gravação de áudio, evento, etc.) no formato de duração ISO 8601.",
        "es": "La duración del elemento (película, grabación de audio, evento, etc.) en formato de duración ISO 8601.",
        "it": "La durata dell'elemento (film, registrazione audio, evento, ecc.) nel formato di durata ISO 8601.",
        "de": "Die Dauer des Elements (Film, Audioaufnahme, Veranstaltung usw.) im ISO 8601-Dauerformat.",
        "fr": "La durée de l'élément (film, enregistrement audio, événement, etc.) au format de durée ISO 8601."
      },
      "pointer": {
        "target_entity": [
          "Duration",
          "QuantitativeValue"
        ]
      },
      "value_format": "ISO 8601"
    },
    "endDate": {
      "attribute_kind": [
        "datetime",
        "date"
      ],
      "name": "endDate",
      "title": {
        "en": "End Date",
        "pt": "Data Final",
        "es": "Fecha de Finalización",
        "it": "Data di Fine",
        "de": "Enddatum",
        "fr": "Date de Fin"
      },
      "description": {
        "en": "The end date and time of the item (in ISO 8601 date format).",
        "pt": "A data e hora de término do item (no formato de data ISO 8601).",
        "es": "La fecha y hora de finalización del elemento (en formato de fecha ISO 8601).",
        "it": "La data e l'ora di fine dell'elemento (nel formato data ISO 8601).",
        "de": "Das Enddatum und die Endzeit des Elements (im ISO 8601 Datumsformat).",
        "fr": "La date et l'heure de fin de l'élément (au format de date ISO 8601)."
      },
      "value_format": "ISO 8601"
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
    "isAccessibleForFree": {
      "attribute_kind": [
        "checkbox"
      ],
      "name": "isAccessibleForFree",
      "title": {
        "en": "Is Accessible For Free",
        "pt": "É Acessível Gratuitamente",
        "es": "Es accesible gratis",
        "it": "È accessibile gratuitamente",
        "de": "Kostenloser Zugang",
        "fr": "Est accessible gratuitement"
      },
      "description": {
        "en": "A flag to signal that the item, event, or place is accessible for free.",
        "pt": "Um sinalizador para indicar que o item, evento ou local é acessível gratuitamente.",
        "es": "Un indicador para señalar que el artículo, evento o lugar es accesible de forma gratuita.",
        "it": "Un flag per segnalare che l'articolo, l'evento o il luogo è accessibile gratuitamente.",
        "de": "Ein Flag, um anzuzeigen, dass der Artikel, die Veranstaltung oder der Ort kostenlos zugänglich ist.",
        "fr": "Un drapeau pour signaler que l'article, l'événement ou le lieu est accessible gratuitement."
      }
    },
    "maximumAttendeeCapacity": {
      "attribute_kind": [
        "number"
      ],
      "name": "maximumAttendeeCapacity",
      "title": {
        "en": "Maximum Attendee Capacity",
        "pt": "Capacidade Máxima de Participantes",
        "es": "Capacidad Máxima de Asistentes",
        "it": "Capacità massima di partecipanti",
        "de": "Maximale Teilnehmerkapazität",
        "fr": "Capacité maximale de participants"
      },
      "description": {
        "en": "The total number of individuals that may attend an event or venue.",
        "pt": "O número total de indivíduos que podem participar num evento ou local.",
        "es": "El número total de individuos que pueden asistir a un evento o lugar.",
        "it": "Il numero totale di individui che possono partecipare a un evento o a un luogo.",
        "de": "Die Gesamtzahl der Personen, die an einem Event oder Veranstaltungsort teilnehmen können.",
        "fr": "Le nombre total de personnes pouvant assister à un événement ou dans un lieu."
      }
    },
    "maximumPhysicalAttendeeCapacity": {
      "attribute_kind": [
        "number"
      ],
      "name": "maximumPhysicalAttendeeCapacity",
      "title": {
        "en": "Maximum Physical Attendee Capacity",
        "pt": "Capacidade Máxima de Participantes Físicos",
        "es": "Capacidad Máxima de Asistentes Presenciales",
        "it": "Capacità massima di partecipanti fisici",
        "de": "Maximale physische Teilnehmerkapazität",
        "fr": "Capacité maximale d'accueil des participants physiques"
      },
      "description": {
        "en": "The maximum physical attendee capacity of an Event whose eventAttendanceMode is OfflineEventAttendanceMode (or the offline aspects, in the case of a MixedEventAttendanceMode).",
        "pt": "A capacidade máxima de participantes físicos de um Evento cujo eventAttendanceMode é OfflineEventAttendanceMode (ou os aspetos offline, no caso de um MixedEventAttendanceMode).",
        "es": "La capacidad máxima de asistentes presenciales de un Evento cuyo eventAttendanceMode es OfflineEventAttendanceMode (o los aspectos presenciales, en el caso de un MixedEventAttendanceMode).",
        "it": "La capacità massima di partecipanti fisici di un Evento il cui eventAttendanceMode è OfflineEventAttendanceMode (o gli aspetti offline, nel caso di un MixedEventAttendanceMode).",
        "de": "Die maximale physische Teilnehmerkapazität eines Events, dessen eventAttendanceMode OfflineEventAttendanceMode ist (oder die Offline-Aspekte, im Falle eines MixedEventAttendanceMode).",
        "fr": "La capacité maximale d'accueil des participants physiques d'un événement dont le mode de participation (eventAttendanceMode) est OfflineEventAttendanceMode (ou les aspects hors ligne, dans le cas d'un MixedEventAttendanceMode)."
      }
    },
    "maximumVirtualAttendeeCapacity": {
      "attribute_kind": [
        "number"
      ],
      "name": "maximumVirtualAttendeeCapacity",
      "title": {
        "en": "Maximum Virtual Attendee Capacity",
        "pt": "Capacidade Máxima de Participantes Virtuais",
        "es": "Capacidad Máxima de Asistentes Virtuales",
        "it": "Capacità massima di partecipanti virtuali",
        "de": "Maximale virtuelle Teilnehmerkapazität",
        "fr": "Capacité maximale d'accueil des participants virtuels"
      },
      "description": {
        "en": "The maximum virtual attendee capacity of an Event whose eventAttendanceMode is OnlineEventAttendanceMode (or the online aspects, in the case of a MixedEventAttendanceMode).",
        "pt": "A capacidade máxima de participantes virtuais de um evento cujo eventAttendanceMode é OnlineEventAttendanceMode (ou os aspetos online, no caso de um MixedEventAttendanceMode).",
        "es": "La capacidad máxima de asistentes virtuales de un Evento cuyo eventAttendanceMode es OnlineEventAttendanceMode (o los aspectos en línea, en el caso de un MixedEventAttendanceMode).",
        "it": "La capacità massima di partecipanti virtuali di un Evento il cui eventAttendanceMode è OnlineEventAttendanceMode (o gli aspetti online, nel caso di un MixedEventAttendanceMode).",
        "de": "Die maximale virtuelle Teilnehmerkapazität eines Events, dessen eventAttendanceMode OnlineEventAttendanceMode ist (oder die Online-Aspekte, im Falle eines MixedEventAttendanceMode).",
        "fr": "La capacité maximale d'accueil des participants virtuels d'un événement dont le mode de participation (eventAttendanceMode) est OnlineEventAttendanceMode (ou les aspects en ligne, dans le cas d'un MixedEventAttendanceMode)."
      }
    },
    "previousStartDate": {
      "attribute_kind": [
        "date"
      ],
      "name": "previousStartDate",
      "title": {
        "en": "Previous Start Date",
        "pt": "Data de Início Anterior",
        "es": "Fecha de Inicio Anterior",
        "it": "Data di Inizio Precedente",
        "de": "Vorheriges Startdatum",
        "fr": "Date de Début Précédente"
      },
      "description": {
        "en": "Used in conjunction with eventStatus for rescheduled or cancelled events. This property contains the previously scheduled start date. For rescheduled events, the startDate property should be used for the newly scheduled start date. In the (rare) case of an event that has been postponed and rescheduled multiple times, this field may be repeated.",
        "pt": "Usado em conjunto com o eventStatus para eventos reagendados ou cancelados. Esta propriedade contém a data de início previamente agendada. Para eventos reagendados, a propriedade startDate deve ser usada para a nova data de início agendada. No caso (raro) de um evento ter sido adiado e reagendado várias vezes, este campo pode ser repetido.",
        "es": "Se utiliza junto con eventStatus para eventos reprogramados o cancelados. Esta propiedad contiene la fecha de inicio programada previamente. Para eventos reprogramados, la propiedad startDate debe usarse para la nueva fecha de inicio programada. En el caso (raro) de que un evento haya sido pospuesto y reprogramado varias veces, este campo puede repetirse.",
        "it": "Utilizzato insieme a eventStatus per eventi riprogrammati o annullati. Questa proprietà contiene la data di inizio precedentemente programmata. Per gli eventi riprogrammati, la proprietà startDate dovrebbe essere utilizzata per la nuova data di inizio programmata. Nel caso (raro) di un evento che è stato posticipato e riprogrammato più volte, questo campo può essere ripetuto.",
        "de": "Wird in Verbindung mit eventStatus für verschobene oder abgesagte Veranstaltungen verwendet. Diese Eigenschaft enthält das zuvor geplante Startdatum. Bei verschobenen Veranstaltungen sollte die Eigenschaft startDate für das neu geplante Startdatum verwendet werden. In dem (seltenen) Fall, dass eine Veranstaltung mehrmals verschoben und neu geplant wurde, kann dieses Feld wiederholt werden.",
        "fr": "Utilisé conjointement avec eventStatus pour les événements reportés ou annulés. Cette propriété contient la date de début précédemment planifiée. Pour les événements reportés, la propriété startDate doit être utilisée pour la nouvelle date de début planifiée. Dans le cas (rare) où un événement a été reporté et replanifié plusieurs fois, ce champ peut être répété."
      }
    },
    "remainingAttendeeCapacity": {
      "attribute_kind": [
        "number"
      ],
      "name": "remainingAttendeeCapacity",
      "title": {
        "en": "Remaining Attendee Capacity",
        "pt": "Capacidade Restante de Participantes",
        "es": "Capacidad Restante de Asistentes",
        "it": "Capacità rimanente di partecipanti",
        "de": "Verbleibende Teilnehmerkapazität",
        "fr": "Capacité restante des participants"
      },
      "description": {
        "en": "The number of attendee places for an event that remain unallocated.",
        "pt": "O número de lugares de participantes para um evento que permanecem não atribuídos.",
        "es": "El número de plazas para asistentes a un evento que permanecen sin asignar.",
        "it": "Il numero di posti per i partecipanti a un evento che rimangono non assegnati.",
        "de": "Die Anzahl der noch nicht zugewiesenen Teilnehmerplätze für ein Event.",
        "fr": "Le nombre de places disponibles pour un événement qui restent inattribuées."
      }
    },
    "typicalAgeRange": {
      "attribute_kind": [
        "text"
      ],
      "name": "typicalAgeRange",
      "title": {
        "en": "Typical Age Range",
        "pt": "Faixa Etária Típica",
        "es": "Rango de Edad Típico",
        "it": "Fascia d'Età Tipica",
        "de": "Typische Altersspanne",
        "fr": "Tranche d'âge typique"
      },
      "description": {
        "en": "The typical expected age range, e.g. '7-9', '11-'.",
        "pt": "A faixa etária esperada típica, por exemplo, '7-9', '11-'.",
        "es": "El rango de edad esperado típico, por ejemplo, '7-9', '11-'.",
        "it": "La fascia d'età tipica prevista, ad esempio, '7-9', '11-'.",
        "de": "Der typische erwartete Altersbereich, z. B. '7-9', '11-'.",
        "fr": "La tranche d'âge typique prévue, par exemple '7-9', '11-'."
      }
    },
    "aggregateRating": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "aggregateRating",
      "title": {
        "en": "Aggregate Rating",
        "pt": "Avaliação Agregada",
        "es": "Calificación Agregada",
        "it": "Valutazione Aggregata",
        "de": "Gesamtbewertung",
        "fr": "Note agrégée"
      },
      "description": {
        "en": "The overall rating, based on a collection of reviews or ratings, of the item.",
        "pt": "A avaliação geral, baseada em uma coleção de críticas ou avaliações, do item.",
        "es": "La calificación general, basada en una colección de reseñas o calificaciones, del artículo.",
        "it": "La valutazione complessiva, basata su una raccolta di recensioni o valutazioni, dell'articolo.",
        "de": "Die Gesamtbewertung, basierend auf einer Sammlung von Rezensionen oder Bewertungen, des Artikels.",
        "fr": "L'évaluation globale, basée sur un ensemble d'avis ou de notations, de l'article."
      },
      "pointer": {
        "target_entity": "AggregateRating"
      }
    },
    "eventStatus": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "eventStatus",
      "title": {
        "en": "Event Status",
        "pt": "Estado do Evento",
        "es": "Estado del Evento",
        "it": "Stato dell'evento",
        "de": "Veranstaltungsstatus",
        "fr": "Statut de l'événement"
      },
      "description": {
        "en": "An eventStatus of an event represents its status; particularly useful when an event is cancelled or rescheduled.",
        "pt": "Um eventStatus de um evento representa o seu estado; particularmente útil quando um evento é cancelado ou reagendado.",
        "es": "Un eventStatus de un evento representa su estado; particularmente útil cuando un evento es cancelado o reprogramado.",
        "it": "Un eventStatus di un evento rappresenta il suo stato; particolarmente utile quando un evento viene annullato o riprogrammato.",
        "de": "Ein eventStatus eines Events stellt dessen Status dar; besonders nützlich, wenn ein Event abgesagt oder verschoben wird.",
        "fr": "Un eventStatus d'un événement représente son statut ; particulièrement utile lorsqu'un événement est annulé ou reporté."
      },
      "pointer": {
        "target_entity": "EventStatusType"
      }
    },
    "funding": {
      "attribute_kind": [
        "association"
      ],
      "name": "funding",
      "title": {
        "en": "Funding",
        "pt": "Financiamento",
        "es": "Financiación",
        "it": "Finanziamento",
        "de": "Finanzierung",
        "fr": "Financement"
      },
      "description": {
        "en": "A Grant that directly or indirectly provide funding or sponsorship for this item.",
        "pt": "Uma subvenção que direta ou indiretamente fornece financiamento ou patrocínio para este item.",
        "es": "Una subvención que directa o indirectamente proporciona financiación o patrocinio para este artículo.",
        "it": "Una sovvenzione che fornisce direttamente o indirettamente finanziamenti o sponsorizzazione per questo articolo.",
        "de": "Ein Zuschuss, der direkt oder indirekt Finanzierung oder Sponsoring für diesen Artikel bereitstellt.",
        "fr": "Une subvention qui fournit directement ou indirectement un financement ou un parrainage pour cet article."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Grant",
            "counterpart_association_att": "fundedItem"
          }
        ]
      }
    },
    "offers": {
      "attribute_kind": [
        "association"
      ],
      "name": "offers",
      "title": {
        "en": "Offers",
        "pt": "Ofertas",
        "es": "Ofertas",
        "it": "Offerte",
        "de": "Angebote",
        "fr": "Offres"
      },
      "description": {
        "en": "An offer to provide this item&#x2014;for example, an offer to sell a product, rent the DVD of a movie, perform a service, or give away tickets to an event. Use businessFunction to indicate the kind of transaction offered, i.e. sell, lease, etc. This property can also be used to describe a Demand. While this property is listed as expected on a number of common types, it can be used in others. In that case, using a second type, such as Product or a subtype of Product, can clarify the nature of the offer.",
        "pt": "Uma oferta para fornecer este item – por exemplo, uma oferta para vender um produto, alugar o DVD de um filme, executar um serviço ou dar ingressos para um evento. Use businessFunction para indicar o tipo de transação oferecida, ou seja, vender, alugar, etc. Esta propriedade também pode ser usada para descrever uma Demanda. Embora esta propriedade esteja listada como esperada em vários tipos comuns, ela pode ser usada em outros. Nesse caso, o uso de um segundo tipo, como Produto ou um subtipo de Produto, pode esclarecer a natureza da oferta.",
        "es": "Una oferta para proporcionar este artículo, por ejemplo, una oferta para vender un producto, alquilar el DVD de una película, realizar un servicio o regalar entradas para un evento. Utilice businessFunction para indicar el tipo de transacción ofrecida, es decir, vender, arrendar, etc. Esta propiedad también se puede utilizar para describir una Demanda. Si bien esta propiedad figura como esperada en varios tipos comunes, se puede utilizar en otros. En ese caso, el uso de un segundo tipo, como Producto o un subtipo de Producto, puede aclarar la naturaleza de la oferta.",
        "it": "Un'offerta per fornire questo articolo, ad esempio un'offerta per vendere un prodotto, noleggiare il DVD di un film, eseguire un servizio o regalare biglietti per un evento. Utilizzare businessFunction per indicare il tipo di transazione offerta, cioè vendere, affittare, ecc. Questa proprietà può essere utilizzata anche per descrivere una Domanda. Sebbene questa proprietà sia elencata come prevista su un certo numero di tipi comuni, può essere utilizzata in altri. In tal caso, l'uso di un secondo tipo, come Prodotto o un sottotipo di Prodotto, può chiarire la natura dell'offerta.",
        "de": "Ein Angebot zur Bereitstellung dieses Artikels – zum Beispiel ein Angebot zum Verkauf eines Produkts, zur Miete der DVD eines Films, zur Erbringung einer Dienstleistung oder zur Vergabe von Eintrittskarten für eine Veranstaltung. Verwenden Sie businessFunction, um die Art der angebotenen Transaktion anzugeben, d.h. verkaufen, leasen usw. Diese Eigenschaft kann auch zur Beschreibung einer Nachfrage verwendet werden. Obwohl diese Eigenschaft bei einer Reihe von gängigen Typen erwartet wird, kann sie auch in anderen verwendet werden. In diesem Fall kann die Verwendung eines zweiten Typs, wie Produkt oder eines Untertyps von Produkt, die Art des Angebots verdeutlichen.",
        "fr": "Une offre de fournir cet article — par exemple, une offre de vendre un produit, de louer le DVD d'un film, de rendre un service ou de donner des billets pour un événement. Utilisez businessFunction pour indiquer le type de transaction proposée, c'est-à-dire vendre, louer, etc. Cette propriété peut également être utilisée pour décrire une Demande. Bien que cette propriété soit listée comme attendue sur un certain nombre de types courants, elle peut être utilisée dans d'autres. Dans ce cas, l'utilisation d'un deuxième type, tel que Produit ou un sous-type de Produit, peut clarifier la nature de l'offre."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Offer",
            "counterpart_association_att": "itemOffered"
          },
          {
            "counterpart_entity": "Demand",
            "counterpart_association_att": "itemOffered"
          }
        ]
      }
    },
    "recordedIn": {
      "attribute_kind": [
        "association"
      ],
      "name": "recordedIn",
      "title": {
        "en": "Recorded In",
        "pt": "Gravado em",
        "es": "Grabado En",
        "it": "Registrato in",
        "de": "Aufgenommen in",
        "fr": "Enregistré en"
      },
      "description": {
        "en": "The CreativeWork that captured all or part of this Event.",
        "pt": "A CreativeWork que capturou todo ou parte deste Evento.",
        "es": "La CreativeWork que capturó la totalidad o parte de este Evento.",
        "it": "La CreativeWork che ha catturato tutto o parte di questo Evento.",
        "de": "Die CreativeWork, die dieses Event ganz oder teilweise erfasst hat.",
        "fr": "L'Œuvre Créative (CreativeWork) qui a enregistré tout ou partie de cet événement."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CreativeWork",
            "counterpart_association_att": "recordedAt"
          }
        ]
      }
    },
    "subEvent": {
      "attribute_kind": [
        "association"
      ],
      "name": "subEvent",
      "title": {
        "en": "Sub Event",
        "pt": "Sub-Evento",
        "es": "Sub-Evento",
        "it": "Sotto-evento",
        "de": "Unter-Event",
        "fr": "Sous-événement"
      },
      "description": {
        "en": "An Event that is part of this event. For example, a conference event includes many presentations, each of which is a subEvent of the conference.",
        "pt": "Um Evento que faz parte deste evento. Por exemplo, um evento de conferência inclui muitas apresentações, cada uma das quais é um subEvent da conferência.",
        "es": "Un Evento que forma parte de este evento. Por ejemplo, un evento de conferencia incluye muchas presentaciones, cada una de las cuales es un subEvent de la conferencia.",
        "it": "Un Evento che fa parte di questo evento. Ad esempio, un evento di conferenza include molte presentazioni, ognuna delle quali è un subEvent della conferenza.",
        "de": "Ein Event, das Teil dieses Events ist. Zum Beispiel umfasst ein Konferenz-Event viele Präsentationen, von denen jede ein subEvent der Konferenz ist.",
        "fr": "Un événement qui fait partie de cet événement. Par exemple, un événement de conférence comprend de nombreuses présentations, chacune étant un subEvent de la conférence."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Event",
            "counterpart_association_att": "superEvent"
          }
        ]
      }
    },
    "superEvent": {
      "attribute_kind": [
        "association"
      ],
      "name": "superEvent",
      "title": {
        "en": "Super Event",
        "pt": "Super Evento",
        "es": "Super Evento",
        "it": "Super Evento",
        "de": "Super-Event",
        "fr": "Super-événement"
      },
      "description": {
        "en": "An event that this event is a part of. For example, a collection of individual music performances might each have a music festival as their superEvent.",
        "pt": "Um evento do qual este evento faz parte. Por exemplo, uma coleção de performances musicais individuais pode ter um festival de música como seu superEvent.",
        "es": "Un evento del que forma parte este evento. Por ejemplo, una colección de actuaciones musicales individuales podría tener un festival de música como su superEvent.",
        "it": "Un evento di cui fa parte questo evento. Ad esempio, una collezione di singole performance musicali potrebbe avere un festival di musica come suo superEvent.",
        "de": "Ein Event, zu dem dieses Event gehört. Zum Beispiel könnte eine Sammlung einzelner Musikaufführungen jeweils ein Musikfestival als ihr superEvent haben.",
        "fr": "Un événement dont fait partie cet événement. Par exemple, une collection de performances musicales individuelles pourrait avoir un festival de musique comme superEvent."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Event",
            "counterpart_association_att": "subEvent"
          }
        ]
      }
    },
    "actor": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "actor",
      "title": {
        "en": "Actor",
        "pt": "Ator",
        "es": "Actor",
        "it": "Attore",
        "de": "Darsteller",
        "fr": "Acteur"
      },
      "description": {
        "en": "An actor (individual or a group), e.g. in TV, radio, movie, video games etc., or in an event. Actors can be associated with individual items or with a series, episode, clip.",
        "pt": "Um ator (indivíduo ou grupo), por exemplo, em TV, rádio, cinema, videogames, etc., ou em um evento. Atores podem ser associados a itens individuais ou a uma série, episódio, clipe.",
        "es": "Un actor (individuo o grupo), por ejemplo, en TV, radio, cine, videojuegos, etc., o en un evento. Los actores pueden asociarse con elementos individuales o con una serie, episodio, clip.",
        "it": "Un attore (individuo o un gruppo), ad esempio in TV, radio, film, videogiochi ecc., o in un evento. Gli attori possono essere associati a singoli elementi o a una serie, episodio, clip.",
        "de": "Ein Schauspieler (Einzelperson oder Gruppe), z.B. im Fernsehen, Radio, Film, Videospielen usw. oder bei einer Veranstaltung. Schauspieler können einzelnen Elementen oder einer Serie, Episode, einem Clip zugeordnet werden.",
        "fr": "Un acteur (individu ou groupe), par exemple à la télévision, à la radio, au cinéma, dans les jeux vidéo, etc., ou lors d'un événement. Les acteurs peuvent être associés à des éléments individuels ou à une série, un épisode, un clip."
      },
      "pointer": {
        "target_entity": [
          "PerformingGroup",
          "Person"
        ]
      }
    },
    "attendee": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "attendee",
      "title": {
        "en": "Attendee",
        "pt": "Participante",
        "es": "Asistente",
        "it": "Partecipante",
        "de": "Teilnehmer",
        "fr": "Participant"
      },
      "description": {
        "en": "A person or organization attending the event.",
        "pt": "Uma pessoa ou organização que participa no evento.",
        "es": "Una persona u organización que asiste al evento.",
        "it": "Una persona o organizzazione che partecipa all'evento.",
        "de": "Eine Person oder Organisation, die an der Veranstaltung teilnimmt.",
        "fr": "Une personne ou une organisation participant à l'événement."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "Organization"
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
    "contributor": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "contributor",
      "title": {
        "en": "Contributor",
        "pt": "Contribuinte",
        "es": "Contribuyente",
        "it": "Contributore",
        "de": "Mitarbeiter",
        "fr": "Contributeur"
      },
      "description": {
        "en": "A secondary contributor to the CreativeWork or Event.",
        "pt": "Um contribuinte secundário para o CreativeWork ou Event.",
        "es": "Un contribuyente secundario al CreativeWork o Event.",
        "it": "Un contributore secondario alla CreativeWork o all'Evento.",
        "de": "Ein sekundärer Mitwirkender am CreativeWork oder Event.",
        "fr": "Un contributeur secondaire à la CreativeWork ou à l'Événement."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "Organization"
        ]
      }
    },
    "eventAttendanceMode": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "eventAttendanceMode",
      "title": {
        "en": "Event Attendance Mode",
        "pt": "Modo de Participação do Evento",
        "es": "Modo de Asistencia al Evento",
        "it": "Modalità di partecipazione all'evento",
        "de": "Veranstaltungs-Teilnahmemodus",
        "fr": "Mode de participation à l'événement"
      },
      "description": {
        "en": "The eventAttendanceMode of an event indicates whether it occurs online, offline, or a mix.",
        "pt": "O eventAttendanceMode de um evento indica se ele ocorre online, offline ou uma mistura.",
        "es": "El eventAttendanceMode de un evento indica si este ocurre en línea, fuera de línea o una mezcla.",
        "it": "L'eventAttendanceMode di un evento indica se si svolge online, offline o un mix.",
        "de": "Der eventAttendanceMode eines Events gibt an, ob es online, offline oder gemischt stattfindet.",
        "fr": "Le mode de participation à un événement (eventAttendanceMode) indique s'il se déroule en ligne, hors ligne ou un mélange."
      },
      "pointer": {
        "target_entity": "EventAttendanceModeEnumeration"
      }
    },
    "eventSchedule": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "eventSchedule",
      "title": {
        "en": "Event Schedule",
        "pt": "Agenda do Evento",
        "es": "Horario del Evento",
        "it": "Programma dell'Evento",
        "de": "Veranstaltungsplan",
        "fr": "Calendrier de l'Événement"
      },
      "description": {
        "en": "Associates an Event with a Schedule. There are circumstances where it is preferable to share a schedule for a series of repeating events rather than data on the individual events themselves. For example, a website or application might prefer to publish a schedule for a weekly gym class rather than provide data on every event. A schedule could be processed by applications to add forthcoming events to a calendar. An Event that is associated with a Schedule using this property should not have startDate or endDate properties. These are instead defined within the associated Schedule, this avoids any ambiguity for clients using the data. The property might have repeated values to specify different schedules, e.g. for different months or seasons.",
        "pt": "Associa um Evento a um Cronograma. Há circunstâncias em que é preferível compartilhar um cronograma para uma série de eventos repetidos do que dados sobre os próprios eventos individuais. Por exemplo, um site ou aplicativo pode preferir publicar um cronograma para uma aula de ginástica semanal em vez de fornecer dados sobre cada evento. Um cronograma pode ser processado por aplicativos para adicionar eventos futuros a um calendário. Um Evento associado a um Cronograma usando esta propriedade não deve ter propriedades startDate ou endDate. Estas são, em vez disso, definidas dentro do Cronograma associado, isso evita qualquer ambiguidade para clientes que usam os dados. A propriedade pode ter valores repetidos para especificar diferentes cronogramas, por exemplo, para diferentes meses ou estações.",
        "es": "Asocia un Evento con un Horario. Hay circunstancias en las que es preferible compartir un horario para una serie de eventos repetidos en lugar de datos sobre los eventos individuales. Por ejemplo, un sitio web o una aplicación podrían preferir publicar un horario para una clase de gimnasia semanal en lugar de proporcionar datos sobre cada evento. Un horario podría ser procesado por las aplicaciones para añadir eventos futuros a un calendario. Un Evento que está asociado con un Horario usando esta propiedad no debe tener propiedades startDate o endDate. Estas se definen dentro del Horario asociado, lo que evita cualquier ambigüedad para los clientes que utilizan los datos. La propiedad puede tener valores repetidos para especificar diferentes horarios, por ejemplo, para diferentes meses o estaciones.",
        "it": "Associa un Evento a una Pianificazione. Ci sono circostanze in cui è preferibile condividere una pianificazione per una serie di eventi ripetuti piuttosto che i dati sui singoli eventi stessi. Ad esempio, un sito web o un'applicazione potrebbero preferire pubblicare una pianificazione per una lezione di palestra settimanale piuttosto che fornire dati su ogni singolo evento. Una pianificazione potrebbe essere elaborata dalle applicazioni per aggiungere eventi futuri a un calendario. Un Evento che è associato a una Pianificazione utilizzando questa proprietà non dovrebbe avere proprietà startDate o endDate. Queste sono invece definite all'interno della Pianificazione associata, questo evita qualsiasi ambiguità per i client che utilizzano i dati. La proprietà potrebbe avere valori ripetuti per specificare diverse pianificazioni, ad esempio per mesi o stagioni diversi.",
        "de": "Verknüpft ein Ereignis mit einem Zeitplan. Es gibt Umstände, unter denen es vorzuziehen ist, einen Zeitplan für eine Reihe wiederkehrender Ereignisse statt Daten zu den einzelnen Ereignissen selbst zu teilen. Zum Beispiel könnte eine Website oder Anwendung es vorziehen, einen Zeitplan für einen wöchentlichen Fitnesskurs zu veröffentlichen, anstatt Daten zu jedem Ereignis bereitzustellen. Ein Zeitplan könnte von Anwendungen verarbeitet werden, um zukünftige Ereignisse zu einem Kalender hinzuzufügen. Ein Ereignis, das über diese Eigenschaft mit einem Zeitplan verknüpft ist, sollte keine startDate- oder endDate-Eigenschaften haben. Diese werden stattdessen innerhalb des verknüpften Zeitplans definiert. Dies vermeidet Unklarheiten für Clients, die die Daten verwenden. Die Eigenschaft kann wiederholte Werte enthalten, um verschiedene Zeitpläne anzugeben, z. B. für verschiedene Monate oder Jahreszeiten.",
        "fr": "Associe un événement à un calendrier. Il y a des circonstances où il est préférable de partager un calendrier pour une série d'événements répétitifs plutôt que des données sur les événements individuels eux-mêmes. Par exemple, un site web ou une application pourrait préférer publier un calendrier pour un cours de gym hebdomadaire plutôt que de fournir des données sur chaque événement. Un calendrier pourrait être traité par des applications pour ajouter des événements futurs à un calendrier. Un événement qui est associé à un calendrier en utilisant cette propriété ne devrait pas avoir de propriétés startDate ou endDate. Celles-ci sont plutôt définies dans le calendrier associé, cela évite toute ambiguïté pour les clients utilisant les données. La propriété peut avoir des valeurs répétées pour spécifier différents calendriers, par exemple pour différents mois ou saisons."
      },
      "pointer": {
        "target_entity": "Schedule"
      }
    },
    "funder": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "funder",
      "title": {
        "en": "Funder",
        "pt": "Financiador",
        "es": "Financiador",
        "it": "Finanziatore",
        "de": "Geldgeber",
        "fr": "Bailleur de fonds"
      },
      "description": {
        "en": "A person or organization that supports (sponsors) something through some kind of financial contribution.",
        "pt": "Uma pessoa ou organização que apoia (patrocina) algo através de algum tipo de contribuição financeira.",
        "es": "Una persona u organización que apoya (patrocina) algo a través de algún tipo de contribución financiera.",
        "it": "Una persona o organizzazione che supporta (sponsorizza) qualcosa attraverso una qualche forma di contributo finanziario.",
        "de": "Eine Person oder Organisation, die etwas durch eine finanzielle Unterstützung fördert (sponsert).",
        "fr": "Une personne ou une organisation qui soutient (parraine) quelque chose par une contribution financière."
      },
      "pointer": {
        "target_entity": [
          "Organization",
          "Person"
        ]
      }
    },
    "hasParticipationOffer": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasParticipationOffer",
      "title": {
        "en": "Has Participation Offer",
        "pt": "Tem Oferta de Participação",
        "es": "Tiene Oferta de Participación",
        "it": "Ha offerta di partecipazione",
        "de": "Hat Teilnahmeangebot",
        "fr": "A une offre de participation"
      },
      "description": {
        "en": "An offer to participate in the event, for example, Call for Proposals, Call for Speakers, or Call for Performers.",
        "pt": "Uma oferta para participar no evento, por exemplo, 'Chamada para Propostas', 'Chamada para Oradores' ou 'Chamada para Artistas'.",
        "es": "Una oferta para participar en el evento, por ejemplo, Convocatoria de Propuestas, Convocatoria de Ponentes o Convocatoria de Artistas.",
        "it": "Un'offerta per partecipare all'evento, ad esempio, Call for Proposals, Call for Speakers o Call for Performers.",
        "de": "Ein Angebot zur Teilnahme an der Veranstaltung, z.B. Call for Proposals, Call for Speakers oder Call for Performers.",
        "fr": "Une offre de participation à l'événement, par exemple, un appel à propositions, un appel à conférenciers ou un appel à artistes."
      },
      "pointer": {
        "target_entity": "Offer"
      }
    },
    "hasSponsorshipOffer": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasSponsorshipOffer",
      "title": {
        "en": "Has Sponsorship Offer",
        "pt": "Tem Oferta de Patrocínio",
        "es": "Tiene Oferta de Patrocinio",
        "it": "Ha offerta di sponsorizzazione",
        "de": "Hat Sponsoring-Angebot",
        "fr": "A une offre de sponsoring"
      },
      "description": {
        "en": "An offer to sponsor the event, for example, Sponsorship Prospectus, Sponsorship Opportunities, or Sponsor Packages.",
        "pt": "Uma oferta para patrocinar o evento, por exemplo, Prospecto de Patrocínio, Oportunidades de Patrocínio ou Pacotes de Patrocínio.",
        "es": "Una oferta para patrocinar el evento, por ejemplo, Prospecto de Patrocinio, Oportunidades de Patrocinio o Paquetes de Patrocinio.",
        "it": "Un'offerta per sponsorizzare l'evento, ad esempio, Prospetto di Sponsorizzazione, Opportunità di Sponsorizzazione o Pacchetti Sponsor.",
        "de": "Ein Angebot zur Sponsorensuche für die Veranstaltung, z.B. Sponsorenprospekt, Sponsoring-Möglichkeiten oder Sponsorenpakete.",
        "fr": "Une offre de sponsoring de l'événement, par exemple, un prospectus de partenariat, des opportunités de sponsoring ou des packs de sponsoring."
      },
      "pointer": {
        "target_entity": "Offer"
      }
    },
    "organizer": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "organizer",
      "title": {
        "en": "Organizer",
        "pt": "Organizador",
        "es": "Organizador",
        "it": "Organizzatore",
        "de": "Organisator",
        "fr": "Organisateur"
      },
      "description": {
        "en": "An organizer of an Event.",
        "pt": "Um organizador de um evento.",
        "es": "Un organizador de un evento.",
        "it": "Un organizzatore di un Evento.",
        "de": "Ein Organisator einer Veranstaltung.",
        "fr": "Un organisateur d'un événement."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "Organization"
        ]
      }
    },
    "performer": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "performer",
      "title": {
        "en": "Performer",
        "pt": "Artista",
        "es": "Artista",
        "it": "Performer",
        "de": "Darsteller",
        "fr": "Artiste"
      },
      "description": {
        "en": "A performer at the event&#x2014;for example, a presenter, musician, musical group or actor.",
        "pt": "Um artista no evento — por exemplo, um apresentador, músico, grupo musical ou ator.",
        "es": "Un artista en el evento, por ejemplo, un presentador, músico, grupo musical o actor.",
        "it": "Un artista all'evento — ad esempio, un presentatore, un musicista, un gruppo musicale o un attore.",
        "de": "Ein Künstler bei der Veranstaltung – zum Beispiel ein Moderator, Musiker, eine Musikgruppe oder ein Schauspieler.",
        "fr": "Un artiste de l'événement – par exemple, un présentateur, un musicien, un groupe musical ou un acteur."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "Organization"
        ]
      }
    },
    "review": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "review",
      "title": {
        "en": "Review",
        "pt": "Revisão",
        "es": "Reseña",
        "it": "Recensione",
        "de": "Rezension",
        "fr": "Avis"
      },
      "description": {
        "en": "A review of the item.",
        "pt": "Uma revisão do item.",
        "es": "Una reseña del artículo.",
        "it": "Una recensione dell'articolo.",
        "de": "Eine Rezension des Artikels.",
        "fr": "Un avis sur l'article."
      },
      "pointer": {
        "target_entity": "Review"
      }
    },
    "sponsor": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "sponsor",
      "title": {
        "en": "Sponsor",
        "pt": "Patrocinador",
        "es": "Patrocinador",
        "it": "Sponsor",
        "de": "Sponsor",
        "fr": "Sponsor"
      },
      "description": {
        "en": "A person or organization that supports a thing through a pledge, promise, or financial contribution. E.g. a sponsor of a Medical Study or a corporate sponsor of an event.",
        "pt": "Uma pessoa ou organização que apóia algo através de um compromisso, promessa ou contribuição financeira. Por exemplo, um patrocinador de um Estudo Médico ou um patrocinador corporativo de um evento.",
        "es": "Una persona u organización que apoya algo a través de una promesa, compromiso o contribución financiera. Por ejemplo, un patrocinador de un Estudio Médico o un patrocinador corporativo de un evento.",
        "it": "Una persona o organizzazione che sostiene qualcosa tramite un impegno, una promessa o un contributo finanziario. Ad esempio, uno sponsor di uno Studio Medico o uno sponsor aziendale di un evento.",
        "de": "Eine Person oder Organisation, die etwas durch eine Zusage, ein Versprechen oder einen finanziellen Beitrag unterstützt. Z.B. ein Sponsor einer medizinischen Studie oder ein Firmen-Sponsor einer Veranstaltung.",
        "fr": "Une personne ou une organisation qui soutient quelque chose par un engagement, une promesse ou une contribution financière. Par exemple, un sponsor d'une étude médicale ou un sponsor d'entreprise d'un événement."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "Organization"
        ]
      }
    },
    "translator": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "translator",
      "title": {
        "en": "Translator",
        "pt": "Tradutor",
        "es": "Traductor",
        "it": "Traduttore",
        "de": "Übersetzer",
        "fr": "Traducteur"
      },
      "description": {
        "en": "Organization or person who adapts a creative work to different languages, regional differences and technical requirements of a target market, or that translates during some event.",
        "pt": "Organização ou pessoa que adapta uma obra criativa a diferentes idiomas, diferenças regionais e requisitos técnicos de um mercado-alvo, ou que traduz durante algum evento.",
        "es": "Organización o persona que adapta una obra creativa a diferentes idiomas, diferencias regionales y requisitos técnicos de un mercado objetivo, o que traduce durante algún evento.",
        "it": "Organizzazione o persona che adatta un'opera creativa a diverse lingue, differenze regionali e requisiti tecnici di un mercato di riferimento, o che traduce durante un evento.",
        "de": "Organisation oder Person, die ein kreatives Werk an verschiedene Sprachen, regionale Unterschiede und technische Anforderungen eines Zielmarktes anpasst oder bei einer Veranstaltung übersetzt.",
        "fr": "Organisation ou personne qui adapte une œuvre créative à différentes langues, différences régionales et exigences techniques d'un marché cible, ou qui traduit lors d'un événement."
      },
      "pointer": {
        "target_entity": [
          "Organization",
          "Person"
        ]
      }
    },
    "workFeatured": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "workFeatured",
      "title": {
        "en": "Work Featured",
        "pt": "Obra Destacada",
        "es": "Obra Destacada",
        "it": "Opera in primo piano",
        "de": "Hervorgehobenes Werk",
        "fr": "Œuvre présentée"
      },
      "description": {
        "en": "A work featured in some event, e.g. exhibited in an ExhibitionEvent. Specific subproperties are available for workPerformed (e.g. a play), or a workPresented (a Movie at a ScreeningEvent).",
        "pt": "Uma obra destacada em algum evento, por exemplo, exibida em um ExhibitionEvent. Subpropriedades específicas estão disponíveis para workPerformed (por exemplo, uma peça) ou workPresented (um filme em um ScreeningEvent).",
        "es": "Una obra destacada en algún evento, p.ej. exhibida en un ExhibitionEvent. Hay subpropiedades específicas disponibles para workPerformed (p.ej. una obra de teatro) o workPresented (una película en un ScreeningEvent).",
        "it": "Un'opera presentata in qualche evento, ad esempio esposta in un ExhibitionEvent. Sono disponibili sottoproperties specifiche per workPerformed (ad esempio, una pièce teatrale) o workPresented (un film in un ScreeningEvent).",
        "de": "Ein Werk, das bei einem Event vorgestellt wurde, z.B. ausgestellt in einem ExhibitionEvent. Spezifische Untereigenschaften sind für workPerformed (z.B. ein Theaterstück) oder workPresented (ein Film bei einem ScreeningEvent) verfügbar.",
        "fr": "Une œuvre présentée lors d'un événement, par exemple exposée lors d'un ExhibitionEvent. Des sous-propriétés spécifiques sont disponibles pour workPerformed (par exemple une pièce de théâtre) ou workPresented (un film lors d'un ScreeningEvent)."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    },
    "workPerformed": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "workPerformed",
      "title": {
        "en": "Work Performed",
        "pt": "Obra Executada",
        "es": "Obra Interpretada",
        "it": "Opera eseguita",
        "de": "Werk aufgeführt",
        "fr": "Œuvre interprétée"
      },
      "description": {
        "en": "A work performed in some event, for example a play performed in a TheaterEvent.",
        "pt": "Uma obra executada em algum evento, por exemplo, uma peça de teatro executada em um TheaterEvent.",
        "es": "Una obra interpretada en algún evento, por ejemplo, una obra de teatro interpretada en un TheaterEvent.",
        "it": "Un'opera eseguita in qualche evento, ad esempio uno spettacolo teatrale eseguito in un TheaterEvent.",
        "de": "Ein Werk, das bei einem Event aufgeführt wurde, z.B. ein Theaterstück, das bei einem TheaterEvent aufgeführt wurde.",
        "fr": "Une œuvre interprétée lors d'un événement, par exemple une pièce de théâtre interprétée lors d'un événement théâtral (TheaterEvent)."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_BUSINESS_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BusinessEvent",
  "title": {
    "en": "Business Event",
    "pt": "Evento de Negócios",
    "es": "Evento de Negocios",
    "it": "Evento aziendale",
    "de": "Geschäftsveranstaltung",
    "fr": "Événement d'affaires"
  },
  "description": {
    "pt": "Evento de caráter empresarial ou profissional, como uma reunião de negócios, feira comercial ou lançamento."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_CHILDRENS_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ChildrensEvent",
  "title": {
    "en": "Childrens Event",
    "pt": "Evento Infantil",
    "es": "Evento Infantil",
    "it": "Evento per bambini",
    "de": "Kinderveranstaltung",
    "fr": "Événement pour enfants"
  },
  "description": {
    "pt": "Evento concebido especialmente para crianças e famílias."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_COMEDY_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ComedyEvent",
  "title": {
    "en": "Comedy Event",
    "pt": "Evento de Comédia",
    "es": "Evento de Comedia",
    "it": "Evento comico",
    "de": "Comedy-Veranstaltung",
    "fr": "Événement comique"
  },
  "description": {
    "pt": "Evento ou espetáculo de comédia, como stand-up ou teatro cómico."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_CONFERENCE_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ConferenceEvent",
  "title": {
    "en": "Conference Event",
    "pt": "Evento de Conferência",
    "es": "Evento de Conferencia",
    "it": "Evento della conferenza",
    "de": "Konferenzveranstaltung",
    "fr": "Conférence"
  },
  "description": {
    "pt": "Evento de conferência que reúne participantes em torno de palestras, painéis ou debates temáticos."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_COURSE_INSTANCE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CourseInstance",
  "title": {
    "en": "Course Instance",
    "pt": "Instância do Curso",
    "es": "Instancia del Curso",
    "it": "Istanza del corso",
    "de": "Kursinstanz",
    "fr": "Instance de cours"
  },
  "description": {
    "pt": "Edição ou oferta específica de um curso, com datas, local ou modalidade de frequência definidos."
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
            "counterpart_entity": "Event",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "courseMode": {
      "attribute_kind": [
        "text",
        "url"
      ],
      "name": "courseMode",
      "title": {
        "en": "Course Mode",
        "pt": "Modo do Curso",
        "es": "Modo del Curso",
        "it": "Modalità del Corso",
        "de": "Kursmodus",
        "fr": "Mode du Cours"
      },
      "description": {
        "en": "The medium or means of delivery of the course instance or the mode of study, either as a text label (e.g. \"online\", \"onsite\" or \"blended\"; \"synchronous\" or \"asynchronous\"; \"full-time\" or \"part-time\") or as a URL reference to a term from a controlled vocabulary (e.g. https://ceds.ed.gov/element/001311#Asynchronous).",
        "pt": "O meio ou método de entrega da instância do curso ou o modo de estudo, seja como um rótulo de texto (por exemplo, \"online\", \"presencial\" ou \"misto\"; \"síncrono\" ou \"assíncrono\"; \"tempo integral\" ou \"tempo parcial\") ou como uma URL de referência a um termo de um vocabulário controlado (por exemplo, https://ceds.ed.gov/element/001311#Asynchronous).",
        "es": "El medio o método de impartición de la instancia del curso o el modo de estudio, ya sea como una etiqueta de texto (por ejemplo, \"en línea\", \"presencial\" o \"mixto\"; \"sincrónico\" o \"asincrónico\"; \"tiempo completo\" o \"tiempo parcial\") o como una referencia URL a un término de un vocabulario controlado (por ejemplo, https://ceds.ed.gov/element/001311#Asynchronous).",
        "it": "Il mezzo o il metodo di erogazione dell'istanza del corso o la modalità di studio, sia come etichetta di testo (es. \"online\", \"in presenza\" o \"blended\"; \"sincrono\" o \"asincrono\"; \"a tempo pieno\" o \"a tempo parziale\") sia come riferimento URL a un termine di un vocabolario controllato (es. https://ceds.ed.gov/element/001311#Asynchronous).",
        "de": "Das Medium oder die Art der Bereitstellung der Kursinstanz oder der Studienmodus, entweder als Textbezeichnung (z. B. „online“, „vor Ort“ oder „gemischt“; „synchron“ oder „asynchron“; „Vollzeit“ oder „Teilzeit“) oder als URL-Verweis auf einen Begriff aus einem kontrollierten Vokabular (z. B. https://ceds.ed.gov/element/001311#Asynchronous).",
        "fr": "Le moyen ou le mode de diffusion de l'instance du cours ou le mode d'étude, soit sous forme d'étiquette textuelle (par exemple \"en ligne\", \"sur site\" ou \"mixte\"; \"synchrone\" ou \"asynchrone\"; \"à temps plein\" ou \"à temps partiel\") soit comme référence URL à un terme d'un vocabulaire contrôlé (par exemple https://ceds.ed.gov/element/001311#Asynchronous)."
      }
    },
    "courseWorkload": {
      "attribute_kind": [
        "text"
      ],
      "name": "courseWorkload",
      "title": {
        "en": "Course Workload",
        "pt": "Carga Horária do Curso",
        "es": "Carga de Trabajo del Curso",
        "it": "Carico di Lavoro del Corso",
        "de": "Kursarbeitsbelastung",
        "fr": "Charge de Travail du Cours"
      },
      "description": {
        "en": "The amount of work expected of students taking the course, often provided as a figure per week or per month, and may be broken down by type. For example, \"2 hours of lectures, 1 hour of lab work and 3 hours of independent study per week\".",
        "pt": "A quantidade de trabalho esperada dos alunos que fazem o curso, muitas vezes fornecida como um valor por semana ou por mês, e pode ser dividida por tipo. Por exemplo, \"2 horas de palestras, 1 hora de trabalho laboratorial e 3 horas de estudo independente por semana\".",
        "es": "La cantidad de trabajo esperada de los estudiantes que toman el curso, a menudo proporcionada como una cifra por semana o por mes, y puede desglosarse por tipo. Por ejemplo, \"2 horas de conferencias, 1 hora de trabajo de laboratorio y 3 horas de estudio independiente por semana\".",
        "it": "La quantità di lavoro prevista per gli studenti che frequentano il corso, spesso fornita come cifra settimanale o mensile, e può essere suddivisa per tipo. Ad esempio, \"2 ore di lezioni, 1 ora di lavoro in laboratorio e 3 ore di studio indipendente a settimana\".",
        "de": "Die von den Kursteilnehmern erwartete Arbeitsmenge, oft als Wert pro Woche oder pro Monat angegeben und nach Typ aufgeteilt. Zum Beispiel: „2 Stunden Vorlesungen, 1 Stunde Laborarbeit und 3 Stunden Selbststudium pro Woche“.",
        "fr": "La quantité de travail attendue des étudiants suivant le cours, souvent fournie comme un chiffre par semaine ou par mois, et peut être décomposée par type. Par exemple, \"2 heures de cours magistraux, 1 heure de travaux pratiques et 3 heures d'étude individuelle par semaine\"."
      }
    },
    "courseSchedule": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "courseSchedule",
      "title": {
        "en": "Course Schedule",
        "pt": "Programação do Curso",
        "es": "Horario del Curso",
        "it": "Programma del Corso",
        "de": "Kursplan",
        "fr": "Calendrier du Cours"
      },
      "description": {
        "en": "Represents the length and pace of a course, expressed as a Schedule.",
        "pt": "Representa a duração e o ritmo de um curso, expresso como um Cronograma.",
        "es": "Representa la duración y el ritmo de un curso, expresado como un Horario.",
        "it": "Rappresenta la durata e il ritmo di un corso, espressi come un Programma.",
        "de": "Stellt die Länge und das Tempo eines Kurses dar, ausgedrückt als Zeitplan.",
        "fr": "Représente la durée et le rythme d'un cours, exprimés sous forme de calendrier."
      },
      "pointer": {
        "target_entity": "Schedule"
      }
    },
    "instructor": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "instructor",
      "title": {
        "en": "Instructor",
        "pt": "Instrutor",
        "es": "Instructor",
        "it": "Istruttore",
        "de": "Lehrer",
        "fr": "Instructeur"
      },
      "description": {
        "en": "A person assigned to instruct or provide instructional assistance for the CourseInstance.",
        "pt": "Uma pessoa designada para instruir ou fornecer assistência instrucional para a CourseInstance.",
        "es": "Una persona asignada para instruir o brindar asistencia instruccional para la CourseInstance.",
        "it": "Una persona assegnata per istruire o fornire assistenza didattica per la CourseInstance.",
        "de": "Eine Person, die zur Unterweisung oder zur Bereitstellung von Unterrichtshilfe für die CourseInstance zugewiesen wurde.",
        "fr": "Une personne désignée pour instruire ou fournir une assistance pédagogique pour la CourseInstance."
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

export const SCHEMA_DANCE_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DanceEvent",
  "title": {
    "en": "Dance Event",
    "pt": "Evento de Dança",
    "es": "Evento de Danza",
    "it": "Evento di ballo",
    "de": "Tanzveranstaltung",
    "fr": "Événement de danse"
  },
  "description": {
    "pt": "Evento social ou artístico dedicado à dança, como um baile ou espetáculo coreográfico."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_DELIVERY_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DeliveryEvent",
  "title": {
    "en": "Delivery Event",
    "pt": "Evento de Entrega",
    "es": "Evento de Entrega",
    "it": "Evento di consegna",
    "de": "Lieferereignis",
    "fr": "Événement de livraison"
  },
  "description": {
    "pt": "Evento em que um item ou mercadoria fica disponível para entrega ou levantamento."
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
            "counterpart_entity": "Event",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "accessCode": {
      "attribute_kind": [
        "text"
      ],
      "name": "accessCode",
      "title": {
        "en": "Access Code",
        "pt": "Código de Acesso",
        "es": "Código de Acceso",
        "it": "Codice di Accesso",
        "de": "Zugangscode",
        "fr": "Code d'Accès"
      },
      "description": {
        "en": "Password, PIN, or access code needed for delivery (e.g. from a locker).",
        "pt": "Senha, PIN ou código de acesso necessários para a entrega (por exemplo, de um armário).",
        "es": "Contraseña, PIN o código de acceso necesario para la entrega (por ejemplo, desde un casillero).",
        "it": "Password, PIN o codice di accesso necessari per la consegna (ad esempio da un armadietto).",
        "de": "Passwort, PIN oder Zugangscode für die Lieferung (z.B. aus einem Schließfach) erforderlich.",
        "fr": "Mot de passe, code PIN ou code d'accès nécessaire pour la livraison (par exemple, depuis un casier)."
      }
    },
    "availableFrom": {
      "attribute_kind": [
        "datetime"
      ],
      "name": "availableFrom",
      "title": {
        "en": "Available From",
        "pt": "Disponível a Partir de",
        "es": "Disponible Desde",
        "it": "Disponibile Da",
        "de": "Verfügbar Ab",
        "fr": "Disponible À Partir De"
      },
      "description": {
        "en": "When the item is available for pickup from the store, locker, etc.",
        "pt": "Quando o item está disponível para retirada na loja, armário, etc.",
        "es": "Cuando el artículo está disponible para recoger en la tienda, taquilla, etc.",
        "it": "Quando l'articolo è disponibile per il ritiro dal negozio, armadietto, ecc.",
        "de": "Wann der Artikel zur Abholung im Geschäft, Schließfach usw. verfügbar ist.",
        "fr": "Lorsque l'article est disponible pour être retiré au magasin, au casier, etc."
      }
    },
    "availableThrough": {
      "attribute_kind": [
        "datetime"
      ],
      "name": "availableThrough",
      "title": {
        "en": "Available Through",
        "pt": "Disponível até",
        "es": "Disponible Hasta",
        "it": "Disponibile Fino A",
        "de": "Verfügbar Bis",
        "fr": "Disponible Jusqu'au"
      },
      "description": {
        "en": "After this date, the item will no longer be available for pickup.",
        "pt": "Após esta data, o item não estará mais disponível para retirada.",
        "es": "Después de esta fecha, el artículo ya no estará disponible para recoger.",
        "it": "Dopo questa data, l'articolo non sarà più disponibile per il ritiro.",
        "de": "Nach diesem Datum steht der Artikel nicht mehr zur Abholung bereit.",
        "fr": "Après cette date, l'article ne sera plus disponible pour le retrait."
      }
    },
    "hasDeliveryMethod": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasDeliveryMethod",
      "title": {
        "en": "Has Delivery Method",
        "pt": "Tem Método de Entrega",
        "es": "Tiene Método de Entrega",
        "it": "Ha Metodo di Consegna",
        "de": "Hat Liefermethode",
        "fr": "A Méthode de Livraison"
      },
      "description": {
        "en": "Method used for delivery or shipping.",
        "pt": "Método usado para entrega ou envio.",
        "es": "Método utilizado para la entrega o el envío.",
        "it": "Metodo utilizzato per la consegna o la spedizione.",
        "de": "Für die Lieferung oder den Versand verwendete Methode.",
        "fr": "Méthode utilisée pour la livraison ou l'expédition."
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

export const SCHEMA_EDUCATION_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "EducationEvent",
  "title": {
    "en": "Education Event",
    "pt": "Evento Educacional",
    "es": "Evento Educativo",
    "it": "Evento educativo",
    "de": "Bildungsveranstaltung",
    "fr": "Événement éducatif"
  },
  "description": {
    "pt": "Evento de natureza educativa, como uma aula, seminário, oficina ou palestra."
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
            "counterpart_entity": "Event",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "educationalLevel": {
      "attribute_kind": [
        "pointer",
        "url",
        "text"
      ],
      "name": "educationalLevel",
      "title": {
        "en": "Educational Level",
        "pt": "Nível Educacional",
        "es": "Nivel Educativo",
        "it": "Livello Educativo",
        "de": "Bildungsniveau",
        "fr": "Niveau D'éducation"
      },
      "description": {
        "en": "The level in terms of progression through an educational or training context. Examples of educational levels include 'beginner', 'intermediate' or 'advanced', and formal sets of level indicators.",
        "pt": "O nível em termos de progressão através de um contexto educacional ou de treinamento. Exemplos de níveis educacionais incluem 'iniciante', 'intermediário' ou 'avançado', e conjuntos formais de indicadores de nível.",
        "es": "El nivel en términos de progresión a través de un contexto educativo o de capacitación. Ejemplos de niveles educativos incluyen 'principiante', 'intermedio' o 'avanzado', y conjuntos formales de indicadores de nivel.",
        "it": "Il livello in termini di progressione all'interno di un contesto educativo o di formazione. Esempi di livelli educativi includono 'principiante', 'intermedio' o 'avanzato', e insiemi formali di indicatori di livello.",
        "de": "Das Niveau in Bezug auf den Fortschritt in einem Bildungs- oder Ausbildungskontext. Beispiele für Bildungsniveaus sind „Anfänger“, „Fortgeschrittener“ oder „Experte“ sowie formale Sätze von Niveauindikatoren.",
        "fr": "Le niveau en termes de progression dans un contexte éducatif ou de formation. Des exemples de niveaux éducatifs incluent 'débutant', 'intermédiaire' ou 'avancé', et des ensembles formels d'indicateurs de niveau."
      },
      "pointer": {
        "target_entity": "DefinedTerm"
      }
    },
    "assesses": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "assesses",
      "title": {
        "en": "Assesses",
        "pt": "Avalia",
        "es": "Evalúa",
        "it": "Valuta",
        "de": "Bewertet",
        "fr": "Évalue"
      },
      "description": {
        "en": "The item being described is intended to assess the competency or learning outcome defined by the referenced term.",
        "pt": "O item que está sendo descrito pretende avaliar a competência ou o resultado de aprendizagem definido pelo termo referenciado.",
        "es": "El elemento descrito está destinado a evaluar la competencia o el resultado de aprendizaje definido por el término referenciado.",
        "it": "L'elemento descritto è inteso a valutare la competenza o il risultato di apprendimento definito dal termine di riferimento.",
        "de": "Der beschriebene Artikel soll die Kompetenz oder das Lernergebnis bewerten, das durch den referenzierten Begriff definiert ist.",
        "fr": "L'élément décrit est destiné à évaluer la compétence ou le résultat d'apprentissage défini par le terme référencé."
      },
      "pointer": {
        "target_entity": "DefinedTerm"
      }
    },
    "teaches": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "teaches",
      "title": {
        "en": "Teaches",
        "pt": "Ensina",
        "es": "Enseña",
        "it": "Insegna",
        "de": "Lehrt",
        "fr": "Enseigne"
      },
      "description": {
        "en": "The item being described is intended to help a person learn the competency or learning outcome defined by the referenced term.",
        "pt": "O item que está sendo descrito pretende ajudar uma pessoa a aprender a competência ou o resultado de aprendizagem definido pelo termo referenciado.",
        "es": "El elemento que se describe está destinado a ayudar a una persona a aprender la competencia o el resultado de aprendizaje definido por el término referenciado.",
        "it": "L'elemento descritto è inteso per aiutare una persona ad apprendere la competenza o il risultato di apprendimento definito dal termine di riferimento.",
        "de": "Der beschriebene Gegenstand soll einer Person helfen, die durch den referenzierten Begriff definierte Kompetenz oder das Lernergebnis zu erlernen.",
        "fr": "L'élément décrit est destiné à aider une personne à acquérir la compétence ou le résultat d'apprentissage défini par le terme référencé."
      },
      "pointer": {
        "target_entity": "DefinedTerm"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_EVENT_SERIES_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "EventSeries",
  "title": {
    "en": "Event Series",
    "pt": "Série de Eventos",
    "es": "Serie de Eventos",
    "it": "Serie di eventi",
    "de": "Veranstaltungsreihe",
    "fr": "Série d'événements"
  },
  "description": {
    "pt": "Série de eventos relacionados que ocorrem de forma recorrente ou agrupada, como edições anuais de um festival."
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
            "counterpart_entity": "Event",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "Series",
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

export const SCHEMA_EXHIBITION_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ExhibitionEvent",
  "title": {
    "en": "Exhibition Event",
    "pt": "Evento de Exposição",
    "es": "Evento de Exposición",
    "it": "Evento espositivo",
    "de": "Ausstellungsveranstaltung",
    "fr": "Événement d'exposition"
  },
  "description": {
    "pt": "Evento de exposição pública de obras, produtos, coleções ou projetos."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_FESTIVAL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Festival",
  "title": {
    "en": "Festival",
    "pt": "Festival",
    "es": "Festival",
    "it": "Festival",
    "de": "Fest",
    "fr": "Festival"
  },
  "description": {
    "pt": "Evento festivo ou cultural, frequentemente de vários dias, dedicado à música, cinema, gastronomia ou artes."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_FOOD_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "FoodEvent",
  "title": {
    "en": "Food Event",
    "pt": "Evento Gastronômico",
    "es": "Evento Gastronómico",
    "it": "Evento gastronomico",
    "de": "Essensveranstaltung",
    "fr": "Événement culinaire"
  },
  "description": {
    "pt": "Evento centrado em gastronomia, degustação, culinária ou bebidas."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_HACKATHON_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Hackathon",
  "title": {
    "en": "Hackathon",
    "pt": "Hackathon",
    "es": "Hackathon",
    "it": "Hackathon",
    "de": "Hackathon",
    "fr": "Hackathon"
  },
  "description": {
    "pt": "Evento colaborativo de curta duração em que participantes desenvolvem projetos de tecnologia ou software."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_LITERARY_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LiteraryEvent",
  "title": {
    "en": "Literary Event",
    "pt": "Evento Literário",
    "es": "Evento Literario",
    "it": "Evento letterario",
    "de": "Literaturveranstaltung",
    "fr": "Événement littéraire"
  },
  "description": {
    "pt": "Evento literário, como uma sessão de autógrafos, lançamento de livro, leitura pública ou tertúlia."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_MUSIC_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MusicEvent",
  "title": {
    "en": "Music Event",
    "pt": "Evento Musical",
    "es": "Evento Musical",
    "it": "Evento musicale",
    "de": "Musikveranstaltung",
    "fr": "Événement musical"
  },
  "description": {
    "pt": "Evento musical, como um concerto, recital ou atuação ao vivo."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_PERFORMING_ARTS_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PerformingArtsEvent",
  "title": {
    "en": "Performing Arts Event",
    "pt": "Evento de Artes Cênicas",
    "es": "Evento de Artes Escénicas",
    "it": "Evento di arti performative",
    "de": "Darstellende Kunstveranstaltung",
    "fr": "Événement d'arts de la scène"
  },
  "description": {
    "pt": "Evento de artes performativas, incluindo teatro, dança, ópera ou espetáculos ao vivo."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_PUBLICATION_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PublicationEvent",
  "title": {
    "en": "Publication Event",
    "pt": "Evento de Publicação",
    "es": "Evento de Publicación",
    "it": "Evento di pubblicazione",
    "de": "Veröffentlichungsveranstaltung",
    "fr": "Événement de publication"
  },
  "description": {
    "pt": "Evento associado à publicação, estreia ou difusão de uma obra criativa."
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
            "counterpart_entity": "Event",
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
            "counterpart_entity": "BroadcastEvent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "OnDemandEvent",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "publishedBy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "publishedBy",
      "title": {
        "en": "Published By",
        "pt": "Publicado por",
        "es": "Publicado Por",
        "it": "Pubblicato Da",
        "de": "Veröffentlicht Von",
        "fr": "Publié Par"
      },
      "description": {
        "en": "An agent associated with the publication event.",
        "pt": "Um agente associado ao evento de publicação.",
        "es": "Un agente asociado con el evento de publicación.",
        "it": "Un agente associato all'evento di pubblicazione.",
        "de": "Ein mit dem Veröffentlichungsereignis verbundener Akteur.",
        "fr": "Un agent associé à l'événement de publication."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "Organization"
        ]
      }
    },
    "publishedOn": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "publishedOn",
      "title": {
        "en": "Published On",
        "pt": "Publicado em",
        "es": "Publicado En",
        "it": "Pubblicato Su",
        "de": "Veröffentlicht Am",
        "fr": "Publié Le"
      },
      "description": {
        "en": "A broadcast service associated with the publication event.",
        "pt": "Um serviço de transmissão associado ao evento de publicação.",
        "es": "Un servicio de transmisión asociado con el evento de publicación.",
        "it": "Un servizio di trasmissione associato all'evento di pubblicazione.",
        "de": "Ein Rundfunkdienst, der mit dem Veröffentlichungsereignis verbunden ist.",
        "fr": "Un service de diffusion associé à l'événement de publication."
      },
      "pointer": {
        "target_entity": "BroadcastService"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_BROADCAST_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BroadcastEvent",
  "title": {
    "en": "Broadcast Event",
    "pt": "Evento de Transmissão",
    "es": "Evento de Transmisión",
    "it": "Evento di trasmissione",
    "de": "Übertragungsereignis",
    "fr": "Événement de diffusion"
  },
  "description": {
    "pt": "Evento de transmissão de conteúdo audiovisual ou radiofónico através de um canal ou serviço de difusão."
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
            "counterpart_entity": "PublicationEvent",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "isLiveBroadcast": {
      "attribute_kind": [
        "checkbox"
      ],
      "name": "isLiveBroadcast",
      "title": {
        "en": "Is Live Broadcast",
        "pt": "É Transmissão ao Vivo",
        "es": "Es Transmisión en Vivo",
        "it": "È Trasmissione in Diretta",
        "de": "Ist Live-Übertragung",
        "fr": "Est Diffusion en Direct"
      },
      "description": {
        "en": "True if the broadcast is of a live event.",
        "pt": "Verdadeiro se a transmissão for de um evento ao vivo.",
        "es": "Verdadero si la transmisión es de un evento en vivo.",
        "it": "Vero se la trasmissione è di un evento dal vivo.",
        "de": "Wahr, wenn die Übertragung ein Live-Ereignis ist.",
        "fr": "Vrai si la diffusion est d'un événement en direct."
      }
    },
    "videoFormat": {
      "attribute_kind": [
        "text"
      ],
      "name": "videoFormat",
      "title": {
        "en": "Video Format",
        "pt": "Formato de Vídeo",
        "es": "Formato de Video",
        "it": "Formato Video",
        "de": "Videoformat",
        "fr": "Format Vidéo"
      },
      "description": {
        "en": "The type of screening or video broadcast used (e.g. IMAX, 3D, SD, HD, etc.).",
        "pt": "O tipo de exibição ou transmissão de vídeo usado (por exemplo, IMAX, 3D, SD, HD, etc.).",
        "es": "El tipo de proyección o transmisión de video utilizado (por ejemplo, IMAX, 3D, SD, HD, etc.).",
        "it": "Il tipo di proiezione o trasmissione video utilizzato (ad esempio IMAX, 3D, SD, HD, ecc.).",
        "de": "Die Art der Vorführung oder Videoübertragung (z.B. IMAX, 3D, SD, HD, etc.).",
        "fr": "Le type de projection ou de diffusion vidéo utilisé (par exemple IMAX, 3D, SD, HD, etc.)."
      }
    },
    "broadcastOfEvent": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "broadcastOfEvent",
      "title": {
        "en": "Broadcast Of Event",
        "pt": "Transmissão do Evento",
        "es": "Retransmisión del Evento",
        "it": "Trasmissione dell'Evento",
        "de": "Übertragung des Ereignisses",
        "fr": "Diffusion de l'Événement"
      },
      "description": {
        "en": "The event being broadcast such as a sporting event or awards ceremony.",
        "pt": "O evento sendo transmitido, como um evento esportivo ou cerimônia de premiação.",
        "es": "El evento que se está retransmitiendo, como un evento deportivo o una ceremonia de premios.",
        "it": "L'evento in corso di trasmissione, come un evento sportivo o una cerimonia di premiazione.",
        "de": "Das Ereignis, das übertragen wird, wie z.B. ein Sportereignis oder eine Preisverleihung.",
        "fr": "L'événement diffusé, tel qu'un événement sportif ou une cérémonie de remise de prix."
      },
      "pointer": {
        "target_entity": "Event"
      }
    },
    "subtitleLanguage": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "subtitleLanguage",
      "title": {
        "en": "Subtitle Language",
        "pt": "Idioma da Legenda",
        "es": "Idioma del subtítulo",
        "it": "Lingua dei sottotitoli",
        "de": "Sprache der Untertitel",
        "fr": "Langue des sous-titres"
      },
      "description": {
        "en": "Languages in which subtitles/captions are available, in IETF BCP 47 standard format.",
        "pt": "Idiomas nos quais legendas/legendas ocultas estão disponíveis, no formato padrão IETF BCP 47.",
        "es": "Idiomas en los que los subtítulos/subtítulos están disponibles, en formato estándar IETF BCP 47.",
        "it": "Lingue in cui sono disponibili sottotitoli/didascalie, nel formato standard IETF BCP 47.",
        "de": "Sprachen, in denen Untertitel/Untertitel verfügbar sind, im IETF BCP 47 Standardformat.",
        "fr": "Langues dans lesquelles les sous-titres/légendes sont disponibles, au format standard IETF BCP 47."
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

export const SCHEMA_ON_DEMAND_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "OnDemandEvent",
  "title": {
    "en": "On Demand Event",
    "pt": "Evento sob Demanda",
    "es": "Evento Bajo Demanda",
    "it": "Evento su richiesta",
    "de": "On-Demand-Veranstaltung",
    "fr": "Événement à la demande"
  },
  "description": {
    "pt": "Evento de publicação ou transmissão disponibilizado a pedido do utilizador em qualquer momento."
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
            "counterpart_entity": "PublicationEvent",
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

export const SCHEMA_SALE_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SaleEvent",
  "title": {
    "en": "Sale Event",
    "pt": "Evento de Venda",
    "es": "Evento de Venta",
    "it": "Evento di vendita",
    "de": "Verkaufsveranstaltung",
    "fr": "Événement de vente"
  },
  "description": {
    "pt": "Evento comercial de vendas, saldos, promoções ou liquidação."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_SCREENING_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ScreeningEvent",
  "title": {
    "en": "Screening Event",
    "pt": "Evento de Triagem",
    "es": "Evento de Proyección",
    "it": "Evento di proiezione",
    "de": "Screening-Veranstaltung",
    "fr": "Événement de dépistage"
  },
  "description": {
    "pt": "Sessão de exibição pública ou privada de um filme ou obra audiovisual."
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
            "counterpart_entity": "Event",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "videoFormat": {
      "attribute_kind": [
        "text"
      ],
      "name": "videoFormat",
      "title": {
        "en": "Video Format",
        "pt": "Formato de Vídeo",
        "es": "Formato de Video",
        "it": "Formato Video",
        "de": "Videoformat",
        "fr": "Format Vidéo"
      },
      "description": {
        "en": "The type of screening or video broadcast used (e.g. IMAX, 3D, SD, HD, etc.).",
        "pt": "O tipo de exibição ou transmissão de vídeo usado (por exemplo, IMAX, 3D, SD, HD, etc.).",
        "es": "El tipo de proyección o transmisión de video utilizado (por ejemplo, IMAX, 3D, SD, HD, etc.).",
        "it": "Il tipo di proiezione o trasmissione video utilizzato (ad esempio IMAX, 3D, SD, HD, ecc.).",
        "de": "Die Art der Vorführung oder Videoübertragung (z.B. IMAX, 3D, SD, HD, etc.).",
        "fr": "Le type de projection ou de diffusion vidéo utilisé (par exemple IMAX, 3D, SD, HD, etc.)."
      }
    },
    "subtitleLanguage": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "subtitleLanguage",
      "title": {
        "en": "Subtitle Language",
        "pt": "Idioma da Legenda",
        "es": "Idioma del subtítulo",
        "it": "Lingua dei sottotitoli",
        "de": "Sprache der Untertitel",
        "fr": "Langue des sous-titres"
      },
      "description": {
        "en": "Languages in which subtitles/captions are available, in IETF BCP 47 standard format.",
        "pt": "Idiomas nos quais legendas/legendas ocultas estão disponíveis, no formato padrão IETF BCP 47.",
        "es": "Idiomas en los que los subtítulos/subtítulos están disponibles, en formato estándar IETF BCP 47.",
        "it": "Lingue in cui sono disponibili sottotitoli/didascalie, nel formato standard IETF BCP 47.",
        "de": "Sprachen, in denen Untertitel/Untertitel verfügbar sind, im IETF BCP 47 Standardformat.",
        "fr": "Langues dans lesquelles les sous-titres/légendes sont disponibles, au format standard IETF BCP 47."
      },
      "pointer": {
        "target_entity": "Language"
      }
    },
    "workPresented": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "workPresented",
      "title": {
        "en": "Work Presented",
        "pt": "Obra Apresentada",
        "es": "Obra Presentada",
        "it": "Opera Presentata",
        "de": "Präsentiertes Werk",
        "fr": "Œuvre Présentée"
      },
      "description": {
        "en": "The movie presented during this event.",
        "pt": "O filme apresentado durante este evento.",
        "es": "La película presentada durante este evento.",
        "it": "Il film presentato durante questo evento.",
        "de": "Der Film, der während dieser Veranstaltung gezeigt wird.",
        "fr": "Le film présenté lors de cet événement."
      },
      "pointer": {
        "target_entity": "Movie"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SOCIAL_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SocialEvent",
  "title": {
    "en": "Social Event",
    "pt": "Evento Social",
    "es": "Evento Social",
    "it": "Evento sociale",
    "de": "Soziales Ereignis",
    "fr": "Événement social"
  },
  "description": {
    "pt": "Evento social que reúne pessoas para convívio, celebração ou encontro comunitário."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_SPORTS_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SportsEvent",
  "title": {
    "en": "Sports Event",
    "pt": "Evento Desportivo",
    "es": "Evento Deportivo",
    "it": "Evento Sportivo",
    "de": "Sportveranstaltung",
    "fr": "Événement Sportif"
  },
  "description": {
    "pt": "Evento ou competição desportiva, como um jogo, torneio ou campeonato."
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
            "counterpart_entity": "Event",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "sport": {
      "attribute_kind": [
        "text",
        "url"
      ],
      "name": "sport",
      "title": {
        "en": "Sport",
        "pt": "Esporte",
        "es": "Deporte",
        "it": "Sport",
        "de": "Sport",
        "fr": "Sport"
      },
      "description": {
        "en": "A type of sport (e.g. Baseball).",
        "pt": "Um tipo de esporte (ex: Basebol).",
        "es": "Un tipo de deporte (p. ej., béisbol).",
        "it": "Un tipo di sport (es. Baseball).",
        "de": "Eine Sportart (z. B. Baseball).",
        "fr": "Un type de sport (par exemple, le baseball)."
      }
    },
    "awayTeam": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "awayTeam",
      "title": {
        "en": "Away Team",
        "pt": "Time Visitante",
        "es": "Equipo Visitante",
        "it": "Squadra Ospite",
        "de": "Auswärtsteam",
        "fr": "Équipe Visiteuse"
      },
      "description": {
        "en": "The away team in a sports event.",
        "pt": "O time visitante em um evento esportivo.",
        "es": "El equipo visitante en un evento deportivo.",
        "it": "La squadra ospite in un evento sportivo.",
        "de": "Das Auswärtsteam bei einem Sportereignis.",
        "fr": "L'équipe visiteuse lors d'un événement sportif."
      },
      "pointer": {
        "target_entity": [
          "SportsTeam",
          "Person"
        ]
      }
    },
    "competitor": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "competitor",
      "title": {
        "en": "Competitor",
        "pt": "Competidor",
        "es": "Competidor",
        "it": "Concorrente",
        "de": "Teilnehmer",
        "fr": "Concurrent"
      },
      "description": {
        "en": "A competitor in a sports event.",
        "pt": "Um competidor em um evento esportivo.",
        "es": "Un competidor en un evento deportivo.",
        "it": "Un concorrente in un evento sportivo.",
        "de": "Ein Teilnehmer an einem Sportevent.",
        "fr": "Un concurrent dans un événement sportif."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "SportsTeam"
        ]
      }
    },
    "homeTeam": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "homeTeam",
      "title": {
        "en": "Home Team",
        "pt": "Time da Casa",
        "es": "Equipo Local",
        "it": "Squadra di Casa",
        "de": "Heimteam",
        "fr": "Équipe à Domicile"
      },
      "description": {
        "en": "The home team in a sports event.",
        "pt": "O time da casa em um evento esportivo.",
        "es": "El equipo local en un evento deportivo.",
        "it": "La squadra di casa in un evento sportivo.",
        "de": "Die Heimmannschaft bei einem Sportereignis.",
        "fr": "L'équipe à domicile lors d'un événement sportif."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "SportsTeam"
        ]
      }
    },
    "referee": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "referee",
      "title": {
        "en": "Referee",
        "pt": "Árbitro",
        "es": "Árbitro",
        "it": "Arbitro",
        "de": "Schiedsrichter",
        "fr": "Arbitre"
      },
      "description": {
        "en": "An official who watches a game or match closely to enforce the rules and arbitrate on matters arising from the play such as referees, umpires or judges. The name of the effective function can vary according to the sport.",
        "pt": "Um oficial que observa um jogo ou partida de perto para fazer cumprir as regras e arbitrar questões decorrentes do jogo, como árbitros, juízes ou magistrados. O nome da função efetiva pode variar de acordo com o esporte.",
        "es": "Un oficial que observa de cerca un partido o encuentro para hacer cumplir las reglas y arbitrar sobre los asuntos que surgen del juego, como árbitros, jueces o magistrados. El nombre de la función efectiva puede variar según el deporte.",
        "it": "Un ufficiale che osserva attentamente una partita o un incontro per far rispettare le regole e arbitrare su questioni derivanti dal gioco, come arbitri, giudici o magistrati. Il nome della funzione effettiva può variare a seconda dello sport.",
        "de": "Ein Offizieller, der ein Spiel oder Match genau beobachtet, um die Regeln durchzusetzen und über Angelegenheiten zu schlichten, die sich aus dem Spiel ergeben, wie Schiedsrichter, Feldrichter oder Punktrichter. Der Name der effektiven Funktion kann je nach Sportart variieren.",
        "fr": "Un officiel qui observe attentivement un match ou une rencontre pour faire respecter les règles et arbitrer les questions découlant du jeu, tels que les arbitres, les juges ou les arbitres de ligne. Le nom de la fonction effective peut varier selon le sport."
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

export const SCHEMA_THEATER_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TheaterEvent",
  "title": {
    "en": "Theater Event",
    "pt": "Evento Teatral",
    "es": "Evento Teatral",
    "it": "Evento Teatrale",
    "de": "Theaterveranstaltung",
    "fr": "Événement Théâtral"
  },
  "description": {
    "pt": "Evento ou representação teatral apresentada perante um público."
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
            "counterpart_entity": "Event",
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

export const SCHEMA_USER_INTERACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "UserInteraction",
  "title": {
    "en": "User Interaction",
    "pt": "Interação do Usuário",
    "es": "Interacción del Usuario",
    "it": "Interazione Utente",
    "de": "Benutzerinteraktion",
    "fr": "Interaction Utilisateur"
  },
  "description": {
    "pt": "Interação registada de um utilizador com um conteúdo ou sistema (tipo histórico do Schema.org)."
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
            "counterpart_entity": "Event",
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
            "counterpart_entity": "UserBlocks",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "UserCheckins",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "UserComments",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "UserDownloads",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "UserLikes",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "UserPageVisits",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "UserPlays",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "UserPlusOnes",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "UserTweets",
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

export const SCHEMA_USER_BLOCKS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "UserBlocks",
  "title": {
    "en": "User Blocks",
    "pt": "Bloqueios de Usuário",
    "es": "Bloqueos de Usuario",
    "it": "Blocchi Utente",
    "de": "Benutzer blockiert",
    "fr": "Utilisateur Bloque"
  },
  "description": {
    "pt": "Evento de interação em que um utilizador bloqueia outro utilizador ou conteúdo."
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
            "counterpart_entity": "UserInteraction",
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

export const SCHEMA_USER_CHECKINS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "UserCheckins",
  "title": {
    "en": "User Checkins",
    "pt": "Check-ins de Usuário",
    "es": "Check-ins de Usuario",
    "it": "Check-in Utente",
    "de": "Benutzer Check-ins",
    "fr": "Enregistrements Utilisateur"
  },
  "description": {
    "pt": "Evento de interação em que um utilizador regista a sua presença num local."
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
            "counterpart_entity": "UserInteraction",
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

export const SCHEMA_USER_COMMENTS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "UserComments",
  "title": {
    "en": "User Comments",
    "pt": "Comentários do Usuário",
    "es": "Comentarios del Usuario",
    "it": "Commenti Utente",
    "de": "Benutzerkommentare",
    "fr": "Commentaires Utilisateur"
  },
  "description": {
    "pt": "Evento de interação em que um utilizador publica um comentário."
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
            "counterpart_entity": "UserInteraction",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "creator": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "creator",
      "title": {
        "en": "Creator",
        "pt": "Criador",
        "es": "Creador",
        "it": "Creatore",
        "de": "Ersteller",
        "fr": "Créateur"
      },
      "description": {
        "en": "The creator/author of this CreativeWork. This is the same as the Author property for CreativeWork.",
        "pt": "O criador/autor desta CreativeWork. Isso é o mesmo que a propriedade Author para CreativeWork.",
        "es": "El creador/autor de esta CreativeWork. Esto es lo mismo que la propiedad Author para CreativeWork.",
        "it": "Il creatore/autore di questa CreativeWork. Questo è lo stesso della proprietà Author per CreativeWork.",
        "de": "Der Ersteller/Autor dieses CreativeWork. Dies ist dasselbe wie die Eigenschaft „Autor“ für CreativeWork.",
        "fr": "Le créateur/auteur de cette CreativeWork. C'est la même chose que la propriété Author pour CreativeWork."
      },
      "pointer": {
        "target_entity": [
          "Person",
          "Organization"
        ]
      }
    },
    "commentText": {
      "attribute_kind": [
        "text"
      ],
      "name": "commentText",
      "title": {
        "en": "Comment Text",
        "pt": "Texto do Comentário",
        "es": "Texto del Comentario",
        "it": "Testo del Commento",
        "de": "Kommentartext",
        "fr": "Texte du commentaire"
      },
      "description": {
        "en": "The text of the UserComment.",
        "pt": "O texto do UserComment.",
        "es": "El texto del UserComment.",
        "it": "Il testo dello UserComment.",
        "de": "Der Text des UserComment.",
        "fr": "Le texte du commentaire d'utilisateur."
      }
    },
    "commentTime": {
      "attribute_kind": [
        "date",
        "datetime"
      ],
      "name": "commentTime",
      "title": {
        "en": "Comment Time",
        "pt": "Hora do Comentário",
        "es": "Hora del Comentario",
        "it": "Ora del Commento",
        "de": "Kommentarzeit",
        "fr": "Heure du commentaire"
      },
      "description": {
        "en": "The time at which the UserComment was made.",
        "pt": "A hora em que o UserComment foi feito.",
        "es": "La hora en que se realizó el UserComment.",
        "it": "L'ora in cui è stato fatto lo UserComment.",
        "de": "Die Zeit, zu der der UserComment gemacht wurde.",
        "fr": "L'heure à laquelle le commentaire d'utilisateur a été fait."
      }
    },
    "replyToUrl": {
      "attribute_kind": [
        "url"
      ],
      "name": "replyToUrl",
      "title": {
        "en": "Reply To Url",
        "pt": "URL de Resposta",
        "es": "URL de Respuesta",
        "it": "URL di Risposta",
        "de": "Antwort-URL",
        "fr": "URL de réponse"
      },
      "description": {
        "en": "The URL at which a reply may be posted to the specified UserComment.",
        "pt": "A URL onde uma resposta pode ser postada para o UserComment especificado.",
        "es": "La URL donde se puede publicar una respuesta al UserComment especificado.",
        "it": "L'URL a cui è possibile pubblicare una risposta allo UserComment specificato.",
        "de": "Die URL, unter der eine Antwort auf den angegebenen UserComment gepostet werden kann.",
        "fr": "L'URL à laquelle une réponse peut être postée pour le commentaire d'utilisateur spécifié."
      }
    },
    "discusses": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "discusses",
      "title": {
        "en": "Discusses",
        "pt": "Discute",
        "es": "Discute",
        "it": "Discute",
        "de": "Diskutiert",
        "fr": "Discute"
      },
      "description": {
        "en": "Specifies the CreativeWork associated with the UserComment.",
        "pt": "Especifica o CreativeWork associado ao UserComment.",
        "es": "Especifica el CreativeWork asociado con el UserComment.",
        "it": "Specifica il CreativeWork associato allo UserComment.",
        "de": "Gibt das CreativeWork an, das mit dem UserComment verknüpft ist.",
        "fr": "Spécifie l'œuvre créative associée au commentaire d'utilisateur."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_USER_DOWNLOADS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "UserDownloads",
  "title": {
    "en": "User Downloads",
    "pt": "Downloads do Usuário",
    "es": "Descargas del Usuario",
    "it": "Download Utente",
    "de": "Benutzer-Downloads",
    "fr": "Téléchargements Utilisateur"
  },
  "description": {
    "pt": "Evento de interação em que um utilizador transfere um ficheiro ou recurso."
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
            "counterpart_entity": "UserInteraction",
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

export const SCHEMA_USER_LIKES_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "UserLikes",
  "title": {
    "en": "User Likes",
    "pt": "Curtidas do Usuário",
    "es": "Me gusta del Usuario",
    "it": "Mi piace Utente",
    "de": "Benutzer-Likes",
    "fr": "J'aime de l'utilisateur"
  },
  "description": {
    "pt": "Evento de interação em que um utilizador indica que gosta de um conteúdo."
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
            "counterpart_entity": "UserInteraction",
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

export const SCHEMA_USER_PAGE_VISITS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "UserPageVisits",
  "title": {
    "en": "User Page Visits",
    "pt": "Visitas à Página do Usuário",
    "es": "Visitas a la Página del Usuario",
    "it": "Visite alla Pagina Utente",
    "de": "Besuche der Benutzerseite",
    "fr": "Visites de Pages Utilisateur"
  },
  "description": {
    "pt": "Evento de interação que regista visitas de utilizadores a uma página Web."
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
            "counterpart_entity": "UserInteraction",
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

export const SCHEMA_USER_PLAYS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "UserPlays",
  "title": {
    "en": "User Plays",
    "pt": "Reproduções do Usuário",
    "es": "Reproducciones del Usuario",
    "it": "Riproduzioni Utente",
    "de": "Benutzerwiedergaben",
    "fr": "Lectures Utilisateur"
  },
  "description": {
    "pt": "Evento de interação em que um utilizador reproduz conteúdo multimédia."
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
            "counterpart_entity": "UserInteraction",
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

export const SCHEMA_USER_PLUS_ONES_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "UserPlusOnes",
  "title": {
    "en": "User Plus Ones",
    "pt": "Votos Positivos do Utilizador",
    "es": "User Plus Ones",
    "it": "User Plus Ones",
    "de": "User Plus Ones",
    "fr": "User Plus Ones"
  },
  "description": {
    "pt": "Evento de interação em que um utilizador recomenda ou atribui um voto positivo a um item."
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
            "counterpart_entity": "UserInteraction",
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

export const SCHEMA_USER_TWEETS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "UserTweets",
  "title": {
    "en": "User Tweets",
    "pt": "Tweets do Usuário",
    "es": "Tweets del Usuario",
    "it": "Tweet Utente",
    "de": "Benutzer-Tweets",
    "fr": "Tweets Utilisateur"
  },
  "description": {
    "pt": "Evento de interação em que um utilizador partilha ou publica uma mensagem curta."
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
            "counterpart_entity": "UserInteraction",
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

export const SCHEMA_VISUAL_ARTS_EVENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "VisualArtsEvent",
  "title": {
    "en": "Visual Arts Event",
    "pt": "Evento de Artes Visuais",
    "es": "Evento de Artes Visuales",
    "it": "Evento di Arti Visive",
    "de": "Veranstaltung der bildenden Künste",
    "fr": "Événement d'Arts Visuels"
  },
  "description": {
    "pt": "Evento dedicado às artes visuais, como pintura, escultura, fotografia ou instalações."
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
            "counterpart_entity": "Event",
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
