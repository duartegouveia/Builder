/**
 * @module pwa
 * @description Progressive Web App bootstrap: registers the service worker (for
 * offline code caching) and wires the optional "Install app" header button via
 * the `beforeinstallprompt` event. Loaded on every page so the app is
 * installable and offline-capable from anywhere; the install button is only
 * shown where the `#pwa-install-btn` element exists (the Relation Builder header).
 */
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function (err) {
        console.warn('[pwa] Service worker registration failed:', err);
      });
    });
  }

  var deferredPrompt = null;

  function isStandalone() {
    return (
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true
    );
  }

  function getButton() {
    return document.getElementById('pwa-install-btn');
  }

  function showButton() {
    var btn = getButton();
    if (btn && !isStandalone()) btn.style.display = '';
  }

  function hideButton() {
    var btn = getButton();
    if (btn) btn.style.display = 'none';
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    showButton();
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    hideButton();
  });

  function wireButton() {
    var btn = getButton();
    if (!btn) return;
    if (isStandalone()) {
      hideButton();
      return;
    }
    btn.addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.finally(function () {
        deferredPrompt = null;
        hideButton();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireButton);
  } else {
    wireButton();
  }
})();
