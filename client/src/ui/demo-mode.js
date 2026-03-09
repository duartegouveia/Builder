let _deps = {};
let _demoActive = false;
let _savedState = null;

export function setDemoModeDeps(deps) {
  _deps = deps;
  window.__lessonDemo = {
    wait: wait,
    animateCursorFromTo: animateCursorFromTo,
    simulateClickEffect: simulateClickEffect,
    showInteractivePrompt: showInteractivePrompt,
    exitDemoMode: exitDemoMode,
    createOverlayAndCursor: createOverlayAndCursor,
    closeLessonPanel: function() { if (_deps.closeLessonPanel) _deps.closeLessonPanel(); },
    showLessonPanel: function(st) { if (_deps.showLessonPanel) _deps.showLessonPanel(st); },
    showToast: function(msg, type, dur) { if (_deps.showToast) _deps.showToast(msg, type, dur); },
    markActionCompleted: function(actionId) { if (_deps.markActionCompleted) _deps.markActionCompleted(actionId); },
    completeActionFlow: function(actionId, lessonId, st) { if (_deps.completeActionFlow) _deps.completeActionFlow(actionId, lessonId, st); },
    executeSetupCode: null
  };
}

function t(k) { return (window.t || function(x) { return x; })(k); }

export function isDemoActive() {
  return _demoActive;
}

export function enterDemoMode(actionRow, actionCols, lessonId, st) {
  if (_demoActive) return;
  _demoActive = true;

  const setupCodeIdx = actionCols['SetupCode'];
  const demoCodeIdx = actionCols['DemoCode'];
  const teardownCodeIdx = actionCols['TeardownCode'];
  const actionIdIdx = actionCols['ID'];

  const setupCode = actionRow[setupCodeIdx] || '';
  const demoCode = actionRow[demoCodeIdx] || '';
  const teardownCode = actionRow[teardownCodeIdx] || '';
  const actionId = actionRow[actionIdIdx];

  const isInteractive = demoCode.trimStart().startsWith('//INTERACTIVE');

  if (isInteractive) {
    runInteractiveDemoSequence(setupCode, demoCode, teardownCode, actionId, lessonId, st);
  } else {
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

    runDemoSequence(setupCode, demoCode, teardownCode, actionId, lessonId, overlay, cursor, statusLabel, st);
  }
}

function blockInput(e) {
  if (_demoActive) {
    e.stopPropagation();
    e.preventDefault();
  }
}

async function runInteractiveDemoSequence(setupCode, demoCode, teardownCode, actionId, lessonId, st) {
  try {
    if (teardownCode) {
      await executeCode(teardownCode, st);
    }

    if (window.__lessonDemo) {
      window.__lessonDemo.executeSetupCode = async function() {
        if (setupCode) await executeCode(setupCode, st);
      };
    }

    if (demoCode) {
      await executeCode(demoCode, st);
    }
  } catch (err) {
    console.error('Interactive demo mode error:', err);
    exitDemoMode();
  }
}

async function runDemoSequence(setupCode, demoCode, teardownCode, actionId, lessonId, overlay, cursor, statusLabel, st) {
  try {
    if (setupCode) {
      await executeCode(setupCode, st);
    }

    await animateCursor(cursor, overlay);

    if (demoCode) {
      await executeCode(demoCode, st);
    }

    await wait(5000);

    if (teardownCode) {
      await executeCode(teardownCode, st);
    }
  } catch (err) {
    console.error('Demo mode error:', err);
  }

  if (_deps.markActionCompleted) {
    _deps.markActionCompleted(actionId);
  }

  exitDemoMode();
  showYourTurnPrompt(actionId, lessonId, st);
}

async function executeCode(code, st) {
  try {
    const fn = new Function('st', 'document', 'window', 'return (async () => {\n' + code + '\n})()');
    await fn(st, document, window);
  } catch (err) {
    console.error('Demo code execution error:', err);
  }
}

async function animateCursor(cursor, overlay) {
  cursor.style.opacity = '1';
  cursor.style.left = '50%';
  cursor.style.top = '50%';

  await wait(300);

  cursor.style.transition = 'all 1s ease-in-out';
  cursor.style.left = '45%';
  cursor.style.top = '45%';

  await wait(1000);
  cursor.style.opacity = '0';
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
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

async function animateCursorFromTo(cursor, overlay, startX, startY, endX, endY, durationMs) {
  if (!durationMs) durationMs = 1500;
  cursor.style.transition = 'none';
  cursor.style.left = startX + 'px';
  cursor.style.top = startY + 'px';
  cursor.style.transform = 'translate(-50%, -50%)';
  cursor.style.opacity = '1';

  await wait(100);

  cursor.style.transition = 'left ' + durationMs + 'ms ease-in-out, top ' + durationMs + 'ms ease-in-out';
  cursor.style.left = endX + 'px';
  cursor.style.top = endY + 'px';

  await wait(durationMs + 100);
}

async function simulateClickEffect(cursor) {
  cursor.style.transition = 'transform 0.15s ease-out';
  cursor.style.transform = 'translate(-50%, -50%) scale(1.5)';
  await wait(150);
  cursor.style.transform = 'translate(-50%, -50%) scale(1)';
  await wait(150);
}

function showInteractivePrompt(onRepeatFn, onYourTurnFn) {
  var existing = document.querySelector('.demo-overlay');
  if (existing) existing.remove();
  document.removeEventListener('keydown', blockInput, true);

  var prompt = document.createElement('div');
  prompt.className = 'demo-your-turn';
  prompt.dataset.testid = 'demo-your-turn';

  prompt.innerHTML =
    '<div class="demo-your-turn-content">' +
    '<p>' + t('relation.demo.your_turn') + '</p>' +
    '<div class="demo-your-turn-buttons">' +
    '<button class="demo-repeat-btn" data-testid="demo-repeat">' + t('relation.demo.repeat') + '</button>' +
    '<button class="demo-continue-btn" data-testid="demo-continue">' + t('relation.demo.your_turn') + '</button>' +
    '</div>' +
    '</div>';

  document.body.appendChild(prompt);

  prompt.querySelector('.demo-repeat-btn').addEventListener('click', async function() {
    prompt.remove();
    if (onRepeatFn) {
      await onRepeatFn();
      showInteractivePrompt(onRepeatFn, onYourTurnFn);
    }
  });

  prompt.querySelector('.demo-continue-btn').addEventListener('click', async function() {
    prompt.remove();
    if (onYourTurnFn) {
      await onYourTurnFn();
    }
  });
}

function showYourTurnPrompt(actionId, lessonId, st) {
  const prompt = document.createElement('div');
  prompt.className = 'demo-your-turn';
  prompt.dataset.testid = 'demo-your-turn';

  prompt.innerHTML =
    '<div class="demo-your-turn-content">' +
    '<p>' + t('relation.demo.your_turn') + '</p>' +
    '<div class="demo-your-turn-buttons">' +
    '<button class="demo-repeat-btn" data-testid="demo-repeat">' + t('relation.demo.repeat') + '</button>' +
    '<button class="demo-continue-btn" data-testid="demo-continue">OK</button>' +
    '</div>' +
    '</div>';

  document.body.appendChild(prompt);

  prompt.querySelector('.demo-continue-btn').addEventListener('click', () => {
    prompt.remove();
    if (_deps.refreshLessonPanel) {
      _deps.refreshLessonPanel(st);
    }
  });

  prompt.querySelector('.demo-repeat-btn').addEventListener('click', () => {
    prompt.remove();
  });
}

export function exitDemoMode() {
  _demoActive = false;
  document.removeEventListener('keydown', blockInput, true);

  const overlay = document.querySelector('.demo-overlay');
  if (overlay) overlay.remove();

  const prompt = document.querySelector('.demo-your-turn');
  if (prompt) prompt.remove();
}
