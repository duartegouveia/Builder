/**
 * Schema.org Thing — root entity of the schema.org hierarchy.
 * Entities: 1 (Thing)
 * Hierarchy parent: none (root)
 * Format: Each entity is an exported JSON constant with { pot, guid, name, title, columns, rel_options, items }.
 * Columns use attribute_kind arrays, i18n titles/descriptions (en, pt, es, it, de, fr), and typed sub-configs (association, pointer).
 * Lines: ~443
 */
export const SCHEMA_THING_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Thing",
  "title": {
    "en": "Thing",
    "pt": "Coisa",
    "es": "Cosa",
    "it": "Cosa",
    "de": "Sache",
    "fr": "Chose"
  },
  "description": {
    "pt": "O tipo mais genérico de item no vocabulário Schema.org, raiz de toda a hierarquia de entidades."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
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
            "counterpart_entity": "Action",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "BioChemEntity",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "CreativeWork",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Event",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Intangible",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalEntity",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Organization",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Person",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Place",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Product",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Taxon",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "alternateName": {
      "attribute_kind": [
        "text"
      ],
      "name": "alternateName",
      "title": {
        "en": "Alternate Name",
        "pt": "Nome Alternativo",
        "es": "Nombre Alternativo",
        "it": "Nome Alternativo",
        "de": "Alternativname",
        "fr": "Nom Alternatif"
      },
      "description": {
        "en": "An alias for the item.",
        "pt": "Um apelido para o item.",
        "es": "Un alias para el artículo.",
        "it": "Un alias per l'elemento.",
        "de": "Ein Alias für den Artikel.",
        "fr": "Un alias pour l'élément."
      }
    },
    "image": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "image",
      "title": {
        "en": "Image",
        "pt": "Imagem",
        "es": "Imagen",
        "it": "Immagine",
        "de": "Bild",
        "fr": "Image"
      },
      "description": {
        "en": "An image of the item. This can be a URL or a fully described ImageObject.",
        "pt": "Uma imagem do item. Pode ser um URL ou um ImageObject totalmente descrito.",
        "es": "Una imagen del artículo. Puede ser una URL o un ImageObject completamente descrito.",
        "it": "Un'immagine dell'elemento. Può essere un URL o un ImageObject completamente descritto.",
        "de": "Ein Bild des Artikels. Dies kann eine URL oder ein vollständig beschriebenes ImageObject sein.",
        "fr": "Une image de l'élément. Cela peut être une URL ou un ImageObject entièrement décrit."
      },
      "pointer": {
        "target_entity": "ImageObject"
      }
    },
    "name": {
      "attribute_kind": [
        "text"
      ],
      "name": "name",
      "title": {
        "en": "Name",
        "pt": "Nome",
        "es": "Nombre",
        "it": "Nome",
        "de": "Name",
        "fr": "Nom"
      },
      "description": {
        "en": "The name of the item.",
        "pt": "O nome do item.",
        "es": "El nombre del artículo.",
        "it": "Il nome dell'elemento.",
        "de": "Der Name des Artikels.",
        "fr": "Le nom de l'élément."
      }
    },
    "identifier": {
      "attribute_kind": [
        "url",
        "pointer",
        "text"
      ],
      "name": "identifier",
      "title": {
        "en": "Identifier",
        "pt": "Identificador",
        "es": "Identificador",
        "it": "Identificativo",
        "de": "Identifikator",
        "fr": "Identificateur"
      },
      "description": {
        "en": "The identifier property represents any kind of identifier for any kind of Thing, such as ISBNs, GTIN codes, UUIDs etc. Schema.org provides dedicated properties for representing many of these, either as textual strings or as URL (URI) links. See background notes for more details.",
        "pt": "A propriedade identificador representa qualquer tipo de identificador para qualquer tipo de Coisa, como ISBNs, códigos GTIN, UUIDs, etc. Schema.org fornece propriedades dedicadas para representar muitos destes, seja como strings textuais ou como links de URL (URI). Veja as notas de fundo para mais detalhes.",
        "es": "La propiedad 'identificador' representa cualquier tipo de identificador para cualquier tipo de Cosa, como ISBN, códigos GTIN, UUID, etc. Schema.org proporciona propiedades dedicadas para representar muchos de ellos, ya sea como cadenas textuales o como enlaces URL (URI). Consulte las notas de fondo para obtener más detalles.",
        "it": "La proprietà identificatore rappresenta qualsiasi tipo di identificatore per qualsiasi tipo di Cosa, come ISBN, codici GTIN, UUID, ecc. Schema.org fornisce proprietà dedicate per rappresentare molti di questi, sia come stringhe testuali che come collegamenti URL (URI). Vedere le note di fondo per maggiori dettagli.",
        "de": "Die Eigenschaft 'Identifikator' repräsentiert jede Art von Identifikator für jede Art von Sache, wie ISBNs, GTIN-Codes, UUIDs usw. Schema.org bietet dedizierte Eigenschaften, um viele davon darzustellen, entweder als Textzeichenfolgen oder als URL (URI)-Links. Siehe Hintergrundnotizen für weitere Details.",
        "fr": "La propriété 'identifiant' représente tout type d'identifiant pour tout type de Chose, tel que les ISBN, les codes GTIN, les UUID, etc. Schema.org fournit des propriétés dédiées pour représenter bon nombre d'entre eux, soit sous forme de chaînes de caractères textuelles, soit sous forme de liens URL (URI). Voir les notes de bas de page pour plus de détails."
      },
      "pointer": {
        "target_entity": "PropertyValue"
      }
    },
    "additionalType": {
      "attribute_kind": [
        "url",
        "text"
      ],
      "name": "additionalType",
      "title": {
        "en": "Additional Type",
        "pt": "Tipo Adicional",
        "es": "Tipo Adicional",
        "it": "Tipo Aggiuntivo",
        "de": "Zusätzlicher Typ",
        "fr": "Type Supplémentaire"
      },
      "description": {
        "en": "An additional type for the item, typically used for adding more specific types from external vocabularies in microdata syntax. This is a relationship between something and a class that the thing is in. Typically the value is a URI-identified RDF class, and in this case corresponds to the use of rdf:type in RDF. Text values can be used sparingly, for cases where useful information can be added without their being an appropriate schema to reference. In the case of text values, the class label should follow the schema.org style guide.",
        "pt": "Um tipo adicional para o item, tipicamente usado para adicionar tipos mais específicos de vocabulários externos na sintaxe de microdados. Esta é uma relação entre algo e uma classe à qual a coisa pertence. Tipicamente, o valor é uma classe RDF identificada por URI, e neste caso corresponde ao uso de rdf:type em RDF. Valores de texto podem ser usados com moderação, para casos onde informações úteis podem ser adicionadas sem que haja um esquema apropriado para referenciar. No caso de valores de texto, o rótulo da classe deve seguir o guia de estilo do schema.org.",
        "es": "Un tipo adicional para el artículo, típicamente usado para añadir tipos más específicos de vocabularios externos en la sintaxis de microdatos. Esta es una relación entre algo y una clase a la que el objeto pertenece. Típicamente, el valor es una clase RDF identificada por URI, y en este caso corresponde al uso de rdf:type en RDF. Los valores de texto pueden usarse con moderación, para casos en los que se pueda añadir información útil sin que haya un esquema apropiado al que hacer referencia. En el caso de los valores de texto, la etiqueta de la clase debe seguir la guía de estilo de schema.org.",
        "it": "Un tipo aggiuntivo per l'elemento, tipicamente usato per aggiungere tipi più specifici da vocabolari esterni nella sintassi dei microdati. Questa è una relazione tra qualcosa e una classe a cui l'oggetto appartiene. Tipicamente il valore è una classe RDF identificata da URI, e in questo caso corrisponde all'uso di rdf:type in RDF. I valori di testo possono essere usati con parsimonia, per i casi in cui informazioni utili possono essere aggiunte senza che vi sia uno schema appropriato a cui fare riferimento. Nel caso di valori di testo, l'etichetta della classe deve seguire la guida di stile di schema.org.",
        "de": "Ein zusätzlicher Typ für das Element, typischerweise verwendet, um spezifischere Typen aus externen Vokabularen in der Microdata-Syntax hinzuzufügen. Dies ist eine Beziehung zwischen etwas und einer Klasse, zu der das Ding gehört. Typischerweise ist der Wert eine URI-identifizierte RDF-Klasse und entspricht in diesem Fall der Verwendung von rdf:type in RDF. Textwerte können sparsam verwendet werden, für Fälle, in denen nützliche Informationen hinzugefügt werden können, ohne dass ein geeignetes Schema zum Referenzieren vorhanden ist. Im Falle von Textwerten sollte die Klassenbezeichnung dem schema.org-Stilhandbuch folgen.",
        "fr": "Un type additionnel pour l'élément, généralement utilisé pour ajouter des types plus spécifiques issus de vocabulaires externes dans la syntaxe microdonnées. C'est une relation entre quelque chose et une classe à laquelle cette chose appartient. Généralement, la valeur est une classe RDF identifiée par URI, et dans ce cas, correspond à l'utilisation de rdf:type en RDF. Les valeurs textuelles peuvent être utilisées avec parcimonie, pour les cas où des informations utiles peuvent être ajoutées sans qu'il y ait un schéma approprié à référencer. Dans le cas des valeurs textuelles, l'étiquette de la classe doit suivre le guide de style de schema.org."
      }
    },
    "description": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "description",
      "title": {
        "en": "Description",
        "pt": "Descrição",
        "es": "Descripción",
        "it": "Descrizione",
        "de": "Beschreibung",
        "fr": "Description"
      },
      "description": {
        "en": "A description of the item.",
        "pt": "Uma descrição do item.",
        "es": "Una descripción del artículo.",
        "it": "Una descrizione dell'elemento.",
        "de": "Eine Beschreibung des Artikels.",
        "fr": "Une description de l'élément."
      },
      "pointer": {
        "target_entity": "TextObject"
      }
    },
    "disambiguatingDescription": {
      "attribute_kind": [
        "text"
      ],
      "name": "disambiguatingDescription",
      "title": {
        "en": "Disambiguating Description",
        "pt": "Descrição Desambiguadora",
        "es": "Descripción Desambiguadora",
        "it": "Descrizione Disambiguante",
        "de": "Disambiguierende Beschreibung",
        "fr": "Description Disambiguïsante"
      },
      "description": {
        "en": "A sub property of description. A short description of the item used to disambiguate from other, similar items. Information from other properties (in particular, name) may be necessary for the description to be useful for disambiguation.",
        "pt": "Uma subpropriedade de descrição. Uma breve descrição do item utilizada para desambiguar de outros itens semelhantes. Informações de outras propriedades (em particular, nome) podem ser necessárias para que a descrição seja útil para a desambiguação.",
        "es": "Una subpropiedad de 'descripción'. Una breve descripción del artículo utilizada para desambiguar de otros artículos similares. La información de otras propiedades (en particular, el nombre) puede ser necesaria para que la descripción sea útil para la desambiguación.",
        "it": "Una sottocategoria della proprietà 'descrizione'. Una breve descrizione dell'elemento utilizzata per disambiguare da altri elementi simili. Le informazioni provenienti da altre proprietà (in particolare, il nome) possono essere necessarie affinché la descrizione sia utile per la disambiguazione.",
        "de": "Eine Untereigenschaft der Beschreibung. Eine kurze Beschreibung des Artikels, die zur Unterscheidung von anderen, ähnlichen Artikeln verwendet wird. Informationen aus anderen Eigenschaften (insbesondere dem Namen) können erforderlich sein, damit die Beschreibung für die Unterscheidung nützlich ist.",
        "fr": "Une sous-propriété de 'description'. Une courte description de l'élément utilisée pour le distinguer d'autres éléments similaires. Les informations provenant d'autres propriétés (en particulier le nom) peuvent être nécessaires pour que la description soit utile à la désambiguïsation."
      }
    },
    "mainEntityOfPage": {
      "attribute_kind": [
        "association",
        "url"
      ],
      "name": "mainEntityOfPage",
      "title": {
        "en": "Main Entity Of Page",
        "pt": "Entidade Principal da Página",
        "es": "Entidad Principal de la Página",
        "it": "Entità Principale della Pagina",
        "de": "Hauptentität der Seite",
        "fr": "Entité Principale de la Page"
      },
      "description": {
        "en": "Indicates a page (or other CreativeWork) for which this thing is the main entity being described. See background notes for details.",
        "pt": "Indica uma página (ou outra Obra Criativa) para a qual esta coisa é a entidade principal descrita. Veja as notas de fundo para detalhes.",
        "es": "Indica una página (u otra Obra Creativa) para la cual esta cosa es la entidad principal que se describe. Consulte las notas de fondo para obtener más detalles.",
        "it": "Indica una pagina (o un'altra Opera Creativa) per la quale questo elemento è l'entità principale descritta. Vedere le note di fondo per i dettagli.",
        "de": "Gibt eine Seite (oder ein anderes CreativeWork) an, für die dieses Ding die Hauptentität ist, die beschrieben wird. Siehe Hintergrundnotizen für Details.",
        "fr": "Indique une page (ou une autre œuvre créative) pour laquelle cet élément est l'entité principale décrite. Voir les notes de bas de page pour plus de détails."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "CreativeWork",
            "counterpart_association_att": "mainEntity"
          }
        ]
      }
    },
    "sameAs": {
      "attribute_kind": [
        "url"
      ],
      "name": "sameAs",
      "title": {
        "en": "Same As",
        "pt": "O Mesmo que",
        "es": "Igual a",
        "it": "Identico a",
        "de": "Gleich wie",
        "fr": "Identique à"
      },
      "description": {
        "en": "URL of a reference Web page that unambiguously indicates the item's identity. E.g. the URL of the item's Wikipedia page, Wikidata entry, or official website.",
        "pt": "URL de uma página da Web de referência que indica inequivocamente a identidade do item. Por exemplo, o URL da página da Wikipédia do item, entrada do Wikidata ou site oficial.",
        "es": "URL de una página web de referencia que indica inequívocamente la identidad del artículo. Por ejemplo, la URL de la página de Wikipedia del artículo, la entrada de Wikidata o el sitio web oficial.",
        "it": "URL di una pagina Web di riferimento che indica inequivocabilmente l'identità dell'elemento. Ad esempio, l'URL della pagina Wikipedia dell'elemento, dell'entrata Wikidata o del sito web ufficiale.",
        "de": "URL einer Referenz-Webseite, die die Identität des Elements eindeutig angibt. Z.B. die URL der Wikipedia-Seite des Elements, der Wikidata-Eintrag oder die offizielle Website.",
        "fr": "URL d'une page Web de référence qui indique sans ambiguïté l'identité de l'élément. Par exemple, l'URL de la page Wikipédia de l'élément, de l'entrée Wikidata ou du site Web officiel."
      }
    },
    "subjectOf": {
      "attribute_kind": [
        "association"
      ],
      "name": "subjectOf",
      "title": {
        "en": "Subject Of",
        "pt": "Assunto de",
        "es": "Sujeto de",
        "it": "Soggetto di",
        "de": "Gegenstand von",
        "fr": "Sujet de"
      },
      "description": {
        "en": "A CreativeWork or Event about this Thing.",
        "pt": "Uma Obra Criativa ou Evento sobre esta Coisa.",
        "es": "Un Trabajo Creativo o Evento sobre esta Cosa.",
        "it": "Un'Opera Creativa o Evento riguardo questa Cosa.",
        "de": "Ein kreatives Werk oder Ereignis über dieses Ding.",
        "fr": "Une œuvre créative ou un événement concernant cette chose."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Event",
            "counterpart_association_att": "about"
          },
          {
            "counterpart_entity": "CreativeWork",
            "counterpart_association_att": "about"
          }
        ]
      }
    },
    "url": {
      "attribute_kind": [
        "url"
      ],
      "name": "url",
      "title": {
        "en": "Url",
        "pt": "URL",
        "es": "URL",
        "it": "URL",
        "de": "URL",
        "fr": "URL"
      },
      "description": {
        "en": "URL of the item.",
        "pt": "URL do item.",
        "es": "URL del artículo.",
        "it": "URL dell'elemento.",
        "de": "URL des Artikels.",
        "fr": "URL de l'élément."
      }
    },
    "owner": {
      "attribute_kind": [
        "association"
      ],
      "name": "owner",
      "title": {
        "en": "Owner",
        "pt": "Proprietário",
        "es": "Propietario",
        "it": "Proprietario",
        "de": "Eigentümer",
        "fr": "Propriétaire"
      },
      "description": {
        "en": "A person or organization who owns this Thing.",
        "pt": "Uma pessoa ou organização que possui esta Coisa.",
        "es": "Una persona u organización que posee esta Cosa.",
        "it": "Una persona o organizzazione che possiede questa Cosa.",
        "de": "Eine Person oder Organisation, die dieses Ding besitzt.",
        "fr": "Une personne ou une organisation qui possède cette Chose."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Person",
            "counterpart_association_att": "owns"
          },
          {
            "counterpart_entity": "Organization",
            "counterpart_association_att": "owns"
          }
        ]
      }
    },
    "potentialAction": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "potentialAction",
      "title": {
        "en": "Potential Action",
        "pt": "Ação Potencial",
        "es": "Acción Potencial",
        "it": "Azione Potenziale",
        "de": "Potenzielle Aktion",
        "fr": "Action Potentielle"
      },
      "description": {
        "en": "Indicates a potential Action, which describes an idealized action in which this thing would play an 'object' role.",
        "pt": "Indica uma Ação potencial, que descreve uma ação idealizada na qual esta coisa desempenharia um papel de 'objeto'.",
        "es": "Indica una Acción potencial, que describe una acción idealizada en la que este objeto desempeñaría un papel de 'objeto'.",
        "it": "Indica un'Azione potenziale, che descrive un'azione idealizzata in cui questo elemento avrebbe un ruolo di 'oggetto'.",
        "de": "Gibt eine potenzielle Aktion an, die eine idealisierte Aktion beschreibt, bei der dieses Ding eine 'Objekt'-Rolle spielen würde.",
        "fr": "Indique une Action potentielle, qui décrit une action idéalisée dans laquelle cet élément jouerait un rôle d''objet'."
      },
      "pointer": {
        "target_entity": "Action"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};
