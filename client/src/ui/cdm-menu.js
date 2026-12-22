var _initialized = false;

export function toggleCdmMenu() {
  var nav = document.querySelector('[data-testid="cdm-nav-menu"]');
  if (!nav) return;
  var isHidden = nav.style.display === 'none';
  nav.style.display = isHidden ? 'flex' : 'none';
}

/**
 * Closes any open CDM menu submenus/accordions, returning the CDM menu bar to its
 * base (collapsed) state without hiding the bar itself. Safe to call when the menu
 * is absent or already collapsed.
 */
export function closeCdmMenus() {
  var nav = document.querySelector('[data-testid="cdm-nav-menu"]');
  if (nav) closeAllCdmSubmenus(nav);
}

var CDM_ID_ATTR_I18N = {
  display: { en: 'ID', pt: 'ID', es: 'ID', fr: 'ID', it: 'ID', de: 'ID' },
  desc: {
    en: 'Unique record identifier.',
    pt: 'Identificador único do registo.',
    es: 'Identificador único del registro.',
    fr: 'Identifiant unique de l\'enregistrement.',
    it: 'Identificatore univoco del record.',
    de: 'Eindeutige Datensatzkennung.'
  }
};

function _formatFallbackLabel(raw) {
  return String(raw || '')
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(function (w) {
      if (/^(ID|SLA|KPI|URL|SIC|WBS|CDS|PSA|XML|UTC|ISO|VAT|GUID|FIAS|DUNS|CFDA|PWP|BI|ESS|RU|US|V\d+)$/i.test(w)) {
        return w.toUpperCase();
      }
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(' ');
}

function _buildFallbackAttrI18n(colName, colDef, CDM_I18N) {
  if (colName === 'id') return CDM_ID_ATTR_I18N;
  if (colDef && typeof colDef === 'object' && Array.isArray(colDef.attribute_kind) && colDef.attribute_kind.indexOf('association') !== -1) {
    var cp = colDef.association && colDef.association.counterparts && colDef.association.counterparts[0];
    var cpEntity = cp && cp.counterpart_entity;
    var cpI18n = cpEntity && CDM_I18N && CDM_I18N[cpEntity];
    var cpTitlePt = (cpI18n && cpI18n.title && cpI18n.title.pt) || _formatFallbackLabel(cpEntity || colName);
    var cpTitleEn = (cpI18n && cpI18n.title && cpI18n.title.en) || _formatFallbackLabel(cpEntity || colName);
    var isMany = colDef.association && colDef.association.cardinality_max === null;
    return {
      display: { en: cpTitleEn, pt: cpTitlePt },
      desc: {
        en: isMany ? ('Associated ' + cpTitleEn + ' records.') : ('Associated ' + cpTitleEn + ' record.'),
        pt: isMany ? ('Registos associados de ' + cpTitlePt + '.') : ('Registo associado de ' + cpTitlePt + '.')
      }
    };
  }
  var label = _formatFallbackLabel(colName);
  return {
    display: { en: label, pt: label },
    desc: { en: label + '.', pt: 'Valor de ' + label + '.' }
  };
}

export async function applyCdmI18n(entityJson, entityKey) {
  // Lazy-load the ~1.5MB CDM i18n table only when a CDM entity is actually
  // opened, keeping it out of the first-paint entry chunk.
  var CDM_I18N;
  try {
    CDM_I18N = (await import('../cdm/cdm-i18n.js')).CDM_I18N;
  } catch (e) {
    return entityJson;
  }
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
    var colDef = columns[colName];
    var attrI18n = (i18n.attrs && i18n.attrs[colName]) || _buildFallbackAttrI18n(colName, colDef, CDM_I18N);
    if (!attrI18n) continue;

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
    ['cdm-common-shared_category', 'shared_category'],
    ['cdm-hr-hcm_employee', 'hcm_employee'],
    ['cdm-hr-hcm_employment', 'hcm_employment'],
    ['cdm-hr-hcm_employment_detail', 'hcm_employment_detail'],
    ['cdm-hr-hcm_employment_employee', 'hcm_employment_employee'],
    ['cdm-hr-hcm_contractor', 'hcm_contractor'],
    ['cdm-hr-hcm_employment_contractor', 'hcm_employment_contractor'],
    ['cdm-hr-hcm_employment_contractor_internal', 'hcm_employment_contractor_internal'],
    ['cdm-hr-hcm_worker', 'hcm_worker'],
    ['cdm-hr-hcm_worker_base', 'hcm_worker_base'],
    ['cdm-hr-hcm_worker_contact', 'hcm_worker_contact'],
    ['cdm-hr-hcm_worker_bank_account', 'hcm_worker_bank_account'],
    ['cdm-hr-hcm_worker_postal_address_v2', 'hcm_worker_postal_address_v2'],
    ['cdm-hr-hcm_worker_group', 'hcm_worker_group'],
    ['cdm-hr-hcm_worker_summary', 'hcm_worker_summary'],
    ['cdm-hr-hcm_worker_adv_holder', 'hcm_worker_adv_holder'],
    ['cdm-hr-hcm_worker_project_role', 'hcm_worker_project_role'],
    ['cdm-hr-hcm_job', 'hcm_job'],
    ['cdm-hr-hcm_job_base', 'hcm_job_base'],
    ['cdm-hr-hcm_job_detail', 'hcm_job_detail'],
    ['cdm-hr-hcm_job_type', 'hcm_job_type'],
    ['cdm-hr-hcm_job_function', 'hcm_job_function'],
    ['cdm-hr-hcm_job_responsibility', 'hcm_job_responsibility'],
    ['cdm-hr-hcm_job_task', 'hcm_job_task'],
    ['cdm-hr-hcm_job_task_assignment', 'hcm_job_task_assignment'],
    ['cdm-hr-hcm_job_template_task', 'hcm_job_template_task'],
    ['cdm-hr-hcm_job_preferred_certificate', 'hcm_job_preferred_certificate'],
    ['cdm-hr-hcm_job_preferred_education', 'hcm_job_preferred_education'],
    ['cdm-hr-hcm_job_preferred_exam', 'hcm_job_preferred_exam'],
    ['cdm-hr-hcm_position_v2', 'hcm_position_v2'],
    ['cdm-hr-hcm_position_base', 'hcm_position_base'],
    ['cdm-hr-hcm_position_detail', 'hcm_position_detail'],
    ['cdm-hr-hcm_position_duration', 'hcm_position_duration'],
    ['cdm-hr-hcm_position_type', 'hcm_position_type'],
    ['cdm-hr-hcm_position_hierarchy', 'hcm_position_hierarchy'],
    ['cdm-hr-hcm_position_hierarchy_type', 'hcm_position_hierarchy_type'],
    ['cdm-hr-hcm_position_worker_assignment', 'hcm_position_worker_assignment'],
    ['cdm-hr-hcm_position_forecast', 'hcm_position_forecast'],
    ['cdm-hr-hcm_position_default_dimension', 'hcm_position_default_dimension'],
    ['cdm-hr-hcm_position_union_agreement', 'hcm_position_union_agreement'],
    ['cdm-hr-hcm_title', 'hcm_title'],
    ['cdm-hr-hcm_ethnic_origin', 'hcm_ethnic_origin'],
    ['cdm-hr-hcm_labor_union', 'hcm_labor_union'],
    ['cdm-hr-hcm_labor_union_agreement', 'hcm_labor_union_agreement'],
    ['cdm-hr-hcm_language_code', 'hcm_language_code'],
    ['cdm-hr-hcm_personal_contact_person', 'hcm_personal_contact_person'],
    ['cdm-hr-hcm_personal_contact_organization', 'hcm_personal_contact_organization'],
    ['cdm-hr-hcm_compensation_performance_plans', 'hcm_compensation_performance_plans'],
    ['cdm-hr-hcm_compensation_performance_rating', 'hcm_compensation_performance_rating'],
    ['cdm-hr-hcm_compensation_pay_performance_allocation', 'hcm_compensation_pay_performance_allocation'],
    ['cdm-hr-hcm_compensation_pay_performance_allocation_line', 'hcm_compensation_pay_performance_allocation_line'],
    ['cdm-hr-hcm_budget_cost_element', 'hcm_budget_cost_element'],
    ['cdm-hr-hcm_total_comp_statement_header', 'hcm_total_comp_statement_header'],
    ['cdm-hr-hcm_total_comp_statement_earning', 'hcm_total_comp_statement_earning'],
    ['cdm-hr-hcm_total_comp_statement_benefit', 'hcm_total_comp_statement_benefit'],
    ['cdm-hr-hcm_total_comp_statement_tax', 'hcm_total_comp_statement_tax'],
    ['cdm-hr-hcm_sign_limit_parameters', 'hcm_sign_limit_parameters'],
    ['cdm-hr-hcm_signing_limit_agreement', 'hcm_signing_limit_agreement'],
    ['cdm-hr-hcm_signing_limit_revocation_reason', 'hcm_signing_limit_revocation_reason'],
    ['cdm-hr-hcm_employment_term', 'hcm_employment_term'],
    ['cdm-hr-hcm_applicant_project_role', 'hcm_applicant_project_role'],
    ['cdm-hr-hcm_bi_current_worker', 'hcm_bi_current_worker'],
    ['cdm-hr-hcm_bi_employed_applicant', 'hcm_bi_employed_applicant'],
    ['cdm-hr-hcm_bi_performance', 'hcm_bi_performance'],
    ['cdm-hr-hcm_bi_terminated_applicant', 'hcm_bi_terminated_applicant'],
    ['cdm-hr-hcm_bi_terminated_worker', 'hcm_bi_terminated_worker'],
    ['cdm-hr-hcm_bi_worker_trend', 'hcm_bi_worker_trend'],
    ['cdm-hr-empl_posting_w', 'empl_posting_w'],
    ['cdm-hr-courses_mserp', 'courses_mserp'],
    ['cdm-hr-course_participant_status', 'course_participant_status'],
    ['cdm-hr-virtual_courses_mserp', 'virtual_courses_mserp'],
    ['cdm-hr-km_answers_by_person', 'km_answers_by_person'],
    ['cdm-hr-payroll_bank_account_disbursement', 'payroll_bank_account_disbursement'],
    ['cdm-hr-payroll_pay_cycle', 'payroll_pay_cycle'],
    ['cdm-hr-payroll_pay_period', 'payroll_pay_period'],
    ['cdm-hr-payroll_earning_code', 'payroll_earning_code'],
    ['cdm-hr-payroll_earning_code_detail', 'payroll_earning_code_detail'],
    ['cdm-hr-payroll_earning_code_group', 'payroll_earning_code_group'],
    ['cdm-hr-payroll_earning_code_group_code', 'payroll_earning_code_group_code'],
    ['cdm-hr-payroll_earning_code_accounting_rule', 'payroll_earning_code_accounting_rule'],
    ['cdm-hr-payroll_earning_code_default_dimension', 'payroll_earning_code_default_dimension'],
    ['cdm-hr-payroll_earning_external_reporting', 'payroll_earning_external_reporting'],
    ['cdm-hr-payroll_earning_statement_header', 'payroll_earning_statement_header'],
    ['cdm-hr-payroll_earning_statement_line', 'payroll_earning_statement_line'],
    ['cdm-hr-payroll_earning_statement_line_inquiry', 'payroll_earning_statement_line_inquiry'],
    ['cdm-hr-payroll_earning_statement_import', 'payroll_earning_statement_import'],
    ['cdm-hr-payroll_premium_earning_code', 'payroll_premium_earning_code'],
    ['cdm-hr-payroll_premium_earning_code_active_interval', 'payroll_premium_earning_code_active_interval'],
    ['cdm-hr-payroll_premium_earning_policy_rule_type', 'payroll_premium_earning_policy_rule_type'],
    ['cdm-hr-payroll_pay_statement_header', 'payroll_pay_statement_header'],
    ['cdm-hr-payroll_pay_statement_earning_line', 'payroll_pay_statement_earning_line'],
    ['cdm-hr-payroll_pay_statement_earning_line_inquiry', 'payroll_pay_statement_earning_line_inquiry'],
    ['cdm-hr-payroll_pay_statement_benefit_line', 'payroll_pay_statement_benefit_line'],
    ['cdm-hr-payroll_pay_statement_benefit_line_inquiry', 'payroll_pay_statement_benefit_line_inquiry'],
    ['cdm-hr-payroll_pay_statement_accrual_balance', 'payroll_pay_statement_accrual_balance'],
    ['cdm-hr-payroll_ess_pay_statement', 'payroll_ess_pay_statement'],
    ['cdm-hr-payroll_ess_pay_statement_line', 'payroll_ess_pay_statement_line'],
    ['cdm-hr-payroll_benefit_detail', 'payroll_benefit_detail'],
    ['cdm-hr-payroll_benefit_accounting_rule', 'payroll_benefit_accounting_rule'],
    ['cdm-hr-payroll_benefit_calculation_rate_header', 'payroll_benefit_calculation_rate_header'],
    ['cdm-hr-payroll_benefit_calculation_rate_detail', 'payroll_benefit_calculation_rate_detail'],
    ['cdm-hr-payroll_benefit_earning_basis', 'payroll_benefit_earning_basis'],
    ['cdm-hr-payroll_benefit_external_reporting', 'payroll_benefit_external_reporting'],
    ['cdm-hr-payroll_benefit_plan_default_dimension', 'payroll_benefit_plan_default_dimension'],
    ['cdm-hr-payroll_benefit_tax_rule_us', 'payroll_benefit_tax_rule_us'],
    ['cdm-hr-payroll_tax_code_header', 'payroll_tax_code_header'],
    ['cdm-hr-payroll_tax_code_detail', 'payroll_tax_code_detail'],
    ['cdm-hr-payroll_tax_group', 'payroll_tax_group'],
    ['cdm-hr-payroll_tax_group_code', 'payroll_tax_group_code'],
    ['cdm-hr-payroll_tax_region', 'payroll_tax_region'],
    ['cdm-hr-payroll_tax_accounting_rule', 'payroll_tax_accounting_rule'],
    ['cdm-hr-payroll_tax_code_default_dimension', 'payroll_tax_code_default_dimension'],
    ['cdm-hr-payroll_tax_external_reporting', 'payroll_tax_external_reporting'],
    ['cdm-hr-payroll_employer_tax_region', 'payroll_employer_tax_region'],
    ['cdm-hr-payroll_worker_tax_region', 'payroll_worker_tax_region'],
    ['cdm-hr-payroll_worker_resident_tax_region', 'payroll_worker_resident_tax_region'],
    ['cdm-hr-payroll_worker_tax_code_v2', 'payroll_worker_tax_code_v2'],
    ['cdm-hr-payroll_worker_tax_code_parameter', 'payroll_worker_tax_code_parameter'],
    ['cdm-hr-payroll_us_tax_transaction_history', 'payroll_us_tax_transaction_history'],
    ['cdm-hr-payroll_accrual_plan', 'payroll_accrual_plan'],
    ['cdm-hr-payroll_accrual_plan_rule', 'payroll_accrual_plan_rule'],
    ['cdm-hr-payroll_accrual_earning_code', 'payroll_accrual_earning_code'],
    ['cdm-hr-payroll_accrual_basis_earning_code', 'payroll_accrual_basis_earning_code'],
    ['cdm-hr-payroll_accrual_transactions_inquiry', 'payroll_accrual_transactions_inquiry'],
    ['cdm-hr-payroll_worker_enrolled_accrual', 'payroll_worker_enrolled_accrual'],
    ['cdm-hr-payroll_worker_enrolled_accrual_inquiry', 'payroll_worker_enrolled_accrual_inquiry'],
    ['cdm-hr-payroll_worker_accrual_adjustment', 'payroll_worker_accrual_adjustment'],
    ['cdm-hr-payroll_worker_enrolled_benefit_detail', 'payroll_worker_enrolled_benefit_detail'],
    ['cdm-hr-payroll_worker_enrolled_benefit_inquiry', 'payroll_worker_enrolled_benefit_inquiry'],
    ['cdm-hr-payroll_worker_enrolled_benefit_limit', 'payroll_worker_enrolled_benefit_limit'],
    ['cdm-hr-payroll_worker_position_earning_code_v2', 'payroll_worker_position_earning_code_v2'],
    ['cdm-hr-payroll_position_details', 'payroll_position_details'],
    ['cdm-hr-payroll_position_details_internal', 'payroll_position_details_internal'],
    ['cdm-hr-payroll_position_worker_default_tax_rgn', 'payroll_position_worker_default_tax_rgn'],
    ['cdm-hr-payroll_positive_pay_export', 'payroll_positive_pay_export'],
    ['cdm-hr-payroll_deduction_arrear', 'payroll_deduction_arrear'],
    ['cdm-hr-payroll_deduction_arrear_recovery', 'payroll_deduction_arrear_recovery'],
    ['cdm-hr-payroll_disposable_income', 'payroll_disposable_income'],
    ['cdm-hr-payroll_disposable_income_benefit', 'payroll_disposable_income_benefit'],
    ['cdm-hr-payroll_disposable_income_earning', 'payroll_disposable_income_earning'],
    ['cdm-hr-payroll_parameters', 'payroll_parameters'],
    ['cdm-hr-payroll_form_w2_box_reporting_adjustment', 'payroll_form_w2_box_reporting_adjustment'],
    ['cdm-hr-payroll_retirement_benefit_plan_detail', 'payroll_retirement_benefit_plan_detail'],
    ['cdm-hr-payroll_statutory_worker', 'payroll_statutory_worker'],
    ['cdm-hr-payroll_bi_worker', 'payroll_bi_worker'],
    ['cdm-hr-payroll_work_cycle', 'payroll_work_cycle'],
    ['cdm-hr-payroll_work_period', 'payroll_work_period'],
    ['cdm-hr-state_holiday', 'state_holiday'],
    ['cdm-ps-proj_cds_task', 'proj_cds_task'],
    ['cdm-ps-proj_project_control_cost_group', 'proj_project_control_cost_group'],
    ['cdm-ps-proj_project_form_setup', 'proj_project_form_setup'],
    ['cdm-ps-proj_cost_sales_price', 'proj_cost_sales_price'],
    ['cdm-ps-proj_project_journal_description', 'proj_project_journal_description'],
    ['cdm-ps-proj_grant_matching', 'proj_grant_matching'],
    ['cdm-ps-trv_project_expense_policy_group', 'trv_project_expense_policy_group'],
    ['cdm-ps-proj_grant_type', 'proj_grant_type'],
    ['cdm-ps-proj_category_group', 'proj_category_group'],
    ['cdm-ps-proj_cds_actuals_import', 'proj_cds_actuals_import'],
    ['cdm-ps-proj_project_wbs_draft', 'proj_project_wbs_draft'],
    ['cdm-ps-tax_proj_table_trans_tax_information', 'tax_proj_table_trans_tax_information'],
    ['cdm-ps-project', 'project'],
    ['cdm-ps-proj_project_journal_approval', 'proj_project_journal_approval'],
    ['cdm-ps-psa_forecast', 'psa_forecast'],
    ['cdm-ps-res_resource_category_setup_data', 'res_resource_category_setup_data'],
    ['cdm-ps-project_line_property_setup', 'project_line_property_setup'],
    ['cdm-ps-proj_grant_type_frequency', 'proj_grant_type_frequency'],
    ['cdm-ps-proj_project_v2', 'proj_project_v2'],
    ['cdm-ps-proj_project_transfer_price_v2', 'proj_project_transfer_price_v2'],
    ['cdm-ps-proj_project_default_offset_account', 'proj_project_default_offset_account'],
    ['cdm-ps-proj_period_timesheet_week', 'proj_period_timesheet_week'],
    ['cdm-ps-proj_unposted_trans_view', 'proj_unposted_trans_view'],
    ['cdm-ps-proj_project_control', 'proj_project_control'],
    ['cdm-ps-expense_journal_line', 'expense_journal_line'],
    ['cdm-ps-proj_quotation_wbs', 'proj_quotation_wbs'],
    ['cdm-ps-proj_cds_category', 'proj_cds_category'],
    ['cdm-ps-proj_hour_cost_price_v2', 'proj_hour_cost_price_v2'],
    ['cdm-ps-proj_beginning_balance_on_acc', 'proj_beginning_balance_on_acc'],
    ['cdm-ps-proj_project_line_property', 'proj_project_line_property'],
    ['cdm-ps-proj_project_contract_line', 'proj_project_contract_line'],
    ['cdm-ps-proj_val_empl_proj', 'proj_val_empl_proj'],
    ['cdm-ps-proj_project_grant_customer_type', 'proj_project_grant_customer_type'],
    ['cdm-ps-proj_grant_v2', 'proj_grant_v2'],
    ['cdm-ps-proj_val_proj_category_set_up', 'proj_val_proj_category_set_up'],
    ['cdm-ps-proj_project_allocation_key_details', 'proj_project_allocation_key_details'],
    ['cdm-ps-proj_funding_rule', 'proj_funding_rule'],
    ['cdm-ps-resource_role_characteristics', 'resource_role_characteristics'],
    ['cdm-ps-proj_control_cost_group_categories', 'proj_control_cost_group_categories'],
    ['cdm-ps-proj_post_trans_view', 'proj_post_trans_view'],
    ['cdm-ps-proj_forecast_cost', 'proj_forecast_cost'],
    ['cdm-ps-proj_project_group_v2', 'proj_project_group_v2'],
    ['cdm-ps-proj_vendor_retention_term_schedule', 'proj_vendor_retention_term_schedule'],
    ['cdm-ps-proj_project_contract_header', 'proj_project_contract_header'],
    ['cdm-ps-proj_hour_sales_price_v2', 'proj_hour_sales_price_v2'],
    ['cdm-ps-proj_period_line', 'proj_period_line'],
    ['cdm-ps-proj_cds_transaction_relationship_import', 'proj_cds_transaction_relationship_import'],
    ['cdm-ps-proj_status_type_rule', 'proj_status_type_rule'],
    ['cdm-ps-proj_journal_table', 'proj_journal_table'],
    ['cdm-ps-proj_cost_price_expense', 'proj_cost_price_expense'],
    ['cdm-ps-proj_cds_contract_line_milestone_import', 'proj_cds_contract_line_milestone_import'],
    ['cdm-ps-proj_project_allocation_key', 'proj_project_allocation_key'],
    ['cdm-ps-proj_cds_estimate_expenses_import', 'proj_cds_estimate_expenses_import'],
    ['cdm-ps-proj_val_proj_category', 'proj_val_proj_category'],
    ['cdm-ps-proj_period', 'proj_period'],
    ['cdm-ps-proj_cfda_cluster', 'proj_cfda_cluster'],
    ['cdm-ps-proj_cfda_number', 'proj_cfda_number'],
    ['cdm-ps-proj_inventory_project_consumption_journal_name', 'proj_inventory_project_consumption_journal_name'],
    ['cdm-ps-proj_cds_project', 'proj_cds_project'],
    ['cdm-ps-proj_journal_name', 'proj_journal_name'],
    ['cdm-ps-proj_val_empl_category', 'proj_val_empl_category'],
    ['cdm-ps-proj_wbs_template', 'proj_wbs_template'],
    ['cdm-ps-project_intercompany_parameters', 'project_intercompany_parameters'],
    ['cdm-ps-proj_invoice_proposal_expense', 'proj_invoice_proposal_expense'],
    ['cdm-ps-expense_journal_header', 'expense_journal_header'],
    ['cdm-ps-proj_beginning_balance_cost_sale', 'proj_beginning_balance_cost_sale'],
    ['cdm-ps-proj_stage', 'proj_stage'],
    ['cdm-ps-proj_forecast_revenue', 'proj_forecast_revenue'],
    ['cdm-ps-proj_project_task', 'proj_project_task'],
    ['cdm-ps-proj_collaboration_workspace_settings', 'proj_collaboration_workspace_settings'],
    ['cdm-ps-category', 'category'],
    ['cdm-ps-proj_invoice_proposal_hour', 'proj_invoice_proposal_hour'],
    ['cdm-ps-tax_proj_journal_trans_trans_tax_information', 'tax_proj_journal_trans_trans_tax_information'],
    ['cdm-ps-hcm_person_project_role', 'hcm_person_project_role'],
    ['cdm-ps-proj_grant_type_v2', 'proj_grant_type_v2'],
    ['cdm-ps-psa_componentect_group_assignment', 'psa_componentect_group_assignment'],
    ['cdm-ps-trv_project_expense_policy', 'trv_project_expense_policy'],
    ['cdm-ps-proj_wbs_activity_estimates', 'proj_wbs_activity_estimates'],
    ['cdm-ps-proj_project_report_sort_fields', 'proj_project_report_sort_fields'],
    ['cdm-ps-proj_val_empl_proj_setup', 'proj_val_empl_proj_setup'],
    ['cdm-ps-proj_revenue_sales_price', 'proj_revenue_sales_price'],
    ['cdm-ps-proj_journal_trans', 'proj_journal_trans'],
    ['cdm-ps-proj_invoice_proposal', 'proj_invoice_proposal'],
    ['cdm-ps-proj_wbs_template_tasks', 'proj_wbs_template_tasks'],
    ['cdm-ps-res_resource_setup_data', 'res_resource_setup_data'],
    ['cdm-ps-proj_resource', 'proj_resource'],
    ['cdm-ps-proj_cds_project_contract', 'proj_cds_project_contract'],
    ['cdm-ps-proj_funding_source', 'proj_funding_source'],
    ['cdm-ps-proj_project_transfer_price', 'proj_project_transfer_price'],
    ['cdm-ps-proj_val_empl_category_setup', 'proj_val_empl_category_setup'],
    ['cdm-ps-proj_customer_retention_term_schedule', 'proj_customer_retention_term_schedule'],
    ['cdm-ps-res_resource_data', 'res_resource_data'],
    ['cdm-ps-proj_grant', 'proj_grant'],
    ['cdm-ps-psa_actual', 'psa_actual'],
    ['cdm-ps-proj_grant_frequency', 'proj_grant_frequency'],
    ['cdm-ps-proj_sales_item_requirement', 'proj_sales_item_requirement'],
    ['cdm-ps-proj_cds_contract_line_import', 'proj_cds_contract_line_import'],
    ['cdm-ps-proj_vendor_retention_term', 'proj_vendor_retention_term'],
    ['cdm-ps-proj_period_empl', 'proj_period_empl'],
    ['cdm-ps-proj_contract', 'proj_contract'],
    ['cdm-ps-project_item_journal_table', 'project_item_journal_table'],
    ['cdm-ps-res_resource_category_data', 'res_resource_category_data'],
    ['cdm-ps-proj_customer_retention_term', 'proj_customer_retention_term'],
    ['cdm-ps-project_group', 'project_group'],
    ['cdm-ps-project_category', 'project_category'],
    ['cdm-ps-project_parameter', 'project_parameter'],
    ['cdm-ps-proj_forecast_on_acc', 'proj_forecast_on_acc'],
    ['cdm-ps-psa_indirect_component_group', 'psa_indirect_component_group'],
    ['cdm-ps-project_item_journal_trans', 'project_item_journal_trans'],
    ['cdm-ps-proj_project_journal_approval_details', 'proj_project_journal_approval_details'],
    ['cdm-ps-psa_indirect_cost_component', 'psa_indirect_cost_component'],
    ['cdm-ps-proj_forecast_sales', 'proj_forecast_sales'],
    ['cdm-ps-proj_beginning_balance_fee', 'proj_beginning_balance_fee'],
    ['cdm-ps-psa_vend_pwp_txt', 'psa_vend_pwp_txt'],
    ['cdm-ps-proj_cds_estimate_hours', 'proj_cds_estimate_hours'],
    ['cdm-ps-proj_forecast_empl', 'proj_forecast_empl'],
    ['cdm-ps-proj_ledger_posting_definition', 'proj_ledger_posting_definition']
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
          // Lazy-load the ~200KB CDM entity registry only when an entity is
          // actually opened, keeping it out of the first-paint entry chunk.
          import('../cdm/cdm-entities.js').then(function (mod) {
            var entityJson = mod.CDM_ENTITY_REGISTRY[entityKey];
            if (entityJson && loadRelationFn) {
              applyCdmI18n(entityJson, entityKey).then(function (enriched) {
                loadRelationFn(enriched);
              });
            }
          });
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
