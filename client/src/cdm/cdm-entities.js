import { CDM_COMMON_ENTITY_REGISTRY } from './cdm-entities-common.js';
import { CDM_HR_ENTITY_REGISTRY } from './cdm-entities-hr.js';
import { CDM_PS_ENTITY_REGISTRY } from './cdm-entities-ps.js';

export const CDM_ACCOUNT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "account",
  "columns": {
    "id": "id",
    "accountId": "id",
    "accountCategoryCode": "select",
    "customerSizeCode": "select",
    "preferredContactMethodCode": "select",
    "customerTypeCode": "select",
    "accountRatingCode": "select",
    "industryCode": "select",
    "territoryCode": "select",
    "accountClassificationCode": "select",
    "businessTypeCode": "select",
    "traversedPath": "string",
    "paymentTermsCode": "select",
    "shippingMethodCode": "select",
    "participatesInWorkflow": "boolean",
    "name": "string",
    "accountNumber": "string",
    "revenue": "float",
    "numberOfEmployees": "int",
    "description": "string",
    "SIC": "string",
    "ownershipCode": "select",
    "marketCap": "float",
    "sharesOutstanding": "int",
    "tickerSymbol": "string",
    "stockExchange": "string",
    "webSiteUrl": "url",
    "ftpSiteUrl": "url",
    "EMailAddress1": "email",
    "EMailAddress2": "email",
    "EMailAddress3": "email",
    "doNotPhone": "boolean",
    "doNotFax": "boolean",
    "telephone1": "string",
    "doNotEMail": "boolean",
    "telephone2": "string",
    "fax": "string",
    "telephone3": "string",
    "doNotPostalMail": "boolean",
    "doNotBulkEMail": "boolean",
    "doNotBulkPostalMail": "boolean",
    "creditLimit": "float",
    "creditOnHold": "boolean",
    "aging30": "float",
    "stateCode": "select",
    "aging60": "float",
    "statusCode": "select",
    "aging90": "float",
    "preferredAppointmentDayCode": "select",
    "preferredAppointmentTimeCode": "select",
    "merged": "boolean",
    "doNotSendMM": "boolean",
    "lastUsedInCampaign": "datetime",
    "exchangeRate": "float",
    "creditLimitBase": "float",
    "aging30Base": "float",
    "revenueBase": "float",
    "aging90Base": "float",
    "marketCapBase": "float",
    "aging60Base": "float",
    "yomiName": "string",
    "stageId": "guid",
    "processId": "guid",
    "entityImageId": "guid",
    "timeSpentByMeOnEmailAndMeetings": "email",
    "createdByExternalParty": "id",
    "modifiedByExternalParty": "id",
    "primarySatoriId": "string",
    "primaryTwitterId": "string",
    "onHoldTime": "int",
    "lastOnHoldTime": "datetime",
    "followEmail": "boolean",
    "marketingOnly": "boolean",
    "primaryContact": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "contact",
            "counterpart_association_att": "account_primaryContact"
          }
        ]
      }
    },
    "parentAccount": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "account",
            "counterpart_association_att": "account_parentAccount"
          }
        ]
      }
    },
    "preferredSystemUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "account_preferredSystemUser"
          }
        ]
      }
    },
    "master": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "account",
            "counterpart_association_att": "account_master"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "account_transactionCurrency"
          }
        ]
      }
    },
    "SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "account_SLA"
          }
        ]
      }
    },
    "SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "account_SLAInvoked"
          }
        ]
      }
    },
    "account_parentAccount": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "account",
            "counterpart_association_att": "parentAccount"
          }
        ]
      }
    },
    "account_master": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "account",
            "counterpart_association_att": "master"
          }
        ]
      }
    },
    "email_Account_sendersAccount": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "email",
            "counterpart_association_att": "Account_sendersAccount"
          }
        ]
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

export const CDM_ACTIVITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "activity",
  "columns": {
    "id": "id",
    "description": "string",
    "stateCode": "select",
    "statusCode": "select",
    "exchangeRate": "float",
    "allActivityParties": "string",
    "traversedPath": "string",
    "processId": "guid",
    "stageId": "guid",
    "onHoldTime": "int",
    "lastOnHoldTime": "datetime",
    "User_owningUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "activity_User_owningUser"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "activity_transactionCurrency"
          }
        ]
      }
    },
    "SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "activity_SLA"
          }
        ]
      }
    },
    "SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "activity_SLAInvoked"
          }
        ]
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

export const CDM_ACTIVITY_PARTY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "activity_party",
  "columns": {
    "id": "id",
    "activityPartyId": "id",
    "participationTypeMask": "select",
    "addressUsed": "string",
    "doNotFax": "boolean",
    "scheduledStart": "datetime",
    "scheduledEnd": "datetime",
    "effort": "float",
    "doNotEMail": "boolean",
    "exchangeEntryId": "string",
    "versionNumber": "int",
    "doNotPostalMail": "boolean",
    "doNotPhone": "boolean",
    "instanceTypeCode": "select",
    "isPartyDeleted": "boolean",
    "addressUsedEmailColumnNumber": "int"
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

export const CDM_ADDRESS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "address",
  "columns": {
    "id": "id",
    "customerAddressId": "id",
    "addressNumber": "int",
    "objectTypeCode": "select",
    "addressTypeCode": "select",
    "name": "string",
    "primaryContactName": "string",
    "line1": "string",
    "line2": "string",
    "line3": "string",
    "city": "string",
    "stateOrProvince": "string",
    "county": "string",
    "country": "string",
    "postOfficeBox": "string",
    "postalCode": "string",
    "UTCOffset": "float",
    "freightTermsCode": "select",
    "UPSZone": "string",
    "latitude": "float",
    "telephone1": "string",
    "longitude": "float",
    "shippingMethodCode": "select",
    "telephone2": "string",
    "telephone3": "string",
    "fax": "string",
    "versionNumber": "int",
    "owningBusinessUnit": "id",
    "owningUser": "id",
    "timeZoneRuleVersionNumber": "int",
    "overriddenCreatedOn": "datetime",
    "UTCConversionTimeZoneCode": "int",
    "importSequenceNumber": "int",
    "exchangeRate": "float",
    "composite": "string",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "address_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "address_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "address_transactionCurrency"
          }
        ]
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

export const CDM_APPOINTMENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "appointment",
  "columns": {
    "id": "id",
    "isAllDayEvent": "boolean",
    "description": "string",
    "globalObjectId": "string",
    "statusCode": "select",
    "outlookOwnerApptId": "int",
    "location": "string",
    "stateCode": "select",
    "traversedPath": "string",
    "modifiedFieldsMask": "string",
    "originalStartDate": "datetime",
    "exchangeRate": "float",
    "processId": "guid",
    "stageId": "guid",
    "attachmentErrors": "select",
    "attachmentCount": "int",
    "onHoldTime": "int",
    "lastOnHoldTime": "datetime",
    "isUnsafe": "int",
    "isDraft": "boolean",
    "series": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "recurring_appointment",
            "counterpart_association_att": "appointment_series"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "appointment_transactionCurrency"
          }
        ]
      }
    },
    "SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "appointment_SLA"
          }
        ]
      }
    },
    "SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "appointment_SLAInvoked"
          }
        ]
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

export const CDM_ARTICLE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "article",
  "columns": {
    "id": "id",
    "kbArticleId": "id",
    "subjectId": "id",
    "articleXml": "string",
    "title": "string",
    "number": "string",
    "content": "string",
    "description": "string",
    "comments": "string",
    "stateCode": "select",
    "statusCode": "select",
    "versionNumber": "int",
    "keyWords": "string",
    "importSequenceNumber": "int",
    "overriddenCreatedOn": "datetime",
    "languageCode": "string",
    "exchangeRate": "float",
    "entityImageId": "guid",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "kbArticleTemplate": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "article_template",
            "counterpart_association_att": "article_kbArticleTemplate"
          }
        ]
      }
    },
    "organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "article_organization"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "article_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "article_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "article_transactionCurrency"
          }
        ]
      }
    },
    "article_comment_kbArticle": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "article_comment",
            "counterpart_association_att": "kbArticle"
          }
        ]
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

export const CDM_ARTICLE_COMMENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "article_comment",
  "columns": {
    "id": "id",
    "kbArticleCommentId": "id",
    "title": "string",
    "commentText": "string",
    "versionNumber": "int",
    "organizationId": "guid",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "kbArticle": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "article",
            "counterpart_association_att": "article_comment_kbArticle"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "article_comment_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "article_comment_User_modifiedOnBehalfBy"
          }
        ]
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

export const CDM_ARTICLE_TEMPLATE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "article_template",
  "columns": {
    "id": "id",
    "kbArticleTemplateId": "id",
    "structureXml": "string",
    "formatXml": "string",
    "title": "string",
    "versionNumber": "int",
    "description": "string",
    "isActive": "boolean",
    "overriddenCreatedOn": "datetime",
    "languageCode": "string",
    "importSequenceNumber": "int",
    "kbArticleTemplateIdUnique": "guid",
    "componentState": "select",
    "solutionId": "guid",
    "overwriteTime": "datetime",
    "isManaged": "boolean",
    "isCustomizable": "boolean",
    "introducedVersion": "string",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "article_template_organization"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "article_template_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "article_template_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "article_kbArticleTemplate": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "article",
            "counterpart_association_att": "kbArticleTemplate"
          }
        ]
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

export const CDM_BUSINESS_UNIT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "business_unit",
  "columns": {
    "id": "id",
    "businessUnitId": "id",
    "name": "string",
    "description": "string",
    "divisionName": "string",
    "fileAsName": "string",
    "tickerSymbol": "string",
    "stockExchange": "string",
    "UTCOffset": "float",
    "creditLimit": "float",
    "costCenter": "string",
    "webSiteUrl": "url",
    "ftpSiteUrl": "url",
    "emailAddress": "email",
    "inheritanceMask": "int",
    "workflowSuspended": "boolean",
    "isDisabled": "boolean",
    "disabledReason": "string",
    "versionNumber": "int",
    "address1AddressId": "id",
    "address1AddressTypeCode": "select",
    "address1Name": "string",
    "address1Line1": "string",
    "address1Line2": "string",
    "address1Line3": "string",
    "address1City": "string",
    "address1StateOrProvince": "string",
    "address1County": "string",
    "address1Country": "string",
    "address1PostOfficeBox": "string",
    "address1PostalCode": "string",
    "address1UTCOffset": "float",
    "address1UPSZone": "string",
    "address1Latitude": "float",
    "address1Telephone1": "string",
    "address1Longitude": "float",
    "address1ShippingMethodCode": "select",
    "address1Telephone2": "string",
    "address1Telephone3": "string",
    "address1Fax": "string",
    "address2AddressId": "id",
    "address2AddressTypeCode": "select",
    "address2Name": "string",
    "address2Line1": "string",
    "address2Line2": "string",
    "address2Line3": "string",
    "address2City": "string",
    "address2StateOrProvince": "string",
    "address2County": "string",
    "address2Country": "string",
    "address2PostOfficeBox": "string",
    "address2PostalCode": "string",
    "address2UTCOffset": "float",
    "address2UPSZone": "string",
    "address2Latitude": "float",
    "address2Telephone1": "string",
    "address2Longitude": "float",
    "address2ShippingMethodCode": "select",
    "address2Telephone2": "string",
    "address2Telephone3": "string",
    "address2Fax": "string",
    "picture": "string",
    "calendarId": "id",
    "overriddenCreatedOn": "datetime",
    "importSequenceNumber": "int",
    "exchangeRate": "float",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "business_unit_organization"
          }
        ]
      }
    },
    "parentBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "business_unit_parentBusinessUnit"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "business_unit_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "business_unit_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "business_unit_transactionCurrency"
          }
        ]
      }
    },
    "business_unit_parentBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "parentBusinessUnit"
          }
        ]
      }
    },
    "connection_BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "connection",
            "counterpart_association_att": "BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "customer_relationship_BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "customer_relationship",
            "counterpart_association_att": "BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "email_signature_BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "email_signature",
            "counterpart_association_att": "BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "feedback_BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "feedback",
            "counterpart_association_att": "BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "note_BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "note",
            "counterpart_association_att": "BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "queue_businessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "queue",
            "counterpart_association_att": "businessUnit"
          }
        ]
      }
    },
    "queue_BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "queue",
            "counterpart_association_att": "BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "sla_BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "slakpi_instance_BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "slakpi_instance",
            "counterpart_association_att": "BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "team_businessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "team",
            "counterpart_association_att": "businessUnit"
          }
        ]
      }
    },
    "user_businessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "businessUnit"
          }
        ]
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

export const CDM_CONNECTION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "connection",
  "columns": {
    "id": "id",
    "owningUser": "id",
    "statusCode": "select",
    "importSequenceNumber": "int",
    "connectionId": "id",
    "versionNumber": "int",
    "effectiveStart": "datetime",
    "isMaster": "boolean",
    "description": "string",
    "overriddenCreatedOn": "datetime",
    "effectiveEnd": "datetime",
    "stateCode": "select",
    "owningTeam": "id",
    "exchangeRate": "float",
    "record2ObjectTypeCode": "select",
    "record1ObjectTypeCode": "select",
    "name": "string",
    "entityImageId": "guid",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "relatedConnection": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "connection",
            "counterpart_association_att": "connection_relatedConnection"
          }
        ]
      }
    },
    "BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "connection_BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "record2Role": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "connection_role",
            "counterpart_association_att": "connection_record2Role"
          }
        ]
      }
    },
    "record1Role": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "connection_role",
            "counterpart_association_att": "connection_record1Role"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "connection_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "connection_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "connection_transactionCurrency"
          }
        ]
      }
    },
    "connection_relatedConnection": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "connection",
            "counterpart_association_att": "relatedConnection"
          }
        ]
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

export const CDM_CONNECTION_ROLE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "connection_role",
  "columns": {
    "id": "id",
    "connectionRoleId": "id",
    "name": "string",
    "importSequenceNumber": "int",
    "stateCode": "select",
    "statusCode": "select",
    "category": "select",
    "description": "string",
    "versionNumber": "int",
    "solutionId": "guid",
    "componentState": "select",
    "overwriteTime": "datetime",
    "connectionRoleIdUnique": "guid",
    "isManaged": "boolean",
    "isCustomizable": "boolean",
    "introducedVersion": "string",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "connection_role_organization"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "connection_role_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "connection_role_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "connection_record2Role": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "connection",
            "counterpart_association_att": "record2Role"
          }
        ]
      }
    },
    "connection_record1Role": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "connection",
            "counterpart_association_att": "record1Role"
          }
        ]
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

export const CDM_CONTACT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "contact",
  "columns": {
    "id": "id",
    "contactId": "id",
    "customerSizeCode": "select",
    "customerTypeCode": "select",
    "preferredContactMethodCode": "select",
    "leadSourceCode": "select",
    "paymentTermsCode": "select",
    "shippingMethodCode": "select",
    "accountId": "id",
    "participatesInWorkflow": "boolean",
    "isBackofficeCustomer": "boolean",
    "salutation": "string",
    "jobTitle": "string",
    "firstName": "string",
    "department": "string",
    "nickName": "string",
    "middleName": "string",
    "lastName": "string",
    "suffix": "string",
    "yomiFirstName": "string",
    "fullName": "string",
    "yomiMiddleName": "string",
    "yomiLastName": "string",
    "anniversary": "datetime",
    "birthDate": "datetime",
    "governmentId": "string",
    "yomiFullName": "string",
    "description": "string",
    "employeeId": "string",
    "genderCode": "select",
    "annualIncome": "float",
    "hasChildrenCode": "select",
    "educationCode": "select",
    "webSiteUrl": "url",
    "familyStatusCode": "select",
    "ftpSiteUrl": "url",
    "EMailAddress1": "email",
    "spousesName": "string",
    "assistantName": "string",
    "EMailAddress2": "email",
    "assistantPhone": "string",
    "EMailAddress3": "email",
    "doNotPhone": "boolean",
    "managerName": "string",
    "managerPhone": "string",
    "doNotFax": "boolean",
    "doNotEMail": "boolean",
    "doNotPostalMail": "boolean",
    "doNotBulkEMail": "boolean",
    "doNotBulkPostalMail": "boolean",
    "accountRoleCode": "select",
    "territoryCode": "select",
    "creditLimit": "float",
    "creditOnHold": "boolean",
    "numberOfChildren": "int",
    "childrensNames": "string",
    "mobilePhone": "string",
    "pager": "string",
    "telephone1": "string",
    "telephone2": "string",
    "telephone3": "string",
    "fax": "string",
    "aging30": "float",
    "stateCode": "select",
    "aging60": "float",
    "statusCode": "select",
    "aging90": "float",
    "parentContactId": "id",
    "preferredAppointmentDayCode": "select",
    "preferredAppointmentTimeCode": "select",
    "doNotSendMM": "boolean",
    "merged": "boolean",
    "externalUserIdentifier": "string",
    "lastUsedInCampaign": "datetime",
    "exchangeRate": "float",
    "annualIncomeBase": "float",
    "creditLimitBase": "float",
    "aging60Base": "float",
    "aging90Base": "float",
    "aging30Base": "float",
    "stageId": "guid",
    "processId": "guid",
    "entityImageId": "guid",
    "traversedPath": "string",
    "onHoldTime": "int",
    "lastOnHoldTime": "datetime",
    "followEmail": "boolean",
    "timeSpentByMeOnEmailAndMeetings": "email",
    "business2": "string",
    "callback": "string",
    "company": "string",
    "home2": "string",
    "createdByExternalParty": "id",
    "modifiedByExternalParty": "id",
    "marketingOnly": "boolean",
    "preferredSystemUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "contact_preferredSystemUser"
          }
        ]
      }
    },
    "master": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "contact",
            "counterpart_association_att": "contact_master"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "contact_transactionCurrency"
          }
        ]
      }
    },
    "SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "contact_SLA"
          }
        ]
      }
    },
    "SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "contact_SLAInvoked"
          }
        ]
      }
    },
    "account_primaryContact": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "account",
            "counterpart_association_att": "primaryContact"
          }
        ]
      }
    },
    "contact_master": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "contact",
            "counterpart_association_att": "master"
          }
        ]
      }
    },
    "feedback_Contact_createdByContact": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "feedback",
            "counterpart_association_att": "Contact_createdByContact"
          }
        ]
      }
    },
    "feedback_Contact_createdOnBehalfByContact": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "feedback",
            "counterpart_association_att": "Contact_createdOnBehalfByContact"
          }
        ]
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

export const CDM_CURRENCY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "currency",
  "columns": {
    "id": "id",
    "statusCode": "select",
    "stateCode": "select",
    "versionNumber": "int",
    "importSequenceNumber": "int",
    "overriddenCreatedOn": "datetime",
    "transactionCurrencyId": "id",
    "exchangeRate": "float",
    "currencySymbol": "string",
    "currencyName": "string",
    "ISOCurrencyCode": "string",
    "currencyPrecision": "int",
    "entityImageId": "guid",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "currency_organization"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "currency_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "currency_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "account_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "account",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "activity_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "activity",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "address_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "address",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "appointment_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "appointment",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "article_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "article",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "business_unit_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "connection_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "connection",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "contact_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "contact",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "email_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "email",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "fax_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "fax",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "feedback_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "feedback",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "goal_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "goal",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "knowledge_article_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "knowledge_article_views_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article_views",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "knowledge_base_record_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_base_record",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "letter_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "letter",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "organization_baseCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "baseCurrency"
          }
        ]
      }
    },
    "phone_call_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "phone_call",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "position_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "position",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "queue_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "queue",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "queue_item_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "queue_item",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "recurring_appointment_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "recurring_appointment",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "sla_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "sla_item_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "sla_item",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "slakpi_instance_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "slakpi_instance",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "social_activity_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "social_activity",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "social_profile_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "social_profile",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "task_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "task",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "team_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "team",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "territory_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "territory",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
      }
    },
    "user_transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "transactionCurrency"
          }
        ]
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

export const CDM_CUSTOMER_RELATIONSHIP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "customer_relationship",
  "columns": {
    "id": "id",
    "versionNumber": "int",
    "customerRoleId": "id",
    "customerRelationshipId": "id",
    "partnerRoleId": "id",
    "customerRoleDescription": "string",
    "partnerRoleDescription": "string",
    "overriddenCreatedOn": "datetime",
    "importSequenceNumber": "int",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "customer_relationship_BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "converseRelationship": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "customer_relationship",
            "counterpart_association_att": "customer_relationship_converseRelationship"
          }
        ]
      }
    },
    "User_owningUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "customer_relationship_User_owningUser"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "customer_relationship_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "customer_relationship_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "Team_owningTeam": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "team",
            "counterpart_association_att": "customer_relationship_Team_owningTeam"
          }
        ]
      }
    },
    "customer_relationship_converseRelationship": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "customer_relationship",
            "counterpart_association_att": "converseRelationship"
          }
        ]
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

export const CDM_EMAIL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "email",
  "columns": {
    "id": "id",
    "statusCode": "select",
    "submittedBy": "string",
    "description": "string",
    "mimeType": "string",
    "readReceiptRequested": "boolean",
    "trackingToken": "string",
    "sender": "string",
    "toRecipients": "string",
    "deliveryReceiptRequested": "boolean",
    "stateCode": "select",
    "messageId": "string",
    "deliveryAttempts": "int",
    "compressed": "boolean",
    "notifications": "select",
    "exchangeRate": "float",
    "attachmentCount": "int",
    "inReplyTo": "string",
    "baseConversationIndexHash": "int",
    "conversationIndex": "string",
    "correlationMethod": "select",
    "postponeEmailProcessingUntil": "datetime",
    "processId": "guid",
    "stageId": "guid",
    "isUnsafe": "int",
    "onHoldTime": "int",
    "lastOnHoldTime": "datetime",
    "traversedPath": "string",
    "attachmentOpenCount": "int",
    "conversationTrackingId": "guid",
    "delayedEmailSendTime": "datetime",
    "lastOpenedTime": "datetime",
    "linksClickedCount": "int",
    "openCount": "int",
    "replyCount": "int",
    "emailTrackingId": "guid",
    "followEmailUserPreference": "boolean",
    "isEmailFollowed": "boolean",
    "emailReminderExpiryTime": "datetime",
    "emailReminderType": "select",
    "emailReminderStatus": "select",
    "emailReminderText": "email",
    "templateId": "id",
    "reminderActionCardId": "guid",
    "isEmailReminderSet": "boolean",
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "email_transactionCurrency"
          }
        ]
      }
    },
    "Account_sendersAccount": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "account",
            "counterpart_association_att": "email_Account_sendersAccount"
          }
        ]
      }
    },
    "parentActivity": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "email",
            "counterpart_association_att": "email_parentActivity"
          }
        ]
      }
    },
    "SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "email_SLA"
          }
        ]
      }
    },
    "SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "email_SLAInvoked"
          }
        ]
      }
    },
    "email_parentActivity": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "email",
            "counterpart_association_att": "parentActivity"
          }
        ]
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

export const CDM_EMAIL_SIGNATURE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "email_signature",
  "columns": {
    "id": "id",
    "emailSignatureId": "id",
    "isPersonal": "boolean",
    "mimeType": "string",
    "body": "string",
    "title": "string",
    "description": "string",
    "owningUser": "id",
    "presentationXml": "string",
    "generationTypeCode": "int",
    "languageCode": "string",
    "importSequenceNumber": "int",
    "overwriteTime": "datetime",
    "componentState": "select",
    "owningTeam": "id",
    "isCustomizable": "boolean",
    "overriddenCreatedOn": "datetime",
    "isDefault": "boolean",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "email_signature_BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "email_signature_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "email_signature_User_modifiedOnBehalfBy"
          }
        ]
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

export const CDM_FAX_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "fax",
  "columns": {
    "id": "id",
    "coverPageName": "string",
    "billingCode": "string",
    "stateCode": "select",
    "numberOfPages": "int",
    "description": "string",
    "faxNumber": "string",
    "tsid": "string",
    "statusCode": "select",
    "isBilled": "boolean",
    "exchangeRate": "float",
    "processId": "guid",
    "stageId": "guid",
    "traversedPath": "string",
    "onHoldTime": "int",
    "lastOnHoldTime": "datetime",
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "fax_transactionCurrency"
          }
        ]
      }
    },
    "SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "fax_SLA"
          }
        ]
      }
    },
    "SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "fax_SLAInvoked"
          }
        ]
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

export const CDM_FEEDBACK_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "feedback",
  "columns": {
    "id": "id",
    "feedbackId": "id",
    "rating": "int",
    "minRating": "int",
    "maxRating": "int",
    "normalizedRating": "float",
    "comments": "string",
    "source": "select",
    "stateCode": "select",
    "statusCode": "select",
    "versionNumber": "int",
    "owningUser": "id",
    "owningTeam": "id",
    "closedOn": "datetime",
    "importSequenceNumber": "int",
    "overriddenCreatedOn": "datetime",
    "exchangeRate": "float",
    "title": "string",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "feedback_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "feedback_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "feedback_BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "User_closedBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "feedback_User_closedBy"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "feedback_transactionCurrency"
          }
        ]
      }
    },
    "Contact_createdByContact": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "contact",
            "counterpart_association_att": "feedback_Contact_createdByContact"
          }
        ]
      }
    },
    "Contact_createdOnBehalfByContact": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "contact",
            "counterpart_association_att": "feedback_Contact_createdOnBehalfByContact"
          }
        ]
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

export const CDM_GOAL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "goal",
  "columns": {
    "id": "id",
    "goalId": "id",
    "stateCode": "select",
    "statusCode": "select",
    "title": "string",
    "fiscalPeriod": "select",
    "fiscalYear": "select",
    "goalStartDate": "datetime",
    "goalEndDate": "datetime",
    "exchangeRate": "float",
    "treeId": "guid",
    "depth": "int",
    "stretchTargetMoney": "float",
    "stretchTargetMoneyBase": "float",
    "stretchTargetDecimal": "float",
    "stretchTargetInteger": "int",
    "targetMoney": "float",
    "targetMoneyBase": "float",
    "targetDecimal": "float",
    "targetInteger": "int",
    "actualMoney": "float",
    "actualMoneyBase": "float",
    "customRollupFieldMoney": "float",
    "customRollupFieldMoneyBase": "float",
    "inProgressMoney": "float",
    "inProgressMoneyBase": "float",
    "actualDecimal": "float",
    "customRollupFieldDecimal": "float",
    "inProgressDecimal": "float",
    "actualInteger": "int",
    "customRollupFieldInteger": "int",
    "inProgressInteger": "int",
    "percentage": "float",
    "isFiscalPeriodGoal": "boolean",
    "considerOnlyGoalOwnersRecords": "boolean",
    "lastRolledupDate": "datetime",
    "targetString": "string",
    "stretchTargetString": "string",
    "actualString": "string",
    "customRollupFieldString": "string",
    "inProgressString": "string",
    "amountDataType": "select",
    "isAmount": "boolean",
    "rollupQueryActualIntegerId": "id",
    "rollUpQueryActualMoneyId": "id",
    "rollUpQueryActualDecimalId": "id",
    "rollUpQueryCustomIntegerId": "id",
    "rollUpQueryCustomMoneyId": "id",
    "rollUpQueryCustomDecimalId": "id",
    "rollUpQueryInprogressIntegerId": "id",
    "rollUpQueryInprogressMoneyId": "id",
    "rollUpQueryInprogressDecimalId": "id",
    "rollupOnlyFromChildGoals": "boolean",
    "rollupErrorCode": "int",
    "computedTargetAsOfTodayPercentageAchieved": "float",
    "computedTargetAsOfTodayMoney": "float",
    "computedTargetAsOfTodayMoneyBase": "float",
    "computedTargetAsOfTodayDecimal": "float",
    "computedTargetAsOfTodayInteger": "int",
    "isOverride": "boolean",
    "isOverridden": "boolean",
    "entityImageId": "guid",
    "parentGoal": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "goal",
            "counterpart_association_att": "goal_parentGoal"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "goal_transactionCurrency"
          }
        ]
      }
    },
    "metric": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "goal_metric",
            "counterpart_association_att": "goal_metric"
          }
        ]
      }
    },
    "goalWithError": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "goal",
            "counterpart_association_att": "goal_goalWithError"
          }
        ]
      }
    },
    "goal_parentGoal": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "goal",
            "counterpart_association_att": "parentGoal"
          }
        ]
      }
    },
    "goal_goalWithError": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "goal",
            "counterpart_association_att": "goalWithError"
          }
        ]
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

export const CDM_GOAL_METRIC_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "goal_metric",
  "columns": {
    "id": "id",
    "metricId": "id",
    "stateCode": "select",
    "statusCode": "select",
    "versionNumber": "int",
    "importSequenceNumber": "int",
    "overriddenCreatedOn": "datetime",
    "timeZoneRuleVersionNumber": "int",
    "UTCConversionTimeZoneCode": "int",
    "name": "string",
    "amountDataType": "select",
    "isAmount": "boolean",
    "isStretchTracked": "boolean",
    "description": "string",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "goal_metric_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "goal_metric_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "goal_metric_organization"
          }
        ]
      }
    },
    "goal_metric": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "goal",
            "counterpart_association_att": "metric"
          }
        ]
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

export const CDM_KNOWLEDGE_ARTICLE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "knowledge_article",
  "columns": {
    "id": "id",
    "knowledgearticleId": "id",
    "stateCode": "select",
    "statusCode": "select",
    "processId": "guid",
    "stageId": "guid",
    "traversedPath": "string",
    "exchangeRate": "float",
    "title": "string",
    "content": "string",
    "keyWords": "string",
    "publishOn": "datetime",
    "expirationDate": "datetime",
    "knowledgeArticleViews": "int",
    "description": "string",
    "majorVersionNumber": "int",
    "minorVersionNumber": "int",
    "languageLocaleId": "id",
    "scheduledStatusId": "int",
    "expirationStatusId": "int",
    "publishStatusId": "int",
    "isPrimary": "boolean",
    "readyForReview": "boolean",
    "review": "select",
    "updateContent": "boolean",
    "expiredReviewOptions": "select",
    "subjectId": "id",
    "isRootArticle": "boolean",
    "articlePublicNumber": "string",
    "isLatestVersion": "boolean",
    "knowledgeArticleViewsDate": "datetime",
    "knowledgeArticleViewsState": "int",
    "rating": "float",
    "ratingDate": "datetime",
    "ratingState": "int",
    "ratingSum": "float",
    "ratingCount": "int",
    "isInternal": "boolean",
    "setCategoryAssociations": "boolean",
    "expirationStateId": "int",
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "knowledge_article_transactionCurrency"
          }
        ]
      }
    },
    "parentArticleContent": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article",
            "counterpart_association_att": "knowledge_article_parentArticleContent"
          }
        ]
      }
    },
    "primaryAuthor": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "knowledge_article_primaryAuthor"
          }
        ]
      }
    },
    "previousArticleContent": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article",
            "counterpart_association_att": "knowledge_article_previousArticleContent"
          }
        ]
      }
    },
    "rootArticle": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article",
            "counterpart_association_att": "knowledge_article_rootArticle"
          }
        ]
      }
    },
    "knowledge_article_parentArticleContent": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article",
            "counterpart_association_att": "parentArticleContent"
          }
        ]
      }
    },
    "knowledge_article_previousArticleContent": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article",
            "counterpart_association_att": "previousArticleContent"
          }
        ]
      }
    },
    "knowledge_article_rootArticle": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article",
            "counterpart_association_att": "rootArticle"
          }
        ]
      }
    },
    "knowledge_article_category_knowledgeArticle": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article_category",
            "counterpart_association_att": "knowledgeArticle"
          }
        ]
      }
    },
    "knowledge_article_views_knowledgearticle": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article_views",
            "counterpart_association_att": "knowledgearticle"
          }
        ]
      }
    },
    "team_regardingObject": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "team",
            "counterpart_association_att": "regardingObject"
          }
        ]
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

export const CDM_KNOWLEDGE_ARTICLE_CATEGORY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "knowledge_article_category",
  "columns": {
    "id": "id",
    "categoryId": "guid",
    "knowledgeArticleCategoryId": "id",
    "versionNumber": "int",
    "knowledgeArticle": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article",
            "counterpart_association_att": "knowledge_article_category_knowledgeArticle"
          }
        ]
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

export const CDM_KNOWLEDGE_ARTICLE_VIEWS_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "knowledge_article_views",
  "columns": {
    "id": "id",
    "knowledgeArticleViewsId": "id",
    "timeZoneRuleVersionNumber": "int",
    "exchangeRate": "float",
    "importSequenceNumber": "int",
    "overriddenCreatedOn": "datetime",
    "versionNumber": "int",
    "knowledgeArticleView": "int",
    "viewDate": "datetime",
    "owningBusinessUnit": "guid",
    "owningUser": "guid",
    "stateCode": "select",
    "statusCode": "select",
    "UTCConversionTimeZoneCode": "int",
    "location": "select",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "knowledge_article_views_transactionCurrency"
          }
        ]
      }
    },
    "knowledgearticle": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article",
            "counterpart_association_att": "knowledge_article_views_knowledgearticle"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "knowledge_article_views_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "knowledge_article_views_User_modifiedOnBehalfBy"
          }
        ]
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

export const CDM_KNOWLEDGE_BASE_RECORD_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "knowledge_base_record",
  "columns": {
    "id": "id",
    "knowledgeBaseRecordId": "id",
    "versionNumber": "int",
    "timeZoneRuleVersionNumber": "int",
    "title": "string",
    "privateUrl": "url",
    "publicUrl": "url",
    "exchangeRate": "float",
    "uniqueId": "string",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "knowledge_base_record_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "knowledge_base_record_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "knowledge_base_record_organization"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "knowledge_base_record_transactionCurrency"
          }
        ]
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

export const CDM_LETTER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "letter",
  "columns": {
    "id": "id",
    "address": "string",
    "statusCode": "select",
    "stateCode": "select",
    "description": "string",
    "exchangeRate": "float",
    "processId": "guid",
    "stageId": "guid",
    "traversedPath": "string",
    "onHoldTime": "int",
    "lastOnHoldTime": "datetime",
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "letter_transactionCurrency"
          }
        ]
      }
    },
    "SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "letter_SLA"
          }
        ]
      }
    },
    "SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "letter_SLAInvoked"
          }
        ]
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

export const CDM_NOTE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "note",
  "columns": {
    "id": "id",
    "annotationId": "id",
    "objectTypeCode": "select",
    "subject": "string",
    "isDocument": "boolean",
    "noteText": "string",
    "mimeType": "string",
    "langId": "string",
    "documentBody": "string",
    "fileSize": "int",
    "fileName": "string",
    "versionNumber": "int",
    "stepId": "string",
    "overriddenCreatedOn": "datetime",
    "importSequenceNumber": "int",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "User_owningUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "note_User_owningUser"
          }
        ]
      }
    },
    "BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "note_BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "note_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "note_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "Team_owningTeam": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "team",
            "counterpart_association_att": "note_Team_owningTeam"
          }
        ]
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

export const CDM_ORGANIZATION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "organization",
  "columns": {
    "id": "id",
    "organizationId": "id",
    "name": "string",
    "userGroupId": "guid",
    "privilegeUserGroupId": "guid",
    "recurrenceExpansionJobBatchSize": "int",
    "recurrenceExpansionJobBatchInterval": "int",
    "fiscalPeriodType": "int",
    "fiscalCalendarStart": "datetime",
    "dateFormatCode": "select",
    "timeFormatCode": "select",
    "currencySymbol": "string",
    "weekStartDayCode": "select",
    "dateSeparator": "string",
    "fullNameConventionCode": "select",
    "negativeFormatCode": "select",
    "numberFormat": "string",
    "isDisabled": "boolean",
    "disabledReason": "string",
    "kbPrefix": "string",
    "currentKbNumber": "int",
    "casePrefix": "string",
    "currentCaseNumber": "int",
    "contractPrefix": "string",
    "currentContractNumber": "int",
    "quotePrefix": "string",
    "currentQuoteNumber": "int",
    "orderPrefix": "string",
    "currentOrderNumber": "int",
    "invoicePrefix": "string",
    "currentInvoiceNumber": "int",
    "uniqueSpecifierLength": "int",
    "fiscalYearFormat": "string",
    "fiscalPeriodFormat": "string",
    "fiscalYearPeriodConnect": "string",
    "languageCode": "string",
    "sortId": "int",
    "dateFormatString": "string",
    "timeFormatString": "string",
    "pricingDecimalPrecision": "int",
    "showWeekNumber": "boolean",
    "nextTrackingNumber": "int",
    "tagMaxAggressiveCycles": "string",
    "systemUserId": "guid",
    "grantAccessToNetworkService": "boolean",
    "allowOutlookScheduledSyncs": "boolean",
    "allowMarketingEmailExecution": "boolean",
    "sqlAccessGroupId": "guid",
    "currencyFormatCode": "select",
    "fiscalSettingsUpdated": "boolean",
    "reportingGroupId": "guid",
    "tokenExpiry": "string",
    "shareToPreviousOwnerOnAssign": "boolean",
    "acknowledgementTemplateId": "id",
    "integrationUserId": "guid",
    "trackingTokenIdBase": "int",
    "businessClosureCalendarId": "guid",
    "allowAutoUnsubscribeAcknowledgement": "boolean",
    "allowAutoUnsubscribe": "boolean",
    "picture": "string",
    "versionNumber": "int",
    "trackingPrefix": "string",
    "minOutlookSyncInterval": "int",
    "bulkOperationPrefix": "string",
    "allowAutoResponseCreation": "boolean",
    "maximumTrackingNumber": "int",
    "campaignPrefix": "string",
    "sqlAccessGroupName": "string",
    "currentCampaignNumber": "int",
    "fiscalYearDisplayCode": "string",
    "siteMapXml": "string",
    "isRegistered": "boolean",
    "reportingGroupName": "string",
    "currentBulkOperationNumber": "int",
    "schemaNamePrefix": "string",
    "ignoreInternalEmail": "boolean",
    "tagPollingPeriod": "int",
    "trackingTokenIdDigits": "string",
    "numberGroupFormat": "string",
    "longDateFormatCode": "int",
    "UTCConversionTimeZoneCode": "int",
    "timeZoneRuleVersionNumber": "int",
    "currentImportSequenceNumber": "int",
    "parsedTablePrefix": "string",
    "v3CalloutConfigHash": "string",
    "isFiscalPeriodMonthBased": "boolean",
    "localeId": "string",
    "parsedTableColumnPrefix": "string",
    "supportUserId": "guid",
    "AMDesignator": "string",
    "currencyDisplayOption": "select",
    "minAddressBookSyncInterval": "int",
    "isDuplicateDetectionEnabledForOnlineCreateUpdate": "boolean",
    "featureSet": "string",
    "blockedAttachments": "string",
    "isDuplicateDetectionEnabledForOfflineSync": "boolean",
    "allowOfflineScheduledSyncs": "boolean",
    "allowUnresolvedPartiesOnEmailSend": "boolean",
    "timeSeparator": "string",
    "currentParsedTableNumber": "int",
    "minOfflineSyncInterval": "int",
    "allowWebExcelExport": "boolean",
    "referenceSiteMapXml": "string",
    "isDuplicateDetectionEnabledForImport": "boolean",
    "calendarType": "int",
    "SQMEnabled": "boolean",
    "negativeCurrencyFormatCode": "int",
    "allowAddressBookSyncs": "boolean",
    "ISVIntegrationCode": "select",
    "decimalSymbol": "string",
    "maxUploadFileSize": "int",
    "isAppMode": "boolean",
    "enablePricingOnCreate": "boolean",
    "isSOPIntegrationEnabled": "boolean",
    "PMDesignator": "string",
    "currencyDecimalPrecision": "int",
    "maxAppointmentDurationDays": "int",
    "emailSendPollingPeriod": "int",
    "renderSecureIFrameForEmail": "boolean",
    "numberSeparator": "string",
    "privReportingGroupId": "guid",
    "maxRecordsForExportToExcel": "int",
    "privReportingGroupName": "string",
    "yearStartWeekCode": "int",
    "isPresenceEnabled": "boolean",
    "isDuplicateDetectionEnabled": "boolean",
    "expireSubscriptionsInDays": "int",
    "isAuditEnabled": "boolean",
    "baseCurrencyPrecision": "int",
    "baseCurrencySymbol": "string",
    "maxRecordsForLookupFilters": "int",
    "allowEntityOnlyAudit": "boolean",
    "defaultRecurrenceEndRangeType": "select",
    "futureExpansionWindow": "int",
    "pastExpansionWindow": "int",
    "recurrenceExpansionSynchCreateMax": "int",
    "recurrenceDefaultNumberOfOccurrences": "int",
    "getStartedPaneContentEnabled": "boolean",
    "useReadForm": "boolean",
    "initialVersion": "string",
    "sampleDataImportId": "guid",
    "reportScriptErrors": "select",
    "requireApprovalForUserEmail": "boolean",
    "requireApprovalForQueueEmail": "boolean",
    "goalRollupExpiryTime": "int",
    "goalRollupFrequency": "int",
    "autoApplyDefaultonCaseCreate": "boolean",
    "autoApplyDefaultonCaseUpdate": "boolean",
    "fiscalYearFormatPrefix": "select",
    "fiscalYearFormatSuffix": "select",
    "fiscalYearFormatYear": "select",
    "discountCalculationMethod": "select",
    "fiscalPeriodFormatPeriod": "select",
    "allowClientMessageBarAd": "boolean",
    "allowUserFormModePreference": "boolean",
    "hashFilterKeywords": "string",
    "hashMaxCount": "int",
    "hashDeltaSubjectCount": "int",
    "hashMinAddressCount": "int",
    "enableSmartMatching": "boolean",
    "pinpointLanguageCode": "string",
    "orgDbOrgSettings": "string",
    "isUserAccessAuditEnabled": "boolean",
    "userAccessAuditingInterval": "int",
    "quickFindRecordLimitEnabled": "boolean",
    "enableBingMapsIntegration": "boolean",
    "isDefaultCountryCodeCheckEnabled": "boolean",
    "defaultCountryCode": "string",
    "useSkypeProtocol": "boolean",
    "incomingEmailExchangeEmailRetrievalBatchSize": "int",
    "emailCorrelationEnabled": "boolean",
    "yammerOAuthAccessTokenExpired": "boolean",
    "defaultEmailSettings": "email",
    "yammerGroupId": "int",
    "yammerNetworkPermalink": "string",
    "yammerPostMethod": "select",
    "emailConnectionChannel": "select",
    "defaultEmailServerProfileId": "id",
    "isAutoSaveEnabled": "boolean",
    "bingMapsApiKey": "string",
    "generateAlertsForErrors": "boolean",
    "generateAlertsForInformation": "boolean",
    "generateAlertsForWarnings": "boolean",
    "notifyMailboxOwnerOfEmailServerLevelAlerts": "boolean",
    "maximumActiveBusinessProcessFlowsAllowedPerEntity": "int",
    "entityImageId": "guid",
    "allowUsersSeeAppdownloadMessage": "boolean",
    "signupOutlookDownloadFWLink": "string",
    "cascadeStatusUpdate": "boolean",
    "restrictStatusUpdate": "boolean",
    "suppressSLA": "boolean",
    "socialInsightsTermsAccepted": "boolean",
    "socialInsightsInstance": "string",
    "disableSocialCare": "boolean",
    "maxProductsInBundle": "int",
    "useInbuiltRuleForDefaultPricelistSelection": "boolean",
    "OOBPriceCalculationEnabled": "boolean",
    "isHierarchicalSecurityModelEnabled": "boolean",
    "maximumDynamicPropertiesAllowed": "int",
    "usePositionHierarchy": "boolean",
    "maxDepthForHierarchicalSecurityModel": "int",
    "slaPauseStates": "string",
    "socialInsightsEnabled": "boolean",
    "isAppointmentAttachmentSyncEnabled": "boolean",
    "isAssignedTasksSyncEnabled": "boolean",
    "isContactMailingAddressSyncEnabled": "boolean",
    "maxSupportedInternetExplorerVersion": "int",
    "globalHelpUrl": "url",
    "globalHelpUrlEnabled": "boolean",
    "globalAppendUrlParametersEnabled": "boolean",
    "KMSettings": "string",
    "createProductsWithoutParentInActiveState": "boolean",
    "isMailboxInactiveBackoffEnabled": "boolean",
    "isFullTextSearchEnabled": "boolean",
    "enforceReadOnlyPlugins": "boolean",
    "sharePointDeploymentType": "select",
    "organizationState": "select",
    "defaultThemeData": "string",
    "isFolderBasedTrackingEnabled": "boolean",
    "webResourceHash": "string",
    "expireChangeTrackingInDays": "int",
    "maxFolderBasedTrackingMappings": "int",
    "privacyStatementUrl": "url",
    "pluginTraceLogSetting": "select",
    "isMailboxForcedUnlockingEnabled": "boolean",
    "mailboxIntermittentIssueMinRange": "int",
    "mailboxPermanentIssueMinRange": "int",
    "highContrastThemeData": "string",
    "delegatedAdminUserId": "guid",
    "isExternalSearchIndexEnabled": "boolean",
    "isMobileOfflineEnabled": "boolean",
    "isOfficeGraphEnabled": "boolean",
    "isOneDriveEnabled": "boolean",
    "externalPartyEntitySettings": "string",
    "externalPartyCorrelationKeys": "string",
    "maxVerboseLoggingMailbox": "int",
    "maxVerboseLoggingSyncCycles": "int",
    "mobileOfflineSyncInterval": "int",
    "officeGraphDelveUrl": "url",
    "mobileOfflineMinLicenseTrial": "int",
    "mobileOfflineMinLicenseProd": "int",
    "daysSinceRecordLastModifiedMaxValue": "int",
    "taskBasedFlowEnabled": "boolean",
    "showKBArticleDeprecationNotification": "boolean",
    "azureSchedulerJobCollectionName": "string",
    "cortanaProactiveExperienceEnabled": "boolean",
    "officeAppsAutoDeploymentEnabled": "boolean",
    "appDesignerExperienceEnabled": "boolean",
    "enableImmersiveSkypeIntegration": "boolean",
    "autoApplySLA": "boolean",
    "isEmailServerProfileContentFilteringEnabled": "boolean",
    "isDelegateAccessEnabled": "boolean",
    "displayNavigationTour": "boolean",
    "useLegacyRendering": "boolean",
    "defaultMobileOfflineProfileId": "id",
    "kaPrefix": "string",
    "currentKaNumber": "int",
    "currentCategoryNumber": "int",
    "categoryPrefix": "string",
    "maximumEntitiesWithActiveSLA": "int",
    "maximumSLAKPIPerEntityWithActiveSLA": "int",
    "isConflictDetectionEnabledForMobileClient": "boolean",
    "isDelveActionHubIntegrationEnabled": "boolean",
    "orgInsightsEnabled": "boolean",
    "productRecommendationsEnabled": "boolean",
    "textAnalyticsEnabled": "boolean",
    "maxConditionsForMobileOfflineFilters": "int",
    "isFolderAutoCreatedonSP": "boolean",
    "powerBiFeatureEnabled": "boolean",
    "isActionCardEnabled": "boolean",
    "isEmailMonitoringAllowed": "boolean",
    "isActivityAnalysisEnabled": "boolean",
    "isAutoDataCaptureEnabled": "boolean",
    "externalBaseUrl": "url",
    "isPreviewEnabledForActionCard": "boolean",
    "isPreviewForEmailMonitoringAllowed": "boolean",
    "unresolveEmailAddressIfMultipleMatch": "boolean",
    "riErrorStatus": "int",
    "widgetProperties": "string",
    "enableMicrosoftFlowIntegration": "boolean",
    "isEnabledForAllRoles": "boolean",
    "isPreviewForAutoCaptureEnabled": "boolean",
    "defaultCrmCustomName": "string",
    "ACIWebEndpointUrl": "url",
    "enableLPAuthoring": "boolean",
    "isResourceBookingExchangeSyncEnabled": "boolean",
    "isMobileClientOnDemandSyncEnabled": "boolean",
    "postMessageWhitelistDomains": "string",
    "isRelationshipInsightsEnabled": "boolean",
    "resolveSimilarUnresolvedEmailAddress": "boolean",
    "isTextWrapEnabled": "boolean",
    "sessionTimeoutEnabled": "boolean",
    "sessionTimeoutInMins": "int",
    "sessionTimeoutReminderInMins": "int",
    "microsoftFlowEnvironment": "string",
    "inactivityTimeoutEnabled": "boolean",
    "inactivityTimeoutInMins": "int",
    "inactivityTimeoutReminderInMins": "int",
    "syncOptInSelection": "boolean",
    "syncOptInSelectionStatus": "select",
    "isActionSupportFeatureEnabled": "boolean",
    "isBPFEntityCustomizationFeatureEnabled": "boolean",
    "boundDashboardDefaultCardExpanded": "boolean",
    "maxActionStepsInBPF": "int",
    "serveStaticResourcesFromAzureCDN": "boolean",
    "isExternalFileStorageEnabled": "boolean",
    "clientFeatureSet": "string",
    "isReadAuditEnabled": "boolean",
    "isNotesAnalysisEnabled": "boolean",
    "allowLegacyDialogsEmbedding": "boolean",
    "appointmentRichEditorExperience": "boolean",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "baseCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "organization_baseCurrency"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "organization_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "organization_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "article_organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "article",
            "counterpart_association_att": "organization"
          }
        ]
      }
    },
    "article_template_organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "article_template",
            "counterpart_association_att": "organization"
          }
        ]
      }
    },
    "business_unit_organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "organization"
          }
        ]
      }
    },
    "connection_role_organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "connection_role",
            "counterpart_association_att": "organization"
          }
        ]
      }
    },
    "currency_organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "organization"
          }
        ]
      }
    },
    "goal_metric_organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "goal_metric",
            "counterpart_association_att": "organization"
          }
        ]
      }
    },
    "knowledge_base_record_organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_base_record",
            "counterpart_association_att": "organization"
          }
        ]
      }
    },
    "position_organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "position",
            "counterpart_association_att": "organization"
          }
        ]
      }
    },
    "queue_organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "queue",
            "counterpart_association_att": "organization"
          }
        ]
      }
    },
    "queue_item_organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "queue_item",
            "counterpart_association_att": "organization"
          }
        ]
      }
    },
    "team_organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "team",
            "counterpart_association_att": "organization"
          }
        ]
      }
    },
    "territory_organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "territory",
            "counterpart_association_att": "organization"
          }
        ]
      }
    },
    "user_organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "organization"
          }
        ]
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

export const CDM_OWNER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "owner",
  "columns": {
    "id": "id"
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

export const CDM_PHONE_CALL_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "phone_call",
  "columns": {
    "id": "id",
    "to": "string",
    "phoneNumber": "string",
    "description": "string",
    "stateCode": "select",
    "statusCode": "select",
    "exchangeRate": "float",
    "processId": "guid",
    "stageId": "guid",
    "traversedPath": "string",
    "onHoldTime": "int",
    "lastOnHoldTime": "datetime",
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "phone_call_transactionCurrency"
          }
        ]
      }
    },
    "SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "phone_call_SLAInvoked"
          }
        ]
      }
    },
    "SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "phone_call_SLA"
          }
        ]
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

export const CDM_POSITION_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "position",
  "columns": {
    "id": "id",
    "positionId": "id",
    "stateCode": "select",
    "statusCode": "select",
    "versionNumber": "int",
    "importSequenceNumber": "int",
    "overriddenCreatedOn": "datetime",
    "timeZoneRuleVersionNumber": "int",
    "UTCConversionTimeZoneCode": "int",
    "name": "string",
    "exchangeRate": "float",
    "description": "string",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "position_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "position_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "position_organization"
          }
        ]
      }
    },
    "parentPosition": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "position",
            "counterpart_association_att": "position_parentPosition"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "position_transactionCurrency"
          }
        ]
      }
    },
    "position_parentPosition": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "position",
            "counterpart_association_att": "parentPosition"
          }
        ]
      }
    },
    "user_position": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "position"
          }
        ]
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

export const CDM_QUEUE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "queue",
  "columns": {
    "id": "id",
    "queueId": "id",
    "emailAddress": "email",
    "queueTypeCode": "select",
    "name": "string",
    "description": "string",
    "queueSemantics": "int",
    "versionNumber": "int",
    "ignoreUnsolicitedEmail": "boolean",
    "isFaxQueue": "boolean",
    "emailPassword": "email",
    "incomingEmailDeliveryMethod": "select",
    "emailUsername": "string",
    "outgoingEmailDeliveryMethod": "select",
    "allowEmailCredentials": "boolean",
    "incomingEmailFilteringMethod": "select",
    "overriddenCreatedOn": "datetime",
    "statusCode": "select",
    "owningUser": "id",
    "stateCode": "select",
    "numberOfItems": "int",
    "numberOfMembers": "int",
    "importSequenceNumber": "int",
    "owningTeam": "id",
    "exchangeRate": "float",
    "emailRouterAccessApproval": "select",
    "defaultMailbox": "id",
    "entityImageId": "guid",
    "isEmailAddressApprovedByO365Admin": "boolean",
    "queueViewType": "select",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "businessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "queue_businessUnit"
          }
        ]
      }
    },
    "organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "queue_organization"
          }
        ]
      }
    },
    "primaryUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "queue_primaryUser"
          }
        ]
      }
    },
    "BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "queue_BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "queue_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "queue_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "queue_transactionCurrency"
          }
        ]
      }
    },
    "queue_item_queue": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "queue_item",
            "counterpart_association_att": "queue"
          }
        ]
      }
    },
    "team_queue": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "team",
            "counterpart_association_att": "queue"
          }
        ]
      }
    },
    "user_queue": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "queue"
          }
        ]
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

export const CDM_QUEUE_ITEM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "queue_item",
  "columns": {
    "id": "id",
    "queueItemId": "id",
    "objectTypeCode": "select",
    "title": "string",
    "enteredOn": "datetime",
    "priority": "int",
    "state": "int",
    "status": "int",
    "toRecipients": "string",
    "sender": "string",
    "versionNumber": "int",
    "timeZoneRuleVersionNumber": "int",
    "UTCConversionTimeZoneCode": "int",
    "overriddenCreatedOn": "datetime",
    "workerIdModifiedOn": "datetime",
    "owningUser": "id",
    "owningBusinessUnit": "id",
    "statusCode": "select",
    "stateCode": "select",
    "exchangeRate": "float",
    "importSequenceNumber": "int",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "queue": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "queue",
            "counterpart_association_att": "queue_item_queue"
          }
        ]
      }
    },
    "organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "queue_item_organization"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "queue_item_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "queue_item_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "queue_item_transactionCurrency"
          }
        ]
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

export const CDM_RECURRING_APPOINTMENT_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "recurring_appointment",
  "columns": {
    "id": "id",
    "scheduledDurationMinutes": "int",
    "actualDurationMinutes": "int",
    "actualEnd": "int",
    "actualStart": "int",
    "isWeekDayPattern": "boolean",
    "ruleId": "id",
    "isNthYearly": "boolean",
    "stateCode": "select",
    "groupId": "id",
    "lastExpandedInstanceDate": "datetime",
    "effectiveEndDate": "datetime",
    "patternStartDate": "datetime",
    "isRegenerate": "boolean",
    "firstDayOfWeek": "int",
    "outlookOwnerApptId": "int",
    "recurrencePatternType": "select",
    "nextExpansionInstanceDate": "datetime",
    "expansionStateCode": "select",
    "patternEndDate": "datetime",
    "globalObjectId": "string",
    "effectiveStartDate": "datetime",
    "dayOfMonth": "int",
    "statusCode": "select",
    "startTime": "datetime",
    "occurrences": "int",
    "isAllDayEvent": "boolean",
    "seriesStatus": "boolean",
    "isNthMonthly": "boolean",
    "endTime": "datetime",
    "daysOfWeekMask": "int",
    "description": "string",
    "instance": "select",
    "deletedExceptionsList": "string",
    "interval": "int",
    "duration": "int",
    "monthOfYear": "select",
    "location": "string",
    "patternEndType": "select",
    "exchangeRate": "float",
    "processId": "guid",
    "stageId": "guid",
    "traversedPath": "string",
    "isUnsafe": "int",
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "recurring_appointment_transactionCurrency"
          }
        ]
      }
    },
    "appointment_series": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "appointment",
            "counterpart_association_att": "series"
          }
        ]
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

export const CDM_SLA_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "sla",
  "columns": {
    "id": "id",
    "SLAId": "id",
    "name": "string",
    "businessHoursId": "id",
    "objectTypeCode": "select",
    "description": "string",
    "changedAttributeList": "string",
    "applicableFrom": "string",
    "isDefault": "boolean",
    "exchangeRate": "float",
    "versionNumber": "int",
    "stateCode": "select",
    "statusCode": "select",
    "solutionId": "guid",
    "componentState": "select",
    "overwriteTime": "datetime",
    "isManaged": "boolean",
    "SLAIdUnique": "guid",
    "applicableFromPickList": "select",
    "workflowId": "id",
    "allowPauseResume": "boolean",
    "SLAType": "select",
    "primaryEntityOTC": "int",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "sla_BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "User_owningUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "sla_User_owningUser"
          }
        ]
      }
    },
    "Team_owningTeam": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "team",
            "counterpart_association_att": "sla_Team_owningTeam"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "sla_transactionCurrency"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "sla_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "sla_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "account_SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "account",
            "counterpart_association_att": "SLA"
          }
        ]
      }
    },
    "account_SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "account",
            "counterpart_association_att": "SLAInvoked"
          }
        ]
      }
    },
    "activity_SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "activity",
            "counterpart_association_att": "SLA"
          }
        ]
      }
    },
    "activity_SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "activity",
            "counterpart_association_att": "SLAInvoked"
          }
        ]
      }
    },
    "appointment_SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "appointment",
            "counterpart_association_att": "SLA"
          }
        ]
      }
    },
    "appointment_SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "appointment",
            "counterpart_association_att": "SLAInvoked"
          }
        ]
      }
    },
    "contact_SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "contact",
            "counterpart_association_att": "SLA"
          }
        ]
      }
    },
    "contact_SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "contact",
            "counterpart_association_att": "SLAInvoked"
          }
        ]
      }
    },
    "email_SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "email",
            "counterpart_association_att": "SLA"
          }
        ]
      }
    },
    "email_SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "email",
            "counterpart_association_att": "SLAInvoked"
          }
        ]
      }
    },
    "fax_SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "fax",
            "counterpart_association_att": "SLA"
          }
        ]
      }
    },
    "fax_SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "fax",
            "counterpart_association_att": "SLAInvoked"
          }
        ]
      }
    },
    "letter_SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "letter",
            "counterpart_association_att": "SLA"
          }
        ]
      }
    },
    "letter_SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "letter",
            "counterpart_association_att": "SLAInvoked"
          }
        ]
      }
    },
    "phone_call_SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "phone_call",
            "counterpart_association_att": "SLAInvoked"
          }
        ]
      }
    },
    "phone_call_SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "phone_call",
            "counterpart_association_att": "SLA"
          }
        ]
      }
    },
    "sla_item_SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "sla_item",
            "counterpart_association_att": "SLA"
          }
        ]
      }
    },
    "social_activity_SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "social_activity",
            "counterpart_association_att": "SLAInvoked"
          }
        ]
      }
    },
    "social_activity_SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "social_activity",
            "counterpart_association_att": "SLA"
          }
        ]
      }
    },
    "task_SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "task",
            "counterpart_association_att": "SLA"
          }
        ]
      }
    },
    "task_SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "task",
            "counterpart_association_att": "SLAInvoked"
          }
        ]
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

export const CDM_SLA_ITEM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "sla_item",
  "columns": {
    "id": "id",
    "SLAItemId": "id",
    "name": "string",
    "owningBusinessUnit": "id",
    "description": "string",
    "relatedField": "string",
    "exchangeRate": "float",
    "versionNumber": "int",
    "applicableWhenXml": "string",
    "successConditionsXml": "string",
    "solutionId": "guid",
    "componentState": "select",
    "overwriteTime": "datetime",
    "isManaged": "boolean",
    "SLAItemIdUnique": "guid",
    "sequenceNumber": "int",
    "failureAfter": "int",
    "warnAfter": "int",
    "owningUser": "id",
    "workflowId": "id",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "sla_item_SLA"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "sla_item_transactionCurrency"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "sla_item_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "sla_item_User_modifiedOnBehalfBy"
          }
        ]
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

export const CDM_SLAKPI_INSTANCE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "slakpi_instance",
  "columns": {
    "id": "id",
    "SLAKPIInstanceId": "id",
    "name": "string",
    "computedFailureTime": "datetime",
    "computedWarningTime": "datetime",
    "failureTime": "datetime",
    "owningUser": "id",
    "owningTeam": "id",
    "status": "select",
    "succeededOn": "datetime",
    "warningTime": "datetime",
    "exchangeRate": "float",
    "description": "string",
    "versionNumber": "int",
    "warningTimeReached": "select",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "BusinessUnit_owningBusinessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "slakpi_instance_BusinessUnit_owningBusinessUnit"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "slakpi_instance_transactionCurrency"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "slakpi_instance_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "slakpi_instance_User_modifiedOnBehalfBy"
          }
        ]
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

export const CDM_SOCIAL_ACTIVITY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "social_activity",
  "columns": {
    "id": "id",
    "description": "string",
    "traversedPath": "string",
    "processId": "guid",
    "stageId": "guid",
    "stateCode": "select",
    "statusCode": "select",
    "exchangeRate": "float",
    "sentimentValue": "float",
    "postedOn": "datetime",
    "postURL": "url",
    "inResponseTo": "string",
    "postMessageType": "select",
    "postId": "string",
    "threadId": "string",
    "postToProfileId": "string",
    "socialAdditionalParams": "string",
    "onHoldTime": "int",
    "lastOnHoldTime": "datetime",
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "social_activity_transactionCurrency"
          }
        ]
      }
    },
    "SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "social_activity_SLAInvoked"
          }
        ]
      }
    },
    "postFromProfile": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "social_profile",
            "counterpart_association_att": "social_activity_postFromProfile"
          }
        ]
      }
    },
    "SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "social_activity_SLA"
          }
        ]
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

export const CDM_SOCIAL_PROFILE_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "social_profile",
  "columns": {
    "id": "id",
    "socialProfileId": "id",
    "profileName": "string",
    "profileFullName": "string",
    "stateCode": "select",
    "statusCode": "select",
    "blocked": "boolean",
    "community": "select",
    "influenceScore": "float",
    "profileLink": "url",
    "uniqueProfileID": "string",
    "exchangeRate": "float",
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "social_profile_transactionCurrency"
          }
        ]
      }
    },
    "social_activity_postFromProfile": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "social_activity",
            "counterpart_association_att": "postFromProfile"
          }
        ]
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

export const CDM_TASK_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "task",
  "columns": {
    "id": "id",
    "stateCode": "select",
    "description": "string",
    "percentComplete": "int",
    "statusCode": "select",
    "exchangeRate": "float",
    "processId": "guid",
    "stageId": "guid",
    "traversedPath": "string",
    "crmTaskAssignedUniqueId": "guid",
    "onHoldTime": "int",
    "lastOnHoldTime": "datetime",
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "task_transactionCurrency"
          }
        ]
      }
    },
    "SLA": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "task_SLA"
          }
        ]
      }
    },
    "SLAInvoked": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "task_SLAInvoked"
          }
        ]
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

export const CDM_TEAM_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "team",
  "columns": {
    "id": "id",
    "teamId": "id",
    "name": "string",
    "description": "string",
    "emailAddress": "email",
    "versionNumber": "int",
    "importSequenceNumber": "int",
    "overriddenCreatedOn": "datetime",
    "isDefault": "boolean",
    "yomiName": "string",
    "traversedPath": "string",
    "exchangeRate": "float",
    "teamType": "select",
    "teamTemplateId": "id",
    "systemManaged": "boolean",
    "stageId": "guid",
    "processId": "guid",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "team_organization"
          }
        ]
      }
    },
    "businessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "team_businessUnit"
          }
        ]
      }
    },
    "administrator": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "team_administrator"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "team_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "team_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "queue": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "queue",
            "counterpart_association_att": "team_queue"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "team_transactionCurrency"
          }
        ]
      }
    },
    "regardingObject": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article",
            "counterpart_association_att": "team_regardingObject"
          }
        ]
      }
    },
    "customer_relationship_Team_owningTeam": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "customer_relationship",
            "counterpart_association_att": "Team_owningTeam"
          }
        ]
      }
    },
    "note_Team_owningTeam": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "note",
            "counterpart_association_att": "Team_owningTeam"
          }
        ]
      }
    },
    "sla_Team_owningTeam": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "Team_owningTeam"
          }
        ]
      }
    },
    "team_membership_Team": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "team_membership",
            "counterpart_association_att": "Team"
          }
        ]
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

export const CDM_TEAM_MEMBERSHIP_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "team_membership",
  "columns": {
    "id": "id",
    "teamMembershipId": "id",
    "User": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "team_membership_User"
          }
        ]
      }
    },
    "Team": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "team",
            "counterpart_association_att": "team_membership_Team"
          }
        ]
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

export const CDM_TERRITORY_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "territory",
  "columns": {
    "id": "id",
    "territoryId": "id",
    "versionNumber": "int",
    "importSequenceNumber": "int",
    "overriddenCreatedOn": "datetime",
    "timeZoneRuleVersionNumber": "int",
    "UTCConversionTimeZoneCode": "int",
    "name": "string",
    "description": "string",
    "entityImageId": "guid",
    "exchangeRate": "float",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "territory_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "territory_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "territory_organization"
          }
        ]
      }
    },
    "manager": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "territory_manager"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "territory_transactionCurrency"
          }
        ]
      }
    },
    "user_territory": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "territory"
          }
        ]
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

export const CDM_USER_JSON = {
  "pot": "relation",
  "guid": "",
  "name": "user",
  "columns": {
    "id": "id",
    "systemUserId": "id",
    "firstName": "string",
    "salutation": "string",
    "middleName": "string",
    "lastName": "string",
    "personalEMailAddress": "email",
    "fullName": "string",
    "nickName": "string",
    "title": "string",
    "internalEMailAddress": "email",
    "jobTitle": "string",
    "mobileAlertEMail": "email",
    "preferredEmailCode": "select",
    "homePhone": "string",
    "mobilePhone": "string",
    "preferredPhoneCode": "select",
    "preferredAddressCode": "select",
    "photoUrl": "url",
    "domainName": "string",
    "passportLo": "int",
    "passportHi": "int",
    "disabledReason": "string",
    "employeeId": "string",
    "isDisabled": "boolean",
    "governmentId": "string",
    "versionNumber": "int",
    "address1AddressId": "id",
    "address1AddressTypeCode": "select",
    "address1Name": "string",
    "address1Line1": "string",
    "address1Line2": "string",
    "address1Line3": "string",
    "address1City": "string",
    "address1StateOrProvince": "string",
    "address1County": "string",
    "address1Country": "string",
    "address1PostOfficeBox": "string",
    "address1PostalCode": "string",
    "address1UTCOffset": "float",
    "address1UPSZone": "string",
    "address1Latitude": "float",
    "address1Telephone1": "string",
    "address1Longitude": "float",
    "address1ShippingMethodCode": "select",
    "address1Telephone2": "string",
    "address1Telephone3": "string",
    "address1Fax": "string",
    "address2AddressId": "id",
    "address2AddressTypeCode": "select",
    "address2Name": "string",
    "address2Line1": "string",
    "address2Line2": "string",
    "address2Line3": "string",
    "address2City": "string",
    "address2StateOrProvince": "string",
    "address2County": "string",
    "address2Country": "string",
    "address2PostOfficeBox": "string",
    "address2PostalCode": "string",
    "address2UTCOffset": "float",
    "address2UPSZone": "string",
    "address2Latitude": "float",
    "address2Telephone1": "string",
    "address2Longitude": "float",
    "address2ShippingMethodCode": "select",
    "address2Telephone2": "string",
    "address2Telephone3": "string",
    "address2Fax": "string",
    "skills": "string",
    "displayInServiceViews": "boolean",
    "calendarId": "id",
    "setupUser": "boolean",
    "windowsLiveID": "email",
    "incomingEmailDeliveryMethod": "select",
    "outgoingEmailDeliveryMethod": "select",
    "importSequenceNumber": "int",
    "accessMode": "select",
    "inviteStatusCode": "select",
    "overriddenCreatedOn": "datetime",
    "UTCConversionTimeZoneCode": "int",
    "timeZoneRuleVersionNumber": "int",
    "yomiFullName": "string",
    "yomiLastName": "string",
    "yomiMiddleName": "string",
    "yomiFirstName": "string",
    "isIntegrationUser": "boolean",
    "defaultFiltersPopulated": "boolean",
    "emailRouterAccessApproval": "select",
    "exchangeRate": "float",
    "CALType": "select",
    "isLicensed": "boolean",
    "isSyncWithDirectory": "boolean",
    "yammerEmailAddress": "email",
    "yammerUserId": "string",
    "defaultMailbox": "id",
    "userLicenseType": "int",
    "entityImageId": "guid",
    "address2Composite": "string",
    "address1Composite": "string",
    "processId": "guid",
    "stageId": "guid",
    "isEmailAddressApprovedByO365Admin": "boolean",
    "traversedPath": "string",
    "sharePointEmailAddress": "email",
    "mobileOfflineProfileId": "id",
    "defaultOdbFolderName": "string",
    "applicationId": "guid",
    "applicationIdUri": "string",
    "azureActiveDirectoryObjectId": "guid",
    "identityId": "int",
    "createdBy": "created_by",
    "modifiedBy": "last_modified_by",
    "createdOn": "created_when",
    "modifiedOn": "last_modified_when",
    "organization": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "user_organization"
          }
        ]
      }
    },
    "businessUnit": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "user_businessUnit"
          }
        ]
      }
    },
    "parentSystemUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "user_parentSystemUser"
          }
        ]
      }
    },
    "User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "user_User_createdOnBehalfBy"
          }
        ]
      }
    },
    "queue": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "queue",
            "counterpart_association_att": "user_queue"
          }
        ]
      }
    },
    "User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "user_User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "transactionCurrency": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "user_transactionCurrency"
          }
        ]
      }
    },
    "position": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "position",
            "counterpart_association_att": "user_position"
          }
        ]
      }
    },
    "territory": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": 1,
        "counterparts": [
          {
            "counterpart_entity": "territory",
            "counterpart_association_att": "user_territory"
          }
        ]
      }
    },
    "account_preferredSystemUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "account",
            "counterpart_association_att": "preferredSystemUser"
          }
        ]
      }
    },
    "activity_User_owningUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "activity",
            "counterpart_association_att": "User_owningUser"
          }
        ]
      }
    },
    "address_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "address",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "address_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "address",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "article_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "article",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "article_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "article",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "article_comment_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "article_comment",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "article_comment_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "article_comment",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "article_template_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "article_template",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "article_template_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "article_template",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "business_unit_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "business_unit_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "business_unit",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "connection_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "connection",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "connection_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "connection",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "connection_role_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "connection_role",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "connection_role_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "connection_role",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "contact_preferredSystemUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "contact",
            "counterpart_association_att": "preferredSystemUser"
          }
        ]
      }
    },
    "currency_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "currency_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "currency",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "customer_relationship_User_owningUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "customer_relationship",
            "counterpart_association_att": "User_owningUser"
          }
        ]
      }
    },
    "customer_relationship_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "customer_relationship",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "customer_relationship_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "customer_relationship",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "email_signature_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "email_signature",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "email_signature_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "email_signature",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "feedback_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "feedback",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "feedback_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "feedback",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "feedback_User_closedBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "feedback",
            "counterpart_association_att": "User_closedBy"
          }
        ]
      }
    },
    "goal_metric_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "goal_metric",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "goal_metric_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "goal_metric",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "knowledge_article_primaryAuthor": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article",
            "counterpart_association_att": "primaryAuthor"
          }
        ]
      }
    },
    "knowledge_article_views_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article_views",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "knowledge_article_views_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_article_views",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "knowledge_base_record_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_base_record",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "knowledge_base_record_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "knowledge_base_record",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "note_User_owningUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "note",
            "counterpart_association_att": "User_owningUser"
          }
        ]
      }
    },
    "note_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "note",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "note_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "note",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "organization_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "organization_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "organization",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "position_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "position",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "position_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "position",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "queue_primaryUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "queue",
            "counterpart_association_att": "primaryUser"
          }
        ]
      }
    },
    "queue_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "queue",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "queue_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "queue",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "queue_item_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "queue_item",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "queue_item_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "queue_item",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "sla_User_owningUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "User_owningUser"
          }
        ]
      }
    },
    "sla_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "sla_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "sla",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "sla_item_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "sla_item",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "sla_item_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "sla_item",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "slakpi_instance_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "slakpi_instance",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "slakpi_instance_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "slakpi_instance",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "team_administrator": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "team",
            "counterpart_association_att": "administrator"
          }
        ]
      }
    },
    "team_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "team",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "team_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "team",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "team_membership_User": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "team_membership",
            "counterpart_association_att": "User"
          }
        ]
      }
    },
    "territory_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "territory",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "territory_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "territory",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
      }
    },
    "territory_manager": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "territory",
            "counterpart_association_att": "manager"
          }
        ]
      }
    },
    "user_parentSystemUser": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "parentSystemUser"
          }
        ]
      }
    },
    "user_User_createdOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "User_createdOnBehalfBy"
          }
        ]
      }
    },
    "user_User_modifiedOnBehalfBy": {
      "attribute_kind": [
        "association"
      ],
      "association": {
        "cardinality_min": 0,
        "cardinality_max": null,
        "counterparts": [
          {
            "counterpart_entity": "user",
            "counterpart_association_att": "User_modifiedOnBehalfBy"
          }
        ]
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

export const CDM_ENTITY_REGISTRY = {
  "account": CDM_ACCOUNT_JSON,
  "activity": CDM_ACTIVITY_JSON,
  "activity_party": CDM_ACTIVITY_PARTY_JSON,
  "address": CDM_ADDRESS_JSON,
  "appointment": CDM_APPOINTMENT_JSON,
  "article": CDM_ARTICLE_JSON,
  "article_comment": CDM_ARTICLE_COMMENT_JSON,
  "article_template": CDM_ARTICLE_TEMPLATE_JSON,
  "business_unit": CDM_BUSINESS_UNIT_JSON,
  "connection": CDM_CONNECTION_JSON,
  "connection_role": CDM_CONNECTION_ROLE_JSON,
  "contact": CDM_CONTACT_JSON,
  "currency": CDM_CURRENCY_JSON,
  "customer_relationship": CDM_CUSTOMER_RELATIONSHIP_JSON,
  "email": CDM_EMAIL_JSON,
  "email_signature": CDM_EMAIL_SIGNATURE_JSON,
  "fax": CDM_FAX_JSON,
  "feedback": CDM_FEEDBACK_JSON,
  "goal": CDM_GOAL_JSON,
  "goal_metric": CDM_GOAL_METRIC_JSON,
  "knowledge_article": CDM_KNOWLEDGE_ARTICLE_JSON,
  "knowledge_article_category": CDM_KNOWLEDGE_ARTICLE_CATEGORY_JSON,
  "knowledge_article_views": CDM_KNOWLEDGE_ARTICLE_VIEWS_JSON,
  "knowledge_base_record": CDM_KNOWLEDGE_BASE_RECORD_JSON,
  "letter": CDM_LETTER_JSON,
  "note": CDM_NOTE_JSON,
  "organization": CDM_ORGANIZATION_JSON,
  "owner": CDM_OWNER_JSON,
  "phone_call": CDM_PHONE_CALL_JSON,
  "position": CDM_POSITION_JSON,
  "queue": CDM_QUEUE_JSON,
  "queue_item": CDM_QUEUE_ITEM_JSON,
  "recurring_appointment": CDM_RECURRING_APPOINTMENT_JSON,
  "sla": CDM_SLA_JSON,
  "sla_item": CDM_SLA_ITEM_JSON,
  "slakpi_instance": CDM_SLAKPI_INSTANCE_JSON,
  "social_activity": CDM_SOCIAL_ACTIVITY_JSON,
  "social_profile": CDM_SOCIAL_PROFILE_JSON,
  "task": CDM_TASK_JSON,
  "team": CDM_TEAM_JSON,
  "team_membership": CDM_TEAM_MEMBERSHIP_JSON,
  "territory": CDM_TERRITORY_JSON,
  "user": CDM_USER_JSON,
  ...CDM_COMMON_ENTITY_REGISTRY,
  ...CDM_HR_ENTITY_REGISTRY,
  ...CDM_PS_ENTITY_REGISTRY,
};

export const ALL_CDM_ENTITIES = [
  CDM_ACCOUNT_JSON,
  CDM_ACTIVITY_JSON,
  CDM_ACTIVITY_PARTY_JSON,
  CDM_ADDRESS_JSON,
  CDM_APPOINTMENT_JSON,
  CDM_ARTICLE_JSON,
  CDM_ARTICLE_COMMENT_JSON,
  CDM_ARTICLE_TEMPLATE_JSON,
  CDM_BUSINESS_UNIT_JSON,
  CDM_CONNECTION_JSON,
  CDM_CONNECTION_ROLE_JSON,
  CDM_CONTACT_JSON,
  CDM_CURRENCY_JSON,
  CDM_CUSTOMER_RELATIONSHIP_JSON,
  CDM_EMAIL_JSON,
  CDM_EMAIL_SIGNATURE_JSON,
  CDM_FAX_JSON,
  CDM_FEEDBACK_JSON,
  CDM_GOAL_JSON,
  CDM_GOAL_METRIC_JSON,
  CDM_KNOWLEDGE_ARTICLE_JSON,
  CDM_KNOWLEDGE_ARTICLE_CATEGORY_JSON,
  CDM_KNOWLEDGE_ARTICLE_VIEWS_JSON,
  CDM_KNOWLEDGE_BASE_RECORD_JSON,
  CDM_LETTER_JSON,
  CDM_NOTE_JSON,
  CDM_ORGANIZATION_JSON,
  CDM_OWNER_JSON,
  CDM_PHONE_CALL_JSON,
  CDM_POSITION_JSON,
  CDM_QUEUE_JSON,
  CDM_QUEUE_ITEM_JSON,
  CDM_RECURRING_APPOINTMENT_JSON,
  CDM_SLA_JSON,
  CDM_SLA_ITEM_JSON,
  CDM_SLAKPI_INSTANCE_JSON,
  CDM_SOCIAL_ACTIVITY_JSON,
  CDM_SOCIAL_PROFILE_JSON,
  CDM_TASK_JSON,
  CDM_TEAM_JSON,
  CDM_TEAM_MEMBERSHIP_JSON,
  CDM_TERRITORY_JSON,
  CDM_USER_JSON,
  ...Object.values(CDM_COMMON_ENTITY_REGISTRY),
  ...Object.values(CDM_HR_ENTITY_REGISTRY),
  ...Object.values(CDM_PS_ENTITY_REGISTRY),
];
