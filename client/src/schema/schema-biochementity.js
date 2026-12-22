/**
 * Schema.org BioChemEntity hierarchy — biochemistry-related entities.
 * Entities: 5 (BioChemEntity, ChemicalSubstance, Gene, MolecularEntity, Protein)
 * Hierarchy parent: Thing
 * Format: Each entity is an exported JSON constant with { pot, guid, name, title, columns, rel_options, items }.
 * Columns use attribute_kind arrays, i18n titles/descriptions (en, pt, es, it, de, fr), and typed sub-configs (association, pointer).
 * Lines: ~1,144
 */
export const SCHEMA_BIO_CHEM_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BioChemEntity",
  "title": {
    "en": "Bio Chem Entity",
    "pt": "Entidade Bioquímica",
    "es": "Entidad BioQuímica",
    "it": "Entità Biochimica",
    "de": "Biochemische Entität",
    "fr": "Entité Biochimique"
  },
  "description": {
    "pt": "Qualquer entidade biológica, química ou bioquímica, como um gene, proteína, substância química ou molécula."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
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
            "counterpart_entity": "ChemicalSubstance",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Gene",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MolecularEntity",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Protein",
            "counterpart_association_att": "is_a"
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
    "hasBioChemEntityPart": {
      "attribute_kind": [
        "association"
      ],
      "name": "hasBioChemEntityPart",
      "title": {
        "en": "Has Bio Chem Entity Part",
        "pt": "Tem Parte de Entidade Bioquímica",
        "es": "Tiene Parte de Entidad Bioquímica",
        "it": "Ha una Parte di Entità BioChimica",
        "de": "Hat BioChemEntity-Teil",
        "fr": "A une partie d'Entité Biochimique"
      },
      "description": {
        "en": "Indicates a BioChemEntity that (in some sense) has this BioChemEntity as a part.",
        "pt": "Indica uma BioChemEntity que (em algum sentido) tem esta BioChemEntity como parte.",
        "es": "Indica una BioChemEntity que (en algún sentido) tiene esta BioChemEntity como parte.",
        "it": "Indica una BioChemEntity che (in qualche modo) ha questa BioChemEntity come parte.",
        "de": "Zeigt eine BioChemEntity an, die (in gewisser Weise) diese BioChemEntity als Teil hat.",
        "fr": "Indique une BioChemEntity qui (dans un certain sens) a cette BioChemEntity comme partie."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BioChemEntity",
            "counterpart_association_att": "isPartOfBioChemEntity"
          }
        ]
      }
    },
    "isEncodedByBioChemEntity": {
      "attribute_kind": [
        "association"
      ],
      "name": "isEncodedByBioChemEntity",
      "title": {
        "en": "Is Encoded By Bio Chem Entity",
        "pt": "É Codificado por Entidade Bioquímica",
        "es": "Es Codificado Por Entidad Bioquímica",
        "it": "È Codificato da una Entità BioChimica",
        "de": "Wird von BioChemEntity kodiert",
        "fr": "Est Codé par une Entité Biochimique"
      },
      "description": {
        "en": "Another BioChemEntity encoding by this one.",
        "pt": "Outra BioChemEntity codificada por esta.",
        "es": "Otra BioChemEntity codificada por esta.",
        "it": "Un'altra BioChemEntity codificata da questa.",
        "de": "Eine andere BioChemEntity, die von dieser kodiert wird.",
        "fr": "Une autre BioChemEntity codée par celle-ci."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Gene",
            "counterpart_association_att": "encodesBioChemEntity"
          }
        ]
      }
    },
    "isPartOfBioChemEntity": {
      "attribute_kind": [
        "association"
      ],
      "name": "isPartOfBioChemEntity",
      "title": {
        "en": "Is Part Of Bio Chem Entity",
        "pt": "É Parte de Entidade Bioquímica",
        "es": "Es Parte de Entidad Bioquímica",
        "it": "Fa Parte di una Entità BioChimica",
        "de": "Ist Teil von BioChemEntity",
        "fr": "Fait partie d'une Entité Biochimique"
      },
      "description": {
        "en": "Indicates a BioChemEntity that is (in some sense) a part of this BioChemEntity.",
        "pt": "Indica uma BioChemEntity que é (em algum sentido) uma parte desta BioChemEntity.",
        "es": "Indica una BioChemEntity que es (en algún sentido) una parte de esta BioChemEntity.",
        "it": "Indica una BioChemEntity che è (in qualche modo) una parte di questa BioChemEntity.",
        "de": "Zeigt eine BioChemEntity an, die (in gewisser Weise) ein Teil dieser BioChemEntity ist.",
        "fr": "Indique une BioChemEntity qui est (dans un certain sens) une partie de cette BioChemEntity."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BioChemEntity",
            "counterpart_association_att": "hasBioChemEntityPart"
          }
        ]
      }
    },
    "associatedDisease": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "associatedDisease",
      "title": {
        "en": "Associated Disease",
        "pt": "Doença Associada",
        "es": "Enfermedad Asociada",
        "it": "Malattia Associata",
        "de": "Assoziierte Krankheit",
        "fr": "Maladie Associée"
      },
      "description": {
        "en": "Disease associated to this BioChemEntity. Such disease can be a MedicalCondition or a URL. If you want to add an evidence supporting the association, please use PropertyValue.",
        "pt": "Doença associada a esta BioChemEntity. Tal doença pode ser uma MedicalCondition ou uma URL. Se você quiser adicionar uma evidência que suporte a associação, use PropertyValue.",
        "es": "Enfermedad asociada a esta BioChemEntity. Dicha enfermedad puede ser una MedicalCondition o una URL. Si desea agregar una evidencia que apoye la asociación, utilice PropertyValue.",
        "it": "Malattia associata a questa BioChemEntity. Tale malattia può essere una MedicalCondition o un URL. Se si desidera aggiungere una prova a supporto dell'associazione, utilizzare PropertyValue.",
        "de": "Krankheit, die mit dieser BioChemEntity assoziiert ist. Eine solche Krankheit kann ein MedicalCondition oder eine URL sein. Wenn Sie einen Nachweis zur Unterstützung der Assoziation hinzufügen möchten, verwenden Sie PropertyValue.",
        "fr": "Maladie associée à cette BioChemEntity. Une telle maladie peut être une MedicalCondition ou une URL. Si vous souhaitez ajouter une preuve étayant l'association, veuillez utiliser PropertyValue."
      },
      "pointer": {
        "target_entity": [
          "MedicalCondition",
          "PropertyValue"
        ]
      }
    },
    "bioChemInteraction": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "bioChemInteraction",
      "title": {
        "en": "Bio Chem Interaction",
        "pt": "Interação Bioquímica",
        "es": "Interacción Bioquímica",
        "it": "Interazione Biochimica",
        "de": "BioChem-Interaktion",
        "fr": "Interaction Biochimique"
      },
      "description": {
        "en": "A BioChemEntity that is known to interact with this item.",
        "pt": "Uma BioChemEntity que se sabe interagir com este item.",
        "es": "Una BioChemEntity que se sabe que interactúa con este elemento.",
        "it": "Una BioChemEntity che interagisce con questo elemento.",
        "de": "Eine BioChemEntity, von der bekannt ist, dass sie mit diesem Element interagiert.",
        "fr": "Une BioChemEntity connue pour interagir avec cet élément."
      },
      "pointer": {
        "target_entity": "BioChemEntity"
      }
    },
    "bioChemSimilarity": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "bioChemSimilarity",
      "title": {
        "en": "Bio Chem Similarity",
        "pt": "Similaridade Bioquímica",
        "es": "Similitud Bioquímica",
        "it": "Similarità Biochimica",
        "de": "BioChem-Ähnlichkeit",
        "fr": "Similarité Biochimique"
      },
      "description": {
        "en": "A similar BioChemEntity, e.g., obtained by fingerprint similarity algorithms.",
        "pt": "Uma BioChemEntity semelhante, por exemplo, obtida por algoritmos de similaridade de impressão digital.",
        "es": "Una BioChemEntity similar, por ejemplo, obtenida mediante algoritmos de similitud de huellas dactilares.",
        "it": "Una BioChemEntity simile, ad esempio, ottenuta tramite algoritmi di somiglianza delle impronte digitali.",
        "de": "Eine ähnliche BioChemEntity, z. B. durch Fingerabdruck-Ähnlichkeitsalgorithmen erhalten.",
        "fr": "Une BioChemEntity similaire, par exemple, obtenue par des algorithmes de similarité d'empreintes digitales."
      },
      "pointer": {
        "target_entity": "BioChemEntity"
      }
    },
    "biologicalRole": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "biologicalRole",
      "title": {
        "en": "Biological Role",
        "pt": "Papel Biológico",
        "es": "Rol Biológico",
        "it": "Ruolo Biologico",
        "de": "Biologische Rolle",
        "fr": "Rôle Biologique"
      },
      "description": {
        "en": "A role played by the BioChemEntity within a biological context.",
        "pt": "Um papel desempenhado pela BioChemEntity dentro de um contexto biológico.",
        "es": "Un papel desempeñado por la BioChemEntity dentro de un contexto biológico.",
        "it": "Un ruolo svolto dalla BioChemEntity all'interno di un contesto biologico.",
        "de": "Eine Rolle, die von der BioChemEntity innerhalb eines biologischen Kontexts gespielt wird.",
        "fr": "Un rôle joué par la BioChemEntity dans un contexte biologique."
      },
      "pointer": {
        "target_entity": "DefinedTerm"
      }
    },
    "hasMolecularFunction": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "hasMolecularFunction",
      "title": {
        "en": "Has Molecular Function",
        "pt": "Tem Função Molecular",
        "es": "Tiene Función Molecular",
        "it": "Ha Funzione Molecolare",
        "de": "Hat Molekulare Funktion",
        "fr": "A une Fonction Moléculaire"
      },
      "description": {
        "en": "Molecular function performed by this BioChemEntity; please use PropertyValue if you want to include any evidence.",
        "pt": "Função molecular desempenhada por esta BioChemEntity; use PropertyValue se quiser incluir alguma evidência.",
        "es": "Función molecular realizada por esta BioChemEntity; utilice PropertyValue si desea incluir alguna evidencia.",
        "it": "Funzione molecolare svolta da questa BioChemEntity; si prega di utilizzare PropertyValue se si desidera includere qualsiasi prova.",
        "de": "Molekulare Funktion dieser BioChemEntity; bitte verwenden Sie PropertyValue, wenn Sie Nachweise einschließen möchten.",
        "fr": "Fonction moléculaire exercée par cette BioChemEntity ; veuillez utiliser PropertyValue si vous souhaitez inclure une preuve."
      },
      "pointer": {
        "target_entity": [
          "DefinedTerm",
          "PropertyValue"
        ]
      }
    },
    "hasRepresentation": {
      "attribute_kind": [
        "text",
        "url",
        "pointer"
      ],
      "name": "hasRepresentation",
      "title": {
        "en": "Has Representation",
        "pt": "Tem Representação",
        "es": "Tiene Representación",
        "it": "Ha Rappresentazione",
        "de": "Hat Darstellung",
        "fr": "A une Représentation"
      },
      "description": {
        "en": "A common representation such as a protein sequence or chemical structure for this entity. For images use schema.org/image.",
        "pt": "Uma representação comum, como uma sequência de proteínas ou estrutura química para esta entidade. Para imagens, use schema.org/image.",
        "es": "Una representación común como una secuencia de proteínas o estructura química para esta entidad. Para imágenes, use schema.org/image.",
        "it": "Una rappresentazione comune come una sequenza proteica o una struttura chimica per questa entità. Per le immagini, usa schema.org/image.",
        "de": "Eine allgemeine Darstellung wie eine Proteinsequenz oder chemische Struktur für diese Entität. Für Bilder verwenden Sie schema.org/image.",
        "fr": "Une représentation commune telle qu'une séquence de protéines ou une structure chimique pour cette entité. Pour les images, utilisez schema.org/image."
      },
      "pointer": {
        "target_entity": "PropertyValue"
      }
    },
    "isInvolvedInBiologicalProcess": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "isInvolvedInBiologicalProcess",
      "title": {
        "en": "Is Involved In Biological Process",
        "pt": "Está Envolvido em Processo Biológico",
        "es": "Está Involucrado en Proceso Biológico",
        "it": "È Coinvolto in Processi Biologici",
        "de": "Ist an Biologischem Prozess Beteiligt",
        "fr": "Est Impliqué dans un Processus Biologique"
      },
      "description": {
        "en": "Biological process this BioChemEntity is involved in; please use PropertyValue if you want to include any evidence.",
        "pt": "Processo biológico em que esta BioChemEntity está envolvida; use PropertyValue se quiser incluir alguma evidência.",
        "es": "Proceso biológico en el que esta BioChemEntity está involucrada; utilice PropertyValue si desea incluir alguna evidencia.",
        "it": "Processo biologico in cui questa BioChemEntity è coinvolta; si prega di utilizzare PropertyValue se si desidera includere qualsiasi prova.",
        "de": "Biologischer Prozess, an dem diese BioChemEntity beteiligt ist; bitte verwenden Sie PropertyValue, wenn Sie Nachweise einschließen möchten.",
        "fr": "Processus biologique dans lequel cette BioChemEntity est impliquée ; veuillez utiliser PropertyValue si vous souhaitez inclure une preuve."
      },
      "pointer": {
        "target_entity": [
          "DefinedTerm",
          "PropertyValue"
        ]
      }
    },
    "isLocatedInSubcellularLocation": {
      "attribute_kind": [
        "pointer",
        "url"
      ],
      "name": "isLocatedInSubcellularLocation",
      "title": {
        "en": "Is Located In Subcellular Location",
        "pt": "Está Localizado em Localização Subcelular",
        "es": "Está Ubicado en Ubicación Subcelular",
        "it": "Si Trova in Posizione Subcellulare",
        "de": "Ist in Subzellulärer Lokalisation",
        "fr": "Est Situé dans une Localisation Subcellulaire"
      },
      "description": {
        "en": "Subcellular location where this BioChemEntity is located; please use PropertyValue if you want to include any evidence.",
        "pt": "Localização subcelular onde esta BioChemEntity está localizada; use PropertyValue se quiser incluir alguma evidência.",
        "es": "Ubicación subcelular donde se encuentra esta BioChemEntity; utilice PropertyValue si desea incluir alguna evidencia.",
        "it": "Posizione subcellulare in cui si trova questa BioChemEntity; si prega di utilizzare PropertyValue se si desidera includere qualsiasi prova.",
        "de": "Subzelluläre Lokalisation, in der sich diese BioChemEntity befindet; bitte verwenden Sie PropertyValue, wenn Sie Nachweise einschließen möchten.",
        "fr": "Localisation subcellulaire où se trouve cette BioChemEntity ; veuillez utiliser PropertyValue si vous souhaitez inclure une preuve."
      },
      "pointer": {
        "target_entity": [
          "DefinedTerm",
          "PropertyValue"
        ]
      }
    },
    "taxonomicRange": {
      "attribute_kind": [
        "pointer",
        "url",
        "text"
      ],
      "name": "taxonomicRange",
      "title": {
        "en": "Taxonomic Range",
        "pt": "Alcance Taxonômico",
        "es": "Rango Taxonómico",
        "it": "Gamma Tassonomica",
        "de": "Taxonomischer Bereich",
        "fr": "Plage Taxonomique"
      },
      "description": {
        "en": "The taxonomic grouping of the organism that expresses, encodes, or in some way related to the BioChemEntity.",
        "pt": "O agrupamento taxonômico do organismo que expressa, codifica ou de alguma forma se relaciona com a BioChemEntity.",
        "es": "La agrupación taxonómica del organismo que expresa, codifica o de alguna manera se relaciona con la BioChemEntity.",
        "it": "Il raggruppamento tassonomico dell'organismo che esprime, codifica o in qualche modo è correlato alla BioChemEntity.",
        "de": "Die taxonomische Gruppierung des Organismus, der die BioChemEntity ausdrückt, kodiert oder in irgendeiner Weise mit ihr verwandt ist.",
        "fr": "Le regroupement taxonomique de l'organisme qui exprime, code ou est d'une manière ou d'une autre lié à l'entité biochimique."
      },
      "pointer": {
        "target_entity": [
          "Taxon",
          "DefinedTerm"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_CHEMICAL_SUBSTANCE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ChemicalSubstance",
  "title": {
    "en": "Chemical Substance",
    "pt": "Substância Química",
    "es": "Sustancia Química",
    "it": "Sostanza Chimica",
    "de": "Chemische Substanz",
    "fr": "Substance Chimique"
  },
  "description": {
    "pt": "Porção de matéria de composição química constante, caracterizada pelas suas propriedades físicas e componentes químicos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BioChemEntity",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "chemicalComposition": {
      "attribute_kind": [
        "text"
      ],
      "name": "chemicalComposition",
      "title": {
        "en": "Chemical Composition",
        "pt": "Composição Química",
        "es": "Composición Química",
        "it": "Composizione Chimica",
        "de": "Chemische Zusammensetzung",
        "fr": "Composition Chimique"
      },
      "description": {
        "en": "The chemical composition describes the identity and relative ratio of the chemical elements that make up the substance.",
        "pt": "A composição química descreve a identidade e a proporção relativa dos elementos químicos que compõem a substância.",
        "es": "La composición química describe la identidad y la proporción relativa de los elementos químicos que componen la sustancia.",
        "it": "La composizione chimica descrive l'identità e il rapporto relativo degli elementi chimici che compongono la sostanza.",
        "de": "Die chemische Zusammensetzung beschreibt die Identität und das relative Verhältnis der chemischen Elemente, aus denen die Substanz besteht.",
        "fr": "La composition chimique décrit l'identité et la proportion relative des éléments chimiques qui composent la substance."
      }
    },
    "chemicalRole": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "chemicalRole",
      "title": {
        "en": "Chemical Role",
        "pt": "Papel Químico",
        "es": "Rol Químico",
        "it": "Ruolo Chimico",
        "de": "Chemische Rolle",
        "fr": "Rôle Chimique"
      },
      "description": {
        "en": "A role played by the BioChemEntity within a chemical context.",
        "pt": "Um papel desempenhado pela BioChemEntity dentro de um contexto químico.",
        "es": "Un papel desempeñado por la BioChemEntity dentro de un contexto químico.",
        "it": "Un ruolo svolto dalla BioChemEntity all'interno di un contesto chimico.",
        "de": "Eine Rolle, die von der BioChemEntity innerhalb eines chemischen Kontexts gespielt wird.",
        "fr": "Un rôle joué par la BioChemEntity dans un contexte chimique."
      },
      "pointer": {
        "target_entity": "DefinedTerm"
      }
    },
    "potentialUse": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "potentialUse",
      "title": {
        "en": "Potential Use",
        "pt": "Uso Potencial",
        "es": "Uso Potencial",
        "it": "Uso Potenziale",
        "de": "Potenzielle Nutzung",
        "fr": "Utilisation Potentielle"
      },
      "description": {
        "en": "Intended use of the BioChemEntity by humans.",
        "pt": "Uso pretendido da BioChemEntity por seres humanos.",
        "es": "Uso previsto de la BioChemEntity por humanos.",
        "it": "Uso previsto della BioChemEntity da parte degli esseri umani.",
        "de": "Beabsichtigte Verwendung der BioChemEntity durch Menschen.",
        "fr": "Utilisation prévue de la BioChemEntity par les humains."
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

export const SCHEMA_GENE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Gene",
  "title": {
    "en": "Gene",
    "pt": "Gene",
    "es": "Gen",
    "it": "Gene",
    "de": "Gen",
    "fr": "Gène"
  },
  "description": {
    "pt": "Unidade discreta de hereditariedade composta por uma sequência de nucleótidos que codifica um produto funcional."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BioChemEntity",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "hasBioPolymerSequence": {
      "attribute_kind": [
        "text"
      ],
      "name": "hasBioPolymerSequence",
      "title": {
        "en": "Has Bio Polymer Sequence",
        "pt": "Tem Sequência de Biopolímero",
        "es": "Tiene Secuencia de Biopolímero",
        "it": "Ha Sequenza di Biopolimero",
        "de": "Hat Biopolymersequenz",
        "fr": "A une séquence de Biopolymère"
      },
      "description": {
        "en": "A symbolic representation of a BioChemEntity. For example, a nucleotide sequence of a Gene or an amino acid sequence of a Protein.",
        "pt": "Uma representação simbólica de uma BioChemEntity. Por exemplo, uma sequência de nucleotídeos de um gene ou uma sequência de aminoácidos de uma proteína.",
        "es": "Una representación simbólica de una BioChemEntity. Por ejemplo, una secuencia de nucleótidos de un gen o una secuencia de aminoácidos de una proteína.",
        "it": "Una rappresentazione simbolica di una BioChemEntity. Ad esempio, una sequenza nucleotidica di un gene o una sequenza amminoacidica di una proteina.",
        "de": "Eine symbolische Darstellung einer BioChemEntity. Zum Beispiel eine Nukleotidsequenz eines Gens oder eine Aminosäuresequenz eines Proteins.",
        "fr": "Une représentation symbolique d'une BioChemEntity. Par exemple, une séquence de nucléotides d'un gène ou une séquence d'acides aminés d'une protéine."
      }
    },
    "encodesBioChemEntity": {
      "attribute_kind": [
        "association"
      ],
      "name": "encodesBioChemEntity",
      "title": {
        "en": "Encodes Bio Chem Entity",
        "pt": "Codifica Entidade Bioquímica",
        "es": "Codifica Entidad Bioquímica",
        "it": "Codifica Entità Biochimica",
        "de": "Kodiert BioChemEntity",
        "fr": "Code une Entité Biochimique"
      },
      "description": {
        "en": "Another BioChemEntity encoded by this one.",
        "pt": "Outra BioChemEntity codificada por esta.",
        "es": "Otra BioChemEntity codificada por esta.",
        "it": "Un'altra BioChemEntity codificata da questa.",
        "de": "Eine andere BioChemEntity, die von dieser kodiert wird.",
        "fr": "Une autre BioChemEntity codée par celle-ci."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BioChemEntity",
            "counterpart_association_att": "isEncodedByBioChemEntity"
          }
        ]
      }
    },
    "alternativeOf": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "alternativeOf",
      "title": {
        "en": "Alternative Of",
        "pt": "Alternativa de",
        "es": "Alternativa De",
        "it": "Alternativa A",
        "de": "Alternative von",
        "fr": "Alternative de"
      },
      "description": {
        "en": "Another gene which is a variation of this one.",
        "pt": "Outro gene que é uma variação deste.",
        "es": "Otro gen que es una variación de este.",
        "it": "Un altro gene che è una variazione di questo.",
        "de": "Ein anderes Gen, das eine Variation dieses Gens ist.",
        "fr": "Un autre gène qui est une variation de celui-ci."
      },
      "pointer": {
        "target_entity": "Gene"
      }
    },
    "expressedIn": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "expressedIn",
      "title": {
        "en": "Expressed In",
        "pt": "Expresso em",
        "es": "Expresado En",
        "it": "Espresso In",
        "de": "Ausgedrückt in",
        "fr": "Exprimé dans"
      },
      "description": {
        "en": "Tissue, organ, biological sample, etc in which activity of this gene has been observed experimentally. For example brain, digestive system.",
        "pt": "Tecido, órgão, amostra biológica, etc. em que a atividade deste gene foi observada experimentalmente. Por exemplo, cérebro, sistema digestivo.",
        "es": "Tejido, órgano, muestra biológica, etc. en el que se ha observado experimentalmente la actividad de este gen. Por ejemplo, cerebro, sistema digestivo.",
        "it": "Tessuto, organo, campione biologico, ecc. in cui è stata osservata sperimentalmente l'attività di questo gene. Ad esempio, cervello, sistema digestivo.",
        "de": "Gewebe, Organ, biologische Probe usw., in denen die Aktivität dieses Gens experimentell beobachtet wurde. Zum Beispiel Gehirn, Verdauungssystem.",
        "fr": "Tissu, organe, échantillon biologique, etc. dans lequel l'activité de ce gène a été observée expérimentalement. Par exemple, cerveau, système digestif."
      },
      "pointer": {
        "target_entity": [
          "DefinedTerm",
          "AnatomicalSystem",
          "BioChemEntity",
          "AnatomicalStructure"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MOLECULAR_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MolecularEntity",
  "title": {
    "en": "Molecular Entity",
    "pt": "Entidade Molecular",
    "es": "Entidad Molecular",
    "it": "Entità Molecolare",
    "de": "Molekulare Entität",
    "fr": "Entité Moléculaire"
  },
  "description": {
    "pt": "Qualquer átomo, molécula, ião, complexo ou radical constitucional ou isotopicamente distinto e identificável como entidade separada."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BioChemEntity",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "inChI": {
      "attribute_kind": [
        "text"
      ],
      "name": "inChI",
      "title": {
        "en": "In Ch I",
        "pt": "InChI",
        "es": "In Ch I",
        "it": "In Ch I",
        "de": "In Ch I",
        "fr": "In Ch I"
      },
      "description": {
        "en": "Non-proprietary identifier for molecular entity that can be used in printed and electronic data sources thus enabling easier linking of diverse data compilations.",
        "pt": "Identificador não proprietário para entidade molecular que pode ser usado em fontes de dados impressas e eletrônicas, permitindo assim uma ligação mais fácil de diversas compilações de dados.",
        "es": "Identificador no propietario para entidades moleculares que se puede utilizar en fuentes de datos impresas y electrónicas, lo que permite una vinculación más sencilla de diversas compilaciones de datos.",
        "it": "Identificatore non proprietario per entità molecolare che può essere utilizzato in fonti di dati stampate ed elettroniche, consentendo così una più facile interconnessione di diverse compilazioni di dati.",
        "de": "Nicht-proprietärer Identifikator für molekulare Entitäten, der in gedruckten und elektronischen Datenquellen verwendet werden kann und somit eine einfachere Verknüpfung verschiedener Datensammlungen ermöglicht.",
        "fr": "Identifiant non propriétaire pour une entité moléculaire qui peut être utilisé dans des sources de données imprimées et électroniques, permettant ainsi un lien plus facile entre diverses compilations de données."
      }
    },
    "inChIKey": {
      "attribute_kind": [
        "text"
      ],
      "name": "inChIKey",
      "title": {
        "en": "In Ch I Key",
        "pt": "Chave InChI",
        "es": "In Ch I Key",
        "it": "In Ch I Key",
        "de": "In Ch I Key",
        "fr": "In Ch I Key"
      },
      "description": {
        "en": "InChIKey is a hashed version of the full InChI (using the SHA-256 algorithm).",
        "pt": "InChIKey é uma versão hash do InChI completo (usando o algoritmo SHA-256).",
        "es": "InChIKey es una versión hash del InChI completo (utilizando el algoritmo SHA-256).",
        "it": "InChIKey è una versione 'hashing' dell'InChI completo (utilizzando l'algoritmo SHA-256).",
        "de": "InChIKey ist eine gehashte Version des vollständigen InChI (unter Verwendung des SHA-256-Algorithmus).",
        "fr": "InChIKey est une version hachée du InChI complet (utilisant l'algorithme SHA-256)."
      }
    },
    "iupacName": {
      "attribute_kind": [
        "text"
      ],
      "name": "iupacName",
      "title": {
        "en": "Iupac Name",
        "pt": "Nome IUPAC",
        "es": "Nombre IUPAC",
        "it": "Nome IUPAC",
        "de": "IUPAC Name",
        "fr": "Nom IUPAC"
      },
      "description": {
        "en": "Systematic method of naming chemical compounds as recommended by the International Union of Pure and Applied Chemistry (IUPAC).",
        "pt": "Método sistemático de nomear compostos químicos conforme recomendado pela União Internacional de Química Pura e Aplicada (IUPAC).",
        "es": "Método sistemático de nombrar compuestos químicos según lo recomendado por la Unión Internacional de Química Pura y Aplicada (IUPAC).",
        "it": "Metodo sistematico per la denominazione dei composti chimici come raccomandato dalla International Union of Pure and Applied Chemistry (IUPAC).",
        "de": "Systematische Methode zur Benennung chemischer Verbindungen, wie von der International Union of Pure and Applied Chemistry (IUPAC) empfohlen.",
        "fr": "Méthode systématique de nommage des composés chimiques telle que recommandée par l'Union Internationale de Chimie Pure et Appliquée (UICPA)."
      }
    },
    "molecularFormula": {
      "attribute_kind": [
        "text"
      ],
      "name": "molecularFormula",
      "title": {
        "en": "Molecular Formula",
        "pt": "Fórmula Molecular",
        "es": "Fórmula Molecular",
        "it": "Formula Molecolare",
        "de": "Summenformel",
        "fr": "Formule moléculaire"
      },
      "description": {
        "en": "The empirical formula is the simplest whole number ratio of all the atoms in a molecule.",
        "pt": "A fórmula empírica é a proporção de números inteiros mais simples de todos os átomos em uma molécula.",
        "es": "La fórmula empírica es la proporción de números enteros más simple de todos los átomos en una molécula.",
        "it": "La formula empirica è il rapporto numerico intero più semplice di tutti gli atomi in una molecola.",
        "de": "Die empirische Formel ist das einfachste ganzzahlige Verhältnis aller Atome in einem Molekül.",
        "fr": "La formule empirique est le rapport de nombres entiers le plus simple de tous les atomes d'une molécule."
      }
    },
    "smiles": {
      "attribute_kind": [
        "text"
      ],
      "name": "smiles",
      "title": {
        "en": "Smiles",
        "pt": "Smiles",
        "es": "Smiles",
        "it": "Smiles",
        "de": "Smiles",
        "fr": "Smiles"
      },
      "description": {
        "en": "A specification in form of a line notation for describing the structure of chemical species using short ASCII strings. Double bond stereochemistry \\ indicators may need to be escaped in the string in formats where the backslash is an escape character.",
        "pt": "Uma especificação em forma de notação linear para descrever a estrutura de espécies químicas usando cadeias ASCII curtas. Os indicadores de estereoquímica de ligação dupla podem precisar ser escapados na cadeia em formatos onde a barra invertida é um caractere de escape.",
        "es": "Una especificación en forma de notación lineal para describir la estructura de especies químicas usando cadenas ASCII cortas. Los indicadores de estereoquímica de doble enlace pueden necesitar ser escapados en la cadena en formatos donde la barra invertida es un carácter de escape.",
        "it": "Una specifica sotto forma di notazione lineare per descrivere la struttura di specie chimiche usando brevi stringhe ASCII. Gli indicatori di stereochimica del doppio legame potrebbero dover essere 'escaped' nella stringa in formati in cui la barra rovesciata è un carattere di escape.",
        "de": "Eine Spezifikation in Form einer Liniennotation zur Beschreibung der Struktur chemischer Spezies unter Verwendung kurzer ASCII-Zeichenketten. Doppelbindung-Stereochemie-Indikatoren müssen möglicherweise in der Zeichenkette in Formaten, in denen der Backslash ein Escape-Zeichen ist, maskiert werden.",
        "fr": "Une spécification sous forme de notation linéaire pour décrire la structure des espèces chimiques à l'aide de courtes chaînes ASCII. Les indicateurs de stéréochimie à double liaison peuvent nécessiter d'être échappés dans la chaîne dans les formats où l'antislash est un caractère d'échappement."
      }
    },
    "chemicalRole": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "chemicalRole",
      "title": {
        "en": "Chemical Role",
        "pt": "Papel Químico",
        "es": "Rol Químico",
        "it": "Ruolo Chimico",
        "de": "Chemische Rolle",
        "fr": "Rôle Chimique"
      },
      "description": {
        "en": "A role played by the BioChemEntity within a chemical context.",
        "pt": "Um papel desempenhado pela BioChemEntity dentro de um contexto químico.",
        "es": "Un papel desempeñado por la BioChemEntity dentro de un contexto químico.",
        "it": "Un ruolo svolto dalla BioChemEntity all'interno di un contesto chimico.",
        "de": "Eine Rolle, die von der BioChemEntity innerhalb eines chemischen Kontexts gespielt wird.",
        "fr": "Un rôle joué par la BioChemEntity dans un contexte chimique."
      },
      "pointer": {
        "target_entity": "DefinedTerm"
      }
    },
    "molecularWeight": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "molecularWeight",
      "title": {
        "en": "Molecular Weight",
        "pt": "Peso Molecular",
        "es": "Peso Molecular",
        "it": "Peso Molecolare",
        "de": "Molekulargewicht",
        "fr": "Poids moléculaire"
      },
      "description": {
        "en": "This is the molecular weight of the entity being described, not of the parent. Units should be included in the form '&lt;Number&gt; &lt;unit&gt;', for example '12 amu' or as '&lt;QuantitativeValue&gt;.",
        "pt": "Este é o peso molecular da entidade que está sendo descrita, não do pai. As unidades devem ser incluídas no formato '&lt;Número&gt; &lt;unidade&gt;', por exemplo '12 amu' ou como '&lt;QuantitativeValue&gt;.",
        "es": "Este es el peso molecular de la entidad que se describe, no del padre. Las unidades deben incluirse en el formato '&lt;Número&gt; &lt;unidad&gt;', por ejemplo '12 amu' o como '&lt;QuantitativeValue&gt;.",
        "it": "Questo è il peso molecolare dell'entità descritta, non del genitore. Le unità devono essere incluse nel formato '&lt;Numero&gt; &lt;unità&gt;', ad esempio '12 amu' o come '&lt;QuantitativeValue&gt;.",
        "de": "Dies ist das Molekulargewicht der beschriebenen Entität, nicht des übergeordneten Elements. Einheiten sollten in der Form '&lt;Zahl&gt; &lt;Einheit&gt;' angegeben werden, zum Beispiel '12 amu' oder als '&lt;QuantitativeValue&gt;.",
        "fr": "Ceci est le poids moléculaire de l'entité décrite, et non du parent. Les unités doivent être incluses sous la forme '&lt;Nombre&gt; &lt;unité&gt;', par exemple '12 amu' ou comme '&lt;QuantitativeValue&gt;."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "monoisotopicMolecularWeight": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "monoisotopicMolecularWeight",
      "title": {
        "en": "Monoisotopic Molecular Weight",
        "pt": "Peso Molecular Monoisotópico",
        "es": "Peso Molecular Monoisotópico",
        "it": "Peso Molecolare Monoisotopico",
        "de": "Monoisotopisches Molekulargewicht",
        "fr": "Masse moléculaire monoisotopique"
      },
      "description": {
        "en": "The monoisotopic mass is the sum of the masses of the atoms in a molecule using the unbound, ground-state, rest mass of the principal (most abundant) isotope for each element instead of the isotopic average mass. Please include the units in the form '&lt;Number&gt; &lt;unit&gt;', for example '770.230488 g/mol' or as '&lt;QuantitativeValue&gt;.",
        "pt": "A massa monoisotópica é a soma das massas dos átomos em uma molécula usando a massa de repouso, não ligada, no estado fundamental, do isótopo principal (o mais abundante) para cada elemento, em vez da massa média isotópica. Inclua as unidades no formato '&lt;Número&gt; &lt;unidade&gt;', por exemplo '770.230488 g/mol' ou como '&lt;QuantitativeValue&gt;.",
        "es": "La masa monoisotópica es la suma de las masas de los átomos en una molécula utilizando la masa en reposo, no unida, en estado fundamental, del isótopo principal (el más abundante) para cada elemento en lugar de la masa isotópica promedio. Incluya las unidades en el formato '&lt;Número&gt; &lt;unidad&gt;', por ejemplo '770.230488 g/mol' o como '&lt;QuantitativeValue&gt;.",
        "it": "La massa monoisotopica è la somma delle masse degli atomi in una molecola utilizzando la massa a riposo, allo stato fondamentale, non legata, dell'isotopo principale (il più abbondante) per ciascun elemento anziché la massa isotopica media. Si prega di includere le unità nel formato '&lt;Numero&gt; &lt;unità&gt;', ad esempio '770.230488 g/mol' o come '&lt;QuantitativeValue&gt;.",
        "de": "Die monoisotopische Masse ist die Summe der Massen der Atome in einem Molekül unter Verwendung der ungebundenen, im Grundzustand befindlichen Ruhemasse des Hauptisotops (des häufigsten) für jedes Element anstelle der durchschnittlichen Isotopenmasse. Bitte geben Sie die Einheiten in der Form '&lt;Zahl&gt; &lt;Einheit&gt;' an, zum Beispiel '770.230488 g/mol' oder als '&lt;QuantitativeValue&gt;.",
        "fr": "La masse monoisotopique est la somme des masses des atomes dans une molécule en utilisant la masse au repos, non liée, à l'état fondamental, de l'isotope principal (le plus abondant) pour chaque élément au lieu de la masse isotopique moyenne. Veuillez inclure les unités sous la forme '&lt;Numéro&gt; &lt;unité&gt;', par exemple '770.230488 g/mol' ou comme '&lt;QuantitativeValue&gt;."
      },
      "pointer": {
        "target_entity": "QuantitativeValue"
      }
    },
    "potentialUse": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "potentialUse",
      "title": {
        "en": "Potential Use",
        "pt": "Uso Potencial",
        "es": "Uso Potencial",
        "it": "Uso Potenziale",
        "de": "Potenzielle Nutzung",
        "fr": "Utilisation Potentielle"
      },
      "description": {
        "en": "Intended use of the BioChemEntity by humans.",
        "pt": "Uso pretendido da BioChemEntity por seres humanos.",
        "es": "Uso previsto de la BioChemEntity por humanos.",
        "it": "Uso previsto della BioChemEntity da parte degli esseri umani.",
        "de": "Beabsichtigte Verwendung der BioChemEntity durch Menschen.",
        "fr": "Utilisation prévue de la BioChemEntity par les humains."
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

export const SCHEMA_PROTEIN_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Protein",
  "title": {
    "en": "Protein",
    "pt": "Proteína",
    "es": "Proteína",
    "it": "Proteina",
    "de": "Protein",
    "fr": "Protéine"
  },
  "description": {
    "pt": "Macromolécula biológica composta por uma ou mais cadeias de aminoácidos que desempenha funções estruturais ou bioquímicas."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "BioChemEntity",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "hasBioPolymerSequence": {
      "attribute_kind": [
        "text"
      ],
      "name": "hasBioPolymerSequence",
      "title": {
        "en": "Has Bio Polymer Sequence",
        "pt": "Tem Sequência de Biopolímero",
        "es": "Tiene Secuencia de Biopolímero",
        "it": "Ha Sequenza di Biopolimero",
        "de": "Hat Biopolymersequenz",
        "fr": "A une séquence de Biopolymère"
      },
      "description": {
        "en": "A symbolic representation of a BioChemEntity. For example, a nucleotide sequence of a Gene or an amino acid sequence of a Protein.",
        "pt": "Uma representação simbólica de uma BioChemEntity. Por exemplo, uma sequência de nucleotídeos de um gene ou uma sequência de aminoácidos de uma proteína.",
        "es": "Una representación simbólica de una BioChemEntity. Por ejemplo, una secuencia de nucleótidos de un gen o una secuencia de aminoácidos de una proteína.",
        "it": "Una rappresentazione simbolica di una BioChemEntity. Ad esempio, una sequenza nucleotidica di un gene o una sequenza amminoacidica di una proteina.",
        "de": "Eine symbolische Darstellung einer BioChemEntity. Zum Beispiel eine Nukleotidsequenz eines Gens oder eine Aminosäuresequenz eines Proteins.",
        "fr": "Une représentation symbolique d'une BioChemEntity. Par exemple, une séquence de nucléotides d'un gène ou une séquence d'acides aminés d'une protéine."
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};
