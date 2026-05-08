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
  "columns": {
    "id": "id",
    "external_ref": "string",
    "name": "string",
    "brand": "string",
    "subbrand": "string",
    "ean": "string",
    "min_stock": "int",
    "order": "int",
    "category": "string",
    "main_category": {
      "attribute_kind": ["association"],
      "name": "Main Category",
      "short_name": "Category Link",
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [{"counterpart_entity": "category", "counterpart_association_att": "linked_products"}]
      }
    },
    "related_products": {
      "attribute_kind": ["association"],
      "name": "Related Products",
      "short_name": "Related",
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [{"counterpart_entity": "product", "counterpart_association_att": "related_products"}]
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
  "columns": {
    "id": "id",
    "external_ref": "string",
    "name": "string",
    "linked_products": {
      "attribute_kind": ["association"],
      "name": "Linked Products",
      "short_name": "Products",
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [{"counterpart_entity": "product", "counterpart_association_att": "main_category"}]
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
  "columns": {
    "id": "id",
    "stock_date": "date",
    "distributor_id": "string",
    "distributor_name": "string",
    "postal_code": "string",
    "dist_wharehouse_id": "string",
    "wharehouse_name": "string",
    "postal_code_wharehouse": "string",
    "product_code": "string",
    "product_name": "string",
    "available_stock": "int",
    "blocked_stock": "int",
    "batch": "string",
    "batch_expiration_date": "date",
    "category": "string"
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
  "columns": {
    "id": "id",
    "start_date": "date",
    "end_date": "date",
    "pl_name": "string",
    "product_id": "string",
    "price": "float"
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
  "columns": {
    "ID": "id",
    "IntegrationID": "string",
    "UserName": "string",
    "Password": "string",
    "Name": "string",
    "Email": "string",
    "Phone": "string",
    "Active": "boolean",
    "LastLogin": "datetime",
    "Locale": "string",
    "PasswordDate": "datetime",
    "PasswordExpired": "boolean",
    "IsExternal": "boolean",
    "ExternalUser": "string",
    "Notes": "textarea",
    "UserCode": "string",
    "HasMFA": "boolean",
    "MFAKey": "string",
    "FailedAttempts": "int",
    "FailedAttemptDate": "datetime",
    "InterfaceLevel": { attribute_kind: ['select'], options: { 0: [{ 0: { pt: 'Novato', en: 'Novice', es: 'Novato', fr: 'Novice', it: 'Principiante', de: 'Anfänger' } }], 5: [{ 5: { pt: 'Intermédio', en: 'Intermediate', es: 'Intermedio', fr: 'Intermédiaire', it: 'Intermedio', de: 'Fortgeschritten' } }], 10: [{ 10: { pt: 'Avançado', en: 'Advanced', es: 'Avanzado', fr: 'Avancé', it: 'Avanzato', de: 'Experte' } }] } },
    "InterfaceScore": { attribute_kind: ['number'], default_value: 0 }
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
  "columns": {
    "ID": "id",
    "CompanyID": "string",
    "UserID": "string",
    "Date": "datetime",
    "Context": "string",
    "Action": "string",
    "EndDate": "datetime",
    "Error": "textarea"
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
  "columns": {
    "ID": "id",
    "Name": "string",
    "references": {
      "attribute_kind": ["association"],
      "name": "References",
      "short_name": "Refs",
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
  "columns": {
    "id": "id",
    "stock_date": "date",
    "distributor_id": "string",
    "distributor_name": "string",
    "postal_code": "string",
    "dist_wharehouse_id": "string",
    "wharehouse_name": "string",
    "postal_code_wharehouse": "string",
    "product_code": "string",
    "product_name": "string",
    "available_stock": "int",
    "blocked_stock": "int",
    "batch": "string",
    "batch_expiration_date": "date",
    "category": "string"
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
  "columns": {
    "ID": "id",
    "Name": "string",
    "InternalID": "string",
    "Street": "string",
    "City": "string",
    "PostalCode": "string",
    "Country": "string",
    "TaxNumber": "string",
    "GLNCode": "string",
    "Inactive": "boolean",
    "IntegrationCode": "string",
    "CompanyTypeID": "int",
    "StateID": "int",
    "LastUpdated": "datetime"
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
  "columns": {
    "ID": "id",
    "ClientCompanyID": {
      "attribute_kind": ["association"],
      "name": "Pertence a",
      "short_name": "Dono",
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
    "DataType": "int",
    "StartDate": "datetime",
    "OriginalLoadID": "string",
    "Source": "int",
    "EDITableID": "int",
    "HistoryID": "int",
    "FileName": "string",
    "NumberOfLines": "int"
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
  "columns": {
    "id": "id",
    "avatar": "file",
    "title": "select",
    "first_name": "string",
    "last_name": "string",
    "short_name": "string",
    "full_name": "string",
    "suffix": "select",
    "gender": "select",
    "gender_abbrev": "select",
    "company_name": "string",
    "department": "select",
    "job_title": "string",
    "duns_number": { "attribute_kind": ["text"], "name": "DUNS Number", "validation_regex": "^\\d{9}$" },
    "ein": { "attribute_kind": ["text"], "name": "EIN", "validation_regex": "^\\d{2}-\\d{7}$" },
    "ssn": { "attribute_kind": ["text"], "name": "SSN", "validation_regex": "^\\d{3}-\\d{2}-\\d{4}$" },
    "preferred_language": "select",
    "buzzword": "string",
    "catch_phrase": "string",
    "slogan": "string"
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
  "columns": {
    "ID": "id",
    "name": "string",
    "key": "string",
    "value": {
      "attribute_kind": ["object"],
      "name": { "pt": "Valor", "en": "Value", "es": "Valor", "fr": "Valeur", "it": "Valore", "de": "Wert" },
      "object": { "key_mode": "fixed", "keys": ["pt", "en", "es", "fr", "it", "de"] }
    },
    "description": {
      "attribute_kind": ["object"],
      "name": { "pt": "Descrição", "en": "Description", "es": "Descripción", "fr": "Description", "it": "Descrizione", "de": "Beschreibung" },
      "object": { "key_mode": "fixed", "keys": ["pt", "en", "es", "fr", "it", "de"] }
    },
    "order": "int",
    "active": "boolean"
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
  "columns": {
    "ID": "id",
    "name": "string",
    "key": "string",
    "value": {
      "attribute_kind": ["object"],
      "name": { "pt": "Valor", "en": "Value", "es": "Valor", "fr": "Valeur", "it": "Valore", "de": "Wert" },
      "object": { "key_mode": "fixed", "keys": ["pt", "en", "es", "fr", "it", "de"] }
    },
    "color": "color",
    "description": {
      "attribute_kind": ["object"],
      "name": { "pt": "Descrição", "en": "Description", "es": "Descripción", "fr": "Description", "it": "Descrizione", "de": "Beschreibung" },
      "object": { "key_mode": "fixed", "keys": ["pt", "en", "es", "fr", "it", "de"] }
    },
    "order": "int",
    "active": "boolean"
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
  columns: {
    ID: 'id',
    text: { attribute_kind: ['object'], description: 'Menu item label', mandatory: true },
    parent: 'string',
    icon: 'string',
    code_ref: 'string',
    order: 'int',
    visible: 'boolean',
    render_mode: { attribute_kind: ['select'], options: { horizontal: [{ horizontal: { pt: 'Horizontal', en: 'Horizontal', es: 'Horizontal', fr: 'Horizontal', it: 'Orizzontale', de: 'Horizontal' } }], vertical: [{ vertical: { pt: 'Vertical', en: 'Vertical', es: 'Vertical', fr: 'Vertical', it: 'Verticale', de: 'Vertikal' } }] } },
    separator_before: 'boolean',
    shortcut: 'string',
    tooltip: { attribute_kind: ['object'], description: 'Hover tooltip' },
    required_roles: 'string',
    css_class: 'string'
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
  columns: {
    ID: 'id',
    role_name: { attribute_kind: ['object'], description: 'Role name (i18n)', mandatory: true },
    description: { attribute_kind: ['object'], description: 'Role description (i18n)' },
    parent: 'string',
    priority: 'int',
    active: 'boolean',
    mutually_exclusive_with: 'string',
    max_members: 'int'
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
  columns: {
    ID: 'id',
    name: { attribute_kind: ['object'], description: 'Actor name (i18n)', mandatory: true },
    description: { attribute_kind: ['object'] },
    usernames: 'string',
    actor_role: 'string',
    active: 'boolean',
    email: 'email',
    avatar: 'url'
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
  columns: {
    ID: 'id',
    role: 'string',
    resource_type: { attribute_kind: ['select'], options: { relation: [{relation:{pt:'Relação',en:'Relation',es:'Relación',fr:'Relation',it:'Relazione',de:'Relation'}}], column: [{column:{pt:'Coluna',en:'Column',es:'Columna',fr:'Colonne',it:'Colonna',de:'Spalte'}}], view: [{view:{pt:'Vista',en:'View',es:'Vista',fr:'Vue',it:'Vista',de:'Ansicht'}}], menu: [{menu:{pt:'Menu',en:'Menu',es:'Menú',fr:'Menu',it:'Menu',de:'Menü'}}], action: [{action:{pt:'Ação',en:'Action',es:'Acción',fr:'Action',it:'Azione',de:'Aktion'}}] } },
    resource_id: 'string',
    action: { attribute_kind: ['select'], options: { create: [{create:{pt:'Criar',en:'Create',es:'Crear',fr:'Créer',it:'Creare',de:'Erstellen'}}], read: [{read:{pt:'Ler',en:'Read',es:'Leer',fr:'Lire',it:'Leggere',de:'Lesen'}}], update: [{update:{pt:'Atualizar',en:'Update',es:'Actualizar',fr:'Mettre à jour',it:'Aggiornare',de:'Aktualisieren'}}], delete_action: [{delete_action:{pt:'Eliminar',en:'Delete',es:'Eliminar',fr:'Supprimer',it:'Eliminare',de:'Löschen'}}], execute: [{execute:{pt:'Executar',en:'Execute',es:'Ejecutar',fr:'Exécuter',it:'Eseguire',de:'Ausführen'}}], admin: [{admin:{pt:'Administrar',en:'Admin',es:'Administrar',fr:'Administrer',it:'Amministrare',de:'Verwalten'}}] } },
    effect: { attribute_kind: ['select'], options: { allow: [{allow:{pt:'Permitir',en:'Allow',es:'Permitir',fr:'Autoriser',it:'Consentire',de:'Erlauben'}}], deny: [{deny:{pt:'Negar',en:'Deny',es:'Denegar',fr:'Refuser',it:'Negare',de:'Verweigern'}}] } },
    description: 'string'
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
  "columns": {
    "ID": "id",
    "Name": "string"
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
  "columns": {
    "ID": "id",
    "Name": "string"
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
  "columns": {
    "ID": "id",
    "Name": "string",
    "RoleID": "int",
    "ServiceProvider": "int",
    "Active": "boolean",
    "Template": "string"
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
  "columns": {
    "ID": "id",
    "ImportationID": "int",
    "LineNumber": "int",
    "StateID": "int",
    "MessageResult": "string"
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
  "columns": {
    "ID": "id",
    "OwnerID": {
      "attribute_kind": ["association"],
      "name": "Pertence a",
      "short_name": "Dono",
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
    "TypeID": "int",
    "StateID": "int",
    "OriginalFileName": "string",
    "ServerFilePath": "string",
    "CreationDate": "datetime",
    "CreationUserID": "int",
    "ProcessedDate": "string",
    "MessageResult": "textarea",
    "ProfileID": "int",
    "CompanyID": "int",
    "StartDate": "datetime",
    "EndDate": "datetime",
    "ComplexFileDetailID": "int",
    "ResultServerFilePath": "textarea"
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
  "columns": {
    "ID": "id",
    "IdentifierGLNCode": "string",
    "IdentifierPostalCode": "string",
    "Name": "string",
    "AddressCity": "string",
    "AddressCountryCode": "string",
    "AddressPostalCode": "string",
    "AddressStreet": "string"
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
  "columns": {
    "ID": "id",
    "InventoryReportID": "int",
    "LineNumber": "int",
    "StandardProductCode": "string",
    "BuyersProductCode": "string",
    "SuppliersProductCode": "string",
    "ProductDescription": "string",
    "AvailableQuantityValue": "float",
    "AvailableQuantityUOMCoded": "string",
    "BlockedQuantityValue": "float",
    "BlockedQuantityUOMCoded": "string",
    "BatchNumber": "string",
    "BatchExpiryDate": "date",
    "ProductID": "int",
    "TotalQuantityValue": "float",
    "BatchLatestExpiryDate": "date",
    "CalculatedTotalValue": "float",
    "NetUnitPrice": "float",
    "WareHouseIdentifierGLNCode": "string",
    "WareHouseIdentifierPostalCode": "string",
    "WareHouseName": "string",
    "WareHouseAddressCity": "string",
    "WareHouseAddressCountryCode": "string",
    "WareHouseAddressPostalCode": "string",
    "WareHouseAddressStreet": "string"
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
  "columns": {
    "ID": "id",
    "MessageID": "int",
    "MessageDate": "datetime",
    "MessageSender": "string",
    "MessageReceiver": "string",
    "InventoryReportNumber": "string",
    "InventoryReportDate": "date",
    "AgentGLNCode": "string",
    "AgentPostalCode": "string",
    "AgentName": "string",
    "AgentAddressStreet": "string",
    "AgentAddressCity": "string",
    "AgentAddressPostalCode": "string",
    "AgentAddressCountryCode": "string",
    "NumberOfLines": "int",
    "ImportDate": "datetime",
    "SuplierGLNCode": "string",
    "SupplierName": "string",
    "InventoryReportYear": "string",
    "InventoryReportMonth": "string",
    "AgentID": "int",
    "SupplierID": "int"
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
  "columns": {
    "ID": "id",
    "RAWInventoryReportID": "int",
    "LineNumber": "int",
    "StandardProductCode": "string",
    "BuyersProductCode": "string",
    "SuppliersProductCode": "string",
    "ProductDescription": "string",
    "AvailableQuantityValue": "float",
    "AvailableQuantityUOMCoded": "string",
    "BlockedQuantityValue": "float",
    "BlockedQuantityUOMCoded": "string",
    "BatchNumber": "string",
    "BatchExpiryDate": "date",
    "ErrorDescription": "textarea",
    "ErrorCode": "int",
    "StateID": "int",
    "HistoryID": "int",
    "WareHouseIdentifierGLNCode": "string",
    "WareHouseIdentifierPostalCode": "string",
    "WareHouseName": "string",
    "WareHouseAddressCity": "string",
    "WareHouseAddressCountryCode": "string",
    "WareHouseAddressPostalCode": "string",
    "WareHouseAddressStreet": "string"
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
  "columns": {
    "ID": "id",
    "MessageID": "int",
    "MessageDate": "datetime",
    "MessageSender": "string",
    "MessageReceiver": "string",
    "InventoryReportNumber": "string",
    "InventoryReportDate": "date",
    "AgentGLNCode": "string",
    "AgentPostalCode": "string",
    "AgentName": "string",
    "AgentAddressStreet": "string",
    "AgentAddressCity": "string",
    "AgentAddressPostalCode": "string",
    "AgentAddressCountryCode": "string",
    "NumberOfLines": "int",
    "ErrorDescription": "textarea",
    "ErrorCode": "int",
    "ImportDate": "datetime",
    "SuplierGLNCode": "string",
    "SupplierName": "string",
    "InventoryReportYear": "string",
    "InventoryReportMonth": "string",
    "StateID": "int"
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
  "columns": {
    "ID": "id",
    "CatalogProductID": "int",
    "ProductConversion": "float",
    "PartnerID": {
      "attribute_kind": ["association"],
      "name": "Pertence a",
      "short_name": "Dono",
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
    "ClientProductID": "string",
    "Updated": "boolean",
    "StartDate": "datetime",
    "EndDate": "datetime"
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
  "columns": {
    "ID": "id",
    "Name": "string",
    "OwnerID": {
      "attribute_kind": ["association"],
      "name": "Pertence a",
      "short_name": "Dono",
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
    "BeginDate": "date",
    "EndDate": "date",
    "IntegrationID": "string",
    "LastUpdated": "datetime"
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
  "columns": {
    "ID": "id",
    "PriceListID": "int",
    "PartnerID": {
      "attribute_kind": ["association"],
      "name": "Pertence a",
      "short_name": "Dono",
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
  "columns": {
    "ID": "id",
    "PriceListID": "int",
    "ProductID": "int",
    "NetUnitPrice": "float",
    "LastUpdated": "datetime",
    "Discount": "float"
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
  "columns": {
    "ID": "id",
    "OwnerID": {
      "attribute_kind": ["association"],
      "name": "Pertence a",
      "short_name": "Dono",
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
    "Name": "string",
    "BeginDate": "date",
    "EndDate": "date",
    "IntegrationID": "string",
    "DefaultPriceList": "boolean"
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
  "columns": {
    "ID": "id",
    "Name": "string",
    "parent": {
      "attribute_kind": [
        "association"
      ],
      "name": "Pai",
      "short_name": "Pai",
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
      "name": "Filhos",
      "visible": false,
      "short_name": "Filhos",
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
    "Url": "string",
    "IntegrationID": "string",
    "OwnerID": {
      "attribute_kind": [
        "association"
      ],
      "name": "Pertence a",
      "short_name": "Dono",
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
  "columns": {
    "ID": "id",
    "Name": "string",
    "OwnerID": {
      "attribute_kind": ["association"],
      "name": "Pertence a",
      "short_name": "Dono",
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
    "IntegrationID": "string"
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
  "columns": {
    "ID": "id",
    "Name": "string",
    "parent": {
      "attribute_kind": ["association"],
      "name": "Pai",
      "short_name": "Pai",
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company_product_family",
            "counterpart_association_att": "childs",
            "counterpart_display_atts": ["Name"]
          }
        ]
      }
    },
    "childs": {
      "attribute_kind": ["association"],
      "name": "Filhos",
      "visible": false,
      "short_name": "Filhos",
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 0,
        "counterparts": [
          {
            "counterpart_entity": "company_product_family",
            "counterpart_association_att": "parent",
            "counterpart_display_atts": ["Name"]
          }
        ]
      }
    },
    "Level": "int",
    "IntegrationID": "string",
    "OwnerID": {
      "attribute_kind": ["association"],
      "name": "Pertence a",
      "short_name": "Dono",
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "company",
            "counterpart_association_att": "Ownership",
            "counterpart_display_atts": ["Name"]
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
  "columns": {
    "id": "id",
    "external_ref": "string",
    "name": "string",
    "parent": {
          "attribute_kind": [
                "association"
          ],
          "name": "Pai",
          "short_name": "Pai",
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
          "name": "Filhos",
          "visible": false,
          "short_name": "Filhos",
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
  "columns": {
    "ID": "id",
    "OwnerID": {
      "attribute_kind": ["association"],
      "name": "Pertence a",
      "short_name": "Dono",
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
    "IntegrationID": "string",
    "StandardCode": "string",
    "Name": "string",
    "ProductCategoryID": "int",
    "NetUnitPrice": "float",
    "Notes": "textarea",
    "UOMCode": "string",
    "VATRate": "float",
    "MinimumQuantity": "float",
    "QuantityIncrement": "float",
    "PackSize": "int",
    "ShortName": "string",
    "Presentation": "string",
    "LastUpdated": "datetime",
    "IsActive": "boolean",
    "IsDeprecated": "boolean",
    "ProductFamilyID": "int",
    "ProductSpecieID": "int",
    "ProductBrandID": "int",
    "GLNCode": "string",
    "Countries": "string",
    "IsSeasonItem": "boolean",
    "IsPromotionItem": "boolean",
    "PromotionType": "string",
    "NoPromotionIGTIN": "string",
    "CurrencyCode": "string",
    "StartAvailabilityDate": "date",
    "EndAvailabilityDate": "date",
    "IsBuy": "boolean",
    "IsSale": "boolean",
    "NetUnitBuyPrice": "float",
    "BuyCurrencyCode": "string",
    "VatID": "string",
    "VatExemptReasonID": "string",
    "MinimumStockQuantity": "float",
    "MaximumStockQuantity": "float",
    "InfoHTML": "string",
    "Doses": "int"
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
  "columns": {
    "ID": "id",
    "Name": "string",
    "InternalID": "string",
    "Street": "string",
    "City": "string",
    "PostalCode": "string",
    "Country": "string",
    "TaxNumber": "string",
    "GLNCode": "string",
    "Inactive": "boolean",
    "IntegrationCode": "string",
    "LookupCompanyType": {
      "attribute_kind": ["lookup"],
      "name": ">Company Type",
      "short_name": "CType",
      "lookup": {
        "path": "CompanyTypeID.Name",
        "editable": true
      }
    },
    "CompanyTypeID": {
      "attribute_kind": ["association"],
      "name": "Company Type",
      "short_name": "Type",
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
      "attribute_kind": ["lookup"],
      "name": "Nome do Tipo",
      "short_name": "Tipo",
      "lookup": {
        "path": "CompanyTypeID.Name",
        "editable": true
      }
    },
    "StateID": "int",
    "LastUpdated": "datetime",
    "Ownership": {
      "attribute_kind": ["association"],
      "name": "Dono de",
      "short_name": "Dono",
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
  "columns": {
    "ID": "id",
    "Topic": {
      "attribute_kind": ["object"],
      "name": { "pt": "Tópico", "en": "Topic", "es": "Tema", "fr": "Sujet", "it": "Argomento", "de": "Thema" },
      "short_name": { "pt": "Tópico", "en": "Topic", "es": "Tema", "fr": "Sujet", "it": "Argomento", "de": "Thema" }
    },
    "Level": {
      "attribute_kind": ["select"],
      "name": { "pt": "Nível", "en": "Level", "es": "Nivel", "fr": "Niveau", "it": "Livello", "de": "Stufe" },
      "short_name": { "pt": "Nível", "en": "Level", "es": "Nivel", "fr": "Niveau", "it": "Livello", "de": "Stufe" }
    },
    "parent": {
      "attribute_kind": ["association"],
      "name": { "pt": "Pai", "en": "Parent", "es": "Padre", "fr": "Parent", "it": "Genitore", "de": "Elternteil" },
      "short_name": "Parent",
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [{"counterpart_entity": "interface_class", "counterpart_association_att": "childs"}],
        "counterpart_display_atts": ["Topic"]
      }
    },
    "childs": {
      "attribute_kind": ["association"],
      "name": "Children",
      "short_name": "Children",
      "hidden": true,
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [{"counterpart_entity": "interface_class", "counterpart_association_att": "parent"}]
      }
    },
    "Order": {
      "attribute_kind": ["int"],
      "name": { "pt": "Ordem", "en": "Order", "es": "Orden", "fr": "Ordre", "it": "Ordine", "de": "Reihenfolge" },
      "short_name": { "pt": "Ord", "en": "Ord", "es": "Ord", "fr": "Ord", "it": "Ord", "de": "Ord" }
    },
    "Points": {
      "attribute_kind": ["int"],
      "name": { "pt": "Pontos", "en": "Points", "es": "Puntos", "fr": "Points", "it": "Punti", "de": "Punkte" },
      "short_name": { "pt": "Pts", "en": "Pts", "es": "Pts", "fr": "Pts", "it": "Pts", "de": "Pts" }
    },
    "Summary": {
      "attribute_kind": ["object"],
      "name": { "pt": "Resumo", "en": "Summary", "es": "Resumen", "fr": "Résumé", "it": "Riepilogo", "de": "Zusammenfassung" },
      "short_name": { "pt": "Resumo", "en": "Summary", "es": "Resumen", "fr": "Résumé", "it": "Riepilogo", "de": "Zusammenfassung" }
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
    ["3", {"pt": "Menus e Navegação", "en": "Menus and Navigation", "es": "Menús y Navegación", "fr": "Menus et Navigation", "it": "Menu e Navigazione", "de": "Menüs und Navigation"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","1"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 2, 3, {"pt": "Aprenda a usar o menu principal da aplicação para aceder a todas as funcionalidades", "en": "Learn to use the main application menu to access all features", "es": "Aprenda a usar el menú principal", "fr": "Apprenez à utiliser le menu principal", "it": "Impara a usare il menu principale", "de": "Lernen Sie das Hauptmenü zu nutzen"}],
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
    ["20", {"pt": "Vista de Cards", "en": "Cards View", "es": "Vista de Tarjetas", "fr": "Vue Cartes", "it": "Vista Schede", "de": "Kartenansicht"}, "0", {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","1"]]}, {"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[]}, 5, 7, {"pt": "Visualize os registos em formato de cartões em vez de tabela", "en": "View records in card format instead of table", "es": "Visualice registros en tarjetas", "fr": "Visualisez en format cartes", "it": "Visualizza in formato scheda", "de": "Zeigen Sie Datensätze als Karten"}],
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

export const INTERFACE_CLASS_ACTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "interface_class_action",
  "columns": {
    "ID": "id",
    "Class": {
      "attribute_kind": ["association"],
      "name": { "pt": "Aula", "en": "Class", "es": "Clase", "fr": "Cours", "it": "Classe", "de": "Klasse" },
      "short_name": "Class",
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [{"counterpart_entity": "interface_class", "counterpart_association_att": "childs"}],
        "counterpart_display_atts": ["Topic"]
      }
    },
    "Context": {
      "attribute_kind": ["object"],
      "name": { "pt": "Contexto", "en": "Context", "es": "Contexto", "fr": "Contexte", "it": "Contesto", "de": "Kontext" },
      "short_name": { "pt": "Ctx", "en": "Ctx", "es": "Ctx", "fr": "Ctx", "it": "Ctx", "de": "Ctx" }
    },
    "SetupCode": {
      "attribute_kind": ["textarea"],
      "name": "SetupCode",
      "short_name": "Setup"
    },
    "DemoCode": {
      "attribute_kind": ["textarea"],
      "name": "DemoCode",
      "short_name": "Demo"
    },
    "TeardownCode": {
      "attribute_kind": ["textarea"],
      "name": "TeardownCode",
      "short_name": "Teardown"
    },
    "Order": {
      "attribute_kind": ["int"],
      "name": { "pt": "Ordem", "en": "Order", "es": "Orden", "fr": "Ordre", "it": "Ordine", "de": "Reihenfolge" },
      "short_name": "Ord"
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
    ["-100",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","2"]]},{"pt":"Encontrar o ícone 🎓 que pulsa na barra de ferramentas e clicar nele","en":"Find the pulsing 🎓 icon on the toolbar and click it","es":"Encontrar el ícono 🎓 pulsante en la barra de herramientas y hacer clic","fr":"Trouver l'icône 🎓 clignotante dans la barre d'outils et cliquer dessus","it":"Trovare l'icona 🎓 pulsante nella barra degli strumenti e cliccarci","de":"Das pulsierende 🎓-Symbol in der Symbolleiste finden und anklicken"},"if(!window.__lessonAction100ListenerAdded){window.__lessonAction100Handler=function(){window.__lessonDemo.completeActionFlow('-100','2',window.__relationState);};var el=document.querySelector('.lesson-hint-icon');if(el){el.addEventListener('click',window.__lessonAction100Handler);window.__lessonAction100ListenerAdded=true;}window['__teardown_-100']=function(){var el2=document.querySelector('.lesson-hint-icon');if(el2&&window.__lessonAction100Handler){el2.removeEventListener('click',window.__lessonAction100Handler);}window.__lessonAction100ListenerAdded=false;};}","//INTERACTIVE\nvar showBtn=document.querySelector('.lesson-show-me-btn');var startX=window.innerWidth/2,startY=window.innerHeight/2;if(showBtn){var r=showBtn.getBoundingClientRect();startX=r.left+r.width/2;startY=r.top+r.height/2;}window.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var target=document.querySelector('.lesson-hint-icon');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1500);await window.__lessonDemo.simulateClickEffect(cursor);var memoStartX=startX,memoStartY=startY;window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.lesson-hint-icon');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,memoStartX,memoStartY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1500);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","var el=document.querySelector('.lesson-hint-icon');if(el&&window.__lessonAction100Handler){el.removeEventListener('click',window.__lessonAction100Handler);}window.__lessonAction100ListenerAdded=false;",1],
    ["-1",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","2"]]},{"pt":"Abrir o painel de aulas clicando em 'Aulas' no menu Acções","en":"Open the lessons panel by clicking 'Lessons' in the Actions menu","es":"Abrir el panel de lecciones haciendo clic en 'Lecciones' en el menú Acciones","fr":"Ouvrir le panneau des leçons en cliquant sur 'Leçons' dans le menu Actions","it":"Aprire il pannello lezioni cliccando su 'Lezioni' nel menu Azioni","de":"Das Lektionen-Panel öffnen durch Klick auf 'Lektionen' im Aktionen-Menü"},"if(!window.__lessonActionM1ListenerAdded){window.__lessonActionM1Handler=function(){window.__lessonDemo.completeActionFlow('-1','2',window.__relationState);};var el=document.querySelector('.always-visible-menu .column-menu-item[data-action=\"open-lessons\"]');if(el){el.addEventListener('click',window.__lessonActionM1Handler);window.__lessonActionM1ListenerAdded=true;}window['__teardown_-1']=function(){var el2=document.querySelector('.always-visible-menu .column-menu-item[data-action=\"open-lessons\"]');if(el2&&window.__lessonActionM1Handler){el2.removeEventListener('click',window.__lessonActionM1Handler);}window.__lessonActionM1ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.always-visible-trigger');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2,trigY=tr.top+tr.height/2;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.click();await window.__lessonDemo.wait(600);var menuItem=document.querySelector('.always-visible-menu .column-menu-item[data-action=\"open-lessons\"]');if(!menuItem){window.__lessonDemo.exitDemoMode();return;}var mr=menuItem.getBoundingClientRect();var mx=mr.left+40,my=mr.top+mr.height/2;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,mx,my,800);await window.__lessonDemo.simulateClickEffect(cursor);await window.__lessonDemo.wait(500);var openMenu=document.querySelector('.always-visible-menu.open');if(openMenu)openMenu.classList.remove('open');window.__lessonDemo.showInteractivePrompt(async function(){window.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc2=window.__lessonDemo.createOverlayAndCursor();var c2=oc2.cursor;var o2=oc2.overlay;var t2=document.querySelector('.always-visible-trigger');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();var tx2=r2.left+r2.width/2,ty2=r2.top+r2.height/2;await window.__lessonDemo.animateCursorFromTo(c2,o2,window.innerWidth/2,window.innerHeight/2,tx2,ty2,1200);await window.__lessonDemo.simulateClickEffect(c2);t2.click();await window.__lessonDemo.wait(600);var mi2=document.querySelector('.always-visible-menu .column-menu-item[data-action=\"open-lessons\"]');if(!mi2){window.__lessonDemo.exitDemoMode();return;}var mr2=mi2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(c2,o2,tx2,ty2,mr2.left+40,mr2.top+mr2.height/2,800);await window.__lessonDemo.simulateClickEffect(c2);await window.__lessonDemo.wait(500);var om2=document.querySelector('.always-visible-menu.open');if(om2)om2.classList.remove('open');},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-1'])window['__teardown_-1']();",2],
    ["-2",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","2"]]},{"pt": "Explorar a lista de aulas disponíveis", "en": "Browse the list of available lessons", "es": "Explorar la lista de lecciones disponibles", "fr": "Parcourir la liste des leçons disponibles", "it": "Esplorare l'elenco delle lezioni", "de": "Die verfügbaren Lektionen durchsuchen"},"","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.lesson-panel-list');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.scrollTo({top:100,behavior:'smooth'});window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.lesson-panel-list');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",3],
    ["-3",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","3"]]},{"pt": "Abrir o menu principal da aplicação", "en": "Open the main application menu", "es": "Abrir el menú principal", "fr": "Ouvrir le menu principal", "it": "Aprire il menu principale", "de": "Das Hauptmenü öffnen"},"","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.always-visible-trigger');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.click();window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.always-visible-trigger');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",1],
    ["-4",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","3"]]},{"pt": "Navegar pelas opções do menu", "en": "Navigate through the menu options", "es": "Navegar por las opciones del menú", "fr": "Naviguer dans les options du menu", "it": "Navigare tra le opzioni del menu", "de": "Durch die Menüoptionen navigieren"},"document.querySelector('.always-visible-trigger')?.click()","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.always-visible-trigger');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.click();await window.__lessonDemo.wait(600);var target=document.querySelector('.always-visible-menu');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.scrollTo({top:50,behavior:'smooth'})};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.always-visible-trigger');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.click();await window.__lessonDemo.wait(600);var t2=document.querySelector('.always-visible-menu');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",2],
    ["-5",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","3"]]},{"pt": "Fechar o menu clicando fora dele", "en": "Close the menu by clicking outside", "es": "Cerrar el menú haciendo clic fuera", "fr": "Fermer le menu en cliquant à l'extérieur", "it": "Chiudere il menu cliccando all'esterno", "de": "Das Menü durch Klick außerhalb schließen"},"","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.always-visible-trigger');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);var m=document.querySelector('.always-visible-menu.open');if(m)m.classList.remove('open');window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.always-visible-trigger');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",3],
    ["-6",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","5"]]},{"pt": "Abrir o diálogo de preferências", "en": "Open the preferences dialog", "es": "Abrir el diálogo de preferencias", "fr": "Ouvrir le dialogue des préférences", "it": "Aprire il dialogo preferenze", "de": "Den Einstellungsdialog öffnen"},"","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.getElementById('preferences-btn');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.click();window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.getElementById('preferences-btn');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",1],
    ["-7",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","5"]]},{"pt": "Localizar o seletor de idioma", "en": "Locate the language selector", "es": "Localizar el selector de idioma", "fr": "Localiser le sélecteur de langue", "it": "Localizzare il selettore della lingua", "de": "Den Sprachselektor finden"},"document.getElementById('preferences-btn')?.click()","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.getElementById('preferences-btn');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.click();await window.__lessonDemo.wait(600);var target=document.getElementById('lang-selector');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.focus();target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000)};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.getElementById('preferences-btn');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.click();await window.__lessonDemo.wait(600);var t2=document.getElementById('lang-selector');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",2],
    ["-8",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","5"]]},{"pt": "Selecionar um novo idioma na lista", "en": "Select a new language from the list", "es": "Seleccionar un nuevo idioma", "fr": "Sélectionner une nouvelle langue", "it": "Selezionare una nuova lingua", "de": "Eine neue Sprache auswählen"},"document.getElementById('preferences-btn')?.click()","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.getElementById('preferences-btn');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.click();await window.__lessonDemo.wait(600);var target=document.getElementById('lang-selector');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.focus();target.size=6;setTimeout(function(){target.size=0},3000)};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.getElementById('preferences-btn');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.click();await window.__lessonDemo.wait(600);var t2=document.getElementById('lang-selector');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",3],
    ["-9",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","6"]]},{"pt": "Abrir o diálogo de preferências", "en": "Open the preferences dialog", "es": "Abrir el diálogo de preferencias", "fr": "Ouvrir les préférences", "it": "Aprire le preferenze", "de": "Einstellungen öffnen"},"","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.getElementById('preferences-btn');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.click();window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.getElementById('preferences-btn');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",1],
    ["-10",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","6"]]},{"pt": "Selecionar o fuso horário desejado", "en": "Select the desired timezone", "es": "Seleccionar la zona horaria", "fr": "Sélectionner le fuseau horaire", "it": "Selezionare il fuso orario", "de": "Die Zeitzone auswählen"},"document.getElementById('preferences-btn')?.click()","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.getElementById('preferences-btn');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.click();await window.__lessonDemo.wait(600);var target=document.getElementById('utc-selector');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.focus();target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000)};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.getElementById('preferences-btn');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.click();await window.__lessonDemo.wait(600);var t2=document.getElementById('utc-selector');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",2],
    ["-11",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","7"]]},{"pt": "Abrir o diálogo de preferências", "en": "Open the preferences dialog", "es": "Abrir preferencias", "fr": "Ouvrir les préférences", "it": "Aprire le preferenze", "de": "Einstellungen öffnen"},"","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.getElementById('preferences-btn');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.click();window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.getElementById('preferences-btn');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",1],
    ["-12",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","7"]]},{"pt": "Localizar o campo de separador decimal", "en": "Locate the decimal separator field", "es": "Localizar el campo de separador decimal", "fr": "Localiser le champ séparateur décimal", "it": "Localizzare il campo separatore decimale", "de": "Das Dezimaltrennzeichen-Feld finden"},"document.getElementById('preferences-btn')?.click()","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.getElementById('preferences-btn');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.click();await window.__lessonDemo.wait(600);var target=document.getElementById('decimal-sep-input');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.focus();target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000)};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.getElementById('preferences-btn');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.click();await window.__lessonDemo.wait(600);var t2=document.getElementById('decimal-sep-input');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",2],
    ["-13",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","7"]]},{"pt": "Alterar o separador de milhares", "en": "Change the thousands separator", "es": "Cambiar el separador de miles", "fr": "Changer le séparateur de milliers", "it": "Cambiare il separatore delle migliaia", "de": "Den Tausendertrennzeichen ändern"},"document.getElementById('preferences-btn')?.click()","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.getElementById('preferences-btn');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.click();await window.__lessonDemo.wait(600);var target=document.getElementById('thousands-sep-input');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.focus();target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000)};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.getElementById('preferences-btn');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.click();await window.__lessonDemo.wait(600);var t2=document.getElementById('thousands-sep-input');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",3],
    ["-14",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","8"]]},{"pt":"Abrir o diálogo de preferências","en":"Open the preferences dialog","es":"Abrir el diálogo de preferencias","fr":"Ouvrir la boîte de dialogue des préférences","it":"Aprire la finestra delle preferenze","de":"Den Einstellungsdialog öffnen"},"if(!window.__lessonAction14ListenerAdded){window.__lessonAction14Handler=function(){window.__lessonDemo.completeActionFlow('-14','8',window.__relationState);};var el=document.getElementById('preferences-btn');if(el){el.addEventListener('click',window.__lessonAction14Handler);window.__lessonAction14ListenerAdded=true;}window['__teardown_-14']=function(){var el2=document.getElementById('preferences-btn');if(el2&&window.__lessonAction14Handler){el2.removeEventListener('click',window.__lessonAction14Handler);}window.__lessonAction14ListenerAdded=false;};}","//INTERACTIVE\n  window.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.getElementById('preferences-btn');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16,endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1500);await window.__lessonDemo.simulateClickEffect(cursor);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.getElementById('preferences-btn');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1500);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-14'])window['__teardown_-14']();",1],
    ["-15",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","8"]]},{"pt":"Clicar no botão de tema para alternar entre claro e escuro","en":"Click the theme button to toggle between light and dark","es":"Hacer clic en el botón de tema para alternar claro y oscuro","fr":"Cliquer sur le bouton de thème pour basculer clair/sombre","it":"Fare clic sul pulsante del tema per alternare chiaro e scuro","de":"Auf den Theme-Knopf klicken, um zwischen hell und dunkel zu wechseln"},"var __ov15=document.getElementById('preferences-dialog-overlay');if(__ov15&&__ov15.style.display==='none'){document.getElementById('preferences-btn')?.click();}if(!window.__lessonAction15ListenerAdded){window.__lessonAction15Handler=function(){window.__lessonDemo.completeActionFlow('-15','8',window.__relationState);};var el=document.getElementById('theme-toggle');if(el){el.addEventListener('click',window.__lessonAction15Handler);window.__lessonAction15ListenerAdded=true;}window['__teardown_-15']=function(){var el2=document.getElementById('theme-toggle');if(el2&&window.__lessonAction15Handler){el2.removeEventListener('click',window.__lessonAction15Handler);}window.__lessonAction15ListenerAdded=false;};}","//INTERACTIVE\n  window.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.getElementById('preferences-btn');if(!trigger){window.__lessonDemo.exitDemoMode();return;}if(!document.getElementById('theme-toggle')||!document.getElementById('theme-toggle').offsetParent){trigger.click();await window.__lessonDemo.wait(600);}var target=document.getElementById('theme-toggle');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16,endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1500);await window.__lessonDemo.simulateClickEffect(cursor);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var trig=document.getElementById('preferences-btn');if(trig&&(!document.getElementById('theme-toggle')||!document.getElementById('theme-toggle').offsetParent)){trig.click();await window.__lessonDemo.wait(600);}var t2=document.getElementById('theme-toggle');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1500);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-15'])window['__teardown_-15']();",2],
    ["-127",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","8"]]},{"pt":"Fechar o diálogo de preferências para confirmar o novo tema","en":"Close the preferences dialog to confirm the new theme","es":"Cerrar el diálogo de preferencias para confirmar el nuevo tema","fr":"Fermer la boîte de dialogue des préférences pour confirmer le nouveau thème","it":"Chiudere la finestra delle preferenze per confermare il nuovo tema","de":"Den Einstellungsdialog schließen, um das neue Thema zu bestätigen"},"var __ov127=document.getElementById('preferences-dialog-overlay');if(__ov127&&__ov127.style.display==='none'){document.getElementById('preferences-btn')?.click();}if(!window.__lessonAction127ListenerAdded){window.__lessonAction127Handler=function(){window.__lessonDemo.completeActionFlow('-127','8',window.__relationState);};var el=document.getElementById('preferences-dialog-close');if(el){el.addEventListener('click',window.__lessonAction127Handler);window.__lessonAction127ListenerAdded=true;}window['__teardown_-127']=function(){var el2=document.getElementById('preferences-dialog-close');if(el2&&window.__lessonAction127Handler){el2.removeEventListener('click',window.__lessonAction127Handler);}window.__lessonAction127ListenerAdded=false;};}","//INTERACTIVE\n  window.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.getElementById('preferences-btn');if(!trigger){window.__lessonDemo.exitDemoMode();return;}if(!document.getElementById('preferences-dialog-close')||!document.getElementById('preferences-dialog-close').offsetParent){trigger.click();await window.__lessonDemo.wait(600);}var target=document.getElementById('preferences-dialog-close');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16,endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1500);await window.__lessonDemo.simulateClickEffect(cursor);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var trig=document.getElementById('preferences-btn');if(trig&&(!document.getElementById('preferences-dialog-close')||!document.getElementById('preferences-dialog-close').offsetParent)){trig.click();await window.__lessonDemo.wait(600);}var t2=document.getElementById('preferences-dialog-close');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1500);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-127'])window['__teardown_-127']();",3],
    ["-16",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","9"]]},{"pt":"Abrir o diálogo de preferências clicando no botão de preferências","en":"Open the preferences dialog by clicking the preferences button","es":"Abrir el diálogo de preferencias haciendo clic en el botón","fr":"Ouvrir le dialogue des préférences en cliquant sur le bouton","it":"Aprire il dialogo delle preferenze cliccando sul pulsante","de":"Den Einstellungsdialog durch Klick auf die Schaltfläche öffnen"},"if(!window.__lessonActionM16ListenerAdded){window.__lessonActionM16Handler=function(){window.__lessonDemo.completeActionFlow('-16','9',window.__relationState);};var el=document.getElementById('preferences-btn');if(el){el.addEventListener('click',window.__lessonActionM16Handler);window.__lessonActionM16ListenerAdded=true;}window['__teardown_-16']=function(){var el2=document.getElementById('preferences-btn');if(el2&&window.__lessonActionM16Handler){el2.removeEventListener('click',window.__lessonActionM16Handler);}window.__lessonActionM16ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.getElementById('preferences-btn');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.getElementById('preferences-btn');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-16'])window['__teardown_-16']();",1],
    ["-17",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","9"]]},{"pt":"Abrir o seletor de tema visual e escolher uma paleta de cores diferente","en":"Open the visual theme selector and choose a different color palette","es":"Abrir el selector de tema y elegir una paleta de colores diferente","fr":"Ouvrir le sélecteur de thème et choisir une palette différente","it":"Aprire il selettore di tema e scegliere una palette di colori diversa","de":"Den Themenwähler öffnen und eine andere Farbpalette auswählen"},"if(!window.__lessonActionM17ListenerAdded){window.__lessonActionM17Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.theme-picker-option');if(t){window.__lessonDemo.completeActionFlow('-17','9',window.__relationState);}};document.addEventListener('click',window.__lessonActionM17Handler,true);window.__lessonActionM17ListenerAdded=true;window['__teardown_-17']=function(){if(window.__lessonActionM17Handler){document.removeEventListener('click',window.__lessonActionM17Handler,true);}window.__lessonActionM17ListenerAdded=false;};var pm=document.querySelector('.preferences-modal,.preferences-dialog,#preferences-modal');if(!pm){var pb=document.getElementById('preferences-btn');if(pb)pb.click();}}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var prefBtn=document.getElementById('preferences-btn');if(!prefBtn){window.__lessonDemo.exitDemoMode();return;}var pr=prefBtn.getBoundingClientRect();var pX=pr.left+pr.width/2-16;var pY=pr.top+pr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,pX,pY,1000);await window.__lessonDemo.simulateClickEffect(cursor);prefBtn.click();await window.__lessonDemo.wait(700);var picker=document.getElementById('visual-theme-picker');if(!picker){window.__lessonDemo.exitDemoMode();return;}var disp=picker.querySelector('.theme-picker-display');if(disp){disp.scrollIntoView({block:'center',behavior:'smooth'});await window.__lessonDemo.wait(300);var dr=disp.getBoundingClientRect();var dX=dr.left+dr.width/2-16;var dY=dr.top+dr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,pX,pY,dX,dY,1000);await window.__lessonDemo.simulateClickEffect(cursor);disp.click();await window.__lessonDemo.wait(500);var opt=picker.querySelector('.theme-picker-option:not(.active)')||picker.querySelector('.theme-picker-option');if(opt){opt.scrollIntoView({block:'center',behavior:'smooth'});await window.__lessonDemo.wait(300);var or=opt.getBoundingClientRect();var oX=or.left+or.width/2-16;var oY=or.top+or.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,dX,dY,oX,oY,1000);await window.__lessonDemo.simulateClickEffect(cursor);opt.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){opt.style.outline=''},2000);}}window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var pb=document.getElementById('preferences-btn');if(!pb){window.__lessonDemo.exitDemoMode();return;}var pr2=pb.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,pr2.left+pr2.width/2-16,pr2.top+pr2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);pb.click();await window.__lessonDemo.wait(700);var pk=document.getElementById('visual-theme-picker');if(pk){var d2=pk.querySelector('.theme-picker-display');if(d2){var dr2=d2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,pr2.left+pr2.width/2-16,pr2.top+pr2.height/2-4,dr2.left+dr2.width/2-16,dr2.top+dr2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-17'])window['__teardown_-17']();",2],
    ["-18",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","9"]]},{"pt":"Abrir a roda de cores para criar uma paleta personalizada","en":"Open the color wheel to create a custom palette","es":"Abrir la rueda de colores para crear una paleta personalizada","fr":"Ouvrir la roue des couleurs pour créer une palette personnalisée","it":"Aprire la ruota dei colori per creare una palette personalizzata","de":"Das Farbrad öffnen, um eine eigene Palette zu erstellen"},"if(!window.__lessonActionM18ListenerAdded){window.__lessonActionM18Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('#color-wheel-toggle');if(t){window.__lessonDemo.completeActionFlow('-18','9',window.__relationState);}};document.addEventListener('click',window.__lessonActionM18Handler,true);window.__lessonActionM18ListenerAdded=true;window['__teardown_-18']=function(){if(window.__lessonActionM18Handler){document.removeEventListener('click',window.__lessonActionM18Handler,true);}window.__lessonActionM18ListenerAdded=false;};var pm=document.querySelector('.preferences-modal,.preferences-dialog,#preferences-modal');if(!pm){var pb=document.getElementById('preferences-btn');if(pb)pb.click();}}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var prefBtn=document.getElementById('preferences-btn');if(!prefBtn){window.__lessonDemo.exitDemoMode();return;}var pr=prefBtn.getBoundingClientRect();var pX=pr.left+pr.width/2-16;var pY=pr.top+pr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,pX,pY,1000);await window.__lessonDemo.simulateClickEffect(cursor);prefBtn.click();await window.__lessonDemo.wait(700);var target=document.getElementById('color-wheel-toggle');if(target){target.scrollIntoView({block:'center',behavior:'smooth'});await window.__lessonDemo.wait(300);var r2=target.getBoundingClientRect();var endX=r2.left+r2.width/2-16;var endY=r2.top+r2.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,pX,pY,endX,endY,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);}window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var pb=document.getElementById('preferences-btn');if(!pb){window.__lessonDemo.exitDemoMode();return;}var pr2=pb.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,pr2.left+pr2.width/2-16,pr2.top+pr2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);pb.click();await window.__lessonDemo.wait(700);var t2=document.getElementById('color-wheel-toggle');if(t2){t2.scrollIntoView({block:'center',behavior:'smooth'});await window.__lessonDemo.wait(300);var rr2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,pr2.left+pr2.width/2-16,pr2.top+pr2.height/2-4,rr2.left+rr2.width/2-16,rr2.top+rr2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-18'])window['__teardown_-18']();",3],
    ["-126",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","9"]]},{"pt":"Mudar o estilo visual da interface no seletor de estilo","en":"Change the interface visual style using the style selector","es":"Cambiar el estilo visual de la interfaz con el selector de estilo","fr":"Changer le style visuel de l'interface avec le sélecteur de style","it":"Cambiare lo stile visivo dell'interfaccia con il selettore di stile","de":"Den visuellen Stil der Oberfläche mit dem Stilauswähler ändern"},"if(!window.__lessonActionM126ListenerAdded){window.__lessonActionM126Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('[data-testid=\"select-visual-style\"]');if(t){window.__lessonDemo.completeActionFlow('-126','9',window.__relationState);}};document.addEventListener('change',window.__lessonActionM126Handler,true);window.__lessonActionM126ListenerAdded=true;window['__teardown_-126']=function(){if(window.__lessonActionM126Handler){document.removeEventListener('change',window.__lessonActionM126Handler,true);}window.__lessonActionM126ListenerAdded=false;};var pm=document.querySelector('.preferences-modal,.preferences-dialog,#preferences-modal');if(!pm){var pb=document.getElementById('preferences-btn');if(pb)pb.click();}}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var prefBtn=document.getElementById('preferences-btn');if(!prefBtn){window.__lessonDemo.exitDemoMode();return;}var pr=prefBtn.getBoundingClientRect();var pX=pr.left+pr.width/2-16;var pY=pr.top+pr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,pX,pY,1000);await window.__lessonDemo.simulateClickEffect(cursor);prefBtn.click();await window.__lessonDemo.wait(700);var sp=document.getElementById('visual-style-picker');var sel=sp&&sp.querySelector('select');if(sel){sel.scrollIntoView({block:'center',behavior:'smooth'});await window.__lessonDemo.wait(300);var sr=sel.getBoundingClientRect();var sX=sr.left+sr.width/2-16;var sY=sr.top+sr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,pX,pY,sX,sY,1000);await window.__lessonDemo.simulateClickEffect(cursor);sel.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){sel.style.outline=''},2000);}window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var pb=document.getElementById('preferences-btn');if(!pb){window.__lessonDemo.exitDemoMode();return;}var pr2=pb.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,pr2.left+pr2.width/2-16,pr2.top+pr2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);pb.click();await window.__lessonDemo.wait(700);var sp2=document.getElementById('visual-style-picker');var sel2=sp2&&sp2.querySelector('select');if(sel2){sel2.scrollIntoView({block:'center',behavior:'smooth'});await window.__lessonDemo.wait(300);var sr2=sel2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,pr2.left+pr2.width/2-16,pr2.top+pr2.height/2-4,sr2.left+sr2.width/2-16,sr2.top+sr2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-126'])window['__teardown_-126']();",4],
    ["-19",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","10"]]},{"pt": "Abrir o diálogo de preferências", "en": "Open the preferences dialog", "es": "Abrir el diálogo de preferencias", "fr": "Ouvrir les préférences", "it": "Aprire le preferenze", "de": "Einstellungen öffnen"},"if(!window.__lessonActionM19ListenerAdded){window.__lessonActionM19Handler=function(e){if(e.target&&e.target.closest&&e.target.closest('#preferences-btn')){window.__lessonDemo.completeActionFlow('-19','10',window.__relationState);}};document.addEventListener('click',window.__lessonActionM19Handler,true);window.__lessonActionM19ListenerAdded=true;window['__teardown_-19']=function(){if(window.__lessonActionM19Handler){document.removeEventListener('click',window.__lessonActionM19Handler,true);}window.__lessonActionM19ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.getElementById('preferences-btn');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.getElementById('preferences-btn');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-19'])window['__teardown_-19']();",1],
    ["-20",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","10"]]},{"pt": "Aumentar o tamanho da fonte clicando no botão +", "en": "Increase the font size by clicking the + button", "es": "Aumentar el tamaño de fuente con el botón +", "fr": "Augmenter la taille de police avec le bouton +", "it": "Aumentare la dimensione del carattere con il pulsante +", "de": "Die Schriftgröße mit der +-Schaltfläche erhöhen"},"if(!document.getElementById('font-increase')){var pb=document.getElementById('preferences-btn');if(pb)pb.click();}if(!window.__lessonActionM20ListenerAdded){window.__lessonActionM20Handler=function(e){if(e.target&&e.target.closest&&e.target.closest('#font-increase')){window.__lessonDemo.completeActionFlow('-20','10',window.__relationState);}};document.addEventListener('click',window.__lessonActionM20Handler,true);window.__lessonActionM20ListenerAdded=true;window['__teardown_-20']=function(){if(window.__lessonActionM20Handler){document.removeEventListener('click',window.__lessonActionM20Handler,true);}window.__lessonActionM20ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.getElementById('preferences-btn');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);if(!document.getElementById('font-increase'))trigger.click();await window.__lessonDemo.wait(600);var target=document.getElementById('font-increase');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);}window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.getElementById('preferences-btn');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);if(!document.getElementById('font-increase'))trigger.click();await window.__lessonDemo.wait(600);var t2=document.getElementById('font-increase');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-20'])window['__teardown_-20']();",2],
    ["-200",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","10"]]},{"pt": "Diminuir o tamanho da fonte clicando no botão −", "en": "Decrease the font size by clicking the − button", "es": "Disminuir el tamaño de fuente con el botón −", "fr": "Diminuer la taille de police avec le bouton −", "it": "Diminuire la dimensione del carattere con il pulsante −", "de": "Die Schriftgröße mit der −-Schaltfläche verringern"},"if(!document.getElementById('font-decrease')){var pb=document.getElementById('preferences-btn');if(pb)pb.click();}if(!window.__lessonActionM200ListenerAdded){window.__lessonActionM200Handler=function(e){if(e.target&&e.target.closest&&e.target.closest('#font-decrease')){window.__lessonDemo.completeActionFlow('-200','10',window.__relationState);}};document.addEventListener('click',window.__lessonActionM200Handler,true);window.__lessonActionM200ListenerAdded=true;window['__teardown_-200']=function(){if(window.__lessonActionM200Handler){document.removeEventListener('click',window.__lessonActionM200Handler,true);}window.__lessonActionM200ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.getElementById('preferences-btn');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);if(!document.getElementById('font-decrease'))trigger.click();await window.__lessonDemo.wait(600);var target=document.getElementById('font-decrease');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);}window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.getElementById('preferences-btn');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);if(!document.getElementById('font-decrease'))trigger.click();await window.__lessonDemo.wait(600);var t2=document.getElementById('font-decrease');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-200'])window['__teardown_-200']();",3],
    ["-21",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","12"]]},{"pt": "Localizar a barra de paginação na parte inferior da tabela", "en": "Locate the pagination bar at the bottom of the table", "es": "Localizar la barra de paginación en la parte inferior", "fr": "Localiser la barre de pagination en bas du tableau", "it": "Individuare la barra di paginazione in fondo alla tabella", "de": "Die Seitenleiste am unteren Rand der Tabelle finden"},"if(!window.__lessonActionM21ListenerAdded){window.__lessonActionM21Handler=function(){window.__lessonDemo.completeActionFlow('-21','12',window.__relationState);};var el=document.querySelector('.relation-pagination');if(el){el.addEventListener('click',window.__lessonActionM21Handler);window.__lessonActionM21ListenerAdded=true;}window['__teardown_-21']=function(){var el2=document.querySelector('.relation-pagination');if(el2&&window.__lessonActionM21Handler){el2.removeEventListener('click',window.__lessonActionM21Handler);}window.__lessonActionM21ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.relation-pagination');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2,endY=tr.top+tr.height/2;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2200);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.relation-pagination');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2,r2.top+r2.height/2,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.style.outline='3px solid var(--accent,#3b82f6)';t2.style.outlineOffset='2px';setTimeout(function(){t2.style.outline='';t2.style.outlineOffset='';},2200);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-21'])window['__teardown_-21']();",1],
    ["-22",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","12"]]},{"pt": "Clicar no botão ⟩ para avançar para a página seguinte", "en": "Click the ⟩ button to advance to the next page", "es": "Hacer clic en el botón ⟩ para ir a la página siguiente", "fr": "Cliquer sur le bouton ⟩ pour passer à la page suivante", "it": "Cliccare il pulsante ⟩ per passare alla pagina successiva", "de": "Auf die Schaltfläche ⟩ klicken, um zur nächsten Seite zu wechseln"},"if(!window.__lessonActionM22ListenerAdded){window.__lessonActionM22Handler=function(){window.__lessonDemo.completeActionFlow('-22','12',window.__relationState);};var el=document.querySelector('.relation-pagination .btn-page.btn-next');if(el){el.addEventListener('click',window.__lessonActionM22Handler);window.__lessonActionM22ListenerAdded=true;}window['__teardown_-22']=function(){var el2=document.querySelector('.relation-pagination .btn-page.btn-next');if(el2&&window.__lessonActionM22Handler){el2.removeEventListener('click',window.__lessonActionM22Handler);}window.__lessonActionM22ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-pagination');if(!trigger){window.__lessonDemo.exitDemoMode();return;}trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var target=document.querySelector('.relation-pagination .btn-page.btn-next');if(!target){window.__lessonDemo.exitDemoMode();return;}var r=target.getBoundingClientRect();var endX=r.left+r.width/2,endY=r.top+r.height/2;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2200);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-pagination');if(!t1){window.__lessonDemo.exitDemoMode();return;}t1.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var t2=document.querySelector('.relation-pagination .btn-page.btn-next');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2,r2.top+r2.height/2,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.style.outline='3px solid var(--accent,#3b82f6)';t2.style.outlineOffset='2px';setTimeout(function(){t2.style.outline='';t2.style.outlineOffset='';},2200);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-22'])window['__teardown_-22']();",2],
    ["-23",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","12"]]},{"pt": "Escolher um valor diferente no seletor para alterar registos por página", "en": "Pick a different value in the selector to change records per page", "es": "Elegir un valor diferente en el selector para cambiar registros por página", "fr": "Choisir une autre valeur dans le sélecteur pour changer le nombre par page", "it": "Scegliere un valore diverso nel selettore per cambiare record per pagina", "de": "Im Auswahlmenü einen anderen Wert für Datensätze pro Seite wählen"},"if(!window.__lessonActionM23ListenerAdded){window.__lessonActionM23Handler=function(){window.__lessonDemo.completeActionFlow('-23','12',window.__relationState);};var el=document.querySelector('.relation-pagination .page-size-select');if(el){el.addEventListener('change',window.__lessonActionM23Handler);window.__lessonActionM23ListenerAdded=true;}window['__teardown_-23']=function(){var el2=document.querySelector('.relation-pagination .page-size-select');if(el2&&window.__lessonActionM23Handler){el2.removeEventListener('change',window.__lessonActionM23Handler);}window.__lessonActionM23ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-pagination');if(!trigger){window.__lessonDemo.exitDemoMode();return;}trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var target=document.querySelector('.relation-pagination .page-size-select');if(!target){window.__lessonDemo.exitDemoMode();return;}var r=target.getBoundingClientRect();var endX=r.left+r.width/2,endY=r.top+r.height/2;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.focus();target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2200);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-pagination');if(!t1){window.__lessonDemo.exitDemoMode();return;}t1.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var t2=document.querySelector('.relation-pagination .page-size-select');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2,r2.top+r2.height/2,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.focus();t2.style.outline='3px solid var(--accent,#3b82f6)';t2.style.outlineOffset='2px';setTimeout(function(){t2.style.outline='';t2.style.outlineOffset='';},2200);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-23'])window['__teardown_-23']();",3],
    ["-24",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","13"]]},{"pt": "Clicar no campo de pesquisa rápida", "en": "Click on the quick search field", "es": "Hacer clic en el campo de búsqueda", "fr": "Cliquer sur le champ de recherche", "it": "Cliccare sul campo di ricerca", "de": "Auf das Suchfeld klicken"},"if(!window.__lessonActionM24ListenerAdded){window.__lessonActionM24Handler=function(){window.__lessonDemo.completeActionFlow('-24','13',window.__relationState);};var el=document.querySelector('.quick-search-input');if(el){el.addEventListener('focus',window.__lessonActionM24Handler);el.addEventListener('click',window.__lessonActionM24Handler);window.__lessonActionM24ListenerAdded=true;}window['__teardown_-24']=function(){var el2=document.querySelector('.quick-search-input');if(el2&&window.__lessonActionM24Handler){el2.removeEventListener('focus',window.__lessonActionM24Handler);el2.removeEventListener('click',window.__lessonActionM24Handler);}window.__lessonActionM24ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.quick-search-input');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.focus();window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.quick-search-input');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",1],
    ["-25",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","13"]]},{"pt": "Escrever um termo para filtrar registos", "en": "Type a term to filter records", "es": "Escribir un término para filtrar", "fr": "Taper un terme pour filtrer", "it": "Digitare un termine per filtrare", "de": "Einen Suchbegriff eingeben"},"if(!window.__lessonActionM25ListenerAdded){window.__lessonActionM25Handler=function(e){if(e&&e.target&&e.target.value&&e.target.value.length>0){window.__lessonDemo.completeActionFlow('-25','13',window.__relationState);}};var el=document.querySelector('.quick-search-input');if(el){el.addEventListener('input',window.__lessonActionM25Handler);window.__lessonActionM25ListenerAdded=true;}window['__teardown_-25']=function(){var el2=document.querySelector('.quick-search-input');if(el2&&window.__lessonActionM25Handler){el2.removeEventListener('input',window.__lessonActionM25Handler);}window.__lessonActionM25ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.quick-search-input');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.focus();await window.__lessonDemo.wait(600);var target=document.querySelector('.quick-search-input');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.value='demo';target.dispatchEvent(new Event('input',{bubbles:true}))};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.quick-search-input');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.focus();await window.__lessonDemo.wait(600);var t2=document.querySelector('.quick-search-input');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",2],
    ["-26",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","13"]]},{"pt": "Limpar a pesquisa rápida", "en": "Clear the quick search", "es": "Limpiar la búsqueda", "fr": "Effacer la recherche", "it": "Cancellare la ricerca", "de": "Die Suche löschen"},"if(!window.__lessonActionM26ListenerAdded){window.__lessonActionM26Handler=function(){window.__lessonDemo.completeActionFlow('-26','13',window.__relationState);};var el=document.querySelector('.quick-search-clear');if(el){el.addEventListener('click',window.__lessonActionM26Handler);window.__lessonActionM26ListenerAdded=true;}window['__teardown_-26']=function(){var el2=document.querySelector('.quick-search-clear');if(el2&&window.__lessonActionM26Handler){el2.removeEventListener('click',window.__lessonActionM26Handler);}window.__lessonActionM26ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.quick-search-clear');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.click();window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.quick-search-clear');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",3],
    ["-27",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","14"]]},{"pt": "Clicar num cabeçalho de coluna para ordenar (1.º clique = ascendente)", "en": "Click a column header to sort (1st click = ascending)", "es": "Hacer clic en un encabezado para ordenar (1.º clic = ascendente)", "fr": "Cliquer sur un en-tête pour trier (1er clic = ascendant)", "it": "Cliccare su un'intestazione per ordinare (1° clic = crescente)", "de": "Auf eine Spaltenüberschrift klicken (1. Klick = aufsteigend)"},"if(!window.__lessonActionM27ListenerAdded){window.__lessonActionM27Handler=function(e){var th=e.target&&e.target.closest&&e.target.closest('.relation-th-sortable');if(!th)return;var col=parseInt(th.dataset.col);if(isNaN(col))return;setTimeout(function(){var st=window.__relationState;var crit=(st&&st.sortCriteria)||[];var hit=crit.find(function(c){return c.column===col&&c.direction==='asc';});if(hit){window.__lessonSortCol14=col;window.__lessonDemo.completeActionFlow('-27','14',st);}},30);};document.addEventListener('click',window.__lessonActionM27Handler,false);window.__lessonActionM27ListenerAdded=true;window['__teardown_-27']=function(){if(window.__lessonActionM27Handler){document.removeEventListener('click',window.__lessonActionM27Handler,false);}window.__lessonActionM27ListenerAdded=false;window.__lessonActionM27Handler=null;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.relation-th-sortable');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.relation-th-sortable');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-27']){window['__teardown_-27']();window['__teardown_-27']=null;}window.__lessonActionM27ListenerAdded=false;",1],
    ["-28",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","14"]]},{"pt": "Clicar novamente no mesmo cabeçalho para inverter a ordem (descendente)", "en": "Click the same header again to reverse the order (descending)", "es": "Hacer clic de nuevo en el mismo encabezado para invertir (descendente)", "fr": "Cliquer de nouveau sur le même en-tête pour inverser (descendant)", "it": "Cliccare di nuovo sulla stessa intestazione per invertire (decrescente)", "de": "Erneut auf dieselbe Spaltenüberschrift klicken (absteigend)"},"if(!window.__lessonActionM28ListenerAdded){window.__lessonActionM28Handler=function(e){var th=e.target&&e.target.closest&&e.target.closest('.relation-th-sortable');if(!th)return;var col=parseInt(th.dataset.col);if(isNaN(col))return;if(window.__lessonSortCol14!=null&&col!==window.__lessonSortCol14)return;setTimeout(function(){var st=window.__relationState;var crit=(st&&st.sortCriteria)||[];var hit=crit.find(function(c){return c.column===col&&c.direction==='desc';});if(hit){window.__lessonSortCol14=col;window.__lessonDemo.completeActionFlow('-28','14',st);}},30);};document.addEventListener('click',window.__lessonActionM28Handler,false);window.__lessonActionM28ListenerAdded=true;window['__teardown_-28']=function(){if(window.__lessonActionM28Handler){document.removeEventListener('click',window.__lessonActionM28Handler,false);}window.__lessonActionM28ListenerAdded=false;window.__lessonActionM28Handler=null;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.relation-th-sortable');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.relation-th-sortable');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-28']){window['__teardown_-28']();window['__teardown_-28']=null;}window.__lessonActionM28ListenerAdded=false;",2],
    ["-29",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","14"]]},{"pt": "Clicar uma terceira vez no mesmo cabeçalho para remover a ordenação", "en": "Click the same header a third time to remove the sort", "es": "Hacer clic una tercera vez en el mismo encabezado para eliminar la ordenación", "fr": "Cliquer une troisième fois sur le même en-tête pour supprimer le tri", "it": "Cliccare una terza volta sulla stessa intestazione per rimuovere l'ordinamento", "de": "Ein drittes Mal auf dieselbe Spaltenüberschrift klicken, um die Sortierung zu entfernen"},"if(!window.__lessonActionM29ListenerAdded){window.__lessonActionM29Handler=function(e){var th=e.target&&e.target.closest&&e.target.closest('.relation-th-sortable');if(!th)return;var col=parseInt(th.dataset.col);if(isNaN(col))return;if(window.__lessonSortCol14!=null&&col!==window.__lessonSortCol14)return;setTimeout(function(){var st=window.__relationState;var crit=(st&&st.sortCriteria)||[];var present=crit.find(function(c){return c.column===col;});if(!present){window.__lessonDemo.completeActionFlow('-29','14',st);}},30);};document.addEventListener('click',window.__lessonActionM29Handler,false);window.__lessonActionM29ListenerAdded=true;window['__teardown_-29']=function(){if(window.__lessonActionM29Handler){document.removeEventListener('click',window.__lessonActionM29Handler,false);}window.__lessonActionM29ListenerAdded=false;window.__lessonActionM29Handler=null;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.relation-th-sortable .sort-indicator')||document.querySelector('.relation-th-sortable');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);var hl=target.closest('.relation-th-sortable')||target;hl.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){hl.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.relation-th-sortable .sort-indicator')||document.querySelector('.relation-th-sortable');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-29']){window['__teardown_-29']();window['__teardown_-29']=null;}window.__lessonActionM29ListenerAdded=false;window.__lessonSortCol14=null;",3],
    ["-30",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","15"]]},{"pt": "Premir o botão do rato sobre o indicador de redimensionamento (linha vertical) na borda direita do cabeçalho de coluna", "en": "Press the mouse button on the resize handle (vertical line) at the right edge of a column header", "es": "Presionar el botón del ratón sobre el indicador de redimensionamiento en el borde derecho del encabezado", "fr": "Appuyer sur le bouton de la souris sur la poignée de redimensionnement à droite de l'en-tête de colonne", "it": "Premere il pulsante del mouse sull'indicatore di ridimensionamento a destra dell'intestazione di colonna", "de": "Die Maustaste auf dem Größenänderungsgriff am rechten Rand der Spaltenüberschrift drücken"},"if(!window.__lessonAction30ListenerAdded){window.__lessonAction30Handler=function(e){var t=e.target;if(t&&t.classList&&t.classList.contains('col-resize-handle')){window.__lessonDemo.completeActionFlow('-30','15',window.__relationState);}};document.addEventListener('mousedown',window.__lessonAction30Handler,true);window.__lessonAction30ListenerAdded=true;window['__teardown_-30']=function(){document.removeEventListener('mousedown',window.__lessonAction30Handler,true);window.__lessonAction30ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var handle=document.querySelector('.col-resize-handle');if(!handle){window.__lessonDemo.exitDemoMode();return;}var th=handle.closest('th');if(th){var thr=th.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,thr.left+thr.width/2-16,thr.top+thr.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);th.style.outline='2px dashed var(--accent,#3b82f6)';setTimeout(function(){th.style.outline=''},1500);await window.__lessonDemo.wait(500);startX=thr.left+thr.width/2-16;startY=thr.top+thr.height/2-4;}var hr=handle.getBoundingClientRect();var hx=hr.left+hr.width/2-16,hy=hr.top+hr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,hx,hy,900);await window.__lessonDemo.simulateClickEffect(cursor);handle.style.background='var(--accent,#3b82f6)';handle.style.width='6px';setTimeout(function(){handle.style.background='';handle.style.width='';},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var h2=document.querySelector('.col-resize-handle');if(!h2){window.__lessonDemo.exitDemoMode();return;}var th2=h2.closest('th');var sx=window.innerWidth/2,sy=window.innerHeight/2;if(th2){var t2r=th2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,sx,sy,t2r.left+t2r.width/2-16,t2r.top+t2r.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);sx=t2r.left+t2r.width/2-16;sy=t2r.top+t2r.height/2-4;}var h2r=h2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,sx,sy,h2r.left+h2r.width/2-16,h2r.top+h2r.height/2-4,900);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(typeof window['__teardown_-30']==='function'){window['__teardown_-30']();}window.__lessonAction30ListenerAdded=false;",1],
    ["-31",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","15"]]},{"pt": "Arrastar para a direita (ou esquerda) e largar para definir a nova largura da coluna", "en": "Drag right (or left) and release to set the new column width", "es": "Arrastrar a la derecha (o izquierda) y soltar para definir el nuevo ancho de la columna", "fr": "Glisser vers la droite (ou la gauche) puis relâcher pour définir la nouvelle largeur de colonne", "it": "Trascinare a destra (o sinistra) e rilasciare per impostare la nuova larghezza della colonna", "de": "Nach rechts (oder links) ziehen und loslassen, um die neue Spaltenbreite festzulegen"},"if(!window.__lessonAction31ListenerAdded){window.__lessonAction31PendingUp=null;window.__lessonAction31Down=function(e){var t=e.target;if(!t||!t.classList||!t.classList.contains('col-resize-handle'))return;var th=t.closest('th');if(!th)return;var startW=th.offsetWidth;window.__lessonAction31Col=t.dataset?t.dataset.col:null;if(window.__lessonAction31PendingUp){document.removeEventListener('mouseup',window.__lessonAction31PendingUp,true);}var onUp=function(){document.removeEventListener('mouseup',onUp,true);window.__lessonAction31PendingUp=null;if(Math.abs(th.offsetWidth-startW)>=5){window.__lessonDemo.completeActionFlow('-31','15',window.__relationState);}};window.__lessonAction31PendingUp=onUp;document.addEventListener('mouseup',onUp,true);};document.addEventListener('mousedown',window.__lessonAction31Down,true);window.__lessonAction31ListenerAdded=true;window['__teardown_-31']=function(){document.removeEventListener('mousedown',window.__lessonAction31Down,true);if(window.__lessonAction31PendingUp){document.removeEventListener('mouseup',window.__lessonAction31PendingUp,true);window.__lessonAction31PendingUp=null;}window.__lessonAction31ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var handle=document.querySelector('.col-resize-handle');if(!handle){window.__lessonDemo.exitDemoMode();return;}var hr=handle.getBoundingClientRect();var hx=hr.left+hr.width/2-16,hy=hr.top+hr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,hx,hy,1000);await window.__lessonDemo.simulateClickEffect(cursor);handle.style.background='var(--accent,#3b82f6)';handle.style.width='6px';var th=handle.closest('th');var origW=th?th.offsetWidth:120;var newW=origW+90;if(th){th.style.width=newW+'px';th.style.minWidth=newW+'px';th.style.maxWidth=newW+'px';}await window.__lessonDemo.animateCursorFromTo(cursor,overlay,hx,hy,hx+90,hy,900);setTimeout(function(){handle.style.background='';handle.style.width='';if(th){th.style.width='';th.style.minWidth='';th.style.maxWidth='';}},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var h2=document.querySelector('.col-resize-handle');if(!h2){window.__lessonDemo.exitDemoMode();return;}var h2r=h2.getBoundingClientRect();var x=h2r.left+h2r.width/2-16,y=h2r.top+h2r.height/2-4;await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,x,y,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,x,y,x+90,y,900);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(typeof window['__teardown_-31']==='function'){window['__teardown_-31']();}window.__lessonAction31ListenerAdded=false;",2],
    ["-200",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","15"]]},{"pt": "Repetir o redimensionamento numa coluna diferente para consolidar o gesto", "en": "Repeat the resize on a different column to reinforce the gesture", "es": "Repetir el redimensionamiento en otra columna para reforzar el gesto", "fr": "Répéter le redimensionnement sur une autre colonne pour bien retenir le geste", "it": "Ripetere il ridimensionamento su un'altra colonna per consolidare il gesto", "de": "Die Größenänderung an einer anderen Spalte wiederholen, um die Geste einzuüben"},"if(!window.__lessonAction200ListenerAdded){window.__lessonAction200PendingUp=null;window.__lessonAction200PrevCol=window.__lessonAction31Col!=null?String(window.__lessonAction31Col):null;var handleCount=document.querySelectorAll('.col-resize-handle').length;window.__lessonAction200SingleColumn=handleCount<=1;window.__lessonAction200Down=function(e){var t=e.target;if(!t||!t.classList||!t.classList.contains('col-resize-handle'))return;var th=t.closest('th');if(!th)return;var col=t.dataset?t.dataset.col:null;var startW=th.offsetWidth;if(window.__lessonAction200PendingUp){document.removeEventListener('mouseup',window.__lessonAction200PendingUp,true);}var onUp=function(){document.removeEventListener('mouseup',onUp,true);window.__lessonAction200PendingUp=null;if(Math.abs(th.offsetWidth-startW)>=5){if(window.__lessonAction200SingleColumn||window.__lessonAction200PrevCol==null||String(col)!==window.__lessonAction200PrevCol){window.__lessonDemo.completeActionFlow('-200','15',window.__relationState);}}};window.__lessonAction200PendingUp=onUp;document.addEventListener('mouseup',onUp,true);};document.addEventListener('mousedown',window.__lessonAction200Down,true);window.__lessonAction200ListenerAdded=true;window['__teardown_-200']=function(){document.removeEventListener('mousedown',window.__lessonAction200Down,true);if(window.__lessonAction200PendingUp){document.removeEventListener('mouseup',window.__lessonAction200PendingUp,true);window.__lessonAction200PendingUp=null;}window.__lessonAction200ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var handles=document.querySelectorAll('.col-resize-handle');var prev=window.__lessonAction200PrevCol;var handle=null;for(var i=0;i<handles.length;i++){var c=handles[i].dataset?handles[i].dataset.col:null;if(prev==null||String(c)!==prev){handle=handles[i];break;}}if(!handle&&handles.length>0)handle=handles[handles.length>1?1:0];if(!handle){window.__lessonDemo.exitDemoMode();return;}var hr=handle.getBoundingClientRect();var hx=hr.left+hr.width/2-16,hy=hr.top+hr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,hx,hy,1000);await window.__lessonDemo.simulateClickEffect(cursor);handle.style.background='var(--accent,#3b82f6)';handle.style.width='6px';var th=handle.closest('th');var origW=th?th.offsetWidth:120;var newW=Math.max(50,origW-50);if(th){th.style.width=newW+'px';th.style.minWidth=newW+'px';th.style.maxWidth=newW+'px';}await window.__lessonDemo.animateCursorFromTo(cursor,overlay,hx,hy,hx-50,hy,900);setTimeout(function(){handle.style.background='';handle.style.width='';if(th){th.style.width='';th.style.minWidth='';th.style.maxWidth='';}},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var hs=document.querySelectorAll('.col-resize-handle');var p=window.__lessonAction200PrevCol;var h2=null;for(var j=0;j<hs.length;j++){var cc=hs[j].dataset?hs[j].dataset.col:null;if(p==null||String(cc)!==p){h2=hs[j];break;}}if(!h2&&hs.length>0)h2=hs[hs.length>1?1:0];if(!h2){window.__lessonDemo.exitDemoMode();return;}var h2r=h2.getBoundingClientRect();var x=h2r.left+h2r.width/2-16,y=h2r.top+h2r.height/2-4;await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,x,y,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,x,y,x-50,y,900);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(typeof window['__teardown_-200']==='function'){window['__teardown_-200']();}window.__lessonAction200ListenerAdded=false;",3],
    ["-32",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","16"]]},{"pt": "Clicar no botão + da barra de ferramentas para abrir o formulário de novo registo", "en": "Click the + button in the toolbar to open the new record form", "es": "Hacer clic en el botón + de la barra de herramientas para abrir el formulario de nuevo registro", "fr": "Cliquer sur le bouton + de la barre d'outils pour ouvrir le formulaire de nouvel enregistrement", "it": "Cliccare sul pulsante + nella barra degli strumenti per aprire il modulo di nuovo record", "de": "Auf den + Button in der Symbolleiste klicken, um das Formular für einen neuen Datensatz zu öffnen"},"if(!window.__lessonActionM32ListenerAdded){window.__lessonActionM32Handler=function(){window.__lessonDemo.completeActionFlow('-32','16',window.__relationState);};var el=document.querySelector('.btn-new-quick');if(el){el.addEventListener('click',window.__lessonActionM32Handler);window.__lessonActionM32ListenerAdded=true;}window['__teardown_-32']=function(){var el2=document.querySelector('.btn-new-quick');if(el2&&window.__lessonActionM32Handler){el2.removeEventListener('click',window.__lessonActionM32Handler);}window.__lessonActionM32ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.btn-new-quick');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.btn-new-quick');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-32'])window['__teardown_-32']();",1],
    ["-33",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","16"]]},{"pt": "Preencher pelo menos um campo do novo registo no formulário", "en": "Fill in at least one field of the new record in the form", "es": "Rellenar al menos un campo del nuevo registro en el formulario", "fr": "Remplir au moins un champ du nouvel enregistrement dans le formulaire", "it": "Compilare almeno un campo del nuovo record nel modulo", "de": "Mindestens ein Feld des neuen Datensatzes im Formular ausfüllen"},"if(!window.__lessonActionM33ListenerAdded){window.__lessonActionM33Handler=function(e){var t=e.target;if(t&&t.matches&&t.matches('.detail-panel-body input,.detail-panel-body textarea,.popup-content-body input,.popup-content-body textarea')){window.__lessonDemo.completeActionFlow('-33','16',window.__relationState);}};document.addEventListener('input',window.__lessonActionM33Handler,true);window.__lessonActionM33ListenerAdded=true;window['__teardown_-33']=function(){if(window.__lessonActionM33Handler){document.removeEventListener('input',window.__lessonActionM33Handler,true);}window.__lessonActionM33ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.btn-new-quick');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1000);await window.__lessonDemo.simulateClickEffect(cursor);if(!document.querySelector('.detail-panel-body input,.popup-content-body input')){trigger.click();await window.__lessonDemo.wait(800);}var target=document.querySelector('.detail-panel-body input:not([type=\"hidden\"]):not([type=\"checkbox\"]):not([type=\"radio\"]),.popup-content-body input:not([type=\"hidden\"]):not([type=\"checkbox\"]):not([type=\"radio\"])');if(target){target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(300);var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.focus();target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline='';},2000);}window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.btn-new-quick');if(!t1){window.__lessonDemo.exitDemoMode();return;}var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);if(!document.querySelector('.detail-panel-body input,.popup-content-body input')){t1.click();await window.__lessonDemo.wait(800);}var t2=document.querySelector('.detail-panel-body input,.popup-content-body input');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.focus();}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-33'])window['__teardown_-33']();",2],
    ["-34",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","16"]]},{"pt": "Gravar o novo registo clicando no botão Guardar", "en": "Save the new record by clicking the Save button", "es": "Guardar el nuevo registro haciendo clic en Guardar", "fr": "Enregistrer le nouvel enregistrement en cliquant sur Enregistrer", "it": "Salvare il nuovo record cliccando sul pulsante Salva", "de": "Den neuen Datensatz durch Klick auf Speichern speichern"},"if(!window.__lessonActionM34ListenerAdded){window.__lessonActionM34Handler=function(e){var t=e.target;if(t&&t.closest&&t.closest('.save-record,.save-and-new')){window.__lessonDemo.completeActionFlow('-34','16',window.__relationState);}};document.addEventListener('click',window.__lessonActionM34Handler,true);window.__lessonActionM34ListenerAdded=true;window['__teardown_-34']=function(){if(window.__lessonActionM34Handler){document.removeEventListener('click',window.__lessonActionM34Handler,true);}window.__lessonActionM34ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;if(!document.querySelector('.save-record')){var trg=document.querySelector('.btn-new-quick');if(!trg){window.__lessonDemo.exitDemoMode();return;}trg.click();await window.__lessonDemo.wait(800);}var firstInput=document.querySelector('.detail-panel-body input:not([type=\"hidden\"]):not([type=\"checkbox\"]):not([type=\"radio\"]),.popup-content-body input:not([type=\"hidden\"]):not([type=\"checkbox\"]):not([type=\"radio\"])');if(firstInput&&!firstInput.value){firstInput.focus();firstInput.value='Demo';firstInput.dispatchEvent(new Event('input',{bubbles:true}));firstInput.dispatchEvent(new Event('change',{bubbles:true}));await window.__lessonDemo.wait(300);}var target=document.querySelector('.save-record');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(300);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(oc.cursor,oc.overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(oc.cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline='';},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();if(!document.querySelector('.save-record')){var trg=document.querySelector('.btn-new-quick');if(!trg){window.__lessonDemo.exitDemoMode();return;}trg.click();await window.__lessonDemo.wait(800);}var t2=document.querySelector('.save-record');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-34'])window['__teardown_-34']();",3],
    ["-35",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","17"]]},{"pt": "Fazer duplo-clique numa linha da tabela para abrir o painel de edição", "en": "Double-click a table row to open the edit panel", "es": "Hacer doble clic en una fila para abrir el panel de edición", "fr": "Double-cliquer sur une ligne pour ouvrir le panneau d'édition", "it": "Fare doppio clic su una riga per aprire il pannello di modifica", "de": "Doppelklick auf eine Zeile, um das Bearbeitungsfeld zu öffnen"},"if(!window.__lessonAction35ListenerAdded){window.__lessonAction35Handler=function(e){if(!e.target||!e.target.closest)return;if(e.target.matches('input,button,select,textarea,.btn-row-ops'))return;var tbody=e.target.closest('.relation-table tbody');if(!tbody)return;if(e.target.closest('.nested-relation-table-dynamic'))return;var tr=e.target.closest('tr');if(!tr||tr.parentNode!==tbody)return;window.__lessonDemo.completeActionFlow('-35','17',window.__relationState);};var tb=document.querySelector('.relation-table tbody');if(tb){tb.addEventListener('dblclick',window.__lessonAction35Handler);window.__lessonAction35BoundEl=tb;}document.addEventListener('dblclick',window.__lessonAction35Handler,true);window.__lessonAction35DocBound=true;window.__lessonAction35ListenerAdded=true;window['__teardown_-35']=function(){if(window.__lessonAction35BoundEl){window.__lessonAction35BoundEl.removeEventListener('dblclick',window.__lessonAction35Handler);window.__lessonAction35BoundEl=null;}if(window.__lessonAction35DocBound){document.removeEventListener('dblclick',window.__lessonAction35Handler,true);window.__lessonAction35DocBound=false;}window.__lessonAction35ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-table tbody');if(!trigger){window.__lessonDemo.exitDemoMode();return;}trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var target=document.querySelector('.relation-table tbody tr td[data-col]');if(!target){window.__lessonDemo.exitDemoMode();return;}var r1=target.getBoundingClientRect();var endX=r1.left+r1.width/2-16;var endY=r1.top+r1.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1400);await window.__lessonDemo.simulateClickEffect(cursor);await window.__lessonDemo.wait(150);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.relation-table tbody tr td[data-col]');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1400);await window.__lessonDemo.simulateClickEffect(oc2.cursor);await window.__lessonDemo.wait(150);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-35'])window['__teardown_-35']();",1],
    ["-36",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","17"]]},{"pt": "Alterar o valor de um campo no painel de edição", "en": "Change the value of a field in the edit panel", "es": "Cambiar el valor de un campo en el panel de edición", "fr": "Modifier la valeur d'un champ dans le panneau d'édition", "it": "Modificare il valore di un campo nel pannello di modifica", "de": "Den Wert eines Feldes im Bearbeitungspanel ändern"},"if(!window.__lessonAction36ListenerAdded){var sel36='.relation-input,.relation-textarea,.relation-select';window.__lessonAction36Handler=function(e){if(!e.target||!e.target.matches)return;if(!e.target.matches(sel36))return;if(!e.target.closest('.detail-panel-content,.nested-relation-dialog'))return;window.__lessonDemo.completeActionFlow('-36','17',window.__relationState);};window.__lessonAction36BoundEls=[];var hosts=document.querySelectorAll('.detail-panel-content,.nested-relation-dialog');hosts.forEach(function(h){h.addEventListener('input',window.__lessonAction36Handler);h.addEventListener('change',window.__lessonAction36Handler);window.__lessonAction36BoundEls.push(h);});if(!hosts.length){document.addEventListener('input',window.__lessonAction36Handler,true);document.addEventListener('change',window.__lessonAction36Handler,true);window.__lessonAction36DocBound=true;}window.__lessonAction36ListenerAdded=true;window['__teardown_-36']=function(){if(window.__lessonAction36BoundEls){window.__lessonAction36BoundEls.forEach(function(h){h.removeEventListener('input',window.__lessonAction36Handler);h.removeEventListener('change',window.__lessonAction36Handler);});window.__lessonAction36BoundEls=null;}if(window.__lessonAction36DocBound){document.removeEventListener('input',window.__lessonAction36Handler,true);document.removeEventListener('change',window.__lessonAction36Handler,true);window.__lessonAction36DocBound=false;}window.__lessonAction36ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var rowTrigger=document.querySelector('.relation-table tbody tr td[data-col]');if(!rowTrigger){window.__lessonDemo.exitDemoMode();return;}rowTrigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var rR=rowTrigger.getBoundingClientRect();var rX=rR.left+rR.width/2-16,rY=rR.top+rR.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,rX,rY,1200);await window.__lessonDemo.simulateClickEffect(cursor);rowTrigger.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));await window.__lessonDemo.wait(800);var target=document.querySelector('.detail-panel-content .relation-input,.detail-panel-content .relation-textarea,.nested-relation-dialog .relation-input,.nested-relation-dialog .relation-textarea');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,rX,rY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(cursor);if(target.focus)target.focus();target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);}window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-table tbody tr td[data-col]');if(!t1){window.__lessonDemo.exitDemoMode();return;}var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t1.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));await window.__lessonDemo.wait(800);var t2=document.querySelector('.detail-panel-content .relation-input,.detail-panel-content .relation-textarea,.nested-relation-dialog .relation-input,.nested-relation-dialog .relation-textarea');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);if(t2.focus)t2.focus();}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-36'])window['__teardown_-36']();",2],
    ["-37",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","17"]]},{"pt": "Guardar a edição premindo Enter ou clicando em Guardar", "en": "Save the edit by pressing Enter or clicking Save", "es": "Guardar pulsando Enter o haciendo clic en Guardar", "fr": "Enregistrer en appuyant sur Entrée ou en cliquant sur Enregistrer", "it": "Salvare premendo Invio o cliccando su Salva", "de": "Mit Enter oder Klick auf Speichern bestätigen"},"if(!window.__lessonAction37ListenerAdded){var sel37Inputs='.relation-input,.relation-textarea,.relation-select';var sel37Save='.save-record,.detail-panel-footer .btn-primary,.filter-dialog-footer .btn-primary';window.__lessonAction37KeyHandler=function(e){if(e.key!=='Enter')return;if(!e.target||!e.target.matches)return;if(!e.target.matches(sel37Inputs))return;if(!e.target.closest('.detail-panel-content,.nested-relation-dialog'))return;window.__lessonDemo.completeActionFlow('-37','17',window.__relationState);};window.__lessonAction37ClickHandler=function(e){if(!e.target||!e.target.closest)return;var btn=e.target.closest(sel37Save);if(!btn)return;window.__lessonDemo.completeActionFlow('-37','17',window.__relationState);};window.__lessonAction37BoundEls=[];var hosts=document.querySelectorAll('.detail-panel-content,.nested-relation-dialog,.detail-panel-footer,.filter-dialog-footer');hosts.forEach(function(h){h.addEventListener('keydown',window.__lessonAction37KeyHandler);h.addEventListener('click',window.__lessonAction37ClickHandler);window.__lessonAction37BoundEls.push(h);});document.addEventListener('keydown',window.__lessonAction37KeyHandler,true);document.addEventListener('click',window.__lessonAction37ClickHandler,true);window.__lessonAction37DocBound=true;window.__lessonAction37ListenerAdded=true;window['__teardown_-37']=function(){if(window.__lessonAction37BoundEls){window.__lessonAction37BoundEls.forEach(function(h){h.removeEventListener('keydown',window.__lessonAction37KeyHandler);h.removeEventListener('click',window.__lessonAction37ClickHandler);});window.__lessonAction37BoundEls=null;}if(window.__lessonAction37DocBound){document.removeEventListener('keydown',window.__lessonAction37KeyHandler,true);document.removeEventListener('click',window.__lessonAction37ClickHandler,true);window.__lessonAction37DocBound=false;}window.__lessonAction37ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var rowTrigger=document.querySelector('.relation-table tbody tr td[data-col]');if(!rowTrigger){window.__lessonDemo.exitDemoMode();return;}rowTrigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);rowTrigger.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));await window.__lessonDemo.wait(800);var target=document.querySelector('.save-record,.detail-panel-footer .btn-primary,.filter-dialog-footer .btn-primary');if(!target){var inp=document.querySelector('.detail-panel-content .relation-input,.nested-relation-dialog .relation-input');if(inp){var ri=inp.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,ri.left+ri.width/2-16,ri.top+ri.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(cursor);if(inp.focus)inp.focus();inp.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){inp.style.outline=''},2000);}}else{var rs=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,rs.left+rs.width/2-16,rs.top+rs.height/2-4,1400);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);}window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-table tbody tr td[data-col]');if(!t1){window.__lessonDemo.exitDemoMode();return;}t1.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));await window.__lessonDemo.wait(800);var t2=document.querySelector('.save-record,.detail-panel-footer .btn-primary,.filter-dialog-footer .btn-primary,.detail-panel-content .relation-input,.nested-relation-dialog .relation-input');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1400);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-37'])window['__teardown_-37']();",3],
    ["-43",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","23"]]},{"pt": "Selecionar um registo na tabela", "en": "Select a record in the table", "es": "Seleccionar un registro", "fr": "Sélectionner un enregistrement", "it": "Selezionare un record", "de": "Einen Datensatz auswählen"},"","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-table tbody');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(600);var target=document.querySelector('.relation-table tbody tr');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.click()};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-table tbody');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(600);var t2=document.querySelector('.relation-table tbody tr');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",1],
    ["-44",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","23"]]},{"pt": "Abrir o formulário do registo (Paper Form)", "en": "Open the record form (Paper Form)", "es": "Abrir el formulario", "fr": "Ouvrir le formulaire", "it": "Aprire il modulo", "de": "Das Formular öffnen"},"","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-table tbody tr');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.click();await window.__lessonDemo.wait(600);var target=document.querySelector('.relation-table tbody tr.selected,.relation-table tbody tr');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}))};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-table tbody tr');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.click();await window.__lessonDemo.wait(600);var t2=document.querySelector('.relation-table tbody tr.selected,.relation-table tbody tr');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",2],
    ["-45",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","23"]]},{"pt": "Navegar pelos campos do formulário", "en": "Navigate through the form fields", "es": "Navegar por los campos", "fr": "Naviguer dans les champs", "it": "Navigare tra i campi", "de": "Durch die Felder navigieren"},"","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-table tbody tr');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.click();await window.__lessonDemo.wait(600);var target=document.querySelector('.paper-form-content,.row-op-panel');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.scrollTo({top:100,behavior:'smooth'})};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-table tbody tr');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.click();await window.__lessonDemo.wait(600);var t2=document.querySelector('.paper-form-content,.row-op-panel');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",3],
    ["-46",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","24"]]},{"pt": "Abrir o menu de operações de linha", "en": "Open the row operations menu", "es": "Abrir el menú de operaciones de fila", "fr": "Ouvrir le menu d'opérations de ligne", "it": "Aprire il menu operazioni di riga", "de": "Das Zeilenoperationsmenü öffnen"},"if(!window.__lessonActionM46ListenerAdded){window.__lessonActionM46Handler=function(e){if(e.target&&e.target.closest&&e.target.closest('.btn-row-ops')){window.__lessonDemo.completeActionFlow('-46','24',window.__relationState);}};document.addEventListener('click',window.__lessonActionM46Handler,true);window.__lessonActionM46ListenerAdded=true;window['__teardown_-46']=function(){document.removeEventListener('click',window.__lessonActionM46Handler,true);window.__lessonActionM46ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.relation-table .btn-row-ops, table .btn-row-ops, .btn-row-ops');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.relation-table .btn-row-ops, table .btn-row-ops, .btn-row-ops');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.click();},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-46']){window['__teardown_-46']();}",1],
    ["-47",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","24"]]},{"pt": "Escolher 'Imprimir' no menu de operações", "en": "Choose 'Print' in the row operations menu", "es": "Elegir 'Imprimir' en el menú", "fr": "Choisir 'Imprimer' dans le menu", "it": "Scegliere 'Stampa' nel menu", "de": "'Drucken' im Menü auswählen"},"if(!window.__lessonActionM47ListenerAdded){window.__lessonActionM47Handler=function(e){if(e.target&&e.target.closest&&e.target.closest('[data-action=\"print-row\"]')){window.__lessonDemo.completeActionFlow('-47','24',window.__relationState);}};document.addEventListener('click',window.__lessonActionM47Handler,true);window.__lessonActionM47ListenerAdded=true;window['__teardown_-47']=function(){document.removeEventListener('click',window.__lessonActionM47Handler,true);window.__lessonActionM47ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-table .btn-row-ops, table .btn-row-ops, .btn-row-ops');if(!trigger){window.__lessonDemo.exitDemoMode();return;}trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.click();await window.__lessonDemo.wait(700);var target=document.querySelector('.row-ops-menu [data-action=\"print-row\"], [data-action=\"print-row\"]');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);}window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-table .btn-row-ops, table .btn-row-ops, .btn-row-ops');if(!t1){window.__lessonDemo.exitDemoMode();return;}t1.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t1.click();await window.__lessonDemo.wait(700);var t2=document.querySelector('.row-ops-menu [data-action=\"print-row\"], [data-action=\"print-row\"]');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-47']){window['__teardown_-47']();}",2],
    ["-128",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","24"]]},{"pt": "Confirmar a impressão no diálogo", "en": "Confirm printing in the dialog", "es": "Confirmar la impresión en el diálogo", "fr": "Confirmer l'impression dans la boîte de dialogue", "it": "Confermare la stampa nella finestra", "de": "Drucken im Dialog bestätigen"},"if(!window.__lessonActionM128ListenerAdded){window.__lessonActionM128Handler=function(e){if(e.target&&e.target.closest&&e.target.closest('.print-record')){window.__lessonDemo.completeActionFlow('-128','24',window.__relationState);}};document.addEventListener('click',window.__lessonActionM128Handler,true);window.__lessonActionM128ListenerAdded=true;window['__teardown_-128']=function(){document.removeEventListener('click',window.__lessonActionM128Handler,true);window.__lessonActionM128ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.print-record');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.print-record');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-128']){window['__teardown_-128']();}",3],
    ["-38",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","18"]]},{"pt": "Selecionar um registo marcando a caixa de seleção da linha", "en": "Select a record by ticking the row checkbox", "es": "Seleccionar un registro marcando la casilla de la fila", "fr": "Sélectionner un enregistrement en cochant la case de la ligne", "it": "Selezionare un record spuntando la casella della riga", "de": "Einen Datensatz durch Anhaken des Zeilen-Kontrollkästchens auswählen"},"if(!window.__lessonAction38ListenerAdded){window.__lessonAction38Handler=function(e){if(e.target&&e.target.closest&&e.target.closest('.row-select-checkbox')){window.__lessonDemo.completeActionFlow('-38','18',window.__relationState);}};document.addEventListener('click',window.__lessonAction38Handler,true);window.__lessonAction38ListenerAdded=true;window['__teardown_-38']=function(){if(window.__lessonAction38Handler){document.removeEventListener('click',window.__lessonAction38Handler,true);}window.__lessonAction38ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.row-select-checkbox');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.row-select-checkbox');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-38'])window['__teardown_-38']();",1],
    ["-39",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","18"]]},{"pt": "Abrir o menu de operações da linha e clicar em Eliminar", "en": "Open the row operations menu and click Delete", "es": "Abrir el menú de operaciones de la fila y hacer clic en Eliminar", "fr": "Ouvrir le menu d'opérations de la ligne et cliquer sur Supprimer", "it": "Aprire il menu operazioni della riga e cliccare su Elimina", "de": "Das Zeilen-Operationsmenü öffnen und auf Löschen klicken"},"if(!window.__lessonAction39ListenerAdded){window.__lessonAction39Handler=function(e){var btn=e.target&&e.target.closest&&e.target.closest('[data-action=\"delete-row\"]');if(btn){window.__lessonDemo.completeActionFlow('-39','18',window.__relationState);}};document.addEventListener('click',window.__lessonAction39Handler,true);window.__lessonAction39ListenerAdded=true;window['__teardown_-39']=function(){if(window.__lessonAction39Handler){document.removeEventListener('click',window.__lessonAction39Handler,true);}window.__lessonAction39ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-table tbody tr');if(!trigger){window.__lessonDemo.exitDemoMode();return;}trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:trigX+16,clientY:trigY+4}));await window.__lessonDemo.wait(700);var target=document.querySelector('.row-ops-menu [data-action=\"delete-row\"],[data-action=\"delete-row\"]');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);}window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-table tbody tr');if(!t1){window.__lessonDemo.exitDemoMode();return;}var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t1.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:r1.left+r1.width/2,clientY:r1.top+r1.height/2}));await window.__lessonDemo.wait(700);var t2=document.querySelector('.row-ops-menu [data-action=\"delete-row\"],[data-action=\"delete-row\"]');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-39'])window['__teardown_-39']();",2],
    ["-126",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","18"]]},{"pt": "Confirmar a eliminação no diálogo de segurança", "en": "Confirm the deletion in the safety dialog", "es": "Confirmar la eliminación en el diálogo de seguridad", "fr": "Confirmer la suppression dans la boîte de dialogue de sécurité", "it": "Confermare l'eliminazione nella finestra di sicurezza", "de": "Die Löschung im Sicherheitsdialog bestätigen"},"if(!window.__lessonAction126ListenerAdded){window.__lessonAction126Handler=function(e){var btn=e.target&&e.target.closest&&e.target.closest('.confirm-dialog .btn-danger');if(btn){window.__lessonDemo.completeActionFlow('-126','18',window.__relationState);}};document.addEventListener('click',window.__lessonAction126Handler,true);window.__lessonAction126ListenerAdded=true;window['__teardown_-126']=function(){if(window.__lessonAction126Handler){document.removeEventListener('click',window.__lessonAction126Handler,true);}window.__lessonAction126ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var existing=document.querySelector('.confirm-dialog .btn-danger');if(!existing){var row=document.querySelector('.relation-table tbody tr');if(row){row.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(300);row.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:row.getBoundingClientRect().left+20,clientY:row.getBoundingClientRect().top+10}));await window.__lessonDemo.wait(600);var del=document.querySelector('.row-ops-menu [data-action=\"delete-row\"],[data-action=\"delete-row\"]');if(del)del.click();await window.__lessonDemo.wait(500);}}var target=document.querySelector('.confirm-dialog .btn-danger');if(!target){window.__lessonDemo.exitDemoMode();return;}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#ef4444)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.confirm-dialog .btn-danger');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-126'])window['__teardown_-126']();",3],
    ["-40",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","19"]]},{"pt": "Clicar com botão direito num cabeçalho de coluna", "en": "Right-click on a column header", "es": "Hacer clic derecho en un encabezado", "fr": "Clic droit sur un en-tête de colonne", "it": "Clic destro su un'intestazione", "de": "Rechtsklick auf eine Spaltenüberschrift"},"if(!window.__lessonAction40ListenerAdded){window.__lessonAction40Handler=function(e){if(e.target&&e.target.closest&&e.target.closest('.relation-table th[data-col]')){window.__lessonDemo.completeActionFlow('-40','19',window.__relationState);}};document.addEventListener('contextmenu',window.__lessonAction40Handler,true);window.__lessonAction40ListenerAdded=true;window['__teardown_-40']=function(){if(window.__lessonAction40Handler){document.removeEventListener('contextmenu',window.__lessonAction40Handler,true);}window.__lessonAction40ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-table thead');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(600);var target=document.querySelector('.relation-table th[data-col]');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}))};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-table thead');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(600);var t2=document.querySelector('.relation-table th[data-col]');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-40'])window['__teardown_-40']();",1],
    ["-41",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","19"]]},{"pt": "Explorar as secções do menu de coluna", "en": "Explore the column menu sections", "es": "Explorar las secciones del menú", "fr": "Explorer les sections du menu", "it": "Esplorare le sezioni del menu", "de": "Die Menüabschnitte erkunden"},"if(!window.__lessonAction41ListenerAdded){window.__lessonAction41Handler=function(e){if(e.target&&e.target.closest&&e.target.closest('.column-menu .accordion-header,.column-menu .accordion-toggle,.column-menu [data-accordion]')){window.__lessonDemo.completeActionFlow('-41','19',window.__relationState);}};document.addEventListener('click',window.__lessonAction41Handler,true);window.__lessonAction41ListenerAdded=true;window['__teardown_-41']=function(){if(window.__lessonAction41Handler){document.removeEventListener('click',window.__lessonAction41Handler,true);}window.__lessonAction41ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-table th[data-col]');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));await window.__lessonDemo.wait(600);var target=document.querySelector('.accordion-header');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.click()};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-table th[data-col]');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));await window.__lessonDemo.wait(600);var t2=document.querySelector('.accordion-header');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-41'])window['__teardown_-41']();",2],
    ["-42",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","19"]]},{"pt": "Fechar o menu de coluna", "en": "Close the column menu", "es": "Cerrar el menú de columna", "fr": "Fermer le menu de colonne", "it": "Chiudere il menu colonna", "de": "Das Spaltenmenü schließen"},"if(!window.__lessonAction42ListenerAdded){window.__lessonAction42Observer=new MutationObserver(function(muts){for(var i=0;i<muts.length;i++){var rn=muts[i].removedNodes;for(var j=0;j<rn.length;j++){var n=rn[j];if(n&&n.nodeType===1&&((n.classList&&n.classList.contains('column-menu'))||(n.querySelector&&n.querySelector('.column-menu')))){window.__lessonDemo.completeActionFlow('-42','19',window.__relationState);return;}}}});window.__lessonAction42Observer.observe(document.body,{childList:true,subtree:true});window.__lessonAction42ListenerAdded=true;window['__teardown_-42']=function(){if(window.__lessonAction42Observer){window.__lessonAction42Observer.disconnect();window.__lessonAction42Observer=null;}window.__lessonAction42ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-table th[data-col]');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));await window.__lessonDemo.wait(600);var target=document.querySelector('.column-menu');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.remove()};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-table th[data-col]');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));await window.__lessonDemo.wait(600);var t2=document.querySelector('.column-menu');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-42'])window['__teardown_-42']();",3],
    ["-48",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","20"]]},{"pt": "Localizar os tabs de vista na barra superior (Tabela, Cards, Agenda…)", "en": "Locate the view tabs in the top bar (Table, Cards, Agenda…)", "es": "Localizar las pestañas de vista en la barra superior (Tabla, Tarjetas, Agenda…)", "fr": "Localiser les onglets de vue dans la barre supérieure (Tableau, Cartes, Agenda…)", "it": "Localizzare le schede vista nella barra superiore (Tabella, Schede, Agenda…)", "de": "Die Ansichts-Tabs in der oberen Leiste finden (Tabelle, Karten, Kalender…)"},"if(!window.__lessonAction48ListenerAdded){window.__lessonAction48Handler=function(ev){var t=ev.target&&ev.target.closest&&ev.target.closest('.view-tab');if(t)window.__lessonDemo.completeActionFlow('-48','20',window.__relationState);};var el=document.querySelector('.view-tabs');if(el){el.addEventListener('click',window.__lessonAction48Handler,true);window.__lessonAction48ListenerAdded=true;el.style.outline='3px solid var(--accent,#3b82f6)';el.style.outlineOffset='4px';setTimeout(function(){el.style.outline='';el.style.outlineOffset='';},2500);}window['__teardown_-48']=function(){var el2=document.querySelector('.view-tabs');if(el2&&window.__lessonAction48Handler){el2.removeEventListener('click',window.__lessonAction48Handler,true);el2.style.outline='';el2.style.outlineOffset='';}window.__lessonAction48ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.view-tabs');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='4px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2500);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.view-tabs');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-48'])window['__teardown_-48']();",1],
    ["-49",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","20"]]},{"pt": "Clicar no tab 'Cards' para visualizar os registos como cartões", "en": "Click the 'Cards' tab to display records as cards", "es": "Haga clic en la pestaña 'Cards' para ver los registros como tarjetas", "fr": "Cliquer sur l'onglet 'Cartes' pour afficher les enregistrements en cartes", "it": "Cliccare sulla scheda 'Schede' per visualizzare i record come schede", "de": "Auf den 'Karten'-Tab klicken, um Datensätze als Karten anzuzeigen"},"var __tableTab49=document.querySelector('.view-tab[data-view=\"table\"]');if(__tableTab49&&!__tableTab49.classList.contains('active')){__tableTab49.click();}if(!window.__lessonAction49ListenerAdded){window.__lessonAction49Handler=function(){window.__lessonDemo.completeActionFlow('-49','20',window.__relationState);};var el=document.querySelector('.view-tab[data-view=\"cards\"]');if(el){el.addEventListener('click',window.__lessonAction49Handler);window.__lessonAction49ListenerAdded=true;}window['__teardown_-49']=function(){var el2=document.querySelector('.view-tab[data-view=\"cards\"]');if(el2&&window.__lessonAction49Handler){el2.removeEventListener('click',window.__lessonAction49Handler);}window.__lessonAction49ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.view-tab[data-view=\"cards\"]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.click();window.__lessonDemo.showInteractivePrompt(async function(){var __tab=document.querySelector('.view-tab[data-view=\"table\"]');if(__tab&&!__tab.classList.contains('active')){__tab.click();await window.__lessonDemo.wait(300);}var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.view-tab[data-view=\"cards\"]');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.click();},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-49'])window['__teardown_-49']();",2],
    ["-50",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","20"]]},{"pt": "Voltar à vista de tabela clicando no tab 'Tabela'", "en": "Return to the table view by clicking the 'Table' tab", "es": "Volver a la vista de tabla haciendo clic en la pestaña 'Tabla'", "fr": "Revenir à la vue tableau en cliquant sur l'onglet 'Tableau'", "it": "Tornare alla vista tabella cliccando sulla scheda 'Tabella'", "de": "Zur Tabellenansicht zurückkehren durch Klick auf 'Tabelle'"},"var __cardsTab50=document.querySelector('.view-tab[data-view=\"cards\"]');if(__cardsTab50&&!__cardsTab50.classList.contains('active')){__cardsTab50.click();}if(!window.__lessonAction50ListenerAdded){window.__lessonAction50Handler=function(){window.__lessonDemo.completeActionFlow('-50','20',window.__relationState);};var el=document.querySelector('.view-tab[data-view=\"table\"]');if(el){el.addEventListener('click',window.__lessonAction50Handler);window.__lessonAction50ListenerAdded=true;}window['__teardown_-50']=function(){var el2=document.querySelector('.view-tab[data-view=\"table\"]');if(el2&&window.__lessonAction50Handler){el2.removeEventListener('click',window.__lessonAction50Handler);}window.__lessonAction50ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.view-tab[data-view=\"table\"]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.click();window.__lessonDemo.showInteractivePrompt(async function(){var __tab=document.querySelector('.view-tab[data-view=\"cards\"]');if(__tab&&!__tab.classList.contains('active')){__tab.click();await window.__lessonDemo.wait(300);}var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.view-tab[data-view=\"table\"]');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.click();},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-50'])window['__teardown_-50']();",3],
    ["-51",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","21"]]},{"pt": "Abrir uma vista de agenda no menu de navegação", "en": "Open an agenda view from the navigation menu", "es": "Abrir una vista de agenda", "fr": "Ouvrir une vue agenda", "it": "Aprire una vista agenda", "de": "Eine Kalenderansicht öffnen"},"","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.view-tabs,.relation-nav');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(600);var target=document.querySelector('a[href*=\"agenda\"]');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000)};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.view-tabs,.relation-nav');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(600);var t2=document.querySelector('a[href*=\"agenda\"]');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",1],
    ["-52",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","21"]]},{"pt": "Explorar as diferentes vistas de calendário", "en": "Explore the different calendar views", "es": "Explorar las diferentes vistas", "fr": "Explorer les différentes vues", "it": "Esplorare le diverse viste", "de": "Die verschiedenen Ansichten erkunden"},"","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.view-tabs');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(600);var target=document.querySelector('.agenda-view-selector,.view-tab[data-view=\"agenda\"]');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.click()};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.view-tabs');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(600);var t2=document.querySelector('.agenda-view-selector,.view-tab[data-view=\"agenda\"]');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",2],
    ["-53",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","21"]]},{"pt": "Navegar entre meses ou semanas", "en": "Navigate between months or weeks", "es": "Navegar entre meses o semanas", "fr": "Naviguer entre mois ou semaines", "it": "Navigare tra mesi o settimane", "de": "Zwischen Monaten oder Wochen navigieren"},"","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.view-tabs,.agenda-view');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(600);var target=document.querySelector('.agenda-nav-next,.cal-nav-next');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.click()};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.view-tabs,.agenda-view');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(600);var t2=document.querySelector('.agenda-nav-next,.cal-nav-next');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","",3],
    ["-54",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","22"]]},{"pt":"Passar o cursor sobre o ícone ℹ para revelar a lista de atalhos de teclado","en":"Hover the ℹ icon to reveal the keyboard shortcuts list","es":"Pasar el cursor sobre el icono ℹ para revelar la lista de atajos","fr":"Survoler l'icône ℹ pour afficher la liste des raccourcis","it":"Passare il cursore sull'icona ℹ per mostrare la lista delle scorciatoie","de":"Mit dem Cursor über das ℹ-Symbol fahren, um die Tastenkürzel-Liste anzuzeigen"},"if(!window.__lessonActionM54ListenerAdded){window.__lessonActionM54Handler=function(){window.__lessonDemo.completeActionFlow('-54','22',window.__relationState);};var el=document.querySelector('.keyboard-help-badge');if(el){el.addEventListener('mouseenter',window.__lessonActionM54Handler);window.__lessonActionM54ListenerAdded=true;}window['__teardown_-54']=function(){var el2=document.querySelector('.keyboard-help-badge');if(el2&&window.__lessonActionM54Handler){el2.removeEventListener('mouseenter',window.__lessonActionM54Handler);}window.__lessonActionM54ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.keyboard-help-badge');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2,endY=tr.top+tr.height/2;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.dispatchEvent(new MouseEvent('mouseenter',{bubbles:true}));target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';target.dispatchEvent(new MouseEvent('mouseleave',{bubbles:true}));},2500);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.keyboard-help-badge');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2,r2.top+r2.height/2,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.dispatchEvent(new MouseEvent('mouseenter',{bubbles:true}));t2.style.outline='3px solid var(--accent,#3b82f6)';t2.style.outlineOffset='2px';setTimeout(function(){t2.style.outline='';t2.style.outlineOffset='';t2.dispatchEvent(new MouseEvent('mouseleave',{bubbles:true}));},2500);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-54'])window['__teardown_-54']();",1],
    ["-55",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","22"]]},{"pt":"Pressionar a tecla Escape para usar um atalho de navegação","en":"Press the Escape key to use a navigation shortcut","es":"Presionar la tecla Escape para usar un atajo de navegación","fr":"Appuyer sur la touche Échap pour utiliser un raccourci de navigation","it":"Premere il tasto Esc per usare una scorciatoia di navigazione","de":"Die Escape-Taste drücken, um einen Navigations-Kürzel zu verwenden"},"if(!window.__lessonActionM55ListenerAdded){window.__lessonActionM55Handler=function(e){if(e.key==='Escape'){window.__lessonDemo.completeActionFlow('-55','22',window.__relationState);}};document.addEventListener('keydown',window.__lessonActionM55Handler,true);window.__lessonActionM55ListenerAdded=true;window['__teardown_-55']=function(){if(window.__lessonActionM55Handler){document.removeEventListener('keydown',window.__lessonActionM55Handler,true);}window.__lessonActionM55ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.relation-table,.relation-container');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2,endY=tr.top+60;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);var keyHint=document.createElement('div');keyHint.textContent='Esc';keyHint.style.cssText='position:fixed;left:'+(endX+30)+'px;top:'+(endY-10)+'px;background:var(--accent,#3b82f6);color:#fff;padding:6px 12px;border-radius:6px;font-family:monospace;font-weight:bold;font-size:14px;z-index:100000;box-shadow:0 4px 12px rgba(0,0,0,0.3);';overlay.appendChild(keyHint);await window.__lessonDemo.simulateClickEffect(cursor);await window.__lessonDemo.wait(800);keyHint.remove();window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.relation-table,.relation-container');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var r2=t2.getBoundingClientRect();var ex=r2.left+r2.width/2,ey=r2.top+60;await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,ex,ey,1200);var hint2=document.createElement('div');hint2.textContent='Esc';hint2.style.cssText='position:fixed;left:'+(ex+30)+'px;top:'+(ey-10)+'px;background:var(--accent,#3b82f6);color:#fff;padding:6px 12px;border-radius:6px;font-family:monospace;font-weight:bold;font-size:14px;z-index:100000;box-shadow:0 4px 12px rgba(0,0,0,0.3);';oc2.overlay.appendChild(hint2);await window.__lessonDemo.simulateClickEffect(oc2.cursor);await window.__lessonDemo.wait(800);hint2.remove();},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-55'])window['__teardown_-55']();",2],
    ["-56",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","22"]]},{"pt":"Pressionar Tab (ou as setas) para navegar entre elementos com o teclado","en":"Press Tab (or the arrow keys) to navigate between elements with the keyboard","es":"Presionar Tab (o las flechas) para navegar entre elementos con el teclado","fr":"Appuyer sur Tab (ou les flèches) pour naviguer entre les éléments au clavier","it":"Premere Tab (o le frecce) per navigare tra gli elementi con la tastiera","de":"Tab (oder die Pfeiltasten) drücken, um mit der Tastatur zwischen Elementen zu navigieren"},"if(!window.__lessonActionM56ListenerAdded){window.__lessonActionM56Handler=function(e){if(e.key==='Tab'||e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='ArrowLeft'||e.key==='ArrowRight'){window.__lessonDemo.completeActionFlow('-56','22',window.__relationState);}};document.addEventListener('keydown',window.__lessonActionM56Handler,true);window.__lessonActionM56ListenerAdded=true;window['__teardown_-56']=function(){if(window.__lessonActionM56Handler){document.removeEventListener('keydown',window.__lessonActionM56Handler,true);}window.__lessonActionM56ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.relation-table,.relation-container');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2,endY=tr.top+80;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);var keys=['Tab','↑','↓','Enter'];var hints=keys.map(function(k,i){var h=document.createElement('div');h.textContent=k;h.style.cssText='position:fixed;left:'+(endX+30+i*60)+'px;top:'+(endY-10)+'px;background:var(--accent,#3b82f6);color:#fff;padding:6px 12px;border-radius:6px;font-family:monospace;font-weight:bold;font-size:14px;z-index:100000;box-shadow:0 4px 12px rgba(0,0,0,0.3);';overlay.appendChild(h);return h;});await window.__lessonDemo.wait(1500);hints.forEach(function(h){h.remove();});window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.relation-table,.relation-container');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var r2=t2.getBoundingClientRect();var ex=r2.left+r2.width/2,ey=r2.top+80;await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,ex,ey,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);var keys2=['Tab','↑','↓','Enter'];var hints2=keys2.map(function(k,i){var h=document.createElement('div');h.textContent=k;h.style.cssText='position:fixed;left:'+(ex+30+i*60)+'px;top:'+(ey-10)+'px;background:var(--accent,#3b82f6);color:#fff;padding:6px 12px;border-radius:6px;font-family:monospace;font-weight:bold;font-size:14px;z-index:100000;box-shadow:0 4px 12px rgba(0,0,0,0.3);';oc2.overlay.appendChild(h);return h;});await window.__lessonDemo.wait(1500);hints2.forEach(function(h){h.remove();});},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-56'])window['__teardown_-56']();",3],
    ["-57",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","31"]]},{"pt": "Clique num cabeçalho de coluna para ordenar (sem Shift, ordenação simples)", "en": "Click a column header to sort (no Shift, single-column sort)", "es": "Haga clic en un encabezado de columna para ordenar (sin Shift, ordenación simple)", "fr": "Cliquez sur un en-tête de colonne pour trier (sans Shift, tri simple)", "it": "Clicca su un'intestazione di colonna per ordinare (senza Shift, ordinamento semplice)", "de": "Auf eine Spaltenüberschrift klicken, um zu sortieren (ohne Shift, einfache Sortierung)"},"var __tab57=document.querySelector('.view-tab[data-view=\"table\"]');if(__tab57&&!__tab57.classList.contains('active')){__tab57.click();}if(!window.__lessonActionM57ListenerAdded){window.__lessonActionM57Handler=function(e){if(e.shiftKey)return;var th=e.target&&e.target.closest&&e.target.closest('.relation-th-sortable');if(!th)return;var col=parseInt(th.dataset.col);if(isNaN(col))return;setTimeout(function(){var st=window.__relationState;var crit=(st&&st.sortCriteria)||[];var hit=crit.find(function(c){return c.column===col;});if(hit){window.__lessonSortCol31First=col;window.__lessonDemo.completeActionFlow('-57','31',st);}},30);};document.addEventListener('click',window.__lessonActionM57Handler,false);window.__lessonActionM57ListenerAdded=true;window['__teardown_-57']=function(){if(window.__lessonActionM57Handler){document.removeEventListener('click',window.__lessonActionM57Handler,false);}window.__lessonActionM57ListenerAdded=false;window.__lessonActionM57Handler=null;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.relation-th-sortable');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.relation-th-sortable');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-57']){window['__teardown_-57']();window['__teardown_-57']=null;}window.__lessonActionM57ListenerAdded=false;",1],
    ["-58",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","31"]]},{"pt": "Mantenha Shift e clique noutro cabeçalho para acrescentar uma segunda ordenação (multi-coluna)", "en": "Hold Shift and click another header to add a second sort (multi-column)", "es": "Mantenga Shift y haga clic en otro encabezado para añadir una segunda ordenación (multi-columna)", "fr": "Maintenez Shift et cliquez sur un autre en-tête pour ajouter un second tri (multi-colonnes)", "it": "Tieni Shift e clicca su un'altra intestazione per aggiungere un secondo ordinamento (multi-colonna)", "de": "Shift halten und auf eine andere Spaltenüberschrift klicken, um eine zweite Sortierung hinzuzufügen (mehrspaltig)"},"var __tab58=document.querySelector('.view-tab[data-view=\"table\"]');if(__tab58&&!__tab58.classList.contains('active')){__tab58.click();}if(!window.__lessonActionM58ListenerAdded){window.__lessonActionM58Handler=function(e){if(!e.shiftKey)return;var th=e.target&&e.target.closest&&e.target.closest('.relation-th-sortable');if(!th)return;var col=parseInt(th.dataset.col);if(isNaN(col))return;setTimeout(function(){var st=window.__relationState;var crit=(st&&st.sortCriteria)||[];if(crit.length>=2){window.__lessonDemo.completeActionFlow('-58','31',st);}},30);};document.addEventListener('click',window.__lessonActionM58Handler,false);window.__lessonActionM58ListenerAdded=true;window['__teardown_-58']=function(){if(window.__lessonActionM58Handler){document.removeEventListener('click',window.__lessonActionM58Handler,false);}window.__lessonActionM58ListenerAdded=false;window.__lessonActionM58Handler=null;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var headers=document.querySelectorAll('.relation-th-sortable');if(!headers||headers.length<2){window.__lessonDemo.exitDemoMode();return;}var first=headers[0];first.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var fr=first.getBoundingClientRect();var fx=fr.left+fr.width/2-16;var fy=fr.top+fr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,fx,fy,1200);await window.__lessonDemo.simulateClickEffect(cursor);first.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){first.style.outline=''},2000);await window.__lessonDemo.wait(800);var second=headers[1];var sr=second.getBoundingClientRect();var sx=sr.left+sr.width/2-16;var sy=sr.top+sr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,fx,fy,sx,sy,1000);await window.__lessonDemo.simulateClickEffect(cursor);second.style.outline='3px dashed var(--accent,#3b82f6)';setTimeout(function(){second.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var hs=document.querySelectorAll('.relation-th-sortable');if(!hs||hs.length<2){window.__lessonDemo.exitDemoMode();return;}var f1=hs[0];f1.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r1=f1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);await window.__lessonDemo.wait(600);var s2=hs[1];var r2=s2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-58']){window['__teardown_-58']();window['__teardown_-58']=null;}window.__lessonActionM58ListenerAdded=false;",2],
    ["-59",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","31"]]},{"pt": "Limpe todas as ordenações ativas (clique nos cabeçalhos até remover ou use o painel de ordenação)", "en": "Clear all active sorts (click headers until removed, or use the sort panel)", "es": "Limpie todas las ordenaciones activas (haga clic en los encabezados hasta eliminarlas o use el panel de ordenación)", "fr": "Supprimez tous les tris actifs (cliquez sur les en-têtes jusqu'à les retirer ou utilisez le panneau de tri)", "it": "Rimuovi tutti gli ordinamenti attivi (clicca sulle intestazioni finché non vengono rimossi o usa il pannello di ordinamento)", "de": "Alle aktiven Sortierungen entfernen (auf Spaltenüberschriften klicken, bis sie verschwinden, oder das Sortierungsmenü verwenden)"},"var __tab59=document.querySelector('.view-tab[data-view=\"table\"]');if(__tab59&&!__tab59.classList.contains('active')){__tab59.click();}if(!window.__lessonActionM59ListenerAdded){window.__lessonActionM59PrevLen=((window.__relationState&&window.__relationState.sortCriteria)||[]).length;window.__lessonActionM59Handler=function(){setTimeout(function(){var st=window.__relationState;var crit=(st&&st.sortCriteria)||[];if(window.__lessonActionM59PrevLen>0&&crit.length===0){window.__lessonDemo.completeActionFlow('-59','31',st);}window.__lessonActionM59PrevLen=crit.length;},50);};document.addEventListener('click',window.__lessonActionM59Handler,false);window.__lessonActionM59ListenerAdded=true;window['__teardown_-59']=function(){if(window.__lessonActionM59Handler){document.removeEventListener('click',window.__lessonActionM59Handler,false);}window.__lessonActionM59ListenerAdded=false;window.__lessonActionM59Handler=null;window.__lessonActionM59PrevLen=0;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var indicators=document.querySelectorAll('.sort-indicator');var headers=document.querySelectorAll('.relation-th-sortable');if((!indicators||indicators.length===0)&&(!headers||headers.length===0)){window.__lessonDemo.exitDemoMode();return;}var firstTarget=indicators[0]||headers[0];firstTarget.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var fr=firstTarget.getBoundingClientRect();var fx=fr.left+fr.width/2-16;var fy=fr.top+fr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,fx,fy,1200);await window.__lessonDemo.simulateClickEffect(cursor);firstTarget.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){firstTarget.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var inds=document.querySelectorAll('.sort-indicator');var hs=document.querySelectorAll('.relation-th-sortable');var t2=inds[0]||hs[0];if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-59']){window['__teardown_-59']();window['__teardown_-59']=null;}window.__lessonActionM59ListenerAdded=false;window.__lessonSortCol31First=null;",3],
    ["-60",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","32"]]},{"pt":"Abrir o menu de coluna com clique direito","en":"Open the column menu with right-click","es":"Abrir menú de columna","fr":"Ouvrir le menu de colonne","it":"Aprire il menu colonna","de":"Spaltenmenü öffnen"},"if(!window.__lessonActionM60ListenerAdded){window.__lessonActionM60Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.relation-table th[data-col]');if(t){window.__lessonDemo.completeActionFlow('-60','32',window.__relationState);}};document.addEventListener('contextmenu',window.__lessonActionM60Handler,true);window.__lessonActionM60ListenerAdded=true;window['__teardown_-60']=function(){document.removeEventListener('contextmenu',window.__lessonActionM60Handler,true);window.__lessonActionM60ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-table thead');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(600);var target=document.querySelector('.relation-table th[data-col]');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}))};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-table thead');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(600);var t2=document.querySelector('.relation-table th[data-col]');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-60'])window['__teardown_-60']();",1],
    ["-61",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","32"]]},{"pt":"Aplicar um filtro de texto na coluna","en":"Apply a text filter on the column","es":"Aplicar un filtro de texto","fr":"Appliquer un filtre texte","it":"Applicare un filtro di testo","de":"Einen Textfilter anwenden"},"if(!window.__lessonActionM61ListenerAdded){window.__lessonActionM61Handler=function(e){var t=e.target;if(t&&t.matches&&(t.matches('.column-menu input[type=\"text\"]')||t.matches('.column-menu .filter-text-input'))&&t.value&&t.value.length>0){window.__lessonDemo.completeActionFlow('-61','32',window.__relationState);}};document.addEventListener('input',window.__lessonActionM61Handler,true);window.__lessonActionM61ListenerAdded=true;window['__teardown_-61']=function(){document.removeEventListener('input',window.__lessonActionM61Handler,true);window.__lessonActionM61ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-table th[data-col]');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));await window.__lessonDemo.wait(600);var target=document.querySelector('.column-menu .filter-text-input,.column-menu input[type=\"text\"]');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.focus()};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-table th[data-col]');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));await window.__lessonDemo.wait(600);var t2=document.querySelector('.column-menu .filter-text-input,.column-menu input[type=\"text\"]');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-61'])window['__teardown_-61']();",2],
    ["-62",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","32"]]},{"pt":"Ativar o agrupamento por esta coluna","en":"Enable grouping by this column","es":"Activar agrupamiento por columna","fr":"Activer le regroupement","it":"Attivare il raggruppamento","de":"Gruppierung aktivieren"},"if(!window.__lessonActionM62ListenerAdded){window.__lessonActionM62Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.column-menu-item[data-action=\"group-by\"]');if(t){window.__lessonDemo.completeActionFlow('-62','32',window.__relationState);}};document.addEventListener('click',window.__lessonActionM62Handler,true);window.__lessonActionM62ListenerAdded=true;window['__teardown_-62']=function(){document.removeEventListener('click',window.__lessonActionM62Handler,true);window.__lessonActionM62ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-table th[data-col]');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));await window.__lessonDemo.wait(600);var target=document.querySelector('.column-menu-item[data-action=\"group-by\"]');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.click()};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-table th[data-col]');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));await window.__lessonDemo.wait(600);var t2=document.querySelector('.column-menu-item[data-action=\"group-by\"]');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-62'])window['__teardown_-62']();",3],
    ["-63",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","32"]]},{"pt":"Explorar as opções de binning","en":"Explore the binning options","es":"Explorar opciones de binning","fr":"Explorer les options de binning","it":"Esplorare le opzioni di binning","de":"Binning-Optionen erkunden"},"if(!window.__lessonActionM63ListenerAdded){window.__lessonActionM63Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.accordion-header');if(t&&t.textContent&&t.textContent.toLowerCase().indexOf('bin')>=0){window.__lessonDemo.completeActionFlow('-63','32',window.__relationState);}};document.addEventListener('click',window.__lessonActionM63Handler,true);window.__lessonActionM63ListenerAdded=true;window['__teardown_-63']=function(){document.removeEventListener('click',window.__lessonActionM63Handler,true);window.__lessonActionM63ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.relation-table th[data-col]');if(!trigger){window.__lessonDemo.exitDemoMode();return;}var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16;var trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));await window.__lessonDemo.wait(600);var target=document.querySelector('.accordion-header');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);document.querySelectorAll('.accordion-header').forEach(function(a){if(a.textContent.toLowerCase().indexOf('bin')>=0)a.click()})};window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.relation-table th[data-col]');if(!t1){window.__lessonDemo.exitDemoMode();return;}var trigger=t1;var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);trigger.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));await window.__lessonDemo.wait(600);var t2=document.querySelector('.accordion-header');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-63'])window['__teardown_-63']();",4],
    ["-64",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","33"]]},{"pt": "Localizar uma coluna numérica para analisar", "en": "Locate a numeric column to analyse", "es": "Localizar una columna numérica para analizar", "fr": "Repérer une colonne numérique à analyser", "it": "Individuare una colonna numerica da analizzare", "de": "Eine numerische Spalte zum Analysieren finden"},"if(!window.__lessonAction64ListenerAdded){window.__lessonAction64Handler=function(e){var th=e.target.closest&&e.target.closest('.relation-table thead th[data-col]');if(!th)return;var ci=parseInt(th.getAttribute('data-col'));var st=window.__relationState;var numericTypes=['int','float','number','range'];if(st&&st.columnTypes&&numericTypes.indexOf(st.columnTypes[ci])>=0){window.__lessonDemo.completeActionFlow('-64','33',window.__relationState);}};document.addEventListener('click',window.__lessonAction64Handler,true);window.__lessonAction64ListenerAdded=true;window['__teardown_-64']=function(){document.removeEventListener('click',window.__lessonAction64Handler,true);window.__lessonAction64ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var numericTypes=['int','float','number','range'];var target=null;var ths=document.querySelectorAll('.relation-table thead th[data-col]');for(var i=0;i<ths.length;i++){var ci=parseInt(ths[i].getAttribute('data-col'));var st=window.__relationState;if(st&&st.columnTypes&&numericTypes.indexOf(st.columnTypes[ci])>=0){target=ths[i];break;}}if(!target)target=document.querySelector('.relation-table thead th[data-col]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1500);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline='';},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=null;var ths2=document.querySelectorAll('.relation-table thead th[data-col]');for(var j=0;j<ths2.length;j++){var ci2=parseInt(ths2[j].getAttribute('data-col'));var st2=window.__relationState;if(st2&&st2.columnTypes&&numericTypes.indexOf(st2.columnTypes[ci2])>=0){t2=ths2[j];break;}}if(!t2)t2=document.querySelector('.relation-table thead th[data-col]');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1500);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){t2.style.outline='';},2000);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-64'])window['__teardown_-64']();",1],
    ["-65",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","33"]]},{"pt": "Abrir o painel de estatísticas clicando no botão Σ no rodapé", "en": "Open the statistics panel by clicking the Σ button in the footer", "es": "Abrir el panel de estadísticas haciendo clic en el botón Σ del pie", "fr": "Ouvrir le panneau de statistiques en cliquant sur le bouton Σ du pied", "it": "Aprire il pannello statistiche cliccando sul pulsante Σ nel piè", "de": "Das Statistik-Panel über den Σ-Button in der Fußzeile öffnen"},"if(!window.__lessonAction65ListenerAdded){window.__lessonAction65Handler=function(e){var btn=e.target.closest&&e.target.closest('.btn-stats');if(btn){window.__lessonDemo.completeActionFlow('-65','33',window.__relationState);}};document.addEventListener('click',window.__lessonAction65Handler,true);window.__lessonAction65ListenerAdded=true;window['__teardown_-65']=function(){document.removeEventListener('click',window.__lessonAction65Handler,true);window.__lessonAction65ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var numericTypes=['int','float','number','range'];var target=null;var btns=document.querySelectorAll('.btn-stats');for(var i=0;i<btns.length;i++){var ci=parseInt(btns[i].getAttribute('data-col'));var st=window.__relationState;if(st&&st.columnTypes&&numericTypes.indexOf(st.columnTypes[ci])>=0){target=btns[i];break;}}if(!target)target=document.querySelector('.btn-stats');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1500);await window.__lessonDemo.simulateClickEffect(cursor);target.click();target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline='';},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=null;var btns2=document.querySelectorAll('.btn-stats');for(var j=0;j<btns2.length;j++){var ci2=parseInt(btns2[j].getAttribute('data-col'));var st2=window.__relationState;if(st2&&st2.columnTypes&&numericTypes.indexOf(st2.columnTypes[ci2])>=0){t2=btns2[j];break;}}if(!t2)t2=document.querySelector('.btn-stats');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(500);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1500);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){t2.style.outline='';},2000);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-65'])window['__teardown_-65']();",2],
    ["-66",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","33"]]},{"pt": "Explorar média, mediana, desvio-padrão e quartis no painel", "en": "Explore mean, median, standard deviation and quartiles in the panel", "es": "Explorar media, mediana, desviación estándar y cuartiles en el panel", "fr": "Explorer moyenne, médiane, écart-type et quartiles dans le panneau", "it": "Esplorare media, mediana, deviazione standard e quartili nel pannello", "de": "Mittelwert, Median, Standardabweichung und Quartile im Panel erkunden"},"if(!window.__lessonAction66ListenerAdded){window.__lessonAction66Handler=function(e){var p=e.target.closest&&e.target.closest('.stats-panel');if(p){window.__lessonDemo.completeActionFlow('-66','33',window.__relationState);}};document.addEventListener('click',window.__lessonAction66Handler,true);window.__lessonAction66ListenerAdded=true;window['__teardown_-66']=function(){document.removeEventListener('click',window.__lessonAction66Handler,true);window.__lessonAction66ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var numericTypes=['int','float','number','range'];var panel=document.querySelector('.stats-panel');if(!panel){var btn=null;var btns=document.querySelectorAll('.btn-stats');for(var i=0;i<btns.length;i++){var ci=parseInt(btns[i].getAttribute('data-col'));var st=window.__relationState;if(st&&st.columnTypes&&numericTypes.indexOf(st.columnTypes[ci])>=0){btn=btns[i];break;}}if(!btn)btn=document.querySelector('.btn-stats');if(btn){btn.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);btn.click();await window.__lessonDemo.wait(500);panel=document.querySelector('.stats-panel');}}if(!panel){window.__lessonDemo.exitDemoMode();return;}panel.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var rows=panel.querySelectorAll('.stats-row');var meanRow=null,medianRow=null,stdRow=null;for(var r=0;r<rows.length;r++){var txt=(rows[r].textContent||'').toLowerCase();if(!meanRow&&(txt.indexOf('méd')>=0||txt.indexOf('mean')>=0||txt.indexOf('media')>=0||txt.indexOf('mittel')>=0||txt.indexOf('moyenne')>=0))meanRow=rows[r];else if(!medianRow&&(txt.indexOf('median')>=0||txt.indexOf('median')>=0))medianRow=rows[r];else if(!stdRow&&(txt.indexOf('desv')>=0||txt.indexOf('std')>=0||txt.indexOf('écart')>=0||txt.indexOf('deviaz')>=0||txt.indexOf('standard')>=0||txt.indexOf('abweich')>=0))stdRow=rows[r];}var targets=[meanRow,medianRow,stdRow].filter(function(x){return x;});if(targets.length===0&&rows.length>0)targets=[rows[0]];var prevX=startX,prevY=startY;for(var k=0;k<targets.length;k++){var rr=targets[k].getBoundingClientRect();var ex=rr.left+rr.width/2-16,ey=rr.top+rr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,prevX,prevY,ex,ey,1100);await window.__lessonDemo.simulateClickEffect(cursor);targets[k].style.outline='3px solid var(--accent,#3b82f6)';targets[k].style.outlineOffset='2px';(function(t){setTimeout(function(){t.style.outline='';t.style.outlineOffset='';},2200);})(targets[k]);await window.__lessonDemo.wait(500);prevX=ex;prevY=ey;}window.__lessonDemo.showInteractivePrompt(async function(){var p2=document.querySelector('.stats-panel');if(!p2){window.__lessonDemo.exitDemoMode();return;}p2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var oc2=window.__lessonDemo.createOverlayAndCursor();var rr2=p2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,rr2.left+rr2.width/2-16,rr2.top+rr2.height/2-4,1500);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-66'])window['__teardown_-66']();",3],
    ["-67",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","34"]]},{"pt": "Abrir o menu Acções e clicar em 'Exportar para ficheiro' para abrir a janela de exportação", "en": "Open the Actions menu and click 'Export to file' to open the export dialog", "es": "Abrir el menú Acciones y hacer clic en 'Exportar a archivo' para abrir el diálogo de exportación", "fr": "Ouvrir le menu Actions et cliquer sur 'Exporter vers un fichier' pour ouvrir la boîte de dialogue d'exportation", "it": "Aprire il menu Azioni e cliccare su 'Esporta su file' per aprire la finestra di esportazione", "de": "Das Aktionen-Menü öffnen und auf 'In Datei exportieren' klicken, um den Exportdialog zu öffnen"},"if(!window.__lessonActionM67ListenerAdded){window.__lessonActionM67Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.column-menu-item[data-action=\"export-file\"]');if(t){window.__lessonDemo.completeActionFlow('-67','34',window.__relationState);}};document.addEventListener('click',window.__lessonActionM67Handler,true);window.__lessonActionM67ListenerAdded=true;window['__teardown_-67']=function(){if(window.__lessonActionM67Handler){document.removeEventListener('click',window.__lessonActionM67Handler,true);}window.__lessonActionM67ListenerAdded=false;window.__lessonActionM67Handler=null;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var trigger=document.querySelector('.always-visible-trigger');if(!trigger){window.__lessonDemo.exitDemoMode();return;}trigger.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=trigger.getBoundingClientRect();var trigX=tr.left+tr.width/2-16,trigY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,trigX,trigY,1200);await window.__lessonDemo.simulateClickEffect(cursor);trigger.click();await window.__lessonDemo.wait(600);var target=document.querySelector('.always-visible-menu .column-menu-item[data-action=\"export-file\"]');if(target){var r2=target.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,trigX,trigY,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.click();}window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t1=document.querySelector('.always-visible-trigger');if(!t1){window.__lessonDemo.exitDemoMode();return;}t1.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r1=t1.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r1.left+r1.width/2-16,r1.top+r1.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t1.click();await window.__lessonDemo.wait(600);var t2=document.querySelector('.always-visible-menu .column-menu-item[data-action=\"export-file\"]');if(t2){var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,r1.left+r1.width/2-16,r1.top+r1.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-67']){window['__teardown_-67']();window['__teardown_-67']=null;}",1],
    ["-68",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","34"]]},{"pt": "Selecionar o formato XML na lista de formatos (CSV, TSV, Excel, XML, ...)", "en": "Select the XML format from the list (CSV, TSV, Excel, XML, ...)", "es": "Seleccionar el formato XML en la lista (CSV, TSV, Excel, XML, ...)", "fr": "Sélectionner le format XML dans la liste (CSV, TSV, Excel, XML, ...)", "it": "Selezionare il formato XML dall'elenco (CSV, TSV, Excel, XML, ...)", "de": "Das XML-Format aus der Liste auswählen (CSV, TSV, Excel, XML, ...)"},"if(!document.querySelector('.export-dialog')){var av=document.querySelector('.always-visible-trigger');if(av){av.click();setTimeout(function(){var ef=document.querySelector('.always-visible-menu .column-menu-item[data-action=\"export-file\"]');if(ef)ef.click();},250);}}if(!window.__lessonActionM68ListenerAdded){window.__lessonActionM68Handler=function(e){var t=e.target;if(t&&t.matches&&t.matches('input[name=\"export-format\"][value=\"xml\"]')&&t.checked){window.__lessonDemo.completeActionFlow('-68','34',window.__relationState);}};document.addEventListener('change',window.__lessonActionM68Handler,true);document.addEventListener('click',window.__lessonActionM68Handler,true);window.__lessonActionM68ListenerAdded=true;window['__teardown_-68']=function(){if(window.__lessonActionM68Handler){document.removeEventListener('change',window.__lessonActionM68Handler,true);document.removeEventListener('click',window.__lessonActionM68Handler,true);}window.__lessonActionM68ListenerAdded=false;window.__lessonActionM68Handler=null;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;if(!document.querySelector('.export-dialog')){var av=document.querySelector('.always-visible-trigger');if(av){av.click();await window.__lessonDemo.wait(300);var ef=document.querySelector('.always-visible-menu .column-menu-item[data-action=\"export-file\"]');if(ef)ef.click();await window.__lessonDemo.wait(500);}}var target=document.querySelector('.export-dialog input[name=\"export-format\"][value=\"xml\"]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16,endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,window.innerWidth/2,window.innerHeight/2,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.click();target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2200);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();if(!document.querySelector('.export-dialog')){var av=document.querySelector('.always-visible-trigger');if(av){av.click();await window.__lessonDemo.wait(300);var ef=document.querySelector('.always-visible-menu .column-menu-item[data-action=\"export-file\"]');if(ef)ef.click();await window.__lessonDemo.wait(500);}}var t2=document.querySelector('.export-dialog input[name=\"export-format\"][value=\"xml\"]');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.click();},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-68']){window['__teardown_-68']();window['__teardown_-68']=null;}",2],
    ["-69",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","34"]]},{"pt": "Clicar em 'Confirmar' para gerar e descarregar o ficheiro exportado", "en": "Click 'Confirm' to generate and download the exported file", "es": "Hacer clic en 'Confirmar' para generar y descargar el archivo exportado", "fr": "Cliquer sur 'Confirmer' pour générer et télécharger le fichier exporté", "it": "Cliccare su 'Conferma' per generare e scaricare il file esportato", "de": "Auf 'Bestätigen' klicken, um die exportierte Datei zu erzeugen und herunterzuladen"},"if(!document.querySelector('.export-dialog')){var av=document.querySelector('.always-visible-trigger');if(av){av.click();setTimeout(function(){var ef=document.querySelector('.always-visible-menu .column-menu-item[data-action=\"export-file\"]');if(ef)ef.click();},250);}}if(!window.__lessonActionM69ListenerAdded){window.__lessonActionM69Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.export-confirm');if(t){window.__lessonDemo.completeActionFlow('-69','34',window.__relationState);}};document.addEventListener('click',window.__lessonActionM69Handler,true);window.__lessonActionM69ListenerAdded=true;window['__teardown_-69']=function(){if(window.__lessonActionM69Handler){document.removeEventListener('click',window.__lessonActionM69Handler,true);}window.__lessonActionM69ListenerAdded=false;window.__lessonActionM69Handler=null;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;if(!document.querySelector('.export-dialog')){var av=document.querySelector('.always-visible-trigger');if(av){av.click();await window.__lessonDemo.wait(300);var ef=document.querySelector('.always-visible-menu .column-menu-item[data-action=\"export-file\"]');if(ef)ef.click();await window.__lessonDemo.wait(500);}}var target=document.querySelector('.export-dialog .export-confirm');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16,endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,window.innerWidth/2,window.innerHeight/2,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2200);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();if(!document.querySelector('.export-dialog')){var av=document.querySelector('.always-visible-trigger');if(av){av.click();await window.__lessonDemo.wait(300);var ef=document.querySelector('.always-visible-menu .column-menu-item[data-action=\"export-file\"]');if(ef)ef.click();await window.__lessonDemo.wait(500);}}var t2=document.querySelector('.export-dialog .export-confirm');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-69']){window['__teardown_-69']();window['__teardown_-69']=null;}",3],
    ["-70",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","35"]]},{"pt": "Abrir a vista Pivot clicando no separador 'Pivot'", "en": "Open the Pivot view by clicking the 'Pivot' tab", "es": "Abrir la vista Pivot haciendo clic en la pestaña 'Pivot'", "fr": "Ouvrir la vue Pivot en cliquant sur l'onglet 'Pivot'", "it": "Aprire la vista Pivot cliccando sulla scheda 'Pivot'", "de": "Die Pivot-Ansicht durch Klick auf den 'Pivot'-Tab öffnen"},"if(!window.__lessonActionM70ListenerAdded){window.__lessonActionM70Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.view-tab[data-view=\"pivot\"]');if(t){window.__lessonDemo.completeActionFlow('-70','35',window.__relationState);}};document.addEventListener('click',window.__lessonActionM70Handler,true);window.__lessonActionM70ListenerAdded=true;window['__teardown_-70']=function(){if(window.__lessonActionM70Handler){document.removeEventListener('click',window.__lessonActionM70Handler,true);}window.__lessonActionM70ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.view-tab[data-view=\"pivot\"]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.view-tab[data-view=\"pivot\"]');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-70'])window['__teardown_-70']();",1],
    ["-71",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","35"]]},{"pt": "Escolher um campo no seletor 'Linhas' para definir as linhas da pivot", "en": "Pick a field in the 'Rows' selector to define the pivot rows", "es": "Elegir un campo en el selector 'Filas' para definir las filas de la pivot", "fr": "Choisir un champ dans le sélecteur 'Lignes' pour définir les lignes du pivot", "it": "Scegliere un campo nel selettore 'Righe' per definire le righe della pivot", "de": "Im 'Zeilen'-Auswahlmenü ein Feld wählen, um die Pivot-Zeilen festzulegen"},"if(!window.__lessonActionM71ListenerAdded){window.__lessonActionM71Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.pivot-rows');if(t){window.__lessonDemo.completeActionFlow('-71','35',window.__relationState);}};document.addEventListener('change',window.__lessonActionM71Handler,true);window.__lessonActionM71ListenerAdded=true;window['__teardown_-71']=function(){if(window.__lessonActionM71Handler){document.removeEventListener('change',window.__lessonActionM71Handler,true);}window.__lessonActionM71ListenerAdded=false;};var pt=document.querySelector('.view-tab[data-view=\"pivot\"]');if(pt && !pt.classList.contains('active'))pt.click();}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var pt=document.querySelector('.view-tab[data-view=\"pivot\"]');if(pt && !pt.classList.contains('active')){pt.click();await window.__lessonDemo.wait(500);}var target=document.querySelector('.pivot-rows');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.focus();target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2200);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var pt2=document.querySelector('.view-tab[data-view=\"pivot\"]');if(pt2 && !pt2.classList.contains('active')){pt2.click();await window.__lessonDemo.wait(500);}var t2=document.querySelector('.pivot-rows');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.focus();t2.style.outline='3px solid var(--accent,#3b82f6)';t2.style.outlineOffset='2px';setTimeout(function(){t2.style.outline='';t2.style.outlineOffset='';},2200);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-71'])window['__teardown_-71']();",2],
    ["-72",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","35"]]},{"pt": "Adicionar uma medida clicando em 'Adicionar valor' e escolhendo a função de agregação", "en": "Add a measure by clicking 'Add value' and choosing the aggregation function", "es": "Añadir una medida haciendo clic en 'Añadir valor' y eligiendo la agregación", "fr": "Ajouter une mesure en cliquant sur 'Ajouter une valeur' et en choisissant l'agrégation", "it": "Aggiungere una misura cliccando su 'Aggiungi valore' e scegliendo l'aggregazione", "de": "Eine Kennzahl durch Klick auf 'Wert hinzufügen' und Auswahl der Aggregation hinzufügen"},"if(!window.__lessonActionM72ListenerAdded){window.__lessonActionM72Handler=function(e){var t=e.target&&e.target.closest&&(e.target.closest('.pivot-value-col')||e.target.closest('.pivot-value-agg'));if(t){window.__lessonDemo.completeActionFlow('-72','35',window.__relationState);}};document.addEventListener('change',window.__lessonActionM72Handler,true);window.__lessonActionM72ListenerAdded=true;window['__teardown_-72']=function(){if(window.__lessonActionM72Handler){document.removeEventListener('change',window.__lessonActionM72Handler,true);}window.__lessonActionM72ListenerAdded=false;};var pt=document.querySelector('.view-tab[data-view=\"pivot\"]');if(pt && !pt.classList.contains('active'))pt.click();setTimeout(function(){if(!document.querySelector('.pivot-value-col')){var addBtn=document.querySelector('.btn-add-pivot-value');if(addBtn)addBtn.click();}},250);}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var pt=document.querySelector('.view-tab[data-view=\"pivot\"]');if(pt && !pt.classList.contains('active')){pt.click();await window.__lessonDemo.wait(500);}if(!document.querySelector('.pivot-value-col')){var addBtn=document.querySelector('.btn-add-pivot-value');if(addBtn){addBtn.click();await window.__lessonDemo.wait(400);}}var target=document.querySelector('.pivot-value-col');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.focus();target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';var aggSel=document.querySelector('.pivot-value-agg');if(aggSel){aggSel.style.outline='3px solid var(--accent,#3b82f6)';aggSel.style.outlineOffset='2px';}setTimeout(function(){target.style.outline='';target.style.outlineOffset='';if(aggSel){aggSel.style.outline='';aggSel.style.outlineOffset='';}},2200);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var pt2=document.querySelector('.view-tab[data-view=\"pivot\"]');if(pt2 && !pt2.classList.contains('active')){pt2.click();await window.__lessonDemo.wait(500);}if(!document.querySelector('.pivot-value-col')){var addBtn2=document.querySelector('.btn-add-pivot-value');if(addBtn2){addBtn2.click();await window.__lessonDemo.wait(400);}}var t2=document.querySelector('.pivot-value-col');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.focus();t2.style.outline='3px solid var(--accent,#3b82f6)';t2.style.outlineOffset='2px';setTimeout(function(){t2.style.outline='';t2.style.outlineOffset='';},2200);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-72'])window['__teardown_-72']();",4],
    ["-101",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","35"]]},{"pt": "Escolher um campo no seletor 'Colunas' para definir as colunas da pivot", "en": "Pick a field in the 'Columns' selector to define the pivot columns", "es": "Elegir un campo en el selector 'Columnas' para definir las columnas de la pivot", "fr": "Choisir un champ dans le sélecteur 'Colonnes' pour définir les colonnes du pivot", "it": "Scegliere un campo nel selettore 'Colonne' per definire le colonne della pivot", "de": "Im 'Spalten'-Auswahlmenü ein Feld wählen, um die Pivot-Spalten festzulegen"},"if(!window.__lessonActionM101ListenerAdded){window.__lessonActionM101Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.pivot-cols');if(t){window.__lessonDemo.completeActionFlow('-101','35',window.__relationState);}};document.addEventListener('change',window.__lessonActionM101Handler,true);window.__lessonActionM101ListenerAdded=true;window['__teardown_-101']=function(){if(window.__lessonActionM101Handler){document.removeEventListener('change',window.__lessonActionM101Handler,true);}window.__lessonActionM101ListenerAdded=false;};var pt=document.querySelector('.view-tab[data-view=\"pivot\"]');if(pt && !pt.classList.contains('active'))pt.click();}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var pt=document.querySelector('.view-tab[data-view=\"pivot\"]');if(pt && !pt.classList.contains('active')){pt.click();await window.__lessonDemo.wait(500);}var target=document.querySelector('.pivot-cols');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.focus();target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2200);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var pt2=document.querySelector('.view-tab[data-view=\"pivot\"]');if(pt2 && !pt2.classList.contains('active')){pt2.click();await window.__lessonDemo.wait(500);}var t2=document.querySelector('.pivot-cols');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.focus();t2.style.outline='3px solid var(--accent,#3b82f6)';t2.style.outlineOffset='2px';setTimeout(function(){t2.style.outline='';t2.style.outlineOffset='';},2200);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-101'])window['__teardown_-101']();",3],
    ["-73",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","35"]]},{"pt": "Gerar a tabela pivot clicando em 'Gerar'", "en": "Generate the pivot table by clicking 'Generate'", "es": "Generar la tabla pivot haciendo clic en 'Generar'", "fr": "Générer le tableau pivot en cliquant sur 'Générer'", "it": "Generare la tabella pivot cliccando su 'Genera'", "de": "Die Pivot-Tabelle durch Klick auf 'Generieren' erstellen"},"if(!window.__lessonActionM73ListenerAdded){window.__lessonActionM73Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.btn-generate-pivot');if(t){window.__lessonDemo.completeActionFlow('-73','35',window.__relationState);}};document.addEventListener('click',window.__lessonActionM73Handler,true);window.__lessonActionM73ListenerAdded=true;window['__teardown_-73']=function(){if(window.__lessonActionM73Handler){document.removeEventListener('click',window.__lessonActionM73Handler,true);}window.__lessonActionM73ListenerAdded=false;};var pt=document.querySelector('.view-tab[data-view=\"pivot\"]');if(pt && !pt.classList.contains('active'))pt.click();}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var pt=document.querySelector('.view-tab[data-view=\"pivot\"]');if(pt && !pt.classList.contains('active')){pt.click();await window.__lessonDemo.wait(500);}var target=document.querySelector('.btn-generate-pivot');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var pt2=document.querySelector('.view-tab[data-view=\"pivot\"]');if(pt2 && !pt2.classList.contains('active')){pt2.click();await window.__lessonDemo.wait(500);}var t2=document.querySelector('.btn-generate-pivot');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-73'])window['__teardown_-73']();",5],
    ["-74",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","36"]]},{"pt":"Clicar no separador 'Análise' para abrir a vista de análise","en":"Click the 'Analysis' tab to open the analysis view","es":"Hacer clic en la pestaña 'Análisis' para abrir la vista","fr":"Cliquer sur l'onglet 'Analyse' pour ouvrir la vue","it":"Cliccare sulla scheda 'Analisi' per aprire la vista","de":"Auf den Reiter 'Analyse' klicken, um die Ansicht zu öffnen"},"if(!window.__lessonActionM74ListenerAdded){window.__lessonActionM74Handler=function(){window.__lessonDemo.completeActionFlow('-74','36',window.__relationState);};var el=document.querySelector('.view-tab[data-view=\"analysis\"]');if(el){el.addEventListener('click',window.__lessonActionM74Handler);window.__lessonActionM74ListenerAdded=true;}window['__teardown_-74']=function(){var el2=document.querySelector('.view-tab[data-view=\"analysis\"]');if(el2&&window.__lessonActionM74Handler){el2.removeEventListener('click',window.__lessonActionM74Handler);}window.__lessonActionM74ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.view-tab[data-view=\"analysis\"]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({block:'center',behavior:'smooth'});await window.__lessonDemo.wait(300);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16,endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.view-tab[data-view=\"analysis\"]');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-74'])window['__teardown_-74']();",1],
    ["-75",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","36"]]},{"pt":"Selecionar duas colunas numéricas e clicar em 'Calcular' para obter a correlação","en":"Select two numeric columns and click 'Calculate' to compute the correlation","es":"Seleccionar dos columnas numéricas y hacer clic en 'Calcular' para obtener la correlación","fr":"Sélectionner deux colonnes numériques et cliquer sur 'Calculer' pour obtenir la corrélation","it":"Selezionare due colonne numeriche e cliccare su 'Calcola' per ottenere la correlazione","de":"Zwei numerische Spalten auswählen und auf 'Berechnen' klicken, um die Korrelation zu erhalten"},"if(!window.__lessonActionM75ListenerAdded){window.__lessonActionM75Handler=function(){window.__lessonDemo.completeActionFlow('-75','36',window.__relationState);};var anaTab=document.querySelector('.view-tab[data-view=\"analysis\"]');if(anaTab&&!anaTab.classList.contains('active'))anaTab.click();var sub=document.querySelector('.analysis-sub-tab[data-subtab=\"pairwise\"]');if(sub&&!sub.classList.contains('active'))sub.click();var btn=document.querySelector('.analysis-pairwise .btn-calculate-corr');if(btn){btn.addEventListener('click',window.__lessonActionM75Handler);window.__lessonActionM75ListenerAdded=true;}window['__teardown_-75']=function(){var btn2=document.querySelector('.analysis-pairwise .btn-calculate-corr');if(btn2&&window.__lessonActionM75Handler){btn2.removeEventListener('click',window.__lessonActionM75Handler);}window.__lessonActionM75ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var anaTab=document.querySelector('.view-tab[data-view=\"analysis\"]');if(anaTab&&!anaTab.classList.contains('active')){anaTab.click();await window.__lessonDemo.wait(400);}var sub=document.querySelector('.analysis-sub-tab[data-subtab=\"pairwise\"]');if(sub&&!sub.classList.contains('active')){sub.click();await window.__lessonDemo.wait(300);}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var colX=document.querySelector('.analysis-pairwise .corr-col-x');if(!colX){window.__lessonDemo.exitDemoMode();return;}colX.scrollIntoView({block:'center',behavior:'smooth'});await window.__lessonDemo.wait(300);var rX=colX.getBoundingClientRect();var xX=rX.left+rX.width/2-16,xY=rX.top+rX.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,xX,xY,1100);await window.__lessonDemo.simulateClickEffect(cursor);if(colX.options.length>1){colX.selectedIndex=1;colX.dispatchEvent(new Event('change',{bubbles:true}));}var colY=document.querySelector('.analysis-pairwise .corr-col-y');if(colY){var rY=colY.getBoundingClientRect();var yX=rY.left+rY.width/2-16,yY=rY.top+rY.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,xX,xY,yX,yY,900);await window.__lessonDemo.simulateClickEffect(cursor);if(colY.options.length>2){colY.selectedIndex=2;}else if(colY.options.length>1){colY.selectedIndex=1;}colY.dispatchEvent(new Event('change',{bubbles:true}));xX=yX;xY=yY;}var btn=document.querySelector('.analysis-pairwise .btn-calculate-corr');if(btn){var rB=btn.getBoundingClientRect();var bX=rB.left+rB.width/2-16,bY=rB.top+rB.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,xX,xY,bX,bY,900);await window.__lessonDemo.simulateClickEffect(cursor);btn.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){btn.style.outline=''},2000);}window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var b2=document.querySelector('.analysis-pairwise .btn-calculate-corr');if(!b2){window.__lessonDemo.exitDemoMode();return;}var r2=b2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-75'])window['__teardown_-75']();",2],
    ["-76",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","36"]]},{"pt":"Abrir o sub-separador 'Matriz' e calcular a matriz de correlação entre todas as colunas","en":"Open the 'Matrix' sub-tab and calculate the correlation matrix between all columns","es":"Abrir la sub-pestaña 'Matriz' y calcular la matriz de correlación entre todas las columnas","fr":"Ouvrir le sous-onglet 'Matrice' et calculer la matrice de corrélation entre toutes les colonnes","it":"Aprire la sotto-scheda 'Matrice' e calcolare la matrice di correlazione tra tutte le colonne","de":"Den Unter-Reiter 'Matrix' öffnen und die Korrelationsmatrix zwischen allen Spalten berechnen"},"if(!window.__lessonActionM76ListenerAdded){window.__lessonActionM76Handler=function(){window.__lessonDemo.completeActionFlow('-76','36',window.__relationState);};var anaTab=document.querySelector('.view-tab[data-view=\"analysis\"]');if(anaTab&&!anaTab.classList.contains('active'))anaTab.click();var sub=document.querySelector('.analysis-sub-tab[data-subtab=\"matrix\"]');if(sub&&!sub.classList.contains('active'))sub.click();var btn=document.querySelector('.analysis-matrix .btn-calculate-matrix');if(btn){btn.addEventListener('click',window.__lessonActionM76Handler);window.__lessonActionM76ListenerAdded=true;}window['__teardown_-76']=function(){var btn2=document.querySelector('.analysis-matrix .btn-calculate-matrix');if(btn2&&window.__lessonActionM76Handler){btn2.removeEventListener('click',window.__lessonActionM76Handler);}window.__lessonActionM76ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var anaTab=document.querySelector('.view-tab[data-view=\"analysis\"]');if(anaTab&&!anaTab.classList.contains('active')){anaTab.click();await window.__lessonDemo.wait(400);}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var sub=document.querySelector('.analysis-sub-tab[data-subtab=\"matrix\"]');if(!sub){window.__lessonDemo.exitDemoMode();return;}sub.scrollIntoView({block:'center',behavior:'smooth'});await window.__lessonDemo.wait(300);var rS=sub.getBoundingClientRect();var sX=rS.left+rS.width/2-16,sY=rS.top+rS.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,sX,sY,1100);await window.__lessonDemo.simulateClickEffect(cursor);if(!sub.classList.contains('active'))sub.click();await window.__lessonDemo.wait(400);var btn=document.querySelector('.analysis-matrix .btn-calculate-matrix');if(btn){btn.scrollIntoView({block:'center',behavior:'smooth'});await window.__lessonDemo.wait(300);var rB=btn.getBoundingClientRect();var bX=rB.left+rB.width/2-16,bY=rB.top+rB.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,sX,sY,bX,bY,1000);await window.__lessonDemo.simulateClickEffect(cursor);btn.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){btn.style.outline=''},2000);}window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var s2=document.querySelector('.analysis-sub-tab[data-subtab=\"matrix\"]');if(!s2){window.__lessonDemo.exitDemoMode();return;}var rs=s2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,rs.left+rs.width/2-16,rs.top+rs.height/2-4,1100);await window.__lessonDemo.simulateClickEffect(oc2.cursor);if(!s2.classList.contains('active'))s2.click();await window.__lessonDemo.wait(400);var b2=document.querySelector('.analysis-matrix .btn-calculate-matrix');if(b2){var rb=b2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,rs.left+rs.width/2-16,rs.top+rs.height/2-4,rb.left+rb.width/2-16,rb.top+rb.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-76'])window['__teardown_-76']();",3],
    ["-77",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","36"]]},{"pt":"Abrir o sub-separador 'Clustering' e correr o algoritmo t-SNE para visualizar grupos","en":"Open the 'Clustering' sub-tab and run the t-SNE algorithm to visualize groups","es":"Abrir la sub-pestaña 'Clustering' y ejecutar el algoritmo t-SNE para visualizar grupos","fr":"Ouvrir le sous-onglet 'Clustering' et exécuter l'algorithme t-SNE pour visualiser les groupes","it":"Aprire la sotto-scheda 'Clustering' ed eseguire l'algoritmo t-SNE per visualizzare i gruppi","de":"Den Unter-Reiter 'Clustering' öffnen und den t-SNE-Algorithmus ausführen, um Gruppen zu visualisieren"},"if(!window.__lessonActionM77ListenerAdded){window.__lessonActionM77Handler=function(){window.__lessonDemo.completeActionFlow('-77','36',window.__relationState);};var anaTab=document.querySelector('.view-tab[data-view=\"analysis\"]');if(anaTab&&!anaTab.classList.contains('active'))anaTab.click();var sub=document.querySelector('.analysis-sub-tab[data-subtab=\"clustering\"]');if(sub&&!sub.classList.contains('active'))sub.click();var btn=document.querySelector('.analysis-clustering .btn-run-clustering');if(btn){btn.addEventListener('click',window.__lessonActionM77Handler);window.__lessonActionM77ListenerAdded=true;}window['__teardown_-77']=function(){var btn2=document.querySelector('.analysis-clustering .btn-run-clustering');if(btn2&&window.__lessonActionM77Handler){btn2.removeEventListener('click',window.__lessonActionM77Handler);}window.__lessonActionM77ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var anaTab=document.querySelector('.view-tab[data-view=\"analysis\"]');if(anaTab&&!anaTab.classList.contains('active')){anaTab.click();await window.__lessonDemo.wait(400);}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var sub=document.querySelector('.analysis-sub-tab[data-subtab=\"clustering\"]');if(!sub){window.__lessonDemo.exitDemoMode();return;}sub.scrollIntoView({block:'center',behavior:'smooth'});await window.__lessonDemo.wait(300);var rS=sub.getBoundingClientRect();var sX=rS.left+rS.width/2-16,sY=rS.top+rS.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,sX,sY,1100);await window.__lessonDemo.simulateClickEffect(cursor);if(!sub.classList.contains('active'))sub.click();await window.__lessonDemo.wait(400);var btn=document.querySelector('.analysis-clustering .btn-run-clustering');if(btn){btn.scrollIntoView({block:'center',behavior:'smooth'});await window.__lessonDemo.wait(300);var rB=btn.getBoundingClientRect();var bX=rB.left+rB.width/2-16,bY=rB.top+rB.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,sX,sY,bX,bY,1000);await window.__lessonDemo.simulateClickEffect(cursor);btn.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){btn.style.outline=''},2000);}window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var s2=document.querySelector('.analysis-sub-tab[data-subtab=\"clustering\"]');if(!s2){window.__lessonDemo.exitDemoMode();return;}var rs=s2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,rs.left+rs.width/2-16,rs.top+rs.height/2-4,1100);await window.__lessonDemo.simulateClickEffect(oc2.cursor);if(!s2.classList.contains('active'))s2.click();await window.__lessonDemo.wait(400);var b2=document.querySelector('.analysis-clustering .btn-run-clustering');if(b2){var rb=b2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,rs.left+rs.width/2-16,rs.top+rs.height/2-4,rb.left+rb.width/2-16,rb.top+rb.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);}},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-77'])window['__teardown_-77']();",4],
    ["-78",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","37"]]},{"pt": "Clicar no tab 'IA' para abrir a vista de assistente", "en": "Click the 'AI' tab to open the assistant view", "es": "Hacer clic en la pestaña 'IA' para abrir la vista", "fr": "Cliquer sur l'onglet 'IA' pour ouvrir la vue", "it": "Cliccare sulla scheda 'IA' per aprire la vista", "de": "Auf den 'KI'-Tab klicken, um die Ansicht zu öffnen"},"var __tableTab78=document.querySelector('.view-tab[data-view=\"table\"]');if(__tableTab78&&!__tableTab78.classList.contains('active')){__tableTab78.click();}if(!window.__lessonAction78ListenerAdded){window.__lessonAction78Handler=function(){window.__lessonDemo.completeActionFlow('-78','37',window.__relationState);};var el=document.querySelector('.view-tab[data-view=\"ai\"]');if(el){el.addEventListener('click',window.__lessonAction78Handler);window.__lessonAction78ListenerAdded=true;}window['__teardown_-78']=function(){var el2=document.querySelector('.view-tab[data-view=\"ai\"]');if(el2&&window.__lessonAction78Handler){el2.removeEventListener('click',window.__lessonAction78Handler);}window.__lessonAction78ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.view-tab[data-view=\"ai\"]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.click();window.__lessonDemo.showInteractivePrompt(async function(){var __tab=document.querySelector('.view-tab[data-view=\"table\"]');if(__tab&&!__tab.classList.contains('active')){__tab.click();await window.__lessonDemo.wait(300);}var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.view-tab[data-view=\"ai\"]');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.click();},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-78'])window['__teardown_-78']();",1],
    ["-79",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","37"]]},{"pt": "Clicar no campo de pergunta e escrever uma questão sobre os dados", "en": "Click the question field and type a question about the data", "es": "Hacer clic en el campo de pregunta y escribir una cuestión sobre los datos", "fr": "Cliquer dans le champ et taper une question sur les données", "it": "Cliccare sul campo e digitare una domanda sui dati", "de": "Auf das Frage-Feld klicken und eine Frage zu den Daten eingeben"},"var __aiTab79=document.querySelector('.view-tab[data-view=\"ai\"]');if(__aiTab79&&!__aiTab79.classList.contains('active')){__aiTab79.click();}if(!window.__lessonAction79ListenerAdded){window.__lessonAction79Handler=function(e){var inp=document.querySelector('.ai-question');if(inp&&inp.value&&inp.value.trim().length>2){window.__lessonDemo.completeActionFlow('-79','37',window.__relationState);}};document.addEventListener('input',window.__lessonAction79Handler,true);window.__lessonAction79ListenerAdded=true;window['__teardown_-79']=function(){if(window.__lessonAction79Handler){document.removeEventListener('input',window.__lessonAction79Handler,true);}window.__lessonAction79ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var __aiTab=document.querySelector('.view-tab[data-view=\"ai\"]');if(__aiTab&&!__aiTab.classList.contains('active')){__aiTab.click();await window.__lessonDemo.wait(500);}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.ai-question');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.focus();target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var __t=document.querySelector('.view-tab[data-view=\"ai\"]');if(__t&&!__t.classList.contains('active')){__t.click();await window.__lessonDemo.wait(300);}var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.ai-question');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.focus();},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-79'])window['__teardown_-79']();",2],
    ["-80",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","37"]]},{"pt": "Submeter a pergunta clicando em Enviar (ou premindo Enter) e ver a resposta da IA", "en": "Submit the question by clicking Send (or pressing Enter) and view the AI response", "es": "Enviar la pregunta haciendo clic en Enviar (o pulsando Enter) y ver la respuesta", "fr": "Soumettre la question en cliquant sur Envoyer (ou en appuyant sur Entrée) et voir la réponse", "it": "Inviare la domanda cliccando su Invia (o premendo Invio) e vedere la risposta", "de": "Frage durch Klick auf Senden (oder Drücken von Enter) absenden und Antwort ansehen"},"var __aiTab80=document.querySelector('.view-tab[data-view=\"ai\"]');if(__aiTab80&&!__aiTab80.classList.contains('active')){__aiTab80.click();}if(!window.__lessonAction80ListenerAdded){window.__lessonAction80ClickHandler=function(e){if(!e.target||!e.target.closest)return;if(!e.target.closest('.btn-ai-ask'))return;var inp=document.querySelector('.ai-question');if(!inp||!inp.value||inp.value.trim().length<3)return;window.__lessonDemo.completeActionFlow('-80','37',window.__relationState);};window.__lessonAction80KeyHandler=function(e){if(e.key!=='Enter')return;if(!e.target||!e.target.matches)return;if(!e.target.matches('.ai-question,.ai-question-input'))return;if(!e.target.value||e.target.value.trim().length<3)return;window.__lessonDemo.completeActionFlow('-80','37',window.__relationState);};document.addEventListener('click',window.__lessonAction80ClickHandler,true);document.addEventListener('keydown',window.__lessonAction80KeyHandler,true);window.__lessonAction80ListenerAdded=true;window['__teardown_-80']=function(){if(window.__lessonAction80ClickHandler){document.removeEventListener('click',window.__lessonAction80ClickHandler,true);}if(window.__lessonAction80KeyHandler){document.removeEventListener('keydown',window.__lessonAction80KeyHandler,true);}window.__lessonAction80ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var __aiTab=document.querySelector('.view-tab[data-view=\"ai\"]');if(__aiTab&&!__aiTab.classList.contains('active')){__aiTab.click();await window.__lessonDemo.wait(500);}var __qInput=document.querySelector('.ai-question');if(__qInput&&!__qInput.value){__qInput.value='Show me a summary of the data';__qInput.dispatchEvent(new Event('input',{bubbles:true}));}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.btn-ai-ask');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);try{target.click();}catch(_e){}window.__lessonDemo.showInteractivePrompt(async function(){var __t=document.querySelector('.view-tab[data-view=\"ai\"]');if(__t&&!__t.classList.contains('active')){__t.click();await window.__lessonDemo.wait(300);}var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.btn-ai-ask');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-80'])window['__teardown_-80']();",3],
    ["-81",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","38"]]},{"pt":"Clique com o botão direito (ou prima longamente em mobile) num cabeçalho de coluna para abrir o menu de coluna","en":"Right-click (or long-press on mobile) a column header to open the column menu","es":"Haga clic derecho (o pulsación larga en móvil) en una cabecera de columna para abrir el menú","fr":"Cliquez avec le bouton droit (ou appui long sur mobile) sur un en-tête de colonne pour ouvrir le menu","it":"Fai clic destro (o pressione lunga su mobile) su un'intestazione di colonna per aprire il menu","de":"Rechtsklick (oder lange Berührung auf Mobil) auf eine Spaltenüberschrift, um das Spaltenmenü zu öffnen"},"if(!window.__lessonAction81ListenerAdded){window.__lessonAction81Handler=function(){window.__lessonDemo.completeActionFlow('-81','38',window.__relationState);};var __tt81=document.querySelector('.view-tab[data-view=\"table\"]');if(__tt81&&!__tt81.classList.contains('active')){__tt81.click();}var __el81=document.querySelector('.relation-table th[data-col]');if(__el81){__el81.addEventListener('contextmenu',window.__lessonAction81Handler,true);window.__lessonAction81ListenerAdded=true;__el81.style.outline='3px solid var(--accent,#3b82f6)';__el81.style.outlineOffset='4px';setTimeout(function(){__el81.style.outline='';__el81.style.outlineOffset='';},2500);}window['__teardown_-81']=function(){var __el81b=document.querySelector('.relation-table th[data-col]');if(__el81b&&window.__lessonAction81Handler){__el81b.removeEventListener('contextmenu',window.__lessonAction81Handler,true);__el81b.style.outline='';__el81b.style.outlineOffset='';}window.__lessonAction81ListenerAdded=false;};}","//INTERACTIVE\n  window.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var __tt=document.querySelector('.view-tab[data-view=\"table\"]');if(__tt&&!__tt.classList.contains('active')){__tt.click();await window.__lessonDemo.wait(400);}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor,overlay=oc.overlay;var target=document.querySelector('.relation-table th[data-col]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16,endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,window.innerWidth/2,window.innerHeight/2,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:tr.left+tr.width/2,clientY:tr.bottom}));await window.__lessonDemo.wait(400);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.relation-table th[data-col]');if(!t2){window.__lessonDemo.exitDemoMode();return;}var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:r2.left+r2.width/2,clientY:r2.bottom}));},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-81'])window['__teardown_-81']();",1],
    ["-82",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","38"]]},{"pt":"No menu da coluna, clique no separador \"Formatação\" para expandir as opções de formatação condicional","en":"In the column menu, click the \"Formatting\" section to expand the conditional formatting options","es":"En el menú de columna, haga clic en \"Formato\" para expandir las opciones de formato condicional","fr":"Dans le menu de colonne, cliquez sur \"Mise en forme\" pour développer les options de mise en forme conditionnelle","it":"Nel menu colonna, fai clic su \"Formattazione\" per espandere le opzioni di formattazione condizionale","de":"Klicken Sie im Spaltenmenü auf \"Formatierung\", um die Optionen für bedingte Formatierung zu erweitern"},"if(!window.__lessonAction82ListenerAdded){window.__lessonAction82Handler=function(){window.__lessonDemo.completeActionFlow('-82','38',window.__relationState);};var __tt82=document.querySelector('.view-tab[data-view=\"table\"]');if(__tt82&&!__tt82.classList.contains('active')){__tt82.click();}var __open82=function(){if(!document.querySelector('.column-menu')){var __th82=document.querySelector('.relation-table th[data-col]');if(__th82){var __r82=__th82.getBoundingClientRect();__th82.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:__r82.left+__r82.width/2,clientY:__r82.bottom}));}}};__open82();setTimeout(function(){var __hdr82=document.querySelector('.column-menu .accordion-section[data-section=\"formatting\"] .accordion-header');if(__hdr82){__hdr82.addEventListener('click',window.__lessonAction82Handler,true);window.__lessonAction82ListenerAdded=true;__hdr82.style.outline='3px solid var(--accent,#3b82f6)';__hdr82.style.outlineOffset='2px';}},350);window['__teardown_-82']=function(){var __hdr82b=document.querySelector('.column-menu .accordion-section[data-section=\"formatting\"] .accordion-header');if(__hdr82b&&window.__lessonAction82Handler){__hdr82b.removeEventListener('click',window.__lessonAction82Handler,true);__hdr82b.style.outline='';__hdr82b.style.outlineOffset='';}window.__lessonAction82ListenerAdded=false;};}","//INTERACTIVE\n  window.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var __tt=document.querySelector('.view-tab[data-view=\"table\"]');if(__tt&&!__tt.classList.contains('active')){__tt.click();await window.__lessonDemo.wait(400);}if(!document.querySelector('.column-menu')){var th=document.querySelector('.relation-table th[data-col]');if(!th){window.__lessonDemo.exitDemoMode();return;}var r=th.getBoundingClientRect();th.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:r.left+r.width/2,clientY:r.bottom}));}await window.__lessonDemo.wait(500);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor,overlay=oc.overlay;var hdr=document.querySelector('.column-menu .accordion-section[data-section=\"formatting\"] .accordion-header');if(!hdr){window.__lessonDemo.exitDemoMode();return;}hdr.scrollIntoView({behavior:'smooth',block:'nearest'});await window.__lessonDemo.wait(300);var hr=hdr.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,window.innerWidth/2,window.innerHeight/2,hr.left+hr.width/2-16,hr.top+hr.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(cursor);hdr.style.outline='3px solid var(--accent,#3b82f6)';hdr.style.outlineOffset='2px';setTimeout(function(){hdr.style.outline='';hdr.style.outlineOffset='';},2500);window.__lessonDemo.showInteractivePrompt(async function(){if(!document.querySelector('.column-menu')){var th2=document.querySelector('.relation-table th[data-col]');if(th2){var r2=th2.getBoundingClientRect();th2.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:r2.left+r2.width/2,clientY:r2.bottom}));}await window.__lessonDemo.wait(400);}var oc2=window.__lessonDemo.createOverlayAndCursor();var h2=document.querySelector('.column-menu .accordion-section[data-section=\"formatting\"] .accordion-header');if(!h2){window.__lessonDemo.exitDemoMode();return;}var hr2=h2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,hr2.left+hr2.width/2-16,hr2.top+hr2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);h2.click();},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-82'])window['__teardown_-82']();",2],
    ["-83",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","38"]]},{"pt":"Clique em \"Barra de cor\" para aplicar barras de dados que mostram a magnitude de cada valor","en":"Click \"Color bar\" to apply data bars that visualize the magnitude of each value","es":"Haga clic en \"Barra de color\" para aplicar barras de datos que muestran la magnitud de cada valor","fr":"Cliquez sur \"Barre de couleur\" pour appliquer des barres de données illustrant la magnitude de chaque valeur","it":"Fai clic su \"Barra colore\" per applicare barre dati che mostrano la grandezza di ogni valore","de":"Klicken Sie auf \"Farbbalken\", um Datenbalken anzuwenden, die die Größe jedes Wertes zeigen"},"if(!window.__lessonAction83ListenerAdded){window.__lessonAction83Handler=function(){window.__lessonDemo.completeActionFlow('-83','38',window.__relationState);};var __tt83=document.querySelector('.view-tab[data-view=\"table\"]');if(__tt83&&!__tt83.classList.contains('active')){__tt83.click();}if(!document.querySelector('.column-menu')){var __th83=document.querySelector('.relation-table th[data-col]');if(__th83){var __r83=__th83.getBoundingClientRect();__th83.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:__r83.left+__r83.width/2,clientY:__r83.bottom}));}}setTimeout(function(){var __sec83=document.querySelector('.column-menu .accordion-section[data-section=\"formatting\"]');if(__sec83&&!__sec83.classList.contains('open')){var __h83=__sec83.querySelector('.accordion-header');if(__h83)__h83.click();}setTimeout(function(){var __btn83=document.querySelector('.column-menu .column-menu-item[data-action=\"format-databar\"]');if(__btn83){__btn83.addEventListener('click',window.__lessonAction83Handler,true);window.__lessonAction83ListenerAdded=true;__btn83.style.outline='3px solid var(--accent,#3b82f6)';__btn83.style.outlineOffset='2px';}},250);},350);window['__teardown_-83']=function(){var __btn83b=document.querySelector('.column-menu .column-menu-item[data-action=\"format-databar\"]');if(__btn83b&&window.__lessonAction83Handler){__btn83b.removeEventListener('click',window.__lessonAction83Handler,true);__btn83b.style.outline='';__btn83b.style.outlineOffset='';}window.__lessonAction83ListenerAdded=false;};}","//INTERACTIVE\n  window.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var __tt=document.querySelector('.view-tab[data-view=\"table\"]');if(__tt&&!__tt.classList.contains('active')){__tt.click();await window.__lessonDemo.wait(400);}if(!document.querySelector('.column-menu')){var th=document.querySelector('.relation-table th[data-col]');if(!th){window.__lessonDemo.exitDemoMode();return;}var r=th.getBoundingClientRect();th.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:r.left+r.width/2,clientY:r.bottom}));}await window.__lessonDemo.wait(450);var sec=document.querySelector('.column-menu .accordion-section[data-section=\"formatting\"]');if(sec&&!sec.classList.contains('open')){var h=sec.querySelector('.accordion-header');if(h)h.click();}await window.__lessonDemo.wait(350);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor,overlay=oc.overlay;var btn=document.querySelector('.column-menu .column-menu-item[data-action=\"format-databar\"]');if(!btn){window.__lessonDemo.exitDemoMode();return;}btn.scrollIntoView({behavior:'smooth',block:'nearest'});await window.__lessonDemo.wait(300);var br=btn.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,window.innerWidth/2,window.innerHeight/2,br.left+br.width/2-16,br.top+br.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(cursor);btn.style.outline='3px solid var(--accent,#3b82f6)';btn.style.outlineOffset='2px';setTimeout(function(){btn.style.outline='';btn.style.outlineOffset='';},2500);window.__lessonDemo.showInteractivePrompt(async function(){if(!document.querySelector('.column-menu')){var th2=document.querySelector('.relation-table th[data-col]');if(th2){var r2=th2.getBoundingClientRect();th2.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:r2.left+r2.width/2,clientY:r2.bottom}));}await window.__lessonDemo.wait(400);}var sec2=document.querySelector('.column-menu .accordion-section[data-section=\"formatting\"]');if(sec2&&!sec2.classList.contains('open')){var h2=sec2.querySelector('.accordion-header');if(h2)h2.click();await window.__lessonDemo.wait(300);}var oc2=window.__lessonDemo.createOverlayAndCursor();var b2=document.querySelector('.column-menu .column-menu-item[data-action=\"format-databar\"]');if(!b2){window.__lessonDemo.exitDemoMode();return;}var br2=b2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,br2.left+br2.width/2-16,br2.top+br2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);b2.click();},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-83'])window['__teardown_-83']();",3],
    ["-84",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","38"]]},{"pt":"Clique em \"Escala de cor\" para aplicar uma escala cromática em 5 níveis aos valores da coluna","en":"Click \"Color scale\" to apply a 5-step color gradient to the column values","es":"Haga clic en \"Escala de color\" para aplicar un degradado de 5 pasos a los valores de la columna","fr":"Cliquez sur \"Échelle de couleur\" pour appliquer un dégradé en 5 paliers aux valeurs de la colonne","it":"Fai clic su \"Scala colore\" per applicare una scala cromatica a 5 livelli ai valori della colonna","de":"Klicken Sie auf \"Farbskala\", um einen 5-stufigen Farbverlauf auf die Spaltenwerte anzuwenden"},"if(!window.__lessonAction84ListenerAdded){window.__lessonAction84Handler=function(){window.__lessonDemo.completeActionFlow('-84','38',window.__relationState);};var __tt84=document.querySelector('.view-tab[data-view=\"table\"]');if(__tt84&&!__tt84.classList.contains('active')){__tt84.click();}if(!document.querySelector('.column-menu')){var __th84=document.querySelector('.relation-table th[data-col]');if(__th84){var __r84=__th84.getBoundingClientRect();__th84.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:__r84.left+__r84.width/2,clientY:__r84.bottom}));}}setTimeout(function(){var __sec84=document.querySelector('.column-menu .accordion-section[data-section=\"formatting\"]');if(__sec84&&!__sec84.classList.contains('open')){var __h84=__sec84.querySelector('.accordion-header');if(__h84)__h84.click();}setTimeout(function(){var __btn84=document.querySelector('.column-menu .column-menu-item[data-action=\"format-color-scale\"]');if(__btn84){__btn84.addEventListener('click',window.__lessonAction84Handler,true);window.__lessonAction84ListenerAdded=true;__btn84.style.outline='3px solid var(--accent,#3b82f6)';__btn84.style.outlineOffset='2px';}},250);},350);window['__teardown_-84']=function(){var __btn84b=document.querySelector('.column-menu .column-menu-item[data-action=\"format-color-scale\"]');if(__btn84b&&window.__lessonAction84Handler){__btn84b.removeEventListener('click',window.__lessonAction84Handler,true);__btn84b.style.outline='';__btn84b.style.outlineOffset='';}window.__lessonAction84ListenerAdded=false;};}","//INTERACTIVE\n  window.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var __tt=document.querySelector('.view-tab[data-view=\"table\"]');if(__tt&&!__tt.classList.contains('active')){__tt.click();await window.__lessonDemo.wait(400);}if(!document.querySelector('.column-menu')){var th=document.querySelector('.relation-table th[data-col]');if(!th){window.__lessonDemo.exitDemoMode();return;}var r=th.getBoundingClientRect();th.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:r.left+r.width/2,clientY:r.bottom}));}await window.__lessonDemo.wait(450);var sec=document.querySelector('.column-menu .accordion-section[data-section=\"formatting\"]');if(sec&&!sec.classList.contains('open')){var h=sec.querySelector('.accordion-header');if(h)h.click();}await window.__lessonDemo.wait(350);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor,overlay=oc.overlay;var btn=document.querySelector('.column-menu .column-menu-item[data-action=\"format-color-scale\"]');if(!btn){window.__lessonDemo.exitDemoMode();return;}btn.scrollIntoView({behavior:'smooth',block:'nearest'});await window.__lessonDemo.wait(300);var br=btn.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,window.innerWidth/2,window.innerHeight/2,br.left+br.width/2-16,br.top+br.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(cursor);btn.style.outline='3px solid var(--accent,#3b82f6)';btn.style.outlineOffset='2px';setTimeout(function(){btn.style.outline='';btn.style.outlineOffset='';},2500);window.__lessonDemo.showInteractivePrompt(async function(){if(!document.querySelector('.column-menu')){var th2=document.querySelector('.relation-table th[data-col]');if(th2){var r2=th2.getBoundingClientRect();th2.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:r2.left+r2.width/2,clientY:r2.bottom}));}await window.__lessonDemo.wait(400);}var sec2=document.querySelector('.column-menu .accordion-section[data-section=\"formatting\"]');if(sec2&&!sec2.classList.contains('open')){var h2=sec2.querySelector('.accordion-header');if(h2)h2.click();await window.__lessonDemo.wait(300);}var oc2=window.__lessonDemo.createOverlayAndCursor();var b2=document.querySelector('.column-menu .column-menu-item[data-action=\"format-color-scale\"]');if(!b2){window.__lessonDemo.exitDemoMode();return;}var br2=b2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,br2.left+br2.width/2-16,br2.top+br2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);b2.click();},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-84'])window['__teardown_-84']();",4],
    ["-85",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","39"]]},{"pt":"Abrir o menu de coluna (clique-direito) numa coluna numérica","en":"Open the column menu (right-click) on a numeric column","es":"Abrir el menú de columna (clic derecho) en una columna numérica","fr":"Ouvrir le menu de colonne (clic droit) sur une colonne numérique","it":"Aprire il menu colonna (clic destro) su una colonna numerica","de":"Spaltenmenü (Rechtsklick) auf einer numerischen Spalte öffnen"},"if(!window.__lessonAction85ListenerAdded){window.__lessonAction85Handler=function(e){var th=e.target.closest&&e.target.closest('.relation-table th[data-col]');if(th)window.__lessonDemo.completeActionFlow('-85','39',window.__relationState);};document.addEventListener('contextmenu',window.__lessonAction85Handler,true);window.__lessonAction85ListenerAdded=true;window['__teardown_-85']=function(){document.removeEventListener('contextmenu',window.__lessonAction85Handler,true);window.__lessonAction85ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;function findNumTh(){var ths=document.querySelectorAll('.relation-table th[data-col]');for(var i=0;i<ths.length;i++){var c=ths[i].getAttribute('data-col');if(c==='0')continue;var ct=ths[i].querySelector('.relation-col-type');var t=ct?ct.textContent.toUpperCase():'';if(t.indexOf('INT')>=0||t.indexOf('FLOAT')>=0||t.indexOf('NUM')>=0||t.indexOf('RANGE')>=0)return ths[i];}return ths[1]||ths[0];}var target=findNumTh();if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1500);await window.__lessonDemo.simulateClickEffect(cursor);target.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:endX+16,clientY:endY+4}));await window.__lessonDemo.wait(500);var openMenu=document.querySelector('.column-menu');if(openMenu)openMenu.remove();window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=findNumTh();if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(300);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1500);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:r2.left+r2.width/2,clientY:r2.top+r2.height/2}));await window.__lessonDemo.wait(400);var m2=document.querySelector('.column-menu');if(m2)m2.remove();},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-85'])window['__teardown_-85']();",1],
    ["-86",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","39"]]},{"pt":"Abrir a secção Filtro, escolher N=5 e aplicar Top-N","en":"Open the Filter section, set N=5 and apply Top-N","es":"Abrir la sección Filtro, elegir N=5 y aplicar Top-N","fr":"Ouvrir la section Filtre, choisir N=5 et appliquer Top-N","it":"Aprire la sezione Filtro, scegliere N=5 e applicare Top-N","de":"Filterabschnitt öffnen, N=5 wählen und Top-N anwenden"},"if(!window.__lessonAction86ListenerAdded){window.__lessonAction86Handler=function(e){if(e.target.closest&&e.target.closest('[data-action=\"apply-topn\"]'))window.__lessonDemo.completeActionFlow('-86','39',window.__relationState);};document.addEventListener('click',window.__lessonAction86Handler,true);window.__lessonAction86ListenerAdded=true;window['__teardown_-86']=function(){document.removeEventListener('click',window.__lessonAction86Handler,true);window.__lessonAction86ListenerAdded=false;};}var __existing86=document.querySelector('.column-menu');if(__existing86)__existing86.remove();function __findNumTh86(){var ths=document.querySelectorAll('.relation-table th[data-col]');for(var i=0;i<ths.length;i++){var c=ths[i].getAttribute('data-col');if(c==='0')continue;var ct=ths[i].querySelector('.relation-col-type');var t=ct?ct.textContent.toUpperCase():'';if(t.indexOf('INT')>=0||t.indexOf('FLOAT')>=0||t.indexOf('NUM')>=0||t.indexOf('RANGE')>=0)return ths[i];}return ths[1]||ths[0];}var __th86=__findNumTh86();if(__th86)__th86.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));setTimeout(function(){var fh=document.querySelector('.column-menu .accordion-section[data-section=\"filter\"] .accordion-header');if(fh&&!fh.parentElement.classList.contains('open'))fh.click();},250);","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;function findNumTh(){var ths=document.querySelectorAll('.relation-table th[data-col]');for(var i=0;i<ths.length;i++){var c=ths[i].getAttribute('data-col');if(c==='0')continue;var ct=ths[i].querySelector('.relation-col-type');var t=ct?ct.textContent.toUpperCase():'';if(t.indexOf('INT')>=0||t.indexOf('FLOAT')>=0||t.indexOf('NUM')>=0||t.indexOf('RANGE')>=0)return ths[i];}return ths[1]||ths[0];}var existing=document.querySelector('.column-menu');if(existing)existing.remove();var th=findNumTh();if(!th){window.__lessonDemo.exitDemoMode();return;}th.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(300);th.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));await window.__lessonDemo.wait(500);var menu=document.querySelector('.column-menu');if(!menu){window.__lessonDemo.exitDemoMode();return;}var fh=menu.querySelector('.accordion-section[data-section=\"filter\"] .accordion-header');if(!fh){window.__lessonDemo.exitDemoMode();return;}var fhr=fh.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,fhr.left+fhr.width/2-16,fhr.top+fhr.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(cursor);if(!fh.parentElement.classList.contains('open'))fh.click();await window.__lessonDemo.wait(500);var inp=menu.querySelector('.filter-n-input:not(.filter-pct-input):not(.binning-count-input):not(.derive-round-n)');if(!inp){window.__lessonDemo.exitDemoMode();return;}var ir=inp.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,fhr.left+fhr.width/2-16,fhr.top+fhr.height/2-4,ir.left+ir.width/2-16,ir.top+ir.height/2-4,900);await window.__lessonDemo.simulateClickEffect(cursor);inp.focus();inp.value='5';inp.dispatchEvent(new Event('input',{bubbles:true}));await window.__lessonDemo.wait(400);var btn=menu.querySelector('[data-action=\"apply-topn\"]');if(!btn){window.__lessonDemo.exitDemoMode();return;}var br=btn.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,ir.left+ir.width/2-16,ir.top+ir.height/2-4,br.left+br.width/2-16,br.top+br.height/2-4,800);await window.__lessonDemo.simulateClickEffect(cursor);btn.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){if(btn)btn.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){if(window.__lessonDemo.executeSetupCode)await window.__lessonDemo.executeSetupCode();await window.__lessonDemo.wait(600);var menu2=document.querySelector('.column-menu');if(!menu2){window.__lessonDemo.exitDemoMode();return;}var oc2=window.__lessonDemo.createOverlayAndCursor();var btn2=menu2.querySelector('[data-action=\"apply-topn\"]');if(!btn2){window.__lessonDemo.exitDemoMode();return;}var br2=btn2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,br2.left+br2.width/2-16,br2.top+br2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-86'])window['__teardown_-86']();",2],
    ["-87",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","39"]]},{"pt":"Aplicar a deteção de outliers (IQR ou desvio padrão)","en":"Apply outlier detection (IQR or standard deviation)","es":"Aplicar la detección de outliers (IQR o desv. estándar)","fr":"Appliquer la détection d'anomalies (IQR ou écart-type)","it":"Applicare il rilevamento outlier (IQR o deviazione standard)","de":"Ausreißererkennung anwenden (IQR oder Standardabweichung)"},"if(!window.__lessonAction87ListenerAdded){window.__lessonAction87Handler=function(e){if(e.target.closest&&e.target.closest('[data-action=\"apply-outliers\"]'))window.__lessonDemo.completeActionFlow('-87','39',window.__relationState);};document.addEventListener('click',window.__lessonAction87Handler,true);window.__lessonAction87ListenerAdded=true;window['__teardown_-87']=function(){document.removeEventListener('click',window.__lessonAction87Handler,true);window.__lessonAction87ListenerAdded=false;};}var __existing87=document.querySelector('.column-menu');if(__existing87)__existing87.remove();function __findNumTh87(){var ths=document.querySelectorAll('.relation-table th[data-col]');for(var i=0;i<ths.length;i++){var c=ths[i].getAttribute('data-col');if(c==='0')continue;var ct=ths[i].querySelector('.relation-col-type');var t=ct?ct.textContent.toUpperCase():'';if(t.indexOf('INT')>=0||t.indexOf('FLOAT')>=0||t.indexOf('NUM')>=0||t.indexOf('RANGE')>=0)return ths[i];}return ths[1]||ths[0];}var __th87=__findNumTh87();if(__th87)__th87.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));setTimeout(function(){var fh=document.querySelector('.column-menu .accordion-section[data-section=\"filter\"] .accordion-header');if(fh&&!fh.parentElement.classList.contains('open'))fh.click();},250);","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;function findNumTh(){var ths=document.querySelectorAll('.relation-table th[data-col]');for(var i=0;i<ths.length;i++){var c=ths[i].getAttribute('data-col');if(c==='0')continue;var ct=ths[i].querySelector('.relation-col-type');var t=ct?ct.textContent.toUpperCase():'';if(t.indexOf('INT')>=0||t.indexOf('FLOAT')>=0||t.indexOf('NUM')>=0||t.indexOf('RANGE')>=0)return ths[i];}return ths[1]||ths[0];}var existing=document.querySelector('.column-menu');if(existing)existing.remove();var th=findNumTh();if(!th){window.__lessonDemo.exitDemoMode();return;}th.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(300);th.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}));await window.__lessonDemo.wait(500);var menu=document.querySelector('.column-menu');if(!menu){window.__lessonDemo.exitDemoMode();return;}var fh=menu.querySelector('.accordion-section[data-section=\"filter\"] .accordion-header');if(!fh){window.__lessonDemo.exitDemoMode();return;}var fhr=fh.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,fhr.left+fhr.width/2-16,fhr.top+fhr.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(cursor);if(!fh.parentElement.classList.contains('open'))fh.click();await window.__lessonDemo.wait(500);var row=menu.querySelector('.outliers-row');var meth=menu.querySelector('.filter-outlier-method');var btn=menu.querySelector('[data-action=\"apply-outliers\"]');if(!btn){window.__lessonDemo.exitDemoMode();return;}if(meth){var mr=meth.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(cursor,overlay,fhr.left+fhr.width/2-16,fhr.top+fhr.height/2-4,mr.left+mr.width/2-16,mr.top+mr.height/2-4,900);await window.__lessonDemo.simulateClickEffect(cursor);meth.value='iqr';meth.dispatchEvent(new Event('change',{bubbles:true}));await window.__lessonDemo.wait(300);}var br=btn.getBoundingClientRect();var fromX=meth?meth.getBoundingClientRect().left+meth.getBoundingClientRect().width/2-16:fhr.left+fhr.width/2-16;var fromY=meth?meth.getBoundingClientRect().top+meth.getBoundingClientRect().height/2-4:fhr.top+fhr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,fromX,fromY,br.left+br.width/2-16,br.top+br.height/2-4,900);await window.__lessonDemo.simulateClickEffect(cursor);btn.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){if(btn)btn.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){if(window.__lessonDemo.executeSetupCode)await window.__lessonDemo.executeSetupCode();await window.__lessonDemo.wait(600);var menu2=document.querySelector('.column-menu');if(!menu2){window.__lessonDemo.exitDemoMode();return;}var oc2=window.__lessonDemo.createOverlayAndCursor();var btn2=menu2.querySelector('[data-action=\"apply-outliers\"]');if(!btn2){window.__lessonDemo.exitDemoMode();return;}var br2=btn2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,br2.left+br2.width/2-16,br2.top+br2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-87'])window['__teardown_-87']();",3],
    ["-88",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","51"]]},{"pt":"Selecionar todas as linhas com a checkbox do cabeçalho","en":"Select all rows using the header checkbox","es":"Seleccionar todas las filas con la casilla del encabezado","fr":"Sélectionner toutes les lignes avec la case du en-tête","it":"Selezionare tutte le righe con la casella dell'intestazione","de":"Alle Zeilen mit dem Kopfzeilen-Kontrollkästchen auswählen"},"if(!window.__lessonActionM88ListenerAdded){window.__lessonActionM88Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.select-all-checkbox');if(!t)return;window.__lessonDemo.completeActionFlow('-88','51',window.__relationState);};document.addEventListener('click',window.__lessonActionM88Handler,true);window.__lessonActionM88ListenerAdded=true;window['__teardown_-88']=function(){if(window.__lessonActionM88Handler){document.removeEventListener('click',window.__lessonActionM88Handler,true);}window.__lessonActionM88ListenerAdded=false;window.__lessonActionM88Handler=null;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.select-all-checkbox');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2200);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.select-all-checkbox');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-88']){window['__teardown_-88']();window['__teardown_-88']=null;}",1],
    ["-89",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","51"]]},{"pt":"Desmarcar uma linha individual com a sua checkbox","en":"Toggle one individual row using its checkbox","es":"Alternar una fila individual con su casilla","fr":"Basculer une ligne individuelle avec sa case","it":"Alternare una singola riga con la sua casella","de":"Eine einzelne Zeile mit ihrem Kontrollkästchen umschalten"},"if(!window.__lessonActionM89ListenerAdded){window.__lessonActionM89Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.row-select-checkbox');if(!t)return;window.__lessonDemo.completeActionFlow('-89','51',window.__relationState);};document.addEventListener('click',window.__lessonActionM89Handler,true);window.__lessonActionM89ListenerAdded=true;window['__teardown_-89']=function(){if(window.__lessonActionM89Handler){document.removeEventListener('click',window.__lessonActionM89Handler,true);}window.__lessonActionM89ListenerAdded=false;window.__lessonActionM89Handler=null;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.relation-table tbody .row-select-checkbox');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2200);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.relation-table tbody .row-select-checkbox');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-89']){window['__teardown_-89']();window['__teardown_-89']=null;}",2],
    ["-90",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","51"]]},{"pt":"Abrir o menu de operações de uma linha selecionada","en":"Open the operations menu of a selected row","es":"Abrir el menú de operaciones de una fila seleccionada","fr":"Ouvrir le menu d'opérations d'une ligne sélectionnée","it":"Aprire il menu operazioni di una riga selezionata","de":"Das Operationsmenü einer ausgewählten Zeile öffnen"},"if(!window.__lessonActionM90ListenerAdded){window.__lessonActionM90Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.btn-row-ops');if(!t)return;window.__lessonDemo.completeActionFlow('-90','51',window.__relationState);};document.addEventListener('click',window.__lessonActionM90Handler,true);window.__lessonActionM90ListenerAdded=true;window['__teardown_-90']=function(){if(window.__lessonActionM90Handler){document.removeEventListener('click',window.__lessonActionM90Handler,true);}window.__lessonActionM90ListenerAdded=false;window.__lessonActionM90Handler=null;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var __sa=document.querySelector('.select-all-checkbox');if(__sa&&!__sa.checked){__sa.click();await window.__lessonDemo.wait(300);}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.relation-table tbody .btn-row-ops');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.click();target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2200);window.__lessonDemo.showInteractivePrompt(async function(){var __sa=document.querySelector('.select-all-checkbox');if(__sa&&!__sa.checked){__sa.click();await window.__lessonDemo.wait(300);}var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.relation-table tbody .btn-row-ops');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-90']){window['__teardown_-90']();window['__teardown_-90']=null;}",3],
    ["-91",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","51"]]},{"pt":"Aplicar a operação em lote 'Remover Marcados' aos registos selecionados","en":"Apply the bulk operation 'Remove Checked' to the selected records","es":"Aplicar la operación en lote 'Eliminar Marcados' a los registros seleccionados","fr":"Appliquer l'opération en lot 'Retirer les Cochés' aux enregistrements sélectionnés","it":"Applicare l'operazione in blocco 'Rimuovi Selezionati' ai record selezionati","de":"Die Massenoperation 'Markierte entfernen' auf die ausgewählten Datensätze anwenden"},"var __sa=document.querySelector('.select-all-checkbox');if(__sa&&!__sa.checked){__sa.click();}var __ops=document.querySelector('.relation-table tbody .btn-row-ops');if(__ops&&!document.querySelector('.row-ops-menu')){__ops.click();}if(!window.__lessonActionM91ListenerAdded){window.__lessonActionM91Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.column-menu-item[data-action=\"delete-selected\"]');if(!t)return;window.__lessonDemo.completeActionFlow('-91','51',window.__relationState);};document.addEventListener('click',window.__lessonActionM91Handler,true);window.__lessonActionM91ListenerAdded=true;window['__teardown_-91']=function(){if(window.__lessonActionM91Handler){document.removeEventListener('click',window.__lessonActionM91Handler,true);}window.__lessonActionM91ListenerAdded=false;window.__lessonActionM91Handler=null;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var __sa=document.querySelector('.select-all-checkbox');if(__sa&&!__sa.checked){__sa.click();await window.__lessonDemo.wait(300);}var __ops=document.querySelector('.relation-table tbody .btn-row-ops');if(__ops&&!document.querySelector('.row-ops-menu')){__ops.click();await window.__lessonDemo.wait(300);}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.row-ops-menu .column-menu-item[data-action=\"delete-selected\"]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2200);window.__lessonDemo.showInteractivePrompt(async function(){var __sa=document.querySelector('.select-all-checkbox');if(__sa&&!__sa.checked){__sa.click();await window.__lessonDemo.wait(300);}var __ops=document.querySelector('.relation-table tbody .btn-row-ops');if(__ops&&!document.querySelector('.row-ops-menu')){__ops.click();await window.__lessonDemo.wait(300);}var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.row-ops-menu .column-menu-item[data-action=\"delete-selected\"]');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-91']){window['__teardown_-91']();window['__teardown_-91']=null;}",4],
    ["-92",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","52"]]},{"pt": "Abrir o separador 'Guardadas' para aceder ao painel de vistas guardadas", "en": "Open the 'Saved' tab to access the saved views panel", "es": "Abrir la pestaña 'Guardadas' para acceder al panel de vistas guardadas", "fr": "Ouvrir l'onglet 'Sauvegardées' pour accéder au panneau des vues sauvegardées", "it": "Aprire la scheda 'Salvate' per accedere al pannello viste salvate", "de": "Den Tab 'Gespeichert' öffnen, um auf das Panel gespeicherter Ansichten zuzugreifen"},"if(!window.__lessonActionM92ListenerAdded){window.__lessonActionM92Handler=function(e){var t=e.target&&e.target.closest?e.target.closest('.view-tab[data-view=\"saved\"]'):null;if(t){window.__lessonDemo.completeActionFlow('-92','52',window.__relationState);}};document.addEventListener('click',window.__lessonActionM92Handler,true);window.__lessonActionM92ListenerAdded=true;window['__teardown_-92']=function(){if(window.__lessonActionM92Handler){document.removeEventListener('click',window.__lessonActionM92Handler,true);}window.__lessonActionM92ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.view-tab[data-view=\"saved\"]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.view-tab[data-view=\"saved\"]');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-92'])window['__teardown_-92']();",1],
    ["-93",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","52"]]},{"pt": "Escrever um nome no campo 'Nome' para identificar a nova vista", "en": "Type a name in the 'Name' field to identify the new view", "es": "Escribir un nombre en el campo 'Nombre' para identificar la nueva vista", "fr": "Saisir un nom dans le champ 'Nom' pour identifier la nouvelle vue", "it": "Digitare un nome nel campo 'Nome' per identificare la nuova vista", "de": "Einen Namen in das Feld 'Name' eingeben, um die neue Ansicht zu identifizieren"},"if(!window.__lessonActionM93ListenerAdded){window.__lessonActionM93Handler=function(e){var t=e.target;if(t&&t.classList&&t.classList.contains('saved-name-input')&&t.value&&t.value.trim().length>0){window.__lessonDemo.completeActionFlow('-93','52',window.__relationState);}};document.addEventListener('input',window.__lessonActionM93Handler,true);window.__lessonActionM93ListenerAdded=true;window['__teardown_-93']=function(){if(window.__lessonActionM93Handler){document.removeEventListener('input',window.__lessonActionM93Handler,true);}window.__lessonActionM93ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var tab=document.querySelector('.view-tab[data-view=\"saved\"]');if(tab&&!tab.classList.contains('active')){tab.click();await window.__lessonDemo.wait(500);}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.saved-name-input');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.focus();target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';var demoText='Minha Vista';target.value='';for(var i=0;i<demoText.length;i++){target.value+=demoText[i];target.dispatchEvent(new Event('input',{bubbles:true}));await window.__lessonDemo.wait(80);}target.dispatchEvent(new Event('change',{bubbles:true}));setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2000);window.__lessonDemo.showInteractivePrompt(async function(){var tab2=document.querySelector('.view-tab[data-view=\"saved\"]');if(tab2&&!tab2.classList.contains('active')){tab2.click();await window.__lessonDemo.wait(500);}var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.saved-name-input');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.focus();var dt='Minha Vista';t2.value='';for(var j=0;j<dt.length;j++){t2.value+=dt[j];t2.dispatchEvent(new Event('input',{bubbles:true}));await window.__lessonDemo.wait(80);}t2.dispatchEvent(new Event('change',{bubbles:true}));},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-93'])window['__teardown_-93']();",2],
    ["-94",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","52"]]},{"pt": "Clicar no botão 'Guardar' para gravar a vista (ficará disponível na lista para recarregar)", "en": "Click the 'Save' button to store the view (it will appear in the list to be reloaded later)", "es": "Hacer clic en el botón 'Guardar' para almacenar la vista (aparecerá en la lista)", "fr": "Cliquer sur le bouton 'Sauvegarder' pour enregistrer la vue (elle apparaîtra dans la liste)", "it": "Cliccare sul pulsante 'Salva' per memorizzare la vista (apparirà nella lista)", "de": "Auf den Button 'Speichern' klicken, um die Ansicht zu speichern (sie erscheint in der Liste)"},"if(!window.__lessonActionM94ListenerAdded){window.__lessonActionM94Handler=function(e){var t=e.target&&e.target.closest?e.target.closest('.btn-save-view'):null;if(t){window.__lessonDemo.completeActionFlow('-94','52',window.__relationState);}};document.addEventListener('click',window.__lessonActionM94Handler,true);window.__lessonActionM94ListenerAdded=true;window['__teardown_-94']=function(){if(window.__lessonActionM94Handler){document.removeEventListener('click',window.__lessonActionM94Handler,true);}window.__lessonActionM94ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var tab=document.querySelector('.view-tab[data-view=\"saved\"]');if(tab&&!tab.classList.contains('active')){tab.click();await window.__lessonDemo.wait(500);}var nameInput=document.querySelector('.saved-name-input');if(nameInput&&(!nameInput.value||!nameInput.value.trim())){nameInput.focus();nameInput.value='Minha Vista';nameInput.dispatchEvent(new Event('input',{bubbles:true}));nameInput.dispatchEvent(new Event('change',{bubbles:true}));await window.__lessonDemo.wait(300);}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.btn-save-view');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2000);window.__lessonDemo.showInteractivePrompt(async function(){var tab2=document.querySelector('.view-tab[data-view=\"saved\"]');if(tab2&&!tab2.classList.contains('active')){tab2.click();await window.__lessonDemo.wait(500);}var ni=document.querySelector('.saved-name-input');if(ni&&(!ni.value||!ni.value.trim())){ni.focus();ni.value='Minha Vista';ni.dispatchEvent(new Event('input',{bubbles:true}));ni.dispatchEvent(new Event('change',{bubbles:true}));await window.__lessonDemo.wait(300);}var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.btn-save-view');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-94'])window['__teardown_-94']();",3],
    ["-129",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","52"]]},{"pt": "Recarregar uma vista anteriormente guardada clicando no botão de restauro (ou duplo-clique na linha)", "en": "Reload a previously saved view by clicking the restore button (or double-clicking the row)", "es": "Recargar una vista guardada haciendo clic en el botón de restaurar (o doble clic en la fila)", "fr": "Recharger une vue sauvegardée en cliquant sur le bouton de restauration (ou double-clic sur la ligne)", "it": "Ricaricare una vista salvata cliccando sul pulsante ripristina (o doppio clic sulla riga)", "de": "Eine gespeicherte Ansicht durch Klick auf den Wiederherstellen-Button (oder Doppelklick auf die Zeile) erneut laden"},"if(!window.__lessonActionM129ListenerAdded){window.__lessonActionM129Handler=function(e){var t=e.target&&e.target.closest?e.target.closest('.btn-restore-saved'):null;if(t){window.__lessonDemo.completeActionFlow('-129','52',window.__relationState);}};window.__lessonActionM129DblHandler=function(e){var t=e.target&&e.target.closest?e.target.closest('.saved-item'):null;if(t){window.__lessonDemo.completeActionFlow('-129','52',window.__relationState);}};document.addEventListener('click',window.__lessonActionM129Handler,true);document.addEventListener('dblclick',window.__lessonActionM129DblHandler,true);window.__lessonActionM129ListenerAdded=true;window['__teardown_-129']=function(){if(window.__lessonActionM129Handler){document.removeEventListener('click',window.__lessonActionM129Handler,true);}if(window.__lessonActionM129DblHandler){document.removeEventListener('dblclick',window.__lessonActionM129DblHandler,true);}window.__lessonActionM129ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var tab=document.querySelector('.view-tab[data-view=\"saved\"]');if(tab&&!tab.classList.contains('active')){tab.click();await window.__lessonDemo.wait(500);}if(!document.querySelector('.saved-item')){var ni=document.querySelector('.saved-name-input');if(ni){ni.focus();ni.value='Vista Demo';ni.dispatchEvent(new Event('input',{bubbles:true}));ni.dispatchEvent(new Event('change',{bubbles:true}));await window.__lessonDemo.wait(200);var sb=document.querySelector('.btn-save-view');if(sb){sb.click();await window.__lessonDemo.wait(700);}}}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var target=document.querySelector('.btn-restore-saved');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var item=target.closest('.saved-item');if(item){item.style.outline='2px dashed var(--accent,#3b82f6)';setTimeout(function(){item.style.outline='';},2500);}var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';target.style.outlineOffset='2px';setTimeout(function(){target.style.outline='';target.style.outlineOffset='';},2000);window.__lessonDemo.showInteractivePrompt(async function(){var tab2=document.querySelector('.view-tab[data-view=\"saved\"]');if(tab2&&!tab2.classList.contains('active')){tab2.click();await window.__lessonDemo.wait(500);}if(!document.querySelector('.saved-item')){var ni2=document.querySelector('.saved-name-input');if(ni2){ni2.focus();ni2.value='Vista Demo';ni2.dispatchEvent(new Event('input',{bubbles:true}));ni2.dispatchEvent(new Event('change',{bubbles:true}));await window.__lessonDemo.wait(200);var sb2=document.querySelector('.btn-save-view');if(sb2){sb2.click();await window.__lessonDemo.wait(700);}}}var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.btn-restore-saved');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-129'])window['__teardown_-129']();",4],
    ["-95",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","53"]]},{"pt": "Abrir o painel de pesquisa avançada", "en": "Open the advanced search panel", "es": "Abrir el panel de búsqueda avanzada", "fr": "Ouvrir le panneau de recherche avancée", "it": "Aprire il pannello di ricerca avanzata", "de": "Das erweiterte Suchpanel öffnen"},"","var el=document.querySelector('[data-action=\"advanced-search\"], .advanced-search-btn');if(el)el.click()","",1],
    ["-96",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","53"]]},{"pt": "Adicionar um critério de pesquisa ao pipeline", "en": "Add a search criterion to the pipeline", "es": "Añadir un criterio de búsqueda", "fr": "Ajouter un critère de recherche", "it": "Aggiungere un criterio di ricerca", "de": "Ein Suchkriterium hinzufügen"},"","var el=document.querySelector('.search-add-criterion, .btn-add-criterion');if(el)el.click()","",2],
    ["-97",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","53"]]},{"pt": "Configurar o operador e o valor do critério", "en": "Configure the operator and value", "es": "Configurar operador y valor", "fr": "Configurer l'opérateur et la valeur", "it": "Configurare operatore e valore", "de": "Operator und Wert konfigurieren"},"","var el=document.querySelector('.search-criterion select, .criterion-operator');if(el)el.focus()","",3],
    ["-98",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","53"]]},{"pt": "Executar a pesquisa e ver os resultados", "en": "Execute the search and view results", "es": "Ejecutar la búsqueda", "fr": "Exécuter la recherche", "it": "Eseguire la ricerca", "de": "Die Suche ausführen"},"","var el=document.querySelector('.btn-search-execute, .search-submit');if(el)el.click()","",4],
    ["-99",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","54"]]},{"pt": "Abrir o menu de templates de dados", "en": "Open the data templates menu", "es": "Abrir el menú de plantillas", "fr": "Ouvrir le menu des modèles", "it": "Aprire il menu dei template", "de": "Das Vorlagenmenü öffnen"},"","var el=document.querySelector('[data-action=\"templates\"], .templates-btn');if(el)el.click()","",1],
    ["-102",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","54"]]},{"pt": "Selecionar um template existente", "en": "Select an existing template", "es": "Seleccionar una plantilla", "fr": "Sélectionner un modèle", "it": "Selezionare un template", "de": "Eine Vorlage auswählen"},"","var el=document.querySelector('.template-item, .template-list-item');if(el)el.click()","",2],
    ["-103",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","54"]]},{"pt": "Pré-visualizar o template antes de aplicar", "en": "Preview the template before applying", "es": "Previsualizar la plantilla", "fr": "Prévisualiser le modèle", "it": "Visualizzare il template", "de": "Vorlage voranzeigen"},"","var el=document.querySelector('.template-preview, .btn-template-preview');if(el)el.click()","",3],
    ["-104",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","54"]]},{"pt": "Aplicar o template aos dados atuais", "en": "Apply the template to current data", "es": "Aplicar la plantilla", "fr": "Appliquer le modèle", "it": "Applicare il template", "de": "Vorlage anwenden"},"","var el=document.querySelector('.btn-template-apply, .template-apply');if(el)el.click()","",4],
    ["-105",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","55"]]},{"pt": "Abrir o diálogo de importação de dados", "en": "Open the data import dialog", "es": "Abrir el diálogo de importación", "fr": "Ouvrir le dialogue d'importation", "it": "Aprire il dialogo di importazione", "de": "Den Importdialog öffnen"},"","var el=document.querySelector('[data-action=\"import\"], .import-btn, .column-menu-item[data-action=\"import\"]');if(el)el.click()","",1],
    ["-106",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","55"]]},{"pt": "Selecionar o ficheiro a importar", "en": "Select the file to import", "es": "Seleccionar el archivo a importar", "fr": "Sélectionner le fichier à importer", "it": "Selezionare il file da importare", "de": "Die zu importierende Datei auswählen"},"","var el=document.querySelector('.import-dropzone, .import-file-input');if(el){el.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){el.style.outline=''},2000)}","",2],
    ["-107",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","55"]]},{"pt": "Mapear as colunas do ficheiro para as da tabela", "en": "Map file columns to table columns", "es": "Mapear las columnas del archivo", "fr": "Mapper les colonnes du fichier", "it": "Mappare le colonne del file", "de": "Dateispalten zuordnen"},"","var el=document.querySelector('.import-mapping-row select, .import-mapping-dest');if(el)el.focus()","",3],
    ["-108",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","55"]]},{"pt": "Confirmar e executar a importação", "en": "Confirm and execute the import", "es": "Confirmar y ejecutar la importación", "fr": "Confirmer et exécuter", "it": "Confermare ed eseguire", "de": "Bestätigen und importieren"},"","var el=document.querySelector('.import-dialog .btn-primary, .btn-import-execute');if(el)el.click()","",4],
    ["-109",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","56"]]},{"pt": "Abrir a vista de Estrutura clicando no separador","en": "Open the Structure view by clicking the tab","es": "Abrir la vista de Estructura clicando en la pestaña","fr": "Ouvrir la vue Structure en cliquant sur l'onglet","it": "Aprire la vista Struttura cliccando sulla scheda","de": "Die Strukturansicht über die Registerkarte öffnen"},"if(!window.__lessonActionM109ListenerAdded){window.__lessonActionM109Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.view-tab[data-view=\"structure\"]');if(t){window.__lessonDemo.completeActionFlow('-109','56',window.__relationState);}};document.addEventListener('click',window.__lessonActionM109Handler,true);window.__lessonActionM109ListenerAdded=true;window['__teardown_-109']=function(){document.removeEventListener('click',window.__lessonActionM109Handler,true);window.__lessonActionM109ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var target=document.querySelector('.view-tab[data-view=\"structure\"]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1500);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline='';},2000);window.__lessonDemo.showInteractivePrompt(async function(){var t2=document.querySelector('.view-tab[data-view=\"structure\"]');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var oc2=window.__lessonDemo.createOverlayAndCursor();var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1500);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){t2.style.outline='';},2000);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-109'])window['__teardown_-109']();",1],
    ["-110",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","56"]]},{"pt": "Selecionar uma coluna na tabela para começar a editar","en": "Select a column in the table to start editing","es": "Seleccionar una columna de la tabla para editar","fr": "Sélectionner une colonne du tableau à modifier","it": "Selezionare una colonna della tabella da modificare","de": "Eine Spalte in der Tabelle zum Bearbeiten auswählen"},"if(!window.__lessonActionM110ListenerAdded){window.__lessonActionM110Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.structure-columns-table tbody tr');if(t){window.__lessonDemo.completeActionFlow('-110','56',window.__relationState);}};document.addEventListener('click',window.__lessonActionM110Handler,true);window.__lessonActionM110ListenerAdded=true;window['__teardown_-110']=function(){document.removeEventListener('click',window.__lessonActionM110Handler,true);window.__lessonActionM110ListenerAdded=false;};}var __sv=document.querySelector('.view-tab[data-view=\"structure\"]');if(__sv&&!__sv.classList.contains('active'))__sv.click();","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var __sv=document.querySelector('.view-tab[data-view=\"structure\"]');if(__sv&&!__sv.classList.contains('active')){__sv.click();await window.__lessonDemo.wait(500);}var target=document.querySelector('.structure-columns-table tbody tr');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1500);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline='';},2000);window.__lessonDemo.showInteractivePrompt(async function(){var __sv_p=document.querySelector('.view-tab[data-view=\"structure\"]');if(__sv_p&&!__sv_p.classList.contains('active')){__sv_p.click();await window.__lessonDemo.wait(500);}var t2=document.querySelector('.structure-columns-table tbody tr');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var oc2=window.__lessonDemo.createOverlayAndCursor();var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1500);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){t2.style.outline='';},2000);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-110'])window['__teardown_-110']();",2],
    ["-111",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","56"]]},{"pt": "Alterar o tipo (kind) da coluna no seletor","en": "Change the column kind in the selector","es": "Cambiar el tipo (kind) de la columna","fr": "Modifier le type (kind) de la colonne","it": "Modificare il tipo (kind) della colonna","de": "Den Spaltentyp im Auswahlmenü ändern"},"if(!window.__lessonActionM111ListenerAdded){window.__lessonActionM111Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.struct-col-kind select');if(t){window.__lessonDemo.completeActionFlow('-111','56',window.__relationState);}};document.addEventListener('change',window.__lessonActionM111Handler,true);window.__lessonActionM111ListenerAdded=true;window['__teardown_-111']=function(){document.removeEventListener('change',window.__lessonActionM111Handler,true);window.__lessonActionM111ListenerAdded=false;};}var __sv=document.querySelector('.view-tab[data-view=\"structure\"]');if(__sv&&!__sv.classList.contains('active'))__sv.click();","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var __sv=document.querySelector('.view-tab[data-view=\"structure\"]');if(__sv&&!__sv.classList.contains('active')){__sv.click();await window.__lessonDemo.wait(500);}var __row=document.querySelector('.structure-columns-table tbody tr');if(__row&&!__row.querySelector('.struct-col-kind select')){__row.click();await window.__lessonDemo.wait(500);}var target=document.querySelector('.struct-col-kind select');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1500);await window.__lessonDemo.simulateClickEffect(cursor);target.focus();target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline='';},2000);window.__lessonDemo.showInteractivePrompt(async function(){var __sv_p=document.querySelector('.view-tab[data-view=\"structure\"]');if(__sv_p&&!__sv_p.classList.contains('active')){__sv_p.click();await window.__lessonDemo.wait(500);}var __row_p=document.querySelector('.structure-columns-table tbody tr');if(__row_p&&!__row_p.querySelector('.struct-col-kind select')){__row_p.click();await window.__lessonDemo.wait(500);}var t2=document.querySelector('.struct-col-kind select');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var oc2=window.__lessonDemo.createOverlayAndCursor();var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1500);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.focus();t2.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){t2.style.outline='';},2000);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-111'])window['__teardown_-111']();",3],
    ["-112",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","56"]]},{"pt": "Guardar as alterações da coluna clicando em ✓","en": "Save the column changes by clicking ✓","es": "Guardar los cambios de la columna haciendo clic en ✓","fr": "Enregistrer les modifications de la colonne en cliquant sur ✓","it": "Salvare le modifiche della colonna cliccando su ✓","de": "Die Änderungen der Spalte mit ✓ speichern"},"if(!window.__lessonActionM112ListenerAdded){window.__lessonActionM112Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.structure-row-save');if(t){window.__lessonDemo.completeActionFlow('-112','56',window.__relationState);}};document.addEventListener('click',window.__lessonActionM112Handler,true);window.__lessonActionM112ListenerAdded=true;window['__teardown_-112']=function(){document.removeEventListener('click',window.__lessonActionM112Handler,true);window.__lessonActionM112ListenerAdded=false;};}var __sv=document.querySelector('.view-tab[data-view=\"structure\"]');if(__sv&&!__sv.classList.contains('active'))__sv.click();","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var __sv=document.querySelector('.view-tab[data-view=\"structure\"]');if(__sv&&!__sv.classList.contains('active')){__sv.click();await window.__lessonDemo.wait(500);}var __row=document.querySelector('.structure-columns-table tbody tr');if(__row&&!__row.querySelector('.structure-row-save')){__row.click();await window.__lessonDemo.wait(500);}var target=document.querySelector('.structure-row-save');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var tr=target.getBoundingClientRect();var endX=tr.left+tr.width/2-16;var endY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,endX,endY,1500);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline='';},2000);window.__lessonDemo.showInteractivePrompt(async function(){var __sv_p=document.querySelector('.view-tab[data-view=\"structure\"]');if(__sv_p&&!__sv_p.classList.contains('active')){__sv_p.click();await window.__lessonDemo.wait(500);}var __row_p=document.querySelector('.structure-columns-table tbody tr');if(__row_p&&!__row_p.querySelector('.structure-row-save')){__row_p.click();await window.__lessonDemo.wait(500);}var t2=document.querySelector('.structure-row-save');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({behavior:'smooth',block:'center'});await window.__lessonDemo.wait(400);var oc2=window.__lessonDemo.createOverlayAndCursor();var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1500);await window.__lessonDemo.simulateClickEffect(oc2.cursor);t2.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){t2.style.outline='';},2000);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-112'])window['__teardown_-112']();",4],
    ["-113",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","57"]]},{"pt": "Abrir o menu Administration e clicar em 'RBAC Admin' para abrir o painel de RBAC", "en": "Open the Administration menu and click 'RBAC Admin' to open the RBAC panel", "es": "Abrir el menú Administration y hacer clic en 'RBAC Admin' para abrir el panel de RBAC", "fr": "Ouvrir le menu Administration et cliquer sur 'RBAC Admin' pour ouvrir le panneau RBAC", "it": "Aprire il menu Administration e cliccare su 'RBAC Admin' per aprire il pannello RBAC", "de": "Das Menü 'Administration' öffnen und auf 'RBAC Admin' klicken, um das RBAC-Panel zu öffnen"},"if(!window.__lessonAction113ListenerAdded){window.__lessonAction113Handler=function(){window.__lessonDemo.completeActionFlow('-113','57',window.__relationState);};var el=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(el){el.addEventListener('click',window.__lessonAction113Handler);window.__lessonAction113ListenerAdded=true;}window['__teardown_-113']=function(){var el2=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(el2&&window.__lessonAction113Handler){el2.removeEventListener('click',window.__lessonAction113Handler);}window.__lessonAction113ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var startX=window.innerWidth/2,startY=window.innerHeight/2;var navItem=document.querySelector('[data-testid=\"nav-administration\"]');if(!navItem){window.__lessonDemo.exitDemoMode();return;}var navBtn=navItem.querySelector('.nav-btn')||navItem;var nr=navBtn.getBoundingClientRect();var nX=nr.left+nr.width/2-16,nY=nr.top+nr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,startX,startY,nX,nY,1200);await window.__lessonDemo.simulateClickEffect(cursor);navBtn.focus();await window.__lessonDemo.wait(500);var target=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({block:'center'});await window.__lessonDemo.wait(200);var tr=target.getBoundingClientRect();var tX=tr.left+tr.width/2-16,tY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,nX,nY,tX,tY,1000);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){var oc2=window.__lessonDemo.createOverlayAndCursor();var ni=document.querySelector('[data-testid=\"nav-administration\"]');if(!ni){window.__lessonDemo.exitDemoMode();return;}var nb=ni.querySelector('.nav-btn')||ni;var nr2=nb.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,nr2.left+nr2.width/2-16,nr2.top+nr2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);nb.focus();await window.__lessonDemo.wait(500);var t2=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({block:'center'});await window.__lessonDemo.wait(200);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,nr2.left+nr2.width/2-16,nr2.top+nr2.height/2-4,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1000);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-113']){window['__teardown_-113']();window['__teardown_-113']=null;}window.__lessonAction113ListenerAdded=false;",1],
    ["-114",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","57"]]},{"pt": "Abrir o separador 'Permission Matrix' para ver os papéis cruzados com os recursos e ações", "en": "Open the 'Permission Matrix' tab to see roles crossed with resources and actions", "es": "Abrir la pestaña 'Permission Matrix' para ver los roles cruzados con recursos y acciones", "fr": "Ouvrir l'onglet 'Permission Matrix' pour voir les rôles croisés avec ressources et actions", "it": "Aprire la scheda 'Permission Matrix' per vedere i ruoli incrociati con risorse e azioni", "de": "Den Tab 'Permission Matrix' öffnen, um Rollen mit Ressourcen und Aktionen zu sehen"},"if(!document.querySelector('.rbac-admin-panel')){var __mb114=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(__mb114)__mb114.click();}if(!window.__lessonAction114ListenerAdded){window.__lessonAction114Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.rbac-admin-tab[data-tab=\"matrix\"]');if(t){window.__lessonDemo.completeActionFlow('-114','57',window.__relationState);}};document.addEventListener('click',window.__lessonAction114Handler,true);window.__lessonAction114ListenerAdded=true;window['__teardown_-114']=function(){if(window.__lessonAction114Handler){document.removeEventListener('click',window.__lessonAction114Handler,true);}window.__lessonAction114ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);if(!document.querySelector('.rbac-admin-panel')){var mb=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(mb)mb.click();await window.__lessonDemo.wait(500);}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var target=document.querySelector('.rbac-admin-tab[data-tab=\"matrix\"]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({block:'center'});await window.__lessonDemo.wait(200);var tr=target.getBoundingClientRect();var tX=tr.left+tr.width/2-16,tY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,window.innerWidth/2,window.innerHeight/2,tX,tY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){if(!document.querySelector('.rbac-admin-panel')){var mb2=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(mb2)mb2.click();await window.__lessonDemo.wait(500);}var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.rbac-admin-tab[data-tab=\"matrix\"]');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({block:'center'});await window.__lessonDemo.wait(200);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-114']){window['__teardown_-114']();window['__teardown_-114']=null;}window.__lessonAction114ListenerAdded=false;",2],
    ["-115",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","57"]]},{"pt": "Mudar para o separador 'Effective Permissions' e introduzir um nome de utilizador para ver as permissões efetivas", "en": "Switch to the 'Effective Permissions' tab and enter a username to see the effective permissions", "es": "Cambiar a la pestaña 'Effective Permissions' e introducir un nombre de usuario para ver los permisos efectivos", "fr": "Passer à l'onglet 'Effective Permissions' et saisir un nom d'utilisateur pour voir les permissions effectives", "it": "Passare alla scheda 'Effective Permissions' e inserire un nome utente per vedere i permessi effettivi", "de": "Zum Tab 'Effective Permissions' wechseln und einen Benutzernamen eingeben, um die effektiven Berechtigungen zu sehen"},"if(!document.querySelector('.rbac-admin-panel')){var __mb115=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(__mb115)__mb115.click();}if(!window.__lessonAction115ListenerAdded){window.__lessonAction115Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.rbac-admin-tab[data-tab=\"effective\"]');if(t){window.__lessonDemo.completeActionFlow('-115','57',window.__relationState);}};document.addEventListener('click',window.__lessonAction115Handler,true);window.__lessonAction115ListenerAdded=true;window['__teardown_-115']=function(){if(window.__lessonAction115Handler){document.removeEventListener('click',window.__lessonAction115Handler,true);}window.__lessonAction115ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);if(!document.querySelector('.rbac-admin-panel')){var mb=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(mb)mb.click();await window.__lessonDemo.wait(500);}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var tab=document.querySelector('.rbac-admin-tab[data-tab=\"effective\"]');if(!tab){window.__lessonDemo.exitDemoMode();return;}tab.scrollIntoView({block:'center'});await window.__lessonDemo.wait(200);var tr=tab.getBoundingClientRect();var tX=tr.left+tr.width/2-16,tY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,window.innerWidth/2,window.innerHeight/2,tX,tY,1200);await window.__lessonDemo.simulateClickEffect(cursor);tab.click();await window.__lessonDemo.wait(400);var input=document.querySelector('.rbac-username-input');if(input){input.scrollIntoView({block:'center'});await window.__lessonDemo.wait(200);var ir=input.getBoundingClientRect();var iX=ir.left+ir.width/2-16,iY=ir.top+ir.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,tX,tY,iX,iY,1000);await window.__lessonDemo.simulateClickEffect(cursor);input.focus();var demoName='admin';input.value='';for(var i=0;i<demoName.length;i++){input.value+=demoName[i];input.dispatchEvent(new Event('input',{bubbles:true}));await window.__lessonDemo.wait(140);}input.dispatchEvent(new Event('change',{bubbles:true}));input.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){input.style.outline=''},2000);}window.__lessonDemo.showInteractivePrompt(async function(){if(!document.querySelector('.rbac-admin-panel')){var mb2=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(mb2)mb2.click();await window.__lessonDemo.wait(500);}var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.rbac-admin-tab[data-tab=\"effective\"]');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({block:'center'});await window.__lessonDemo.wait(200);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-115']){window['__teardown_-115']();window['__teardown_-115']=null;}window.__lessonAction115ListenerAdded=false;",3],
    ["-116",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","57"]]},{"pt": "Mudar para o separador 'Role Hierarchy' para ver a árvore de papéis e as relações de herança", "en": "Switch to the 'Role Hierarchy' tab to see the role tree and inheritance relationships", "es": "Cambiar a la pestaña 'Role Hierarchy' para ver el árbol de roles y la herencia", "fr": "Passer à l'onglet 'Role Hierarchy' pour voir l'arbre des rôles et l'héritage", "it": "Passare alla scheda 'Role Hierarchy' per vedere l'albero dei ruoli e l'ereditarietà", "de": "Zum Tab 'Role Hierarchy' wechseln, um den Rollenbaum und die Vererbung zu sehen"},"if(!document.querySelector('.rbac-admin-panel')){var __mb116=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(__mb116)__mb116.click();}if(!window.__lessonAction116ListenerAdded){window.__lessonAction116Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.rbac-admin-tab[data-tab=\"hierarchy\"]');if(t){window.__lessonDemo.completeActionFlow('-116','57',window.__relationState);}};document.addEventListener('click',window.__lessonAction116Handler,true);window.__lessonAction116ListenerAdded=true;window['__teardown_-116']=function(){if(window.__lessonAction116Handler){document.removeEventListener('click',window.__lessonAction116Handler,true);}window.__lessonAction116ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);if(!document.querySelector('.rbac-admin-panel')){var mb=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(mb)mb.click();await window.__lessonDemo.wait(500);}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var target=document.querySelector('.rbac-admin-tab[data-tab=\"hierarchy\"]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({block:'center'});await window.__lessonDemo.wait(200);var tr=target.getBoundingClientRect();var tX=tr.left+tr.width/2-16,tY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,window.innerWidth/2,window.innerHeight/2,tX,tY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){if(!document.querySelector('.rbac-admin-panel')){var mb2=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(mb2)mb2.click();await window.__lessonDemo.wait(500);}var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.rbac-admin-tab[data-tab=\"hierarchy\"]');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({block:'center'});await window.__lessonDemo.wait(200);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-116']){window['__teardown_-116']();window['__teardown_-116']=null;}window.__lessonAction116ListenerAdded=false;",4],
    ["-117",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","57"]]},{"pt": "Mudar para o separador 'Separation of Duty' para verificar regras de incompatibilidade entre papéis", "en": "Switch to the 'Separation of Duty' tab to review incompatibility rules between roles", "es": "Cambiar a la pestaña 'Separation of Duty' para revisar las reglas de incompatibilidad entre roles", "fr": "Passer à l'onglet 'Separation of Duty' pour vérifier les règles d'incompatibilité entre rôles", "it": "Passare alla scheda 'Separation of Duty' per verificare le regole di incompatibilità tra ruoli", "de": "Zum Tab 'Separation of Duty' wechseln, um Unverträglichkeitsregeln zwischen Rollen zu prüfen"},"if(!document.querySelector('.rbac-admin-panel')){var __mb117=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(__mb117)__mb117.click();}if(!window.__lessonAction117ListenerAdded){window.__lessonAction117Handler=function(e){var t=e.target&&e.target.closest&&e.target.closest('.rbac-admin-tab[data-tab=\"sod\"]');if(t){window.__lessonDemo.completeActionFlow('-117','57',window.__relationState);}};document.addEventListener('click',window.__lessonAction117Handler,true);window.__lessonAction117ListenerAdded=true;window['__teardown_-117']=function(){if(window.__lessonAction117Handler){document.removeEventListener('click',window.__lessonAction117Handler,true);}window.__lessonAction117ListenerAdded=false;};}","//INTERACTIVE\nwindow.__lessonDemo.closeLessonPanel();await window.__lessonDemo.wait(400);if(!document.querySelector('.rbac-admin-panel')){var mb=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(mb)mb.click();await window.__lessonDemo.wait(500);}var oc=window.__lessonDemo.createOverlayAndCursor();var cursor=oc.cursor;var overlay=oc.overlay;var target=document.querySelector('.rbac-admin-tab[data-tab=\"sod\"]');if(!target){window.__lessonDemo.exitDemoMode();return;}target.scrollIntoView({block:'center'});await window.__lessonDemo.wait(200);var tr=target.getBoundingClientRect();var tX=tr.left+tr.width/2-16,tY=tr.top+tr.height/2-4;await window.__lessonDemo.animateCursorFromTo(cursor,overlay,window.innerWidth/2,window.innerHeight/2,tX,tY,1200);await window.__lessonDemo.simulateClickEffect(cursor);target.style.outline='3px solid var(--accent,#3b82f6)';setTimeout(function(){target.style.outline=''},2000);window.__lessonDemo.showInteractivePrompt(async function(){if(!document.querySelector('.rbac-admin-panel')){var mb2=document.querySelector('[data-testid=\"menu-rbac-admin\"]');if(mb2)mb2.click();await window.__lessonDemo.wait(500);}var oc2=window.__lessonDemo.createOverlayAndCursor();var t2=document.querySelector('.rbac-admin-tab[data-tab=\"sod\"]');if(!t2){window.__lessonDemo.exitDemoMode();return;}t2.scrollIntoView({block:'center'});await window.__lessonDemo.wait(200);var r2=t2.getBoundingClientRect();await window.__lessonDemo.animateCursorFromTo(oc2.cursor,oc2.overlay,window.innerWidth/2,window.innerHeight/2,r2.left+r2.width/2-16,r2.top+r2.height/2-4,1200);await window.__lessonDemo.simulateClickEffect(oc2.cursor);},async function(){window.__lessonDemo.exitDemoMode();if(window.__lessonDemo.executeSetupCode){await window.__lessonDemo.executeSetupCode();}});","if(window['__teardown_-117']){window['__teardown_-117']();window['__teardown_-117']=null;}window.__lessonAction117ListenerAdded=false;",5],
    ["-118",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","58"]]},{"pt": "Aceder ao log de auditoria", "en": "Access the audit log", "es": "Acceder al registro de auditoría", "fr": "Accéder au journal d'audit", "it": "Accedere al registro di controllo", "de": "Auf das Prüfprotokoll zugreifen"},"","var el=document.querySelector('[data-testid=\"menu-audit-log\"], [data-action=\"audit\"]');if(el)el.click()","",1],
    ["-119",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","58"]]},{"pt": "Filtrar o log por período de tempo", "en": "Filter the log by time period", "es": "Filtrar el registro por período", "fr": "Filtrer le journal par période", "it": "Filtrare il registro per periodo", "de": "Das Protokoll nach Zeitraum filtern"},"","var el=document.querySelector('.audit-date-filter, .audit-filter input[type=\"date\"]');if(el)el.focus()","",2],
    ["-120",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","58"]]},{"pt": "Visualizar os detalhes de uma alteração", "en": "View the details of a change", "es": "Visualizar los detalles de un cambio", "fr": "Visualiser les détails d'une modification", "it": "Visualizzare i dettagli di una modifica", "de": "Die Details einer Änderung anzeigen"},"","var el=document.querySelector('.audit-log-item, .audit-entry');if(el)el.click()","",3],
    ["-121",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","58"]]},{"pt": "Exportar o log de auditoria", "en": "Export the audit log", "es": "Exportar el registro de auditoría", "fr": "Exporter le journal d'audit", "it": "Esportare il registro di controllo", "de": "Das Prüfprotokoll exportieren"},"","var el=document.querySelector('.audit-export-btn, .btn-export-audit');if(el)el.click()","",4],
    ["-122",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","59"]]},{"pt": "Abrir a vista de estrutura da relação", "en": "Open the relation structure view", "es": "Abrir la vista de estructura", "fr": "Ouvrir la vue structure", "it": "Aprire la vista struttura", "de": "Die Strukturansicht öffnen"},"","document.querySelector('.view-tab[data-view=\"structure\"]')?.click()","",1],
    ["-123",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","59"]]},{"pt": "Localizar a secção de chaves candidatas", "en": "Locate the candidate keys section", "es": "Localizar la sección de claves", "fr": "Localiser la section des clés", "it": "Localizzare la sezione delle chiavi", "de": "Den Schlüssel-Abschnitt finden"},"","var el=document.querySelector('.candidate-keys-section, .structure-keys');if(el)el.scrollIntoView({behavior:'smooth'})","",2],
    ["-124",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","59"]]},{"pt": "Definir uma restrição de unicidade numa coluna", "en": "Define a uniqueness constraint on a column", "es": "Definir una restricción de unicidad", "fr": "Définir une contrainte d'unicité", "it": "Definire un vincolo di unicità", "de": "Eine Eindeutigkeitsbeschränkung definieren"},"","var el=document.querySelector('.btn-add-key, .add-constraint-btn');if(el)el.click()","",3],
    ["-125",{"pot":"relation","guid":"","name":"","columns":{"id":"id","entity":"string","foreign_key":"string"},"rel_options":{"editable":false},"items":[["-1","interface_class","59"]]},{"pt": "Verificar a integridade dos dados existentes", "en": "Verify the integrity of existing data", "es": "Verificar la integridad de los datos", "fr": "Vérifier l'intégrité des données", "it": "Verificare l'integrità dei dati", "de": "Die Datenintegrität prüfen"},"","var el=document.querySelector('.btn-validate-keys, .validate-integrity');if(el)el.click()","",4]
  ]
};

export const INTERFACE_CLASS_ACTION_USER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "interface_class_action_user",
  "columns": {
    "ID": "id",
    "Username": {
      "attribute_kind": ["string"],
      "name": { "pt": "Utilizador", "en": "Username", "es": "Usuario", "fr": "Utilisateur", "it": "Utente", "de": "Benutzername" },
      "short_name": "User"
    },
    "Action": {
      "attribute_kind": ["association"],
      "name": { "pt": "Ação", "en": "Action", "es": "Acción", "fr": "Action", "it": "Azione", "de": "Aktion" },
      "short_name": "Action",
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [{"counterpart_entity": "interface_class_action", "counterpart_association_att": "Class"}]
      }
    },
    "StartDate": {
      "attribute_kind": ["datetime"],
      "name": { "pt": "Data Início", "en": "Start Date", "es": "Fecha Inicio", "fr": "Date Début", "it": "Data Inizio", "de": "Startdatum" },
      "short_name": "Start"
    },
    "Completed": {
      "attribute_kind": ["boolean"],
      "name": { "pt": "Concluída", "en": "Completed", "es": "Completada", "fr": "Terminée", "it": "Completata", "de": "Abgeschlossen" },
      "short_name": "Done"
    },
    "CompletedDate": {
      "attribute_kind": ["datetime"],
      "name": { "pt": "Data Conclusão", "en": "Completed Date", "es": "Fecha Conclusión", "fr": "Date Fin", "it": "Data Completamento", "de": "Abschlussdatum" },
      "short_name": "End"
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
  "columns": {
    "ID": "id",
    "Username": {
      "attribute_kind": ["string"],
      "name": { "pt": "Utilizador", "en": "Username", "es": "Usuario", "fr": "Utilisateur", "it": "Utente", "de": "Benutzername" },
      "short_name": "User"
    },
    "Class": {
      "attribute_kind": ["association"],
      "name": { "pt": "Aula", "en": "Class", "es": "Clase", "fr": "Cours", "it": "Classe", "de": "Klasse" },
      "short_name": "Class",
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [{"counterpart_entity": "interface_class", "counterpart_association_att": "childs"}],
        "counterpart_display_atts": ["Topic"]
      }
    },
    "StartDate": {
      "attribute_kind": ["datetime"],
      "name": { "pt": "Data Início", "en": "Start Date", "es": "Fecha Inicio", "fr": "Date Début", "it": "Data Inizio", "de": "Startdatum" },
      "short_name": "Start"
    },
    "Completed": {
      "attribute_kind": ["boolean"],
      "name": { "pt": "Concluída", "en": "Completed", "es": "Completada", "fr": "Terminée", "it": "Completata", "de": "Abgeschlossen" },
      "short_name": "Done"
    },
    "CompletedDate": {
      "attribute_kind": ["datetime"],
      "name": { "pt": "Data Conclusão", "en": "Completed Date", "es": "Fecha Conclusión", "fr": "Date Fin", "it": "Data Completamento", "de": "Abschlussdatum" },
      "short_name": "End"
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
  "columns": {
    "ID": "id",
    "Username": {
      "attribute_kind": ["string"],
      "name": { "pt": "Utilizador", "en": "Username", "es": "Usuario", "fr": "Utilisateur", "it": "Utente", "de": "Benutzername" },
      "short_name": "User"
    },
    "DateTime": {
      "attribute_kind": ["datetime"],
      "name": { "pt": "Data/Hora", "en": "Date/Time", "es": "Fecha/Hora", "fr": "Date/Heure", "it": "Data/Ora", "de": "Datum/Uhrzeit" },
      "short_name": "Date"
    },
    "Content": {
      "attribute_kind": ["textarea"],
      "name": { "pt": "Conteúdo", "en": "Content", "es": "Contenido", "fr": "Contenu", "it": "Contenuto", "de": "Inhalt" },
      "short_name": { "pt": "Conteúdo", "en": "Content", "es": "Contenido", "fr": "Contenu", "it": "Contenuto", "de": "Inhalt" }
    },
    "Type": {
      "attribute_kind": ["select"],
      "name": { "pt": "Tipo", "en": "Type", "es": "Tipo", "fr": "Type", "it": "Tipo", "de": "Typ" },
      "short_name": { "pt": "Tipo", "en": "Type", "es": "Tipo", "fr": "Type", "it": "Tipo", "de": "Typ" }
    },
    "Context": {
      "attribute_kind": ["string"],
      "name": { "pt": "Contexto", "en": "Context", "es": "Contexto", "fr": "Contexte", "it": "Contesto", "de": "Kontext" },
      "short_name": "Ctx"
    }
  },
  "options": {
    "Type": [
      { "error": { "pt": "Erro", "en": "Error", "es": "Error", "fr": "Erreur", "it": "Errore", "de": "Fehler" } },
      { "display_issue": { "pt": "Falha de Apresentação", "en": "Display Issue", "es": "Fallo de Presentación", "fr": "Problème d'Affichage", "it": "Problema di Visualizzazione", "de": "Anzeigefehler" } },
      { "malfunction": { "pt": "Falha de Funcionamento", "en": "Malfunction", "es": "Fallo de Funcionamiento", "fr": "Dysfonctionnement", "it": "Malfunzionamento", "de": "Fehlfunktion" } },
      { "improvement": { "pt": "Sugestão de Melhoria", "en": "Improvement Suggestion", "es": "Sugerencia de Mejora", "fr": "Suggestion d'Amélioration", "it": "Suggerimento di Miglioramento", "de": "Verbesserungsvorschlag" } },
      { "praise": { "pt": "Elogio", "en": "Praise", "es": "Elogio", "fr": "Éloge", "it": "Elogio", "de": "Lob" } }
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
