import { CDM_ENTITY_REGISTRY } from '../cdm/cdm-entities.js';
import { CDM_I18N } from '../cdm/cdm-i18n.js';

var _initialized = false;

export function toggleCdmMenu() {
  var nav = document.querySelector('[data-testid="cdm-nav-menu"]');
  if (!nav) return;
  var isHidden = nav.style.display === 'none' || nav.style.display === '';
  nav.style.display = isHidden ? 'flex' : 'none';
}

function applyCdmI18n(entityJson, entityKey) {
  var i18n = CDM_I18N[entityKey];
  if (!i18n) return entityJson;

  var enriched = JSON.parse(JSON.stringify(entityJson));

  if (i18n.title) {
    enriched.title = i18n.title;
  }
  if (i18n.desc) {
    enriched._i18n_desc = i18n.desc;
  }

  var columns = enriched.columns;
  if (!columns) return enriched;

  for (var colName in columns) {
    var attrI18n = i18n.attrs && i18n.attrs[colName];
    if (!attrI18n) continue;

    var colDef = columns[colName];

    if (typeof colDef === 'string') {
      columns[colName] = {
        attribute_kind: [colDef],
        name: attrI18n.display || colName,
        description: attrI18n.desc || ''
      };
    } else if (typeof colDef === 'object') {
      if (attrI18n.display) colDef.name = attrI18n.display;
      if (attrI18n.desc) colDef.description = attrI18n.desc;
    }
  }

  return enriched;
}

export function initCdmMenu(loadRelationFn) {
  if (_initialized) return;
  _initialized = true;

  var nav = document.querySelector('[data-testid="cdm-nav-menu"]');
  if (!nav) return;

  var menuMapping = [
    ['cdm-account', 'account'],
    ['cdm-contact', 'contact'],
    ['cdm-user', 'user'],
    ['cdm-activity', 'activity'],
    ['cdm-appointment', 'appointment'],
    ['cdm-email', 'email'],
    ['cdm-fax', 'fax'],
    ['cdm-letter', 'letter'],
    ['cdm-phone_call', 'phone_call'],
    ['cdm-recurring_appointment', 'recurring_appointment'],
    ['cdm-social_activity', 'social_activity'],
    ['cdm-task', 'task'],
    ['cdm-business_unit', 'business_unit'],
    ['cdm-organization', 'organization'],
    ['cdm-team', 'team'],
    ['cdm-team_membership', 'team_membership'],
    ['cdm-territory', 'territory'],
    ['cdm-position', 'position'],
    ['cdm-owner', 'owner'],
    ['cdm-knowledge_article', 'knowledge_article'],
    ['cdm-knowledge_article_category', 'knowledge_article_category'],
    ['cdm-knowledge_article_views', 'knowledge_article_views'],
    ['cdm-knowledge_base_record', 'knowledge_base_record'],
    ['cdm-article', 'article'],
    ['cdm-article_comment', 'article_comment'],
    ['cdm-article_template', 'article_template'],
    ['cdm-note', 'note'],
    ['cdm-queue', 'queue'],
    ['cdm-queue_item', 'queue_item'],
    ['cdm-sla', 'sla'],
    ['cdm-sla_item', 'sla_item'],
    ['cdm-sla_kpi_instance', 'slakpi_instance'],
    ['cdm-feedback', 'feedback'],
    ['cdm-connection', 'connection'],
    ['cdm-connection_role', 'connection_role'],
    ['cdm-customer_relationship', 'customer_relationship'],
    ['cdm-activity_party', 'activity_party'],
    ['cdm-goal', 'goal'],
    ['cdm-goal_metric', 'goal_metric'],
    ['cdm-social_profile', 'social_profile'],
    ['cdm-currency', 'currency'],
    ['cdm-address', 'address'],
    ['cdm-email_signature', 'email_signature'],
    ['cdm-common-branch', 'branch'],
    ['cdm-common-company_info', 'company_info'],
    ['cdm-common-dir_address_books', 'dir_address_books'],
    ['cdm-common-dir_external_role', 'dir_external_role'],
    ['cdm-common-dir_name_affix', 'dir_name_affix'],
    ['cdm-common-dir_name_sequence', 'dir_name_sequence'],
    ['cdm-common-dir_parameters', 'dir_parameters'],
    ['cdm-common-dir_party_base', 'dir_party_base'],
    ['cdm-common-dir_party_contact', 'dir_party_contact'],
    ['cdm-common-dir_party_location_postal_address_historical', 'dir_party_location_postal_address_historical'],
    ['cdm-common-dir_party_location_postal_address_v2', 'dir_party_location_postal_address_v2'],
    ['cdm-common-dir_party_relationship', 'dir_party_relationship'],
    ['cdm-common-dir_party_v2', 'dir_party_v2'],
    ['cdm-common-dir_person_base', 'dir_person_base'],
    ['cdm-common-dir_person', 'dir_person'],
    ['cdm-common-dir_person_name_historical', 'dir_person_name_historical'],
    ['cdm-common-dir_person_user', 'dir_person_user'],
    ['cdm-common-dir_relationship_type', 'dir_relationship_type'],
    ['cdm-common-fias_address_object', 'fias_address_object'],
    ['cdm-common-fias_estate_status', 'fias_estate_status'],
    ['cdm-common-fias_flat_type', 'fias_flat_type'],
    ['cdm-common-fias_house', 'fias_house'],
    ['cdm-common-fias_operation_statuses', 'fias_operation_statuses'],
    ['cdm-common-fias_room', 'fias_room'],
    ['cdm-common-fias_stead', 'fias_stead'],
    ['cdm-common-fias_structure_status', 'fias_structure_status'],
    ['cdm-common-legal_representative_contact', 'legal_representative_contact'],
    ['cdm-common-legal_representative', 'legal_representative'],
    ['cdm-common-logistics_address_city', 'logistics_address_city'],
    ['cdm-common-logistics_address_country_region', 'logistics_address_country_region'],
    ['cdm-common-logistics_address_country_region_translation', 'logistics_address_country_region_translation'],
    ['cdm-common-logistics_address_county', 'logistics_address_county'],
    ['cdm-common-logistics_address_district_v2', 'logistics_address_district_v2'],
    ['cdm-common-logistics_address_enterprise_zip_code_japan', 'logistics_address_enterprise_zip_code_japan'],
    ['cdm-common-logistics_address_fias_guid_codes', 'logistics_address_fias_guid_codes'],
    ['cdm-common-logistics_address_format', 'logistics_address_format'],
    ['cdm-common-logistics_address_format_lines', 'logistics_address_format_lines'],
    ['cdm-common-logistics_address_parameters', 'logistics_address_parameters'],
    ['cdm-common-logistics_address_postal_code_v3', 'logistics_address_postal_code_v3'],
    ['cdm-common-logistics_address_state', 'logistics_address_state'],
    ['cdm-common-logistics_address_street', 'logistics_address_street'],
    ['cdm-common-logistics_address_zipcode_china', 'logistics_address_zipcode_china'],
    ['cdm-common-logistics_address_zipcode_japan', 'logistics_address_zipcode_japan'],
    ['cdm-common-logistics_address_zipcode_japan_v2', 'logistics_address_zipcode_japan_v2'],
    ['cdm-common-logistics_location_role', 'logistics_location_role'],
    ['cdm-common-logistics_postal_address_base', 'logistics_postal_address_base'],
    ['cdm-common-logistics_postal_address_electronic_contact', 'logistics_postal_address_electronic_contact'],
    ['cdm-common-om_business_unit', 'om_business_unit'],
    ['cdm-common-om_cost_center', 'om_cost_center'],
    ['cdm-common-om_department', 'om_department'],
    ['cdm-common-om_legal', 'om_legal'],
    ['cdm-common-om_legal_entity_contact', 'om_legal_entity_contact'],
    ['cdm-common-om_operating_unit_contact', 'om_operating_unit_contact'],
    ['cdm-common-om_operating_unit', 'om_operating_unit'],
    ['cdm-common-om_organization_hierarchy_published_and_draft_v2', 'om_organization_hierarchy_published_and_draft_v2'],
    ['cdm-common-om_organization_hierarchy_published_v2', 'om_organization_hierarchy_published_v2'],
    ['cdm-common-om_organization_hierarchy_purpose', 'om_organization_hierarchy_purpose'],
    ['cdm-common-om_organization_hierarchy_type', 'om_organization_hierarchy_type'],
    ['cdm-common-om_organization_hierarchy_v2', 'om_organization_hierarchy_v2'],
    ['cdm-common-om_team_member_v2', 'om_team_member_v2'],
    ['cdm-common-om_team_type', 'om_team_type'],
    ['cdm-common-om_team_v2', 'om_team_v2'],
    ['cdm-common-system_security_user_role_organization', 'system_security_user_role_organization'],
    ['cdm-common-dim_attribute_cust_group', 'dim_attribute_cust_group'],
    ['cdm-common-cust_table_change_proposal_field_enablement', 'cust_table_change_proposal_field_enablement'],
    ['cdm-common-exchange_rate_cds', 'exchange_rate_cds'],
    ['cdm-common-exchange_rate_currency_pair', 'exchange_rate_currency_pair'],
    ['cdm-common-exchange_rate_currency_pair_calculation_rules', 'exchange_rate_currency_pair_calculation_rules'],
    ['cdm-common-shared_category', 'shared_category']
  ];

  nav.addEventListener('click', function(e) {
    var accordionHeader = e.target.closest('.cdm-accordion-header');
    if (accordionHeader) {
      e.stopPropagation();
      var accordion = accordionHeader.parentElement;
      accordion.classList.toggle('open');
      return;
    }

    var menuItem = e.target.closest('.rel-menu-item');
    if (menuItem) {
      e.stopPropagation();
      var testId = menuItem.getAttribute('data-testid');
      for (var i = 0; i < menuMapping.length; i++) {
        if (menuMapping[i][0] === testId) {
          var entityKey = menuMapping[i][1];
          var entityJson = CDM_ENTITY_REGISTRY[entityKey];
          if (entityJson && loadRelationFn) {
            var enriched = applyCdmI18n(entityJson, entityKey);
            loadRelationFn(enriched);
          }
          break;
        }
      }
      closeAllCdmSubmenus(nav);
      return;
    }

    var topItem = e.target.closest('.rel-menu-top-item');
    if (topItem) {
      var isOpen = topItem.classList.contains('submenu-open');
      closeAllCdmSubmenus(nav);
      if (!isOpen) {
        topItem.classList.add('submenu-open');
        positionCdmSubmenu(topItem);
      }
    }
  });

  document.addEventListener('click', function(e) {
    if (!nav.contains(e.target)) {
      closeAllCdmSubmenus(nav);
    }
  });

  var repositionFrame = null;
  function repositionOpenSubmenu() {
    if (repositionFrame) return;
    repositionFrame = requestAnimationFrame(function() {
      repositionFrame = null;
      var openItem = nav.querySelector('.rel-menu-top-item.submenu-open');
      if (openItem) {
        positionCdmSubmenu(openItem);
      }
    });
  }

  window.addEventListener('resize', repositionOpenSubmenu);
  window.addEventListener('scroll', repositionOpenSubmenu, true);
}

function positionCdmSubmenu(topItem) {
  var submenu = topItem.querySelector('.rel-menu-submenu');
  if (!submenu) return;

  var rect = topItem.getBoundingClientRect();
  var viewportHeight = window.innerHeight;
  var viewportWidth = window.innerWidth;

  submenu.style.left = '';
  submenu.style.right = '';
  submenu.style.top = '';
  submenu.style.bottom = '';
  submenu.style.maxHeight = '';

  var top = rect.bottom + 2;
  var left = rect.left;

  submenu.style.top = top + 'px';
  submenu.style.left = left + 'px';
  submenu.style.display = 'block';

  var submenuRect = submenu.getBoundingClientRect();

  if (submenuRect.right > viewportWidth) {
    left = Math.max(0, viewportWidth - submenuRect.width - 8);
    submenu.style.left = left + 'px';
  }

  if (submenuRect.bottom > viewportHeight) {
    var maxH = viewportHeight - top - 8;
    if (maxH < 200) {
      submenu.style.top = '';
      submenu.style.bottom = '8px';
      maxH = rect.top - 16;
    }
    submenu.style.maxHeight = Math.max(150, maxH) + 'px';
  }
}

function closeAllCdmSubmenus(nav) {
  var items = nav.querySelectorAll('.submenu-open');
  for (var i = 0; i < items.length; i++) {
    var sub = items[i].querySelector('.rel-menu-submenu');
    if (sub) {
      sub.style.left = '';
      sub.style.right = '';
      sub.style.top = '';
      sub.style.bottom = '';
      sub.style.maxHeight = '';
      sub.style.display = '';
    }
    items[i].classList.remove('submenu-open');
  }
  var accordions = nav.querySelectorAll('.cdm-accordion.open');
  for (var j = 0; j < accordions.length; j++) {
    accordions[j].classList.remove('open');
  }
}
