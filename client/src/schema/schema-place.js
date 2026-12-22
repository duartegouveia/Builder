/**
 * Schema.org Place hierarchy — all place/location types and subtypes.
 * Entities: 70 (Place, Accommodation, City, Country, LocalBusiness overlaps, etc.)
 * Hierarchy parent: Thing
 * Format: Each entity is an exported JSON constant with { pot, guid, name, title, columns, rel_options, items }.
 * Columns use attribute_kind arrays, i18n titles/descriptions (en, pt, es, it, de, fr), and typed sub-configs (association, pointer).
 * Lines: ~7,012
 */
export const SCHEMA_PLACE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Place",
  "title": {
    "en": "Place",
    "pt": "Lugar",
    "es": "Lugar",
    "it": "Luogo",
    "de": "Ort",
    "fr": "Lieu"
  },
  "description": {
    "pt": "Entidade com uma extensão física relativamente fixa no espaço geográfico."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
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
            "counterpart_entity": "Accommodation",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "AdministrativeArea",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "CivicStructure",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DefinedRegion",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Landform",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LandmarksOrHistoricalBuildings",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LocalBusiness",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Residence",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TouristAttraction",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TouristDestination",
            "counterpart_association_att": "is_a"
          }
        ]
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
    "photo": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "photo",
      "title": {
        "en": "Photo",
        "pt": "Foto",
        "es": "Foto",
        "it": "Foto",
        "de": "Foto",
        "fr": "Photo"
      },
      "description": {
        "en": "A photograph of this place.",
        "pt": "Uma fotografia deste lugar.",
        "es": "Una fotografía de este lugar.",
        "it": "Una fotografia di questo luogo.",
        "de": "Ein Foto dieses Ortes.",
        "fr": "Une photographie de ce lieu."
      },
      "pointer": {
        "target_entity": [
          "Photograph",
          "ImageObject"
        ]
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
    "containedInPlace": {
      "attribute_kind": [
        "association"
      ],
      "name": "containedInPlace",
      "title": {
        "en": "Contained In Place",
        "pt": "Contido em Lugar",
        "es": "Contenido en Lugar",
        "it": "Contenuto in Luogo",
        "de": "Enthalten in Ort",
        "fr": "Contenu dans un Lieu"
      },
      "description": {
        "en": "The basic containment relation between a place and one that contains it.",
        "pt": "A relação de contenção básica entre um lugar e um que o contém.",
        "es": "La relación de contención básica entre un lugar y otro que lo contiene.",
        "it": "La relazione di contenimento di base tra un luogo e uno che lo contiene.",
        "de": "Die grundlegende Enthaltenseinsbeziehung zwischen einem Ort und einem, der ihn enthält.",
        "fr": "La relation de contenance de base entre un lieu et un autre qui le contient."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "Place",
            "counterpart_association_att": "containsPlace"
          }
        ]
      }
    },
    "containsPlace": {
      "attribute_kind": [
        "association"
      ],
      "name": "containsPlace",
      "title": {
        "en": "Contains Place",
        "pt": "Contém Lugar",
        "es": "Contiene Lugar",
        "it": "Contiene Luogo",
        "de": "Enthält Ort",
        "fr": "Contient Lieu"
      },
      "description": {
        "en": "The basic containment relation between a place and another that it contains.",
        "pt": "A relação de contenção básica entre um lugar e outro que ele contém.",
        "es": "La relación de contención básica entre un lugar y otro que contiene.",
        "it": "La relazione di contenimento di base tra un luogo e un altro che esso contiene.",
        "de": "Die grundlegende Enthaltenseinsbeziehung zwischen einem Ort und einem anderen, das er enthält.",
        "fr": "La relation de contenance de base entre un lieu et un autre qu'il contient."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "Place",
            "counterpart_association_att": "containedInPlace"
          }
        ]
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
    "geo": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "geo",
      "title": {
        "en": "Geo",
        "pt": "Geo",
        "es": "Geo",
        "it": "Geo",
        "de": "Geo",
        "fr": "Géo"
      },
      "description": {
        "en": "The geo coordinates of the place.",
        "pt": "As coordenadas geográficas do local.",
        "es": "Las coordenadas geográficas del lugar.",
        "it": "Le coordinate geografiche del luogo.",
        "de": "Die Geokoordinaten des Ortes.",
        "fr": "Les coordonnées géographiques du lieu."
      },
      "pointer": {
        "target_entity": [
          "GeoShape",
          "GeoCoordinates"
        ]
      }
    },
    "latitude": {
      "attribute_kind": [
        "number",
        "text"
      ],
      "name": "latitude",
      "title": {
        "en": "Latitude",
        "pt": "Latitude",
        "es": "Latitud",
        "it": "Latitudine",
        "de": "Breitengrad",
        "fr": "Latitude"
      },
      "description": {
        "en": "The latitude of a location. For example ```37.42242``` (WGS 84).",
        "pt": "A latitude de um local. Por exemplo, ```37.42242``` (WGS 84).",
        "es": "La latitud de una ubicación. Por ejemplo, `37.42242` (WGS 84).",
        "it": "La latitudine di una posizione. Ad esempio ```37.42242``` (WGS 84).",
        "de": "Der Breitengrad eines Standortes. Zum Beispiel ```37.42242``` (WGS 84).",
        "fr": "La latitude d'un emplacement. Par exemple ```37.42242``` (WGS 84)."
      }
    },
    "longitude": {
      "attribute_kind": [
        "number",
        "text"
      ],
      "name": "longitude",
      "title": {
        "en": "Longitude",
        "pt": "Longitude",
        "es": "Longitud",
        "it": "Longitudine",
        "de": "Längengrad",
        "fr": "Longitude"
      },
      "description": {
        "en": "The longitude of a location. For example ```-122.08585``` (WGS 84).",
        "pt": "A longitude de um local. Por exemplo, ```-122.08585``` (WGS 84).",
        "es": "La longitud de una ubicación. Por ejemplo, `-122.08585` (WGS 84).",
        "it": "La longitudine di una posizione. Ad esempio ```-122.08585``` (WGS 84).",
        "de": "Der Längengrad eines Standortes. Zum Beispiel ```-122.08585``` (WGS 84).",
        "fr": "La longitude d'un emplacement. Par exemple ```-122.08585``` (WGS 84)."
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
    "branchCode": {
      "attribute_kind": [
        "text"
      ],
      "name": "branchCode",
      "title": {
        "en": "Branch Code",
        "pt": "Código da Filial",
        "es": "Código de Sucursal",
        "it": "Codice Filiale",
        "de": "Filialcode",
        "fr": "Code de Filiale"
      },
      "description": {
        "en": "A short textual code (also called \"store code\") that uniquely identifies a place of business. The code is typically assigned by the parentOrganization and used in structured URLs. For example, in the URL http://www.starbucks.co.uk/store-locator/etc/detail/3047 the code \"3047\" is a branchCode for a particular branch.",
        "pt": "Um código textual curto (também chamado de \"código da loja\") que identifica de forma única um local de negócios. O código é tipicamente atribuído pela \"parentOrganization\" e usado em URLs estruturadas. Por exemplo, na URL http://www.starbucks.co.uk/store-locator/etc/detail/3047, o código \"3047\" é um \"branchCode\" para uma filial específica.",
        "es": "Un código textual corto (también llamado \"código de tienda\") que identifica de forma única un lugar de negocio. El código es típicamente asignado por la \"parentOrganization\" y utilizado en URLs estructuradas. Por ejemplo, en la URL http://www.starbucks.co.uk/store-locator/etc/detail/3047, el código \"3047\" es un \"branchCode\" para una sucursal específica.",
        "it": "Un codice testuale breve (chiamato anche \"codice negozio\") che identifica in modo univoco un luogo di affari. Il codice è tipicamente assegnato dalla \"parentOrganization\" e utilizzato in URL strutturati. Ad esempio, nell'URL http://www.starbucks.co.uk/store-locator/etc/detail/3047, il codice \"3047\" è un \"branchCode\" per una filiale specifica.",
        "de": "Ein kurzer Textcode (auch „Ladencode“ genannt), der einen Geschäftsort eindeutig identifiziert. Der Code wird typischerweise von der \"parentOrganization\" zugewiesen und in strukturierten URLs verwendet. Zum Beispiel in der URL http://www.starbucks.co.uk/store-locator/etc/detail/3047 ist der Code „3047“ ein „branchCode“ für eine bestimmte Filiale.",
        "fr": "Un court code textuel (également appelé \"code de magasin\") qui identifie de manière unique un lieu d'affaires. Le code est généralement attribué par la \"parentOrganization\" et utilisé dans des URL structurées. Par exemple, dans l'URL http://www.starbucks.co.uk/store-locator/etc/detail/3047, le code \"3047\" est un \"branchCode\" pour une branche particulière."
      }
    },
    "hasDriveThroughService": {
      "attribute_kind": [
        "checkbox"
      ],
      "name": "hasDriveThroughService",
      "title": {
        "en": "Has Drive Through Service",
        "pt": "Tem Serviço Drive Through",
        "es": "Tiene Servicio Drive Through",
        "it": "Ha Servizio Drive Through",
        "de": "Hat Drive-Through-Service",
        "fr": "A un Service Drive Through"
      },
      "description": {
        "en": "Indicates whether some facility (e.g. FoodEstablishment, CovidTestingFacility) offers a service that can be used by driving through in a car. In the case of CovidTestingFacility such facilities could potentially help with social distancing from other potentially-infected users.",
        "pt": "Indica se alguma instalação (por exemplo, FoodEstablishment, CovidTestingFacility) oferece um serviço que pode ser utilizado dirigindo um carro. No caso de CovidTestingFacility, tais instalações poderiam potencialmente ajudar no distanciamento social de outros usuários potencialmente infectados.",
        "es": "Indica si alguna instalación (por ejemplo, FoodEstablishment, CovidTestingFacility) ofrece un servicio que se puede utilizar conduciendo un automóvil. En el caso de CovidTestingFacility, tales instalaciones podrían potencialmente ayudar con el distanciamiento social de otros usuarios potencialmente infectados.",
        "it": "Indica se una struttura (ad esempio, FoodEstablishment, CovidTestingFacility) offre un servizio utilizzabile tramite drive-through in auto. Nel caso di CovidTestingFacility, tali strutture potrebbero potenzialmente aiutare con il distanziamento sociale da altri utenti potenzialmente infetti.",
        "de": "Gibt an, ob eine Einrichtung (z.B. FoodEstablishment, CovidTestingFacility) einen Service anbietet, der per Drive-Through genutzt werden kann. Im Falle von CovidTestingFacility könnten solche Einrichtungen potenziell zur sozialen Distanzierung von anderen möglicherweise infizierten Nutzern beitragen.",
        "fr": "Indique si une installation (par exemple, FoodEstablishment, CovidTestingFacility) offre un service utilisable en passant en voiture (drive-through). Dans le cas d'un CovidTestingFacility, de telles installations pourraient potentiellement aider à la distanciation sociale par rapport à d'autres utilisateurs potentiellement infectés."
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
    "publicAccess": {
      "attribute_kind": [
        "checkbox"
      ],
      "name": "publicAccess",
      "title": {
        "en": "Public Access",
        "pt": "Acesso Público",
        "es": "Acceso Público",
        "it": "Accesso Pubblico",
        "de": "Öffentlicher Zugang",
        "fr": "Accès Public"
      },
      "description": {
        "en": "A flag to signal that the Place is open to public visitors. If this property is omitted there is no assumed default boolean value.",
        "pt": "Um sinalizador para indicar que o Local está aberto a visitantes públicos. Se esta propriedade for omitida, não há valor booleano padrão assumido.",
        "es": "Un indicador para señalar que el Lugar está abierto a visitantes públicos. Si esta propiedad se omite, no hay un valor booleano predeterminado asumido.",
        "it": "Un flag per segnalare che il Luogo è aperto ai visitatori pubblici. Se questa proprietà è omessa, non c'è un valore booleano predefinito assunto.",
        "de": "Ein Flag, das anzeigt, dass der Ort für öffentliche Besucher zugänglich ist. Falls diese Eigenschaft ausgelassen wird, gibt es keinen angenommenen standardmäßigen Booleschen Wert.",
        "fr": "Un drapeau pour signaler que le Lieu est ouvert aux visiteurs publics. Si cette propriété est omise, aucun valeur booléenne par défaut n'est supposée."
      }
    },
    "smokingAllowed": {
      "attribute_kind": [
        "checkbox"
      ],
      "name": "smokingAllowed",
      "title": {
        "en": "Smoking Allowed",
        "pt": "Fumadores Permitidos",
        "es": "Fumar Permitido",
        "it": "Fumo Consentito",
        "de": "Rauchen Erlaubt",
        "fr": "Fumer Autorisé"
      },
      "description": {
        "en": "Indicates whether it is allowed to smoke in the place, e.g. in the restaurant, hotel or hotel room.",
        "pt": "Indica se é permitido fumar no local, por exemplo, no restaurante, hotel ou quarto de hotel.",
        "es": "Indica si está permitido fumar en el lugar, por ejemplo, en el restaurante, hotel o habitación de hotel.",
        "it": "Indica se è consentito fumare nel locale, ad esempio nel ristorante, in hotel o nella camera d'hotel.",
        "de": "Gibt an, ob das Rauchen an diesem Ort erlaubt ist, z.B. im Restaurant, Hotel oder Hotelzimmer.",
        "fr": "Indique s'il est permis de fumer dans le lieu, par exemple dans le restaurant, l'hôtel ou la chambre d'hôtel."
      }
    },
    "tourBookingPage": {
      "attribute_kind": [
        "url"
      ],
      "name": "tourBookingPage",
      "title": {
        "en": "Tour Booking Page",
        "pt": "Página de Reserva de Excursões",
        "es": "Página de Reserva de Tours",
        "it": "Pagina di Prenotazione Tour",
        "de": "Tourbuchungsseite",
        "fr": "Page de Réservation de Visites"
      },
      "description": {
        "en": "A page providing information on how to book a tour of some Place, such as an Accommodation or ApartmentComplex in a real estate setting, as well as other kinds of tours as appropriate.",
        "pt": "Uma página que fornece informações sobre como reservar um passeio por algum Lugar, como um Alojamento ou Complexo de Apartamentos em um ambiente imobiliário, bem como outros tipos de passeios conforme apropriado.",
        "es": "Una página que proporciona información sobre cómo reservar un recorrido por algún Lugar, como un Alojamiento o un Complejo de Apartamentos en un entorno inmobiliario, así como otros tipos de recorridos según corresponda.",
        "it": "Una pagina che fornisce informazioni su come prenotare un tour di un Luogo, come un Alloggio o un Complesso di Appartamenti in un contesto immobiliare, così come altri tipi di tour, a seconda dei casi.",
        "de": "Eine Seite, die Informationen zur Buchung einer Tour für einen Ort wie eine Unterkunft oder einen Apartmentkomplex im Immobilienbereich sowie gegebenenfalls andere Arten von Touren bietet.",
        "fr": "Une page fournissant des informations sur la façon de réserver une visite d'un Lieu, tel qu'un Hébergement ou un Complexe d'appartements dans un cadre immobilier, ainsi que d'autres types de visites, le cas échéant."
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
    "additionalProperty": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "additionalProperty",
      "title": {
        "en": "Additional Property",
        "pt": "Propriedade Adicional",
        "es": "Propiedad Adicional",
        "it": "Proprietà Aggiuntiva",
        "de": "Zusätzliche Eigenschaft",
        "fr": "Propriété Supplémentaire"
      },
      "description": {
        "en": "A property-value pair representing an additional characteristic of the entity, e.g. a product feature or another characteristic for which there is no matching property in schema.org. Note: Publishers should be aware that applications designed to use specific schema.org properties (e.g. https://schema.org/width, https://schema.org/color, https://schema.org/gtin13, ...) will typically expect such data to be provided using those properties, rather than using the generic property/value mechanism.",
        "pt": "Um par propriedade-valor que representa uma característica adicional da entidade, por exemplo, uma característica do produto ou outra característica para a qual não há uma propriedade correspondente em schema.org. Nota: Os editores devem estar cientes de que as aplicações projetadas para usar propriedades específicas do schema.org (por exemplo, https://schema.org/width, https://schema.org/color, https://schema.org/gtin13, ...) normalmente esperam que tais dados sejam fornecidos usando essas propriedades, em vez de usar o mecanismo genérico de propriedade/valor.",
        "es": "Un par propiedad-valor que representa una característica adicional de la entidad, por ejemplo, una característica del producto u otra característica para la cual no hay una propiedad coincidente en schema.org. Nota: Los editores deben ser conscientes de que las aplicaciones diseñadas para usar propiedades específicas de schema.org (por ejemplo, https://schema.org/width, https://schema.org/color, https://schema.org/gtin13, ...) normalmente esperarán que dichos datos se proporcionen usando esas propiedades, en lugar de usar el mecanismo genérico de propiedad/valor.",
        "it": "Una coppia proprietà-valore che rappresenta una caratteristica aggiuntiva dell'entità, ad esempio una caratteristica del prodotto o un'altra caratteristica per la quale non esiste una proprietà corrispondente in schema.org. Nota: Gli editori dovrebbero essere consapevoli che le applicazioni progettate per utilizzare proprietà specifiche di schema.org (ad esempio, https://schema.org/width, https://schema.org/color, https://schema.org/gtin13, ...) in genere si aspettano che tali dati vengano forniti utilizzando tali proprietà, piuttosto che utilizzare il meccanismo generico proprietà/valore.",
        "de": "Ein Eigenschafts-Wert-Paar, das ein zusätzliches Merkmal der Entität darstellt, z. B. ein Produktmerkmal oder ein anderes Merkmal, für das es keine passende Eigenschaft in schema.org gibt. Hinweis: Publisher sollten sich bewusst sein, dass Anwendungen, die für die Verwendung spezifischer schema.org-Eigenschaften (z. B. https://schema.org/width, https://schema.org/color, https://schema.org/gtin13, ...) entwickelt wurden, in der Regel erwarten, dass solche Daten unter Verwendung dieser Eigenschaften bereitgestellt werden, anstatt den generischen Eigenschafts-/Wertmechanismus zu verwenden.",
        "fr": "Une paire propriété-valeur représentant une caractéristique supplémentaire de l'entité, par exemple une caractéristique de produit ou une autre caractéristique pour laquelle il n'existe pas de propriété correspondante dans schema.org. Remarque : Les éditeurs doivent être conscients que les applications conçues pour utiliser des propriétés schema.org spécifiques (par exemple, https://schema.org/width, https://schema.org/color, https://schema.org/gtin13, ...) s'attendent généralement à ce que ces données soient fournies à l'aide de ces propriétés, plutôt que d'utiliser le mécanisme générique propriété/valeur."
      },
      "pointer": {
        "target_entity": "PropertyValue"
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
    "geoContains": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "geoContains",
      "title": {
        "en": "Geo Contains",
        "pt": "Geo Contém",
        "es": "Geo Contiene",
        "it": "Geo Contiene",
        "de": "Geo enthält",
        "fr": "Geo Contient"
      },
      "description": {
        "en": "Represents a relationship between two geometries (or the places they represent), relating a containing geometry to a contained geometry. \"a contains b iff no points of b lie in the exterior of a, and at least one point of the interior of b lies in the interior of a\". As defined in DE-9IM.",
        "pt": "Representa uma relação entre duas geometrias (ou os locais que representam), relacionando uma geometria contida a uma geometria que a contém. \"a contém b se nenhum ponto de b estiver no exterior de a, e pelo menos um ponto do interior de b estiver no interior de a\". Conforme definido em DE-9IM.",
        "es": "Representa una relación entre dos geometrías (o los lugares que representan), relacionando una geometría contenedora con una geometría contenida. \"a contiene b si ningún punto de b se encuentra en el exterior de a, y al menos un punto del interior de b se encuentra en el interior de a\". Tal como se define en DE-9IM.",
        "it": "Rappresenta una relazione tra due geometrie (o i luoghi che esse rappresentano), che mette in relazione una geometria contenente con una geometria contenuta. \"a contiene b se nessun punto di b si trova all'esterno di a, e almeno un punto dell'interno di b si trova all'interno di a\". Come definito in DE-9IM.",
        "de": "Stellt eine Beziehung zwischen zwei Geometrien (oder den Orten, die sie repräsentieren) dar, die eine enthaltende Geometrie mit einer enthaltenen Geometrie in Beziehung setzt. „a enthält b, wenn keine Punkte von b im Äußeren von a liegen und mindestens ein Punkt des Inneren von b im Inneren von a liegt“. Wie in DE-9IM definiert.",
        "fr": "Représente une relation entre deux géométries (ou les lieux qu'elles représentent), reliant une géométrie contenante à une géométrie contenue. \"a contient b si aucun point de b ne se trouve à l'extérieur de a, et qu'au moins un point de l'intérieur de b se trouve à l'intérieur de a\". Tel que défini dans DE-9IM."
      },
      "pointer": {
        "target_entity": [
          "Place",
          "GeospatialGeometry"
        ]
      }
    },
    "geoCoveredBy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "geoCoveredBy",
      "title": {
        "en": "Geo Covered By",
        "pt": "Geo Coberto por",
        "es": "Geo Cubierto Por",
        "it": "Geo Coperto Da",
        "de": "Geo bedeckt von",
        "fr": "Geo Couvert par"
      },
      "description": {
        "en": "Represents a relationship between two geometries (or the places they represent), relating a geometry to another that covers it. As defined in DE-9IM.",
        "pt": "Representa uma relação entre duas geometrias (ou os locais que representam), relacionando uma geometria a outra que a cobre. Conforme definido em DE-9IM.",
        "es": "Representa una relación entre dos geometrías (o los lugares que representan), relacionando una geometría con otra que la cubre. Tal como se define en DE-9IM.",
        "it": "Rappresenta una relazione tra due geometrie (o i luoghi che esse rappresentano), che mette in relazione una geometria con un'altra che la copre. Come definito in DE-9IM.",
        "de": "Stellt eine Beziehung zwischen zwei Geometrien (oder den Orten, die sie repräsentieren) dar, die eine Geometrie mit einer anderen in Beziehung setzt, die sie abdeckt. Wie in DE-9IM definiert.",
        "fr": "Représente une relation entre deux géométries (ou les lieux qu'elles représentent), reliant une géométrie à une autre qui la couvre. Tel que défini dans DE-9IM."
      },
      "pointer": {
        "target_entity": [
          "GeospatialGeometry",
          "Place"
        ]
      }
    },
    "geoCovers": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "geoCovers",
      "title": {
        "en": "Geo Covers",
        "pt": "Coberturas Geográficas",
        "es": "Cubiertas Geográficas",
        "it": "Coperture Geografiche",
        "de": "Geo-Abdeckungen",
        "fr": "Couvertures Géographiques"
      },
      "description": {
        "en": "Represents a relationship between two geometries (or the places they represent), relating a covering geometry to a covered geometry. \"Every point of b is a point of (the interior or boundary of) a\". As defined in DE-9IM.",
        "pt": "Representa uma relação entre duas geometrias (ou os locais que elas representam), relacionando uma geometria de cobertura a uma geometria coberta. \"Cada ponto de b é um ponto do (interior ou limite de) a\". Conforme definido em DE-9IM.",
        "es": "Representa una relación entre dos geometrías (o los lugares que representan), relacionando una geometría de cobertura con una geometría cubierta. \"Cada punto de b es un punto del (interior o límite de) a\". Tal como se define en DE-9IM.",
        "it": "Rappresenta una relazione tra due geometrie (o i luoghi che esse rappresentano), che mette in relazione una geometria di copertura con una geometria coperta. \"Ogni punto di b è un punto dell' (interno o confine di) a\". Come definito in DE-9IM.",
        "de": "Stellt eine Beziehung zwischen zwei Geometrien (oder den Orten, die sie repräsentieren) dar, die eine abdeckende Geometrie mit einer abgedeckten Geometrie in Beziehung setzt. „Jeder Punkt von b ist ein Punkt des (Inneren oder der Grenze von) a“. Wie in DE-9IM definiert.",
        "fr": "Représente une relation entre deux géométries (ou les lieux qu'elles représentent), reliant une géométrie de couverture à une géométrie couverte. \"Chaque point de b est un point de (l'intérieur ou le bord de) a\". Tel que défini dans DE-9IM."
      },
      "pointer": {
        "target_entity": [
          "GeospatialGeometry",
          "Place"
        ]
      }
    },
    "geoCrosses": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "geoCrosses",
      "title": {
        "en": "Geo Crosses",
        "pt": "Geo Cruza",
        "es": "Geo Cruza",
        "it": "Geo Incrocia",
        "de": "Geo überkreuzt",
        "fr": "Geo Croise"
      },
      "description": {
        "en": "Represents a relationship between two geometries (or the places they represent), relating a geometry to another that crosses it: \"a crosses b: they have some but not all interior points in common, and the dimension of the intersection is less than that of at least one of them\". As defined in DE-9IM.",
        "pt": "Representa uma relação entre duas geometrias (ou os locais que representam), relacionando uma geometria a outra que a cruza: \"a cruza b: elas têm alguns, mas não todos os pontos interiores em comum, e a dimensão da interseção é menor do que a de pelo menos uma delas\". Conforme definido em DE-9IM.",
        "es": "Representa una relación entre dos geometrías (o los lugares que representan), relacionando una geometría con otra que la cruza: \"a cruza b: tienen algunos, pero no todos los puntos interiores en común, y la dimensión de la intersección es menor que la de al menos una de ellas\". Tal como se define en DE-9IM.",
        "it": "Rappresenta una relazione tra due geometrie (o i luoghi che esse rappresentano), che mette in relazione una geometria con un'altra che la incrocia: \"a incrocia b: hanno alcuni ma non tutti i punti interni in comune, e la dimensione dell'intersezione è inferiore a quella di almeno una di esse\". Come definito in DE-9IM.",
        "de": "Stellt eine Beziehung zwischen zwei Geometrien (oder den Orten, die sie repräsentieren) dar, die eine Geometrie mit einer anderen in Beziehung setzt, die sie kreuzt: „a kreuzt b: sie haben einige, aber nicht alle inneren Punkte gemeinsam, und die Dimension des Schnittpunkts ist kleiner als die von mindestens einer von ihnen“. Wie in DE-9IM definiert.",
        "fr": "Représente une relation entre deux géométries (ou les lieux qu'elles représentent), reliant une géométrie à une autre qui la croise : \"a croise b : elles ont certains mais pas tous les points intérieurs en commun, et la dimension de l'intersection est inférieure à celle d'au moins l'une d'entre elles\". Tel que défini dans DE-9IM."
      },
      "pointer": {
        "target_entity": [
          "Place",
          "GeospatialGeometry"
        ]
      }
    },
    "geoDisjoint": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "geoDisjoint",
      "title": {
        "en": "Geo Disjoint",
        "pt": "Geo Disjuntos",
        "es": "Geo Disjuntos",
        "it": "Geo Disgiunti",
        "de": "Geo Disjoint",
        "fr": "Geo Disjoints"
      },
      "description": {
        "en": "Represents spatial relations in which two geometries (or the places they represent) are topologically disjoint: \"they have no point in common. They form a set of disconnected geometries.\" (A symmetric relationship, as defined in DE-9IM.).",
        "pt": "Representa relações espaciais em que duas geometrias (ou os locais que representam) são topologicamente disjuntas: \"não têm nenhum ponto em comum. Formam um conjunto de geometrias desconectadas.\" (Uma relação simétrica, conforme definida em DE-9IM.).",
        "es": "Representa relaciones espaciales en las que dos geometrías (o los lugares que representan) son topológicamente disjuntas: \"no tienen ningún punto en común. Forman un conjunto de geometrías desconectadas.\" (Una relación simétrica, tal como se define en DE-9IM.).",
        "it": "Rappresenta relazioni spaziali in cui due geometrie (o i luoghi che esse rappresentano) sono topologicamente disgiunte: \"non hanno alcun punto in comune. Formano un insieme di geometrie disconnesse.\" (Una relazione simmetrica, come definito in DE-9IM.).",
        "de": "Stellt räumliche Beziehungen dar, bei denen zwei Geometrien (oder die Orte, die sie repräsentieren) topologisch disjunkt sind: „Sie haben keinen Punkt gemeinsam. Sie bilden eine Menge unzusammenhängender Geometrien.“ (Eine symmetrische Beziehung, wie in DE-9IM definiert.).",
        "fr": "Représente des relations spatiales dans lesquelles deux géométries (ou les lieux qu'elles représentent) sont topologiquement disjointes : \"elles n'ont aucun point en commun. Elles forment un ensemble de géométries déconnectées.\" (Une relation symétrique, telle que définie dans DE-9IM.)."
      },
      "pointer": {
        "target_entity": [
          "Place",
          "GeospatialGeometry"
        ]
      }
    },
    "geoEquals": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "geoEquals",
      "title": {
        "en": "Geo Equals",
        "pt": "Geo Iguais",
        "es": "Geo Iguales",
        "it": "Geo Uguali",
        "de": "Geo-Gleich",
        "fr": "Geo Égales"
      },
      "description": {
        "en": "Represents spatial relations in which two geometries (or the places they represent) are topologically equal, as defined in DE-9IM. \"Two geometries are topologically equal if their interiors intersect and no part of the interior or boundary of one geometry intersects the exterior of the other\" (a symmetric relationship).",
        "pt": "Representa relações espaciais em que duas geometrias (ou os locais que representam) são topologicamente iguais, conforme definido em DE-9IM. \"Duas geometrias são topologicamente iguais se seus interiores se intersectam e nenhuma parte do interior ou limite de uma geometria intersecta o exterior da outra\" (uma relação simétrica).",
        "es": "Representa relaciones espaciales en las que dos geometrías (o los lugares que representan) son topológicamente iguales, tal como se define en DE-9IM. \"Dos geometrías son topológicamente iguales si sus interiores se intersecan y ninguna parte del interior o límite de una geometría interseca el exterior de la otra\" (una relación simétrica).",
        "it": "Rappresenta relazioni spaziali in cui due geometrie (o i luoghi che esse rappresentano) sono topologicamente uguali, come definito in DE-9IM. \"Due geometrie sono topologicamente uguali se i loro interni si intersecano e nessuna parte dell'interno o del confine di una geometria interseca l'esterno dell'altra\" (una relazione simmetrica).",
        "de": "Stellt räumliche Beziehungen dar, bei denen zwei Geometrien (oder die Orte, die sie repräsentieren) topologisch gleich sind, wie in DE-9IM definiert. „Zwei Geometrien sind topologisch gleich, wenn sich ihre Inneren überschneiden und kein Teil des Inneren oder der Grenze einer Geometrie das Äußere der anderen überschneidet“ (eine symmetrische Beziehung).",
        "fr": "Représente des relations spatiales dans lesquelles deux géométries (ou les lieux qu'elles représentent) sont topologiquement égales, tel que défini dans DE-9IM. \"Deux géométries sont topologiquement égales si leurs intérieurs se recoupent et qu'aucune partie de l'intérieur ou du contour d'une géométrie ne recoupe l'extérieur de l'autre\" (une relation symétrique)."
      },
      "pointer": {
        "target_entity": [
          "GeospatialGeometry",
          "Place"
        ]
      }
    },
    "geoIntersects": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "geoIntersects",
      "title": {
        "en": "Geo Intersects",
        "pt": "Geo Intersecta",
        "es": "Geo Intersecta",
        "it": "Geo Interseca",
        "de": "Geo schneidet sich",
        "fr": "Geo Intersecte"
      },
      "description": {
        "en": "Represents spatial relations in which two geometries (or the places they represent) have at least one point in common. As defined in DE-9IM.",
        "pt": "Representa relações espaciais em que duas geometrias (ou os locais que representam) têm pelo menos um ponto em comum. Conforme definido em DE-9IM.",
        "es": "Representa relaciones espaciales en las que dos geometrías (o los lugares que representan) tienen al menos un punto en común. Tal como se define en DE-9IM.",
        "it": "Rappresenta relazioni spaziali in cui due geometrie (o i luoghi che esse rappresentano) hanno almeno un punto in comune. Come definito in DE-9IM.",
        "de": "Stellt räumliche Beziehungen dar, bei denen zwei Geometrien (oder die Orte, die sie repräsentieren) mindestens einen Punkt gemeinsam haben. Wie in DE-9IM definiert.",
        "fr": "Représente des relations spatiales dans lesquelles deux géométries (ou les lieux qu'elles représentent) ont au moins un point en commun. Tel que défini dans DE-9IM."
      },
      "pointer": {
        "target_entity": [
          "Place",
          "GeospatialGeometry"
        ]
      }
    },
    "geoOverlaps": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "geoOverlaps",
      "title": {
        "en": "Geo Overlaps",
        "pt": "Geo Sobreposições",
        "es": "Geo Superposiciones",
        "it": "Geo Sovrapposizioni",
        "de": "Geo-Überlappungen",
        "fr": "Chevauchements Géographiques"
      },
      "description": {
        "en": "Represents a relationship between two geometries (or the places they represent), relating a geometry to another that geospatially overlaps it, i.e. they have some but not all points in common. As defined in DE-9IM.",
        "pt": "Representa uma relação entre duas geometrias (ou os locais que representam), relacionando uma geometria a outra que a sobrepõe geoespacialmente, ou seja, elas têm alguns, mas não todos os pontos em comum. Conforme definido em DE-9IM.",
        "es": "Representa una relación entre dos geometrías (o los lugares que representan), relacionando una geometría con otra que la superpone geoespacialmente, es decir, tienen algunos, pero no todos los puntos en común. Tal como se define en DE-9IM.",
        "it": "Rappresenta una relazione tra due geometrie (o i luoghi che rappresentano), che mette in relazione una geometria con un'altra che la sovrappone geospatialmente, cioè hanno alcuni ma non tutti i punti in comune. Come definito in DE-9IM.",
        "de": "Stellt eine Beziehung zwischen zwei Geometrien (oder den Orten, die sie repräsentieren) dar, die eine Geometrie mit einer anderen in Beziehung setzt, die sie geospatially überlappt, d.h. sie haben einige, aber nicht alle Punkte gemeinsam. Wie in DE-9IM definiert.",
        "fr": "Représente une relation entre deux géométries (ou les lieux qu'elles représentent), reliant une géométrie à une autre qui la chevauche géospatialement, c'est-à-dire qu'elles ont certains, mais pas tous les points en commun. Tel que défini dans DE-9IM."
      },
      "pointer": {
        "target_entity": [
          "GeospatialGeometry",
          "Place"
        ]
      }
    },
    "geoTouches": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "geoTouches",
      "title": {
        "en": "Geo Touches",
        "pt": "Geo Toca",
        "es": "Geo Toca",
        "it": "Geo Tocca",
        "de": "Geo Touches",
        "fr": "Geo Touche"
      },
      "description": {
        "en": "Represents spatial relations in which two geometries (or the places they represent) touch: \"they have at least one boundary point in common, but no interior points.\" (A symmetric relationship, as defined in DE-9IM.).",
        "pt": "Representa relações espaciais em que duas geometrias (ou os locais que representam) se tocam: \"têm pelo menos um ponto de limite em comum, mas nenhum ponto interior.\" (Uma relação simétrica, conforme definida em DE-9IM.).",
        "es": "Representa relaciones espaciales en las que dos geometrías (o los lugares que representan) se tocan: \"tienen al menos un punto de límite en común, pero ningún punto interior.\" (Una relación simétrica, tal como se define en DE-9IM.).",
        "it": "Rappresenta relazioni spaziali in cui due geometrie (o i luoghi che esse rappresentano) si toccano: \"hanno almeno un punto di confine in comune, ma nessun punto interno.\" (Una relazione simmetrica, come definito in DE-9IM.).",
        "de": "Stellt räumliche Beziehungen dar, bei denen sich zwei Geometrien (oder die Orte, die sie repräsentieren) berühren: „Sie haben mindestens einen Grenzpunkt gemeinsam, aber keine inneren Punkte.“ (Eine symmetrische Beziehung, wie in DE-9IM definiert.).",
        "fr": "Représente des relations spatiales dans lesquelles deux géométries (ou les lieux qu'elles représentent) se touchent : \"elles ont au moins un point de frontière en commun, mais pas de points intérieurs.\" (Une relation symétrique, telle que définie dans DE-9IM.)."
      },
      "pointer": {
        "target_entity": [
          "Place",
          "GeospatialGeometry"
        ]
      }
    },
    "geoWithin": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "geoWithin",
      "title": {
        "en": "Geo Within",
        "pt": "Geo Dentro",
        "es": "Geo Dentro",
        "it": "Geo All'interno",
        "de": "Geo innerhalb",
        "fr": "Geo À l'intérieur"
      },
      "description": {
        "en": "Represents a relationship between two geometries (or the places they represent), relating a geometry to one that contains it, i.e. it is inside (i.e. within) its interior. As defined in DE-9IM.",
        "pt": "Representa uma relação entre duas geometrias (ou os locais que representam), relacionando uma geometria a uma que a contém, ou seja, está dentro (i.e. dentro) de seu interior. Conforme definido em DE-9IM.",
        "es": "Representa una relación entre dos geometrías (o los lugares que representan), relacionando una geometría con otra que la contiene, es decir, está dentro (es decir, dentro) de su interior. Tal como se define en DE-9IM.",
        "it": "Rappresenta una relazione tra due geometrie (o i luoghi che esse rappresentano), che mette in relazione una geometria con una che la contiene, cioè è all'interno (cioè dentro) del suo interno. Come definito in DE-9IM.",
        "de": "Stellt eine Beziehung zwischen zwei Geometrien (oder den Orten, die sie repräsentieren) dar, die eine Geometrie mit einer anderen in Beziehung setzt, die sie enthält, d.h. sie befindet sich innerhalb (d.h. innerhalb) ihres Inneren. Wie in DE-9IM definiert.",
        "fr": "Représente une relation entre deux géométries (ou les lieux qu'elles représentent), reliant une géométrie à une qui la contient, c'est-à-dire qu'elle est à l'intérieur (c'est-à-dire dans) son intérieur. Tel que défini dans DE-9IM."
      },
      "pointer": {
        "target_entity": [
          "GeospatialGeometry",
          "Place"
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
    "hasMap": {
      "attribute_kind": [
        "url",
        "pointer"
      ],
      "name": "hasMap",
      "title": {
        "en": "Has Map",
        "pt": "Tem Mapa",
        "es": "Tiene Mapa",
        "it": "Ha Mappa",
        "de": "Hat Karte",
        "fr": "A une Carte"
      },
      "description": {
        "en": "A URL to a map of the place.",
        "pt": "Um URL para um mapa do local.",
        "es": "Una URL a un mapa del lugar.",
        "it": "Un URL per una mappa del luogo.",
        "de": "Eine URL zu einer Karte des Ortes.",
        "fr": "Une URL vers une carte du lieu."
      },
      "pointer": {
        "target_entity": "Map"
      }
    },
    "openingHoursSpecification": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "openingHoursSpecification",
      "title": {
        "en": "Opening Hours Specification",
        "pt": "Especificação de Horário de Funcionamento",
        "es": "Especificación de Horario de Apertura",
        "it": "Specifica Orari di Apertura",
        "de": "Öffnungszeiten",
        "fr": "Spécification des Heures d'Ouverture"
      },
      "description": {
        "en": "The opening hours of a certain place.",
        "pt": "O horário de funcionamento de um determinado local.",
        "es": "El horario de apertura de un determinado lugar.",
        "it": "Gli orari di apertura di un determinato luogo.",
        "de": "Die Öffnungszeiten eines bestimmten Ortes.",
        "fr": "Les heures d'ouverture d'un certain lieu."
      },
      "pointer": {
        "target_entity": "OpeningHoursSpecification"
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
    "specialOpeningHoursSpecification": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "specialOpeningHoursSpecification",
      "title": {
        "en": "Special Opening Hours Specification",
        "pt": "Especificação de Horário de Funcionamento Especial",
        "es": "Especificación de Horario de Apertura Especial",
        "it": "Specifica Orari di Apertura Speciali",
        "de": "Spezielle Öffnungszeiten",
        "fr": "Spécification des Heures d'Ouverture Spéciales"
      },
      "description": {
        "en": "The special opening hours of a certain place. Use this to explicitly override general opening hours brought in scope by openingHoursSpecification or openingHours.",
        "pt": "O horário de funcionamento especial de um determinado local. Use isso para substituir explicitamente o horário de funcionamento geral trazido pelo \"openingHoursSpecification\" ou \"openingHours\".",
        "es": "El horario de apertura especial de un determinado lugar. Utilice esto para anular explícitamente el horario de apertura general proporcionado por \"openingHoursSpecification\" o \"openingHours\".",
        "it": "Gli orari di apertura speciali di un determinato luogo. Usare ciò per sovrascrivere esplicitamente gli orari di apertura generali definiti da \"openingHoursSpecification\" o \"openingHours\".",
        "de": "Die speziellen Öffnungszeiten eines bestimmten Ortes. Verwenden Sie dies, um die allgemeinen Öffnungszeiten, die durch \"openingHoursSpecification\" oder \"openingHours\" angegeben werden, explizit zu überschreiben.",
        "fr": "Les heures d'ouverture spéciales d'un certain lieu. Utilisez ceci pour annuler explicitement les heures d'ouverture générales définies par \"openingHoursSpecification\" ou \"openingHours\"."
      },
      "pointer": {
        "target_entity": "OpeningHoursSpecification"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ACCOMMODATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Accommodation",
  "title": {
    "en": "Accommodation",
    "pt": "Alojamento",
    "es": "Alojamiento",
    "it": "Alloggio",
    "de": "Unterkunft",
    "fr": "Hébergement"
  },
  "description": {
    "pt": "Alojamento físico destinado a hospedagem ou residência, como um quarto de hotel, casa ou apartamento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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
            "counterpart_entity": "Apartment",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "CampingPitch",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "House",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Room",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Suite",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "accommodationCategory": {
      "attribute_kind": [
        "text"
      ],
      "name": "accommodationCategory",
      "title": {
        "en": "Accommodation Category",
        "pt": "Categoria de Acomodação",
        "es": "Categoría de Alojamiento",
        "it": "Categoria di Alloggio",
        "de": "Unterkunftskategorie",
        "fr": "Catégorie d'Hébergement"
      },
      "description": {
        "en": "Category of an Accommodation, following real estate conventions, e.g. RESO (see PropertySubType, and PropertyType fields for suggested values).",
        "pt": "Categoria de uma Acomodação, seguindo as convenções imobiliárias, por exemplo, RESO (ver PropertySubType e campos PropertyType para valores sugeridos).",
        "es": "Categoría de un alojamiento, siguiendo las convenciones inmobiliarias, por ejemplo, RESO (ver PropertySubType y los campos PropertyType para los valores sugeridos).",
        "it": "Categoria di un alloggio, seguendo le convenzioni immobiliari, ad esempio RESO (vedi PropertySubType e i campi PropertyType per i valori suggeriti).",
        "de": "Kategorie einer Unterkunft, gemäß Immobilienkonventionen, z.B. RESO (siehe PropertySubType und PropertyType Felder für vorgeschlagene Werte).",
        "fr": "Catégorie d'un hébergement, suivant les conventions immobilières, par exemple RESO (voir PropertySubType et les champs PropertyType pour les valeurs suggérées)."
      }
    },
    "floorLevel": {
      "attribute_kind": [
        "text"
      ],
      "name": "floorLevel",
      "title": {
        "en": "Floor Level",
        "pt": "Nível do Andar",
        "es": "Nivel de Piso",
        "it": "Livello del Piano",
        "de": "Ebene",
        "fr": "Niveau d'Étage"
      },
      "description": {
        "en": "The floor level for an Accommodation in a multi-storey building. Since counting systems vary internationally, the local system should be used where possible.",
        "pt": "O nível do andar para uma Acomodação em um edifício de vários andares. Como os sistemas de contagem variam internacionalmente, o sistema local deve ser usado sempre que possível.",
        "es": "El nivel del piso para un alojamiento en un edificio de varios pisos. Dado que los sistemas de conteo varían internacionalmente, se debe usar el sistema local siempre que sea posible.",
        "it": "Il livello del piano per un alloggio in un edificio a più piani. Poiché i sistemi di conteggio variano a livello internazionale, il sistema locale dovrebbe essere utilizzato quando possibile.",
        "de": "Die Stockwerksebene einer Unterkunft in einem mehrstöckigen Gebäude. Da Zählsysteme international variieren, sollte möglichst das lokale System verwendet werden.",
        "fr": "Le niveau d'étage d'un hébergement dans un immeuble à plusieurs étages. Étant donné que les systèmes de numérotation varient internationalement, le système local doit être utilisé si possible."
      }
    },
    "numberOfBathroomsTotal": {
      "attribute_kind": [
        "number"
      ],
      "name": "numberOfBathroomsTotal",
      "title": {
        "en": "Number Of Bathrooms Total",
        "pt": "Número Total de Banheiros",
        "es": "Número Total de Baños",
        "it": "Numero Totale di Bagni",
        "de": "Gesamtzahl der Badezimmer",
        "fr": "Nombre total de salles de bains"
      },
      "description": {
        "en": "The total integer number of bathrooms in some Accommodation, following real estate conventions as documented in RESO: \"The simple sum of the number of bathrooms. For example for a property with two Full Bathrooms and one Half Bathroom, the Bathrooms Total Integer will be 3.\".",
        "pt": "O número inteiro total de banheiros em uma Acomodação, seguindo as convenções imobiliárias documentadas em RESO: 'A soma simples do número de banheiros. Por exemplo, para uma propriedade com dois banheiros completos e um meio banheiro, o Bathrooms Total Integer será 3.'",
        "es": "El número entero total de baños en un Alojamiento, siguiendo las convenciones inmobiliarias documentadas en RESO: 'La suma simple del número de baños. Por ejemplo, para una propiedad con dos baños completos y un medio baño, el Bathrooms Total Integer será 3.'",
        "it": "Il numero intero totale di bagni in un alloggio, seguendo le convenzioni immobiliari documentate in RESO: 'La semplice somma del numero di bagni. Ad esempio, per una proprietà con due bagni completi e un mezzo bagno, il Bathrooms Total Integer sarà 3.'",
        "de": "Die gesamte ganzzahlige Anzahl der Badezimmer in einer Unterkunft, gemäß den in RESO dokumentierten Immobilienkonventionen: 'Die einfache Summe der Anzahl der Badezimmer. Zum Beispiel ist für eine Immobilie mit zwei Vollbädern und einem halben Bad der Bathrooms Total Integer 3.'",
        "fr": "Le nombre entier total de salles de bains dans un hébergement, suivant les conventions immobilières documentées dans RESO : 'La simple somme du nombre de salles de bains. Par exemple, pour une propriété avec deux salles de bains complètes et une demi-salle de bain, le nombre entier total de salles de bains sera 3.'"
      }
    },
    "numberOfFullBathrooms": {
      "attribute_kind": [
        "number"
      ],
      "name": "numberOfFullBathrooms",
      "title": {
        "en": "Number Of Full Bathrooms",
        "pt": "Número de Banheiros Completos",
        "es": "Número de Baños Completos",
        "it": "Numero di Bagni Completi",
        "de": "Anzahl der Vollbäder",
        "fr": "Nombre de Salles de Bains Complètes"
      },
      "description": {
        "en": "Number of full bathrooms - The total number of full and ¾ bathrooms in an Accommodation. This corresponds to the BathroomsFull field in RESO.",
        "pt": "Número de banheiros completos - O número total de banheiros completos e ¾ em uma Acomodação. Isso corresponde ao campo BathroomsFull em RESO.",
        "es": "Número de baños completos - El número total de baños completos y de ¾ en un Alojamiento. Esto corresponde al campo BathroomsFull en RESO.",
        "it": "Numero di bagni completi - Il numero totale di bagni completi e a ¾ in un alloggio. Questo corrisponde al campo BathroomsFull in RESO.",
        "de": "Anzahl der Vollbäder – Die Gesamtzahl der Voll- und ¾-Bäder in einer Unterkunft. Dies entspricht dem Feld BathroomsFull in RESO.",
        "fr": "Nombre de salles de bains complètes - Le nombre total de salles de bains complètes et ¾ dans un hébergement. Cela correspond au champ BathroomsFull dans RESO."
      }
    },
    "numberOfPartialBathrooms": {
      "attribute_kind": [
        "number"
      ],
      "name": "numberOfPartialBathrooms",
      "title": {
        "en": "Number Of Partial Bathrooms",
        "pt": "Número de Banheiros Parciais",
        "es": "Número de Baños Parciales",
        "it": "Numero di Bagni Parziali",
        "de": "Anzahl der Teilbäder",
        "fr": "Nombre de Salles de Bains Partielles"
      },
      "description": {
        "en": "Number of partial bathrooms - The total number of half and ¼ bathrooms in an Accommodation. This corresponds to the BathroomsPartial field in RESO.",
        "pt": "Número de banheiros parciais - O número total de banheiros de meio e ¼ em uma Acomodação. Isso corresponde ao campo BathroomsPartial em RESO.",
        "es": "Número de baños parciales - El número total de medios baños y de ¼ en un Alojamiento. Esto corresponde al campo BathroomsPartial en RESO.",
        "it": "Numero di bagni parziali - Il numero totale di mezzi bagni e ¼ in un alloggio. Questo corrisponde al campo BathroomsPartial in RESO.",
        "de": "Anzahl der Teilbäder – Die Gesamtzahl der halben und ¼-Bäder in einer Unterkunft. Dies entspricht dem Feld BathroomsPartial in RESO.",
        "fr": "Nombre de salles de bains partielles - Le nombre total de demi-salles de bains et ¼ dans un hébergement. Cela correspond au champ BathroomsPartial dans RESO."
      }
    },
    "permittedUsage": {
      "attribute_kind": [
        "text"
      ],
      "name": "permittedUsage",
      "title": {
        "en": "Permitted Usage",
        "pt": "Uso Permitido",
        "es": "Uso Permitido",
        "it": "Uso Consentito",
        "de": "Zulässige Nutzung",
        "fr": "Usage Autorisé"
      },
      "description": {
        "en": "Indications regarding the permitted usage of the accommodation.",
        "pt": "Indicações relativas ao uso permitido da acomodação.",
        "es": "Indicaciones relativas al uso permitido del alojamiento.",
        "it": "Indicazioni relative all'uso consentito dell'alloggio.",
        "de": "Angaben zur zulässigen Nutzung der Unterkunft.",
        "fr": "Indications concernant l'usage autorisé de l'hébergement."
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
    "tourBookingPage": {
      "attribute_kind": [
        "url"
      ],
      "name": "tourBookingPage",
      "title": {
        "en": "Tour Booking Page",
        "pt": "Página de Reserva de Excursões",
        "es": "Página de Reserva de Tours",
        "it": "Pagina di Prenotazione Tour",
        "de": "Tourbuchungsseite",
        "fr": "Page de Réservation de Visites"
      },
      "description": {
        "en": "A page providing information on how to book a tour of some Place, such as an Accommodation or ApartmentComplex in a real estate setting, as well as other kinds of tours as appropriate.",
        "pt": "Uma página que fornece informações sobre como reservar um passeio por algum Lugar, como um Alojamento ou Complexo de Apartamentos em um ambiente imobiliário, bem como outros tipos de passeios conforme apropriado.",
        "es": "Una página que proporciona información sobre cómo reservar un recorrido por algún Lugar, como un Alojamiento o un Complejo de Apartamentos en un entorno inmobiliario, así como otros tipos de recorridos según corresponda.",
        "it": "Una pagina che fornisce informazioni su come prenotare un tour di un Luogo, come un Alloggio o un Complesso di Appartamenti in un contesto immobiliare, così come altri tipi di tour, a seconda dei casi.",
        "de": "Eine Seite, die Informationen zur Buchung einer Tour für einen Ort wie eine Unterkunft oder einen Apartmentkomplex im Immobilienbereich sowie gegebenenfalls andere Arten von Touren bietet.",
        "fr": "Une page fournissant des informations sur la façon de réserver une visite d'un Lieu, tel qu'un Hébergement ou un Complexe d'appartements dans un cadre immobilier, ainsi que d'autres types de visites, le cas échéant."
      }
    },
    "yearBuilt": {
      "attribute_kind": [
        "number"
      ],
      "name": "yearBuilt",
      "title": {
        "en": "Year Built",
        "pt": "Ano de Construção",
        "es": "Año de Construcción",
        "it": "Anno di Costruzione",
        "de": "Baujahr",
        "fr": "Année de Construction"
      },
      "description": {
        "en": "The year an Accommodation was constructed. This corresponds to the YearBuilt field in RESO.",
        "pt": "O ano em que uma Acomodação foi construída. Isso corresponde ao campo \"YearBuilt\" em RESO.",
        "es": "El año en que se construyó un Alojamiento. Esto corresponde al campo \"YearBuilt\" en RESO.",
        "it": "L'anno in cui è stato costruito un Alloggio. Ciò corrisponde al campo \"YearBuilt\" in RESO.",
        "de": "Das Baujahr einer Unterkunft. Dies entspricht dem Feld \"YearBuilt\" in RESO.",
        "fr": "L'année de construction d'un hébergement. Ceci correspond au champ \"YearBuilt\" dans RESO."
      }
    },
    "floorSize": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "floorSize",
      "title": {
        "en": "Floor Size",
        "pt": "Tamanho da Planta",
        "es": "Superficie",
        "it": "Dimensione del Piano",
        "de": "Grundfläche",
        "fr": "Superficie de l'Étage"
      },
      "description": {
        "en": "The size of the accommodation, e.g. in square meter or squarefoot. Typical unit code(s): MTK for square meter, FTK for square foot, or YDK for square yard.",
        "pt": "O tamanho da acomodação, por exemplo, em metros quadrados ou pés quadrados. Códigos de unidade típicos: MTK para metro quadrado, FTK para pé quadrado ou YDK para jarda quadrada.",
        "es": "El tamaño del alojamiento, por ejemplo, en metros cuadrados o pies cuadrados. Códigos de unidad típicos: MTK para metro cuadrado, FTK para pie cuadrado o YDK para yarda cuadrada.",
        "it": "La dimensione dell'alloggio, ad esempio, in metri quadrati o piedi quadrati. Codici unità tipici: MTK per metro quadrato, FTK per piede quadrato o YDK per iarda quadrata.",
        "de": "Die Größe der Unterkunft, z.B. in Quadratmetern oder Quadratfuß. Typische Einheitencodes: MTK für Quadratmeter, FTK für Quadratfuß oder YDK für Quadratyard.",
        "fr": "La taille de l'hébergement, par exemple en mètres carrés ou en pieds carrés. Codes d'unité typiques : MTK pour mètre carré, FTK pour pied carré ou YDK pour yard carré."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      },
      "value_suffix": "m²"
    },
    "numberOfBedrooms": {
      "attribute_kind": [
        "pointer",
        "number"
      ],
      "name": "numberOfBedrooms",
      "title": {
        "en": "Number Of Bedrooms",
        "pt": "Número de Quartos",
        "es": "Número de Dormitorios",
        "it": "Numero di Camere da Letto",
        "de": "Anzahl der Schlafzimmer",
        "fr": "Nombre de Chambres"
      },
      "description": {
        "en": "The total integer number of bedrooms in a some Accommodation, ApartmentComplex or FloorPlan.",
        "pt": "O número inteiro total de quartos em alguma Acomodação, ApartmentComplex ou FloorPlan.",
        "es": "El número entero total de dormitorios en algún Alojamiento, ApartmentComplex o FloorPlan.",
        "it": "Il numero intero totale di camere da letto in un alloggio, un ApartmentComplex o un FloorPlan.",
        "de": "Die gesamte ganzzahlige Anzahl der Schlafzimmer in einer Unterkunft, einem ApartmentComplex oder einem FloorPlan.",
        "fr": "Le nombre entier total de chambres dans un hébergement, un complexe d'appartements ou un plan d'étage."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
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
    "accommodationFloorPlan": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "accommodationFloorPlan",
      "title": {
        "en": "Accommodation Floor Plan",
        "pt": "Planta do Alojamento",
        "es": "Plano de Alojamientos",
        "it": "Plan di Alloggio",
        "de": "Grundriss der Unterkunft",
        "fr": "Plan d'Hébergement"
      },
      "description": {
        "en": "A floorplan of some Accommodation.",
        "pt": "Uma planta de algumas acomodações.",
        "es": "Un plano de algunas acomodaciones.",
        "it": "Una planimetria di alcuni alloggi.",
        "de": "Ein Grundriss einer Unterkunft.",
        "fr": "Un plan d'un hébergement."
      },
      "pointer": {
        "target_entity": "FloorPlan"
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
    "bed": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "bed",
      "title": {
        "en": "Bed",
        "pt": "Cama",
        "es": "Cama",
        "it": "Letto",
        "de": "Bett",
        "fr": "Lit"
      },
      "description": {
        "en": "The type of bed or beds included in the accommodation. For the single case of just one bed of a certain type, you use bed directly with a text. If you want to indicate the quantity of a certain kind of bed, use an instance of BedDetails. For more detailed information, use the amenityFeature property.",
        "pt": "O tipo de cama ou camas incluídas na acomodação. Para o caso único de apenas uma cama de um determinado tipo, você usa a cama diretamente com um texto. Se você quiser indicar a quantidade de um determinado tipo de cama, use uma instância de BedDetails. Para informações mais detalhadas, use a propriedade amenityFeature.",
        "es": "El tipo de cama o camas incluidas en el alojamiento. Para el caso único de solo una cama de un tipo determinado, se usa la cama directamente con un texto. Si desea indicar la cantidad de un determinado tipo de cama, utilice una instancia de BedDetails. Para obtener información más detallada, utilice la propiedad amenityFeature.",
        "it": "Il tipo di letto o letti inclusi nell'alloggio. Per il singolo caso di un solo letto di un certo tipo, si usa il letto direttamente con un testo. Se si desidera indicare la quantità di un certo tipo di letto, utilizzare un'istanza di BedDetails. Per informazioni più dettagliate, utilizzare la proprietà amenityFeature.",
        "de": "Der Typ des Bettes oder der Betten, die in der Unterkunft enthalten sind. Für den einzelnen Fall, dass nur ein Bett eines bestimmten Typs vorhanden ist, verwenden Sie „bed“ direkt mit einem Text. Wenn Sie die Menge einer bestimmten Art von Bett angeben möchten, verwenden Sie eine Instanz von „BedDetails“. Für detailliertere Informationen verwenden Sie die Eigenschaft „amenityFeature“.",
        "fr": "Le type de lit ou de lits inclus dans l'hébergement. Pour le cas unique d'un seul lit d'un certain type, vous utilisez \"bed\" directement avec un texte. Si vous souhaitez indiquer la quantité d'un certain type de lit, utilisez une instance de BedDetails. Pour des informations plus détaillées, utilisez la propriété amenityFeature."
      },
      "pointer": {
        "target_entity": [
          "BedType",
          "BedDetails"
        ]
      }
    },
    "leaseLength": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "leaseLength",
      "title": {
        "en": "Lease Length",
        "pt": "Duração do Aluguer",
        "es": "Duración del Arrendamiento",
        "it": "Durata del noleggio",
        "de": "Mietdauer",
        "fr": "Durée du bail"
      },
      "description": {
        "en": "Length of the lease for some Accommodation, either particular to some Offer or in some cases intrinsic to the property.",
        "pt": "Duração do contrato de aluguer para determinado Alojamento, quer seja particular para alguma Oferta ou, em alguns casos, intrínseco à propriedade.",
        "es": "Duración del contrato de arrendamiento de un Alojamiento, ya sea particular para alguna Oferta o, en algunos casos, intrínseco a la propiedad.",
        "it": "Durata del contratto di locazione per alcune sistemazioni, sia particolare per qualche offerta sia, in alcuni casi, intrinseca alla proprietà.",
        "de": "Dauer des Mietvertrags für eine Unterkunft, entweder spezifisch für ein Angebot oder in einigen Fällen der Immobilie inhärent.",
        "fr": "Durée du bail pour un hébergement, qu'il soit spécifique à une offre ou, dans certains cas, intrinsèque à la propriété."
      },
      "pointer": {
        "target_entity": [
          "Duration",
          "QuantitativeValue"
        ]
      }
    },
    "occupancy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "occupancy",
      "title": {
        "en": "Occupancy",
        "pt": "Ocupação",
        "es": "Ocupación",
        "it": "Occupazione",
        "de": "Belegung",
        "fr": "Occupation"
      },
      "description": {
        "en": "The allowed total occupancy for the accommodation in persons (including infants etc). For individual accommodations, this is not necessarily the legal maximum but defines the permitted usage as per the contractual agreement (e.g. a double room used by a single person). Typical unit code(s): C62 for person.",
        "pt": "A ocupação total permitida para o alojamento em pessoas (incluindo bebés, etc.). Para alojamentos individuais, este não é necessariamente o máximo legal, mas define o uso permitido de acordo com o acordo contratual (por exemplo, um quarto duplo usado por uma única pessoa). Código(s) de unidade típico(s): C62 para pessoa.",
        "es": "La ocupación total permitida para el alojamiento en personas (incluyendo bebés, etc.). Para alojamientos individuales, este no es necesariamente el máximo legal, pero define el uso permitido según el acuerdo contractual (por ejemplo, una habitación doble utilizada por una sola persona). Código(s) de unidad típico(s): C62 para persona.",
        "it": "L'occupazione totale consentita per l'alloggio in persone (inclusi neonati, ecc.). Per alloggi individuali, questo non è necessariamente il massimo legale, ma definisce l'uso consentito in base all'accordo contrattuale (ad esempio, una camera doppia utilizzata da una singola persona). Codice(i) unità tipico(i): C62 per persona.",
        "de": "Die zulässige Gesamtbelegung der Unterkunft in Personen (einschließlich Kleinkinder usw.). Bei Einzelunterkünften ist dies nicht unbedingt das gesetzliche Maximum, sondern definiert die zulässige Nutzung gemäß der vertraglichen Vereinbarung (z. B. ein Doppelzimmer, das von einer Einzelperson genutzt wird). Typischer Einheit encode(s): C62 für Personen.",
        "fr": "L'occupation totale autorisée pour l'hébergement en personnes (y compris les nourrissons, etc.). Pour les hébergements individuels, ce n'est pas nécessairement le maximum légal mais cela définit l'usage autorisé conformément à l'accord contractuel (par exemple, une chambre double utilisée par une seule personne). Code(s) d'unité typique(s) : C62 pour personne."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_APARTMENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Apartment",
  "title": {
    "en": "Apartment",
    "pt": "Apartamento",
    "es": "Apartamento",
    "it": "Appartamento",
    "de": "Wohnung",
    "fr": "Appartement"
  },
  "description": {
    "pt": "Unidade residencial independente integrada num edifício com várias habitações."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Accommodation",
            "counterpart_association_att": "can_be"
          }
        ]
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
    "occupancy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "occupancy",
      "title": {
        "en": "Occupancy",
        "pt": "Ocupação",
        "es": "Ocupación",
        "it": "Occupazione",
        "de": "Belegung",
        "fr": "Occupation"
      },
      "description": {
        "en": "The allowed total occupancy for the accommodation in persons (including infants etc). For individual accommodations, this is not necessarily the legal maximum but defines the permitted usage as per the contractual agreement (e.g. a double room used by a single person). Typical unit code(s): C62 for person.",
        "pt": "A ocupação total permitida para o alojamento em pessoas (incluindo bebés, etc.). Para alojamentos individuais, este não é necessariamente o máximo legal, mas define o uso permitido de acordo com o acordo contratual (por exemplo, um quarto duplo usado por uma única pessoa). Código(s) de unidade típico(s): C62 para pessoa.",
        "es": "La ocupación total permitida para el alojamiento en personas (incluyendo bebés, etc.). Para alojamientos individuales, este no es necesariamente el máximo legal, pero define el uso permitido según el acuerdo contractual (por ejemplo, una habitación doble utilizada por una sola persona). Código(s) de unidad típico(s): C62 para persona.",
        "it": "L'occupazione totale consentita per l'alloggio in persone (inclusi neonati, ecc.). Per alloggi individuali, questo non è necessariamente il massimo legale, ma definisce l'uso consentito in base all'accordo contrattuale (ad esempio, una camera doppia utilizzata da una singola persona). Codice(i) unità tipico(i): C62 per persona.",
        "de": "Die zulässige Gesamtbelegung der Unterkunft in Personen (einschließlich Kleinkinder usw.). Bei Einzelunterkünften ist dies nicht unbedingt das gesetzliche Maximum, sondern definiert die zulässige Nutzung gemäß der vertraglichen Vereinbarung (z. B. ein Doppelzimmer, das von einer Einzelperson genutzt wird). Typischer Einheit encode(s): C62 für Personen.",
        "fr": "L'occupation totale autorisée pour l'hébergement en personnes (y compris les nourrissons, etc.). Pour les hébergements individuels, ce n'est pas nécessairement le maximum légal mais cela définit l'usage autorisé conformément à l'accord contractuel (par exemple, une chambre double utilisée par une seule personne). Code(s) d'unité typique(s) : C62 pour personne."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CAMPING_PITCH_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CampingPitch",
  "title": {
    "en": "Camping Pitch",
    "pt": "Lugar de Acampamento",
    "es": "Parcela de Camping",
    "it": "Piazzola per Campeggio",
    "de": "Campingplatz",
    "fr": "Emplacement de Camping"
  },
  "description": {
    "pt": "Espaço delimitado num parque de campismo destinado a uma tenda, caravana ou autocaravana."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Accommodation",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_HOUSE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "House",
  "title": {
    "en": "House",
    "pt": "Casa",
    "es": "Casa",
    "it": "Casa",
    "de": "Haus",
    "fr": "Maison"
  },
  "description": {
    "pt": "Edifício residencial independente concebido para habitação."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Accommodation",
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
            "counterpart_entity": "SingleFamilyResidence",
            "counterpart_association_att": "is_a"
          }
        ]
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
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SINGLE_FAMILY_RESIDENCE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SingleFamilyResidence",
  "title": {
    "en": "Single Family Residence",
    "pt": "Casa Unifamiliar",
    "es": "Residencia Unifamiliar",
    "it": "Residenza Unifamiliare",
    "de": "Einfamilienhaus",
    "fr": "Résidence Unifamiliale"
  },
  "description": {
    "pt": "Habitação unifamiliar concebida para alojar uma única família."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "House",
            "counterpart_association_att": "can_be"
          }
        ]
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
    "occupancy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "occupancy",
      "title": {
        "en": "Occupancy",
        "pt": "Ocupação",
        "es": "Ocupación",
        "it": "Occupazione",
        "de": "Belegung",
        "fr": "Occupation"
      },
      "description": {
        "en": "The allowed total occupancy for the accommodation in persons (including infants etc). For individual accommodations, this is not necessarily the legal maximum but defines the permitted usage as per the contractual agreement (e.g. a double room used by a single person). Typical unit code(s): C62 for person.",
        "pt": "A ocupação total permitida para o alojamento em pessoas (incluindo bebés, etc.). Para alojamentos individuais, este não é necessariamente o máximo legal, mas define o uso permitido de acordo com o acordo contratual (por exemplo, um quarto duplo usado por uma única pessoa). Código(s) de unidade típico(s): C62 para pessoa.",
        "es": "La ocupación total permitida para el alojamiento en personas (incluyendo bebés, etc.). Para alojamientos individuales, este no es necesariamente el máximo legal, pero define el uso permitido según el acuerdo contractual (por ejemplo, una habitación doble utilizada por una sola persona). Código(s) de unidad típico(s): C62 para persona.",
        "it": "L'occupazione totale consentita per l'alloggio in persone (inclusi neonati, ecc.). Per alloggi individuali, questo non è necessariamente il massimo legale, ma definisce l'uso consentito in base all'accordo contrattuale (ad esempio, una camera doppia utilizzata da una singola persona). Codice(i) unità tipico(i): C62 per persona.",
        "de": "Die zulässige Gesamtbelegung der Unterkunft in Personen (einschließlich Kleinkinder usw.). Bei Einzelunterkünften ist dies nicht unbedingt das gesetzliche Maximum, sondern definiert die zulässige Nutzung gemäß der vertraglichen Vereinbarung (z. B. ein Doppelzimmer, das von einer Einzelperson genutzt wird). Typischer Einheit encode(s): C62 für Personen.",
        "fr": "L'occupation totale autorisée pour l'hébergement en personnes (y compris les nourrissons, etc.). Pour les hébergements individuels, ce n'est pas nécessairement le maximum légal mais cela définit l'usage autorisé conformément à l'accord contractuel (par exemple, une chambre double utilisée par une seule personne). Code(s) d'unité typique(s) : C62 pour personne."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ROOM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Room",
  "title": {
    "en": "Room",
    "pt": "Quarto",
    "es": "Habitación",
    "it": "Stanza",
    "de": "Zimmer",
    "fr": "Chambre"
  },
  "description": {
    "pt": "Divisão ou espaço interior fechado dentro de um edifício ou alojamento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Accommodation",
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
            "counterpart_entity": "HotelRoom",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MeetingRoom",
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

export const SCHEMA_HOTEL_ROOM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "HotelRoom",
  "title": {
    "en": "Hotel Room",
    "pt": "Quarto de Hotel",
    "es": "Habitación de Hotel",
    "it": "Stanza d'Albergo",
    "de": "Hotelzimmer",
    "fr": "Chambre d'Hôtel"
  },
  "description": {
    "pt": "Quarto individual ou partilhado disponibilizado para alojamento num hotel."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Room",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "bed": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "bed",
      "title": {
        "en": "Bed",
        "pt": "Cama",
        "es": "Cama",
        "it": "Letto",
        "de": "Bett",
        "fr": "Lit"
      },
      "description": {
        "en": "The type of bed or beds included in the accommodation. For the single case of just one bed of a certain type, you use bed directly with a text. If you want to indicate the quantity of a certain kind of bed, use an instance of BedDetails. For more detailed information, use the amenityFeature property.",
        "pt": "O tipo de cama ou camas incluídas na acomodação. Para o caso único de apenas uma cama de um determinado tipo, você usa a cama diretamente com um texto. Se você quiser indicar a quantidade de um determinado tipo de cama, use uma instância de BedDetails. Para informações mais detalhadas, use a propriedade amenityFeature.",
        "es": "El tipo de cama o camas incluidas en el alojamiento. Para el caso único de solo una cama de un tipo determinado, se usa la cama directamente con un texto. Si desea indicar la cantidad de un determinado tipo de cama, utilice una instancia de BedDetails. Para obtener información más detallada, utilice la propiedad amenityFeature.",
        "it": "Il tipo di letto o letti inclusi nell'alloggio. Per il singolo caso di un solo letto di un certo tipo, si usa il letto direttamente con un testo. Se si desidera indicare la quantità di un certo tipo di letto, utilizzare un'istanza di BedDetails. Per informazioni più dettagliate, utilizzare la proprietà amenityFeature.",
        "de": "Der Typ des Bettes oder der Betten, die in der Unterkunft enthalten sind. Für den einzelnen Fall, dass nur ein Bett eines bestimmten Typs vorhanden ist, verwenden Sie „bed“ direkt mit einem Text. Wenn Sie die Menge einer bestimmten Art von Bett angeben möchten, verwenden Sie eine Instanz von „BedDetails“. Für detailliertere Informationen verwenden Sie die Eigenschaft „amenityFeature“.",
        "fr": "Le type de lit ou de lits inclus dans l'hébergement. Pour le cas unique d'un seul lit d'un certain type, vous utilisez \"bed\" directement avec un texte. Si vous souhaitez indiquer la quantité d'un certain type de lit, utilisez une instance de BedDetails. Pour des informations plus détaillées, utilisez la propriété amenityFeature."
      },
      "pointer": {
        "target_entity": [
          "BedType",
          "BedDetails"
        ]
      }
    },
    "occupancy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "occupancy",
      "title": {
        "en": "Occupancy",
        "pt": "Ocupação",
        "es": "Ocupación",
        "it": "Occupazione",
        "de": "Belegung",
        "fr": "Occupation"
      },
      "description": {
        "en": "The allowed total occupancy for the accommodation in persons (including infants etc). For individual accommodations, this is not necessarily the legal maximum but defines the permitted usage as per the contractual agreement (e.g. a double room used by a single person). Typical unit code(s): C62 for person.",
        "pt": "A ocupação total permitida para o alojamento em pessoas (incluindo bebés, etc.). Para alojamentos individuais, este não é necessariamente o máximo legal, mas define o uso permitido de acordo com o acordo contratual (por exemplo, um quarto duplo usado por uma única pessoa). Código(s) de unidade típico(s): C62 para pessoa.",
        "es": "La ocupación total permitida para el alojamiento en personas (incluyendo bebés, etc.). Para alojamientos individuales, este no es necesariamente el máximo legal, pero define el uso permitido según el acuerdo contractual (por ejemplo, una habitación doble utilizada por una sola persona). Código(s) de unidad típico(s): C62 para persona.",
        "it": "L'occupazione totale consentita per l'alloggio in persone (inclusi neonati, ecc.). Per alloggi individuali, questo non è necessariamente il massimo legale, ma definisce l'uso consentito in base all'accordo contrattuale (ad esempio, una camera doppia utilizzata da una singola persona). Codice(i) unità tipico(i): C62 per persona.",
        "de": "Die zulässige Gesamtbelegung der Unterkunft in Personen (einschließlich Kleinkinder usw.). Bei Einzelunterkünften ist dies nicht unbedingt das gesetzliche Maximum, sondern definiert die zulässige Nutzung gemäß der vertraglichen Vereinbarung (z. B. ein Doppelzimmer, das von einer Einzelperson genutzt wird). Typischer Einheit encode(s): C62 für Personen.",
        "fr": "L'occupation totale autorisée pour l'hébergement en personnes (y compris les nourrissons, etc.). Pour les hébergements individuels, ce n'est pas nécessairement le maximum légal mais cela définit l'usage autorisé conformément à l'accord contractuel (par exemple, une chambre double utilisée par une seule personne). Code(s) d'unité typique(s) : C62 pour personne."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEETING_ROOM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MeetingRoom",
  "title": {
    "en": "Meeting Room",
    "pt": "Sala de Reuniões",
    "es": "Sala de Reuniones",
    "it": "Sala Riunioni",
    "de": "Besprechungszimmer",
    "fr": "Salle de Réunion"
  },
  "description": {
    "pt": "Sala equipada para a realização de reuniões, apresentações ou sessões de trabalho."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Room",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SUITE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Suite",
  "title": {
    "en": "Suite",
    "pt": "Suíte",
    "es": "Suite",
    "it": "Suite",
    "de": "Suite",
    "fr": "Suite"
  },
  "description": {
    "pt": "Conjunto de divisões ligadas entre si num hotel ou alojamento, oferecendo maior conforto e espaço."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Accommodation",
            "counterpart_association_att": "can_be"
          }
        ]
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
    "bed": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "bed",
      "title": {
        "en": "Bed",
        "pt": "Cama",
        "es": "Cama",
        "it": "Letto",
        "de": "Bett",
        "fr": "Lit"
      },
      "description": {
        "en": "The type of bed or beds included in the accommodation. For the single case of just one bed of a certain type, you use bed directly with a text. If you want to indicate the quantity of a certain kind of bed, use an instance of BedDetails. For more detailed information, use the amenityFeature property.",
        "pt": "O tipo de cama ou camas incluídas na acomodação. Para o caso único de apenas uma cama de um determinado tipo, você usa a cama diretamente com um texto. Se você quiser indicar a quantidade de um determinado tipo de cama, use uma instância de BedDetails. Para informações mais detalhadas, use a propriedade amenityFeature.",
        "es": "El tipo de cama o camas incluidas en el alojamiento. Para el caso único de solo una cama de un tipo determinado, se usa la cama directamente con un texto. Si desea indicar la cantidad de un determinado tipo de cama, utilice una instancia de BedDetails. Para obtener información más detallada, utilice la propiedad amenityFeature.",
        "it": "Il tipo di letto o letti inclusi nell'alloggio. Per il singolo caso di un solo letto di un certo tipo, si usa il letto direttamente con un testo. Se si desidera indicare la quantità di un certo tipo di letto, utilizzare un'istanza di BedDetails. Per informazioni più dettagliate, utilizzare la proprietà amenityFeature.",
        "de": "Der Typ des Bettes oder der Betten, die in der Unterkunft enthalten sind. Für den einzelnen Fall, dass nur ein Bett eines bestimmten Typs vorhanden ist, verwenden Sie „bed“ direkt mit einem Text. Wenn Sie die Menge einer bestimmten Art von Bett angeben möchten, verwenden Sie eine Instanz von „BedDetails“. Für detailliertere Informationen verwenden Sie die Eigenschaft „amenityFeature“.",
        "fr": "Le type de lit ou de lits inclus dans l'hébergement. Pour le cas unique d'un seul lit d'un certain type, vous utilisez \"bed\" directement avec un texte. Si vous souhaitez indiquer la quantité d'un certain type de lit, utilisez une instance de BedDetails. Pour des informations plus détaillées, utilisez la propriété amenityFeature."
      },
      "pointer": {
        "target_entity": [
          "BedType",
          "BedDetails"
        ]
      }
    },
    "occupancy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "occupancy",
      "title": {
        "en": "Occupancy",
        "pt": "Ocupação",
        "es": "Ocupación",
        "it": "Occupazione",
        "de": "Belegung",
        "fr": "Occupation"
      },
      "description": {
        "en": "The allowed total occupancy for the accommodation in persons (including infants etc). For individual accommodations, this is not necessarily the legal maximum but defines the permitted usage as per the contractual agreement (e.g. a double room used by a single person). Typical unit code(s): C62 for person.",
        "pt": "A ocupação total permitida para o alojamento em pessoas (incluindo bebés, etc.). Para alojamentos individuais, este não é necessariamente o máximo legal, mas define o uso permitido de acordo com o acordo contratual (por exemplo, um quarto duplo usado por uma única pessoa). Código(s) de unidade típico(s): C62 para pessoa.",
        "es": "La ocupación total permitida para el alojamiento en personas (incluyendo bebés, etc.). Para alojamientos individuales, este no es necesariamente el máximo legal, pero define el uso permitido según el acuerdo contractual (por ejemplo, una habitación doble utilizada por una sola persona). Código(s) de unidad típico(s): C62 para persona.",
        "it": "L'occupazione totale consentita per l'alloggio in persone (inclusi neonati, ecc.). Per alloggi individuali, questo non è necessariamente il massimo legale, ma definisce l'uso consentito in base all'accordo contrattuale (ad esempio, una camera doppia utilizzata da una singola persona). Codice(i) unità tipico(i): C62 per persona.",
        "de": "Die zulässige Gesamtbelegung der Unterkunft in Personen (einschließlich Kleinkinder usw.). Bei Einzelunterkünften ist dies nicht unbedingt das gesetzliche Maximum, sondern definiert die zulässige Nutzung gemäß der vertraglichen Vereinbarung (z. B. ein Doppelzimmer, das von einer Einzelperson genutzt wird). Typischer Einheit encode(s): C62 für Personen.",
        "fr": "L'occupation totale autorisée pour l'hébergement en personnes (y compris les nourrissons, etc.). Pour les hébergements individuels, ce n'est pas nécessairement le maximum légal mais cela définit l'usage autorisé conformément à l'accord contractuel (par exemple, une chambre double utilisée par une seule personne). Code(s) d'unité typique(s) : C62 pour personne."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ADMINISTRATIVE_AREA_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AdministrativeArea",
  "title": {
    "en": "Administrative Area",
    "pt": "Área Administrativa",
    "es": "Área Administrativa",
    "it": "Area Amministrativa",
    "de": "Verwaltungsgebiet",
    "fr": "Zone Administrative"
  },
  "description": {
    "pt": "Região geográfica sob jurisdição administrativa ou governamental, como um país, estado ou cidade."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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
            "counterpart_entity": "City",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Country",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SchoolDistrict",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "State",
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

export const SCHEMA_CITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "City",
  "title": {
    "en": "City",
    "pt": "Cidade",
    "es": "Ciudad",
    "it": "Città",
    "de": "Stadt",
    "fr": "Ville"
  },
  "description": {
    "pt": "Área urbana ou município com administração local própria."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AdministrativeArea",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_COUNTRY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Country",
  "title": {
    "en": "Country",
    "pt": "País",
    "es": "País",
    "it": "Paese",
    "de": "Land",
    "fr": "Pays"
  },
  "description": {
    "pt": "Nação ou território soberano politicamente definido."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AdministrativeArea",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SCHOOL_DISTRICT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SchoolDistrict",
  "title": {
    "en": "School District",
    "pt": "Distrito Escolar",
    "es": "Distrito Escolar",
    "it": "Distretto Scolastico",
    "de": "Schulbezirk",
    "fr": "District Scolaire"
  },
  "description": {
    "pt": "Área administrativa responsável pela gestão de escolas públicas numa região."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AdministrativeArea",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_STATE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "State",
  "title": {
    "en": "State",
    "pt": "Estado",
    "es": "Estado",
    "it": "Stato",
    "de": "Bundesstaat",
    "fr": "État"
  },
  "description": {
    "pt": "Divisão administrativa territorial de um país, como um estado, província ou distrito."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AdministrativeArea",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CIVIC_STRUCTURE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CivicStructure",
  "title": {
    "en": "Civic Structure",
    "pt": "Estrutura Cívica",
    "es": "Estructura Cívica",
    "it": "Struttura Civica",
    "de": "Bürgerliche Struktur",
    "fr": "Structure Civique"
  },
  "description": {
    "pt": "Estrutura ou espaço público de uso cívico, como um parque, aeroporto, museu ou estação."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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
            "counterpart_entity": "Airport",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Aquarium",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Beach",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "BoatTerminal",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Bridge",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "BusStation",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "BusStop",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Campground",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Cemetery",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Crematorium",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "EducationalOrganization",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "EventVenue",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "FireStation",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "GovernmentBuilding",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Hospital",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MovieTheater",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Museum",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MusicVenue",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Park",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ParkingFacility",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PerformingArtsTheater",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PlaceOfWorship",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Playground",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PoliceStation",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PublicToilet",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "RVPark",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "StadiumOrArena",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SubwayStation",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TaxiStand",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TrainStation",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Zoo",
            "counterpart_association_att": "is_a"
          }
        ]
      }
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
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_AIRPORT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Airport",
  "title": {
    "en": "Airport",
    "pt": "Aeroporto",
    "es": "Aeropuerto",
    "it": "Aeroporto",
    "de": "Flughafen",
    "fr": "Aéroport"
  },
  "description": {
    "pt": "Infraestrutura aeronáutica destinada à descolagem, aterragem e movimentação de aeronaves e passageiros."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CivicStructure",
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
    "icaoCode": {
      "attribute_kind": [
        "text"
      ],
      "name": "icaoCode",
      "title": {
        "en": "Icao Code",
        "pt": "Código ICAO",
        "es": "Código ICAO",
        "it": "Codice ICAO",
        "de": "ICAO Code",
        "fr": "Code OACI"
      },
      "description": {
        "en": "ICAO identifier for an airport.",
        "pt": "Identificador ICAO para um aeroporto.",
        "es": "Identificador ICAO para un aeropuerto.",
        "it": "Identificatore ICAO per un aeroporto.",
        "de": "ICAO-Kennung für einen Flughafen.",
        "fr": "Identifiant OACI pour un aéroport."
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_AQUARIUM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Aquarium",
  "title": {
    "en": "Aquarium",
    "pt": "Aquário",
    "es": "Acuario",
    "it": "Acquario",
    "de": "Aquarium",
    "fr": "Aquarium"
  },
  "description": {
    "pt": "Instalação pública destinada à exposição e conservação de organismos aquáticos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_BEACH_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Beach",
  "title": {
    "en": "Beach",
    "pt": "Praia",
    "es": "Playa",
    "it": "Spiaggia",
    "de": "Strand",
    "fr": "Plage"
  },
  "description": {
    "pt": "Faixa costeira ou ribeirinha de areia ou seixos junto a um corpo de água."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_BOAT_TERMINAL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BoatTerminal",
  "title": {
    "en": "Boat Terminal",
    "pt": "Terminal de Barcos",
    "es": "Terminal de Barcos",
    "it": "Terminal Barche",
    "de": "Bootsanleger",
    "fr": "Terminal de Bateaux"
  },
  "description": {
    "pt": "Terminal marítimo ou fluvial destinado ao embarque e desembarque de passageiros ou embarcações."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_BRIDGE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Bridge",
  "title": {
    "en": "Bridge",
    "pt": "Ponte",
    "es": "Puente",
    "it": "Ponte",
    "de": "Brücke",
    "fr": "Pont"
  },
  "description": {
    "pt": "Estrutura construída para transpor um obstáculo físico, como um rio, vale ou via de comunicação."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_BUS_STATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BusStation",
  "title": {
    "en": "Bus Station",
    "pt": "Estação Rodoviária",
    "es": "Estación de Autobuses",
    "it": "Stazione degli Autobus",
    "de": "Busbahnhof",
    "fr": "Gare Routière"
  },
  "description": {
    "pt": "Estação rodoviária onde chegam, partem e fazem escala autocarros de transporte de passageiros."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_BUS_STOP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BusStop",
  "title": {
    "en": "Bus Stop",
    "pt": "Paragem de Autocarro",
    "es": "Parada de Autobús",
    "it": "Fermata dell'Autobus",
    "de": "Bushaltestelle",
    "fr": "Arrêt de Bus"
  },
  "description": {
    "pt": "Local sinalizado onde os autocarros param para entrada e saída de passageiros."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_CEMETERY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Cemetery",
  "title": {
    "en": "Cemetery",
    "pt": "Cemitério",
    "es": "Cementerio",
    "it": "Cimitero",
    "de": "Friedhof",
    "fr": "Cimetière"
  },
  "description": {
    "pt": "Local destinado à inumação, sepultura ou homenagem de pessoas falecidas."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_CREMATORIUM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Crematorium",
  "title": {
    "en": "Crematorium",
    "pt": "Crematório",
    "es": "Crematorio",
    "it": "Crematorio",
    "de": "Krematorium",
    "fr": "Crématorium"
  },
  "description": {
    "pt": "Instalação destinada à cremação de restos mortais."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_EVENT_VENUE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "EventVenue",
  "title": {
    "en": "Event Venue",
    "pt": "Local de Eventos",
    "es": "Lugar para Eventos",
    "it": "Luogo Eventi",
    "de": "Veranstaltungsort",
    "fr": "Lieu d'Événements"
  },
  "description": {
    "pt": "Espaço físico concebido ou preparado para acolher eventos públicos ou privados."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_GOVERNMENT_BUILDING_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "GovernmentBuilding",
  "title": {
    "en": "Government Building",
    "pt": "Edifício Governamental",
    "es": "Edificio Gubernamental",
    "it": "Edificio Governativo",
    "de": "Regierungsgebäude",
    "fr": "Bâtiment Gouvernemental"
  },
  "description": {
    "pt": "Edifício que alberga instituições, serviços ou órgãos da administração pública."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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
            "counterpart_entity": "CityHall",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Courthouse",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DefenceEstablishment",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Embassy",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LegislativeBuilding",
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

export const SCHEMA_CITY_HALL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CityHall",
  "title": {
    "en": "City Hall",
    "pt": "Câmara Municipal",
    "es": "Ayuntamiento",
    "it": "Municipio",
    "de": "Rathaus",
    "fr": "Mairie"
  },
  "description": {
    "pt": "Edifício sede do governo municipal ou câmara municipal."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "GovernmentBuilding",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_COURTHOUSE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Courthouse",
  "title": {
    "en": "Courthouse",
    "pt": "Tribunal",
    "es": "Palacio de Justicia",
    "it": "Tribunale",
    "de": "Gerichtsgebäude",
    "fr": "Palais de Justice"
  },
  "description": {
    "pt": "Edifício onde funcionam tribunais e serviços judiciais."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "GovernmentBuilding",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DEFENCE_ESTABLISHMENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DefenceEstablishment",
  "title": {
    "en": "Defence Establishment",
    "pt": "Estabelecimento de Defesa",
    "es": "Establecimiento de Defensa",
    "it": "Stabilimento di Difesa",
    "de": "Verteidigungsanlage",
    "fr": "Établissement de Défense"
  },
  "description": {
    "pt": "Instalação ou estabelecimento pertencente às forças armadas ou à defesa nacional."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "GovernmentBuilding",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_EMBASSY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Embassy",
  "title": {
    "en": "Embassy",
    "pt": "Embaixada",
    "es": "Embajada",
    "it": "Ambasciata",
    "de": "Botschaft",
    "fr": "Ambassade"
  },
  "description": {
    "pt": "Representação diplomática oficial de um país num Estado estrangeiro."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "GovernmentBuilding",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_LEGISLATIVE_BUILDING_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LegislativeBuilding",
  "title": {
    "en": "Legislative Building",
    "pt": "Edifício Legislativo",
    "es": "Edificio Legislativo",
    "it": "Edificio Legislativo",
    "de": "Parlamentsgebäude",
    "fr": "Bâtiment Législatif"
  },
  "description": {
    "pt": "Edifício onde reúne um órgão legislativo, como um parlamento ou assembleia."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "GovernmentBuilding",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MUSEUM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Museum",
  "title": {
    "en": "Museum",
    "pt": "Museu",
    "es": "Museo",
    "it": "Museo",
    "de": "Museum",
    "fr": "Musée"
  },
  "description": {
    "pt": "Instituição e espaço dedicado à preservação, estudo e exposição de acervos culturais, históricos ou científicos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_MUSIC_VENUE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MusicVenue",
  "title": {
    "en": "Music Venue",
    "pt": "Local de Música",
    "es": "Local de Música",
    "it": "Luogo di Musica",
    "de": "Musikveranstaltungsort",
    "fr": "Lieu de Musique"
  },
  "description": {
    "pt": "Espaço dedicado à realização de concertos e atuações musicais ao vivo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_PARK_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Park",
  "title": {
    "en": "Park",
    "pt": "Parque",
    "es": "Parque",
    "it": "Parco",
    "de": "Park",
    "fr": "Parc"
  },
  "description": {
    "pt": "Espaço verde público ou área natural destinada a lazer, recreio e conservação."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_PARKING_FACILITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ParkingFacility",
  "title": {
    "en": "Parking Facility",
    "pt": "Estacionamento",
    "es": "Facilidad de Estacionamiento",
    "it": "Parcheggio",
    "de": "Parkplatz",
    "fr": "Parking"
  },
  "description": {
    "pt": "Parque ou instalação destinada ao estacionamento de veículos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_PERFORMING_ARTS_THEATER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PerformingArtsTheater",
  "title": {
    "en": "Performing Arts Theater",
    "pt": "Teatro de Artes Cênicas",
    "es": "Teatro de Artes Escénicas",
    "it": "Teatro delle Arti Performative",
    "de": "Theater für darstellende Künste",
    "fr": "Théâtre des Arts du Spectacle"
  },
  "description": {
    "pt": "Teatro ou sala equipada para apresentações de artes performativas."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_PLACE_OF_WORSHIP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PlaceOfWorship",
  "title": {
    "en": "Place Of Worship",
    "pt": "Local de Culto",
    "es": "Lugar de Culto",
    "it": "Luogo di Culto",
    "de": "Gebetsstätte",
    "fr": "Lieu de Culte"
  },
  "description": {
    "pt": "Local destinado à prática religiosa, culto ou celebração espiritual."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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
            "counterpart_entity": "BuddhistTemple",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Church",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "HinduTemple",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Mosque",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Synagogue",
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

export const SCHEMA_BUDDHIST_TEMPLE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BuddhistTemple",
  "title": {
    "en": "Buddhist Temple",
    "pt": "Templo Budista",
    "es": "Templo Budista",
    "it": "Tempio Buddista",
    "de": "Buddhistischer Tempel",
    "fr": "Temple Bouddhiste"
  },
  "description": {
    "pt": "Local de culto e prática religiosa dedicado ao budismo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "PlaceOfWorship",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CHURCH_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Church",
  "title": {
    "en": "Church",
    "pt": "Igreja",
    "es": "Iglesia",
    "it": "Chiesa",
    "de": "Kirche",
    "fr": "Église"
  },
  "description": {
    "pt": "Edifício ou local destinado ao culto cristão."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "PlaceOfWorship",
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
            "counterpart_entity": "CatholicChurch",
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

export const SCHEMA_CATHOLIC_CHURCH_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "CatholicChurch",
  "title": {
    "en": "Catholic Church",
    "pt": "Igreja Católica",
    "es": "Iglesia Católica",
    "it": "Chiesa Cattolica",
    "de": "Katholische Kirche",
    "fr": "Église Catholique"
  },
  "description": {
    "pt": "Igreja ou templo dedicado ao culto cristão católico."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Church",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_HINDU_TEMPLE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "HinduTemple",
  "title": {
    "en": "Hindu Temple",
    "pt": "Templo Hindu",
    "es": "Templo Hindú",
    "it": "Tempio Indù",
    "de": "Hindutempel",
    "fr": "Temple Hindou"
  },
  "description": {
    "pt": "Templo ou local de culto dedicado ao hinduísmo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "PlaceOfWorship",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MOSQUE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Mosque",
  "title": {
    "en": "Mosque",
    "pt": "Mesquita",
    "es": "Mezquita",
    "it": "Moschea",
    "de": "Moschee",
    "fr": "Mosquée"
  },
  "description": {
    "pt": "Local de culto e oração dedicado ao islamismo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "PlaceOfWorship",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SYNAGOGUE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Synagogue",
  "title": {
    "en": "Synagogue",
    "pt": "Sinagoga",
    "es": "Sinagoga",
    "it": "Sinagoga",
    "de": "Synagoge",
    "fr": "Synagogue"
  },
  "description": {
    "pt": "Local de culto, estudo e reunião da comunidade judaica."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "PlaceOfWorship",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PLAYGROUND_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Playground",
  "title": {
    "en": "Playground",
    "pt": "Parque Infantil",
    "es": "Parque Infantil",
    "it": "Parco Giochi",
    "de": "Spielplatz",
    "fr": "Aire de Jeux"
  },
  "description": {
    "pt": "Espaço exterior equipado para recreio e brincadeira de crianças."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_PUBLIC_TOILET_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PublicToilet",
  "title": {
    "en": "Public Toilet",
    "pt": "Sanitário Público",
    "es": "Baño Público",
    "it": "Bagno Pubblico",
    "de": "Öffentliche Toilette",
    "fr": "Toilettes Publiques"
  },
  "description": {
    "pt": "Instalação sanitária aberta à utilização do público."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_RV_PARK_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "RVPark",
  "title": {
    "en": "R V Park",
    "pt": "Parque de RVs",
    "es": "Parque de RVs",
    "it": "Parco per RV",
    "de": "Wohnmobilpark",
    "fr": "Parc de RV"
  },
  "description": {
    "pt": "Parque equipado com infraestruturas para estacionamento e permanência de autocaravanas."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_SUBWAY_STATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SubwayStation",
  "title": {
    "en": "Subway Station",
    "pt": "Estação de Metrô",
    "es": "Estación de Metro",
    "it": "Stazione della Metropolitana",
    "de": "U-Bahn-Station",
    "fr": "Station de Métro"
  },
  "description": {
    "pt": "Estação de transporte ferroviário subterrâneo ou metropolitano."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_TAXI_STAND_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TaxiStand",
  "title": {
    "en": "Taxi Stand",
    "pt": "Ponto de Táxi",
    "es": "Parada de Taxis",
    "it": "Parcheggio Taxi",
    "de": "Taxistand",
    "fr": "Station de Taxis"
  },
  "description": {
    "pt": "Local sinalizado onde os táxis aguardam passageiros."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_TRAIN_STATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TrainStation",
  "title": {
    "en": "Train Station",
    "pt": "Estação Ferroviária",
    "es": "Estación de Tren",
    "it": "Stazione Ferroviaria",
    "de": "Bahnhof",
    "fr": "Gare"
  },
  "description": {
    "pt": "Estação ferroviária destinada ao embarque e desembarque de comboios e passageiros."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_ZOO_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Zoo",
  "title": {
    "en": "Zoo",
    "pt": "Jardim Zoológico",
    "es": "Zoológico",
    "it": "Zoo",
    "de": "Zoo",
    "fr": "Zoo"
  },
  "description": {
    "pt": "Jardim zoológico onde são mantidos e exibidos animais de diversas espécies para educação e conservação."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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

export const SCHEMA_LANDFORM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Landform",
  "title": {
    "en": "Landform",
    "pt": "Acidentes Geográficos",
    "es": "Accidentes Geográficos",
    "it": "Forma di Rilievo",
    "de": "Landform",
    "fr": "Forme de Relief"
  },
  "description": {
    "pt": "Formação natural da superfície terrestre, como uma montanha, continente ou corpo de água."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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
            "counterpart_entity": "BodyOfWater",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Continent",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Mountain",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Volcano",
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

export const SCHEMA_BODY_OF_WATER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BodyOfWater",
  "title": {
    "en": "Body Of Water",
    "pt": "Corpo de Água",
    "es": "Cuerpo de Agua",
    "it": "Corpo Idrico",
    "de": "Gewässer",
    "fr": "Masse d'Eau"
  },
  "description": {
    "pt": "Massa natural ou artificial de água, como um oceano, rio, lago ou canal."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Landform",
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
            "counterpart_entity": "Canal",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LakeBodyOfWater",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "OceanBodyOfWater",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Pond",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Reservoir",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "RiverBodyOfWater",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SeaBodyOfWater",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Waterfall",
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

export const SCHEMA_CANAL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Canal",
  "title": {
    "en": "Canal",
    "pt": "Canal",
    "es": "Canal",
    "it": "Canale",
    "de": "Kanal",
    "fr": "Canal"
  },
  "description": {
    "pt": "Via navegável ou curso de água artificial construído para transporte ou irrigação."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BodyOfWater",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_LAKE_BODY_OF_WATER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LakeBodyOfWater",
  "title": {
    "en": "Lake Body Of Water",
    "pt": "Lago",
    "es": "Lago",
    "it": "Lago",
    "de": "See",
    "fr": "Lac"
  },
  "description": {
    "pt": "Corpo de água interior cercado por terra."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BodyOfWater",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_OCEAN_BODY_OF_WATER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "OceanBodyOfWater",
  "title": {
    "en": "Ocean Body Of Water",
    "pt": "Oceano",
    "es": "Océano",
    "it": "Oceano",
    "de": "Ozean",
    "fr": "Océan"
  },
  "description": {
    "pt": "Grande extensão contínua de água salgada que cobre parte significativa da superfície da Terra."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BodyOfWater",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_POND_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Pond",
  "title": {
    "en": "Pond",
    "pt": "Lagoa",
    "es": "Estanque",
    "it": "Stagno",
    "de": "Teich",
    "fr": "Étang"
  },
  "description": {
    "pt": "Pequeno corpo de água parado, natural ou artificial."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BodyOfWater",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_RESERVOIR_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Reservoir",
  "title": {
    "en": "Reservoir",
    "pt": "Reservatório",
    "es": "Embalse",
    "it": "Bacino",
    "de": "Stausee",
    "fr": "Réservoir"
  },
  "description": {
    "pt": "Albufeira ou reservatório artificial utilizado para armazenamento de água."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BodyOfWater",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_RIVER_BODY_OF_WATER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "RiverBodyOfWater",
  "title": {
    "en": "River Body Of Water",
    "pt": "Rio",
    "es": "Río",
    "it": "Fiume",
    "de": "Fluss",
    "fr": "Fleuve"
  },
  "description": {
    "pt": "Curso natural de água doce que corre continuamente até desaguar noutro corpo de água."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BodyOfWater",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SEA_BODY_OF_WATER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SeaBodyOfWater",
  "title": {
    "en": "Sea Body Of Water",
    "pt": "Mar",
    "es": "Mar",
    "it": "Mare",
    "de": "Meer",
    "fr": "Mer"
  },
  "description": {
    "pt": "Corpo de água salgada de grande dimensão, geralmente ligado a um oceano."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BodyOfWater",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_WATERFALL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Waterfall",
  "title": {
    "en": "Waterfall",
    "pt": "Cachoeira",
    "es": "Cascada",
    "it": "Cascata",
    "de": "Wasserfall",
    "fr": "Chute d'Eau"
  },
  "description": {
    "pt": "Queda natural de água de um curso de água sobre um desnível acentuado."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BodyOfWater",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CONTINENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Continent",
  "title": {
    "en": "Continent",
    "pt": "Continente",
    "es": "Continente",
    "it": "Continente",
    "de": "Kontinent",
    "fr": "Continent"
  },
  "description": {
    "pt": "Grande massa contínua de terra que constitui uma das principais divisões geográficas do planeta."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Landform",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MOUNTAIN_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Mountain",
  "title": {
    "en": "Mountain",
    "pt": "Montanha",
    "es": "Montaña",
    "it": "Montagna",
    "de": "Berg",
    "fr": "Montagne"
  },
  "description": {
    "pt": "Elevação natural proeminente da superfície terrestre."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Landform",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_VOLCANO_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Volcano",
  "title": {
    "en": "Volcano",
    "pt": "Vulcão",
    "es": "Volcán",
    "it": "Vulcano",
    "de": "Vulkan",
    "fr": "Volcan"
  },
  "description": {
    "pt": "Formação geológica com abertura na crosta terrestre por onde podem ser expelidos magma, cinzas e gases."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Landform",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_LANDMARKS_OR_HISTORICAL_BUILDINGS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LandmarksOrHistoricalBuildings",
  "title": {
    "en": "Landmarks Or Historical Buildings",
    "pt": "Pontos Turísticos ou Edifícios Históricos",
    "es": "Monumentos o Edificios Históricos",
    "it": "Punti di Riferimento o Edifici Storici",
    "de": "Wahrzeichen oder historische Gebäude",
    "fr": "Monuments Historiques"
  },
  "description": {
    "pt": "Monumento, marco geográfico ou edifício com relevância histórica ou cultural."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Place",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_RESIDENCE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Residence",
  "title": {
    "en": "Residence",
    "pt": "Residência",
    "es": "Residencia",
    "it": "Residenza",
    "de": "Wohnsitz",
    "fr": "Résidence"
  },
  "description": {
    "pt": "Local físico onde uma ou mais pessoas habitam."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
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
            "counterpart_entity": "ApartmentComplex",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "GatedResidenceCommunity",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "accommodationFloorPlan": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "accommodationFloorPlan",
      "title": {
        "en": "Accommodation Floor Plan",
        "pt": "Planta do Alojamento",
        "es": "Plano de Alojamientos",
        "it": "Plan di Alloggio",
        "de": "Grundriss der Unterkunft",
        "fr": "Plan d'Hébergement"
      },
      "description": {
        "en": "A floorplan of some Accommodation.",
        "pt": "Uma planta de algumas acomodações.",
        "es": "Un plano de algunas acomodaciones.",
        "it": "Una planimetria di alcuni alloggi.",
        "de": "Ein Grundriss einer Unterkunft.",
        "fr": "Un plan d'un hébergement."
      },
      "pointer": {
        "target_entity": "FloorPlan"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_APARTMENT_COMPLEX_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ApartmentComplex",
  "title": {
    "en": "Apartment Complex",
    "pt": "Complexo de Apartamentos",
    "es": "Complejo de Apartamentos",
    "it": "Complesso Residenziale",
    "de": "Wohnanlage",
    "fr": "Complexe d'Appartements"
  },
  "description": {
    "pt": "Conjunto residencial composto por vários apartamentos num ou mais edifícios."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Residence",
            "counterpart_association_att": "can_be"
          }
        ]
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
    "tourBookingPage": {
      "attribute_kind": [
        "url"
      ],
      "name": "tourBookingPage",
      "title": {
        "en": "Tour Booking Page",
        "pt": "Página de Reserva de Excursões",
        "es": "Página de Reserva de Tours",
        "it": "Pagina di Prenotazione Tour",
        "de": "Tourbuchungsseite",
        "fr": "Page de Réservation de Visites"
      },
      "description": {
        "en": "A page providing information on how to book a tour of some Place, such as an Accommodation or ApartmentComplex in a real estate setting, as well as other kinds of tours as appropriate.",
        "pt": "Uma página que fornece informações sobre como reservar um passeio por algum Lugar, como um Alojamento ou Complexo de Apartamentos em um ambiente imobiliário, bem como outros tipos de passeios conforme apropriado.",
        "es": "Una página que proporciona información sobre cómo reservar un recorrido por algún Lugar, como un Alojamiento o un Complejo de Apartamentos en un entorno inmobiliario, así como otros tipos de recorridos según corresponda.",
        "it": "Una pagina che fornisce informazioni su come prenotare un tour di un Luogo, come un Alloggio o un Complesso di Appartamenti in un contesto immobiliare, così come altri tipi di tour, a seconda dei casi.",
        "de": "Eine Seite, die Informationen zur Buchung einer Tour für einen Ort wie eine Unterkunft oder einen Apartmentkomplex im Immobilienbereich sowie gegebenenfalls andere Arten von Touren bietet.",
        "fr": "Une page fournissant des informations sur la façon de réserver une visite d'un Lieu, tel qu'un Hébergement ou un Complexe d'appartements dans un cadre immobilier, ainsi que d'autres types de visites, le cas échéant."
      }
    },
    "numberOfBedrooms": {
      "attribute_kind": [
        "pointer",
        "number"
      ],
      "name": "numberOfBedrooms",
      "title": {
        "en": "Number Of Bedrooms",
        "pt": "Número de Quartos",
        "es": "Número de Dormitorios",
        "it": "Numero di Camere da Letto",
        "de": "Anzahl der Schlafzimmer",
        "fr": "Nombre de Chambres"
      },
      "description": {
        "en": "The total integer number of bedrooms in a some Accommodation, ApartmentComplex or FloorPlan.",
        "pt": "O número inteiro total de quartos em alguma Acomodação, ApartmentComplex ou FloorPlan.",
        "es": "El número entero total de dormitorios en algún Alojamiento, ApartmentComplex o FloorPlan.",
        "it": "Il numero intero totale di camere da letto in un alloggio, un ApartmentComplex o un FloorPlan.",
        "de": "Die gesamte ganzzahlige Anzahl der Schlafzimmer in einer Unterkunft, einem ApartmentComplex oder einem FloorPlan.",
        "fr": "Le nombre entier total de chambres dans un hébergement, un complexe d'appartements ou un plan d'étage."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "numberOfAccommodationUnits": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "numberOfAccommodationUnits",
      "title": {
        "en": "Number Of Accommodation Units",
        "pt": "Número de Unidades de Alojamento",
        "es": "Número de Unidades de Alojamiento",
        "it": "Numero di Unità di Alloggio",
        "de": "Anzahl der Unterkunftseinheiten",
        "fr": "Nombre d'Unités d'Hébergement"
      },
      "description": {
        "en": "Indicates the total (available plus unavailable) number of accommodation units in an ApartmentComplex, or the number of accommodation units for a specific FloorPlan (within its specific ApartmentComplex).",
        "pt": "Indica o número total (disponíveis mais não disponíveis) de unidades de acomodação em um ApartmentComplex, ou o número de unidades de acomodação para um FloorPlan específico (dentro de seu ApartmentComplex específico).",
        "es": "Indica el número total (disponibles más no disponibles) de unidades de alojamiento en un ApartmentComplex, o el número de unidades de alojamiento para un FloorPlan específico (dentro de su ApartmentComplex específico).",
        "it": "Indica il numero totale (disponibili più non disponibili) di unità abitative in un ApartmentComplex, o il numero di unità abitative per uno specifico FloorPlan (all'interno del suo specifico ApartmentComplex).",
        "de": "Gibt die Gesamtzahl (verfügbare plus nicht verfügbare) der Unterkunftseinheiten in einem ApartmentComplex oder die Anzahl der Unterkunftseinheiten für einen bestimmten FloorPlan (innerhalb seines spezifischen ApartmentComplex) an.",
        "fr": "Indique le nombre total (disponibles plus indisponibles) d'unités d'hébergement dans un ApartmentComplex, ou le nombre d'unités d'hébergement pour un FloorPlan spécifique (au sein de son ApartmentComplex spécifique)."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "numberOfAvailableAccommodationUnits": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "numberOfAvailableAccommodationUnits",
      "title": {
        "en": "Number Of Available Accommodation Units",
        "pt": "Número de Unidades de Alojamento Disponíveis",
        "es": "Número de Unidades de Alojamiento Disponibles",
        "it": "Numero di Unità di Alloggio Disponibili",
        "de": "Anzahl der verfügbaren Unterkunftseinheiten",
        "fr": "Nombre d'Unités d'Hébergement Disponibles"
      },
      "description": {
        "en": "Indicates the number of available accommodation units in an ApartmentComplex, or the number of accommodation units for a specific FloorPlan (within its specific ApartmentComplex).",
        "pt": "Indica o número de unidades de acomodação disponíveis em um ApartmentComplex, ou o número de unidades de acomodação para um FloorPlan específico (dentro de seu ApartmentComplex específico).",
        "es": "Indica el número de unidades de alojamiento disponibles en un ApartmentComplex, o el número de unidades de alojamiento para un FloorPlan específico (dentro de su ApartmentComplex específico).",
        "it": "Indica il numero di unità abitative disponibili in un ApartmentComplex, o il numero di unità abitative per uno specifico FloorPlan (all'interno del suo specifico ApartmentComplex).",
        "de": "Gibt die Anzahl der verfügbaren Unterkunftseinheiten in einem ApartmentComplex oder die Anzahl der Unterkunftseinheiten für einen bestimmten FloorPlan (innerhalb seines spezifischen ApartmentComplex) an.",
        "fr": "Indique le nombre d'unités d'hébergement disponibles dans un ApartmentComplex, ou le nombre d'unités d'hébergement pour un FloorPlan spécifique (au sein de son ApartmentComplex spécifique)."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_GATED_RESIDENCE_COMMUNITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "GatedResidenceCommunity",
  "title": {
    "en": "Gated Residence Community",
    "pt": "Comunidade Residencial Fechada",
    "es": "Comunidad Residencial Cerrada",
    "it": "Comunità Residenziale Recintata",
    "de": "Eingezäunte Wohnanlage",
    "fr": "Communauté Résidentielle Clôturée"
  },
  "description": {
    "pt": "Condomínio ou comunidade residencial fechada com acesso controlado."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Residence",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_TOURIST_ATTRACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TouristAttraction",
  "title": {
    "en": "Tourist Attraction",
    "pt": "Atração Turística",
    "es": "Atracción Turística",
    "it": "Attrazione Turistica",
    "de": "Touristenattraktion",
    "fr": "Attraction Touristique"
  },
  "description": {
    "pt": "Local de interesse turístico visitado pelo seu valor cultural, histórico, natural ou recreativo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Place",
            "counterpart_association_att": "can_be"
          }
        ]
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
    },
    "touristType": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "touristType",
      "title": {
        "en": "Tourist Type",
        "pt": "Tipo de Turista",
        "es": "Tipo de Turista",
        "it": "Tipo di Turista",
        "de": "Touristentyp",
        "fr": "Type de touriste"
      },
      "description": {
        "en": "Attraction suitable for type(s) of tourist. E.g. children, visitors from a particular country, etc.",
        "pt": "Atração adequada para o(s) tipo(s) de turista. Por exemplo, crianças, visitantes de um país em particular, etc.",
        "es": "Atracción adecuada para el tipo(s) de turista. Por ejemplo, niños, visitantes de un país en particular, etc.",
        "it": "Attrazione adatta per tipo/i di turista. Ad esempio, bambini, visitatori di un paese in particolare, ecc.",
        "de": "Attraktion geeignet für Touristengruppe(n). Z.B. Kinder, Besucher aus einem bestimmten Land, etc.",
        "fr": "Attraction adaptée au(x) type(s) de touriste. Par exemple, les enfants, les visiteurs d'un pays particulier, etc."
      },
      "pointer": {
        "target_entity": "Audience"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_TOURIST_DESTINATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TouristDestination",
  "title": {
    "en": "Tourist Destination",
    "pt": "Destino Turístico",
    "es": "Destino Turístico",
    "it": "Destinazione Turistica",
    "de": "Reiseziel",
    "fr": "Destination Touristique"
  },
  "description": {
    "pt": "Região, cidade ou local que integra diversas atrações e serviços para visitantes."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Place",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "includesAttraction": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "includesAttraction",
      "title": {
        "en": "Includes Attraction",
        "pt": "Inclui Atração",
        "es": "Incluye Atracción",
        "it": "Include Attrazione",
        "de": "Inklusive Attraktion",
        "fr": "Comprend une Attraction"
      },
      "description": {
        "en": "Attraction located at destination.",
        "pt": "Atração localizada no destino.",
        "es": "Atracción ubicada en el destino.",
        "it": "Attrazione situata a destinazione.",
        "de": "Attraktion am Zielort.",
        "fr": "Attraction située à destination."
      },
      "pointer": {
        "target_entity": "TouristAttraction"
      }
    },
    "touristType": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "touristType",
      "title": {
        "en": "Tourist Type",
        "pt": "Tipo de Turista",
        "es": "Tipo de Turista",
        "it": "Tipo di Turista",
        "de": "Touristentyp",
        "fr": "Type de touriste"
      },
      "description": {
        "en": "Attraction suitable for type(s) of tourist. E.g. children, visitors from a particular country, etc.",
        "pt": "Atração adequada para o(s) tipo(s) de turista. Por exemplo, crianças, visitantes de um país em particular, etc.",
        "es": "Atracción adecuada para el tipo(s) de turista. Por ejemplo, niños, visitantes de un país en particular, etc.",
        "it": "Attrazione adatta per tipo/i di turista. Ad esempio, bambini, visitatori di un paese in particolare, ecc.",
        "de": "Attraktion geeignet für Touristengruppe(n). Z.B. Kinder, Besucher aus einem bestimmten Land, etc.",
        "fr": "Attraction adaptée au(x) type(s) de touriste. Par exemple, les enfants, les visiteurs d'un pays particulier, etc."
      },
      "pointer": {
        "target_entity": "Audience"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};
