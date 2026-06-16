import { EPISTEMIC_ENTITY_REGISTRY } from '../epistemic/epistemic-entities.js';

var _initialized = false;

export function toggleEpistemicMenu() {
  var nav = document.querySelector('[data-testid="epistemic-nav-menu"]');
  if (!nav) return;
  var isHidden = nav.style.display === 'none' || nav.style.display === '';
  nav.style.display = isHidden ? 'flex' : 'none';
}

export function initEpistemicMenu(loadRelationFn) {
  if (_initialized) return;
  _initialized = true;

  var nav = document.querySelector('[data-testid="epistemic-nav-menu"]');
  if (!nav) return;

  var menuMapping = [
    ['epistemic-bank_account', 'bank_account'],
    ['epistemic-tasks', 'tasks'],
    ['epistemic-agenda', 'agenda']
  ];

  nav.addEventListener('click', function(e) {
    var item = e.target.closest('.rel-menu-item');
    if (!item) return;
    var testId = item.getAttribute('data-testid');
    var entityKey = null;
    for (var i = 0; i < menuMapping.length; i++) {
      if (menuMapping[i][0] === testId) {
        entityKey = menuMapping[i][1];
        break;
      }
    }
    if (!entityKey) return;
    var entityJson = EPISTEMIC_ENTITY_REGISTRY[entityKey];
    if (!entityJson) return;
    var clone = JSON.parse(JSON.stringify(entityJson));
    if (typeof loadRelationFn === 'function') loadRelationFn(clone);
    toggleEpistemicMenu();
  });
}
