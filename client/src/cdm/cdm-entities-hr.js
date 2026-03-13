export const CDM_HCM_EMPLOYEE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_employee",
  "columns": {
    "id": "id",
    "PersonnelNumber": "string",
    "Person": "string",
    "PartyNumber": "string",
    "KnownAs": "string",
    "LanguageId": "string",
    "Name": "string",
    "NameAlias": "string",
    "PhoneticFirstName": "string",
    "PhoneticLastName": "string",
    "PhoneticMiddleName": "string",
    "PrimaryAddressLocation": "string",
    "PrimaryContactEmail": "string",
    "PrimaryContactEmailDescription": "string",
    "PrimaryContactEmailIsIM": "string",
    "PrimaryContactEmailIsPrivate": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_EMPLOYMENT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_employment",
  "columns": {
    "id": "id",
    "Dimension": "string",
    "DimensionDisplayValue": "string",
    "RegulatoryEstablishment": "string",
    "RegulatoryEstablishmentId": "string",
    "WorkerType": "string",
    "LegalEntity": "string",
    "LegalEntityId": "string",
    "EmploymentStartDate": "string",
    "EmploymentEndDate": "string",
    "Worker": "string",
    "PersonnelNumber": "string",
    "CalendarId": "string",
    "CalendarLegalEntityId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_EMPLOYMENT_DETAIL_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_employment_detail",
  "columns": {
    "id": "id",
    "AdjustedWorkerStartDate": "string",
    "EmployerNoticeAmount": "string",
    "EmployerUnitOfNotice": "string",
    "LastDateWorked": "string",
    "TransitionDate": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "WorkerNoticeAmount": "string",
    "WorkerStartDate": "string",
    "WorkerUnitOfNotice": "string",
    "EmploymentStartDate": "string",
    "EmploymentEndDate": "string",
    "LegalEntityId": "string",
    "PersonnelNumber": "string",
    "ReasonCodeId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_EMPLOYMENT_EMPLOYEE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_employment_employee",
  "columns": {
    "id": "id",
    "ProbationPeriod": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "EmploymentStartDate": "string",
    "EmploymentEndDate": "string",
    "LegalEntityId": "string",
    "PersonnelNumber": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_CONTRACTOR_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_contractor",
  "columns": {
    "id": "id",
    "PersonnelNumber": "string",
    "Person": "string",
    "PartyNumber": "string",
    "KnownAs": "string",
    "LanguageId": "string",
    "Name": "string",
    "NameAlias": "string",
    "PhoneticFirstName": "string",
    "PhoneticLastName": "string",
    "PhoneticMiddleName": "string",
    "PrimaryAddressLocation": "string",
    "PrimaryContactEmail": "string",
    "PrimaryContactEmailDescription": "string",
    "PrimaryContactEmailIsIM": "string",
    "PrimaryContactEmailIsPrivate": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_EMPLOYMENT_CONTRACTOR_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_employment_contractor",
  "columns": {
    "id": "id",
    "Employment": "string",
    "PurchaseOrderNumber": "string",
    "PurchReqTable": "string",
    "StartDate": "string",
    "EndDate": "string",
    "VendorLegalEntityId": "string",
    "VendorAccountNumber": "string",
    "EmploymentLegalEntity": "string",
    "EmploymentStartDate": "string",
    "EmploymentEndDate": "string",
    "Worker": "string",
    "PersonnelNumber": "string",
    "PurchaseRequisitionId": "string",
    "EmploymentLegalEntityId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_EMPLOYMENT_CONTRACTOR_INTERNAL_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_employment_contractor_internal",
  "columns": {
    "id": "id",
    "Employment": "string",
    "PurchaseOrderNumber": "string",
    "PurchReqTable": "string",
    "StartDate": "string",
    "EndDate": "string",
    "VendorDataAreaID": "string",
    "VendorID": "string",
    "PurchReqId": "string",
    "VendorDataArea": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_WORKER_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_worker",
  "columns": {
    "id": "id",
    "PersonnelNumber": "string",
    "Person": "string",
    "PartyNumber": "string",
    "KnownAs": "string",
    "LanguageId": "string",
    "Name": "string",
    "NameAlias": "string",
    "PhoneticFirstName": "string",
    "PhoneticLastName": "string",
    "PhoneticMiddleName": "string",
    "PrimaryAddressLocation": "string",
    "PrimaryContactEmail": "string",
    "PrimaryContactEmailDescription": "string",
    "PrimaryContactEmailIsIM": "string",
    "PrimaryContactEmailIsPrivate": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_WORKER_BASE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_worker_base",
  "columns": {
    "id": "id",
    "PersonnelNumber": "string",
    "Person": "string",
    "PartyNumber": "string",
    "KnownAs": "string",
    "LanguageId": "string",
    "Name": "string",
    "NameAlias": "string",
    "PhoneticFirstName": "string",
    "PhoneticLastName": "string",
    "PhoneticMiddleName": "string",
    "ProfessionalSuffix": "string",
    "ProfessionalTitle": "string",
    "PersonalTitle": "string",
    "PersonalSuffix": "string",
    "BirthDate": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_WORKER_CONTACT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_worker_contact",
  "columns": {
    "id": "id",
    "PersonnelNumber": "string",
    "Name": "string",
    "LegalEntityId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_WORKER_BANK_ACCOUNT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_worker_bank_account",
  "columns": {
    "id": "id",
    "AccountIdentification": "string",
    "BankAccountNumber": "string",
    "BankAccountType": "string",
    "RoutingNumberType": "string",
    "MobilePhone": "string",
    "NameOfPerson": "string",
    "Email": "string",
    "Location": "string",
    "Name": "string",
    "Telephone": "string",
    "Extension": "string",
    "RoutingNumber": "string",
    "Fax": "string",
    "TelexNumber": "string",
    "InternetAddress": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_WORKER_POSTAL_ADDRESS_V2_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_worker_postal_address_v2",
  "columns": {
    "id": "id",
    "PersonnelNumber": "string",
    "FormattedAddress": "string",
    "AttentionToAddressLine": "string",
    "BuildingCompliment": "string",
    "AddressApartment": "string",
    "AddressBuilding": "string",
    "AddressCity": "string",
    "AddressCityInKana": "string",
    "AddressCountryRegionId": "string",
    "AddressCountryRegionISOCode": "string",
    "AddressCountyId": "string",
    "AddressDescription": "string",
    "AddressDistrictName": "string",
    "AddressLatitude": "string",
    "AddressLocationId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_WORKER_GROUP_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_worker_group",
  "columns": {
    "id": "id",
    "Description": "string",
    "EmployeeGroupId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_WORKER_SUMMARY_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_worker_summary",
  "columns": {
    "id": "id",
    "BuildingAddress": "string",
    "OfficeLocation": "string",
    "OriginalHireDateTime": "string",
    "SeniorityDate": "string",
    "AnniversaryDateTime": "string",
    "Title": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "TitleId": "string",
    "PersonnelNumber": "string",
    "BuildingAddressId": "string",
    "WorksFromHome": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_WORKER_ADV_HOLDER_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_worker_adv_holder",
  "columns": {
    "id": "id",
    "Company": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "EmployeeId": "string",
    "PersonnelNumber": "string",
    "Name": "string",
    "AdvanceHolder": "string",
    "HcmEmployment": "string",
    "WorkTypeId": "string",
    "LegalEntity": "string",
    "Worker": "string",
    "PartyNumber": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_WORKER_PROJECT_ROLE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_worker_project_role",
  "columns": {
    "id": "id",
    "DataArea": "string",
    "EndDate": "string",
    "ProjectId": "string",
    "ProjectName": "string",
    "Role": "string",
    "StartDate": "string",
    "PersonnelNumber": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_JOB_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_job",
  "columns": {
    "id": "id",
    "JobId": "string",
    "MaximumNumberOfPositions": "string",
    "CompensationLevel": "string",
    "CompensationLevelId": "string",
    "FullTimeEquivalent": "string",
    "Description": "string",
    "CompensationReferenceJob": "string",
    "Function": "string",
    "FunctionId": "string",
    "JobType": "string",
    "JobTypeId": "string",
    "MarketPriceControlPoint": "string",
    "MarketPriceHighThreshold": "string",
    "MarketPriceLowThreshold": "string",
    "MarketPriceSource": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_JOB_BASE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_job_base",
  "columns": {
    "id": "id",
    "JobId": "string",
    "MaximumNumberOfPositions": "string",
    "AllowUnlimitedPositions": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_JOB_DETAIL_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_job_detail",
  "columns": {
    "id": "id",
    "CompensationLevel": "string",
    "CompensationLevelId": "string",
    "FullTimeEquivalent": "string",
    "Description": "string",
    "CompensationReferenceJob": "string",
    "Job": "string",
    "JobId": "string",
    "Function": "string",
    "FunctionId": "string",
    "JobType": "string",
    "JobTypeId": "string",
    "MarketPriceControlPoint": "string",
    "MarketPriceHighThreshold": "string",
    "MarketPriceLowThreshold": "string",
    "MarketPriceSource": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_JOB_TYPE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_job_type",
  "columns": {
    "id": "id",
    "Description": "string",
    "ExemptStatus": "string",
    "JobTypeId": "string",
    "PaidHourly": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_JOB_FUNCTION_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_job_function",
  "columns": {
    "id": "id",
    "Description": "string",
    "JobFunctionId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_JOB_RESPONSIBILITY_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_job_responsibility",
  "columns": {
    "id": "id",
    "Job": "string",
    "JobId": "string",
    "Note": "string",
    "AreaOfResponsibility": "string",
    "AreaOfResponsibilityId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_JOB_TASK_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_job_task",
  "columns": {
    "id": "id",
    "Description": "string",
    "JobTaskId": "string",
    "Note": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_JOB_TASK_ASSIGNMENT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_job_task_assignment",
  "columns": {
    "id": "id",
    "Job": "string",
    "JobId": "string",
    "JobTask": "string",
    "JobTaskId": "string",
    "Note": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_JOB_TEMPLATE_TASK_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_job_template_task",
  "columns": {
    "id": "id",
    "JobTask": "string",
    "JobTemplate": "string",
    "Note": "string",
    "JobTaskId": "string",
    "JobTemplateId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_JOB_PREFERRED_CERTIFICATE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_job_preferred_certificate",
  "columns": {
    "id": "id",
    "CertificateType": "string",
    "CertificateTypeId": "string",
    "Importance": "string",
    "Job": "string",
    "JobId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_JOB_PREFERRED_EDUCATION_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_job_preferred_education",
  "columns": {
    "id": "id",
    "Education": "string",
    "EducationId": "string",
    "Importance": "string",
    "Job": "string",
    "JobId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_JOB_PREFERRED_EXAM_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_job_preferred_exam",
  "columns": {
    "id": "id",
    "Test": "string",
    "TestId": "string",
    "Job": "string",
    "JobId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_POSITION_V2_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_position_v2",
  "columns": {
    "id": "id",
    "PositionId": "string",
    "AvailableForAssignment": "string",
    "CompensationRegion": "string",
    "Department": "string",
    "Description": "string",
    "FullTimeEquivalent": "string",
    "Job": "string",
    "PositionType": "string",
    "Title": "string",
    "DetailEffective": "string",
    "DetailExpiration": "string",
    "DepartmentNumber": "string",
    "CompensationRegionId": "string",
    "JobId": "string",
    "PositionTypeId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_POSITION_BASE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_position_base",
  "columns": {
    "id": "id",
    "PositionId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_POSITION_DETAIL_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_position_detail",
  "columns": {
    "id": "id",
    "AvailableForAssignment": "string",
    "CompensationRegion": "string",
    "CompensationRegionId": "string",
    "Department": "string",
    "DepartmentNumber": "string",
    "Description": "string",
    "FullTimeEquivalent": "string",
    "Job": "string",
    "JobId": "string",
    "Position": "string",
    "PositionId": "string",
    "PositionType": "string",
    "PositionTypeId": "string",
    "Title": "string",
    "TitleId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_POSITION_DURATION_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_position_duration",
  "columns": {
    "id": "id",
    "Position": "string",
    "PositionId": "string",
    "ValidFrom": "string",
    "ValidTo": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_POSITION_TYPE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_position_type",
  "columns": {
    "id": "id",
    "Description": "string",
    "Classification": "string",
    "PositionTypeId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_POSITION_HIERARCHY_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_position_hierarchy",
  "columns": {
    "id": "id",
    "ParentPosition": "string",
    "Position": "string",
    "PositionHierarchyType": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "PositionId": "string",
    "ParentPositionId": "string",
    "HierarchyType": "string",
    "HierarchyTypeName": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_POSITION_HIERARCHY_TYPE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_position_hierarchy_type",
  "columns": {
    "id": "id",
    "HierarchyType": "string",
    "Name": "string",
    "IsImmutable": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_POSITION_WORKER_ASSIGNMENT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_position_worker_assignment",
  "columns": {
    "id": "id",
    "Position": "string",
    "PositionId": "string",
    "PersonnelNumber": "string",
    "ReasonCode": "string",
    "ReasonCodeId": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "Worker": "string",
    "IsPrimaryPosition": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_POSITION_FORECAST_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_position_forecast",
  "columns": {
    "id": "id",
    "AnnualAmount": "string",
    "BudgetAmount": "string",
    "BudgetCostElement": "string",
    "CostElementLineStartDate": "string",
    "CostElementLineEndDate": "string",
    "isPercentageBased": "string",
    "CostElementLineMainAccount": "string",
    "Percent": "string",
    "CostElementSource": "string",
    "CostElementLineCompensationGrid": "string",
    "CostElementRecId": "string",
    "CostElementEffectiveDate": "string",
    "CostElementExpirationDate": "string",
    "CostElementLegalEntity": "string",
    "CostElementName": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_POSITION_DEFAULT_DIMENSION_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_position_default_dimension",
  "columns": {
    "id": "id",
    "DistributionTemplate": "string",
    "Dimension": "string",
    "LegalEntity": "string",
    "Position": "string",
    "LegalEntityDataArea": "string",
    "DistributionTemplateId": "string",
    "TemplateLegalEntity": "string",
    "TemplateLegalEntityId": "string",
    "PositionId": "string",
    "DimensionDisplayValue": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_POSITION_UNION_AGREEMENT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_position_union_agreement",
  "columns": {
    "id": "id",
    "Position": "string",
    "UnionAgreement": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "PositionId": "string",
    "UnionAgreementName": "string",
    "LaborUnion": "string",
    "LegalEntity": "string",
    "LaborUnionId": "string",
    "LegalEntityId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_TITLE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_title",
  "columns": {
    "id": "id",
    "TitleId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_ETHNIC_ORIGIN_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_ethnic_origin",
  "columns": {
    "id": "id",
    "Description": "string",
    "EthnicOriginId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_LABOR_UNION_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_labor_union",
  "columns": {
    "id": "id",
    "Name": "string",
    "EntitledToNegotiate": "string",
    "UnionId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_LABOR_UNION_AGREEMENT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_labor_union_agreement",
  "columns": {
    "id": "id",
    "AgreementName": "string",
    "Description": "string",
    "LaborUnion": "string",
    "UnionId": "string",
    "LegalEntity": "string",
    "LegalEntityId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_LANGUAGE_CODE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_language_code",
  "columns": {
    "id": "id",
    "Description": "string",
    "LanguageCodeId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_PERSONAL_CONTACT_PERSON_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_personal_contact_person",
  "columns": {
    "id": "id",
    "WorkerPersonnelNumber": "string",
    "ContactPersonPartyNumber": "string",
    "RelationshipType": "string",
    "ContactFirstName": "string",
    "ContactMiddleName": "string",
    "ContactLastNamePrefix": "string",
    "ContactLastName": "string",
    "IsBeneficiary": "string",
    "IsEmergencyContact": "string",
    "EmergencyContactPrimarySecondary": "string",
    "IsDependent": "string",
    "IsDependentCourtOrdered": "string",
    "IsDependentDomesticPartnerVerified": "string",
    "DependentCourtOrderedExpirationDate": "string",
    "Gender": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_PERSONAL_CONTACT_ORGANIZATION_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_personal_contact_organization",
  "columns": {
    "id": "id",
    "WorkerPersonnelNumber": "string",
    "ContactOrganizationPartyNumber": "string",
    "RelationshipType": "string",
    "IsBeneficiary": "string",
    "OrganizationName": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_COMPENSATION_PERFORMANCE_PLANS_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_compensation_performance_plans",
  "columns": {
    "id": "id",
    "Description": "string",
    "Plan": "string",
    "Effective": "string",
    "Expiration": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_COMPENSATION_PERFORMANCE_RATING_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_compensation_performance_rating",
  "columns": {
    "id": "id",
    "Description": "string",
    "Rating": "string",
    "Effective": "string",
    "Expiration": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_COMPENSATION_PAY_PERFORMANCE_ALLOCATION_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_compensation_pay_performance_allocation",
  "columns": {
    "id": "id",
    "Name": "string",
    "Allocation": "string",
    "Department": "string",
    "DepartmentNumber": "string",
    "Plan": "string",
    "Effective": "string",
    "Expiration": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_COMPENSATION_PAY_PERFORMANCE_ALLOCATION_LINE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_compensation_pay_performance_allocation_line",
  "columns": {
    "id": "id",
    "AllocationId": "string",
    "CompPerfRatingId": "string",
    "PerfFactorPercent": "string",
    "PlanType": "string",
    "RatingLevel": "string",
    "RatingLevelId": "string",
    "RatingModel": "string",
    "RatingModelId": "string",
    "RatingModelType": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_BUDGET_COST_ELEMENT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_budget_cost_element",
  "columns": {
    "id": "id",
    "BudgetCostType": "string",
    "Description": "string",
    "ForecastPositionOverride": "string",
    "AllocationMethod": "string",
    "Percent": "string",
    "EffectiveDate": "string",
    "ExpirationDate": "string",
    "AnnualLimit": "string",
    "Amount": "string",
    "CostElementDataAreaId": "string",
    "CostElementLedgerDimensionDisplayValue": "string",
    "CostElementLedgerDimension": "string",
    "CostElementName": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_TOTAL_COMP_STATEMENT_HEADER_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_total_comp_statement_header",
  "columns": {
    "id": "id",
    "StatementSectionId": "string",
    "StatementSectionName": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_TOTAL_COMP_STATEMENT_EARNING_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_total_comp_statement_earning",
  "columns": {
    "id": "id",
    "EarningCode": "string",
    "EarningCodeOrGroupType": "string",
    "EarningCodeGroup": "string",
    "TotalCompensationStatementSection": "string",
    "StatementSectionId": "string",
    "EarningCodeId": "string",
    "NullableEarningCodeId": "string",
    "EarningCodeGroupId": "string",
    "NullableEarningCodeGroupId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_TOTAL_COMP_STATEMENT_BENEFIT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_total_comp_statement_benefit",
  "columns": {
    "id": "id",
    "Benefit": "string",
    "StatementSection": "string",
    "BenefitId": "string",
    "StatementSectionId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_TOTAL_COMP_STATEMENT_TAX_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_total_comp_statement_tax",
  "columns": {
    "id": "id",
    "TotalCompensationStatementSection": "string",
    "TaxCode": "string",
    "TaxCodeGroupType": "string",
    "TaxGroup": "string",
    "StatementSectionId": "string",
    "TaxCodeId": "string",
    "NullableTaxCodeId": "string",
    "CountryRegionId": "string",
    "NullableCountryRegionId": "string",
    "TaxGroupId": "string",
    "NullableTaxGroupId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_SIGN_LIMIT_PARAMETERS_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_sign_limit_parameters",
  "columns": {
    "id": "id",
    "SigningLimitsForEmployeesOnly": "string",
    "RequireExplicitSigningLimitRequest": "string",
    "Key": "string",
    "LimitBasis": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_SIGNING_LIMIT_AGREEMENT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_signing_limit_agreement",
  "columns": {
    "id": "id",
    "AgreementName": "string",
    "AttestationPeriod": "string",
    "URL": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_SIGNING_LIMIT_REVOCATION_REASON_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_signing_limit_revocation_reason",
  "columns": {
    "id": "id",
    "Description": "string",
    "ReasonCode": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_EMPLOYMENT_TERM_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_employment_term",
  "columns": {
    "id": "id",
    "AgreementTermId": "string",
    "LegalEntityId": "string",
    "PersonnelNumber": "string",
    "EmploymentStartDate": "string",
    "EmploymentEndDate": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "Employment": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_APPLICANT_PROJECT_ROLE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_applicant_project_role",
  "columns": {
    "id": "id",
    "ApplicantId": "string",
    "DataArea": "string",
    "EndDate": "string",
    "ProjectId": "string",
    "ProjectName": "string",
    "Role": "string",
    "StartDate": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_BI_CURRENT_WORKER_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_bi_current_worker",
  "columns": {
    "id": "id",
    "Company": "string",
    "Compensation": "string",
    "Benefit": "string",
    "Performance": "string",
    "PersonSkill": "string",
    "Demographics": "string",
    "Employment": "string",
    "GeographicLocation": "string",
    "PersonnelNumber": "string",
    "Job": "string",
    "Position": "string",
    "ReportsTo": "string",
    "Title": "string",
    "Age": "string",
    "YearsOfService": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_BI_EMPLOYED_APPLICANT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_bi_employed_applicant",
  "columns": {
    "id": "id",
    "Application": "string",
    "Applicant": "string",
    "CorrespondenceAction": "string",
    "DateOfReceipt": "string",
    "ExpiryDate": "string",
    "HiringManager": "string",
    "Media": "string",
    "RecruitmentProject": "string",
    "LodgingCost": "string",
    "OtherCost": "string",
    "TravelCost": "string",
    "EducationLevel": "string",
    "Rating": "string",
    "ReasonCode": "string",
    "ApplicationStatus": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_BI_PERFORMANCE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_bi_performance",
  "columns": {
    "id": "id",
    "Rating": "string",
    "RatingDescription": "string",
    "RatingModel": "string",
    "RatingModelDescription": "string",
    "Performance": "string",
    "PerformanceRatingValidFrom": "string",
    "PerformanceRatingValidTo": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_BI_TERMINATED_APPLICANT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_bi_terminated_applicant",
  "columns": {
    "id": "id",
    "Applicant": "string",
    "Application": "string",
    "CorrespondenceAction": "string",
    "CreatedSource": "string",
    "DateOfReceipt": "string",
    "Demographics": "string",
    "Department": "string",
    "EducationLevel": "string",
    "Employment": "string",
    "Performance": "string",
    "ExpiryDate": "string",
    "GeographicLocation": "string",
    "HiringManager": "string",
    "Job": "string",
    "LodgingCost": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_BI_TERMINATED_WORKER_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_bi_terminated_worker",
  "columns": {
    "id": "id",
    "Age": "string",
    "Benefit": "string",
    "Company": "string",
    "Compensation": "string",
    "Demographics": "string",
    "Employment": "string",
    "GeographicLocation": "string",
    "Job": "string",
    "Performance": "string",
    "PersonnelNumber": "string",
    "Position": "string",
    "ReportsTo": "string",
    "TerminationDate": "string",
    "Title": "string",
    "YearsOfService": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_HCM_BI_WORKER_TREND_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "hcm_bi_worker_trend",
  "columns": {
    "id": "id",
    "Age": "string",
    "Benefit": "string",
    "Company": "string",
    "Compensation": "string",
    "Demographics": "string",
    "Employment": "string",
    "GeographicLocation": "string",
    "Job": "string",
    "Performance": "string",
    "PersonnelNumber": "string",
    "Position": "string",
    "ReportsTo": "string",
    "Title": "string",
    "TrendDate": "string",
    "YearsOfService": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_EMPL_POSTING_W_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "empl_posting_w",
  "columns": {
    "id": "id",
    "AccountCode": "string",
    "DimensionHierarchy": "string",
    "Num": "string",
    "SummaryLedgerDimension": "string",
    "SummaryLedgerDimensionDisplayValue": "string",
    "PostingProfile": "string",
    "Name": "string",
    "SettlementByDimension": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_COURSES_MSERP_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "courses_mserp",
  "columns": {
    "id": "id",
    "Name": "string",
    "Description": "string",
    "LegalEntityId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_COURSE_PARTICIPANT_STATUS_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "course_participant_status",
  "columns": {
    "id": "id",
    "Name": "string",
    "Description": "string",
    "LegalEntityId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_VIRTUAL_COURSES_MSERP_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "virtual_courses_mserp",
  "columns": {
    "id": "id",
    "Name": "string",
    "Description": "string",
    "LegalEntityId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_KM_ANSWERS_BY_PERSON_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "km_answers_by_person",
  "columns": {
    "id": "id",
    "PartyNumber": "string",
    "CollectionId": "string",
    "Status": "string",
    "QuestionId": "string",
    "QuestionText": "string",
    "AnswerText": "string",
    "Comment": "string",
    "AnswerId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_BANK_ACCOUNT_DISBURSEMENT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_bank_account_disbursement",
  "columns": {
    "id": "id",
    "Amount": "string",
    "Remainder": "string",
    "LegalEntity": "string",
    "LineNumber": "string",
    "AccountIdentification": "string",
    "Company": "string",
    "AccountIdentificationId": "string",
    "Worker": "string",
    "PersonnelNumber": "string",
    "InPrenoteStatus": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_PAY_CYCLE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_pay_cycle",
  "columns": {
    "id": "id",
    "Description": "string",
    "PayCycleId": "string",
    "PayCycleFrequency": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_PAY_PERIOD_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_pay_period",
  "columns": {
    "id": "id",
    "DefaultPaymentDate": "string",
    "Comments": "string",
    "PayCycle": "string",
    "PeriodEndDate": "string",
    "PeriodStartDate": "string",
    "Status": "string",
    "PayCycleId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_EARNING_CODE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_earning_code",
  "columns": {
    "id": "id",
    "Description": "string",
    "EarningCode": "string",
    "IncludeInPaymentType": "string",
    "IsProductive": "string",
    "QuantityUnit": "string",
    "TrackFMLAHours": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "DefaultFormula": "string",
    "RateBasis": "string",
    "FringeBenefitType": "string",
    "TaxMethod": "string",
    "EarningCodeGroupId": "string",
    "EarningCodeGroup": "string",
    "GrossUpEarningCodeId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_EARNING_CODE_DETAIL_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_earning_code_detail",
  "columns": {
    "id": "id",
    "EarningCode": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "EarningCodeId": "string",
    "RateBasis": "string",
    "DefaultFormula": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_EARNING_CODE_GROUP_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_earning_code_group",
  "columns": {
    "id": "id",
    "Description": "string",
    "EarningCodeGroup": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_EARNING_CODE_GROUP_CODE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_earning_code_group_code",
  "columns": {
    "id": "id",
    "EarningCode": "string",
    "EarningCodeGroup": "string",
    "EarningCodeId": "string",
    "EarningCodeGroupId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_EARNING_CODE_ACCOUNTING_RULE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_earning_code_accounting_rule",
  "columns": {
    "id": "id",
    "OMOperatingUnit": "string",
    "EarningCode": "string",
    "Job": "string",
    "LedgerDimension": "string",
    "CompanyInfo": "string",
    "Worker": "string",
    "LegalEntityId": "string",
    "JobId": "string",
    "PersonnelNumber": "string",
    "EarningCodeId": "string",
    "LedgerDimensionDisplayValue": "string",
    "DepartmentNumber": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_EARNING_CODE_DEFAULT_DIMENSION_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_earning_code_default_dimension",
  "columns": {
    "id": "id",
    "DefaultDimension": "string",
    "EarningCode": "string",
    "CompanyInfo": "string",
    "LegalEntityId": "string",
    "EarningCodeId": "string",
    "DefaultDimensionDisplayValue": "string",
    "AccountingDistributionTemplate": "string",
    "AccountingDistributionTemplateId": "string",
    "CategoryCompanyInfoId": "string",
    "CategoryId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_EARNING_EXTERNAL_REPORTING_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_earning_external_reporting",
  "columns": {
    "id": "id",
    "CountryRegionId": "string",
    "EarningCode": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "W2BoxLabel": "string",
    "W2BoxNumber": "string",
    "EarningCodeId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_EARNING_STATEMENT_HEADER_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_earning_statement_header",
  "columns": {
    "id": "id",
    "EarningsStatementNumber": "string",
    "Note": "string",
    "PayPeriod": "string",
    "Worker": "string",
    "PayCycle": "string",
    "PayPeriodEndDate": "string",
    "PayCycleId": "string",
    "PersonnelNumber": "string",
    "Company": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_EARNING_STATEMENT_LINE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_earning_statement_line",
  "columns": {
    "id": "id",
    "Amount": "string",
    "AccountingDate": "string",
    "Dimension": "string",
    "EarningCode": "string",
    "EarningsDate": "string",
    "EarningRate": "string",
    "EarningsStatementHeader": "string",
    "GenerationSource": "string",
    "LineModified": "string",
    "IsManual": "string",
    "Note": "string",
    "PaymentStatus": "string",
    "PayStatementEarningLine": "string",
    "Position": "string",
    "ActivityNumber": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_EARNING_STATEMENT_LINE_INQUIRY_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_earning_statement_line_inquiry",
  "columns": {
    "id": "id",
    "Worker": "string",
    "PersonnelNumber": "string",
    "DocumentNumber": "string",
    "PayCycleId": "string",
    "PeriodStartDate": "string",
    "PeriodEndDate": "string",
    "PaymentStatus": "string",
    "AccountingDate": "string",
    "EarningDate": "string",
    "EarningCode": "string",
    "EarningCodeDescription": "string",
    "QuantityUnit": "string",
    "Quantity": "string",
    "EarningRate": "string",
    "AccountingCurrencyAmount": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_EARNING_STATEMENT_IMPORT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_earning_statement_import",
  "columns": {
    "id": "id",
    "AccountingDate": "string",
    "AccountingDistributionTemplate": "string",
    "Dimension": "string",
    "DimensionDisplayValue": "string",
    "EarningCode": "string",
    "EarningCodeId": "string",
    "EarningsDate": "string",
    "EarningRate": "string",
    "GenerationSource": "string",
    "LineModified": "string",
    "IsManual": "string",
    "Note": "string",
    "PaymentStatus": "string",
    "PayStatementEarningLine": "string",
    "Position": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_PREMIUM_EARNING_CODE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_premium_earning_code",
  "columns": {
    "id": "id",
    "CalculationFrequency": "string",
    "Description": "string",
    "EarningCode": "string",
    "PayoutBasis": "string",
    "PolicyRuleType": "string",
    "PremiumEarningCode": "string",
    "CalculationFrequencyId": "string",
    "EarningCodeId": "string",
    "PolicyRuleTypeId": "string",
    "PolicyType": "string",
    "PolicyTypeId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_PREMIUM_EARNING_CODE_ACTIVE_INTERVAL_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_premium_earning_code_active_interval",
  "columns": {
    "id": "id",
    "PremiumEarningCode": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "PremiumEarningCodeId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_PREMIUM_EARNING_POLICY_RULE_TYPE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_premium_earning_policy_rule_type",
  "columns": {
    "id": "id",
    "Description": "string",
    "RuleName": "string",
    "QueryName": "string",
    "IncludeParentRules": "string",
    "IsPrecedenceSupported": "string",
    "PolicyType": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_PAY_STATEMENT_HEADER_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_pay_statement_header",
  "columns": {
    "id": "id",
    "BatchNumber": "string",
    "PayStatementNumber": "string",
    "GrossPay": "string",
    "PayStatementReversed": "string",
    "NetPay": "string",
    "PaymentDate": "string",
    "PaymentJournal": "string",
    "DisbursementFormat": "string",
    "PayStatementStatus": "string",
    "PaymentRunType": "string",
    "PayPeriod": "string",
    "Posted": "string",
    "ReversedPayStatement": "string",
    "SourceDocument": "string",
    "PaymentInvoice": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_PAY_STATEMENT_EARNING_LINE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_pay_statement_earning_line",
  "columns": {
    "id": "id",
    "AmountInTransactionCurrency": "string",
    "AccountingDate": "string",
    "TemplateId": "string",
    "EmployerContribution": "string",
    "LineToRemove": "string",
    "LineOverridden": "string",
    "PayStatement": "string",
    "Position": "string",
    "PayStatementLineSource": "string",
    "SourceDocumentLine": "string",
    "LineNumber": "string",
    "Company": "string",
    "EarningCode": "string",
    "EarningsDate": "string",
    "EarningRate": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_PAY_STATEMENT_EARNING_LINE_INQUIRY_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_pay_statement_earning_line_inquiry",
  "columns": {
    "id": "id",
    "LineNum": "string",
    "Worker": "string",
    "PersonnelNumber": "string",
    "PayStatementNumber": "string",
    "PeriodEndDate": "string",
    "PeriodStartDate": "string",
    "PayCycleId": "string",
    "AccountingDate": "string",
    "EarningCode": "string",
    "Description": "string",
    "AccountingCurrencyAmount": "string",
    "Quantity": "string",
    "EarningRate": "string",
    "PositionId": "string",
    "TaxRegionDescription": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_PAY_STATEMENT_BENEFIT_LINE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_pay_statement_benefit_line",
  "columns": {
    "id": "id",
    "AmountInTransactionCurrency": "string",
    "AccountingDate": "string",
    "TemplateId": "string",
    "EmployerContribution": "string",
    "LineLocked": "string",
    "LineToRemove": "string",
    "LineOverridden": "string",
    "PayStatement": "string",
    "Position": "string",
    "ReversedPayStatementLine": "string",
    "PayStatementLineSource": "string",
    "SourceDocumentLine": "string",
    "LineNumber": "string",
    "Company": "string",
    "BaseEarningAmount": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_PAY_STATEMENT_BENEFIT_LINE_INQUIRY_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_pay_statement_benefit_line_inquiry",
  "columns": {
    "id": "id",
    "Worker": "string",
    "PersonnelNumber": "string",
    "PayStatementNumber": "string",
    "PayCycleId": "string",
    "PeriodStartDate": "string",
    "PeriodEndDate": "string",
    "AccountingDate": "string",
    "BenefitId": "string",
    "Description": "string",
    "AccountingCurrencyAmount": "string",
    "BaseTimeEarningBaseAmount": "string",
    "BaseTimeEarningBaseHours": "string",
    "PremiumEarningBaseAmount": "string",
    "PremiumEarningBaseHours": "string",
    "IsEmployer": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_PAY_STATEMENT_ACCRUAL_BALANCE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_pay_statement_accrual_balance",
  "columns": {
    "id": "id",
    "Accrual": "string",
    "AccruedHours": "string",
    "PayStatement": "string",
    "TotalAccruedHours": "string",
    "TotalAvailableHours": "string",
    "TotalUsedHours": "string",
    "UsedHours": "string",
    "AccrualId": "string",
    "PayStatementNumber": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_ESS_PAY_STATEMENT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_ess_pay_statement",
  "columns": {
    "id": "id",
    "PayCycle": "string",
    "PeriodStartDate": "string",
    "PeriodEndDate": "string",
    "GrossPay": "string",
    "NetPay": "string",
    "PayStatementNumber": "string",
    "PaymentDate": "string",
    "PaymentMethodType": "string",
    "PersonnelNumber": "string",
    "Worker": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_ESS_PAY_STATEMENT_LINE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_ess_pay_statement_line",
  "columns": {
    "id": "id",
    "Type": "string",
    "Amount": "string",
    "Description": "string",
    "LineNum": "string",
    "PayStatementNumber": "string",
    "PersonnelNumber": "string",
    "Worker": "string",
    "PaymentDate": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_BENEFIT_DETAIL_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_benefit_detail",
  "columns": {
    "id": "id",
    "Benefit": "string",
    "ContributionCalculationFrequency": "string",
    "ContributionCalculationRate": "string",
    "DeductionCalculationFrequency": "string",
    "DefaultContributionAccountingCurrencyAmt": "string",
    "DefaultContributionBasis": "string",
    "DefaultDeductionAccountingCurrencyAmt": "string",
    "DefaultDeductionBasis": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "BenefitId": "string",
    "ContributionCalculationFrequencyId": "string",
    "ContributionCalculationRateId": "string",
    "DeductionCalculationFrequencyId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_BENEFIT_ACCOUNTING_RULE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_benefit_accounting_rule",
  "columns": {
    "id": "id",
    "Plan": "string",
    "MainAccount": "string",
    "LegalEntity": "string",
    "PayrollType": "string",
    "LegalEntityId": "string",
    "PlanId": "string",
    "MainAccountDisplayValue": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_BENEFIT_CALCULATION_RATE_HEADER_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_benefit_calculation_rate_header",
  "columns": {
    "id": "id",
    "Description": "string",
    "Name": "string",
    "TierType": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_BENEFIT_CALCULATION_RATE_DETAIL_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_benefit_calculation_rate_detail",
  "columns": {
    "id": "id",
    "BenefitCalculationRateVersion": "string",
    "ContributionMethod": "string",
    "WorkerDeduction": "string",
    "EmployerContribution": "string",
    "BenefitCalculationRate": "string",
    "Effective": "string",
    "Expiration": "string",
    "Name": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_BENEFIT_EARNING_BASIS_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_benefit_earning_basis",
  "columns": {
    "id": "id",
    "Benefit": "string",
    "EarningCode": "string",
    "BenefitOption": "string",
    "BenefitPlan": "string",
    "Effective": "string",
    "Expiration": "string",
    "BenefitOptionId": "string",
    "BenefitPlanId": "string",
    "EarningCodeId": "string",
    "BenefitId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_BENEFIT_EXTERNAL_REPORTING_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_benefit_external_reporting",
  "columns": {
    "id": "id",
    "BenefitPlan": "string",
    "CountryRegionId": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "W2BoxLabel": "string",
    "W2BoxLabelContribution": "string",
    "W2BoxNumber": "string",
    "W2BoxNumberContribution": "string",
    "BenefitPlanID": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_BENEFIT_PLAN_DEFAULT_DIMENSION_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_benefit_plan_default_dimension",
  "columns": {
    "id": "id",
    "Plan": "string",
    "Company": "string",
    "Category": "string",
    "DefaultFinancialDimensions": "string",
    "LegalEntity": "string",
    "Vendor": "string",
    "CompanyId": "string",
    "LegalEntityId": "string",
    "BenefitPlanId": "string",
    "DefaultFinancialDimensionsDisplayValue": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_BENEFIT_TAX_RULE_US_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_benefit_tax_rule_us",
  "columns": {
    "id": "id",
    "BenefitPlan": "string",
    "CustomPretaxMethod": "string",
    "IsExemptFromFederalIncomeTax": "string",
    "IsExemptFromFICA": "string",
    "IsExemptFromLocalIncomeTax": "string",
    "IsExemptFromMedicare": "string",
    "IsExemptFromStateDisabilityInsurance": "string",
    "IsExemptFromStateIncomeTax": "string",
    "IsExemptFromStateUnemployment": "string",
    "PreTaxBasis": "string",
    "TaxGroup": "string",
    "BenefitPlanID": "string",
    "TaxGroupId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_TAX_CODE_HEADER_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_tax_code_header",
  "columns": {
    "id": "id",
    "CodeId": "string",
    "CountryRegionId": "string",
    "Description": "string",
    "IsEmployerTax": "string",
    "IsPayStatementLineLocked": "string",
    "Type": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_TAX_CODE_DETAIL_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_tax_code_detail",
  "columns": {
    "id": "id",
    "AccountNumber": "string",
    "Rate": "string",
    "ReportDescription": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "WageBase": "string",
    "ExcludePriorStateWages": "string",
    "LegalEntityId": "string",
    "TaxCodeId": "string",
    "TaxCodeCountryRegionId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_TAX_GROUP_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_tax_group",
  "columns": {
    "id": "id",
    "Description": "string",
    "GroupId": "string",
    "IsEnabledForPostingDefinition": "string",
    "IsImmutable": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_TAX_GROUP_CODE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_tax_group_code",
  "columns": {
    "id": "id",
    "TaxCode": "string",
    "TaxGroup": "string",
    "TaxCodeId": "string",
    "TaxCodeCountryRegionId": "string",
    "TaxGroupId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_TAX_REGION_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_tax_region",
  "columns": {
    "id": "id",
    "Location": "string",
    "LocationId": "string",
    "City": "string",
    "County": "string",
    "State": "string",
    "ZipCode": "string",
    "CountryRegionId": "string",
    "CountryRegionISOCode": "string",
    "TaxRegionName": "string",
    "ValidFrom": "string",
    "ValidTo": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_TAX_ACCOUNTING_RULE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_tax_accounting_rule",
  "columns": {
    "id": "id",
    "LegalEntityId": "string",
    "TaxCodeId": "string",
    "TaxCodeCountryRegionId": "string",
    "MainAccount": "string",
    "MainAccountDisplayValue": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_TAX_CODE_DEFAULT_DIMENSION_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_tax_code_default_dimension",
  "columns": {
    "id": "id",
    "TaxCodeId": "string",
    "TaxCodeCountryRegionId": "string",
    "LegalEntityId": "string",
    "DefaultDimension": "string",
    "DefaultDimensionDisplayValue": "string",
    "VendorAccountNumber": "string",
    "VendorLegalEntityId": "string",
    "ProjectCategoryId": "string",
    "ProjectCategoryLegalEntityId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_TAX_EXTERNAL_REPORTING_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_tax_external_reporting",
  "columns": {
    "id": "id",
    "TaxCodeId": "string",
    "TaxCodeCountryRegionId": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "W2Box20Label": "string",
    "W2Box20Other": "string",
    "W2BoxLabel": "string",
    "W2BoxNumber": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_EMPLOYER_TAX_REGION_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_employer_tax_region",
  "columns": {
    "id": "id",
    "IsActive": "string",
    "LegalEntityId": "string",
    "StateId": "string",
    "CountryRegionId": "string",
    "State": "string",
    "CountryRegion": "string",
    "LegalEntity": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_WORKER_TAX_REGION_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_worker_tax_region",
  "columns": {
    "id": "id",
    "TaxRegion": "string",
    "Worker": "string",
    "Location": "string",
    "PersonnelNumber": "string",
    "LocationId": "string",
    "WorkerResidentTaxRegionRecId": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "IsResident": "string",
    "PoliticalSubDivisionId": "string",
    "MunicipalityId": "string",
    "SchoolDistrictId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_WORKER_RESIDENT_TAX_REGION_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_worker_resident_tax_region",
  "columns": {
    "id": "id",
    "ValidFrom": "string",
    "ValidTo": "string",
    "Worker": "string",
    "WorkerTaxRegion": "string",
    "IsApplyingCourtesyWithholding": "string",
    "PersonnelNumber": "string",
    "TaxRegion": "string",
    "Location": "string",
    "LocationId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_WORKER_TAX_CODE_V2_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_worker_tax_code_v2",
  "columns": {
    "id": "id",
    "TaxCode": "string",
    "Worker": "string",
    "TaxCodeId": "string",
    "PersonnelNumber": "string",
    "CountryRegionId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_WORKER_TAX_CODE_PARAMETER_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_worker_tax_code_parameter",
  "columns": {
    "id": "id",
    "LegalEntity": "string",
    "TaxCodeParameter": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "Value": "string",
    "WorkerTaxCode": "string",
    "PartyNumber": "string",
    "CompanyInfoId": "string",
    "TaxCodeParameterName": "string",
    "TaxCodeParameter_TaxEngineTaxCode": "string",
    "TaxEngineTaxCode_PayrollTaxCode": "string",
    "TaxCodeId": "string",
    "CountryRegionId": "string",
    "WorkerTaxCode_PayrollTaxCode": "string",
    "WorkerTaxCode_Worker": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_US_TAX_TRANSACTION_HISTORY_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_us_tax_transaction_history",
  "columns": {
    "id": "id",
    "Worker": "string",
    "PersonnelNumber": "string",
    "TransDate": "string",
    "PayStatementNumber": "string",
    "Code": "string",
    "Description": "string",
    "Type": "string",
    "GrossWages": "string",
    "GrossSubjectWages": "string",
    "SubjectWages": "string",
    "Hours": "string",
    "Rate": "string",
    "ExcessWages": "string",
    "PriorState": "string",
    "PriorStateWageAmount": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_ACCRUAL_PLAN_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_accrual_plan",
  "columns": {
    "id": "id",
    "AccrualId": "string",
    "CanCarryForward": "string",
    "Description": "string",
    "IsIncludedInAccrual": "string",
    "StartingDate": "string",
    "AccrualMethod": "string",
    "CustomAccrualDate": "string",
    "Frequency": "string",
    "WorkerAccrualDateMethod": "string",
    "CalculationFrequency": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_ACCRUAL_PLAN_RULE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_accrual_plan_rule",
  "columns": {
    "id": "id",
    "Accrual": "string",
    "CarryForwardLimit": "string",
    "EmploymentMonths": "string",
    "HourlyRate": "string",
    "MaximumLimit": "string",
    "MinimumLimit": "string",
    "AccrualId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_ACCRUAL_EARNING_CODE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_accrual_earning_code",
  "columns": {
    "id": "id",
    "Accrual": "string",
    "EarningCode": "string",
    "AccrualId": "string",
    "EarningCodeId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_ACCRUAL_BASIS_EARNING_CODE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_accrual_basis_earning_code",
  "columns": {
    "id": "id",
    "Accrual": "string",
    "AccrualRate": "string",
    "AccrualType": "string",
    "EarningCode": "string",
    "EarningCodeGroup": "string",
    "AccrualId": "string",
    "EarningCodeId": "string",
    "EarningCodeGroupId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_ACCRUAL_TRANSACTIONS_INQUIRY_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_accrual_transactions_inquiry",
  "columns": {
    "id": "id",
    "WorkerName": "string",
    "AccrualId": "string",
    "TransDate": "string",
    "CarryOver": "string",
    "Accrued": "string",
    "Used": "string",
    "TransSource": "string",
    "CreatedByUserId": "string",
    "CreateDateTime": "string",
    "ManualTransComments": "string",
    "Accrual": "string",
    "Worker": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_WORKER_ENROLLED_ACCRUAL_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_worker_enrolled_accrual",
  "columns": {
    "id": "id",
    "Accrual": "string",
    "AccrualDateBasis": "string",
    "AccrualYearStartDate": "string",
    "IsAccrualStopped": "string",
    "IsUsageStopped": "string",
    "Worker": "string",
    "CustomAccuralDate": "string",
    "PersonnelNumber": "string",
    "AccrualId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_WORKER_ENROLLED_ACCRUAL_INQUIRY_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_worker_enrolled_accrual_inquiry",
  "columns": {
    "id": "id",
    "WorkerName": "string",
    "AccrualId": "string",
    "AccrualYearStartDate": "string",
    "TotalCarryOver": "string",
    "TotalAccrued": "string",
    "TotalUsed": "string",
    "TotalPendingUsage": "string",
    "TotalAvailableHours": "string",
    "Accrual": "string",
    "Worker": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_WORKER_ACCRUAL_ADJUSTMENT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_worker_accrual_adjustment",
  "columns": {
    "id": "id",
    "AdjustedHours": "string",
    "AdjustmentType": "string",
    "Description": "string",
    "TransactionDate": "string",
    "WorkerEnrolledAccrual": "string",
    "WorkerEnrolledAccrualId": "string",
    "Worker": "string",
    "PersonnelNumber": "string",
    "AccrualId": "string",
    "SequenceNumber": "string",
    "LegalEntityId": "string",
    "EnrolledAccrualLegalEntityId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_WORKER_ENROLLED_BENEFIT_DETAIL_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_worker_enrolled_benefit_detail",
  "columns": {
    "id": "id",
    "CalculationPriorityNumber": "string",
    "ContributionAmountCur": "string",
    "ContributionBasis": "string",
    "ContributionRateSource": "string",
    "DeductionAmountCur": "string",
    "DeductionBasis": "string",
    "DeductionPriorityNumber": "string",
    "DeductionRateSource": "string",
    "IsRetirementCatchUp": "string",
    "LegalEntity": "string",
    "Note": "string",
    "OverrideLimit": "string",
    "Position": "string",
    "BenefitDetailValidFrom": "string",
    "BenefitDetailValidTo": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_WORKER_ENROLLED_BENEFIT_INQUIRY_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_worker_enrolled_benefit_inquiry",
  "columns": {
    "id": "id",
    "Worker": "string",
    "Benefit": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "Name": "string",
    "BenefitTypeId": "string",
    "PayrollCategory": "string",
    "BenefitPlanID": "string",
    "BenefitOptionID": "string",
    "DeductionRateSource": "string",
    "DeductionBasis": "string",
    "DeductionAmountCur": "string",
    "ContributionBasis": "string",
    "ContributionRateSource": "string",
    "ContributionAmountCur": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_WORKER_ENROLLED_BENEFIT_LIMIT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_worker_enrolled_benefit_limit",
  "columns": {
    "id": "id",
    "ContributionLimitAmount": "string",
    "ContributionLimitEndDate": "string",
    "ContributionLimitPeriod": "string",
    "ContributionLimitPeriodRemaining": "string",
    "DeductionLimitAmount": "string",
    "DeductionLimitEndDate": "string",
    "DeductionLimitPeriod": "string",
    "DeductionLimitPeriodRemaining": "string",
    "WorkerEnrolledBenefit": "string",
    "Benefit": "string",
    "EnrollmentStart": "string",
    "EnrollmentEnd": "string",
    "EnrolledBenefitWorker": "string",
    "BenefitId": "string",
    "PersonnelNumber": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_WORKER_POSITION_EARNING_CODE_V2_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_worker_position_earning_code_v2",
  "columns": {
    "id": "id",
    "Frequency": "string",
    "EarningCode": "string",
    "Amount": "string",
    "Position": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "Worker": "string",
    "EarningCodeId": "string",
    "PositionId": "string",
    "PersonnelNumber": "string",
    "FrequencyId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_POSITION_DETAILS_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_position_details",
  "columns": {
    "id": "id",
    "IsSalaryGenerated": "string",
    "DefaultEarningCode": "string",
    "InsuranceBenefit": "string",
    "AreEarningsGeneratedFromSchedule": "string",
    "LegalEntity": "string",
    "PayCycle": "string",
    "AnnualRegularHours": "string",
    "PayPeriodOvertimeHours": "string",
    "Positions": "string",
    "Schedule": "string",
    "ScheduleLegalEntity": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "BenefitId": "string",
    "PaidByLegalEntity": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_POSITION_DETAILS_INTERNAL_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_position_details_internal",
  "columns": {
    "id": "id",
    "IsSalaryGenerated": "string",
    "DefaultEarningCode": "string",
    "InsuranceBenefit": "string",
    "AreEarningsGeneratedFromSchedule": "string",
    "LegalEntity": "string",
    "PayCycle": "string",
    "AnnualRegularHours": "string",
    "PayPeriodOvertimeHours": "string",
    "Positions": "string",
    "Schedule": "string",
    "ScheduleLegalEntity": "string",
    "ValidFrom": "string",
    "ValidTo": "string",
    "BenefitId": "string",
    "PaidByLegalEntity": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_POSITION_WORKER_DEFAULT_TAX_RGN_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_position_worker_default_tax_rgn",
  "columns": {
    "id": "id",
    "Position": "string",
    "Worker": "string",
    "WorkerTaxRegion": "string",
    "PositionId": "string",
    "TaxRegion": "string",
    "WorkerTaxRegionWorker": "string",
    "LogisticsLocation": "string",
    "LocationId": "string",
    "PersonnelNumber": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_DEDUCTION_ARREAR_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_deduction_arrear",
  "columns": {
    "id": "id",
    "AmountInTransactionCurrency": "string",
    "Benefit": "string",
    "FullyRecovered": "string",
    "PayStatement": "string",
    "BenefitId": "string",
    "PayStatementNumber": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_DEDUCTION_ARREAR_RECOVERY_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_deduction_arrear_recovery",
  "columns": {
    "id": "id",
    "PayStatementNumber": "string",
    "AmountInTransactionCurrency": "string",
    "ArrearsTransaction": "string",
    "ArrearsChangeType": "string",
    "PayStatement": "string",
    "RecoveryCreatedBy": "string",
    "RecoveryCreatedDateTime": "string",
    "BenefitId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_DISPOSABLE_INCOME_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_disposable_income",
  "columns": {
    "id": "id",
    "Description": "string",
    "Name": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_DISPOSABLE_INCOME_BENEFIT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_disposable_income_benefit",
  "columns": {
    "id": "id",
    "Name": "string",
    "BenefitId": "string",
    "DisposableIncome": "string",
    "Benefit": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_DISPOSABLE_INCOME_EARNING_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_disposable_income_earning",
  "columns": {
    "id": "id",
    "DisposableIncome": "string",
    "EarningCode": "string",
    "EarningCodeId": "string",
    "Name": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_PARAMETERS_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_parameters",
  "columns": {
    "id": "id",
    "AccrualDateBasis": "string",
    "ApplyRetirementAnnualWageLimit": "string",
    "ArrearThresholdOverride": "string",
    "EarningAccountingDate": "string",
    "ElectronicPaymentMode": "string",
    "Key": "string",
    "PaymentJournalName": "string",
    "PaymentTaskGroupingCount": "string",
    "PaymentMode": "string",
    "PaySlipContributions": "string",
    "ProcurementCategory": "string",
    "RecoverArrearInAllRunTypes": "string",
    "SalaryClearingAccountLedgerDimension": "string",
    "VendorAccountNumber": "string",
    "CategoryHierarchy": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_FORM_W2_BOX_REPORTING_ADJUSTMENT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_form_w2_box_reporting_adjustment",
  "columns": {
    "id": "id",
    "Amount": "string",
    "ReportingDate": "string",
    "W2BoxLabel": "string",
    "W2BoxNumber": "string",
    "Worker": "string",
    "PersonnelNumber": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_POSITIVE_PAY_EXPORT_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_positive_pay_export",
  "columns": {
    "id": "id",
    "CompanyId": "string",
    "PositivePayNumber": "string",
    "VoidedDate": "string",
    "VoidedUser": "string",
    "ChequeNum": "string",
    "AmountCur": "string",
    "TransDate": "string",
    "BankNegInstRecipientName": "string",
    "ChequeStatus": "string",
    "AccountNum": "string",
    "RegistrationNum": "string",
    "CompanyPaymId": "string",
    "CurrencyCode": "string",
    "PersonnelNumber": "string",
    "FirstName": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_RETIREMENT_BENEFIT_PLAN_DETAIL_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_retirement_benefit_plan_detail",
  "columns": {
    "id": "id",
    "BenefitPlan": "string",
    "ContributionLimitMethod": "string",
    "ContributionMethod": "string",
    "RetirementType": "string",
    "BenefitPlanID": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_STATUTORY_WORKER_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_statutory_worker",
  "columns": {
    "id": "id",
    "PersonnelNumber": "string",
    "FirstName": "string",
    "MiddleName": "string",
    "LastName": "string",
    "Affix": "string",
    "StreetNumber": "string",
    "Street": "string",
    "City": "string",
    "ZipCode": "string",
    "State": "string",
    "County": "string",
    "CountryRegionId": "string",
    "Phone": "string",
    "SocialSecurityNumber": "string",
    "NameValidFrom": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_BI_WORKER_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_bi_worker",
  "columns": {
    "id": "id",
    "PersonnelNumber": "string",
    "IsUsingDirectDeposit": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_WORK_CYCLE_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_work_cycle",
  "columns": {
    "id": "id",
    "DaysPerPeriod": "string",
    "Description": "string",
    "WorkCycleId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_PAYROLL_WORK_PERIOD_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "payroll_work_period",
  "columns": {
    "id": "id",
    "Comments": "string",
    "PeriodEndDate": "string",
    "PeriodStartDate": "string",
    "WorkCycle": "string",
    "WorkCycleId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};

export const CDM_STATE_HOLIDAY_ENTITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "state_holiday",
  "columns": {
    "id": "id",
    "Description": "string",
    "HolidayDate": "string",
    "State": "string",
    "CountryRegionId": "string",
    "StateId": "string"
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
    "hierarchy_column": "",
    "hierarchy_root_value": "",
    "single_item_mode": false,
    "label_field_top_down": false,
    "label_field_orientation": "horizontal",
    "OnDoubleClickAction": "edit"
  },
  "items": [],
  "log": []
};


export const CDM_HR_ENTITY_REGISTRY = {
  "hcm_employee": CDM_HCM_EMPLOYEE_ENTITY_JSON,
  "hcm_employment": CDM_HCM_EMPLOYMENT_ENTITY_JSON,
  "hcm_employment_detail": CDM_HCM_EMPLOYMENT_DETAIL_ENTITY_JSON,
  "hcm_employment_employee": CDM_HCM_EMPLOYMENT_EMPLOYEE_ENTITY_JSON,
  "hcm_contractor": CDM_HCM_CONTRACTOR_ENTITY_JSON,
  "hcm_employment_contractor": CDM_HCM_EMPLOYMENT_CONTRACTOR_ENTITY_JSON,
  "hcm_employment_contractor_internal": CDM_HCM_EMPLOYMENT_CONTRACTOR_INTERNAL_ENTITY_JSON,
  "hcm_worker": CDM_HCM_WORKER_ENTITY_JSON,
  "hcm_worker_base": CDM_HCM_WORKER_BASE_ENTITY_JSON,
  "hcm_worker_contact": CDM_HCM_WORKER_CONTACT_ENTITY_JSON,
  "hcm_worker_bank_account": CDM_HCM_WORKER_BANK_ACCOUNT_ENTITY_JSON,
  "hcm_worker_postal_address_v2": CDM_HCM_WORKER_POSTAL_ADDRESS_V2_ENTITY_JSON,
  "hcm_worker_group": CDM_HCM_WORKER_GROUP_ENTITY_JSON,
  "hcm_worker_summary": CDM_HCM_WORKER_SUMMARY_ENTITY_JSON,
  "hcm_worker_adv_holder": CDM_HCM_WORKER_ADV_HOLDER_ENTITY_JSON,
  "hcm_worker_project_role": CDM_HCM_WORKER_PROJECT_ROLE_ENTITY_JSON,
  "hcm_job": CDM_HCM_JOB_ENTITY_JSON,
  "hcm_job_base": CDM_HCM_JOB_BASE_ENTITY_JSON,
  "hcm_job_detail": CDM_HCM_JOB_DETAIL_ENTITY_JSON,
  "hcm_job_type": CDM_HCM_JOB_TYPE_ENTITY_JSON,
  "hcm_job_function": CDM_HCM_JOB_FUNCTION_ENTITY_JSON,
  "hcm_job_responsibility": CDM_HCM_JOB_RESPONSIBILITY_ENTITY_JSON,
  "hcm_job_task": CDM_HCM_JOB_TASK_ENTITY_JSON,
  "hcm_job_task_assignment": CDM_HCM_JOB_TASK_ASSIGNMENT_ENTITY_JSON,
  "hcm_job_template_task": CDM_HCM_JOB_TEMPLATE_TASK_ENTITY_JSON,
  "hcm_job_preferred_certificate": CDM_HCM_JOB_PREFERRED_CERTIFICATE_ENTITY_JSON,
  "hcm_job_preferred_education": CDM_HCM_JOB_PREFERRED_EDUCATION_ENTITY_JSON,
  "hcm_job_preferred_exam": CDM_HCM_JOB_PREFERRED_EXAM_ENTITY_JSON,
  "hcm_position_v2": CDM_HCM_POSITION_V2_ENTITY_JSON,
  "hcm_position_base": CDM_HCM_POSITION_BASE_ENTITY_JSON,
  "hcm_position_detail": CDM_HCM_POSITION_DETAIL_ENTITY_JSON,
  "hcm_position_duration": CDM_HCM_POSITION_DURATION_ENTITY_JSON,
  "hcm_position_type": CDM_HCM_POSITION_TYPE_ENTITY_JSON,
  "hcm_position_hierarchy": CDM_HCM_POSITION_HIERARCHY_ENTITY_JSON,
  "hcm_position_hierarchy_type": CDM_HCM_POSITION_HIERARCHY_TYPE_ENTITY_JSON,
  "hcm_position_worker_assignment": CDM_HCM_POSITION_WORKER_ASSIGNMENT_ENTITY_JSON,
  "hcm_position_forecast": CDM_HCM_POSITION_FORECAST_ENTITY_JSON,
  "hcm_position_default_dimension": CDM_HCM_POSITION_DEFAULT_DIMENSION_ENTITY_JSON,
  "hcm_position_union_agreement": CDM_HCM_POSITION_UNION_AGREEMENT_ENTITY_JSON,
  "hcm_title": CDM_HCM_TITLE_ENTITY_JSON,
  "hcm_ethnic_origin": CDM_HCM_ETHNIC_ORIGIN_ENTITY_JSON,
  "hcm_labor_union": CDM_HCM_LABOR_UNION_ENTITY_JSON,
  "hcm_labor_union_agreement": CDM_HCM_LABOR_UNION_AGREEMENT_ENTITY_JSON,
  "hcm_language_code": CDM_HCM_LANGUAGE_CODE_ENTITY_JSON,
  "hcm_personal_contact_person": CDM_HCM_PERSONAL_CONTACT_PERSON_ENTITY_JSON,
  "hcm_personal_contact_organization": CDM_HCM_PERSONAL_CONTACT_ORGANIZATION_ENTITY_JSON,
  "hcm_compensation_performance_plans": CDM_HCM_COMPENSATION_PERFORMANCE_PLANS_ENTITY_JSON,
  "hcm_compensation_performance_rating": CDM_HCM_COMPENSATION_PERFORMANCE_RATING_ENTITY_JSON,
  "hcm_compensation_pay_performance_allocation": CDM_HCM_COMPENSATION_PAY_PERFORMANCE_ALLOCATION_ENTITY_JSON,
  "hcm_compensation_pay_performance_allocation_line": CDM_HCM_COMPENSATION_PAY_PERFORMANCE_ALLOCATION_LINE_ENTITY_JSON,
  "hcm_budget_cost_element": CDM_HCM_BUDGET_COST_ELEMENT_ENTITY_JSON,
  "hcm_total_comp_statement_header": CDM_HCM_TOTAL_COMP_STATEMENT_HEADER_ENTITY_JSON,
  "hcm_total_comp_statement_earning": CDM_HCM_TOTAL_COMP_STATEMENT_EARNING_ENTITY_JSON,
  "hcm_total_comp_statement_benefit": CDM_HCM_TOTAL_COMP_STATEMENT_BENEFIT_ENTITY_JSON,
  "hcm_total_comp_statement_tax": CDM_HCM_TOTAL_COMP_STATEMENT_TAX_ENTITY_JSON,
  "hcm_sign_limit_parameters": CDM_HCM_SIGN_LIMIT_PARAMETERS_ENTITY_JSON,
  "hcm_signing_limit_agreement": CDM_HCM_SIGNING_LIMIT_AGREEMENT_ENTITY_JSON,
  "hcm_signing_limit_revocation_reason": CDM_HCM_SIGNING_LIMIT_REVOCATION_REASON_ENTITY_JSON,
  "hcm_employment_term": CDM_HCM_EMPLOYMENT_TERM_ENTITY_JSON,
  "hcm_applicant_project_role": CDM_HCM_APPLICANT_PROJECT_ROLE_ENTITY_JSON,
  "hcm_bi_current_worker": CDM_HCM_BI_CURRENT_WORKER_ENTITY_JSON,
  "hcm_bi_employed_applicant": CDM_HCM_BI_EMPLOYED_APPLICANT_ENTITY_JSON,
  "hcm_bi_performance": CDM_HCM_BI_PERFORMANCE_ENTITY_JSON,
  "hcm_bi_terminated_applicant": CDM_HCM_BI_TERMINATED_APPLICANT_ENTITY_JSON,
  "hcm_bi_terminated_worker": CDM_HCM_BI_TERMINATED_WORKER_ENTITY_JSON,
  "hcm_bi_worker_trend": CDM_HCM_BI_WORKER_TREND_ENTITY_JSON,
  "empl_posting_w": CDM_EMPL_POSTING_W_ENTITY_JSON,
  "courses_mserp": CDM_COURSES_MSERP_ENTITY_JSON,
  "course_participant_status": CDM_COURSE_PARTICIPANT_STATUS_ENTITY_JSON,
  "virtual_courses_mserp": CDM_VIRTUAL_COURSES_MSERP_ENTITY_JSON,
  "km_answers_by_person": CDM_KM_ANSWERS_BY_PERSON_ENTITY_JSON,
  "payroll_bank_account_disbursement": CDM_PAYROLL_BANK_ACCOUNT_DISBURSEMENT_ENTITY_JSON,
  "payroll_pay_cycle": CDM_PAYROLL_PAY_CYCLE_ENTITY_JSON,
  "payroll_pay_period": CDM_PAYROLL_PAY_PERIOD_ENTITY_JSON,
  "payroll_earning_code": CDM_PAYROLL_EARNING_CODE_ENTITY_JSON,
  "payroll_earning_code_detail": CDM_PAYROLL_EARNING_CODE_DETAIL_ENTITY_JSON,
  "payroll_earning_code_group": CDM_PAYROLL_EARNING_CODE_GROUP_ENTITY_JSON,
  "payroll_earning_code_group_code": CDM_PAYROLL_EARNING_CODE_GROUP_CODE_ENTITY_JSON,
  "payroll_earning_code_accounting_rule": CDM_PAYROLL_EARNING_CODE_ACCOUNTING_RULE_ENTITY_JSON,
  "payroll_earning_code_default_dimension": CDM_PAYROLL_EARNING_CODE_DEFAULT_DIMENSION_ENTITY_JSON,
  "payroll_earning_external_reporting": CDM_PAYROLL_EARNING_EXTERNAL_REPORTING_ENTITY_JSON,
  "payroll_earning_statement_header": CDM_PAYROLL_EARNING_STATEMENT_HEADER_ENTITY_JSON,
  "payroll_earning_statement_line": CDM_PAYROLL_EARNING_STATEMENT_LINE_ENTITY_JSON,
  "payroll_earning_statement_line_inquiry": CDM_PAYROLL_EARNING_STATEMENT_LINE_INQUIRY_ENTITY_JSON,
  "payroll_earning_statement_import": CDM_PAYROLL_EARNING_STATEMENT_IMPORT_ENTITY_JSON,
  "payroll_premium_earning_code": CDM_PAYROLL_PREMIUM_EARNING_CODE_ENTITY_JSON,
  "payroll_premium_earning_code_active_interval": CDM_PAYROLL_PREMIUM_EARNING_CODE_ACTIVE_INTERVAL_ENTITY_JSON,
  "payroll_premium_earning_policy_rule_type": CDM_PAYROLL_PREMIUM_EARNING_POLICY_RULE_TYPE_ENTITY_JSON,
  "payroll_pay_statement_header": CDM_PAYROLL_PAY_STATEMENT_HEADER_ENTITY_JSON,
  "payroll_pay_statement_earning_line": CDM_PAYROLL_PAY_STATEMENT_EARNING_LINE_ENTITY_JSON,
  "payroll_pay_statement_earning_line_inquiry": CDM_PAYROLL_PAY_STATEMENT_EARNING_LINE_INQUIRY_ENTITY_JSON,
  "payroll_pay_statement_benefit_line": CDM_PAYROLL_PAY_STATEMENT_BENEFIT_LINE_ENTITY_JSON,
  "payroll_pay_statement_benefit_line_inquiry": CDM_PAYROLL_PAY_STATEMENT_BENEFIT_LINE_INQUIRY_ENTITY_JSON,
  "payroll_pay_statement_accrual_balance": CDM_PAYROLL_PAY_STATEMENT_ACCRUAL_BALANCE_ENTITY_JSON,
  "payroll_ess_pay_statement": CDM_PAYROLL_ESS_PAY_STATEMENT_ENTITY_JSON,
  "payroll_ess_pay_statement_line": CDM_PAYROLL_ESS_PAY_STATEMENT_LINE_ENTITY_JSON,
  "payroll_benefit_detail": CDM_PAYROLL_BENEFIT_DETAIL_ENTITY_JSON,
  "payroll_benefit_accounting_rule": CDM_PAYROLL_BENEFIT_ACCOUNTING_RULE_ENTITY_JSON,
  "payroll_benefit_calculation_rate_header": CDM_PAYROLL_BENEFIT_CALCULATION_RATE_HEADER_ENTITY_JSON,
  "payroll_benefit_calculation_rate_detail": CDM_PAYROLL_BENEFIT_CALCULATION_RATE_DETAIL_ENTITY_JSON,
  "payroll_benefit_earning_basis": CDM_PAYROLL_BENEFIT_EARNING_BASIS_ENTITY_JSON,
  "payroll_benefit_external_reporting": CDM_PAYROLL_BENEFIT_EXTERNAL_REPORTING_ENTITY_JSON,
  "payroll_benefit_plan_default_dimension": CDM_PAYROLL_BENEFIT_PLAN_DEFAULT_DIMENSION_ENTITY_JSON,
  "payroll_benefit_tax_rule_us": CDM_PAYROLL_BENEFIT_TAX_RULE_US_ENTITY_JSON,
  "payroll_tax_code_header": CDM_PAYROLL_TAX_CODE_HEADER_ENTITY_JSON,
  "payroll_tax_code_detail": CDM_PAYROLL_TAX_CODE_DETAIL_ENTITY_JSON,
  "payroll_tax_group": CDM_PAYROLL_TAX_GROUP_ENTITY_JSON,
  "payroll_tax_group_code": CDM_PAYROLL_TAX_GROUP_CODE_ENTITY_JSON,
  "payroll_tax_region": CDM_PAYROLL_TAX_REGION_ENTITY_JSON,
  "payroll_tax_accounting_rule": CDM_PAYROLL_TAX_ACCOUNTING_RULE_ENTITY_JSON,
  "payroll_tax_code_default_dimension": CDM_PAYROLL_TAX_CODE_DEFAULT_DIMENSION_ENTITY_JSON,
  "payroll_tax_external_reporting": CDM_PAYROLL_TAX_EXTERNAL_REPORTING_ENTITY_JSON,
  "payroll_employer_tax_region": CDM_PAYROLL_EMPLOYER_TAX_REGION_ENTITY_JSON,
  "payroll_worker_tax_region": CDM_PAYROLL_WORKER_TAX_REGION_ENTITY_JSON,
  "payroll_worker_resident_tax_region": CDM_PAYROLL_WORKER_RESIDENT_TAX_REGION_ENTITY_JSON,
  "payroll_worker_tax_code_v2": CDM_PAYROLL_WORKER_TAX_CODE_V2_ENTITY_JSON,
  "payroll_worker_tax_code_parameter": CDM_PAYROLL_WORKER_TAX_CODE_PARAMETER_ENTITY_JSON,
  "payroll_us_tax_transaction_history": CDM_PAYROLL_US_TAX_TRANSACTION_HISTORY_ENTITY_JSON,
  "payroll_accrual_plan": CDM_PAYROLL_ACCRUAL_PLAN_ENTITY_JSON,
  "payroll_accrual_plan_rule": CDM_PAYROLL_ACCRUAL_PLAN_RULE_ENTITY_JSON,
  "payroll_accrual_earning_code": CDM_PAYROLL_ACCRUAL_EARNING_CODE_ENTITY_JSON,
  "payroll_accrual_basis_earning_code": CDM_PAYROLL_ACCRUAL_BASIS_EARNING_CODE_ENTITY_JSON,
  "payroll_accrual_transactions_inquiry": CDM_PAYROLL_ACCRUAL_TRANSACTIONS_INQUIRY_ENTITY_JSON,
  "payroll_worker_enrolled_accrual": CDM_PAYROLL_WORKER_ENROLLED_ACCRUAL_ENTITY_JSON,
  "payroll_worker_enrolled_accrual_inquiry": CDM_PAYROLL_WORKER_ENROLLED_ACCRUAL_INQUIRY_ENTITY_JSON,
  "payroll_worker_accrual_adjustment": CDM_PAYROLL_WORKER_ACCRUAL_ADJUSTMENT_ENTITY_JSON,
  "payroll_worker_enrolled_benefit_detail": CDM_PAYROLL_WORKER_ENROLLED_BENEFIT_DETAIL_ENTITY_JSON,
  "payroll_worker_enrolled_benefit_inquiry": CDM_PAYROLL_WORKER_ENROLLED_BENEFIT_INQUIRY_ENTITY_JSON,
  "payroll_worker_enrolled_benefit_limit": CDM_PAYROLL_WORKER_ENROLLED_BENEFIT_LIMIT_ENTITY_JSON,
  "payroll_worker_position_earning_code_v2": CDM_PAYROLL_WORKER_POSITION_EARNING_CODE_V2_ENTITY_JSON,
  "payroll_position_details": CDM_PAYROLL_POSITION_DETAILS_ENTITY_JSON,
  "payroll_position_details_internal": CDM_PAYROLL_POSITION_DETAILS_INTERNAL_ENTITY_JSON,
  "payroll_position_worker_default_tax_rgn": CDM_PAYROLL_POSITION_WORKER_DEFAULT_TAX_RGN_ENTITY_JSON,
  "payroll_deduction_arrear": CDM_PAYROLL_DEDUCTION_ARREAR_ENTITY_JSON,
  "payroll_deduction_arrear_recovery": CDM_PAYROLL_DEDUCTION_ARREAR_RECOVERY_ENTITY_JSON,
  "payroll_disposable_income": CDM_PAYROLL_DISPOSABLE_INCOME_ENTITY_JSON,
  "payroll_disposable_income_benefit": CDM_PAYROLL_DISPOSABLE_INCOME_BENEFIT_ENTITY_JSON,
  "payroll_disposable_income_earning": CDM_PAYROLL_DISPOSABLE_INCOME_EARNING_ENTITY_JSON,
  "payroll_parameters": CDM_PAYROLL_PARAMETERS_ENTITY_JSON,
  "payroll_form_w2_box_reporting_adjustment": CDM_PAYROLL_FORM_W2_BOX_REPORTING_ADJUSTMENT_ENTITY_JSON,
  "payroll_positive_pay_export": CDM_PAYROLL_POSITIVE_PAY_EXPORT_ENTITY_JSON,
  "payroll_retirement_benefit_plan_detail": CDM_PAYROLL_RETIREMENT_BENEFIT_PLAN_DETAIL_ENTITY_JSON,
  "payroll_statutory_worker": CDM_PAYROLL_STATUTORY_WORKER_ENTITY_JSON,
  "payroll_bi_worker": CDM_PAYROLL_BI_WORKER_ENTITY_JSON,
  "payroll_work_cycle": CDM_PAYROLL_WORK_CYCLE_ENTITY_JSON,
  "payroll_work_period": CDM_PAYROLL_WORK_PERIOD_ENTITY_JSON,
  "state_holiday": CDM_STATE_HOLIDAY_ENTITY_JSON,
};