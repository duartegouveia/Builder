/**
 * Schema.org MedicalEntity hierarchy — medical and health-related entity types.
 * Entities: 68 (MedicalEntity, AnatomicalStructure, Drug, MedicalCondition, MedicalProcedure, etc.)
 * Hierarchy parent: Thing
 * Format: Each entity is an exported JSON constant with { pot, guid, name, title, columns, rel_options, items }.
 * Columns use attribute_kind arrays, i18n titles/descriptions (en, pt, es, it, de, fr), and typed sub-configs (association, pointer).
 * Lines: ~9,365
 */
export const SCHEMA_MEDICAL_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalEntity",
  "title": {
    "en": "Medical Entity",
    "pt": "Entidade Médica"
  },
  "description": {
    "pt": "Entidade raiz no domínio médico e da saúde, abrangendo condições, procedimentos, medicamentos e estruturas anatómicas."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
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
            "counterpart_entity": "AnatomicalStructure",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "AnatomicalSystem",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DrugClass",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DrugCost",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LifestyleModification",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalCause",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalCondition",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalContraindication",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalDevice",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalGuideline",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalIndication",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalIntangible",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalProcedure",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalRiskEstimator",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalRiskFactor",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalStudy",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalTest",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Substance",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SuperficialAnatomy",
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
    "code": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "code",
      "title": {
        "en": "Code",
        "pt": "Código",
        "es": "Código",
        "it": "Codice",
        "de": "Code",
        "fr": "Code"
      },
      "description": {
        "en": "A medical code for the entity, taken from a controlled vocabulary or ontology such as ICD-9, DiseasesDB, MeSH, SNOMED-CT, RxNorm, etc.",
        "pt": "Um código médico para a entidade, tirado de um vocabulário controlado ou ontologia como ICD-9, DiseasesDB, MeSH, SNOMED-CT, RxNorm, etc.",
        "es": "Un código médico para la entidad, tomado de un vocabulario controlado u ontología como ICD-9, DiseasesDB, MeSH, SNOMED-CT, RxNorm, etc.",
        "it": "Un codice medico per l'entità, estratto da un vocabolario controllato o ontologia come ICD-9, DiseasesDB, MeSH, SNOMED-CT, RxNorm, ecc.",
        "de": "Ein medizinischer Code für die Entität, entnommen aus einem kontrollierten Vokabular oder einer Ontologie wie ICD-9, DiseasesDB, MeSH, SNOMED-CT, RxNorm usw.",
        "fr": "Un code médical pour l'entité, tiré d'un vocabulaire contrôlé ou d'une ontologie telle que ICD-9, DiseasesDB, MeSH, SNOMED-CT, RxNorm, etc."
      },
      "pointer": {
        "target_entity": "MedicalCode"
      }
    },
    "guideline": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "guideline",
      "title": {
        "en": "Guideline",
        "pt": "Diretriz",
        "es": "Directriz",
        "it": "Linea guida",
        "de": "Leitlinie",
        "fr": "Ligne directrice"
      },
      "description": {
        "en": "A medical guideline related to this entity.",
        "pt": "Uma diretriz médica relacionada a esta entidade.",
        "es": "Una directriz médica relacionada con esta entidad.",
        "it": "Una linea guida medica relativa a questa entità.",
        "de": "Eine medizinische Leitlinie im Zusammenhang mit dieser Entität.",
        "fr": "Une ligne directrice médicale liée à cette entité."
      },
      "pointer": {
        "target_entity": "MedicalGuideline"
      }
    },
    "legalStatus": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "legalStatus",
      "title": {
        "en": "Legal Status",
        "pt": "Status Legal",
        "es": "Estado Legal",
        "it": "Stato Legale",
        "de": "Rechtsstatus",
        "fr": "Statut légal"
      },
      "description": {
        "en": "The drug or supplement's legal status, including any controlled substance schedules that apply.",
        "pt": "O status legal do medicamento ou suplemento, incluindo quaisquer tabelas de substâncias controladas que se apliquem.",
        "es": "El estado legal del medicamento o suplemento, incluyendo cualquier lista de sustancias controladas que se aplique.",
        "it": "Lo stato legale del farmaco o del supplemento, comprese le tabelle delle sostanze controllate applicabili.",
        "de": "Der rechtliche Status des Medikaments oder Supplements, einschließlich der geltenden Betäubungsmittelvorschriften.",
        "fr": "Le statut légal du médicament ou du supplément, y compris les listes de substances contrôlées applicables."
      },
      "pointer": {
        "target_entity": [
          "DrugLegalStatus",
          "MedicalEnumeration"
        ]
      }
    },
    "medicineSystem": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "medicineSystem",
      "title": {
        "en": "Medicine System",
        "pt": "Sistema de Medicina",
        "es": "Sistema de Medicina",
        "it": "Sistema Medico",
        "de": "Medizinsystem",
        "fr": "Système de médecine"
      },
      "description": {
        "en": "The system of medicine that includes this MedicalEntity, for example 'evidence-based', 'homeopathic', 'chiropractic', etc.",
        "pt": "O sistema de medicina que inclui esta MedicalEntity, por exemplo 'baseado em evidências', 'homeopático', 'quiropraxia', etc.",
        "es": "El sistema de medicina que incluye esta MedicalEntity, por ejemplo 'basado en evidencia', 'homeopático', 'quiropráctico', etc.",
        "it": "Il sistema medico che include questa MedicalEntity, ad esempio 'basato sull'evidenza', 'omeopatico', 'chiropratico', ecc.",
        "de": "Das Medizinsystem, das diese MedicalEntity einschließt, z.B. 'evidenzbasiert', 'homöopathisch', 'chiropraktisch' usw.",
        "fr": "Le système de médecine qui inclut cette MedicalEntity, par exemple 'basée sur des preuves', 'homéopathique', 'chiropratique', etc."
      },
      "pointer": {
        "target_entity": "MedicineSystem"
      }
    },
    "recognizingAuthority": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "recognizingAuthority",
      "title": {
        "en": "Recognizing Authority",
        "pt": "Autoridade de Reconhecimento",
        "es": "Autoridad de Reconocimiento",
        "it": "Autorità di Riconoscimento",
        "de": "Anerkennende Behörde",
        "fr": "Autorité de reconnaissance"
      },
      "description": {
        "en": "If applicable, the organization that officially recognizes this entity as part of its endorsed system of medicine.",
        "pt": "Se aplicável, a organização que reconhece oficialmente esta entidade como parte de seu sistema de medicina endossado.",
        "es": "Si aplica, la organización que reconoce oficialmente esta entidad como parte de su sistema de medicina respaldado.",
        "it": "Se applicabile, l'organizzazione che riconosce ufficialmente questa entità come parte del suo sistema medico approvato.",
        "de": "Gegebenenfalls die Organisation, die diese Entität offiziell als Teil ihres anerkannten Medizinsystems anerkennt.",
        "fr": "Le cas échéant, l'organisation qui reconnaît officiellement cette entité comme faisant partie de son système de médecine approuvé."
      },
      "pointer": {
        "target_entity": "Organization"
      }
    },
    "relevantSpecialty": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "relevantSpecialty",
      "title": {
        "en": "Relevant Specialty",
        "pt": "Especialidade Relevante",
        "es": "Especialidad Relevante",
        "it": "Specialità Rilevante",
        "de": "Relevante Spezialität",
        "fr": "Spécialité pertinente"
      },
      "description": {
        "en": "If applicable, a medical specialty in which this entity is relevant.",
        "pt": "Se aplicável, uma especialidade médica na qual esta entidade é relevante.",
        "es": "Si aplica, una especialidad médica en la que esta entidad es relevante.",
        "it": "Se applicabile, una specialità medica in cui questa entità è rilevante.",
        "de": "Gegebenenfalls eine medizinische Spezialität, in der diese Entität relevant ist.",
        "fr": "Le cas échéant, une spécialité médicale dans laquelle cette entité est pertinente."
      },
      "pointer": {
        "target_entity": "MedicalSpecialty"
      }
    },
    "study": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "study",
      "title": {
        "en": "Study",
        "pt": "Estudo",
        "es": "Estudio",
        "it": "Studio",
        "de": "Studie",
        "fr": "Étude"
      },
      "description": {
        "en": "A medical study or trial related to this entity.",
        "pt": "Um estudo ou ensaio médico relacionado a esta entidade.",
        "es": "Un estudio o ensayo médico relacionado con esta entidad.",
        "it": "Uno studio o un trial medico correlato a questa entità.",
        "de": "Eine medizinische Studie oder klinische Prüfung im Zusammenhang mit dieser Entität.",
        "fr": "Une étude médicale ou un essai lié à cette entité."
      },
      "pointer": {
        "target_entity": "MedicalStudy"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ANATOMICAL_STRUCTURE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AnatomicalStructure",
  "title": {
    "en": "Anatomical Structure",
    "pt": "Estrutura Anatômica",
    "es": "Estructura Anatómica",
    "it": "Struttura Anatomica",
    "de": "Anatomische Struktur",
    "fr": "Structure Anatomique"
  },
  "description": {
    "pt": "Qualquer parte do corpo humano ou animal com forma e função estrutural, incluindo órgãos, tecidos e ossos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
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
            "counterpart_entity": "Bone",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "BrainStructure",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Joint",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Ligament",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Muscle",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Nerve",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Vessel",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "associatedPathophysiology": {
      "attribute_kind": [
        "text"
      ],
      "name": "associatedPathophysiology",
      "title": {
        "en": "Associated Pathophysiology",
        "pt": "Fisiopatologia Associada",
        "es": "Fisiopatología Asociada",
        "it": "Fisiopatologia Associata",
        "de": "Assoziierte Pathophysiologie",
        "fr": "Physiopathologie Associée"
      },
      "description": {
        "en": "If applicable, a description of the pathophysiology associated with the anatomical system, including potential abnormal changes in the mechanical, physical, and biochemical functions of the system.",
        "pt": "Se aplicável, uma descrição da fisiopatologia associada ao sistema anatômico, incluindo possíveis alterações anormais nas funções mecânicas, físicas e bioquímicas do sistema.",
        "es": "Si corresponde, una descripción de la fisiopatología asociada con el sistema anatómico, incluyendo posibles cambios anormales en las funciones mecánicas, físicas y bioquímicas del sistema.",
        "it": "Se applicabile, una descrizione della fisiopatologia associata al sistema anatomico, incluse possibili alterazioni anomale delle funzioni meccaniche, fisiche e biochimiche del sistema.",
        "de": "Gegebenenfalls eine Beschreibung der Pathophysiologie des anatomischen Systems, einschließlich möglicher abnormaler Veränderungen der mechanischen, physikalischen und biochemischen Funktionen des Systems.",
        "fr": "Le cas échéant, une description de la physiopathologie associée au système anatomique, y compris les changements anormaux potentiels dans les fonctions mécaniques, physiques et biochimiques du système."
      }
    },
    "bodyLocation": {
      "attribute_kind": [
        "text"
      ],
      "name": "bodyLocation",
      "title": {
        "en": "Body Location",
        "pt": "Localização no Corpo",
        "es": "Ubicación en el Cuerpo",
        "it": "Posizione nel Corpo",
        "de": "Körperregion",
        "fr": "Emplacement Corporel"
      },
      "description": {
        "en": "Location in the body of the anatomical structure.",
        "pt": "Localização no corpo da estrutura anatômica.",
        "es": "Ubicación en el cuerpo de la estructura anatómica.",
        "it": "Posizione nel corpo della struttura anatomica.",
        "de": "Lage der anatomischen Struktur im Körper.",
        "fr": "Emplacement dans le corps de la structure anatomique."
      }
    },
    "connectedTo": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "connectedTo",
      "title": {
        "en": "Connected To",
        "pt": "Conectado a",
        "es": "Conectado a",
        "it": "Connesso a",
        "de": "Verbunden mit",
        "fr": "Connecté à"
      },
      "description": {
        "en": "Other anatomical structures to which this structure is connected.",
        "pt": "Outras estruturas anatômicas às quais esta estrutura está conectada.",
        "es": "Otras estructuras anatómicas a las que está conectada esta estructura.",
        "it": "Altre strutture anatomiche a cui è collegata questa struttura.",
        "de": "Andere anatomische Strukturen, mit denen diese Struktur verbunden ist.",
        "fr": "Autres structures anatomiques auxquelles cette structure est connectée."
      },
      "pointer": {
        "target_entity": "AnatomicalStructure"
      }
    },
    "diagram": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "diagram",
      "title": {
        "en": "Diagram",
        "pt": "Diagrama",
        "es": "Diagrama",
        "it": "Diagramma",
        "de": "Diagramm",
        "fr": "Diagramme"
      },
      "description": {
        "en": "An image containing a diagram that illustrates the structure and/or its component substructures and/or connections with other structures.",
        "pt": "Uma imagem contendo um diagrama que ilustra a estrutura e/ou suas subestruturas componentes e/ou conexões com outras estruturas.",
        "es": "Una imagen que contiene un diagrama que ilustra la estructura y/o sus subestructuras componentes y/o conexiones con otras estructuras.",
        "it": "Un'immagine contenente un diagramma che illustra la struttura e/o le sue sottostrutture componenti e/o le connessioni con altre strutture.",
        "de": "Ein Bild mit einem Diagramm, das die Struktur und/oder ihre Komponenten-Unterstrukturen und/oder Verbindungen mit anderen Strukturen veranschaulicht.",
        "fr": "Une image contenant un diagramme qui illustre la structure et/ou ses sous-structures composantes et/ou les connexions avec d'autres structures."
      },
      "pointer": {
        "target_entity": "ImageObject"
      }
    },
    "partOfSystem": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "partOfSystem",
      "title": {
        "en": "Part Of System",
        "pt": "Parte do Sistema",
        "es": "Parte del Sistema",
        "it": "Parte del Sistema",
        "de": "Teil des Systems",
        "fr": "Fait Partie du Système"
      },
      "description": {
        "en": "The anatomical or organ system that this structure is part of.",
        "pt": "O sistema anatômico ou de órgãos do qual esta estrutura faz parte.",
        "es": "El sistema anatómico u orgánico del que forma parte esta estructura.",
        "it": "Il sistema anatomico o d'organo di cui questa struttura fa parte.",
        "de": "Das anatomische oder Organsystem, dem diese Struktur angehört.",
        "fr": "Le système anatomique ou organique dont fait partie cette structure."
      },
      "pointer": {
        "target_entity": "AnatomicalSystem"
      }
    },
    "relatedCondition": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "relatedCondition",
      "title": {
        "en": "Related Condition",
        "pt": "Condição Relacionada",
        "es": "Condición Relacionada",
        "it": "Condizione Correlata",
        "de": "Verwandte Erkrankung",
        "fr": "Condition Associée"
      },
      "description": {
        "en": "A medical condition associated with this anatomy.",
        "pt": "Uma condição médica associada a esta anatomia.",
        "es": "Una condición médica asociada con esta anatomía.",
        "it": "Una condizione medica associata a questa anatomia.",
        "de": "Eine medizinische Erkrankung, die mit dieser Anatomie zusammenhängt.",
        "fr": "Une condition médicale associée à cette anatomie."
      },
      "pointer": {
        "target_entity": "MedicalCondition"
      }
    },
    "relatedTherapy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "relatedTherapy",
      "title": {
        "en": "Related Therapy",
        "pt": "Terapia Relacionada",
        "es": "Terapia Relacionada",
        "it": "Terapia Correlata",
        "de": "Verwandte Therapie",
        "fr": "Thérapie Associée"
      },
      "description": {
        "en": "A medical therapy related to this anatomy.",
        "pt": "Uma terapia médica relacionada a esta anatomia.",
        "es": "Una terapia médica relacionada con esta anatomía.",
        "it": "Una terapia medica correlata a questa anatomia.",
        "de": "Eine medizinische Therapie, die mit dieser Anatomie zusammenhängt.",
        "fr": "Une thérapie médicale liée à cette anatomie."
      },
      "pointer": {
        "target_entity": "MedicalTherapy"
      }
    },
    "subStructure": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "subStructure",
      "title": {
        "en": "Sub Structure",
        "pt": "Sub-Estrutura",
        "es": "Subestructura",
        "it": "Sotto-Struttura",
        "de": "Unterstruktur",
        "fr": "Sous-Structure"
      },
      "description": {
        "en": "Component (sub-)structure(s) that comprise this anatomical structure.",
        "pt": "Componentes (sub-)estruturas que compõem esta estrutura anatômica.",
        "es": "Componentes (sub-)estructuras que comprenden esta estructura anatómica.",
        "it": "Componenti (sotto-)strutture che compongono questa struttura anatomica.",
        "de": "Komponenten (Unter-)Strukturen, aus denen diese anatomische Struktur besteht.",
        "fr": "Composants (sous-)structures qui constituent cette structure anatomique."
      },
      "pointer": {
        "target_entity": "AnatomicalStructure"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_BONE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Bone",
  "title": {
    "en": "Bone",
    "pt": "Osso",
    "es": "Hueso",
    "it": "Osso",
    "de": "Knochen",
    "fr": "Os"
  },
  "description": {
    "pt": "Estrutura rígida do esqueleto que sustenta e protege os órgãos do corpo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AnatomicalStructure",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_BRAIN_STRUCTURE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BrainStructure",
  "title": {
    "en": "Brain Structure",
    "pt": "Estrutura Cerebral",
    "es": "Estructura Cerebral",
    "it": "Struttura Cerebrale",
    "de": "Gehirnstruktur",
    "fr": "Structure Cérébrale"
  },
  "description": {
    "pt": "Estrutura anatómica pertencente ao cérebro ou ao sistema nervoso central."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AnatomicalStructure",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_JOINT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Joint",
  "title": {
    "en": "Joint",
    "pt": "Articulação",
    "es": "Articulación",
    "it": "Articolazione",
    "de": "Gelenk",
    "fr": "Articulation"
  },
  "description": {
    "pt": "Ligação anatómica entre dois ou mais ossos que permite sustentação ou movimento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AnatomicalStructure",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "biomechnicalClass": {
      "attribute_kind": [
        "text"
      ],
      "name": "biomechnicalClass",
      "title": {
        "en": "Biomechnical Class",
        "pt": "Classe Biomecânica",
        "es": "Clase Biomecánica",
        "it": "Classe Biomeccanica",
        "de": "Biomechanische Klasse",
        "fr": "Classe Biomécanique"
      },
      "description": {
        "en": "The biomechanical properties of the bone.",
        "pt": "As propriedades biomecânicas do osso.",
        "es": "Las propiedades biomecánicas del hueso.",
        "it": "Le proprietà biomeccaniche dell'osso.",
        "de": "Die biomechanischen Eigenschaften des Knochens.",
        "fr": "Les propriétés biomécaniques de l'os."
      }
    },
    "structuralClass": {
      "attribute_kind": [
        "text"
      ],
      "name": "structuralClass",
      "title": {
        "en": "Structural Class",
        "pt": "Classe Estrutural",
        "es": "Clase Estructural",
        "it": "Classe Strutturale",
        "de": "Strukturelle Klasse",
        "fr": "Classe Structurelle"
      },
      "description": {
        "en": "The name given to how bone physically connects to each other.",
        "pt": "O nome dado à forma como os ossos se conectam fisicamente uns aos outros.",
        "es": "El nombre dado a cómo los huesos se conectan físicamente entre sí.",
        "it": "Il nome dato al modo in cui le ossa si connettono fisicamente tra loro.",
        "de": "Die Bezeichnung dafür, wie Knochen physisch miteinander verbunden sind.",
        "fr": "Le nom donné à la façon dont les os se connectent physiquement les uns aux autres."
      }
    },
    "functionalClass": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "functionalClass",
      "title": {
        "en": "Functional Class",
        "pt": "Classe Funcional",
        "es": "Clase Funcional",
        "it": "Classe Funzionale",
        "de": "Funktionelle Klasse",
        "fr": "Classe Fonctionnelle"
      },
      "description": {
        "en": "The degree of mobility the joint allows.",
        "pt": "O grau de mobilidade que a articulação permite.",
        "es": "El grado de movilidad que permite la articulación.",
        "it": "Il grado di mobilità consentito dall'articolazione.",
        "de": "Der Grad der Beweglichkeit, den das Gelenk zulässt.",
        "fr": "Le degré de mobilité permis par l'articulation."
      },
      "pointer": {
        "target_entity": "MedicalEntity"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_LIGAMENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Ligament",
  "title": {
    "en": "Ligament",
    "pt": "Ligamento",
    "es": "Ligamento",
    "it": "Legamento",
    "de": "Band",
    "fr": "Ligament"
  },
  "description": {
    "pt": "Faixa fibrosa de tecido conjuntivo que liga ossos entre si e estabiliza articulações."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AnatomicalStructure",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MUSCLE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Muscle",
  "title": {
    "en": "Muscle",
    "pt": "Músculo",
    "es": "Músculo",
    "it": "Muscolo",
    "de": "Muskel",
    "fr": "Muscle"
  },
  "description": {
    "pt": "Tecido anatómico contrátil responsável pelo movimento corporal e pela manutenção da postura."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AnatomicalStructure",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "muscleAction": {
      "attribute_kind": [
        "text"
      ],
      "name": "muscleAction",
      "title": {
        "en": "Muscle Action",
        "pt": "Ação Muscular",
        "es": "Acción Muscular",
        "it": "Azione Muscolare",
        "de": "Muskelaktion",
        "fr": "Action Musculaire"
      },
      "description": {
        "en": "The movement the muscle generates.",
        "pt": "O movimento que o músculo gera.",
        "es": "El movimiento que genera el músculo.",
        "it": "Il movimento che il muscolo genera.",
        "de": "Die Bewegung, die der Muskel erzeugt.",
        "fr": "Le mouvement que le muscle génère."
      }
    },
    "antagonist": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "antagonist",
      "title": {
        "en": "Antagonist",
        "pt": "Antagonista",
        "es": "Antagonista",
        "it": "Antagonista",
        "de": "Gegenspieler",
        "fr": "Antagoniste"
      },
      "description": {
        "en": "The muscle whose action counteracts the specified muscle.",
        "pt": "O músculo cuja ação neutraliza o músculo especificado.",
        "es": "El músculo cuya acción contrarresta el músculo especificado.",
        "it": "Il muscolo la cui azione contrasta il muscolo specificato.",
        "de": "Der Muskel, dessen Aktion dem angegebenen Muskel entgegenwirkt.",
        "fr": "Le muscle dont l'action neutralise le muscle spécifié."
      },
      "pointer": {
        "target_entity": "Muscle"
      }
    },
    "bloodSupply": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "bloodSupply",
      "title": {
        "en": "Blood Supply",
        "pt": "Suprimento Sanguíneo",
        "es": "Suministro de Sangre",
        "it": "Apporto Sanguigno",
        "de": "Blutversorgung",
        "fr": "Apport Sanguin"
      },
      "description": {
        "en": "The blood vessel that carries blood from the heart to the muscle.",
        "pt": "O vaso sanguíneo que transporta sangue do coração para o músculo.",
        "es": "El vaso sanguíneo que transporta sangre del corazón al músculo.",
        "it": "Il vaso sanguigno che trasporta il sangue dal cuore al muscolo.",
        "de": "Das Blutgefäß, das Blut vom Herzen zum Muskel transportiert.",
        "fr": "Le vaisseau sanguin qui transporte le sang du cœur au muscle."
      },
      "pointer": {
        "target_entity": "Vessel"
      }
    },
    "insertion": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "insertion",
      "title": {
        "en": "Insertion",
        "pt": "Inserção",
        "es": "Inserción",
        "it": "Inserzione",
        "de": "Ansatz",
        "fr": "Insertion"
      },
      "description": {
        "en": "The place of attachment of a muscle, or what the muscle moves.",
        "pt": "O local de fixação de um músculo, ou o que o músculo move.",
        "es": "El lugar de inserción de un músculo, o lo que el músculo mueve.",
        "it": "Il punto di attacco di un muscolo, o ciò che il muscolo muove.",
        "de": "Der Ansatzpunkt eines Muskels oder das, was der Muskel bewegt.",
        "fr": "Le point d'attache d'un muscle, ou ce que le muscle meut."
      },
      "pointer": {
        "target_entity": "AnatomicalStructure"
      }
    },
    "nerve": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "nerve",
      "title": {
        "en": "Nerve",
        "pt": "Nervo",
        "es": "Nervio",
        "it": "Nervo",
        "de": "Nerv",
        "fr": "Nerf"
      },
      "description": {
        "en": "The underlying innervation associated with the muscle.",
        "pt": "A inervação subjacente associada ao músculo.",
        "es": "La inervación subyacente asociada al músculo.",
        "it": "L'innervazione sottostante associata al muscolo.",
        "de": "Die zugrunde liegende Innervation des Muskels.",
        "fr": "L'innervation sous-jacente associée au muscle."
      },
      "pointer": {
        "target_entity": "Nerve"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_NERVE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Nerve",
  "title": {
    "en": "Nerve",
    "pt": "Nervo",
    "es": "Nervio",
    "it": "Nervo",
    "de": "Nerv",
    "fr": "Nerf"
  },
  "description": {
    "pt": "Feixe de fibras nervosas que transmite impulsos elétricos entre o sistema nervoso central e o resto do corpo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AnatomicalStructure",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "nerveMotor": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "nerveMotor",
      "title": {
        "en": "Nerve Motor",
        "pt": "Nervo Motor",
        "es": "Nervio Motor",
        "it": "Nervo Motore",
        "de": "Motorischer Nerv",
        "fr": "Nerf Moteur"
      },
      "description": {
        "en": "The neurological pathway extension that involves muscle control.",
        "pt": "A extensão da via neurológica que envolve o controle muscular.",
        "es": "La extensión de la vía neurológica que involucra el control muscular.",
        "it": "L'estensione del percorso neurologico che coinvolge il controllo muscolare.",
        "de": "Die Verlängerung des neurologischen Weges, der die Muskelkontrolle beinhaltet.",
        "fr": "L'extension du chemin neurologique qui implique le contrôle musculaire."
      },
      "pointer": {
        "target_entity": "Muscle"
      }
    },
    "sensoryUnit": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "sensoryUnit",
      "title": {
        "en": "Sensory Unit",
        "pt": "Unidade Sensorial",
        "es": "Unidad Sensorial",
        "it": "Unità Sensoriale",
        "de": "Sensorische Einheit",
        "fr": "Unité Sensorielle"
      },
      "description": {
        "en": "The neurological pathway extension that inputs and sends information to the brain or spinal cord.",
        "pt": "A extensão da via neurológica que inputs e envia informações para o cérebro ou medula espinhal.",
        "es": "La extensión de la vía neurológica que ingresa y envía información al cerebro o la médula espinal.",
        "it": "L'estensione del percorso neurologico che riceve e invia informazioni al cervello o al midollo spinale.",
        "de": "Die Verlängerung des neurologischen Weges, der Informationen an das Gehirn oder Rückenmark sendet und eingibt.",
        "fr": "L'extension de la voie neurologique qui reçoit et envoie des informations au cerveau ou à la moelle épinière."
      },
      "pointer": {
        "target_entity": [
          "SuperficialAnatomy",
          "AnatomicalStructure"
        ]
      }
    },
    "sourcedFrom": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "sourcedFrom",
      "title": {
        "en": "Sourced From",
        "pt": "Originado de",
        "es": "Originado De",
        "it": "Proveniente Da",
        "de": "Stammt aus",
        "fr": "Provenant De"
      },
      "description": {
        "en": "The neurological pathway that originates the neurons.",
        "pt": "A via neurológica que origina os neurônios.",
        "es": "La vía neurológica que origina las neuronas.",
        "it": "Il percorso neurologico che origina i neuroni.",
        "de": "Der neurologische Weg, der die Neuronen entspringt.",
        "fr": "La voie neurologique qui est à l'origine des neurones."
      },
      "pointer": {
        "target_entity": "BrainStructure"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_VESSEL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Vessel",
  "title": {
    "en": "Vessel",
    "pt": "Vaso",
    "es": "Vaso",
    "it": "Vaso",
    "de": "Gefäß",
    "fr": "Vaisseau"
  },
  "description": {
    "pt": "Canal ou conduta anatómica que transporta fluidos biológicos, como sangue ou linfa."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "AnatomicalStructure",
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
            "counterpart_entity": "Artery",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "LymphaticVessel",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Vein",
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

export const SCHEMA_ARTERY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Artery",
  "title": {
    "en": "Artery",
    "pt": "Artéria",
    "es": "Arteria",
    "it": "Arteria",
    "de": "Arterie",
    "fr": "Artère"
  },
  "description": {
    "pt": "Vaso sanguíneo que transporta sangue a partir do coração para os restantes órgãos e tecidos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Vessel",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "arterialBranch": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "arterialBranch",
      "title": {
        "en": "Arterial Branch",
        "pt": "Ramo Arterial",
        "es": "Rama Arterial",
        "it": "Ramo Arterioso",
        "de": "Arterienast",
        "fr": "Branche Artérielle"
      },
      "description": {
        "en": "The branches that comprise the arterial structure.",
        "pt": "Os ramos que compreendem a estrutura arterial.",
        "es": "Las ramas que comprenden la estructura arterial.",
        "it": "I rami che comprendono la struttura arteriosa.",
        "de": "Die Äste, aus denen die Arterienstruktur besteht.",
        "fr": "Les branches qui composent la structure artérielle."
      },
      "pointer": {
        "target_entity": "AnatomicalStructure"
      }
    },
    "supplyTo": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "supplyTo",
      "title": {
        "en": "Supply To",
        "pt": "Fornecer para",
        "es": "Suministra A",
        "it": "Fornisce A",
        "de": "Versorgung zu",
        "fr": "Approvisionnement À"
      },
      "description": {
        "en": "The area to which the artery supplies blood.",
        "pt": "A área para a qual a artéria fornece sangue.",
        "es": "El área a la que la arteria suministra sangre.",
        "it": "L'area a cui l'arteria fornisce sangue.",
        "de": "Der Bereich, den die Arterie mit Blut versorgt.",
        "fr": "La zone à laquelle l'artère fournit du sang."
      },
      "pointer": {
        "target_entity": "AnatomicalStructure"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_LYMPHATIC_VESSEL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LymphaticVessel",
  "title": {
    "en": "Lymphatic Vessel",
    "pt": "Vaso Linfático",
    "es": "Vaso Linfático",
    "it": "Vaso Linfatico",
    "de": "Lymphgefäß",
    "fr": "Vaisseau Lymphatique"
  },
  "description": {
    "pt": "Vaso que transporta linfa através do sistema linfático."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Vessel",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "originatesFrom": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "originatesFrom",
      "title": {
        "en": "Originates From",
        "pt": "Origina de",
        "es": "Se Origina De",
        "it": "Origina Da",
        "de": "Entspringt aus",
        "fr": "Provient De"
      },
      "description": {
        "en": "The vasculature the lymphatic structure originates, or afferents, from.",
        "pt": "A vasculatura da qual a estrutura linfática se origina, ou aferentes.",
        "es": "La vasculatura de la cual se origina la estructura linfática, o aferentes.",
        "it": "La vascolarizzazione da cui origina la struttura linfatica, o afferenti.",
        "de": "Die Vaskulatur, aus der die lymphatische Struktur bzw. die Afferenzen entspringen.",
        "fr": "La vascularisation d'où la structure lymphatique provient, ou afférents."
      },
      "pointer": {
        "target_entity": "Vessel"
      }
    },
    "regionDrained": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "regionDrained",
      "title": {
        "en": "Region Drained",
        "pt": "Região Drenada",
        "es": "Región Drenada",
        "it": "Regione Drenata",
        "de": "Entwässerte Region",
        "fr": "Région Drainée"
      },
      "description": {
        "en": "The anatomical or organ system drained by this vessel; generally refers to a specific part of an organ.",
        "pt": "O sistema anatômico ou de órgãos drenado por este vaso; geralmente se refere a uma parte específica de um órgão.",
        "es": "El sistema anatómico u orgánico drenado por este vaso; generalmente se refiere a una parte específica de un órgano.",
        "it": "Il sistema anatomico o d'organo drenato da questo vaso; generalmente si riferisce a una parte specifica di un organo.",
        "de": "Das anatomische oder Organsystem, das von diesem Gefäß entwässert wird; bezieht sich im Allgemeinen auf einen bestimmten Teil eines Organs.",
        "fr": "La région anatomique ou le système d'organes drainé par ce vaisseau ; se réfère généralement à une partie spécifique d'un organe."
      },
      "pointer": {
        "target_entity": [
          "AnatomicalSystem",
          "AnatomicalStructure"
        ]
      }
    },
    "runsTo": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "runsTo",
      "title": {
        "en": "Runs To",
        "pt": "Corre para",
        "es": "Corre Hacia",
        "it": "Scorre Verso",
        "de": "Verläuft zu",
        "fr": "Se Dirige Vers"
      },
      "description": {
        "en": "The vasculature the lymphatic structure runs, or efferents, to.",
        "pt": "A vasculatura para a qual a estrutura linfática corre, ou eferentes.",
        "es": "La vasculatura a la que se dirige la estructura linfática o eferentes.",
        "it": "La vascolarizzazione verso cui corre la struttura linfatica, o efferenze.",
        "de": "Die Vaskulatur, zu der die lymphatische Struktur bzw. die Efferenzen verlaufen.",
        "fr": "La vascularisation vers laquelle la structure lymphatique se dirige, ou efférents."
      },
      "pointer": {
        "target_entity": "Vessel"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_VEIN_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Vein",
  "title": {
    "en": "Vein",
    "pt": "Veia",
    "es": "Vena",
    "it": "Vena",
    "de": "Vene",
    "fr": "Veine"
  },
  "description": {
    "pt": "Vaso sanguíneo que conduz o sangue de volta ao coração."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Vessel",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "drainsTo": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "drainsTo",
      "title": {
        "en": "Drains To",
        "pt": "Drena para",
        "es": "Drena Hacia",
        "it": "Drena Verso",
        "de": "Leitet ab nach",
        "fr": "Draine Vers"
      },
      "description": {
        "en": "The vasculature that the vein drains into.",
        "pt": "A vasculatura para a qual a veia drena.",
        "es": "La vasculatura a la que drena la vena.",
        "it": "La vascolarizzazione in cui la vena drena.",
        "de": "Die Vaskulatur, in die die Vene entwässert.",
        "fr": "La vascularisation dans laquelle la veine se draine."
      },
      "pointer": {
        "target_entity": "Vessel"
      }
    },
    "regionDrained": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "regionDrained",
      "title": {
        "en": "Region Drained",
        "pt": "Região Drenada",
        "es": "Región Drenada",
        "it": "Regione Drenata",
        "de": "Entwässerte Region",
        "fr": "Région Drainée"
      },
      "description": {
        "en": "The anatomical or organ system drained by this vessel; generally refers to a specific part of an organ.",
        "pt": "O sistema anatômico ou de órgãos drenado por este vaso; geralmente se refere a uma parte específica de um órgão.",
        "es": "El sistema anatómico u orgánico drenado por este vaso; generalmente se refiere a una parte específica de un órgano.",
        "it": "Il sistema anatomico o d'organo drenato da questo vaso; generalmente si riferisce a una parte specifica di un organo.",
        "de": "Das anatomische oder Organsystem, das von diesem Gefäß entwässert wird; bezieht sich im Allgemeinen auf einen bestimmten Teil eines Organs.",
        "fr": "La région anatomique ou le système d'organes drainé par ce vaisseau ; se réfère généralement à une partie spécifique d'un organe."
      },
      "pointer": {
        "target_entity": [
          "AnatomicalSystem",
          "AnatomicalStructure"
        ]
      }
    },
    "tributary": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "tributary",
      "title": {
        "en": "Tributary",
        "pt": "Tributário",
        "es": "Tributario",
        "it": "Affluente",
        "de": "Zufluss",
        "fr": "Affluent"
      },
      "description": {
        "en": "The anatomical or organ system that the vein flows into; a larger structure that the vein connects to.",
        "pt": "O sistema anatômico ou de órgãos para o qual a veia flui; uma estrutura maior à qual a veia se conecta.",
        "es": "El sistema anatómico u orgánico al que fluye la vena; una estructura más grande a la que se conecta la vena.",
        "it": "Il sistema anatomico o d'organo in cui la vena confluisce; una struttura più grande a cui la vena si collega.",
        "de": "Das anatomische oder Organsystem, in das die Vene mündet; eine größere Struktur, an die die Vene angeschlossen ist.",
        "fr": "La structure anatomique ou le système d'organes dans lequel la veine débouche ; une structure plus grande à laquelle la veine est connectée."
      },
      "pointer": {
        "target_entity": "AnatomicalStructure"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_ANATOMICAL_SYSTEM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "AnatomicalSystem",
  "title": {
    "en": "Anatomical System",
    "pt": "Sistema Anatômico",
    "es": "Sistema Anatómico",
    "it": "Sistema Anatomico",
    "de": "Anatomisches System",
    "fr": "Système Anatomique"
  },
  "description": {
    "pt": "Conjunto de estruturas anatómicas que cooperam para desempenhar uma função fisiológica comum, como o sistema circulatório."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "associatedPathophysiology": {
      "attribute_kind": [
        "text"
      ],
      "name": "associatedPathophysiology",
      "title": {
        "en": "Associated Pathophysiology",
        "pt": "Fisiopatologia Associada",
        "es": "Fisiopatología Asociada",
        "it": "Fisiopatologia Associata",
        "de": "Assoziierte Pathophysiologie",
        "fr": "Physiopathologie Associée"
      },
      "description": {
        "en": "If applicable, a description of the pathophysiology associated with the anatomical system, including potential abnormal changes in the mechanical, physical, and biochemical functions of the system.",
        "pt": "Se aplicável, uma descrição da fisiopatologia associada ao sistema anatômico, incluindo possíveis alterações anormais nas funções mecânicas, físicas e bioquímicas do sistema.",
        "es": "Si corresponde, una descripción de la fisiopatología asociada con el sistema anatómico, incluyendo posibles cambios anormales en las funciones mecánicas, físicas y bioquímicas del sistema.",
        "it": "Se applicabile, una descrizione della fisiopatologia associata al sistema anatomico, incluse possibili alterazioni anomale delle funzioni meccaniche, fisiche e biochimiche del sistema.",
        "de": "Gegebenenfalls eine Beschreibung der Pathophysiologie des anatomischen Systems, einschließlich möglicher abnormaler Veränderungen der mechanischen, physikalischen und biochemischen Funktionen des Systems.",
        "fr": "Le cas échéant, une description de la physiopathologie associée au système anatomique, y compris les changements anormaux potentiels dans les fonctions mécaniques, physiques et biochimiques du système."
      }
    },
    "comprisedOf": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "comprisedOf",
      "title": {
        "en": "Comprised Of",
        "pt": "Composto por",
        "es": "Compuesto Por",
        "it": "Composto Da",
        "de": "Besteht aus",
        "fr": "Composé De"
      },
      "description": {
        "en": "Specifying something physically contained by something else. Typically used here for the underlying anatomical structures, such as organs, that comprise the anatomical system.",
        "pt": "Especificando algo fisicamente contido por outra coisa. Tipicamente usado aqui para as estruturas anatômicas subjacentes, como órgãos, que compõem o sistema anatômico.",
        "es": "Especificando algo físicamente contenido por otra cosa. Típicamente utilizado aquí para las estructuras anatómicas subyacentes, como los órganos, que componen el sistema anatómico.",
        "it": "Specificando qualcosa fisicamente contenuto da qualcos'altro. Tipicamente usato qui per le strutture anatomiche sottostanti, come gli organi, che compongono il sistema anatomico.",
        "de": "Gibt etwas an, das physisch von etwas anderem enthalten ist. Dies wird hier typischerweise für die zugrunde liegenden anatomischen Strukturen wie Organe verwendet, die das anatomische System bilden.",
        "fr": "Spécifiant quelque chose physiquement contenu par autre chose. Généralement utilisé ici pour les structures anatomiques sous-jacentes, telles que les organes, qui composent le système anatomique."
      },
      "pointer": {
        "target_entity": [
          "AnatomicalStructure",
          "AnatomicalSystem"
        ]
      }
    },
    "relatedCondition": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "relatedCondition",
      "title": {
        "en": "Related Condition",
        "pt": "Condição Relacionada",
        "es": "Condición Relacionada",
        "it": "Condizione Correlata",
        "de": "Verwandte Erkrankung",
        "fr": "Condition Associée"
      },
      "description": {
        "en": "A medical condition associated with this anatomy.",
        "pt": "Uma condição médica associada a esta anatomia.",
        "es": "Una condición médica asociada con esta anatomía.",
        "it": "Una condizione medica associata a questa anatomia.",
        "de": "Eine medizinische Erkrankung, die mit dieser Anatomie zusammenhängt.",
        "fr": "Une condition médicale associée à cette anatomie."
      },
      "pointer": {
        "target_entity": "MedicalCondition"
      }
    },
    "relatedStructure": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "relatedStructure",
      "title": {
        "en": "Related Structure",
        "pt": "Estrutura Relacionada",
        "es": "Estructura Relacionada",
        "it": "Struttura Correlata",
        "de": "Verwandte Struktur",
        "fr": "Structure Connexe"
      },
      "description": {
        "en": "Related anatomical structure(s) that are not part of the system but relate or connect to it, such as vascular bundles associated with an organ system.",
        "pt": "Estruturas anatômicas relacionadas que não fazem parte do sistema, mas se relacionam ou se conectam a ele, como feixes vasculares associados a um sistema de órgãos.",
        "es": "Estructuras anatómicas relacionadas que no forman parte del sistema pero se relacionan o conectan con él, como los haces vasculares asociados a un sistema orgánico.",
        "it": "Strutture anatomiche correlate che non fanno parte del sistema ma si relazionano o si connettono ad esso, come i fasci vascolari associati a un sistema d'organo.",
        "de": "Verwandte anatomische Strukturen, die nicht Teil des Systems sind, aber mit ihm in Beziehung stehen oder verbunden sind, wie z. B. vaskuläre Bündel, die mit einem Organsystem assoziiert sind.",
        "fr": "Structures anatomiques associées qui ne font pas partie du système mais y sont liées ou connectées, telles que les faisceaux vasculaires associés à un système d'organes."
      },
      "pointer": {
        "target_entity": "AnatomicalStructure"
      }
    },
    "relatedTherapy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "relatedTherapy",
      "title": {
        "en": "Related Therapy",
        "pt": "Terapia Relacionada",
        "es": "Terapia Relacionada",
        "it": "Terapia Correlata",
        "de": "Verwandte Therapie",
        "fr": "Thérapie Associée"
      },
      "description": {
        "en": "A medical therapy related to this anatomy.",
        "pt": "Uma terapia médica relacionada a esta anatomia.",
        "es": "Una terapia médica relacionada con esta anatomía.",
        "it": "Una terapia medica correlata a questa anatomia.",
        "de": "Eine medizinische Therapie, die mit dieser Anatomie zusammenhängt.",
        "fr": "Une thérapie médicale liée à cette anatomie."
      },
      "pointer": {
        "target_entity": "MedicalTherapy"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DRUG_CLASS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DrugClass",
  "title": {
    "en": "Drug Class",
    "pt": "Classe de Medicamento",
    "es": "Clase de Medicamentos",
    "it": "Classe di Farmaci",
    "de": "Arzneimittelklasse",
    "fr": "Classe de Médicaments"
  },
  "description": {
    "pt": "Classe ou grupo de medicamentos com mecanismo de ação, estrutura química ou utilização terapêutica semelhantes."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "drug": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "drug",
      "title": {
        "en": "Drug",
        "pt": "Medicamento",
        "es": "Medicamento",
        "it": "Farmaco",
        "de": "Medikament",
        "fr": "Médicament"
      },
      "description": {
        "en": "Specifying a drug or medicine used in a medication procedure.",
        "pt": "Especifica um medicamento ou remédio usado num procedimento de medicação.",
        "es": "Especifica un medicamento o medicina utilizada en un procedimiento de medicación.",
        "it": "Specifica un farmaco o una medicina utilizzata in una procedura di medicazione.",
        "de": "Gibt ein Medikament oder eine Arznei an, das in einem Medikationsverfahren verwendet wird.",
        "fr": "Spécifie un médicament ou une substance utilisée dans une procédure de médication."
      },
      "pointer": {
        "target_entity": "Drug"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DRUG_COST_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DrugCost",
  "title": {
    "en": "Drug Cost",
    "pt": "Custo de Medicamento",
    "es": "Costo de Medicamentos",
    "it": "Costo del Farmaco",
    "de": "Arzneimittelkosten",
    "fr": "Coût du Médicament"
  },
  "description": {
    "pt": "Informação sobre o custo ou preço de referência de um medicamento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "costCurrency": {
      "attribute_kind": [
        "text"
      ],
      "name": "costCurrency",
      "title": {
        "en": "Cost Currency",
        "pt": "Moeda do Custo",
        "es": "Moneda del Costo",
        "it": "Valuta del Costo",
        "de": "Kostenwährung",
        "fr": "Devise de Coût"
      },
      "description": {
        "en": "The currency (in 3-letter) of the drug cost. See: http://en.wikipedia.org/wiki/ISO_4217.",
        "pt": "A moeda (em 3 letras) do custo do medicamento. Consulte: http://en.wikipedia.org/wiki/ISO_4217.",
        "es": "La moneda (en 3 letras) del costo del medicamento. Ver: http://es.wikipedia.org/wiki/ISO_4217.",
        "it": "La valuta (in 3 lettere) del costo del farmaco. Vedere: http://it.wikipedia.org/wiki/ISO_4217.",
        "de": "Die Währung (in 3 Buchstaben) der Arzneimittelkosten. Siehe: http://de.wikipedia.org/wiki/ISO_4217.",
        "fr": "La devise (en 3 lettres) du coût du médicament. Voir : http://fr.wikipedia.org/wiki/ISO_4217."
      }
    },
    "costOrigin": {
      "attribute_kind": [
        "text"
      ],
      "name": "costOrigin",
      "title": {
        "en": "Cost Origin",
        "pt": "Origem do Custo",
        "es": "Origen del Costo",
        "it": "Origine del Costo",
        "de": "Kostenursprung",
        "fr": "Origine du Coût"
      },
      "description": {
        "en": "Additional details to capture the origin of the cost data. For example, 'Medicare Part B'.",
        "pt": "Detalhes adicionais para capturar a origem dos dados de custo. Por exemplo, 'Medicare Parte B'.",
        "es": "Detalles adicionales para capturar el origen de los datos de costos. Por ejemplo, 'Medicare Parte B'.",
        "it": "Dettagli aggiuntivi per catturare l'origine dei dati di costo. Ad esempio, 'Medicare Parte B'.",
        "de": "Zusätzliche Details zur Erfassung des Ursprungs der Kostendaten. Zum Beispiel 'Medicare Part B'.",
        "fr": "Détails supplémentaires pour capturer l'origine des données de coût. Par exemple, 'Medicare Partie B'."
      }
    },
    "drugUnit": {
      "attribute_kind": [
        "text"
      ],
      "name": "drugUnit",
      "title": {
        "en": "Drug Unit",
        "pt": "Unidade de Medicamento",
        "es": "Unidad de Medicamento",
        "it": "Unità di Farmaco",
        "de": "Medikamenteneinheit",
        "fr": "Unité de Médicament"
      },
      "description": {
        "en": "The unit in which the drug is measured, e.g. '5 mg tablet'.",
        "pt": "A unidade em que o medicamento é medido, por exemplo, 'comprimido de 5 mg'.",
        "es": "La unidad en la que se mide el medicamento, por ejemplo, 'tableta de 5 mg'.",
        "it": "L'unità in cui viene misurato il farmaco, ad esempio 'compressa da 5 mg'.",
        "de": "Die Einheit, in der das Medikament gemessen wird, z.B. '5 mg Tablette'.",
        "fr": "L'unité dans laquelle le médicament est mesuré, par exemple 'comprimé de 5 mg'."
      }
    },
    "applicableLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "applicableLocation",
      "title": {
        "en": "Applicable Location",
        "pt": "Localização Aplicável",
        "es": "Ubicación Aplicable",
        "it": "Posizione Applicabile",
        "de": "Anwendbarer Standort",
        "fr": "Emplacement Applicable"
      },
      "description": {
        "en": "The location in which the status applies.",
        "pt": "A localização na qual o status se aplica.",
        "es": "La ubicación en la que se aplica el estado.",
        "it": "La posizione in cui si applica lo stato.",
        "de": "Der Ort, an dem der Status gilt.",
        "fr": "L'emplacement où le statut s'applique."
      },
      "pointer": {
        "target_entity": "AdministrativeArea"
      }
    },
    "costCategory": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "costCategory",
      "title": {
        "en": "Cost Category",
        "pt": "Categoria de Custo",
        "es": "Categoría de Costo",
        "it": "Categoria di Costo",
        "de": "Kostenkategorie",
        "fr": "Catégorie de Coût"
      },
      "description": {
        "en": "The category of cost, such as wholesale, retail, reimbursement cap, etc.",
        "pt": "A categoria de custo, como atacado, varejo, limite de reembolso, etc.",
        "es": "La categoría de costo, como mayorista, minorista, límite de reembolso, etc.",
        "it": "La categoria di costo, come all'ingrosso, al dettaglio, limite di rimborso, ecc.",
        "de": "Die Kostenkategorie, z. B. Großhandel, Einzelhandel, Erstattungsobergrenze usw.",
        "fr": "La catégorie de coût, telle que le prix de gros, de détail, le plafond de remboursement, etc."
      },
      "pointer": {
        "target_entity": "DrugCostCategory"
      }
    },
    "costPerUnit": {
      "attribute_kind": [
        "text",
        "pointer",
        "number"
      ],
      "name": "costPerUnit",
      "title": {
        "en": "Cost Per Unit",
        "pt": "Custo por Unidade",
        "es": "Costo por Unidad",
        "it": "Costo per Unità",
        "de": "Kosten pro Einheit",
        "fr": "Coût par Unité"
      },
      "description": {
        "en": "The cost per unit of the drug.",
        "pt": "O custo por unidade do medicamento.",
        "es": "El costo por unidad del medicamento.",
        "it": "Il costo per unità del farmaco.",
        "de": "Die Kosten pro Einheit des Medikaments.",
        "fr": "Le coût par unité du médicament."
      },
      "pointer": {
        "target_entity": "QualitativeValue"
      },
      "value_suffix": "{{currency}}"
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_LIFESTYLE_MODIFICATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "LifestyleModification",
  "title": {
    "en": "Lifestyle Modification",
    "pt": "Modificação do Estilo de Vida",
    "es": "Modificación del Estilo de Vida",
    "it": "Modifica dello Stile di Vita",
    "de": "Lebensstiländerung",
    "fr": "Modification du Mode de Vie"
  },
  "description": {
    "pt": "Alteração de hábitos diários, como alimentação ou exercício, recomendada para prevenir ou tratar condições de saúde."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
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
            "counterpart_entity": "Diet",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PhysicalActivity",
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

export const SCHEMA_PHYSICAL_ACTIVITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PhysicalActivity",
  "title": {
    "en": "Physical Activity",
    "pt": "Atividade Física",
    "es": "Actividad Física",
    "it": "Attività Fisica",
    "de": "Körperliche Aktivität",
    "fr": "Activité Physique"
  },
  "description": {
    "pt": "Qualquer atividade corporal que envolva movimento e gasto energético benéfico para a saúde."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "LifestyleModification",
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
            "counterpart_entity": "ExercisePlan",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "category": {
      "attribute_kind": [
        "text",
        "pointer",
        "url"
      ],
      "name": "category",
      "title": {
        "en": "Category",
        "pt": "Categoria",
        "es": "Categoría",
        "it": "Categoria",
        "de": "Kategorie",
        "fr": "Catégorie"
      },
      "description": {
        "en": "A category for the item. Greater signs or slashes can be used to informally indicate a category hierarchy.",
        "pt": "Uma categoria para o item. Sinais de maior ou barras podem ser usados para indicar informalmente uma hierarquia de categorias.",
        "es": "Una categoría para el artículo. Se pueden usar signos de mayor o barras para indicar informalmente una jerarquía de categorías.",
        "it": "Una categoria per l'articolo. I segni di maggiore o le barre possono essere usati per indicare informalmente una gerarchia di categorie.",
        "de": "Eine Kategorie für den Artikel. Größere Zeichen oder Schrägstriche können verwendet werden, um informell eine Kategoriehierarchie anzuzeigen.",
        "fr": "Une catégorie pour l'article. Des signes 'supérieur à' ou des barres obliques peuvent être utilisés pour indiquer informellement une hiérarchie de catégories."
      },
      "pointer": {
        "target_entity": [
          "PhysicalActivityCategory",
          "CategoryCode",
          "Thing"
        ]
      }
    },
    "epidemiology": {
      "attribute_kind": [
        "text"
      ],
      "name": "epidemiology",
      "title": {
        "en": "Epidemiology",
        "pt": "Epidemiologia",
        "es": "Epidemiología",
        "it": "Epidemiologia",
        "de": "Epidemiologie",
        "fr": "Épidémiologie"
      },
      "description": {
        "en": "The characteristics of associated patients, such as age, gender, race etc.",
        "pt": "As características dos pacientes associados, como idade, sexo, raça, etc.",
        "es": "Las características de los pacientes asociados, como edad, género, raza, etc.",
        "it": "Le caratteristiche dei pazienti associati, come età, sesso, razza, ecc.",
        "de": "Die Merkmale der assoziierten Patienten, wie Alter, Geschlecht, Rasse usw.",
        "fr": "Les caractéristiques des patients associés, telles que l'âge, le sexe, la race, etc."
      }
    },
    "pathophysiology": {
      "attribute_kind": [
        "text"
      ],
      "name": "pathophysiology",
      "title": {
        "en": "Pathophysiology",
        "pt": "Fisiopatologia",
        "es": "Fisiopatología",
        "it": "Fisiopatologia",
        "de": "Pathophysiologie",
        "fr": "Physiopathologie"
      },
      "description": {
        "en": "Changes in the normal mechanical, physical, and biochemical functions that are associated with this activity or condition.",
        "pt": "Alterações nas funções mecânicas, físicas e bioquímicas normais que estão associadas a esta atividade ou condição.",
        "es": "Cambios en las funciones mecánicas, físicas y bioquímicas normales que están asociados con esta actividad o condición.",
        "it": "Cambiamenti nelle normali funzioni meccaniche, fisiche e biochimiche che sono associati a questa attività o condizione.",
        "de": "Veränderungen in den normalen mechanischen, physikalischen und biochemischen Funktionen, die mit dieser Aktivität oder diesem Zustand verbunden sind.",
        "fr": "Changements dans les fonctions mécaniques, physiques et biochimiques normales qui sont associés à cette activité ou condition."
      }
    },
    "associatedAnatomy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "associatedAnatomy",
      "title": {
        "en": "Associated Anatomy",
        "pt": "Anatomia Associada",
        "es": "Anatomía Asociada",
        "it": "Anatomia Associata",
        "de": "Assoziierte Anatomie",
        "fr": "Anatomie Associée"
      },
      "description": {
        "en": "The anatomy of the underlying organ system or structures associated with this entity.",
        "pt": "A anatomia do sistema ou estruturas de órgãos subjacentes associados a esta entidade.",
        "es": "La anatomía del sistema u órganos subyacentes asociados con esta entidad.",
        "it": "L'anatomia del sistema o delle strutture organiche sottostanti associate a questa entità.",
        "de": "Die Anatomie des zugrunde liegenden Organsystems oder der Strukturen, die mit dieser Entität assoziiert sind.",
        "fr": "L'anatomie du système d'organes sous-jacent ou des structures associées à cette entité."
      },
      "pointer": {
        "target_entity": [
          "SuperficialAnatomy",
          "AnatomicalStructure",
          "AnatomicalSystem"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_CAUSE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalCause",
  "title": {
    "en": "Medical Cause",
    "pt": "Causa Médica",
    "es": "Causa Médica",
    "it": "Causa Medica",
    "de": "Medizinische Ursache",
    "fr": "Cause Médicale"
  },
  "description": {
    "pt": "Agente, fator ou mecanismo que provoca ou contribui para o desenvolvimento de uma condição médica."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "causeOf": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "causeOf",
      "title": {
        "en": "Cause Of",
        "pt": "Causador de",
        "es": "Causa De",
        "it": "Causa Di",
        "de": "Ursache Von",
        "fr": "Cause De"
      },
      "description": {
        "en": "The condition, complication, symptom, sign, etc. caused.",
        "pt": "A condição, complicação, sintoma, sinal, etc. causada.",
        "es": "La condición, complicación, síntoma, signo, etc. causada.",
        "it": "La condizione, complicazione, sintomo, segno, ecc. causata.",
        "de": "Die verursachte Bedingung, Komplikation, das Symptom, das Anzeichen usw.",
        "fr": "La condition, complication, symptôme, signe, etc. causé."
      },
      "pointer": {
        "target_entity": "MedicalEntity"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_CONDITION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalCondition",
  "title": {
    "en": "Medical Condition",
    "pt": "Condição Médica",
    "es": "Condición Médica",
    "it": "Condizione Medica",
    "de": "Medizinischer Zustand",
    "fr": "Condition Médicale"
  },
  "description": {
    "pt": "Qualquer doença, lesão, perturbação ou estado clínico que afete a saúde de um organismo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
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
            "counterpart_entity": "InfectiousDisease",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalSignOrSymptom",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "epidemiology": {
      "attribute_kind": [
        "text"
      ],
      "name": "epidemiology",
      "title": {
        "en": "Epidemiology",
        "pt": "Epidemiologia",
        "es": "Epidemiología",
        "it": "Epidemiologia",
        "de": "Epidemiologie",
        "fr": "Épidémiologie"
      },
      "description": {
        "en": "The characteristics of associated patients, such as age, gender, race etc.",
        "pt": "As características dos pacientes associados, como idade, sexo, raça, etc.",
        "es": "Las características de los pacientes asociados, como edad, género, raza, etc.",
        "it": "Le caratteristiche dei pazienti associati, come età, sesso, razza, ecc.",
        "de": "Die Merkmale der assoziierten Patienten, wie Alter, Geschlecht, Rasse usw.",
        "fr": "Les caractéristiques des patients associés, telles que l'âge, le sexe, la race, etc."
      }
    },
    "expectedPrognosis": {
      "attribute_kind": [
        "text"
      ],
      "name": "expectedPrognosis",
      "title": {
        "en": "Expected Prognosis",
        "pt": "Prognóstico Esperado",
        "es": "Pronóstico Esperado",
        "it": "Prognosi Attesa",
        "de": "Erwartete Prognose",
        "fr": "Pronostic Attendu"
      },
      "description": {
        "en": "The likely outcome in either the short term or long term of the medical condition.",
        "pt": "O resultado provável a curto ou longo prazo da condição médica.",
        "es": "El resultado probable a corto o largo plazo de la condición médica.",
        "it": "L'esito probabile a breve o lungo termine della condizione medica.",
        "de": "Das wahrscheinliche kurz- oder langfristige Ergebnis des medizinischen Zustands.",
        "fr": "Le résultat probable à court ou à long terme de la condition médicale."
      }
    },
    "naturalProgression": {
      "attribute_kind": [
        "text"
      ],
      "name": "naturalProgression",
      "title": {
        "en": "Natural Progression",
        "pt": "Progressão Natural",
        "es": "Progresión Natural",
        "it": "Progressione Naturale",
        "de": "Natürlicher Verlauf",
        "fr": "Progression Naturelle"
      },
      "description": {
        "en": "The expected progression of the condition if it is not treated and allowed to progress naturally.",
        "pt": "A progressão esperada da condição se ela não for tratada e tiver permissão para progredir naturalmente.",
        "es": "La progresión esperada de la condición si no se trata y se le permite progresar naturalmente.",
        "it": "La progressione attesa della condizione se non viene trattata e le viene permesso di progredire naturalmente.",
        "de": "Der erwartete Verlauf der Erkrankung, wenn sie unbehandelt bleibt und natürlich fortschreiten kann.",
        "fr": "La progression attendue de la condition si elle n'est pas traitée et qu'on la laisse évoluer naturellement."
      }
    },
    "pathophysiology": {
      "attribute_kind": [
        "text"
      ],
      "name": "pathophysiology",
      "title": {
        "en": "Pathophysiology",
        "pt": "Fisiopatologia",
        "es": "Fisiopatología",
        "it": "Fisiopatologia",
        "de": "Pathophysiologie",
        "fr": "Physiopathologie"
      },
      "description": {
        "en": "Changes in the normal mechanical, physical, and biochemical functions that are associated with this activity or condition.",
        "pt": "Alterações nas funções mecânicas, físicas e bioquímicas normais que estão associadas a esta atividade ou condição.",
        "es": "Cambios en las funciones mecánicas, físicas y bioquímicas normales que están asociados con esta actividad o condición.",
        "it": "Cambiamenti nelle normali funzioni meccaniche, fisiche e biochimiche che sono associati a questa attività o condizione.",
        "de": "Veränderungen in den normalen mechanischen, physikalischen und biochemischen Funktionen, die mit dieser Aktivität oder diesem Zustand verbunden sind.",
        "fr": "Changements dans les fonctions mécaniques, physiques et biochimiques normales qui sont associés à cette activité ou condition."
      }
    },
    "possibleComplication": {
      "attribute_kind": [
        "text"
      ],
      "name": "possibleComplication",
      "title": {
        "en": "Possible Complication",
        "pt": "Possível Complicação",
        "es": "Posible Complicación",
        "it": "Possibile Complicazione",
        "de": "Mögliche Komplikation",
        "fr": "Complication Possible"
      },
      "description": {
        "en": "A possible unexpected and unfavorable evolution of a medical condition. Complications may include worsening of the signs or symptoms of the disease, extension of the condition to other organ systems, etc.",
        "pt": "Uma possível evolução inesperada e desfavorável de uma condição médica. As complicações podem incluir o agravamento dos sinais ou sintomas da doença, a extensão da condição para outros sistemas de órgãos, etc.",
        "es": "Una posible evolución inesperada y desfavorable de una condición médica. Las complicaciones pueden incluir el empeoramiento de los signos o síntomas de la enfermedad, la extensión de la condición a otros sistemas de órganos, etc.",
        "it": "Una possibile evoluzione inaspettata e sfavorevole di una condizione medica. Le complicanze possono includere il peggioramento dei segni o sintomi della malattia, l'estensione della condizione ad altri sistemi di organi, ecc.",
        "de": "Eine mögliche unerwartete und ungünstige Entwicklung eines medizinischen Zustands. Komplikationen können die Verschlimmerung der Anzeichen oder Symptome der Krankheit, die Ausbreitung der Erkrankung auf andere Organsysteme usw. umfassen.",
        "fr": "Une évolution possible inattendue et défavorable d'une condition médicale. Les complications peuvent inclure l'aggravation des signes ou des symptômes de la maladie, l'extension de la condition à d'autres systèmes d'organes, etc."
      }
    },
    "cause": {
      "attribute_kind": [
        "association"
      ],
      "name": "cause",
      "title": {
        "en": "Cause",
        "pt": "Causa",
        "es": "Causa",
        "it": "Causa",
        "de": "Ursache",
        "fr": "Cause"
      },
      "description": {
        "en": "The cause of a medical condition.",
        "pt": "A causa de uma condição médica.",
        "es": "La causa de una condición médica.",
        "it": "La causa di una condizione medica.",
        "de": "Die Ursache einer medizinischen Erkrankung.",
        "fr": "La cause d'une condition médicale."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalCause",
            "counterpart_association_att": "causeOf"
          }
        ]
      }
    },
    "associatedAnatomy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "associatedAnatomy",
      "title": {
        "en": "Associated Anatomy",
        "pt": "Anatomia Associada",
        "es": "Anatomía Asociada",
        "it": "Anatomia Associata",
        "de": "Assoziierte Anatomie",
        "fr": "Anatomie Associée"
      },
      "description": {
        "en": "The anatomy of the underlying organ system or structures associated with this entity.",
        "pt": "A anatomia do sistema ou estruturas de órgãos subjacentes associados a esta entidade.",
        "es": "La anatomía del sistema u órganos subyacentes asociados con esta entidad.",
        "it": "L'anatomia del sistema o delle strutture organiche sottostanti associate a questa entità.",
        "de": "Die Anatomie des zugrunde liegenden Organsystems oder der Strukturen, die mit dieser Entität assoziiert sind.",
        "fr": "L'anatomie du système d'organes sous-jacent ou des structures associées à cette entité."
      },
      "pointer": {
        "target_entity": [
          "SuperficialAnatomy",
          "AnatomicalStructure",
          "AnatomicalSystem"
        ]
      }
    },
    "differentialDiagnosis": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "differentialDiagnosis",
      "title": {
        "en": "Differential Diagnosis",
        "pt": "Diagnóstico Diferencial",
        "es": "Diagnóstico Diferencial",
        "it": "Diagnosi Differenziale",
        "de": "Differentialdiagnose",
        "fr": "Diagnostic Différentiel"
      },
      "description": {
        "en": "One of a set of differential diagnoses for the condition. Specifically, a closely-related or competing diagnosis typically considered later in the cognitive process whereby this medical condition is distinguished from others most likely responsible for a similar collection of signs and symptoms to reach the most parsimonious diagnosis or diagnoses in a patient.",
        "pt": "Um dos conjuntos de diagnósticos diferenciais para a condição. Especificamente, um diagnóstico intimamente relacionado ou concorrente tipicamente considerado mais tarde no processo cognitivo onde esta condição médica é distinguida de outras mais prováveis de serem responsáveis por uma coleção semelhante de sinais e sintomas para alcançar o diagnóstico ou diagnósticos mais parcimoniosos em um paciente.",
        "es": "Uno de un conjunto de diagnósticos diferenciales para la afección. Específicamente, un diagnóstico estrechamente relacionado o competitivo que se considera típicamente más tarde en el proceso cognitivo mediante el cual esta condición médica se distingue de otras más probablemente responsables de una colección similar de signos y síntomas para llegar al diagnóstico o diagnósticos más parsimoniosos en un paciente.",
        "it": "Uno di un insieme di diagnosi differenziali per la condizione. Nello specifico, una diagnosi strettamente correlata o concorrente tipicamente considerata più tardi nel processo cognitivo in cui questa condizione medica si distingue da altre più probabilmente responsabili di una simile raccolta di segni e sintomi per raggiungere la diagnosi o le diagnosi più parsimoniose in un paziente.",
        "de": "Eine von mehreren Differentialdiagnosen für die Erkrankung. Insbesondere eine eng verwandte oder konkurrierende Diagnose, die typischerweise später im kognitiven Prozess berücksichtigt wird, bei dem diese Erkrankung von anderen unterschieden wird, die am wahrscheinlichsten für eine ähnliche Ansammlung von Anzeichen und Symptomen verantwortlich sind, um die sparsamste Diagnose oder Diagnosen bei einem Patienten zu erreichen.",
        "fr": "L'un d'un ensemble de diagnostics différentiels pour la condition. Spécifiquement, un diagnostic étroitement lié ou concurrentiel généralement considéré plus tard dans le processus cognitif par lequel cette condition médicale est distinguée des autres plus susceptibles d'être responsables d'une collection similaire de signes et de symptômes pour atteindre le diagnostic ou les diagnostics les plus parcimonieux chez un patient."
      },
      "pointer": {
        "target_entity": "DDxElement"
      }
    },
    "drug": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "drug",
      "title": {
        "en": "Drug",
        "pt": "Medicamento",
        "es": "Medicamento",
        "it": "Farmaco",
        "de": "Medikament",
        "fr": "Médicament"
      },
      "description": {
        "en": "Specifying a drug or medicine used in a medication procedure.",
        "pt": "Especifica um medicamento ou remédio usado num procedimento de medicação.",
        "es": "Especifica un medicamento o medicina utilizada en un procedimiento de medicación.",
        "it": "Specifica un farmaco o una medicina utilizzata in una procedura di medicazione.",
        "de": "Gibt ein Medikament oder eine Arznei an, das in einem Medikationsverfahren verwendet wird.",
        "fr": "Spécifie un médicament ou une substance utilisée dans une procédure de médication."
      },
      "pointer": {
        "target_entity": "Drug"
      }
    },
    "possibleTreatment": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "possibleTreatment",
      "title": {
        "en": "Possible Treatment",
        "pt": "Tratamento Possível",
        "es": "Tratamiento Posible",
        "it": "Trattamento Possibile",
        "de": "Mögliche Behandlung",
        "fr": "Traitement Possible"
      },
      "description": {
        "en": "A possible treatment to address this condition, sign or symptom.",
        "pt": "Um possível tratamento para abordar esta condição, sinal ou sintoma.",
        "es": "Un posible tratamiento para abordar esta condición, signo o síntoma.",
        "it": "Un possibile trattamento per affrontare questa condizione, segno o sintomo.",
        "de": "Eine mögliche Behandlung, um diesen Zustand, dieses Anzeichen oder Symptom zu beheben.",
        "fr": "Un traitement possible pour traiter cette condition, signe ou symptôme."
      },
      "pointer": {
        "target_entity": [
          "Drug",
          "DrugClass",
          "MedicalTherapy",
          "LifestyleModification"
        ]
      }
    },
    "primaryPrevention": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "primaryPrevention",
      "title": {
        "en": "Primary Prevention",
        "pt": "Prevenção Primária",
        "es": "Prevención Primaria",
        "it": "Prevenzione Primaria",
        "de": "Primärprävention",
        "fr": "Prévention Primaire"
      },
      "description": {
        "en": "A preventative therapy used to prevent an initial occurrence of the medical condition, such as vaccination.",
        "pt": "Uma terapia preventiva usada para evitar a ocorrência inicial da condição médica, como a vacinação.",
        "es": "Una terapia preventiva utilizada para prevenir una ocurrencia inicial de la condición médica, como la vacunación.",
        "it": "Una terapia preventiva utilizzata per prevenire un'occorrenza iniziale della condizione medica, come la vaccinazione.",
        "de": "Eine präventive Therapie, die verwendet wird, um ein erstes Auftreten der Erkrankung zu verhindern, z. B. durch Impfung.",
        "fr": "Une thérapie préventive utilisée pour prévenir une apparition initiale de la condition médicale, telle que la vaccination."
      },
      "pointer": {
        "target_entity": "MedicalTherapy"
      }
    },
    "riskFactor": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "riskFactor",
      "title": {
        "en": "Risk Factor",
        "pt": "Fator de Risco",
        "es": "Factor de Riesgo",
        "it": "Fattore di Rischio",
        "de": "Risikofaktor",
        "fr": "Facteur de Risque"
      },
      "description": {
        "en": "A modifiable or non-modifiable factor that increases the risk of a patient contracting this condition, e.g. age, coexisting condition.",
        "pt": "Um fator modificável ou não modificável que aumenta o risco de um paciente contrair esta condição, por exemplo, idade, condição coexistente.",
        "es": "Un factor modificable o no modificable que aumenta el riesgo de que un paciente contraiga esta condición, por ejemplo, edad, condición coexistente.",
        "it": "Un fattore modificabile o non modificabile che aumenta il rischio di un paziente di contrarre questa condizione, ad esempio età, condizione coesistente.",
        "de": "Ein modifizierbarer oder nicht-modifizierbarer Faktor, der das Risiko eines Patienten erhöht, diese Erkrankung zu bekommen, z.B. Alter, Vorerkrankung.",
        "fr": "Un facteur modifiable ou non modifiable qui augmente le risque qu'un patient contracte cette condition, par exemple l'âge, une condition coexistante."
      },
      "pointer": {
        "target_entity": "MedicalRiskFactor"
      }
    },
    "secondaryPrevention": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "secondaryPrevention",
      "title": {
        "en": "Secondary Prevention",
        "pt": "Prevenção Secundária",
        "es": "Prevención Secundaria",
        "it": "Prevenzione Secondaria",
        "de": "Sekundärprävention",
        "fr": "Prévention Secondaire"
      },
      "description": {
        "en": "A preventative therapy used to prevent reoccurrence of the medical condition after an initial episode of the condition.",
        "pt": "Uma terapia preventiva usada para evitar a recorrência da condição médica após um episódio inicial da condição.",
        "es": "Una terapia preventiva utilizada para prevenir la recurrencia de la condición médica después de un episodio inicial de la condición.",
        "it": "Una terapia preventiva utilizzata per prevenire la ricomparsa della condizione medica dopo un episodio iniziale della condizione.",
        "de": "Eine präventive Therapie, die verwendet wird, um das Wiederauftreten der Erkrankung nach einem ersten Auftreten der Erkrankung zu verhindern.",
        "fr": "Une thérapie préventive utilisée pour prévenir la récidive de l'état médical après un épisode initial de l'état."
      },
      "pointer": {
        "target_entity": [
          "Drug",
          "DrugClass",
          "MedicalTherapy",
          "LifestyleModification"
        ]
      }
    },
    "signOrSymptom": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "signOrSymptom",
      "title": {
        "en": "Sign Or Symptom",
        "pt": "Sinal ou Sintoma",
        "es": "Signo O Síntoma",
        "it": "Segno O Sintomo",
        "de": "Anzeichen Oder Symptom",
        "fr": "Signe Ou Symptôme"
      },
      "description": {
        "en": "A sign or symptom of this condition. Signs are objective or physically observable manifestations of the medical condition while symptoms are the subjective experience of the medical condition.",
        "pt": "Um sinal ou sintoma desta condição. Sinais são manifestações objetivas ou fisicamente observáveis da condição médica, enquanto sintomas são a experiência subjetiva da condição médica.",
        "es": "Un signo o síntoma de esta condición. Los signos son manifestaciones objetivas o físicamente observables de la condición médica, mientras que los síntomas son la experiencia subjetiva de la condición médica.",
        "it": "Un segno o sintomo di questa condizione. I segni sono manifestazioni oggettive o fisicamente osservabili della condizione medica, mentre i sintomi sono l'esperienza soggettiva della condizione medica.",
        "de": "Ein Anzeichen oder Symptom dieser Erkrankung. Anzeichen sind objektive oder physikalisch beobachtbare Manifestationen des medizinischen Zustands, während Symptome die subjektive Erfahrung des medizinischen Zustands sind.",
        "fr": "Un signe ou un symptôme de cette condition. Les signes sont des manifestations objectives ou physiquement observables de la condition médicale, tandis que les symptômes sont l'expérience subjective de la condition médicale."
      },
      "pointer": {
        "target_entity": "MedicalSignOrSymptom"
      }
    },
    "stage": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "stage",
      "title": {
        "en": "Stage",
        "pt": "Estágio",
        "es": "Etapa",
        "it": "Fase",
        "de": "Stadium",
        "fr": "Stade"
      },
      "description": {
        "en": "The stage of the condition, if applicable.",
        "pt": "O estágio da condição, se aplicável.",
        "es": "La etapa de la condición, si corresponde.",
        "it": "La fase della condizione, se applicabile.",
        "de": "Das Stadium der Erkrankung, falls zutreffend.",
        "fr": "Le stade de la condition, le cas échéant."
      },
      "pointer": {
        "target_entity": "MedicalConditionStage"
      }
    },
    "status": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "status",
      "title": {
        "en": "Status",
        "pt": "Status",
        "es": "Estado",
        "it": "Stato",
        "de": "Status",
        "fr": "Statut"
      },
      "description": {
        "en": "The status of the study (enumerated).",
        "pt": "O status do estudo (enumerado).",
        "es": "El estado del estudio (enumerado).",
        "it": "Lo stato dello studio (enumerato).",
        "de": "Der Status der Studie (aufgezählt).",
        "fr": "Le statut de l'étude (énuméré)."
      },
      "pointer": {
        "target_entity": [
          "EventStatusType",
          "MedicalStudyStatus"
        ]
      }
    },
    "typicalTest": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "typicalTest",
      "title": {
        "en": "Typical Test",
        "pt": "Teste Típico",
        "es": "Prueba Típica",
        "it": "Test Tipico",
        "de": "Typischer Test",
        "fr": "Test Typique"
      },
      "description": {
        "en": "A medical test typically performed given this condition.",
        "pt": "Um exame médico tipicamente realizado dada esta condição.",
        "es": "Una prueba médica típicamente realizada dada esta condición.",
        "it": "Un test medico tipicamente eseguito data questa condizione.",
        "de": "Ein medizinischer Test, der typischerweise bei dieser Erkrankung durchgeführt wird.",
        "fr": "Un test médical typiquement effectué compte tenu de cette condition."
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

export const SCHEMA_INFECTIOUS_DISEASE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "InfectiousDisease",
  "title": {
    "en": "Infectious Disease",
    "pt": "Doença Infecciosa",
    "es": "Enfermedad Infecciosa",
    "it": "Malattia Infettiva",
    "de": "Infektionskrankheit",
    "fr": "Maladie Infectieuse"
  },
  "description": {
    "pt": "Doença causada por agentes infecciosos como bactérias, vírus, fungos ou parasitas."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalCondition",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "infectiousAgent": {
      "attribute_kind": [
        "text"
      ],
      "name": "infectiousAgent",
      "title": {
        "en": "Infectious Agent",
        "pt": "Agente Infeccioso",
        "es": "Agente Infeccioso",
        "it": "Agente Infettivo",
        "de": "Infektionserreger",
        "fr": "Agent Infectieux"
      },
      "description": {
        "en": "The actual infectious agent, such as a specific bacterium.",
        "pt": "O agente infeccioso real, como uma bactéria específica.",
        "es": "El agente infeccioso real, como una bacteria específica.",
        "it": "L'agente infettivo reale, come un batterio specifico.",
        "de": "Der eigentliche Infektionserreger, z. B. ein bestimmtes Bakterium.",
        "fr": "L'agent infectieux réel, tel qu'une bactérie spécifique."
      }
    },
    "transmissionMethod": {
      "attribute_kind": [
        "text"
      ],
      "name": "transmissionMethod",
      "title": {
        "en": "Transmission Method",
        "pt": "Método de Transmissão",
        "es": "Método de Transmisión",
        "it": "Metodo di Trasmissione",
        "de": "Übertragungsmethode",
        "fr": "Méthode de Transmission"
      },
      "description": {
        "en": "How the disease spreads, either as a route or vector, for example 'direct contact', 'Aedes aegypti', etc.",
        "pt": "Como a doença se espalha, seja como uma rota ou vetor, por exemplo 'contato direto', 'Aedes aegypti', etc.",
        "es": "Cómo se propaga la enfermedad, ya sea como ruta o vector, por ejemplo, 'contacto directo', 'Aedes aegypti', etc.",
        "it": "Come si diffonde la malattia, sia come via che come vettore, ad esempio 'contatto diretto', 'Aedes aegypti', ecc.",
        "de": "Wie sich die Krankheit ausbreitet, entweder als Weg oder Vektor, z. B. 'direkter Kontakt', 'Aedes aegypti' usw.",
        "fr": "Comment la maladie se propage, soit comme voie ou vecteur, par exemple 'contact direct', 'Aedes aegypti', etc."
      }
    },
    "infectiousAgentClass": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "infectiousAgentClass",
      "title": {
        "en": "Infectious Agent Class",
        "pt": "Classe de Agente Infeccioso",
        "es": "Clase de Agente Infeccioso",
        "it": "Classe di Agente Infettivo",
        "de": "Klasse des Infektionserregers",
        "fr": "Classe d'Agent Infectieux"
      },
      "description": {
        "en": "The class of infectious agent (bacteria, prion, etc.) that causes the disease.",
        "pt": "A classe do agente infeccioso (bactéria, príon, etc.) que causa a doença.",
        "es": "La clase de agente infeccioso (bacterias, priones, etc.) que causa la enfermedad.",
        "it": "La classe dell'agente infettivo (batteri, prioni, ecc.) che causa la malattia.",
        "de": "Die Klasse des Infektionserregers (Bakterien, Prionen usw.), der die Krankheit verursacht.",
        "fr": "La classe de l'agent infectieux (bactéries, prion, etc.) qui cause la maladie."
      },
      "pointer": {
        "target_entity": "InfectiousAgentClass"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_SIGN_OR_SYMPTOM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalSignOrSymptom",
  "title": {
    "en": "Medical Sign Or Symptom",
    "pt": "Sinal ou Sintoma Médico",
    "es": "Signo o Síntoma Médico",
    "it": "Segno o Sintomo Medico",
    "de": "Medizinisches Anzeichen oder Symptom",
    "fr": "Signe ou Symptôme Médical"
  },
  "description": {
    "pt": "Qualquer sinal clínico objetivo ou sintoma subjetivo associado a uma condição médica."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalCondition",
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
            "counterpart_entity": "MedicalSign",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalSymptom",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "possibleTreatment": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "possibleTreatment",
      "title": {
        "en": "Possible Treatment",
        "pt": "Tratamento Possível",
        "es": "Tratamiento Posible",
        "it": "Trattamento Possibile",
        "de": "Mögliche Behandlung",
        "fr": "Traitement Possible"
      },
      "description": {
        "en": "A possible treatment to address this condition, sign or symptom.",
        "pt": "Um possível tratamento para abordar esta condição, sinal ou sintoma.",
        "es": "Un posible tratamiento para abordar esta condición, signo o síntoma.",
        "it": "Un possibile trattamento per affrontare questa condizione, segno o sintomo.",
        "de": "Eine mögliche Behandlung, um diesen Zustand, dieses Anzeichen oder Symptom zu beheben.",
        "fr": "Un traitement possible pour traiter cette condition, signe ou symptôme."
      },
      "pointer": {
        "target_entity": [
          "Drug",
          "DrugClass",
          "MedicalTherapy",
          "LifestyleModification"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_SIGN_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalSign",
  "title": {
    "en": "Medical Sign",
    "pt": "Sinal Médico",
    "es": "Signo Médico",
    "it": "Segno Medico",
    "de": "Medizinisches Zeichen",
    "fr": "Signe Médical"
  },
  "description": {
    "pt": "Manifestação objetiva de uma doença observada ou medida por um profissional de saúde."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalSignOrSymptom",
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
            "counterpart_entity": "VitalSign",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "identifyingExam": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "identifyingExam",
      "title": {
        "en": "Identifying Exam",
        "pt": "Exame de Identificação",
        "es": "Examen de Identificación",
        "it": "Esame Identificativo",
        "de": "Identifizierungsuntersuchung",
        "fr": "Examen d'Identification"
      },
      "description": {
        "en": "A physical examination that can identify this sign.",
        "pt": "Um exame físico que pode identificar este sinal.",
        "es": "Un examen físico que puede identificar este signo.",
        "it": "Un esame fisico che può identificare questo segno.",
        "de": "Eine körperliche Untersuchung, die dieses Zeichen identifizieren kann.",
        "fr": "Un examen physique qui peut identifier ce signe."
      },
      "pointer": {
        "target_entity": "PhysicalExam"
      }
    },
    "identifyingTest": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "identifyingTest",
      "title": {
        "en": "Identifying Test",
        "pt": "Teste de Identificação",
        "es": "Prueba de Identificación",
        "it": "Test Identificativo",
        "de": "Identifizierungstest",
        "fr": "Test d'Identification"
      },
      "description": {
        "en": "A diagnostic test that can identify this sign.",
        "pt": "Um exame diagnóstico que pode identificar este sinal.",
        "es": "Una prueba diagnóstica que puede identificar este signo.",
        "it": "Un test diagnostico che può identificare questo segno.",
        "de": "Ein diagnostischer Test, der dieses Zeichen identifizieren kann.",
        "fr": "Un test diagnostique qui peut identifier ce signe."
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

export const SCHEMA_VITAL_SIGN_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "VitalSign",
  "title": {
    "en": "Vital Sign",
    "pt": "Sinal Vital",
    "es": "Signo Vital",
    "it": "Segno Vitale",
    "de": "Vitalzeichen",
    "fr": "Signe Vital"
  },
  "description": {
    "pt": "Sinal clínico fundamental que indica o funcionamento básico do organismo, como pulso, tensão arterial ou temperatura."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalSign",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_SYMPTOM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalSymptom",
  "title": {
    "en": "Medical Symptom",
    "pt": "Sintoma Médico",
    "es": "Síntoma Médico",
    "it": "Sintomo Medico",
    "de": "Medizinisches Symptom",
    "fr": "Symptôme Médical"
  },
  "description": {
    "pt": "Manifestação subjetiva de uma condição médica percecionada e relatada pelo paciente."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalSignOrSymptom",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_CONTRAINDICATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalContraindication",
  "title": {
    "en": "Medical Contraindication",
    "pt": "Contraindicação Médica",
    "es": "Contraindicación Médica",
    "it": "Controindicazione Medica",
    "de": "Medizinische Kontraindikation",
    "fr": "Contre-indication Médicale"
  },
  "description": {
    "pt": "Condição ou fator que torna desaconselhável ou perigosa a aplicação de um tratamento ou procedimento médico."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_DEVICE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalDevice",
  "title": {
    "en": "Medical Device",
    "pt": "Dispositivo Médico",
    "es": "Dispositivo Médico",
    "it": "Dispositivo Medico",
    "de": "Medizinprodukt",
    "fr": "Dispositif Médical"
  },
  "description": {
    "pt": "Instrumento, aparelho ou equipamento utilizado para diagnóstico, prevenção, monitorização ou tratamento médico."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "postOp": {
      "attribute_kind": [
        "text"
      ],
      "name": "postOp",
      "title": {
        "en": "Post Op",
        "pt": "Pós-Operatório",
        "es": "Postoperatorio",
        "it": "Post-operatorio",
        "de": "Post-OP",
        "fr": "Post-Op"
      },
      "description": {
        "en": "A description of the postoperative procedures, care, and/or followups for this device.",
        "pt": "Uma descrição dos procedimentos, cuidados e/ou acompanhamentos pós-operatórios para este dispositivo.",
        "es": "Una descripción de los procedimientos, cuidados y/o seguimientos postoperatorios para este dispositivo.",
        "it": "Una descrizione delle procedure, delle cure e/o dei follow-up post-operatori per questo dispositivo.",
        "de": "Eine Beschreibung der postoperativen Verfahren, der Pflege und/oder der Nachsorge für dieses Gerät.",
        "fr": "Une description des procédures, des soins et/ou des suivis postopératoires pour cet appareil."
      }
    },
    "preOp": {
      "attribute_kind": [
        "text"
      ],
      "name": "preOp",
      "title": {
        "en": "Pre Op",
        "pt": "Pré-Operatório",
        "es": "Preoperatorio",
        "it": "Pre-operatorio",
        "de": "Prä-OP",
        "fr": "Pré-Op"
      },
      "description": {
        "en": "A description of the workup, testing, and other preparations required before implanting this device.",
        "pt": "Uma descrição da investigação, testes e outras preparações necessárias antes de implantar este dispositivo.",
        "es": "Una descripción de la evaluación, las pruebas y otras preparaciones requeridas antes de implantar este dispositivo.",
        "it": "Una descrizione della valutazione, dei test e di altre preparazioni richieste prima di impiantare questo dispositivo.",
        "de": "Eine Beschreibung der Untersuchung, Tests und anderer Vorbereitungen, die vor dem Einsetzen dieses Geräts erforderlich sind.",
        "fr": "Une description de la mise au point, des tests et des autres préparations nécessaires avant l'implantation de cet appareil."
      }
    },
    "procedure": {
      "attribute_kind": [
        "text"
      ],
      "name": "procedure",
      "title": {
        "en": "Procedure",
        "pt": "Procedimento",
        "es": "Procedimiento",
        "it": "Procedura",
        "de": "Prozedur",
        "fr": "Procédure"
      },
      "description": {
        "en": "A description of the procedure involved in setting up, using, and/or installing the device.",
        "pt": "Uma descrição do procedimento envolvido na configuração, uso e/ou instalação do dispositivo.",
        "es": "Una descripción del procedimiento involucrado en la configuración, uso y/o instalación del dispositivo.",
        "it": "Una descrizione della procedura coinvolta nella configurazione, nell'uso e/o nell'installazione del dispositivo.",
        "de": "Eine Beschreibung des Verfahrens zur Einrichtung, Verwendung und/oder Installation des Geräts.",
        "fr": "Une description de la procédure impliquée dans la configuration, l'utilisation et/ou l'installation du dispositif."
      }
    },
    "adverseOutcome": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "adverseOutcome",
      "title": {
        "en": "Adverse Outcome",
        "pt": "Resultado Adverso",
        "es": "Resultado Adverso",
        "it": "Esito Avverso",
        "de": "Unerwünschtes Ergebnis",
        "fr": "Effet Indésirable"
      },
      "description": {
        "en": "A possible complication and/or side effect of this therapy. If it is known that an adverse outcome is serious (resulting in death, disability, or permanent damage; requiring hospitalization; or otherwise life-threatening or requiring immediate medical attention), tag it as a seriousAdverseOutcome instead.",
        "pt": "Uma possível complicação e/ou efeito colateral desta terapia. Se for conhecido que um resultado adverso é grave (resultando em morte, incapacidade ou dano permanente; exigindo hospitalização; ou de outra forma com risco de vida ou exigindo atenção médica imediata), rotule-o como um seriousAdverseOutcome.",
        "es": "Una posible complicación y/o efecto secundario de esta terapia. Si se sabe que un resultado adverso es grave (resultando en muerte, discapacidad o daño permanente; requiriendo hospitalización; o de otro modo potencialmente mortal o que requiere atención médica inmediata), etiquételo como seriousAdverseOutcome en su lugar.",
        "it": "Una possibile complicanza e/o effetto collaterale di questa terapia. Se è noto che un esito avverso è grave (causando morte, disabilità o danno permanente; che richiede ospedalizzazione; o altrimenti potenzialmente letale o che richiede attenzione medica immediata), classificarlo come seriousAdverseOutcome.",
        "de": "Eine mögliche Komplikation und/oder Nebenwirkung dieser Therapie. Wenn bekannt ist, dass ein unerwünschtes Ergebnis schwerwiegend ist (was zum Tod, zur Behinderung oder zu dauerhaften Schäden führt; einen Krankenhausaufenthalt erfordert; oder auf andere Weise lebensbedrohlich ist oder sofortige medizinische Hilfe erfordert), markieren Sie es stattdessen als seriousAdverseOutcome.",
        "fr": "Une complication possible et/ou un effet secondaire de cette thérapie. S'il est connu qu'un résultat indésirable est grave (entraînant la mort, un handicap ou des dommages permanents ; nécessitant une hospitalisation ; ou autrement potentiellement mortel ou nécessitant une attention médicale immédiate), étiquetez-le comme seriousAdverseOutcome."
      },
      "pointer": {
        "target_entity": "MedicalEntity"
      }
    },
    "contraindication": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "contraindication",
      "title": {
        "en": "Contraindication",
        "pt": "Contraindicação",
        "es": "Contraindicación",
        "it": "Controindicazione",
        "de": "Kontraindikation",
        "fr": "Contre-indication"
      },
      "description": {
        "en": "A contraindication for this therapy.",
        "pt": "Uma contraindicação para esta terapia.",
        "es": "Una contraindicación para esta terapia.",
        "it": "Una controindicazione per questa terapia.",
        "de": "Eine Kontraindikation für diese Therapie.",
        "fr": "Une contre-indication pour cette thérapie."
      },
      "pointer": {
        "target_entity": "MedicalContraindication"
      }
    },
    "seriousAdverseOutcome": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "seriousAdverseOutcome",
      "title": {
        "en": "Serious Adverse Outcome",
        "pt": "Resultado Adverso Grave",
        "es": "Resultado Adverso Grave",
        "it": "Esito Avverso Grave",
        "de": "Schwerwiegendes unerwünschtes Ergebnis",
        "fr": "Effet Indésirable Grave"
      },
      "description": {
        "en": "A possible serious complication and/or serious side effect of this therapy. Serious adverse outcomes include those that are life-threatening; result in death, disability, or permanent damage; require hospitalization or prolong existing hospitalization; cause congenital anomalies or birth defects; or jeopardize the patient and may require medical or surgical intervention to prevent one of the outcomes in this definition.",
        "pt": "Uma possível complicação grave e/ou efeito colateral grave desta terapia. Os resultados adversos graves incluem aqueles que são potencialmente fatais; resultam em morte, incapacidade ou dano permanente; exigem hospitalização ou prolongam a hospitalização existente; causam anomalias congênitas ou defeitos congênitos; ou colocam o paciente em risco e podem exigir intervenção médica ou cirúrgica para prevenir um dos resultados nesta definição.",
        "es": "Una posible complicación grave y/o efecto secundario grave de esta terapia. Los resultados adversos graves incluyen aquellos que ponen en peligro la vida; resultan en muerte, discapacidad o daño permanente; requieren hospitalización o prolongan la hospitalización existente; causan anomalías congénitas o defectos de nacimiento; o ponen en peligro al paciente y pueden requerir intervención médica o quirúrgica para prevenir uno de los resultados de esta definición.",
        "it": "Una possibile complicanza grave e/o un grave effetto collaterale di questa terapia. Gli esiti avversi gravi includono quelli che mettono in pericolo la vita; causano morte, disabilità o danno permanente; richiedono ricovero ospedaliero o prolungano il ricovero esistente; causano anomalie congenite o difetti alla nascita; o mettono a rischio il paziente e possono richiedere un intervento medico o chirurgico per prevenire uno degli esiti in questa definizione.",
        "de": "Eine mögliche schwerwiegende Komplikation und/oder schwerwiegende Nebenwirkung dieser Therapie. Schwerwiegende unerwünschte Ereignisse umfassen solche, die lebensbedrohlich sind; zum Tod, zu Behinderung oder dauerhaftem Schaden führen; einen Krankenhausaufenthalt erfordern oder einen bestehenden Krankenhausaufenthalt verlängern; angeborene Anomalien oder Geburtsfehler verursachen; oder den Patienten gefährden und medizinische oder chirurgische Intervention erfordern können, um eines der Ergebnisse dieser Definition zu verhindern.",
        "fr": "Une complication grave possible et/ou un effet secondaire grave de cette thérapie. Les effets indésirables graves comprennent ceux qui mettent la vie en danger; entraînent la mort, l'invalidité ou des dommages permanents; nécessitent une hospitalisation ou prolongent une hospitalisation existante; provoquent des anomalies congénitales ou des malformations congénitales; ou mettent le patient en danger et peuvent nécessiter une intervention médicale ou chirurgicale pour prévenir l'un des résultats de cette définition."
      },
      "pointer": {
        "target_entity": "MedicalEntity"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_GUIDELINE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalGuideline",
  "title": {
    "en": "Medical Guideline",
    "pt": "Diretriz Médica",
    "es": "Guía Médica",
    "it": "Linea Guida Medica",
    "de": "Medizinische Leitlinie",
    "fr": "Directive Médicale"
  },
  "description": {
    "pt": "Diretriz clínica baseada em evidência científica para orientar decisões médicas."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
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
            "counterpart_entity": "MedicalGuidelineContraindication",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalGuidelineRecommendation",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "evidenceOrigin": {
      "attribute_kind": [
        "text"
      ],
      "name": "evidenceOrigin",
      "title": {
        "en": "Evidence Origin",
        "pt": "Origem da Evidência",
        "es": "Origen de la Evidencia",
        "it": "Origine delle Prove",
        "de": "Evidenzursprung",
        "fr": "Origine des Preuves"
      },
      "description": {
        "en": "Source of the data used to formulate the guidance, e.g. RCT, consensus opinion, etc.",
        "pt": "Fonte dos dados usados para formular a orientação, por exemplo, RCT, opinião consensual, etc.",
        "es": "Fuente de los datos utilizados para formular la orientación, por ejemplo, RCT, opinión consensuada, etc.",
        "it": "Fonte dei dati utilizzati per formulare la guida, ad esempio RCT, opinione consensuale, ecc.",
        "de": "Quelle der Daten, die zur Formulierung der Leitlinie verwendet wurden, z. B. RCT, Konsensmeinung usw.",
        "fr": "Source des données utilisées pour formuler les lignes directrices, par exemple RCT, opinion consensuelle, etc."
      }
    },
    "guidelineDate": {
      "attribute_kind": [
        "date"
      ],
      "name": "guidelineDate",
      "title": {
        "en": "Guideline Date",
        "pt": "Data da Diretriz",
        "es": "Fecha de la Guía",
        "it": "Data della Linea Guida",
        "de": "Leitliniendatum",
        "fr": "Date de la Ligne Directrice"
      },
      "description": {
        "en": "Date on which this guideline's recommendation was made.",
        "pt": "Data em que a recomendação desta diretriz foi feita.",
        "es": "Fecha en que se hizo la recomendación de esta guía.",
        "it": "Data in cui è stata formulata la raccomandazione di questa linea guida.",
        "de": "Datum, an dem die Empfehlung dieser Leitlinie abgegeben wurde.",
        "fr": "Date à laquelle la recommandation de cette ligne directrice a été formulée."
      }
    },
    "evidenceLevel": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "evidenceLevel",
      "title": {
        "en": "Evidence Level",
        "pt": "Nível de Evidência",
        "es": "Nivel de Evidencia",
        "it": "Livello di Evidenza",
        "de": "Evidenzgrad",
        "fr": "Niveau de Preuves"
      },
      "description": {
        "en": "Strength of evidence of the data used to formulate the guideline (enumerated).",
        "pt": "Força da evidência dos dados utilizados para formular a diretriz (enumerada).",
        "es": "Fuerza de la evidencia de los datos utilizados para formular la guía (enumerada).",
        "it": "Forza delle prove dei dati utilizzati per formulare la linea guida (enumerata).",
        "de": "Evidenzstärke der Daten, die zur Formulierung der Leitlinie verwendet wurden (aufgezählt).",
        "fr": "Force des preuves des données utilisées pour formuler la ligne directrice (énumérée)."
      },
      "pointer": {
        "target_entity": "MedicalEvidenceLevel"
      }
    },
    "guidelineSubject": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "guidelineSubject",
      "title": {
        "en": "Guideline Subject",
        "pt": "Assunto da Diretriz",
        "es": "Tema de la Guía",
        "it": "Argomento della Linea Guida",
        "de": "Leitlinienthema",
        "fr": "Sujet de la Ligne Directrice"
      },
      "description": {
        "en": "The medical conditions, treatments, etc. that are the subject of the guideline.",
        "pt": "As condições médicas, tratamentos, etc., que são objeto da diretriz.",
        "es": "Las condiciones médicas, tratamientos, etc., que son el tema de la guía.",
        "it": "Le condizioni mediche, i trattamenti, ecc. che sono oggetto della linea guida.",
        "de": "Die medizinischen Bedingungen, Behandlungen usw., die Gegenstand der Leitlinie sind.",
        "fr": "Les conditions médicales, les traitements, etc., qui sont le sujet de la ligne directrice."
      },
      "pointer": {
        "target_entity": "MedicalEntity"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_GUIDELINE_CONTRAINDICATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalGuidelineContraindication",
  "title": {
    "en": "Medical Guideline Contraindication",
    "pt": "Contraindicação de Diretriz Médica",
    "es": "Contraindicación de Guía Médica",
    "it": "Controindicazione delle Linee Guida Mediche",
    "de": "Kontraindikation der medizinischen Leitlinie",
    "fr": "Contre-indication de la Directive Médicale"
  },
  "description": {
    "pt": "Diretriz clínica que identifica situações em que um tratamento ou procedimento está contraindicado."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalGuideline",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_GUIDELINE_RECOMMENDATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalGuidelineRecommendation",
  "title": {
    "en": "Medical Guideline Recommendation",
    "pt": "Recomendação de Diretriz Médica",
    "es": "Recomendación de Guía Médica",
    "it": "Raccomandazione delle Linee Guida Mediche",
    "de": "Empfehlung der medizinischen Leitlinie",
    "fr": "Recommandation de la Directive Médicale"
  },
  "description": {
    "pt": "Recomendação específica emitida no âmbito de uma diretriz médica."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalGuideline",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "recommendationStrength": {
      "attribute_kind": [
        "text"
      ],
      "name": "recommendationStrength",
      "title": {
        "en": "Recommendation Strength",
        "pt": "Força da Recomendação",
        "es": "Fuerza de la Recomendación",
        "it": "Forza della Raccomandazione",
        "de": "Empfehlungsstärke",
        "fr": "Force de la Recommandation"
      },
      "description": {
        "en": "Strength of the guideline's recommendation (e.g. 'class I').",
        "pt": "Força da recomendação da diretriz (por exemplo, 'classe I').",
        "es": "Fuerza de la recomendación de la guía (por ejemplo, 'clase I').",
        "it": "Forza della raccomandazione della linea guida (ad esempio 'classe I').",
        "de": "Stärke der Empfehlung der Leitlinie (z. B. 'Klasse I').",
        "fr": "Force de la recommandation de la ligne directrice (par exemple 'classe I')."
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_INDICATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalIndication",
  "title": {
    "en": "Medical Indication",
    "pt": "Indicação Médica",
    "es": "Indicación Médica",
    "it": "Indicazione Medica",
    "de": "Medizinische Indikation",
    "fr": "Indication Médicale"
  },
  "description": {
    "pt": "Condição clínica ou motivo que justifica a utilização de um medicamento, exame ou procedimento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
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
            "counterpart_entity": "ApprovedIndication",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PreventionIndication",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TreatmentIndication",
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

export const SCHEMA_APPROVED_INDICATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ApprovedIndication",
  "title": {
    "en": "Approved Indication",
    "pt": "Indicação Aprovada",
    "es": "Indicación Aprobada",
    "it": "Indicazione Approvata",
    "de": "Zugelassene Indikation",
    "fr": "Indication Approuvée"
  },
  "description": {
    "pt": "Indicação médica formalmente aprovada por uma autoridade reguladora para a utilização de um medicamento ou terapia."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalIndication",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PREVENTION_INDICATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PreventionIndication",
  "title": {
    "en": "Prevention Indication",
    "pt": "Indicação de Prevenção",
    "es": "Indicación de Prevención",
    "it": "Indicazione di Prevenzione",
    "de": "Präventionsindikation",
    "fr": "Indication de Prévention"
  },
  "description": {
    "pt": "Indicação médica que justifica um tratamento ou intervenção para prevenir uma doença."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalIndication",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_TREATMENT_INDICATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TreatmentIndication",
  "title": {
    "en": "Treatment Indication",
    "pt": "Indicação de Tratamento",
    "es": "Indicación de Tratamiento",
    "it": "Indicazione di Trattamento",
    "de": "Behandlungsindikation",
    "fr": "Indication de Traitement"
  },
  "description": {
    "pt": "Indicação médica para a utilização de uma terapia ou medicamento no tratamento de uma condição existente."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalIndication",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_INTANGIBLE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalIntangible",
  "title": {
    "en": "Medical Intangible",
    "pt": "Intangível Médico",
    "es": "Intangible Médico",
    "it": "Intangibile Medico",
    "de": "Medizinisches Immaterielles Gut",
    "fr": "Intangible Médical"
  },
  "description": {
    "pt": "Conceito ou entidade intangível do domínio médico, como códigos, posologias ou estatutos legais."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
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
            "counterpart_entity": "DDxElement",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DoseSchedule",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DrugLegalStatus",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "DrugStrength",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalCode",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalConditionStage",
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

export const SCHEMA_D_DX_ELEMENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DDxElement",
  "title": {
    "en": "D Dx Element",
    "pt": "Elemento DDx",
    "es": "Elemento DDx",
    "it": "Elemento DDx",
    "de": "DDx-Element",
    "fr": "Élément DDx"
  },
  "description": {
    "pt": "Elemento de diagnóstico diferencial que relaciona uma condição médica possível com sinais ou sintomas distintivos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalIntangible",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "diagnosis": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "diagnosis",
      "title": {
        "en": "Diagnosis",
        "pt": "Diagnóstico",
        "es": "Diagnóstico",
        "it": "Diagnosi",
        "de": "Diagnose",
        "fr": "Diagnostic"
      },
      "description": {
        "en": "One or more alternative conditions considered in the differential diagnosis process as output of a diagnosis process.",
        "pt": "Uma ou mais condições alternativas consideradas no processo de diagnóstico diferencial como resultado de um processo de diagnóstico.",
        "es": "Una o más condiciones alternativas consideradas en el proceso de diagnóstico diferencial como resultado de un proceso de diagnóstico.",
        "it": "Una o più condizioni alternative considerate nel processo di diagnosi differenziale come risultato di un processo di diagnosi.",
        "de": "Eine oder mehrere alternative Bedingungen, die im Differentialdiagnoseprozess als Ergebnis eines Diagnoseprozesses berücksichtigt werden.",
        "fr": "Une ou plusieurs conditions alternatives considérées dans le processus de diagnostic différentiel comme résultat d'un processus de diagnostic."
      },
      "pointer": {
        "target_entity": "MedicalCondition"
      }
    },
    "distinguishingSign": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "distinguishingSign",
      "title": {
        "en": "Distinguishing Sign",
        "pt": "Sinal Distintivo",
        "es": "Signo Distintivo",
        "it": "Segno Distintivo",
        "de": "Unterscheidungsmerkmal",
        "fr": "Signe Distinctif"
      },
      "description": {
        "en": "One of a set of signs and symptoms that can be used to distinguish this diagnosis from others in the differential diagnosis.",
        "pt": "Um de um conjunto de sinais e sintomas que podem ser usados para distinguir este diagnóstico de outros no diagnóstico diferencial.",
        "es": "Uno de un conjunto de signos y síntomas que se pueden usar para distinguir este diagnóstico de otros en el diagnóstico diferencial.",
        "it": "Uno di un insieme di segni e sintomi che possono essere utilizzati per distinguere questa diagnosi da altre nella diagnosi differenziale.",
        "de": "Eines von einer Reihe von Anzeichen und Symptomen, die verwendet werden können, um diese Diagnose von anderen in der Differentialdiagnose zu unterscheiden.",
        "fr": "Un ensemble de signes et de symptômes qui peuvent être utilisés pour distinguer ce diagnostic des autres dans le diagnostic différentiel."
      },
      "pointer": {
        "target_entity": "MedicalSignOrSymptom"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DOSE_SCHEDULE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DoseSchedule",
  "title": {
    "en": "Dose Schedule",
    "pt": "Esquema Posológico",
    "es": "Esquema de Dosis",
    "it": "Schema Posologico",
    "de": "Dosierungsplan",
    "fr": "Schéma Posologique"
  },
  "description": {
    "pt": "Esquema posológico que especifica a dose, frequência e duração da administração de um medicamento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalIntangible",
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
            "counterpart_entity": "MaximumDoseSchedule",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "RecommendedDoseSchedule",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ReportedDoseSchedule",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "doseUnit": {
      "attribute_kind": [
        "text"
      ],
      "name": "doseUnit",
      "title": {
        "en": "Dose Unit",
        "pt": "Unidade da Dose",
        "es": "Unidad de la Dosis",
        "it": "Unità della Dose",
        "de": "Dosiseinheit",
        "fr": "Unité de Dose"
      },
      "description": {
        "en": "The unit of the dose, e.g. 'mg'.",
        "pt": "A unidade da dose, por exemplo, 'mg'.",
        "es": "La unidad de la dosis, por ejemplo, 'mg'.",
        "it": "L'unità della dose, ad esempio 'mg'.",
        "de": "Die Einheit der Dosis, z. B. 'mg'.",
        "fr": "L'unité de la dose, par exemple 'mg'."
      }
    },
    "frequency": {
      "attribute_kind": [
        "text"
      ],
      "name": "frequency",
      "title": {
        "en": "Frequency",
        "pt": "Frequência",
        "es": "Frecuencia",
        "it": "Frequenza",
        "de": "Häufigkeit",
        "fr": "Fréquence"
      },
      "description": {
        "en": "How often the dose is taken, e.g. 'daily'.",
        "pt": "Com que frequência a dose é tomada, por exemplo, 'diariamente'.",
        "es": "Con qué frecuencia se toma la dosis, por ejemplo, 'diariamente'.",
        "it": "Quanto spesso viene assunta la dose, ad esempio 'quotidianamente'.",
        "de": "Wie oft die Dosis eingenommen wird, z. B. 'täglich'.",
        "fr": "À quelle fréquence la dose est prise, par exemple 'quotidiennement'."
      }
    },
    "targetPopulation": {
      "attribute_kind": [
        "text"
      ],
      "name": "targetPopulation",
      "title": {
        "en": "Target Population",
        "pt": "População Alvo",
        "es": "Población Objetivo",
        "it": "Popolazione Target",
        "de": "Zielgruppe",
        "fr": "Population Cible"
      },
      "description": {
        "en": "Characteristics of the population for which this is intended, or which typically uses it, e.g. 'adults'.",
        "pt": "Características da população para a qual ele é destinado, ou que o utiliza tipicamente, por exemplo, 'adultos'.",
        "es": "Características de la población a la que está destinado, o que lo utiliza típicamente, por ejemplo, 'adultos'.",
        "it": "Caratteristiche della popolazione a cui è destinato, o che lo utilizza tipicamente, ad esempio 'adulti'.",
        "de": "Merkmale der Bevölkerung, für die es bestimmt ist oder die es typischerweise verwendet, z. B. 'Erwachsene'.",
        "fr": "Caractéristiques de la population à laquelle il est destiné, ou qui l'utilise typiquement, par exemple 'adultes'."
      }
    },
    "doseValue": {
      "attribute_kind": [
        "number",
        "pointer"
      ],
      "name": "doseValue",
      "title": {
        "en": "Dose Value",
        "pt": "Valor da Dose",
        "es": "Valor de la Dosis",
        "it": "Valore della Dose",
        "de": "Dosiswert",
        "fr": "Valeur de la Dose"
      },
      "description": {
        "en": "The value of the dose, e.g. 500.",
        "pt": "O valor da dose, por exemplo, 500.",
        "es": "El valor de la dosis, por ejemplo, 500.",
        "it": "Il valore della dose, ad esempio 500.",
        "de": "Der Wert der Dosis, z. B. 500.",
        "fr": "La valeur de la dose, par exemple 500."
      },
      "pointer": {
        "target_entity": "QualitativeValue"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MAXIMUM_DOSE_SCHEDULE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MaximumDoseSchedule",
  "title": {
    "en": "Maximum Dose Schedule",
    "pt": "Esquema Posológico Máximo",
    "es": "Esquema de Dosis Máximo",
    "it": "Schema Posologico Massimo",
    "de": "Maximaler Dosierungsplan",
    "fr": "Schéma Posologique Maximal"
  },
  "description": {
    "pt": "Esquema posológico que define a dose máxima segura recomendada de um medicamento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "DoseSchedule",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_RECOMMENDED_DOSE_SCHEDULE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "RecommendedDoseSchedule",
  "title": {
    "en": "Recommended Dose Schedule",
    "pt": "Esquema Posológico Recomendado",
    "es": "Esquema de Dosis Recomendado",
    "it": "Schema Posologico Raccomandato",
    "de": "Empfohlener Dosierungsplan",
    "fr": "Schéma Posologique Recommandé"
  },
  "description": {
    "pt": "Esquema posológico recomendado para um medicamento por entidades médicas ou fabricantes."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "DoseSchedule",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_REPORTED_DOSE_SCHEDULE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ReportedDoseSchedule",
  "title": {
    "en": "Reported Dose Schedule",
    "pt": "Esquema Posológico Relatado",
    "es": "Esquema de Dosis Reportado",
    "it": "Schema Posologico Riportato",
    "de": "Gemeldeter Dosierungsplan",
    "fr": "Schéma Posologique Rapporté"
  },
  "description": {
    "pt": "Esquema posológico relatado por pacientes ou observado na prática clínica."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "DoseSchedule",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DRUG_LEGAL_STATUS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DrugLegalStatus",
  "title": {
    "en": "Drug Legal Status",
    "pt": "Status Legal do Medicamento",
    "es": "Estado Legal del Medicamento",
    "it": "Stato Legale del Farmaco",
    "de": "Rechtlicher Status des Medikaments",
    "fr": "Statut Légal du Médicament"
  },
  "description": {
    "pt": "Estatuto legal ou regulamentar de um medicamento, incluindo requisitos de receita médica ou controlo."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalIntangible",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "applicableLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "applicableLocation",
      "title": {
        "en": "Applicable Location",
        "pt": "Localização Aplicável",
        "es": "Ubicación Aplicable",
        "it": "Posizione Applicabile",
        "de": "Anwendbarer Standort",
        "fr": "Emplacement Applicable"
      },
      "description": {
        "en": "The location in which the status applies.",
        "pt": "A localização na qual o status se aplica.",
        "es": "La ubicación en la que se aplica el estado.",
        "it": "La posizione in cui si applica lo stato.",
        "de": "Der Ort, an dem der Status gilt.",
        "fr": "L'emplacement où le statut s'applique."
      },
      "pointer": {
        "target_entity": "AdministrativeArea"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DRUG_STRENGTH_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DrugStrength",
  "title": {
    "en": "Drug Strength",
    "pt": "Concentração do Medicamento",
    "es": "Concentración del Medicamento",
    "it": "Concentrazione del Farmaco",
    "de": "Arzneimittelstärke",
    "fr": "Force du Médicament"
  },
  "description": {
    "pt": "Concentração ou quantidade específica de princípio ativo presente numa formulação farmacêutica."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalIntangible",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "activeIngredient": {
      "attribute_kind": [
        "text"
      ],
      "name": "activeIngredient",
      "title": {
        "en": "Active Ingredient",
        "pt": "Princípio Ativo",
        "es": "Principio Activo",
        "it": "Principio Attivo",
        "de": "Wirkstoff",
        "fr": "Principe Actif"
      },
      "description": {
        "en": "An active ingredient, typically chemical compounds and/or biologic substances.",
        "pt": "Um ingrediente ativo, tipicamente compostos químicos e/ou substâncias biológicas.",
        "es": "Un ingrediente activo, típicamente compuestos químicos y / o sustancias biológicas.",
        "it": "Un principio attivo, solitamente composti chimici e/o sostanze biologiche.",
        "de": "Ein Wirkstoff, in der Regel chemische Verbindungen und/oder biologische Substanzen.",
        "fr": "Un ingrédient actif, typiquement des composés chimiques et/ou des substances biologiques."
      }
    },
    "strengthUnit": {
      "attribute_kind": [
        "text"
      ],
      "name": "strengthUnit",
      "title": {
        "en": "Strength Unit",
        "pt": "Unidade de Força",
        "es": "Unidad de Concentración",
        "it": "Unità di Forza",
        "de": "Stärkeeinheit",
        "fr": "Unité de Force"
      },
      "description": {
        "en": "The units of an active ingredient's strength, e.g. mg.",
        "pt": "As unidades da força de um ingrediente ativo, por exemplo, mg.",
        "es": "Las unidades de la concentración de un ingrediente activo, por ejemplo, mg.",
        "it": "Le unità della forza di un ingrediente attivo, ad esempio mg.",
        "de": "Die Einheiten der Stärke eines Wirkstoffs, z. B. mg.",
        "fr": "Les unités de la force d'un ingrédient actif, par exemple mg."
      }
    },
    "strengthValue": {
      "attribute_kind": [
        "number"
      ],
      "name": "strengthValue",
      "title": {
        "en": "Strength Value",
        "pt": "Valor de Força",
        "es": "Valor de Concentración",
        "it": "Valore di Forza",
        "de": "Stärkewert",
        "fr": "Valeur de Force"
      },
      "description": {
        "en": "The value of an active ingredient's strength, e.g. 325.",
        "pt": "O valor da força de um ingrediente ativo, por exemplo, 325.",
        "es": "El valor de la concentración de un ingrediente activo, por ejemplo, 325.",
        "it": "Il valore della forza di un ingrediente attivo, ad esempio 325.",
        "de": "Der Wert der Stärke eines Wirkstoffs, z. B. 325.",
        "fr": "La valeur de la force d'un ingrédient actif, par exemple 325."
      }
    },
    "availableIn": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "availableIn",
      "title": {
        "en": "Available In",
        "pt": "Disponível em",
        "es": "Disponible en",
        "it": "Disponibile in",
        "de": "Verfügbar in",
        "fr": "Disponible en"
      },
      "description": {
        "en": "The location in which the strength is available.",
        "pt": "O local em que a força está disponível.",
        "es": "La ubicación en la que está disponible la concentración.",
        "it": "La posizione in cui la forza è disponibile.",
        "de": "Der Ort, an dem die Stärke verfügbar ist.",
        "fr": "L'endroit où la force est disponible."
      },
      "pointer": {
        "target_entity": "AdministrativeArea"
      }
    },
    "maximumIntake": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "maximumIntake",
      "title": {
        "en": "Maximum Intake",
        "pt": "Ingestão Máxima",
        "es": "Ingesta Máxima",
        "it": "Assunzione Massima",
        "de": "Maximale Aufnahme",
        "fr": "Apport Maximum"
      },
      "description": {
        "en": "Recommended intake of this supplement for a given population as defined by a specific recommending authority.",
        "pt": "Ingestão recomendada deste suplemento para uma dada população, conforme definido por uma autoridade de recomendação específica.",
        "es": "Ingesta recomendada de este suplemento para una población determinada, según lo definido por una autoridad de recomendación específica.",
        "it": "Assunzione raccomandata di questo integratore per una data popolazione come definita da una specifica autorità di raccomandazione.",
        "de": "Empfohlene Einnahme dieses Nahrungsergänzungsmittels für eine bestimmte Bevölkerungsgruppe, wie von einer bestimmten empfehlenden Behörde definiert.",
        "fr": "Apport recommandé de ce supplément pour une population donnée, tel que défini par une autorité de recommandation spécifique."
      },
      "pointer": {
        "target_entity": "MaximumDoseSchedule"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_CONDITION_STAGE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalConditionStage",
  "title": {
    "en": "Medical Condition Stage",
    "pt": "Estágio de Condição Médica",
    "es": "Etapa de Condición Médica",
    "it": "Fase della Condizione Medica",
    "de": "Medizinischer Zustand",
    "fr": "Stade de la Condition Médicale"
  },
  "description": {
    "pt": "Estádio ou fase de progressão clínica de uma condição médica."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalIntangible",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "stageAsNumber": {
      "attribute_kind": [
        "number"
      ],
      "name": "stageAsNumber",
      "title": {
        "en": "Stage As Number",
        "pt": "Estágio como Número",
        "es": "Etapa Como Número",
        "it": "Stadio Come Numero",
        "de": "Stadium als Zahl",
        "fr": "Stade En Tant Que Nombre"
      },
      "description": {
        "en": "The stage represented as a number, e.g. 3.",
        "pt": "O estágio representado como um número, por exemplo, 3.",
        "es": "La etapa representada como un número, p. Ej. 3.",
        "it": "Lo stadio rappresentato come un numero, ad esempio 3.",
        "de": "Das Stadium, dargestellt als Zahl, z. B. 3.",
        "fr": "Le stade représenté par un nombre, par exemple 3."
      }
    },
    "subStageSuffix": {
      "attribute_kind": [
        "text"
      ],
      "name": "subStageSuffix",
      "title": {
        "en": "Sub Stage Suffix",
        "pt": "Sufixo de Subestágio",
        "es": "Sufijo de Subetapa",
        "it": "Suffisso Sottostadio",
        "de": "Unterstadium-Suffix",
        "fr": "Suffixe De Sous-Stade"
      },
      "description": {
        "en": "The substage, e.g. 'a' for Stage IIIa.",
        "pt": "O subestágio, por exemplo, 'a' para Estágio IIIa.",
        "es": "La subetapa, p. Ej. 'a' para la Etapa IIIa.",
        "it": "Il sottostadio, ad esempio 'a' per lo Stadio IIIa.",
        "de": "Das Unterstadium, z. B. 'a' für Stadium IIIa.",
        "fr": "Le sous-stade, par exemple 'a' pour le Stade IIIa."
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_PROCEDURE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalProcedure",
  "title": {
    "en": "Medical Procedure",
    "pt": "Procedimento Médico",
    "es": "Procedimiento Médico",
    "it": "Procedura Medica",
    "de": "Medizinisches Verfahren",
    "fr": "Procédure Médicale"
  },
  "description": {
    "pt": "Intervenção médica realizada num paciente com finalidade diagnóstica, terapêutica ou preventiva."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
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
            "counterpart_entity": "DiagnosticProcedure",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PalliativeProcedure",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PhysicalExam",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "SurgicalProcedure",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "TherapeuticProcedure",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "bodyLocation": {
      "attribute_kind": [
        "text"
      ],
      "name": "bodyLocation",
      "title": {
        "en": "Body Location",
        "pt": "Localização no Corpo",
        "es": "Ubicación en el Cuerpo",
        "it": "Posizione nel Corpo",
        "de": "Körperregion",
        "fr": "Emplacement Corporel"
      },
      "description": {
        "en": "Location in the body of the anatomical structure.",
        "pt": "Localização no corpo da estrutura anatômica.",
        "es": "Ubicación en el cuerpo de la estructura anatómica.",
        "it": "Posizione nel corpo della struttura anatomica.",
        "de": "Lage der anatomischen Struktur im Körper.",
        "fr": "Emplacement dans le corps de la structure anatomique."
      }
    },
    "followup": {
      "attribute_kind": [
        "text"
      ],
      "name": "followup",
      "title": {
        "en": "Followup",
        "pt": "Acompanhamento",
        "es": "Seguimiento",
        "it": "Follow-up",
        "de": "Nachverfolgung",
        "fr": "Suivi"
      },
      "description": {
        "en": "Typical or recommended followup care after the procedure is performed.",
        "pt": "Cuidado de acompanhamento típico ou recomendado após a realização do procedimento.",
        "es": "Atención de seguimiento típica o recomendada después de realizar el procedimiento.",
        "it": "Cure di follow-up tipiche o raccomandate dopo l'esecuzione della procedura.",
        "de": "Typische oder empfohlene Nachsorge nach Durchführung des Eingriffs.",
        "fr": "Soins de suivi typiques ou recommandés après l'exécution de la procédure."
      }
    },
    "howPerformed": {
      "attribute_kind": [
        "text"
      ],
      "name": "howPerformed",
      "title": {
        "en": "How Performed",
        "pt": "Como Realizado",
        "es": "Cómo Se Realiza",
        "it": "Come Eseguito",
        "de": "Wie durchgeführt",
        "fr": "Comment Réalisé"
      },
      "description": {
        "en": "How the procedure is performed.",
        "pt": "Como o procedimento é realizado.",
        "es": "Cómo se realiza el procedimiento.",
        "it": "Come viene eseguita la procedura.",
        "de": "Wie der Eingriff durchgeführt wird.",
        "fr": "Comment la procédure est effectuée."
      }
    },
    "preparation": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "preparation",
      "title": {
        "en": "Preparation",
        "pt": "Preparação",
        "es": "Preparación",
        "it": "Preparazione",
        "de": "Vorbereitung",
        "fr": "Préparation"
      },
      "description": {
        "en": "Typical preparation that a patient must undergo before having the procedure performed.",
        "pt": "Preparação típica que um paciente deve passar antes de realizar o procedimento.",
        "es": "Preparación típica a la que debe someterse un paciente antes de que se realice el procedimiento.",
        "it": "Preparazione tipica che un paziente deve subire prima di eseguire la procedura.",
        "de": "Typische Vorbereitung, die ein Patient vor der Durchführung des Eingriffs durchlaufen muss.",
        "fr": "Préparation typique qu'un patient doit subir avant de subir la procédure."
      },
      "pointer": {
        "target_entity": "MedicalEntity"
      }
    },
    "procedureType": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "procedureType",
      "title": {
        "en": "Procedure Type",
        "pt": "Tipo de Procedimento",
        "es": "Tipo de Procedimiento",
        "it": "Tipo di Procedura",
        "de": "Verfahrensart",
        "fr": "Type de Procédure"
      },
      "description": {
        "en": "The type of procedure, for example Surgical, Noninvasive, or Percutaneous.",
        "pt": "O tipo de procedimento, por exemplo, Cirúrgico, Não Invasivo ou Percutâneo.",
        "es": "El tipo de procedimiento, por ejemplo, Quirúrgico, No Invasivo o Percutáneo.",
        "it": "Il tipo di procedura, ad esempio Chirurgica, Non invasiva o Percutanea.",
        "de": "Die Art des Verfahrens, zum Beispiel chirurgisch, nicht-invasiv oder perkutan.",
        "fr": "Le type de procédure, par exemple chirurgicale, non invasive ou percutanée."
      },
      "pointer": {
        "target_entity": "MedicalProcedureType"
      }
    },
    "status": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "status",
      "title": {
        "en": "Status",
        "pt": "Status",
        "es": "Estado",
        "it": "Stato",
        "de": "Status",
        "fr": "Statut"
      },
      "description": {
        "en": "The status of the study (enumerated).",
        "pt": "O status do estudo (enumerado).",
        "es": "El estado del estudio (enumerado).",
        "it": "Lo stato dello studio (enumerato).",
        "de": "Der Status der Studie (aufgezählt).",
        "fr": "Le statut de l'étude (énuméré)."
      },
      "pointer": {
        "target_entity": [
          "EventStatusType",
          "MedicalStudyStatus"
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DIAGNOSTIC_PROCEDURE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DiagnosticProcedure",
  "title": {
    "en": "Diagnostic Procedure",
    "pt": "Procedimento de Diagnóstico",
    "es": "Procedimiento de Diagnóstico",
    "it": "Procedura Diagnostica",
    "de": "Diagnostisches Verfahren",
    "fr": "Procédure Diagnostique"
  },
  "description": {
    "pt": "Procedimento médico destinado a identificar, confirmar ou descartar uma doença ou condição de saúde."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalProcedure",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PALLIATIVE_PROCEDURE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PalliativeProcedure",
  "title": {
    "en": "Palliative Procedure",
    "pt": "Procedimento Paliativo",
    "es": "Procedimiento Paliativo",
    "it": "Procedura Palliativa",
    "de": "Palliativverfahren",
    "fr": "Procédure Palliative"
  },
  "description": {
    "pt": "Procedimento médico orientado para o alívio de sintomas e melhoria da qualidade de vida sem finalidade curativa."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalProcedure",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "MedicalTherapy",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SURGICAL_PROCEDURE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SurgicalProcedure",
  "title": {
    "en": "Surgical Procedure",
    "pt": "Procedimento Cirúrgico",
    "es": "Procedimiento Quirúrgico",
    "it": "Procedura Chirurgica",
    "de": "Chirurgisches Verfahren",
    "fr": "Procédure Chirurgicale"
  },
  "description": {
    "pt": "Procedimento médico que envolve intervenção cirúrgica manual ou instrumental sobre tecidos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalProcedure",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_THERAPEUTIC_PROCEDURE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "TherapeuticProcedure",
  "title": {
    "en": "Therapeutic Procedure",
    "pt": "Procedimento Terapêutico",
    "es": "Procedimiento Terapéutico",
    "it": "Procedura Terapeutica",
    "de": "Therapeutisches Verfahren",
    "fr": "Procédure Thérapeutique"
  },
  "description": {
    "pt": "Procedimento médico destinado a tratar ou curar uma doença, lesão ou condição clínica."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalProcedure",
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
            "counterpart_entity": "MedicalTherapy",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PsychologicalTreatment",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "adverseOutcome": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "adverseOutcome",
      "title": {
        "en": "Adverse Outcome",
        "pt": "Resultado Adverso",
        "es": "Resultado Adverso",
        "it": "Esito Avverso",
        "de": "Unerwünschtes Ergebnis",
        "fr": "Effet Indésirable"
      },
      "description": {
        "en": "A possible complication and/or side effect of this therapy. If it is known that an adverse outcome is serious (resulting in death, disability, or permanent damage; requiring hospitalization; or otherwise life-threatening or requiring immediate medical attention), tag it as a seriousAdverseOutcome instead.",
        "pt": "Uma possível complicação e/ou efeito colateral desta terapia. Se for conhecido que um resultado adverso é grave (resultando em morte, incapacidade ou dano permanente; exigindo hospitalização; ou de outra forma com risco de vida ou exigindo atenção médica imediata), rotule-o como um seriousAdverseOutcome.",
        "es": "Una posible complicación y/o efecto secundario de esta terapia. Si se sabe que un resultado adverso es grave (resultando en muerte, discapacidad o daño permanente; requiriendo hospitalización; o de otro modo potencialmente mortal o que requiere atención médica inmediata), etiquételo como seriousAdverseOutcome en su lugar.",
        "it": "Una possibile complicanza e/o effetto collaterale di questa terapia. Se è noto che un esito avverso è grave (causando morte, disabilità o danno permanente; che richiede ospedalizzazione; o altrimenti potenzialmente letale o che richiede attenzione medica immediata), classificarlo come seriousAdverseOutcome.",
        "de": "Eine mögliche Komplikation und/oder Nebenwirkung dieser Therapie. Wenn bekannt ist, dass ein unerwünschtes Ergebnis schwerwiegend ist (was zum Tod, zur Behinderung oder zu dauerhaften Schäden führt; einen Krankenhausaufenthalt erfordert; oder auf andere Weise lebensbedrohlich ist oder sofortige medizinische Hilfe erfordert), markieren Sie es stattdessen als seriousAdverseOutcome.",
        "fr": "Une complication possible et/ou un effet secondaire de cette thérapie. S'il est connu qu'un résultat indésirable est grave (entraînant la mort, un handicap ou des dommages permanents ; nécessitant une hospitalisation ; ou autrement potentiellement mortel ou nécessitant une attention médicale immédiate), étiquetez-le comme seriousAdverseOutcome."
      },
      "pointer": {
        "target_entity": "MedicalEntity"
      }
    },
    "doseSchedule": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "doseSchedule",
      "title": {
        "en": "Dose Schedule",
        "pt": "Esquema de Dosagem",
        "es": "Esquema de Dosis",
        "it": "Schema posologico",
        "de": "Dosierungsschema",
        "fr": "Schéma Posologique"
      },
      "description": {
        "en": "A dosing schedule for the drug for a given population, either observed, recommended, or maximum dose based on the type used.",
        "pt": "Um esquema de dosagem para o medicamento para uma dada população, observado, recomendado ou dose máxima com base no tipo utilizado.",
        "es": "Un programa de dosificación para el medicamento para una población determinada, ya sea observado, recomendado o dosis máxima según el tipo utilizado.",
        "it": "Un programma di dosaggio per il farmaco per una data popolazione, osservato, raccomandato o dose massima in base al tipo utilizzato.",
        "de": "Ein Dosierungsschema für das Medikament für eine bestimmte Population, entweder beobachtet, empfohlen oder maximale Dosis basierend auf dem verwendeten Typ.",
        "fr": "Un schéma posologique pour le médicament pour une population donnée, observé, recommandé ou dose maximale en fonction du type utilisé."
      },
      "pointer": {
        "target_entity": "DoseSchedule"
      }
    },
    "drug": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "drug",
      "title": {
        "en": "Drug",
        "pt": "Medicamento",
        "es": "Medicamento",
        "it": "Farmaco",
        "de": "Medikament",
        "fr": "Médicament"
      },
      "description": {
        "en": "Specifying a drug or medicine used in a medication procedure.",
        "pt": "Especifica um medicamento ou remédio usado num procedimento de medicação.",
        "es": "Especifica un medicamento o medicina utilizada en un procedimiento de medicación.",
        "it": "Specifica un farmaco o una medicina utilizzata in una procedura di medicazione.",
        "de": "Gibt ein Medikament oder eine Arznei an, das in einem Medikationsverfahren verwendet wird.",
        "fr": "Spécifie un médicament ou une substance utilisée dans une procédure de médication."
      },
      "pointer": {
        "target_entity": "Drug"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_THERAPY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalTherapy",
  "title": {
    "en": "Medical Therapy",
    "pt": "Terapia Médica",
    "es": "Terapia Médica",
    "it": "Terapia Medica",
    "de": "Medizinische Therapie",
    "fr": "Thérapie Médicale"
  },
  "description": {
    "pt": "Intervenção terapêutica médica destinada a tratar, controlar ou aliviar uma condição de saúde."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TherapeuticProcedure",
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
            "counterpart_entity": "OccupationalTherapy",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PalliativeProcedure",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PhysicalTherapy",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "RadiationTherapy",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "contraindication": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "contraindication",
      "title": {
        "en": "Contraindication",
        "pt": "Contraindicação",
        "es": "Contraindicación",
        "it": "Controindicazione",
        "de": "Kontraindikation",
        "fr": "Contre-indication"
      },
      "description": {
        "en": "A contraindication for this therapy.",
        "pt": "Uma contraindicação para esta terapia.",
        "es": "Una contraindicación para esta terapia.",
        "it": "Una controindicazione per questa terapia.",
        "de": "Eine Kontraindikation für diese Therapie.",
        "fr": "Une contre-indication pour cette thérapie."
      },
      "pointer": {
        "target_entity": "MedicalContraindication"
      }
    },
    "duplicateTherapy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "duplicateTherapy",
      "title": {
        "en": "Duplicate Therapy",
        "pt": "Terapia Duplicada",
        "es": "Terapia Duplicada",
        "it": "Terapia Duplicata",
        "de": "Doppeltherapie",
        "fr": "Thérapie Dupliquée"
      },
      "description": {
        "en": "A therapy that duplicates or overlaps this one.",
        "pt": "Uma terapia que duplica ou se sobrepõe a esta.",
        "es": "Una terapia que duplica o se superpone a esta.",
        "it": "Una terapia che duplica o si sovrappone a questa.",
        "de": "Eine Therapie, die diese dupliziert oder überlappt.",
        "fr": "Une thérapie qui duplique ou chevauche celle-ci."
      },
      "pointer": {
        "target_entity": "MedicalTherapy"
      }
    },
    "seriousAdverseOutcome": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "seriousAdverseOutcome",
      "title": {
        "en": "Serious Adverse Outcome",
        "pt": "Resultado Adverso Grave",
        "es": "Resultado Adverso Grave",
        "it": "Esito Avverso Grave",
        "de": "Schwerwiegendes unerwünschtes Ergebnis",
        "fr": "Effet Indésirable Grave"
      },
      "description": {
        "en": "A possible serious complication and/or serious side effect of this therapy. Serious adverse outcomes include those that are life-threatening; result in death, disability, or permanent damage; require hospitalization or prolong existing hospitalization; cause congenital anomalies or birth defects; or jeopardize the patient and may require medical or surgical intervention to prevent one of the outcomes in this definition.",
        "pt": "Uma possível complicação grave e/ou efeito colateral grave desta terapia. Os resultados adversos graves incluem aqueles que são potencialmente fatais; resultam em morte, incapacidade ou dano permanente; exigem hospitalização ou prolongam a hospitalização existente; causam anomalias congênitas ou defeitos congênitos; ou colocam o paciente em risco e podem exigir intervenção médica ou cirúrgica para prevenir um dos resultados nesta definição.",
        "es": "Una posible complicación grave y/o efecto secundario grave de esta terapia. Los resultados adversos graves incluyen aquellos que ponen en peligro la vida; resultan en muerte, discapacidad o daño permanente; requieren hospitalización o prolongan la hospitalización existente; causan anomalías congénitas o defectos de nacimiento; o ponen en peligro al paciente y pueden requerir intervención médica o quirúrgica para prevenir uno de los resultados de esta definición.",
        "it": "Una possibile complicanza grave e/o un grave effetto collaterale di questa terapia. Gli esiti avversi gravi includono quelli che mettono in pericolo la vita; causano morte, disabilità o danno permanente; richiedono ricovero ospedaliero o prolungano il ricovero esistente; causano anomalie congenite o difetti alla nascita; o mettono a rischio il paziente e possono richiedere un intervento medico o chirurgico per prevenire uno degli esiti in questa definizione.",
        "de": "Eine mögliche schwerwiegende Komplikation und/oder schwerwiegende Nebenwirkung dieser Therapie. Schwerwiegende unerwünschte Ereignisse umfassen solche, die lebensbedrohlich sind; zum Tod, zu Behinderung oder dauerhaftem Schaden führen; einen Krankenhausaufenthalt erfordern oder einen bestehenden Krankenhausaufenthalt verlängern; angeborene Anomalien oder Geburtsfehler verursachen; oder den Patienten gefährden und medizinische oder chirurgische Intervention erfordern können, um eines der Ergebnisse dieser Definition zu verhindern.",
        "fr": "Une complication grave possible et/ou un effet secondaire grave de cette thérapie. Les effets indésirables graves comprennent ceux qui mettent la vie en danger; entraînent la mort, l'invalidité ou des dommages permanents; nécessitent une hospitalisation ou prolongent une hospitalisation existante; provoquent des anomalies congénitales ou des malformations congénitales; ou mettent le patient en danger et peuvent nécessiter une intervention médicale ou chirurgicale pour prévenir l'un des résultats de cette définition."
      },
      "pointer": {
        "target_entity": "MedicalEntity"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_OCCUPATIONAL_THERAPY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "OccupationalTherapy",
  "title": {
    "en": "Occupational Therapy",
    "pt": "Terapia Ocupacional",
    "es": "Terapia Ocupacional",
    "it": "Terapia Occupazionale",
    "de": "Ergotherapie",
    "fr": "Ergothérapie"
  },
  "description": {
    "pt": "Terapia médica focada na recuperação ou adaptação da capacidade de realizar atividades do dia a dia."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalTherapy",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PHYSICAL_THERAPY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PhysicalTherapy",
  "title": {
    "en": "Physical Therapy",
    "pt": "Fisioterapia",
    "es": "Terapia Física",
    "it": "Terapia Fisica",
    "de": "Physiotherapie",
    "fr": "Physiothérapie"
  },
  "description": {
    "pt": "Terapia médica baseada em exercícios e técnicas físicas para restaurar mobilidade e função muscular."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalTherapy",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_RADIATION_THERAPY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "RadiationTherapy",
  "title": {
    "en": "Radiation Therapy",
    "pt": "Radioterapia",
    "es": "Radioterapia",
    "it": "Radioterapia",
    "de": "Strahlentherapie",
    "fr": "Radiothérapie"
  },
  "description": {
    "pt": "Terapia médica que utiliza radiação ionizante para destruir ou controlar células doentes, como tumores."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalTherapy",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_PSYCHOLOGICAL_TREATMENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PsychologicalTreatment",
  "title": {
    "en": "Psychological Treatment",
    "pt": "Tratamento Psicológico",
    "es": "Tratamiento Psicológico",
    "it": "Trattamento Psicologico",
    "de": "Psychologische Behandlung",
    "fr": "Traitement Psychologique"
  },
  "description": {
    "pt": "Tratamento terapêutico focado na saúde mental, emoções e comportamento."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "TherapeuticProcedure",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_RISK_ESTIMATOR_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalRiskEstimator",
  "title": {
    "en": "Medical Risk Estimator",
    "pt": "Estimador de Risco Médico",
    "es": "Estimador de Riesgo Médico",
    "it": "Estimatore di Rischio Medico",
    "de": "Medizinischer Risikokalkulator",
    "fr": "Estimateur de Risque Médical"
  },
  "description": {
    "pt": "Método ou instrumento utilizado para estimar a probabilidade de ocorrência de um desfecho clínico."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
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
            "counterpart_entity": "MedicalRiskCalculator",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalRiskScore",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "estimatesRiskOf": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "estimatesRiskOf",
      "title": {
        "en": "Estimates Risk Of",
        "pt": "Estima o Risco de",
        "es": "Estima el Riesgo de",
        "it": "Stima il Rischio di",
        "de": "Schätzt das Risiko von",
        "fr": "Estime le Risque de"
      },
      "description": {
        "en": "The condition, complication, or symptom whose risk is being estimated.",
        "pt": "A condição, complicação ou sintoma cujo risco está sendo estimado.",
        "es": "La condición, complicación o síntoma cuyo riesgo se está estimando.",
        "it": "La condizione, complicanza o sintomo il cui rischio viene stimato.",
        "de": "Die Erkrankung, Komplikation oder das Symptom, deren Risiko geschätzt wird.",
        "fr": "La condition, la complication ou le symptôme dont le risque est estimé."
      },
      "pointer": {
        "target_entity": "MedicalEntity"
      }
    },
    "includedRiskFactor": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "includedRiskFactor",
      "title": {
        "en": "Included Risk Factor",
        "pt": "Fator de Risco Incluído",
        "es": "Factor de Riesgo Incluido",
        "it": "Fattore di Rischio Incluso",
        "de": "Inkludierter Risikofaktor",
        "fr": "Facteur de Risque Inclus"
      },
      "description": {
        "en": "A modifiable or non-modifiable risk factor included in the calculation, e.g. age, coexisting condition.",
        "pt": "Um fator de risco modificável ou não modificável incluído no cálculo, por exemplo, idade, condição coexistente.",
        "es": "Un factor de riesgo modificable o no modificable incluido en el cálculo, p. Ej. edad, condición coexistente.",
        "it": "Un fattore di rischio modificabile o non modificabile incluso nel calcolo, ad esempio età, condizione coesistente.",
        "de": "Ein modifizierbarer oder nicht modifizierbarer Risikofaktor, der in die Berechnung einbezogen wird, z. B. Alter, Begleiterkrankung.",
        "fr": "Un facteur de risque modifiable ou non modifiable inclus dans le calcul, par exemple l'âge, une condition coexistante."
      },
      "pointer": {
        "target_entity": "MedicalRiskFactor"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_RISK_CALCULATOR_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalRiskCalculator",
  "title": {
    "en": "Medical Risk Calculator",
    "pt": "Calculadora de Risco Médico",
    "es": "Calculadora de Riesgo Médico",
    "it": "Calcolatore di Rischio Medico",
    "de": "Medizinischer Risikokalkulator",
    "fr": "Calculateur de Risque Médical"
  },
  "description": {
    "pt": "Ferramenta ou fórmula clínica usada para calcular o risco de um paciente desenvolver determinada condição."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalRiskEstimator",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_RISK_SCORE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalRiskScore",
  "title": {
    "en": "Medical Risk Score",
    "pt": "Pontuação de Risco Médico",
    "es": "Puntuación de Riesgo Médico",
    "it": "Punteggio di Rischio Medico",
    "de": "Medizinischer Risikowert",
    "fr": "Score de Risque Médical"
  },
  "description": {
    "pt": "Pontuação numérica obtida a partir de variáveis clínicas para estratificar o risco médico de um paciente."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalRiskEstimator",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "algorithm": {
      "attribute_kind": [
        "text"
      ],
      "name": "algorithm",
      "title": {
        "en": "Algorithm",
        "pt": "Algoritmo",
        "es": "Algoritmo",
        "it": "Algoritmo",
        "de": "Algorithmus",
        "fr": "Algorithme"
      },
      "description": {
        "en": "The algorithm or rules to follow to compute the score.",
        "pt": "O algoritmo ou regras a seguir para calcular o score.",
        "es": "El algoritmo o reglas a seguir para calcular la puntuación.",
        "it": "L'algoritmo o le regole da seguire per calcolare il punteggio.",
        "de": "Der Algorithmus oder die Regeln, die zur Berechnung des Scores befolgt werden müssen.",
        "fr": "L'algorithme ou les règles à suivre pour calculer le score."
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_RISK_FACTOR_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalRiskFactor",
  "title": {
    "en": "Medical Risk Factor",
    "pt": "Fator de Risco Médico",
    "es": "Factor de Riesgo Médico",
    "it": "Fattore di Rischio Medico",
    "de": "Medizinischer Risikofaktor",
    "fr": "Facteur de Risque Médical"
  },
  "description": {
    "pt": "Característica, exposição ou comportamento associado a um aumento da probabilidade de desenvolver uma doença."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "increasesRiskOf": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "increasesRiskOf",
      "title": {
        "en": "Increases Risk Of",
        "pt": "Aumenta o Risco de",
        "es": "Aumenta el Riesgo de",
        "it": "Aumenta il Rischio di",
        "de": "Erhöht das Risiko von",
        "fr": "Augmente le Risque de"
      },
      "description": {
        "en": "The condition, complication, etc. influenced by this factor.",
        "pt": "A condição, complicação, etc. influenciada por este fator.",
        "es": "La condición, complicación, etc. influenciada por este factor.",
        "it": "La condizione, complicazione, ecc. influenzata da questo fattore.",
        "de": "Die Erkrankung, Komplikation usw., die durch diesen Faktor beeinflusst wird.",
        "fr": "La condition, la complication, etc. influencée par ce facteur."
      },
      "pointer": {
        "target_entity": "MedicalEntity"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_STUDY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalStudy",
  "title": {
    "en": "Medical Study",
    "pt": "Estudo Médico",
    "es": "Estudio Médico",
    "it": "Studio Medico",
    "de": "Medizinische Studie",
    "fr": "Étude Médicale"
  },
  "description": {
    "pt": "Estudo científico concebido para investigar questões relacionadas com a medicina e a saúde."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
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
            "counterpart_entity": "MedicalObservationalStudy",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalTrial",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "healthCondition": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "healthCondition",
      "title": {
        "en": "Health Condition",
        "pt": "Condição de Saúde",
        "es": "Condición de salud",
        "it": "Condizione di salute",
        "de": "Gesundheitszustand",
        "fr": "État de santé"
      },
      "description": {
        "en": "Specifying the health condition(s) of a patient, medical study, or other target audience.",
        "pt": "Especifica a(s) condição(ões) de saúde de um paciente, estudo médico ou outro público-alvo.",
        "es": "Especifica la(s) condición(es) de salud de un paciente, estudio médico u otro público objetivo.",
        "it": "Specifica la(e) condizione(i) di salute di un paziente, di uno studio medico o di un altro pubblico di riferimento.",
        "de": "Beschreibt den Gesundheitszustand(e) eines Patienten, einer medizinischen Studie oder einer anderen Zielgruppe.",
        "fr": "Spécifie la/les condition(s) de santé d'un patient, d'une étude médicale ou d'un autre public cible."
      },
      "pointer": {
        "target_entity": "MedicalCondition"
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
    "status": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "status",
      "title": {
        "en": "Status",
        "pt": "Status",
        "es": "Estado",
        "it": "Stato",
        "de": "Status",
        "fr": "Statut"
      },
      "description": {
        "en": "The status of the study (enumerated).",
        "pt": "O status do estudo (enumerado).",
        "es": "El estado del estudio (enumerado).",
        "it": "Lo stato dello studio (enumerato).",
        "de": "Der Status der Studie (aufgezählt).",
        "fr": "Le statut de l'étude (énuméré)."
      },
      "pointer": {
        "target_entity": [
          "EventStatusType",
          "MedicalStudyStatus"
        ]
      }
    },
    "studyLocation": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "studyLocation",
      "title": {
        "en": "Study Location",
        "pt": "Localização do Estudo",
        "es": "Ubicación del Estudio",
        "it": "Località dello Studio",
        "de": "Studienort",
        "fr": "Lieu de l'Étude"
      },
      "description": {
        "en": "The location in which the study is taking/took place.",
        "pt": "A localização em que o estudo está / ocorreu.",
        "es": "La ubicación en la que se está realizando / se realizó el estudio.",
        "it": "La posizione in cui lo studio sta / ha avuto luogo.",
        "de": "Der Ort, an dem die Studie stattfindet/stattgefunden hat.",
        "fr": "Le lieu où l'étude se déroule/s'est déroulée."
      },
      "pointer": {
        "target_entity": "AdministrativeArea"
      }
    },
    "studySubject": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "studySubject",
      "title": {
        "en": "Study Subject",
        "pt": "Assunto do Estudo",
        "es": "Sujeto de Estudio",
        "it": "Soggetto di Studio",
        "de": "Studienfach",
        "fr": "Sujet de l'Étude"
      },
      "description": {
        "en": "A subject of the study, i.e. one of the medical conditions, therapies, devices, drugs, etc. investigated by the study.",
        "pt": "Um assunto do estudo, ou seja, uma das condições médicas, terapias, dispositivos, medicamentos, etc. investigados pelo estudo.",
        "es": "Un sujeto del estudio, es decir, una de las condiciones médicas, terapias, dispositivos, medicamentos, etc. investigados por el estudio.",
        "it": "Un soggetto dello studio, ovvero una delle condizioni mediche, terapie, dispositivi, farmaci, ecc. indagati dallo studio.",
        "de": "Ein Thema der Studie, d.h. eine der medizinischen Bedingungen, Therapien, Geräte, Medikamente usw., die von der Studie untersucht wurden.",
        "fr": "Un sujet de l'étude, c'est-à-dire l'une des conditions médicales, thérapies, dispositifs, médicaments, etc. étudiés par l'étude."
      },
      "pointer": {
        "target_entity": "MedicalEntity"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_OBSERVATIONAL_STUDY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalObservationalStudy",
  "title": {
    "en": "Medical Observational Study",
    "pt": "Estudo Observacional Médico",
    "es": "Estudio Observacional Médico",
    "it": "Studio Osservazionale Medico",
    "de": "Medizinische Beobachtungsstudie",
    "fr": "Étude Observationnelle Médicale"
  },
  "description": {
    "pt": "Estudo clínico em que os investigadores observam resultados sem intervir diretamente na atribuição de tratamentos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalStudy",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "studyDesign": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "studyDesign",
      "title": {
        "en": "Study Design",
        "pt": "Desenho do Estudo",
        "es": "Diseño del Estudio",
        "it": "Disegno dello Studio",
        "de": "Studiendesign",
        "fr": "Conception de l'étude"
      },
      "description": {
        "en": "Specifics about the observational study design (enumerated).",
        "pt": "Detalhes sobre o desenho do estudo observacional (enumerado).",
        "es": "Detalles sobre el diseño del estudio observacional (enumerado).",
        "it": "Specifiche sul disegno dello studio osservazionale (enumerato).",
        "de": "Besonderheiten zum Beobachtungsstudiendesign (aufgezählt).",
        "fr": "Spécificités concernant la conception de l'étude observationnelle (énumérées)."
      },
      "pointer": {
        "target_entity": "MedicalObservationalStudyDesign"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_TRIAL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalTrial",
  "title": {
    "en": "Medical Trial",
    "pt": "Ensaio Médico",
    "es": "Ensayo Médico",
    "it": "Studio Medico",
    "de": "Medizinische Studie",
    "fr": "Essai Médical"
  },
  "description": {
    "pt": "Ensaio clínico controlado para avaliar a segurança e eficácia de intervenções médicas em participantes."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalStudy",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "trialDesign": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "trialDesign",
      "title": {
        "en": "Trial Design",
        "pt": "Desenho do Ensaio",
        "es": "Diseño del Ensayo",
        "it": "Disegno del Trial",
        "de": "Studiendesign",
        "fr": "Conception de l'essai"
      },
      "description": {
        "en": "Specifics about the trial design (enumerated).",
        "pt": "Detalhes sobre o desenho do ensaio (enumerado).",
        "es": "Detalles sobre el diseño del ensayo (enumerado).",
        "it": "Specifiche sul disegno del trial (enumerato).",
        "de": "Besonderheiten zum Studiendesign (aufgezählt).",
        "fr": "Spécificités concernant la conception de l'essai (énumérées)."
      },
      "pointer": {
        "target_entity": "MedicalTrialDesign"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_TEST_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalTest",
  "title": {
    "en": "Medical Test",
    "pt": "Exame Médico",
    "es": "Prueba Médica",
    "it": "Test Medico",
    "de": "Medizinischer Test",
    "fr": "Test Médical"
  },
  "description": {
    "pt": "Exame ou análise clínica efetuada para avaliar o estado de saúde ou detetar anomalias."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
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
            "counterpart_entity": "BloodTest",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "ImagingTest",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "MedicalTestPanel",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "PathologyTest",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "affectedBy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "affectedBy",
      "title": {
        "en": "Affected By",
        "pt": "Afetado por",
        "es": "Afectado Por",
        "it": "Influenzato Da",
        "de": "Betroffen von",
        "fr": "Affecté par"
      },
      "description": {
        "en": "Drugs that affect the test's results.",
        "pt": "Medicamentos que afetam os resultados do teste.",
        "es": "Medicamentos que afectan los resultados de la prueba.",
        "it": "Farmaci che influenzano i risultati del test.",
        "de": "Medikamente, die die Testergebnisse beeinflussen.",
        "fr": "Médicaments qui affectent les résultats du test."
      },
      "pointer": {
        "target_entity": "Drug"
      }
    },
    "normalRange": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "normalRange",
      "title": {
        "en": "Normal Range",
        "pt": "Faixa Normal",
        "es": "Rango Normal",
        "it": "Range Normale",
        "de": "Normalbereich",
        "fr": "Plage normale"
      },
      "description": {
        "en": "Range of acceptable values for a typical patient, when applicable.",
        "pt": "Faixa de valores aceitáveis para um paciente típico, quando aplicável.",
        "es": "Rango de valores aceptables para un paciente típico, cuando sea aplicable.",
        "it": "Intervallo di valori accettabili per un paziente tipico, se applicabile.",
        "de": "Bereich akzeptabler Werte für einen typischen Patienten, falls zutreffend.",
        "fr": "Plage de valeurs acceptables pour un patient typique, le cas échéant."
      },
      "pointer": {
        "target_entity": "MedicalEnumeration"
      }
    },
    "signDetected": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "signDetected",
      "title": {
        "en": "Sign Detected",
        "pt": "Sinal Detectado",
        "es": "Signo Detectado",
        "it": "Segno Rilevato",
        "de": "Anzeichen erkannt",
        "fr": "Signe détecté"
      },
      "description": {
        "en": "A sign detected by the test.",
        "pt": "Um sinal detectado pelo teste.",
        "es": "Un signo detectado por la prueba.",
        "it": "Un segno rilevato dal test.",
        "de": "Ein Zeichen, das durch den Test erkannt wurde.",
        "fr": "Un signe détecté par le test."
      },
      "pointer": {
        "target_entity": "MedicalSign"
      }
    },
    "usedToDiagnose": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "usedToDiagnose",
      "title": {
        "en": "Used To Diagnose",
        "pt": "Usado para Diagnosticar",
        "es": "Usado Para Diagnosticar",
        "it": "Usato Per Diagnosticare",
        "de": "Wird verwendet, um zu diagnostizieren",
        "fr": "Utilisé pour diagnostiquer"
      },
      "description": {
        "en": "A condition the test is used to diagnose.",
        "pt": "Uma condição que o teste é usado para diagnosticar.",
        "es": "Una condición que la prueba se usa para diagnosticar.",
        "it": "Una condizione che il test viene utilizzato per diagnosticare.",
        "de": "Eine Erkrankung, die der Test zur Diagnose verwendet wird.",
        "fr": "Une condition que le test est utilisé pour diagnostiquer."
      },
      "pointer": {
        "target_entity": "MedicalCondition"
      }
    },
    "usesDevice": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "usesDevice",
      "title": {
        "en": "Uses Device",
        "pt": "Usa Dispositivo",
        "es": "Utiliza Dispositivo",
        "it": "Utilizza Dispositivo",
        "de": "Verwendet Gerät",
        "fr": "Utilise l'appareil"
      },
      "description": {
        "en": "Device used to perform the test.",
        "pt": "Dispositivo usado para realizar o teste.",
        "es": "Dispositivo utilizado para realizar la prueba.",
        "it": "Dispositivo utilizzato per eseguire il test.",
        "de": "Gerät zur Durchführung des Tests.",
        "fr": "Dispositif utilisé pour effectuer le test."
      },
      "pointer": {
        "target_entity": "MedicalDevice"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_BLOOD_TEST_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "BloodTest",
  "title": {
    "en": "Blood Test",
    "pt": "Exame de Sangue",
    "es": "Análisis de Sangre",
    "it": "Esame del Sangue",
    "de": "Bluttest",
    "fr": "Analyse de Sang"
  },
  "description": {
    "pt": "Exame médico realizado através da análise de uma amostra de sangue."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalTest",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_IMAGING_TEST_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "ImagingTest",
  "title": {
    "en": "Imaging Test",
    "pt": "Teste de Imagem",
    "es": "Prueba de Imagen",
    "it": "Test di Imaging",
    "de": "Bildgebendes Verfahren",
    "fr": "Test d'Imagerie"
  },
  "description": {
    "pt": "Exame médico que recorre a técnicas de imagiologia, como radiografia, ecografia ou ressonância magnética."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalTest",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "imagingTechnique": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "imagingTechnique",
      "title": {
        "en": "Imaging Technique",
        "pt": "Técnica de Imagem",
        "es": "Técnica de Imagen",
        "it": "Tecnica di Imaging",
        "de": "Bildgebungstechnik",
        "fr": "Technique d'imagerie"
      },
      "description": {
        "en": "Imaging technique used.",
        "pt": "Técnica de imagem usada.",
        "es": "Técnica de imagen utilizada.",
        "it": "Tecnica di imaging utilizzata.",
        "de": "Verwendete Bildgebungstechnik.",
        "fr": "Technique d'imagerie utilisée."
      },
      "pointer": {
        "target_entity": "MedicalImagingTechnique"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_MEDICAL_TEST_PANEL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "MedicalTestPanel",
  "title": {
    "en": "Medical Test Panel",
    "pt": "Painel de Exames Médicos",
    "es": "Panel de Pruebas Médicas",
    "it": "Pannello di Test Medici",
    "de": "Medizinisches Testpanel",
    "fr": "Panel de Tests Médicaux"
  },
  "description": {
    "pt": "Conjunto de exames médicos realizados em simultâneo sobre uma ou mais amostras."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalTest",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "subTest": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "subTest",
      "title": {
        "en": "Sub Test",
        "pt": "Subteste",
        "es": "Subprueba",
        "it": "Sotto-Test",
        "de": "Untertest",
        "fr": "Sous-test"
      },
      "description": {
        "en": "A component test of the panel.",
        "pt": "Um teste componente do painel.",
        "es": "Una prueba componente del panel.",
        "it": "Un test componente del pannello.",
        "de": "Ein Komponententest des Panels.",
        "fr": "Un test composant du panneau."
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

export const SCHEMA_PATHOLOGY_TEST_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "PathologyTest",
  "title": {
    "en": "Pathology Test",
    "pt": "Teste de Patologia",
    "es": "Prueba de Patología",
    "it": "Test di Patologia",
    "de": "Pathologischer Test",
    "fr": "Test de Pathologie"
  },
  "description": {
    "pt": "Exame laboratorial que analisa amostras de tecidos, células ou fluidos corporais para fins diagnósticos."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalTest",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "tissueSample": {
      "attribute_kind": [
        "text"
      ],
      "name": "tissueSample",
      "title": {
        "en": "Tissue Sample",
        "pt": "Amostra de Tecido",
        "es": "Muestra de Tejido",
        "it": "Campione di Tessuto",
        "de": "Gewebeprobe",
        "fr": "Échantillon de tissu"
      },
      "description": {
        "en": "The type of tissue sample required for the test.",
        "pt": "O tipo de amostra de tecido necessária para o teste.",
        "es": "El tipo de muestra de tejido requerida para la prueba.",
        "it": "Il tipo di campione di tessuto richiesto per il test.",
        "de": "Die Art der für den Test erforderlichen Gewebeprobe.",
        "fr": "Le type d'échantillon de tissu requis pour le test."
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SUBSTANCE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Substance",
  "title": {
    "en": "Substance",
    "pt": "Substância",
    "es": "Sustancia",
    "it": "Sostanza",
    "de": "Substanz",
    "fr": "Substance"
  },
  "description": {
    "pt": "Qualquer matéria ou composto de composição definida relevante no contexto médico ou farmacêutico."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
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
            "counterpart_entity": "DietarySupplement",
            "counterpart_association_att": "is_a"
          },
          {
            "counterpart_entity": "Drug",
            "counterpart_association_att": "is_a"
          }
        ]
      }
    },
    "activeIngredient": {
      "attribute_kind": [
        "text"
      ],
      "name": "activeIngredient",
      "title": {
        "en": "Active Ingredient",
        "pt": "Princípio Ativo",
        "es": "Principio Activo",
        "it": "Principio Attivo",
        "de": "Wirkstoff",
        "fr": "Principe Actif"
      },
      "description": {
        "en": "An active ingredient, typically chemical compounds and/or biologic substances.",
        "pt": "Um ingrediente ativo, tipicamente compostos químicos e/ou substâncias biológicas.",
        "es": "Un ingrediente activo, típicamente compuestos químicos y / o sustancias biológicas.",
        "it": "Un principio attivo, solitamente composti chimici e/o sostanze biologiche.",
        "de": "Ein Wirkstoff, in der Regel chemische Verbindungen und/oder biologische Substanzen.",
        "fr": "Un ingrédient actif, typiquement des composés chimiques et/ou des substances biologiques."
      }
    },
    "maximumIntake": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "maximumIntake",
      "title": {
        "en": "Maximum Intake",
        "pt": "Ingestão Máxima",
        "es": "Ingesta Máxima",
        "it": "Assunzione Massima",
        "de": "Maximale Aufnahme",
        "fr": "Apport Maximum"
      },
      "description": {
        "en": "Recommended intake of this supplement for a given population as defined by a specific recommending authority.",
        "pt": "Ingestão recomendada deste suplemento para uma dada população, conforme definido por uma autoridade de recomendação específica.",
        "es": "Ingesta recomendada de este suplemento para una población determinada, según lo definido por una autoridad de recomendación específica.",
        "it": "Assunzione raccomandata di questo integratore per una data popolazione come definita da una specifica autorità di raccomandazione.",
        "de": "Empfohlene Einnahme dieses Nahrungsergänzungsmittels für eine bestimmte Bevölkerungsgruppe, wie von einer bestimmten empfehlenden Behörde definiert.",
        "fr": "Apport recommandé de ce supplément pour une population donnée, tel que défini par une autorité de recommandation spécifique."
      },
      "pointer": {
        "target_entity": "MaximumDoseSchedule"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DIETARY_SUPPLEMENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "DietarySupplement",
  "title": {
    "en": "Dietary Supplement",
    "pt": "Suplemento Dietético",
    "es": "Suplemento Dietético",
    "it": "Integratore Alimentare",
    "de": "Nahrungsergänzungsmittel",
    "fr": "Complément Alimentaire"
  },
  "description": {
    "pt": "Produto ingerido por via oral com ingredientes destinados a complementar a alimentação."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Substance",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "Product",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "activeIngredient": {
      "attribute_kind": [
        "text"
      ],
      "name": "activeIngredient",
      "title": {
        "en": "Active Ingredient",
        "pt": "Princípio Ativo",
        "es": "Principio Activo",
        "it": "Principio Attivo",
        "de": "Wirkstoff",
        "fr": "Principe Actif"
      },
      "description": {
        "en": "An active ingredient, typically chemical compounds and/or biologic substances.",
        "pt": "Um ingrediente ativo, tipicamente compostos químicos e/ou substâncias biológicas.",
        "es": "Un ingrediente activo, típicamente compuestos químicos y / o sustancias biológicas.",
        "it": "Un principio attivo, solitamente composti chimici e/o sostanze biologiche.",
        "de": "Ein Wirkstoff, in der Regel chemische Verbindungen und/oder biologische Substanzen.",
        "fr": "Un ingrédient actif, typiquement des composés chimiques et/ou des substances biologiques."
      }
    },
    "isProprietary": {
      "attribute_kind": [
        "checkbox"
      ],
      "name": "isProprietary",
      "title": {
        "en": "Is Proprietary",
        "pt": "É Proprietário",
        "es": "Es Propietario",
        "it": "È Proprietario",
        "de": "Ist Eigentum",
        "fr": "Est propriétaire"
      },
      "description": {
        "en": "True if this item's name is a proprietary/brand name (vs. generic name).",
        "pt": "Verdadeiro se o nome deste item for um nome proprietário/marca (vs. nome genérico).",
        "es": "Verdadero si el nombre de este artículo es un nombre propietario/marca (vs. nombre genérico).",
        "it": "Vero se il nome di questo articolo è un nome proprietario/marchio (vs. nome generico).",
        "de": "True, wenn der Name dieses Elements ein geschützter Name/Markenname ist (vs. generischer Name).",
        "fr": "Vrai si le nom de cet article est un nom propriétaire/de marque (vs nom générique)."
      }
    },
    "mechanismOfAction": {
      "attribute_kind": [
        "text"
      ],
      "name": "mechanismOfAction",
      "title": {
        "en": "Mechanism Of Action",
        "pt": "Mecanismo de Ação",
        "es": "Mecanismo de Acción",
        "it": "Meccanismo d'Azione",
        "de": "Wirkmechanismus",
        "fr": "Mécanisme d'action"
      },
      "description": {
        "en": "The specific biochemical interaction through which this drug or supplement produces its pharmacological effect.",
        "pt": "A interação bioquímica específica através da qual este medicamento ou suplemento produz o seu efeito farmacológico.",
        "es": "La interacción bioquímica específica a través de la cual este medicamento o suplemento produce su efecto farmacológico.",
        "it": "L'interazione biochimica specifica attraverso la quale questo farmaco o integratore produce il suo effetto farmacologico.",
        "de": "Die spezifische biochemische Interaktion, durch die dieses Medikament oder Nahrungsergänzungsmittel seine pharmakologische Wirkung entfaltet.",
        "fr": "L'interaction biochimique spécifique par laquelle ce médicament ou supplément produit son effet pharmacologique."
      }
    },
    "nonProprietaryName": {
      "attribute_kind": [
        "text"
      ],
      "name": "nonProprietaryName",
      "title": {
        "en": "Non Proprietary Name",
        "pt": "Nome Não Proprietário",
        "es": "Nombre no propietario",
        "it": "Nome non proprietario",
        "de": "Nicht proprietärer Name",
        "fr": "Nom non propriétaire"
      },
      "description": {
        "en": "The generic name of this drug or supplement.",
        "pt": "O nome genérico deste medicamento ou suplemento.",
        "es": "El nombre genérico de este medicamento o suplemento.",
        "it": "Il nome generico di questo farmaco o integratore.",
        "de": "Der generische Name dieses Medikaments oder Nahrungsergänzungsmittels.",
        "fr": "Le nom générique de ce médicament ou supplément."
      }
    },
    "proprietaryName": {
      "attribute_kind": [
        "text"
      ],
      "name": "proprietaryName",
      "title": {
        "en": "Proprietary Name",
        "pt": "Nome Proprietário",
        "es": "Nombre Propietario",
        "it": "Nome Proprietario",
        "de": "Eigenname",
        "fr": "Nom de marque"
      },
      "description": {
        "en": "Proprietary name given to the diet plan, typically by its originator or creator.",
        "pt": "Nome proprietário dado ao plano de dieta, tipicamente por seu originador ou criador.",
        "es": "Nombre propietario dado al plan de dieta, típicamente por su originador o creador.",
        "it": "Nome proprietario dato al piano alimentare, tipicamente dal suo originatore o creatore.",
        "de": "Eigenname des Diätplans, typischerweise von seinem Urheber oder Ersteller.",
        "fr": "Nom propriétaire donné au plan de régime, typiquement par son créateur ou son auteur."
      }
    },
    "safetyConsideration": {
      "attribute_kind": [
        "text"
      ],
      "name": "safetyConsideration",
      "title": {
        "en": "Safety Consideration",
        "pt": "Consideração de Segurança",
        "es": "Consideración de Seguridad",
        "it": "Considerazione sulla Sicurezza",
        "de": "Sicherheitsbedenken",
        "fr": "Considération de sécurité"
      },
      "description": {
        "en": "Any potential safety concern associated with the supplement. May include interactions with other drugs and foods, pregnancy, breastfeeding, known adverse reactions, and documented efficacy of the supplement.",
        "pt": "Qualquer preocupação potencial de segurança associada ao suplemento. Pode incluir interações com outros medicamentos e alimentos, gravidez, amamentação, reações adversas conhecidas e eficácia documentada do suplemento.",
        "es": "Cualquier posible preocupación de seguridad asociada con el suplemento. Puede incluir interacciones con otros medicamentos y alimentos, embarazo, lactancia, reacciones adversas conocidas y eficacia documentada del suplemento.",
        "it": "Qualsiasi potenziale preoccupazione di sicurezza associata all'integratore. Può includere interazioni con altri farmaci e alimenti, gravidanza, allattamento, reazioni avverse note ed efficacia documentata dell'integratore.",
        "de": "Alle potenziellen Sicherheitsbedenken im Zusammenhang mit dem Nahrungsergänzungsmittel. Kann Wechselwirkungen mit anderen Medikamenten und Lebensmitteln, Schwangerschaft, Stillzeit, bekannte Nebenwirkungen und die dokumentierte Wirksamkeit des Nahrungsergänzungsmittels umfassen.",
        "fr": "Toute préoccupation potentielle en matière de sécurité associée au supplément. Peut inclure des interactions avec d'autres médicaments et aliments, la grossesse, l'allaitement, les réactions indésirables connues et l'efficacité documentée du supplément."
      }
    },
    "targetPopulation": {
      "attribute_kind": [
        "text"
      ],
      "name": "targetPopulation",
      "title": {
        "en": "Target Population",
        "pt": "População Alvo",
        "es": "Población Objetivo",
        "it": "Popolazione Target",
        "de": "Zielgruppe",
        "fr": "Population Cible"
      },
      "description": {
        "en": "Characteristics of the population for which this is intended, or which typically uses it, e.g. 'adults'.",
        "pt": "Características da população para a qual ele é destinado, ou que o utiliza tipicamente, por exemplo, 'adultos'.",
        "es": "Características de la población a la que está destinado, o que lo utiliza típicamente, por ejemplo, 'adultos'.",
        "it": "Caratteristiche della popolazione a cui è destinato, o che lo utilizza tipicamente, ad esempio 'adulti'.",
        "de": "Merkmale der Bevölkerung, für die es bestimmt ist oder die es typischerweise verwendet, z. B. 'Erwachsene'.",
        "fr": "Caractéristiques de la population à laquelle il est destiné, ou qui l'utilise typiquement, par exemple 'adultes'."
      }
    },
    "legalStatus": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "legalStatus",
      "title": {
        "en": "Legal Status",
        "pt": "Status Legal",
        "es": "Estado Legal",
        "it": "Stato Legale",
        "de": "Rechtsstatus",
        "fr": "Statut légal"
      },
      "description": {
        "en": "The drug or supplement's legal status, including any controlled substance schedules that apply.",
        "pt": "O status legal do medicamento ou suplemento, incluindo quaisquer tabelas de substâncias controladas que se apliquem.",
        "es": "El estado legal del medicamento o suplemento, incluyendo cualquier lista de sustancias controladas que se aplique.",
        "it": "Lo stato legale del farmaco o del supplemento, comprese le tabelle delle sostanze controllate applicabili.",
        "de": "Der rechtliche Status des Medikaments oder Supplements, einschließlich der geltenden Betäubungsmittelvorschriften.",
        "fr": "Le statut légal du médicament ou du supplément, y compris les listes de substances contrôlées applicables."
      },
      "pointer": {
        "target_entity": [
          "DrugLegalStatus",
          "MedicalEnumeration"
        ]
      }
    },
    "maximumIntake": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "maximumIntake",
      "title": {
        "en": "Maximum Intake",
        "pt": "Ingestão Máxima",
        "es": "Ingesta Máxima",
        "it": "Assunzione Massima",
        "de": "Maximale Aufnahme",
        "fr": "Apport Maximum"
      },
      "description": {
        "en": "Recommended intake of this supplement for a given population as defined by a specific recommending authority.",
        "pt": "Ingestão recomendada deste suplemento para uma dada população, conforme definido por uma autoridade de recomendação específica.",
        "es": "Ingesta recomendada de este suplemento para una población determinada, según lo definido por una autoridad de recomendación específica.",
        "it": "Assunzione raccomandata di questo integratore per una data popolazione come definita da una specifica autorità di raccomandazione.",
        "de": "Empfohlene Einnahme dieses Nahrungsergänzungsmittels für eine bestimmte Bevölkerungsgruppe, wie von einer bestimmten empfehlenden Behörde definiert.",
        "fr": "Apport recommandé de ce supplément pour une population donnée, tel que défini par une autorité de recommandation spécifique."
      },
      "pointer": {
        "target_entity": "MaximumDoseSchedule"
      }
    },
    "recommendedIntake": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "recommendedIntake",
      "title": {
        "en": "Recommended Intake",
        "pt": "Ingestão Recomendada",
        "es": "Ingesta Recomendada",
        "it": "Assunzione Raccomandata",
        "de": "Empfohlene Aufnahme",
        "fr": "Apport recommandé"
      },
      "description": {
        "en": "Recommended intake of this supplement for a given population as defined by a specific recommending authority.",
        "pt": "Ingestão recomendada deste suplemento para uma determinada população, conforme definido por uma autoridade recomendadora específica.",
        "es": "Ingesta recomendada de este suplemento para una población dada según lo definido por una autoridad recomendadora específica.",
        "it": "Assunzione raccomandata di questo integratore per una determinata popolazione, come definito da una specifica autorità di raccomandazione.",
        "de": "Empfohlene Einnahme dieses Nahrungsergänzungsmittels für eine bestimmte Bevölkerung, wie von einer spezifischen Empfehlungsbehörde definiert.",
        "fr": "Apport recommandé de ce supplément pour une population donnée tel que défini par une autorité de recommandation spécifique."
      },
      "pointer": {
        "target_entity": "RecommendedDoseSchedule"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_DRUG_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Drug",
  "title": {
    "en": "Drug",
    "pt": "Medicamento",
    "es": "Medicamento",
    "it": "Farmaco",
    "de": "Medikament",
    "fr": "Médicament"
  },
  "description": {
    "pt": "Substância química ou biológica utilizada na prevenção, diagnóstico, tratamento ou alívio de doenças."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Substance",
            "counterpart_association_att": "can_be"
          },
          {
            "counterpart_entity": "Product",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "activeIngredient": {
      "attribute_kind": [
        "text"
      ],
      "name": "activeIngredient",
      "title": {
        "en": "Active Ingredient",
        "pt": "Princípio Ativo",
        "es": "Principio Activo",
        "it": "Principio Attivo",
        "de": "Wirkstoff",
        "fr": "Principe Actif"
      },
      "description": {
        "en": "An active ingredient, typically chemical compounds and/or biologic substances.",
        "pt": "Um ingrediente ativo, tipicamente compostos químicos e/ou substâncias biológicas.",
        "es": "Un ingrediente activo, típicamente compuestos químicos y / o sustancias biológicas.",
        "it": "Un principio attivo, solitamente composti chimici e/o sostanze biologiche.",
        "de": "Ein Wirkstoff, in der Regel chemische Verbindungen und/oder biologische Substanzen.",
        "fr": "Un ingrédient actif, typiquement des composés chimiques et/ou des substances biologiques."
      }
    },
    "administrationRoute": {
      "attribute_kind": [
        "text"
      ],
      "name": "administrationRoute",
      "title": {
        "en": "Administration Route",
        "pt": "Via de Administração",
        "es": "Vía de Administración",
        "it": "Via di Somministrazione",
        "de": "Verabreichungsroute",
        "fr": "Voie d'administration"
      },
      "description": {
        "en": "A route by which this drug may be administered, e.g. 'oral'.",
        "pt": "Uma via pela qual este medicamento pode ser administrado, por exemplo, 'oral'.",
        "es": "Una vía por la cual se puede administrar este fármaco, por ejemplo, 'oral'.",
        "it": "Una via attraverso la quale questo farmaco può essere somministrato, ad esempio 'orale'.",
        "de": "Eine Route, über die dieses Medikament verabreicht werden kann, z.B. 'oral'.",
        "fr": "Une voie par laquelle ce médicament peut être administré, par exemple 'orale'."
      }
    },
    "alcoholWarning": {
      "attribute_kind": [
        "text"
      ],
      "name": "alcoholWarning",
      "title": {
        "en": "Alcohol Warning",
        "pt": "Aviso sobre Álcool",
        "es": "Advertencia sobre el Alcohol",
        "it": "Avvertenza sull'Alcol",
        "de": "Alkoholwarnung",
        "fr": "Avertissement alcool"
      },
      "description": {
        "en": "Any precaution, guidance, contraindication, etc. related to consumption of alcohol while taking this drug.",
        "pt": "Qualquer precaução, orientação, contraindicação, etc. relacionada ao consumo de álcool durante o uso deste medicamento.",
        "es": "Cualquier precaución, orientación, contraindicación, etc. relacionada con el consumo de alcohol mientras se toma este medicamento.",
        "it": "Qualsiasi precauzione, guida, controindicazione, ecc. relativa al consumo di alcol durante l'assunzione di questo farmaco.",
        "de": "Alle Vorsichtsmaßnahmen, Anleitungen, Kontraindikationen usw. im Zusammenhang mit dem Alkoholkonsum während der Einnahme dieses Medikaments.",
        "fr": "Toute précaution, ligne directrice, contre-indication, etc. liée à la consommation d'alcool pendant la prise de ce médicament."
      }
    },
    "breastfeedingWarning": {
      "attribute_kind": [
        "text"
      ],
      "name": "breastfeedingWarning",
      "title": {
        "en": "Breastfeeding Warning",
        "pt": "Aviso sobre Amamentação",
        "es": "Advertencia sobre la Lactancia Materna",
        "it": "Avvertenza sull'Allattamento al Seno",
        "de": "Stillwarnung",
        "fr": "Avertissement allaitement"
      },
      "description": {
        "en": "Any precaution, guidance, contraindication, etc. related to this drug's use by breastfeeding mothers.",
        "pt": "Qualquer precaução, orientação, contraindicação, etc. relacionada ao uso deste medicamento por mães que amamentam.",
        "es": "Cualquier precaución, orientación, contraindicación, etc. relacionada con el uso de este medicamento por madres lactantes.",
        "it": "Qualsiasi precauzione, guida, controindicazione, ecc. relativa all'uso di questo farmaco da parte di madri che allattano.",
        "de": "Alle Vorsichtsmaßnahmen, Anleitungen, Kontraindikationen usw. im Zusammenhang mit der Anwendung dieses Medikaments bei stillenden Müttern.",
        "fr": "Toute précaution, ligne directrice, contre-indication, etc. liée à l'utilisation de ce médicament par les mères qui allaitent."
      }
    },
    "clinicalPharmacology": {
      "attribute_kind": [
        "text"
      ],
      "name": "clinicalPharmacology",
      "title": {
        "en": "Clinical Pharmacology",
        "pt": "Farmacologia Clínica",
        "es": "Farmacología Clínica",
        "it": "Farmacologia Clinica",
        "de": "Klinische Pharmakologie",
        "fr": "Pharmacologie clinique"
      },
      "description": {
        "en": "Description of the absorption and elimination of drugs, including their concentration (pharmacokinetics, pK) and biological effects (pharmacodynamics, pD).",
        "pt": "Descrição da absorção e eliminação de medicamentos, incluindo sua concentração (farmacocinética, pK) e efeitos biológicos (farmacodinâmica, pD).",
        "es": "Descripción de la absorción y eliminación de fármacos, incluyendo su concentración (farmacocinética, pK) y efectos biológicos (farmacodinamia, pD).",
        "it": "Descrizione dell'assorbimento e dell'eliminazione dei farmaci, inclusa la loro concentrazione (farmacocinetica, pK) e gli effetti biologici (farmacodinamica, pD).",
        "de": "Beschreibung der Absorption und Elimination von Medikamenten, einschließlich ihrer Konzentration (Pharmakokinetik, pK) und biologischen Wirkungen (Pharmakodynamik, pD).",
        "fr": "Description de l'absorption et de l'élimination des médicaments, y compris leur concentration (pharmacocinétique, pK) et leurs effets biologiques (pharmacodynamie, pD)."
      }
    },
    "dosageForm": {
      "attribute_kind": [
        "text"
      ],
      "name": "dosageForm",
      "title": {
        "en": "Dosage Form",
        "pt": "Forma Farmacêutica",
        "es": "Forma Farmacéutica",
        "it": "Forma Farmaceutica",
        "de": "Darreichungsform",
        "fr": "Forme galénique"
      },
      "description": {
        "en": "A dosage form in which this drug/supplement is available, e.g. 'tablet', 'suspension', 'injection'.",
        "pt": "Uma forma farmacêutica na qual este medicamento/suplemento está disponível, por exemplo, 'comprimido', 'suspensão', 'injeção'.",
        "es": "Una forma farmacéutica en la que este medicamento/suplemento está disponible, p. ej., 'comprimido', 'suspensión', 'inyección'.",
        "it": "Una forma di dosaggio in cui questo farmaco/integratore è disponibile, ad esempio 'compressa', 'sospensione', 'iniezione'.",
        "de": "Eine Darreichungsform, in der dieses Medikament/Nahrungsergänzungsmittel erhältlich ist, z. B. 'Tablette', 'Suspension', 'Injektion'.",
        "fr": "Une forme galénique dans laquelle ce médicament/supplément est disponible, par exemple 'comprimé', 'suspension', 'injection'."
      }
    },
    "drugUnit": {
      "attribute_kind": [
        "text"
      ],
      "name": "drugUnit",
      "title": {
        "en": "Drug Unit",
        "pt": "Unidade de Medicamento",
        "es": "Unidad de Medicamento",
        "it": "Unità di Farmaco",
        "de": "Medikamenteneinheit",
        "fr": "Unité de Médicament"
      },
      "description": {
        "en": "The unit in which the drug is measured, e.g. '5 mg tablet'.",
        "pt": "A unidade em que o medicamento é medido, por exemplo, 'comprimido de 5 mg'.",
        "es": "La unidad en la que se mide el medicamento, por ejemplo, 'tableta de 5 mg'.",
        "it": "L'unità in cui viene misurato il farmaco, ad esempio 'compressa da 5 mg'.",
        "de": "Die Einheit, in der das Medikament gemessen wird, z.B. '5 mg Tablette'.",
        "fr": "L'unité dans laquelle le médicament est mesuré, par exemple 'comprimé de 5 mg'."
      }
    },
    "foodWarning": {
      "attribute_kind": [
        "text"
      ],
      "name": "foodWarning",
      "title": {
        "en": "Food Warning",
        "pt": "Advertência Alimentar",
        "es": "Advertencia Alimentaria",
        "it": "Avvertenza Alimentare",
        "de": "Lebensmittelwarnung",
        "fr": "Avertissement alimentaire"
      },
      "description": {
        "en": "Any precaution, guidance, contraindication, etc. related to consumption of specific foods while taking this drug.",
        "pt": "Qualquer precaução, orientação, contraindicação, etc. relacionada ao consumo de alimentos específicos durante o uso deste medicamento.",
        "es": "Cualquier precaución, orientación, contraindicación, etc. relacionada con el consumo de alimentos específicos mientras se toma este fármaco.",
        "it": "Qualsiasi precauzione, guida, controindicazione, ecc. relativa al consumo di alimenti specifici durante l'assunzione di questo farmaco.",
        "de": "Jede Vorsichtsmaßnahme, Anleitung, Kontraindikation usw. im Zusammenhang mit dem Verzehr bestimmter Lebensmittel während der Einnahme dieses Medikaments.",
        "fr": "Toute précaution, conseil, contre-indication, etc. liés à la consommation d'aliments spécifiques pendant la prise de ce médicament."
      }
    },
    "isAvailableGenerically": {
      "attribute_kind": [
        "checkbox"
      ],
      "name": "isAvailableGenerically",
      "title": {
        "en": "Is Available Generically",
        "pt": "Está Disponível Genericamente",
        "es": "¿Está Disponible Genéricamente?",
        "it": "È Disponibile Genericamente",
        "de": "Ist generisch verfügbar",
        "fr": "Est disponible génériquement"
      },
      "description": {
        "en": "True if the drug is available in a generic form (regardless of name).",
        "pt": "Verdadeiro se o medicamento estiver disponível em forma genérica (independentemente do nome).",
        "es": "Verdadero si el fármaco está disponible en forma genérica (independientemente del nombre).",
        "it": "Vero se il farmaco è disponibile in forma generica (indipendentemente dal nome).",
        "de": "Wahr, wenn das Medikament in generischer Form erhältlich ist (unabhängig vom Namen).",
        "fr": "Vrai si le médicament est disponible sous forme générique (quel que soit le nom)."
      }
    },
    "isProprietary": {
      "attribute_kind": [
        "checkbox"
      ],
      "name": "isProprietary",
      "title": {
        "en": "Is Proprietary",
        "pt": "É Proprietário",
        "es": "Es Propietario",
        "it": "È Proprietario",
        "de": "Ist Eigentum",
        "fr": "Est propriétaire"
      },
      "description": {
        "en": "True if this item's name is a proprietary/brand name (vs. generic name).",
        "pt": "Verdadeiro se o nome deste item for um nome proprietário/marca (vs. nome genérico).",
        "es": "Verdadero si el nombre de este artículo es un nombre propietario/marca (vs. nombre genérico).",
        "it": "Vero se il nome di questo articolo è un nome proprietario/marchio (vs. nome generico).",
        "de": "True, wenn der Name dieses Elements ein geschützter Name/Markenname ist (vs. generischer Name).",
        "fr": "Vrai si le nom de cet article est un nom propriétaire/de marque (vs nom générique)."
      }
    },
    "labelDetails": {
      "attribute_kind": [
        "url"
      ],
      "name": "labelDetails",
      "title": {
        "en": "Label Details",
        "pt": "Detalhes do Rótulo",
        "es": "Detalles de la Etiqueta",
        "it": "Dettagli dell'Etichetta",
        "de": "Etikettendetails",
        "fr": "Détails de l'étiquette"
      },
      "description": {
        "en": "Link to the drug's label details.",
        "pt": "Link para os detalhes do rótulo do medicamento.",
        "es": "Enlace a los detalles de la etiqueta del medicamento.",
        "it": "Link ai dettagli dell'etichetta del farmaco.",
        "de": "Link zu den Etikettendetails des Medikaments.",
        "fr": "Lien vers les détails de l'étiquette du médicament."
      }
    },
    "mechanismOfAction": {
      "attribute_kind": [
        "text"
      ],
      "name": "mechanismOfAction",
      "title": {
        "en": "Mechanism Of Action",
        "pt": "Mecanismo de Ação",
        "es": "Mecanismo de Acción",
        "it": "Meccanismo d'Azione",
        "de": "Wirkmechanismus",
        "fr": "Mécanisme d'action"
      },
      "description": {
        "en": "The specific biochemical interaction through which this drug or supplement produces its pharmacological effect.",
        "pt": "A interação bioquímica específica através da qual este medicamento ou suplemento produz o seu efeito farmacológico.",
        "es": "La interacción bioquímica específica a través de la cual este medicamento o suplemento produce su efecto farmacológico.",
        "it": "L'interazione biochimica specifica attraverso la quale questo farmaco o integratore produce il suo effetto farmacologico.",
        "de": "Die spezifische biochemische Interaktion, durch die dieses Medikament oder Nahrungsergänzungsmittel seine pharmakologische Wirkung entfaltet.",
        "fr": "L'interaction biochimique spécifique par laquelle ce médicament ou supplément produit son effet pharmacologique."
      }
    },
    "nonProprietaryName": {
      "attribute_kind": [
        "text"
      ],
      "name": "nonProprietaryName",
      "title": {
        "en": "Non Proprietary Name",
        "pt": "Nome Não Proprietário",
        "es": "Nombre no propietario",
        "it": "Nome non proprietario",
        "de": "Nicht proprietärer Name",
        "fr": "Nom non propriétaire"
      },
      "description": {
        "en": "The generic name of this drug or supplement.",
        "pt": "O nome genérico deste medicamento ou suplemento.",
        "es": "El nombre genérico de este medicamento o suplemento.",
        "it": "Il nome generico di questo farmaco o integratore.",
        "de": "Der generische Name dieses Medikaments oder Nahrungsergänzungsmittels.",
        "fr": "Le nom générique de ce médicament ou supplément."
      }
    },
    "overdosage": {
      "attribute_kind": [
        "text"
      ],
      "name": "overdosage",
      "title": {
        "en": "Overdosage",
        "pt": "Superdosagem",
        "es": "Sobredosis",
        "it": "Sovradosaggio",
        "de": "Überdosierung",
        "fr": "Surdosage"
      },
      "description": {
        "en": "Any information related to overdose on a drug, including signs or symptoms, treatments, contact information for emergency response.",
        "pt": "Qualquer informação relacionada à superdosagem de um medicamento, incluindo sinais ou sintomas, tratamentos, informações de contato para resposta de emergência.",
        "es": "Cualquier información relacionada con la sobredosis de un medicamento, incluidos los signos o síntomas, tratamientos, información de contacto para la respuesta de emergencia.",
        "it": "Qualsiasi informazione relativa al sovradosaggio di un farmaco, inclusi segni o sintomi, trattamenti, informazioni di contatto per la risposta di emergenza.",
        "de": "Alle Informationen zur Überdosierung eines Medikaments, einschließlich Anzeichen oder Symptome, Behandlungen, Kontaktinformationen für den Notfall.",
        "fr": "Toute information relative à un surdosage médicamenteux, y compris les signes ou symptômes, les traitements, les coordonnées pour une intervention d'urgence."
      }
    },
    "pregnancyWarning": {
      "attribute_kind": [
        "text"
      ],
      "name": "pregnancyWarning",
      "title": {
        "en": "Pregnancy Warning",
        "pt": "Advertência de Gravidez",
        "es": "Advertencia de Embarazo",
        "it": "Avvertenza di Gravidanza",
        "de": "Schwangerschaftswarnung",
        "fr": "Avertissement de grossesse"
      },
      "description": {
        "en": "Any precaution, guidance, contraindication, etc. related to this drug's use during pregnancy.",
        "pt": "Qualquer precaução, orientação, contraindicação, etc. relacionada ao uso deste medicamento durante a gravidez.",
        "es": "Cualquier precaución, orientación, contraindicación, etc. relacionada con el uso de este fármaco durante el embarazo.",
        "it": "Qualsiasi precauzione, guida, controindicazione, ecc. relativa all'uso di questo farmaco durante la gravidanza.",
        "de": "Jede Vorsichtsmaßnahme, Anleitung, Kontraindikation usw. im Zusammenhang mit der Anwendung dieses Medikaments während der Schwangerschaft.",
        "fr": "Toute précaution, conseil, contre-indication, etc. liés à l'utilisation de ce médicament pendant la grossesse."
      }
    },
    "prescribingInfo": {
      "attribute_kind": [
        "url"
      ],
      "name": "prescribingInfo",
      "title": {
        "en": "Prescribing Info",
        "pt": "Informações de Prescrição",
        "es": "Información de Prescripción",
        "it": "Informazioni sulla Prescrizione",
        "de": "Verschreibungsinformationen",
        "fr": "Informations de prescription"
      },
      "description": {
        "en": "Link to prescribing information for the drug.",
        "pt": "Link para informações de prescrição do medicamento.",
        "es": "Enlace a la información de prescripción del medicamento.",
        "it": "Link alle informazioni di prescrizione del farmaco.",
        "de": "Link zu den Verschreibungsinformationen des Medikaments.",
        "fr": "Lien vers les informations de prescription du médicament."
      }
    },
    "proprietaryName": {
      "attribute_kind": [
        "text"
      ],
      "name": "proprietaryName",
      "title": {
        "en": "Proprietary Name",
        "pt": "Nome Proprietário",
        "es": "Nombre Propietario",
        "it": "Nome Proprietario",
        "de": "Eigenname",
        "fr": "Nom de marque"
      },
      "description": {
        "en": "Proprietary name given to the diet plan, typically by its originator or creator.",
        "pt": "Nome proprietário dado ao plano de dieta, tipicamente por seu originador ou criador.",
        "es": "Nombre propietario dado al plan de dieta, típicamente por su originador o creador.",
        "it": "Nome proprietario dato al piano alimentare, tipicamente dal suo originatore o creatore.",
        "de": "Eigenname des Diätplans, typischerweise von seinem Urheber oder Ersteller.",
        "fr": "Nom propriétaire donné au plan de régime, typiquement par son créateur ou son auteur."
      }
    },
    "rxcui": {
      "attribute_kind": [
        "text"
      ],
      "name": "rxcui",
      "title": {
        "en": "Rxcui",
        "pt": "Rxcui",
        "es": "Rxcui",
        "it": "Rxcui",
        "de": "Rxcui",
        "fr": "Rxcui"
      },
      "description": {
        "en": "The RxCUI drug identifier from RXNORM.",
        "pt": "O identificador de medicamento RxCUI do RXNORM.",
        "es": "El identificador de medicamento RxCUI de RXNORM.",
        "it": "L'identificatore del farmaco RxCUI da RXNORM.",
        "de": "Der RxCUI-Medikamentenidentifikator von RXNORM.",
        "fr": "L'identifiant du médicament RxCUI de RXNORM."
      }
    },
    "warning": {
      "attribute_kind": [
        "url",
        "text"
      ],
      "name": "warning",
      "title": {
        "en": "Warning",
        "pt": "Aviso",
        "es": "Advertencia",
        "it": "Avvertenza",
        "de": "Warnung",
        "fr": "Avertissement"
      },
      "description": {
        "en": "Any FDA or other warnings about the drug (text or URL).",
        "pt": "Qualquer aviso da FDA ou outros avisos sobre o medicamento (texto ou URL).",
        "es": "Cualquier advertencia de la FDA u otras advertencias sobre el medicamento (texto o URL).",
        "it": "Qualsiasi avvertenza della FDA o altre avvertenze sul farmaco (testo o URL).",
        "de": "Alle FDA- oder sonstigen Warnungen zu dem Medikament (Text oder URL).",
        "fr": "Tout avertissement de la FDA ou d'autres avertissements concernant le médicament (texte ou URL)."
      }
    },
    "availableStrength": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "availableStrength",
      "title": {
        "en": "Available Strength",
        "pt": "Concentração Disponível",
        "es": "Concentración Disponible",
        "it": "Concentrazione Disponibile",
        "de": "Verfügbare Stärke",
        "fr": "Concentration disponible"
      },
      "description": {
        "en": "An available dosage strength for the drug.",
        "pt": "Uma concentração de dosagem disponível para o medicamento.",
        "es": "Una concentración de dosificación disponible para el medicamento.",
        "it": "Una concentrazione di dosaggio disponibile per il farmaco.",
        "de": "Eine verfügbare Dosierungsstärke für das Medikament.",
        "fr": "Une concentration posologique disponible pour le médicament."
      },
      "pointer": {
        "target_entity": "DrugStrength"
      }
    },
    "doseSchedule": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "doseSchedule",
      "title": {
        "en": "Dose Schedule",
        "pt": "Esquema de Dosagem",
        "es": "Esquema de Dosis",
        "it": "Schema posologico",
        "de": "Dosierungsschema",
        "fr": "Schéma Posologique"
      },
      "description": {
        "en": "A dosing schedule for the drug for a given population, either observed, recommended, or maximum dose based on the type used.",
        "pt": "Um esquema de dosagem para o medicamento para uma dada população, observado, recomendado ou dose máxima com base no tipo utilizado.",
        "es": "Un programa de dosificación para el medicamento para una población determinada, ya sea observado, recomendado o dosis máxima según el tipo utilizado.",
        "it": "Un programma di dosaggio per il farmaco per una data popolazione, osservato, raccomandato o dose massima in base al tipo utilizzato.",
        "de": "Ein Dosierungsschema für das Medikament für eine bestimmte Population, entweder beobachtet, empfohlen oder maximale Dosis basierend auf dem verwendeten Typ.",
        "fr": "Un schéma posologique pour le médicament pour une population donnée, observé, recommandé ou dose maximale en fonction du type utilisé."
      },
      "pointer": {
        "target_entity": "DoseSchedule"
      }
    },
    "drugClass": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "drugClass",
      "title": {
        "en": "Drug Class",
        "pt": "Classe do Medicamento",
        "es": "Clase de Medicamento",
        "it": "Classe del Farmaco",
        "de": "Medikamentenklasse",
        "fr": "Classe de médicaments"
      },
      "description": {
        "en": "The class of drug this belongs to (e.g., statins).",
        "pt": "A classe de medicamento a que pertence (por exemplo, estatinas).",
        "es": "La clase de medicamento a la que pertenece (por ejemplo, estatinas).",
        "it": "La classe di farmaci a cui appartiene (ad esempio, statine).",
        "de": "Die Medikamentenklasse, zu der es gehört (z. B. Statine).",
        "fr": "La classe de médicaments à laquelle il appartient (par exemple, les statines)."
      },
      "pointer": {
        "target_entity": "DrugClass"
      }
    },
    "includedInHealthInsurancePlan": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "includedInHealthInsurancePlan",
      "title": {
        "en": "Included In Health Insurance Plan",
        "pt": "Incluído no Plano de Seguro de Saúde",
        "es": "Incluido en el Plan de Seguro de Salud",
        "it": "Incluso nel Piano di Assicurazione Sanitaria",
        "de": "Im Krankenversicherungsplan enthalten",
        "fr": "Inclus dans le régime d'assurance maladie"
      },
      "description": {
        "en": "The insurance plans that cover this drug.",
        "pt": "Os planos de seguro que cobrem este medicamento.",
        "es": "Los planes de seguro que cubren este fármaco.",
        "it": "I piani assicurativi che coprono questo farmaco.",
        "de": "Die Versicherungspläne, die dieses Medikament abdecken.",
        "fr": "Les régimes d'assurance qui couvrent ce médicament."
      },
      "pointer": {
        "target_entity": "HealthInsurancePlan"
      }
    },
    "interactingDrug": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "interactingDrug",
      "title": {
        "en": "Interacting Drug",
        "pt": "Medicamento Interagente",
        "es": "Fármaco que Interactúa",
        "it": "Farmaco Interagente",
        "de": "Wechselwirkendes Medikament",
        "fr": "Médicament interactif"
      },
      "description": {
        "en": "Another drug that is known to interact with this drug in a way that impacts the effect of this drug or causes a risk to the patient. Note: disease interactions are typically captured as contraindications.",
        "pt": "Outro medicamento que se sabe interagir com este medicamento de forma a afetar o efeito deste medicamento ou causar um risco para o paciente. Nota: as interações com doenças são normalmente capturadas como contraindicações.",
        "es": "Otro medicamento que se sabe que interactúa con este medicamento de una manera que afecta el efecto de este medicamento o causa un riesgo para el paciente. Nota: las interacciones con enfermedades se suelen capturar como contraindicaciones.",
        "it": "Un altro farmaco che è noto interagire con questo farmaco in modo tale da influenzare l'effetto di questo farmaco o causare un rischio per il paziente. Nota: le interazioni con le malattie sono tipicamente catturate come controindicazioni.",
        "de": "Ein anderes Medikament, das bekanntermaßen mit diesem Medikament interagiert, wodurch die Wirkung dieses Medikaments beeinflusst wird oder ein Risiko für den Patienten entsteht. Hinweis: Krankheitsinteraktionen werden typischerweise als Kontraindikationen erfasst.",
        "fr": "Un autre médicament connu pour interagir avec celui-ci de manière à affecter son effet ou à causer un risque pour le patient. Remarque : les interactions avec les maladies sont généralement considérées comme des contre-indications."
      },
      "pointer": {
        "target_entity": "Drug"
      }
    },
    "legalStatus": {
      "attribute_kind": [
        "text",
        "pointer"
      ],
      "name": "legalStatus",
      "title": {
        "en": "Legal Status",
        "pt": "Status Legal",
        "es": "Estado Legal",
        "it": "Stato Legale",
        "de": "Rechtsstatus",
        "fr": "Statut légal"
      },
      "description": {
        "en": "The drug or supplement's legal status, including any controlled substance schedules that apply.",
        "pt": "O status legal do medicamento ou suplemento, incluindo quaisquer tabelas de substâncias controladas que se apliquem.",
        "es": "El estado legal del medicamento o suplemento, incluyendo cualquier lista de sustancias controladas que se aplique.",
        "it": "Lo stato legale del farmaco o del supplemento, comprese le tabelle delle sostanze controllate applicabili.",
        "de": "Der rechtliche Status des Medikaments oder Supplements, einschließlich der geltenden Betäubungsmittelvorschriften.",
        "fr": "Le statut légal du médicament ou du supplément, y compris les listes de substances contrôlées applicables."
      },
      "pointer": {
        "target_entity": [
          "DrugLegalStatus",
          "MedicalEnumeration"
        ]
      }
    },
    "maximumIntake": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "maximumIntake",
      "title": {
        "en": "Maximum Intake",
        "pt": "Ingestão Máxima",
        "es": "Ingesta Máxima",
        "it": "Assunzione Massima",
        "de": "Maximale Aufnahme",
        "fr": "Apport Maximum"
      },
      "description": {
        "en": "Recommended intake of this supplement for a given population as defined by a specific recommending authority.",
        "pt": "Ingestão recomendada deste suplemento para uma dada população, conforme definido por uma autoridade de recomendação específica.",
        "es": "Ingesta recomendada de este suplemento para una población determinada, según lo definido por una autoridad de recomendación específica.",
        "it": "Assunzione raccomandata di questo integratore per una data popolazione come definita da una specifica autorità di raccomandazione.",
        "de": "Empfohlene Einnahme dieses Nahrungsergänzungsmittels für eine bestimmte Bevölkerungsgruppe, wie von einer bestimmten empfehlenden Behörde definiert.",
        "fr": "Apport recommandé de ce supplément pour une population donnée, tel que défini par une autorité de recommandation spécifique."
      },
      "pointer": {
        "target_entity": "MaximumDoseSchedule"
      }
    },
    "pregnancyCategory": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "pregnancyCategory",
      "title": {
        "en": "Pregnancy Category",
        "pt": "Categoria de Gravidez",
        "es": "Categoría de Embarazo",
        "it": "Categoria di Gravidanza",
        "de": "Schwangerschaftskategorie",
        "fr": "Catégorie de grossesse"
      },
      "description": {
        "en": "Pregnancy category of this drug.",
        "pt": "Categoria de gravidez deste medicamento.",
        "es": "Categoría de embarazo de este fármaco.",
        "it": "Categoria di gravidanza di questo farmaco.",
        "de": "Schwangerschaftskategorie dieses Medikaments.",
        "fr": "Catégorie de grossesse de ce médicament."
      },
      "pointer": {
        "target_entity": "DrugPregnancyCategory"
      }
    },
    "prescriptionStatus": {
      "attribute_kind": [
        "pointer",
        "text"
      ],
      "name": "prescriptionStatus",
      "title": {
        "en": "Prescription Status",
        "pt": "Situação da Prescrição",
        "es": "Estado de la Receta",
        "it": "Stato della Prescrizione",
        "de": "Verschreibungsstatus",
        "fr": "Statut de la prescription"
      },
      "description": {
        "en": "Indicates the status of drug prescription, e.g. local catalogs classifications or whether the drug is available by prescription or over-the-counter, etc.",
        "pt": "Indica o status da prescrição do medicamento, por exemplo, classificações de catálogos locais ou se o medicamento está disponível mediante receita médica ou sem receita, etc.",
        "es": "Indica el estado de la receta del medicamento, p. ej., clasificaciones de los catálogos locales o si el medicamento está disponible con receta o sin ella, etc.",
        "it": "Indica lo stato della prescrizione del farmaco, ad esempio le classificazioni dei cataloghi locali o se il farmaco è disponibile su prescrizione o da banco, ecc.",
        "de": "Gibt den Status der Arzneimittelverschreibung an, z. B. Klassifizierungen lokaler Kataloge oder ob das Medikament verschreibungspflichtig oder rezeptfrei erhältlich ist usw.",
        "fr": "Indique le statut de la prescription du médicament, par exemple les classifications des catalogues locaux ou si le médicament est disponible sur ordonnance ou en vente libre, etc."
      },
      "pointer": {
        "target_entity": "DrugPrescriptionStatus"
      }
    },
    "relatedDrug": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "relatedDrug",
      "title": {
        "en": "Related Drug",
        "pt": "Medicamento Relacionado",
        "es": "Medicamento Relacionado",
        "it": "Farmaco Correlato",
        "de": "Verwandtes Medikament",
        "fr": "Médicament apparenté"
      },
      "description": {
        "en": "Any other drug related to this one, for example commonly-prescribed alternatives.",
        "pt": "Qualquer outro medicamento relacionado a este, por exemplo, alternativas comumente prescritas.",
        "es": "Cualquier otro medicamento relacionado con este, por ejemplo, alternativas comúnmente recetadas.",
        "it": "Qualsiasi altro farmaco correlato a questo, ad esempio alternative comunemente prescritte.",
        "de": "Jedes andere Medikament, das damit zusammenhängt, z. B. häufig verschriebene Alternativen.",
        "fr": "Tout autre médicament lié à celui-ci, par exemple des alternatives couramment prescrites."
      },
      "pointer": {
        "target_entity": "Drug"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};

export const SCHEMA_SUPERFICIAL_ANATOMY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "SuperficialAnatomy",
  "title": {
    "en": "Superficial Anatomy",
    "pt": "Anatomia Superficial",
    "es": "Anatomía Superficial",
    "it": "Anatomia Superficiale",
    "de": "Oberflächliche Anatomie",
    "fr": "Anatomie Superficielle"
  },
  "description": {
    "pt": "Região ou referência anatómica da superfície externa do corpo humano."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
        "it": "Tipi genitore nella gerarchia schema.org.",
        "de": "Elterntypen in der schema.org-Hierarchie.",
        "fr": "Types parents dans la hiérarchie schema.org."
      },
      "association": {
        "cardinality_min": 1,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "MedicalEntity",
            "counterpart_association_att": "can_be"
          }
        ]
      }
    },
    "associatedPathophysiology": {
      "attribute_kind": [
        "text"
      ],
      "name": "associatedPathophysiology",
      "title": {
        "en": "Associated Pathophysiology",
        "pt": "Fisiopatologia Associada",
        "es": "Fisiopatología Asociada",
        "it": "Fisiopatologia Associata",
        "de": "Assoziierte Pathophysiologie",
        "fr": "Physiopathologie Associée"
      },
      "description": {
        "en": "If applicable, a description of the pathophysiology associated with the anatomical system, including potential abnormal changes in the mechanical, physical, and biochemical functions of the system.",
        "pt": "Se aplicável, uma descrição da fisiopatologia associada ao sistema anatômico, incluindo possíveis alterações anormais nas funções mecânicas, físicas e bioquímicas do sistema.",
        "es": "Si corresponde, una descripción de la fisiopatología asociada con el sistema anatómico, incluyendo posibles cambios anormales en las funciones mecánicas, físicas y bioquímicas del sistema.",
        "it": "Se applicabile, una descrizione della fisiopatologia associata al sistema anatomico, incluse possibili alterazioni anomale delle funzioni meccaniche, fisiche e biochimiche del sistema.",
        "de": "Gegebenenfalls eine Beschreibung der Pathophysiologie des anatomischen Systems, einschließlich möglicher abnormaler Veränderungen der mechanischen, physikalischen und biochemischen Funktionen des Systems.",
        "fr": "Le cas échéant, une description de la physiopathologie associée au système anatomique, y compris les changements anormaux potentiels dans les fonctions mécaniques, physiques et biochimiques du système."
      }
    },
    "significance": {
      "attribute_kind": [
        "text"
      ],
      "name": "significance",
      "title": {
        "en": "Significance",
        "pt": "Significado",
        "es": "Significado",
        "it": "Significato",
        "de": "Bedeutung",
        "fr": "Signification"
      },
      "description": {
        "en": "The significance associated with the superficial anatomy; as an example, how characteristics of the superficial anatomy can suggest underlying medical conditions or courses of treatment.",
        "pt": "O significado associado à anatomia superficial; como exemplo, como as características da anatomia superficial podem sugerir condições médicas subjacentes ou cursos de tratamento.",
        "es": "La importancia asociada con la anatomía superficial; como ejemplo, cómo las características de la anatomía superficial pueden sugerir afecciones médicas subyacentes o cursos de tratamiento.",
        "it": "Il significato associato all'anatomia superficiale; ad esempio, come le caratteristiche dell'anatomia superficiale possono suggerire condizioni mediche sottostanti o corsi di trattamento.",
        "de": "Die Bedeutung, die mit der oberflächlichen Anatomie verbunden ist; zum Beispiel, wie Merkmale der oberflächlichen Anatomie auf zugrunde liegende medizinische Zustände oder Behandlungsverläufe hinweisen können.",
        "fr": "La signification associée à l'anatomie superficielle; par exemple, comment les caractéristiques de l'anatomie superficielle peuvent suggérer des conditions médicales sous-jacentes ou des traitements."
      }
    },
    "relatedAnatomy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "relatedAnatomy",
      "title": {
        "en": "Related Anatomy",
        "pt": "Anatomia Relacionada",
        "es": "Anatomía Relacionada",
        "it": "Anatomia Correlata",
        "de": "Verwandte Anatomie",
        "fr": "Anatomie liée"
      },
      "description": {
        "en": "Anatomical systems or structures that relate to the superficial anatomy.",
        "pt": "Sistemas ou estruturas anatômicas que se relacionam com a anatomia superficial.",
        "es": "Sistemas o estructuras anatómicas que se relacionan con la anatomía superficial.",
        "it": "Sistemi o strutture anatomiche che si riferiscono all'anatomia superficiale.",
        "de": "Anatomische Systeme oder Strukturen, die mit der oberflächlichen Anatomie zusammenhängen.",
        "fr": "Systèmes ou structures anatomiques liés à l'anatomie superficielle."
      },
      "pointer": {
        "target_entity": [
          "AnatomicalStructure",
          "AnatomicalSystem"
        ]
      }
    },
    "relatedCondition": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "relatedCondition",
      "title": {
        "en": "Related Condition",
        "pt": "Condição Relacionada",
        "es": "Condición Relacionada",
        "it": "Condizione Correlata",
        "de": "Verwandte Erkrankung",
        "fr": "Condition Associée"
      },
      "description": {
        "en": "A medical condition associated with this anatomy.",
        "pt": "Uma condição médica associada a esta anatomia.",
        "es": "Una condición médica asociada con esta anatomía.",
        "it": "Una condizione medica associata a questa anatomia.",
        "de": "Eine medizinische Erkrankung, die mit dieser Anatomie zusammenhängt.",
        "fr": "Une condition médicale associée à cette anatomie."
      },
      "pointer": {
        "target_entity": "MedicalCondition"
      }
    },
    "relatedTherapy": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "relatedTherapy",
      "title": {
        "en": "Related Therapy",
        "pt": "Terapia Relacionada",
        "es": "Terapia Relacionada",
        "it": "Terapia Correlata",
        "de": "Verwandte Therapie",
        "fr": "Thérapie Associée"
      },
      "description": {
        "en": "A medical therapy related to this anatomy.",
        "pt": "Uma terapia médica relacionada a esta anatomia.",
        "es": "Una terapia médica relacionada con esta anatomía.",
        "it": "Una terapia medica correlata a questa anatomia.",
        "de": "Eine medizinische Therapie, die mit dieser Anatomie zusammenhängt.",
        "fr": "Une thérapie médicale liée à cette anatomie."
      },
      "pointer": {
        "target_entity": "MedicalTherapy"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};
