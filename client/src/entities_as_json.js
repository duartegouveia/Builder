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
  "ai_history": {"pot":"relation","guid":"","name":"ai_history","title":{"pt":"Histórico IA","en":"AI History","es":"Historial IA","fr":"Historique IA","it":"Cronologia IA","de":"KI-Verlauf"},"columns":{"id":"id","datetime":{"attribute_kind":["datetime"],"name":{"pt":"Data/Hora","en":"Date/Time","es":"Fecha/Hora","fr":"Date/Heure","it":"Data/Ora","de":"Datum/Uhrzeit"}},"engine":{"attribute_kind":["text"],"name":{"pt":"Motor AI","en":"AI Engine","es":"Motor IA","fr":"Moteur IA","it":"Motore IA","de":"KI-Motor"}},"user":{"attribute_kind":["text"],"name":{"pt":"Utilizador","en":"User","es":"Usuario","fr":"Utilisateur","it":"Utente","de":"Benutzer"}},"question":{"attribute_kind":["textarea"],"name":{"pt":"Pergunta","en":"Question","es":"Pregunta","fr":"Question","it":"Domanda","de":"Frage"}},"answer":{"attribute_kind":["html"],"name":{"pt":"Resposta","en":"Answer","es":"Respuesta","fr":"Réponse","it":"Risposta","de":"Antwort"}}},"rel_options":{"editable":false,"show_multicheck":true,"show_natural_order":false,"show_id":false,"show_column_kind":false,"show_stats":false,"cardinality_min":0,"cardinality_max":null,"general_view_options":[],"general_always_visible_options":["Select One","Select Many"],"general_line_options":["View","Delete"],"general_multi_options":["Invert Page","Invert All","Remove Checked","Multi View","Multi Delete"]},"items":[[-1,"2026-02-21 18:04:13","gpt-4.1-mini","DuarteGouveia","Analisa os dados.","<p>Os dados apresentados representam uma estrutura de categorias de produtos, onde cada registro possui um <strong>id</strong>, uma <strong>referência externa (external_ref)</strong>, um <strong>nome (name)</strong>, uma associação com um <strong>pai (parent)</strong> e múltiplos <strong>filhos (childs)</strong>.</p><p><strong>Hierarquia das categorias:</strong></p><ul><li>Existem categorias principais (pais) que não possuem pai, como <em>Pet Food</em> (id=1) e <em>Human Food</em> (id=2).</li><li>Categorias mais específicas estão associadas como filhos de categorias principais, formando uma hierarquia de níveis variados.</li><li>Por exemplo, <em>Dog Food</em> (id=3) e <em>Cat Food</em> (id=4) são filhos da categoria <em>Pet Food</em> (id=1).</li><li>Da mesma forma, a categoria <em>Human Food</em> (id=2) possui vários filhos, como <em>Vegetarian Food</em>, <em>Chocolate</em>, <em>Cereals</em> e outros, com algumas dessas subcategorias possuindo também filhos, formando níveis mais profundos.</li></ul><p><strong>Características adicionais:</strong></p><ul><li>Algumas categorias possuem filhos (indicado pelo array <em>childs.items</em>), enquanto outras não possuem.</li><li>A cardinalidade das associações permite até um <em>pai</em> por categoria e um número variável de <em>filhos</em>.</li><li>Essa estrutura sugere um modelo de classificação hierárquica para organizar produtos em categorias gerais e subcategorias específicas.</li></ul><p>Se desejar análises específicas, como estatísticas de contagem por nível, distribuição de categorias ou outro tipo de dado, por favor, especifique.</p>"],[-2,"2026-02-21 18:04:32","gpt-4.1-mini","DuarteGouveia","Analisa os dados.","<p>Os dados representam uma estrutura hierárquica de categorias de produtos, onde cada categoria pode ter uma categoria \"Pai\" (parent) e múltiplas categorias \"Filhos\" (childs).</p><p><strong>Resumo da estrutura:</strong></p><ul><li>Existem 16 categorias de produtos no total.</li><li>A categoria mais geral é \"Pet Food\" (id=1) e \"Human Food\" (id=2), que possuem várias subcategorias.</li><li>\"Pet Food\" tem como filhos as categorias \"Dog Food\" (id=3) e \"Cat Food\" (id=4).</li><li>\"Dog Food\" tem duas subcategorias: \"Dry Dog Food\" (id=15) e \"Wet Dog Food\" (id=16).</li><li>\"Human Food\" possui várias subcategorias, incluindo \"Vegetarian Food\" (id=5), \"Chocolate\" (id=6), \"Cereals\" (id=7), \"Cofee and Beverages\" (id=8), \"Milk and Deserts\" (id=9), \"Clinical Nutricion\" (id=10), e \"Cooking\" (id=11).</li><li>Algumas subcategorias possuem níveis adicionais de filhos, como por exemplo \"Cofee and Beverages\" que possui \"Cofee machines\" (id=12) como filho.</li><li>Dentro de \"Clinical Nutricion\" existem as subcategorias \"Child nutrition\" (id=13) e \"Proteins and Vitamins\" (id=14).</li></ul><p><strong>Possíveis usos dessa estrutura:</strong></p><ul><li>Organização de produtos em um catálogo hierárquico para facilitar navegação e busca.</li><li>Análise por nível de categoria para entender a distribuição dos produtos.</li><li>Facilidade para agregar dados de vendas ou estoque por categoria e subcategoria.</li></ul>"]],"log":[]},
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
  ALL_COMPANIES_JSON
];
