let _deps = {};
let _demoActive = false;
let _savedState = null;

export function setDemoModeDeps(deps) {
  _deps = deps;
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

function blockInput(e) {
  if (_demoActive) {
    e.stopPropagation();
    e.preventDefault();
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
    const fn = new Function('st', 'document', 'window', code);
    fn(st, document, window);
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
