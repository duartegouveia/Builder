/**
 * @file client/src/ui/demo-mode.js — Resilient declarative demo (ghost cursor).
 *
 * The demo is purely illustrative ("Show me"): it reads the action's declarative
 * Guide descriptor (`guide.demo.steps`) and walks a ghost cursor over real DOM
 * targets, waiting for each target to exist before pointing/clicking. Targets
 * that never appear are logged and skipped — the demo degrades gracefully instead
 * of throwing. It never dispatches real DOM events, so it cannot trigger the
 * milestone detector; actual completion happens when the user performs the action
 * and the detector in lesson-panel.js fires.
 *
 * No `new Function`, no `window.__lessonDemo` string execution, no window globals.
 */

let _deps = {};
let _demoActive = false;
let _cursorX = 0;
let _cursorY = 0;

export function setDemoModeDeps(deps) {
  _deps = deps || {};
}

function t(k) { return (window.t || function(x) { return x; })(k); }

export function isDemoActive() {
  return _demoActive;
}

function getGuide(actionRow, actionCols) {
  const idx = actionCols['Guide'];
  if (idx == null) return null;
  const g = actionRow[idx];
  return (g && typeof g === 'object') ? g : null;
}

/**
 * Enters demo mode for a lesson action, reading its declarative Guide descriptor.
 * @param {Array} actionRow - the entity row for the action
 * @param {Object} actionCols - column-name → index map
 * @param {string} lessonId
 * @param {object} st - relation state
 */
export function enterDemoMode(actionRow, actionCols, lessonId, st, scoped) {
  if (scoped) return illustrate(scoped, actionRow[actionCols.ID]);
  if (_demoActive) return;
  const actionId = actionRow[actionCols['ID']];
  const guide = getGuide(actionRow, actionCols);
  const steps = (guide && guide.demo && Array.isArray(guide.demo.steps)) ? guide.demo.steps : [];
  const repeatable = !(guide && guide.demo && guide.demo.repeatable === false);

  _demoActive = true;
  runDemo(steps, actionId, lessonId, st, repeatable);
}

function blockInput(e) {
  if (_demoActive) {
    e.stopPropagation();
    e.preventDefault();
  }
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Polls for an element matching `selector`, resolving with it as soon as it
 * exists, or `null` after `timeoutMs`.
 */
function waitForElement(selector, timeoutMs) {
  return new Promise(resolve => {
    const existing = document.querySelector(selector);
    if (existing) { resolve(existing); return; }
    const start = Date.now();
    const iv = setInterval(() => {
      if (!_demoActive) { clearInterval(iv); resolve(null); return; }
      const el = document.querySelector(selector);
      if (el) { clearInterval(iv); resolve(el); }
      else if (Date.now() - start > timeoutMs) { clearInterval(iv); resolve(null); }
    }, 120);
  });
}

function createOverlayAndCursor() {
  const overlay = document.createElement('div');
  overlay.className = 'demo-overlay';
  overlay.dataset.testid = 'demo-overlay';

  const statusLabel = document.createElement('div');
  statusLabel.className = 'demo-status-label';
  statusLabel.textContent = t('relation.demo.in_progress');
  overlay.appendChild(statusLabel);

  const cursor = document.createElement('div');
  cursor.className = 'demo-cursor';
  cursor.innerHTML = '👆';
  overlay.appendChild(cursor);

  document.body.appendChild(overlay);
  document.addEventListener('keydown', blockInput, true);
  overlay.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); }, true);

  return { overlay: overlay, cursor: cursor };
}

async function animateCursorFromTo(cursor, startX, startY, endX, endY, durationMs) {
  if (!durationMs) durationMs = 1200;
  cursor.style.transition = 'none';
  cursor.style.left = startX + 'px';
  cursor.style.top = startY + 'px';
  cursor.style.transform = 'none';
  cursor.style.opacity = '1';

  await wait(80);

  cursor.style.transition = 'left ' + durationMs + 'ms ease-in-out, top ' + durationMs + 'ms ease-in-out';
  cursor.style.left = endX + 'px';
  cursor.style.top = endY + 'px';

  await wait(durationMs + 80);
  _cursorX = endX;
  _cursorY = endY;
}

async function simulateClickEffect(cursor) {
  cursor.style.transition = 'transform 0.15s ease-out';
  cursor.style.transform = 'scale(1.5)';
  await wait(150);
  cursor.style.transform = 'none';
  await wait(150);
}

function highlight(el) {
  const prev = el.style.outline;
  el.style.outline = '3px solid var(--accent, #3b82f6)';
  setTimeout(() => { el.style.outline = prev || ''; }, 1800);
}

async function runDemo(steps, actionId, lessonId, st, repeatable) {
  if (_deps.closeLessonPanel) _deps.closeLessonPanel();
  if (_deps.resetBaseContext) {
    try { _deps.resetBaseContext(); } catch (e) { console.warn('[lessons] demo base-context reset failed:', e); }
  }
  await wait(350);

  const oc = createOverlayAndCursor();
  const cursor = oc.cursor;
  _cursorX = window.innerWidth / 2;
  _cursorY = window.innerHeight / 2;

  let broken = 0;

  try {
    for (let i = 0; i < steps.length; i++) {
      if (!_demoActive) break;
      const step = steps[i];

      if (step.clickOutside) {
        const endX = Math.max(20, window.innerWidth - 80);
        const endY = Math.max(20, window.innerHeight - 80);
        await animateCursorFromTo(cursor, _cursorX, _cursorY, endX, endY, 900);
        await simulateClickEffect(cursor);
        continue;
      }

      if (!step.target) continue;

      const el = await waitForElement(step.target, 4000);
      if (!el) {
        broken++;
        console.warn('[lessons] demo step target not found, skipping:', step.target, '(action', actionId + ')');
        continue;
      }

      try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      await wait(350);
      if (!_demoActive) break;

      const r = el.getBoundingClientRect();
      const endX = r.left + r.width / 2 - 16;
      const endY = r.top + r.height / 2 - 4;
      await animateCursorFromTo(cursor, _cursorX, _cursorY, endX, endY, 1100);
      await simulateClickEffect(cursor);
      if (step.click) highlight(el);
    }
  } catch (err) {
    console.error('[lessons] demo error:', err);
  }

  exitDemoMode();

  if (broken > 0 && _deps.showToast) {
    _deps.showToast(t('relation.demo.steps_skipped'), 'warning', 3500);
  } else if (steps.length === 0 && _deps.showToast) {
    _deps.showToast(t('relation.demo.no_visual'), 'info', 3000);
  }

  showYourTurnPrompt(actionId, lessonId, st, repeatable, steps);
}

function showYourTurnPrompt(actionId, lessonId, st, repeatable, steps) {
  const existing = document.querySelector('.demo-your-turn');
  if (existing) existing.remove();

  const prompt = document.createElement('div');
  prompt.className = 'demo-your-turn';
  prompt.dataset.testid = 'demo-your-turn';

  let btns = '';
  if (repeatable && steps.length > 0) {
    btns += '<button class="demo-repeat-btn" data-testid="demo-repeat">' + t('relation.demo.repeat') + '</button>';
  }
  btns += '<button class="demo-continue-btn" data-testid="demo-continue">OK</button>';

  prompt.innerHTML =
    '<div class="demo-your-turn-content">' +
    '<p>' + t('relation.demo.your_turn') + '</p>' +
    '<div class="demo-your-turn-buttons">' + btns + '</div>' +
    '</div>';

  document.body.appendChild(prompt);

  const repeatBtn = prompt.querySelector('.demo-repeat-btn');
  if (repeatBtn) {
    repeatBtn.addEventListener('click', () => {
      prompt.remove();
      if (_demoActive) return;
      _demoActive = true;
      runDemo(steps, actionId, lessonId, st, repeatable);
    });
  }

  prompt.querySelector('.demo-continue-btn').addEventListener('click', () => {
    prompt.remove();
    if (_deps.reopenLessonPanel) {
      _deps.reopenLessonPanel(lessonId, st);
    } else if (_deps.showLessonPanel) {
      _deps.showLessonPanel(st);
    }
  });
}

export function exitDemoMode() {
  _demoActive = false;
  document.removeEventListener('keydown', blockInput, true);

  const overlay = document.querySelector('.demo-overlay');
  if (overlay) overlay.remove();
}

// The guided panel stays mounted. Only decorate the target; never invoke it.
function illustrate({ root, target, finish, missing }, id) {
  _demoActive = true;
  const cue = document.createElement('div');
  cue.className = 'lesson-cue';
  cue.textContent =
    { '-55': 'Esc → ×', '-56': 'Tab / →   1 → 2', '-59': '↑ ↓ → —', '-25': 'Sol → 3' }[id] || '☞';
  document.body.appendChild(cue);
  const rect = target.getBoundingClientRect();
  cue.style.top = Math.max(0, rect.top - 40) + 'px';
  cue.style.left = Math.max(0, Math.min(rect.left, window.innerWidth - cue.offsetWidth)) + 'px';
  target.classList.add('lesson-focus-target');
  const cancel = () => {
    clearTimeout(timer);
    target.classList.remove('lesson-focus-target');
    cue.remove();
    _demoActive = false;
  };
  const timer = setTimeout(() => {
    cancel();
    if (!root.contains(target) || !target.isConnected) missing();
    else finish();
  }, 1800);
  return cancel;
}
