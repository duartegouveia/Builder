import { CDM_ENTITY_REGISTRY } from '../cdm/cdm-entities.js';

var _initialized = false;

export function toggleCdmMenu() {
  var nav = document.querySelector('[data-testid="cdm-nav-menu"]');
  if (!nav) return;
  var isHidden = nav.style.display === 'none' || nav.style.display === '';
  nav.style.display = isHidden ? 'flex' : 'none';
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
    ['cdm-email_signature', 'email_signature']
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
            loadRelationFn(entityJson);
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
      }
    }
  });

  document.addEventListener('click', function(e) {
    if (!nav.contains(e.target)) {
      closeAllCdmSubmenus(nav);
    }
  });
}

function closeAllCdmSubmenus(nav) {
  var items = nav.querySelectorAll('.submenu-open');
  for (var i = 0; i < items.length; i++) {
    items[i].classList.remove('submenu-open');
  }
  var accordions = nav.querySelectorAll('.cdm-accordion.open');
  for (var j = 0; j < accordions.length; j++) {
    accordions[j].classList.remove('open');
  }
}
