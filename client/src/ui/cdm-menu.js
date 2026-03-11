var _initialized = false;

export function toggleCdmMenu() {
  var nav = document.querySelector('[data-testid="cdm-nav-menu"]');
  if (!nav) return;
  var isHidden = nav.style.display === 'none' || nav.style.display === '';
  nav.style.display = isHidden ? 'flex' : 'none';
}

export function initCdmMenu() {
  if (_initialized) return;
  _initialized = true;

  var nav = document.querySelector('[data-testid="cdm-nav-menu"]');
  if (!nav) return;

  nav.addEventListener('click', function(e) {
    var topItem = e.target.closest('.rel-menu-top-item');
    if (!topItem) return;

    var menuItem = e.target.closest('.rel-menu-item');
    if (menuItem) {
      e.stopPropagation();
      var testId = menuItem.getAttribute('data-testid');
      if (testId === 'cdm-account') {
        console.log('[CDM] Account clicked');
      }
      closeAllCdmSubmenus(nav);
      return;
    }

    var isOpen = topItem.classList.contains('submenu-open');
    closeAllCdmSubmenus(nav);
    if (!isOpen) {
      topItem.classList.add('submenu-open');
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
}
