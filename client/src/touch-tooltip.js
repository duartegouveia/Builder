(function() {
  'use strict';

  var LONG_PRESS_MS = 600;
  var AUTO_DISMISS_MS = 4000;
  var activeTooltip = null;
  var activeElement = null;
  var pressTimer = null;
  var suppressClick = false;
  var startX = 0;
  var startY = 0;
  var MOVE_THRESHOLD = 10;

  function isTouch() {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }

  function findTitled(target) {
    var el = target;
    while (el && el !== document.body && el !== document.documentElement) {
      if (el.getAttribute && el.getAttribute('title')) return el;
      if (el._savedTitle) return el;
      el = el.parentElement;
    }
    return null;
  }

  function dismiss() {
    if (activeTooltip) {
      activeTooltip.remove();
      activeTooltip = null;
    }
    if (activeElement && activeElement._savedTitle) {
      activeElement.setAttribute('title', activeElement._savedTitle);
      delete activeElement._savedTitle;
      activeElement = null;
    }
  }

  function showTooltip(el) {
    dismiss();
    var text = el.getAttribute('title');
    if (!text || !text.trim()) return;

    el._savedTitle = text;
    el.removeAttribute('title');
    activeElement = el;

    var tip = document.createElement('div');
    tip.className = 'touch-tooltip-popup';
    tip.setAttribute('role', 'tooltip');
    tip.textContent = text;
    document.body.appendChild(tip);

    var rect = el.getBoundingClientRect();
    var tipW = tip.offsetWidth;
    var tipH = tip.offsetHeight;

    var left = rect.left + rect.width / 2 - tipW / 2;
    var top = rect.top - tipH - 8;

    if (top < 4) {
      top = rect.bottom + 8;
      tip.classList.add('touch-tooltip-below');
    }
    if (left < 4) left = 4;
    if (left + tipW > window.innerWidth - 4) left = window.innerWidth - tipW - 4;

    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
    requestAnimationFrame(function() {
      tip.classList.add('touch-tooltip-visible');
    });
    activeTooltip = tip;

    setTimeout(function() {
      if (activeTooltip === tip) dismiss();
    }, AUTO_DISMISS_MS);
  }

  function cancelPress() {
    if (pressTimer) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
  }

  document.addEventListener('touchstart', function(e) {
    if (activeTooltip) {
      var tipTouched = activeTooltip.contains(e.touches[0].target);
      if (!tipTouched) dismiss();
      return;
    }

    var touch = e.touches[0];
    startX = touch.clientX;
    startY = touch.clientY;

    var el = findTitled(touch.target);
    if (!el) return;

    cancelPress();
    pressTimer = setTimeout(function() {
      pressTimer = null;
      suppressClick = true;
      showTooltip(el);
    }, LONG_PRESS_MS);
  }, { passive: true });

  document.addEventListener('touchmove', function(e) {
    if (!pressTimer) return;
    var touch = e.touches[0];
    var dx = touch.clientX - startX;
    var dy = touch.clientY - startY;
    if (dx * dx + dy * dy > MOVE_THRESHOLD * MOVE_THRESHOLD) {
      cancelPress();
    }
  }, { passive: true });

  document.addEventListener('touchend', function() {
    cancelPress();
    if (suppressClick) {
      setTimeout(function() { suppressClick = false; }, 100);
    }
  }, { passive: true });

  document.addEventListener('click', function(e) {
    if (suppressClick) {
      e.preventDefault();
      e.stopPropagation();
      suppressClick = false;
    }
  }, true);

  if (isTouch()) {
    document.documentElement.classList.add('touch-device');
  }

  window.matchMedia('(pointer: coarse)').addEventListener('change', function(e) {
    if (e.matches) document.documentElement.classList.add('touch-device');
    else document.documentElement.classList.remove('touch-device');
  });

  window.addEventListener('resize', dismiss);
  window.addEventListener('scroll', dismiss, true);
})();
