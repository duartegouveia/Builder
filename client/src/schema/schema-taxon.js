/**
 * Schema.org Taxon — taxonomic classification entity.
 * Entities: 1 (Taxon)
 * Hierarchy parent: Thing
 * Format: Each entity is an exported JSON constant with { pot, guid, name, title, columns, rel_options, items }.
 * Columns use attribute_kind arrays, i18n titles/descriptions (en, pt, es, it, de, fr), and typed sub-configs (association, pointer).
 * Lines: ~181
 */
export const SCHEMA_TAXON_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "Taxon",
  "title": {
    "en": "Taxon",
    "pt": "Táxon",
    "es": "Taxón",
    "it": "Taxon",
    "de": "Taxon",
    "fr": "Taxon"
  },
  "description": {
    "pt": "Conjunto de organismos agrupados segundo a sua relação evolutiva ou características biológicas comuns na taxonomia."
  },
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": "id",
      "title": {
        "en": "ID",
        "pt": "ID"
      },
      "description": {
        "en": "Unique identifier of the record.",
        "pt": "Identificador único do registo."
      }
    },
    "is_a": {
      "attribute_kind": [
        "association"
      ],
      "name": "is_a",
      "title": {
        "en": "Is A",
        "pt": "É um",
        "es": "Es Un",
        "it": "È Un",
        "de": "Ist Ein",
        "fr": "Est Un"
      },
      "description": {
        "en": "Parent types in the schema.org hierarchy.",
        "pt": "Tipos pai na hierarquia schema.org.",
        "es": "Tipos padre en la jerarquía schema.org.",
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
    "childTaxon": {
      "attribute_kind": [
        "association",
        "url",
        "text"
      ],
      "name": "childTaxon",
      "title": {
        "en": "Child Taxon",
        "pt": "Táxon Filho",
        "es": "Taxón Hijo",
        "it": "Taxon Figlio",
        "de": "Kind-Taxon",
        "fr": "Taxon Enfant"
      },
      "description": {
        "en": "Closest child taxa of the taxon in question.",
        "pt": "Táxons filhos mais próximos do táxon em questão.",
        "es": "Taxones hijos más cercanos del taxón en cuestión.",
        "it": "Taxa figli più prossimi del taxon in questione.",
        "de": "Nächstes Kind-Taxon des betreffenden Taxons.",
        "fr": "Taxons enfants les plus proches du taxon en question."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Taxon",
            "counterpart_association_att": "parentTaxon"
          }
        ]
      }
    },
    "parentTaxon": {
      "attribute_kind": [
        "association",
        "url",
        "text"
      ],
      "name": "parentTaxon",
      "title": {
        "en": "Parent Taxon",
        "pt": "Táxon Parent",
        "es": "Taxón Padre",
        "it": "Taxon Genitore",
        "de": "Eltern-Taxon",
        "fr": "Taxon Parent"
      },
      "description": {
        "en": "Closest parent taxon of the taxon in question.",
        "pt": "Táxon pai mais próximo do táxon em questão.",
        "es": "Taxón padre más cercano del taxón en cuestión.",
        "it": "Taxon genitore più prossimo del taxon in questione.",
        "de": "Nächstes Eltern-Taxon des betreffenden Taxons.",
        "fr": "Taxon parent le plus proche du taxon en question."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "Taxon",
            "counterpart_association_att": "childTaxon"
          }
        ]
      }
    },
    "hasDefinedTerm": {
      "attribute_kind": [
        "pointer"
      ],
      "name": "hasDefinedTerm",
      "title": {
        "en": "Has Defined Term",
        "pt": "Tem Termo Definido",
        "es": "Tiene término definido",
        "it": "Ha termine definito",
        "de": "Hat definierten Begriff",
        "fr": "A un terme défini"
      },
      "description": {
        "en": "A Defined Term contained in this term set.",
        "pt": "Um termo definido contido neste conjunto de termos.",
        "es": "Un término definido contenido en este conjunto de términos.",
        "it": "Un termine definito contenuto in questo set di termini.",
        "de": "Ein definierter Begriff, der in diesem Begriffssatz enthalten ist.",
        "fr": "Un terme défini contenu dans cet ensemble de termes."
      },
      "pointer": {
        "target_entity": "DefinedTerm"
      }
    },
    "taxonRank": {
      "attribute_kind": [
        "text",
        "url",
        "pointer"
      ],
      "name": "taxonRank",
      "title": {
        "en": "Taxon Rank",
        "pt": "Classificação Taxonômica",
        "es": "Rango Taxonómico",
        "it": "Rango Tassonomico",
        "de": "Taxon-Rang",
        "fr": "Rang Taxonomique"
      },
      "description": {
        "en": "The taxonomic rank of this taxon given preferably as a URI from a controlled vocabulary – typically the ranks from TDWG TaxonRank ontology or equivalent Wikidata URIs.",
        "pt": "A classificação taxonômica deste táxon, dada preferencialmente como um URI de um vocabulário controlado – tipicamente as classificações da ontologia TDWG TaxonRank ou URIs Wikidata equivalentes.",
        "es": "El rango taxonómico de este taxón dado preferiblemente como un URI de un vocabulario controlado – típicamente los rangos de la ontología TDWG TaxonRank o URIs Wikidata equivalentes.",
        "it": "Il rango tassonomico di questo taxon dato preferibilmente come un URI da un vocabolario controllato – tipicamente i ranghi dall'ontologia TDWG TaxonRank o URI Wikidata equivalenti.",
        "de": "Der taxonomische Rang dieses Taxons, vorzugsweise als URI aus einem kontrollierten Vokabular angegeben – typischerweise die Ränge aus der TDWG TaxonRank Ontologie oder äquivalente Wikidata URIs.",
        "fr": "Le rang taxonomique de ce taxon, donné de préférence sous forme d'URI provenant d'un vocabulaire contrôlé – typiquement les rangs de l'ontologie TDWG TaxonRank ou des URI Wikidata équivalentes."
      },
      "pointer": {
        "target_entity": "PropertyValue"
      }
    }
  },
  "rel_options": {
    "editable": true,
    "show_id": true
  },
  "items": []
};
