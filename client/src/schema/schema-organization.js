/**
 * Schema.org Organization hierarchy — all organization types and subtypes.
 * Entities: 167 (Organization, Corporation, EducationalOrganization, LocalBusiness, etc.)
 * Hierarchy parent: Thing
 * Format: Each entity is an exported JSON constant with { pot, guid, name, title, columns, rel_options, items }.
 * Columns use attribute_kind arrays, i18n titles/descriptions (en, pt, es, it, de, fr), and typed sub-configs (association, pointer).
 * Lines: ~15,048
 */
export const SCHEMA_ORGANIZATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Organization",
  "title": {
    "en": "Organization",
    "pt": "Organização",
    "es": "Organización",
    "it": "Organizzazione",
    "de": "Organisation",
    "fr": "Organisation"
  },
  "description": {
    "pt": "Uma organização, como uma empresa, escola, ONG, clube, instituição ou entidade coletiva."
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
            "counterpart_entity": "Airline",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Consortium",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Cooperative",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Corporation",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "EducationalOrganization",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "FundingScheme",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "GovernmentOrganization",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LibrarySystem",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LocalBusiness",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalOrganization",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "NGO",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "NewsMediaOrganization",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "OnlineBusiness",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PerformingGroup",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PoliticalParty",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Project",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ResearchOrganization",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SearchRescueOrganization",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SportsOrganization",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "WorkersUnion",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "brand": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "brand",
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
    "legalName": {
      "attribute_kind": [
        "text"
      ],
      "name": "legalName",
      "title": {
        "en": "Legal Name",
        "pt": "Nome Legal",
        "es": "Nombre Legal",
        "it": "Nome Legale",
        "de": "Rechtlicher Name",
        "fr": "Nom Légal"
      },
      "description": {
        "en": "The official name of the organization, e.g. the registered company name.",
        "pt": "O nome oficial da organização, por exemplo, o nome registrado da empresa.",
        "es": "El nombre oficial de la organización, p. ej. el nombre registrado de la empresa.",
        "it": "Il nome ufficiale dell'organizzazione, ad esempio il nome registrato dell'azienda.",
        "de": "Der offizielle Name der Organisation, z.B. der eingetragene Firmenname.",
        "fr": "Le nom officiel de l'organisation, par exemple le nom de la société enregistrée."
      }
    },
    "logo": {
      "attribute_kind": [
        "url",
        "pointer"
      ],
      "name": "logo",
      "title": {
        "en": "Logo",
        "pt": "Logo",
        "es": "Logo",
        "it": "Logo",
        "de": "Logo",
        "fr": "Logo"
      },
      "description": {
        "en": "An associated logo.",
        "pt": "Um logo associado.",
        "es": "Un logo asociado.",
        "it": "Un logo associato.",
        "de": "Ein zugehöriges Logo.",
        "fr": "Un logo associé."
      },
      "pointer": {
        "target_entity": "ImageObject"
      }
    },
    "slogan": {
      "attribute_kind": [
        "text"
      ],
      "name": "slogan",
      "title": {
        "en": "Slogan",
        "pt": "Slogan",
        "es": "Eslogan",
        "it": "Slogan",
        "de": "Slogan",
        "fr": "Slogan"
      },
      "description": {
        "en": "A slogan or motto associated with the item.",
        "pt": "Um slogan ou lema associado ao item.",
        "es": "Un lema o divisa asociado al artículo.",
        "it": "Uno slogan o motto associato all'elemento.",
        "de": "Ein Slogan oder Motto, das mit dem Artikel verbunden ist.",
        "fr": "Un slogan ou une devise associée à l'élément."
      }
    },
    "duns": {
      "attribute_kind": [
        "text"
      ],
      "name": "duns",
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
      "name": "globalLocationNumber",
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
      "name": "isicV4",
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
    "iso6523Code": {
      "attribute_kind": [
        "text"
      ],
      "name": "iso6523Code",
      "title": {
        "en": "Iso6523 Code",
        "pt": "Código ISO6523",
        "es": "Código ISO6523",
        "it": "Codice ISO6523",
        "de": "ISO6523-Code",
        "fr": "Code ISO6523"
      },
      "description": {
        "en": "An organization identifier as defined in ISO 6523(-1). The identifier should be in the `XXXX:YYYYYY:ZZZ` or `XXXX:YYYYYY`format. Where `XXXX` is a 4 digit _ICD_ (International Code Designator), `YYYYYY` is an _OID_ (Organization Identifier) with all formatting characters (dots, dashes, spaces) removed with a maximal length of 35 characters, and `ZZZ` is an optional OPI (Organization Part Identifier) with a maximum length of 35 characters. The various components (ICD, OID, OPI) are joined with a colon character (ASCII `0x3a`). Note that many existing organization identifiers defined as attributes like leiCode (`0199`), duns (`0060`) or GLN (`0088`) can be expressed using ISO-6523. If possible, ISO-6523 codes should be preferred to populating vatID or taxID, as ISO identifiers are less ambiguous.",
        "pt": "Um identificador de organização conforme definido na ISO 6523(-1). O identificador deve estar no formato `XXXX:YYYYYY:ZZZ` ou `XXXX:YYYYYY`. Onde `XXXX` é um ICD (International Code Designator) de 4 dígitos, `YYYYYY` é um OID (Organization Identifier) com todos os caracteres de formatação (pontos, traços, espaços) removidos com um comprimento máximo de 35 caracteres, e `ZZZ` é um OPI (Organization Part Identifier) opcional com um comprimento máximo de 35 caracteres. Os vários componentes (ICD, OID, OPI) são unidos por um caractere de dois pontos (ASCII `0x3a`). Observe que muitos identificadores de organização existentes definidos como atributos como leiCode (`0199`), duns (`0060`) ou GLN (`0088`) podem ser expressos usando ISO-6523. Se possível, os códigos ISO-6523 devem ser preferidos para preencher vatID ou taxID, pois os identificadores ISO são menos ambíguos.",
        "es": "Un identificador de organización según se define en ISO 6523(-1). El identificador debe estar en el formato `XXXX:YYYYYY:ZZZ` o `XXXX:YYYYYY`. Donde `XXXX` es un ICD (International Code Designator) de 4 dígitos, `YYYYYY` es un OID (Organization Identifier) con todos los caracteres de formato (puntos, guiones, espacios) eliminados con una longitud máxima de 35 caracteres, y `ZZZ` es un OPI (Organization Part Identifier) opcional con una longitud máxima de 35 caracteres. Los diversos componentes (ICD, OID, OPI) se unen con un carácter de dos puntos (ASCII `0x3a`). Tenga en cuenta que muchos identificadores de organización existentes definidos como atributos como leiCode (`0199`), duns (`0060`) o GLN (`0088`) pueden expresarse utilizando ISO-6523. Si es posible, los códigos ISO-6523 deben preferirse para rellenar vatID o taxID, ya que los identificadores ISO son menos ambiguos.",
        "it": "Un identificatore di organizzazione come definito in ISO 6523(-1). L'identificatore dovrebbe essere nel formato `XXXX:YYYYYY:ZZZ` o `XXXX:YYYYYY`. Dove `XXXX` è un ICD (International Code Designator) di 4 cifre, `YYYYYY` è un OID (Organization Identifier) con tutti i caratteri di formattazione (punti, trattini, spazi) rimossi con una lunghezza massima di 35 caratteri, e `ZZZ` è un OPI (Organization Part Identifier) opzionale con una lunghezza massima di 35 caratteri. I vari componenti (ICD, OID, OPI) sono uniti da un carattere a due punti (ASCII `0x3a`). Si noti che molti identificatori di organizzazione esistenti definiti come attributi come leiCode (`0199`), duns (`0060`) o GLN (`0088`) possono essere espressi usando ISO-6523. Se possibile, i codici ISO-6523 dovrebbero essere preferiti per popolare vatID o taxID, poiché gli identificatori ISO sono meno ambigui.",
        "de": "Ein Organisations-Identifikator gemäß ISO 6523(-1). Der Identifikator sollte im Format `XXXX:YYYYYY:ZZZ` oder `XXXX:YYYYYY` vorliegen. Dabei ist `XXXX` ein 4-stelliger ICD (International Code Designator), `YYYYYY` ist eine OID (Organization Identifier), bei der alle Formatierungszeichen (Punkte, Bindestriche, Leerzeichen) entfernt wurden und die eine maximale Länge von 35 Zeichen hat, und `ZZZ` ist eine optionale OPI (Organization Part Identifier) mit einer maximalen Länge von 35 Zeichen. Die verschiedenen Komponenten (ICD, OID, OPI) werden durch einen Doppelpunkt (ASCII `0x3a`) verbunden. Beachten Sie, dass viele bestehende Organisations-Identifikatoren, die als Attribute wie leiCode (`0199`), duns (`0060`) oder GLN (`0088`) definiert sind, mithilfe von ISO-6523 ausgedrückt werden können. Wenn möglich, sollten ISO-6523-Codes dem Ausfüllen von vatID oder taxID vorgezogen werden, da ISO-Identifikatoren weniger zweideutig sind.",
        "fr": "Un identifiant d'organisation tel que défini dans la norme ISO 6523(-1). L'identifiant doit être au format `XXXX:YYYYYY:ZZZ` ou `XXXX:YYYYYY`. Où `XXXX` est un ICD (International Code Designator) à 4 chiffres, `YYYYYY` est un OID (Organization Identifier) avec tous les caractères de formatage (points, tirets, espaces) supprimés avec une longueur maximale de 35 caractères, et `ZZZ` est un OPI (Organization Part Identifier) facultatif avec une longueur maximale de 35 caractères. Les différents composants (ICD, OID, OPI) sont joints par un caractère de deux-points (ASCII `0x3a`). Notez que de nombreux identifiants d'organisation existants définis comme des attributs tels que leiCode (`0199`), duns (`0060`) ou GLN (`0088`) peuvent être exprimés en utilisant ISO-6523. Si possible, les codes ISO-6523 devraient être préférés pour renseigner vatID ou taxID, car les identifiants ISO sont moins ambigus."
      }
    },
    "leiCode": {
      "attribute_kind": [
        "text"
      ],
      "name": "leiCode",
      "title": {
        "en": "Lei Code",
        "pt": "Código LEI",
        "es": "Código LEI",
        "it": "Codice LEI",
        "de": "LEI-Code",
        "fr": "Code LEI"
      },
      "description": {
        "en": "An organization identifier that uniquely identifies a legal entity as defined in ISO 17442.",
        "pt": "Um identificador de organização que identifica unicamente uma entidade legal conforme definido na ISO 17442.",
        "es": "Un identificador de organización que identifica de forma única a una entidad legal según se define en ISO 17442.",
        "it": "Un identificatore di organizzazione che identifica in modo univoco un'entità legale come definito nella ISO 17442.",
        "de": "Ein Organisationsidentifikator, der eine juristische Person gemäß ISO 17442 eindeutig identifiziert.",
        "fr": "Un identifiant d'organisation qui identifie de manière unique une entité juridique telle que définie dans la norme ISO 17442."
      }
    },
    "naics": {
      "attribute_kind": [
        "text"
      ],
      "name": "naics",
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
      "name": "taxID",
      "title": {
        "en": "Tax I D",
        "pt": "ID de Imposto",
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
      "name": "vatID",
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
    "nonprofitStatus": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "nonprofitStatus",
      "title": {
        "en": "Nonprofit Status",
        "pt": "Status de Organização sem Fins Lucrativos",
        "es": "Estatus de organización sin fines de lucro",
        "it": "Stato di non profit",
        "de": "Gemeinnützigkeitsstatus",
        "fr": "Statut à but non lucratif"
      },
      "description": {
        "en": "nonprofitStatus indicates the legal status of a non-profit organization in its primary place of business.",
        "pt": "NonprofitStatus indica o status legal de uma organização sem fins lucrativos em seu principal local de negócios.",
        "es": "NonprofitStatus indica el estatus legal de una organización sin fines de lucro en su principal lugar de negocios.",
        "it": "NonprofitStatus indica lo stato legale di un'organizzazione senza scopo di lucro nel suo principale luogo di attività.",
        "de": "NonprofitStatus gibt den rechtlichen Status einer gemeinnützigen Organisation an ihrem Hauptgeschäftssitz an.",
        "fr": "NonprofitStatus indique le statut juridique d'une organisation à but non lucratif dans son principal lieu d'activité."
      },
      "pointer": {
        "target_entity": "NonprofitType"
      }
    },
    "hasGS1DigitalLink": {
      "attribute_kind": [
        "url"
      ],
      "name": "hasGS1DigitalLink",
      "title": {
        "en": "Has G S1 Digital Link",
        "pt": "Tem GS1 Digital Link",
        "es": "Tiene GS1 Digital Link",
        "it": "Ha link digitale GS1",
        "de": "Hat GS1 Digital Link",
        "fr": "A un lien numérique GS1"
      },
      "description": {
        "en": "The GS1 digital link associated with the object. This URL should conform to the particular requirements of digital links. The link should only contain the Application Identifiers (AIs) that are relevant for the entity being annotated, for instance a Product or an Organization, and for the correct granularity. In particular, for products:A Digital Link that contains a serial number (AI 21) should only be present on instances of IndividualProductA Digital Link that contains a lot number (AI 10) should be annotated as SomeProduct if only products from that lot are sold, or IndividualProduct if there is only a specific product.A Digital Link that contains a global model number (AI 8013) should be attached to a Product or a ProductModel. Other item types should be adapted similarly.",
        "pt": "O GS1 digital link associado ao objeto. Este URL deve estar em conformidade com os requisitos particulares dos links digitais. O link deve conter apenas os Application Identifiers (AIs) que são relevantes para a entidade que está sendo anotada, por exemplo, um Product ou uma Organization, e para a granularidade correta. Em particular, para produtos: Um Digital Link que contém um número de série (AI 21) deve estar presente apenas em instâncias de IndividualProduct. Um Digital Link que contém um número de lote (AI 10) deve ser anotado como SomeProduct se apenas produtos desse lote forem vendidos, ou IndividualProduct se houver apenas um produto específico. Um Digital Link que contém um global model number (AI 8013) deve ser anexado a um Product ou a um ProductModel. Outros tipos de item devem ser adaptados de forma semelhante.",
        "es": "El enlace digital GS1 asociado al objeto. Esta URL debe ajustarse a los requisitos particulares de los enlaces digitales. El enlace solo debe contener los Application Identifiers (AIs) que sean relevantes para la entidad que se está anotando, por ejemplo, un Product o una Organization, y para la granularidad correcta. En particular, para los productos: un Digital Link que contiene un número de serie (AI 21) solo debe estar presente en instancias de IndividualProduct. un Digital Link que contiene un número de lote (AI 10) debe ser anotado como SomeProduct si solo se venden productos de ese lote, o IndividualProduct si solo hay un producto específico. un Digital Link que contiene un global model number (AI 8013) debe ser adjuntado a un Product o a un ProductModel. Otros tipos de artículos deben adaptarse de manera similar.",
        "it": "Il GS1 digital link associato all'oggetto. Questo URL dovrebbe conformarsi ai requisiti particolari dei link digitali. Il link dovrebbe contenere solo gli Application Identifiers (AI) che sono rilevanti per l'entità che viene annotata, ad esempio un Product o un'Organization, e per la granularità corretta. In particolare, per i prodotti: un Digital Link che contiene un numero di serie (AI 21) dovrebbe essere presente solo su istanze di IndividualProduct. un Digital Link che contiene un numero di lotto (AI 10) dovrebbe essere annotato come SomeProduct se vengono venduti solo prodotti di quel lotto, o IndividualProduct se c'è solo un prodotto specifico. un Digital Link che contiene un global model number (AI 8013) dovrebbe essere allegato a un Product o a un ProductModel. Altri tipi di articoli dovrebbero essere adattati in modo simile.",
        "de": "Der GS1 Digital Link, der mit dem Objekt verknüpft ist. Diese URL sollte den besonderen Anforderungen von digitalen Links entsprechen. Der Link sollte nur die Application Identifiers (AIs) enthalten, die für die zu annotierende Entität relevant sind, z. B. ein Product oder eine Organization, und für die korrekte Granularität. Insbesondere für Produkte: Ein Digital Link, der eine Seriennummer (AI 21) enthält, sollte nur bei Instanzen von IndividualProduct vorhanden sein. Ein Digital Link, der eine Chargennummer (AI 10) enthält, sollte als SomeProduct annotiert werden, wenn nur Produkte dieser Charge verkauft werden, oder als IndividualProduct, wenn es nur ein bestimmtes Produkt gibt. Ein Digital Link, der eine globale Modellnummer (AI 8013) enthält, sollte an ein Product oder ein ProductModel angehängt werden. Andere Artikeltypen sollten entsprechend angepasst werden.",
        "fr": "Le GS1 digital link associé à l'objet. Cette URL doit être conforme aux exigences particulières des liens numériques. Le lien ne doit contenir que les Application Identifiers (AI) pertinents pour l'entité annotée, par exemple un Product ou une Organization, et pour la bonne granularité. En particulier, pour les produits : un Digital Link qui contient un numéro de série (AI 21) ne doit être présent que sur les instances d'IndividualProduct. un Digital Link qui contient un numéro de lot (AI 10) doit être annoté comme SomeProduct si seuls les produits de ce lot sont vendus, ou IndividualProduct s'il n'y a qu'un produit spécifique. un Digital Link qui contient un global model number (AI 8013) doit être attaché à un Product ou un ProductModel. D'autres types d'articles doivent être adaptés de manière similaire."
      }
    },
    "founder": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "founder",
      "title": {
        "en": "Founder",
        "pt": "Fundador",
        "es": "Fundador",
        "it": "Fondatore",
        "de": "Gründer",
        "fr": "Fondateur"
      },
      "description": {
        "en": "A person or organization who founded this organization.",
        "pt": "Uma pessoa ou organização que fundou esta organização.",
        "es": "Una persona u organización que fundó esta organización.",
        "it": "Una persona o organizzazione che ha fondato questa organizzazione.",
        "de": "Eine Person oder Organisation, die diese Organisation gegründet hat.",
        "fr": "Une personne ou une organisation qui a fondé cette organisation."
      },
      "pointer": {
        "target_entity": [
          "Organization",
          "Person"
        ]
      }
    },
    "foundingDate": {
      "attribute_kind": [
        "date"
      ],
      "name": "foundingDate",
      "title": {
        "en": "Founding Date",
        "pt": "Data de Fundação",
        "es": "Fecha de Fundación",
        "it": "Data di Fondazione",
        "de": "Gründungsdatum",
        "fr": "Date de fondation"
      },
      "description": {
        "en": "The date that this organization was founded.",
        "pt": "A data em que esta organização foi fundada.",
        "es": "La fecha en que se fundó esta organización.",
        "it": "La data in cui questa organizzazione è stata fondata.",
        "de": "Das Gründungsdatum dieser Organisation.",
        "fr": "La date de fondation de cette organisation."
      }
    },
    "foundingLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "foundingLocation",
      "title": {
        "en": "Founding Location",
        "pt": "Local de Fundação",
        "es": "Lugar de Fundación",
        "it": "Luogo di Fondazione",
        "de": "Gründungsort",
        "fr": "Lieu de Fondation"
      },
      "description": {
        "en": "The place where the Organization was founded.",
        "pt": "O local onde a Organização foi fundada.",
        "es": "El lugar donde fue fundada la Organización.",
        "it": "Il luogo in cui è stata fondata l'Organizzazione.",
        "de": "Der Ort, an dem die Organisation gegründet wurde.",
        "fr": "Le lieu où l'organisation a été fondée."
      },
      "pointer": {
        "target_entity": "Place"
      }
    },
    "dissolutionDate": {
      "attribute_kind": [
        "date"
      ],
      "name": "dissolutionDate",
      "title": {
        "en": "Dissolution Date",
        "pt": "Data de Dissolução",
        "es": "Fecha de disolución",
        "it": "Data di scioglimento",
        "de": "Auflösungsdatum",
        "fr": "Date de dissolution"
      },
      "description": {
        "en": "The date that this organization was dissolved.",
        "pt": "A data em que esta organização foi dissolvida.",
        "es": "La fecha en que se disolvió esta organización.",
        "it": "La data in cui questa organizzazione è stata sciolta.",
        "de": "Das Datum, an dem diese Organisation aufgelöst wurde.",
        "fr": "La date à laquelle cette organisation a été dissoute."
      }
    },
    "address": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "address",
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
    "areaServed": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "areaServed",
      "title": {
        "en": "Area Served",
        "pt": "Área Atendida",
        "es": "Área Atendida",
        "it": "Area Servita",
        "de": "Bedientes Gebiet",
        "fr": "Zone desservie"
      },
      "description": {
        "en": "The geographic area where a service or offered item is provided.",
        "pt": "A área geográfica onde um serviço ou item oferecido é fornecido.",
        "es": "El área geográfica donde se presta un servicio o se ofrece un artículo.",
        "it": "L'area geografica in cui viene fornito un servizio o un articolo offerto.",
        "de": "Das geografische Gebiet, in dem eine Dienstleistung oder ein angebotener Artikel bereitgestellt wird.",
        "fr": "La zone géographique où un service ou un article proposé est fourni."
      },
      "pointer": {
        "target_entity": [
          "Place",
          "AdministrativeArea",
          "GeoShape"
        ]
      }
    },
    "contactPoint": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "contactPoint",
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
      "name": "email",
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
      "name": "faxNumber",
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
    "legalAddress": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "legalAddress",
      "title": {
        "en": "Legal Address",
        "pt": "Endereço Legal",
        "es": "Dirección legal",
        "it": "Indirizzo legale",
        "de": "Rechtsanschrift",
        "fr": "Adresse légale"
      },
      "description": {
        "en": "The legal address of an organization which acts as the officially registered address used for legal and tax purposes. The legal address can be different from the place of operations of a business and other addresses can be part of an organization.",
        "pt": "O endereço legal de uma organização que atua como o endereço oficialmente registrado usado para fins legais e fiscais. O endereço legal pode ser diferente do local de operações de um negócio e outros endereços podem fazer parte de uma organização.",
        "es": "La dirección legal de una organización que actúa como la dirección oficialmente registrada utilizada para fines legales y fiscales. La dirección legal puede ser diferente del lugar de operaciones de un negocio y otras direcciones pueden ser parte de una organización.",
        "it": "L'indirizzo legale di un'organizzazione che agisce come l'indirizzo ufficialmente registrato utilizzato per scopi legali e fiscali. L'indirizzo legale può essere diverso dal luogo di operazioni di un'attività e altri indirizzi possono far parte di un'organizzazione.",
        "de": "Die rechtliche Adresse einer Organisation, die als der offiziell registrierte Adresse für rechtliche und steuerliche Zwecke verwendet wird. Die rechtliche Adresse kann sich vom Betriebsstandort eines Unternehmens unterscheiden, und andere Adressen können Teil einer Organisation sein.",
        "fr": "L'adresse légale d'une organisation qui sert d'adresse officiellement enregistrée utilisée à des fins légales et fiscales. L'adresse légale peut être différente du lieu d'opérations d'une entreprise et d'autres adresses peuvent faire partie d'une organisation."
      },
      "pointer": {
        "target_entity": "PostalAddress"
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
    "telephone": {
      "attribute_kind": [
        "text"
      ],
      "name": "telephone",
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
    "award": {
      "attribute_kind": [
        "text"
      ],
      "name": "award",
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
    "companyRegistration": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "companyRegistration",
      "title": {
        "en": "Company Registration",
        "pt": "Registro de Empresa",
        "es": "Registro de Empresa",
        "it": "Registrazione Azienda",
        "de": "Handelsregister",
        "fr": "Immatriculation de la Société"
      },
      "description": {
        "en": "The official registration number of a business including the organization that issued it such as Company House or Chamber of Commerce.",
        "pt": "O número de registro oficial de uma empresa, incluindo a organização que o emitiu, como Company House ou Câmara de Comércio.",
        "es": "El número de registro oficial de una empresa, incluida la organización que lo emitió, como Company House o Cámara de Comercio.",
        "it": "Il numero di registrazione ufficiale di un'azienda, inclusa l'organizzazione che lo ha emesso, come Company House o Camera di Commercio.",
        "de": "Die offizielle Registrierungsnummer eines Unternehmens einschließlich der ausstellenden Organisation wie Company House oder Handelskammer.",
        "fr": "Le numéro d'enregistrement officiel d'une entreprise, y compris l'organisation qui l'a émis comme Company House ou Chambre de Commerce."
      },
      "pointer": {
        "target_entity": "Certification"
      }
    },
    "numberOfEmployees": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "numberOfEmployees",
      "title": {
        "en": "Number Of Employees",
        "pt": "Número de Funcionários",
        "es": "Número de Empleados",
        "it": "Numero di Dipendenti",
        "de": "Anzahl der Mitarbeiter",
        "fr": "Nombre d'employés"
      },
      "description": {
        "en": "The number of employees in an organization, e.g. business.",
        "pt": "O número de funcionários em uma organização, ex: negócio.",
        "es": "El número de empleados en una organización, p. ej., negocio.",
        "it": "Il numero di dipendenti in un'organizzazione, es: azienda.",
        "de": "Die Anzahl der Mitarbeiter in einer Organisation, z. B. einem Unternehmen.",
        "fr": "Le nombre d'employés dans une organisation, par exemple une entreprise."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "parentOrganization": {
      "attribute_kind": [
        "association"
      ],
      "name": "parentOrganization",
      "title": {
        "en": "Parent Organization",
        "pt": "Organização Matriz",
        "es": "Organización Matriz",
        "it": "Organizzazione Madre",
        "de": "Mutterorganisation",
        "fr": "Organisation Mère"
      },
      "description": {
        "en": "The larger organization that this organization is a subOrganization of, if any.",
        "pt": "A organização maior da qual esta organização é uma subOrganização, se houver.",
        "es": "La organización más grande de la que esta organización es una subOrganización, si la hay.",
        "it": "L'organizzazione più grande di cui questa organizzazione è una sub-organizzazione, se presente.",
        "de": "Die übergeordnete Organisation, der diese Organisation als Unterorganisation angehört, falls vorhanden.",
        "fr": "L'organisation plus grande dont cette organisation est une sous-organisation, si elle existe."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "Organization",
            "counterpart_association_att": "subOrganization"
          }
        ]
      }
    },
    "alumni": {
      "attribute_kind": [
        "association"
      ],
      "name": "alumni",
      "title": {
        "en": "Alumni",
        "pt": "Ex-alunos",
        "es": "Ex alumnos",
        "it": "Alunni",
        "de": "Alumni",
        "fr": "Anciens élèves"
      },
      "description": {
        "en": "Alumni of an organization.",
        "pt": "Ex-alunos de uma organização.",
        "es": "Ex alumnos de una organización.",
        "it": "Alunni di un'organizzazione.",
        "de": "Alumni einer Organisation.",
        "fr": "Anciens élèves d'une organisation."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Person",
            "counterpart_association_att": "alumniOf"
          }
        ]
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
    "makesOffer": {
      "attribute_kind": [
        "association"
      ],
      "name": "makesOffer",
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
    "member": {
      "attribute_kind": [
        "association"
      ],
      "name": "member",
      "title": {
        "en": "Member",
        "pt": "Membro",
        "es": "Miembro",
        "it": "Membro",
        "de": "Mitglied",
        "fr": "Membre"
      },
      "description": {
        "en": "A member of an Organization or a ProgramMembership. Organizations can be members of organizations; ProgramMembership is typically for individuals.",
        "pt": "Um membro de uma Organização ou de uma ProgramMembership. As Organizações podem ser membros de organizações; ProgramMembership é tipicamente para indivíduos.",
        "es": "Un miembro de una Organización o de una ProgramMembership. Las organizaciones pueden ser miembros de organizaciones; ProgramMembership es típicamente para individuos.",
        "it": "Un membro di un'Organizzazione o di una ProgramMembership. Le organizzazioni possono essere membri di organizzazioni; ProgramMembership è tipicamente per gli individui.",
        "de": "Ein Mitglied einer Organisation oder einer ProgramMembership. Organisationen können Mitglieder von Organisationen sein; ProgramMembership ist typischerweise für Einzelpersonen.",
        "fr": "Un membre d'une Organisation ou d'une adhésion à un programme. Les organisations peuvent être membres d'organisations; une adhésion à un programme est généralement pour les individus."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Organization",
            "counterpart_association_att": "memberOf"
          },
          {
            "counterpart_entity": "Person",
            "counterpart_association_att": "memberOf"
          }
        ]
      }
    },
    "memberOf": {
      "attribute_kind": [
        "association",
        "pointer"
      ],
      "name": "memberOf",
      "title": {
        "en": "Member Of",
        "pt": "Membro de",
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
      "name": "owns",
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
    "subOrganization": {
      "attribute_kind": [
        "association"
      ],
      "name": "subOrganization",
      "title": {
        "en": "Sub Organization",
        "pt": "Suborganização",
        "es": "Sub organización",
        "it": "Sotto-organizzazione",
        "de": "Unterorganisation",
        "fr": "Sous-organisation"
      },
      "description": {
        "en": "A relationship between two organizations where the first includes the second, e.g., as a subsidiary. See also: the more specific 'department' property.",
        "pt": "Uma relação entre duas organizações onde a primeira inclui a segunda, por exemplo, como uma subsidiária. Veja também: a propriedade 'departamento' mais específica.",
        "es": "Una relación entre dos organizaciones donde la primera incluye la segunda, por ejemplo, como una filial. Véase también: la propiedad más específica 'departamento'.",
        "it": "Una relazione tra due organizzazioni in cui la prima include la seconda, ad esempio, come una filiale. Vedi anche: la proprietà più specifica 'dipartimento'.",
        "de": "Eine Beziehung zwischen zwei Organisationen, bei der die erste die zweite einschließt, z. B. als Tochtergesellschaft. Siehe auch: die spezifischere Eigenschaft 'department'.",
        "fr": "Une relation entre deux organisations où la première inclut la seconde, par exemple, en tant que filiale. Voir aussi : la propriété plus spécifique 'département'."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Organization",
            "counterpart_association_att": "parentOrganization"
          }
        ]
      }
    },
    "acceptedPaymentMethod": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "acceptedPaymentMethod",
      "title": {
        "en": "Accepted Payment Method",
        "pt": "Método de Pagamento Aceito",
        "es": "Método de Pago Aceptado",
        "it": "Metodo di Pagamento Accettato",
        "de": "Akzeptierte Zahlungsmethode",
        "fr": "Mode de Paiement Accepté"
      },
      "description": {
        "en": "The payment method(s) that are accepted in general by an organization, or for some specific demand or offer.",
        "pt": "Os métodos de pagamento que são aceitos em geral por uma organização, ou para alguma demanda ou oferta específica.",
        "es": "Los métodos de pago que son aceptados en general por una organización, o para alguna demanda u oferta específica.",
        "it": "I metodi di pagamento che sono generalmente accettati da un'organizzazione, o per una specifica richiesta o offerta.",
        "de": "Die Zahlungsmethode(n), die im Allgemeinen von einer Organisation oder für eine bestimmte Nachfrage oder ein Angebot akzeptiert wird/werden.",
        "fr": "Le(s) mode(s) de paiement acceptés en général par une organisation, ou pour une demande ou une offre spécifique."
      },
      "pointer": {
        "target_entity": [
          "LoanOrCredit",
          "PaymentMethod"
        ]
      }
    },
    "actionableFeedbackPolicy": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "actionableFeedbackPolicy",
      "title": {
        "en": "Actionable Feedback Policy",
        "pt": "Política de Feedback Acionável",
        "es": "Política de Retroalimentación Acciónable",
        "it": "Politica di Feedback Azionabile",
        "de": "Umsetzbare Feedback-Richtlinie",
        "fr": "Politique de Retour d'Information Actionnable"
      },
      "description": {
        "en": "For a NewsMediaOrganization or other news-related Organization, a statement about public engagement activities (for news media, the newsroom’s), including involving the public - digitally or otherwise -- in coverage decisions, reporting and activities after publication.",
        "pt": "Para uma NewsMediaOrganization ou outra Organização relacionada a notícias, uma declaração sobre atividades de engajamento público (para mídias de notícias, as da sala de redação), incluindo o envolvimento do público - digitalmente ou de outra forma - em decisões de cobertura, reportagens e atividades após a publicação.",
        "es": "Para una NewsMediaOrganization u otra Organización relacionada con noticias, una declaración sobre las actividades de participación pública (para los medios de comunicación, las de la sala de prensa), incluyendo la implicación del público, digitalmente o de otro modo, en las decisiones de cobertura, los reportajes y las actividades después de la publicación.",
        "it": "Per una NewsMediaOrganization o altra organizzazione legata alle notizie, una dichiarazione sulle attività di coinvolgimento pubblico (per i mezzi di informazione, quelle della redazione), incluso il coinvolgimento del pubblico - digitalmente o in altro modo - nelle decisioni di copertura, nei reportage e nelle attività dopo la pubblicazione.",
        "de": "Für eine NewsMediaOrganization oder andere Nachrichtenorganisation, eine Erklärung zu den Aktivitäten des öffentlichen Engagements (für Nachrichtenmedien, die der Redaktion), einschließlich der Einbeziehung der Öffentlichkeit – digital oder anderweitig – in Berichterstattungsentscheidungen, Berichte und Aktivitäten nach der Veröffentlichung.",
        "fr": "Pour une NewsMediaOrganization ou une autre organisation liée à l'actualité, une déclaration sur les activités d'engagement public (pour les médias d'information, celles de la salle de rédaction), y compris l'implication du public - numériquement ou autrement - dans les décisions de couverture, les reportages et les activités après publication."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    },
    "agentInteractionStatistic": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "agentInteractionStatistic",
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
    "correctionsPolicy": {
      "attribute_kind": [
        "url",
        "pointer"
      ],
      "name": "correctionsPolicy",
      "title": {
        "en": "Corrections Policy",
        "pt": "Política de Correções",
        "es": "Política de Correcciones",
        "it": "Politica di Correzioni",
        "de": "Korrekturrichtlinie",
        "fr": "Politique de Corrections"
      },
      "description": {
        "en": "For an Organization (e.g. NewsMediaOrganization), a statement describing (in news media, the newsroom’s) disclosure and correction policy for errors.",
        "pt": "Para uma Organização (por exemplo, NewsMediaOrganization), uma declaração que descreve (na mídia de notícias, da sala de redação) a política de divulgação e correção de erros.",
        "es": "Para una Organización (p. ej., NewsMediaOrganization), una declaración que describe (en los medios de comunicación, la de la sala de redacción) la política de divulgación y corrección de errores.",
        "it": "Per un'Organizzazione (ad esempio, NewsMediaOrganization), una dichiarazione che descrive (nei media di notizie, quella della redazione) la politica di divulgazione e correzione degli errori.",
        "de": "Für eine Organisation (z.B. NewsMediaOrganization), eine Erklärung, die (in den Nachrichtenmedien, die der Redaktion) die Offenlegungs- und Korrekturrichtlinien für Fehler beschreibt.",
        "fr": "Pour une Organisation (par exemple, NewsMediaOrganization), une déclaration décrivant (dans les médias d'information, celle de la rédaction) la politique de divulgation et de correction des erreurs."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    },
    "department": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "department",
      "title": {
        "en": "Department",
        "pt": "Departamento",
        "es": "Departamento",
        "it": "Dipartimento",
        "de": "Abteilung",
        "fr": "Département"
      },
      "description": {
        "en": "A relationship between an organization and a department of that organization, also described as an organization (allowing different urls, logos, opening hours). For example: a store with a pharmacy, or a bakery with a cafe.",
        "pt": "Uma relação entre uma organização e um departamento dessa organização, também descrito como uma organização (permitindo diferentes URLs, logotipos, horários de funcionamento). Por exemplo: uma loja com uma farmácia, ou uma padaria com um café.",
        "es": "Una relación entre una organización y un departamento de esa organización, también descrito como una organización (permitiendo diferentes URLs, logotipos, horarios de apertura). Por ejemplo: una tienda con una farmacia, o una panadería con un café.",
        "it": "Una relazione tra un'organizzazione e un dipartimento di quell'organizzazione, anch'esso descritto come un'organizzazione (consentendo URL, loghi, orari di apertura diversi). Ad esempio: un negozio con una farmacia, o una panetteria con un bar.",
        "de": "Eine Beziehung zwischen einer Organisation und einer Abteilung dieser Organisation, auch als Organisation beschrieben (die verschiedene URLs, Logos, Öffnungszeiten zulässt). Zum Beispiel: ein Geschäft mit einer Apotheke oder eine Bäckerei mit einem Café.",
        "fr": "Une relation entre une organisation et un département de cette organisation, également décrit comme une organisation (permettant différentes URL, logos, heures d'ouverture). Par exemple : un magasin avec une pharmacie, ou une boulangerie avec un café."
      },
      "pointer": {
        "target_entity": "Organization"
      }
    },
    "diversityPolicy": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "diversityPolicy",
      "title": {
        "en": "Diversity Policy",
        "pt": "Política de Diversidade",
        "es": "Política de diversidad",
        "it": "Politica sulla diversità",
        "de": "Diversitätspolitik",
        "fr": "Politique de diversité"
      },
      "description": {
        "en": "Statement on diversity policy by an Organization e.g. a NewsMediaOrganization. For a NewsMediaOrganization, a statement describing the newsroom’s diversity policy on both staffing and sources, typically providing staffing data.",
        "pt": "Declaração sobre a política de diversidade de uma organização, por exemplo, uma NewsMediaOrganization. Para uma NewsMediaOrganization, uma declaração que descreve a política de diversidade da redação tanto em termos de pessoal quanto de fontes, tipicamente fornecendo dados sobre o pessoal.",
        "es": "Declaración sobre la política de diversidad de una organización, por ejemplo, una NewsMediaOrganization. Para una NewsMediaOrganization, una declaración que describe la política de diversidad de la sala de redacción tanto en términos de personal como de fuentes, típicamente proporcionando datos de personal.",
        "it": "Dichiarazione sulla politica di diversità da parte di un'Organizzazione, ad esempio una NewsMediaOrganization. Per una NewsMediaOrganization, una dichiarazione che descrive la politica di diversità della redazione sia in termini di personale che di fonti, tipicamente fornendo dati sul personale.",
        "de": "Erklärung zur Diversitätspolitik einer Organisation, z.B. einer NewsMediaOrganization. Für eine NewsMediaOrganization eine Erklärung, die die Diversitätspolitik der Redaktion in Bezug auf Personal und Quellen beschreibt, typischerweise mit Personaldaten.",
        "fr": "Déclaration sur la politique de diversité par une organisation, par exemple une NewsMediaOrganization. Pour une NewsMediaOrganization, une déclaration décrivant la politique de diversité de la rédaction en matière de personnel et de sources, fournissant généralement des données sur le personnel."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    },
    "diversityStaffingReport": {
      "attribute_kind": [
        "url",
        "pointer"
      ],
      "name": "diversityStaffingReport",
      "title": {
        "en": "Diversity Staffing Report",
        "pt": "Relatório de Pessoal de Diversidade",
        "es": "Informe de Personal de Diversidad",
        "it": "Rapporto sul Personale di Diversità",
        "de": "Personalbericht zur Diversität",
        "fr": "Rapport sur la diversité du personnel"
      },
      "description": {
        "en": "For an Organization (often but not necessarily a NewsMediaOrganization), a report on staffing diversity issues. In a news context this might be for example ASNE or RTDNA (US) reports, or self-reported.",
        "pt": "Para uma Organização (frequentemente, mas não necessariamente, uma NewsMediaOrganization), um relatório sobre questões de diversidade de pessoal. Em um contexto de notícias, isso pode ser, por exemplo, relatórios da ASNE ou RTDNA (EUA), ou auto-relatados.",
        "es": "Para una Organización (frecuentemente, pero no necesariamente, una NewsMediaOrganization), un informe sobre cuestiones de diversidad del personal. En un contexto de noticias, esto podría ser, por ejemplo, informes de ASNE o RTDNA (EE. UU.), o autoinformes.",
        "it": "Per un'Organizzazione (spesso, ma non necessariamente, una NewsMediaOrganization), un rapporto sui problemi di diversità del personale. In un contesto di notizie, questo potrebbe essere, ad esempio, rapporti ASNE o RTDNA (USA), o auto-segnalati.",
        "de": "Für eine Organisation (oft, aber nicht unbedingt, eine NewsMediaOrganization) ein Bericht über Fragen der Personalvielfalt. Im Nachrichtenkontext könnten dies beispielsweise ASNE- oder RTDNA-Berichte (USA) oder selbstberichtete Daten sein.",
        "fr": "Pour une Organisation (souvent mais pas nécessairement une NewsMediaOrganization), un rapport sur les questions de diversité du personnel. Dans un contexte d'actualités, cela pourrait être par exemple des rapports ASNE ou RTDNA (États-Unis), ou autodéclarés."
      },
      "pointer": {
        "target_entity": "Article"
      }
    },
    "employee": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "employee",
      "title": {
        "en": "Employee",
        "pt": "Funcionário",
        "es": "Empleado",
        "it": "Dipendente",
        "de": "Angestellter",
        "fr": "Employé"
      },
      "description": {
        "en": "Someone working for this organization.",
        "pt": "Alguém trabalhando para esta organização.",
        "es": "Alguien que trabaja para esta organización.",
        "it": "Qualcuno che lavora per questa organizzazione.",
        "de": "Jemand, der für diese Organisation arbeitet.",
        "fr": "Quelqu'un travaillant pour cette organisation."
      },
      "pointer": {
        "target_entity": "Person"
      }
    },
    "ethicsPolicy": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "ethicsPolicy",
      "title": {
        "en": "Ethics Policy",
        "pt": "Política de Ética",
        "es": "Política de Ética",
        "it": "Politica Etica",
        "de": "Ethikrichtlinie",
        "fr": "Politique Éthique"
      },
      "description": {
        "en": "Statement about ethics policy, e.g. of a NewsMediaOrganization regarding journalistic and publishing practices, or of a Restaurant, a page describing food source policies. In the case of a NewsMediaOrganization, an ethicsPolicy is typically a statement describing the personal, organizational, and corporate standards of behavior expected by the organization.",
        "pt": "Declaração sobre políticas de ética, por exemplo, de uma NewsMediaOrganization em relação a práticas jornalísticas e de publicação, ou de um Restaurante, uma página que descreve as políticas de origem dos alimentos. No caso de uma NewsMediaOrganization, uma ethicsPolicy é tipicamente uma declaração que descreve os padrões de comportamento pessoal, organizacional e corporativo esperados pela organização.",
        "es": "Declaración sobre la política de ética, por ejemplo, de una NewsMediaOrganization con respecto a las prácticas periodísticas y de publicación, o de un Restaurante, una página que describe las políticas de origen de los alimentos. En el caso de una NewsMediaOrganization, una ethicsPolicy es típicamente una declaración que describe los estándares de comportamiento personal, organizacional y corporativo esperados por la organización.",
        "it": "Dichiarazione sulla politica etica, ad esempio di una NewsMediaOrganization riguardo alle pratiche giornalistiche e di pubblicazione, o di un Ristorante, una pagina che descrive le politiche di origine degli alimenti. Nel caso di una NewsMediaOrganization, una ethicsPolicy è tipicamente una dichiarazione che descrive gli standard di comportamento personale, organizzativo e aziendale attesi dall'organizzazione.",
        "de": "Erklärung zur Ethikrichtlinie, z.B. einer NewsMediaOrganization bezüglich journalistischer und verlegerischer Praktiken, oder eines Restaurants, eine Seite, die die Richtlinien zur Lebensmittelherkunft beschreibt. Im Falle einer NewsMediaOrganization ist eine ethicsPolicy typischerweise eine Erklärung, die die persönlichen, organisatorischen und unternehmerischen Verhaltensstandards beschreibt, die von der Organisation erwartet werden.",
        "fr": "Déclaration sur la politique d'éthique, par exemple d'une NewsMediaOrganization concernant les pratiques journalistiques et d'édition, ou d'un Restaurant, une page décrivant les politiques de source des aliments. Dans le cas d'une NewsMediaOrganization, une ethicsPolicy est typiquement une déclaration décrivant les normes de comportement personnelles, organisationnelles et corporatives attendues par l'organisation."
      },
      "pointer": {
        "target_entity": "CreativeWork"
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
    "hasCertification": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasCertification",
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
      "name": "hasCredential",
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
    "hasMemberProgram": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasMemberProgram",
      "title": {
        "en": "Has Member Program",
        "pt": "Tem Programa de Membros",
        "es": "Tiene programa para miembros",
        "it": "Ha il Programma dei Membri",
        "de": "Hat Mitgliederprogramm",
        "fr": "A un programme d'adhésion"
      },
      "description": {
        "en": "MemberProgram offered by an Organization, for example an eCommerce merchant or an airline.",
        "pt": "Programa de Membros oferecido por uma Organização, por exemplo, um comerciante de comércio eletrônico ou uma companhia aérea.",
        "es": "Programa para miembros ofrecido por una organización, por ejemplo, un comerciante de comercio electrónico o una aerolínea.",
        "it": "Programma per i membri offerto da un'Organizzazione, ad esempio un commerciante di e-commerce o una compagnia aerea.",
        "de": "MemberProgramm, das von einer Organisation angeboten wird, z.B. einem E-Commerce-Händler oder einer Fluggesellschaft.",
        "fr": "Programme d'adhésion offert par une organisation, par exemple un commerçant de commerce électronique ou une compagnie aérienne."
      },
      "pointer": {
        "target_entity": "MemberProgram"
      }
    },
    "hasMerchantReturnPolicy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasMerchantReturnPolicy",
      "title": {
        "en": "Has Merchant Return Policy",
        "pt": "Tem Política de Devolução do Comerciante",
        "es": "Tiene política de devolución del comerciante",
        "it": "Ha politica di reso del commerciante",
        "de": "Hat Händler-Rückgaberecht",
        "fr": "A une politique de retour du commerçant"
      },
      "description": {
        "en": "Specifies a MerchantReturnPolicy that may be applicable.",
        "pt": "Especifica uma MerchantReturnPolicy que pode ser aplicável.",
        "es": "Especifica una MerchantReturnPolicy que puede ser aplicable.",
        "it": "Specifica una MerchantReturnPolicy che potrebbe essere applicabile.",
        "de": "Gibt eine MerchantReturnPolicy an, die anwendbar sein kann.",
        "fr": "Spécifie une MerchantReturnPolicy qui peut être applicable."
      },
      "pointer": {
        "target_entity": "MerchantReturnPolicy"
      }
    },
    "hasOfferCatalog": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasOfferCatalog",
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
      "name": "hasPOS",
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
    "hasShippingService": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasShippingService",
      "title": {
        "en": "Has Shipping Service",
        "pt": "Tem Serviço de Envio",
        "es": "Tiene servicio de envío",
        "it": "Ha servizio di spedizione",
        "de": "Hat Versandservice",
        "fr": "A un service d'expédition"
      },
      "description": {
        "en": "Specification of a shipping service offered by the organization.",
        "pt": "Especificação de um serviço de envio oferecido pela organização.",
        "es": "Especificación de un servicio de envío ofrecido por la organización.",
        "it": "Specificazione di un servizio di spedizione offerto dall'organizzazione.",
        "de": "Spezifikation eines von der Organisation angebotenen Versanddienstes.",
        "fr": "Spécification d'un service d'expédition offert par l'organisation."
      },
      "pointer": {
        "target_entity": "ShippingService"
      }
    },
    "interactionStatistic": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "interactionStatistic",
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
    "knowsAbout": {
      "attribute_kind": [
        "text",
        "pointer",
        "url"
      ],
      "name": "knowsAbout",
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
      "name": "knowsLanguage",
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
    "legalRepresentative": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "legalRepresentative",
      "title": {
        "en": "Legal Representative",
        "pt": "Representante Legal",
        "es": "Representante Legal",
        "it": "Rappresentante Legale",
        "de": "Gesetzlicher Vertreter",
        "fr": "Représentant Légal"
      },
      "description": {
        "en": "One or multiple persons who represent this organization legally such as CEO or sole administrator.",
        "pt": "Uma ou várias pessoas que representam legalmente esta organização, como CEO ou administrador único.",
        "es": "Una o varias personas que representan legalmente a esta organización, como el CEO o el administrador único.",
        "it": "Una o più persone che rappresentano legalmente questa organizzazione, come il CEO o l'amministratore unico.",
        "de": "Eine oder mehrere Personen, die diese Organisation rechtlich vertreten, z.B. CEO oder Alleinvorstand.",
        "fr": "Une ou plusieurs personnes qui représentent légalement cette organisation, telles que le PDG ou l'administrateur unique."
      },
      "pointer": {
        "target_entity": "Person"
      }
    },
    "ownershipFundingInfo": {
      "attribute_kind": [
        "pointer",
        "url",
        "text"
      ],
      "name": "ownershipFundingInfo",
      "title": {
        "en": "Ownership Funding Info",
        "pt": "Informações de Propriedade e Financiamento",
        "es": "Información de propiedad y financiación",
        "it": "Informazioni sulla proprietà e sul finanziamento",
        "de": "Informationen zu Eigentum und Finanzierung",
        "fr": "Informations sur la propriété et le financement"
      },
      "description": {
        "en": "For an Organization (often but not necessarily a NewsMediaOrganization), a description of organizational ownership structure; funding and grants. In a news/media setting, this is with particular reference to editorial independence. Note that the funder is also available and can be used to make basic funder information machine-readable.",
        "pt": "Para uma Organização (quase sempre, mas não necessariamente uma NewsMediaOrganization), uma descrição da estrutura de propriedade organizacional; financiamento e subsídios. No ambiente de notícias/mídia, isso se refere particularmente à independência editorial. Observe que o financiador também está disponível e pode ser usado para tornar as informações básicas do financiador legíveis por máquina.",
        "es": "Para una Organización (a menudo, pero no necesariamente una NewsMediaOrganization), una descripción de la estructura de propiedad organizacional, financiación y subvenciones. En un entorno de noticias/medios, esto se refiere particularmente a la independencia editorial. Tenga en cuenta que el financiador también está disponible y puede usarse para que la información básica del financiador sea legible por máquina.",
        "it": "Per un'Organizzazione (spesso ma non necessariamente una NewsMediaOrganization), una descrizione della struttura di proprietà organizzativa; finanziamenti e sovvenzioni. In un contesto di notizie/media, questo si riferisce in particolare all'indipendenza editoriale. Si noti che il finanziatore è anche disponibile e può essere utilizzato per rendere le informazioni di base del finanziatore leggibili da una macchina.",
        "de": "Für eine Organisation (oft, aber nicht notwendigerweise eine NewsMediaOrganization) eine Beschreibung der Eigentümerstruktur der Organisation; Finanzierung und Zuschüsse. Im Nachrichten-/Medienbereich gilt dies insbesondere im Hinblick auf die redaktionelle Unabhängigkeit. Beachten Sie, dass der Geldgeber auch verfügbar ist und verwendet werden kann, um grundlegende Geldgeberinformationen maschinenlesbar zu machen.",
        "fr": "Pour une organisation (souvent mais pas nécessairement une NewsMediaOrganization), une description de la structure de propriété organisationnelle ; les financements et les subventions. Dans un contexte de presse/médias, cela fait particulièrement référence à l'indépendance éditoriale. Notez que le bailleur de fonds est également disponible et peut être utilisé pour rendre les informations de base du bailleur de fonds lisibles par machine."
      },
      "pointer": {
        "target_entity": [
          "CreativeWork",
          "AboutPage"
        ]
      }
    },
    "publishingPrinciples": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "publishingPrinciples",
      "title": {
        "en": "Publishing Principles",
        "pt": "Princípios de Publicação",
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
    "seeks": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "seeks",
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
    "skills": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "skills",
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
    "unnamedSourcesPolicy": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "unnamedSourcesPolicy",
      "title": {
        "en": "Unnamed Sources Policy",
        "pt": "Política de Fontes Não Nomeadas",
        "es": "Política de fuentes anónimas",
        "it": "Informativa sulle fonti anonime",
        "de": "Richtlinie für ungenannte Quellen",
        "fr": "Politique de sources anonymes"
      },
      "description": {
        "en": "For an Organization (typically a NewsMediaOrganization), a statement about policy on use of unnamed sources and the decision process required.",
        "pt": "Para uma Organização (geralmente uma Organização de Notícias), uma declaração sobre a política de uso de fontes não nomeadas e o processo de decisão exigido.",
        "es": "Para una Organización (normalmente una Organización de Medios de Comunicación), una declaración sobre la política de uso de fuentes anónimas y el proceso de decisión requerido.",
        "it": "Per un'Organizzazione (tipicamente una NewsMediaOrganization), una dichiarazione sulla politica sull'uso di fonti anonime e sul processo decisionale richiesto.",
        "de": "Für eine Organisation (typischerweise eine Nachrichtenmedienorganisation) eine Erklärung zur Politik der Verwendung ungenannter Quellen und des erforderlichen Entscheidungsprozesses.",
        "fr": "Pour une organisation (généralement une organisation de presse), une déclaration sur la politique d'utilisation des sources anonymes et le processus de décision requis."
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

export const SCHEMA_AIRLINE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Airline",
  "title": {
    "en": "Airline",
    "pt": "Companhia Aérea",
    "es": "Aerolínea",
    "it": "Compagnia Aerea",
    "de": "Fluggesellschaft",
    "fr": "Compagnie Aérienne"
  },
  "description": {
    "pt": "Organização que opera serviços comerciais de transporte aéreo de passageiros ou carga."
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
            "counterpart_entity": "Organization",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "iataCode": {
      "attribute_kind": [
        "text"
      ],
      "name": "iataCode",
      "title": {
        "en": "Iata Code",
        "pt": "Código IATA",
        "es": "Código IATA",
        "it": "Codice IATA",
        "de": "IATA-Code",
        "fr": "Code IATA"
      },
      "description": {
        "en": "IATA identifier for an airline or airport.",
        "pt": "Identificador IATA para uma companhia aérea ou aeroporto.",
        "es": "Identificador IATA para una aerolínea o aeropuerto.",
        "it": "Identificatore IATA per una compagnia aerea o un aeroporto.",
        "de": "IATA-Identifikator für eine Fluggesellschaft oder einen Flughafen.",
        "fr": "Identifiant IATA pour une compagnie aérienne ou un aéroport."
      }
    },
    "boardingPolicy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "boardingPolicy",
      "title": {
        "en": "Boarding Policy",
        "pt": "Política de Embarque",
        "es": "Política de Embarque",
        "it": "Politica di Imbarco",
        "de": "Boarding-Richtlinie",
        "fr": "Politique d'embarquement"
      },
      "description": {
        "en": "The type of boarding policy used by the airline (e.g. zone-based or group-based).",
        "pt": "O tipo de política de embarque utilizada pela companhia aérea (por exemplo, baseada em zonas ou grupos).",
        "es": "El tipo de política de embarque utilizada por la aerolínea (por ejemplo, basada en zonas o grupos).",
        "it": "Il tipo di politica di imbarco utilizzata dalla compagnia aerea (ad esempio, basata su zone o gruppi).",
        "de": "Die Art der von der Fluggesellschaft verwendeten Boarding-Richtlinie (z.B. zonenbasiert oder gruppenbasiert).",
        "fr": "Le type de politique d'embarquement utilisé par la compagnie aérienne (par exemple, basé sur des zones ou des groupes)."
      },
      "pointer": {
        "target_entity": "BoardingPolicyType"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CONSORTIUM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Consortium",
  "title": {
    "en": "Consortium",
    "pt": "Consórcio",
    "es": "Consorcio",
    "it": "Consorzio",
    "de": "Konsortium",
    "fr": "Consortium"
  },
  "description": {
    "pt": "Associação ou consórcio de organizações que colaboram para atingir objetivos comuns."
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
            "counterpart_entity": "Organization",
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

export const SCHEMA_COOPERATIVE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Cooperative",
  "title": {
    "en": "Cooperative",
    "pt": "Cooperativa",
    "es": "Cooperativa",
    "it": "Cooperativa",
    "de": "Genossenschaft",
    "fr": "Coopérative"
  },
  "description": {
    "pt": "Organização autónoma gerida coletivamente pelos seus membros para benefício mútuo."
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
            "counterpart_entity": "Organization",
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

export const SCHEMA_CORPORATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Corporation",
  "title": {
    "en": "Corporation",
    "pt": "Corporação",
    "es": "Corporación",
    "it": "Corporazione",
    "de": "Unternehmen",
    "fr": "Corporation"
  },
  "description": {
    "pt": "Empresa ou sociedade comercial constituída como entidade jurídica própria."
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
            "counterpart_entity": "Organization",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "tickerSymbol": {
      "attribute_kind": [
        "text"
      ],
      "name": "tickerSymbol",
      "title": {
        "en": "Ticker Symbol",
        "pt": "Símbolo da Ação",
        "es": "Símbolo bursátil",
        "it": "Simbolo del titolo",
        "de": "Börsenkürzel",
        "fr": "Symbole boursier"
      },
      "description": {
        "en": "The exchange traded instrument associated with a Corporation object. The tickerSymbol is expressed as an exchange and an instrument name separated by a space character. For the exchange component of the tickerSymbol attribute, we recommend using the controlled vocabulary of Market Identifier Codes (MIC) specified in ISO 15022.",
        "pt": "O instrumento negociado em bolsa associado a um objeto Corporativo. O símbolo da ação é expresso como uma bolsa e um nome de instrumento separados por um caractere de espaço. Para o componente de bolsa do atributo símbolo da ação, recomendamos usar o vocabulário controlado de Códigos Identificadores de Mercado (MIC) especificado na ISO 15022.",
        "es": "El instrumento que cotiza en bolsa asociado a un objeto Sociedad. El símbolo bursátil se expresa como una bolsa y un nombre de instrumento separados por un espacio. Para el componente de bolsa del atributo símbolo bursátil, recomendamos usar el vocabulario controlado de Códigos de Identificación de Mercado (MIC) especificado en la norma ISO 15022.",
        "it": "Lo strumento negoziato in borsa associato a un oggetto di tipo Società. Il simbolo del titolo è espresso come una borsa e un nome di strumento separati da un carattere di spazio. Per il componente della borsa dell'attributo tickerSymbol, si consiglia di utilizzare il vocabolario controllato dei Market Identifier Codes (MIC) specificato nella ISO 15022.",
        "de": "Das börsengehandelte Instrument, das einem Corporation-Objekt zugeordnet ist. Das TickerSymbol wird als Börse und Instrumentenname, getrennt durch ein Leerzeichen, ausgedrückt. Für die Börsenkomponente des TickerSymbol-Attributs empfehlen wir die Verwendung des kontrollierten Vokabulars der Market Identifier Codes (MIC) gemäß ISO 15022.",
        "fr": "L'instrument négocié en bourse associé à un objet d'entreprise. Le tickerSymbol est exprimé par une bourse et un nom d'instrument séparés par un espace. Pour le composant de bourse de l'attribut tickerSymbol, nous recommandons d'utiliser le vocabulaire contrôlé des codes d'identification de marché (MIC) spécifié dans la norme ISO 15022."
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_EDUCATIONAL_ORGANIZATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "EducationalOrganization",
  "title": {
    "en": "Educational Organization",
    "pt": "Organização Educacional",
    "es": "Organización Educativa",
    "it": "Organizzazione Educativa",
    "de": "Bildungsorganisation",
    "fr": "Organisation Éducative"
  },
  "description": {
    "pt": "Instituição ou organização dedicada ao ensino, formação ou educação."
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
            "counterpart_entity": "Organization",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "CivicStructure",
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
            "counterpart_entity": "CollegeOrUniversity",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ElementarySchool",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "HighSchool",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MiddleSchool",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Preschool",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "School",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "alumni": {
      "attribute_kind": [
        "association"
      ],
      "name": "alumni",
      "title": {
        "en": "Alumni",
        "pt": "Ex-alunos",
        "es": "Ex alumnos",
        "it": "Alunni",
        "de": "Alumni",
        "fr": "Anciens élèves"
      },
      "description": {
        "en": "Alumni of an organization.",
        "pt": "Ex-alunos de uma organização.",
        "es": "Ex alumnos de una organización.",
        "it": "Alunni di un'organizzazione.",
        "de": "Alumni einer Organisation.",
        "fr": "Anciens élèves d'une organisation."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Person",
            "counterpart_association_att": "alumniOf"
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

export const SCHEMA_COLLEGE_OR_UNIVERSITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CollegeOrUniversity",
  "title": {
    "en": "College Or University",
    "pt": "Faculdade ou Universidade",
    "es": "Colegio o Universidad",
    "it": "College o Università",
    "de": "College oder Universität",
    "fr": "Collège ou Université"
  },
  "description": {
    "pt": "Instituição de ensino superior, faculdade ou universidade."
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
            "counterpart_entity": "EducationalOrganization",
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

export const SCHEMA_ELEMENTARY_SCHOOL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ElementarySchool",
  "title": {
    "en": "Elementary School",
    "pt": "Escola Primária",
    "es": "Escuela Primaria",
    "it": "Scuola Elementare",
    "de": "Grundschule",
    "fr": "École Primaire"
  },
  "description": {
    "pt": "Escola de ensino primário ou primeiro ciclo do ensino básico."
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
            "counterpart_entity": "EducationalOrganization",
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

export const SCHEMA_HIGH_SCHOOL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "HighSchool",
  "title": {
    "en": "High School",
    "pt": "Ensino Médio",
    "es": "Escuela Secundaria",
    "it": "Scuola Superiore",
    "de": "Gymnasium",
    "fr": "Lycée"
  },
  "description": {
    "pt": "Escola de ensino secundário."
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
            "counterpart_entity": "EducationalOrganization",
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

export const SCHEMA_MIDDLE_SCHOOL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MiddleSchool",
  "title": {
    "en": "Middle School",
    "pt": "Ensino Fundamental, Ciclo II",
    "es": "Escuela Media",
    "it": "Scuola Media",
    "de": "Mittelschule",
    "fr": "Collège"
  },
  "description": {
    "pt": "Escola correspondente ao ensino básico intermédio (2.º e 3.º ciclos)."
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
            "counterpart_entity": "EducationalOrganization",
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

export const SCHEMA_PRESCHOOL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Preschool",
  "title": {
    "en": "Preschool",
    "pt": "Pré-escola",
    "es": "Preescolar",
    "it": "Scuola Materna",
    "de": "Vorschule",
    "fr": "École Maternelle"
  },
  "description": {
    "pt": "Instituição de ensino pré-escolar ou jardim de infância."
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
            "counterpart_entity": "EducationalOrganization",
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

export const SCHEMA_SCHOOL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "School",
  "title": {
    "en": "School",
    "pt": "Escola",
    "es": "Escuela",
    "it": "Scuola",
    "de": "Schule",
    "fr": "École"
  },
  "description": {
    "pt": "Estabelecimento de ensino dedicado à educação de alunos."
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
            "counterpart_entity": "EducationalOrganization",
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

export const SCHEMA_FUNDING_SCHEME_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "FundingScheme",
  "title": {
    "en": "Funding Scheme",
    "pt": "Esquema de Financiamento",
    "es": "Esquema de Financiación",
    "it": "Schema di Finanziamento",
    "de": "Finanzierungsplan",
    "fr": "Régime de Financement"
  },
  "description": {
    "pt": "Programa ou esquema estruturado que disponibiliza financiamento e bolsas a projetos."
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
            "counterpart_entity": "Organization",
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

export const SCHEMA_GOVERNMENT_ORGANIZATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "GovernmentOrganization",
  "title": {
    "en": "Government Organization",
    "pt": "Organização Governamental",
    "es": "Organización Gubernamental",
    "it": "Organizzazione Governativa",
    "de": "Regierungsorganisation",
    "fr": "Organisation Gouvernementale"
  },
  "description": {
    "pt": "Organização, ministério, agência ou organismo pertencente ao setor público."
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
            "counterpart_entity": "Organization",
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

export const SCHEMA_LIBRARY_SYSTEM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LibrarySystem",
  "title": {
    "en": "Library System",
    "pt": "Sistema de Biblioteca",
    "es": "Sistema de Biblioteca",
    "it": "Sistema Bibliotecario",
    "de": "Bibliothekssystem",
    "fr": "Système de Bibliothèque"
  },
  "description": {
    "pt": "Rede ou sistema integrado que coordena múltiplas bibliotecas."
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
            "counterpart_entity": "Organization",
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

export const SCHEMA_LOCAL_BUSINESS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LocalBusiness",
  "title": {
    "en": "Local Business",
    "pt": "Negócio Local",
    "es": "Negocio Local",
    "it": "Attività Commerciale Locale",
    "de": "Lokales Geschäft",
    "fr": "Commerce Local"
  },
  "description": {
    "pt": "Negócio ou sucursal comercial com presença física num local específico."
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
            "counterpart_entity": "Organization",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "Place",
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
            "counterpart_entity": "AnimalShelter",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ArchiveOrganization",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "AutomotiveBusiness",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ChildCare",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Dentist",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DryCleaningOrLaundry",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "EmergencyService",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "EmploymentAgency",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "EntertainmentBusiness",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "FinancialService",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "FoodEstablishment",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "GovernmentOffice",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "HealthAndBeautyBusiness",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "HomeAndConstructionBusiness",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "InternetCafe",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LegalService",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Library",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LodgingBusiness",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalBusiness",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ProfessionalService",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "RadioStation",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "RealEstateAgent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "RecyclingCenter",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SelfStorage",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ShoppingCenter",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SportsActivityLocation",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Store",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TelevisionStation",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TouristInformationCenter",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TravelAgency",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "currenciesAccepted": {
      "attribute_kind": [
        "text"
      ],
      "name": "currenciesAccepted",
      "title": {
        "en": "Currencies Accepted",
        "pt": "Moedas Aceitas",
        "es": "Monedas aceptadas",
        "it": "Valute accettate",
        "de": "Akzeptierte Währungen",
        "fr": "Devises acceptées"
      },
      "description": {
        "en": "The currency accepted. Use standard formats: ISO 4217 currency format, e.g. \"USD\"; Ticker symbol for cryptocurrencies, e.g. \"BTC\"; well known names for Local Exchange Trading Systems (LETS) and other currency types, e.g. \"Ithaca HOUR\".",
        "pt": "A moeda aceita. Use formatos padrão: formato de moeda ISO 4217, por exemplo, \"USD\"; Símbolo da ação para criptomoedas, por exemplo, \"BTC\"; nomes conhecidos para Sistemas de Troca Local (LETS) e outros tipos de moeda, por exemplo, \"Ithaca HOUR\".",
        "es": "La moneda aceptada. Use formatos estándar: formato de moneda ISO 4217, por ejemplo, \"USD\"; Símbolo de cotización para criptomonedas, p. ej., \"BTC\"; nombres conocidos para Sistemas de Intercambio Local (LETS) y otros tipos de moneda, p. ej., \"Ithaca HOUR\".",
        "it": "La valuta accettata. Utilizzare i formati standard: formato valuta ISO 4217, ad esempio \"USD\"; Simbolo ticker per criptovalute, ad esempio \"BTC\"; nomi noti per Local Exchange Trading Systems (LETS) e altri tipi di valuta, ad esempio \"Ithaca HOUR\".",
        "de": "Die akzeptierte Währung. Verwenden Sie Standardformate: ISO 4217 Währungsformat, z.B. \"USD\"; Ticker-Symbol für Kryptowährungen, z.B. \"BTC\"; bekannte Namen für Local Exchange Trading Systems (LETS) und andere Währungstypen, z.B. \"Ithaca HOUR\".",
        "fr": "La devise acceptée. Utilisez les formats standard : format de devise ISO 4217, par exemple \"USD\" ; Symbole boursier pour les crypto-monnaies, par exemple \"BTC\" ; noms connus pour les Systèmes d'échange local (LETS) et autres types de devises, par exemple \"Ithaca HOUR\"."
      },
      "value_format": "ISO 4217"
    },
    "openingHours": {
      "attribute_kind": [
        "text"
      ],
      "name": "openingHours",
      "title": {
        "en": "Opening Hours",
        "pt": "Horário de Funcionamento",
        "es": "Horario de apertura",
        "it": "Orari di apertura",
        "de": "Öffnungszeiten",
        "fr": "Heures d'ouverture"
      },
      "description": {
        "en": "The general opening hours for a business. Opening hours can be specified as a weekly time range, starting with days, then times per day. Multiple days can be listed with commas ',' separating each day. Day or time ranges are specified using a hyphen '-'. * Days are specified using the following two-letter combinations: ```Mo```, ```Tu```, ```We```, ```Th```, ```Fr```, ```Sa```, ```Su```. * Times are specified using 24:00 format. For example, 3pm is specified as ```15:00```, 10am as ```10:00```. * Here is an example: &lt;time itemprop=\"openingHours\" datetime=&quot;Tu,Th 16:00-20:00&quot;&gt;Tuesdays and Thursdays 4-8pm&lt;/time&gt;. * If a business is open 7 days a week, then it can be specified as &lt;time itemprop=&quot;openingHours&quot; datetime=&quot;Mo-Su&quot;&gt;Monday through Sunday, all day&lt;/time&gt;.",
        "pt": "O horário de funcionamento geral de uma empresa. O horário de funcionamento pode ser especificado como um intervalo de tempo semanal, começando com os dias, depois os horários por dia. Vários dias podem ser listados com vírgulas ',' separando cada dia. Os intervalos de dia ou hora são especificados usando um hífen '-'. * Os dias são especificados usando as seguintes combinações de duas letras: ```Mo```, ```Tu```, ```We```, ```Th```, ```Fr```, ```Sa```, ```Su```. * Os horários são especificados usando o formato 24:00. Por exemplo, 15h é especificado como ```15:00```, 10h como ```10:00```. * Aqui está um exemplo: &lt;time itemprop=\"openingHours\" datetime=\"Tu,Th 16:00-20:00\"&gt;Terças e Quintas das 16h às 20h&lt;/time&gt;. * Se uma empresa estiver aberta 7 dias por semana, então pode ser especificado como &lt;time itemprop=\"openingHours\" datetime=\"Mo-Su\"&gt;Segunda a domingo, o dia todo&lt;/time&gt;.",
        "es": "El horario general de atención de un negocio. El horario de atención se puede especificar como un rango de tiempo semanal, comenzando con los días, luego las horas por día. Se pueden listar varios días con comas ',' separando cada día. Los rangos de días u horas se especifican usando un guion '-'. * Los días se especifican usando las siguientes combinaciones de dos letras: ```Mo```, ```Tu```, ```We```, ```Th```, ```Fr```, ```Sa```, ```Su```. * Los horarios se especifican usando el formato 24:00. Por ejemplo, las 3pm se especifica como ```15:00```, las 10am como ```10:00```. * Aquí hay un ejemplo: &lt;time itemprop=\"openingHours\" datetime=\"Tu,Th 16:00-20:00\"&gt;Martes y Jueves 4-8pm&lt;/time&gt;. * Si un negocio está abierto los 7 días de la semana, entonces se puede especificar como &lt;time itemprop=\"openingHours\" datetime=\"Mo-Su\"&gt;Lunes a domingo, todo el día&lt;/time&gt;.",
        "it": "Gli orari di apertura generali per un'attività commerciale. Gli orari di apertura possono essere specificati come un intervallo di tempo settimanale, iniziando con i giorni, quindi gli orari per giorno. È possibile elencare più giorni con virgole ',' che separano ciascun giorno. Gli intervalli di giorni o orari sono specificati utilizzando un trattino '-'. * I giorni sono specificati utilizzando le seguenti combinazioni di due lettere: ```Mo```, ```Tu```, ```We```, ```Th```, ```Fr```, ```Sa```, ```Su```. * Gli orari sono specificati utilizzando il formato 24:00. Ad esempio, le 15:00 sono specificate come ```15:00```, le 10:00 come ```10:00```. * Ecco un esempio: &lt;time itemprop=\"openingHours\" datetime=\"Tu,Th 16:00-20:00\"&gt;Martedì e Giovedì dalle 16:00 alle 20:00&lt;/time&gt;. * Se un'attività è aperta 7 giorni su 7, può essere specificata come &lt;time itemprop=\"openingHours\" datetime=\"Mo-Su\"&gt;Dal lunedì alla domenica, tutto il giorno&lt;/time&gt;.",
        "de": "Die allgemeinen Öffnungszeiten für ein Geschäft. Öffnungszeiten können als wöchentlicher Zeitbereich angegeben werden, beginnend mit den Tagen, dann den Uhrzeiten pro Tag. Mehrere Tage können mit Kommas ',' getrennt aufgelistet werden. Tages- oder Zeitbereiche werden mit einem Bindestrich '-' angegeben. * Tage werden mit den folgenden zweibuchstabigen Kombinationen angegeben: ```Mo```, ```Tu```, ```We```, ```Th```, ```Fr```, ```Sa```, ```Su```. * Zeiten werden im 24:00-Format angegeben. Zum Beispiel wird 15 Uhr als ```15:00```, 10 Uhr als ```10:00``` angegeben. * Hier ist ein Beispiel: &lt;time itemprop=\"openingHours\" datetime=\"Tu,Th 16:00-20:00\"&gt;Dienstags und Donnerstags 16-20 Uhr&lt;/time&gt;. * Wenn ein Geschäft 7 Tage die Woche geöffnet ist, kann es als &lt;time itemprop=\"openingHours\" datetime=\"Mo-Su\"&gt;Montag bis Sonntag, den ganzen Tag&lt;/time&gt; angegeben werden.",
        "fr": "Les heures d'ouverture générales d'une entreprise. Les heures d'ouverture peuvent être spécifiées comme une plage horaire hebdomadaire, en commençant par les jours, puis les heures par jour. Plusieurs jours peuvent être listés avec des virgules ',' séparant chaque jour. Les plages de jours ou d'heures sont spécifiées à l'aide d'un tiret '-'. * Les jours sont spécifiés à l'aide des combinaisons de deux lettres suivantes : ```Mo```, ```Tu```, ```We```, ```Th```, ```Fr```, ```Sa```, ```Su```. * Les heures sont spécifiées au format 24h00. Par exemple, 15h est spécifié comme ```15:00```, 10h comme ```10:00```. * Voici un exemple : &lt;time itemprop=\"openingHours\" datetime=\"Tu,Th 16:00-20:00\"&gt;Mardis et Jeudis 16h-20h&lt;/time&gt;. * Si une entreprise est ouverte 7 jours sur 7, cela peut être spécifié comme &lt;time itemprop=\"openingHours\" datetime=\"Mo-Su\"&gt;Du Lundi au Dimanche, toute la journée&lt;/time&gt;."
      }
    },
    "paymentAccepted": {
      "attribute_kind": [
        "text"
      ],
      "name": "paymentAccepted",
      "title": {
        "en": "Payment Accepted",
        "pt": "Pagamento Aceito",
        "es": "Pago aceptado",
        "it": "Pagamento accettato",
        "de": "Zahlung akzeptiert",
        "fr": "Paiement accepté"
      },
      "description": {
        "en": "Cash, Credit Card, Cryptocurrency, Local Exchange Tradings System, etc.",
        "pt": "Dinheiro, Cartão de Crédito, Criptomoeda, Sistema de Negociação de Troca Local, etc.",
        "es": "Efectivo, Tarjeta de Crédito, Criptomoneda, Sistema de Comercio de Intercambio Local, etc.",
        "it": "Contanti, Carta di credito, Criptovaluta, Sistema di negoziazione di scambio locale, ecc.",
        "de": "Bargeld, Kreditkarte, Kryptowährung, Lokales Tauschhandelssystem, etc.",
        "fr": "Espèces, carte de crédit, crypto-monnaie, système d'échange local, etc."
      }
    },
    "priceRange": {
      "attribute_kind": [
        "text"
      ],
      "name": "priceRange",
      "title": {
        "en": "Price Range",
        "pt": "Faixa de Preço",
        "es": "Rango de precios",
        "it": "Fascia di prezzo",
        "de": "Preisspanne",
        "fr": "Gamme de prix"
      },
      "description": {
        "en": "The price range of the business, for example ```$$$```.",
        "pt": "A faixa de preço do negócio, por exemplo ```$$$```.",
        "es": "El rango de precios del negocio, por ejemplo ```$$$```.",
        "it": "La fascia di prezzo dell'attività, ad esempio ```$$$```.",
        "de": "Die Preisspanne des Geschäfts, z.B. ```$$$```.",
        "fr": "La gamme de prix de l'entreprise, par exemple ```$$$```."
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ANIMAL_SHELTER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AnimalShelter",
  "title": {
    "en": "Animal Shelter",
    "pt": "Abrigo de Animais",
    "es": "Refugio de Animales",
    "it": "Rifugio per Animali",
    "de": "Tierheim",
    "fr": "Refuge pour Animaux"
  },
  "description": {
    "pt": "Instituição dedicada ao acolhimento, cuidado e adoção de animais abandonados ou resgatados."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_ARCHIVE_ORGANIZATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ArchiveOrganization",
  "title": {
    "en": "Archive Organization",
    "pt": "Organização de Arquivo",
    "es": "Organización de Archivo",
    "it": "Organizzazione Archivistica",
    "de": "Archivorganisation",
    "fr": "Organisation d'Archives"
  },
  "description": {
    "pt": "Organização ou instituição que preserva e disponibiliza acervos documentais e históricos."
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
            "counterpart_entity": "LocalBusiness",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "archiveHeld": {
      "attribute_kind": [
        "association"
      ],
      "name": "archiveHeld",
      "title": {
        "en": "Archive Held",
        "pt": "Arquivo Mantido",
        "es": "Archivo mantenido",
        "it": "Archivio detenuto",
        "de": "Archiv gehalten",
        "fr": "Archive détenue"
      },
      "description": {
        "en": "Collection, fonds, or item held, kept or maintained by an ArchiveOrganization.",
        "pt": "Coleção, fundos ou item mantido, guardado ou preservado por uma Organização de Arquivo.",
        "es": "Colección, fondos o elemento conservado, guardado o mantenido por una Organización de Archivos.",
        "it": "Collezione, fondi o elemento detenuto, conservato o mantenuto da un'organizzazione archivistica.",
        "de": "Sammlung, Bestände oder Gegenstand, die von einer Archivorganisation gehalten, aufbewahrt oder verwaltet werden.",
        "fr": "Collection, fonds ou élément détenu, conservé ou maintenu par une Organisation d'Archives."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "ArchiveComponent",
            "counterpart_association_att": "holdingArchive"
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

export const SCHEMA_AUTOMOTIVE_BUSINESS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AutomotiveBusiness",
  "title": {
    "en": "Automotive Business",
    "pt": "Negócio Automotivo",
    "es": "Negocio Automotriz",
    "it": "Attività Commerciale Automobilistica",
    "de": "Automobilgeschäft",
    "fr": "Affaires Automobiles"
  },
  "description": {
    "pt": "Negócio local relacionado com venda, aluguer, manutenção ou serviços para automóveis."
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
            "counterpart_entity": "LocalBusiness",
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
            "counterpart_entity": "AutoBodyShop",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "AutoDealer",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "AutoPartsStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "AutoRental",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "AutoRepair",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "AutoWash",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "GasStation",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MotorcycleDealer",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MotorcycleRepair",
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

export const SCHEMA_AUTO_BODY_SHOP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AutoBodyShop",
  "title": {
    "en": "Auto Body Shop",
    "pt": "Oficina de Carroceria",
    "es": "Taller de Chapa y Pintura",
    "it": "Carrozzeria",
    "de": "Karosseriewerkstatt",
    "fr": "Atelier de Carrosserie"
  },
  "description": {
    "pt": "Oficina especializada na reparação e pintura de carroçarias de automóveis."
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
            "counterpart_entity": "AutomotiveBusiness",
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

export const SCHEMA_AUTO_DEALER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AutoDealer",
  "title": {
    "en": "Auto Dealer",
    "pt": "Concessionário de Automóveis",
    "es": "Concesionario de Automóviles",
    "it": "Concessionario di Automobili",
    "de": "Autohändler",
    "fr": "Concessionnaire Automobile"
  },
  "description": {
    "pt": "Concessionário dedicado à venda de automóveis novos ou usados."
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
            "counterpart_entity": "AutomotiveBusiness",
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

export const SCHEMA_AUTO_PARTS_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AutoPartsStore",
  "title": {
    "en": "Auto Parts Store",
    "pt": "Loja de Peças Automotivas",
    "es": "Tienda de Repuestos Automotrices",
    "it": "Negozio di Ricambi Auto",
    "de": "Ersatzteilgeschäft für Autos",
    "fr": "Magasin de Pièces Automobiles"
  },
  "description": {
    "pt": "Loja especializada na venda de peças e acessórios para veículos automóveis."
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
            "counterpart_entity": "AutomotiveBusiness",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "Store",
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

export const SCHEMA_AUTO_RENTAL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AutoRental",
  "title": {
    "en": "Auto Rental",
    "pt": "Aluguel de Carros",
    "es": "Alquiler de Coches",
    "it": "Noleggio Auto",
    "de": "Autovermietung",
    "fr": "Location de Voitures"
  },
  "description": {
    "pt": "Empresa de aluguer de veículos automóveis."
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
            "counterpart_entity": "AutomotiveBusiness",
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

export const SCHEMA_AUTO_REPAIR_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AutoRepair",
  "title": {
    "en": "Auto Repair",
    "pt": "Reparação de Automóveis",
    "es": "Reparación de Automóviles",
    "it": "Riparazione Auto",
    "de": "Autoreparatur",
    "fr": "Réparation Automobile"
  },
  "description": {
    "pt": "Oficina mecânica especializada na reparação e manutenção de automóveis."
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
            "counterpart_entity": "AutomotiveBusiness",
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

export const SCHEMA_AUTO_WASH_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AutoWash",
  "title": {
    "en": "Auto Wash",
    "pt": "Lavagem de Carros",
    "es": "Lavado de Coches",
    "it": "Autolavaggio",
    "de": "Autowäsche",
    "fr": "Lavage Automobile"
  },
  "description": {
    "pt": "Estabelecimento dedicado à lavagem e limpeza de veículos."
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
            "counterpart_entity": "AutomotiveBusiness",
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

export const SCHEMA_GAS_STATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "GasStation",
  "title": {
    "en": "Gas Station",
    "pt": "Posto de Gasolina",
    "es": "Gasolinera",
    "it": "Stazione di Servizio",
    "de": "Tankstelle",
    "fr": "Station-Service"
  },
  "description": {
    "pt": "Posto de abastecimento de combustíveis e serviços rodoviários."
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
            "counterpart_entity": "AutomotiveBusiness",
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

export const SCHEMA_MOTORCYCLE_DEALER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MotorcycleDealer",
  "title": {
    "en": "Motorcycle Dealer",
    "pt": "Concessionário de Motocicletas",
    "es": "Concesionario de Motocicletas",
    "it": "Concessionario di Motociclette",
    "de": "Motorradhändler",
    "fr": "Concessionnaire de Motocyclettes"
  },
  "description": {
    "pt": "Concessionário dedicado à venda de motociclos e acessórios."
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
            "counterpart_entity": "AutomotiveBusiness",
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

export const SCHEMA_MOTORCYCLE_REPAIR_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MotorcycleRepair",
  "title": {
    "en": "Motorcycle Repair",
    "pt": "Reparação de Motocicletas",
    "es": "Reparación de Motocicletas",
    "it": "Riparazione Motociclette",
    "de": "Motorradreparatur",
    "fr": "Réparation de Motocyclettes"
  },
  "description": {
    "pt": "Oficina especializada na reparação e manutenção de motociclos."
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
            "counterpart_entity": "AutomotiveBusiness",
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

export const SCHEMA_CHILD_CARE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ChildCare",
  "title": {
    "en": "Child Care",
    "pt": "Cuidado Infantil",
    "es": "Cuidado Infantil",
    "it": "Assistenza All'infanzia",
    "de": "Kinderbetreuung",
    "fr": "Garde d'Enfants"
  },
  "description": {
    "pt": "Serviço ou instituição dedicada ao cuidado e acompanhamento diário de crianças."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_DENTIST_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Dentist",
  "title": {
    "en": "Dentist",
    "pt": "Dentista",
    "es": "Dentista",
    "it": "Dentista",
    "de": "Zahnarzt",
    "fr": "Dentiste"
  },
  "description": {
    "pt": "Profissional ou clínica de medicina dentária."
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
            "counterpart_entity": "LocalBusiness",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "MedicalBusiness",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "MedicalOrganization",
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

export const SCHEMA_DRY_CLEANING_OR_LAUNDRY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DryCleaningOrLaundry",
  "title": {
    "en": "Dry Cleaning Or Laundry",
    "pt": "Limpeza a Seco ou Lavanderia",
    "es": "Lavandería o Tintorería",
    "it": "Lavanderia o Tintoria",
    "de": "Chemische Reinigung oder Wäscherei",
    "fr": "Nettoyage à Sec ou Blanchisserie"
  },
  "description": {
    "pt": "Estabelecimento de lavandaria ou limpeza a seco de vestuário e têxteis."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_EMERGENCY_SERVICE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "EmergencyService",
  "title": {
    "en": "Emergency Service",
    "pt": "Serviço de Emergência",
    "es": "Servicio de Emergencia",
    "it": "Servizio di Emergenza",
    "de": "Notdienst",
    "fr": "Service d'Urgence"
  },
  "description": {
    "pt": "Serviço público ou local de resposta a situações de emergência, como bombeiros, polícia ou hospital."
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
            "counterpart_entity": "LocalBusiness",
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
            "counterpart_entity": "FireStation",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Hospital",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PoliceStation",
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

export const SCHEMA_FIRE_STATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "FireStation",
  "title": {
    "en": "Fire Station",
    "pt": "Estação de Bombeiros",
    "es": "Estación de Bomberos",
    "it": "Stazione dei Pompieri",
    "de": "Feuerwache",
    "fr": "Caserne de Pompiers"
  },
  "description": {
    "pt": "Quartel ou estação de bombeiros equipada para combate a incêndios e socorro."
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
            "counterpart_entity": "EmergencyService",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "CivicStructure",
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

export const SCHEMA_HOSPITAL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Hospital",
  "title": {
    "en": "Hospital",
    "pt": "Hospital",
    "es": "Hospital",
    "it": "Ospedale",
    "de": "Krankenhaus",
    "fr": "Hôpital"
  },
  "description": {
    "pt": "Instituição de saúde equipada para internamento, urgências, cirurgias e cuidados médicos especializados."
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
            "counterpart_entity": "EmergencyService",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "MedicalOrganization",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "CivicStructure",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "availableService": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "availableService",
      "title": {
        "en": "Available Service",
        "pt": "Serviço Disponível",
        "es": "Servicio disponible",
        "it": "Servizio disponibile",
        "de": "Verfügbarer Dienst",
        "fr": "Service disponible"
      },
      "description": {
        "en": "A medical service available from this provider.",
        "pt": "Um serviço médico disponível deste provedor.",
        "es": "Un servicio médico disponible de este proveedor.",
        "it": "Un servizio medico disponibile da questo fornitore.",
        "de": "Ein medizinischer Service, der von diesem Anbieter zur Verfügung steht.",
        "fr": "Un service médical disponible auprès de ce prestataire."
      },
      "pointer": {
        "target_entity": [
          "MedicalProcedure",
          "MedicalTest",
          "MedicalTherapy"
        ]
      }
    },
    "healthcareReportingData": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "healthcareReportingData",
      "title": {
        "en": "Healthcare Reporting Data",
        "pt": "Dados de Relatórios de Saúde",
        "es": "Datos de informes de atención médica",
        "it": "Dati di segnalazione sanitaria",
        "de": "Daten zur Gesundheitsberichterstattung",
        "fr": "Données de rapport sur les soins de santé"
      },
      "description": {
        "en": "Indicates data describing a hospital, e.g. a CDC CDCPMDRecord or as some kind of Dataset.",
        "pt": "Indica dados que descrevem um hospital, por exemplo, um CDC CDCPMDRecord ou algum tipo de Dataset.",
        "es": "Indica datos que describen un hospital, por ejemplo, un CDC CDCPMDRecord o algún tipo de Dataset.",
        "it": "Indica dati che descrivono un ospedale, ad esempio un CDC CDCPMDRecord o un qualche tipo di Dataset.",
        "de": "Gibt Daten an, die ein Krankenhaus beschreiben, z.B. einen CDC CDCPMDRecord oder eine Art Dataset.",
        "fr": "Indique des données décrivant un hôpital, par exemple un CDC CDCPMDRecord ou un type de Dataset."
      },
      "pointer": {
        "target_entity": [
          "Dataset",
          "CDCPMDRecord"
        ]
      }
    },
    "medicalSpecialty": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "medicalSpecialty",
      "title": {
        "en": "Medical Specialty",
        "pt": "Especialidade Médica",
        "es": "Especialidad médica",
        "it": "Specialità medica",
        "de": "Medizinische Spezialität",
        "fr": "Spécialité médicale"
      },
      "description": {
        "en": "A medical specialty of the provider.",
        "pt": "Uma especialidade médica do provedor.",
        "es": "Una especialidad médica del proveedor.",
        "it": "Una specialità medica del fornitore.",
        "de": "Eine medizinische Spezialität des Anbieters.",
        "fr": "Une spécialité médicale du prestataire."
      },
      "pointer": {
        "target_entity": "MedicalSpecialty"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_POLICE_STATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PoliceStation",
  "title": {
    "en": "Police Station",
    "pt": "Esquadra de Polícia",
    "es": "Comisaría de Policía",
    "it": "Stazione di Polizia",
    "de": "Polizeistation",
    "fr": "Poste de Police"
  },
  "description": {
    "pt": "Esquadra ou posto policial responsável pela segurança pública e aplicação da lei."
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
            "counterpart_entity": "EmergencyService",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "CivicStructure",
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

export const SCHEMA_EMPLOYMENT_AGENCY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "EmploymentAgency",
  "title": {
    "en": "Employment Agency",
    "pt": "Agência de Empregos",
    "es": "Agencia de Empleo",
    "it": "Agenzia di Collocamento",
    "de": "Arbeitsagentur",
    "fr": "Agence pour l'Emploi"
  },
  "description": {
    "pt": "Agência especializada no recrutamento, seleção e colocação profissional."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_ENTERTAINMENT_BUSINESS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "EntertainmentBusiness",
  "title": {
    "en": "Entertainment Business",
    "pt": "Negócio de Entretenimento",
    "es": "Negocio de Entretenimiento",
    "it": "Attività di Intrattenimento",
    "de": "Unterhaltungsgeschäft",
    "fr": "Entreprise de Divertissement"
  },
  "description": {
    "pt": "Negócio local dedicado a atividades de lazer, espetáculos e entretenimento."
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
            "counterpart_entity": "LocalBusiness",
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
            "counterpart_entity": "AdultEntertainment",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "AmusementPark",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ArtGallery",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Casino",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ComedyClub",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MovieTheater",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "NightClub",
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

export const SCHEMA_ADULT_ENTERTAINMENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AdultEntertainment",
  "title": {
    "en": "Adult Entertainment",
    "pt": "Entretenimento Adulto",
    "es": "Entretenimiento para Adultos",
    "it": "Intrattenimento per Adulti",
    "de": "Erwachsenenunterhaltung",
    "fr": "Divertissement pour Adultes"
  },
  "description": {
    "pt": "Estabelecimento ou negócio de entretenimento destinado exclusivamente a adultos."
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
            "counterpart_entity": "EntertainmentBusiness",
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

export const SCHEMA_AMUSEMENT_PARK_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AmusementPark",
  "title": {
    "en": "Amusement Park",
    "pt": "Parque de Diversões",
    "es": "Parque de Atracciones",
    "it": "Parco Divertimenti",
    "de": "Vergnügungspark",
    "fr": "Parc d'Attractions"
  },
  "description": {
    "pt": "Parque temático ou de diversões com atrações mecânicas, espetáculos e atividades de lazer."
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
            "counterpart_entity": "EntertainmentBusiness",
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

export const SCHEMA_ART_GALLERY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ArtGallery",
  "title": {
    "en": "Art Gallery",
    "pt": "Galeria de Arte",
    "es": "Galería de Arte",
    "it": "Galleria d'Arte",
    "de": "Kunstgalerie",
    "fr": "Galerie d'Art"
  },
  "description": {
    "pt": "Espaço comercial ou cultural dedicado à exposição e venda de obras de arte."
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
            "counterpart_entity": "EntertainmentBusiness",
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

export const SCHEMA_CASINO_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Casino",
  "title": {
    "en": "Casino",
    "pt": "Casino",
    "es": "Casino",
    "it": "Casinò",
    "de": "Kasino",
    "fr": "Casino"
  },
  "description": {
    "pt": "Estabelecimento de entretenimento dedicado a jogos de fortuna ou azar."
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
            "counterpart_entity": "EntertainmentBusiness",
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

export const SCHEMA_COMEDY_CLUB_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ComedyClub",
  "title": {
    "en": "Comedy Club",
    "pt": "Clube de Comédia",
    "es": "Club de Comedia",
    "it": "Comedy Club",
    "de": "Comedy Club",
    "fr": "Club de Comédie"
  },
  "description": {
    "pt": "Clube ou sala dedicada a espetáculos de comédia ao vivo."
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
            "counterpart_entity": "EntertainmentBusiness",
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

export const SCHEMA_MOVIE_THEATER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MovieTheater",
  "title": {
    "en": "Movie Theater",
    "pt": "Cinema",
    "es": "Cine",
    "it": "Cinema",
    "de": "Kino",
    "fr": "Cinéma"
  },
  "description": {
    "pt": "Sala ou complexo de cinema destinado à exibição comercial de filmes."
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
            "counterpart_entity": "EntertainmentBusiness",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "CivicStructure",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "screenCount": {
      "attribute_kind": [
        "number"
      ],
      "name": "screenCount",
      "title": {
        "en": "Screen Count",
        "pt": "Número de Telas",
        "es": "Número de pantallas",
        "it": "Numero di schermi",
        "de": "Anzahl der Bildschirme",
        "fr": "Nombre d'écrans"
      },
      "description": {
        "en": "The number of screens in the movie theater.",
        "pt": "O número de telas no cinema.",
        "es": "El número de pantallas en el cine.",
        "it": "Il numero di schermi nel cinema.",
        "de": "Die Anzahl der Bildschirme im Kino.",
        "fr": "Le nombre d'écrans dans la salle de cinéma."
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_NIGHT_CLUB_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "NightClub",
  "title": {
    "en": "Night Club",
    "pt": "Boate",
    "es": "Discoteca",
    "it": "Locale Notturno",
    "de": "Nachtclub",
    "fr": "Boîte de Nuit"
  },
  "description": {
    "pt": "Discoteca ou clube noturno dedicado a música, dança e entretenimento noturno."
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
            "counterpart_entity": "EntertainmentBusiness",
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

export const SCHEMA_FINANCIAL_SERVICE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "FinancialService",
  "title": {
    "en": "Financial Service",
    "pt": "Serviço Financeiro",
    "es": "Servicio Financiero",
    "it": "Servizio Finanziario",
    "de": "Finanzdienstleistung",
    "fr": "Service Financier"
  },
  "description": {
    "pt": "Negócio ou instituição que presta serviços financeiros, bancários ou de seguros."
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
            "counterpart_entity": "LocalBusiness",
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
            "counterpart_entity": "AccountingService",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "AutomatedTeller",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "BankOrCreditUnion",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "InsuranceAgency",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "feesAndCommissionsSpecification": {
      "attribute_kind": [
        "url",
        "text"
      ],
      "name": "feesAndCommissionsSpecification",
      "title": {
        "en": "Fees And Commissions Specification",
        "pt": "Especificação de Taxas e Comissões",
        "es": "Especificación de tarifas y comisiones",
        "it": "Specifiche di commissioni e tariffe",
        "de": "Gebühren- und Provisionsspezifikation",
        "fr": "Spécification des frais et commissions"
      },
      "description": {
        "en": "Description of fees, commissions, and other terms applied either to a class of financial product, or by a financial service organization.",
        "pt": "Descrição das taxas, comissões e outros termos aplicados a uma classe de produto financeiro ou por uma organização de serviços financeiros.",
        "es": "Descripción de las tarifas, comisiones y otros términos aplicados a una clase de producto financiero o por una organización de servicios financieros.",
        "it": "Descrizione di commissioni, tariffe e altri termini applicati a una classe di prodotto finanziario o da un'organizzazione di servizi finanziari.",
        "de": "Beschreibung von Gebühren, Provisionen und anderen Bedingungen, die entweder für eine Klasse von Finanzprodukten oder von einer Finanzdienstleistungsorganisation gelten.",
        "fr": "Description des frais, commissions et autres conditions appliqués à une catégorie de produits financiers, ou par une organisation de services financiers."
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ACCOUNTING_SERVICE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AccountingService",
  "title": {
    "en": "Accounting Service",
    "pt": "Serviço de Contabilidade",
    "es": "Servicio de Contabilidad",
    "it": "Servizio di Contabilità",
    "de": "Buchhaltungsservice",
    "fr": "Service Comptable"
  },
  "description": {
    "pt": "Serviço profissional de contabilidade, auditoria ou gestão fiscal."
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
            "counterpart_entity": "FinancialService",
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

export const SCHEMA_AUTOMATED_TELLER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AutomatedTeller",
  "title": {
    "en": "Automated Teller",
    "pt": "Caixa Automático",
    "es": "Cajero Automático",
    "it": "Sportello Automatico",
    "de": "Geldautomat",
    "fr": "Distributeur Automatique de Billets"
  },
  "description": {
    "pt": "Terminal bancário automático (caixa multibanco) para levantamentos, depósitos e operações financeiras."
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
            "counterpart_entity": "FinancialService",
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

export const SCHEMA_BANK_OR_CREDIT_UNION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BankOrCreditUnion",
  "title": {
    "en": "Bank Or Credit Union",
    "pt": "Banco ou Cooperativa de Crédito",
    "es": "Banco o Cooperativa de Crédito",
    "it": "Banca o Cooperativa di Credito",
    "de": "Bank oder Kreditgenossenschaft",
    "fr": "Banque ou Caisse de Crédit"
  },
  "description": {
    "pt": "Instituição financeira bancária ou cooperativa de crédito."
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
            "counterpart_entity": "FinancialService",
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

export const SCHEMA_INSURANCE_AGENCY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "InsuranceAgency",
  "title": {
    "en": "Insurance Agency",
    "pt": "Agência de Seguros",
    "es": "Agencia de Seguros",
    "it": "Agenzia di Assicurazione",
    "de": "Versicherungsagentur",
    "fr": "Agence d'Assurance"
  },
  "description": {
    "pt": "Agência ou mediadora especializada na comercialização e gestão de seguros."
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
            "counterpart_entity": "FinancialService",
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

export const SCHEMA_FOOD_ESTABLISHMENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "FoodEstablishment",
  "title": {
    "en": "Food Establishment",
    "pt": "Estabelecimento Alimentar",
    "es": "Establecimiento de Comida",
    "it": "Stabilimento Alimentare",
    "de": "Lebensmittelbetrieb",
    "fr": "Établissement Alimentaire"
  },
  "description": {
    "pt": "Estabelecimento comercial dedicado à preparação ou venda de alimentos e bebidas."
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
            "counterpart_entity": "LocalBusiness",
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
            "counterpart_entity": "Bakery",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "BarOrPub",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Brewery",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "CafeOrCoffeeShop",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Distillery",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "FastFoodRestaurant",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "IceCreamShop",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Restaurant",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Winery",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "acceptsReservations": {
      "attribute_kind": [
        "checkbox",
        "url",
        "text"
      ],
      "name": "acceptsReservations",
      "title": {
        "en": "Accepts Reservations",
        "pt": "Aceita Reservas",
        "es": "Acepta Reservas",
        "it": "Accetta Prenotazioni",
        "de": "Akzeptiert Reservierungen",
        "fr": "Accepte les réservations"
      },
      "description": {
        "en": "Indicates whether a FoodEstablishment accepts reservations. Values can be Boolean, an URL at which reservations can be made or (for backwards compatibility) the strings ```Yes``` or ```No```.",
        "pt": "Indica se um FoodEstablishment aceita reservas. Os valores podem ser Booleano, um URL onde as reservas podem ser feitas ou (para compatibilidade com versões anteriores) as strings ```Sim``` ou ```Não```.",
        "es": "Indica si un FoodEstablishment acepta reservas. Los valores pueden ser Boolean, una URL donde se pueden hacer reservas o (para compatibilidad con versiones anteriores) las cadenas ```Sí``` o ```No```.",
        "it": "Indica se un FoodEstablishment accetta prenotazioni. I valori possono essere Booleano, un URL dove è possibile effettuare prenotazioni o (per compatibilità con le versioni precedenti) le stringhe ```Sì``` o ```No```.",
        "de": "Gibt an, ob eine FoodEstablishment Reservierungen akzeptiert. Die Werte können Boolesch, eine URL, unter der Reservierungen vorgenommen werden können, oder (aus Gründen der Abwärtskompatibilität) die Zeichenfolgen ```Ja``` oder ```Nein``` sein.",
        "fr": "Indique si un FoodEstablishment accepte les réservations. Les valeurs peuvent être Booléen, une URL où les réservations peuvent être effectuées ou (pour la compatibilité ascendante) les chaînes de caractères ```Oui``` ou ```Non```."
      }
    },
    "servesCuisine": {
      "attribute_kind": [
        "text"
      ],
      "name": "servesCuisine",
      "title": {
        "en": "Serves Cuisine",
        "pt": "Serve Culinária",
        "es": "Sirve cocina",
        "it": "Serve cucina",
        "de": "Serviert Küche",
        "fr": "Sert une cuisine"
      },
      "description": {
        "en": "The cuisine of the restaurant.",
        "pt": "A culinária do restaurante.",
        "es": "La cocina del restaurante.",
        "it": "La cucina del ristorante.",
        "de": "Die Küche des Restaurants.",
        "fr": "La cuisine du restaurant."
      }
    },
    "starRating": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "starRating",
      "title": {
        "en": "Star Rating",
        "pt": "Classificação por Estrelas",
        "es": "Calificación por Estrellas",
        "it": "Valutazione in Stelle",
        "de": "Sternebewertung",
        "fr": "Classement par étoiles"
      },
      "description": {
        "en": "An official rating for a lodging business or food establishment, e.g. from national associations or standards bodies. Use the author property to indicate the rating organization, e.g. as an Organization with name such as (e.g. HOTREC, DEHOGA, WHR, or Hotelstars).",
        "pt": "Uma classificação oficial para uma empresa de alojamento ou estabelecimento de restauração, por exemplo, de associações nacionais ou organismos de normalização. Use a propriedade do autor para indicar a organização de classificação, por exemplo, como uma Organização com nome como (por exemplo, HOTREC, DEHOGA, WHR ou Hotelstars).",
        "es": "Una calificación oficial para un negocio de alojamiento o establecimiento de comida, p. ej. de asociaciones nacionales o organismos de normalización. Utilice la propiedad del autor para indicar la organización de calificación, p. ej. como una Organización con un nombre como (p. ej. HOTREC, DEHOGA, WHR o Hotelstars).",
        "it": "Una valutazione ufficiale per un'attività ricettiva o un ristorante, ad es. da associazioni nazionali o enti di normalizzazione. Utilizzare la proprietà dell'autore per indicare l'organizzazione di valutazione, ad es. come Organizzazione con un nome come (ad es. HOTREC, DEHOGA, WHR o Hotelstars).",
        "de": "Eine offizielle Bewertung für einen Beherbergungsbetrieb oder ein Restaurant, z. B. von nationalen Verbänden oder Normungsgremien. Verwenden Sie die Eigenschaft author, um die Bewertungs-Organisation anzugeben, z. B. als Organisation mit einem Namen wie (z. B. HOTREC, DEHOGA, WHR oder Hotelstars).",
        "fr": "Une classification officielle pour une entreprise d'hébergement ou un établissement de restauration, par exemple d'associations nationales ou d'organismes de normalisation. Utilisez la propriété de l'auteur pour indiquer l'organisme de classification, par exemple en tant qu'Organisation avec un nom tel que (par exemple HOTREC, DEHOGA, WHR ou Hotelstars)."
      },
      "pointer": {
        "target_entity": "Rating"
      }
    },
    "hasMenu": {
      "attribute_kind": [
        "text",
        "pointer",
        "url"
      ],
      "name": "hasMenu",
      "title": {
        "en": "Has Menu",
        "pt": "Tem Menu",
        "es": "Tiene Menú",
        "it": "Ha un Menù",
        "de": "Hat Menü",
        "fr": "A un menu"
      },
      "description": {
        "en": "Either the actual menu as a structured representation, as text, or a URL of the menu.",
        "pt": "O menu real como uma representação estruturada, como texto ou um URL do menu.",
        "es": "El menú real como una representación estructurada, como texto, o una URL del menú.",
        "it": "Il menu effettivo come rappresentazione strutturata, come testo o un URL del menu.",
        "de": "Das tatsächliche Menü als strukturierte Darstellung, als Text oder eine URL des Menüs.",
        "fr": "Le menu réel en tant que représentation structurée, sous forme de texte ou d'URL du menu."
      },
      "pointer": {
        "target_entity": "Menu"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_BAKERY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Bakery",
  "title": {
    "en": "Bakery",
    "pt": "Padaria",
    "es": "Panadería",
    "it": "Panetteria",
    "de": "Bäckerei",
    "fr": "Boulangerie"
  },
  "description": {
    "pt": "Padaria ou pastelaria dedicada ao fabrico e venda de pão, bolos e produtos de panificação."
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
            "counterpart_entity": "FoodEstablishment",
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

export const SCHEMA_BAR_OR_PUB_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BarOrPub",
  "title": {
    "en": "Bar Or Pub",
    "pt": "Bar ou Pub",
    "es": "Bar o Pub",
    "it": "Bar o Pub",
    "de": "Bar oder Kneipe",
    "fr": "Bar ou Pub"
  },
  "description": {
    "pt": "Estabelecimento comercial dedicado principalmente ao serviço de bebidas e convívio."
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
            "counterpart_entity": "FoodEstablishment",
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

export const SCHEMA_BREWERY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Brewery",
  "title": {
    "en": "Brewery",
    "pt": "Cervejaria",
    "es": "Cervecería",
    "it": "Birrificio",
    "de": "Brauerei",
    "fr": "Brasserie"
  },
  "description": {
    "pt": "Cervejaria dedicada à produção artesanal ou industrial e degustação de cerveja."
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
            "counterpart_entity": "FoodEstablishment",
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

export const SCHEMA_CAFE_OR_COFFEE_SHOP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CafeOrCoffeeShop",
  "title": {
    "en": "Cafe Or Coffee Shop",
    "pt": "Café ou Cafetaria",
    "es": "Café o Cafetería",
    "it": "Caffè o Caffetteria",
    "de": "Café oder Coffee Shop",
    "fr": "Café ou Salon de Thé"
  },
  "description": {
    "pt": "Café ou cafetaria onde são servidos cafés, bebidas quentes e refeições ligeiras."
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
            "counterpart_entity": "FoodEstablishment",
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

export const SCHEMA_DISTILLERY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Distillery",
  "title": {
    "en": "Distillery",
    "pt": "Destilaria",
    "es": "Destilería",
    "it": "Distilleria",
    "de": "Brennerei",
    "fr": "Distillerie"
  },
  "description": {
    "pt": "Destilaria dedicada à produção de bebidas espirituosas destiladas."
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
            "counterpart_entity": "FoodEstablishment",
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

export const SCHEMA_FAST_FOOD_RESTAURANT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "FastFoodRestaurant",
  "title": {
    "en": "Fast Food Restaurant",
    "pt": "Restaurante de Fast Food",
    "es": "Restaurante de Comida Rápida",
    "it": "Fast Food",
    "de": "Fast-Food-Restaurant",
    "fr": "Restaurant Fast Food"
  },
  "description": {
    "pt": "Restaurante de refeições rápidas com serviço ágil."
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
            "counterpart_entity": "FoodEstablishment",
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

export const SCHEMA_ICE_CREAM_SHOP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "IceCreamShop",
  "title": {
    "en": "Ice Cream Shop",
    "pt": "Gelataria",
    "es": "Heladería",
    "it": "Gelateria",
    "de": "Eisdiele",
    "fr": "Salon de Glaces"
  },
  "description": {
    "pt": "Gelataria especializada na venda de gelados e sobremesas frias."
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
            "counterpart_entity": "FoodEstablishment",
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

export const SCHEMA_RESTAURANT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Restaurant",
  "title": {
    "en": "Restaurant",
    "pt": "Restaurante",
    "es": "Restaurante",
    "it": "Ristorante",
    "de": "Restaurant",
    "fr": "Restaurant"
  },
  "description": {
    "pt": "Estabelecimento de restauração que prepara e serve refeições ao público."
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
            "counterpart_entity": "FoodEstablishment",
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

export const SCHEMA_WINERY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Winery",
  "title": {
    "en": "Winery",
    "pt": "Adega",
    "es": "Bodega",
    "it": "Cantina",
    "de": "Weingut",
    "fr": "Cave à Vin"
  },
  "description": {
    "pt": "Adega ou quinta vitivinícola dedicada à produção e degustação de vinhos."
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
            "counterpart_entity": "FoodEstablishment",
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

export const SCHEMA_GOVERNMENT_OFFICE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "GovernmentOffice",
  "title": {
    "en": "Government Office",
    "pt": "Repartição Pública",
    "es": "Oficina Gubernamental",
    "it": "Ufficio Governativo",
    "de": "Regierungsbüro",
    "fr": "Bureau du Gouvernement"
  },
  "description": {
    "pt": "Repartição pública ou balcão de atendimento de serviços governamentais."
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
            "counterpart_entity": "LocalBusiness",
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
            "counterpart_entity": "PostOffice",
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

export const SCHEMA_POST_OFFICE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PostOffice",
  "title": {
    "en": "Post Office",
    "pt": "Correios",
    "es": "Oficina de Correos",
    "it": "Ufficio Postale",
    "de": "Postamt",
    "fr": "Bureau de Poste"
  },
  "description": {
    "pt": "Estação de correios dedicada ao envio, receção e distribuição de correspondência e encomendas."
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
            "counterpart_entity": "GovernmentOffice",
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

export const SCHEMA_HEALTH_AND_BEAUTY_BUSINESS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "HealthAndBeautyBusiness",
  "title": {
    "en": "Health And Beauty Business",
    "pt": "Negócio de Saúde e Beleza",
    "es": "Negocio de Salud y Belleza",
    "it": "Attività di Salute e Bellezza",
    "de": "Gesundheits- und Schönheitsgeschäft",
    "fr": "Commerce de Santé et Beauté"
  },
  "description": {
    "pt": "Negócio local focado em cuidados pessoais, saúde, estética e bem-estar."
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
            "counterpart_entity": "LocalBusiness",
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
            "counterpart_entity": "BeautySalon",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DaySpa",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "HairSalon",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "HealthClub",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "NailSalon",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TattooParlor",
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

export const SCHEMA_BEAUTY_SALON_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BeautySalon",
  "title": {
    "en": "Beauty Salon",
    "pt": "Salão de Beleza",
    "es": "Salón de Belleza",
    "it": "Salone di Bellezza",
    "de": "Schönheitssalon",
    "fr": "Salon de Beauté"
  },
  "description": {
    "pt": "Salão de estética e beleza que oferece tratamentos faciais, corporais e de bem-estar."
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
            "counterpart_entity": "HealthAndBeautyBusiness",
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

export const SCHEMA_DAY_SPA_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DaySpa",
  "title": {
    "en": "Day Spa",
    "pt": "Day Spa",
    "es": "Spa de Día",
    "it": "Day Spa",
    "de": "Tages-Spa",
    "fr": "Spa de Jour"
  },
  "description": {
    "pt": "Estabelecimento de spa que oferece tratamentos de relaxamento e bem-estar sem alojamento."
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
            "counterpart_entity": "HealthAndBeautyBusiness",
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

export const SCHEMA_HAIR_SALON_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "HairSalon",
  "title": {
    "en": "Hair Salon",
    "pt": "Salão de Cabeleireiro",
    "es": "Peluquería",
    "it": "Parrucchiere",
    "de": "Friseursalon",
    "fr": "Salon de Coiffure"
  },
  "description": {
    "pt": "Salão de cabeleireiro dedicado a cortes, penteados e tratamentos capilares."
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
            "counterpart_entity": "HealthAndBeautyBusiness",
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

export const SCHEMA_HEALTH_CLUB_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "HealthClub",
  "title": {
    "en": "Health Club",
    "pt": "Clube de Saúde",
    "es": "Gimnasio",
    "it": "Club della Salute",
    "de": "Fitnessstudio",
    "fr": "Club de Santé"
  },
  "description": {
    "pt": "Clube de saúde e bem-estar com instalações desportivas, ginásio e serviços de relaxamento."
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
            "counterpart_entity": "HealthAndBeautyBusiness",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "SportsActivityLocation",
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

export const SCHEMA_NAIL_SALON_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "NailSalon",
  "title": {
    "en": "Nail Salon",
    "pt": "Salão de Unhas",
    "es": "Salón de Uñas",
    "it": "Salone di Unghie",
    "de": "Nagelstudio",
    "fr": "Salon de Manucure"
  },
  "description": {
    "pt": "Salão especializado em manicure, pedicure e cuidados de unhas."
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
            "counterpart_entity": "HealthAndBeautyBusiness",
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

export const SCHEMA_TATTOO_PARLOR_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TattooParlor",
  "title": {
    "en": "Tattoo Parlor",
    "pt": "Estúdio de Tatuagem",
    "es": "Estudio de Tatuajes",
    "it": "Studio di Tatuaggi",
    "de": "Tattoostudio",
    "fr": "Salon de Tatouage"
  },
  "description": {
    "pt": "Estúdio especializado na realização de tatuagens e arte corporal."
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
            "counterpart_entity": "HealthAndBeautyBusiness",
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

export const SCHEMA_HOME_AND_CONSTRUCTION_BUSINESS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "HomeAndConstructionBusiness",
  "title": {
    "en": "Home And Construction Business",
    "pt": "Negócio de Casa e Construção",
    "es": "Negocio de Hogar y Construcción",
    "it": "Attività di Casa e Costruzioni",
    "de": "Haus- und Baugeschäft",
    "fr": "Entreprise de Maison et Construction"
  },
  "description": {
    "pt": "Negócio local dedicado a construção, remodelação, manutenção e serviços domésticos."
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
            "counterpart_entity": "LocalBusiness",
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
            "counterpart_entity": "Electrician",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "GeneralContractor",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "HVACBusiness",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "HousePainter",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Locksmith",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MovingCompany",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Plumber",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "RoofingContractor",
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

export const SCHEMA_ELECTRICIAN_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Electrician",
  "title": {
    "en": "Electrician",
    "pt": "Eletricista",
    "es": "Electricista",
    "it": "Elettricista",
    "de": "Elektriker",
    "fr": "Électricien"
  },
  "description": {
    "pt": "Profissional ou empresa especializada em instalações e reparações elétricas."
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
            "counterpart_entity": "HomeAndConstructionBusiness",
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

export const SCHEMA_GENERAL_CONTRACTOR_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "GeneralContractor",
  "title": {
    "en": "General Contractor",
    "pt": "Empreiteiro Geral",
    "es": "Contratista General",
    "it": "Appaltatore Generale",
    "de": "Generalunternehmer",
    "fr": "Entrepreneur Général"
  },
  "description": {
    "pt": "Empreiteiro geral responsável pela execução e coordenação de obras de construção."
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
            "counterpart_entity": "HomeAndConstructionBusiness",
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

export const SCHEMA_HVAC_BUSINESS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "HVACBusiness",
  "title": {
    "en": "H V A C Business",
    "pt": "Negócio de AVAC",
    "es": "Negocio de CALEFACIÓN, VENTILACIÓN Y AIRE ACONDICIONADO",
    "it": "Attività di HVAC",
    "de": "HVAC-Geschäft",
    "fr": "Entreprise de CVC"
  },
  "description": {
    "pt": "Empresa especializada em sistemas de aquecimento, ventilação e ar condicionado (AVAC)."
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
            "counterpart_entity": "HomeAndConstructionBusiness",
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

export const SCHEMA_HOUSE_PAINTER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "HousePainter",
  "title": {
    "en": "House Painter",
    "pt": "Pintor de Casas",
    "es": "Pintor de Casas",
    "it": "Imbianchino",
    "de": "Maler",
    "fr": "Peintre en Bâtiment"
  },
  "description": {
    "pt": "Profissional ou empresa especializada na pintura de edifícios e interiores."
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
            "counterpart_entity": "HomeAndConstructionBusiness",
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

export const SCHEMA_LOCKSMITH_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Locksmith",
  "title": {
    "en": "Locksmith",
    "pt": "Chaveiro",
    "es": "Cerrajero",
    "it": "Fabbro",
    "de": "Schlüsseldienst",
    "fr": "Serrurier"
  },
  "description": {
    "pt": "Serralheiro ou especialista em fechaduras, chaves e sistemas de segurança."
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
            "counterpart_entity": "HomeAndConstructionBusiness",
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

export const SCHEMA_MOVING_COMPANY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MovingCompany",
  "title": {
    "en": "Moving Company",
    "pt": "Empresa de Mudanças",
    "es": "Empresa de Mudanzas",
    "it": "Ditta di Traslochi",
    "de": "Umzugsunternehmen",
    "fr": "Entreprise de Déménagement"
  },
  "description": {
    "pt": "Empresa especializada em mudanças residenciais ou comerciais e transporte de mobiliário."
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
            "counterpart_entity": "HomeAndConstructionBusiness",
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

export const SCHEMA_PLUMBER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Plumber",
  "title": {
    "en": "Plumber",
    "pt": "Canalizador",
    "es": "Fontanero",
    "it": "Idraulico",
    "de": "Klempner",
    "fr": "Plombier"
  },
  "description": {
    "pt": "Canalizador ou empresa especializada em instalações hidráulicas e saneamento."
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
            "counterpart_entity": "HomeAndConstructionBusiness",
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

export const SCHEMA_ROOFING_CONTRACTOR_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "RoofingContractor",
  "title": {
    "en": "Roofing Contractor",
    "pt": "Empreiteiro de Telhados",
    "es": "Contratista de Techos",
    "it": "Impresa di Coperture",
    "de": "Dachdecker",
    "fr": "Entrepreneur en Toiture"
  },
  "description": {
    "pt": "Empresa ou empreiteiro especializado na construção e reparação de telhados e coberturas."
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
            "counterpart_entity": "HomeAndConstructionBusiness",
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

export const SCHEMA_INTERNET_CAFE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "InternetCafe",
  "title": {
    "en": "Internet Cafe",
    "pt": "Cibercafé",
    "es": "Cibercafé",
    "it": "Internet Café",
    "de": "Internetcafé",
    "fr": "Cybercafé"
  },
  "description": {
    "pt": "Cibercafé que disponibiliza acesso público à Internet e computadores, frequentemente com serviço de cafetaria."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_LEGAL_SERVICE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LegalService",
  "title": {
    "en": "Legal Service",
    "pt": "Serviço Jurídico",
    "es": "Servicio Legal",
    "it": "Servizio Legale",
    "de": "Rechtsdienstleistung",
    "fr": "Service Juridique"
  },
  "description": {
    "pt": "Negócio ou gabinete que presta serviços de aconselhamento e representação jurídica."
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
            "counterpart_entity": "LocalBusiness",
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
            "counterpart_entity": "Attorney",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Notary",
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

export const SCHEMA_ATTORNEY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Attorney",
  "title": {
    "en": "Attorney",
    "pt": "Advogado",
    "es": "Abogado",
    "it": "Avvocato",
    "de": "Rechtsanwalt",
    "fr": "Avocat"
  },
  "description": {
    "pt": "Profissional ou escritório de advocacia que presta serviços jurídicos."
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
            "counterpart_entity": "LegalService",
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

export const SCHEMA_NOTARY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Notary",
  "title": {
    "en": "Notary",
    "pt": "Notário",
    "es": "Notario",
    "it": "Notaio",
    "de": "Notar",
    "fr": "Notaire"
  },
  "description": {
    "pt": "Cartório ou notário habilitado a autenticar documentos e atos jurídicos."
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
            "counterpart_entity": "LegalService",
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

export const SCHEMA_LIBRARY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Library",
  "title": {
    "en": "Library",
    "pt": "Biblioteca",
    "es": "Biblioteca",
    "it": "Biblioteca",
    "de": "Bibliothek",
    "fr": "Bibliothèque"
  },
  "description": {
    "pt": "Biblioteca que disponibiliza acesso a livros, publicações e recursos informativos."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_LODGING_BUSINESS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LodgingBusiness",
  "title": {
    "en": "Lodging Business",
    "pt": "Negócio de Alojamento",
    "es": "Negocio de Alojamiento",
    "it": "Attività Ricettiva",
    "de": "Beherbergungsbetrieb",
    "fr": "Hébergement"
  },
  "description": {
    "pt": "Negócio dedicado ao alojamento temporário de hóspedes e viajantes."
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
            "counterpart_entity": "LocalBusiness",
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
            "counterpart_entity": "BedAndBreakfast",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Campground",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Hostel",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Hotel",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Motel",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Resort",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "VacationRental",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "checkinTime": {
      "attribute_kind": [
        "datetime",
        "text"
      ],
      "name": "checkinTime",
      "title": {
        "en": "Checkin Time",
        "pt": "Hora de Check-in",
        "es": "Hora de Check-in",
        "it": "Ora di Check-in",
        "de": "Check-in-Zeit",
        "fr": "Heure d'arrivée"
      },
      "description": {
        "en": "The earliest someone may check into a lodging establishment.",
        "pt": "A hora mais cedo em que alguém pode fazer check-in em um estabelecimento de alojamento.",
        "es": "La hora más temprana en que alguien puede registrarse en un establecimiento de alojamiento.",
        "it": "L'ora più presto in cui qualcuno può effettuare il check-in in una struttura ricettiva.",
        "de": "Die früheste Zeit, zu der jemand in einer Unterkunftseinrichtung einchecken kann.",
        "fr": "L'heure la plus tôt à laquelle quelqu'un peut s'enregistrer dans un établissement d'hébergement."
      }
    },
    "checkoutTime": {
      "attribute_kind": [
        "datetime",
        "text"
      ],
      "name": "checkoutTime",
      "title": {
        "en": "Checkout Time",
        "pt": "Hora de Check-out",
        "es": "Hora de Check-out",
        "it": "Ora di Check-out",
        "de": "Check-out-Zeit",
        "fr": "Heure de départ"
      },
      "description": {
        "en": "The latest someone may check out of a lodging establishment.",
        "pt": "A hora mais tarde em que alguém pode fazer check-out de um estabelecimento de alojamento.",
        "es": "La hora más tarde en que alguien puede hacer el check-out de un establecimiento de alojamiento.",
        "it": "L'ora più tardi in cui qualcuno può effettuare il check-out da una struttura ricettiva.",
        "de": "Die späteste Zeit, zu der jemand aus einer Unterkunftseinrichtung auschecken kann.",
        "fr": "L'heure la plus tard à laquelle quelqu'un peut quitter un établissement d'hébergement."
      }
    },
    "petsAllowed": {
      "attribute_kind": [
        "checkbox",
        "text"
      ],
      "name": "petsAllowed",
      "title": {
        "en": "Pets Allowed",
        "pt": "Animais de Estimação Permitidos",
        "es": "Se Permiten Mascotas",
        "it": "Animali Domestici Ammessi",
        "de": "Haustiere erlaubt",
        "fr": "Animaux acceptés"
      },
      "description": {
        "en": "Indicates whether pets are allowed to enter the accommodation or lodging business. More detailed information can be put in a text value.",
        "pt": "Indica se animais de estimação são permitidos na acomodação ou estabelecimento de hospedagem. Informações mais detalhadas podem ser incluídas em um valor de texto.",
        "es": "Indica si se permiten mascotas en el alojamiento o establecimiento de hospedaje. Se puede incluir información más detallada en un valor de texto.",
        "it": "Indica se gli animali domestici sono ammessi nell'alloggio o nell'attività ricettiva. Informazioni più dettagliate possono essere inserite in un valore di testo.",
        "de": "Gibt an, ob Haustiere in der Unterkunft oder im Beherbergungsbetrieb erlaubt sind. Detailliertere Informationen können in einem Textwert angegeben werden.",
        "fr": "Indique si les animaux de compagnie sont autorisés dans l'hébergement ou l'établissement hôtelier. Des informations plus détaillées peuvent être ajoutées dans une valeur textuelle."
      }
    },
    "numberOfRooms": {
      "attribute_kind": [
        "pointer",
        "number"
      ],
      "name": "numberOfRooms",
      "title": {
        "en": "Number Of Rooms",
        "pt": "Número de Quartos",
        "es": "Número de Habitaciones",
        "it": "Numero di Stanze",
        "de": "Anzahl der Zimmer",
        "fr": "Nombre de Pièces"
      },
      "description": {
        "en": "The number of rooms (excluding bathrooms and closets) of the accommodation or lodging business. Typical unit code(s): ROM for room or C62 for no unit. The type of room can be put in the unitText property of the QuantitativeValue.",
        "pt": "O número de quartos (excluindo banheiros e armários) da acomodação ou estabelecimento de hospedagem. Códigos de unidade típicos: ROM para quarto ou C62 para nenhuma unidade. O tipo de quarto pode ser colocado na propriedade unitText de QuantitativeValue.",
        "es": "El número de habitaciones (excluyendo baños y armarios) del alojamiento o establecimiento de hospedaje. Códigos de unidad típicos: ROM para habitación o C62 para ninguna unidad. El tipo de habitación se puede colocar en la propiedad unitText de QuantitativeValue.",
        "it": "Il numero di stanze (esclusi bagni e ripostigli) dell'alloggio o dell'attività ricettiva. Codici unità tipici: ROM per stanza o C62 per nessuna unità. Il tipo di stanza può essere inserito nella proprietà unitText di QuantitativeValue.",
        "de": "Die Anzahl der Zimmer (ohne Bäder und Schränke) der Unterkunft oder des Beherbergungsbetriebs. Typische Einheitencodes: ROM für Zimmer oder C62 für keine Einheit. Die Art des Zimmers kann in der Eigenschaft unitText von QuantitativeValue angegeben werden.",
        "fr": "Le nombre de pièces (hors salles de bains et placards) de l'hébergement ou de l'établissement d'hébergement. Codes d'unité typiques : ROM pour chambre ou C62 pour aucune unité. Le type de chambre peut être placé dans la propriété unitText de QuantitativeValue."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "starRating": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "starRating",
      "title": {
        "en": "Star Rating",
        "pt": "Classificação por Estrelas",
        "es": "Calificación por Estrellas",
        "it": "Valutazione in Stelle",
        "de": "Sternebewertung",
        "fr": "Classement par étoiles"
      },
      "description": {
        "en": "An official rating for a lodging business or food establishment, e.g. from national associations or standards bodies. Use the author property to indicate the rating organization, e.g. as an Organization with name such as (e.g. HOTREC, DEHOGA, WHR, or Hotelstars).",
        "pt": "Uma classificação oficial para uma empresa de alojamento ou estabelecimento de restauração, por exemplo, de associações nacionais ou organismos de normalização. Use a propriedade do autor para indicar a organização de classificação, por exemplo, como uma Organização com nome como (por exemplo, HOTREC, DEHOGA, WHR ou Hotelstars).",
        "es": "Una calificación oficial para un negocio de alojamiento o establecimiento de comida, p. ej. de asociaciones nacionales o organismos de normalización. Utilice la propiedad del autor para indicar la organización de calificación, p. ej. como una Organización con un nombre como (p. ej. HOTREC, DEHOGA, WHR o Hotelstars).",
        "it": "Una valutazione ufficiale per un'attività ricettiva o un ristorante, ad es. da associazioni nazionali o enti di normalizzazione. Utilizzare la proprietà dell'autore per indicare l'organizzazione di valutazione, ad es. come Organizzazione con un nome come (ad es. HOTREC, DEHOGA, WHR o Hotelstars).",
        "de": "Eine offizielle Bewertung für einen Beherbergungsbetrieb oder ein Restaurant, z. B. von nationalen Verbänden oder Normungsgremien. Verwenden Sie die Eigenschaft author, um die Bewertungs-Organisation anzugeben, z. B. als Organisation mit einem Namen wie (z. B. HOTREC, DEHOGA, WHR oder Hotelstars).",
        "fr": "Une classification officielle pour une entreprise d'hébergement ou un établissement de restauration, par exemple d'associations nationales ou d'organismes de normalisation. Utilisez la propriété de l'auteur pour indiquer l'organisme de classification, par exemple en tant qu'Organisation avec un nom tel que (par exemple HOTREC, DEHOGA, WHR ou Hotelstars)."
      },
      "pointer": {
        "target_entity": "Rating"
      }
    },
    "amenityFeature": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "amenityFeature",
      "title": {
        "en": "Amenity Feature",
        "pt": "Funcionalidade de Amenidade",
        "es": "Característica de Amenidad",
        "it": "Caratteristica di Servizio",
        "de": "Ausstattungsmerkmal",
        "fr": "Caractéristique des Commodités"
      },
      "description": {
        "en": "An amenity feature (e.g. a characteristic or service) of the Accommodation. This generic property does not make a statement about whether the feature is included in an offer for the main accommodation or available at extra costs.",
        "pt": "Uma funcionalidade de amenidade (por exemplo, uma característica ou serviço) do Alojamento. Esta propriedade genérica não faz uma declaração sobre se a funcionalidade está incluída numa oferta para o alojamento principal ou disponível a custos adicionais.",
        "es": "Una característica de amenidad (por ejemplo, una característica o servicio) del Alojamiento. Esta propiedad genérica no indica si la característica está incluida en una oferta para el alojamiento principal o disponible con costes adicionales.",
        "it": "Una caratteristica di servizio (ad esempio, una caratteristica o un servizio) dell'alloggio. Questa proprietà generica non indica se la caratteristica è inclusa in un'offerta per l'alloggio principale o disponibile a costi aggiuntivi.",
        "de": "Ein Ausstattungsmerkmal (z.B. eine Eigenschaft oder Dienstleistung) der Unterkunft. Diese generische Eigenschaft macht keine Aussage darüber, ob das Merkmal in einem Angebot für die Hauptunterkunft enthalten oder zu zusätzlichen Kosten verfügbar ist.",
        "fr": "Une caractéristique d'agrément (par exemple, une particularité ou un service) de l'hébergement. Cette propriété générique n'indique pas si la caractéristique est incluse dans une offre pour l'hébergement principal ou disponible moyennant des coûts supplémentaires."
      },
      "pointer": {
        "target_entity": "LocationFeatureSpecification"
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
    "availableLanguage": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "availableLanguage",
      "title": {
        "en": "Available Language",
        "pt": "Idioma Disponível",
        "es": "Idioma Disponible",
        "it": "Lingua Disponibile",
        "de": "Verfügbare Sprache",
        "fr": "Langue Disponible"
      },
      "description": {
        "en": "A language someone may use with or at the item, service or place. Please use one of the language codes from the IETF BCP 47 standard.",
        "pt": "Um idioma que alguém pode usar com ou no item, serviço ou local. Por favor, use um dos códigos de idioma do padrão IETF BCP 47.",
        "es": "Un idioma que alguien puede usar con o en el ítem, servicio o lugar. Por favor, use uno de los códigos de idioma del estándar IETF BCP 47.",
        "it": "Una lingua che qualcuno può usare con o per l'articolo, il servizio o il luogo. Si prega di utilizzare uno dei codici lingua dello standard IETF BCP 47.",
        "de": "Eine Sprache, die jemand mit oder bei dem Artikel, Dienst oder Ort verwenden kann. Bitte verwenden Sie einen der Sprachcodes aus dem IETF BCP 47 Standard.",
        "fr": "Une langue que quelqu'un peut utiliser avec ou à propos de l'article, du service ou du lieu. Veuillez utiliser l'un des codes de langue de la norme IETF BCP 47."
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

export const SCHEMA_BED_AND_BREAKFAST_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BedAndBreakfast",
  "title": {
    "en": "Bed And Breakfast",
    "pt": "Pensão",
    "es": "Alojamiento y Desayuno",
    "it": "Bed and Breakfast",
    "de": "Bed & Breakfast",
    "fr": "Chambre d'Hôtes"
  },
  "description": {
    "pt": "Estabelecimento de alojamento de pequena dimensão que oferece dormida e pequeno-almoço."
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
            "counterpart_entity": "LodgingBusiness",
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

export const SCHEMA_CAMPGROUND_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Campground",
  "title": {
    "en": "Campground",
    "pt": "Parque de Campismo",
    "es": "Camping",
    "it": "Campeggio",
    "de": "Campingplatz",
    "fr": "Camping"
  },
  "description": {
    "pt": "Parque de campismo preparado para receber tendas, caravanas e campistas."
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
            "counterpart_entity": "LodgingBusiness",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "CivicStructure",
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

export const SCHEMA_HOSTEL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Hostel",
  "title": {
    "en": "Hostel",
    "pt": "Pousada",
    "es": "Albergue",
    "it": "Ostello",
    "de": "Hostel",
    "fr": "Auberge de Jeunesse"
  },
  "description": {
    "pt": "Albergue ou hostel que oferece alojamento económico, frequentemente com dormitórios partilhados."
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
            "counterpart_entity": "LodgingBusiness",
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

export const SCHEMA_HOTEL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Hotel",
  "title": {
    "en": "Hotel",
    "pt": "Hotel",
    "es": "Hotel",
    "it": "Hotel",
    "de": "Hotel",
    "fr": "Hôtel"
  },
  "description": {
    "pt": "Estabelecimento hoteleiro que disponibiliza quartos e serviços de hospitalidade."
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
            "counterpart_entity": "LodgingBusiness",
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

export const SCHEMA_MOTEL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Motel",
  "title": {
    "en": "Motel",
    "pt": "Motel",
    "es": "Motel",
    "it": "Motel",
    "de": "Motel",
    "fr": "Motel"
  },
  "description": {
    "pt": "Estabelecimento de alojamento rodoviário com acesso direto aos quartos a partir do estacionamento."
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
            "counterpart_entity": "LodgingBusiness",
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

export const SCHEMA_RESORT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Resort",
  "title": {
    "en": "Resort",
    "pt": "Resort",
    "es": "Resort",
    "it": "Resort",
    "de": "Resort",
    "fr": "Centre de Vacances"
  },
  "description": {
    "pt": "Estância turística que combina alojamento com lazer, restauração e atividades recreativas."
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
            "counterpart_entity": "LodgingBusiness",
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
            "counterpart_entity": "SkiResort",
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

export const SCHEMA_SKI_RESORT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SkiResort",
  "title": {
    "en": "Ski Resort",
    "pt": "Estância de Esqui",
    "es": "Estación de Esquí",
    "it": "Stazione Sciistica",
    "de": "Skigebiet",
    "fr": "Station de Ski"
  },
  "description": {
    "pt": "Estância de esqui equipada com pistas, teleféricos e alojamento para desportos de neve."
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
            "counterpart_entity": "Resort",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "SportsActivityLocation",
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

export const SCHEMA_VACATION_RENTAL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "VacationRental",
  "title": {
    "en": "Vacation Rental",
    "pt": "Aluguer de Férias",
    "es": "Alquiler Vacacional",
    "it": "Casa Vacanze",
    "de": "Ferienwohnung",
    "fr": "Location de Vacances"
  },
  "description": {
    "pt": "Alojamento turístico de curta duração arrendado para férias."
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
            "counterpart_entity": "LodgingBusiness",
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

export const SCHEMA_MEDICAL_BUSINESS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalBusiness",
  "title": {
    "en": "Medical Business",
    "pt": "Negócio Médico",
    "es": "Negocio Médico",
    "it": "Attività Medica",
    "de": "Medizinisches Geschäft",
    "fr": "Entreprise Médicale"
  },
  "description": {
    "pt": "Negócio local que presta serviços médicos ou de cuidados de saúde."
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
            "counterpart_entity": "LocalBusiness",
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
            "counterpart_entity": "Dentist",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalClinic",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Optician",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Pharmacy",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Physician",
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

export const SCHEMA_MEDICAL_CLINIC_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalClinic",
  "title": {
    "en": "Medical Clinic",
    "pt": "Clínica Médica",
    "es": "Clínica Médica",
    "it": "Clinica Medica",
    "de": "Medizinische Klinik",
    "fr": "Clinique Médicale"
  },
  "description": {
    "pt": "Clínica médica equipada para consultas, exames e cuidados ambulatórios."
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
            "counterpart_entity": "MedicalBusiness",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "MedicalOrganization",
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
            "counterpart_entity": "CovidTestingFacility",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "availableService": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "availableService",
      "title": {
        "en": "Available Service",
        "pt": "Serviço Disponível",
        "es": "Servicio disponible",
        "it": "Servizio disponibile",
        "de": "Verfügbarer Dienst",
        "fr": "Service disponible"
      },
      "description": {
        "en": "A medical service available from this provider.",
        "pt": "Um serviço médico disponível deste provedor.",
        "es": "Un servicio médico disponible de este proveedor.",
        "it": "Un servizio medico disponibile da questo fornitore.",
        "de": "Ein medizinischer Service, der von diesem Anbieter zur Verfügung steht.",
        "fr": "Un service médical disponible auprès de ce prestataire."
      },
      "pointer": {
        "target_entity": [
          "MedicalProcedure",
          "MedicalTest",
          "MedicalTherapy"
        ]
      }
    },
    "medicalSpecialty": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "medicalSpecialty",
      "title": {
        "en": "Medical Specialty",
        "pt": "Especialidade Médica",
        "es": "Especialidad médica",
        "it": "Specialità medica",
        "de": "Medizinische Spezialität",
        "fr": "Spécialité médicale"
      },
      "description": {
        "en": "A medical specialty of the provider.",
        "pt": "Uma especialidade médica do provedor.",
        "es": "Una especialidad médica del proveedor.",
        "it": "Una specialità medica del fornitore.",
        "de": "Eine medizinische Spezialität des Anbieters.",
        "fr": "Une spécialité médicale du prestataire."
      },
      "pointer": {
        "target_entity": "MedicalSpecialty"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_COVID_TESTING_FACILITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CovidTestingFacility",
  "title": {
    "en": "Covid Testing Facility",
    "pt": "Instalação de Teste de COVID",
    "es": "Instalación de Pruebas de COVID",
    "it": "Struttura per test COVID",
    "de": "COVID-Testeinrichtung",
    "fr": "Installation de test COVID"
  },
  "description": {
    "pt": "Instalação médica destinada à realização de testes de diagnóstico da COVID-19."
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
            "counterpart_entity": "MedicalClinic",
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

export const SCHEMA_OPTICIAN_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Optician",
  "title": {
    "en": "Optician",
    "pt": "Ótico",
    "es": "Óptico",
    "it": "Ottico",
    "de": "Optiker",
    "fr": "Opticien"
  },
  "description": {
    "pt": "Estabelecimento ótico especializado em óculos graduados, lentes de contacto e cuidados visuais."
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
            "counterpart_entity": "MedicalBusiness",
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

export const SCHEMA_PHARMACY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Pharmacy",
  "title": {
    "en": "Pharmacy",
    "pt": "Farmácia",
    "es": "Farmacia",
    "it": "Farmacia",
    "de": "Apotheke",
    "fr": "Pharmacie"
  },
  "description": {
    "pt": "Farmácia autorizada a dispensar medicamentos, produtos de saúde e aconselhamento farmacêutico."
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
            "counterpart_entity": "MedicalBusiness",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "MedicalOrganization",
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

export const SCHEMA_PHYSICIAN_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Physician",
  "title": {
    "en": "Physician",
    "pt": "Médico",
    "es": "Médico",
    "it": "Medico",
    "de": "Arzt",
    "fr": "Médecin"
  },
  "description": {
    "pt": "Profissional ou entidade médica habilitada a prestar cuidados clínicos."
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
            "counterpart_entity": "MedicalBusiness",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "MedicalOrganization",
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
            "counterpart_entity": "IndividualPhysician",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PhysiciansOffice",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "usNPI": {
      "attribute_kind": [
        "text"
      ],
      "name": "usNPI",
      "title": {
        "en": "Us N P I",
        "pt": "US NPI",
        "es": "US NPI",
        "it": "US NPI",
        "de": "US NPI",
        "fr": "US NPI"
      },
      "description": {
        "en": "A National Provider Identifier (NPI) is a unique 10-digit identification number issued to health care providers in the United States by the Centers for Medicare and Medicaid Services.",
        "pt": "Um National Provider Identifier (NPI) é um número de identificação exclusivo de 10 dígitos emitido para profissionais de saúde nos Estados Unidos pelos Centers for Medicare and Medicaid Services.",
        "es": "Un National Provider Identifier (NPI) es un número de identificación único de 10 dígitos emitido a proveedores de atención médica en los Estados Unidos por los Centers for Medicare and Medicaid Services.",
        "it": "Un National Provider Identifier (NPI) è un numero di identificazione univoco di 10 cifre rilasciato agli operatori sanitari negli Stati Uniti dai Centers for Medicare and Medicaid Services.",
        "de": "Eine National Provider Identifier (NPI) ist eine eindeutige 10-stellige Identifikationsnummer, die von den Centers for Medicare and Medicaid Services an Gesundheitsdienstleister in den Vereinigten Staaten vergeben wird.",
        "fr": "Un National Provider Identifier (NPI) est un numéro d'identification unique à 10 chiffres délivré aux professionnels de santé aux États-Unis par les Centers for Medicare and Medicaid Services."
      }
    },
    "availableService": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "availableService",
      "title": {
        "en": "Available Service",
        "pt": "Serviço Disponível",
        "es": "Servicio disponible",
        "it": "Servizio disponibile",
        "de": "Verfügbarer Dienst",
        "fr": "Service disponible"
      },
      "description": {
        "en": "A medical service available from this provider.",
        "pt": "Um serviço médico disponível deste provedor.",
        "es": "Un servicio médico disponible de este proveedor.",
        "it": "Un servizio medico disponibile da questo fornitore.",
        "de": "Ein medizinischer Service, der von diesem Anbieter zur Verfügung steht.",
        "fr": "Un service médical disponible auprès de ce prestataire."
      },
      "pointer": {
        "target_entity": [
          "MedicalProcedure",
          "MedicalTest",
          "MedicalTherapy"
        ]
      }
    },
    "hospitalAffiliation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hospitalAffiliation",
      "title": {
        "en": "Hospital Affiliation",
        "pt": "Filiação Hospitalar",
        "es": "Afiliación Hospitalaria",
        "it": "Affiliazione Ospedaliera",
        "de": "Krankenhauszugehörigkeit",
        "fr": "Affiliation hospitalière"
      },
      "description": {
        "en": "A hospital with which the physician or office is affiliated.",
        "pt": "Um hospital ao qual o médico ou consultório está afiliado.",
        "es": "Un hospital al que está afiliado el médico o la consulta.",
        "it": "Un ospedale a cui il medico o l'ufficio sono affiliati.",
        "de": "Ein Krankenhaus, mit dem der Arzt oder die Praxis verbunden ist.",
        "fr": "Un hôpital auquel le médecin ou le cabinet est affilié."
      },
      "pointer": {
        "target_entity": "Hospital"
      }
    },
    "medicalSpecialty": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "medicalSpecialty",
      "title": {
        "en": "Medical Specialty",
        "pt": "Especialidade Médica",
        "es": "Especialidad médica",
        "it": "Specialità medica",
        "de": "Medizinische Spezialität",
        "fr": "Spécialité médicale"
      },
      "description": {
        "en": "A medical specialty of the provider.",
        "pt": "Uma especialidade médica do provedor.",
        "es": "Una especialidad médica del proveedor.",
        "it": "Una specialità medica del fornitore.",
        "de": "Eine medizinische Spezialität des Anbieters.",
        "fr": "Une spécialité médicale du prestataire."
      },
      "pointer": {
        "target_entity": "MedicalSpecialty"
      }
    },
    "occupationalCategory": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "occupationalCategory",
      "title": {
        "en": "Occupational Category",
        "pt": "Categoria Ocupacional",
        "es": "Categoría Ocupacional",
        "it": "Categoria Professionale",
        "de": "Berufskategorie",
        "fr": "Catégorie Professionnelle"
      },
      "description": {
        "en": "A category describing the job, preferably using a term from a taxonomy such as BLS O*NET-SOC, ISCO-08 or similar, with the property repeated for each applicable value. Ideally the taxonomy should be identified, and both the textual label and formal code for the category should be provided. Note: for historical reasons, any textual label and formal code provided as a literal may be assumed to be from O*NET-SOC.",
        "pt": "Uma categoria que descreve o trabalho, de preferência usando um termo de uma taxonomia como BLS O*NET-SOC, ISCO-08 ou similar, com a propriedade repetida para cada valor aplicável. Idealmente, a taxonomia deve ser identificada, e tanto o rótulo textual quanto o código formal para a categoria devem ser fornecidos. Nota: por razões históricas, qualquer rótulo textual e código formal fornecido como um literal pode ser presumido como sendo de O*NET-SOC.",
        "es": "Una categoría que describe el trabajo, preferiblemente utilizando un término de una taxonomía como BLS O*NET-SOC, ISCO-08 o similar, con la propiedad repetida para cada valor aplicable. Idealmente, la taxonomía debe identificarse y se deben proporcionar tanto la etiqueta textual como el código formal para la categoría. Nota: por razones históricas, cualquier etiqueta textual y código formal proporcionado como literal puede presumirse que proviene de O*NET-SOC.",
        "it": "Una categoria che descrive il lavoro, preferibilmente utilizzando un termine da una tassonomia come BLS O*NET-SOC, ISCO-08 o simile, con la proprietà ripetuta per ogni valore applicabile. Idealmente la tassonomia dovrebbe essere identificata, e sia l'etichetta testuale che il codice formale per la categoria dovrebbero essere forniti. Nota: per ragioni storiche, qualsiasi etichetta testuale e codice formale forniti come letterale possono essere presunti provenire da O*NET-SOC.",
        "de": "Eine Kategorie, die den Beruf beschreibt, vorzugsweise unter Verwendung eines Begriffs aus einer Taxonomie wie BLS O*NET-SOC, ISCO-08 oder ähnlichem, wobei die Eigenschaft für jeden zutreffenden Wert wiederholt wird. Idealerweise sollte die Taxonomie identifiziert und sowohl das Textetikett als auch der formale Code für die Kategorie angegeben werden. Hinweis: Aus historischen Gründen kann davon ausgegangen werden, dass jeder als Literal angegebene Textbezeichnung und formale Code von O*NET-SOC stammt.",
        "fr": "Une catégorie décrivant le poste, de préférence en utilisant un terme d'une taxonomie telle que BLS O*NET-SOC, ISCO-08 ou similaire, la propriété étant répétée pour chaque valeur applicable. Idéalement, la taxonomie devrait être identifiée, et l'étiquette textuelle ainsi que le code formel de la catégorie devraient être fournis. Remarque: pour des raisons historiques, toute étiquette textuelle et tout code formel fournis en tant que littéral peuvent être présumés provenir d'O*NET-SOC."
      },
      "pointer": {
        "target_entity": "CategoryCode"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_INDIVIDUAL_PHYSICIAN_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "IndividualPhysician",
  "title": {
    "en": "Individual Physician",
    "pt": "Médico Individual",
    "es": "Médico Individual",
    "it": "Medico individuale",
    "de": "Einzelner Arzt",
    "fr": "Médecin individuel"
  },
  "description": {
    "pt": "Médico que exerce clínica individualmente fora de uma estrutura coletiva."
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
            "counterpart_entity": "Physician",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "practicesAt": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "practicesAt",
      "title": {
        "en": "Practices At",
        "pt": "Pratica em",
        "es": "Practica en",
        "it": "Pratica presso",
        "de": "Praktiziert bei",
        "fr": "Pratique à"
      },
      "description": {
        "en": "A MedicalOrganization where the IndividualPhysician practices.",
        "pt": "Uma MedicalOrganization onde o IndividualPhysician pratica.",
        "es": "Una MedicalOrganization donde el IndividualPhysician practica.",
        "it": "Un'organizzazione medica presso cui pratica il medico individuale.",
        "de": "Eine medizinische Organisation, in der der einzelne Arzt praktiziert.",
        "fr": "Une organisation médicale où l'IndividualPhysician pratique."
      },
      "pointer": {
        "target_entity": "MedicalOrganization"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PHYSICIANS_OFFICE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PhysiciansOffice",
  "title": {
    "en": "Physicians Office",
    "pt": "Consultório Médico",
    "es": "Consultorio Médico",
    "it": "Studio medico",
    "de": "Arztpraxis",
    "fr": "Cabinet médical"
  },
  "description": {
    "pt": "Consultório médico onde um ou mais médicos realizam atendimento clínico."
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
            "counterpart_entity": "Physician",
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

export const SCHEMA_PROFESSIONAL_SERVICE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ProfessionalService",
  "title": {
    "en": "Professional Service",
    "pt": "Serviço Profissional",
    "es": "Servicio Profesional",
    "it": "Servizio professionale",
    "de": "Professioneller Service",
    "fr": "Service professionnel"
  },
  "description": {
    "pt": "Negócio local que presta serviços especializados de natureza técnica ou profissional."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_RADIO_STATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "RadioStation",
  "title": {
    "en": "Radio Station",
    "pt": "Estação de Rádio",
    "es": "Estación de Radio",
    "it": "Stazione radio",
    "de": "Radiosender",
    "fr": "Station de radio"
  },
  "description": {
    "pt": "Estação emissora dedicada à produção e difusão de programação radiofónica."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_REAL_ESTATE_AGENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "RealEstateAgent",
  "title": {
    "en": "Real Estate Agent",
    "pt": "Agente Imobiliário",
    "es": "Agente Inmobiliario",
    "it": "Agente immobiliare",
    "de": "Immobilienmakler",
    "fr": "Agent immobilier"
  },
  "description": {
    "pt": "Agente ou agência imobiliária dedicada à compra, venda e arrendamento de imóveis."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_RECYCLING_CENTER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "RecyclingCenter",
  "title": {
    "en": "Recycling Center",
    "pt": "Centro de Reciclagem",
    "es": "Centro de Reciclaje",
    "it": "Centro di riciclaggio",
    "de": "Recyclinghof",
    "fr": "Centre de recyclage"
  },
  "description": {
    "pt": "Centro de recolha, triagem e encaminhamento de materiais recicláveis."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_SELF_STORAGE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SelfStorage",
  "title": {
    "en": "Self Storage",
    "pt": "Auto Armazenamento",
    "es": "Auto Almacenamiento",
    "it": "Self Storage",
    "de": "Self Storage",
    "fr": "Self-stockage"
  },
  "description": {
    "pt": "Instalação que disponibiliza espaços individuais de armazenamento em regime de autoarmazenamento."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_SHOPPING_CENTER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ShoppingCenter",
  "title": {
    "en": "Shopping Center",
    "pt": "Centro Comercial",
    "es": "Centro Comercial",
    "it": "Centro Commerciale",
    "de": "Einkaufszentrum",
    "fr": "Centre Commercial"
  },
  "description": {
    "pt": "Centro comercial que reúne diversas lojas, restauração e serviços num mesmo espaço."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_SPORTS_ACTIVITY_LOCATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SportsActivityLocation",
  "title": {
    "en": "Sports Activity Location",
    "pt": "Local de Atividade Desportiva",
    "es": "Lugar de Actividad Deportiva",
    "it": "Luogo di Attività Sportiva",
    "de": "Sportliche Aktivität Location",
    "fr": "Lieu d'Activité Sportive"
  },
  "description": {
    "pt": "Instalação ou local dedicado à prática de atividades e modalidades desportivas."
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
            "counterpart_entity": "LocalBusiness",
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
            "counterpart_entity": "BowlingAlley",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ExerciseGym",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "GolfCourse",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "HealthClub",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PublicSwimmingPool",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SkiResort",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SportsClub",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "StadiumOrArena",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TennisComplex",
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

export const SCHEMA_BOWLING_ALLEY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BowlingAlley",
  "title": {
    "en": "Bowling Alley",
    "pt": "Boliche",
    "es": "Bolera",
    "it": "Bowling",
    "de": "Bowlingbahn",
    "fr": "Bowling"
  },
  "description": {
    "pt": "Estabelecimento equipado com pistas para a prática de bowling."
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
            "counterpart_entity": "SportsActivityLocation",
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

export const SCHEMA_EXERCISE_GYM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ExerciseGym",
  "title": {
    "en": "Exercise Gym",
    "pt": "Academia",
    "es": "Gimnasio",
    "it": "Palestra",
    "de": "Fitnessstudio",
    "fr": "Salle de Sport"
  },
  "description": {
    "pt": "Ginásio ou academia equipada para treino físico e musculação."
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
            "counterpart_entity": "SportsActivityLocation",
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

export const SCHEMA_GOLF_COURSE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "GolfCourse",
  "title": {
    "en": "Golf Course",
    "pt": "Campo de Golfe",
    "es": "Campo de Golf",
    "it": "Campo da Golf",
    "de": "Golfplatz",
    "fr": "Terrain de Golf"
  },
  "description": {
    "pt": "Campo equipado para a prática de golfe."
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
            "counterpart_entity": "SportsActivityLocation",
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

export const SCHEMA_PUBLIC_SWIMMING_POOL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PublicSwimmingPool",
  "title": {
    "en": "Public Swimming Pool",
    "pt": "Piscina Pública",
    "es": "Piscina Pública",
    "it": "Piscina Pubblica",
    "de": "Öffentliches Schwimmbad",
    "fr": "Piscine Publique"
  },
  "description": {
    "pt": "Piscina aberta ao público para natação, lazer ou treino desportivo."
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
            "counterpart_entity": "SportsActivityLocation",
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

export const SCHEMA_SPORTS_CLUB_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SportsClub",
  "title": {
    "en": "Sports Club",
    "pt": "Clube Desportivo",
    "es": "Club Deportivo",
    "it": "Club Sportivo",
    "de": "Sportverein",
    "fr": "Club de Sport"
  },
  "description": {
    "pt": "Clube ou associação dedicada à prática, formação e competição desportiva."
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
            "counterpart_entity": "SportsActivityLocation",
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

export const SCHEMA_STADIUM_OR_ARENA_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "StadiumOrArena",
  "title": {
    "en": "Stadium Or Arena",
    "pt": "Estádio ou Arena",
    "es": "Estadio o Arena",
    "it": "Stadio o Arena",
    "de": "Stadion oder Arena",
    "fr": "Stade ou Arène"
  },
  "description": {
    "pt": "Estádio ou arena construída para acolher grandes eventos desportivos ou espetáculos."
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
            "counterpart_entity": "SportsActivityLocation",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "CivicStructure",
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

export const SCHEMA_TENNIS_COMPLEX_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TennisComplex",
  "title": {
    "en": "Tennis Complex",
    "pt": "Complexo de Tênis",
    "es": "Complejo de Tenis",
    "it": "Complesso di Tennis",
    "de": "Tennisanlage",
    "fr": "Complexe de Tennis"
  },
  "description": {
    "pt": "Complexo desportivo equipado com vários campos para a prática de ténis."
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
            "counterpart_entity": "SportsActivityLocation",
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

export const SCHEMA_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Store",
  "title": {
    "en": "Store",
    "pt": "Loja",
    "es": "Tienda",
    "it": "Negozio",
    "de": "Geschäft",
    "fr": "Magasin"
  },
  "description": {
    "pt": "Estabelecimento comercial de venda a retalho de bens ao público."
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
            "counterpart_entity": "LocalBusiness",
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
            "counterpart_entity": "AutoPartsStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "BikeStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "BookStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ClothingStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ComputerStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ConvenienceStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DepartmentStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ElectronicsStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Florist",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "FurnitureStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "GardenStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "GroceryStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "HardwareStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "HobbyShop",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "HomeGoodsStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "JewelryStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LiquorStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MensClothingStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MobilePhoneStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MovieRentalStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MusicStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "OfficeEquipmentStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "OutletStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PawnShop",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PetStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ShoeStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SportingGoodsStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TireShop",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ToyStore",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "WholesaleStore",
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

export const SCHEMA_BIKE_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BikeStore",
  "title": {
    "en": "Bike Store",
    "pt": "Loja de Bicicletas",
    "es": "Tienda de Bicicletas",
    "it": "Negozio di Biciclette",
    "de": "Fahrradladen",
    "fr": "Magasin de Vélos"
  },
  "description": {
    "pt": "Loja especializada na venda e manutenção de bicicletas e acessórios."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_BOOK_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BookStore",
  "title": {
    "en": "Book Store",
    "pt": "Livraria",
    "es": "Librería",
    "it": "Libreria",
    "de": "Buchhandlung",
    "fr": "Librairie"
  },
  "description": {
    "pt": "Livraria dedicada à venda de livros e publicações."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_CLOTHING_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ClothingStore",
  "title": {
    "en": "Clothing Store",
    "pt": "Loja de Roupas",
    "es": "Tienda de Ropa",
    "it": "Negozio di Abbigliamento",
    "de": "Bekleidungsgeschäft",
    "fr": "Magasin de Vêtements"
  },
  "description": {
    "pt": "Loja dedicada à venda de vestuário e acessórios de moda."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_COMPUTER_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ComputerStore",
  "title": {
    "en": "Computer Store",
    "pt": "Loja de Informática",
    "es": "Tienda de Computadoras",
    "it": "Negozio di Computer",
    "de": "Computerladen",
    "fr": "Magasin d'Informatique"
  },
  "description": {
    "pt": "Loja especializada na venda de computadores, componentes e equipamentos informáticos."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_CONVENIENCE_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ConvenienceStore",
  "title": {
    "en": "Convenience Store",
    "pt": "Loja de Conveniência",
    "es": "Tienda de Conveniencia",
    "it": "Minimarket",
    "de": "Convenience Store",
    "fr": "Supérette"
  },
  "description": {
    "pt": "Loja de conveniência de proximidade com produtos essenciais e horário alargado."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_DEPARTMENT_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DepartmentStore",
  "title": {
    "en": "Department Store",
    "pt": "Loja de Departamentos",
    "es": "Grandes Almacenes",
    "it": "Grandi Magazzini",
    "de": "Kaufhaus",
    "fr": "Grand Magasin"
  },
  "description": {
    "pt": "Grande armazém comercial organizado em vários departamentos de produtos distintos."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_ELECTRONICS_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ElectronicsStore",
  "title": {
    "en": "Electronics Store",
    "pt": "Loja de Eletrônicos",
    "es": "Tienda de Electrónica",
    "it": "Negozio di Elettronica",
    "de": "Elektronikfachgeschäft",
    "fr": "Magasin d'Électronique"
  },
  "description": {
    "pt": "Loja dedicada à venda de equipamentos eletrónicos de consumo."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_FLORIST_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Florist",
  "title": {
    "en": "Florist",
    "pt": "Florista",
    "es": "Floristería",
    "it": "Fiorista",
    "de": "Blumenladen",
    "fr": "Fleuriste"
  },
  "description": {
    "pt": "Florista dedicada à venda de flores, arranjos florais e plantas ornamentais."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_FURNITURE_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "FurnitureStore",
  "title": {
    "en": "Furniture Store",
    "pt": "Loja de Móveis",
    "es": "Tienda de Muebles",
    "it": "Negozio di Mobili",
    "de": "Möbelgeschäft",
    "fr": "Magasin de Meubles"
  },
  "description": {
    "pt": "Loja dedicada à venda de mobiliário e artigos de decoração."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_GARDEN_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "GardenStore",
  "title": {
    "en": "Garden Store",
    "pt": "Loja de Jardinagem",
    "es": "Tienda de Jardinería",
    "it": "Negozio di Giardinaggio",
    "de": "Gartengeschäft",
    "fr": "Jardinerie"
  },
  "description": {
    "pt": "Loja ou centro de jardinagem que vende plantas, sementes e utensílios de jardim."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_GROCERY_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "GroceryStore",
  "title": {
    "en": "Grocery Store",
    "pt": "Supermercado",
    "es": "Supermercado",
    "it": "Negozio di Alimentari",
    "de": "Lebensmittelgeschäft",
    "fr": "Épicerie"
  },
  "description": {
    "pt": "Mercearia ou supermercado dedicado à venda de produtos alimentares e de consumo diário."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_HARDWARE_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "HardwareStore",
  "title": {
    "en": "Hardware Store",
    "pt": "Loja de Ferragens",
    "es": "Ferretería",
    "it": "Ferramenta",
    "de": "Baumarkt",
    "fr": "Quincaillerie"
  },
  "description": {
    "pt": "Loja de ferragens, ferramentas e materiais de bricolage."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_HOBBY_SHOP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "HobbyShop",
  "title": {
    "en": "Hobby Shop",
    "pt": "Loja de Hobbies",
    "es": "Tienda de Hobbies",
    "it": "Negozio di Hobbies",
    "de": "Hobbyladen",
    "fr": "Magasin de Hobbies"
  },
  "description": {
    "pt": "Loja especializada em artigos para passatempos, modelismo, artesanato ou colecionismo."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_HOME_GOODS_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "HomeGoodsStore",
  "title": {
    "en": "Home Goods Store",
    "pt": "Loja de Artigos para Casa",
    "es": "Tienda de Artículos para el Hogar",
    "it": "Negozio di Articoli per la Casa",
    "de": "Haushaltswarengeschäft",
    "fr": "Magasin d'Articles pour la Maison"
  },
  "description": {
    "pt": "Loja de artigos para o lar, utensílios domésticos e decoração."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_JEWELRY_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "JewelryStore",
  "title": {
    "en": "Jewelry Store",
    "pt": "Joalheria",
    "es": "Joyería",
    "it": "Gioielleria",
    "de": "Juweliergeschäft",
    "fr": "Bijouterie"
  },
  "description": {
    "pt": "Joalharia ou ourivesaria dedicada à venda de joias, relógios e artigos preciosos."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_LIQUOR_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LiquorStore",
  "title": {
    "en": "Liquor Store",
    "pt": "Loja de Bebidas",
    "es": "Licorería",
    "it": "Negozio di Liquori",
    "de": "Spirituosengeschäft",
    "fr": "Magasin d'Alcool"
  },
  "description": {
    "pt": "Garrafeira ou loja especializada na venda de bebidas alcoólicas."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_MENS_CLOTHING_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MensClothingStore",
  "title": {
    "en": "Mens Clothing Store",
    "pt": "Loja de Roupas Masculinas",
    "es": "Tienda de Ropa de Hombre",
    "it": "Negozio di Abbigliamento Uomo",
    "de": "Herrenbekleidungsgeschäft",
    "fr": "Magasin de Vêtements pour Hommes"
  },
  "description": {
    "pt": "Loja especializada em vestuário e acessórios masculinos."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_MOBILE_PHONE_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MobilePhoneStore",
  "title": {
    "en": "Mobile Phone Store",
    "pt": "Loja de Celulares",
    "es": "Tienda de Teléfonos Móviles",
    "it": "Negozio di Telefoni Cellulari",
    "de": "Handyladen",
    "fr": "Magasin de Téléphones Portables"
  },
  "description": {
    "pt": "Loja especializada na venda de telemóveis, smartphones e acessórios móveis."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_MOVIE_RENTAL_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MovieRentalStore",
  "title": {
    "en": "Movie Rental Store",
    "pt": "Locadora de Filmes",
    "es": "Tienda de Alquiler de Películas",
    "it": "Negozio di Noleggio Film",
    "de": "Videothek",
    "fr": "Magasin de Location de Films"
  },
  "description": {
    "pt": "Loja dedicada ao aluguer de filmes e suportes audiovisuais."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_MUSIC_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MusicStore",
  "title": {
    "en": "Music Store",
    "pt": "Loja de Música",
    "es": "Tienda de Música",
    "it": "Negozio di Musica",
    "de": "Musikgeschäft",
    "fr": "Magasin de Musique"
  },
  "description": {
    "pt": "Loja especializada na venda de instrumentos musicais, partituras ou gravações."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_OFFICE_EQUIPMENT_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "OfficeEquipmentStore",
  "title": {
    "en": "Office Equipment Store",
    "pt": "Loja de Material de Escritório",
    "es": "Tienda de Material de Oficina",
    "it": "Negozio di Forniture per Ufficio",
    "de": "Büroausrüstungsladen",
    "fr": "Magasin de Fournitures de Bureau"
  },
  "description": {
    "pt": "Loja especializada em mobiliário, papelaria e equipamento de escritório."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_OUTLET_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "OutletStore",
  "title": {
    "en": "Outlet Store",
    "pt": "Outlet",
    "es": "Outlet",
    "it": "Outlet",
    "de": "Outlet",
    "fr": "Magasin d'Usine"
  },
  "description": {
    "pt": "Loja outlet dedicada à venda de produtos de marca ou excedentes a preços reduzidos."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_PAWN_SHOP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PawnShop",
  "title": {
    "en": "Pawn Shop",
    "pt": "Loja de Penhores",
    "es": "Casa de Empeños",
    "it": "Banco dei Pegni",
    "de": "Pfandhaus",
    "fr": "Prêteur sur Gages"
  },
  "description": {
    "pt": "Casa de penhores que concede empréstimos garantidos por bens ou comercializa artigos usados."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_PET_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PetStore",
  "title": {
    "en": "Pet Store",
    "pt": "Loja de Animais",
    "es": "Tienda de Mascotas",
    "it": "Negozio di Animali Domestici",
    "de": "Tierhandlung",
    "fr": "Animalerie"
  },
  "description": {
    "pt": "Loja especializada em produtos, alimentos e acessórios para animais de estimação."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_SHOE_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ShoeStore",
  "title": {
    "en": "Shoe Store",
    "pt": "Sapataria",
    "es": "Zapatería",
    "it": "Negozio di Scarpe",
    "de": "Schuhgeschäft",
    "fr": "Magasin de Chaussures"
  },
  "description": {
    "pt": "Sapataria dedicada à venda de calçado."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_SPORTING_GOODS_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SportingGoodsStore",
  "title": {
    "en": "Sporting Goods Store",
    "pt": "Loja de Artigos Desportivos",
    "es": "Tienda de Artículos Deportivos",
    "it": "Negozio di Articoli Sportivi",
    "de": "Sportgeschäft",
    "fr": "Magasin d'Articles de Sport"
  },
  "description": {
    "pt": "Loja especializada em equipamento, vestuário e artigos para prática desportiva."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_TIRE_SHOP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TireShop",
  "title": {
    "en": "Tire Shop",
    "pt": "Oficina de Pneus",
    "es": "Tienda de Neumáticos",
    "it": "Officina Pneumatici",
    "de": "Reifenhandel",
    "fr": "Magasin de Pneus"
  },
  "description": {
    "pt": "Oficina ou loja especializada na venda, montagem e reparação de pneus."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_TOY_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ToyStore",
  "title": {
    "en": "Toy Store",
    "pt": "Loja de Brinquedos",
    "es": "Juguetería",
    "it": "Negozio di Giocattoli",
    "de": "Spielzeugladen",
    "fr": "Magasin de Jouets"
  },
  "description": {
    "pt": "Loja especializada na venda de brinquedos e jogos infantis."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_WHOLESALE_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "WholesaleStore",
  "title": {
    "en": "Wholesale Store",
    "pt": "Atacadista",
    "es": "Mayorista",
    "it": "Grossista",
    "de": "Großhandel",
    "fr": "Grossiste"
  },
  "description": {
    "pt": "Estabelecimento grossista dedicado à venda de mercadorias em grandes quantidades."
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
            "counterpart_entity": "Store",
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

export const SCHEMA_TELEVISION_STATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TelevisionStation",
  "title": {
    "en": "Television Station",
    "pt": "Estação de Televisão",
    "es": "Estación de Televisión",
    "it": "Stazione Televisiva",
    "de": "Fernsehsender",
    "fr": "Chaîne de Télévision"
  },
  "description": {
    "pt": "Estação emissora dedicada à produção e transmissão de programação televisiva."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_TOURIST_INFORMATION_CENTER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TouristInformationCenter",
  "title": {
    "en": "Tourist Information Center",
    "pt": "Centro de Informações Turísticas",
    "es": "Centro de Información Turística",
    "it": "Centro Informazioni Turistiche",
    "de": "Touristeninformation",
    "fr": "Office de Tourisme"
  },
  "description": {
    "pt": "Posto de turismo que fornece informações, mapas e apoio a visitantes."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_TRAVEL_AGENCY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TravelAgency",
  "title": {
    "en": "Travel Agency",
    "pt": "Agência de Viagens",
    "es": "Agencia de Viajes",
    "it": "Agenzia di Viaggi",
    "de": "Reisebüro",
    "fr": "Agence de Voyages"
  },
  "description": {
    "pt": "Agência de viagens que organiza reservas, pacotes turísticos e deslocações."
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
            "counterpart_entity": "LocalBusiness",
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

export const SCHEMA_MEDICAL_ORGANIZATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalOrganization",
  "title": {
    "en": "Medical Organization",
    "pt": "Organização Médica",
    "es": "Organización Médica",
    "it": "Organizzazione Medica",
    "de": "Medizinische Organisation",
    "fr": "Organisation Médicale"
  },
  "description": {
    "pt": "Organização dedicada à prestação de cuidados de saúde, investigação clínica ou serviços médicos."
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
            "counterpart_entity": "Organization",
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
            "counterpart_entity": "Dentist",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DiagnosticLab",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Hospital",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalClinic",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Pharmacy",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Physician",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "VeterinaryCare",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "healthPlanNetworkId": {
      "attribute_kind": [
        "text"
      ],
      "name": "healthPlanNetworkId",
      "title": {
        "en": "Health Plan Network Id",
        "pt": "ID da Rede do Plano de Saúde",
        "es": "ID de la Red del Plan de Salud",
        "it": "ID Rete del Piano Sanitario",
        "de": "Netzwerk-ID des Krankenversicherungsplans",
        "fr": "ID Réseau Plan de Santé"
      },
      "description": {
        "en": "Name or unique ID of network. (Networks are often reused across different insurance plans.).",
        "pt": "Nome ou ID único da rede. (As redes são frequentemente reutilizadas em diferentes planos de seguro.).",
        "es": "Nombre o ID único de la red. (Las redes a menudo se reutilizan en diferentes planes de seguro).",
        "it": "Nome o ID univoco della rete. (Le reti vengono spesso riutilizzate in diversi piani assicurativi.).",
        "de": "Name oder eindeutige ID des Netzwerks. (Netzwerke werden häufig in verschiedenen Versicherungsplänen wiederverwendet.).",
        "fr": "Nom ou ID unique du réseau. (Les réseaux sont souvent réutilisés pour différents plans d'assurance.)."
      }
    },
    "isAcceptingNewPatients": {
      "attribute_kind": [
        "checkbox"
      ],
      "name": "isAcceptingNewPatients",
      "title": {
        "en": "Is Accepting New Patients",
        "pt": "Está Aceitando Novos Pacientes",
        "es": "Está Aceptando Nuevos Pacientes",
        "it": "Sta Accettando Nuovi Pazienti",
        "de": "Nimmt neue Patienten auf",
        "fr": "Accepte de nouveaux patients"
      },
      "description": {
        "en": "Whether the provider is accepting new patients.",
        "pt": "Se o provedor está aceitando novos pacientes.",
        "es": "Si el proveedor está aceptando nuevos pacientes.",
        "it": "Se il fornitore sta accettando nuovi pazienti.",
        "de": "Ob der Anbieter neue Patienten aufnimmt.",
        "fr": "Si le prestataire accepte de nouveaux patients."
      }
    },
    "medicalSpecialty": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "medicalSpecialty",
      "title": {
        "en": "Medical Specialty",
        "pt": "Especialidade Médica",
        "es": "Especialidad médica",
        "it": "Specialità medica",
        "de": "Medizinische Spezialität",
        "fr": "Spécialité médicale"
      },
      "description": {
        "en": "A medical specialty of the provider.",
        "pt": "Uma especialidade médica do provedor.",
        "es": "Una especialidad médica del proveedor.",
        "it": "Una specialità medica del fornitore.",
        "de": "Eine medizinische Spezialität des Anbieters.",
        "fr": "Une spécialité médicale du prestataire."
      },
      "pointer": {
        "target_entity": "MedicalSpecialty"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DIAGNOSTIC_LAB_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DiagnosticLab",
  "title": {
    "en": "Diagnostic Lab",
    "pt": "Laboratório de Diagnóstico",
    "es": "Laboratorio de Diagnóstico",
    "it": "Laboratorio Diagnostico",
    "de": "Diagnoselabor",
    "fr": "Laboratoire de Diagnostic"
  },
  "description": {
    "pt": "Laboratório clínico especializado na realização de análises e exames de diagnóstico."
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
            "counterpart_entity": "MedicalOrganization",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "availableTest": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "availableTest",
      "title": {
        "en": "Available Test",
        "pt": "Testes Disponíveis",
        "es": "Prueba Disponible",
        "it": "Test Disponibile",
        "de": "Verfügbarer Test",
        "fr": "Test disponible"
      },
      "description": {
        "en": "A diagnostic test or procedure offered by this lab.",
        "pt": "Um teste ou procedimento de diagnóstico oferecido por este laboratório.",
        "es": "Una prueba o procedimiento de diagnóstico ofrecido por este laboratorio.",
        "it": "Un test o una procedura diagnostica offerti da questo laboratorio.",
        "de": "Ein von diesem Labor angebotener Diagnosetest oder -verfahren.",
        "fr": "Un test ou une procédure de diagnostic offerts par ce laboratoire."
      },
      "pointer": {
        "target_entity": "MedicalTest"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_VETERINARY_CARE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "VeterinaryCare",
  "title": {
    "en": "Veterinary Care",
    "pt": "Cuidados Veterinários",
    "es": "Cuidado Veterinario",
    "it": "Cura Veterinaria",
    "de": "Tierärztliche Versorgung",
    "fr": "Soins Vétérinaires"
  },
  "description": {
    "pt": "Clínica ou serviço dedicado aos cuidados médicos e saúde de animais."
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
            "counterpart_entity": "MedicalOrganization",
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

export const SCHEMA_NGO_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "NGO",
  "title": {
    "en": "N G O",
    "pt": "ONG",
    "es": "ONG",
    "it": "ONG",
    "de": "NGO",
    "fr": "ONG"
  },
  "description": {
    "pt": "Organização não governamental sem fins lucrativos que atua em causas sociais, humanitárias ou ambientais."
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
            "counterpart_entity": "Organization",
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

export const SCHEMA_NEWS_MEDIA_ORGANIZATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "NewsMediaOrganization",
  "title": {
    "en": "News Media Organization",
    "pt": "Organização de Mídia Noticiosa",
    "es": "Organización de Medios de Comunicación",
    "it": "Organizzazione di Media Notizie",
    "de": "Nachrichtenmedienorganisation",
    "fr": "Organisation de Médias d'Information"
  },
  "description": {
    "pt": "Organização jornalística ou órgão de comunicação social dedicado à produção de notícias."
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
            "counterpart_entity": "Organization",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "actionableFeedbackPolicy": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "actionableFeedbackPolicy",
      "title": {
        "en": "Actionable Feedback Policy",
        "pt": "Política de Feedback Acionável",
        "es": "Política de Retroalimentación Acciónable",
        "it": "Politica di Feedback Azionabile",
        "de": "Umsetzbare Feedback-Richtlinie",
        "fr": "Politique de Retour d'Information Actionnable"
      },
      "description": {
        "en": "For a NewsMediaOrganization or other news-related Organization, a statement about public engagement activities (for news media, the newsroom’s), including involving the public - digitally or otherwise -- in coverage decisions, reporting and activities after publication.",
        "pt": "Para uma NewsMediaOrganization ou outra Organização relacionada a notícias, uma declaração sobre atividades de engajamento público (para mídias de notícias, as da sala de redação), incluindo o envolvimento do público - digitalmente ou de outra forma - em decisões de cobertura, reportagens e atividades após a publicação.",
        "es": "Para una NewsMediaOrganization u otra Organización relacionada con noticias, una declaración sobre las actividades de participación pública (para los medios de comunicación, las de la sala de prensa), incluyendo la implicación del público, digitalmente o de otro modo, en las decisiones de cobertura, los reportajes y las actividades después de la publicación.",
        "it": "Per una NewsMediaOrganization o altra organizzazione legata alle notizie, una dichiarazione sulle attività di coinvolgimento pubblico (per i mezzi di informazione, quelle della redazione), incluso il coinvolgimento del pubblico - digitalmente o in altro modo - nelle decisioni di copertura, nei reportage e nelle attività dopo la pubblicazione.",
        "de": "Für eine NewsMediaOrganization oder andere Nachrichtenorganisation, eine Erklärung zu den Aktivitäten des öffentlichen Engagements (für Nachrichtenmedien, die der Redaktion), einschließlich der Einbeziehung der Öffentlichkeit – digital oder anderweitig – in Berichterstattungsentscheidungen, Berichte und Aktivitäten nach der Veröffentlichung.",
        "fr": "Pour une NewsMediaOrganization ou une autre organisation liée à l'actualité, une déclaration sur les activités d'engagement public (pour les médias d'information, celles de la salle de rédaction), y compris l'implication du public - numériquement ou autrement - dans les décisions de couverture, les reportages et les activités après publication."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    },
    "correctionsPolicy": {
      "attribute_kind": [
        "url",
        "pointer"
      ],
      "name": "correctionsPolicy",
      "title": {
        "en": "Corrections Policy",
        "pt": "Política de Correções",
        "es": "Política de Correcciones",
        "it": "Politica di Correzioni",
        "de": "Korrekturrichtlinie",
        "fr": "Politique de Corrections"
      },
      "description": {
        "en": "For an Organization (e.g. NewsMediaOrganization), a statement describing (in news media, the newsroom’s) disclosure and correction policy for errors.",
        "pt": "Para uma Organização (por exemplo, NewsMediaOrganization), uma declaração que descreve (na mídia de notícias, da sala de redação) a política de divulgação e correção de erros.",
        "es": "Para una Organización (p. ej., NewsMediaOrganization), una declaración que describe (en los medios de comunicación, la de la sala de redacción) la política de divulgación y corrección de errores.",
        "it": "Per un'Organizzazione (ad esempio, NewsMediaOrganization), una dichiarazione che descrive (nei media di notizie, quella della redazione) la politica di divulgazione e correzione degli errori.",
        "de": "Für eine Organisation (z.B. NewsMediaOrganization), eine Erklärung, die (in den Nachrichtenmedien, die der Redaktion) die Offenlegungs- und Korrekturrichtlinien für Fehler beschreibt.",
        "fr": "Pour une Organisation (par exemple, NewsMediaOrganization), une déclaration décrivant (dans les médias d'information, celle de la rédaction) la politique de divulgation et de correction des erreurs."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    },
    "diversityPolicy": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "diversityPolicy",
      "title": {
        "en": "Diversity Policy",
        "pt": "Política de Diversidade",
        "es": "Política de diversidad",
        "it": "Politica sulla diversità",
        "de": "Diversitätspolitik",
        "fr": "Politique de diversité"
      },
      "description": {
        "en": "Statement on diversity policy by an Organization e.g. a NewsMediaOrganization. For a NewsMediaOrganization, a statement describing the newsroom’s diversity policy on both staffing and sources, typically providing staffing data.",
        "pt": "Declaração sobre a política de diversidade de uma organização, por exemplo, uma NewsMediaOrganization. Para uma NewsMediaOrganization, uma declaração que descreve a política de diversidade da redação tanto em termos de pessoal quanto de fontes, tipicamente fornecendo dados sobre o pessoal.",
        "es": "Declaración sobre la política de diversidad de una organización, por ejemplo, una NewsMediaOrganization. Para una NewsMediaOrganization, una declaración que describe la política de diversidad de la sala de redacción tanto en términos de personal como de fuentes, típicamente proporcionando datos de personal.",
        "it": "Dichiarazione sulla politica di diversità da parte di un'Organizzazione, ad esempio una NewsMediaOrganization. Per una NewsMediaOrganization, una dichiarazione che descrive la politica di diversità della redazione sia in termini di personale che di fonti, tipicamente fornendo dati sul personale.",
        "de": "Erklärung zur Diversitätspolitik einer Organisation, z.B. einer NewsMediaOrganization. Für eine NewsMediaOrganization eine Erklärung, die die Diversitätspolitik der Redaktion in Bezug auf Personal und Quellen beschreibt, typischerweise mit Personaldaten.",
        "fr": "Déclaration sur la politique de diversité par une organisation, par exemple une NewsMediaOrganization. Pour une NewsMediaOrganization, une déclaration décrivant la politique de diversité de la rédaction en matière de personnel et de sources, fournissant généralement des données sur le personnel."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    },
    "diversityStaffingReport": {
      "attribute_kind": [
        "url",
        "pointer"
      ],
      "name": "diversityStaffingReport",
      "title": {
        "en": "Diversity Staffing Report",
        "pt": "Relatório de Pessoal de Diversidade",
        "es": "Informe de Personal de Diversidad",
        "it": "Rapporto sul Personale di Diversità",
        "de": "Personalbericht zur Diversität",
        "fr": "Rapport sur la diversité du personnel"
      },
      "description": {
        "en": "For an Organization (often but not necessarily a NewsMediaOrganization), a report on staffing diversity issues. In a news context this might be for example ASNE or RTDNA (US) reports, or self-reported.",
        "pt": "Para uma Organização (frequentemente, mas não necessariamente, uma NewsMediaOrganization), um relatório sobre questões de diversidade de pessoal. Em um contexto de notícias, isso pode ser, por exemplo, relatórios da ASNE ou RTDNA (EUA), ou auto-relatados.",
        "es": "Para una Organización (frecuentemente, pero no necesariamente, una NewsMediaOrganization), un informe sobre cuestiones de diversidad del personal. En un contexto de noticias, esto podría ser, por ejemplo, informes de ASNE o RTDNA (EE. UU.), o autoinformes.",
        "it": "Per un'Organizzazione (spesso, ma non necessariamente, una NewsMediaOrganization), un rapporto sui problemi di diversità del personale. In un contesto di notizie, questo potrebbe essere, ad esempio, rapporti ASNE o RTDNA (USA), o auto-segnalati.",
        "de": "Für eine Organisation (oft, aber nicht unbedingt, eine NewsMediaOrganization) ein Bericht über Fragen der Personalvielfalt. Im Nachrichtenkontext könnten dies beispielsweise ASNE- oder RTDNA-Berichte (USA) oder selbstberichtete Daten sein.",
        "fr": "Pour une Organisation (souvent mais pas nécessairement une NewsMediaOrganization), un rapport sur les questions de diversité du personnel. Dans un contexte d'actualités, cela pourrait être par exemple des rapports ASNE ou RTDNA (États-Unis), ou autodéclarés."
      },
      "pointer": {
        "target_entity": "Article"
      }
    },
    "ethicsPolicy": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "ethicsPolicy",
      "title": {
        "en": "Ethics Policy",
        "pt": "Política de Ética",
        "es": "Política de Ética",
        "it": "Politica Etica",
        "de": "Ethikrichtlinie",
        "fr": "Politique Éthique"
      },
      "description": {
        "en": "Statement about ethics policy, e.g. of a NewsMediaOrganization regarding journalistic and publishing practices, or of a Restaurant, a page describing food source policies. In the case of a NewsMediaOrganization, an ethicsPolicy is typically a statement describing the personal, organizational, and corporate standards of behavior expected by the organization.",
        "pt": "Declaração sobre políticas de ética, por exemplo, de uma NewsMediaOrganization em relação a práticas jornalísticas e de publicação, ou de um Restaurante, uma página que descreve as políticas de origem dos alimentos. No caso de uma NewsMediaOrganization, uma ethicsPolicy é tipicamente uma declaração que descreve os padrões de comportamento pessoal, organizacional e corporativo esperados pela organização.",
        "es": "Declaración sobre la política de ética, por ejemplo, de una NewsMediaOrganization con respecto a las prácticas periodísticas y de publicación, o de un Restaurante, una página que describe las políticas de origen de los alimentos. En el caso de una NewsMediaOrganization, una ethicsPolicy es típicamente una declaración que describe los estándares de comportamiento personal, organizacional y corporativo esperados por la organización.",
        "it": "Dichiarazione sulla politica etica, ad esempio di una NewsMediaOrganization riguardo alle pratiche giornalistiche e di pubblicazione, o di un Ristorante, una pagina che descrive le politiche di origine degli alimenti. Nel caso di una NewsMediaOrganization, una ethicsPolicy è tipicamente una dichiarazione che descrive gli standard di comportamento personale, organizzativo e aziendale attesi dall'organizzazione.",
        "de": "Erklärung zur Ethikrichtlinie, z.B. einer NewsMediaOrganization bezüglich journalistischer und verlegerischer Praktiken, oder eines Restaurants, eine Seite, die die Richtlinien zur Lebensmittelherkunft beschreibt. Im Falle einer NewsMediaOrganization ist eine ethicsPolicy typischerweise eine Erklärung, die die persönlichen, organisatorischen und unternehmerischen Verhaltensstandards beschreibt, die von der Organisation erwartet werden.",
        "fr": "Déclaration sur la politique d'éthique, par exemple d'une NewsMediaOrganization concernant les pratiques journalistiques et d'édition, ou d'un Restaurant, une page décrivant les politiques de source des aliments. Dans le cas d'une NewsMediaOrganization, une ethicsPolicy est typiquement une déclaration décrivant les normes de comportement personnelles, organisationnelles et corporatives attendues par l'organisation."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    },
    "masthead": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "masthead",
      "title": {
        "en": "Masthead",
        "pt": "Expediente",
        "es": "Staff de Redacción",
        "it": "Colophon",
        "de": "Impressum",
        "fr": "Ours"
      },
      "description": {
        "en": "For a NewsMediaOrganization, a link to the masthead page or a page listing top editorial management.",
        "pt": "Para uma NewsMediaOrganization, um link para a página do expediente ou uma página listando a gerência editorial superior.",
        "es": "Para una NewsMediaOrganization, un enlace a la página del equipo editorial o una página que liste la alta dirección editorial.",
        "it": "Per una NewsMediaOrganization, un link alla pagina del colophon o una pagina che elenchi la direzione editoriale superiore.",
        "de": "Für eine NewsMediaOrganization, ein Link zur Masthead-Seite oder eine Seite, die die oberste Redaktionsleitung auflistet.",
        "fr": "Pour une NewsMediaOrganization, un lien vers la page d'ours ou une page listant la direction éditoriale supérieure."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    },
    "missionCoveragePrioritiesPolicy": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "missionCoveragePrioritiesPolicy",
      "title": {
        "en": "Mission Coverage Priorities Policy",
        "pt": "Política de Prioridades de Cobertura da Missão",
        "es": "Política de Prioridades de Cobertura de la Misión",
        "it": "Politica sulle Priorità di Copertura della Missione",
        "de": "Richtlinie zu den Prioritäten der Missionsberichterstattung",
        "fr": "Politique de priorités de couverture de la mission"
      },
      "description": {
        "en": "For a NewsMediaOrganization, a statement on coverage priorities, including any public agenda or stance on issues.",
        "pt": "Para uma NewsMediaOrganization, uma declaração sobre as prioridades de cobertura, incluindo qualquer agenda pública ou postura sobre questões.",
        "es": "Para una NewsMediaOrganization, una declaración sobre las prioridades de cobertura, incluyendo cualquier agenda pública o postura sobre temas.",
        "it": "Per una NewsMediaOrganization, una dichiarazione sulle priorità di copertura, inclusa qualsiasi agenda pubblica o posizione su questioni.",
        "de": "Für eine NewsMediaOrganization eine Erklärung zu Abdeckungsprioritäten, einschließlich öffentlicher Agenda oder Standpunkte zu Themen.",
        "fr": "Pour une NewsMediaOrganization, une déclaration sur les priorités de couverture, y compris tout programme public ou position sur les questions."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    },
    "noBylinesPolicy": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "noBylinesPolicy",
      "title": {
        "en": "No Bylines Policy",
        "pt": "Política sem Assinatura",
        "es": "Política sin autor",
        "it": "Politica senza byline",
        "de": "Keine Autorenrichtlinie",
        "fr": "Politique d'absence de signature"
      },
      "description": {
        "en": "For a NewsMediaOrganization or other news-related Organization, a statement explaining when authors of articles are not named in bylines.",
        "pt": "Para uma NewsMediaOrganization ou outra Organização relacionada a notícias, uma declaração explicando quando os autores dos artigos não são nomeados nas assinaturas.",
        "es": "Para una NewsMediaOrganization u otra Organización relacionada con noticias, una declaración que explique cuándo los autores de los artículos no son nombrados en las firmas.",
        "it": "Per una NewsMediaOrganization o un'altra organizzazione legata alle notizie, una dichiarazione che spieghi quando gli autori degli articoli non sono menzionati nelle firme.",
        "de": "Für eine NewsMediaOrganization oder eine andere Nachrichtenorganisation eine Erklärung, wann die Autoren von Artikeln nicht in den Zeilen genannt werden.",
        "fr": "Pour une NewsMediaOrganization ou une autre organisation liée à l'actualité, une déclaration expliquant quand les auteurs d'articles ne sont pas nommés dans les signatures."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    },
    "ownershipFundingInfo": {
      "attribute_kind": [
        "pointer",
        "url",
        "text"
      ],
      "name": "ownershipFundingInfo",
      "title": {
        "en": "Ownership Funding Info",
        "pt": "Informações de Propriedade e Financiamento",
        "es": "Información de propiedad y financiación",
        "it": "Informazioni sulla proprietà e sul finanziamento",
        "de": "Informationen zu Eigentum und Finanzierung",
        "fr": "Informations sur la propriété et le financement"
      },
      "description": {
        "en": "For an Organization (often but not necessarily a NewsMediaOrganization), a description of organizational ownership structure; funding and grants. In a news/media setting, this is with particular reference to editorial independence. Note that the funder is also available and can be used to make basic funder information machine-readable.",
        "pt": "Para uma Organização (quase sempre, mas não necessariamente uma NewsMediaOrganization), uma descrição da estrutura de propriedade organizacional; financiamento e subsídios. No ambiente de notícias/mídia, isso se refere particularmente à independência editorial. Observe que o financiador também está disponível e pode ser usado para tornar as informações básicas do financiador legíveis por máquina.",
        "es": "Para una Organización (a menudo, pero no necesariamente una NewsMediaOrganization), una descripción de la estructura de propiedad organizacional, financiación y subvenciones. En un entorno de noticias/medios, esto se refiere particularmente a la independencia editorial. Tenga en cuenta que el financiador también está disponible y puede usarse para que la información básica del financiador sea legible por máquina.",
        "it": "Per un'Organizzazione (spesso ma non necessariamente una NewsMediaOrganization), una descrizione della struttura di proprietà organizzativa; finanziamenti e sovvenzioni. In un contesto di notizie/media, questo si riferisce in particolare all'indipendenza editoriale. Si noti che il finanziatore è anche disponibile e può essere utilizzato per rendere le informazioni di base del finanziatore leggibili da una macchina.",
        "de": "Für eine Organisation (oft, aber nicht notwendigerweise eine NewsMediaOrganization) eine Beschreibung der Eigentümerstruktur der Organisation; Finanzierung und Zuschüsse. Im Nachrichten-/Medienbereich gilt dies insbesondere im Hinblick auf die redaktionelle Unabhängigkeit. Beachten Sie, dass der Geldgeber auch verfügbar ist und verwendet werden kann, um grundlegende Geldgeberinformationen maschinenlesbar zu machen.",
        "fr": "Pour une organisation (souvent mais pas nécessairement une NewsMediaOrganization), une description de la structure de propriété organisationnelle ; les financements et les subventions. Dans un contexte de presse/médias, cela fait particulièrement référence à l'indépendance éditoriale. Notez que le bailleur de fonds est également disponible et peut être utilisé pour rendre les informations de base du bailleur de fonds lisibles par machine."
      },
      "pointer": {
        "target_entity": [
          "CreativeWork",
          "AboutPage"
        ]
      }
    },
    "unnamedSourcesPolicy": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "unnamedSourcesPolicy",
      "title": {
        "en": "Unnamed Sources Policy",
        "pt": "Política de Fontes Não Nomeadas",
        "es": "Política de fuentes anónimas",
        "it": "Informativa sulle fonti anonime",
        "de": "Richtlinie für ungenannte Quellen",
        "fr": "Politique de sources anonymes"
      },
      "description": {
        "en": "For an Organization (typically a NewsMediaOrganization), a statement about policy on use of unnamed sources and the decision process required.",
        "pt": "Para uma Organização (geralmente uma Organização de Notícias), uma declaração sobre a política de uso de fontes não nomeadas e o processo de decisão exigido.",
        "es": "Para una Organización (normalmente una Organización de Medios de Comunicación), una declaración sobre la política de uso de fuentes anónimas y el proceso de decisión requerido.",
        "it": "Per un'Organizzazione (tipicamente una NewsMediaOrganization), una dichiarazione sulla politica sull'uso di fonti anonime e sul processo decisionale richiesto.",
        "de": "Für eine Organisation (typischerweise eine Nachrichtenmedienorganisation) eine Erklärung zur Politik der Verwendung ungenannter Quellen und des erforderlichen Entscheidungsprozesses.",
        "fr": "Pour une organisation (généralement une organisation de presse), une déclaration sur la politique d'utilisation des sources anonymes et le processus de décision requis."
      },
      "pointer": {
        "target_entity": "CreativeWork"
      }
    },
    "verificationFactCheckingPolicy": {
      "attribute_kind": [
        "url",
        "pointer"
      ],
      "name": "verificationFactCheckingPolicy",
      "title": {
        "en": "Verification Fact Checking Policy",
        "pt": "Política de Verificação e Verificação de Fatos",
        "es": "Política de Verificación y Comprobación de Hechos",
        "it": "Politica di Verifica e Fact-Checking",
        "de": "Verifizierungs- und Faktenprüfungsrichtlinie",
        "fr": "Politique de vérification et de fact-checking"
      },
      "description": {
        "en": "Disclosure about verification and fact-checking processes for a NewsMediaOrganization or other fact-checking Organization.",
        "pt": "Divulgação sobre os processos de verificação e verificação de fatos para uma NewsMediaOrganization ou outra Organização de verificação de fatos.",
        "es": "Divulgación sobre los procesos de verificación y comprobación de hechos para una NewsMediaOrganization u otra Organización de verificación de hechos.",
        "it": "Divulgazione sui processi di verifica e fact-checking per una NewsMediaOrganization o altra Organizzazione di fact-checking.",
        "de": "Offenlegung der Verifizierungs- und Faktenprüfungsprozesse für eine NewsMediaOrganization oder eine andere Faktenprüfungsorganisation.",
        "fr": "Divulgation sur les processus de vérification et de vérification des faits pour une NewsMediaOrganization ou une autre organisation de vérification des faits."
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

export const SCHEMA_ONLINE_BUSINESS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "OnlineBusiness",
  "title": {
    "en": "Online Business",
    "pt": "Negócio Online",
    "es": "Negocio en Línea",
    "it": "Attività Online",
    "de": "Online-Geschäft",
    "fr": "Entreprise en Ligne"
  },
  "description": {
    "pt": "Negócio que opera exclusivamente ou predominantemente através da Internet."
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
            "counterpart_entity": "Organization",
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
            "counterpart_entity": "OnlineStore",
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

export const SCHEMA_ONLINE_STORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "OnlineStore",
  "title": {
    "en": "Online Store",
    "pt": "Loja Online",
    "es": "Tienda en Línea",
    "it": "Negozio Online",
    "de": "Online-Shop",
    "fr": "Boutique en Ligne"
  },
  "description": {
    "pt": "Loja virtual dedicada à venda de produtos ou serviços através da Internet."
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
            "counterpart_entity": "OnlineBusiness",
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
            "counterpart_entity": "OnlineMarketplace",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "isStoreOn": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "isStoreOn",
      "title": {
        "en": "Is Store On",
        "pt": "A Loja Está em",
        "es": "La tienda está en",
        "it": "Il negozio è su",
        "de": "Der Laden ist auf",
        "fr": "Le magasin est sur"
      },
      "description": {
        "en": "The eCommerce marketplace this online store is on.",
        "pt": "O mercado de comércio eletrônico no qual esta loja online está.",
        "es": "El mercado de eCommerce en el que se encuentra esta tienda online.",
        "it": "Il marketplace di eCommerce su cui si trova questo negozio online.",
        "de": "Der eCommerce-Marktplatz, auf dem sich dieser Online-Shop befindet.",
        "fr": "La place de marché eCommerce sur laquelle se trouve cette boutique en ligne."
      },
      "pointer": {
        "target_entity": "OnlineMarketplace"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ONLINE_MARKETPLACE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "OnlineMarketplace",
  "title": {
    "en": "Online Marketplace",
    "pt": "Marketplace Online",
    "es": "Mercado en Línea",
    "it": "Marketplace Online",
    "de": "Online-Marktplatz",
    "fr": "Place de Marché en Ligne"
  },
  "description": {
    "pt": "Plataforma digital de comércio eletrónico onde múltiplos vendedores oferecem produtos ou serviços."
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
            "counterpart_entity": "OnlineStore",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "hasStore": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasStore",
      "title": {
        "en": "Has Store",
        "pt": "Tem Loja",
        "es": "Tiene Tienda",
        "it": "Ha un negozio",
        "de": "Hat Geschäft",
        "fr": "A un magasin"
      },
      "description": {
        "en": "An eCommerce store part of an online marketplace.",
        "pt": "Uma loja de eCommerce parte de um marketplace online.",
        "es": "Una tienda de eCommerce que forma parte de un marketplace en línea.",
        "it": "Un negozio di eCommerce parte di un marketplace online.",
        "de": "Ein eCommerce-Shop, der Teil eines Online-Marktplatzes ist.",
        "fr": "Un magasin eCommerce faisant partie d'une place de marché en ligne."
      },
      "pointer": {
        "target_entity": "OnlineStore"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PERFORMING_GROUP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PerformingGroup",
  "title": {
    "en": "Performing Group",
    "pt": "Grupo de Performance",
    "es": "Grupo de Espectáculo",
    "it": "Gruppo di Performance",
    "de": "Performancegruppe",
    "fr": "Troupe de Spectacle"
  },
  "description": {
    "pt": "Grupo artístico de artes performativas, como uma banda, companhia de teatro ou grupo de dança."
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
            "counterpart_entity": "Organization",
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
            "counterpart_entity": "DanceGroup",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MusicGroup",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TheaterGroup",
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

export const SCHEMA_DANCE_GROUP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DanceGroup",
  "title": {
    "en": "Dance Group",
    "pt": "Grupo de Dança",
    "es": "Grupo de Danza",
    "it": "Gruppo di Danza",
    "de": "Tanzgruppe",
    "fr": "Groupe de Danse"
  },
  "description": {
    "pt": "Grupo artístico ou companhia dedicada à prática e apresentação de dança."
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
            "counterpart_entity": "PerformingGroup",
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

export const SCHEMA_MUSIC_GROUP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MusicGroup",
  "title": {
    "en": "Music Group",
    "pt": "Grupo Musical",
    "es": "Grupo de Música",
    "it": "Gruppo Musicale",
    "de": "Musikgruppe",
    "fr": "Groupe de Musique"
  },
  "description": {
    "pt": "Banda, orquestra ou grupo musical que cria e interpreta música."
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
            "counterpart_entity": "PerformingGroup",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "genre": {
      "attribute_kind": [
        "url",
        "text",
        "pointer"
      ],
      "name": "genre",
      "title": {
        "en": "Genre",
        "pt": "Gênero",
        "es": "Género",
        "it": "Genere",
        "de": "Genre",
        "fr": "Genre"
      },
      "description": {
        "en": "Genre of the creative work, broadcast channel or group.",
        "pt": "Gênero da obra criativa, canal de transmissão ou grupo.",
        "es": "Género de la obra creativa, canal de difusión o grupo.",
        "it": "Genere dell'opera creativa, canale di trasmissione o gruppo.",
        "de": "Genre des kreativen Werks, des Übertragungskanals oder der Gruppe.",
        "fr": "Genre de l'œuvre créative, de la chaîne de diffusion ou du groupe."
      },
      "pointer": {
        "target_entity": "DefinedTerm"
      }
    },
    "album": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "album",
      "title": {
        "en": "Album",
        "pt": "Álbum",
        "es": "Álbum",
        "it": "Album",
        "de": "Album",
        "fr": "Album"
      },
      "description": {
        "en": "A music album.",
        "pt": "Um álbum de música.",
        "es": "Un álbum de música.",
        "it": "Un album musicale.",
        "de": "Ein Musikalbum.",
        "fr": "Un album de musique."
      },
      "pointer": {
        "target_entity": "MusicAlbum"
      }
    },
    "track": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "track",
      "title": {
        "en": "Track",
        "pt": "Faixa",
        "es": "Pista",
        "it": "Traccia",
        "de": "Track",
        "fr": "Piste"
      },
      "description": {
        "en": "A music recording (track)&#x2014;usually a single song. If an ItemList is given, the list should contain items of type MusicRecording.",
        "pt": "Uma gravação de música (faixa) – geralmente uma única música. Se uma ItemList for fornecida, a lista deve conter itens do tipo MusicRecording.",
        "es": "Una grabación musical (pista), por lo general una sola canción. Si se proporciona una ItemList, la lista debe contener elementos de tipo MusicRecording.",
        "it": "Una registrazione musicale (traccia) – solitamente una singola canzone. Se viene fornita una ItemList, l'elenco dovrebbe contenere elementi di tipo MusicRecording.",
        "de": "Eine Musikaufnahme (Track) – normalerweise ein einzelner Song. Wenn eine ItemList angegeben wird, sollte die Liste Elemente vom Typ MusicRecording enthalten.",
        "fr": "Un enregistrement musical (piste) — généralement une seule chanson. Si une ItemList est fournie, la liste doit contenir des éléments de type MusicRecording."
      },
      "pointer": {
        "target_entity": [
          "ItemList",
          "MusicRecording"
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

export const SCHEMA_THEATER_GROUP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TheaterGroup",
  "title": {
    "en": "Theater Group",
    "pt": "Grupo de Teatro",
    "es": "Grupo de Teatro",
    "it": "Gruppo Teatrale",
    "de": "Theatergruppe",
    "fr": "Troupe de Théâtre"
  },
  "description": {
    "pt": "Companhia ou grupo artístico dedicado à criação e apresentação de espetáculos teatrais."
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
            "counterpart_entity": "PerformingGroup",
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

export const SCHEMA_POLITICAL_PARTY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PoliticalParty",
  "title": {
    "en": "Political Party",
    "pt": "Partido Político",
    "es": "Partido Político",
    "it": "Partito Politico",
    "de": "Politische Partei",
    "fr": "Parti Politique"
  },
  "description": {
    "pt": "Organização política constituída para participar na vida cívica e disputar eleições."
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
            "counterpart_entity": "Organization",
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

export const SCHEMA_PROJECT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Project",
  "title": {
    "en": "Project",
    "pt": "Projeto",
    "es": "Proyecto",
    "it": "Progetto",
    "de": "Projekt",
    "fr": "Projet"
  },
  "description": {
    "pt": "Iniciativa ou empreendimento coletivo estruturado com objetivos, recursos e duração definidos."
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
            "counterpart_entity": "Organization",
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
            "counterpart_entity": "FundingAgency",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ResearchProject",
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

export const SCHEMA_FUNDING_AGENCY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "FundingAgency",
  "title": {
    "en": "Funding Agency",
    "pt": "Agência de Financiamento",
    "es": "Agencia de Financiación",
    "it": "Agenzia di Finanziamento",
    "de": "Förderagentur",
    "fr": "Agence de Financement"
  },
  "description": {
    "pt": "Entidade ou agência que financia projetos de investigação, inovação ou desenvolvimento."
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
            "counterpart_entity": "Project",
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

export const SCHEMA_RESEARCH_PROJECT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ResearchProject",
  "title": {
    "en": "Research Project",
    "pt": "Projeto de Pesquisa",
    "es": "Proyecto de Investigación",
    "it": "Progetto di Ricerca",
    "de": "Forschungsprojekt",
    "fr": "Projet de Recherche"
  },
  "description": {
    "pt": "Projeto estruturado com o objetivo de conduzir investigação científica ou aplicada."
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
            "counterpart_entity": "Project",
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

export const SCHEMA_RESEARCH_ORGANIZATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ResearchOrganization",
  "title": {
    "en": "Research Organization",
    "pt": "Organização de Pesquisa",
    "es": "Organización de Investigación",
    "it": "Organizzazione di Ricerca",
    "de": "Forschungsorganisation",
    "fr": "Organisme de Recherche"
  },
  "description": {
    "pt": "Organização ou instituto dedicado à investigação científica, tecnológica ou académica."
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
            "counterpart_entity": "Organization",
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

export const SCHEMA_SEARCH_RESCUE_ORGANIZATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SearchRescueOrganization",
  "title": {
    "en": "Search Rescue Organization",
    "pt": "Organização de Busca e Resgate",
    "es": "Organización de Búsqueda y Rescate",
    "it": "Organizzazione di Ricerca e Soccorso",
    "de": "Such- und Rettungsorganisation",
    "fr": "Organisme de Recherche et de Sauvetage"
  },
  "description": {
    "pt": "Organização especializada em operações de busca, salvamento e resgate."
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
            "counterpart_entity": "Organization",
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

export const SCHEMA_SPORTS_ORGANIZATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SportsOrganization",
  "title": {
    "en": "Sports Organization",
    "pt": "Organização Desportiva",
    "es": "Organización Deportiva",
    "it": "Organizzazione Sportiva",
    "de": "Sportorganisation",
    "fr": "Organisation Sportive"
  },
  "description": {
    "pt": "Organização dedicada à gestão, promoção ou prática de desporto."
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
            "counterpart_entity": "Organization",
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
            "counterpart_entity": "SportsTeam",
            "counterpart_association_att": "is_a"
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
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SPORTS_TEAM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SportsTeam",
  "title": {
    "en": "Sports Team",
    "pt": "Equipa Desportiva",
    "es": "Equipo Deportivo",
    "it": "Squadra Sportiva",
    "de": "Sportteam",
    "fr": "Équipe Sportive"
  },
  "description": {
    "pt": "Equipa composta por atletas que competem em conjunto numa modalidade desportiva."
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
            "counterpart_entity": "SportsOrganization",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "gender": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "gender",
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
    "athlete": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "athlete",
      "title": {
        "en": "Athlete",
        "pt": "Atleta",
        "es": "Atleta",
        "it": "Atleta",
        "de": "Athlet",
        "fr": "Athlète"
      },
      "description": {
        "en": "A person that acts as performing member of a sports team; a player as opposed to a coach.",
        "pt": "Uma pessoa que atua como membro praticante de uma equipe esportiva; um jogador em oposição a um treinador.",
        "es": "Una persona que actúa como miembro practicante de un equipo deportivo; un jugador en oposición a un entrenador.",
        "it": "Una persona che agisce come membro partecipante di una squadra sportiva; un giocatore anziché un allenatore.",
        "de": "Eine Person, die als aktives Mitglied einer Sportmannschaft fungiert; ein Spieler im Gegensatz zu einem Trainer.",
        "fr": "Une personne qui agit en tant que membre exécutant d'une équipe sportive ; un joueur par opposition à un entraîneur."
      },
      "pointer": {
        "target_entity": "Person"
      }
    },
    "coach": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "coach",
      "title": {
        "en": "Coach",
        "pt": "Treinador",
        "es": "Entrenador",
        "it": "Allenatore",
        "de": "Trainer",
        "fr": "Entraîneur"
      },
      "description": {
        "en": "A person that acts in a coaching role for a sports team.",
        "pt": "Uma pessoa que atua como treinador de uma equipe esportiva.",
        "es": "Una persona que actúa como entrenador de un equipo deportivo.",
        "it": "Una persona che agisce come allenatore per una squadra sportiva.",
        "de": "Eine Person, die als Trainer für eine Sportmannschaft fungiert.",
        "fr": "Une personne qui agit en tant qu'entraîneur pour une équipe sportive."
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

export const SCHEMA_WORKERS_UNION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "WorkersUnion",
  "title": {
    "en": "Workers Union",
    "pt": "Sindicato de Trabalhadores",
    "es": "Sindicato de Trabajadores",
    "it": "Sindacato dei Lavoratori",
    "de": "Arbeitergewerkschaft",
    "fr": "Syndicat de Travailleurs"
  },
  "description": {
    "pt": "Sindicato que representa e defende os direitos e interesses coletivos dos trabalhadores."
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
            "counterpart_entity": "Organization",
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
