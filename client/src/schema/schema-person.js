export const SCHEMA_PERSON_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Person",
  "title": {
    "en": "Person",
    "pt": "Pessoa",
    "es": "Persona",
    "it": "Persona",
    "de": "Person",
    "fr": "Personne"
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
            "counterpart_entity": "Patient",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "additionalName": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "additionalName"
      },
      "title": {
        "en": "Additional Name",
        "pt": "Nome Adicional",
        "es": "Nombre adicional",
        "it": "Nome Aggiuntivo",
        "de": "Zusätzlicher Name",
        "fr": "Nom additionnel"
      },
      "description": {
        "en": "An additional name for a Person, can be used for a middle name.",
        "pt": "Um nome adicional para uma Pessoa, pode ser usado para um nome do meio.",
        "es": "Un nombre adicional para una persona, se puede usar para un segundo nombre.",
        "it": "Un nome aggiuntivo per una Persona, può essere usato per un secondo nome.",
        "de": "Ein zusätzlicher Name für eine Person, kann für einen zweiten Vornamen verwendet werden.",
        "fr": "Un nom additionnel pour une Personne, peut être utilisé comme deuxième prénom."
      }
    },
    "brand": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "brand"
      },
      "title": {
        "en": "Brand",
        "pt": "Marca",
        "es": "Marca",
        "it": "Marchio",
        "de": "Marke",
        "fr": "Marque"
      },
      "description": {
        "en": "The brand(s) associated with a product or service, or the brand(s) maintained by an organization or business person.",
        "pt": "As marcas associadas a um produto ou serviço, ou as marcas mantidas por uma organização ou pessoa de negócios.",
        "es": "Las marcas asociadas con un producto o servicio, o las marcas mantenidas por una organización o persona de negocios.",
        "it": "I marchi associati a un prodotto o servizio, o i marchi mantenuti da un'organizzazione o da un uomo d'affari.",
        "de": "Die Marken, die mit einem Produkt oder einer Dienstleistung verbunden sind, oder die Marken, die von einer Organisation oder einer Geschäftsperson gepflegt werden.",
        "fr": "La ou les marques associées à un produit ou service, ou la ou les marques maintenues par une organisation ou une personne morale."
      },
      "pointer": {
        "target_entity": [
          "Brand",
          "Organization"
        ]
      }
    },
    "callSign": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "callSign"
      },
      "title": {
        "en": "Call Sign",
        "pt": "Sinal de Chamada",
        "es": "Señal de Llamada",
        "it": "Segnale di Chiamata",
        "de": "Rufzeichen",
        "fr": "Indicatif d'Appel"
      },
      "description": {
        "en": "A callsign, as used in broadcasting and radio communications to identify people, radio and TV stations, or vehicles.",
        "pt": "Um sinal de chamada, como usado em transmissões e comunicações de rádio para identificar pessoas, estações de rádio e TV ou veículos.",
        "es": "Una señal de llamada, como se usa en transmisiones y comunicaciones de radio para identificar personas, estaciones de radio y TV, o vehículos.",
        "it": "Un segnale di chiamata, come usato nelle trasmissioni e comunicazioni radio per identificare persone, stazioni radio e TV o veicoli.",
        "de": "Ein Rufzeichen, wie es im Rundfunk und Funkverkehr zur Identifizierung von Personen, Radio- und Fernsehstationen oder Fahrzeugen verwendet wird.",
        "fr": "Un indicatif d'appel, tel qu'utilisé dans la radiodiffusion et les communications radio pour identifier des personnes, des stations de radio et de télévision ou des véhicules."
      }
    },
    "familyName": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "familyName"
      },
      "title": {
        "en": "Family Name",
        "pt": "Sobrenome",
        "es": "Apellido",
        "it": "Cognome",
        "de": "Nachname",
        "fr": "Nom de famille"
      },
      "description": {
        "en": "Family name. In the U.S., the last name of a Person.",
        "pt": "Sobrenome. Nos EUA, o último nome de uma Pessoa.",
        "es": "Apellido. En los EE. UU., el apellido de una Persona.",
        "it": "Cognome. Negli Stati Uniti, il cognome di una Persona.",
        "de": "Nachname. In den USA der Nachname einer Person.",
        "fr": "Nom de famille. Aux États-Unis, le nom de famille d'une personne."
      }
    },
    "givenName": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "givenName"
      },
      "title": {
        "en": "Given Name",
        "pt": "Nome",
        "es": "Nombre de pila",
        "it": "Nome",
        "de": "Vorname",
        "fr": "Prénom"
      },
      "description": {
        "en": "Given name. In the U.S., the first name of a Person.",
        "pt": "Nome. Nos EUA, o primeiro nome de uma Pessoa.",
        "es": "Nombre de pila. En los EE. UU., el primer nombre de una Persona.",
        "it": "Nome. Negli Stati Uniti, il nome di una Persona.",
        "de": "Vorname. In den USA der Vorname einer Person.",
        "fr": "Prénom. Aux États-Unis, le prénom d'une personne."
      }
    },
    "honorificPrefix": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "honorificPrefix"
      },
      "title": {
        "en": "Honorific Prefix",
        "pt": "Prefixo Honorífico",
        "es": "Prefijo Honorífico",
        "it": "Prefisso Onorifico",
        "de": "Ehrenpräfix",
        "fr": "Préfixe honorifique"
      },
      "description": {
        "en": "An honorific prefix preceding a Person's name such as Dr/Mrs/Mr.",
        "pt": "Um prefixo honorífico que precede o nome de uma pessoa, como Dr/Sra/Sr.",
        "es": "Un prefijo honorífico que precede al nombre de una persona, como Dr./Sra./Sr.",
        "it": "Un prefisso onorifico che precede il nome di una persona come Dr/Sig.ra/Sig.",
        "de": "Ein ehrenamtlicher Präfix vor dem Namen einer Person, wie z.B. Dr/Frau/Herr.",
        "fr": "Un préfixe honorifique précédant le nom d'une personne, tel que Dr/Mme/M."
      }
    },
    "honorificSuffix": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "honorificSuffix"
      },
      "title": {
        "en": "Honorific Suffix",
        "pt": "Sufixo Honorífico",
        "es": "Sufijo honorífico",
        "it": "Suffisso Onorifico",
        "de": "Ehrenvoller Suffix",
        "fr": "Suffixe honorifique"
      },
      "description": {
        "en": "An honorific suffix following a Person's name such as M.D./PhD/MSCSW.",
        "pt": "Um sufixo honorífico que segue o nome de uma pessoa, como M.D./PhD/MSCSW.",
        "es": "Un sufijo honorífico que sigue al nombre de una persona, como M.D./PhD/MSCSW.",
        "it": "Un suffisso onorifico che segue il nome di una persona come M.D./PhD/MSCSW.",
        "de": "Ein Ehrentitel, der dem Namen einer Person folgt, wie M.D./PhD/MSCSW.",
        "fr": "Un suffixe honorifique suivant le nom d'une personne tel que M.D./PhD/MSCSW."
      }
    },
    "duns": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "duns"
      },
      "title": {
        "en": "Duns",
        "pt": "DUNS",
        "es": "DUNS",
        "it": "DUNS",
        "de": "DUNS",
        "fr": "DUNS"
      },
      "description": {
        "en": "The Dun & Bradstreet DUNS number for identifying an organization or business person.",
        "pt": "O número DUNS da Dun & Bradstreet para identificar uma organização ou pessoa jurídica.",
        "es": "El número DUNS de Dun & Bradstreet para identificar una organización o persona de negocios.",
        "it": "Il numero DUNS di Dun & Bradstreet per identificare un'organizzazione o un uomo d'affari.",
        "de": "Die Dun & Bradstreet DUNS-Nummer zur Identifizierung einer Organisation oder eines Geschäftsmannes.",
        "fr": "Le numéro DUNS de Dun & Bradstreet pour identifier une organisation ou une personne morale."
      }
    },
    "globalLocationNumber": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "globalLocationNumber"
      },
      "title": {
        "en": "Global Location Number",
        "pt": "Número Global de Localização",
        "es": "Número de Localización Global",
        "it": "Numero di Localizzazione Globale",
        "de": "Globale Lokationsnummer",
        "fr": "Numéro de Localisation Global"
      },
      "description": {
        "en": "The Global Location Number (GLN, sometimes also referred to as International Location Number or ILN) of the respective organization, person, or place. The GLN is a 13-digit number used to identify parties and physical locations.",
        "pt": "O Número Global de Localização (GLN, por vezes também referido como Número de Localização Internacional ou ILN) da respetiva organização, pessoa ou local. O GLN é um número de 13 dígitos usado para identificar partes e localizações físicas.",
        "es": "El Número de Localización Global (GLN, a veces también denominado Número de Localización Internacional o ILN) de la organización, persona o lugar respectivo. El GLN es un número de 13 dígitos utilizado para identificar partes y ubicaciones físicas.",
        "it": "Il Global Location Number (GLN, a volte anche chiamato International Location Number o ILN) della rispettiva organizzazione, persona o luogo. Il GLN è un numero di 13 cifre utilizzato per identificare parti e posizioni fisiche.",
        "de": "Die Globale Lokationsnummer (GLN, manchmal auch als Internationale Lokationsnummer oder ILN bezeichnet) der jeweiligen Organisation, Person oder des Ortes. Die GLN ist eine 13-stellige Nummer, die zur Identifizierung von Parteien und physischen Standorten verwendet wird.",
        "fr": "Le Global Location Number (GLN, parfois aussi appelé Numéro de Localisation International ou ILN) de l'organisation, de la personne ou du lieu concerné. Le GLN est un numéro à 13 chiffres utilisé pour identifier les parties et les emplacements physiques."
      }
    },
    "isicV4": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "isicV4"
      },
      "title": {
        "en": "Isic V4",
        "pt": "ISIC V4",
        "es": "ISIC V4",
        "it": "ISIC V4",
        "de": "ISIC V4",
        "fr": "ISIC V4"
      },
      "description": {
        "en": "The International Standard of Industrial Classification of All Economic Activities (ISIC), Revision 4 code for a particular organization, business person, or place.",
        "pt": "O código da Classificação Internacional Padrão de Todas as Atividades Econômicas (ISIC), Revisão 4, para uma organização, pessoa de negócios ou local específico.",
        "es": "El código de la Clasificación Industrial Internacional Uniforme de todas las Actividades Económicas (ISIC), Revisión 4, para una organización, persona de negocios o lugar en particular.",
        "it": "Il codice della Classificazione Internazionale Standard delle Attività Economiche (ISIC), Revisione 4, per una particolare organizzazione, persona d'affari o luogo.",
        "de": "Der ISIC-Code (Internationale Standardklassifikation aller Wirtschaftszweige), Revision 4, für eine bestimmte Organisation, Geschäftsperson oder einen bestimmten Ort.",
        "fr": "Le code de la Classification Internationale Type de toutes les Activités Économiques (CITI), Révision 4, pour une organisation, une personne d'affaires ou un lieu particulier."
      }
    },
    "naics": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "naics"
      },
      "title": {
        "en": "Naics",
        "pt": "NAICS",
        "es": "NAICS",
        "it": "NAICS",
        "de": "NAICS",
        "fr": "NAICS"
      },
      "description": {
        "en": "The North American Industry Classification System (NAICS) code for a particular organization or business person.",
        "pt": "O código do Sistema de Classificação Industrial da América do Norte (NAICS) para uma organização ou pessoa de negócios específica.",
        "es": "El código del Sistema de Clasificación Industrial de América del Norte (NAICS) para una organización o persona de negocios en particular.",
        "it": "Il codice del Sistema di Classificazione Industriale del Nord America (NAICS) per una particolare organizzazione o persona d'affari.",
        "de": "Der NAICS-Code (North American Industry Classification System) für eine bestimmte Organisation oder Geschäftsperson.",
        "fr": "Le code du Système de Classification des Industries de l'Amérique du Nord (NAICS) pour une organisation ou une personne d'affaires particulière."
      }
    },
    "taxID": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "taxID"
      },
      "title": {
        "en": "Tax I D",
        "pt": "ID de imposto",
        "es": "ID de impuestos",
        "it": "ID fiscale",
        "de": "Steuer-ID",
        "fr": "ID fiscal"
      },
      "description": {
        "en": "The Tax / Fiscal ID of the organization or person, e.g. the TIN in the US or the CIF/NIF in Spain.",
        "pt": "O ID fiscal/fiscal da organização ou pessoa, por exemplo, o TIN nos EUA ou o CIF/NIF na Espanha.",
        "es": "El ID fiscal/fiscal de la organización o persona, por ejemplo, el TIN en los EE. UU. o el CIF/NIF en España.",
        "it": "L'ID fiscale/fiscale dell'organizzazione o della persona, ad esempio il TIN negli Stati Uniti o il CIF/NIF in Spagna.",
        "de": "Die Steuer-ID/Fiskal-ID der Organisation oder Person, z.B. die TIN in den USA oder die CIF/NIF in Spanien.",
        "fr": "L'ID fiscal de l'organisation ou de la personne, par exemple le TIN aux États-Unis ou le CIF/NIF en Espagne."
      }
    },
    "vatID": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "vatID"
      },
      "title": {
        "en": "Vat I D",
        "pt": "ID de IVA",
        "es": "ID de IVA",
        "it": "Partita IVA",
        "de": "USt-ID",
        "fr": "Numéro d'identification TVA"
      },
      "description": {
        "en": "The Value-added Tax ID of the organization or person.",
        "pt": "O ID do Imposto sobre Valor Agregado da organização ou pessoa.",
        "es": "El ID del Impuesto sobre el Valor Añadido de la organización o persona.",
        "it": "L'ID dell'IVA dell'organizzazione o della persona.",
        "de": "Die Mehrwertsteuer-ID der Organisation oder Person.",
        "fr": "Le numéro d'identification TVA de l'organisation ou de la personne."
      }
    },
    "gender": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": {
        "en": "gender"
      },
      "title": {
        "en": "Gender",
        "pt": "Gênero",
        "es": "Género",
        "it": "Genere",
        "de": "Geschlecht",
        "fr": "Genre"
      },
      "description": {
        "en": "Gender of something, typically a Person, but possibly also fictional characters, animals, etc. While https://schema.org/Male and https://schema.org/Female may be used, text strings are also acceptable for people who are not a binary gender. The gender property can also be used in an extended sense to cover e.g. the gender of sports teams. As with the gender of individuals, we do not try to enumerate all possibilities. A mixed-gender SportsTeam can be indicated with a text value of \"Mixed\".",
        "pt": "O gênero de algo, tipicamente uma Pessoa, mas possivelmente também personagens fictícios, animais, etc. Embora https://schema.org/Male e https://schema.org/Female possam ser usados, strings de texto também são aceitáveis para pessoas que não são de um gênero binário. A propriedade de gênero também pode ser usada em um sentido estendido para cobrir, por exemplo, o gênero de equipes esportivas. Tal como acontece com o gênero de indivíduos, não tentamos enumerar todas as possibilidades. Uma equipe esportiva de gênero misto pode ser indicada com um valor de texto de \"Misto\".",
        "es": "El género de algo, típicamente una Persona, pero posiblemente también personajes ficticios, animales, etc. Aunque se pueden usar https://schema.org/Male y https://schema.org/Female, las cadenas de texto también son aceptables para personas que no son de un género binario. La propiedad de género también se puede usar en un sentido extendido para cubrir, por ejemplo, el género de equipos deportivos. Al igual que con el género de los individuos, no intentamos enumerar todas las posibilidades. Un equipo deportivo de género mixto se puede indicar con un valor de texto de \"Mixto\".",
        "it": "Il genere di qualcosa, tipicamente una Persona, ma possibilmente anche personaggi di fantasia, animali, ecc. Sebbene si possano usare https://schema.org/Male e https://schema.org/Female, le stringhe di testo sono accettabili anche per le persone che non sono di un genere binario. La proprietà di genere può anche essere usata in senso esteso per coprire ad esempio il genere delle squadre sportive. Come per il genere degli individui, non cerchiamo di enumerare tutte le possibilità. Una squadra sportiva di genere misto può essere indicata con un valore di testo di \"Misto\".",
        "de": "Das Geschlecht von etwas, typischerweise einer Person, aber möglicherweise auch fiktiven Charakteren, Tieren usw. Obwohl https://schema.org/Male und https://schema.org/Female verwendet werden können, sind Textzeichenfolgen auch für Personen akzeptabel, die kein binäres Geschlecht haben. Die Geschlechtseigenschaft kann auch in einem erweiterten Sinne verwendet werden, um z. B. das Geschlecht von Sportmannschaften abzudecken. Wie beim Geschlecht von Individuen versuchen wir nicht, alle Möglichkeiten aufzuzählen. Ein gemischtgeschlechtliches Sportteam kann mit einem Textwert von „Gemischt“ angegeben werden.",
        "fr": "Le genre de quelque chose, généralement une personne, mais éventuellement aussi des personnages de fiction, des animaux, etc. Bien que https://schema.org/Male et https://schema.org/Female puissent être utilisés, les chaînes de texte sont également acceptables pour les personnes qui ne sont pas d'un genre binaire. La propriété de genre peut également être utilisée dans un sens étendu pour couvrir, par exemple, le genre des équipes sportives. Comme pour le genre des individus, nous n'essayons pas d'énumérer toutes les possibilités. Une équipe sportive de genre mixte peut être indiquée avec une valeur de texte de \"Mixte\"."
      },
      "pointer": {
        "target_entity": "GenderType"
      }
    },
    "nationality": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "nationality"
      },
      "title": {
        "en": "Nationality",
        "pt": "Nacionalidade",
        "es": "Nacionalidad",
        "it": "Nazionalità",
        "de": "Nationalität",
        "fr": "Nationalité"
      },
      "description": {
        "en": "Nationality of the person.",
        "pt": "Nacionalidade da pessoa.",
        "es": "Nacionalidad de la persona.",
        "it": "Nazionalità della persona.",
        "de": "Nationalität der Person.",
        "fr": "Nationalité de la personne."
      },
      "pointer": {
        "target_entity": "Country"
      }
    },
    "birthDate": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "en": "birthDate"
      },
      "title": {
        "en": "Birth Date",
        "pt": "Data de Nascimento",
        "es": "Fecha de Nacimiento",
        "it": "Data di Nascita",
        "de": "Geburtsdatum",
        "fr": "Date de naissance"
      },
      "description": {
        "en": "Date of birth.",
        "pt": "Data de nascimento.",
        "es": "Fecha de nacimiento.",
        "it": "Data di nascita.",
        "de": "Geburtsdatum.",
        "fr": "Date de naissance."
      }
    },
    "birthPlace": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "birthPlace"
      },
      "title": {
        "en": "Birth Place",
        "pt": "Local de Nascimento",
        "es": "Lugar de Nacimiento",
        "it": "Luogo di Nascita",
        "de": "Geburtsort",
        "fr": "Lieu de naissance"
      },
      "description": {
        "en": "The place where the person was born.",
        "pt": "O local onde a pessoa nasceu.",
        "es": "El lugar donde la persona nació.",
        "it": "Il luogo di nascita della persona.",
        "de": "Der Geburtsort der Person.",
        "fr": "Le lieu de naissance de la personne."
      },
      "pointer": {
        "target_entity": "Place"
      }
    },
    "deathDate": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "en": "deathDate"
      },
      "title": {
        "en": "Death Date",
        "pt": "Data de Falecimento",
        "es": "Fecha de Fallecimiento",
        "it": "Data di Morte",
        "de": "Todesdatum",
        "fr": "Date de décès"
      },
      "description": {
        "en": "Date of death.",
        "pt": "Data de falecimento.",
        "es": "Fecha de fallecimiento.",
        "it": "Data di morte.",
        "de": "Todesdatum.",
        "fr": "Date de décès."
      }
    },
    "deathPlace": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "deathPlace"
      },
      "title": {
        "en": "Death Place",
        "pt": "Local de Falecimento",
        "es": "Lugar de Fallecimiento",
        "it": "Luogo di Morte",
        "de": "Sterbeort",
        "fr": "Lieu de Décès"
      },
      "description": {
        "en": "The place where the person died.",
        "pt": "O local onde a pessoa faleceu.",
        "es": "El lugar donde falleció la persona.",
        "it": "Il luogo dove la persona è morta.",
        "de": "Der Ort, an dem die Person gestorben ist.",
        "fr": "Le lieu où la personne est décédée."
      },
      "pointer": {
        "target_entity": "Place"
      }
    },
    "address": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": {
        "en": "address"
      },
      "title": {
        "en": "Address",
        "pt": "Endereço",
        "es": "Dirección",
        "it": "Indirizzo",
        "de": "Adresse",
        "fr": "Adresse"
      },
      "description": {
        "en": "Physical address of the item.",
        "pt": "Endereço físico do item.",
        "es": "Dirección física del artículo.",
        "it": "Indirizzo fisico dell'articolo.",
        "de": "Physische Adresse des Artikels.",
        "fr": "Adresse physique de l'article."
      },
      "pointer": {
        "target_entity": "PostalAddress"
      }
    },
    "contactPoint": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "contactPoint"
      },
      "title": {
        "en": "Contact Point",
        "pt": "Ponto de Contato",
        "es": "Punto de Contacto",
        "it": "Punto di Contatto",
        "de": "Kontaktpunkt",
        "fr": "Point de Contact"
      },
      "description": {
        "en": "A contact point for a person or organization.",
        "pt": "Um ponto de contato para uma pessoa ou organização.",
        "es": "Un punto de contacto para una persona u organización.",
        "it": "Un punto di contatto per una persona o un'organizzazione.",
        "de": "Ein Kontaktpunkt für eine Person oder Organisation.",
        "fr": "Un point de contact pour une personne ou une organisation."
      },
      "pointer": {
        "target_entity": "ContactPoint"
      }
    },
    "email": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "email"
      },
      "title": {
        "en": "Email",
        "pt": "Email",
        "es": "Email",
        "it": "E-mail",
        "de": "E-Mail",
        "fr": "E-mail"
      },
      "description": {
        "en": "Email address.",
        "pt": "Endereço de email.",
        "es": "Dirección de correo electrónico.",
        "it": "Indirizzo email.",
        "de": "E-Mail-Adresse.",
        "fr": "Adresse e-mail."
      }
    },
    "faxNumber": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "faxNumber"
      },
      "title": {
        "en": "Fax Number",
        "pt": "Número de Fax",
        "es": "Número de Fax",
        "it": "Numero di Fax",
        "de": "Faxnummer",
        "fr": "Numéro de Fax"
      },
      "description": {
        "en": "The fax number.",
        "pt": "O número do fax.",
        "es": "El número de fax.",
        "it": "Il numero di fax.",
        "de": "Die Faxnummer.",
        "fr": "Le numéro de fax."
      },
      "value_prefix": "+"
    },
    "homeLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "homeLocation"
      },
      "title": {
        "en": "Home Location",
        "pt": "Localização Residencial",
        "es": "Ubicación del hogar",
        "it": "Località di Casa",
        "de": "Wohnort",
        "fr": "Adresse personnelle"
      },
      "description": {
        "en": "A contact location for a person's residence.",
        "pt": "Um local de contato para a residência de uma pessoa.",
        "es": "Una ubicación de contacto para la residencia de una persona.",
        "it": "Un luogo di contatto per la residenza di una persona.",
        "de": "Ein Kontaktort für den Wohnsitz einer Person.",
        "fr": "Un lieu de contact pour la résidence d'une personne."
      },
      "pointer": {
        "target_entity": [
          "Place",
          "ContactPoint"
        ]
      }
    },
    "telephone": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "telephone"
      },
      "title": {
        "en": "Telephone",
        "pt": "Telefone",
        "es": "Teléfono",
        "it": "Telefono",
        "de": "Telefon",
        "fr": "Téléphone"
      },
      "description": {
        "en": "The telephone number.",
        "pt": "O número de telefone.",
        "es": "El número de teléfono.",
        "it": "Il numero di telefono.",
        "de": "Die Telefonnummer.",
        "fr": "Le numéro de téléphone."
      },
      "value_prefix": "+"
    },
    "workLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "workLocation"
      },
      "title": {
        "en": "Work Location",
        "pt": "Local de Trabalho",
        "es": "Ubicación de trabajo",
        "it": "Luogo di Lavoro",
        "de": "Arbeitsort",
        "fr": "Lieu de travail"
      },
      "description": {
        "en": "A contact location for a person's place of work.",
        "pt": "Um local de contato para o local de trabalho de uma pessoa.",
        "es": "Una ubicación de contacto para el lugar de trabajo de una persona.",
        "it": "Un luogo di contatto per il posto di lavoro di una persona.",
        "de": "Ein Kontaktort für den Arbeitsplatz einer Person.",
        "fr": "Un lieu de contact pour le lieu de travail d'une personne."
      },
      "pointer": {
        "target_entity": [
          "Place",
          "ContactPoint"
        ]
      }
    },
    "award": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "en": "award"
      },
      "title": {
        "en": "Award",
        "pt": "Prêmio",
        "es": "Premio",
        "it": "Premio",
        "de": "Auszeichnung",
        "fr": "Prix"
      },
      "description": {
        "en": "An award won by or for this item.",
        "pt": "Um prêmio ganho por ou para este item.",
        "es": "Un premio ganado por o para este artículo.",
        "it": "Un premio vinto da o per questo articolo.",
        "de": "Eine Auszeichnung, die von oder für diesen Artikel gewonnen wurde.",
        "fr": "Un prix remporté par ou pour cet article."
      }
    },
    "height": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "height"
      },
      "title": {
        "en": "Height",
        "pt": "Altura",
        "es": "Altura",
        "it": "Altezza",
        "de": "Höhe",
        "fr": "Hauteur"
      },
      "description": {
        "en": "The height of the item.",
        "pt": "A altura do item.",
        "es": "La altura del artículo.",
        "it": "L'altezza dell'oggetto.",
        "de": "Die Höhe des Artikels.",
        "fr": "La hauteur de l'article."
      },
      "pointer": {
        "target_entity": [
          "QuantitativeValue",
          "Distance"
        ]
      }
    },
    "netWorth": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "netWorth"
      },
      "title": {
        "en": "Net Worth",
        "pt": "Patrimônio Líquido",
        "es": "Patrimonio neto",
        "it": "Patrimonio Netto",
        "de": "Nettovermögen",
        "fr": "Valeur nette"
      },
      "description": {
        "en": "The total financial value of the person as calculated by subtracting the total value of liabilities from the total value of assets.",
        "pt": "O valor financeiro total da pessoa, calculado subtraindo o valor total dos passivos do valor total dos ativos.",
        "es": "El valor financiero total de la persona, calculado restando el valor total de los pasivos del valor total de los activos.",
        "it": "Il valore finanziario totale della persona, calcolato sottraendo il valore totale delle passività dal valore totale degli attivi.",
        "de": "Der gesamte Finanzwert der Person, berechnet durch Abzug des Gesamtwerts der Verbindlichkeiten vom Gesamtwert der Vermögenswerte.",
        "fr": "La valeur financière totale de la personne, calculée en soustrayant la valeur totale des passifs de la valeur totale des actifs."
      },
      "pointer": {
        "target_entity": [
          "PriceSpecification",
          "MonetaryAmount"
        ]
      }
    },
    "spouse": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "spouse"
      },
      "title": {
        "en": "Spouse",
        "pt": "Cônjuge",
        "es": "Cónyuge",
        "it": "Coniuge",
        "de": "Ehepartner",
        "fr": "Conjoint"
      },
      "description": {
        "en": "The person's spouse.",
        "pt": "O cônjuge da pessoa.",
        "es": "El cónyuge de la persona.",
        "it": "Il coniuge della persona.",
        "de": "Der Ehepartner der Person.",
        "fr": "Le conjoint de la personne."
      },
      "pointer": {
        "target_entity": "Person"
      }
    },
    "weight": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "weight"
      },
      "title": {
        "en": "Weight",
        "pt": "Peso",
        "es": "Peso",
        "it": "Peso",
        "de": "Gewicht",
        "fr": "Poids"
      },
      "description": {
        "en": "The weight of the product or person.",
        "pt": "O peso do produto ou pessoa.",
        "es": "El peso del producto o persona.",
        "it": "Il peso del prodotto o della persona.",
        "de": "Das Gewicht des Produkts oder der Person.",
        "fr": "Le poids du produit ou de la personne."
      },
      "pointer": {
        "target_entity": [
          "Mass",
          "QuantitativeValue"
        ]
      }
    },
    "alumniOf": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "alumniOf"
      },
      "title": {
        "en": "Alumni Of",
        "pt": "Ex-aluno de",
        "es": "Antiguo alumno de",
        "it": "Alunno di",
        "de": "Alumni von",
        "fr": "Ancien élève de"
      },
      "description": {
        "en": "An organization that the person is an alumni of.",
        "pt": "Uma organização da qual a pessoa é ex-aluno.",
        "es": "Una organización de la que la persona es ex-alumno.",
        "it": "Un'organizzazione di cui la persona è ex alunno.",
        "de": "Eine Organisation, deren Alumni die Person ist.",
        "fr": "Une organisation dont la personne est un ancien élève."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "EducationalOrganization",
            "counterpart_association_att": "alumni"
          },
          {
            "counterpart_entity": "Organization",
            "counterpart_association_att": "alumni"
          }
        ]
      }
    },
    "funding": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "funding"
      },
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
    "makesOffer": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "makesOffer"
      },
      "title": {
        "en": "Makes Offer",
        "pt": "Faz Oferta",
        "es": "Realiza Oferta",
        "it": "Fa Offerta",
        "de": "Macht Angebot",
        "fr": "Fait une offre"
      },
      "description": {
        "en": "A pointer to products or services offered by the organization or person.",
        "pt": "Um ponteiro para produtos ou serviços oferecidos pela organização ou pessoa.",
        "es": "Un puntero a productos o servicios ofrecidos por la organización o persona.",
        "it": "Un puntatore a prodotti o servizi offerti dall'organizzazione o dalla persona.",
        "de": "Ein Verweis auf Produkte oder Dienstleistungen, die von der Organisation oder Person angeboten werden.",
        "fr": "Un pointeur vers les produits ou services offerts par l'organisation ou la personne."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Offer",
            "counterpart_association_att": "offeredBy"
          }
        ]
      }
    },
    "memberOf": {
      "attribute_kind": [
        "association",
        "pointer"
      ],
      "name": {
        "en": "memberOf"
      },
      "title": {
        "en": "Member Of",
        "pt": "Membro De",
        "es": "Miembro De",
        "it": "Membro Di",
        "de": "Mitglied Von",
        "fr": "Membre De"
      },
      "description": {
        "en": "An Organization (or ProgramMembership) to which this Person or Organization belongs.",
        "pt": "Uma Organização (ou Adesão a um Programa) à qual esta Pessoa ou Organização pertence.",
        "es": "Una Organización (o Membresía de Programa) a la que pertenece esta Persona u Organización.",
        "it": "Un'Organizzazione (o un'Adesione a un Programma) a cui questa Persona o Organizzazione appartiene.",
        "de": "Eine Organisation (oder Programmmitgliedschaft), der diese Person oder Organisation angehört.",
        "fr": "Une Organisation (ou adhésion à un programme) à laquelle cette Personne ou Organisation appartient."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ProgramMembership",
            "counterpart_association_att": "member"
          },
          {
            "counterpart_entity": "Organization",
            "counterpart_association_att": "member"
          }
        ]
      },
      "pointer": {
        "target_entity": "MemberProgramTier"
      }
    },
    "owns": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "en": "owns"
      },
      "title": {
        "en": "Owns",
        "pt": "Possui",
        "es": "Posee",
        "it": "Possiede",
        "de": "Besitzt",
        "fr": "Possède"
      },
      "description": {
        "en": "Things owned by the organization or person.",
        "pt": "Coisas possuídas pela organização ou pessoa.",
        "es": "Cosas propiedad de la organización o persona.",
        "it": "Cose di proprietà dell'organizzazione o della persona.",
        "de": "Gegenstände, die der Organisation oder Person gehören.",
        "fr": "Choses possédées par l'organisation ou la personne."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Thing",
            "counterpart_association_att": "owner"
          }
        ]
      }
    },
    "affiliation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "affiliation"
      },
      "title": {
        "en": "Affiliation",
        "pt": "Afiliação",
        "es": "Afiliación",
        "it": "Affiliazione",
        "de": "Zugehörigkeit",
        "fr": "Affiliation"
      },
      "description": {
        "en": "An organization that this person is affiliated with. For example, a school/university, a club, or a team.",
        "pt": "Uma organização à qual esta pessoa está afiliada. Por exemplo, uma escola/universidade, um clube ou uma equipe.",
        "es": "Una organización a la que esta persona está afiliada. Por ejemplo, una escuela/universidad, un club o un equipo.",
        "it": "Un'organizzazione con cui questa persona è affiliata. Ad esempio, una scuola/università, un club o una squadra.",
        "de": "Eine Organisation, der diese Person angehört. Zum Beispiel eine Schule/Universität, ein Club oder ein Team.",
        "fr": "Une organisation à laquelle cette personne est affiliée. Par exemple, une école/université, un club ou une équipe."
      },
      "pointer": {
        "target_entity": "Organization"
      }
    },
    "agentInteractionStatistic": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "agentInteractionStatistic"
      },
      "title": {
        "en": "Agent Interaction Statistic",
        "pt": "Estatística de Interação do Agente",
        "es": "Estadística de Interacción del Agente",
        "it": "Statistica di Interazione dell'Agente",
        "de": "Agenteninteraktionsstatistik",
        "fr": "Statistique d'interaction de l'agent"
      },
      "description": {
        "en": "The number of completed interactions for this entity, in a particular role (the 'agent'), in a particular action (indicated in the statistic), and in a particular context (i.e. interactionService).",
        "pt": "O número de interações concluídas para esta entidade, em uma função específica (o 'agente'), em uma ação específica (indicada na estatística) e em um contexto específico (ou seja, interactionService).",
        "es": "El número de interacciones completadas para esta entidad, en un rol particular (el 'agente'), en una acción particular (indicada en la estadística) y en un contexto particular (es decir, interactionService).",
        "it": "Il numero di interazioni completate per questa entità, in un ruolo particolare (l''agente'), in un'azione particolare (indicata nella statistica) e in un contesto particolare (ovvero interactionService).",
        "de": "Die Anzahl der abgeschlossenen Interaktionen für diese Entität, in einer bestimmten Rolle (der 'Agent'), in einer bestimmten Aktion (in der Statistik angegeben) und in einem bestimmten Kontext (d.h. interactionService).",
        "fr": "Le nombre d'interactions terminées pour cette entité, dans un rôle particulier (l''agent'), dans une action particulière (indiquée dans la statistique) et dans un contexte particulier (c'est-à-dire interactionService)."
      },
      "pointer": {
        "target_entity": "InteractionCounter"
      }
    },
    "children": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "children"
      },
      "title": {
        "en": "Children",
        "pt": "Filhos",
        "es": "Hijos",
        "it": "Figli",
        "de": "Kinder",
        "fr": "Enfants"
      },
      "description": {
        "en": "A child of the person.",
        "pt": "Um filho da pessoa.",
        "es": "Un hijo de la persona.",
        "it": "Un figlio della persona.",
        "de": "Ein Kind der Person.",
        "fr": "Un enfant de la personne."
      },
      "pointer": {
        "target_entity": "Person"
      }
    },
    "colleague": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": {
        "en": "colleague"
      },
      "title": {
        "en": "Colleague",
        "pt": "Colega",
        "es": "Colega",
        "it": "Collega",
        "de": "Kollege",
        "fr": "Collègue"
      },
      "description": {
        "en": "A colleague of the person.",
        "pt": "Um colega da pessoa.",
        "es": "Un colega de la persona.",
        "it": "Un collega della persona.",
        "de": "Ein Kollege der Person.",
        "fr": "Un collègue de la personne."
      },
      "pointer": {
        "target_entity": "Person"
      }
    },
    "follows": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "follows"
      },
      "title": {
        "en": "Follows",
        "pt": "Segue",
        "es": "Sigue",
        "it": "Segue",
        "de": "Folgt",
        "fr": "Suit"
      },
      "description": {
        "en": "The most generic uni-directional social relation.",
        "pt": "A relação social unidirecional mais genérica.",
        "es": "La relación social unidireccional más genérica.",
        "it": "La relazione sociale unidirezionale più generica.",
        "de": "Die allgemeinste unidirektionale soziale Beziehung.",
        "fr": "La relation sociale unidirectionnelle la plus générique."
      },
      "pointer": {
        "target_entity": "Person"
      }
    },
    "funder": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "funder"
      },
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
    "hasCertification": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "hasCertification"
      },
      "title": {
        "en": "Has Certification",
        "pt": "Tem Certificação",
        "es": "Tiene Certificación",
        "it": "Ha Certificazione",
        "de": "Hat Zertifizierung",
        "fr": "A une Certification"
      },
      "description": {
        "en": "Certification information about a product, organization, service, place, or person.",
        "pt": "Informações de certificação sobre um produto, organização, serviço, local ou pessoa.",
        "es": "Información de certificación sobre un producto, organización, servicio, lugar o persona.",
        "it": "Informazioni di certificazione su un prodotto, un'organizzazione, un servizio, un luogo o una persona.",
        "de": "Zertifizierungsinformationen zu einem Produkt, einer Organisation, einem Dienst, einem Ort oder einer Person.",
        "fr": "Informations de certification concernant un produit, une organisation, un service, un lieu ou une personne."
      },
      "pointer": {
        "target_entity": "Certification"
      }
    },
    "hasCredential": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "hasCredential"
      },
      "title": {
        "en": "Has Credential",
        "pt": "Tem Credencial",
        "es": "Tiene Credencial",
        "it": "Ha Credenziali",
        "de": "Hat Berechtigung",
        "fr": "A des identifiants"
      },
      "description": {
        "en": "A credential awarded to the Person or Organization.",
        "pt": "Uma credencial concedida à Pessoa ou Organização.",
        "es": "Una credencial otorgada a la Persona u Organización.",
        "it": "Una credenziale assegnata alla Persona o all'Organizzazione.",
        "de": "Eine Qualifikation, die der Person oder Organisation verliehen wurde.",
        "fr": "Une accréditation décernée à la personne ou à l'organisation."
      },
      "pointer": {
        "target_entity": "EducationalOccupationalCredential"
      }
    },
    "hasOccupation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "hasOccupation"
      },
      "title": {
        "en": "Has Occupation",
        "pt": "Tem Ocupação",
        "es": "Tiene Ocupación",
        "it": "Ha Occupazione",
        "de": "Hat Beruf",
        "fr": "A une occupation"
      },
      "description": {
        "en": "The Person's occupation. For past professions, use Role for expressing dates.",
        "pt": "A ocupação da pessoa. Para profissões passadas, use Role para expressar datas.",
        "es": "La ocupación de la Persona. Para profesiones pasadas, use Role para expresar fechas.",
        "it": "L'occupazione della Persona. Per professioni passate, usare Role per esprimere le date.",
        "de": "Der Beruf der Person. Für vergangene Berufe verwenden Sie Role, um Daten auszudrücken.",
        "fr": "L'occupation de la personne. Pour les professions passées, utilisez Role pour exprimer les dates."
      },
      "pointer": {
        "target_entity": "Occupation"
      }
    },
    "hasOfferCatalog": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "hasOfferCatalog"
      },
      "title": {
        "en": "Has Offer Catalog",
        "pt": "Tem Catálogo de Ofertas",
        "es": "Tiene Catálogo de Ofertas",
        "it": "Ha Catalogo Offerte",
        "de": "Hat Angebotskatalog",
        "fr": "A un Catalogue d'Offres"
      },
      "description": {
        "en": "Indicates an OfferCatalog listing for this Organization, Person, or Service.",
        "pt": "Indica uma listagem de OfferCatalog para esta Organização, Pessoa ou Serviço.",
        "es": "Indica un listado de catálogo de ofertas (OfferCatalog) para esta Organización, Persona o Servicio.",
        "it": "Indica un elenco OfferCatalog per questa Organizzazione, Persona o Servizio.",
        "de": "Zeigt eine Angebotskatalog-Liste für diese Organisation, Person oder Dienstleistung an.",
        "fr": "Indique une liste d'OfferCatalog pour cette organisation, personne ou service."
      },
      "pointer": {
        "target_entity": "OfferCatalog"
      }
    },
    "hasPOS": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "hasPOS"
      },
      "title": {
        "en": "Has P O S",
        "pt": "Tem PDV",
        "es": "Tiene PDV",
        "it": "Ha POV",
        "de": "Hat POS",
        "fr": "A un PDV"
      },
      "description": {
        "en": "Points-of-Sales operated by the organization or person.",
        "pt": "Pontos de venda operados pela organização ou pessoa.",
        "es": "Puntos de venta operados por la organización o persona.",
        "it": "Punti vendita gestiti dall'organizzazione o dalla persona.",
        "de": "Verkaufsstellen, die von der Organisation oder Person betrieben werden.",
        "fr": "Points de vente exploités par l'organisation ou la personne."
      },
      "pointer": {
        "target_entity": "Place"
      }
    },
    "interactionStatistic": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "interactionStatistic"
      },
      "title": {
        "en": "Interaction Statistic",
        "pt": "Estatística de Interação",
        "es": "Estadística de Interacción",
        "it": "Statistica di Interazione",
        "de": "Interaktionsstatistik",
        "fr": "Statistique d'interaction"
      },
      "description": {
        "en": "The number of interactions for the CreativeWork using the WebSite or SoftwareApplication. The most specific child type of InteractionCounter should be used.",
        "pt": "O número de interações para a CreativeWork usando o WebSite ou SoftwareApplication. O tipo filho mais específico de InteractionCounter deve ser usado.",
        "es": "El número de interacciones para la CreativeWork utilizando el WebSite o SoftwareApplication. Se debe utilizar el tipo hijo más específico de InteractionCounter.",
        "it": "Il numero di interazioni per la CreativeWork utilizzando il WebSite o SoftwareApplication. Dovrebbe essere utilizzato il tipo figlio più specifico di InteractionCounter.",
        "de": "Die Anzahl der Interaktionen für die CreativeWork unter Verwendung der Website oder SoftwareApplication. Der spezifischste Kindertyp von InteractionCounter sollte verwendet werden.",
        "fr": "Le nombre d'interactions pour la CreativeWork utilisant le site Web ou l'Application Logicielle. Le type enfant le plus spécifique de InteractionCounter doit être utilisé."
      },
      "pointer": {
        "target_entity": "InteractionCounter"
      }
    },
    "jobTitle": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": {
        "en": "jobTitle"
      },
      "title": {
        "en": "Job Title",
        "pt": "Cargo",
        "es": "Puesto de trabajo",
        "it": "Titolo Professionale",
        "de": "Berufsbezeichnung",
        "fr": "Intitulé du poste"
      },
      "description": {
        "en": "The job title of the person (for example, Financial Manager).",
        "pt": "O cargo da pessoa (por exemplo, Gerente Financeiro).",
        "es": "El puesto de trabajo de la persona (por ejemplo, Gerente Financiero).",
        "it": "Il titolo professionale della persona (ad esempio, Responsabile Finanziario).",
        "de": "Die Berufsbezeichnung der Person (zum Beispiel Finanzmanager).",
        "fr": "L'intitulé du poste de la personne (par exemple, Directeur Financier)."
      },
      "pointer": {
        "target_entity": "DefinedTerm"
      }
    },
    "knows": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "knows"
      },
      "title": {
        "en": "Knows",
        "pt": "Conhece",
        "es": "Conoce",
        "it": "Conosce",
        "de": "Kennt",
        "fr": "Connaît"
      },
      "description": {
        "en": "The most generic bi-directional social/work relation.",
        "pt": "A relação social/de trabalho bidirecional mais genérica.",
        "es": "La relación social/laboral bidireccional más genérica.",
        "it": "La relazione sociale/lavorativa bidirezionale più generica.",
        "de": "Die allgemeinste bidirektionale soziale/arbeitsbezogene Beziehung.",
        "fr": "La relation sociale/professionnelle bidirectionnelle la plus générique."
      },
      "pointer": {
        "target_entity": "Person"
      }
    },
    "knowsAbout": {
      "attribute_kind": [
        "text",
        "pointer",
        "url"
      ],
      "name": {
        "en": "knowsAbout"
      },
      "title": {
        "en": "Knows About",
        "pt": "Sabe Sobre",
        "es": "Sabe Sobre",
        "it": "Conosce",
        "de": "Kennt über",
        "fr": "Connaît sur"
      },
      "description": {
        "en": "Of a Person, and less typically of an Organization, to indicate a topic that is known about - suggesting possible expertise but not implying it. We do not distinguish skill levels here, or relate this to educational content, events, objectives or JobPosting descriptions.",
        "pt": "De uma Pessoa, e menos tipicamente de uma Organização, para indicar um tópico sobre o qual se tem conhecimento - sugerindo possível expertise, mas não implicando-a. Não distinguimos níveis de habilidade aqui, nem relacionamos isso a conteúdo educacional, eventos, objetivos ou descrições de JobPosting.",
        "es": "De una Persona, y menos típicamente de una Organización, para indicar un tema sobre el cual se tiene conocimiento, sugiriendo posible experiencia pero sin implicarla. No distinguimos niveles de habilidad aquí, ni relacionamos esto con contenido educativo, eventos, objetivos o descripciones de JobPosting.",
        "it": "Di una Persona, e meno tipicamente di un'Organizzazione, per indicare un argomento di cui si ha conoscenza - suggerendo possibile esperienza ma non implicandola. Non distinguiamo livelli di abilità qui, né lo colleghiamo a contenuti educativi, eventi, obiettivi o descrizioni di JobPosting.",
        "de": "Einer Person, und weniger typischerweise einer Organisation, um ein Thema anzuzeigen, über das Wissen besteht - was mögliche Expertise suggeriert, diese aber nicht impliziert. Wir unterscheiden hier keine Fähigkeitsstufen und beziehen dies nicht auf Bildungsinhalte, Veranstaltungen, Ziele oder JobPosting-Beschreibungen.",
        "fr": "D'une Personne, et moins typiquement d'une Organisation, pour indiquer un sujet connu - suggérant une expertise possible mais ne l'impliquant pas. Nous ne distinguons pas les niveaux de compétence ici, ni ne les lions à des contenus éducatifs, des événements, des objectifs ou des descriptions de JobPosting."
      },
      "pointer": {
        "target_entity": "Thing"
      }
    },
    "knowsLanguage": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": {
        "en": "knowsLanguage"
      },
      "title": {
        "en": "Knows Language",
        "pt": "Conhece Idioma",
        "es": "Conoce Idioma",
        "it": "Conosce Lingua",
        "de": "Sprachekenntnisse",
        "fr": "Connaît la langue"
      },
      "description": {
        "en": "Of a Person, and less typically of an Organization, to indicate a known language. We do not distinguish skill levels or reading/writing/speaking/signing here. Use language codes from the IETF BCP 47 standard.",
        "pt": "De uma Pessoa, e menos tipicamente de uma Organização, para indicar um idioma conhecido. Não distinguimos níveis de habilidade ou leitura/escrita/fala/sinais aqui. Use códigos de idioma do padrão IETF BCP 47.",
        "es": "De una Persona, y menos típicamente de una Organización, para indicar un idioma conocido. No distinguimos niveles de habilidad ni lectura/escritura/hablar/signos aquí. Use códigos de idioma del estándar IETF BCP 47.",
        "it": "Di una Persona, e meno tipicamente di un'Organizzazione, per indicare una lingua conosciuta. Non distinguiamo livelli di abilità o lettura/scrittura/parlato/segni qui. Utilizzare i codici di lingua dallo standard IETF BCP 47.",
        "de": "Einer Person, und weniger typischerweise einer Organisation, um eine bekannte Sprache anzuzeigen. Wir unterscheiden hier keine Fähigkeitsstufen oder Lese-/Schreib-/Sprech-/Zeichensprache. Verwenden Sie Sprachcodes aus dem IETF BCP 47-Standard.",
        "fr": "D'une Personne, et moins typiquement d'une Organisation, pour indiquer une langue connue. Nous ne distinguons pas les niveaux de compétence ni la lecture/écriture/parler/signer ici. Utilisez les codes de langue de la norme IETF BCP 47."
      },
      "pointer": {
        "target_entity": "Language"
      }
    },
    "lifeEvent": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "lifeEvent"
      },
      "title": {
        "en": "Life Event",
        "pt": "Evento da Vida",
        "es": "Evento de la vida",
        "it": "Evento della vita",
        "de": "Lebensereignis",
        "fr": "Événement de la vie"
      },
      "description": {
        "en": "A life event like baptism, communions, Bar Mitzvahs, Aqiqah, Namakarana, Miyamairi, burial, ....",
        "pt": "Um evento da vida como batismo, comunhões, Bar Mitzvahs, Aqiqah, Namakarana, Miyamairi, enterro, ....",
        "es": "Un evento de la vida como bautismo, comuniones, Bar Mitzvahs, Aqiqah, Namakarana, Miyamairi, entierro, ....",
        "it": "Un evento della vita come battesimo, comunioni, Bar Mitzvahs, Aqiqah, Namakarana, Miyamairi, sepoltura, ....",
        "de": "Ein Lebensereignis wie Taufe, Kommunionen, Bar Mitzvahs, Aqiqah, Namakarana, Miyamairi, Beerdigung, ....",
        "fr": "Un événement de la vie comme le baptême, les communions, les Bar Mitzvah, Aqiqah, Namakarana, Miyamairi, l'enterrement, ...."
      },
      "pointer": {
        "target_entity": "Event"
      }
    },
    "parent": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "parent"
      },
      "title": {
        "en": "Parent",
        "pt": "Pai/Mãe",
        "es": "Padre/Madre",
        "it": "Genitore",
        "de": "Elternteil",
        "fr": "Parent"
      },
      "description": {
        "en": "A parent of this person.",
        "pt": "Um pai/mãe desta pessoa.",
        "es": "Un padre/madre de esta persona.",
        "it": "Un genitore di questa persona.",
        "de": "Ein Elternteil dieser Person.",
        "fr": "Un parent de cette personne."
      },
      "pointer": {
        "target_entity": "Person"
      }
    },
    "performerIn": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "performerIn"
      },
      "title": {
        "en": "Performer In",
        "pt": "Participante em",
        "es": "Participante en",
        "it": "Partecipante a",
        "de": "Performer in",
        "fr": "Participante à"
      },
      "description": {
        "en": "Event that this person is a performer or participant in.",
        "pt": "Evento em que esta pessoa é um artista ou participante.",
        "es": "Evento en el que esta persona es un artista o participante.",
        "it": "Evento in cui questa persona è un artista o partecipante.",
        "de": "Veranstaltung, bei der diese Person ein Darsteller oder Teilnehmer ist.",
        "fr": "Événement auquel cette personne est un artiste ou un participant."
      },
      "pointer": {
        "target_entity": "Event"
      }
    },
    "pronouns": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": {
        "en": "pronouns"
      },
      "title": {
        "en": "Pronouns",
        "pt": "Pronomes",
        "es": "Pronombres",
        "it": "Pronomi",
        "de": "Pronomen",
        "fr": "Pronoms"
      },
      "description": {
        "en": "A short string listing or describing pronouns for a person. Typically the person concerned is the best authority as pronouns are a critical part of personal identity and expression. Publishers and consumers of this information are reminded to treat this data responsibly, take country-specific laws related to gender expression into account, and be wary of out-of-date data and drawing unwarranted inferences about the person being described. In English, formulations such as \"they/them\", \"she/her\", and \"he/him\" are commonly used online and can also be used here. We do not intend to enumerate all possible micro-syntaxes in all languages. More structured and well-defined external values for pronouns can be referenced using the StructuredValue or DefinedTerm values.",
        "pt": "Uma pequena string listando ou descrevendo pronomes para uma pessoa. Geralmente, a pessoa em questão é a melhor autoridade, pois os pronomes são uma parte crítica da identidade e expressão pessoal. Editores e consumidores desta informação são lembrados de tratar esses dados com responsabilidade, levar em consideração as leis específicas de cada país relacionadas à expressão de gênero e estar atentos a dados desatualizados e à inferência indevida sobre a pessoa descrita. Em inglês, formulações como \"they/them\", \"she/her\" e \"he/him\" são comumente usadas online e também podem ser usadas aqui. Não pretendemos enumerar todas as possíveis micro-sintaxes em todos os idiomas. Valores externos mais estruturados e bem definidos para pronomes podem ser referenciados usando os valores StructuredValue ou DefinedTerm.",
        "es": "Una cadena corta que enumera o describe los pronombres de una persona. Típicamente, la persona interesada es la mejor autoridad, ya que los pronombres son una parte crítica de la identidad y expresión personal. Se recuerda a los editores y consumidores de esta información que traten estos datos de manera responsable, que tengan en cuenta las leyes específicas de cada país relacionadas con la expresión de género y que desconfíen de los datos obsoletos y de sacar inferencias injustificadas sobre la persona descrita. En inglés, las formulaciones como \"they/them\", \"she/her\" y \"he/him\" se usan comúnmente en línea y también se pueden usar aquí. No pretendemos enumerar todas las posibles microsintaxis en todos los idiomas. Se pueden referenciar valores externos más estructurados y bien definidos para los pronombres utilizando los valores StructuredValue o DefinedTerm.",
        "it": "Una breve stringa che elenca o descrive i pronomi per una persona. Tipicamente la persona interessata è la migliore autorità, poiché i pronomi sono una parte critica dell'identità e dell'espressione personale. Si ricorda agli editori e ai consumatori di queste informazioni di trattare questi dati in modo responsabile, di tenere conto delle leggi specifiche del paese relative all'espressione di genere e di diffidare di dati non aggiornati e di trarre inferenze ingiustificate sulla persona descritta. In inglese, formulazioni come \"they/them\", \"she/her\" e \"he/him\" sono comunemente usate online e possono essere usate anche qui. Non intendiamo enumerare tutte le possibili micro-sintassi in tutte le lingue. Valori esterni più strutturati e ben definiti per i pronomi possono essere referenziati usando i valori StructuredValue o DefinedTerm.",
        "de": "Eine kurze Zeichenfolge, die Pronomen für eine Person auflistet oder beschreibt. Typischerweise ist die betroffene Person die beste Autorität, da Pronomen ein kritischer Bestandteil der persönlichen Identität und Expression sind. Herausgeber und Verbraucher dieser Informationen werden daran erinnert, diese Daten verantwortungsbewusst zu behandeln, landesspezifische Gesetze bezüglich der Geschlechtsausdrucks zu berücksichtigen und sich vor veralteten Daten und unbegründeten Rückschlüssen auf die beschriebene Person in Acht zu nehmen. Im Englischen werden Formulierungen wie „they/them“, „she/her“ und „he/him“ häufig online verwendet und können auch hier verwendet werden. Wir beabsichtigen nicht, alle möglichen Mikrosyntaxen in allen Sprachen aufzulisten. Strukturiertere und gut definierte externe Werte für Pronomen können mithilfe der Werte StructuredValue oder DefinedTerm referenziert werden.",
        "fr": "Une courte chaîne de caractères listant ou décrivant les pronoms d'une personne. Généralement, la personne concernée est la meilleure autorité, car les pronoms sont une partie essentielle de l'identité et de l'expression personnelle. Il est rappelé aux éditeurs et aux consommateurs de cette information de traiter ces données de manière responsable, de prendre en compte les lois spécifiques à chaque pays relatives à l'expression de genre et de se méfier des données obsolètes et des inférences non justifiées sur la personne décrite. En anglais, les formulations telles que \"they/them\", \"she/her\" et \"he/him\" sont couramment utilisées en ligne et peuvent également l'être ici. Nous n'avons pas l'intention d'énumérer toutes les micro-syntaxes possibles dans toutes les langues. Des valeurs externes plus structurées et bien définies pour les pronoms peuvent être référencées en utilisant les valeurs StructuredValue ou DefinedTerm."
      },
      "pointer": {
        "target_entity": [
          "StructuredValue",
          "DefinedTerm"
        ]
      }
    },
    "publishingPrinciples": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": {
        "en": "publishingPrinciples"
      },
      "title": {
        "en": "Publishing Principles",
        "pt": "Princípios de publicação",
        "es": "Principios de publicación",
        "it": "Principi di pubblicazione",
        "de": "Veröffentlichungsprinzipien",
        "fr": "Principes de publication"
      },
      "description": {
        "en": "The publishingPrinciples property indicates (typically via URL) a document describing the editorial principles of an Organization (or individual, e.g. a Person writing a blog) that relate to their activities as a publisher, e.g. ethics or diversity policies. When applied to a CreativeWork (e.g. NewsArticle) the principles are those of the party primarily responsible for the creation of the CreativeWork. While such policies are most typically expressed in natural language, sometimes related information (e.g. indicating a funder) can be expressed using schema.org terminology.",
        "pt": "A propriedade publishingPrinciples indica (tipicamente via URL) um documento descrevendo os princípios editoriais de uma Organização (ou indivíduo, por exemplo, uma Pessoa escrevendo um blog) que se relacionam com suas atividades como editor, por exemplo, políticas de ética ou diversidade. Quando aplicado a uma CreativeWork (por exemplo, NewsArticle) os princípios são os da parte principal responsável pela criação da CreativeWork. Embora tais políticas sejam mais tipicamente expressas em linguagem natural, às vezes informações relacionadas (por exemplo, indicando um financiador) podem ser expressas usando a terminologia schema.org.",
        "es": "La propiedad publishingPrinciples indica (típicamente a través de una URL) un documento que describe los principios editoriales de una Organización (o individuo, por ejemplo, una Persona que escribe un blog) que se relacionan con sus actividades como editor, por ejemplo, políticas de ética o diversidad. Cuando se aplica a un CreativeWork (por ejemplo, NewsArticle), los principios son los de la parte principal responsable de la creación del CreativeWork. Si bien estas políticas suelen expresarse en lenguaje natural, a veces la información relacionada (por ejemplo, la indicación de un financiador) puede expresarse utilizando la terminología de schema.org.",
        "it": "La proprietà publishingPrinciples indica (tipicamente tramite URL) un documento che descrive i principi editoriali di un'Organizzazione (o individuo, ad esempio, una Persona che scrive un blog) che si riferiscono alle loro attività come editore, ad esempio, politiche di etica o diversità. Quando applicato a un CreativeWork (ad esempio, NewsArticle) i principi sono quelli della parte principalmente responsabile della creazione del CreativeWork. Sebbene tali politiche siano più tipicamente espresse in linguaggio naturale, a volte le informazioni correlate (ad esempio, l'indicazione di un finanziatore) possono essere espresse utilizzando la terminologia schema.org.",
        "de": "Die Eigenschaft publishingPrinciples gibt (typischerweise über URL) ein Dokument an, das die redaktionellen Prinzipien einer Organisation (oder Einzelperson, z. B. einer Person, die einen Blog schreibt) beschreibt, die sich auf ihre Aktivitäten als Verleger beziehen, z. B. Ethik- oder Vielfaltsrichtlinien. Wenn auf ein CreativeWork (z. B. NewsArticle) angewendet, sind die Prinzipien die der hauptsächlich verantwortlichen Partei für die Erstellung des CreativeWork. Während solche Richtlinien am typischsten in natürlicher Sprache ausgedrückt werden, können manchmal verwandte Informationen (z. B. die Angabe eines Geldgebers) unter Verwendung der schema.org-Terminologie ausgedrückt werden.",
        "fr": "La propriété publishingPrinciples indique (généralement via une URL) un document décrivant les principes éditoriaux d'une Organisation (ou d'un individu, par exemple, une personne écrivant un blog) qui se rapportent à leurs activités en tant qu'éditeur, par exemple, des politiques d'éthique ou de diversité. Lorsqu'elle est appliquée à une CreativeWork (par exemple, NewsArticle), les principes sont ceux de la partie principalement responsable de la création de la CreativeWork. Bien que ces politiques soient le plus souvent exprimées en langage naturel, des informations connexes (par exemple, l'indication d'un bailleur de fonds) peuvent parfois être exprimées en utilisant la terminologie schema.org."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    },
    "relatedTo": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "relatedTo"
      },
      "title": {
        "en": "Related To",
        "pt": "Relacionado a",
        "es": "Relacionado con",
        "it": "Correlato a",
        "de": "Bezogen auf",
        "fr": "Lié à"
      },
      "description": {
        "en": "The most generic familial relation.",
        "pt": "A relação familiar mais genérica.",
        "es": "La relación familiar más genérica.",
        "it": "La relazione familiare più generica.",
        "de": "Die allgemeinste familiäre Beziehung.",
        "fr": "La relation familiale la plus générique."
      },
      "pointer": {
        "target_entity": "Person"
      }
    },
    "seeks": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "seeks"
      },
      "title": {
        "en": "Seeks",
        "pt": "Procura",
        "es": "Busca",
        "it": "Cerca",
        "de": "Suchanfragen",
        "fr": "Recherche"
      },
      "description": {
        "en": "A pointer to products or services sought by the organization or person (demand).",
        "pt": "Um ponteiro para produtos ou serviços procurados pela organização ou pessoa (demanda).",
        "es": "Un puntero a productos o servicios buscados por la organización o persona (demanda).",
        "it": "Un puntatore a prodotti o servizi ricercati dall'organizzazione o dalla persona (domanda).",
        "de": "Ein Verweis auf Produkte oder Dienstleistungen, die von der Organisation oder Person gesucht werden (Nachfrage).",
        "fr": "Un pointeur vers les produits ou services recherchés par l'organisation ou la personne (demande)."
      },
      "pointer": {
        "target_entity": "Demand"
      }
    },
    "sibling": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "sibling"
      },
      "title": {
        "en": "Sibling",
        "pt": "Irmão",
        "es": "Hermano",
        "it": "Fratello/Sorella",
        "de": "Geschwister",
        "fr": "Frère/Sœur"
      },
      "description": {
        "en": "A sibling of the person.",
        "pt": "Um irmão da pessoa.",
        "es": "Un hermano de la persona.",
        "it": "Un fratello/sorella della persona.",
        "de": "Ein Geschwister der Person.",
        "fr": "Un frère ou une sœur de la personne."
      },
      "pointer": {
        "target_entity": "Person"
      }
    },
    "skills": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": {
        "en": "skills"
      },
      "title": {
        "en": "Skills",
        "pt": "Habilidades",
        "es": "Habilidades",
        "it": "Competenze",
        "de": "Fähigkeiten",
        "fr": "Compétences"
      },
      "description": {
        "en": "A statement of knowledge, skill, ability, task or any other assertion expressing a competency that is either claimed by a person, an organization or desired or required to fulfill a role or to work in an occupation.",
        "pt": "Uma declaração de conhecimento, habilidade, capacidade, tarefa ou qualquer outra afirmação que expresse uma competência que é reivindicada por uma pessoa, uma organização ou desejada ou exigida para cumprir uma função ou para trabalhar em uma ocupação.",
        "es": "Una declaración de conocimiento, habilidad, capacidad, tarea o cualquier otra afirmación que exprese una competencia que es reivindicada por una persona, una organización o deseada o requerida para cumplir un rol o para trabajar en una ocupación.",
        "it": "Una dichiarazione di conoscenza, abilità, capacità, compito o qualsiasi altra affermazione che esprima una competenza che è rivendicata da una persona, un'organizzazione o desiderata o richiesta per svolgere un ruolo o per lavorare in un'occupazione.",
        "de": "Eine Aussage über Wissen, Fertigkeiten, Fähigkeiten, Aufgaben oder jede andere Behauptung, die eine Kompetenz ausdrückt, die von einer Person, einer Organisation beansprucht wird oder gewünscht oder erforderlich ist, um eine Rolle zu erfüllen oder in einem Beruf zu arbeiten.",
        "fr": "Une déclaration de connaissances, de compétences, de capacités, de tâches ou toute autre affirmation exprimant une compétence revendiquée par une personne, une organisation ou souhaitée ou requise pour occuper un rôle ou pour exercer une profession."
      },
      "pointer": {
        "target_entity": "DefinedTerm"
      }
    },
    "sponsor": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "sponsor"
      },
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
    "worksFor": {
      "attribute_kind": [
        "pointer"
      ],
      "name": {
        "en": "worksFor"
      },
      "title": {
        "en": "Works For",
        "pt": "Trabalha Para",
        "es": "Trabaja para",
        "it": "Lavora per",
        "de": "Arbeitet für",
        "fr": "Travaille pour"
      },
      "description": {
        "en": "Organizations that the person works for.",
        "pt": "Organizações para as quais a pessoa trabalha.",
        "es": "Organizaciones para las que trabaja la persona.",
        "it": "Organizzazioni per cui la persona lavora.",
        "de": "Organisationen, für die die Person arbeitet.",
        "fr": "Organisations pour lesquelles la personne travaille."
      },
      "pointer": {
        "target_entity": "Organization"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};
