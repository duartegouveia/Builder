import { sheetLessons, sheetActions } from "./lessons/sheet-catalog.js";
/**
 * @file entities_as_json.js — Static entity definitions as JSON structures (pure data, no functions).
 *
 * Each exported constant defines a "relation" entity following the pot-relation schema format:
 *   - `pot`          — Always "relation" (entity type marker)
 *   - `guid`         — Global unique identifier (empty string in demo data)
 *   - `name`         — Entity name used as key for cross-entity references (associations)
 *   - `columns`      — Column definitions: either a simple kind string ("string", "int", "date", etc.)
 *                       or an object with `attribute_kind`, `name`, `short_name`, and kind-specific config
 *   - `options`      — Per-column select options and global UI options (e.g. `relation.single_item_mode`)
 *   - `rel_options`  — Relation-level display/behavior settings (editable, show_multicheck, etc.)
 *   - `items`        — Row data as arrays, column order matches `columns` key order
 *   - `log`          — (optional) Audit log entries
 *   - `unique_candidate_keys` — (optional) Unique key constraints as arrays of column names
 *
 * The final export `ENTITIES_AS_JSON` aggregates all entity constants into a single array
 * for bulk initialization via `initRelationInstance`.
 *
 * === STRUCTURAL INCONSISTENCIES FOUND ===
 *
 * 1. ID column naming: Mixed case — some entities use lowercase `id` (PRODUCTS_JSON, CATEGORIES_JSON,
 *    STOCKS_JSON, ALL_STOCKS_JSON, USER_PREFERENCES_JSON) while others use uppercase `ID`
 *    (USERS_JSON, AUDITLOG_JSON, COMPANY_TYPES_JSON, DISTRIBUTOR_JSON, etc.).
 *    This may cause issues in generic ID-lookup logic that assumes a consistent column name.
 *
 * 2. rel_options completeness: Most entities define a full set of rel_options
 *    (editable, show_multicheck, show_natural_order, show_id, show_column_kind, show_stats,
 *    show_hierarchy, hierarchy_column, hierarchy_root_value, single_item_mode,
 *    label_field_top_down, OnDoubleClickAction), but several entities have minimal/partial
 *    rel_options missing many of these keys:
 *    - COMPANY_TYPES_JSON: missing editable, show_id, show_column_kind, show_stats, hierarchy_column, etc.
 *    - PRODUCT_BRANDS_JSON: missing editable, show_id, show_column_kind, show_stats; has unique `hierarchy_show_column`
 *    - PRODUCT_SPECIES_JSON, PRODUCT_FAMILIES_JSON, PRODUCT_CATEGORY_JSON: similar minimal sets
 *    - ALL_PRODUCTS_JSON, ALL_COMPANIES_JSON: minimal rel_options
 *    - ALL_STOCKS_JSON: missing show_multicheck, show_natural_order, show_id, show_column_kind, show_hierarchy
 *
 * 3. `log` property: Present on some entities (COMPANY_TYPES_JSON, STOCK_IMPORT_JSON,
 *    ALL_COMPANIES_JSON) but absent from most. Should be consistently included or omitted.
 *
 * 4. Typo: "wharehouse" appears in column names (dist_wharehouse_id, wharehouse_name,
 *    postal_code_wharehouse) in STOCKS_JSON and ALL_STOCKS_JSON. Correct spelling is "warehouse".
 *    Also "WareHouse" (camelCase with capital H) in STOCK_HISTORIC_INVENTORY_DETAIL_JSON,
 *    STOCK_INVENTORY_DETAIL_JSON, STOCK_WAREHOUSE_JSON.
 *
 * 5. ID value types in items: Some entities use string IDs ("1", "2"), others use numeric IDs (-1, -2).
 *    Negative IDs appear to indicate client-generated/demo records. Mixing types may cause
 *    strict equality comparison issues.
 *
 * 6. Association `counterpart_display_atts`: Some association configs include this property
 *    (e.g. PRODUCT_BRANDS_JSON), others omit it (e.g. PRODUCTS_JSON, CATEGORIES_JSON).
 *    Should be consistently present (empty array if no display atts).
 *
 * 7. `unique_candidate_keys`: Only present on TEXT_OPTIONS_JSON and COLOR_OPTIONS_JSON.
 *    Other entities that likely have natural unique keys (e.g. USERS_JSON.UserName,
 *    DISTRIBUTOR_JSON.GLNCode) do not declare them.
 *
 * 8. Spelling: "Cofee" in CATEGORIES_JSON items should be "Coffee" (rows 6 and 10).
 *    "Nutricion" should be "Nutrition" (row 8). "Deserts" should be "Desserts" (row 7).
 */

/**
 * Product entity — consumer products with brand, EAN, category, and association links.
 * Columns: id, external_ref, name, brand, subbrand, ean, min_stock, order, category,
 *          main_category (association → category), related_products (self-association → product)
 * Has sample data: 15 products with association sub-relations embedded in items.
 * Uses options for category select values with 6-language translations.
 */
export const PRODUCTS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "product",
  "title": {"pt":"Produto","en":"Product"},
  "_i18n_desc": {"pt":"Catálogo de produtos de consumo com marca, EAN, categoria e associações.","en":"Consumer product catalog with brand, EAN, category, and associations."},
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "external_ref": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Referência Externa",
        "en": "External Reference"
      },
      "description": {
        "pt": "Referência externa do registo noutros sistemas.",
        "en": "External reference of the record in other systems."
      }
    },
    "name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "brand": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Marca",
        "en": "Brand"
      },
      "description": {
        "pt": "Marca principal do produto.",
        "en": "Main product brand."
      }
    },
    "subbrand": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Submarca",
        "en": "Subbrand"
      },
      "description": {
        "pt": "Submarca ou linha do produto.",
        "en": "Product subbrand or line."
      }
    },
    "ean": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "EAN",
        "en": "EAN"
      },
      "description": {
        "pt": "Código de barras EAN do produto.",
        "en": "Product EAN barcode."
      }
    },
    "min_stock": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Stock Mínimo",
        "en": "Minimum Stock"
      },
      "description": {
        "pt": "Quantidade mínima de stock recomendada.",
        "en": "Recommended minimum stock quantity."
      }
    },
    "order": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Ordem",
        "en": "Order"
      },
      "description": {
        "pt": "Ordem de apresentação ou sequência.",
        "en": "Display or sequence order."
      }
    },
    "category": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Categoria",
        "en": "Category"
      },
      "description": {
        "pt": "Categoria do produto.",
        "en": "Product category."
      }
    },
    "main_category": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Categoria Principal",
        "en": "Main Category"
      },
      "short_name": {
        "pt": "Categoria",
        "en": "Category"
      },
      "description": {
        "pt": "Associação à categoria principal do produto.",
        "en": "Association to the product main category."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "category",
            "counterpart_association_att": "linked_products"
          }
        ]
      }
    },
    "related_products": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Produtos Relacionados",
        "en": "Related Products"
      },
      "short_name": {
        "pt": "Relacionados",
        "en": "Related"
      },
      "description": {
        "pt": "Produtos associados ou complementares.",
        "en": "Associated or complementary products."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "product",
            "counterpart_association_att": "related_products"
          }
        ]
      }
    },
    "label": {
      "attribute_kind": [
        "derived"
      ],
      "name": {
        "pt": "Etiqueta",
        "en": "Label"
      },
      "short_name": {
        "pt": "Etiqueta",
        "en": "Label"
      },
      "description": {
        "pt": "Etiqueta calculada combinando marca e nome do produto.",
        "en": "Derived label combining product brand and name."
      },
      "derived": {
        "mode": "function",
        "fn": "return [ctx.record.brand, ctx.record.name].filter(Boolean).join(' — ');",
        "type": "string"
      }
    },
    "reorder_point": {
      "attribute_kind": [
        "derived"
      ],
      "name": {
        "pt": "Ponto de Encomenda",
        "en": "Reorder Point"
      },
      "short_name": {
        "pt": "Encomenda",
        "en": "Reorder"
      },
      "description": {
        "pt": "Ponto de reposição calculado a partir do stock mínimo.",
        "en": "Reorder threshold calculated from minimum stock."
      },
      "derived": {
        "mode": "expression",
        "expression": "min_stock * 2",
        "type": "int",
        "cache": true,
        "dependencies": {
          "atts": [
            "min_stock"
          ]
        }
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ],
    "category": [
      { "electronics": { "pt": "Eletrónica", "en": "Electronics", "es": "Electrónica", "fr": "Électronique", "it": "Elettronica", "de": "Elektronik" } },
      { "clothing": { "pt": "Roupa", "en": "Clothing", "es": "Ropa", "fr": "Vêtements", "it": "Abbigliamento", "de": "Kleidung" } },
      { "food": { "pt": "Alimentação", "en": "Food", "es": "Alimentación", "fr": "Alimentation", "it": "Alimentari", "de": "Lebensmittel" } }
    ]
  },
  "rel_options": {
    "editable": true,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "right",
    "label_field_top_down": true,
    "OnDoubleClickAction": "view",
  },
  "items": [
    ["1", "1", "PURINA DOG Chow Adulto", "Nestle", "PURINA", "7613036584307", 10, 1, "1", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","category","1"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","product","2"]]}],
    ["2", "2", "Purina ONE Supreme Adult", "Nestle", "PURINA", "7613036584312", 10, 3, "2", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","category","2"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","product","1"]]}],
    ["3", "3", "Garden Gourmet à base de proteína vegetal", "Nestle", "Garden Gourmet", "7613036584313", 5, 5, "3", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ["4", "4", "Tablete de Chocolate Nestlé Classic", "Nestle", "Nestle", "7613036584314", 5, 7, "4", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","product","5"],["-2","product","6"]]}],
    ["5", "5", "Bombons Nestlé Sensations", "Nestle", "Nestle", "7613036584315", 0, 9, "4", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","product","4"]]}],
    ["6", "6", "Barras de Chocolate Nestlé Crunch", "Nestle", "Nestle", "7613036584316", 0, 11, "4", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","product","4"]]}],
    ["7", "7", "CINI MINIS Churros", "Nestle", "Nestle", "7613036584317", 5, 13, "5", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ["8", "8", "CHEERIOS Mel 375 g", "Nestle", "Nestle", "7613034626847", 10, 15, "5", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ["9", "9", "NESCAFÉ Classic 200 mg", "Nestle", "NESCAFÉ", "7613035304003", 10, 17, "6", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ["10", "10", "SICAL Torrado", "Nestle", "SICAL", "7613035304008", 10, 19, "6", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ["11", "11", "Bolero Bebida de Cevada", "Nestle", "Bolero", "7613035304013", 10, 21, "6", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ["12", "12", "Natas Longa Vida", "Nestle", "Longa Vida", "7613035304018", 10, 23, "7", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ["13", "13", "Iogurte grego Lindahls rico em proteína", "Nestle", "Lindahls", "7613035304023", 10, 25, "7", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ["14", "14", "Arroz de Marisco Longa Vida", "Nestle", "Longa Vida", "7613035304028", 5, 27, "9", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ["15", "15", "Miúdos Nutrição Infantil NAN", "Nestle", "NAN", "7613035304033", 10, 29, "11", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}]
  ]
};

/**
 * Category entity — product categories with back-reference association to products.
 * Columns: id, external_ref, name, linked_products (association → product.main_category)
 * Has sample data: 12 categories.
 * Note: Spelling issues in item data — "Cofee" (should be "Coffee"), "Nutricion" (should be "Nutrition"),
 * "Deserts" (should be "Desserts").
 */
export const CATEGORIES_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "category",
  "title": {"pt":"Categoria","en":"Category"},
  "_i18n_desc": {"pt":"Categorias de produtos com associação de retorno aos produtos.","en":"Product categories with back-reference association to products."},
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "external_ref": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Referência Externa",
        "en": "External Reference"
      },
      "description": {
        "pt": "Referência externa do registo noutros sistemas.",
        "en": "External reference of the record in other systems."
      }
    },
    "name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "linked_products": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Produtos Associados",
        "en": "Linked Products"
      },
      "short_name": {
        "pt": "Produtos",
        "en": "Products"
      },
      "description": {
        "pt": "Produtos associados a esta categoria.",
        "en": "Products linked to this category."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "product",
            "counterpart_association_att": "main_category"
          }
        ]
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": true,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
    "label_field_top_down": true,
    "OnDoubleClickAction": "view",
  },
  "items": [
    ['1','1','Dog Food', {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","product","1"]]}],
    ['2','2','Cat Food', {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","product","2"]]}],
    ['3','3','Vegetarian Food', {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ['4','4','Chocolate', {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ['5','5','Cereals', {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ['6','6','Cofee and Beverages', {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ['7','7','Milk and Deserts', {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ['8','8','Clinical Nutricion', {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ['9','9','Cooking', {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ['10','10','Cofee machines', {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ['11','11','Child nutrition', {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}],
    ['12','12','Proteins and Vitamins', {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}]
  ]
};

/**
 * Stock item entity — inventory records per distributor/warehouse/product/batch.
 * Columns: id, stock_date, distributor_id/name, postal_code, dist_wharehouse_id,
 *          wharehouse_name, postal_code_wharehouse, product_code/name,
 *          available_stock, blocked_stock, batch, batch_expiration_date, category
 * Has sample data: 75 stock rows across 2 distributors, 2 time periods, multiple warehouses.
 * Note: "wharehouse" typo in column names (should be "warehouse").
 * Note: Uses lowercase `id` column name.
 */
export const STOCKS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "stock_item",
  "title": {"pt":"Item de Stock","en":"Stock Item"},
  "_i18n_desc": {"pt":"Registos de inventário por distribuidor, armazém, produto e lote.","en":"Inventory records by distributor, warehouse, product, and batch."},
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "stock_date": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data de Stock",
        "en": "Stock Date"
      },
      "description": {
        "pt": "Data de referência da fotografia de stock.",
        "en": "Reference date of the stock snapshot."
      }
    },
    "distributor_id": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID do Distribuidor",
        "en": "Distributor ID"
      },
      "description": {
        "pt": "Identificador do distribuidor.",
        "en": "Distributor identifier."
      }
    },
    "distributor_name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome do Distribuidor",
        "en": "Distributor Name"
      },
      "description": {
        "pt": "Nome do distribuidor.",
        "en": "Distributor name."
      }
    },
    "postal_code": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal",
        "en": "Postal Code"
      },
      "description": {
        "pt": "Código postal do distribuidor.",
        "en": "Distributor postal code."
      }
    },
    "dist_wharehouse_id": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID do Armazém do Distribuidor",
        "en": "Distributor Warehouse ID"
      },
      "description": {
        "pt": "Identificador do armazém no distribuidor.",
        "en": "Warehouse identifier at the distributor."
      }
    },
    "wharehouse_name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome do Armazém",
        "en": "Warehouse Name"
      },
      "description": {
        "pt": "Nome do armazém.",
        "en": "Warehouse name."
      }
    },
    "postal_code_wharehouse": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal do Armazém",
        "en": "Warehouse Postal Code"
      },
      "description": {
        "pt": "Código postal do armazém.",
        "en": "Warehouse postal code."
      }
    },
    "product_code": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código do Produto",
        "en": "Product Code"
      },
      "description": {
        "pt": "Código ou EAN do produto.",
        "en": "Product code or EAN."
      }
    },
    "product_name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome do Produto",
        "en": "Product Name"
      },
      "description": {
        "pt": "Designação do produto.",
        "en": "Product name."
      }
    },
    "available_stock": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Stock Disponível",
        "en": "Available Stock"
      },
      "description": {
        "pt": "Quantidade de stock disponível.",
        "en": "Available stock quantity."
      }
    },
    "blocked_stock": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Stock Bloqueado",
        "en": "Blocked Stock"
      },
      "description": {
        "pt": "Quantidade de stock bloqueado.",
        "en": "Blocked stock quantity."
      }
    },
    "batch": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Lote",
        "en": "Batch"
      },
      "description": {
        "pt": "Número ou código do lote.",
        "en": "Batch number or code."
      }
    },
    "batch_expiration_date": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data de Validade do Lote",
        "en": "Batch Expiration Date"
      },
      "description": {
        "pt": "Data de validade do lote de produto.",
        "en": "Expiration date of the product batch."
      }
    },
    "category": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Categoria",
        "en": "Category"
      },
      "description": {
        "pt": "Categoria do produto.",
        "en": "Product category."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
    "label_field_top_down": true,
    "OnDoubleClickAction": "view",
  },
  "items": [
    ["1","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613036584307","PURINA DOG Chow Adulto",23,0,"0521","25/10/2026","1"],
    ["2","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613036584312","Purina ONE Supreme Adult",333,0,"09467","26/10/2026","2"],
    ["3","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613036584313","Garden Gourmet à base de proteína vegetal",33,0,"237823","27/10/2026","3"],
    ["4","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613036584314","Tablete de Chocolate Nestlé Classic",33,0,"23832","28/10/2026","4"],
    ["5","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613036584315","Bombons Nestlé Sensations",33,0,"2732","29/10/2026","4"],
    ["6","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613036584316","Barras de Chocolate Nestlé Crunch",4,0,"234","30/10/2026","4"],
    ["7","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613036584317","CINI MINIS Churros",33,0,"123","31/10/2026","5"],
    ["8","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613034626847","CHEERIOS Mel 375 g",33,0,"123","1/11/2026","5"],
    ["9","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613035304003","NESCAFÉ Classic 200 mg",33,0,"3d324","2/11/2026","6"],
    ["10","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613035304008","SICAL Torrado",33,0,"3234x","3/11/2026","6"],
    ["11","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613035304013","Bolero Bebida de Cevada",33,0,"x234","4/11/2026","6"],
    ["12","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613035304018","Natas Longa Vida",23,0,"32x","15/11/2025","7"],
    ["13","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613035304023","Iogurte grego Lindahls rico em proteína",33,0,"32xc","16/11/2025","7"],
    ["14","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613035304028","Arroz de Marisco Longa Vida",1,0,"42234","7/11/2026","9"],
    ["15","30/9/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613035304033","Miúdos Nutrição Infantil NAN",10,0,"42243","8/11/2026","11"],
    ["16","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613036584307","PURINA DOG Chow Adulto",45,0,"0521","25/10/2026","1"],
    ["17","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613036584312","Purina ONE Supreme Adult",40,0,"09467","26/10/2026","2"],
    ["18","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613036584313","Garden Gourmet à base de proteína vegetal",9,0,"237823","27/10/2026","3"],
    ["19","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613036584314","Tablete de Chocolate Nestlé Classic",30,0,"23832","28/10/2026","4"],
    ["20","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613036584315","Bombons Nestlé Sensations",3,0,"2732","29/10/2026","4"],
    ["21","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613036584316","Barras de Chocolate Nestlé Crunch",3,0,"234","30/10/2026","4"],
    ["22","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613036584317","CINI MINIS Churros",3,0,"123","31/10/2026","5"],
    ["23","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613034626847","CHEERIOS Mel 375 g",50,0,"123","1/11/2026","5"],
    ["24","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613035304003","NESCAFÉ Classic 200 mg",50,0,"3d324","2/11/2026","6"],
    ["25","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613035304008","SICAL Torrado",25,0,"3234x","3/11/2026","6"],
    ["26","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613035304013","Bolero Bebida de Cevada",15,0,"x234","4/11/2026","6"],
    ["27","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613035304018","Natas Longa Vida",15,0,"32x","15/11/2025","7"],
    ["28","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613035304023","Iogurte grego Lindahls rico em proteína",13,0,"32xc","16/11/2025","7"],
    ["29","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613035304028","Arroz de Marisco Longa Vida",1,0,"42234","7/11/2026","9"],
    ["30","30/9/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613035304033","Miúdos Nutrição Infantil NAN",30,0,"3373737","8/12/2026","11"],
    ["31","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613036584307","PURINA DOG Chow Adulto",40,0,"0521","25/10/2026","1"],
    ["32","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613036584312","Purina ONE Supreme Adult",45,0,"09467","26/10/2026","2"],
    ["33","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613036584313","Garden Gourmet à base de proteína vegetal",6,0,"237823","27/10/2026","3"],
    ["34","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613036584314","Tablete de Chocolate Nestlé Classic",25,0,"23832","28/10/2026","4"],
    ["35","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613036584315","Bombons Nestlé Sensations",4,0,"2732","29/10/2026","4"],
    ["36","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613036584316","Barras de Chocolate Nestlé Crunch",4,0,"234","30/10/2026","4"],
    ["37","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613036584317","CINI MINIS Churros",10,0,"123","31/10/2026","5"],
    ["38","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613034626847","CHEERIOS Mel 375 g",8,0,"123","1/11/2026","5"],
    ["39","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613035304003","NESCAFÉ Classic 200 mg",9,0,"3d324","2/11/2026","6"],
    ["40","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613035304008","SICAL Torrado",4,0,"3234x","3/11/2026","6"],
    ["41","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613035304013","Bolero Bebida de Cevada",4,0,"x234","4/11/2026","6"],
    ["42","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613035304018","Natas Longa Vida",23,0,"32x","15/11/2025","7"],
    ["43","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613035304023","Iogurte grego Lindahls rico em proteína",30,0,"32xc","16/11/2025","7"],
    ["44","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613035304028","Arroz de Marisco Longa Vida",1,0,"42234","7/11/2026","9"],
    ["45","31/10/2025","1","Pingo doce","1000","010","AZAMBUJA","2050-275","7613035304033","Miúdos Nutrição Infantil NAN",10,0,"42243","8/11/2026","11"],
    ["46","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613036584307","PURINA DOG Chow Adulto",500,0,"0521","25/10/2026","1"],
    ["47","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613036584312","Purina ONE Supreme Adult",450,0,"09467","26/10/2026","2"],
    ["48","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613036584313","Garden Gourmet à base de proteína vegetal",6,0,"237823","27/10/2026","3"],
    ["49","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613036584314","Tablete de Chocolate Nestlé Classic",50,0,"23832","28/10/2026","4"],
    ["50","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613036584315","Bombons Nestlé Sensations",0,0,"2732","29/10/2026","4"],
    ["51","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613036584316","Barras de Chocolate Nestlé Crunch",0,0,"234","30/10/2026","4"],
    ["52","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613036584317","CINI MINIS Churros",30,0,"123","31/10/2026","5"],
    ["53","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613034626847","CHEERIOS Mel 375 g",90,0,"123","1/11/2026","5"],
    ["54","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613035304003","NESCAFÉ Classic 200 mg",90,0,"3d324","2/11/2026","6"],
    ["55","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613035304008","SICAL Torrado",50,0,"3234x","3/11/2026","6"],
    ["56","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613035304013","Bolero Bebida de Cevada",25,0,"x234","4/11/2026","6"],
    ["57","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613035304018","Natas Longa Vida",25,0,"32x","15/11/2025","7"],
    ["58","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613035304023","Iogurte grego Lindahls rico em proteína",23,0,"32xc","16/11/2025","7"],
    ["59","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613035304028","Arroz de Marisco Longa Vida",5,0,"42234","7/11/2026","9"],
    ["60","31/10/2025","1","Modelo","2000","010","AZAMBUJA","2050-522","7613035304033","Miúdos Nutrição Infantil NAN",50,0,"3373737","8/12/2026","11"],
    ["61","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613036584307","PURINA DOG Chow Adulto",234,0,"0521","25/10/2026","1"],
    ["62","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613036584312","Purina ONE Supreme Adult",243,0,"09467","26/10/2026","2"],
    ["63","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613036584313","Garden Gourmet à base de proteína vegetal",23,0,"237823","27/10/2026","3"],
    ["64","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613036584314","Tablete de Chocolate Nestlé Classic",4,0,"23832","28/10/2026","4"],
    ["65","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613036584315","Bombons Nestlé Sensations",0,0,"2732","29/10/2026","4"],
    ["66","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613036584316","Barras de Chocolate Nestlé Crunch",4,0,"234","30/10/2026","4"],
    ["67","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613036584317","CINI MINIS Churros",34,0,"123","31/10/2026","5"],
    ["68","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613034626847","CHEERIOS Mel 375 g",423,0,"123","1/11/2026","5"],
    ["69","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613035304003","NESCAFÉ Classic 200 mg",24,0,"3d324","2/11/2026","6"],
    ["70","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613035304008","SICAL Torrado",24,0,"3234x","3/11/2026","6"],
    ["71","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613035304013","Bolero Bebida de Cevada",21,0,"x234","4/11/2026","6"],
    ["72","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613035304018","Natas Longa Vida",13,0,"32x","15/11/2025","7"],
    ["73","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613035304023","Iogurte grego Lindahls rico em proteína",13,0,"32xc","16/11/2025","7"],
    ["74","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613035304028","Arroz de Marisco Longa Vida",13,0,"42234","7/11/2026","9"],
    ["75","31/10/2025","1","Modelo","2000","010","MAIA","4470-177","7613035304033","Miúdos Nutrição Infantil NAN",30,0,"3373737","8/12/2026","11"]
  ]
};

/**
 * Pricelist entity — product prices across date ranges.
 * Columns: id, start_date, end_date, pl_name, product_id, price
 * Has sample data: 30 price entries across 2 years (2024, 2025) for 15 products.
 * Note: `price` uses "float" kind; `product_id` is a plain "string" rather than an association.
 */
export const PRICELISTS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "pricelist",
  "title": {"pt":"Lista de Preços","en":"Pricelist"},
  "_i18n_desc": {"pt":"Preços de produtos por intervalo de datas.","en":"Product prices across date ranges."},
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "start_date": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data de Início",
        "en": "Start Date"
      },
      "description": {
        "pt": "Data de início de vigência do preço.",
        "en": "Price effective start date."
      }
    },
    "end_date": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data de Fim",
        "en": "End Date"
      },
      "description": {
        "pt": "Data de fim de vigência do preço.",
        "en": "Price effective end date."
      }
    },
    "pl_name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome da Lista de Preços",
        "en": "Pricelist Name"
      },
      "description": {
        "pt": "Nome ou ano da lista de preços.",
        "en": "Name or year of the pricelist."
      }
    },
    "product_id": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID do Produto",
        "en": "Product ID"
      },
      "description": {
        "pt": "Identificador do produto.",
        "en": "Product identifier."
      }
    },
    "price": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Preço",
        "en": "Price"
      },
      "description": {
        "pt": "Preço unitário do produto.",
        "en": "Unit price of the product."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
    "label_field_top_down": true,
    "OnDoubleClickAction": "view",
  },
  "items": [
    ['1','1/1/2024','31/12/2024','2024','1',35.56],
    ['2','1/1/2024','31/12/2024','2024','2',66.9],
    ['3','1/1/2024','31/12/2024','2024','3',3.99],
    ['4','1/1/2024','31/12/2024','2024','4',3.99],
    ['5','1/1/2024','31/12/2024','2024','5',12.74],
    ['6','1/1/2024','31/12/2024','2024','6',2.34],
    ['7','1/1/2024','31/12/2024','2024','7',4.59],
    ['8','1/1/2024','31/12/2024','2024','8',3.99],
    ['9','1/1/2024','31/12/2024','2024','9',7.89],
    ['10','1/1/2024','31/12/2024','2024','10',5.6],
    ['11','1/1/2024','31/12/2024','2024','11',2.79],
    ['12','1/1/2024','31/12/2024','2024','12',2.3],
    ['13','1/1/2024','31/12/2024','2024','13',4.49],
    ['14','1/1/2024','31/12/2024','2024','14',14.5],
    ['15','1/1/2024','31/12/2024','2024','15',23],
    ['16','1/1/2025','31/12/2025','2025','1',36],
    ['17','1/1/2025','31/12/2025','2025','2',67.5],
    ['18','1/1/2025','31/12/2025','2025','3',4.2],
    ['19','1/1/2025','31/12/2025','2025','4',3.99],
    ['20','1/1/2025','31/12/2025','2025','5',14],
    ['21','1/1/2025','31/12/2025','2025','6',2.34],
    ['22','1/1/2025','31/12/2025','2025','7',6],
    ['23','1/1/2025','31/12/2025','2025','8',3.99],
    ['24','1/1/2025','31/12/2025','2025','9',7.89],
    ['25','1/1/2025','31/12/2025','2025','10',5.6],
    ['26','1/1/2025','31/12/2025','2025','11',3.4],
    ['27','1/1/2025','31/12/2025','2025','12',2.5],
    ['28','1/1/2025','31/12/2025','2025','13',4.99],
    ['29','1/1/2025','31/12/2025','2025','14',13.9],
    ['30','1/1/2025','31/12/2025','2025','15',24.4]
  ]
};

/**
 * Admin user entity — system user accounts with authentication fields.
 * Columns: ID, IntegrationID, UserName, Password, Name, Email, Phone, Active,
 *          LastLogin, Locale, PasswordDate, PasswordExpired, IsExternal, ExternalUser,
 *          Notes, UserCode, HasMFA, MFAKey, FailedAttempts, FailedAttemptDate
 * No sample data (empty items). Uses uppercase `ID` column.
 */
export const USERS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "admin_user",
  "title": {"pt":"Utilizador de Administração","en":"Admin User"},
  "_i18n_desc": {"pt":"Contas de utilizador do sistema com credenciais, estado de acesso e nível de interface.","en":"System user accounts with credentials, access status, and interface level."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "IntegrationID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID de Integração",
        "en": "Integration ID"
      },
      "description": {
        "pt": "Identificador utilizado para integração com sistemas externos.",
        "en": "Identifier used for integration with external systems."
      }
    },
    "UserName": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome de Utilizador",
        "en": "Username"
      },
      "description": {
        "pt": "Identificador de início de sessão do utilizador.",
        "en": "User login identifier."
      }
    },
    "Password": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Palavra-Passe",
        "en": "Password"
      },
      "description": {
        "pt": "Palavra-passe de acesso do utilizador.",
        "en": "User access password."
      }
    },
    "Name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "Email": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Email",
        "en": "Email"
      },
      "description": {
        "pt": "Endereço de correio eletrónico do utilizador.",
        "en": "User email address."
      }
    },
    "Phone": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Telefone",
        "en": "Phone"
      },
      "description": {
        "pt": "Número de telefone de contacto.",
        "en": "Contact phone number."
      }
    },
    "Active": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Ativo",
        "en": "Active"
      },
      "description": {
        "pt": "Indica se o registo está ativo.",
        "en": "Indicates whether the record is active."
      }
    },
    "LastLogin": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Último Acesso",
        "en": "Last Login"
      },
      "description": {
        "pt": "Data e hora do último início de sessão.",
        "en": "Date and time of the last login."
      }
    },
    "Locale": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Idioma",
        "en": "Locale"
      },
      "description": {
        "pt": "Código de idioma e região do utilizador.",
        "en": "User language and region code."
      }
    },
    "PasswordDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data da Palavra-Passe",
        "en": "Password Date"
      },
      "description": {
        "pt": "Data da última definição da palavra-passe.",
        "en": "Date the password was last set."
      }
    },
    "PasswordExpired": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Palavra-Passe Expirada",
        "en": "Password Expired"
      },
      "description": {
        "pt": "Indica se a palavra-passe expirou e exige alteração.",
        "en": "Indicates whether the password has expired and requires reset."
      }
    },
    "IsExternal": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Utilizador Externo",
        "en": "Is External"
      },
      "description": {
        "pt": "Indica se a conta pertence a um utilizador externo.",
        "en": "Indicates whether the account belongs to an external user."
      }
    },
    "ExternalUser": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Identificador Externo",
        "en": "External User"
      },
      "description": {
        "pt": "Identificador do utilizador no fornecedor externo.",
        "en": "User identifier in the external identity provider."
      }
    },
    "Notes": {
      "attribute_kind": [
        "textarea"
      ],
      "name": {
        "pt": "Notas",
        "en": "Notes"
      },
      "description": {
        "pt": "Observações e notas adicionais.",
        "en": "Additional notes and remarks."
      }
    },
    "UserCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código de Utilizador",
        "en": "User Code"
      },
      "description": {
        "pt": "Código interno ou de referência do utilizador.",
        "en": "Internal or reference code of the user."
      }
    },
    "HasMFA": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Tem MFA",
        "en": "Has MFA"
      },
      "description": {
        "pt": "Indica se a autenticação multifator (MFA) está ativa.",
        "en": "Indicates whether multi-factor authentication (MFA) is enabled."
      }
    },
    "MFAKey": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Chave MFA",
        "en": "MFA Key"
      },
      "description": {
        "pt": "Chave configurada para autenticação multifator.",
        "en": "Configured key for multi-factor authentication."
      }
    },
    "FailedAttempts": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Tentativas Falhadas",
        "en": "Failed Attempts"
      },
      "description": {
        "pt": "Número de tentativas falhadas de início de sessão.",
        "en": "Number of failed login attempts."
      }
    },
    "FailedAttemptDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data da Tentativa Falhada",
        "en": "Failed Attempt Date"
      },
      "description": {
        "pt": "Data e hora da última tentativa falhada.",
        "en": "Date and time of the last failed attempt."
      }
    },
    "InterfaceLevel": {
      "attribute_kind": [
        "select"
      ],
      "name": {
        "pt": "Nível de Interface",
        "en": "Interface Level"
      },
      "description": {
        "pt": "Nível de experiência do utilizador na interface.",
        "en": "User experience level in the interface."
      },
      "options": {
        "0": [
          {
            "0": {
              "pt": "Novato",
              "en": "Novice",
              "es": "Novato",
              "fr": "Novice",
              "it": "Principiante",
              "de": "Anfänger"
            }
          }
        ],
        "5": [
          {
            "5": {
              "pt": "Intermédio",
              "en": "Intermediate",
              "es": "Intermedio",
              "fr": "Intermédiaire",
              "it": "Intermedio",
              "de": "Fortgeschritten"
            }
          }
        ],
        "10": [
          {
            "10": {
              "pt": "Avançado",
              "en": "Advanced",
              "es": "Avanzado",
              "fr": "Avancé",
              "it": "Avanzato",
              "de": "Experte"
            }
          }
        ]
      }
    },
    "InterfaceScore": {
      "attribute_kind": [
        "number"
      ],
      "name": {
        "pt": "Pontuação de Interface",
        "en": "Interface Score"
      },
      "description": {
        "pt": "Pontuação acumulada de domínio da interface.",
        "en": "Accumulated interface mastery score."
      },
      "default_value": 0
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Audit log entity — system audit trail records.
 * Columns: ID, CompanyID, UserID, Date, Context, Action, EndDate, Error
 * No sample data. Uses uppercase `ID`.
 */
export const AUDITLOG_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "admin_auditlog",
  "title": {"pt":"Registo de Auditoria","en":"Audit Log"},
  "_i18n_desc": {"pt":"Registo de ações administrativas, datas de execução e eventuais erros.","en":"Log of administrative actions, execution timestamps, and errors."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "CompanyID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID da Empresa",
        "en": "Company ID"
      },
      "description": {
        "pt": "Identificador da empresa associada.",
        "en": "Identifier of the associated company."
      }
    },
    "UserID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID do Utilizador",
        "en": "User ID"
      },
      "description": {
        "pt": "Identificador do utilizador que executou a ação.",
        "en": "Identifier of the user who performed the action."
      }
    },
    "Date": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data",
        "en": "Date"
      },
      "description": {
        "pt": "Data e hora de início da ação registada.",
        "en": "Start date and time of the logged action."
      }
    },
    "Context": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Contexto",
        "en": "Context"
      },
      "description": {
        "pt": "Módulo ou contexto onde a ação ocorreu.",
        "en": "Module or context where the action occurred."
      }
    },
    "Action": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Ação",
        "en": "Action"
      },
      "description": {
        "pt": "Tipo de ação executada.",
        "en": "Type of action performed."
      }
    },
    "EndDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data de Fim",
        "en": "End Date"
      },
      "description": {
        "pt": "Data e hora de fim.",
        "en": "End date and time."
      }
    },
    "Error": {
      "attribute_kind": [
        "textarea"
      ],
      "name": {
        "pt": "Erro",
        "en": "Error"
      },
      "description": {
        "pt": "Detalhes de erro caso a ação tenha falhado.",
        "en": "Error details if the action failed."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Company type entity — classification types for companies.
 * Columns: ID, Name, references (association → company.CompanyTypeID)
 * Has sample data: 3 company types with embedded association sub-relations.
 * Includes `log: []`. Has minimal rel_options (missing editable, show_id, show_column_kind, etc.).
 */
export const COMPANY_TYPES_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "company_type",
  "title": {"pt":"Tipo de Empresa","en":"Company Type"},
  "_i18n_desc": {"pt":"Classificação de tipos de empresa e respetivas referências associadas.","en":"Classification of company types and their associated references."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "references": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Referências",
        "en": "References"
      },
      "short_name": {
        "pt": "Referências",
        "en": "Refs"
      },
      "description": {
        "pt": "Empresas associadas a este tipo de empresa.",
        "en": "Companies associated with this company type."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "company",
            "counterpart_association_att": "CompanyTypeID"
          }
        ]
      }
    }
  },
  "options": {
    "relation.single_item_mode": ["dialog", "right", "bottom"]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_hierarchy": true
  },
  "items": [
    [-1, "Company Type A", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[],"log":[]}],
    [-2, "Company Type B", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[],"log":[]}],
    [-3, "Company Type C", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[],"log":[]}]
  ],
  "log": []
};

/**
 * All stocks entity — aggregate stock view (same schema as STOCKS_JSON but named "stock").
 * Columns: identical to STOCKS_JSON (id through category).
 * Has same sample data as STOCKS_JSON (75 rows). Duplicate data set.
 * Has minimal rel_options (only editable, show_stats, single_item_mode).
 * Note: Same "wharehouse" typo as STOCKS_JSON.
 */
export const ALL_STOCKS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "stock",
  "title": {"pt":"Stock","en":"Stock"},
  "_i18n_desc": {"pt":"Registos gerais de stock por distribuidor, armazém, produto e lote.","en":"General stock records by distributor, warehouse, product, and batch."},
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "stock_date": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data de Stock",
        "en": "Stock Date"
      },
      "description": {
        "pt": "Data de referência da fotografia de stock.",
        "en": "Reference date of the stock snapshot."
      }
    },
    "distributor_id": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID do Distribuidor",
        "en": "Distributor ID"
      },
      "description": {
        "pt": "Identificador do distribuidor.",
        "en": "Distributor identifier."
      }
    },
    "distributor_name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome do Distribuidor",
        "en": "Distributor Name"
      },
      "description": {
        "pt": "Nome do distribuidor.",
        "en": "Distributor name."
      }
    },
    "postal_code": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal",
        "en": "Postal Code"
      },
      "description": {
        "pt": "Código postal do distribuidor.",
        "en": "Distributor postal code."
      }
    },
    "dist_wharehouse_id": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID do Armazém do Distribuidor",
        "en": "Distributor Warehouse ID"
      },
      "description": {
        "pt": "Identificador do armazém no distribuidor.",
        "en": "Warehouse identifier at the distributor."
      }
    },
    "wharehouse_name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome do Armazém",
        "en": "Warehouse Name"
      },
      "description": {
        "pt": "Nome do armazém.",
        "en": "Warehouse name."
      }
    },
    "postal_code_wharehouse": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal do Armazém",
        "en": "Warehouse Postal Code"
      },
      "description": {
        "pt": "Código postal do armazém.",
        "en": "Warehouse postal code."
      }
    },
    "product_code": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código do Produto",
        "en": "Product Code"
      },
      "description": {
        "pt": "Código ou EAN do produto.",
        "en": "Product code or EAN."
      }
    },
    "product_name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome do Produto",
        "en": "Product Name"
      },
      "description": {
        "pt": "Designação do produto.",
        "en": "Product name."
      }
    },
    "available_stock": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Stock Disponível",
        "en": "Available Stock"
      },
      "description": {
        "pt": "Quantidade de stock disponível.",
        "en": "Available stock quantity."
      }
    },
    "blocked_stock": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Stock Bloqueado",
        "en": "Blocked Stock"
      },
      "description": {
        "pt": "Quantidade de stock bloqueado.",
        "en": "Blocked stock quantity."
      }
    },
    "batch": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Lote",
        "en": "Batch"
      },
      "description": {
        "pt": "Número ou código do lote.",
        "en": "Batch number or code."
      }
    },
    "batch_expiration_date": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data de Validade do Lote",
        "en": "Batch Expiration Date"
      },
      "description": {
        "pt": "Data de validade do lote de produto.",
        "en": "Expiration date of the product batch."
      }
    },
    "category": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Categoria",
        "en": "Category"
      },
      "description": {
        "pt": "Categoria do produto.",
        "en": "Product category."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_stats": true,
    "single_item_mode": "dialog",
  },
  "items": [
    ["1", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613036584307", "PURINA DOG Chow Adulto", 23, 0, "0521", "25/10/2026", "1"],
    ["2", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613036584312", "Purina ONE Supreme Adult", 333, 0, "09467", "26/10/2026", "2"],
    ["3", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613036584313", "Garden Gourmet à base de proteína vegetal", 33, 0, "237823", "27/10/2026", "3"],
    ["4", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613036584314", "Tablete de Chocolate Nestlé Classic", 33, 0, "23832", "28/10/2026", "4"],
    ["5", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613036584315", "Bombons Nestlé Sensations", 33, 0, "2732", "29/10/2026", "4"],
    ["6", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613036584316", "Barras de Chocolate Nestlé Crunch", 4, 0, "234", "30/10/2026", "4"],
    ["7", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613036584317", "CINI MINIS Churros", 33, 0, "123", "31/10/2026", "5"],
    ["8", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613034626847", "CHEERIOS Mel 375 g", 33, 0, "123", "1/11/2026", "5"],
    ["9", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613035304003", "NESCAFÉ Classic 200 mg", 33, 0, "3d324", "2/11/2026", "6"],
    ["10", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613035304008", "SICAL Torrado", 33, 0, "3234x", "3/11/2026", "6"],
    ["11", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613035304013", "Bolero Bebida de Cevada", 33, 0, "x234", "4/11/2026", "6"],
    ["12", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613035304018", "Natas Longa Vida", 23, 0, "32x", "15/11/2025", "7"],
    ["13", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613035304023", "Iogurte grego Lindahls rico em proteína", 33, 0, "32xc", "16/11/2025", "7"],
    ["14", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613035304028", "Arroz de Marisco Longa Vida", 1, 0, "42234", "7/11/2026", "9"],
    ["15", "30/9/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613035304033", "Miúdos Nutrição Infantil NAN", 10, 0, "42243", "8/11/2026", "11"],
    ["16", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613036584307", "PURINA DOG Chow Adulto", 45, 0, "0521", "25/10/2026", "1"],
    ["17", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613036584312", "Purina ONE Supreme Adult", 40, 0, "09467", "26/10/2026", "2"],
    ["18", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613036584313", "Garden Gourmet à base de proteína vegetal", 9, 0, "237823", "27/10/2026", "3"],
    ["19", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613036584314", "Tablete de Chocolate Nestlé Classic", 30, 0, "23832", "28/10/2026", "4"],
    ["20", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613036584315", "Bombons Nestlé Sensations", 3, 0, "2732", "29/10/2026", "4"],
    ["21", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613036584316", "Barras de Chocolate Nestlé Crunch", 3, 0, "234", "30/10/2026", "4"],
    ["22", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613036584317", "CINI MINIS Churros", 3, 0, "123", "31/10/2026", "5"],
    ["23", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613034626847", "CHEERIOS Mel 375 g", 50, 0, "123", "1/11/2026", "5"],
    ["24", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613035304003", "NESCAFÉ Classic 200 mg", 50, 0, "3d324", "2/11/2026", "6"],
    ["25", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613035304008", "SICAL Torrado", 25, 0, "3234x", "3/11/2026", "6"],
    ["26", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613035304013", "Bolero Bebida de Cevada", 15, 0, "x234", "4/11/2026", "6"],
    ["27", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613035304018", "Natas Longa Vida", 15, 0, "32x", "15/11/2025", "7"],
    ["28", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613035304023", "Iogurte grego Lindahls rico em proteína", 13, 0, "32xc", "16/11/2025", "7"],
    ["29", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613035304028", "Arroz de Marisco Longa Vida", 1, 0, "42234", "7/11/2026", "9"],
    ["30", "30/9/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613035304033", "Miúdos Nutrição Infantil NAN", 30, 0, "3373737", "8/12/2026", "11"],
    ["31", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613036584307", "PURINA DOG Chow Adulto", 40, 0, "0521", "25/10/2026", "1"],
    ["32", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613036584312", "Purina ONE Supreme Adult", 45, 0, "09467", "26/10/2026", "2"],
    ["33", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613036584313", "Garden Gourmet à base de proteína vegetal", 6, 0, "237823", "27/10/2026", "3"],
    ["34", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613036584314", "Tablete de Chocolate Nestlé Classic", 25, 0, "23832", "28/10/2026", "4"],
    ["35", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613036584315", "Bombons Nestlé Sensations", 4, 0, "2732", "29/10/2026", "4"],
    ["36", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613036584316", "Barras de Chocolate Nestlé Crunch", 4, 0, "234", "30/10/2026", "4"],
    ["37", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613036584317", "CINI MINIS Churros", 10, 0, "123", "31/10/2026", "5"],
    ["38", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613034626847", "CHEERIOS Mel 375 g", 8, 0, "123", "1/11/2026", "5"],
    ["39", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613035304003", "NESCAFÉ Classic 200 mg", 9, 0, "3d324", "2/11/2026", "6"],
    ["40", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613035304008", "SICAL Torrado", 4, 0, "3234x", "3/11/2026", "6"],
    ["41", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613035304013", "Bolero Bebida de Cevada", 4, 0, "x234", "4/11/2026", "6"],
    ["42", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613035304018", "Natas Longa Vida", 23, 0, "32x", "15/11/2025", "7"],
    ["43", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613035304023", "Iogurte grego Lindahls rico em proteína", 30, 0, "32xc", "16/11/2025", "7"],
    ["44", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613035304028", "Arroz de Marisco Longa Vida", 1, 0, "42234", "7/11/2026", "9"],
    ["45", "31/10/2025", "1", "Pingo doce", "1000", "010", "AZAMBUJA", "2050-275", "7613035304033", "Miúdos Nutrição Infantil NAN", 10, 0, "42243", "8/11/2026", "11"],
    ["46", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613036584307", "PURINA DOG Chow Adulto", 500, 0, "0521", "25/10/2026", "1"],
    ["47", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613036584312", "Purina ONE Supreme Adult", 450, 0, "09467", "26/10/2026", "2"],
    ["48", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613036584313", "Garden Gourmet à base de proteína vegetal", 6, 0, "237823", "27/10/2026", "3"],
    ["49", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613036584314", "Tablete de Chocolate Nestlé Classic", 50, 0, "23832", "28/10/2026", "4"],
    ["50", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613036584315", "Bombons Nestlé Sensations", 0, 0, "2732", "29/10/2026", "4"],
    ["51", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613036584316", "Barras de Chocolate Nestlé Crunch", 0, 0, "234", "30/10/2026", "4"],
    ["52", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613036584317", "CINI MINIS Churros", 30, 0, "123", "31/10/2026", "5"],
    ["53", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613034626847", "CHEERIOS Mel 375 g", 90, 0, "123", "1/11/2026", "5"],
    ["54", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613035304003", "NESCAFÉ Classic 200 mg", 90, 0, "3d324", "2/11/2026", "6"],
    ["55", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613035304008", "SICAL Torrado", 50, 0, "3234x", "3/11/2026", "6"],
    ["56", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613035304013", "Bolero Bebida de Cevada", 25, 0, "x234", "4/11/2026", "6"],
    ["57", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613035304018", "Natas Longa Vida", 25, 0, "32x", "15/11/2025", "7"],
    ["58", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613035304023", "Iogurte grego Lindahls rico em proteína", 23, 0, "32xc", "16/11/2025", "7"],
    ["59", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613035304028", "Arroz de Marisco Longa Vida", 5, 0, "42234", "7/11/2026", "9"],
    ["60", "31/10/2025", "1", "Modelo", "2000", "010", "AZAMBUJA", "2050-522", "7613035304033", "Miúdos Nutrição Infantil NAN", 50, 0, "3373737", "8/12/2026", "11"],
    ["61", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613036584307", "PURINA DOG Chow Adulto", 234, 0, "0521", "25/10/2026", "1"],
    ["62", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613036584312", "Purina ONE Supreme Adult", 243, 0, "09467", "26/10/2026", "2"],
    ["63", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613036584313", "Garden Gourmet à base de proteína vegetal", 23, 0, "237823", "27/10/2026", "3"],
    ["64", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613036584314", "Tablete de Chocolate Nestlé Classic", 4, 0, "23832", "28/10/2026", "4"],
    ["65", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613036584315", "Bombons Nestlé Sensations", 0, 0, "2732", "29/10/2026", "4"],
    ["66", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613036584316", "Barras de Chocolate Nestlé Crunch", 4, 0, "234", "30/10/2026", "4"],
    ["67", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613036584317", "CINI MINIS Churros", 34, 0, "123", "31/10/2026", "5"],
    ["68", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613034626847", "CHEERIOS Mel 375 g", 423, 0, "123", "1/11/2026", "5"],
    ["69", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613035304003", "NESCAFÉ Classic 200 mg", 24, 0, "3d324", "2/11/2026", "6"],
    ["70", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613035304008", "SICAL Torrado", 24, 0, "3234x", "3/11/2026", "6"],
    ["71", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613035304013", "Bolero Bebida de Cevada", 21, 0, "x234", "4/11/2026", "6"],
    ["72", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613035304018", "Natas Longa Vida", 13, 0, "32x", "15/11/2025", "7"],
    ["73", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613035304023", "Iogurte grego Lindahls rico em proteína", 13, 0, "32xc", "16/11/2025", "7"],
    ["74", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613035304028", "Arroz de Marisco Longa Vida", 13, 0, "42234", "7/11/2026", "9"],
    ["75", "31/10/2025", "1", "Modelo", "2000", "010", "MAIA", "4470-177", "7613035304033", "Miúdos Nutrição Infantil NAN", 30, 0, "3373737", "8/12/2026", "11"]
  ]
};

/**
 * Distributor entity — distribution partners with contact and integration info.
 * Columns: ID, Name, InternalID, Street, City, PostalCode, Country, TaxNumber,
 *          GLNCode, Inactive, IntegrationCode, CompanyTypeID, StateID, LastUpdated
 * No sample data. Uses uppercase `ID`.
 * Note: CompanyTypeID is plain "int" rather than association to company_type entity.
 */
export const DISTRIBUTOR_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "distributor",
  "title": {"pt":"Distribuidor","en":"Distributor"},
  "_i18n_desc": {"pt":"Empresas distribuidoras com morada, dados fiscais, código GLN e estado.","en":"Distributor companies with address, tax data, GLN code, and status."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "InternalID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID Interno",
        "en": "Internal ID"
      },
      "description": {
        "pt": "Identificador interno da entidade.",
        "en": "Internal entity identifier."
      }
    },
    "Street": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Rua",
        "en": "Street"
      },
      "description": {
        "pt": "Morada de rua.",
        "en": "Street address."
      }
    },
    "City": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Cidade",
        "en": "City"
      },
      "description": {
        "pt": "Cidade da morada.",
        "en": "Address city."
      }
    },
    "PostalCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal",
        "en": "Postal Code"
      },
      "description": {
        "pt": "Código postal da morada.",
        "en": "Address postal code."
      }
    },
    "Country": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "País",
        "en": "Country"
      },
      "description": {
        "pt": "País da morada.",
        "en": "Address country."
      }
    },
    "TaxNumber": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Número Fiscal",
        "en": "Tax Number"
      },
      "description": {
        "pt": "Número de identificação fiscal.",
        "en": "Tax identification number."
      }
    },
    "GLNCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código GLN",
        "en": "GLN Code"
      },
      "description": {
        "pt": "Código Global Location Number (GLN).",
        "en": "Global Location Number (GLN) code."
      }
    },
    "Inactive": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Inativo",
        "en": "Inactive"
      },
      "description": {
        "pt": "Indica se o registo está inativo.",
        "en": "Indicates whether the record is inactive."
      }
    },
    "IntegrationCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código de Integração",
        "en": "Integration Code"
      },
      "description": {
        "pt": "Código de integração com sistemas externos.",
        "en": "Integration code with external systems."
      }
    },
    "CompanyTypeID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Tipo de Empresa",
        "en": "Company Type ID"
      },
      "description": {
        "pt": "Identificador do tipo de empresa do distribuidor.",
        "en": "Identifier of the distributor company type."
      }
    },
    "StateID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Estado",
        "en": "State ID"
      },
      "description": {
        "pt": "Identificador do estado atual do registo.",
        "en": "Identifier of the current record state."
      }
    },
    "LastUpdated": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Última Atualização",
        "en": "Last Updated"
      },
      "description": {
        "pt": "Data e hora da última atualização do registo.",
        "en": "Date and time when the record was last updated."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Admin data management entity — data import/management records.
 * Columns: ID, ClientCompanyID (association → company.Ownership), DataType, StartDate,
 *          OriginalLoadID, Source, EDITableID, HistoryID, FileName, NumberOfLines
 * No sample data. Has association with counterpart_display_atts: [].
 */
export const ADMIN_DATA_MANAGEMENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "admin_data_management",
  "title": {"pt":"Gestão de Dados","en":"Data Management"},
  "_i18n_desc": {"pt":"Controlo de carregamentos e históricos de dados administrativos por empresa cliente.","en":"Control of administrative data loads and histories by client company."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "ClientCompanyID": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Empresa Cliente",
        "en": "Client Company"
      },
      "short_name": {
        "pt": "Cliente",
        "en": "Client"
      },
      "description": {
        "pt": "Empresa cliente proprietária dos dados.",
        "en": "Client company that owns the data."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company",
            "counterpart_association_att": "Ownership",
            "counterpart_display_atts": []
          }
        ]
      }
    },
    "DataType": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Tipo de Dados",
        "en": "Data Type"
      },
      "description": {
        "pt": "Código do tipo de dados carregados.",
        "en": "Code of the loaded data type."
      }
    },
    "StartDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data de Início",
        "en": "Start Date"
      },
      "description": {
        "pt": "Data e hora de início.",
        "en": "Start date and time."
      }
    },
    "OriginalLoadID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID do Carregamento Original",
        "en": "Original Load ID"
      },
      "description": {
        "pt": "Identificador do carregamento original.",
        "en": "Identifier of the original data load."
      }
    },
    "Source": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Origem",
        "en": "Source"
      },
      "description": {
        "pt": "Código da origem do carregamento.",
        "en": "Code of the load source."
      }
    },
    "EDITableID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID da Tabela EDI",
        "en": "EDI Table ID"
      },
      "description": {
        "pt": "Identificador da tabela EDI de origem.",
        "en": "Identifier of the source EDI table."
      }
    },
    "HistoryID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID de Histórico",
        "en": "History ID"
      },
      "description": {
        "pt": "Identificador do registo de histórico correspondente.",
        "en": "Identifier of the corresponding history record."
      }
    },
    "FileName": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome do Ficheiro",
        "en": "File Name"
      },
      "description": {
        "pt": "Nome do ficheiro carregado.",
        "en": "Name of the loaded file."
      }
    },
    "NumberOfLines": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Número de Linhas",
        "en": "Number of Lines"
      },
      "description": {
        "pt": "Número total de linhas processadas ou contidas no ficheiro.",
        "en": "Total number of lines processed or contained in the file."
      }
    }
  },
  "options": {
    "relation.single_item_mode": ["dialog", "right", "bottom"]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * User preferences entity — user profile/preferences with rich select options.
 * Columns: id, avatar (file), title/suffix/gender/gender_abbrev/department/preferred_language (select),
 *          first_name, last_name, short_name, full_name, company_name, job_title,
 *          duns_number/ein/ssn (text with validation_regex), buzzword, catch_phrase, slogan
 * Has sample data: 1 user record. Uses lowercase `id`.
 * Extensive 6-language translated options for select columns.
 * Note: duns_number, ein, ssn use object column syntax with `attribute_kind: ["text"]` and `validation_regex`.
 */
export const USER_PREFERENCES_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "user_preferences",
  "title": {"pt":"Preferências de Utilizador","en":"User Preferences"},
  "_i18n_desc": {"pt":"Perfil, preferências de idioma, dados profissionais e identificadores do utilizador.","en":"User profile, language preferences, professional data, and identifiers."},
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "avatar": {
      "attribute_kind": [
        "file"
      ],
      "name": {
        "pt": "Avatar",
        "en": "Avatar"
      },
      "description": {
        "pt": "Imagem de perfil do utilizador.",
        "en": "User profile image."
      }
    },
    "title": {
      "attribute_kind": [
        "select"
      ],
      "name": {
        "pt": "Título",
        "en": "Title"
      },
      "description": {
        "pt": "Título honorífico ou de tratamento.",
        "en": "Honorific or salutation title."
      }
    },
    "first_name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Primeiro Nome",
        "en": "First Name"
      },
      "description": {
        "pt": "Primeiro nome do utilizador.",
        "en": "User first name."
      }
    },
    "last_name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Apelido",
        "en": "Last Name"
      },
      "description": {
        "pt": "Apelido do utilizador.",
        "en": "User last name."
      }
    },
    "short_name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome Curto",
        "en": "Short Name"
      },
      "description": {
        "pt": "Nome abreviado de apresentação.",
        "en": "Abbreviated display name."
      }
    },
    "full_name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome Completo",
        "en": "Full Name"
      },
      "description": {
        "pt": "Nome completo do utilizador.",
        "en": "User full name."
      }
    },
    "suffix": {
      "attribute_kind": [
        "select"
      ],
      "name": {
        "pt": "Sufixo",
        "en": "Suffix"
      },
      "description": {
        "pt": "Sufixo do nome (ex.: Jr., Sr.).",
        "en": "Name suffix (e.g., Jr., Sr.)."
      }
    },
    "gender": {
      "attribute_kind": [
        "select"
      ],
      "name": {
        "pt": "Género",
        "en": "Gender"
      },
      "description": {
        "pt": "Género do utilizador.",
        "en": "User gender."
      }
    },
    "gender_abbrev": {
      "attribute_kind": [
        "select"
      ],
      "name": {
        "pt": "Abreviatura de Género",
        "en": "Gender Abbreviation"
      },
      "description": {
        "pt": "Abreviatura do género.",
        "en": "Gender abbreviation."
      }
    },
    "company_name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome da Empresa",
        "en": "Company Name"
      },
      "description": {
        "pt": "Nome da empresa do utilizador.",
        "en": "User company name."
      }
    },
    "department": {
      "attribute_kind": [
        "select"
      ],
      "name": {
        "pt": "Departamento",
        "en": "Department"
      },
      "description": {
        "pt": "Departamento onde o utilizador trabalha.",
        "en": "Department where the user works."
      }
    },
    "job_title": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Cargo",
        "en": "Job Title"
      },
      "description": {
        "pt": "Função ou cargo profissional.",
        "en": "Professional role or job title."
      }
    },
    "duns_number": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "pt": "Número DUNS",
        "en": "DUNS Number"
      },
      "description": {
        "pt": "Número de identificação empresarial DUNS.",
        "en": "DUNS business identification number."
      },
      "validation_regex": "^\\d{9}$"
    },
    "ein": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "pt": "EIN",
        "en": "EIN"
      },
      "description": {
        "pt": "Número de identificação de empregador (EIN).",
        "en": "Employer Identification Number (EIN)."
      },
      "validation_regex": "^\\d{2}-\\d{7}$"
    },
    "ssn": {
      "attribute_kind": [
        "text"
      ],
      "name": {
        "pt": "SSN",
        "en": "SSN"
      },
      "description": {
        "pt": "Número de segurança social (SSN).",
        "en": "Social Security Number (SSN)."
      },
      "validation_regex": "^\\d{3}-\\d{2}-\\d{4}$"
    },
    "preferred_language": {
      "attribute_kind": [
        "select"
      ],
      "name": {
        "pt": "Idioma Preferido",
        "en": "Preferred Language"
      },
      "description": {
        "pt": "Idioma preferido para a interface.",
        "en": "Preferred interface language."
      }
    },
    "buzzword": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Palavra-Chave",
        "en": "Buzzword"
      },
      "description": {
        "pt": "Expressão ou palavra-chave de destaque.",
        "en": "Highlight keyword or buzzword."
      }
    },
    "catch_phrase": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Frase de Impacto",
        "en": "Catch Phrase"
      },
      "description": {
        "pt": "Frase característica ou lema curto.",
        "en": "Characteristic catch phrase."
      }
    },
    "slogan": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Slogan",
        "en": "Slogan"
      },
      "description": {
        "pt": "Slogan da empresa ou perfil.",
        "en": "Company or profile slogan."
      }
    }
  },
  "options": {
    "relation.single_item_mode": ["dialog", "right", "bottom"],
    "title": [
      {"mr": {"pt":"Sr.", "en":"Mr.", "es":"Sr.", "fr":"M.", "it":"Sig.", "de":"Hr."}},
      {"ms": {"pt":"Sra.", "en":"Ms.", "es":"Sra.", "fr":"Mme", "it":"Sig.ra", "de":"Fr."}},
      {"dr": {"pt":"Dr.", "en":"Dr.", "es":"Dr.", "fr":"Dr", "it":"Dr.", "de":"Dr."}},
      {"prof": {"pt":"Prof.", "en":"Prof.", "es":"Prof.", "fr":"Prof.", "it":"Prof.", "de":"Prof."}}
    ],
    "suffix": [
      {"jr": {"pt":"Jr.", "en":"Jr.", "es":"Jr.", "fr":"Jr", "it":"Jr.", "de":"Jr."}},
      {"sr": {"pt":"Sr.", "en":"Sr.", "es":"Sr.", "fr":"Sr", "it":"Sr.", "de":"Sr."}},
      {"phd": {"pt":"Ph.D.", "en":"Ph.D.", "es":"Ph.D.", "fr":"Ph.D.", "it":"Ph.D.", "de":"Ph.D."}},
      {"md": {"pt":"M.D.", "en":"M.D.", "es":"M.D.", "fr":"M.D.", "it":"M.D.", "de":"M.D."}}
    ],
    "gender": [
      {"female": {"pt":"Feminino", "en":"Female", "es":"Femenino", "fr":"Féminin", "it":"Femminile", "de":"Weiblich"}},
      {"male": {"pt":"Masculino", "en":"Male", "es":"Masculino", "fr":"Masculin", "it":"Maschile", "de":"Männlich"}},
      {"non_binary": {"pt":"Não-binário", "en":"Non-binary", "es":"No binario", "fr":"Non-binaire", "it":"Non binario", "de":"Nicht-binär"}}
    ],
    "gender_abbrev": [
      {"f": {"pt":"F", "en":"F", "es":"F", "fr":"F", "it":"F", "de":"W"}},
      {"m": {"pt":"M", "en":"M", "es":"M", "fr":"M", "it":"M", "de":"M"}},
      {"nb": {"pt":"NB", "en":"NB", "es":"NB", "fr":"NB", "it":"NB", "de":"NB"}}
    ],
    "department": [
      {"hr": {"pt":"Recursos Humanos", "en":"Human Resources", "es":"Recursos Humanos", "fr":"Ressources Humaines", "it":"Risorse Umane", "de":"Personalwesen"}},
      {"engineering": {"pt":"Engenharia", "en":"Engineering", "es":"Ingeniería", "fr":"Ingénierie", "it":"Ingegneria", "de":"Ingenieurwesen"}},
      {"marketing": {"pt":"Marketing", "en":"Marketing", "es":"Marketing", "fr":"Marketing", "it":"Marketing", "de":"Marketing"}},
      {"sales": {"pt":"Vendas", "en":"Sales", "es":"Ventas", "fr":"Ventes", "it":"Vendite", "de":"Vertrieb"}},
      {"it": {"pt":"Tecnologias de Informação", "en":"IT", "es":"Tecnología", "fr":"Informatique", "it":"IT", "de":"IT"}},
      {"finance": {"pt":"Finanças", "en":"Finance", "es":"Finanzas", "fr":"Finance", "it":"Finanza", "de":"Finanzen"}},
      {"legal": {"pt":"Jurídico", "en":"Legal", "es":"Legal", "fr":"Juridique", "it":"Legale", "de":"Rechtsabteilung"}},
      {"operations": {"pt":"Operações", "en":"Operations", "es":"Operaciones", "fr":"Opérations", "it":"Operazioni", "de":"Betrieb"}}
    ],
    "preferred_language": [
      {"en": {"pt":"Inglês", "en":"English", "es":"Inglés", "fr":"Anglais", "it":"Inglese", "de":"Englisch"}},
      {"pt": {"pt":"Português", "en":"Portuguese", "es":"Portugués", "fr":"Portugais", "it":"Portoghese", "de":"Portugiesisch"}},
      {"es": {"pt":"Espanhol", "en":"Spanish", "es":"Español", "fr":"Espagnol", "it":"Spagnolo", "de":"Spanisch"}},
      {"fr": {"pt":"Francês", "en":"French", "es":"Francés", "fr":"Français", "it":"Francese", "de":"Französisch"}},
      {"de": {"pt":"Alemão", "en":"German", "es":"Alemán", "fr":"Allemand", "it":"Tedesco", "de":"Deutsch"}},
      {"it": {"pt":"Italiano", "en":"Italian", "es":"Italiano", "fr":"Italien", "it":"Italiano", "de":"Italienisch"}},
      {"zh": {"pt":"Chinês", "en":"Chinese", "es":"Chino", "fr":"Chinois", "it":"Cinese", "de":"Chinesisch"}},
      {"ja": {"pt":"Japonês", "en":"Japanese", "es":"Japonés", "fr":"Japonais", "it":"Giapponese", "de":"Japanisch"}},
      {"ko": {"pt":"Coreano", "en":"Korean", "es":"Coreano", "fr":"Coréen", "it":"Coreano", "de":"Koreanisch"}},
      {"ar": {"pt":"Árabe", "en":"Arabic", "es":"Árabe", "fr":"Arabe", "it":"Arabo", "de":"Arabisch"}},
      {"ru": {"pt":"Russo", "en":"Russian", "es":"Ruso", "fr":"Russe", "it":"Russo", "de":"Russisch"}},
      {"nl": {"pt":"Neerlandês", "en":"Dutch", "es":"Neerlandés", "fr":"Néerlandais", "it":"Olandese", "de":"Niederländisch"}}
    ]
  },
  "rel_options": {
    "editable": true,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "single_item_mode": "dialog"
  },
  "items": [
    ["1", "", "mr", "Duarte", "Gouveia", "DG", "Sr. Duarte Gouveia", "", "male", "m", "Replit", "engineering", "Software Architect", "123456789", "12-3456789", "123-45-6789", "pt", "next-generation", "Embrace scalable solutions", "Innovate or stagnate"],
    ["2", "", "ms", "Ana", "Silva", "AS", "Sra. Ana Silva", "", "female", "f", "Startup Co", "marketing", "Marketing Director", "987654321", "98-7654321", "987-65-4321", "en", "synergy", "Think outside the box", "Quality first"],
    ["3", "", "dr", "João", "Santos", "JS", "Dr. João Santos", "phd", "male", "m", "University", "it", "Research Lead", "555666777", "55-5666777", "555-66-7777", "pt", "paradigm", "Push the envelope", "Knowledge is power"]
  ]
};

/**
 * Text options entity — reusable named option sets with multilingual values/descriptions.
 * Columns: ID, name (group name), key (option key), value (object, 6-lang), description (object, 6-lang), order, active
 * Has sample data: 12 items — "priorities" (4 items) and "countries" (8 items).
 * Uses `unique_candidate_keys: [["name", "key"]]` for composite uniqueness.
 * Uses `object` kind with `key_mode: "fixed"` and 6 language keys.
 * Note: Has `show_filter_comparison` and `show_groupby` in rel_options — uncommon config not seen in other entities.
 */
export const TEXT_OPTIONS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "text_options",
  "title": {"pt":"Opções de Texto","en":"Text Options"},
  "_i18n_desc": {"pt":"Conjuntos reutilizáveis de opções de texto localizadas com ordenação e estado.","en":"Reusable sets of localized text options with ordering and status."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "key": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Chave",
        "en": "Key"
      },
      "description": {
        "pt": "Chave técnica da opção.",
        "en": "Technical option key."
      }
    },
    "value": {
      "attribute_kind": [
        "object"
      ],
      "name": {
        "pt": "Valor",
        "en": "Value",
        "es": "Valor",
        "fr": "Valeur",
        "it": "Valore",
        "de": "Wert"
      },
      "description": {
        "pt": "Texto localizado da opção.",
        "en": "Localized option text."
      },
      "object": {
        "key_mode": "fixed",
        "keys": [
          "pt",
          "en",
          "es",
          "fr",
          "it",
          "de"
        ]
      }
    },
    "description": {
      "attribute_kind": [
        "object"
      ],
      "name": {
        "pt": "Descrição",
        "en": "Description",
        "es": "Descripción",
        "fr": "Description",
        "it": "Descrizione",
        "de": "Beschreibung"
      },
      "description": {
        "pt": "Descrição detalhada do registo.",
        "en": "Detailed description of the record."
      },
      "object": {
        "key_mode": "fixed",
        "keys": [
          "pt",
          "en",
          "es",
          "fr",
          "it",
          "de"
        ]
      }
    },
    "order": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Ordem",
        "en": "Order"
      },
      "description": {
        "pt": "Ordem de apresentação ou sequência.",
        "en": "Display or sequence order."
      }
    },
    "active": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Ativo",
        "en": "Active"
      },
      "description": {
        "pt": "Indica se o registo está ativo.",
        "en": "Indicates whether the record is active."
      }
    }
  },
  "options": {
    "relation.single_item_mode": ["dialog", "right", "bottom"],
    "name": [
      {"name": {"pt": "Nome", "en": "Name", "es": "Nombre", "fr": "Nom", "it": "Nome", "de": "Name"}}
    ],
    "key": [
      {"key": {"pt": "Chave", "en": "Key", "es": "Clave", "fr": "Clé", "it": "Chiave", "de": "Schlüssel"}}
    ],
    "order": [
      {"order": {"pt": "Ordem", "en": "Order", "es": "Orden", "fr": "Ordre", "it": "Ordine", "de": "Reihenfolge"}}
    ],
    "active": [
      {"active": {"pt": "Ativo", "en": "Active", "es": "Activo", "fr": "Actif", "it": "Attivo", "de": "Aktiv"}}
    ]
  },
  "rel_options": {
    "editable": true,
    "show_filter_comparison": true,
    "show_groupby": true
  },
  "unique_candidate_keys": [["name", "key"]],
  "items": [
    ["1", "priorities", "low", {"pt": "Baixo", "en": "Low", "es": "Bajo", "fr": "Bas", "it": "Basso", "de": "Niedrig"}, {"pt": "Prioridade baixa", "en": "Low priority", "es": "Prioridad baja", "fr": "Priorité basse", "it": "Priorità bassa", "de": "Niedrige Priorität"}, 1, true],
    ["2", "priorities", "medium", {"pt": "Médio", "en": "Medium", "es": "Medio", "fr": "Moyen", "it": "Medio", "de": "Mittel"}, {"pt": "Prioridade média", "en": "Medium priority", "es": "Prioridad media", "fr": "Priorité moyenne", "it": "Priorità media", "de": "Mittlere Priorität"}, 2, true],
    ["3", "priorities", "high", {"pt": "Alto", "en": "High", "es": "Alto", "fr": "Haut", "it": "Alto", "de": "Hoch"}, {"pt": "Prioridade alta", "en": "High priority", "es": "Prioridad alta", "fr": "Priorité haute", "it": "Priorità alta", "de": "Hohe Priorität"}, 3, true],
    ["4", "priorities", "critical", {"pt": "Crítico", "en": "Critical", "es": "Crítico", "fr": "Critique", "it": "Critico", "de": "Kritisch"}, {"pt": "Prioridade crítica", "en": "Critical priority", "es": "Prioridad crítica", "fr": "Priorité critique", "it": "Priorità critica", "de": "Kritische Priorität"}, 4, true],
    ["5", "countries", "pt", {"pt": "Portugal", "en": "Portugal", "es": "Portugal", "fr": "Portugal", "it": "Portogallo", "de": "Portugal"}, {"pt": "República Portuguesa", "en": "Portuguese Republic", "es": "República Portuguesa", "fr": "République portugaise", "it": "Repubblica portoghese", "de": "Portugiesische Republik"}, 1, true],
    ["6", "countries", "br", {"pt": "Brasil", "en": "Brazil", "es": "Brasil", "fr": "Brésil", "it": "Brasile", "de": "Brasilien"}, {"pt": "República Federativa do Brasil", "en": "Federative Republic of Brazil", "es": "República Federativa del Brasil", "fr": "République fédérative du Brésil", "it": "Repubblica Federativa del Brasile", "de": "Föderative Republik Brasilien"}, 2, true],
    ["7", "countries", "us", {"pt": "Estados Unidos", "en": "United States", "es": "Estados Unidos", "fr": "États-Unis", "it": "Stati Uniti", "de": "Vereinigte Staaten"}, {"pt": "Estados Unidos da América", "en": "United States of America", "es": "Estados Unidos de América", "fr": "États-Unis d'Amérique", "it": "Stati Uniti d'America", "de": "Vereinigte Staaten von Amerika"}, 3, true],
    ["8", "countries", "uk", {"pt": "Reino Unido", "en": "United Kingdom", "es": "Reino Unido", "fr": "Royaume-Uni", "it": "Regno Unito", "de": "Vereinigtes Königreich"}, {"pt": "Reino Unido da Grã-Bretanha", "en": "United Kingdom of Great Britain", "es": "Reino Unido de Gran Bretaña", "fr": "Royaume-Uni de Grande-Bretagne", "it": "Regno Unito di Gran Bretagna", "de": "Vereinigtes Königreich Großbritannien"}, 4, true],
    ["9", "countries", "es", {"pt": "Espanha", "en": "Spain", "es": "España", "fr": "Espagne", "it": "Spagna", "de": "Spanien"}, {"pt": "Reino de Espanha", "en": "Kingdom of Spain", "es": "Reino de España", "fr": "Royaume d'Espagne", "it": "Regno di Spagna", "de": "Königreich Spanien"}, 5, true],
    ["10", "countries", "fr", {"pt": "França", "en": "France", "es": "Francia", "fr": "France", "it": "Francia", "de": "Frankreich"}, {"pt": "República Francesa", "en": "French Republic", "es": "República Francesa", "fr": "République française", "it": "Repubblica francese", "de": "Französische Republik"}, 6, true],
    ["11", "countries", "it", {"pt": "Itália", "en": "Italy", "es": "Italia", "fr": "Italie", "it": "Italia", "de": "Italien"}, {"pt": "República Italiana", "en": "Italian Republic", "es": "República Italiana", "fr": "République italienne", "it": "Repubblica Italiana", "de": "Italienische Republik"}, 7, true],
    ["12", "countries", "de", {"pt": "Alemanha", "en": "Germany", "es": "Alemania", "fr": "Allemagne", "it": "Germania", "de": "Deutschland"}, {"pt": "República Federal da Alemanha", "en": "Federal Republic of Germany", "es": "República Federal de Alemania", "fr": "République fédérale d'Allemagne", "it": "Repubblica Federale di Germania", "de": "Bundesrepublik Deutschland"}, 8, true]
  ]
};

/**
 * Color options entity — named color option sets with color values and multilingual labels.
 * Columns: ID, name, key, value (object, 6-lang), color ("color" kind), description (object, 6-lang), order, active
 * Has sample data: 8 items — "status_colors" (4 items) and "priority_colors" (4 items).
 * Same structure as TEXT_OPTIONS_JSON but adds a `color` column.
 * Uses `unique_candidate_keys: [["name", "key"]]`.
 */
export const COLOR_OPTIONS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "color_options",
  "title": {"pt":"Opções de Cor","en":"Color Options"},
  "_i18n_desc": {"pt":"Conjuntos reutilizáveis de opções com cor associada, ordenação e estado.","en":"Reusable sets of options with an associated color, ordering, and status."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "key": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Chave",
        "en": "Key"
      },
      "description": {
        "pt": "Chave técnica da opção de cor.",
        "en": "Technical color option key."
      }
    },
    "value": {
      "attribute_kind": [
        "object"
      ],
      "name": {
        "pt": "Valor",
        "en": "Value",
        "es": "Valor",
        "fr": "Valeur",
        "it": "Valore",
        "de": "Wert"
      },
      "description": {
        "pt": "Texto localizado da opção de cor.",
        "en": "Localized color option text."
      },
      "object": {
        "key_mode": "fixed",
        "keys": [
          "pt",
          "en",
          "es",
          "fr",
          "it",
          "de"
        ]
      }
    },
    "color": {
      "attribute_kind": [
        "color"
      ],
      "name": {
        "pt": "Cor",
        "en": "Color"
      },
      "description": {
        "pt": "Cor associada à opção.",
        "en": "Color associated with the option."
      }
    },
    "description": {
      "attribute_kind": [
        "object"
      ],
      "name": {
        "pt": "Descrição",
        "en": "Description",
        "es": "Descripción",
        "fr": "Description",
        "it": "Descrizione",
        "de": "Beschreibung"
      },
      "description": {
        "pt": "Descrição detalhada do registo.",
        "en": "Detailed description of the record."
      },
      "object": {
        "key_mode": "fixed",
        "keys": [
          "pt",
          "en",
          "es",
          "fr",
          "it",
          "de"
        ]
      }
    },
    "order": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Ordem",
        "en": "Order"
      },
      "description": {
        "pt": "Ordem de apresentação ou sequência.",
        "en": "Display or sequence order."
      }
    },
    "active": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Ativo",
        "en": "Active"
      },
      "description": {
        "pt": "Indica se o registo está ativo.",
        "en": "Indicates whether the record is active."
      }
    }
  },
  "options": {
    "relation.single_item_mode": ["dialog", "right", "bottom"],
    "name": [
      {"name": {"pt": "Nome", "en": "Name", "es": "Nombre", "fr": "Nom", "it": "Nome", "de": "Name"}}
    ],
    "key": [
      {"key": {"pt": "Chave", "en": "Key", "es": "Clave", "fr": "Clé", "it": "Chiave", "de": "Schlüssel"}}
    ],
    "color": [
      {"color": {"pt": "Cor", "en": "Color", "es": "Color", "fr": "Couleur", "it": "Colore", "de": "Farbe"}}
    ],
    "order": [
      {"order": {"pt": "Ordem", "en": "Order", "es": "Orden", "fr": "Ordre", "it": "Ordine", "de": "Reihenfolge"}}
    ],
    "active": [
      {"active": {"pt": "Ativo", "en": "Active", "es": "Activo", "fr": "Actif", "it": "Attivo", "de": "Aktiv"}}
    ]
  },
  "rel_options": {
    "editable": true,
    "show_filter_comparison": true,
    "show_groupby": true
  },
  "unique_candidate_keys": [["name", "key"]],
  "items": [
    ["1", "status_colors", "active", {"pt": "Ativo", "en": "Active", "es": "Activo", "fr": "Actif", "it": "Attivo", "de": "Aktiv"}, "#00AA00", {"pt": "Estado ativo", "en": "Active status", "es": "Estado activo", "fr": "Statut actif", "it": "Stato attivo", "de": "Aktiver Status"}, 1, true],
    ["2", "status_colors", "warning", {"pt": "Aviso", "en": "Warning", "es": "Advertencia", "fr": "Avertissement", "it": "Avviso", "de": "Warnung"}, "#FFAA00", {"pt": "Estado de aviso", "en": "Warning status", "es": "Estado de advertencia", "fr": "Statut d'avertissement", "it": "Stato di avviso", "de": "Warnstatus"}, 2, true],
    ["3", "status_colors", "error", {"pt": "Erro", "en": "Error", "es": "Error", "fr": "Erreur", "it": "Errore", "de": "Fehler"}, "#FF0000", {"pt": "Estado de erro", "en": "Error status", "es": "Estado de error", "fr": "Statut d'erreur", "it": "Stato di errore", "de": "Fehlerstatus"}, 3, true],
    ["4", "status_colors", "inactive", {"pt": "Inativo", "en": "Inactive", "es": "Inactivo", "fr": "Inactif", "it": "Inattivo", "de": "Inaktiv"}, "#999999", {"pt": "Estado inativo", "en": "Inactive status", "es": "Estado inactivo", "fr": "Statut inactif", "it": "Stato inattivo", "de": "Inaktiver Status"}, 4, true],
    ["5", "priority_colors", "low", {"pt": "Baixo", "en": "Low", "es": "Bajo", "fr": "Bas", "it": "Basso", "de": "Niedrig"}, "#4CAF50", {"pt": "Prioridade baixa", "en": "Low priority", "es": "Prioridad baja", "fr": "Priorité basse", "it": "Priorità bassa", "de": "Niedrige Priorität"}, 1, true],
    ["6", "priority_colors", "medium", {"pt": "Médio", "en": "Medium", "es": "Medio", "fr": "Moyen", "it": "Medio", "de": "Mittel"}, "#FF9800", {"pt": "Prioridade média", "en": "Medium priority", "es": "Prioridad media", "fr": "Priorité moyenne", "it": "Priorità media", "de": "Mittlere Priorität"}, 2, true],
    ["7", "priority_colors", "high", {"pt": "Alto", "en": "High", "es": "Alto", "fr": "Haut", "it": "Alto", "de": "Hoch"}, "#F44336", {"pt": "Prioridade alta", "en": "High priority", "es": "Prioridad alta", "fr": "Priorité haute", "it": "Priorità alta", "de": "Hohe Priorität"}, 3, true],
    ["8", "priority_colors", "critical", {"pt": "Crítico", "en": "Critical", "es": "Crítico", "fr": "Critique", "it": "Critico", "de": "Kritisch"}, "#9C27B0", {"pt": "Prioridade crítica", "en": "Critical priority", "es": "Prioridad crítica", "fr": "Priorité critique", "it": "Priorità critica", "de": "Kritische Priorität"}, 4, true]
  ]
};

/**
 * Menus entity — hierarchical menu definitions with i18n text, icons, shortcuts.
 * Columns: ID, text (object), parent, icon, code_ref, order, visible, render_mode (select),
 *          separator_before, shortcut, tooltip (object), required_roles, css_class
 * Has sample data: 8 menu items in a 2-level hierarchy (File→New/Open/Save, Edit→Copy/Paste/Delete).
 * Note: Uses JS unquoted keys (not JSON strings) — inconsistent with other entities that use quoted keys.
 * Note: Has a non-empty guid ('menus-template-001') — unique among all entities.
 * Note: `options` uses a different format (plain objects) vs the array-of-objects format used elsewhere.
 * Note: `render_mode` column defines `options` inline in the column definition — unusual pattern.
 */
export const MENUS_JSON = {
  pot: 'relation',
  guid: 'menus-template-001',
  name: 'menus',
  "title": {"pt":"Menus","en":"Menus"},
  "_i18n_desc": {"pt":"Estrutura hierárquica de itens de menu da aplicação, atalhos e permissões.","en":"Hierarchical structure of application menu items, shortcuts, and permissions."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "text": {
      "attribute_kind": [
        "object"
      ],
      "name": {
        "pt": "Texto",
        "en": "Text"
      },
      "description": {
        "pt": "Etiqueta localizada do item de menu.",
        "en": "Localized label of the menu item."
      },
      "mandatory": true
    },
    "parent": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Pai",
        "en": "Parent"
      },
      "description": {
        "pt": "Registo pai na hierarquia.",
        "en": "Parent record in the hierarchy."
      },
      "short_name": {
        "pt": "Pai",
        "en": "Parent"
      }
    },
    "icon": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Ícone",
        "en": "Icon"
      },
      "description": {
        "pt": "Ícone apresentado junto ao item de menu.",
        "en": "Icon displayed next to the menu item."
      }
    },
    "code_ref": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Referência de Código",
        "en": "Code Reference"
      },
      "description": {
        "pt": "Referência de ação ou comando associado ao menu.",
        "en": "Action or command reference bound to the menu."
      }
    },
    "order": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Ordem",
        "en": "Order"
      },
      "description": {
        "pt": "Ordem de apresentação ou sequência.",
        "en": "Display or sequence order."
      }
    },
    "visible": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Visível",
        "en": "Visible"
      },
      "description": {
        "pt": "Indica se o item de menu está visível.",
        "en": "Indicates whether the menu item is visible."
      }
    },
    "render_mode": {
      "attribute_kind": [
        "select"
      ],
      "name": {
        "pt": "Modo de Apresentação",
        "en": "Render Mode"
      },
      "description": {
        "pt": "Disposição visual do item de menu.",
        "en": "Visual layout mode of the menu item."
      },
      "options": {
        "horizontal": [
          {
            "horizontal": {
              "pt": "Horizontal",
              "en": "Horizontal",
              "es": "Horizontal",
              "fr": "Horizontal",
              "it": "Orizzontale",
              "de": "Horizontal"
            }
          }
        ],
        "vertical": [
          {
            "vertical": {
              "pt": "Vertical",
              "en": "Vertical",
              "es": "Vertical",
              "fr": "Vertical",
              "it": "Verticale",
              "de": "Vertikal"
            }
          }
        ]
      }
    },
    "separator_before": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Separador Antes",
        "en": "Separator Before"
      },
      "description": {
        "pt": "Indica se deve aparecer um separador antes do item.",
        "en": "Indicates whether a separator appears before the item."
      }
    },
    "shortcut": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Atalho",
        "en": "Shortcut"
      },
      "description": {
        "pt": "Atalho de teclado associado ao item.",
        "en": "Keyboard shortcut associated with the item."
      }
    },
    "tooltip": {
      "attribute_kind": [
        "object"
      ],
      "name": {
        "pt": "Dica de Contexto",
        "en": "Tooltip"
      },
      "description": {
        "pt": "Texto de ajuda apresentado ao passar o cursor.",
        "en": "Help text shown on hover."
      }
    },
    "required_roles": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Papéis Necessários",
        "en": "Required Roles"
      },
      "description": {
        "pt": "Papéis RBAC exigidos para ver ou usar o item.",
        "en": "RBAC roles required to see or use the item."
      }
    },
    "css_class": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Classe CSS",
        "en": "CSS Class"
      },
      "description": {
        "pt": "Classe CSS personalizada aplicada ao item.",
        "en": "Custom CSS class applied to the item."
      }
    }
  },
  options: {
    text: { pt: 'Texto', en: 'Text', es: 'Texto', fr: 'Texte', it: 'Testo', de: 'Text' },
    parent: { pt: 'Pai', en: 'Parent', es: 'Padre', fr: 'Parent', it: 'Genitore', de: 'Übergeordnet' },
    icon: { pt: 'Ícone', en: 'Icon', es: 'Icono', fr: 'Icône', it: 'Icona', de: 'Symbol' },
    code_ref: { pt: 'Ref. Código', en: 'Code Ref.', es: 'Ref. Código', fr: 'Réf. Code', it: 'Rif. Codice', de: 'Code-Ref.' },
    order: { pt: 'Ordem', en: 'Order', es: 'Orden', fr: 'Ordre', it: 'Ordine', de: 'Reihenfolge' },
    visible: { pt: 'Visível', en: 'Visible', es: 'Visible', fr: 'Visible', it: 'Visibile', de: 'Sichtbar' },
    render_mode: { pt: 'Modo', en: 'Mode', es: 'Modo', fr: 'Mode', it: 'Modo', de: 'Modus' },
    separator_before: { pt: 'Separador', en: 'Separator', es: 'Separador', fr: 'Séparateur', it: 'Separatore', de: 'Trennlinie' },
    shortcut: { pt: 'Atalho', en: 'Shortcut', es: 'Atajo', fr: 'Raccourci', it: 'Scorciatoia', de: 'Tastenkürzel' },
    tooltip: { pt: 'Dica', en: 'Tooltip', es: 'Info', fr: 'Info-bulle', it: 'Suggerimento', de: 'Tooltip' },
    required_roles: { pt: 'Papéis', en: 'Roles', es: 'Roles', fr: 'Rôles', it: 'Ruoli', de: 'Rollen' },
    css_class: { pt: 'Classe CSS', en: 'CSS Class', es: 'Clase CSS', fr: 'Classe CSS', it: 'Classe CSS', de: 'CSS-Klasse' }
  },
  rel_options: {
    editable: true,
    show_hierarchy: true,
    hierarchy_column: 'parent',
    show_id: true,
    show_filter_comparison: true
  },
  items: [
    [1, {pt:'Ficheiro',en:'File',es:'Archivo',fr:'Fichier',it:'File',de:'Datei'}, '', '📁', '', 0, true, 'horizontal', false, '', {pt:'Menu ficheiro',en:'File menu'}, '', ''],
    [2, {pt:'Novo',en:'New',es:'Nuevo',fr:'Nouveau',it:'Nuovo',de:'Neu'}, '1', '📄', '', 0, true, 'vertical', false, 'Ctrl+N', {pt:'Criar novo',en:'Create new'}, '', ''],
    [3, {pt:'Abrir',en:'Open',es:'Abrir',fr:'Ouvrir',it:'Apri',de:'Öffnen'}, '1', '📂', '', 1, true, 'vertical', false, 'Ctrl+O', {pt:'Abrir ficheiro',en:'Open file'}, '', ''],
    [4, {pt:'Guardar',en:'Save',es:'Guardar',fr:'Enregistrer',it:'Salva',de:'Speichern'}, '1', '💾', '', 2, true, 'vertical', false, 'Ctrl+S', {pt:'Guardar ficheiro',en:'Save file'}, '', ''],
    [5, {pt:'Editar',en:'Edit',es:'Editar',fr:'Modifier',it:'Modifica',de:'Bearbeiten'}, '', '✏️', '', 1, true, 'horizontal', false, '', {pt:'Menu editar',en:'Edit menu'}, '', ''],
    [6, {pt:'Copiar',en:'Copy',es:'Copiar',fr:'Copier',it:'Copia',de:'Kopieren'}, '5', '📋', '', 0, true, 'vertical', false, 'Ctrl+C', null, '', ''],
    [7, {pt:'Colar',en:'Paste',es:'Pegar',fr:'Coller',it:'Incolla',de:'Einfügen'}, '5', '📌', '', 1, true, 'vertical', false, 'Ctrl+V', null, '', ''],
    [8, {pt:'Ver',en:'View',es:'Ver',fr:'Affichage',it:'Visualizza',de:'Ansicht'}, '', '👁️', '', 2, true, 'horizontal', false, '', null, '', ''],
    [9, {pt:'Tabela',en:'Table',es:'Tabla',fr:'Tableau',it:'Tabella',de:'Tabelle'}, '8', '📊', '', 0, true, 'vertical', false, '', null, '', ''],
    [10, {pt:'Cartões',en:'Cards',es:'Tarjetas',fr:'Cartes',it:'Schede',de:'Karten'}, '8', '🃏', '', 1, true, 'vertical', false, '', null, '', ''],
    [11, {pt:'Ferramentas',en:'Tools',es:'Herramientas',fr:'Outils',it:'Strumenti',de:'Werkzeuge'}, '', '🔧', '', 3, true, 'horizontal', false, '', null, '', ''],
    [12, {pt:'Importar',en:'Import',es:'Importar',fr:'Importer',it:'Importa',de:'Importieren'}, '11', '📥', '', 0, true, 'vertical', true, '', null, '', ''],
    [13, {pt:'Exportar',en:'Export',es:'Exportar',fr:'Exporter',it:'Esporta',de:'Exportieren'}, '11', '📤', '', 1, true, 'vertical', false, '', null, '', '']
  ]
};

/**
 * Roles entity — RBAC role definitions.
 * Columns: ID, name (object, i18n), description (object, i18n), priority, active
 * Has sample data: 3 roles (Admin, Editor, Viewer).
 * Note: Uses unquoted JS keys. Has `show_filter_comparison` in rel_options.
 */
export const ROLES_JSON = {
  pot: 'relation',
  guid: 'rbac-roles-001',
  name: 'roles',
  "title": {"pt":"Papéis","en":"Roles"},
  "_i18n_desc": {"pt":"Definição hierárquica de papéis RBAC, prioridades e regras de exclusividade.","en":"Hierarchical definition of RBAC roles, priorities, and exclusivity rules."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "role_name": {
      "attribute_kind": [
        "object"
      ],
      "name": {
        "pt": "Nome do Papel",
        "en": "Role Name"
      },
      "description": {
        "pt": "Nome localizado do papel RBAC.",
        "en": "Localized name of the RBAC role."
      },
      "mandatory": true
    },
    "description": {
      "attribute_kind": [
        "object"
      ],
      "name": {
        "pt": "Descrição",
        "en": "Description"
      },
      "description": {
        "pt": "Descrição localizada das responsabilidades do papel.",
        "en": "Localized description of role responsibilities."
      }
    },
    "parent": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Pai",
        "en": "Parent"
      },
      "description": {
        "pt": "Registo pai na hierarquia.",
        "en": "Parent record in the hierarchy."
      },
      "short_name": {
        "pt": "Pai",
        "en": "Parent"
      }
    },
    "priority": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Prioridade",
        "en": "Priority"
      },
      "description": {
        "pt": "Nível numérico de prioridade do papel.",
        "en": "Numeric priority level of the role."
      }
    },
    "active": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Ativo",
        "en": "Active"
      },
      "description": {
        "pt": "Indica se o registo está ativo.",
        "en": "Indicates whether the record is active."
      }
    },
    "mutually_exclusive_with": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Mutuamente Exclusivo com",
        "en": "Mutually Exclusive With"
      },
      "description": {
        "pt": "Papéis incompatíveis que não podem coexistir.",
        "en": "Incompatible roles that cannot coexist."
      }
    },
    "max_members": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Máximo de Membros",
        "en": "Max Members"
      },
      "description": {
        "pt": "Número máximo de membros permitidos no papel.",
        "en": "Maximum number of members allowed in the role."
      }
    }
  },
  options: {
    role_name: { pt: 'Nome do Papel', en: 'Role Name', es: 'Nombre del Rol', fr: 'Nom du Rôle', it: 'Nome Ruolo', de: 'Rollenname' },
    description: { pt: 'Descrição', en: 'Description', es: 'Descripción', fr: 'Description', it: 'Descrizione', de: 'Beschreibung' },
    parent: { pt: 'Pai', en: 'Parent', es: 'Padre', fr: 'Parent', it: 'Genitore', de: 'Übergeordnet' },
    priority: { pt: 'Prioridade', en: 'Priority', es: 'Prioridad', fr: 'Priorité', it: 'Priorità', de: 'Priorität' },
    active: { pt: 'Ativo', en: 'Active', es: 'Activo', fr: 'Actif', it: 'Attivo', de: 'Aktiv' },
    mutually_exclusive_with: { pt: 'Mutuamente Exclusivo', en: 'Mutually Exclusive', es: 'Mutuamente Exclusivo', fr: 'Mutuellement Exclusif', it: 'Mutuamente Esclusivo', de: 'Gegenseitig Ausschließend' },
    max_members: { pt: 'Máx. Membros', en: 'Max Members', es: 'Máx. Miembros', fr: 'Max. Membres', it: 'Max Membri', de: 'Max. Mitglieder' }
  },
  rel_options: { editable: true, show_hierarchy: true, hierarchy_column: 'parent', show_id: true },
  items: [
    [1, {pt:'Administrador',en:'Admin',es:'Administrador',fr:'Administrateur',it:'Amministratore',de:'Administrator'}, {pt:'Acesso total',en:'Full access',es:'Acceso total',fr:'Accès complet',it:'Accesso completo',de:'Vollzugriff'}, '', 100, true, '', null],
    [2, {pt:'Gestor',en:'Manager',es:'Gestor',fr:'Gestionnaire',it:'Gestore',de:'Manager'}, {pt:'Gestão de dados',en:'Data management',es:'Gestión de datos',fr:'Gestion des données',it:'Gestione dati',de:'Datenverwaltung'}, '1', 75, true, '', null],
    [3, {pt:'Editor',en:'Editor',es:'Editor',fr:'Éditeur',it:'Editore',de:'Bearbeiter'}, {pt:'Criar e editar conteúdo',en:'Create and edit content',es:'Crear y editar contenido',fr:'Créer et modifier le contenu',it:'Creare e modificare contenuti',de:'Inhalte erstellen und bearbeiten'}, '2', 50, true, '', null],
    [4, {pt:'Visualizador',en:'Viewer',es:'Visualizador',fr:'Lecteur',it:'Visualizzatore',de:'Betrachter'}, {pt:'Apenas leitura',en:'Read-only access',es:'Solo lectura',fr:'Accès en lecture seule',it:'Solo lettura',de:'Nur Lesen'}, '3', 25, true, '', null],
    [5, {pt:'Convidado',en:'Guest',es:'Invitado',fr:'Invité',it:'Ospite',de:'Gast'}, {pt:'Acesso mínimo',en:'Minimal access',es:'Acceso mínimo',fr:'Accès minimal',it:'Accesso minimo',de:'Minimaler Zugriff'}, '', 10, true, '', null],
    [6, {pt:'Auditor',en:'Auditor',es:'Auditor',fr:'Auditeur',it:'Revisore',de:'Prüfer'}, {pt:'Auditoria e conformidade',en:'Audit and compliance',es:'Auditoría y cumplimiento',fr:'Audit et conformité',it:'Audit e conformità',de:'Audit und Compliance'}, '', 60, true, 'Admin', 2]
  ]
};

/**
 * Actors entity — RBAC actors (users/groups) that can hold roles.
 * Columns: ID, name, type (select: user/group), active
 * Has sample data: 3 actors (System Admin, Content Team, Guest User).
 * Note: Uses unquoted JS keys.
 */
export const ACTORS_JSON = {
  pot: 'relation',
  guid: 'rbac-actors-001',
  name: 'actors',
  "title": {"pt":"Atores","en":"Actors"},
  "_i18n_desc": {"pt":"Atores RBAC (utilizadores ou grupos) que assumem papéis no sistema.","en":"RBAC actors (users or groups) that hold roles in the system."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "name": {
      "attribute_kind": [
        "object"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome localizado do ator.",
        "en": "Localized actor name."
      },
      "mandatory": true
    },
    "description": {
      "attribute_kind": [
        "object"
      ],
      "name": {
        "pt": "Descrição",
        "en": "Description"
      },
      "description": {
        "pt": "Descrição localizada do ator.",
        "en": "Localized actor description."
      }
    },
    "usernames": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Utilizadores",
        "en": "Usernames"
      },
      "description": {
        "pt": "Nomes de utilizador associados ao ator.",
        "en": "Usernames associated with the actor."
      }
    },
    "actor_role": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Papel do Ator",
        "en": "Actor Role"
      },
      "description": {
        "pt": "Papel RBAC atribuído ao ator.",
        "en": "RBAC role assigned to the actor."
      }
    },
    "active": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Ativo",
        "en": "Active"
      },
      "description": {
        "pt": "Indica se o registo está ativo.",
        "en": "Indicates whether the record is active."
      }
    },
    "email": {
      "attribute_kind": [
        "email"
      ],
      "name": {
        "pt": "Email",
        "en": "Email"
      },
      "description": {
        "pt": "Endereço de email de contacto do ator.",
        "en": "Contact email address of the actor."
      }
    },
    "avatar": {
      "attribute_kind": [
        "url"
      ],
      "name": {
        "pt": "Avatar",
        "en": "Avatar"
      },
      "description": {
        "pt": "URL da imagem de avatar do ator.",
        "en": "URL of the actor avatar image."
      }
    }
  },
  options: {
    name: { pt: 'Nome', en: 'Name', es: 'Nombre', fr: 'Nom', it: 'Nome', de: 'Name' },
    description: { pt: 'Descrição', en: 'Description', es: 'Descripción', fr: 'Description', it: 'Descrizione', de: 'Beschreibung' },
    usernames: { pt: 'Utilizadores', en: 'Usernames', es: 'Usuarios', fr: 'Utilisateurs', it: 'Utenti', de: 'Benutzernamen' },
    actor_role: { pt: 'Papel', en: 'Role', es: 'Rol', fr: 'Rôle', it: 'Ruolo', de: 'Rolle' },
    active: { pt: 'Ativo', en: 'Active', es: 'Activo', fr: 'Actif', it: 'Attivo', de: 'Aktiv' },
    email: { pt: 'Email', en: 'Email', es: 'Email', fr: 'Email', it: 'Email', de: 'Email' },
    avatar: { pt: 'Avatar', en: 'Avatar', es: 'Avatar', fr: 'Avatar', it: 'Avatar', de: 'Avatar' }
  },
  rel_options: { editable: true, show_id: true },
  items: [
    [1, {pt:'Duarte Gouveia',en:'Duarte Gouveia'}, {pt:'Administrador do sistema',en:'System administrator'}, 'DuarteGouveia', 'Admin', true, 'duarte@example.com', 'https://robohash.org/DuarteGouveia?set=set4'],
    [2, {pt:'Ana Silva',en:'Ana Silva'}, {pt:'Gestora de dados',en:'Data manager'}, 'AnaSilva', 'Manager', true, 'ana@example.com', 'https://robohash.org/AnaSilva?set=set4'],
    [3, {pt:'Carlos Santos',en:'Carlos Santos'}, {pt:'Editor de conteúdo',en:'Content editor'}, 'CarlosSantos', 'Editor', true, 'carlos@example.com', 'https://robohash.org/CarlosSantos?set=set4']
  ]
};

/**
 * Permissions entity — RBAC permission assignments linking actors to roles with entity scope.
 * Columns: ID, actor_id (int), role_id (int), entity_name, granted, grant_date (datetime)
 * Has sample data: 3 permission assignments.
 * Note: actor_id and role_id are plain "int" rather than associations to actors/roles entities.
 * Note: Uses unquoted JS keys.
 */
export const PERMISSIONS_JSON = {
  pot: 'relation',
  guid: 'rbac-permissions-001',
  name: 'permissions',
  "title": {"pt":"Permissões","en":"Permissions"},
  "_i18n_desc": {"pt":"Regras de permissão RBAC que definem ações permitidas ou negadas por papel e recurso.","en":"RBAC permission rules defining allowed or denied actions by role and resource."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "role": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Papel",
        "en": "Role"
      },
      "description": {
        "pt": "Papel RBAC ao qual a regra se aplica.",
        "en": "RBAC role to which the rule applies."
      }
    },
    "resource_type": {
      "attribute_kind": [
        "select"
      ],
      "name": {
        "pt": "Tipo de Recurso",
        "en": "Resource Type"
      },
      "description": {
        "pt": "Tipo de recurso protegido pela permissão.",
        "en": "Type of resource protected by the permission."
      },
      "options": {
        "relation": [
          {
            "relation": {
              "pt": "Relação",
              "en": "Relation",
              "es": "Relación",
              "fr": "Relation",
              "it": "Relazione",
              "de": "Relation"
            }
          }
        ],
        "column": [
          {
            "column": {
              "pt": "Coluna",
              "en": "Column",
              "es": "Columna",
              "fr": "Colonne",
              "it": "Colonna",
              "de": "Spalte"
            }
          }
        ],
        "view": [
          {
            "view": {
              "pt": "Vista",
              "en": "View",
              "es": "Vista",
              "fr": "Vue",
              "it": "Vista",
              "de": "Ansicht"
            }
          }
        ],
        "menu": [
          {
            "menu": {
              "pt": "Menu",
              "en": "Menu",
              "es": "Menú",
              "fr": "Menu",
              "it": "Menu",
              "de": "Menü"
            }
          }
        ],
        "action": [
          {
            "action": {
              "pt": "Ação",
              "en": "Action",
              "es": "Acción",
              "fr": "Action",
              "it": "Azione",
              "de": "Aktion"
            }
          }
        ]
      }
    },
    "resource_id": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID do Recurso",
        "en": "Resource ID"
      },
      "description": {
        "pt": "Identificador ou padrão do recurso protegido.",
        "en": "Identifier or pattern of the protected resource."
      }
    },
    "action": {
      "attribute_kind": [
        "select"
      ],
      "name": {
        "pt": "Ação",
        "en": "Action"
      },
      "description": {
        "pt": "Ação regulada pela permissão.",
        "en": "Action governed by the permission."
      },
      "options": {
        "create": [
          {
            "create": {
              "pt": "Criar",
              "en": "Create",
              "es": "Crear",
              "fr": "Créer",
              "it": "Creare",
              "de": "Erstellen"
            }
          }
        ],
        "read": [
          {
            "read": {
              "pt": "Ler",
              "en": "Read",
              "es": "Leer",
              "fr": "Lire",
              "it": "Leggere",
              "de": "Lesen"
            }
          }
        ],
        "update": [
          {
            "update": {
              "pt": "Atualizar",
              "en": "Update",
              "es": "Actualizar",
              "fr": "Mettre à jour",
              "it": "Aggiornare",
              "de": "Aktualisieren"
            }
          }
        ],
        "delete_action": [
          {
            "delete_action": {
              "pt": "Eliminar",
              "en": "Delete",
              "es": "Eliminar",
              "fr": "Supprimer",
              "it": "Eliminare",
              "de": "Löschen"
            }
          }
        ],
        "execute": [
          {
            "execute": {
              "pt": "Executar",
              "en": "Execute",
              "es": "Ejecutar",
              "fr": "Exécuter",
              "it": "Eseguire",
              "de": "Ausführen"
            }
          }
        ],
        "admin": [
          {
            "admin": {
              "pt": "Administrar",
              "en": "Admin",
              "es": "Administrar",
              "fr": "Administrer",
              "it": "Amministrare",
              "de": "Verwalten"
            }
          }
        ]
      }
    },
    "effect": {
      "attribute_kind": [
        "select"
      ],
      "name": {
        "pt": "Efeito",
        "en": "Effect"
      },
      "description": {
        "pt": "Define se a ação é permitida ou negada.",
        "en": "Defines whether the action is allowed or denied."
      },
      "options": {
        "allow": [
          {
            "allow": {
              "pt": "Permitir",
              "en": "Allow",
              "es": "Permitir",
              "fr": "Autoriser",
              "it": "Consentire",
              "de": "Erlauben"
            }
          }
        ],
        "deny": [
          {
            "deny": {
              "pt": "Negar",
              "en": "Deny",
              "es": "Denegar",
              "fr": "Refuser",
              "it": "Negare",
              "de": "Verweigern"
            }
          }
        ]
      }
    },
    "description": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Descrição",
        "en": "Description"
      },
      "description": {
        "pt": "Descrição detalhada do registo.",
        "en": "Detailed description of the record."
      }
    }
  },
  options: {
    role: { pt: 'Papel', en: 'Role', es: 'Rol', fr: 'Rôle', it: 'Ruolo', de: 'Rolle' },
    resource_type: { pt: 'Tipo de Recurso', en: 'Resource Type', es: 'Tipo de Recurso', fr: 'Type de Ressource', it: 'Tipo di Risorsa', de: 'Ressourcentyp' },
    resource_id: { pt: 'ID do Recurso', en: 'Resource ID', es: 'ID del Recurso', fr: 'ID de Ressource', it: 'ID Risorsa', de: 'Ressourcen-ID' },
    action: { pt: 'Ação', en: 'Action', es: 'Acción', fr: 'Action', it: 'Azione', de: 'Aktion' },
    effect: { pt: 'Efeito', en: 'Effect', es: 'Efecto', fr: 'Effet', it: 'Effetto', de: 'Effekt' },
    description: { pt: 'Descrição', en: 'Description', es: 'Descripción', fr: 'Description', it: 'Descrizione', de: 'Beschreibung' }
  },
  rel_options: { editable: true, show_id: true, show_filter_comparison: true },
  items: [
    [1, 'Admin', 'relation', '*', 'admin', 'allow', 'Full admin access to all relations'],
    [2, 'Manager', 'relation', '*', 'create', 'allow', 'Can create in all relations'],
    [3, 'Manager', 'relation', '*', 'read', 'allow', 'Can read all relations'],
    [4, 'Manager', 'relation', '*', 'update', 'allow', 'Can update all relations'],
    [5, 'Editor', 'relation', '*', 'create', 'allow', 'Can create content'],
    [6, 'Editor', 'relation', '*', 'read', 'allow', 'Can read content'],
    [7, 'Editor', 'relation', '*', 'update', 'allow', 'Can update content'],
    [8, 'Viewer', 'relation', '*', 'read', 'allow', 'Read-only access'],
    [9, 'Guest', 'relation', '*', 'read', 'allow', 'Guest read access'],
    [10, 'Auditor', 'relation', '*', 'read', 'allow', 'Audit read access'],
    [11, 'Auditor', 'relation', 'audit_log', 'admin', 'allow', 'Full audit log access']
  ]
};

/**
 * Stock imports states details entity — detail records for stock import state tracking.
 * Columns: ID, ImportationID, LineNumber, StateID, MessageResult
 * No sample data. Standard full rel_options.
 */
export const STOCK_IMPORTS_STATES_DETAILS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "stock_imports_states_details",
  "title": {"pt":"Detalhes de Estados de Importação de Stock","en":"Stock Import State Details"},
  "_i18n_desc": {"pt":"Estados detalhados por linha no processamento de importações de stock.","en":"Line-level states during stock import processing."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Stock imports states entity — state/status lookup for stock imports.
 * Columns: ID, Name
 * No sample data. Standard full rel_options.
 */
export const STOCK_IMPORTS_STATES_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "stock_imports_states",
  "title": {"pt":"Estados de Importação de Stock","en":"Stock Import States"},
  "_i18n_desc": {"pt":"Estados globais do ciclo de vida das importações de stock.","en":"Global lifecycle states of stock imports."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Stock imports types entity — import type definitions.
 * Columns: ID, Name, RoleID, ServiceProvider, Active, Template
 * No sample data. Standard full rel_options.
 */
export const STOCK_IMPORTS_TYPES_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "stock_imports_types",
  "title": {"pt":"Tipos de Importação de Stock","en":"Stock Import Types"},
  "_i18n_desc": {"pt":"Configuração dos tipos de importação de stock, papéis, fornecedores de serviço e modelos.","en":"Configuration of stock import types, roles, service providers, and templates."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "RoleID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Papel",
        "en": "Role ID"
      },
      "description": {
        "pt": "Identificador do papel autorizado para este tipo de importação.",
        "en": "Identifier of the role authorized for this import type."
      }
    },
    "ServiceProvider": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Fornecedor de Serviço",
        "en": "Service Provider"
      },
      "description": {
        "pt": "Código do fornecedor de serviço de importação.",
        "en": "Code of the import service provider."
      }
    },
    "Active": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Ativo",
        "en": "Active"
      },
      "description": {
        "pt": "Indica se o registo está ativo.",
        "en": "Indicates whether the record is active."
      }
    },
    "Template": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Modelo",
        "en": "Template"
      },
      "description": {
        "pt": "Modelo de ficheiro esperado para importação.",
        "en": "Expected file template for import."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Stock imports details entity — line-level detail for stock imports.
 * Columns: ID, ImportationID, LineNumber, StateID, MessageResult
 * No sample data. Standard full rel_options.
 */
export const STOCK_IMPORTS_DETAILS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "stock_imports_details",
  "title": {"pt":"Detalhes de Importação de Stock","en":"Stock Import Details"},
  "_i18n_desc": {"pt":"Registo linha a linha dos resultados e estados de cada importação de stock.","en":"Line-by-line log of results and states for each stock import."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "ImportationID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID da Importação",
        "en": "Import ID"
      },
      "description": {
        "pt": "Identificador da importação de stock pai.",
        "en": "Identifier of the parent stock import."
      }
    },
    "LineNumber": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Número da Linha",
        "en": "Line Number"
      },
      "description": {
        "pt": "Número sequencial da linha no ficheiro ou relatório.",
        "en": "Sequential line number in the file or report."
      }
    },
    "StateID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Estado",
        "en": "State ID"
      },
      "description": {
        "pt": "Identificador do estado atual do registo.",
        "en": "Identifier of the current record state."
      }
    },
    "MessageResult": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Mensagem de Resultado",
        "en": "Result Message"
      },
      "description": {
        "pt": "Mensagem de resultado ou diagnóstico do processamento.",
        "en": "Processing result or diagnostic message."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Stock import entity — individual stock import records with file tracking.
 * Columns: ID, OwnerID (association → company.Ownership), TypeID, StateID,
 *          OriginalFileName, ServerFilePath, CreationDate, CreationUserID,
 *          ProcessedDate, MessageResult (textarea), ProfileID, CompanyID,
 *          StartDate, EndDate, ComplexFileDetailID, ResultServerFilePath (textarea)
 * No sample data. Includes `log: []`.
 */
export const STOCK_IMPORT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "stock_import",
  "title": {"pt":"Importação de Stock","en":"Stock Import"},
  "_i18n_desc": {"pt":"Ficheiros de importação de stock, datas de processamento, estado e resultados.","en":"Stock import files, processing timestamps, status, and results."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "OwnerID": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Pertence a",
        "en": "Belongs to"
      },
      "short_name": {
        "pt": "Proprietário",
        "en": "Owner"
      },
      "description": {
        "pt": "Empresa proprietária deste registo.",
        "en": "Owner company of this record."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company",
            "counterpart_association_att": "Ownership",
            "counterpart_display_atts": []
          }
        ]
      }
    },
    "TypeID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Tipo",
        "en": "Type ID"
      },
      "description": {
        "pt": "Identificador do tipo de importação.",
        "en": "Identifier of the import type."
      }
    },
    "StateID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Estado",
        "en": "State ID"
      },
      "description": {
        "pt": "Identificador do estado atual do registo.",
        "en": "Identifier of the current record state."
      }
    },
    "OriginalFileName": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome Original do Ficheiro",
        "en": "Original File Name"
      },
      "description": {
        "pt": "Nome original do ficheiro submetido.",
        "en": "Original name of the submitted file."
      }
    },
    "ServerFilePath": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Caminho do Ficheiro no Servidor",
        "en": "Server File Path"
      },
      "description": {
        "pt": "Caminho onde o ficheiro foi armazenado no servidor.",
        "en": "Path where the file was stored on the server."
      }
    },
    "CreationDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data de Criação",
        "en": "Creation Date"
      },
      "description": {
        "pt": "Data e hora de criação do registo de importação.",
        "en": "Date and time the import record was created."
      }
    },
    "CreationUserID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Utilizador Criador",
        "en": "Creation User ID"
      },
      "description": {
        "pt": "Identificador do utilizador que iniciou a importação.",
        "en": "Identifier of the user who initiated the import."
      }
    },
    "ProcessedDate": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Data de Processamento",
        "en": "Processed Date"
      },
      "description": {
        "pt": "Data em que a importação foi processada.",
        "en": "Date when the import was processed."
      }
    },
    "MessageResult": {
      "attribute_kind": [
        "textarea"
      ],
      "name": {
        "pt": "Mensagem de Resultado",
        "en": "Result Message"
      },
      "description": {
        "pt": "Mensagem de resultado ou diagnóstico do processamento.",
        "en": "Processing result or diagnostic message."
      }
    },
    "ProfileID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Perfil",
        "en": "Profile ID"
      },
      "description": {
        "pt": "Identificador do perfil de importação utilizado.",
        "en": "Identifier of the import profile used."
      }
    },
    "CompanyID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID da Empresa",
        "en": "Company ID"
      },
      "description": {
        "pt": "Identificador da empresa associada.",
        "en": "Identifier of the associated company."
      }
    },
    "StartDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data de Início",
        "en": "Start Date"
      },
      "description": {
        "pt": "Data e hora de início.",
        "en": "Start date and time."
      }
    },
    "EndDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data de Fim",
        "en": "End Date"
      },
      "description": {
        "pt": "Data e hora de fim.",
        "en": "End date and time."
      }
    },
    "ComplexFileDetailID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID de Detalhe de Ficheiro Complexo",
        "en": "Complex File Detail ID"
      },
      "description": {
        "pt": "Identificador de detalhe para ficheiros complexos.",
        "en": "Detail identifier for complex files."
      }
    },
    "ResultServerFilePath": {
      "attribute_kind": [
        "textarea"
      ],
      "name": {
        "pt": "Caminho do Ficheiro de Resultado",
        "en": "Result Server File Path"
      },
      "description": {
        "pt": "Caminho do ficheiro de resultado gerado no servidor.",
        "en": "Path of the result file generated on the server."
      }
    }
  },
  "options": {
    "relation.single_item_mode": ["dialog", "right", "bottom"]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": [],
  "log": []
};

/**
 * Stock warehouse entity — warehouse location definitions.
 * Columns: ID, IdentifierGLNCode, IdentifierPostalCode, Name, AddressCity,
 *          AddressCountryCode, AddressPostalCode, AddressStreet
 * No sample data. Standard full rel_options.
 */
export const STOCK_WAREHOUSE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "stock_warehouse",
  "title": {"pt":"Armazém de Stock","en":"Stock Warehouse"},
  "_i18n_desc": {"pt":"Armazéns identificados por código GLN, código postal e morada completa.","en":"Warehouses identified by GLN code, postal code, and full address."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "IdentifierGLNCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código GLN Identificador",
        "en": "Identifier GLN Code"
      },
      "description": {
        "pt": "Código GLN identificador do armazém.",
        "en": "Identifying GLN code of the warehouse."
      }
    },
    "IdentifierPostalCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal Identificador",
        "en": "Identifier Postal Code"
      },
      "description": {
        "pt": "Código postal identificador do armazém.",
        "en": "Identifying postal code of the warehouse."
      }
    },
    "Name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "AddressCity": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Cidade da Morada",
        "en": "Address City"
      },
      "description": {
        "pt": "Cidade da morada do armazém.",
        "en": "City of the warehouse address."
      }
    },
    "AddressCountryCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código de País da Morada",
        "en": "Address Country Code"
      },
      "description": {
        "pt": "Código de país da morada do armazém.",
        "en": "Country code of the warehouse address."
      }
    },
    "AddressPostalCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal da Morada",
        "en": "Address Postal Code"
      },
      "description": {
        "pt": "Código postal da morada do armazém.",
        "en": "Postal code of the warehouse address."
      }
    },
    "AddressStreet": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Rua da Morada",
        "en": "Address Street"
      },
      "description": {
        "pt": "Rua da morada do armazém.",
        "en": "Street of the warehouse address."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Stock historic inventory detail entity — line-level detail for historic inventory reports.
 * Columns: ID + 22 columns covering product codes, quantities, batch info, warehouse addresses, pricing.
 * No sample data. Standard full rel_options.
 * Note: Uses "WareHouse" prefix (capital H) inconsistently with "wharehouse" in STOCKS_JSON.
 */
export const STOCK_HISTORIC_INVENTORY_DETAIL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "stock_historic_inventory_detail",
  "title": {"pt":"Detalhe de Inventário Histórico de Stock","en":"Historic Stock Inventory Detail"},
  "_i18n_desc": {"pt":"Linhas detalhadas de relatórios históricos de inventário com quantidades, lotes, preços e armazém.","en":"Detailed lines of historic inventory reports with quantities, batches, prices, and warehouse."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "InventoryReportID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Relatório de Inventário",
        "en": "Inventory Report ID"
      },
      "description": {
        "pt": "Identificador do relatório de inventário histórico.",
        "en": "Identifier of the historic inventory report."
      }
    },
    "LineNumber": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Número da Linha",
        "en": "Line Number"
      },
      "description": {
        "pt": "Número sequencial da linha no ficheiro ou relatório.",
        "en": "Sequential line number in the file or report."
      }
    },
    "StandardProductCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Padrão do Produto",
        "en": "Standard Product Code"
      },
      "description": {
        "pt": "Código normalizado do produto (ex.: EAN/GTIN).",
        "en": "Standardized product code (e.g., EAN/GTIN)."
      }
    },
    "BuyersProductCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código de Produto do Comprador",
        "en": "Buyer Product Code"
      },
      "description": {
        "pt": "Código atribuído ao produto pelo comprador.",
        "en": "Product code assigned by the buyer."
      }
    },
    "SuppliersProductCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código de Produto do Fornecedor",
        "en": "Supplier Product Code"
      },
      "description": {
        "pt": "Código atribuído ao produto pelo fornecedor.",
        "en": "Product code assigned by the supplier."
      }
    },
    "ProductDescription": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Descrição do Produto",
        "en": "Product Description"
      },
      "description": {
        "pt": "Descrição textual do produto.",
        "en": "Textual description of the product."
      }
    },
    "AvailableQuantityValue": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Quantidade Disponível",
        "en": "Available Quantity"
      },
      "description": {
        "pt": "Valor da quantidade disponível em stock.",
        "en": "Available stock quantity value."
      }
    },
    "AvailableQuantityUOMCoded": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Unidade de Medida Disponível",
        "en": "Available Quantity UOM"
      },
      "description": {
        "pt": "Código da unidade de medida da quantidade disponível.",
        "en": "Unit of measure code for available quantity."
      }
    },
    "BlockedQuantityValue": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Quantidade Bloqueada",
        "en": "Blocked Quantity"
      },
      "description": {
        "pt": "Valor da quantidade bloqueada em stock.",
        "en": "Blocked stock quantity value."
      }
    },
    "BlockedQuantityUOMCoded": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Unidade de Medida Bloqueada",
        "en": "Blocked Quantity UOM"
      },
      "description": {
        "pt": "Código da unidade de medida da quantidade bloqueada.",
        "en": "Unit of measure code for blocked quantity."
      }
    },
    "BatchNumber": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Número do Lote",
        "en": "Batch Number"
      },
      "description": {
        "pt": "Número identificador do lote.",
        "en": "Identifying batch number."
      }
    },
    "BatchExpiryDate": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data de Validade do Lote",
        "en": "Batch Expiry Date"
      },
      "description": {
        "pt": "Data de validade do lote.",
        "en": "Batch expiration date."
      }
    },
    "ProductID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Produto",
        "en": "Product ID"
      },
      "description": {
        "pt": "Identificador do produto associado.",
        "en": "Identifier of the associated product."
      }
    },
    "TotalQuantityValue": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Quantidade Total",
        "en": "Total Quantity"
      },
      "description": {
        "pt": "Quantidade total em inventário.",
        "en": "Total quantity in inventory."
      }
    },
    "BatchLatestExpiryDate": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Última Data de Validade do Lote",
        "en": "Batch Latest Expiry Date"
      },
      "description": {
        "pt": "Data de validade mais tardia entre os lotes.",
        "en": "Latest expiration date across batches."
      }
    },
    "CalculatedTotalValue": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Valor Total Calculado",
        "en": "Calculated Total Value"
      },
      "description": {
        "pt": "Valor monetário total calculado para a linha.",
        "en": "Calculated total monetary value for the line."
      }
    },
    "NetUnitPrice": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Preço Unitário Líquido",
        "en": "Net Unit Price"
      },
      "description": {
        "pt": "Preço unitário líquido sem impostos.",
        "en": "Net unit price excluding taxes."
      }
    },
    "WareHouseIdentifierGLNCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código GLN do Armazém",
        "en": "Warehouse GLN Code"
      },
      "description": {
        "pt": "Código GLN identificador do armazém.",
        "en": "Identifying GLN code of the warehouse."
      }
    },
    "WareHouseIdentifierPostalCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal Identificador do Armazém",
        "en": "Warehouse Identifier Postal Code"
      },
      "description": {
        "pt": "Código postal identificador do armazém.",
        "en": "Identifying postal code of the warehouse."
      }
    },
    "WareHouseName": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome do Armazém",
        "en": "Warehouse Name"
      },
      "description": {
        "pt": "Nome do armazém.",
        "en": "Warehouse name."
      }
    },
    "WareHouseAddressCity": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Cidade do Armazém",
        "en": "Warehouse City"
      },
      "description": {
        "pt": "Cidade da morada do armazém.",
        "en": "City of the warehouse address."
      }
    },
    "WareHouseAddressCountryCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código de País do Armazém",
        "en": "Warehouse Country Code"
      },
      "description": {
        "pt": "Código de país da morada do armazém.",
        "en": "Country code of the warehouse address."
      }
    },
    "WareHouseAddressPostalCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal do Armazém",
        "en": "Warehouse Postal Code"
      },
      "description": {
        "pt": "Código postal da morada do armazém.",
        "en": "Postal code of the warehouse address."
      }
    },
    "WareHouseAddressStreet": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Rua do Armazém",
        "en": "Warehouse Street"
      },
      "description": {
        "pt": "Morada de rua do armazém.",
        "en": "Street address of the warehouse."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Stock historic inventory entity — header-level historic inventory reports.
 * Columns: ID + 20 columns covering message metadata, agent info, supplier info, dates.
 * No sample data. Standard full rel_options.
 * Note: Typo "SuplierGLNCode" (should be "SupplierGLNCode").
 */
export const STOCK_HISTORIC_INVENTORY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "stock_historic_inventory",
  "title": {"pt":"Inventário Histórico de Stock","en":"Historic Stock Inventory"},
  "_i18n_desc": {"pt":"Cabeçalhos de relatórios históricos de inventário de stock por agente e fornecedor.","en":"Headers of historic stock inventory reports by agent and supplier."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "MessageID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID da Mensagem",
        "en": "Message ID"
      },
      "description": {
        "pt": "Identificador da mensagem de inventário.",
        "en": "Inventory message identifier."
      }
    },
    "MessageDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data da Mensagem",
        "en": "Message Date"
      },
      "description": {
        "pt": "Data e hora de emissão da mensagem.",
        "en": "Date and time the message was sent."
      }
    },
    "MessageSender": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Remetente da Mensagem",
        "en": "Message Sender"
      },
      "description": {
        "pt": "Entidade remetente da mensagem.",
        "en": "Sender entity of the message."
      }
    },
    "MessageReceiver": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Destinatário da Mensagem",
        "en": "Message Receiver"
      },
      "description": {
        "pt": "Entidade destinatária da mensagem.",
        "en": "Receiver entity of the message."
      }
    },
    "InventoryReportNumber": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Número do Relatório de Inventário",
        "en": "Inventory Report Number"
      },
      "description": {
        "pt": "Número identificador do relatório de inventário.",
        "en": "Identifying number of the inventory report."
      }
    },
    "InventoryReportDate": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data do Relatório de Inventário",
        "en": "Inventory Report Date"
      },
      "description": {
        "pt": "Data de referência do relatório de inventário.",
        "en": "Reference date of the inventory report."
      }
    },
    "AgentGLNCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código GLN do Agente",
        "en": "Agent GLN Code"
      },
      "description": {
        "pt": "Código GLN do agente ou distribuidor.",
        "en": "GLN code of the agent or distributor."
      }
    },
    "AgentPostalCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal do Agente",
        "en": "Agent Postal Code"
      },
      "description": {
        "pt": "Código postal de identificação do agente.",
        "en": "Identifying postal code of the agent."
      }
    },
    "AgentName": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome do Agente",
        "en": "Agent Name"
      },
      "description": {
        "pt": "Nome do agente ou distribuidor.",
        "en": "Name of the agent or distributor."
      }
    },
    "AgentAddressStreet": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Rua do Agente",
        "en": "Agent Street"
      },
      "description": {
        "pt": "Morada de rua do agente.",
        "en": "Street address of the agent."
      }
    },
    "AgentAddressCity": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Cidade do Agente",
        "en": "Agent City"
      },
      "description": {
        "pt": "Cidade da morada do agente.",
        "en": "City of the agent address."
      }
    },
    "AgentAddressPostalCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal da Morada do Agente",
        "en": "Agent Address Postal Code"
      },
      "description": {
        "pt": "Código postal da morada do agente.",
        "en": "Postal code of the agent address."
      }
    },
    "AgentAddressCountryCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código de País do Agente",
        "en": "Agent Country Code"
      },
      "description": {
        "pt": "Código de país da morada do agente.",
        "en": "Country code of the agent address."
      }
    },
    "NumberOfLines": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Número de Linhas",
        "en": "Number of Lines"
      },
      "description": {
        "pt": "Número total de linhas processadas ou contidas no ficheiro.",
        "en": "Total number of lines processed or contained in the file."
      }
    },
    "ImportDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data de Importação",
        "en": "Import Date"
      },
      "description": {
        "pt": "Data e hora em que o relatório foi importado.",
        "en": "Date and time the report was imported."
      }
    },
    "SuplierGLNCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código GLN do Fornecedor",
        "en": "Supplier GLN Code"
      },
      "description": {
        "pt": "Código GLN do fornecedor.",
        "en": "GLN code of the supplier."
      }
    },
    "SupplierName": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome do Fornecedor",
        "en": "Supplier Name"
      },
      "description": {
        "pt": "Nome do fornecedor.",
        "en": "Name of the supplier."
      }
    },
    "InventoryReportYear": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Ano do Relatório de Inventário",
        "en": "Inventory Report Year"
      },
      "description": {
        "pt": "Ano de referência do relatório de inventário.",
        "en": "Reference year of the inventory report."
      }
    },
    "InventoryReportMonth": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Mês do Relatório de Inventário",
        "en": "Inventory Report Month"
      },
      "description": {
        "pt": "Mês de referência do relatório de inventário.",
        "en": "Reference month of the inventory report."
      }
    },
    "AgentID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Agente",
        "en": "Agent ID"
      },
      "description": {
        "pt": "Identificador do agente ou distribuidor.",
        "en": "Identifier of the agent or distributor."
      }
    },
    "SupplierID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Fornecedor",
        "en": "Supplier ID"
      },
      "description": {
        "pt": "Identificador do fornecedor.",
        "en": "Identifier of the supplier."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Stock inventory detail entity — line-level detail for current inventory reports.
 * Columns: ID + 22 columns (similar to historic but adds ErrorDescription, ErrorCode, StateID, HistoryID).
 * No sample data. Standard full rel_options.
 */
export const STOCK_INVENTORY_DETAIL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "stock_inventory_detail",
  "title": {"pt":"Detalhe de Inventário de Stock","en":"Stock Inventory Detail"},
  "_i18n_desc": {"pt":"Linhas detalhadas de relatórios de inventário de stock em processamento, incluindo erros e armazém.","en":"Detailed lines of in-flight stock inventory reports, including errors and warehouse."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "RAWInventoryReportID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Relatório RAW de Inventário",
        "en": "RAW Inventory Report ID"
      },
      "description": {
        "pt": "Identificador do relatório de inventário em bruto (RAW).",
        "en": "Identifier of the raw inventory report."
      }
    },
    "LineNumber": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Número da Linha",
        "en": "Line Number"
      },
      "description": {
        "pt": "Número sequencial da linha no ficheiro ou relatório.",
        "en": "Sequential line number in the file or report."
      }
    },
    "StandardProductCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Padrão do Produto",
        "en": "Standard Product Code"
      },
      "description": {
        "pt": "Código normalizado do produto (ex.: EAN/GTIN).",
        "en": "Standardized product code (e.g., EAN/GTIN)."
      }
    },
    "BuyersProductCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código de Produto do Comprador",
        "en": "Buyer Product Code"
      },
      "description": {
        "pt": "Código atribuído ao produto pelo comprador.",
        "en": "Product code assigned by the buyer."
      }
    },
    "SuppliersProductCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código de Produto do Fornecedor",
        "en": "Supplier Product Code"
      },
      "description": {
        "pt": "Código atribuído ao produto pelo fornecedor.",
        "en": "Product code assigned by the supplier."
      }
    },
    "ProductDescription": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Descrição do Produto",
        "en": "Product Description"
      },
      "description": {
        "pt": "Descrição textual do produto.",
        "en": "Textual description of the product."
      }
    },
    "AvailableQuantityValue": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Quantidade Disponível",
        "en": "Available Quantity"
      },
      "description": {
        "pt": "Valor da quantidade disponível em stock.",
        "en": "Available stock quantity value."
      }
    },
    "AvailableQuantityUOMCoded": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Unidade de Medida Disponível",
        "en": "Available Quantity UOM"
      },
      "description": {
        "pt": "Código da unidade de medida da quantidade disponível.",
        "en": "Unit of measure code for available quantity."
      }
    },
    "BlockedQuantityValue": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Quantidade Bloqueada",
        "en": "Blocked Quantity"
      },
      "description": {
        "pt": "Valor da quantidade bloqueada em stock.",
        "en": "Blocked stock quantity value."
      }
    },
    "BlockedQuantityUOMCoded": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Unidade de Medida Bloqueada",
        "en": "Blocked Quantity UOM"
      },
      "description": {
        "pt": "Código da unidade de medida da quantidade bloqueada.",
        "en": "Unit of measure code for blocked quantity."
      }
    },
    "BatchNumber": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Número do Lote",
        "en": "Batch Number"
      },
      "description": {
        "pt": "Número identificador do lote.",
        "en": "Identifying batch number."
      }
    },
    "BatchExpiryDate": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data de Validade do Lote",
        "en": "Batch Expiry Date"
      },
      "description": {
        "pt": "Data de validade do lote.",
        "en": "Batch expiration date."
      }
    },
    "ErrorDescription": {
      "attribute_kind": [
        "textarea"
      ],
      "name": {
        "pt": "Descrição do Erro",
        "en": "Error Description"
      },
      "description": {
        "pt": "Descrição detalhada do erro ocorrido no processamento.",
        "en": "Detailed description of the processing error."
      }
    },
    "ErrorCode": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Código de Erro",
        "en": "Error Code"
      },
      "description": {
        "pt": "Código numérico do erro ocorrido.",
        "en": "Numeric code of the error that occurred."
      }
    },
    "StateID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Estado",
        "en": "State ID"
      },
      "description": {
        "pt": "Identificador do estado atual do registo.",
        "en": "Identifier of the current record state."
      }
    },
    "HistoryID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID de Histórico",
        "en": "History ID"
      },
      "description": {
        "pt": "Identificador do registo de histórico correspondente.",
        "en": "Identifier of the corresponding history record."
      }
    },
    "WareHouseIdentifierGLNCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código GLN do Armazém",
        "en": "Warehouse GLN Code"
      },
      "description": {
        "pt": "Código GLN identificador do armazém.",
        "en": "Identifying GLN code of the warehouse."
      }
    },
    "WareHouseIdentifierPostalCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal Identificador do Armazém",
        "en": "Warehouse Identifier Postal Code"
      },
      "description": {
        "pt": "Código postal identificador do armazém.",
        "en": "Identifying postal code of the warehouse."
      }
    },
    "WareHouseName": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome do Armazém",
        "en": "Warehouse Name"
      },
      "description": {
        "pt": "Nome do armazém.",
        "en": "Warehouse name."
      }
    },
    "WareHouseAddressCity": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Cidade do Armazém",
        "en": "Warehouse City"
      },
      "description": {
        "pt": "Cidade da morada do armazém.",
        "en": "City of the warehouse address."
      }
    },
    "WareHouseAddressCountryCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código de País do Armazém",
        "en": "Warehouse Country Code"
      },
      "description": {
        "pt": "Código de país da morada do armazém.",
        "en": "Country code of the warehouse address."
      }
    },
    "WareHouseAddressPostalCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal do Armazém",
        "en": "Warehouse Postal Code"
      },
      "description": {
        "pt": "Código postal da morada do armazém.",
        "en": "Postal code of the warehouse address."
      }
    },
    "WareHouseAddressStreet": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Rua do Armazém",
        "en": "Warehouse Street"
      },
      "description": {
        "pt": "Morada de rua do armazém.",
        "en": "Street address of the warehouse."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Stock inventory entity — header-level current inventory reports.
 * Columns: ID + 22 columns (similar to historic but adds ErrorDescription, ErrorCode, StateID).
 * No sample data. Standard full rel_options.
 * Note: Same "SuplierGLNCode" typo as STOCK_HISTORIC_INVENTORY_JSON.
 */
export const STOCK_INVENTORY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "stock_inventory",
  "title": {"pt":"Inventário de Stock","en":"Stock Inventory"},
  "_i18n_desc": {"pt":"Cabeçalhos de relatórios de inventário de stock em processamento por agente e fornecedor.","en":"Headers of in-flight stock inventory reports by agent and supplier."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "MessageID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID da Mensagem",
        "en": "Message ID"
      },
      "description": {
        "pt": "Identificador da mensagem de inventário.",
        "en": "Inventory message identifier."
      }
    },
    "MessageDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data da Mensagem",
        "en": "Message Date"
      },
      "description": {
        "pt": "Data e hora de emissão da mensagem.",
        "en": "Date and time the message was sent."
      }
    },
    "MessageSender": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Remetente da Mensagem",
        "en": "Message Sender"
      },
      "description": {
        "pt": "Entidade remetente da mensagem.",
        "en": "Sender entity of the message."
      }
    },
    "MessageReceiver": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Destinatário da Mensagem",
        "en": "Message Receiver"
      },
      "description": {
        "pt": "Entidade destinatária da mensagem.",
        "en": "Receiver entity of the message."
      }
    },
    "InventoryReportNumber": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Número do Relatório de Inventário",
        "en": "Inventory Report Number"
      },
      "description": {
        "pt": "Número identificador do relatório de inventário.",
        "en": "Identifying number of the inventory report."
      }
    },
    "InventoryReportDate": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data do Relatório de Inventário",
        "en": "Inventory Report Date"
      },
      "description": {
        "pt": "Data de referência do relatório de inventário.",
        "en": "Reference date of the inventory report."
      }
    },
    "AgentGLNCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código GLN do Agente",
        "en": "Agent GLN Code"
      },
      "description": {
        "pt": "Código GLN do agente ou distribuidor.",
        "en": "GLN code of the agent or distributor."
      }
    },
    "AgentPostalCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal do Agente",
        "en": "Agent Postal Code"
      },
      "description": {
        "pt": "Código postal de identificação do agente.",
        "en": "Identifying postal code of the agent."
      }
    },
    "AgentName": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome do Agente",
        "en": "Agent Name"
      },
      "description": {
        "pt": "Nome do agente ou distribuidor.",
        "en": "Name of the agent or distributor."
      }
    },
    "AgentAddressStreet": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Rua do Agente",
        "en": "Agent Street"
      },
      "description": {
        "pt": "Morada de rua do agente.",
        "en": "Street address of the agent."
      }
    },
    "AgentAddressCity": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Cidade do Agente",
        "en": "Agent City"
      },
      "description": {
        "pt": "Cidade da morada do agente.",
        "en": "City of the agent address."
      }
    },
    "AgentAddressPostalCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal da Morada do Agente",
        "en": "Agent Address Postal Code"
      },
      "description": {
        "pt": "Código postal da morada do agente.",
        "en": "Postal code of the agent address."
      }
    },
    "AgentAddressCountryCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código de País do Agente",
        "en": "Agent Country Code"
      },
      "description": {
        "pt": "Código de país da morada do agente.",
        "en": "Country code of the agent address."
      }
    },
    "NumberOfLines": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Número de Linhas",
        "en": "Number of Lines"
      },
      "description": {
        "pt": "Número total de linhas processadas ou contidas no ficheiro.",
        "en": "Total number of lines processed or contained in the file."
      }
    },
    "ErrorDescription": {
      "attribute_kind": [
        "textarea"
      ],
      "name": {
        "pt": "Descrição do Erro",
        "en": "Error Description"
      },
      "description": {
        "pt": "Descrição detalhada do erro ocorrido no processamento.",
        "en": "Detailed description of the processing error."
      }
    },
    "ErrorCode": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Código de Erro",
        "en": "Error Code"
      },
      "description": {
        "pt": "Código numérico do erro ocorrido.",
        "en": "Numeric code of the error that occurred."
      }
    },
    "ImportDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data de Importação",
        "en": "Import Date"
      },
      "description": {
        "pt": "Data e hora em que o relatório foi importado.",
        "en": "Date and time the report was imported."
      }
    },
    "SuplierGLNCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código GLN do Fornecedor",
        "en": "Supplier GLN Code"
      },
      "description": {
        "pt": "Código GLN do fornecedor.",
        "en": "GLN code of the supplier."
      }
    },
    "SupplierName": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome do Fornecedor",
        "en": "Supplier Name"
      },
      "description": {
        "pt": "Nome do fornecedor.",
        "en": "Name of the supplier."
      }
    },
    "InventoryReportYear": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Ano do Relatório de Inventário",
        "en": "Inventory Report Year"
      },
      "description": {
        "pt": "Ano de referência do relatório de inventário.",
        "en": "Reference year of the inventory report."
      }
    },
    "InventoryReportMonth": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Mês do Relatório de Inventário",
        "en": "Inventory Report Month"
      },
      "description": {
        "pt": "Mês de referência do relatório de inventário.",
        "en": "Reference month of the inventory report."
      }
    },
    "StateID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Estado",
        "en": "State ID"
      },
      "description": {
        "pt": "Identificador do estado atual do registo.",
        "en": "Identifier of the current record state."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Catalog product conversions entity — product unit conversion factors per partner.
 * Columns: ID, CatalogProductID, ProductConversion (float), PartnerID (association → company.Ownership),
 *          ClientProductID, Updated, StartDate, EndDate
 * No sample data. Standard full rel_options.
 */
export const CATALOG_PRODUCT_CONVERSIONS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "company_product_catalog_conversion",
  "title": {"pt":"Conversão de Catálogo de Produtos","en":"Product Catalog Conversion"},
  "_i18n_desc": {"pt":"Fatores de conversão entre produtos de catálogo e códigos de produto de parceiros.","en":"Conversion factors between catalog products and partner product codes."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "CatalogProductID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Produto de Catálogo",
        "en": "Catalog Product ID"
      },
      "description": {
        "pt": "Identificador do produto no catálogo.",
        "en": "Identifier of the product in the catalog."
      }
    },
    "ProductConversion": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Fator de Conversão",
        "en": "Product Conversion"
      },
      "description": {
        "pt": "Fator numérico de conversão de quantidades.",
        "en": "Numeric quantity conversion factor."
      }
    },
    "PartnerID": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Parceiro",
        "en": "Partner"
      },
      "short_name": {
        "pt": "Parceiro",
        "en": "Partner"
      },
      "description": {
        "pt": "Empresa parceira associada.",
        "en": "Associated partner company."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company",
            "counterpart_association_att": "Ownership",
            "counterpart_display_atts": []
          }
        ]
      }
    },
    "ClientProductID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID de Produto no Cliente",
        "en": "Client Product ID"
      },
      "description": {
        "pt": "Código do produto no sistema do cliente ou parceiro.",
        "en": "Product code in the client or partner system."
      }
    },
    "Updated": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Atualizado",
        "en": "Updated"
      },
      "description": {
        "pt": "Indica se a regra de conversão foi atualizada.",
        "en": "Indicates whether the conversion rule has been updated."
      }
    },
    "StartDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data de Início",
        "en": "Start Date"
      },
      "description": {
        "pt": "Data e hora de início.",
        "en": "Start date and time."
      }
    },
    "EndDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data de Fim",
        "en": "End Date"
      },
      "description": {
        "pt": "Data e hora de fim.",
        "en": "End date and time."
      }
    }
  },
  "options": {
    "relation.single_item_mode": ["dialog", "right", "bottom"]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Product catalog entity — catalogs owned by companies with date ranges.
 * Columns: ID, Name, OwnerID (association → company.Ownership), BeginDate, EndDate,
 *          IntegrationID, LastUpdated
 * No sample data. Standard full rel_options.
 */
export const PRODUCT_CATALOG_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "company_product_catalog",
  "title": {"pt":"Catálogo de Produtos da Empresa","en":"Company Product Catalog"},
  "_i18n_desc": {"pt":"Catálogos de produtos associados a uma empresa proprietária com período de validade.","en":"Product catalogs belonging to an owner company with validity period."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "OwnerID": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Pertence a",
        "en": "Belongs to"
      },
      "short_name": {
        "pt": "Proprietário",
        "en": "Owner"
      },
      "description": {
        "pt": "Empresa proprietária deste registo.",
        "en": "Owner company of this record."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company",
            "counterpart_association_att": "Ownership",
            "counterpart_display_atts": []
          }
        ]
      }
    },
    "BeginDate": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data de Início",
        "en": "Begin Date"
      },
      "description": {
        "pt": "Data de início de vigência.",
        "en": "Effective start date."
      }
    },
    "EndDate": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data de Fim",
        "en": "End Date"
      },
      "description": {
        "pt": "Data e hora de fim.",
        "en": "End date and time."
      }
    },
    "IntegrationID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID de Integração",
        "en": "Integration ID"
      },
      "description": {
        "pt": "Identificador utilizado para integração com sistemas externos.",
        "en": "Identifier used for integration with external systems."
      }
    },
    "LastUpdated": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Última Atualização",
        "en": "Last Updated"
      },
      "description": {
        "pt": "Data e hora da última atualização do registo.",
        "en": "Date and time when the record was last updated."
      }
    }
  },
  "options": {
    "relation.single_item_mode": ["dialog", "right", "bottom"]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Pricelist partner entity — links pricelists to partner companies.
 * Columns: ID, PriceListID, PartnerID (association → company.Ownership)
 * No sample data. Standard full rel_options.
 */
export const PRICELIST_PARTNER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "pricelist_partner",
  "title": {"pt":"Parceiro de Lista de Preços","en":"Pricelist Partner"},
  "_i18n_desc": {"pt":"Associação entre listas de preços e parceiros comerciais.","en":"Association between pricelists and business partners."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "PriceListID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID da Lista de Preços",
        "en": "Pricelist ID"
      },
      "description": {
        "pt": "Identificador da lista de preços associada.",
        "en": "Identifier of the associated pricelist."
      }
    },
    "PartnerID": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Parceiro",
        "en": "Partner"
      },
      "short_name": {
        "pt": "Parceiro",
        "en": "Partner"
      },
      "description": {
        "pt": "Empresa parceira associada.",
        "en": "Associated partner company."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company",
            "counterpart_association_att": "Ownership",
            "counterpart_display_atts": []
          }
        ]
      }
    }
  },
  "options": {
    "relation.single_item_mode": ["dialog", "right", "bottom"]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Pricelist products entity — product pricing within pricelists.
 * Columns: ID, PriceListID, ProductID, NetUnitPrice (float), LastUpdated (datetime), Discount (float)
 * No sample data. Standard full rel_options.
 */
export const PRICELIST_PRODUCTS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "pricelist_product",
  "title": {"pt":"Produto de Lista de Preços","en":"Pricelist Product"},
  "_i18n_desc": {"pt":"Preços unitários líquidos e descontos de produtos numa lista de preços.","en":"Net unit prices and discounts of products in a pricelist."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "PriceListID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID da Lista de Preços",
        "en": "Pricelist ID"
      },
      "description": {
        "pt": "Identificador da lista de preços associada.",
        "en": "Identifier of the associated pricelist."
      }
    },
    "ProductID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Produto",
        "en": "Product ID"
      },
      "description": {
        "pt": "Identificador do produto associado.",
        "en": "Identifier of the associated product."
      }
    },
    "NetUnitPrice": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Preço Unitário Líquido",
        "en": "Net Unit Price"
      },
      "description": {
        "pt": "Preço unitário líquido sem impostos.",
        "en": "Net unit price excluding taxes."
      }
    },
    "LastUpdated": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Última Atualização",
        "en": "Last Updated"
      },
      "description": {
        "pt": "Data e hora da última atualização do registo.",
        "en": "Date and time when the record was last updated."
      }
    },
    "Discount": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Desconto",
        "en": "Discount"
      },
      "description": {
        "pt": "Percentagem ou valor de desconto aplicado ao produto.",
        "en": "Discount percentage or amount applied to the product."
      }
    }
  },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * All pricelists entity — aggregate view of all pricelists with owner association.
 * Columns: ID, OwnerID (association → company.Ownership), Name, BeginDate, EndDate,
 *          IntegrationID, DefaultPriceList (boolean)
 * No sample data. Standard full rel_options.
 */
export const ALL_PRICELISTS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "all_pricelist",
  "title": {"pt":"Todas as Listas de Preços","en":"All Pricelists"},
  "_i18n_desc": {"pt":"Listas de preços completas por empresa proprietária com datas de vigência e lista predefinida.","en":"Complete pricelists by owner company with effective dates and default flag."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "OwnerID": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Pertence a",
        "en": "Belongs to"
      },
      "short_name": {
        "pt": "Proprietário",
        "en": "Owner"
      },
      "description": {
        "pt": "Empresa proprietária deste registo.",
        "en": "Owner company of this record."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company",
            "counterpart_association_att": "Ownership",
            "counterpart_display_atts": []
          }
        ]
      }
    },
    "Name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "BeginDate": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data de Início",
        "en": "Begin Date"
      },
      "description": {
        "pt": "Data de início de vigência.",
        "en": "Effective start date."
      }
    },
    "EndDate": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data de Fim",
        "en": "End Date"
      },
      "description": {
        "pt": "Data e hora de fim.",
        "en": "End date and time."
      }
    },
    "IntegrationID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID de Integração",
        "en": "Integration ID"
      },
      "description": {
        "pt": "Identificador utilizado para integração com sistemas externos.",
        "en": "Identifier used for integration with external systems."
      }
    },
    "DefaultPriceList": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Lista de Preços Predefinida",
        "en": "Default Pricelist"
      },
      "description": {
        "pt": "Indica se esta é a lista de preços predefinida.",
        "en": "Indicates whether this is the default pricelist."
      }
    }
  },
  "options": {
    "relation.single_item_mode": ["dialog", "right", "bottom"]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Product brands entity — hierarchical brand taxonomy with parent/child self-associations.
 * Columns: ID, Name, parent (association → self.childs), childs (association → self.parent),
 *          Url, IntegrationID, OwnerID (association → company.Ownership)
 * Has sample data: 11 brands in a 3-level hierarchy (A→AA/AB/AC→AAA/AAB/etc.).
 * Uses `hierarchy_show_column: "Name"` — unique rel_option not seen elsewhere.
 * Minimal rel_options (missing editable, show_id, show_column_kind, show_stats).
 * Note: `childs` has `visible: false` — hidden from table view.
 * Note: Uses numeric IDs (-1 through -11) in items.
 * Note: Trailing comma after rel_options closing brace (line formatting issue).
 */
export const PRODUCT_BRANDS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "company_product_brand",
  "title": {"pt":"Marca de Produto","en":"Product Brand"},
  "_i18n_desc": {"pt":"Hierarquia de marcas de produto por empresa proprietária com URL e código de integração.","en":"Hierarchy of product brands by owner company with URL and integration code."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "parent": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Pai",
        "en": "Parent"
      },
      "short_name": {
        "pt": "Pai",
        "en": "Parent"
      },
      "description": {
        "pt": "Registo pai na hierarquia.",
        "en": "Parent record in the hierarchy."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company_product_brand",
            "counterpart_association_att": "childs",
            "counterpart_display_atts": [
              "Name"
            ]
          }
        ]
      }
    },
    "childs": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Filhos",
        "en": "Children"
      },
      "short_name": {
        "pt": "Filhos",
        "en": "Children"
      },
      "description": {
        "pt": "Registos filhos na hierarquia.",
        "en": "Child records in the hierarchy."
      },
      "visible": false,
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 0,
        "counterparts": [
          {
            "counterpart_entity": "company_product_brand",
            "counterpart_association_att": "parent",
            "counterpart_display_atts": [
              "Name"
            ]
          }
        ]
      }
    },
    "Url": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "URL",
        "en": "URL"
      },
      "description": {
        "pt": "Endereço URL da página oficial da marca.",
        "en": "Official website URL of the brand."
      }
    },
    "IntegrationID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID de Integração",
        "en": "Integration ID"
      },
      "description": {
        "pt": "Identificador utilizado para integração com sistemas externos.",
        "en": "Identifier used for integration with external systems."
      }
    },
    "OwnerID": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Pertence a",
        "en": "Belongs to"
      },
      "short_name": {
        "pt": "Proprietário",
        "en": "Owner"
      },
      "description": {
        "pt": "Empresa proprietária deste registo.",
        "en": "Owner company of this record."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company",
            "counterpart_association_att": "Ownership",
            "counterpart_display_atts": [
              "Name"
            ]
          }
        ]
      }
    }
  },
  "options": {
    "relation.single_item_mode": [
      "dialog",
      "right",
      "bottom"
    ]
  },
  "rel_options": {
    "show_multicheck": true,
    "show_natural_order": true,
    "show_hierarchy": true,
    "hierarchy_show_column": "Name"
  }
,
  "items": [
    [-1,"Brand A",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-4"],["-2","company_product_brand","-5"],["-3","company_product_brand","-6"]],"log":[]},null,null,{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    [-2,"Brand B",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-7"],["-2","company_product_brand","-8"]],"log":[]},null,null,{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    [-3,"Brand C",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-9"]]},null,null,{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    [-4,"Brand AA",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-1"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-10"],["-2","company_product_brand","-11"]]},null,null,{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    [-5,"Brand AB",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-1"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},null,null,{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    [-6,"Brand AC",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-1"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},null,null,{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    [-7,"Brand BA",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-2"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},null,null,{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    [-8,"Brand BB",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-2"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},null,null,{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    [-9,"Brand CA",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-3"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},null,null,{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    [-10,"Brand AAA",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-4"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},null,null,{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    [-11,"Brand AAB",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-4"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},null,null,{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}]
  ],
  "log": [
    {"pot":"relation_op","timestamp":"2026-02-17T13:45:18.710Z","op":"add_row","record":{"ID":-1,"Name":"Brand A","parent":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},"childs":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[],"log":[]},"Url":null,"IntegrationID":null,"OwnerID":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}}},
    {"pot":"relation_op","timestamp":"2026-02-17T13:45:29.438Z","op":"add_row","record":{"ID":-2,"Name":"Brand B","parent":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},"childs":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[],"log":[]},"Url":null,"IntegrationID":null,"OwnerID":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}}},
    {"pot":"relation_op","timestamp":"2026-02-17T13:48:55.721Z","op":"add_row","record":{"ID":-3,"Name":"Brand C","parent":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},"childs":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-9"]]},"Url":null,"IntegrationID":null,"OwnerID":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}}},
    {"pot":"relation_op","timestamp":"2026-02-17T13:49:06.378Z","op":"add_row","record":{"ID":-4,"Name":"Brand AA","parent":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-1"]]},"childs":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-10"],["-2","company_product_brand","-11"]]},"Url":null,"IntegrationID":null,"OwnerID":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}}},
    {"pot":"relation_op","timestamp":"2026-02-17T13:49:16.786Z","op":"add_row","record":{"ID":-5,"Name":"Brand AB","parent":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-1"]]},"childs":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},"Url":null,"IntegrationID":null,"OwnerID":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}}},
    {"pot":"relation_op","timestamp":"2026-02-17T13:49:54.061Z","op":"add_row","record":{"ID":-6,"Name":"Brand AC","parent":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-1"]]},"childs":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},"Url":null,"IntegrationID":null,"OwnerID":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}}},
    {"pot":"relation_op","timestamp":"2026-02-17T13:50:06.564Z","op":"add_row","record":{"ID":-7,"Name":"Brand BA","parent":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-2"]]},"childs":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},"Url":null,"IntegrationID":null,"OwnerID":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}}},
    {"pot":"relation_op","timestamp":"2026-02-17T13:50:20.462Z","op":"add_row","record":{"ID":-8,"Name":"Brand BB","parent":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-2"]]},"childs":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},"Url":null,"IntegrationID":null,"OwnerID":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}}},
    {"pot":"relation_op","timestamp":"2026-02-17T13:50:34.625Z","op":"add_row","record":{"ID":-9,"Name":"Brand CA","parent":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-3"]]},"childs":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},"Url":null,"IntegrationID":null,"OwnerID":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}}},
    {"pot":"relation_op","timestamp":"2026-02-17T13:50:52.763Z","op":"add_row","record":{"ID":-10,"Name":"Brand AAA","parent":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-4"]]},"childs":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},"Url":null,"IntegrationID":null,"OwnerID":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}}},
    {"pot":"relation_op","timestamp":"2026-02-17T13:51:13.175Z","op":"add_row","record":{"ID":-11,"Name":"Brand AAB","parent":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","company_product_brand","-4"]]},"childs":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},"Url":null,"IntegrationID":null,"OwnerID":{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false,"show_multicheck":false,"show_natural_order":false,"show_id":true,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}}}
  ]
};

/**
 * Product species entity — hierarchical product species taxonomy.
 * Columns: ID, Name, parent (association → self.childs), childs (association → self.parent),
 *          IntegrationID, OwnerID (association → company.Ownership)
 * Has sample data with hierarchical structure. Minimal rel_options.
 * Same self-referencing parent/child association pattern as PRODUCT_BRANDS_JSON.
 */
export const PRODUCT_SPECIES_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "company_product_specie",
  "title": {"pt":"Espécie de Produto","en":"Product Species"},
  "_i18n_desc": {"pt":"Classificação de espécies de produto por empresa proprietária.","en":"Classification of product species by owner company."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "OwnerID": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Pertence a",
        "en": "Belongs to"
      },
      "short_name": {
        "pt": "Proprietário",
        "en": "Owner"
      },
      "description": {
        "pt": "Empresa proprietária deste registo.",
        "en": "Owner company of this record."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company",
            "counterpart_association_att": "Ownership",
            "counterpart_display_atts": []
          }
        ]
      }
    },
    "IntegrationID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID de Integração",
        "en": "Integration ID"
      },
      "description": {
        "pt": "Identificador utilizado para integração com sistemas externos.",
        "en": "Identifier used for integration with external systems."
      }
    }
  },
  "options": {
    "relation.single_item_mode": ["dialog", "right", "bottom"]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Product families entity — hierarchical product family taxonomy.
 * Columns: ID, Name, parent (association → self.childs), childs (association → self.parent),
 *          IntegrationID, OwnerID (association → company.Ownership)
 * Has sample data with hierarchical structure. Minimal rel_options.
 * Same self-referencing parent/child association pattern as PRODUCT_BRANDS_JSON.
 */
export const PRODUCT_FAMILIES_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "company_product_family",
  "title": {"pt":"Família de Produto","en":"Product Family"},
  "_i18n_desc": {"pt":"Hierarquia de famílias de produto por nível e empresa proprietária.","en":"Hierarchy of product families by level and owner company."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "parent": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Pai",
        "en": "Parent"
      },
      "short_name": {
        "pt": "Pai",
        "en": "Parent"
      },
      "description": {
        "pt": "Registo pai na hierarquia.",
        "en": "Parent record in the hierarchy."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company_product_family",
            "counterpart_association_att": "childs",
            "counterpart_display_atts": [
              "Name"
            ]
          }
        ]
      }
    },
    "childs": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Filhos",
        "en": "Children"
      },
      "short_name": {
        "pt": "Filhos",
        "en": "Children"
      },
      "description": {
        "pt": "Registos filhos na hierarquia.",
        "en": "Child records in the hierarchy."
      },
      "visible": false,
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 0,
        "counterparts": [
          {
            "counterpart_entity": "company_product_family",
            "counterpart_association_att": "parent",
            "counterpart_display_atts": [
              "Name"
            ]
          }
        ]
      }
    },
    "Level": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Nível",
        "en": "Level"
      },
      "description": {
        "pt": "Nível hierárquico da família de produto.",
        "en": "Hierarchical level of the product family."
      }
    },
    "IntegrationID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID de Integração",
        "en": "Integration ID"
      },
      "description": {
        "pt": "Identificador utilizado para integração com sistemas externos.",
        "en": "Identifier used for integration with external systems."
      }
    },
    "OwnerID": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Pertence a",
        "en": "Belongs to"
      },
      "short_name": {
        "pt": "Proprietário",
        "en": "Owner"
      },
      "description": {
        "pt": "Empresa proprietária deste registo.",
        "en": "Owner company of this record."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company",
            "counterpart_association_att": "Ownership",
            "counterpart_display_atts": [
              "Name"
            ]
          }
        ]
      }
    }
  },
  "options": {
    "relation.single_item_mode": ["dialog", "right", "bottom"]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_show_column": "Name",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * Product category entity — hierarchical product category taxonomy (distinct from CATEGORIES_JSON).
 * Columns: ID, Name, parent (association → self.childs), childs (association → self.parent),
 *          IntegrationID, OwnerID (association → company.Ownership)
 * Has sample data with hierarchical structure. Minimal rel_options.
 * Note: Different from CATEGORIES_JSON — this is "company_product_category" (enterprise taxonomy)
 * while CATEGORIES_JSON is "category" (simpler product grouping).
 */
export const PRODUCT_CATEGORY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "product_category",
  "title": {"pt":"Categoria de Produto","en":"Product Category"},
  "_i18n_desc": {"pt":"Hierarquia de categorias de produto com referência externa e relações pai/filhos.","en":"Product category hierarchy with external reference and parent/children relations."},
  "columns": {
    "id": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "external_ref": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Referência Externa",
        "en": "External Reference"
      },
      "description": {
        "pt": "Referência externa do registo noutros sistemas.",
        "en": "External reference of the record in other systems."
      }
    },
    "name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "parent": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Pai",
        "en": "Parent"
      },
      "short_name": {
        "pt": "Pai",
        "en": "Parent"
      },
      "description": {
        "pt": "Registo pai na hierarquia.",
        "en": "Parent record in the hierarchy."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "product_category",
            "counterpart_association_att": "childs",
            "counterpart_display_atts": [
              "name"
            ]
          }
        ]
      }
    },
    "childs": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Filhos",
        "en": "Children"
      },
      "short_name": {
        "pt": "Filhos",
        "en": "Children"
      },
      "description": {
        "pt": "Registos filhos na hierarquia.",
        "en": "Child records in the hierarchy."
      },
      "visible": false,
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 0,
        "counterparts": [
          {
            "counterpart_entity": "product_category",
            "counterpart_association_att": "parent",
            "counterpart_display_atts": [
              "name"
            ]
          }
        ]
      }
    }
  },
  "options": {"relation.single_item_mode":["dialog","right","bottom"]},
  "rel_options": {"show_multicheck":true,"show_natural_order":true,"show_hierarchy":true,"hierarchy_show_column":"name"},
  "items": [
    ["1","1","Pet Food",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","3"],["-2","product_category","4"]]}],
    ["2","2","Human Food",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","5"],["-2","product_category","6"],["-3","product_category","7"],["-4","product_category","8"],["-5","product_category","9"],["-6","product_category","10"],["-7","product_category","11"]]}],
    ["3","3","Dog Food",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","1"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","15"],["-2","product_category","16"]]}],
    ["4","4","Cat Food",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","1"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    ["5","5","Vegetarian Food",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","2"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    ["6","6","Chocolate",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","2"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    ["7","7","Cereals",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","2"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    ["8","8","Cofee and Beverages",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","2"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","12"]]}],
    ["9","9","Milk and Deserts",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","2"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    ["10","10","Clinical Nutricion",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","2"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","13"],["-2","product_category","14"]]}],
    ["11","11","Cooking",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","2"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    ["12","12","Cofee machines",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","8"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    ["13","13","Child nutrition",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","10"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    ["14","14","Proteins and Vitamins",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","10"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    ["15","15","Dry Dog Food",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","3"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}],
    ["16","16","Wet Dog Food",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[["-1","product_category","3"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"show_column_kind":false,"show_stats":false,"general_view_options":[],"general_always_visible_options":[],"general_line_options":[],"general_multi_options":[]},"items":[]}]
  ],
  "ai_prompts": [{"text":"Analisa os dados.","scope":"everyone"}],
  "ai_history": {"pot":"relation","guid":"","name":"ai_history","title":{"pt":"Histórico IA","en":"AI History","es":"Historial IA","fr":"Historique IA","it":"Cronologia IA","de":"KI-Verlauf"},"columns":{"id":"id","datetime":{"attribute_kind":["datetime"],"name":{"pt":"Data/Hora","en":"Date/Time","es":"Fecha/Hora","fr":"Date/Heure","it":"Data/Ora","de":"Datum/Uhrzeit"}},"engine":{"attribute_kind":["text"],"name":{"pt":"Motor AI","en":"AI Engine","es":"Motor IA","fr":"Moteur IA","it":"Motore IA","de":"KI-Motor"}},"user":{"attribute_kind":["text"],"name":{"pt":"Utilizador","en":"User","es":"Usuario","fr":"Utilisateur","it":"Utente","de":"Benutzer"}},"question":{"attribute_kind":["textarea"],"name":{"pt":"Pergunta","en":"Question","es":"Pregunta","fr":"Question","it":"Domanda","de":"Frage"}},"answer":{"attribute_kind":["html"],"name":{"pt":"Resposta","en":"Answer","es":"Respuesta","fr":"Réponse","it":"Risposta","de":"Antwort"}}},"rel_options":{"editable":false,"show_multicheck":true,"show_natural_order":false,"show_id":false,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":["Select One","Select Many"],"general_line_options":["View","Delete"],"general_multi_options":["Invert Page","Invert All","Remove Checked","Multi View","Multi Delete"]},"items":[],"log":[]},
  "log": []
};

/**
 * All products entity — enterprise product master with extensive attributes.
 * Columns: ID, Name, BarCode, Weight, Length, Width, Height, Volume, various booleans,
 *          BrandID/SpecieID/FamilyID/CategoryID (associations → respective taxonomy entities),
 *          BrandName/SpecieName/FamilyName/CategoryName (lookup columns resolving names from associations),
 *          OwnerID (association → company.Ownership)
 * No sample data. Minimal rel_options.
 * Note: Uses `lookup` kind for denormalized name display (e.g. BrandName looks up BrandID.Name).
 * Note: Lookup columns have `editable: true` — allows editing the target entity's field through the lookup.
 */
export const ALL_PRODUCTS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "all_product",
  "title": {"pt":"Todos os Produtos","en":"All Products"},
  "_i18n_desc": {"pt":"Catálogo completo de produtos com preços, IVA, disponibilidade, stock, marcas e classificações.","en":"Full product catalog with pricing, VAT, availability, stock, brands, and classifications."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "OwnerID": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Pertence a",
        "en": "Belongs to"
      },
      "short_name": {
        "pt": "Proprietário",
        "en": "Owner"
      },
      "description": {
        "pt": "Empresa proprietária deste registo.",
        "en": "Owner company of this record."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company",
            "counterpart_association_att": "Ownership",
            "counterpart_display_atts": []
          }
        ]
      }
    },
    "IntegrationID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID de Integração",
        "en": "Integration ID"
      },
      "description": {
        "pt": "Identificador utilizado para integração com sistemas externos.",
        "en": "Identifier used for integration with external systems."
      }
    },
    "StandardCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Padrão",
        "en": "Standard Code"
      },
      "description": {
        "pt": "Código padrão internacional do produto (ex.: EAN/GTIN).",
        "en": "Standard international product code (e.g., EAN/GTIN)."
      }
    },
    "Name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "ProductCategoryID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID da Categoria de Produto",
        "en": "Product Category ID"
      },
      "description": {
        "pt": "Identificador da categoria do produto.",
        "en": "Identifier of the product category."
      }
    },
    "NetUnitPrice": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Preço Unitário Líquido",
        "en": "Net Unit Price"
      },
      "description": {
        "pt": "Preço unitário líquido sem impostos.",
        "en": "Net unit price excluding taxes."
      }
    },
    "Notes": {
      "attribute_kind": [
        "textarea"
      ],
      "name": {
        "pt": "Notas",
        "en": "Notes"
      },
      "description": {
        "pt": "Observações e notas adicionais.",
        "en": "Additional notes and remarks."
      }
    },
    "UOMCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código UOM",
        "en": "UOM Code"
      },
      "description": {
        "pt": "Código da unidade de medida do produto.",
        "en": "Product unit of measure code."
      }
    },
    "VATRate": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Taxa de IVA",
        "en": "VAT Rate"
      },
      "description": {
        "pt": "Taxa percentual de IVA aplicável ao produto.",
        "en": "Applicable VAT percentage rate for the product."
      }
    },
    "MinimumQuantity": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Quantidade Mínima",
        "en": "Minimum Quantity"
      },
      "description": {
        "pt": "Quantidade mínima de encomenda.",
        "en": "Minimum order quantity."
      }
    },
    "QuantityIncrement": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Incremento de Quantidade",
        "en": "Quantity Increment"
      },
      "description": {
        "pt": "Incremento mínimo entre quantidades encomendadas.",
        "en": "Minimum increment between ordered quantities."
      }
    },
    "PackSize": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Tamanho da Embalagem",
        "en": "Pack Size"
      },
      "description": {
        "pt": "Número de unidades por embalagem.",
        "en": "Number of units per pack."
      }
    },
    "ShortName": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome Curto",
        "en": "Short Name"
      },
      "description": {
        "pt": "Designação abreviada do produto.",
        "en": "Abbreviated product name."
      }
    },
    "Presentation": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Apresentação",
        "en": "Presentation"
      },
      "description": {
        "pt": "Descrição da apresentação ou formato comercial.",
        "en": "Description of commercial presentation or format."
      }
    },
    "LastUpdated": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Última Atualização",
        "en": "Last Updated"
      },
      "description": {
        "pt": "Data e hora da última atualização do registo.",
        "en": "Date and time when the record was last updated."
      }
    },
    "IsActive": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Ativo",
        "en": "Is Active"
      },
      "description": {
        "pt": "Indica se o produto está ativo no catálogo.",
        "en": "Indicates whether the product is active in the catalog."
      }
    },
    "IsDeprecated": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Descontinuado",
        "en": "Is Deprecated"
      },
      "description": {
        "pt": "Indica se o produto foi descontinuado.",
        "en": "Indicates whether the product is deprecated."
      }
    },
    "ProductFamilyID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID da Família de Produto",
        "en": "Product Family ID"
      },
      "description": {
        "pt": "Identificador da família de produto.",
        "en": "Identifier of the product family."
      }
    },
    "ProductSpecieID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID da Espécie de Produto",
        "en": "Product Species ID"
      },
      "description": {
        "pt": "Identificador da espécie de produto.",
        "en": "Identifier of the product species."
      }
    },
    "ProductBrandID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID da Marca de Produto",
        "en": "Product Brand ID"
      },
      "description": {
        "pt": "Identificador da marca de produto.",
        "en": "Identifier of the product brand."
      }
    },
    "GLNCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código GLN",
        "en": "GLN Code"
      },
      "description": {
        "pt": "Código Global Location Number (GLN).",
        "en": "Global Location Number (GLN) code."
      }
    },
    "Countries": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Países",
        "en": "Countries"
      },
      "description": {
        "pt": "Países onde o produto é comercializado.",
        "en": "Countries where the product is sold."
      }
    },
    "IsSeasonItem": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Artigo Sazonal",
        "en": "Is Seasonal Item"
      },
      "description": {
        "pt": "Indica se o produto é sazonal.",
        "en": "Indicates whether the product is seasonal."
      }
    },
    "IsPromotionItem": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Artigo Promocional",
        "en": "Is Promotional Item"
      },
      "description": {
        "pt": "Indica se o produto é promocional.",
        "en": "Indicates whether the product is promotional."
      }
    },
    "PromotionType": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Tipo de Promoção",
        "en": "Promotion Type"
      },
      "description": {
        "pt": "Tipo de promoção associada ao produto.",
        "en": "Type of promotion associated with the product."
      }
    },
    "NoPromotionIGTIN": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "IGTIN sem Promoção",
        "en": "Non-Promotion IGTIN"
      },
      "description": {
        "pt": "Código IGTIN equivalente do produto sem promoção.",
        "en": "Equivalent non-promotion IGTIN code of the product."
      }
    },
    "CurrencyCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código de Moeda",
        "en": "Currency Code"
      },
      "description": {
        "pt": "Código da moeda de venda.",
        "en": "Sale currency code."
      }
    },
    "StartAvailabilityDate": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data de Início de Disponibilidade",
        "en": "Start Availability Date"
      },
      "description": {
        "pt": "Data a partir da qual o produto está disponível.",
        "en": "Date from which the product is available."
      }
    },
    "EndAvailabilityDate": {
      "attribute_kind": [
        "date"
      ],
      "name": {
        "pt": "Data de Fim de Disponibilidade",
        "en": "End Availability Date"
      },
      "description": {
        "pt": "Data até à qual o produto está disponível.",
        "en": "Date until which the product is available."
      }
    },
    "IsBuy": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Comprável",
        "en": "Is Purchasable"
      },
      "description": {
        "pt": "Indica se o produto pode ser comprado.",
        "en": "Indicates whether the product can be purchased."
      }
    },
    "IsSale": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Vendável",
        "en": "Is Sellable"
      },
      "description": {
        "pt": "Indica se o produto pode ser vendido.",
        "en": "Indicates whether the product can be sold."
      }
    },
    "NetUnitBuyPrice": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Preço Unitário Líquido de Compra",
        "en": "Net Unit Buy Price"
      },
      "description": {
        "pt": "Preço unitário líquido de compra.",
        "en": "Net unit purchase price."
      }
    },
    "BuyCurrencyCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código de Moeda de Compra",
        "en": "Buy Currency Code"
      },
      "description": {
        "pt": "Código da moeda de compra.",
        "en": "Purchase currency code."
      }
    },
    "VatID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID de IVA",
        "en": "VAT ID"
      },
      "description": {
        "pt": "Identificador do escalão de IVA.",
        "en": "Identifier of the VAT bracket."
      }
    },
    "VatExemptReasonID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID do Motivo de Isenção de IVA",
        "en": "VAT Exempt Reason ID"
      },
      "description": {
        "pt": "Identificador do motivo de isenção de IVA.",
        "en": "Identifier of the VAT exemption reason."
      }
    },
    "MinimumStockQuantity": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Quantidade Mínima de Stock",
        "en": "Minimum Stock Quantity"
      },
      "description": {
        "pt": "Quantidade mínima de stock pretendida.",
        "en": "Desired minimum stock quantity."
      }
    },
    "MaximumStockQuantity": {
      "attribute_kind": [
        "float"
      ],
      "name": {
        "pt": "Quantidade Máxima de Stock",
        "en": "Maximum Stock Quantity"
      },
      "description": {
        "pt": "Quantidade máxima de stock pretendida.",
        "en": "Desired maximum stock quantity."
      }
    },
    "InfoHTML": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Informação HTML",
        "en": "HTML Info"
      },
      "description": {
        "pt": "Conteúdo informativo do produto em formato HTML.",
        "en": "Informational product content in HTML format."
      }
    },
    "Doses": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Doses",
        "en": "Doses"
      },
      "description": {
        "pt": "Número de doses incluídas na embalagem.",
        "en": "Number of doses included in the pack."
      }
    }
  },
  "options": {
    "relation.single_item_mode": ["dialog", "right", "bottom"]
  },
  "rel_options": {
    "editable": false,
    "spreadsheet_editable": true,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
  },
  "items": []
};

/**
 * All companies entity — enterprise company master with type association and lookup.
 * Columns: ID, Name, InternalID, Street, City, PostalCode, Country, TaxNumber, GLNCode,
 *          Inactive, IntegrationCode, CompanyTypeID (association → company_type.references),
 *          CompanyTypeName (lookup → CompanyTypeID.Name), StateID, LastUpdated,
 *          Ownership (association → multiple counterpart entities — products, brands, families, etc.)
 * No sample data. Includes `log: []`. Minimal rel_options.
 * Note: Ownership association has 11 counterpart entities — the widest association in the dataset.
 * Note: Uses `lookup` kind for CompanyTypeName with `editable: true`.
 */
export const ALL_COMPANIES_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "company",
  "title": {"pt":"Empresa","en":"Company"},
  "_i18n_desc": {"pt":"Empresas do sistema com morada, dados fiscais, código GLN, tipo de empresa e titularidade.","en":"System companies with address, tax data, GLN code, company type, and ownership."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Name": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Nome",
        "en": "Name"
      },
      "description": {
        "pt": "Nome do registo.",
        "en": "Record name."
      }
    },
    "InternalID": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "ID Interno",
        "en": "Internal ID"
      },
      "description": {
        "pt": "Identificador interno da entidade.",
        "en": "Internal entity identifier."
      }
    },
    "Street": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Rua",
        "en": "Street"
      },
      "description": {
        "pt": "Morada de rua.",
        "en": "Street address."
      }
    },
    "City": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Cidade",
        "en": "City"
      },
      "description": {
        "pt": "Cidade da morada.",
        "en": "Address city."
      }
    },
    "PostalCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código Postal",
        "en": "Postal Code"
      },
      "description": {
        "pt": "Código postal da morada.",
        "en": "Address postal code."
      }
    },
    "Country": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "País",
        "en": "Country"
      },
      "description": {
        "pt": "País da morada.",
        "en": "Address country."
      }
    },
    "TaxNumber": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Número Fiscal",
        "en": "Tax Number"
      },
      "description": {
        "pt": "Número de identificação fiscal.",
        "en": "Tax identification number."
      }
    },
    "GLNCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código GLN",
        "en": "GLN Code"
      },
      "description": {
        "pt": "Código Global Location Number (GLN).",
        "en": "Global Location Number (GLN) code."
      }
    },
    "Inactive": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Inativo",
        "en": "Inactive"
      },
      "description": {
        "pt": "Indica se o registo está inativo.",
        "en": "Indicates whether the record is inactive."
      }
    },
    "IntegrationCode": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Código de Integração",
        "en": "Integration Code"
      },
      "description": {
        "pt": "Código de integração com sistemas externos.",
        "en": "Integration code with external systems."
      }
    },
    "LookupCompanyType": {
      "attribute_kind": [
        "lookup"
      ],
      "name": {
        "pt": "Tipo de Empresa (Consulta)",
        "en": "Company Type (Lookup)"
      },
      "short_name": {
        "pt": "Tipo de Empresa",
        "en": "Company Type"
      },
      "description": {
        "pt": "Valor consultado do tipo de empresa associado.",
        "en": "Looked-up value of the associated company type."
      },
      "lookup": {
        "path": "CompanyTypeID.Name",
        "editable": true
      }
    },
    "CompanyTypeID": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Tipo de Empresa",
        "en": "Company Type"
      },
      "short_name": {
        "pt": "Tipo",
        "en": "Type"
      },
      "description": {
        "pt": "Associação ao tipo de empresa.",
        "en": "Association to the company type."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company_type",
            "counterpart_association_att": "references"
          }
        ]
      }
    },
    "CompanyTypeName": {
      "attribute_kind": [
        "lookup"
      ],
      "name": {
        "pt": "Nome do Tipo de Empresa",
        "en": "Company Type Name"
      },
      "short_name": {
        "pt": "Nome do Tipo",
        "en": "Type Name"
      },
      "description": {
        "pt": "Nome do tipo de empresa obtido por consulta.",
        "en": "Company type name resolved by lookup."
      },
      "lookup": {
        "path": "CompanyTypeID.Name",
        "editable": true
      }
    },
    "StateID": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "ID do Estado",
        "en": "State ID"
      },
      "description": {
        "pt": "Identificador do estado atual do registo.",
        "en": "Identifier of the current record state."
      }
    },
    "LastUpdated": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Última Atualização",
        "en": "Last Updated"
      },
      "description": {
        "pt": "Data e hora da última atualização do registo.",
        "en": "Date and time when the record was last updated."
      }
    },
    "Ownership": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Proprietária de",
        "en": "Owner of"
      },
      "short_name": {
        "pt": "Titularidade",
        "en": "Ownership"
      },
      "description": {
        "pt": "Entidades e catálogos detidos por esta empresa.",
        "en": "Entities and catalogs owned by this company."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "product",
            "counterpart_association_att": "OwnerID"
          },
          {
            "counterpart_entity": "all_product",
            "counterpart_association_att": "OwnerID"
          },
          {
            "counterpart_entity": "company_product_brand",
            "counterpart_association_att": "OwnerID"
          },
          {
            "counterpart_entity": "company_product_family",
            "counterpart_association_att": "OwnerID"
          },
          {
            "counterpart_entity": "company_product_specie",
            "counterpart_association_att": "OwnerID"
          },
          {
            "counterpart_entity": "company_product_catalog",
            "counterpart_association_att": "OwnerID"
          },
          {
            "counterpart_entity": "company_product_catalog_conversion",
            "counterpart_association_att": "PartnerID"
          },
          {
            "counterpart_entity": "pricelist",
            "counterpart_association_att": "OwnerID"
          },
          {
            "counterpart_entity": "pricelist_partner",
            "counterpart_association_att": "PartnerID"
          },
          {
            "counterpart_entity": "admin_data_management",
            "counterpart_association_att": "ClientCompanyID"
          },
          {
            "counterpart_entity": "stock_import",
            "counterpart_association_att": "OwnerID"
          }
        ]
      }
    }
  },
  "options": {
    "relation.single_item_mode": ["dialog", "right", "bottom"]
  },
  "rel_options": {
    "show_multicheck": true,
    "show_natural_order": true,
    "show_hierarchy": true
  },
  "items": [],
  "log": []
};


/**
 * Aggregated array of all entity definitions for bulk initialization.
 * Contains 31 entity constants in the order they were defined.
 * Used by the application bootstrap to initialize all relation instances at once.
 */
export const INTERFACE_CLASS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "interface_class",
  "title": {"pt":"Aula de Interface","en":"Interface Class"},
  "_i18n_desc": {"pt":"Aulas hierárquicas de aprendizagem da interface com tópico, nível, ordem, pontos e resumo.","en":"Hierarchical interface learning classes with topic, level, order, points, and summary."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Topic": {
      "attribute_kind": [
        "object"
      ],
      "name": {
        "pt": "Tópico",
        "en": "Topic",
        "es": "Tema",
        "fr": "Sujet",
        "it": "Argomento",
        "de": "Thema"
      },
      "short_name": {
        "pt": "Tópico",
        "en": "Topic",
        "es": "Tema",
        "fr": "Sujet",
        "it": "Argomento",
        "de": "Thema"
      },
      "description": {
        "pt": "Tópico principal abordado na aula.",
        "en": "Main topic covered in the class."
      }
    },
    "Level": {
      "attribute_kind": [
        "select"
      ],
      "name": {
        "pt": "Nível",
        "en": "Level",
        "es": "Nivel",
        "fr": "Niveau",
        "it": "Livello",
        "de": "Stufe"
      },
      "short_name": {
        "pt": "Nível",
        "en": "Level",
        "es": "Nivel",
        "fr": "Niveau",
        "it": "Livello",
        "de": "Stufe"
      },
      "description": {
        "pt": "Nível de dificuldade da aula.",
        "en": "Difficulty level of the class."
      }
    },
    "parent": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Pai",
        "en": "Parent",
        "es": "Padre",
        "fr": "Parent",
        "it": "Genitore",
        "de": "Elternteil"
      },
      "short_name": {
        "pt": "Pai",
        "en": "Parent"
      },
      "description": {
        "pt": "Aula pai na hierarquia.",
        "en": "Parent class in the hierarchy."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "interface_class",
            "counterpart_association_att": "childs"
          }
        ],
        "counterpart_display_atts": [
          "Topic"
        ]
      }
    },
    "childs": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Filhos",
        "en": "Children"
      },
      "short_name": {
        "pt": "Filhos",
        "en": "Children"
      },
      "description": {
        "pt": "Subaulas dependentes desta aula.",
        "en": "Sub-classes depending on this class."
      },
      "hidden": true,
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "interface_class",
            "counterpart_association_att": "parent"
          }
        ]
      }
    },
    "Order": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Ordem",
        "en": "Order",
        "es": "Orden",
        "fr": "Ordre",
        "it": "Ordine",
        "de": "Reihenfolge"
      },
      "short_name": {
        "pt": "Ordem",
        "en": "Order",
        "es": "Ord",
        "fr": "Ord",
        "it": "Ord",
        "de": "Ord"
      },
      "description": {
        "pt": "Ordem sequencial da aula.",
        "en": "Sequential order of the class."
      }
    },
    "Points": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Pontos",
        "en": "Points",
        "es": "Puntos",
        "fr": "Points",
        "it": "Punti",
        "de": "Punkte"
      },
      "short_name": {
        "pt": "Pontos",
        "en": "Points",
        "es": "Pts",
        "fr": "Pts",
        "it": "Pts",
        "de": "Pts"
      },
      "description": {
        "pt": "Pontos atribuídos pela conclusão da aula.",
        "en": "Points awarded upon completing the class."
      }
    },
    "Summary": {
      "attribute_kind": [
        "object"
      ],
      "name": {
        "pt": "Resumo",
        "en": "Summary",
        "es": "Resumen",
        "fr": "Résumé",
        "it": "Riepilogo",
        "de": "Zusammenfassung"
      },
      "short_name": {
        "pt": "Resumo",
        "en": "Summary",
        "es": "Resumen",
        "fr": "Résumé",
        "it": "Riepilogo",
        "de": "Zusammenfassung"
      },
      "description": {
        "pt": "Resumo localizado dos objetivos da aula.",
        "en": "Localized summary of the class objectives."
      }
    }
  },
  "options": {
    "Level": [
      { "0": { "pt": "Iniciação", "en": "Initiation", "es": "Iniciación", "fr": "Initiation", "it": "Iniziazione", "de": "Einführung" } },
      { "1": { "pt": "Intermédio", "en": "Intermediate", "es": "Intermedio", "fr": "Intermédiaire", "it": "Intermedio", "de": "Mittelstufe" } },
      { "10": { "pt": "Avançado", "en": "Advanced", "es": "Avanzado", "fr": "Avancé", "it": "Avanzato", "de": "Fortgeschritten" } }
    ]
  },
  "rel_options": {
    "editable": true,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_show_column": "Topic",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
    "label_field_top_down": true,
    "OnDoubleClickAction": "view"
  },
  "items": [
    ["1", {"pt": "Aulas de Iniciação", "en": "Initiation Lessons", "es": "Lecciones de Iniciación", "fr": "Leçons d'Initiation", "it": "Lezioni di Iniziazione", "de": "Einführungslektionen"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 1, 0, {"pt": "Lições fundamentais para começar a usar a aplicação", "en": "Fundamental lessons to start using the application", "es": "Lecciones fundamentales para empezar", "fr": "Leçons fondamentales pour commencer", "it": "Lezioni fondamentali per iniziare", "de": "Grundlegende Lektionen"}],
    ["4", {"pt": "Preferências", "en": "Preferences", "es": "Preferencias", "fr": "Préférences", "it": "Preferenze", "de": "Einstellungen"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","1"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 3, 0, {"pt": "Personalize a aplicação ao seu gosto", "en": "Customize the application to your liking", "es": "Personalice la aplicación", "fr": "Personnalisez l'application", "it": "Personalizza l'applicazione", "de": "Passen Sie die Anwendung an"}],
    ["11", {"pt": "Tabela — Operações Básicas", "en": "Table — Basic Operations", "es": "Tabla — Operaciones Básicas", "fr": "Tableau — Opérations de Base", "it": "Tabella — Operazioni Base", "de": "Tabelle — Grundoperationen"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","1"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 4, 0, {"pt": "Domine as operações essenciais da tabela de dados", "en": "Master the essential data table operations", "es": "Domine las operaciones esenciales", "fr": "Maîtrisez les opérations essentielles", "it": "Padroneggia le operazioni essenziali", "de": "Beherrschen Sie die Grundoperationen"}],
    ["30", {"pt": "Aulas Intermédias", "en": "Intermediate Lessons", "es": "Lecciones Intermedias", "fr": "Leçons Intermédiaires", "it": "Lezioni Intermedie", "de": "Mittelstufe-Lektionen"}, "1", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 1, 0, {"pt": "Lições para utilizadores com conhecimento básico", "en": "Lessons for users with basic knowledge", "es": "Lecciones para usuarios con conocimiento básico", "fr": "Leçons pour utilisateurs confirmés", "it": "Lezioni per utenti con conoscenze di base", "de": "Lektionen für Benutzer mit Grundkenntnissen"}],
    ["50", {"pt": "Aulas Avançadas", "en": "Advanced Lessons", "es": "Lecciones Avanzadas", "fr": "Leçons Avancées", "it": "Lezioni Avanzate", "de": "Fortgeschrittene Lektionen"}, "10", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 1, 0, {"pt": "Lições para utilizadores experientes", "en": "Lessons for experienced users", "es": "Lecciones para usuarios experimentados", "fr": "Leçons pour utilisateurs expérimentés", "it": "Lezioni per utenti esperti", "de": "Lektionen für erfahrene Benutzer"}],
    ["2", {"pt": "Primeira Aula", "en": "First Lesson", "es": "Primera Lección", "fr": "Première Leçon", "it": "Prima Lezione", "de": "Erste Lektion"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","1"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 1, 1, {"pt": "Descubra o sistema de aulas interativas que o guia passo a passo pela aplicação", "en": "Discover the interactive lesson system that guides you step by step", "es": "Descubra el sistema de lecciones interactivas", "fr": "Découvrez le système de leçons interactives", "it": "Scopri il sistema di lezioni interattive", "de": "Entdecken Sie das interaktive Lernsystem"}],
    ["3",{"pt":"Menus e Navegação","en":"Menus and Navigation","es":"Menús y Navegación","fr":"Menus et Navigation","it":"Menu e Navigazione","de":"Menüs und Navigation"},"0",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","1"]]},{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]},2,3,{"pt":"Aprenda a usar o menu Acções da relação para aceder a todas as funcionalidades","en":"Learn to use the relation's Actions menu to access all features","es":"Aprenda a usar el menú Acciones de la relación para acceder a todas las funcionalidades","fr":"Apprenez à utiliser le menu Actions de la relation pour accéder à toutes les fonctionnalités","it":"Impara a usare il menu Azioni della relazione per accedere a tutte le funzionalità","de":"Lernen Sie das Aktionen-Menü der Relation zu nutzen, um auf alle Funktionen zuzugreifen"}],
    ["5", {"pt": "Idioma", "en": "Language", "es": "Idioma", "fr": "Langue", "it": "Lingua", "de": "Sprache"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","4"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 1, 4, {"pt": "Mude o idioma da interface entre Português, Inglês, Espanhol, Francês, Italiano e Alemão", "en": "Change the interface language", "es": "Cambie el idioma de la interfaz", "fr": "Changez la langue de l'interface", "it": "Cambia la lingua dell'interfaccia", "de": "Ändern Sie die Sprache"}],
    ["6", {"pt": "Fuso Horário", "en": "Timezone", "es": "Zona Horaria", "fr": "Fuseau Horaire", "it": "Fuso Orario", "de": "Zeitzone"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","4"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 2, 3, {"pt": "Configure o fuso horário para ver datas e horas na sua região", "en": "Set the timezone for your region", "es": "Configure la zona horaria", "fr": "Configurez le fuseau horaire", "it": "Configura il fuso orario", "de": "Stellen Sie die Zeitzone ein"}],
    ["7", {"pt": "Formato Numérico", "en": "Number Format", "es": "Formato Numérico", "fr": "Format Numérique", "it": "Formato Numerico", "de": "Zahlenformat"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","4"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 3, 4, {"pt": "Personalize separadores decimais e de milhares para o seu formato local", "en": "Customize decimal and thousands separators", "es": "Personalice los separadores decimales", "fr": "Personnalisez les séparateurs", "it": "Personalizza i separatori", "de": "Passen Sie Trennzeichen an"}],
    ["8", {"pt": "Modo Claro/Escuro", "en": "Light/Dark Mode", "es": "Modo Claro/Oscuro", "fr": "Mode Clair/Sombre", "it": "Modalità Chiaro/Scuro", "de": "Hell/Dunkel-Modus"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","4"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 4, 2, {"pt": "Alterne entre modo claro e escuro para conforto visual", "en": "Toggle between light and dark mode", "es": "Alterne entre modo claro y oscuro", "fr": "Basculez entre mode clair et sombre", "it": "Alterna tra modalità chiara e scura", "de": "Wechseln Sie zwischen hellem und dunklem Modus"}],
    ["9", {"pt": "Tema e Cores", "en": "Theme and Colors", "es": "Tema y Colores", "fr": "Thème et Couleurs", "it": "Tema e Colori", "de": "Thema und Farben"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","4"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 5, 5, {"pt": "Escolha entre paletas de cores e estilos visuais diferentes", "en": "Choose between different color palettes and visual styles", "es": "Elija entre diferentes paletas de colores", "fr": "Choisissez parmi différentes palettes", "it": "Scegli tra diverse palette", "de": "Wählen Sie verschiedene Farbpaletten"}],
    ["10", {"pt": "Escala de Fonte", "en": "Font Scale", "es": "Escala de Fuente", "fr": "Échelle de Police", "it": "Scala del Carattere", "de": "Schriftgröße"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","4"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 6, 3, {"pt": "Ajuste o tamanho do texto para melhor legibilidade", "en": "Adjust text size for better readability", "es": "Ajuste el tamaño del texto", "fr": "Ajustez la taille du texte", "it": "Regola la dimensione del testo", "de": "Passen Sie die Textgröße an"}],
    ["12", {"pt": "Paginação", "en": "Pagination", "es": "Paginación", "fr": "Pagination", "it": "Paginazione", "de": "Seitennavigation"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","11"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 1, 5, {"pt": "Navegue entre páginas de resultados e altere o número de registos por página", "en": "Navigate between result pages and change records per page", "es": "Navegue entre páginas de resultados", "fr": "Naviguez entre les pages de résultats", "it": "Naviga tra le pagine dei risultati", "de": "Navigieren Sie zwischen Ergebnisseiten"}],
    ["13", {"pt": "Pesquisa Rápida", "en": "Quick Search", "es": "Búsqueda Rápida", "fr": "Recherche Rapide", "it": "Ricerca Rapida", "de": "Schnellsuche"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","11"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 2, 4, {"pt": "Filtre registos instantaneamente escrevendo texto na barra de pesquisa", "en": "Filter records instantly by typing in the search bar", "es": "Filtre registros al instante", "fr": "Filtrez les enregistrements rapidement", "it": "Filtra i record digitando", "de": "Filtern Sie Datensätze schnell"}],
    ["14", {"pt": "Ordenação", "en": "Sorting", "es": "Ordenación", "fr": "Tri", "it": "Ordinamento", "de": "Sortierung"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","11"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 3, 5, {"pt": "Ordene dados clicando nos cabeçalhos de coluna", "en": "Sort data by clicking column headers", "es": "Ordene datos por columna", "fr": "Triez les données par colonne", "it": "Ordina i dati per colonna", "de": "Sortieren Sie Daten durch Spaltenklick"}],
    ["15", {"pt": "Redimensionar Colunas", "en": "Resize Columns", "es": "Redimensionar Columnas", "fr": "Redimensionner Colonnes", "it": "Ridimensionare Colonne", "de": "Spalten skalieren"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","11"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 4, 3, {"pt": "Ajuste a largura das colunas arrastando as margens do cabeçalho", "en": "Adjust column width by dragging header borders", "es": "Ajuste el ancho de las columnas", "fr": "Ajustez la largeur des colonnes", "it": "Regola la larghezza delle colonne", "de": "Passen Sie die Spaltenbreite an"}],
    ["16", {"pt": "Criar Registo", "en": "Create Record", "es": "Crear Registro", "fr": "Créer Enregistrement", "it": "Creare Record", "de": "Datensatz erstellen"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","11"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 5, 8, {"pt": "Adicione novos registos à tabela preenchendo os campos necessários", "en": "Add new records by filling in the required fields", "es": "Añada nuevos registros", "fr": "Ajoutez de nouveaux enregistrements", "it": "Aggiungi nuovi record", "de": "Fügen Sie neue Datensätze hinzu"}],
    ["17", {"pt": "Editar Registo", "en": "Edit Record", "es": "Editar Registro", "fr": "Modifier Enregistrement", "it": "Modificare Record", "de": "Datensatz bearbeiten"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","11"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 6, 7, {"pt": "Modifique dados existentes com duplo-clique ou pelo painel de edição", "en": "Edit existing data with double-click or the edit panel", "es": "Modifique datos existentes", "fr": "Modifiez les données existantes", "it": "Modifica i dati esistenti", "de": "Bearbeiten Sie bestehende Daten"}],
    ["18", {"pt": "Eliminar Registo", "en": "Delete Record", "es": "Eliminar Registro", "fr": "Supprimer Enregistrement", "it": "Eliminare Record", "de": "Datensatz löschen"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","11"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 7, 5, {"pt": "Remova registos da tabela com confirmação de segurança", "en": "Remove records with safety confirmation", "es": "Elimine registros con confirmación", "fr": "Supprimez avec confirmation", "it": "Elimina record con conferma", "de": "Löschen Sie mit Bestätigung"}],
    ["19", {"pt": "Menu de Coluna", "en": "Column Menu", "es": "Menú de Columna", "fr": "Menu Colonne", "it": "Menu Colonna", "de": "Spaltenmenü"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","11"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 8, 8, {"pt": "Explore o menu contextual de coluna com opções de ordenação, filtro e formatação", "en": "Explore the column menu with sorting, filtering and formatting", "es": "Explore el menú contextual de columna", "fr": "Explorez le menu contextuel", "it": "Esplora il menu contestuale", "de": "Erkunden Sie das Spaltenmenü"}],
    ["23", {"pt": "Formulário de Registo", "en": "Record Form", "es": "Formulario de Registro", "fr": "Formulaire", "it": "Modulo di Registrazione", "de": "Datensatzformular"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","11"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 9, 5, {"pt": "Visualize um registo individual em formato de formulário", "en": "View an individual record in form format", "es": "Visualice un registro en formulario", "fr": "Visualisez un enregistrement en formulaire", "it": "Visualizza un record in formato modulo", "de": "Zeigen Sie einen Datensatz als Formular"}],
    ["24", {"pt": "Impressão", "en": "Printing", "es": "Impresión", "fr": "Impression", "it": "Stampa", "de": "Drucken"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","11"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 10, 4, {"pt": "Imprima registos individuais ou a tabela completa", "en": "Print individual records or the complete table", "es": "Imprima registros o la tabla", "fr": "Imprimez des enregistrements ou le tableau", "it": "Stampa record o la tabella", "de": "Drucken Sie Datensätze oder die Tabelle"}],
    ["20", {"pt": "Vista de Cartões", "en": "Cards View", "es": "Vista de Tarjetas", "fr": "Vue Cartes", "it": "Vista Schede", "de": "Kartenansicht"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","1"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 5, 7, {"pt": "Visualize os registos em formato de cartões em vez de tabela", "en": "View records in card format instead of table", "es": "Visualice registros en tarjetas", "fr": "Visualisez en format cartes", "it": "Visualizza in formato scheda", "de": "Zeigen Sie Datensätze als Karten"}],
    ["21", {"pt": "Vistas de Agenda", "en": "Agenda Views", "es": "Vistas de Agenda", "fr": "Vues Agenda", "it": "Viste Agenda", "de": "Kalenderansichten"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","1"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 6, 8, {"pt": "Explore as vistas de calendário (Ano, Mês, Semana, Dia) para dados com datas", "en": "Explore calendar views for date-based data", "es": "Explore vistas de calendario", "fr": "Explorez les vues calendrier", "it": "Esplora le viste calendario", "de": "Erkunden Sie Kalenderansichten"}],
    ["22", {"pt": "Atalhos de Teclado", "en": "Keyboard Shortcuts", "es": "Atajos de Teclado", "fr": "Raccourcis Clavier", "it": "Scorciatoie Tastiera", "de": "Tastenkürzel"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","1"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 7, 5, {"pt": "Descubra atalhos do teclado para navegar e operar mais rapidamente", "en": "Discover keyboard shortcuts for faster navigation", "es": "Descubra atajos de teclado", "fr": "Découvrez les raccourcis clavier", "it": "Scopri le scorciatoie", "de": "Entdecken Sie Tastenkürzel"}],
    ["31", {"pt": "Ordenação Multi-Coluna", "en": "Multi-Column Sorting", "es": "Ordenación Multi-Columna", "fr": "Tri Multi-Colonnes", "it": "Ordinamento Multi-Colonna", "de": "Mehrspalten-Sortierung"}, "1", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","30"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 1, 10, {"pt": "Ordene por múltiplas colunas em simultâneo usando Shift+Clique", "en": "Sort by multiple columns using Shift+Click", "es": "Ordene por múltiples columnas", "fr": "Triez par plusieurs colonnes", "it": "Ordina per più colonne", "de": "Sortieren nach mehreren Spalten"}],
    ["32", {"pt": "Filtros e Agrupamento", "en": "Filters and Grouping", "es": "Filtros y Agrupamiento", "fr": "Filtres et Regroupement", "it": "Filtri e Raggruppamento", "de": "Filter und Gruppierung"}, "1", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","30"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 2, 15, {"pt": "Domine os filtros avançados, agrupamento de dados e binning", "en": "Master advanced filters, grouping and binning", "es": "Domine filtros avanzados y agrupamiento", "fr": "Maîtrisez filtres et regroupement", "it": "Padroneggia filtri e raggruppamento", "de": "Beherrschen Sie Filter und Gruppierung"}],
    ["33", {"pt": "Estatísticas Descritivas", "en": "Descriptive Statistics", "es": "Estadísticas Descriptivas", "fr": "Statistiques Descriptives", "it": "Statistiche Descrittive", "de": "Deskriptive Statistik"}, "1", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","30"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 3, 10, {"pt": "Visualize média, mediana, desvio-padrão e outras estatísticas", "en": "View mean, median, standard deviation and other statistics", "es": "Visualice media, mediana, desviación estándar", "fr": "Visualisez moyenne, médiane, écart-type", "it": "Visualizza media, mediana, deviazione standard", "de": "Zeigen Sie Mittelwert, Median, Standardabweichung"}],
    ["34", {"pt": "Exportação de Dados", "en": "Data Export", "es": "Exportación de Datos", "fr": "Exportation de Données", "it": "Esportazione Dati", "de": "Datenexport"}, "1", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","30"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 4, 10, {"pt": "Exporte dados em formatos CSV, JSON e XML", "en": "Export data in CSV, JSON and XML formats", "es": "Exporte datos en CSV, JSON y XML", "fr": "Exportez en CSV, JSON et XML", "it": "Esporta in CSV, JSON e XML", "de": "Exportieren Sie in CSV, JSON und XML"}],
    ["35", {"pt": "Vista Pivot", "en": "Pivot View", "es": "Vista Pivot", "fr": "Vue Pivot", "it": "Vista Pivot", "de": "Pivot-Ansicht"}, "1", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","30"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 5, 20, {"pt": "Crie tabelas dinâmicas com agregações e gráficos interativos", "en": "Create pivot tables with aggregations and interactive charts", "es": "Cree tablas dinámicas con gráficos", "fr": "Créez des tableaux croisés dynamiques", "it": "Crea tabelle pivot con grafici", "de": "Erstellen Sie Pivot-Tabellen"}],
    ["36", {"pt": "Vista de Análise", "en": "Analysis View", "es": "Vista de Análisis", "fr": "Vue d'Analyse", "it": "Vista Analisi", "de": "Analyseansicht"}, "1", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","30"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 6, 20, {"pt": "Explore correlações, clustering e análise multivariada", "en": "Explore correlations, clustering and multivariate analysis", "es": "Explore correlaciones y clustering", "fr": "Explorez corrélations et clustering", "it": "Esplora correlazioni e clustering", "de": "Erkunden Sie Korrelationen und Clustering"}],
    ["37", {"pt": "Vista IA", "en": "AI View", "es": "Vista IA", "fr": "Vue IA", "it": "Vista IA", "de": "KI-Ansicht"}, "1", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","30"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 7, 15, {"pt": "Utilize inteligência artificial para analisar dados", "en": "Use AI to analyze data and get insights", "es": "Utilice IA para analizar datos", "fr": "Utilisez l'IA pour analyser", "it": "Usa l'IA per analizzare", "de": "Nutzen Sie KI zur Datenanalyse"}],
    ["38", {"pt": "Formatação Condicional", "en": "Conditional Formatting", "es": "Formato Condicional", "fr": "Mise en Forme Conditionnelle", "it": "Formattazione Condizionale", "de": "Bedingte Formatierung"}, "1", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","30"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 8, 15, {"pt": "Aplique barras de dados, escalas de cor e ícones para visualizar padrões", "en": "Apply data bars, color scales and icon sets to visualize patterns", "es": "Aplique barras de datos y escalas de color", "fr": "Appliquez barres et échelles de couleurs", "it": "Applica barre dati e scale di colore", "de": "Wenden Sie Datenbalken und Farbskalen an"}],
    ["39", {"pt": "Filtros Top-N e Outliers", "en": "Top-N and Outlier Filters", "es": "Filtros Top-N y Outliers", "fr": "Filtres Top-N et Outliers", "it": "Filtri Top-N e Outlier", "de": "Top-N und Ausreißer-Filter"}, "1", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","30"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 9, 10, {"pt": "Use filtros especializados para encontrar os maiores valores e anomalias", "en": "Use specialized filters for top values and anomalies", "es": "Use filtros especializados", "fr": "Utilisez des filtres spécialisés", "it": "Usa filtri specializzati", "de": "Verwenden Sie Spezialfilter"}],
    ["51", {"pt": "Multi-Seleção e Operações em Lote", "en": "Multi-Select and Bulk Operations", "es": "Multi-Selección y Lote", "fr": "Multi-Sélection et Lot", "it": "Multi-Selezione e Blocco", "de": "Mehrfachauswahl und Massenoperationen"}, "10", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","50"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 1, 30, {"pt": "Selecione múltiplos registos e realize operações em lote", "en": "Select multiple records and perform bulk operations", "es": "Seleccione múltiples registros", "fr": "Sélectionnez plusieurs enregistrements", "it": "Seleziona più record", "de": "Wählen Sie mehrere Datensätze"}],
    ["52", {"pt": "Vistas Guardadas", "en": "Saved Views", "es": "Vistas Guardadas", "fr": "Vues Sauvegardées", "it": "Viste Salvate", "de": "Gespeicherte Ansichten"}, "10", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","50"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 2, 25, {"pt": "Guarde e restaure configurações de visualização", "en": "Save and restore view configurations", "es": "Guarde configuraciones de vista", "fr": "Sauvegardez des configurations de vue", "it": "Salva configurazioni di visualizzazione", "de": "Speichern Sie Ansichtskonfigurationen"}],
    ["53", {"pt": "Pesquisa Avançada", "en": "Advanced Search", "es": "Búsqueda Avanzada", "fr": "Recherche Avancée", "it": "Ricerca Avanzata", "de": "Erweiterte Suche"}, "10", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","50"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 3, 35, {"pt": "Construa pipelines de pesquisa com múltiplos operadores", "en": "Build search pipelines with multiple operators", "es": "Construya pipelines de búsqueda", "fr": "Construisez des pipelines de recherche", "it": "Costruisci pipeline di ricerca", "de": "Erstellen Sie Suchpipelines"}],
    ["54", {"pt": "Templates de Dados", "en": "Data Templates", "es": "Plantillas de Datos", "fr": "Modèles de Données", "it": "Template di Dati", "de": "Datenvorlagen"}, "10", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","50"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 4, 40, {"pt": "Crie e aplique modelos de dados para padronizar a entrada", "en": "Create and apply data templates", "es": "Cree y aplique plantillas", "fr": "Créez et appliquez des modèles", "it": "Crea e applica template", "de": "Erstellen Sie Datenvorlagen"}],
    ["55", {"pt": "Importação de Dados", "en": "Data Import", "es": "Importación de Datos", "fr": "Importation de Données", "it": "Importazione Dati", "de": "Datenimport"}, "10", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","50"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 5, 30, {"pt": "Importe dados de ficheiros CSV, JSON e XML com mapeamento", "en": "Import data from CSV, JSON and XML files", "es": "Importe datos de archivos", "fr": "Importez depuis des fichiers", "it": "Importa dati da file", "de": "Importieren Sie Daten"}],
    ["56", {"pt": "Vista de Estrutura", "en": "Structure View", "es": "Vista de Estructura", "fr": "Vue Structure", "it": "Vista Struttura", "de": "Strukturansicht"}, "10", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","50"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 6, 40, {"pt": "Explore e edite a estrutura de relações e propriedades", "en": "Explore and edit relation structure and properties", "es": "Explore la estructura de relaciones", "fr": "Explorez la structure des relations", "it": "Esplora la struttura delle relazioni", "de": "Erkunden Sie die Relationsstruktur"}],
    ["57", {"pt": "RBAC e Permissões", "en": "RBAC and Permissions", "es": "RBAC y Permisos", "fr": "RBAC et Permissions", "it": "RBAC e Permessi", "de": "RBAC und Berechtigungen"}, "10", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","50"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 7, 50, {"pt": "Configure controlo de acessos baseado em roles e permissões", "en": "Configure role-based access control and permissions", "es": "Configure control de acceso basado en roles", "fr": "Configurez le contrôle d'accès basé sur les rôles", "it": "Configura il controllo accessi basato su ruoli", "de": "Konfigurieren Sie rollenbasierte Zugriffskontrolle"}],
    ["58", {"pt": "Auditoria", "en": "Audit Log", "es": "Auditoría", "fr": "Journal d'Audit", "it": "Registro di Controllo", "de": "Prüfprotokoll"}, "10", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","50"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 8, 35, {"pt": "Rastreie e analise o histórico de alterações aos dados", "en": "Track and analyze data change history", "es": "Rastree el historial de cambios", "fr": "Suivez l'historique des modifications", "it": "Traccia la cronologia delle modifiche", "de": "Verfolgen Sie die Änderungshistorie"}],
    ["59", {"pt": "Chaves Candidatas e Restrições", "en": "Candidate Keys and Constraints", "es": "Claves y Restricciones", "fr": "Clés et Contraintes", "it": "Chiavi e Vincoli", "de": "Schlüssel und Einschränkungen"}, "10", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","50"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 9, 45, {"pt": "Defina regras de unicidade e integridade de dados", "en": "Define uniqueness and data integrity rules", "es": "Defina reglas de unicidad", "fr": "Définissez des règles d'unicité", "it": "Definisci regole di unicità", "de": "Definieren Sie Eindeutigkeitsregeln"}]
  ]
};

INTERFACE_CLASS_JSON.items.push(...sheetLessons);

export const INTERFACE_CLASS_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "interface_class_action",
  "title": {"pt":"Ação de Aula de Interface","en":"Interface Class Action"},
  "_i18n_desc": {"pt":"Passos e ações guiadas associadas a cada aula de interface.","en":"Guided steps and actions associated with each interface class."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Class": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Aula",
        "en": "Class",
        "es": "Clase",
        "fr": "Cours",
        "it": "Classe",
        "de": "Klasse"
      },
      "short_name": {
        "pt": "Aula",
        "en": "Class"
      },
      "description": {
        "pt": "Aula de interface à qual a ação pertence.",
        "en": "Interface class to which the action belongs."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "interface_class",
            "counterpart_association_att": "childs"
          }
        ],
        "counterpart_display_atts": [
          "Topic"
        ]
      }
    },
    "Context": {
      "attribute_kind": [
        "object"
      ],
      "name": {
        "pt": "Contexto",
        "en": "Context",
        "es": "Contexto",
        "fr": "Contexte",
        "it": "Contesto",
        "de": "Kontext"
      },
      "short_name": {
        "pt": "Contexto",
        "en": "Context",
        "es": "Ctx",
        "fr": "Ctx",
        "it": "Ctx",
        "de": "Ctx"
      },
      "description": {
        "pt": "Contexto em que a ação deve ser executada.",
        "en": "Context in which the action should be performed."
      }
    },
    "Guide": {
      "attribute_kind": [
        "object"
      ],
      "name": {
        "pt": "Guia",
        "en": "Guide",
        "es": "Guía",
        "fr": "Guide",
        "it": "Guida",
        "de": "Leitfaden"
      },
      "short_name": {
        "pt": "Guia",
        "en": "Guide",
        "es": "Guía",
        "fr": "Guide",
        "it": "Guida",
        "de": "Leitf."
      },
      "description": {
        "pt": "Instruções guiadas para realizar a ação.",
        "en": "Guided instructions to perform the action."
      }
    },
    "Order": {
      "attribute_kind": [
        "int"
      ],
      "name": {
        "pt": "Ordem",
        "en": "Order",
        "es": "Orden",
        "fr": "Ordre",
        "it": "Ordine",
        "de": "Reihenfolge"
      },
      "short_name": {
        "pt": "Ordem",
        "en": "Order"
      },
      "description": {
        "pt": "Ordem sequencial da ação na aula.",
        "en": "Sequential order of the action within the class."
      }
    }
  },
  "options": {},
  "rel_options": {
    "editable": true,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": false,
    "show_hierarchy": false,
    "single_item_mode": "dialog",
    "label_field_top_down": true,
    "OnDoubleClickAction": "edit"
  },
  "items": [
    ["-100",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","2"]]},{"pt":"Abra o objetivo deste treino no painel.","en":"Open the practice goal in this panel.","es":"Abra el objetivo de la práctica en el panel.","fr":"Ouvrez l’objectif de l’exercice dans le panneau.","it":"Apri l’obiettivo nel pannello.","de":"Öffnen Sie das Übungsziel im Bereich."},{"v":1,"milestone":{"on":["click"],"target":".practice-goal","match":"closest"},"demo":{"steps":[{"target":".practice-goal","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.open"},1],
    ["-1",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","2"]]},{"pt":"Selecione um registo na tabela de treino.","en":"Select a record in the practice table.","es":"Seleccione un registro de práctica.","fr":"Sélectionnez un enregistrement de test.","it":"Seleziona un record di prova.","de":"Wählen Sie einen Übungsdatensatz."},{"v":1,"milestone":{"on":["click"],"target":".row-select-checkbox","match":"closest"},"demo":{"steps":[{"target":".row-select-checkbox","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.selected"},2],
    ["-2",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","2"]]},{"pt":"Abra Cartões para ver os registos selecionados.","en":"Open Cards to view selected records.","es":"Abra Tarjetas para ver la selección.","fr":"Ouvrez Cartes pour voir la sélection.","it":"Apri Schede per vedere la selezione.","de":"Öffnen Sie Karten für die Auswahl."},{"v":1,"milestone":{"on":["click"],"target":"[data-view=\"cards\"]","match":"closest"},"demo":{"steps":[{"target":"[data-view=\"cards\"]","click":false}],"repeatable":true},"practice":true,"expected":"relation.view.cards"},3],
    ["-3",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","3"]]},{"pt":"Abrir o menu Acções da relação","en":"Open the relation Actions menu","es":"Abrir el menú Acciones de la relación","fr":"Ouvrir le menu Actions de la relation","it":"Aprire il menu Azioni della relazione","de":"Das Aktionen-Menü der Relation öffnen"},{"v":1,"milestone":{"on":["click"],"target":".always-visible-trigger","match":"closest"},"demo":{"steps":[{"target":".always-visible-trigger","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.menu"},1],
    ["-4",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","3"]]},{"pt":"Navegar pelas opções do menu Acções","en":"Navigate through the Actions menu options","es":"Navegar por las opciones del menú Acciones","fr":"Naviguer dans les options du menu Actions","it":"Navigare tra le opzioni del menu Azioni","de":"Durch die Optionen des Aktionen-Menüs navigieren"},{"v":1,"milestone":{"on":["click"],"target":".always-visible-menu .column-menu-item","match":"closest"},"demo":{"steps":[{"target":".always-visible-menu .column-menu-item","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.practice"},2],
    ["-5",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","3"]]},{"pt":"Fechar o menu Acções clicando fora dele","en":"Close the Actions menu by clicking outside","es":"Cerrar el menú Acciones haciendo clic fuera","fr":"Fermer le menu Actions en cliquant à l'extérieur","it":"Chiudere il menu Azioni cliccando all'esterno","de":"Das Aktionen-Menü durch Klick außerhalb schließen"},{"v":1,"milestone":{"on":["click"],"outside":[".always-visible-menu",".always-visible-trigger"],"requires":".always-visible-menu.open"},"demo":{"steps":[{"target":".always-visible-trigger","click":true},{"clickOutside":true,"requires":".always-visible-menu.open"}],"repeatable":true},"practice":true,"expected":"relation.lessons.closed"},3],
    ["-6",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","5"]]},{"pt":"Abrir o diálogo de preferências","en":"Open the preferences dialog","es":"Abrir el diálogo de preferencias","fr":"Ouvrir le dialogue des préférences","it":"Aprire il dialogo preferenze","de":"Den Einstellungsdialog öffnen"},{"v":1,"milestone":{"on":["click"],"target":"#preferences-btn","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":false}],"repeatable":true}},1],
    ["-7",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","5"]]},{"pt":"Localizar o seletor de idioma","en":"Locate the language selector","es":"Localizar el selector de idioma","fr":"Localiser le sélecteur de langue","it":"Localizzare il selettore della lingua","de":"Den Sprachselektor finden"},{"v":1,"milestone":{"on":["click","focusin"],"target":"#lang-selector","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":true},{"target":"#preferences-dialog-close","click":true},{"target":"#lang-selector","click":false}],"repeatable":true}},2],
    ["-8",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","5"]]},{"pt":"Selecionar um novo idioma na lista","en":"Select a new language from the list","es":"Seleccionar un nuevo idioma","fr":"Sélectionner une nouvelle langue","it":"Selezionare una nuova lingua","de":"Eine neue Sprache auswählen"},{"v":1,"milestone":{"on":["change"],"target":"#lang-selector","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":true},{"target":"#preferences-dialog-close","click":true},{"target":"#lang-selector","click":false}],"repeatable":true}},3],
    ["-9",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","6"]]},{"pt":"Abrir o diálogo de preferências","en":"Open the preferences dialog","es":"Abrir el diálogo de preferencias","fr":"Ouvrir les préférences","it":"Aprire le preferenze","de":"Einstellungen öffnen"},{"v":1,"milestone":{"on":["click"],"target":"#preferences-btn","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":false}],"repeatable":true}},1],
    ["-10",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","6"]]},{"pt":"Selecionar o fuso horário desejado","en":"Select the desired timezone","es":"Seleccionar la zona horaria","fr":"Sélectionner le fuseau horaire","it":"Selezionare il fuso orario","de":"Die Zeitzone auswählen"},{"v":1,"milestone":{"on":["change"],"target":"#utc-selector","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":true},{"target":"#utc-selector","click":false}],"repeatable":true}},2],
    ["-11",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","7"]]},{"pt":"Abrir o diálogo de preferências","en":"Open the preferences dialog","es":"Abrir preferencias","fr":"Ouvrir les préférences","it":"Aprire le preferenze","de":"Einstellungen öffnen"},{"v":1,"milestone":{"on":["click"],"target":"#preferences-btn","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":false}],"repeatable":true}},1],
    ["-12",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","7"]]},{"pt":"Localizar o campo de separador decimal","en":"Locate the decimal separator field","es":"Localizar el campo de separador decimal","fr":"Localiser le champ séparateur décimal","it":"Localizzare il campo separatore decimale","de":"Das Dezimaltrennzeichen-Feld finden"},{"v":1,"milestone":{"on":["click","focusin"],"target":"#decimal-sep-input","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":true},{"target":"#decimal-sep-input","click":false}],"repeatable":true}},2],
    ["-13",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","7"]]},{"pt":"Alterar o separador de milhares","en":"Change the thousands separator","es":"Cambiar el separador de miles","fr":"Changer le séparateur de milliers","it":"Cambiare il separatore delle migliaia","de":"Den Tausendertrennzeichen ändern"},{"v":1,"milestone":{"on":["input","change"],"target":"#thousands-sep-input","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":true},{"target":"#thousands-sep-input","click":false}],"repeatable":true}},3],
    ["-14",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","8"]]},{"pt":"Abrir o diálogo de preferências","en":"Open the preferences dialog","es":"Abrir el diálogo de preferencias","fr":"Ouvrir la boîte de dialogue des préférences","it":"Aprire la finestra delle preferenze","de":"Den Einstellungsdialog öffnen"},{"v":1,"milestone":{"on":["click"],"target":"#preferences-btn","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":false}],"repeatable":true}},1],
    ["-15",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","8"]]},{"pt":"Clicar no botão de tema para alternar entre claro e escuro","en":"Click the theme button to toggle between light and dark","es":"Hacer clic en el botón de tema para alternar claro y oscuro","fr":"Cliquer sur le bouton de thème pour basculer clair/sombre","it":"Fare clic sul pulsante del tema per alternare chiaro e scuro","de":"Auf den Theme-Knopf klicken, um zwischen hell und dunkel zu wechseln"},{"v":1,"milestone":{"on":["click"],"target":"#theme-toggle","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":true},{"target":"#theme-toggle","click":false}],"repeatable":true}},2],
    ["-127",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","8"]]},{"pt":"Fechar o diálogo de preferências para confirmar o novo tema","en":"Close the preferences dialog to confirm the new theme","es":"Cerrar el diálogo de preferencias para confirmar el nuevo tema","fr":"Fermer la boîte de dialogue des préférences pour confirmer le nouveau thème","it":"Chiudere la finestra delle preferenze per confermare il nuovo tema","de":"Den Einstellungsdialog schließen, um das neue Thema zu bestätigen"},{"v":1,"milestone":{"on":["click"],"target":"#preferences-dialog-close","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":true},{"target":"#preferences-dialog-close","click":false}],"repeatable":true}},3],
    ["-16",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","9"]]},{"pt":"Abrir o diálogo de preferências clicando no botão de preferências","en":"Open the preferences dialog by clicking the preferences button","es":"Abrir el diálogo de preferencias haciendo clic en el botón","fr":"Ouvrir le dialogue des préférences en cliquant sur le bouton","it":"Aprire il dialogo delle preferenze cliccando sul pulsante","de":"Den Einstellungsdialog durch Klick auf die Schaltfläche öffnen"},{"v":1,"milestone":{"on":["click"],"target":"#preferences-btn","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":false}],"repeatable":true}},1],
    ["-17",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","9"]]},{"pt":"Abrir o seletor de tema visual e escolher uma paleta de cores diferente","en":"Open the visual theme selector and choose a different color palette","es":"Abrir el selector de tema y elegir una paleta de colores diferente","fr":"Ouvrir le sélecteur de thème et choisir une palette différente","it":"Aprire il selettore di tema e scegliere una palette di colori diversa","de":"Den Themenwähler öffnen und eine andere Farbpalette auswählen"},{"v":1,"milestone":{"on":["click"],"target":".theme-picker-option","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":true},{"target":".theme-picker-option","click":false}],"repeatable":true}},2],
    ["-18",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","9"]]},{"pt":"Abrir a roda de cores para criar uma paleta personalizada","en":"Open the color wheel to create a custom palette","es":"Abrir la rueda de colores para crear una paleta personalizada","fr":"Ouvrir la roue des couleurs pour créer une palette personnalisée","it":"Aprire la ruota dei colori per creare una palette personalizzata","de":"Das Farbrad öffnen, um eine eigene Palette zu erstellen"},{"v":1,"milestone":{"on":["click"],"target":"#color-wheel-toggle","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":true},{"target":"#color-wheel-toggle","click":false}],"repeatable":true}},3],
    ["-126",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","9"]]},{"pt":"Mudar o estilo visual da interface no seletor de estilo","en":"Change the interface visual style using the style selector","es":"Cambiar el estilo visual de la interfaz con el selector de estilo","fr":"Changer le style visuel de l'interface avec le sélecteur de style","it":"Cambiare lo stile visivo dell'interfaccia con il selettore di stile","de":"Den visuellen Stil der Oberfläche mit dem Stilauswähler ändern"},{"v":1,"milestone":{"on":["change"],"target":"#visual-style-picker select","match":"closest"},"demo":{"steps":[{"target":"#visual-style-picker select"}],"repeatable":true}},4],
    ["-19",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","10"]]},{"pt":"Abrir o diálogo de preferências","en":"Open the preferences dialog","es":"Abrir el diálogo de preferencias","fr":"Ouvrir les préférences","it":"Aprire le preferenze","de":"Einstellungen öffnen"},{"v":1,"milestone":{"on":["click"],"target":"#preferences-btn","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":false}],"repeatable":true}},1],
    ["-20",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","10"]]},{"pt":"Aumentar o tamanho da fonte clicando no botão +","en":"Increase the font size by clicking the + button","es":"Aumentar el tamaño de fuente con el botón +","fr":"Augmenter la taille de police avec le bouton +","it":"Aumentare la dimensione del carattere con il pulsante +","de":"Die Schriftgröße mit der +-Schaltfläche erhöhen"},{"v":1,"milestone":{"on":["click"],"target":"#font-increase","match":"closest"},"demo":{"steps":[{"target":"#preferences-btn","click":true},{"target":"#font-increase","click":false}],"repeatable":true}},2],
    ["-200",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","10"]]},{"pt":"Diminuir o tamanho da fonte clicando no botão −","en":"Decrease the font size by clicking the − button","es":"Disminuir el tamaño de fuente con el botón −","fr":"Diminuer la taille de police avec le bouton −","it":"Diminuire la dimensione del carattere con il pulsante −","de":"Die Schriftgröße mit der −-Schaltfläche verringern"},{"v":1,"milestone":{"on":["click"],"target":"#font-decrease","match":"closest"},"demo":{"steps":[{"target":"#font-decrease"}],"repeatable":true}},3],
    ["-21",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","12"]]},{"pt":"Localizar a barra de paginação na parte inferior da tabela","en":"Locate the pagination bar at the bottom of the table","es":"Localizar la barra de paginación en la parte inferior","fr":"Localiser la barre de pagination en bas du tableau","it":"Individuare la barra di paginazione in fondo alla tabella","de":"Die Seitenleiste am unteren Rand der Tabelle finden"},{"v":1,"milestone":{"on":["click"],"target":".relation-pagination","match":"closest"},"demo":{"steps":[{"target":".relation-pagination","click":false}],"repeatable":true}},1],
    ["-22",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","12"]]},{"pt":"Clicar no botão ⟩ para avançar para a página seguinte","en":"Click the ⟩ button to advance to the next page","es":"Hacer clic en el botón ⟩ para ir a la página siguiente","fr":"Cliquer sur le bouton ⟩ pour passer à la page suivante","it":"Cliccare il pulsante ⟩ per passare alla pagina successiva","de":"Auf die Schaltfläche ⟩ klicken, um zur nächsten Seite zu wechseln"},{"v":1,"milestone":{"on":["click"],"target":".relation-pagination .btn-page.btn-next","match":"closest"},"demo":{"steps":[{"target":".relation-pagination .btn-page.btn-next","click":false}],"repeatable":true}},2],
    ["-23",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","12"]]},{"pt":"Escolher um valor diferente no seletor para alterar registos por página","en":"Pick a different value in the selector to change records per page","es":"Elegir un valor diferente en el selector para cambiar registros por página","fr":"Choisir une autre valeur dans le sélecteur pour changer le nombre par page","it":"Scegliere un valore diverso nel selettore per cambiare record per pagina","de":"Im Auswahlmenü einen anderen Wert für Datensätze pro Seite wählen"},{"v":1,"milestone":{"on":["change"],"target":".relation-pagination .page-size-select","match":"closest"},"demo":{"steps":[{"target":".relation-pagination .page-size-select","click":false}],"repeatable":true}},3],
    ["-24",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","13"]]},{"pt":"Clicar no campo de pesquisa rápida","en":"Click on the quick search field","es":"Hacer clic en el campo de búsqueda","fr":"Cliquer sur le champ de recherche","it":"Cliccare sul campo di ricerca","de":"Auf das Suchfeld klicken"},{"v":1,"milestone":{"on":["focus","click"],"target":".quick-search-input","match":"closest"},"demo":{"steps":[{"target":".quick-search-input","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.focus_search"},1],
    ["-25",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","13"]]},{"pt":"Pesquise «Sol» para obter exatamente três resultados.","en":"Search for “Sol” to get exactly three results.","es":"Busque «Sol» para obtener tres resultados.","fr":"Recherchez «Sol» pour obtenir trois résultats.","it":"Cerca «Sol» per ottenere tre risultati.","de":"Suchen Sie „Sol“ für genau drei Ergebnisse."},{"v":1,"milestone":{"on":["input"],"target":".quick-search-input","match":"closest","nonEmptyValue":true},"demo":{"steps":[{"target":".quick-search-input","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.three"},2],
    ["-26",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","13"]]},{"pt":"Limpar a pesquisa rápida","en":"Clear the quick search","es":"Limpiar la búsqueda","fr":"Effacer la recherche","it":"Cancellare la ricerca","de":"Die Suche löschen"},{"v":1,"milestone":{"on":["click"],"target":".quick-search-clear","match":"closest"},"demo":{"steps":[{"target":".quick-search-clear","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.all_rows"},3],
    ["-27",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","14"]]},{"pt":"Clicar num cabeçalho de coluna para ordenar (1.º clique = ascendente)","en":"Click a column header to sort (1st click = ascending)","es":"Hacer clic en un encabezado para ordenar (1.º clic = ascendente)","fr":"Cliquer sur un en-tête pour trier (1er clic = ascendant)","it":"Cliccare su un'intestazione per ordinare (1° clic = crescente)","de":"Auf eine Spaltenüberschrift klicken (1. Klick = aufsteigend)"},{"v":1,"milestone":{"on":["click"],"custom":"sort_asc","target":".relation-th-sortable","match":"closest"},"demo":{"steps":[{"target":".relation-th-sortable","click":false}],"repeatable":true},"practice":true,"expected":"↑"},1],
    ["-28",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","14"]]},{"pt":"Clicar novamente no mesmo cabeçalho para inverter a ordem (descendente)","en":"Click the same header again to reverse the order (descending)","es":"Hacer clic de nuevo en el mismo encabezado para invertir (descendente)","fr":"Cliquer de nouveau sur le même en-tête pour inverser (descendant)","it":"Cliccare di nuovo sulla stessa intestazione per invertire (decrescente)","de":"Erneut auf dieselbe Spaltenüberschrift klicken (absteigend)"},{"v":1,"milestone":{"on":["click"],"custom":"sort_desc","target":".relation-th-sortable","match":"closest"},"demo":{"steps":[{"target":".relation-th-sortable","click":false}],"repeatable":true},"practice":true,"expected":"↓"},2],
    ["-29",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","14"]]},{"pt":"Clicar uma terceira vez no mesmo cabeçalho para remover a ordenação","en":"Click the same header a third time to remove the sort","es":"Hacer clic una tercera vez en el mismo encabezado para eliminar la ordenación","fr":"Cliquer une troisième fois sur le même en-tête pour supprimer le tri","it":"Cliccare una terza volta sulla stessa intestazione per rimuovere l'ordinamento","de":"Ein drittes Mal auf dieselbe Spaltenüberschrift klicken, um die Sortierung zu entfernen"},{"v":1,"milestone":{"on":["click"],"custom":"sort_remove","target":".relation-th-sortable","match":"closest"},"demo":{"steps":[{"target":".relation-th-sortable","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.no_sort"},3],
    ["-30",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","15"]]},{"pt":"Premir o botão do rato sobre o indicador de redimensionamento (linha vertical) na borda direita do cabeçalho de coluna","en":"Press the mouse button on the resize handle (vertical line) at the right edge of a column header","es":"Presionar el botón del ratón sobre el indicador de redimensionamiento en el borde derecho del encabezado","fr":"Appuyer sur le bouton de la souris sur la poignée de redimensionnement à droite de l'en-tête de colonne","it":"Premere il pulsante del mouse sull'indicatore di ridimensionamento a destra dell'intestazione di colonna","de":"Die Maustaste auf dem Größenänderungsgriff am rechten Rand der Spaltenüberschrift drücken"},{"v":1,"milestone":{"on":["mousedown"],"target":".col-resize-handle","match":"closest"},"demo":{"steps":[{"target":".col-resize-handle","click":false}],"repeatable":true}},1],
    ["-31",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","15"]]},{"pt":"Arrastar para a direita (ou esquerda) e largar para definir a nova largura da coluna","en":"Drag right (or left) and release to set the new column width","es":"Arrastrar a la derecha (o izquierda) y soltar para definir el nuevo ancho de la columna","fr":"Glisser vers la droite (ou la gauche) puis relâcher pour définir la nouvelle largeur de colonne","it":"Trascinare a destra (o sinistra) e rilasciare per impostare la nuova larghezza della colonna","de":"Nach rechts (oder links) ziehen und loslassen, um die neue Spaltenbreite festzulegen"},{"v":1,"milestone":{"on":["mouseup","mousedown"],"target":"th","match":"closest"},"demo":{"steps":[{"target":"th","click":false}],"repeatable":true}},2],
    ["-130",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","15"]]},{"pt":"Repetir o redimensionamento numa coluna diferente para consolidar o gesto","en":"Repeat the resize on a different column to reinforce the gesture","es":"Repetir el redimensionamiento en otra columna para reforzar el gesto","fr":"Répéter le redimensionnement sur une autre colonne pour bien retenir le geste","it":"Ripetere il ridimensionamento su un'altra colonna per consolidare il gesto","de":"Die Größenänderung an einer anderen Spalte wiederholen, um die Geste einzuüben"},{"v":1,"milestone":{"on":["mouseup","mousedown"],"target":"th","match":"closest"},"demo":{"steps":[{"target":"th","click":false}],"repeatable":true}},3],
    ["-32",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","16"]]},{"pt":"Clicar no botão + da barra de ferramentas para abrir o formulário de novo registo","en":"Click the + button in the toolbar to open the new record form","es":"Hacer clic en el botón + de la barra de herramientas para abrir el formulario de nuevo registro","fr":"Cliquer sur le bouton + de la barre d'outils pour ouvrir le formulaire de nouvel enregistrement","it":"Cliccare sul pulsante + nella barra degli strumenti per aprire il modulo di nuovo record","de":"Auf den + Button in der Symbolleiste klicken, um das Formular für einen neuen Datensatz zu öffnen"},{"v":1,"milestone":{"on":["click"],"target":".btn-new-quick","match":"closest"},"demo":{"steps":[{"target":".btn-new-quick","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.open"},1],
    ["-33",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","16"]]},{"pt":"Preencher pelo menos um campo do novo registo no formulário","en":"Fill in at least one field of the new record in the form","es":"Rellenar al menos un campo del nuevo registro en el formulario","fr":"Remplir au moins un champ du nouvel enregistrement dans le formulaire","it":"Compilare almeno un campo del nuovo record nel modulo","de":"Mindestens ein Feld des neuen Datensatzes im Formular ausfüllen"},{"v":1,"milestone":{"on":["input"],"target":".practice-field","match":"closest"},"demo":{"steps":[{"target":".practice-field","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.draft"},2],
    ["-34",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","16"]]},{"pt":"Gravar o novo registo clicando no botão Guardar","en":"Save the new record by clicking the Save button","es":"Guardar el nuevo registro haciendo clic en Guardar","fr":"Enregistrer le nouvel enregistrement en cliquant sur Enregistrer","it":"Salvare il nuovo record cliccando sul pulsante Salva","de":"Den neuen Datensatz durch Klick auf Speichern speichern"},{"v":1,"milestone":{"on":["click"],"target":".save-record,.save-and-new","match":"closest"},"demo":{"steps":[{"target":".save-record,.save-and-new","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.new_id"},3],
    ["-35",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","17"]]},{"pt":"Abra Editar na primeira linha (ou faça duplo clique).","en":"Choose Edit on the first row or double-click it.","es":"Elija Editar en la primera fila o haga doble clic.","fr":"Cliquez sur Modifier sur la première ligne ou double-cliquez.","it":"Scegli Modifica sulla prima riga o fai doppio clic.","de":"Erste Zeile bearbeiten oder doppelklicken."},{"v":1,"milestone":{"on":["click","dblclick"],"target":".practice-edit","match":"closest"},"demo":{"steps":[{"target":".practice-edit","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.open"},1],
    ["-36",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","17"]]},{"pt":"Alterar o valor de um campo no painel de edição","en":"Change the value of a field in the edit panel","es":"Cambiar el valor de un campo en el panel de edición","fr":"Modifier la valeur d'un champ dans le panneau d'édition","it":"Modificare il valore di un campo nel pannello di modifica","de":"Den Wert eines Feldes im Bearbeitungspanel ändern"},{"v":1,"milestone":{"on":["input","change"],"target":".practice-field","match":"closest"},"demo":{"steps":[{"target":".practice-field","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.draft_changed"},2],
    ["-37",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","17"]]},{"pt":"Guardar a edição premindo Enter ou clicando em Guardar","en":"Save the edit by pressing Enter or clicking Save","es":"Guardar pulsando Enter o haciendo clic en Guardar","fr":"Enregistrer en appuyant sur Entrée ou en cliquant sur Enregistrer","it":"Salvare premendo Invio o cliccando su Salva","de":"Mit Enter oder Klick auf Speichern bestätigen"},{"v":1,"milestone":{"on":["keydown","click"],"target":".practice-field,.save-record","match":"closest","key":["Enter"]},"demo":{"steps":[{"target":".save-record,.practice-field","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.updated"},3],
    ["-43",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","23"]]},{"pt":"Selecionar um registo na tabela","en":"Select a record in the table","es":"Seleccionar un registro","fr":"Sélectionner un enregistrement","it":"Selezionare un record","de":"Einen Datensatz auswählen"},{"v":1,"milestone":{"on":["click"],"target":".relation-table tbody tr","match":"closest"},"demo":{"steps":[{"target":".relation-table tbody tr","click":false}],"repeatable":true}},1],
    ["-44",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","23"]]},{"pt":"Abrir o formulário do registo (Paper Form)","en":"Open the record form (Paper Form)","es":"Abrir el formulario","fr":"Ouvrir le formulaire","it":"Aprire il modulo","de":"Das Formular öffnen"},{"v":1,"milestone":{"on":["dblclick","contextmenu"],"target":".relation-table tbody tr","match":"closest"},"demo":{"steps":[{"target":".relation-table tbody tr","click":false}],"repeatable":true}},2],
    ["-45",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","23"]]},{"pt":"Navegar pelos campos do formulário","en":"Navigate through the form fields","es":"Navegar por los campos","fr":"Naviguer dans les champs","it":"Navigare tra i campi","de":"Durch die Felder navigieren"},{"v":1,"milestone":{"on":["focusin","click"],"target":".paper-form-content input,.paper-form-content textarea,.paper-form-content select,.row-op-panel input,.row-op-panel textarea,.row-op-panel select","match":"closest"},"demo":{"steps":[{"target":".relation-table tbody tr","click":true},{"target":".paper-form-content input,.paper-form-content textarea,.paper-form-content select,.row-op-panel input,.row-op-panel textarea,.row-op-panel select","click":false}],"repeatable":true}},3],
    ["-46",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","24"]]},{"pt":"Abrir o menu de operações de linha","en":"Open the row operations menu","es":"Abrir el menú de operaciones de fila","fr":"Ouvrir le menu d'opérations de ligne","it":"Aprire il menu operazioni di riga","de":"Das Zeilenoperationsmenü öffnen"},{"v":1,"milestone":{"on":["click"],"target":".btn-row-ops","match":"closest"},"demo":{"steps":[{"target":".btn-row-ops","click":false}],"repeatable":true}},1],
    ["-47",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","24"]]},{"pt":"Escolher 'Imprimir' no menu de operações","en":"Choose 'Print' in the row operations menu","es":"Elegir 'Imprimir' en el menú","fr":"Choisir 'Imprimer' dans le menu","it":"Scegliere 'Stampa' nel menu","de":"'Drucken' im Menü auswählen"},{"v":1,"milestone":{"on":["click"],"target":"[data-action=\"print-row\"]","match":"closest"},"demo":{"steps":[{"target":".relation-table .btn-row-ops, table .btn-row-ops, .btn-row-ops","click":true},{"target":"[data-action=\"print-row\"]","click":false}],"repeatable":true}},2],
    ["-128",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","24"]]},{"pt":"Confirmar a impressão no diálogo","en":"Confirm printing in the dialog","es":"Confirmar la impresión en el diálogo","fr":"Confirmer l'impression dans la boîte de dialogue","it":"Confermare la stampa nella finestra","de":"Drucken im Dialog bestätigen"},{"v":1,"milestone":{"on":["click"],"target":".print-record","match":"closest"},"demo":{"steps":[{"target":".print-record","click":false}],"repeatable":true}},3],
    ["-38",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","18"]]},{"pt":"Selecionar um registo marcando a caixa de seleção da linha","en":"Select a record by ticking the row checkbox","es":"Seleccionar un registro marcando la casilla de la fila","fr":"Sélectionner un enregistrement en cochant la case de la ligne","it":"Selezionare un record spuntando la casella della riga","de":"Einen Datensatz durch Anhaken des Zeilen-Kontrollkästchens auswählen"},{"v":1,"milestone":{"on":["click"],"target":".row-select-checkbox","match":"closest"},"demo":{"steps":[{"target":".row-select-checkbox","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.selected"},1],
    ["-39",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","18"]]},{"pt":"Abrir o menu de operações da linha e clicar em Eliminar","en":"Open the row operations menu and click Delete","es":"Abrir el menú de operaciones de la fila y hacer clic en Eliminar","fr":"Ouvrir le menu d'opérations de la ligne et cliquer sur Supprimer","it":"Aprire il menu operazioni della riga e cliccare su Elimina","de":"Das Zeilen-Operationsmenü öffnen und auf Löschen klicken"},{"v":1,"milestone":{"on":["click"],"target":"[data-action=\"delete-row\"]","match":"closest"},"demo":{"steps":[{"target":".btn-row-ops"},{"target":"[data-action=\"delete-row\"]","click":false}],"repeatable":true},"practice":true,"expected":"relation.common.confirm"},2],
    ["-129",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","18"]]},{"pt":"Confirmar a eliminação no diálogo de segurança","en":"Confirm the deletion in the safety dialog","es":"Confirmar la eliminación en el diálogo de seguridad","fr":"Confirmer la suppression dans la boîte de dialogue de sécurité","it":"Confermare l'eliminazione nella finestra di sicurezza","de":"Die Löschung im Sicherheitsdialog bestätigen"},{"v":1,"milestone":{"on":["click"],"target":".practice-confirm","match":"closest"},"demo":{"steps":[{"target":".practice-confirm","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.removed"},3],
    ["-40",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","19"]]},{"pt":"Clicar com botão direito num cabeçalho de coluna","en":"Right-click on a column header","es":"Hacer clic derecho en un encabezado","fr":"Clic droit sur un en-tête de colonne","it":"Clic destro su un'intestazione","de":"Rechtsklick auf eine Spaltenüberschrift"},{"v":1,"milestone":{"on":["contextmenu"],"target":".relation-table th[data-col]","match":"closest"},"demo":{"steps":[{"target":".relation-table th[data-col]","click":false}],"repeatable":true}},1],
    ["-41",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","19"]]},{"pt":"Explorar as secções do menu de coluna","en":"Explore the column menu sections","es":"Explorar las secciones del menú","fr":"Explorer les sections du menu","it":"Esplorare le sezioni del menu","de":"Die Menüabschnitte erkunden"},{"v":1,"milestone":{"on":["click"],"target":".column-menu .accordion-header,.column-menu .accordion-toggle,.column-menu [data-accordion]","match":"closest"},"demo":{"steps":[{"target":".accordion-header","click":true},{"target":".column-menu .accordion-header,.column-menu .accordion-toggle,.column-menu [data-accordion]","click":false}],"repeatable":true}},2],
    ["-42",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","19"]]},{"pt":"Fechar o menu de coluna","en":"Close the column menu","es":"Cerrar el menú de columna","fr":"Fermer le menu de colonne","it":"Chiudere il menu colonna","de":"Das Spaltenmenü schließen"},{"v":1,"milestone":{"on":["click"],"target":".column-menu","match":"closest"},"demo":{"steps":[{"target":".column-menu","click":false}],"repeatable":true}},3],
    ["-48",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","20"]]},{"pt":"Localizar os tabs de vista na barra superior (Tabela, Cartões, Agenda…)","en":"Locate the view tabs in the top bar (Table, Cards, Agenda…)","es":"Localizar las pestañas de vista en la barra superior (Tabla, Tarjetas, Agenda…)","fr":"Localiser les onglets de vue dans la barre supérieure (Tableau, Cartes, Agenda…)","it":"Localizzare le schede vista nella barra superiore (Tabella, Schede, Agenda…)","de":"Die Ansichts-Tabs in der oberen Leiste finden (Tabelle, Karten, Kalender…)"},{"v":1,"milestone":{"on":["click"],"target":".view-tabs","match":"closest"},"demo":{"steps":[{"target":".view-tabs","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.tabs"},1],
    ["-49",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","20"]]},{"pt":"Clicar no tab 'Cartões' para visualizar os registos como cartões","en":"Click the 'Cards' tab to display records as cards","es":"Haga clic en la pestaña 'Tarjetas' para ver los registros como tarjetas","fr":"Cliquer sur l'onglet 'Cartes' pour afficher les enregistrements en cartes","it":"Cliccare sulla scheda 'Schede' per visualizzare i record come schede","de":"Auf den 'Karten'-Tab klicken, um Datensätze als Karten anzuzeigen"},{"v":1,"milestone":{"on":["click"],"target":".view-tab[data-view=\"cards\"]","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"cards\"]","click":false}],"repeatable":true},"practice":true,"expected":"relation.view.cards"},2],
    ["-50",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","20"]]},{"pt":"Voltar à vista de tabela clicando no tab 'Tabela'","en":"Return to the table view by clicking the 'Table' tab","es":"Volver a la vista de tabla haciendo clic en la pestaña 'Tabla'","fr":"Revenir à la vue tableau en cliquant sur l'onglet 'Tableau'","it":"Tornare alla vista tabella cliccando sulla scheda 'Tabella'","de":"Zur Tabellenansicht zurückkehren durch Klick auf 'Tabelle'"},{"v":1,"milestone":{"on":["click"],"target":".view-tab[data-view=\"table\"]","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"table\"]","click":false}],"repeatable":true},"practice":true,"expected":"relation.view.table"},3],
    ["-51",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","21"]]},{"pt":"Abrir uma vista de agenda no menu de navegação","en":"Open an agenda view from the navigation menu","es":"Abrir una vista de agenda","fr":"Ouvrir une vue agenda","it":"Aprire una vista agenda","de":"Eine Kalenderansicht öffnen"},{"v":1,"milestone":{"on":["click"],"target":".view-tab[data-view=\"agenda\"],a[href*=\"agenda\"]","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"agenda\"],a[href*=\"agenda\"]","click":false}],"repeatable":true}},1],
    ["-52",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","21"]]},{"pt":"Explorar as diferentes vistas de calendário","en":"Explore the different calendar views","es":"Explorar las diferentes vistas","fr":"Explorer les différentes vues","it":"Esplorare le diverse viste","de":"Die verschiedenen Ansichten erkunden"},{"v":1,"milestone":{"on":["click","change"],"target":".agenda-view-selector,.agenda-mode-btn,.view-tab[data-view=\"agenda\"]","match":"closest"},"demo":{"steps":[{"target":".agenda-view-selector,.view-tab[data-view=\"agenda\"]","click":true},{"target":".agenda-view-selector,.agenda-mode-btn,.view-tab[data-view=\"agenda\"]","click":false}],"repeatable":true}},2],
    ["-53",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","21"]]},{"pt":"Navegar entre meses ou semanas","en":"Navigate between months or weeks","es":"Navegar entre meses o semanas","fr":"Naviguer entre mois ou semaines","it":"Navigare tra mesi o settimane","de":"Zwischen Monaten oder Wochen navigieren"},{"v":1,"milestone":{"on":["click"],"target":".agenda-nav-next,.agenda-nav-prev,.cal-nav-next,.cal-nav-prev,.agenda-prev,.agenda-next","match":"closest"},"demo":{"steps":[{"target":".agenda-nav-next,.cal-nav-next","click":true},{"target":".agenda-nav-next,.agenda-nav-prev,.cal-nav-next,.cal-nav-prev,.agenda-prev,.agenda-next","click":false}],"repeatable":true}},3],
    ["-54",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","22"]]},{"pt":"Passar o cursor sobre o ícone ℹ para revelar a lista de atalhos de teclado","en":"Hover the ℹ icon to reveal the keyboard shortcuts list","es":"Pasar el cursor sobre el icono ℹ para revelar la lista de atajos","fr":"Survoler l'icône ℹ pour afficher la liste des raccourcis","it":"Passare il cursore sull'icona ℹ per mostrare la lista delle scorciatoie","de":"Mit dem Cursor über das ℹ-Symbol fahren, um die Tastenkürzel-Liste anzuzeigen"},{"v":1,"milestone":{"on":["mouseenter","click"],"target":".keyboard-help-badge","match":"closest"},"demo":{"steps":[{"target":".keyboard-help-badge","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.open"},1],
    ["-55",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","22"]]},{"pt":"Prima Escape para fechar os atalhos.","en":"Press Escape to close shortcuts.","es":"Pulse Escape para cerrar los atajos.","fr":"Appuyez sur Échap pour fermer les raccourcis.","it":"Premi Esc per chiudere le scorciatoie.","de":"Schließen Sie die Tastenkürzel mit Esc."},{"v":1,"milestone":{"on":["keydown","click"],"key":["Escape"],"target":".practice-help","match":"closest"},"demo":{"steps":[{"target":".practice-help","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.closed"},2],
    ["-56",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","22"]]},{"pt":"Pressionar Tab (ou as setas) para navegar entre elementos com o teclado","en":"Press Tab (or the arrow keys) to navigate between elements with the keyboard","es":"Presionar Tab (o las flechas) para navegar entre elementos con el teclado","fr":"Appuyer sur Tab (ou les flèches) pour naviguer entre les éléments au clavier","it":"Premere Tab (o le frecce) per navigare tra gli elementi con la tastiera","de":"Tab (oder die Pfeiltasten) drücken, um mit der Tastatur zwischen Elementen zu navigieren"},{"v":1,"milestone":{"on":["keydown","click"],"key":["Tab","ArrowDown","ArrowUp","ArrowLeft","ArrowRight"],"target":".practice-nav","match":"closest"},"demo":{"steps":[{"target":".practice-nav","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.next_focus"},3],
    ["-57",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","31"]]},{"pt":"Clique num cabeçalho de coluna para ordenar (sem Shift, ordenação simples)","en":"Click a column header to sort (no Shift, single-column sort)","es":"Haga clic en un encabezado de columna para ordenar (sin Shift, ordenación simple)","fr":"Cliquez sur un en-tête de colonne pour trier (sans Shift, tri simple)","it":"Clicca su un'intestazione di colonna per ordinare (senza Shift, ordinamento semplice)","de":"Auf eine Spaltenüberschrift klicken, um zu sortieren (ohne Shift, einfache Sortierung)"},{"v":1,"milestone":{"on":["click"],"custom":"sort_simple","target":".relation-th-sortable","match":"closest"},"demo":{"steps":[{"target":".relation-th-sortable","click":false}],"repeatable":true},"practice":true,"expected":"↑"},1],
    ["-58",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","31"]]},{"pt":"Mantenha Shift e clique noutro cabeçalho para acrescentar uma segunda ordenação (multi-coluna)","en":"Hold Shift and click another header to add a second sort (multi-column)","es":"Mantenga Shift y haga clic en otro encabezado para añadir una segunda ordenación (multi-columna)","fr":"Maintenez Shift et cliquez sur un autre en-tête pour ajouter un second tri (multi-colonnes)","it":"Tieni Shift e clicca su un'altra intestazione per aggiungere un secondo ordinamento (multi-colonna)","de":"Shift halten und auf eine andere Spaltenüberschrift klicken, um eine zweite Sortierung hinzuzufügen (mehrspaltig)"},{"v":1,"milestone":{"on":["click"],"custom":"sort_multi","target":".relation-th-sortable","match":"closest"},"demo":{"steps":[{"target":".relation-th-sortable[data-col=\"1\"]","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.multi"},2],
    ["-59",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","31"]]},{"pt":"Limpe todas as ordenações ativas (clique nos cabeçalhos até remover ou use o painel de ordenação)","en":"Clear all active sorts (click headers until removed, or use the sort panel)","es":"Limpie todas las ordenaciones activas (haga clic en los encabezados hasta eliminarlas o use el panel de ordenación)","fr":"Supprimez tous les tris actifs (cliquez sur les en-têtes jusqu'à les retirer ou utilisez le panneau de tri)","it":"Rimuovi tutti gli ordinamenti attivi (clicca sulle intestazioni finché non vengono rimossi o usa il pannello di ordinamento)","de":"Alle aktiven Sortierungen entfernen (auf Spaltenüberschriften klicken, bis sie verschwinden, oder das Sortierungsmenü verwenden)"},{"v":1,"milestone":{"on":["click"],"custom":"sort_clear","target":".practice-clear,.relation-th-sortable","match":"closest"},"demo":{"steps":[{"target":".practice-clear,.relation-th-sortable","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.no_sort"},3],
    ["-60",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","32"]]},{"pt":"Abrir o menu de coluna com clique direito","en":"Open the column menu with right-click","es":"Abrir menú de columna","fr":"Ouvrir le menu de colonne","it":"Aprire il menu colonna","de":"Spaltenmenü öffnen"},{"v":1,"milestone":{"on":["contextmenu"],"target":".relation-table th[data-col]","match":"closest"},"demo":{"steps":[{"target":".relation-table th[data-col]","click":false}],"repeatable":true}},1],
    ["-61",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","32"]]},{"pt":"Aplicar um filtro de texto na coluna","en":"Apply a text filter on the column","es":"Aplicar un filtro de texto","fr":"Appliquer un filtre texte","it":"Applicare un filtro di testo","de":"Einen Textfilter anwenden"},{"v":1,"milestone":{"on":["input"],"target":".column-menu input[type=\"text\"]","match":"closest","nonEmptyValue":true},"demo":{"steps":[{"target":".column-menu input[type=\"text\"]","click":false}],"repeatable":true}},2],
    ["-62",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","32"]]},{"pt":"Ativar o agrupamento por esta coluna","en":"Enable grouping by this column","es":"Activar agrupamiento por columna","fr":"Activer le regroupement","it":"Attivare il raggruppamento","de":"Gruppierung aktivieren"},{"v":1,"milestone":{"on":["click"],"target":".column-menu-item[data-action=\"group-by\"]","match":"closest"},"demo":{"steps":[{"target":".column-menu-item[data-action=\"group-by\"]","click":false}],"repeatable":true}},3],
    ["-63",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","32"]]},{"pt":"Explorar as opções de binning","en":"Explore the binning options","es":"Explorar opciones de binning","fr":"Explorer les options de binning","it":"Esplorare le opzioni di binning","de":"Binning-Optionen erkunden"},{"v":1,"milestone":{"on":["click"],"target":".accordion-header","match":"closest"},"demo":{"steps":[{"target":".accordion-header","click":false}],"repeatable":true}},4],
    ["-64",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","33"]]},{"pt":"Localizar uma coluna numérica para analisar","en":"Locate a numeric column to analyse","es":"Localizar una columna numérica para analizar","fr":"Repérer une colonne numérique à analyser","it":"Individuare una colonna numerica da analizzare","de":"Eine numerische Spalte zum Analysieren finden"},{"v":1,"milestone":{"on":["click"],"target":".relation-table thead th[data-col]","match":"closest"},"demo":{"steps":[{"target":".relation-table thead th[data-col]","click":false}],"repeatable":true}},1],
    ["-65",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","33"]]},{"pt":"Abrir o painel de estatísticas clicando no botão Σ no rodapé","en":"Open the statistics panel by clicking the Σ button in the footer","es":"Abrir el panel de estadísticas haciendo clic en el botón Σ del pie","fr":"Ouvrir le panneau de statistiques en cliquant sur le bouton Σ du pied","it":"Aprire il pannello statistiche cliccando sul pulsante Σ nel piè","de":"Das Statistik-Panel über den Σ-Button in der Fußzeile öffnen"},{"v":1,"milestone":{"on":["click"],"target":".btn-stats","match":"closest"},"demo":{"steps":[{"target":".btn-stats","click":false}],"repeatable":true}},2],
    ["-66",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","33"]]},{"pt":"Explorar média, mediana, desvio-padrão e quartis no painel","en":"Explore mean, median, standard deviation and quartiles in the panel","es":"Explorar media, mediana, desviación estándar y cuartiles en el panel","fr":"Explorer moyenne, médiane, écart-type et quartiles dans le panneau","it":"Esplorare media, mediana, deviazione standard e quartili nel pannello","de":"Mittelwert, Median, Standardabweichung und Quartile im Panel erkunden"},{"v":1,"milestone":{"on":["click"],"target":".stats-panel","match":"closest"},"demo":{"steps":[{"target":".btn-stats","click":true},{"target":".stats-panel","click":false}],"repeatable":true}},3],
    ["-67",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","34"]]},{"pt":"Abrir o menu Acções e clicar em 'Exportar para ficheiro' para abrir a janela de exportação","en":"Open the Actions menu and click 'Export to file' to open the export dialog","es":"Abrir el menú Acciones y hacer clic en 'Exportar a archivo' para abrir el diálogo de exportación","fr":"Ouvrir le menu Actions et cliquer sur 'Exporter vers un fichier' pour ouvrir la boîte de dialogue d'exportation","it":"Aprire il menu Azioni e cliccare su 'Esporta su file' per aprire la finestra di esportazione","de":"Das Aktionen-Menü öffnen und auf 'In Datei exportieren' klicken, um den Exportdialog zu öffnen"},{"v":1,"milestone":{"on":["click"],"target":".column-menu-item[data-action=\"export-file\"]","match":"closest"},"demo":{"steps":[{"target":".always-visible-trigger","click":true},{"target":".always-visible-menu .column-menu-item[data-action=\"export-file\"]","click":true},{"target":".column-menu-item[data-action=\"export-file\"]","click":false}],"repeatable":true}},1],
    ["-68",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","34"]]},{"pt":"Selecionar o formato XML na lista de formatos (CSV, TSV, Excel, XML, ...)","en":"Select the XML format from the list (CSV, TSV, Excel, XML, ...)","es":"Seleccionar el formato XML en la lista (CSV, TSV, Excel, XML, ...)","fr":"Sélectionner le format XML dans la liste (CSV, TSV, Excel, XML, ...)","it":"Selezionare il formato XML dall'elenco (CSV, TSV, Excel, XML, ...)","de":"Das XML-Format aus der Liste auswählen (CSV, TSV, Excel, XML, ...)"},{"v":1,"milestone":{"on":["change","click"],"target":"input[name=\"export-format\"][value=\"xml\"]","match":"closest"},"demo":{"steps":[{"target":".always-visible-trigger","click":true},{"target":".always-visible-menu .column-menu-item[data-action=\"export-file\"]","click":true},{"target":".export-dialog input[name=\"export-format\"][value=\"xml\"]","click":true},{"target":"input[name=\"export-format\"][value=\"xml\"]","click":false}],"repeatable":true}},2],
    ["-69",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","34"]]},{"pt":"Clicar em 'Confirmar' para gerar e descarregar o ficheiro exportado","en":"Click 'Confirm' to generate and download the exported file","es":"Hacer clic en 'Confirmar' para generar y descargar el archivo exportado","fr":"Cliquer sur 'Confirmer' pour générer et télécharger le fichier exporté","it":"Cliccare su 'Conferma' per generare e scaricare il file esportato","de":"Auf 'Bestätigen' klicken, um die exportierte Datei zu erzeugen und herunterzuladen"},{"v":1,"milestone":{"on":["click"],"target":".export-confirm","match":"closest"},"demo":{"steps":[{"target":".always-visible-trigger","click":true},{"target":".always-visible-menu .column-menu-item[data-action=\"export-file\"]","click":true},{"target":".export-confirm","click":false}],"repeatable":true}},3],
    ["-70",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","35"]]},{"pt":"Abrir a vista Pivot clicando no separador 'Pivot'","en":"Open the Pivot view by clicking the 'Pivot' tab","es":"Abrir la vista Pivot haciendo clic en la pestaña 'Pivot'","fr":"Ouvrir la vue Pivot en cliquant sur l'onglet 'Pivot'","it":"Aprire la vista Pivot cliccando sulla scheda 'Pivot'","de":"Die Pivot-Ansicht durch Klick auf den 'Pivot'-Tab öffnen"},{"v":1,"milestone":{"on":["click"],"target":".view-tab[data-view=\"pivot\"]","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"pivot\"]","click":false}],"repeatable":true}},1],
    ["-71",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","35"]]},{"pt":"Escolher um campo no seletor 'Linhas' para definir as linhas da pivot","en":"Pick a field in the 'Rows' selector to define the pivot rows","es":"Elegir un campo en el selector 'Filas' para definir las filas de la pivot","fr":"Choisir un champ dans le sélecteur 'Lignes' pour définir les lignes du pivot","it":"Scegliere un campo nel selettore 'Righe' per definire le righe della pivot","de":"Im 'Zeilen'-Auswahlmenü ein Feld wählen, um die Pivot-Zeilen festzulegen"},{"v":1,"milestone":{"on":["change"],"target":".pivot-rows","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"pivot\"]","click":true},{"target":".pivot-rows","click":false}],"repeatable":true}},2],
    ["-72",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","35"]]},{"pt":"Adicionar uma medida clicando em '+ Adicionar' e escolhendo a função de agregação","en":"Add a measure by clicking '+ Add' and choosing the aggregation function","es":"Añadir una medida haciendo clic en '+ Añadir' y eligiendo la agregación","fr":"Ajouter une mesure en cliquant sur '+ Ajouter' et en choisissant l'agrégation","it":"Aggiungere una misura cliccando su '+ Aggiungi' e scegliendo l'aggregazione","de":"Eine Kennzahl durch Klick auf '+ Hinzufügen' und Auswahl der Aggregation hinzufügen"},{"v":1,"milestone":{"on":["change"],"target":".pivot-value-agg,.pivot-value-col","match":"closest"},"demo":{"steps":[{"target":".btn-add-pivot-value","click":true},{"target":".pivot-value-agg"}],"repeatable":true},"expected":"relation.lessons.measure"},4],
    ["-101",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","35"]]},{"pt":"Escolher um campo no seletor 'Colunas' para definir as colunas da pivot","en":"Pick a field in the 'Columns' selector to define the pivot columns","es":"Elegir un campo en el selector 'Columnas' para definir las columnas de la pivot","fr":"Choisir un champ dans le sélecteur 'Colonnes' pour définir les colonnes du pivot","it":"Scegliere un campo nel selettore 'Colonne' per definire le colonne della pivot","de":"Im 'Spalten'-Auswahlmenü ein Feld wählen, um die Pivot-Spalten festzulegen"},{"v":1,"milestone":{"on":["change"],"target":".pivot-cols","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"pivot\"]","click":true},{"target":".pivot-cols","click":false}],"repeatable":true}},3],
    ["-73",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","35"]]},{"pt":"Gerar a tabela pivot clicando em 'Gerar Pivot'","en":"Generate the pivot table by clicking 'Generate Pivot'","es":"Generar la tabla pivot haciendo clic en 'Generar Pivot'","fr":"Générer le tableau pivot en cliquant sur 'Générer le Pivot'","it":"Generare la tabella pivot cliccando su 'Genera Pivot'","de":"Die Pivot-Tabelle durch Klick auf 'Pivot generieren' erstellen"},{"v":1,"milestone":{"on":["click"],"target":".btn-generate-pivot","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"pivot\"]","click":true},{"target":".btn-generate-pivot","click":false}],"repeatable":true}},5],
    ["-74",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","36"]]},{"pt":"Clicar no separador 'Análise' para abrir a vista de análise","en":"Click the 'Analysis' tab to open the analysis view","es":"Hacer clic en la pestaña 'Análisis' para abrir la vista","fr":"Cliquer sur l'onglet 'Analyse' pour ouvrir la vue","it":"Cliccare sulla scheda 'Analisi' per aprire la vista","de":"Auf den Reiter 'Analyse' klicken, um die Ansicht zu öffnen"},{"v":1,"milestone":{"on":["click"],"target":".view-tab[data-view=\"analysis\"]","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"analysis\"]","click":false}],"repeatable":true}},1],
    ["-75",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","36"]]},{"pt":"Selecionar duas colunas numéricas e clicar em 'Calcular' para obter a correlação","en":"Select two numeric columns and click 'Calculate' to compute the correlation","es":"Seleccionar dos columnas numéricas y hacer clic en 'Calcular' para obtener la correlación","fr":"Sélectionner deux colonnes numériques et cliquer sur 'Calculer' pour obtenir la corrélation","it":"Selezionare due colonne numeriche e cliccare su 'Calcola' per ottenere la correlazione","de":"Zwei numerische Spalten auswählen und auf 'Berechnen' klicken, um die Korrelation zu erhalten"},{"v":1,"milestone":{"on":["click"],"target":".analysis-pairwise .btn-calculate-corr","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"analysis\"]","click":true},{"target":".analysis-sub-tab[data-subtab=\"pairwise\"]","click":true},{"target":".analysis-pairwise .btn-calculate-corr","click":false}],"repeatable":true}},2],
    ["-76",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","36"]]},{"pt":"Abrir o sub-separador 'Matriz' e calcular a matriz de correlação entre todas as colunas","en":"Open the 'Matrix' sub-tab and calculate the correlation matrix between all columns","es":"Abrir la sub-pestaña 'Matriz' y calcular la matriz de correlación entre todas las columnas","fr":"Ouvrir le sous-onglet 'Matrice' et calculer la matrice de corrélation entre toutes les colonnes","it":"Aprire la sotto-scheda 'Matrice' e calcolare la matrice di correlazione tra tutte le colonne","de":"Den Unter-Reiter 'Matrix' öffnen und die Korrelationsmatrix zwischen allen Spalten berechnen"},{"v":1,"milestone":{"on":["click"],"target":".analysis-matrix .btn-calculate-matrix","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"analysis\"]","click":true},{"target":".analysis-sub-tab[data-subtab=\"matrix\"]","click":true},{"target":".analysis-matrix .btn-calculate-matrix","click":false}],"repeatable":true}},3],
    ["-77",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","36"]]},{"pt":"Abrir o sub-separador 'Agrupamento' e correr o algoritmo t-SNE para visualizar grupos","en":"Open the 'Clustering' sub-tab and run the t-SNE algorithm to visualize groups","es":"Abrir la sub-pestaña 'Agrupamiento' y ejecutar el algoritmo t-SNE para visualizar grupos","fr":"Ouvrir le sous-onglet 'Regroupement' et exécuter l'algorithme t-SNE pour visualiser les groupes","it":"Aprire la sotto-scheda 'Raggruppamento' ed eseguire l'algoritmo t-SNE per visualizzare i gruppi","de":"Den Unter-Reiter 'Clustering' öffnen und den t-SNE-Algorithmus ausführen, um Gruppen zu visualisieren"},{"v":1,"milestone":{"on":["click"],"target":".analysis-clustering .btn-run-clustering","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"analysis\"]","click":true},{"target":".analysis-sub-tab[data-subtab=\"clustering\"]","click":true},{"target":".analysis-clustering .btn-run-clustering","click":false}],"repeatable":true}},4],
    ["-78",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","37"]]},{"pt":"Clicar no tab 'IA' para abrir a vista de assistente","en":"Click the 'AI' tab to open the assistant view","es":"Hacer clic en la pestaña 'IA' para abrir la vista","fr":"Cliquer sur l'onglet 'IA' pour ouvrir la vue","it":"Cliccare sulla scheda 'IA' per aprire la vista","de":"Auf den 'KI'-Tab klicken, um die Ansicht zu öffnen"},{"v":1,"milestone":{"on":["click"],"target":".view-tab[data-view=\"ai\"]","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"ai\"]","click":false}],"repeatable":true}},1],
    ["-79",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","37"]]},{"pt":"Clicar no campo de pergunta e escrever uma questão sobre os dados","en":"Click the question field and type a question about the data","es":"Hacer clic en el campo de pregunta y escribir una cuestión sobre los datos","fr":"Cliquer dans le champ et taper une question sur les données","it":"Cliccare sul campo e digitare una domanda sui dati","de":"Auf das Frage-Feld klicken und eine Frage zu den Daten eingeben"},{"v":1,"milestone":{"on":["input"],"target":".active","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"ai\"]","click":true},{"target":".active","click":false}],"repeatable":true}},2],
    ["-80",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","37"]]},{"pt":"Submeter a pergunta clicando em Enviar (ou premindo Enter) e ver a resposta da IA","en":"Submit the question by clicking Send (or pressing Enter) and view the AI response","es":"Enviar la pregunta haciendo clic en Enviar (o pulsando Enter) y ver la respuesta","fr":"Soumettre la question en cliquant sur Envoyer (ou en appuyant sur Entrée) et voir la réponse","it":"Inviare la domanda cliccando su Invia (o premendo Invio) e vedere la risposta","de":"Frage durch Klick auf Senden (oder Drücken von Enter) absenden und Antwort ansehen"},{"v":1,"milestone":{"on":["click","keydown"],"target":".btn-ai-ask","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"ai\"]","click":true},{"target":".btn-ai-ask","click":false}],"repeatable":true}},3],
    ["-81",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","38"]]},{"pt":"Abrir o menu de coluna com clique direito","en":"Open column menu with right-click","es":"Abrir menú de columna","fr":"Ouvrir le menu de colonne","it":"Aprire il menu colonna","de":"Spaltenmenü öffnen"},{"v":1,"milestone":{"on":["contextmenu","click"],"target":".relation-table th[data-col]","match":"closest"},"demo":{"steps":[{"target":".relation-table th[data-col]","click":false}],"repeatable":true}},1],
    ["-82",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","38"]]},{"pt":"Localizar a secção de formatação no menu","en":"Locate the formatting section in the menu","es":"Localizar la sección de formato","fr":"Localiser la section de mise en forme","it":"Localizzare la sezione formattazione","de":"Den Formatierungsabschnitt finden"},{"v":1,"milestone":{"on":["click"],"target":".column-menu .accordion-header,.column-menu .format-section","match":"closest"},"demo":{"steps":[{"target":".column-menu .accordion-header,.column-menu .format-section","click":false}],"repeatable":true}},2],
    ["-83",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","38"]]},{"pt":"Aplicar barras de dados a uma coluna numérica","en":"Apply data bars to a numeric column","es":"Aplicar barras de datos","fr":"Appliquer des barres de données","it":"Applicare barre dati","de":"Datenbalken anwenden"},{"v":1,"milestone":{"on":["click"],"target":".column-menu-item[data-action=\"data-bars\"]","match":"closest"},"demo":{"steps":[{"target":".column-menu-item[data-action=\"data-bars\"]","click":false}],"repeatable":true}},3],
    ["-84",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","38"]]},{"pt":"Aplicar uma escala de cores","en":"Apply a color scale","es":"Aplicar una escala de colores","fr":"Appliquer une échelle de couleurs","it":"Applicare una scala di colore","de":"Eine Farbskala anwenden"},{"v":1,"milestone":{"on":["click"],"target":".column-menu-item[data-action=\"color-scale\"]","match":"closest"},"demo":{"steps":[{"target":".column-menu-item[data-action=\"color-scale\"]","click":false}],"repeatable":true}},4],
    ["-85",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","39"]]},{"pt":"Abrir o menu de coluna numa coluna numérica","en":"Open column menu on a numeric column","es":"Abrir menú en columna numérica","fr":"Ouvrir le menu sur colonne numérique","it":"Aprire il menu su colonna numerica","de":"Spaltenmenü öffnen"},{"v":1,"milestone":{"on":["contextmenu"],"target":".relation-table th[data-col]","match":"closest"},"demo":{"steps":[{"target":".relation-table th[data-col]","click":false}],"repeatable":true}},1],
    ["-86",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","39"]]},{"pt":"Aplicar um filtro Top-N","en":"Apply a Top-N filter","es":"Aplicar un filtro Top-N","fr":"Appliquer un filtre Top-N","it":"Applicare un filtro Top-N","de":"Einen Top-N-Filter anwenden"},{"v":1,"milestone":{"on":["input","change"],"target":".filter-n-input","match":"closest"},"demo":{"steps":[{"target":".filter-n-input","click":false}],"repeatable":true}},2],
    ["-87",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","39"]]},{"pt":"Ativar a deteção de outliers","en":"Enable outlier detection","es":"Activar la detección de outliers","fr":"Activer la détection d'anomalies","it":"Attivare il rilevamento outlier","de":"Ausreißererkennung aktivieren"},{"v":1,"milestone":{"on":["click"],"target":".column-menu-item[data-action=\"outliers\"],.btn-apply-outlier","match":"closest"},"demo":{"steps":[{"target":".column-menu-item[data-action=\"outliers\"], .btn-apply-outlier","click":true},{"target":".column-menu-item[data-action=\"outliers\"],.btn-apply-outlier","click":false}],"repeatable":true}},3],
    ["-88",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","51"]]},{"pt":"Selecionar todas as linhas com a checkbox do cabeçalho","en":"Select all rows using the header checkbox","es":"Seleccionar todas las filas con la casilla del encabezado","fr":"Sélectionner toutes les lignes avec la case du en-tête","it":"Selezionare tutte le righe con la casella dell'intestazione","de":"Alle Zeilen mit dem Kopfzeilen-Kontrollkästchen auswählen"},{"v":1,"milestone":{"on":["click"],"target":".select-all-checkbox","match":"closest"},"demo":{"steps":[{"target":".select-all-checkbox","click":false}],"repeatable":true},"practice":true,"expected":"relation.filter.select_all"},1],
    ["-89",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","51"]]},{"pt":"Desmarcar uma linha individual com a sua checkbox","en":"Toggle one individual row using its checkbox","es":"Alternar una fila individual con su casilla","fr":"Basculer une ligne individuelle avec sa case","it":"Alternare una singola riga con la sua casella","de":"Eine einzelne Zeile mit ihrem Kontrollkästchen umschalten"},{"v":1,"milestone":{"on":["click"],"target":".row-select-checkbox","match":"closest"},"demo":{"steps":[{"target":".row-select-checkbox","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.unselected"},2],
    ["-90",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","51"]]},{"pt":"Abrir o menu de operações de uma linha selecionada","en":"Open the operations menu of a selected row","es":"Abrir el menú de operaciones de una fila seleccionada","fr":"Ouvrir le menu d'opérations d'une ligne sélectionnée","it":"Aprire il menu operazioni di una riga selezionata","de":"Das Operationsmenü einer ausgewählten Zeile öffnen"},{"v":1,"milestone":{"on":["click"],"target":".btn-row-ops","match":"closest"},"demo":{"steps":[{"target":".btn-row-ops","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.menu"},3],
    ["-91",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","51"]]},{"pt":"Aplicar a operação em lote 'Remover Marcados' aos registos selecionados","en":"Apply the bulk operation 'Remove Checked' to the selected records","es":"Aplicar la operación en lote 'Eliminar Marcados' a los registros seleccionados","fr":"Appliquer l'opération en lot 'Retirer les Cochés' aux enregistrements sélectionnés","it":"Applicare l'operazione in blocco 'Rimuovi Selezionati' ai record selezionati","de":"Die Massenoperation 'Markierte entfernen' auf die ausgewählten Datensätze anwenden"},{"v":1,"milestone":{"on":["click"],"target":"[data-action=\"delete-selected\"]","match":"closest"},"demo":{"steps":[{"target":"[data-action=\"delete-selected\"]","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.removed"},4],
    ["-92",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","52"]]},{"pt":"Abrir o painel de vistas guardadas","en":"Open the saved views panel","es":"Abrir el panel de vistas guardadas","fr":"Ouvrir le panneau des vues sauvegardées","it":"Aprire il pannello viste salvate","de":"Das Panel gespeicherter Ansichten öffnen"},{"v":1,"milestone":{"on":["click"],"target":".btn-saved-views,[data-action=\"saved-views\"]","match":"closest"},"demo":{"steps":[{"target":".saved-panel, .btn-saved-views, [data-action=\"saved-views\"]","click":true},{"target":".btn-saved-views,[data-action=\"saved-views\"]","click":false}],"repeatable":true}},1],
    ["-93",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","52"]]},{"pt":"Guardar a configuração atual como nova vista","en":"Save the current configuration as a new view","es":"Guardar la configuración actual","fr":"Sauvegarder la configuration actuelle","it":"Salvare la configurazione attuale","de":"Die aktuelle Konfiguration speichern"},{"v":1,"milestone":{"on":["click"],"target":".btn-save-view","match":"closest"},"demo":{"steps":[{"target":".btn-save-view","click":false}],"repeatable":true}},2],
    ["-94",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","52"]]},{"pt":"Carregar uma vista previamente guardada","en":"Load a previously saved view","es":"Cargar una vista guardada","fr":"Charger une vue sauvegardée","it":"Caricare una vista salvata","de":"Eine gespeicherte Ansicht laden"},{"v":1,"milestone":{"on":["click"],"target":".saved-view-item","match":"closest"},"demo":{"steps":[{"target":".saved-view-item","click":false}],"repeatable":true}},3],
    ["-95",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","53"]]},{"pt":"Abrir o painel de pesquisa avançada","en":"Open the advanced search panel","es":"Abrir el panel de búsqueda avanzada","fr":"Ouvrir le panneau de recherche avancée","it":"Aprire il pannello di ricerca avanzata","de":"Das erweiterte Suchpanel öffnen"},{"v":1,"milestone":{"on":["click"],"target":"[data-action=\"advanced-search\"],.advanced-search-btn","match":"closest"},"demo":{"steps":[{"target":"[data-action=\"advanced-search\"], .advanced-search-btn","click":true},{"target":"[data-action=\"advanced-search\"],.advanced-search-btn","click":false}],"repeatable":true}},1],
    ["-96",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","53"]]},{"pt":"Adicionar um critério de pesquisa ao pipeline","en":"Add a search criterion to the pipeline","es":"Añadir un criterio de búsqueda","fr":"Ajouter un critère de recherche","it":"Aggiungere un criterio di ricerca","de":"Ein Suchkriterium hinzufügen"},{"v":1,"milestone":{"on":["click"],"target":".search-add-criterion,.btn-add-criterion","match":"closest"},"demo":{"steps":[{"target":".search-add-criterion, .btn-add-criterion","click":true},{"target":".search-add-criterion,.btn-add-criterion","click":false}],"repeatable":true}},2],
    ["-97",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","53"]]},{"pt":"Configurar o operador e o valor do critério","en":"Configure the operator and value","es":"Configurar operador y valor","fr":"Configurer l'opérateur et la valeur","it":"Configurare operatore e valore","de":"Operator und Wert konfigurieren"},{"v":1,"milestone":{"on":["change"],"target":".search-criterion select,.criterion-operator","match":"closest"},"demo":{"steps":[{"target":".search-criterion select,.criterion-operator","click":false}],"repeatable":true}},3],
    ["-98",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","53"]]},{"pt":"Executar a pesquisa e ver os resultados","en":"Execute the search and view results","es":"Ejecutar la búsqueda","fr":"Exécuter la recherche","it":"Eseguire la ricerca","de":"Die Suche ausführen"},{"v":1,"milestone":{"on":["click"],"target":".btn-search-execute,.search-submit","match":"closest"},"demo":{"steps":[{"target":".btn-search-execute, .search-submit","click":true},{"target":".btn-search-execute,.search-submit","click":false}],"repeatable":true}},4],
    ["-99",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","54"]]},{"pt":"Abrir o menu Acções e clicar em 'Aplicar Template' para abrir o diálogo com a lista de templates disponíveis","en":"Open the Actions menu and click 'Apply Template' to open the dialog listing available templates","es":"Abrir el menú Acciones y hacer clic en 'Aplicar Plantilla' para abrir el diálogo con las plantillas disponibles","fr":"Ouvrir le menu Actions et cliquer sur 'Appliquer le modèle' pour ouvrir la liste des modèles disponibles","it":"Aprire il menu Azioni e cliccare su 'Applica Template' per aprire l'elenco dei template disponibili","de":"Das Aktionen-Menü öffnen und auf 'Vorlage anwenden' klicken, um die Liste der verfügbaren Vorlagen zu öffnen"},{"v":1,"milestone":{"on":["click"],"target":".column-menu-item[data-action=\"template-apply\"]","match":"closest"},"demo":{"steps":[{"target":".column-menu-item[data-action=\"template-apply\"]","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.open"},1],
    ["-102",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","54"]]},{"pt":"Selecionar um template existente clicando no respetivo item da lista (a entrada fica destacada)","en":"Select an existing template by clicking its entry in the list (the row becomes highlighted)","es":"Seleccionar una plantilla existente haciendo clic en su entrada de la lista (la fila queda destacada)","fr":"Sélectionner un modèle existant en cliquant sur son entrée dans la liste (la ligne est mise en évidence)","it":"Selezionare un template esistente cliccando sulla sua voce nell'elenco (la riga viene evidenziata)","de":"Eine vorhandene Vorlage auswählen, indem ihr Eintrag in der Liste angeklickt wird (die Zeile wird hervorgehoben)"},{"v":1,"milestone":{"on":["click"],"target":".practice-template","match":"closest"},"demo":{"steps":[{"target":".practice-template","click":false}],"repeatable":true},"practice":true,"expected":"Luna · Nova"},2],
    ["-103",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","54"]]},{"pt":"Clicar no botão 'Aplicar' para copiar as linhas do template para a relação atual e popular automaticamente os dados","en":"Click the 'Apply' button to copy the template rows into the current relation and auto-populate the data","es":"Hacer clic en el botón 'Aplicar' para copiar las filas de la plantilla a la relación actual y rellenar los datos","fr":"Cliquer sur le bouton 'Appliquer' pour copier les lignes du modèle dans la relation actuelle et peupler les données","it":"Cliccare sul pulsante 'Applica' per copiare le righe del template nella relazione corrente e popolare i dati","de":"Auf 'Anwenden' klicken, um die Vorlagenzeilen in die aktuelle Relation zu kopieren und die Daten automatisch zu füllen"},{"v":1,"milestone":{"on":["click"],"target":".practice-apply","match":"closest"},"demo":{"steps":[{"target":".practice-apply","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.new_id"},3],
    ["-104",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","54"]]},{"pt":"Reabrir o menu Acções e selecionar 'Aplicar Template' outra vez para confirmar que o template permanece disponível para reutilização posterior","en":"Reopen the Actions menu and select 'Apply Template' again to confirm the template remains available for further reuse","es":"Volver a abrir el menú Acciones y seleccionar 'Aplicar Plantilla' otra vez para confirmar que la plantilla sigue disponible para reutilización","fr":"Rouvrir le menu Actions et sélectionner 'Appliquer le modèle' à nouveau pour confirmer que le modèle reste disponible pour une réutilisation","it":"Riaprire il menu Azioni e selezionare di nuovo 'Applica Template' per confermare che il template rimane disponibile per riutilizzo","de":"Das Aktionen-Menü erneut öffnen und 'Vorlage anwenden' nochmals auswählen, um zu bestätigen, dass die Vorlage weiterhin zur Wiederverwendung verfügbar ist"},{"v":1,"milestone":{"on":["click"],"target":".column-menu-item[data-action=\"template-apply\"]","match":"closest"},"demo":{"steps":[{"target":".column-menu-item[data-action=\"template-apply\"]","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.open"},4],
    ["-105",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","55"]]},{"pt":"Abrir o diálogo de importação de dados","en":"Open the data import dialog","es":"Abrir el diálogo de importación","fr":"Ouvrir le dialogue d'importation","it":"Aprire il dialogo di importazione","de":"Den Importdialog öffnen"},{"v":1,"milestone":{"on":["click"],"target":"[data-action=\"import\"],.import-btn,.column-menu-item[data-action=\"import\"]","match":"closest"},"demo":{"steps":[{"target":"[data-action=\"import\"],.import-btn,.column-menu-item[data-action=\"import\"]","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.open"},1],
    ["-106",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","55"]]},{"pt":"Escolha o ficheiro fictício treino.csv","en":"Choose the sample file treino.csv","es":"Elija el archivo de ejemplo treino.csv","fr":"Choisissez le fichier exemple treino.csv","it":"Scegli il file di esempio treino.csv","de":"Beispieldatei treino.csv auswählen"},{"v":1,"milestone":{"on":["change"],"target":".import-file-input","match":"closest"},"demo":{"steps":[{"target":".import-file-input","click":false}],"repeatable":true},"practice":true,"expected":"treino.csv"},2],
    ["-107",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","55"]]},{"pt":"Mapear as colunas do ficheiro para as da tabela","en":"Map file columns to table columns","es":"Mapear las columnas del archivo","fr":"Mapper les colonnes du fichier","it":"Mappare le colonne del file","de":"Dateispalten zuordnen"},{"v":1,"milestone":{"on":["change"],"target":".import-mapping-dest","match":"closest"},"demo":{"steps":[{"target":".import-mapping-dest","click":false}],"repeatable":true},"practice":true,"expected":"relation.structure.header_name"},3],
    ["-108",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","55"]]},{"pt":"Confirmar e executar a importação","en":"Confirm and execute the import","es":"Confirmar y ejecutar la importación","fr":"Confirmer et exécuter","it":"Confermare ed eseguire","de":"Bestätigen und importieren"},{"v":1,"milestone":{"on":["click"],"target":".btn-import-execute","match":"closest"},"demo":{"steps":[{"target":".btn-import-execute","click":false}],"repeatable":true},"practice":true,"expected":"relation.lessons.new_id"},4],
    ["-109",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","56"]]},{"pt":"Clicar no tab 'Estrutura' para abrir a vista","en":"Click the 'Structure' tab to open the view","es":"Hacer clic en 'Estructura'","fr":"Cliquer sur 'Structure'","it":"Cliccare su 'Struttura'","de":"Auf 'Struktur' klicken"},{"v":1,"milestone":{"on":["click"],"target":".view-tab[data-view=\"structure\"]","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"structure\"]","click":false}],"repeatable":true}},1],
    ["-110",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","56"]]},{"pt":"Explorar as colunas e tipos de dados da relação","en":"Explore the columns and data types","es":"Explorar las columnas y tipos de datos","fr":"Explorer les colonnes et types","it":"Esplorare colonne e tipi di dati","de":"Spalten und Datentypen erkunden"},{"v":1,"milestone":{"on":["click"],"target":".structure-column-item,.structure-list .structure-row","match":"closest"},"demo":{"steps":[{"target":".structure-column-item,.structure-list .structure-row","click":false}],"repeatable":true}},2],
    ["-111",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","56"]]},{"pt":"Clicar numa coluna para ver as suas propriedades","en":"Click a column to view its properties","es":"Hacer clic en una columna","fr":"Cliquer sur une colonne","it":"Cliccare su una colonna","de":"Auf eine Spalte klicken"},{"v":1,"milestone":{"on":["click"],"target":".structure-column-item,.structure-list .structure-row","match":"closest"},"demo":{"steps":[{"target":".structure-column-item","click":true},{"target":".structure-column-item,.structure-list .structure-row","click":false}],"repeatable":true}},3],
    ["-112",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","56"]]},{"pt":"Editar propriedades de uma coluna","en":"Edit column properties","es":"Editar propiedades de columna","fr":"Modifier les propriétés","it":"Modificare le proprietà","de":"Spalteneigenschaften bearbeiten"},{"v":1,"milestone":{"on":["click"],"target":".structure-edit-btn,.structure-column-item .btn-edit","match":"closest"},"demo":{"steps":[{"target":".structure-edit-btn, .structure-column-item .btn-edit","click":true},{"target":".structure-edit-btn,.structure-column-item .btn-edit","click":false}],"repeatable":true}},4],
    ["-113",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","57"]]},{"pt":"Aceder ao painel de administração","en":"Access the administration panel","es":"Acceder al panel de administración","fr":"Accéder au panneau d'administration","it":"Accedere al pannello di amministrazione","de":"Auf das Administrationspanel zugreifen"},{"v":1,"milestone":{"on":["click"],"target":"[data-testid=\"nav-administration\"] .nav-btn,[data-testid=\"nav-administration\"],[data-testid=\"menu-rbac\"]","match":"closest"},"demo":{"steps":[{"target":"[data-testid=\"nav-administration\"] .nav-btn, [data-testid=\"menu-rbac\"]","click":true},{"target":"[data-testid=\"nav-administration\"] .nav-btn,[data-testid=\"nav-administration\"],[data-testid=\"menu-rbac\"]","click":false}],"repeatable":true}},1],
    ["-114",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","57"]]},{"pt":"Abrir o painel de RBAC","en":"Open the RBAC panel","es":"Abrir el panel RBAC","fr":"Ouvrir le panneau RBAC","it":"Aprire il pannello RBAC","de":"Das RBAC-Panel öffnen"},{"v":1,"milestone":{"on":["click"],"target":"[data-testid=\"menu-rbac\"],[data-action=\"rbac\"]","match":"closest"},"demo":{"steps":[{"target":"[data-testid=\"menu-rbac\"], [data-action=\"rbac\"]","click":true},{"target":"[data-testid=\"menu-rbac\"],[data-action=\"rbac\"]","click":false}],"repeatable":true}},2],
    ["-115",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","57"]]},{"pt":"Visualizar a hierarquia de roles","en":"View the role hierarchy","es":"Visualizar la jerarquía de roles","fr":"Visualiser la hiérarchie des rôles","it":"Visualizzare la gerarchia dei ruoli","de":"Die Rollenhierarchie anzeigen"},{"v":1,"milestone":{"on":["click"],"target":".rbac-hierarchy,.role-tree,.role-tree-node","match":"closest"},"demo":{"steps":[{"target":".rbac-hierarchy,.role-tree,.role-tree-node","click":false}],"repeatable":true}},3],
    ["-116",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","57"]]},{"pt":"Explorar as permissões de um role","en":"Explore a role's permissions","es":"Explorar los permisos de un rol","fr":"Explorer les permissions d'un rôle","it":"Esplorare i permessi di un ruolo","de":"Rollenberechtigungen erkunden"},{"v":1,"milestone":{"on":["click"],"target":".rbac-permission-item,.role-permission","match":"closest"},"demo":{"steps":[{"target":".rbac-permission-item, .role-permission","click":true},{"target":".rbac-permission-item,.role-permission","click":false}],"repeatable":true}},4],
    ["-117",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","57"]]},{"pt":"Verificar as regras de separação de deveres","en":"Check separation of duties rules","es":"Verificar las reglas de separación","fr":"Vérifier les règles de séparation","it":"Verificare le regole di separazione","de":"Aufgabentrennung prüfen"},{"v":1,"milestone":{"on":["click"],"target":".sod-panel,.sod-rules,[data-action=\"sod\"]","match":"closest"},"demo":{"steps":[{"target":".sod-panel, .sod-rules, [data-action=\"sod\"]","click":true},{"target":".sod-panel,.sod-rules,[data-action=\"sod\"]","click":false}],"repeatable":true}},5],
    ["-118",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","58"]]},{"pt":"Aceder ao log de auditoria","en":"Access the audit log","es":"Acceder al registro de auditoría","fr":"Accéder au journal d'audit","it":"Accedere al registro di controllo","de":"Auf das Prüfprotokoll zugreifen"},{"v":1,"milestone":{"on":["click"],"target":"[data-testid=\"menu-audit-log\"],[data-action=\"audit\"]","match":"closest"},"demo":{"steps":[{"target":"[data-testid=\"menu-audit-log\"], [data-action=\"audit\"]","click":true},{"target":"[data-testid=\"menu-audit-log\"],[data-action=\"audit\"]","click":false}],"repeatable":true}},1],
    ["-119",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","58"]]},{"pt":"Filtrar o log por período de tempo","en":"Filter the log by time period","es":"Filtrar el registro por período","fr":"Filtrer le journal par période","it":"Filtrare il registro per periodo","de":"Das Protokoll nach Zeitraum filtern"},{"v":1,"milestone":{"on":["change","input"],"target":".audit-date-filter,.audit-filter input[type=\"date\"]","match":"closest"},"demo":{"steps":[{"target":".audit-date-filter,.audit-filter input[type=\"date\"]","click":false}],"repeatable":true}},2],
    ["-120",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","58"]]},{"pt":"Visualizar os detalhes de uma alteração","en":"View the details of a change","es":"Visualizar los detalles de un cambio","fr":"Visualiser les détails d'une modification","it":"Visualizzare i dettagli di una modifica","de":"Die Details einer Änderung anzeigen"},{"v":1,"milestone":{"on":["click"],"target":".audit-log-item,.audit-entry","match":"closest"},"demo":{"steps":[{"target":".audit-log-item, .audit-entry","click":true},{"target":".audit-log-item,.audit-entry","click":false}],"repeatable":true}},3],
    ["-121",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","58"]]},{"pt":"Exportar o log de auditoria","en":"Export the audit log","es":"Exportar el registro de auditoría","fr":"Exporter le journal d'audit","it":"Esportare il registro di controllo","de":"Das Prüfprotokoll exportieren"},{"v":1,"milestone":{"on":["click"],"target":".audit-export-btn,.btn-export-audit","match":"closest"},"demo":{"steps":[{"target":".audit-export-btn, .btn-export-audit","click":true},{"target":".audit-export-btn,.btn-export-audit","click":false}],"repeatable":true}},4],
    ["-122",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","59"]]},{"pt":"Abrir a vista de estrutura da relação","en":"Open the relation structure view","es":"Abrir la vista de estructura","fr":"Ouvrir la vue structure","it":"Aprire la vista struttura","de":"Die Strukturansicht öffnen"},{"v":1,"milestone":{"on":["click"],"target":".view-tab[data-view=\"structure\"]","match":"closest"},"demo":{"steps":[{"target":".view-tab[data-view=\"structure\"]","click":false}],"repeatable":true}},1],
    ["-123",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","59"]]},{"pt":"Localizar a secção de chaves candidatas","en":"Locate the candidate keys section","es":"Localizar la sección de claves","fr":"Localiser la section des clés","it":"Localizzare la sezione delle chiavi","de":"Den Schlüssel-Abschnitt finden"},{"v":1,"milestone":{"on":["click"],"target":".candidate-keys-section,.structure-keys,.candidate-key-item","match":"closest"},"demo":{"steps":[{"target":".candidate-keys-section,.structure-keys,.candidate-key-item","click":false}],"repeatable":true}},2],
    ["-124",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","59"]]},{"pt":"Definir uma restrição de unicidade numa coluna","en":"Define a uniqueness constraint on a column","es":"Definir una restricción de unicidad","fr":"Définir une contrainte d'unicité","it":"Definire un vincolo di unicità","de":"Eine Eindeutigkeitsbeschränkung definieren"},{"v":1,"milestone":{"on":["click"],"target":".btn-add-key,.add-constraint-btn","match":"closest"},"demo":{"steps":[{"target":".btn-add-key, .add-constraint-btn","click":true},{"target":".btn-add-key,.add-constraint-btn","click":false}],"repeatable":true}},3],
    ["-125",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","59"]]},{"pt":"Verificar a integridade dos dados existentes","en":"Verify the integrity of existing data","es":"Verificar la integridad de los datos","fr":"Vérifier l'intégrité des données","it":"Verificare l'integrità dei dati","de":"Die Datenintegrität prüfen"},{"v":1,"milestone":{"on":["click"],"target":".btn-validate-keys,.validate-integrity","match":"closest"},"demo":{"steps":[{"target":".btn-validate-keys, .validate-integrity","click":true},{"target":".btn-validate-keys,.validate-integrity","click":false}],"repeatable":true}},4]
  ]
};

INTERFACE_CLASS_ACTION_JSON.items.push(...sheetActions);

export const INTERFACE_CLASS_ACTION_USER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "interface_class_action_user",
  "title": {"pt":"Progresso de Ação por Utilizador","en":"User Interface Action Progress"},
  "_i18n_desc": {"pt":"Registo de início e conclusão de ações de aula por utilizador.","en":"Record of start and completion of class actions per user."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Username": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Utilizador",
        "en": "Username",
        "es": "Usuario",
        "fr": "Utilisateur",
        "it": "Utente",
        "de": "Benutzername"
      },
      "short_name": {
        "pt": "Utilizador",
        "en": "User"
      },
      "description": {
        "pt": "Nome do utilizador que realizou a ação.",
        "en": "Username of the user who performed the action."
      }
    },
    "Action": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Ação",
        "en": "Action",
        "es": "Acción",
        "fr": "Action",
        "it": "Azione",
        "de": "Aktion"
      },
      "short_name": {
        "pt": "Ação",
        "en": "Action"
      },
      "description": {
        "pt": "Ação de aula associada.",
        "en": "Associated class action."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "interface_class_action",
            "counterpart_association_att": "Class"
          }
        ]
      }
    },
    "StartDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data de Início",
        "en": "Start Date",
        "es": "Fecha Inicio",
        "fr": "Date Début",
        "it": "Data Inizio",
        "de": "Startdatum"
      },
      "short_name": {
        "pt": "Início",
        "en": "Start"
      },
      "description": {
        "pt": "Data e hora de início da ação.",
        "en": "Start date and time of the action."
      }
    },
    "Completed": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Concluída",
        "en": "Completed",
        "es": "Completada",
        "fr": "Terminée",
        "it": "Completata",
        "de": "Abgeschlossen"
      },
      "short_name": {
        "pt": "Concluída",
        "en": "Done"
      },
      "description": {
        "pt": "Indica se a ação foi concluída.",
        "en": "Indicates whether the action was completed."
      }
    },
    "CompletedDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data de Conclusão",
        "en": "Completed Date",
        "es": "Fecha Conclusión",
        "fr": "Date Fin",
        "it": "Data Completamento",
        "de": "Abschlussdatum"
      },
      "short_name": {
        "pt": "Conclusão",
        "en": "End"
      },
      "description": {
        "pt": "Data e hora de conclusão da ação.",
        "en": "Completion date and time of the action."
      }
    }
  },
  "options": {},
  "rel_options": {
    "editable": true,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": false,
    "single_item_mode": "dialog",
    "label_field_top_down": true,
    "OnDoubleClickAction": "view"
  },
  "items": []
};

export const INTERFACE_CLASS_USER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "interface_class_user",
  "title": {"pt":"Progresso de Aula por Utilizador","en":"User Interface Class Progress"},
  "_i18n_desc": {"pt":"Registo de início e conclusão de aulas de interface por utilizador.","en":"Record of start and completion of interface classes per user."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Username": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Utilizador",
        "en": "Username",
        "es": "Usuario",
        "fr": "Utilisateur",
        "it": "Utente",
        "de": "Benutzername"
      },
      "short_name": {
        "pt": "Utilizador",
        "en": "User"
      },
      "description": {
        "pt": "Nome do utilizador que realizou a aula.",
        "en": "Username of the user who took the class."
      }
    },
    "Class": {
      "attribute_kind": [
        "association"
      ],
      "name": {
        "pt": "Aula",
        "en": "Class",
        "es": "Clase",
        "fr": "Cours",
        "it": "Classe",
        "de": "Klasse"
      },
      "short_name": {
        "pt": "Aula",
        "en": "Class"
      },
      "description": {
        "pt": "Aula de interface associada.",
        "en": "Associated interface class."
      },
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "interface_class",
            "counterpart_association_att": "childs"
          }
        ],
        "counterpart_display_atts": [
          "Topic"
        ]
      }
    },
    "StartDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data de Início",
        "en": "Start Date",
        "es": "Fecha Inicio",
        "fr": "Date Début",
        "it": "Data Inizio",
        "de": "Startdatum"
      },
      "short_name": {
        "pt": "Início",
        "en": "Start"
      },
      "description": {
        "pt": "Data e hora de início da aula.",
        "en": "Start date and time of the class."
      }
    },
    "Completed": {
      "attribute_kind": [
        "boolean"
      ],
      "name": {
        "pt": "Concluída",
        "en": "Completed",
        "es": "Completada",
        "fr": "Terminée",
        "it": "Completata",
        "de": "Abgeschlossen"
      },
      "short_name": {
        "pt": "Concluída",
        "en": "Done"
      },
      "description": {
        "pt": "Indica se a aula foi concluída.",
        "en": "Indicates whether the class was completed."
      }
    },
    "CompletedDate": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data de Conclusão",
        "en": "Completed Date",
        "es": "Fecha Conclusión",
        "fr": "Date Fin",
        "it": "Data Completamento",
        "de": "Abschlussdatum"
      },
      "short_name": {
        "pt": "Conclusão",
        "en": "End"
      },
      "description": {
        "pt": "Data e hora de conclusão da aula.",
        "en": "Completion date and time of the class."
      }
    }
  },
  "options": {},
  "rel_options": {
    "editable": true,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": false,
    "single_item_mode": "dialog",
    "label_field_top_down": true,
    "OnDoubleClickAction": "view"
  },
  "items": []
};

export const FEEDBACK_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "feedback",
  "title": {"pt":"Feedback","en":"Feedback"},
  "_i18n_desc": {"pt":"Mensagens de feedback submetidas pelos utilizadores com tipo, contexto e estado.","en":"Feedback messages submitted by users with type, context, and status."},
  "columns": {
    "ID": {
      "attribute_kind": [
        "id"
      ],
      "name": {
        "pt": "ID",
        "en": "ID"
      },
      "description": {
        "pt": "Identificador único do registo.",
        "en": "Unique record identifier."
      }
    },
    "Username": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Utilizador",
        "en": "Username",
        "es": "Usuario",
        "fr": "Utilisateur",
        "it": "Utente",
        "de": "Benutzername"
      },
      "short_name": {
        "pt": "Utilizador",
        "en": "User"
      },
      "description": {
        "pt": "Utilizador que submeteu o feedback.",
        "en": "User who submitted the feedback."
      }
    },
    "DateTime": {
      "attribute_kind": [
        "datetime"
      ],
      "name": {
        "pt": "Data/Hora",
        "en": "Date/Time",
        "es": "Fecha/Hora",
        "fr": "Date/Heure",
        "it": "Data/Ora",
        "de": "Datum/Uhrzeit"
      },
      "short_name": {
        "pt": "Data/Hora",
        "en": "Date/Time"
      },
      "description": {
        "pt": "Data e hora de submissão do feedback.",
        "en": "Date and time the feedback was submitted."
      }
    },
    "Content": {
      "attribute_kind": [
        "textarea"
      ],
      "name": {
        "pt": "Conteúdo",
        "en": "Content",
        "es": "Contenido",
        "fr": "Contenu",
        "it": "Contenuto",
        "de": "Inhalt"
      },
      "short_name": {
        "pt": "Conteúdo",
        "en": "Content",
        "es": "Contenido",
        "fr": "Contenu",
        "it": "Contenuto",
        "de": "Inhalt"
      },
      "description": {
        "pt": "Texto detalhado do feedback submetido.",
        "en": "Detailed text of the submitted feedback."
      }
    },
    "Type": {
      "attribute_kind": [
        "select"
      ],
      "name": {
        "pt": "Tipo",
        "en": "Type",
        "es": "Tipo",
        "fr": "Type",
        "it": "Tipo",
        "de": "Typ"
      },
      "short_name": {
        "pt": "Tipo",
        "en": "Type",
        "es": "Tipo",
        "fr": "Type",
        "it": "Tipo",
        "de": "Typ"
      },
      "description": {
        "pt": "Categoria do feedback (erro, sugestão, questão, etc.).",
        "en": "Feedback category (bug, suggestion, question, etc.)."
      }
    },
    "Context": {
      "attribute_kind": [
        "string"
      ],
      "name": {
        "pt": "Contexto",
        "en": "Context",
        "es": "Contexto",
        "fr": "Contexte",
        "it": "Contesto",
        "de": "Kontext"
      },
      "short_name": {
        "pt": "Contexto",
        "en": "Context"
      },
      "description": {
        "pt": "Página ou funcionalidade de origem do feedback.",
        "en": "Originating page or feature of the feedback."
      }
    },
    "State": {
      "attribute_kind": [
        "select"
      ],
      "name": {
        "pt": "Estado",
        "en": "State",
        "es": "Estado",
        "fr": "État",
        "it": "Stato",
        "de": "Status"
      },
      "short_name": {
        "pt": "Estado",
        "en": "State",
        "es": "Estado",
        "fr": "État",
        "it": "Stato",
        "de": "Status"
      },
      "description": {
        "pt": "Estado atual de tratamento do feedback.",
        "en": "Current processing state of the feedback."
      }
    }
  },
  "options": {
    "Type": [
      { "error": { "pt": "Erro", "en": "Error", "es": "Error", "fr": "Erreur", "it": "Errore", "de": "Fehler" } },
      { "display_issue": { "pt": "Falha de Apresentação", "en": "Display Issue", "es": "Fallo de Presentación", "fr": "Problème d'Affichage", "it": "Problema di Visualizzazione", "de": "Anzeigefehler" } },
      { "malfunction": { "pt": "Falha de Funcionamento", "en": "Malfunction", "es": "Fallo de Funcionamiento", "fr": "Dysfonctionnement", "it": "Malfunzionamento", "de": "Fehlfunktion" } },
      { "improvement": { "pt": "Sugestão de Melhoria", "en": "Improvement Suggestion", "es": "Sugerencia de Mejora", "fr": "Suggestion d'Amélioration", "it": "Suggerimento di Miglioramento", "de": "Verbesserungsvorschlag" } },
      { "praise": { "pt": "Elogio", "en": "Praise", "es": "Elogio", "fr": "Éloge", "it": "Elogio", "de": "Lob" } }
    ],
    "State": [
      { "new": { "pt": "Novo", "en": "New", "es": "Nuevo", "fr": "Nouveau", "it": "Nuovo", "de": "Neu" } },
      { "triaged": { "pt": "Triado", "en": "Triaged", "es": "Clasificado", "fr": "Trié", "it": "Valutato", "de": "Gesichtet" } },
      { "resolved": { "pt": "Resolvido", "en": "Resolved", "es": "Resuelto", "fr": "Résolu", "it": "Risolto", "de": "Gelöst" } },
      { "dismissed": { "pt": "Descartado", "en": "Dismissed", "es": "Descartado", "fr": "Rejeté", "it": "Scartato", "de": "Verworfen" } }
    ]
  },
  "rel_options": {
    "editable": true,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": false,
    "single_item_mode": "dialog",
    "label_field_top_down": true,
    "OnDoubleClickAction": "view"
  },
  "items": []
};

export const ENTITIES_AS_JSON = [
  PRODUCTS_JSON,
  CATEGORIES_JSON,
  STOCKS_JSON,
  PRICELISTS_JSON,
  USERS_JSON,
  AUDITLOG_JSON,
  COMPANY_TYPES_JSON,
  ALL_STOCKS_JSON,
  DISTRIBUTOR_JSON,
  ADMIN_DATA_MANAGEMENT_JSON,
  USER_PREFERENCES_JSON,
  TEXT_OPTIONS_JSON,
  COLOR_OPTIONS_JSON,
  MENUS_JSON,
  ROLES_JSON,
  ACTORS_JSON,
  PERMISSIONS_JSON,
  STOCK_IMPORTS_STATES_DETAILS_JSON,
  STOCK_IMPORTS_STATES_JSON,
  STOCK_IMPORTS_TYPES_JSON,
  STOCK_IMPORTS_DETAILS_JSON,
  STOCK_IMPORT_JSON,
  STOCK_WAREHOUSE_JSON,
  STOCK_HISTORIC_INVENTORY_DETAIL_JSON,
  STOCK_HISTORIC_INVENTORY_JSON,
  STOCK_INVENTORY_DETAIL_JSON,
  STOCK_INVENTORY_JSON,
  CATALOG_PRODUCT_CONVERSIONS_JSON,
  PRODUCT_CATALOG_JSON,
  PRICELIST_PARTNER_JSON,
  PRICELIST_PRODUCTS_JSON,
  ALL_PRICELISTS_JSON,
  PRODUCT_BRANDS_JSON,
  PRODUCT_SPECIES_JSON,
  PRODUCT_FAMILIES_JSON,
  PRODUCT_CATEGORY_JSON,
  ALL_PRODUCTS_JSON,
  ALL_COMPANIES_JSON,
  INTERFACE_CLASS_JSON,
  INTERFACE_CLASS_ACTION_JSON,
  INTERFACE_CLASS_ACTION_USER_JSON,
  INTERFACE_CLASS_USER_JSON,
  FEEDBACK_JSON
];
