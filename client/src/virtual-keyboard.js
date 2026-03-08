/**
 * @file virtual-keyboard.js
 * @description Unicode virtual keyboard with hierarchy browsing, transliteration, autocomplete,
 * and multi-script support. Provides a full-featured on-screen keyboard panel that can be
 * toggled via a floating button or Ctrl key. Supports:
 * - Unicode block browsing via a hierarchical tree (pageHierarchy)
 * - Multiple keyboard layouts (QWERTY, AZERTY, QWERTZ, Dvorak, Colemak, etc.)
 * - Shift state management (lowercase/uppercase/capslock) with physical key sync
 * - CJK romanization/composition input (Hiragana, Katakana, Hangul)
 * - Accented character variants and emoji skin tone modifiers
 * - Dictionary-based autocomplete (PT, EN, ES, FR, DE)
 * - Long-press for Unicode character info (codepoint, name, hex/decimal)
 * - External field integration (syncs with any focused input/textarea)
 * - Draggable toggle button and multiple panel positions (top/bottom/left/right/fullscreen)
 * - Physical keyboard input mapping for non-Latin scripts
 *
 * Architecture: Standalone module using vanilla JS DOM manipulation. Uses a module-level
 * `state` object for all mutable state. Communicates with the main app via `window.t()`
 * and `window.tf()` for translations. Initialized on DOMContentLoaded.
 *
 * Issues found during inspection:
 * 1. `renderRecentBlocks()` is dead code — targets #keyboard-recent which doesn't exist in the template
 * 2. `applyLayout()` appears unused — renderCharacterGrid() performs its own inline sorting
 * 3. `unicodeNames` cache object is declared but never used — getUnicodeName() doesn't cache results
 * 4. `getUnicodeName()` recreates large lookup tables (~270 lines) on every call — should be module-level constants
 * 5. `buildKeyMap()` is called on every keydown event in setupPhysicalKeyboardListener() — should be cached
 * 6. `formatLabel()` hardcodes Portuguese " e " — should be language-aware
 * 7. `setupControlKeyListener()` intercepts bare Ctrl key press which may conflict with browser shortcuts
 * 8. `buildHierarchyDOM()` has significant code duplication across three branch cases
 * 9. `renderKeyboard()` uses a very large HTML template string — could be split into sub-components
 * 10. `attachEventListeners()` is ~300 lines with many different concerns — could be split into logical groups
 * 11. `isLetter()` heuristic fails for scripts without case distinction (CJK, Hebrew, Arabic, etc.)
 * 12. `isDigit()` only matches ASCII digits, not digits from other scripts
 */
import { unicodeBlocks, pageHierarchy, transliterations, accentedVariants, keyboardLayouts, keyboardRows, getBlockCharacters, getTransliteration } from './unicode-data.js';
let dictionaries = null;

const state = {
  currentBlock: 'Basic Latin',
  currentLayout: 'qwerty', // Default layout is QWERTY for Latin
  recentBlocks: ['Basic Latin'], // Pre-populate with Latin
  maxRecent: 6,
  output: '',
  longPressTimer: null,
  longPressDelay: 500,
  longPressTriggered: false, // Flag to prevent click after long-press
  shiftState: 'lowercase', // 'lowercase', 'uppercase', 'capslock'
  hierarchyCollapsed: true, // Start collapsed, show hierarchy when user clicks Browse
  compositionInput: '', // For CJK romanization input
  keyboardVisible: false, // Whether keyboard panel is visible (hidden by default)
  keyboardPosition: 'right', // 'bottom', 'top', 'left', 'right', 'fullscreen'
  floatingButtonPos: { x: null, y: null }, // Custom position for floating button
  activeExternalField: null, // Reference to external input/textarea being edited
  isMultilineField: false, // true for textarea, false for input[type=text]
  externalCursorPos: 0, // Cursor position from external field
  blockLayouts: { 'Basic Latin': 'qwerty' }, // Layout preferences per block
  hasPhysicalKeyboard: true, // Detected device type (desktop/laptop has keyboard)
  popupOriginalChar: null, // Original character that opened the variants popup
  dictionaryLanguage: 'none', // Autocomplete dictionary language
  physicalShiftPressed: false // Physical Shift key is being held down
};

/**
 * Translates a key using the global translation function.
 * Falls back to `fallback` or the raw key if `window.t` is unavailable.
 * Pattern: thin wrapper around `window.t()` for use outside the main relation-builder context.
 * @param {string} key - Translation key (e.g., 'keyboard.toggle')
 * @param {string} [fallback] - Fallback text if translation is unavailable
 * @returns {string} Translated string or fallback
 */
function kt(key, fallback) {
  return window.t ? window.t(key) : (fallback || key);
}

/**
 * Translates a key with variable interpolation using the global `window.tf` function.
 * Falls back to `fallback` or the raw key if `window.tf` is unavailable.
 * @param {string} key - Translation key
 * @param {Object} vars - Variables to interpolate into the translated string
 * @param {string} [fallback] - Fallback text if translation is unavailable
 * @returns {string} Translated and interpolated string or fallback
 */
function ktf(key, vars, fallback) {
  return window.tf ? window.tf(key, vars) : (fallback || key);
}

// Unicode character names cache
const unicodeNames = {};

/**
 * Checks if an element is a valid text field that the virtual keyboard can target.
 * Accepts TEXTAREA and INPUT elements with text-compatible types (text, search, email, tel, url, or empty).
 * Used to determine whether to show the floating keyboard toggle button.
 * @param {HTMLElement|null} el - DOM element to check
 * @returns {boolean} True if the element is a valid text input target
 */
function isValidTextField(el) {
  if (!el) return false;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName === 'INPUT') {
    const validTypes = ['text', 'search', 'email', 'tel', 'url', ''];
    return validTypes.includes(el.type);
  }
  return false;
}

// Blocks that support composition (romanization to character)
const COMPOSITION_BLOCKS = [
  'Hiragana', 'Katakana', 'Katakana Phonetic Extensions',
  'Hangul Compatibility Jamo'
];

// Shift state icons
const SHIFT_ICONS = {
  lowercase: '⇧',
  uppercase: '⬆',
  capslock: '⇪'
};

// Skin tone modifiers for emoji
const SKIN_TONES = [
  { code: 0x1F3FB, name: 'light', char: '\u{1F3FB}' },
  { code: 0x1F3FC, name: 'medium-light', char: '\u{1F3FC}' },
  { code: 0x1F3FD, name: 'medium', char: '\u{1F3FD}' },
  { code: 0x1F3FE, name: 'medium-dark', char: '\u{1F3FE}' },
  { code: 0x1F3FF, name: 'dark', char: '\u{1F3FF}' }
];

// Emoji codepoint ranges that support skin tone modifiers
// Includes hand gestures, people, and body parts
const SKIN_TONE_EMOJI_RANGES = [
  // Hand gestures
  [0x1F44A, 0x1F44D], // 👊-👍 fist bump to thumbs up
  [0x1F44E, 0x1F44F], // 👎-👏 thumbs down, clapping
  [0x1F450, 0x1F450], // 👐 open hands
  [0x1F4AA, 0x1F4AA], // 💪 flexed biceps
  [0x1F590, 0x1F590], // 🖐 raised hand with fingers splayed
  [0x1F595, 0x1F596], // 🖕-🖖 middle finger, vulcan salute
  [0x1F918, 0x1F91F], // 🤘-🤟 various hand signs
  [0x1F926, 0x1F926], // 🤦 facepalm
  [0x1F930, 0x1F939], // 🤰-🤹 pregnant to juggling
  [0x1F9B5, 0x1F9B6], // 🦵-🦶 leg, foot
  [0x1F9BB, 0x1F9BB], // 🦻 ear with hearing aid
  [0x1F9D1, 0x1F9DD], // 🧑-🧝 person to elf
  // Pointing fingers
  [0x261D, 0x261D],   // ☝ index pointing up
  [0x270A, 0x270D],   // ✊-✍ fist to writing hand
  // People
  [0x1F466, 0x1F469], // 👦-👩 boy to woman
  [0x1F46E, 0x1F46E], // 👮 police officer
  [0x1F470, 0x1F478], // 👰-👸 bride to princess
  [0x1F47C, 0x1F47C], // 👼 baby angel
  [0x1F481, 0x1F487], // 💁-💇 person tipping hand to person getting haircut
  [0x1F574, 0x1F575], // 🕴-🕵 man in suit, detective
  [0x1F57A, 0x1F57A], // 🕺 man dancing
  [0x1F645, 0x1F647], // 🙅-🙇 gestures
  [0x1F64B, 0x1F64F], // 🙋-🙏 raising hand to person with folded hands
];

/**
 * Checks if an emoji codepoint supports skin tone modifiers.
 * Tests against predefined ranges of hand gestures, people, and body parts.
 * @param {number} codePoint - Unicode codepoint to check
 * @returns {boolean} True if the emoji supports skin tone variants
 */
function supportsSkinTone(codePoint) {
  return SKIN_TONE_EMOJI_RANGES.some(([start, end]) => 
    codePoint >= start && codePoint <= end
  );
}

// Symbol ordering by frequency (most common first)
const SYMBOL_ORDER = [
  // Punctuation
  '.', ',', '!', '?', ':', ';', '-', '\'', '"',
  // Parentheses and quotes
  '(', ')', '[', ']', '{', '}', '<', '>',
  // Math operators
  '+', '=', '*', '/', '%', '^',
  // Currency
  '$', '€', '£', '¥', '¢',
  // Special
  '@', '#', '&', '_', '|', '\\', '~', '`',
  // Other
  '©', '®', '™', '°', '§', '¶', '†', '‡'
];

/**
 * Checks if a character is a letter by testing whether it has distinct uppercase/lowercase forms.
 * Note: This heuristic fails for some scripts (e.g., CJK) where characters have no case distinction.
 * @param {string} char - Single character to test
 * @returns {boolean} True if the character has case variants
 */
function isLetter(char) {
  return char.toLowerCase() !== char.toUpperCase();
}

/**
 * Checks if a character is an ASCII digit (0-9).
 * Does not match digits from other scripts (e.g., Arabic-Indic digits).
 * @param {string} char - Single character to test
 * @returns {boolean} True if the character is an ASCII digit
 */
function isDigit(char) {
  return /^[0-9]$/.test(char);
}

/**
 * Checks if a character is a symbol (not a letter, digit, space, or whitespace).
 * Catch-all classification for punctuation, currency signs, math operators, etc.
 * @param {string} char - Single character to test
 * @returns {boolean} True if the character is a symbol
 */
function isSymbol(char) {
  return !isLetter(char) && !isDigit(char) && char !== ' ' && char.trim() !== '';
}

/**
 * Returns a sort index for a symbol based on frequency of use.
 * Common symbols (period, comma, etc.) get low indices; unknown symbols sort by codepoint after all known ones.
 * @param {string} char - Symbol character
 * @returns {number} Sort order index (lower = more common)
 */
function getSymbolOrder(char) {
  const idx = SYMBOL_ORDER.indexOf(char);
  return idx >= 0 ? idx : SYMBOL_ORDER.length + char.charCodeAt(0);
}

document.addEventListener('DOMContentLoaded', init);

/**
 * Detects whether the device likely has a physical keyboard.
 * Uses heuristics: touch-only capability and screen width < 768px suggest no physical keyboard.
 * Issue: This is a best-guess heuristic — tablets with external keyboards or desktop touchscreens
 * may be misclassified. Consider using `navigator.keyboard` API where available.
 * @returns {boolean} True if a physical keyboard is likely present
 */
function detectPhysicalKeyboard() {
  // Check for touch-only devices
  const isTouchOnly = navigator.maxTouchPoints > 0 && 
                      !window.matchMedia('(hover: hover)').matches;
  
  // Check screen width (mobile devices typically < 768px)
  const isSmallScreen = window.innerWidth < 768;
  
  // If it's a touch-only device OR a small screen, likely no physical keyboard
  // Otherwise, assume it's a desktop/laptop with keyboard
  return !isTouchOnly && !isSmallScreen;
}

/**
 * Initializes the virtual keyboard module.
 * Detects device type, renders the keyboard UI, attaches event listeners,
 * sets up external field tracking, and configures keyboard shortcuts (Ctrl toggle, Shift/CapsLock sync).
 * Automatically shows keyboard if the page is the standalone keyboard page.
 */
function init() {
  state.hasPhysicalKeyboard = detectPhysicalKeyboard();
  var isStandalone = window.location.pathname.indexOf('keyboard') !== -1;
  if (isStandalone) {
    state.keyboardVisible = true;
    ensureDictionaries();
  }
  renderKeyboard();
  attachEventListeners();
  setupExternalFieldTracking();
  setupControlKeyListener();
  setupPhysicalKeyboardListener();
  setupPhysicalShiftListener();
  updateFloatingButtonVisibility();
}

/**
 * Renders the entire keyboard UI into the #keyboard-container element.
 * Builds the panel with: toggle button, header with position controls, output field with autocomplete,
 * control buttons (backspace, delete, enter, copy, clear, end), hierarchy browser,
 * shift control, layout selector, dictionary selector, composition area, character grid, and variants popup.
 * Also initializes position button states and calls sub-renderers for output, hierarchy, composition, layout, and grid.
 * Issue: Large monolithic HTML template string — could benefit from being split into sub-components.
 */
function renderKeyboard() {
  const container = document.getElementById('keyboard-container');
  if (!container) return;
  
  var isStandalone = window.location.pathname.indexOf('keyboard') !== -1;
  var inlineClass = isStandalone ? ' keyboard-panel-inline' : '';
  
  container.innerHTML = `
    <button id="keyboard-toggle-btn" class="keyboard-toggle-btn" style="display: none;" title="${kt('keyboard.toggle', 'Toggle virtual keyboard')}"><span class="keyboard-toggle-icon">⌨</span><span class="keyboard-toggle-ctrl"></span></button>
    
    <div id="keyboard-panel" class="keyboard-panel keyboard-position-${state.keyboardPosition}${inlineClass}${state.keyboardVisible ? '' : ' keyboard-panel-hidden'}">
      <div class="keyboard-panel-header">
        <span class="keyboard-panel-title">${kt('keyboard.title', 'Virtual Keyboard')}</span>
        <div class="keyboard-position-controls">
          <button id="pos-top" class="btn btn-xs btn-outline" title="${kt('keyboard.pos_top', 'Top')}">↑</button>
          <button id="pos-bottom" class="btn btn-xs btn-outline" title="${kt('keyboard.pos_bottom', 'Bottom')}">↓</button>
          <button id="pos-left" class="btn btn-xs btn-outline" title="${kt('keyboard.pos_left', 'Left 1/3')}">←</button>
          <button id="pos-right" class="btn btn-xs btn-outline" title="${kt('keyboard.pos_right', 'Right 1/3')}">→</button>
          <button id="pos-fullscreen" class="btn btn-xs btn-outline" title="${kt('keyboard.pos_fullscreen', 'Fullscreen')}">⛶</button>
          <button id="keyboard-close-btn" class="btn btn-xs btn-outline" title="${kt('keyboard.close', 'Close')}">✕</button>
        </div>
      </div>
      
      <div class="keyboard-wrapper">
        <div class="keyboard-output-section">
          <div class="keyboard-output-container">
            <div id="keyboard-output-wrapper"></div>
            <div class="keyboard-autocomplete" id="keyboard-autocomplete"></div>
          </div>
        </div>
        
        <div class="keyboard-controls-unified">
          <div class="keyboard-controls-left">
            <button id="btn-backspace" class="btn btn-sm btn-outline" title="${kt('keyboard.backspace', 'Backspace')}">⌫</button>
            <button id="btn-delete" class="btn btn-sm btn-outline" title="${kt('keyboard.delete', 'Delete')}">${kt('keyboard.delete_label', 'Del')}</button>
            <button id="btn-enter" class="btn btn-sm btn-outline" title="${kt('keyboard.newline', 'New line')}">↵</button>
            <button id="btn-copy-output" class="btn btn-sm btn-outline" title="${kt('keyboard.copy_tooltip', 'Copy to clipboard')}">${kt('keyboard.copy_label', 'Copy')}</button>
            <button id="btn-clear-output" class="btn btn-sm btn-outline" title="${kt('keyboard.clear_tooltip', 'Clear output')}">${kt('keyboard.clear_label', 'Clear')}</button>
            <button id="btn-end" class="btn btn-sm btn-primary" title="${kt('keyboard.end_tooltip', 'Finish and send to input')}">${kt('keyboard.end_label', 'End')}</button>
          </div>
          <div class="keyboard-controls-right">
            <button id="hierarchy-expand-btn" class="btn btn-sm btn-outline hierarchy-expand-btn" title="${kt('keyboard.browse_languages', 'Browse all languages')}">☰</button>
            <div id="hierarchy-popup" class="hierarchy-popup" style="display: none;"></div>
            <div class="keyboard-shift-control">
              <button id="shift-button" class="btn btn-outline shift-btn" title="${kt('keyboard.shift_tooltip', 'Shift: lowercase / uppercase / caps lock')}">
                <span id="shift-icon">⇧</span>
              </button>
              <span id="shift-label" class="shift-label">${kt('keyboard.shift_lowercase', 'minúscula')}</span>
            </div>
            <div class="keyboard-layout-selector">
              <select id="layout-select" class="keyboard-select">
                <optgroup label="${kt('keyboard.layout_classics', 'Classic')}">
                  <option value="qwerty">QWERTY</option>
                  <option value="azerty">AZERTY</option>
                  <option value="qwertz">QWERTZ</option>
                </optgroup>
                <optgroup label="${kt('keyboard.layout_national', 'National')}">
                  <option value="qwerty-pt">QWERTY PT</option>
                  <option value="abnt2">ABNT2</option>
                  <option value="bepo">BÉPO</option>
                </optgroup>
                <optgroup label="${kt('keyboard.layout_ergonomic', 'Ergonomic')}">
                  <option value="dvorak">Dvorak</option>
                  <option value="colemak">Colemak</option>
                  <option value="workman">Workman</option>
                </optgroup>
                <optgroup label="${kt('keyboard.layout_sorting', 'Sorting')}">
                  <option value="alphabetic" selected>${kt('keyboard.layout_alphabetic', 'Alphabetic')}</option>
                  <option value="unicode">Unicode</option>
                </optgroup>
              </select>
              <select id="dictionary-language" class="keyboard-select" title="${kt('keyboard.autocomplete_dict', 'Autocomplete dictionary')}">
                <option value="none">-</option>
                <option value="pt">PT</option>
                <option value="en">EN</option>
                <option value="es">ES</option>
                <option value="fr">FR</option>
                <option value="de">DE</option>
              </select>
            </div>
          </div>
        </div>
        
        <div class="keyboard-blocks-bar" id="keyboard-hierarchy"></div>
        
        <div class="keyboard-composition" id="keyboard-composition" style="display: none;">
          <label>${kt('keyboard.type_romanization', 'Type romanization:')}</label>
          <input type="text" id="composition-input" class="keyboard-input" placeholder="${kt('keyboard.composition_placeholder', 'e.g., ka, shi, tsu...')}" autocomplete="off">
          <div class="composition-matches" id="composition-matches"></div>
        </div>
        
        <div class="keyboard-grid-container">
          <div class="keyboard-grid" id="keyboard-grid"></div>
        </div>
        
        <div class="keyboard-variants-popup" id="variants-popup" style="display: none;"></div>
      </div>
    </div>
  `;
  
  renderOutputField();
  renderHierarchy();
  renderCompositionArea();
  updateLayoutOptions();
  renderCharacterGrid();
  updateEnterButtonVisibility();
  
  // Set initial active state for position button
  const activePos = state.keyboardPosition;
  ['top', 'bottom', 'left', 'right', 'fullscreen'].forEach(pos => {
    const btn = document.getElementById(`pos-${pos}`);
    if (btn) {
      btn.classList.toggle('btn-primary', pos === activePos);
      btn.classList.toggle('btn-outline', pos !== activePos);
    }
  });
}

/**
 * Renders the output field (textarea or single-line input) based on the external field type.
 * Adapts to `state.isMultilineField` — uses <textarea> for multiline fields, <input> for single-line.
 * Restores current output value and cursor position, and attaches an input listener for autocomplete.
 * Uses setTimeout(10ms) to ensure DOM is ready before focusing and setting cursor.
 */
function renderOutputField() {
  const wrapper = document.getElementById('keyboard-output-wrapper');
  if (!wrapper) return;
  
  const isMultiline = state.isMultilineField;
  const currentValue = state.output || '';
  
  if (isMultiline) {
    wrapper.innerHTML = `<textarea id="keyboard-output" class="keyboard-output" autocomplete="off" placeholder="${kt('keyboard.output_placeholder', 'Click characters to add them here...')}"></textarea>`;
  } else {
    wrapper.innerHTML = `<input type="text" id="keyboard-output" class="keyboard-output keyboard-output-single" autocomplete="off" placeholder="${kt('keyboard.output_placeholder', 'Click characters to add them here...')}">`;
  }
  
  const outputEl = document.getElementById('keyboard-output');
  if (outputEl) {
    outputEl.value = currentValue;
    // Focus and set cursor position after a short delay to ensure DOM is ready
    setTimeout(() => {
      outputEl.focus();
      outputEl.setSelectionRange(state.externalCursorPos, state.externalCursorPos);
    }, 10);
    outputEl.addEventListener('input', (e) => {
      state.output = e.target.value;
      // Update autocomplete suggestions when user types directly
      updateAutocomplete(e.target.value, e.target.selectionStart);
    });
  }
}

/**
 * Renders the Unicode block hierarchy navigation.
 * Displays a compact bar of recent blocks (with remove buttons), and optionally
 * a floating popup with the full hierarchical tree of all Unicode blocks.
 * The popup is shown/hidden based on `state.hierarchyCollapsed`.
 * Each recent block is clickable to switch to that block; the active block is highlighted.
 */
function renderHierarchy() {
  const container = document.getElementById('keyboard-hierarchy');
  const popup = document.getElementById('hierarchy-popup');
  if (!container) return;
  
  container.innerHTML = '';
  
  // Always show recent blocks in the compact section
  const compactNav = document.createElement('div');
  compactNav.className = 'hierarchy-compact';
  
  // Show all recent blocks, with CSS highlighting the current one
  state.recentBlocks.forEach(block => {
    const wrapper = document.createElement('span');
    wrapper.className = 'hierarchy-recent-item';
    
    const btn = document.createElement('button');
    const isActive = block === state.currentBlock;
    btn.className = 'btn btn-sm hierarchy-recent-btn' + (isActive ? ' active' : '');
    btn.dataset.block = block;
    btn.textContent = block;
    wrapper.appendChild(btn);
    
    const removeBtn = document.createElement('button');
    removeBtn.className = 'btn btn-xs hierarchy-recent-remove';
    removeBtn.dataset.block = block;
    removeBtn.textContent = '✕';
    removeBtn.title = kt('keyboard.remove_recent', 'Remove from recent');
    wrapper.appendChild(removeBtn);
    
    compactNav.appendChild(wrapper);
  });
  
  container.appendChild(compactNav);
  
  // Show/hide the floating hierarchy popup
  if (popup) {
    if (!state.hierarchyCollapsed) {
      // Render full hierarchy tree in popup
      popup.innerHTML = '';
      
      const header = document.createElement('div');
      header.className = 'hierarchy-popup-header';
      header.innerHTML = '<span>' + kt('keyboard.browse_blocks', 'Browse Unicode Blocks') + '</span><button id="hierarchy-close-btn" class="btn btn-xs btn-outline">✕</button>';
      popup.appendChild(header);
      
      const tree = document.createElement('div');
      tree.className = 'hierarchy-tree';
      buildHierarchyDOM(tree, pageHierarchy, '');
      popup.appendChild(tree);
      
      popup.style.display = 'block';
      positionHierarchyPopup(popup);
    } else {
      popup.style.display = 'none';
    }
  }
}

/**
 * Positions the hierarchy popup relative to the expand button (☰).
 * Tries to place it below the button; if insufficient space, places it above.
 * Clamps horizontally and vertically to stay within viewport bounds.
 * @param {HTMLElement} popup - The hierarchy popup element to position
 */
function positionHierarchyPopup(popup) {
  const expandBtn = document.getElementById('hierarchy-expand-btn');
  if (!expandBtn || !popup) return;
  
  const btnRect = expandBtn.getBoundingClientRect();
  const popupWidth = 320;
  const popupMaxHeight = window.innerHeight * 0.7; // 70% of viewport height
  
  // Try to position below the button first
  let top = btnRect.bottom + 5;
  let left = btnRect.left;
  
  // Ensure popup stays within viewport horizontally
  if (left + popupWidth > window.innerWidth - 10) {
    left = window.innerWidth - popupWidth - 10;
  }
  if (left < 10) left = 10;
  
  // Ensure popup stays within viewport vertically
  if (top + popupMaxHeight > window.innerHeight - 10) {
    // Position above the button instead
    top = btnRect.top - popupMaxHeight - 5;
    if (top < 10) top = 10;
  }
  
  popup.style.top = `${top}px`;
  popup.style.left = `${left}px`;
}

/**
 * Recursively builds the hierarchy tree DOM from the pageHierarchy data structure.
 * Handles three cases: leaf nodes (arrays of block names), single-child branches (flattened),
 * and regular branches (expandable tree nodes).
 * Each branch has an expand/collapse arrow and label; leaf blocks are clickable buttons.
 * Pattern: recursive DOM construction with expand/collapse state based on current block's path.
 * Issue: Significant code duplication between the three branch cases — the header+arrow+label+children
 * pattern is repeated three times and could be extracted into a helper.
 * @param {HTMLElement} parent - Parent DOM element to append children to
 * @param {Object} obj - Hierarchy object (nested objects with arrays as leaves)
 * @param {string} path - Dot-separated path for tracking expand/collapse state
 */
function buildHierarchyDOM(parent, obj, path) {
  for (const key in obj) {
    const value = obj[key];
    const currentPath = path ? `${path}.${key}` : key;
    const isExpanded = isPathExpanded(currentPath);
    
    if (Array.isArray(value)) {
      // Leaf node - list of blocks with expandable header
      const group = document.createElement('div');
      group.className = 'hierarchy-branch' + (isExpanded ? ' expanded' : '');
      group.dataset.path = currentPath;
      
      const header = document.createElement('div');
      header.className = 'hierarchy-header';
      header.dataset.path = currentPath;
      
      const arrow = document.createElement('span');
      arrow.className = 'hierarchy-arrow';
      arrow.textContent = isExpanded ? '▼' : '▶';
      header.appendChild(arrow);
      
      const label = document.createElement('span');
      label.className = 'hierarchy-label';
      label.textContent = formatLabel(key);
      header.appendChild(label);
      
      group.appendChild(header);
      
      const blocksDiv = document.createElement('div');
      blocksDiv.className = 'hierarchy-children hierarchy-blocks';
      if (!isExpanded) blocksDiv.style.display = 'none';
      
      value.forEach(block => {
        const isActive = block === state.currentBlock;
        const btn = document.createElement('button');
        btn.className = 'hierarchy-block' + (isActive ? ' active' : '');
        btn.dataset.block = block;
        btn.textContent = block;
        blocksDiv.appendChild(btn);
      });
      
      group.appendChild(blocksDiv);
      parent.appendChild(group);
    } else {
      // Check if this branch has only one child - if so, flatten it
      const childKeys = Object.keys(value);
      if (childKeys.length === 1 && !Array.isArray(value[childKeys[0]])) {
        // Flatten: skip this level and show child directly with combined label
        const childKey = childKeys[0];
        const childValue = value[childKey];
        const flattenedPath = `${currentPath}.${childKey}`;
        const combinedLabel = `${formatLabel(key)}`;
        
        // Recurse with child value but show under parent label
        const branch = document.createElement('div');
        branch.className = 'hierarchy-branch' + (isExpanded ? ' expanded' : '');
        branch.dataset.path = currentPath;
        
        const header = document.createElement('div');
        header.className = 'hierarchy-header';
        header.dataset.path = currentPath;
        
        const arrow = document.createElement('span');
        arrow.className = 'hierarchy-arrow';
        arrow.textContent = isExpanded ? '▼' : '▶';
        header.appendChild(arrow);
        
        const label = document.createElement('span');
        label.className = 'hierarchy-label';
        label.textContent = combinedLabel;
        header.appendChild(label);
        
        branch.appendChild(header);
        
        const children = document.createElement('div');
        children.className = 'hierarchy-children';
        if (!isExpanded) children.style.display = 'none';
        buildHierarchyDOM(children, childValue, flattenedPath);
        
        branch.appendChild(children);
        parent.appendChild(branch);
      } else {
        // Branch node - normal rendering
        const branch = document.createElement('div');
        branch.className = 'hierarchy-branch' + (isExpanded ? ' expanded' : '');
        branch.dataset.path = currentPath;
        
        const header = document.createElement('div');
        header.className = 'hierarchy-header';
        header.dataset.path = currentPath;
        
        const arrow = document.createElement('span');
        arrow.className = 'hierarchy-arrow';
        arrow.textContent = isExpanded ? '▼' : '▶';
        header.appendChild(arrow);
        
        const label = document.createElement('span');
        label.className = 'hierarchy-label';
        label.textContent = formatLabel(key);
        header.appendChild(label);
        
        branch.appendChild(header);
        
        const children = document.createElement('div');
        children.className = 'hierarchy-children';
        if (!isExpanded) children.style.display = 'none';
        buildHierarchyDOM(children, value, currentPath);
        
        branch.appendChild(children);
        parent.appendChild(branch);
      }
    }
  }
}

/**
 * Formats a hierarchy key into a human-readable label.
 * Replaces underscores with spaces, and inserts " e " (Portuguese "and") between
 * CamelCase transitions (e.g., "DiacriticosEFonetica" → "Diacriticos e Fonetica").
 * Issue: Hardcoded Portuguese " e " — should be language-aware or use a neutral separator.
 * @param {string} key - Raw hierarchy key name
 * @returns {string} Formatted label string
 */
function formatLabel(key) {
  // First replace underscores with spaces
  let result = key.replace(/_/g, ' ');
  // Insert " e " before any uppercase letter that follows a lowercase letter
  // This handles CamelCase like "DiacriticosEFonetica" → "Diacriticos e Fonetica"
  result = result.replace(/([a-z])([A-Z])/g, '$1 e $2');
  return result;
}

/**
 * Determines if a hierarchy path should be displayed as expanded.
 * A path is expanded if it is a prefix of the path to the currently selected block.
 * This auto-expands the tree to reveal the active block.
 * @param {string} path - Dot-separated hierarchy path to check
 * @returns {boolean} True if this path should be shown expanded
 */
function isPathExpanded(path) {
  // Expand path to current block
  const blockPath = findBlockPath(state.currentBlock);
  return blockPath && blockPath.startsWith(path);
}

/**
 * Finds the dot-separated path to a Unicode block name within the pageHierarchy tree.
 * Uses recursive depth-first search. Returns null if the block is not found.
 * @param {string} blockName - Name of the Unicode block to find
 * @returns {string|null} Dot-separated path to the block, or null if not found
 */
function findBlockPath(blockName) {
  function search(obj, path) {
    for (const key in obj) {
      const value = obj[key];
      const currentPath = path ? `${path}.${key}` : key;
      
      if (Array.isArray(value)) {
        if (value.includes(blockName)) {
          return currentPath;
        }
      } else {
        const result = search(value, currentPath);
        if (result) return result;
      }
    }
    return null;
  }
  return search(pageHierarchy, '');
}

// Breadcrumb removed per user request

/**
 * Shows or hides the composition (romanization) input area based on the current block.
 * Composition is enabled for CJK blocks (Hiragana, Katakana, Hangul) that support
 * romanization-to-character conversion. Restores composition input value and updates matches.
 */
function renderCompositionArea() {
  const container = document.getElementById('keyboard-composition');
  const input = document.getElementById('composition-input');
  if (!container) return;
  
  // Show composition area only for blocks that support it
  if (COMPOSITION_BLOCKS.includes(state.currentBlock)) {
    container.style.display = 'flex';
    if (input) {
      input.value = state.compositionInput;
    }
    updateCompositionMatches();
  } else {
    container.style.display = 'none';
  }
}

/**
 * Updates the composition matches display based on the current romanization input.
 * Searches the current block's transliterations for entries starting with the input text.
 * Sorts matches by transliteration length (shorter = more exact match) and displays up to 10.
 * Each match shows the character and its romanization.
 */
function updateCompositionMatches() {
  const container = document.getElementById('composition-matches');
  const input = state.compositionInput.toLowerCase().trim();
  if (!container) return;
  
  container.innerHTML = '';
  
  if (!input) return;
  
  // Get transliterations for current block
  const blockTranslit = transliterations[state.currentBlock];
  if (!blockTranslit) return;
  
  // Find all matching characters
  const matches = [];
  for (const [codePoint, translit] of Object.entries(blockTranslit)) {
    if (translit.toLowerCase().startsWith(input)) {
      const code = parseInt(codePoint);
      const char = String.fromCodePoint(code);
      matches.push({ code, char, translit });
    }
  }
  
  // Sort by transliteration length (shorter first = exact match first)
  matches.sort((a, b) => a.translit.length - b.translit.length);
  
  // Show up to 10 matches
  matches.slice(0, 10).forEach(({ code, char, translit }) => {
    const hexCode = code.toString(16).toUpperCase().padStart(4, '0');
    const btn = document.createElement('button');
    btn.className = 'composition-match';
    btn.dataset.char = char;
    btn.title = `U+${hexCode}`;
    
    const charSpan = document.createElement('span');
    charSpan.className = 'match-char';
    charSpan.textContent = char;
    btn.appendChild(charSpan);
    
    const translitSpan = document.createElement('span');
    translitSpan.className = 'match-translit';
    translitSpan.textContent = translit;
    btn.appendChild(translitSpan);
    
    container.appendChild(btn);
  });
}

/**
 * Renders the recent blocks bar showing previously visited Unicode blocks.
 * Displays a "Recent:" label followed by clickable block buttons, with the current block highlighted.
 * Note: This function targets #keyboard-recent which does not exist in the current renderKeyboard() template.
 * It appears to be unused/dead code, superseded by the hierarchy-compact section in renderHierarchy().
 */
function renderRecentBlocks() {
  const container = document.getElementById('keyboard-recent');
  if (!container) return;
  
  container.innerHTML = '';
  
  if (state.recentBlocks.length === 0) {
    return;
  }
  
  const label = document.createElement('span');
  label.className = 'recent-label';
  label.textContent = kt('keyboard.recent', 'Recent:');
  container.appendChild(label);
  
  state.recentBlocks.forEach(block => {
    const isActive = block === state.currentBlock;
    const btn = document.createElement('button');
    btn.className = 'recent-block' + (isActive ? ' active' : '');
    btn.dataset.block = block;
    btn.textContent = block;
    container.appendChild(btn);
  });
}

/**
 * Renders the character grid for the currently selected Unicode block.
 * Separates characters into letters, digits, and symbols, applying layout-specific ordering.
 * For Basic Latin with row-based layouts (QWERTY, etc.), renders characters in keyboard rows.
 * For non-Latin blocks, sorts by transliteration name alphabetically.
 * Handles shift state (uppercase/lowercase display), skin tone badges, variant count badges,
 * and truncation for blocks with >2000 characters.
 * Pattern: DOM-based construction (no innerHTML for character keys) for security.
 * Issue: Complex function (~280 lines) handling multiple layout modes — could be split into
 * separate rendering strategies for row-based vs grid-based layouts.
 */
function renderCharacterGrid() {
  const container = document.getElementById('keyboard-grid');
  if (!container) return;
  
  const block = unicodeBlocks[state.currentBlock];
  if (!block) {
    container.innerHTML = '<div class="keyboard-empty">' + kt('keyboard.block_not_found', 'Block not found') + '</div>';
    return;
  }
  
  const maxChars = 2000;
  let chars = getBlockCharacters(state.currentBlock, maxChars + 1);
  const totalChars = chars.length;
  const truncated = totalChars > maxChars;
  
  if (truncated) {
    chars = chars.slice(0, maxChars);
  }
  
  // Separate characters by type
  const letters = [];
  const digits = [];
  const symbols = [];
  
  chars.forEach(item => {
    if (isLetter(item.char)) {
      // Show only lowercase letters by default (will show uppercase version based on shift state)
      const lowerChar = item.char.toLowerCase();
      const upperChar = item.char.toUpperCase();
      // Add only if we haven't added this letter pair yet
      if (!letters.find(l => l.char.toLowerCase() === lowerChar)) {
        letters.push({ ...item, char: lowerChar, upperChar: upperChar });
      }
    } else if (isDigit(item.char)) {
      digits.push(item);
    } else if (isSymbol(item.char)) {
      symbols.push(item);
    }
  });
  
  // Apply layout ordering for letters (only for Basic Latin)
  if (state.currentBlock === 'Basic Latin' && state.currentLayout !== 'unicode') {
    const layout = keyboardLayouts[state.currentLayout];
    if (layout) {
      letters.sort((a, b) => {
        const aIdx = layout.indexOf(a.char.toLowerCase());
        const bIdx = layout.indexOf(b.char.toLowerCase());
        if (aIdx === -1 && bIdx === -1) return a.code - b.code;
        if (aIdx === -1) return 1;
        if (bIdx === -1) return -1;
        return aIdx - bIdx;
      });
    }
  } else if (state.currentBlock !== 'Basic Latin') {
    // For non-Latin blocks: sort by transliteration name
    // Characters with transliteration come first (alphabetically), then others by code
    letters.sort((a, b) => {
      const aTranslit = getTransliteration(state.currentBlock, a.code);
      const bTranslit = getTransliteration(state.currentBlock, b.code);
      
      // Both have transliteration: sort alphabetically by transliteration
      if (aTranslit && bTranslit) {
        return aTranslit.localeCompare(bTranslit);
      }
      // Only a has transliteration: a comes first
      if (aTranslit && !bTranslit) return -1;
      // Only b has transliteration: b comes first
      if (!aTranslit && bTranslit) return 1;
      // Neither has transliteration: sort by Unicode code
      return a.code - b.code;
    });
    
    // Also sort symbols: those with transliteration first
    symbols.sort((a, b) => {
      const aTranslit = getTransliteration(state.currentBlock, a.code);
      const bTranslit = getTransliteration(state.currentBlock, b.code);
      
      if (aTranslit && bTranslit) {
        return aTranslit.localeCompare(bTranslit);
      }
      if (aTranslit && !bTranslit) return -1;
      if (!aTranslit && bTranslit) return 1;
      return getSymbolOrder(a.char) - getSymbolOrder(b.char);
    });
    
    // Also sort digits: those with transliteration first
    digits.sort((a, b) => {
      const aTranslit = getTransliteration(state.currentBlock, a.code);
      const bTranslit = getTransliteration(state.currentBlock, b.code);
      
      if (aTranslit && bTranslit) {
        return aTranslit.localeCompare(bTranslit);
      }
      if (aTranslit && !bTranslit) return -1;
      if (!aTranslit && bTranslit) return 1;
      return a.code - b.code;
    });
  }
  
  // Sort symbols by frequency (only for Basic Latin)
  if (state.currentBlock === 'Basic Latin') {
    symbols.sort((a, b) => getSymbolOrder(a.char) - getSymbolOrder(b.char));
  }
  
  // Build grid using DOM for security
  container.innerHTML = '';
  
  // Helper to create a character key
  const createKey = (item, displayChar) => {
    const translit = getTransliteration(state.currentBlock, item.code);
    const baseChar = item.char;
    const hasVariants = accentedVariants[baseChar] && accentedVariants[baseChar].length > 0;
    const hasSkinTones = supportsSkinTone(item.code);
    const hexCode = item.code.toString(16).toUpperCase().padStart(4, '0');
    
    const btn = document.createElement('button');
    btn.className = 'keyboard-key has-popup';
    if (hasVariants) btn.classList.add('has-variants');
    if (hasSkinTones) btn.classList.add('has-skin-tones');
    btn.dataset.char = displayChar;
    btn.dataset.baseChar = baseChar;
    btn.dataset.code = item.code;
    btn.dataset.isLetter = isLetter(displayChar) ? 'true' : 'false';
    btn.title = `U+${hexCode}${translit ? ' (' + translit + ')' : ''}`;
    
    const charSpan = document.createElement('span');
    charSpan.className = 'key-char';
    charSpan.textContent = displayChar;
    btn.appendChild(charSpan);
    
    if (translit) {
      const translitSpan = document.createElement('span');
      translitSpan.className = 'key-translit';
      translitSpan.textContent = translit;
      btn.appendChild(translitSpan);
    }
    
    // Add alternatives count badge (variants + skin tones)
    const variantCount = hasVariants ? accentedVariants[baseChar].length : 0;
    const skinToneCount = hasSkinTones ? SKIN_TONES.length : 0;
    const totalAlternatives = variantCount + skinToneCount;
    
    if (totalAlternatives > 0) {
      const badge = document.createElement('span');
      badge.className = 'key-alternatives-badge';
      badge.textContent = totalAlternatives;
      btn.appendChild(badge);
    }
    
    return btn;
  };
  
  // Create sections wrapper for side-by-side layout when space allows
  const sectionsWrapper = document.createElement('div');
  sectionsWrapper.className = 'keyboard-sections';
  
  // Top row: letters and digits side by side
  const topRow = document.createElement('div');
  topRow.className = 'keyboard-top-row';
  
  // Add letters section
  if (letters.length > 0) {
    const lettersSection = document.createElement('div');
    lettersSection.className = 'keyboard-letters-section';
    
    const isUppercase = shouldShowUppercase();
    const rows = keyboardRows[state.currentLayout];
    
    // Use row-based layout for Basic Latin with row-supporting layouts
    if (state.currentBlock === 'Basic Latin' && rows) {
      // Create a map from letter/digit to item for quick lookup
      const charMap = {};
      letters.forEach(item => {
        charMap[item.char.toLowerCase()] = item;
      });
      // Also add digits to the map for layouts that include numbers
      digits.forEach(item => {
        charMap[item.char] = item;
      });
      
      // Track which digits are rendered in rows (to skip them in separate section)
      const digitsInRows = new Set();
      
      // Render each row
      rows.forEach((rowChars, rowIndex) => {
        const rowDiv = document.createElement('div');
        rowDiv.className = 'keyboard-row';
        
        rowChars.forEach(char => {
          const item = charMap[char];
          if (item) {
            // Check if this is a digit
            if (/^\d$/.test(char)) {
              digitsInRows.add(char);
              rowDiv.appendChild(createKey(item, item.char));
            } else {
              const displayChar = isUppercase ? item.upperChar : item.char;
              rowDiv.appendChild(createKey(item, displayChar));
            }
          }
        });
        
        lettersSection.appendChild(rowDiv);
      });
      
      // Store which digits were rendered for use later
      lettersSection.dataset.digitsInRows = JSON.stringify([...digitsInRows]);
    } else {
      // Default: render all letters in a grid
      const lettersGrid = document.createElement('div');
      lettersGrid.className = 'keyboard-grid-inner';
      letters.forEach(item => {
        const displayChar = isUppercase ? item.upperChar : item.char;
        lettersGrid.appendChild(createKey(item, displayChar));
      });
      lettersSection.appendChild(lettersGrid);
    }
    
    // Add space key at the bottom of letters section
    const spaceBtn = document.createElement('button');
    spaceBtn.className = 'keyboard-key keyboard-space-key';
    spaceBtn.dataset.char = ' ';
    spaceBtn.dataset.isLetter = 'false';
    spaceBtn.title = kt('keyboard.space', 'Space');
    
    const spaceLabel = document.createElement('span');
    spaceLabel.className = 'key-char';
    spaceLabel.textContent = '␣';
    spaceBtn.appendChild(spaceLabel);
    
    lettersSection.appendChild(spaceBtn);
    topRow.appendChild(lettersSection);
  }
  
  // Add digits section (only if digits weren't already rendered in rows)
  const lettersSectionEl = topRow.querySelector('.keyboard-letters-section');
  const digitsInRowsData = lettersSectionEl?.dataset?.digitsInRows;
  const digitsInRows = digitsInRowsData ? new Set(JSON.parse(digitsInRowsData)) : new Set();
  
  // Filter out digits that were already rendered in rows
  const remainingDigits = digits.filter(item => !digitsInRows.has(item.char));
  
  if (remainingDigits.length > 0) {
    const digitsSection = document.createElement('div');
    digitsSection.className = 'keyboard-digits-section';
    
    const digitsGrid = document.createElement('div');
    digitsGrid.className = 'keyboard-grid-inner';
    remainingDigits.forEach(item => {
      digitsGrid.appendChild(createKey(item, item.char));
    });
    digitsSection.appendChild(digitsGrid);
    
    topRow.appendChild(digitsSection);
  }
  
  sectionsWrapper.appendChild(topRow);
  
  // Bottom row: symbols
  if (symbols.length > 0) {
    const symbolsSection = document.createElement('div');
    symbolsSection.className = 'keyboard-symbols-section';
    
    const symbolsGrid = document.createElement('div');
    symbolsGrid.className = 'keyboard-grid-inner';
    symbols.forEach(item => {
      symbolsGrid.appendChild(createKey(item, item.char));
    });
    symbolsSection.appendChild(symbolsGrid);
    
    sectionsWrapper.appendChild(symbolsSection);
  }
  
  container.appendChild(sectionsWrapper);
  
  if (truncated) {
    const truncMsg = document.createElement('div');
    truncMsg.className = 'keyboard-truncated';
    truncMsg.textContent = ktf('keyboard.showing_first', {count: maxChars, total: block.end - block.start + 1}, 'Showing first ' + maxChars + ' of ' + (block.end - block.start + 1) + '+ characters');
    container.appendChild(truncMsg);
  }
}

/**
 * Updates the shift button UI to reflect the current shift state.
 * Changes the icon (⇧/⬆/⇪), label text (lowercase/UPPERCASE/CAPS LOCK),
 * and button CSS class (shift-lowercase/shift-uppercase/shift-capslock).
 */
function updateShiftUI() {
  const icon = document.getElementById('shift-icon');
  const label = document.getElementById('shift-label');
  const btn = document.getElementById('shift-button');
  
  if (icon) icon.textContent = SHIFT_ICONS[state.shiftState];
  if (label) {
    const labels = { lowercase: kt('keyboard.shift_lowercase', 'lowercase'), uppercase: kt('keyboard.shift_uppercase', 'UPPERCASE'), capslock: kt('keyboard.shift_capslock', 'CAPS LOCK') };
    label.textContent = labels[state.shiftState];
  }
  if (btn) {
    btn.classList.remove('shift-lowercase', 'shift-uppercase', 'shift-capslock');
    btn.classList.add('shift-' + state.shiftState);
  }
}

/**
 * Cycles the shift state through: lowercase → uppercase → capslock → lowercase.
 * Updates the UI and re-renders the character grid to show the appropriate case.
 * Restores focus to the output field after cycling.
 */
function cycleShiftState() {
  if (state.shiftState === 'lowercase') {
    state.shiftState = 'uppercase';
  } else if (state.shiftState === 'uppercase') {
    state.shiftState = 'capslock';
  } else {
    state.shiftState = 'lowercase';
  }
  updateShiftUI();
  renderCharacterGrid();
  // Restore focus to output field
  const outputEl = document.getElementById('keyboard-output');
  if (outputEl) outputEl.focus();
}

/**
 * Sorts a list of character items according to a named keyboard layout.
 * Separates characters into non-letters (digits, punctuation), lowercase letters, and uppercase letters,
 * then sorts letters by their position in the layout.
 * Note: This function appears unused — renderCharacterGrid() performs its own inline sorting.
 * @param {Array<{char: string, code: number}>} chars - Character items to sort
 * @param {string} layoutName - Name of the keyboard layout (e.g., 'qwerty')
 * @returns {Array} Sorted character items: non-letters first, then letters in layout order
 */
function applyLayout(chars, layoutName) {
  const layout = keyboardLayouts[layoutName];
  if (!layout) return chars;
  
  // Separate letters and non-letters
  const letters = [];
  const upperLetters = [];
  const nonLetters = [];
  
  chars.forEach(item => {
    const lower = item.char.toLowerCase();
    if (layout.includes(lower)) {
      if (item.char === item.char.toUpperCase() && item.char !== item.char.toLowerCase()) {
        upperLetters.push(item);
      } else {
        letters.push(item);
      }
    } else {
      nonLetters.push(item);
    }
  });
  
  // Sort letters by layout order
  const sortByLayout = (a, b) => {
    const aIdx = layout.indexOf(a.char.toLowerCase());
    const bIdx = layout.indexOf(b.char.toLowerCase());
    return aIdx - bIdx;
  };
  
  letters.sort(sortByLayout);
  upperLetters.sort(sortByLayout);
  
  // Combine: non-letters first (digits, punctuation), then letters
  return [...nonLetters, ...letters, ...upperLetters];
}

/**
 * Attaches all event listeners for the keyboard UI.
 * Handles: hierarchy navigation (expand/collapse, block selection, recent block removal),
 * shift button cycling, character key clicks (with long-press prevention), variant key clicks,
 * long-press for Unicode info and skin tones (mouse and touch), layout/dictionary selectors,
 * composition input, output action buttons (copy, clear, backspace, delete, enter, end),
 * character selection in output field (shows variants popup after 500ms), toggle/close/position buttons,
 * draggable toggle button, and outside-click to close variants popup.
 * Issue: Very large function (~300 lines) — event delegation pattern is good but the sheer number
 * of listeners makes this hard to maintain. Could be split into logical groups.
 */
function attachEventListeners() {
  const container = document.getElementById('keyboard-container');
  if (!container) return;
  
  // Hierarchy navigation
  container.addEventListener('click', (e) => {
    const header = e.target.closest('.hierarchy-header');
    if (header && !header.classList.contains('hierarchy-leaf')) {
      const branch = header.closest('.hierarchy-branch');
      if (branch) {
        branch.classList.toggle('expanded');
        const children = branch.querySelector('.hierarchy-children');
        if (children) {
          children.style.display = branch.classList.contains('expanded') ? '' : 'none';
        }
        const arrow = header.querySelector('.hierarchy-arrow');
        if (arrow) {
          arrow.textContent = branch.classList.contains('expanded') ? '▼' : '▶';
        }
      }
      return;
    }
    
    // Expand hierarchy button in compact mode
    const expandBtn = e.target.closest('#hierarchy-expand-btn');
    if (expandBtn) {
      state.hierarchyCollapsed = !state.hierarchyCollapsed;
      renderHierarchy();
      return;
    }
    
    // Close hierarchy popup button
    const closeHierarchyBtn = e.target.closest('#hierarchy-close-btn');
    if (closeHierarchyBtn) {
      state.hierarchyCollapsed = true;
      renderHierarchy();
      // Restore focus to output field
      const outputEl = document.getElementById('keyboard-output');
      if (outputEl) outputEl.focus();
      return;
    }
    
    // Block selection from hierarchy popup
    const hierarchyBlockBtn = e.target.closest('.hierarchy-block');
    if (hierarchyBlockBtn) {
      state.hierarchyCollapsed = true; // Close popup after selection
      selectBlock(hierarchyBlockBtn.dataset.block, true); // true = from hierarchy popup
      return;
    }
    
    // Block selection from recent blocks bar (does not reorder)
    const recentRemoveBtn = e.target.closest('.hierarchy-recent-remove');
    if (recentRemoveBtn) {
      removeFromRecent(recentRemoveBtn.dataset.block);
      return;
    }
    
    const recentBlockBtn = e.target.closest('.recent-block, .hierarchy-recent-btn');
    if (recentBlockBtn) {
      selectBlock(recentBlockBtn.dataset.block, false); // false = just select, don't reorder
      return;
    }
    
    const shiftBtn = e.target.closest('#shift-button');
    if (shiftBtn) {
      cycleShiftState();
      return;
    }
    
    const keyBtn = e.target.closest('.keyboard-key');
    if (keyBtn) {
      // Skip if this was a long-press
      if (state.longPressTriggered) {
        state.longPressTriggered = false;
        return;
      }
      const char = keyBtn.dataset.char;
      const isLetterKey = keyBtn.dataset.isLetter === 'true';
      addToOutput(char, isLetterKey);
      return;
    }
    
    const variantBtn = e.target.closest('.variant-key');
    if (variantBtn) {
      // Skip if this was a long-press
      if (state.longPressTriggered) {
        state.longPressTriggered = false;
        return;
      }
      const char = variantBtn.dataset.char;
      addToOutput(char, isLetter(char));
      hideVariantsPopup();
      return;
    }
  });
  
  // Long press for Unicode info (all characters, including variants) and skin tones
  container.addEventListener('mousedown', (e) => {
    const keyBtn = e.target.closest('.keyboard-key');
    const variantBtn = e.target.closest('.variant-key');
    
    state.longPressTriggered = false; // Reset flag on new press
    
    if (keyBtn) {
      const hasSkinTones = keyBtn.classList.contains('has-skin-tones');
      state.longPressTimer = setTimeout(() => {
        state.longPressTriggered = true; // Mark that long-press was triggered
        if (hasSkinTones) {
          showSkinTonePopup(keyBtn);
        } else {
          showUnicodeInfoPopup(keyBtn);
        }
      }, state.longPressDelay);
    } else if (variantBtn) {
      // Long-press on variant key shows info for that variant
      state.longPressTimer = setTimeout(() => {
        state.longPressTriggered = true;
        showUnicodeInfoPopupForChar(variantBtn.dataset.char);
      }, state.longPressDelay);
    }
  });
  
  container.addEventListener('mouseup', () => {
    if (state.longPressTimer) {
      clearTimeout(state.longPressTimer);
      state.longPressTimer = null;
    }
  });
  
  container.addEventListener('mouseleave', () => {
    if (state.longPressTimer) {
      clearTimeout(state.longPressTimer);
      state.longPressTimer = null;
    }
  });
  
  // Touch support for long press (Unicode info, variants, and skin tones)
  container.addEventListener('touchstart', (e) => {
    const keyBtn = e.target.closest('.keyboard-key');
    const variantBtn = e.target.closest('.variant-key');
    
    state.longPressTriggered = false; // Reset flag on new press
    
    if (keyBtn) {
      const hasSkinTones = keyBtn.classList.contains('has-skin-tones');
      state.longPressTimer = setTimeout(() => {
        state.longPressTriggered = true;
        e.preventDefault();
        if (hasSkinTones) {
          showSkinTonePopup(keyBtn);
        } else {
          showUnicodeInfoPopup(keyBtn);
        }
      }, state.longPressDelay);
    } else if (variantBtn) {
      state.longPressTimer = setTimeout(() => {
        state.longPressTriggered = true;
        e.preventDefault();
        showUnicodeInfoPopupForChar(variantBtn.dataset.char);
      }, state.longPressDelay);
    }
  });
  
  container.addEventListener('touchend', () => {
    if (state.longPressTimer) {
      clearTimeout(state.longPressTimer);
      state.longPressTimer = null;
    }
  });
  
  // Layout selector
  const layoutSelect = document.getElementById('layout-select');
  if (layoutSelect) {
    layoutSelect.addEventListener('change', (e) => {
      state.currentLayout = e.target.value;
      // Save layout preference for current block
      state.blockLayouts[state.currentBlock] = state.currentLayout;
      renderCharacterGrid();
      // Restore focus to output field
      const outputEl = document.getElementById('keyboard-output');
      if (outputEl) outputEl.focus();
    });
  }
  
  // Dictionary language selector
  const dictSelect = document.getElementById('dictionary-language');
  if (dictSelect) {
    dictSelect.addEventListener('change', (e) => {
      state.dictionaryLanguage = e.target.value;
      // Update autocomplete with current output
      const outputEl = document.getElementById('keyboard-output');
      if (outputEl) {
        updateAutocomplete(outputEl.value, outputEl.selectionStart);
        outputEl.focus();
      }
    });
  }
  
  // Composition input
  const compositionInput = document.getElementById('composition-input');
  if (compositionInput) {
    compositionInput.addEventListener('input', (e) => {
      state.compositionInput = e.target.value;
      updateCompositionMatches();
    });
    compositionInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        // Select first match on Enter
        const firstMatch = document.querySelector('.composition-match');
        if (firstMatch) {
          addToOutput(firstMatch.dataset.char, false);
          state.compositionInput = '';
          compositionInput.value = '';
          updateCompositionMatches();
        }
      }
    });
  }
  
  // Composition match click
  container.addEventListener('click', (e) => {
    const matchBtn = e.target.closest('.composition-match');
    if (matchBtn) {
      addToOutput(matchBtn.dataset.char, false);
      state.compositionInput = '';
      const input = document.getElementById('composition-input');
      if (input) input.value = '';
      updateCompositionMatches();
      return;
    }
  });
  
  // Output actions
  document.getElementById('btn-copy-output')?.addEventListener('click', (e) => { e.preventDefault(); copyOutput(); });
  document.getElementById('btn-clear-output')?.addEventListener('click', (e) => { e.preventDefault(); clearOutput(); });
  document.getElementById('btn-backspace')?.addEventListener('click', (e) => { e.preventDefault(); handleBackspace(); });
  document.getElementById('btn-delete')?.addEventListener('click', (e) => { e.preventDefault(); handleDelete(); });
  document.getElementById('btn-enter')?.addEventListener('click', (e) => { e.preventDefault(); handleEnter(); });
  document.getElementById('btn-end')?.addEventListener('click', (e) => { e.preventDefault(); handleEnd(); });
  
  // Note: The input event listener for keyboard-output is added in renderOutputField()
  // because that element is created dynamically
  
  // Show variants popup when user selects a single character in output
  // Use selectionchange event which is the most reliable for text selection
  let selectionTimeout = null;
  
  function checkOutputSelection() {
    const outputEl = document.getElementById('keyboard-output');
    if (!outputEl || document.activeElement !== outputEl) return;
    
    clearTimeout(selectionTimeout);
    const start = outputEl.selectionStart;
    const end = outputEl.selectionEnd;
    
    // Check if exactly one character is selected
    if (end - start === 1) {
      const selectedChar = outputEl.value.substring(start, end);
      
      // Wait 500ms before showing popup
      selectionTimeout = setTimeout(() => {
        showSelectionVariantsPopup(selectedChar, outputEl);
      }, 500);
    }
  }
  
  // Use selectionchange for most reliable detection
  document.addEventListener('selectionchange', checkOutputSelection);
  
  // Fallback: mouseup on document when output is focused
  document.addEventListener('mouseup', () => {
    const outputEl = document.getElementById('keyboard-output');
    if (outputEl && document.activeElement === outputEl) {
      checkOutputSelection();
    }
  });
  
  // Also handle keyboard selection (shift+arrow keys)
  document.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') {
      const outputEl = document.getElementById('keyboard-output');
      if (outputEl && document.activeElement === outputEl) {
        checkOutputSelection();
      }
    }
  });
  
  // Toggle button and position controls
  document.getElementById('keyboard-toggle-btn')?.addEventListener('click', toggleKeyboard);
  document.getElementById('keyboard-close-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    setKeyboardVisible(false);
  });
  document.getElementById('pos-top')?.addEventListener('click', (e) => { e.preventDefault(); setKeyboardPosition('top'); });
  document.getElementById('pos-bottom')?.addEventListener('click', (e) => { e.preventDefault(); setKeyboardPosition('bottom'); });
  document.getElementById('pos-left')?.addEventListener('click', (e) => { e.preventDefault(); setKeyboardPosition('left'); });
  document.getElementById('pos-right')?.addEventListener('click', (e) => { e.preventDefault(); setKeyboardPosition('right'); });
  document.getElementById('pos-fullscreen')?.addEventListener('click', (e) => { e.preventDefault(); setKeyboardPosition('fullscreen'); });
  
  // Make toggle button draggable
  setupToggleButtonDrag();
  
  // Close variants popup on outside click
  document.addEventListener('click', (e) => {
    const popup = document.getElementById('variants-popup');
    if (popup && popup.style.display !== 'none') {
      if (!popup.contains(e.target) && !e.target.closest('.keyboard-key')) {
        hideVariantsPopup();
      }
    }
  });
}

/**
 * Checks if a Unicode block is Latin-based and supports keyboard layout sorting (QWERTY, AZERTY, etc.).
 * Tests against a whitelist of Latin block names including extensions and phonetic extensions.
 * @param {string} blockName - Name of the Unicode block
 * @returns {boolean} True if the block is Latin-based
 */
function isLatinBlock(blockName) {
  const latinBlocks = [
    'Basic Latin',
    'Latin-1 Supplement',
    'Latin Extended-A',
    'Latin Extended-B',
    'Latin Extended-C',
    'Latin Extended-D',
    'Latin Extended-E',
    'Latin Extended Additional',
    'IPA Extensions',
    'Phonetic Extensions',
    'Phonetic Extensions Supplement',
    'Latin Extended-F',
    'Latin Extended-G'
  ];
  return latinBlocks.includes(blockName);
}

/**
 * Updates the layout dropdown to show/hide Latin-only options based on the current block.
 * For non-Latin blocks, hides QWERTY/AZERTY/QWERTZ/etc. options and switches to 'alphabetic'
 * if the current layout was Latin-only. Syncs the select element's value with state.
 */
function updateLayoutOptions() {
  const select = document.getElementById('layout-select');
  if (!select) return;
  
  const isLatin = isLatinBlock(state.currentBlock);
  const latinOnlyLayouts = ['qwerty', 'azerty', 'qwertz', 'qwerty-pt', 'abnt2', 'bepo', 'dvorak', 'colemak', 'workman'];
  
  // Show/hide Latin-only options
  Array.from(select.options).forEach(option => {
    if (latinOnlyLayouts.includes(option.value)) {
      option.style.display = isLatin ? '' : 'none';
    }
  });
  
  // If current layout is Latin-only and block is not Latin, switch to alphabetic
  if (!isLatin && latinOnlyLayouts.includes(state.currentLayout)) {
    state.currentLayout = 'alphabetic';
  }
  
  // Sync select value with current layout state
  select.value = state.currentLayout;
}

/**
 * Removes a block from the recent blocks list.
 * If the removed block was the current block, switches to the first remaining recent block
 * or falls back to 'Basic Latin'. Re-renders hierarchy and character grid.
 * @param {string} blockName - Name of the block to remove
 */
function removeFromRecent(blockName) {
  const idx = state.recentBlocks.indexOf(blockName);
  if (idx === -1) return;
  
  state.recentBlocks.splice(idx, 1);
  
  // If we removed the current block, switch to first available or Basic Latin
  if (state.currentBlock === blockName) {
    const newBlock = state.recentBlocks[0] || 'Basic Latin';
    state.currentBlock = newBlock;
    // Ensure Basic Latin is in recent if we fall back to it
    if (!state.recentBlocks.includes('Basic Latin')) {
      state.recentBlocks.unshift('Basic Latin');
    }
  }
  
  renderHierarchy();
  renderCharacterGrid();
  updateLayoutOptions();
}

/**
 * Selects a Unicode block and updates the entire keyboard UI.
 * Sets the current block, collapses the hierarchy popup, optionally adds to recent blocks
 * (only when selected from the hierarchy popup, not from clicking an existing recent block),
 * resets composition input, restores saved layout preference for the block (or defaults to
 * QWERTY for Latin / Unicode ordering for non-Latin), and re-renders all sections.
 * @param {string} blockName - Name of the block to select
 * @param {boolean} [fromHierarchyPopup=false] - Whether selection came from the hierarchy popup
 */
function selectBlock(blockName, fromHierarchyPopup = false) {
  if (!unicodeBlocks[blockName]) return;
  
  state.currentBlock = blockName;
  state.hierarchyCollapsed = true; // Collapse hierarchy after selection
  
  // Only add to recent blocks if selected from hierarchy popup (not already in list)
  // Clicking an existing recent block does NOT change the order
  if (fromHierarchyPopup && !state.recentBlocks.includes(blockName)) {
    state.recentBlocks.unshift(blockName);
    if (state.recentBlocks.length > state.maxRecent) {
      state.recentBlocks.pop();
    }
  }
  
  state.compositionInput = ''; // Reset composition input when switching blocks
  
  // Restore saved layout for this block, or use default
  if (state.blockLayouts[blockName]) {
    state.currentLayout = state.blockLayouts[blockName];
  } else {
    // Default layout based on block type
    const isLatin = blockName.toLowerCase().includes('latin');
    state.currentLayout = isLatin ? 'qwerty' : 'unicode';
  }
  
  renderHierarchy();
  renderCompositionArea();
  updateLayoutOptions();
  renderCharacterGrid();
  
  // Restore focus to output field
  const outputEl = document.getElementById('keyboard-output');
  if (outputEl) outputEl.focus();
}

/**
 * Inserts a character into the keyboard output field at the current cursor position.
 * Replaces any selected text. Updates state.output and cursor position.
 * If the character is a letter and shift state is 'uppercase' (temporary), reverts to lowercase.
 * Also triggers autocomplete update.
 * @param {string} char - Character(s) to insert
 * @param {boolean} [isLetterChar=false] - Whether the character is a letter (affects shift state transition)
 */
function addToOutput(char, isLetterChar = false) {
  // Always use the internal keyboard output field
  const targetEl = document.getElementById('keyboard-output');
  
  if (targetEl) {
    const start = targetEl.selectionStart;
    const end = targetEl.selectionEnd;
    const before = targetEl.value.substring(0, start);
    const after = targetEl.value.substring(end);
    targetEl.value = before + char + after;
    state.output = targetEl.value;
    
    const newPos = start + char.length;
    targetEl.setSelectionRange(newPos, newPos);
    targetEl.focus();
    
    // Update autocomplete suggestions
    updateAutocomplete(targetEl.value, newPos);
  } else {
    state.output += char;
  }
  
  // Handle shift state transition: uppercase (temporary) returns to lowercase after letter
  if (isLetterChar && state.shiftState === 'uppercase') {
    state.shiftState = 'lowercase';
    updateShiftUI();
    renderCharacterGrid();
  }
}

/**
 * Extracts the last word before the cursor position for autocomplete.
 * Uses Unicode-aware regex to match letters and combining marks (\p{L}\p{M}).
 * @param {string} text - Full text content
 * @param {number} cursorPos - Current cursor position
 * @returns {string} The word fragment before the cursor, or empty string if none
 */
function getLastWord(text, cursorPos) {
  const beforeCursor = text.substring(0, cursorPos);
  const match = beforeCursor.match(/[\p{L}\p{M}]+$/u);
  return match ? match[0] : '';
}

/**
 * Gets autocomplete suggestions from the active dictionary for a given prefix.
 * Performs case-insensitive prefix matching against the dictionary word list.
 * Excludes exact matches (the prefix itself). Returns up to maxCount suggestions.
 * @param {string} prefix - Word prefix to match
 * @param {number} [maxCount=5] - Maximum number of suggestions to return
 * @returns {string[]} Array of matching dictionary words
 */
let _dictLoadPromise = null;
function ensureDictionaries() {
  if (dictionaries) return Promise.resolve();
  if (_dictLoadPromise) return _dictLoadPromise;
  _dictLoadPromise = import('./dictionaries.js').then(function(mod) {
    dictionaries = mod.dictionaries;
  }).catch(function(err) {
    console.error('[virtual-keyboard] Failed to load dictionaries:', err);
    _dictLoadPromise = null;
  });
  return _dictLoadPromise;
}

function getSuggestions(prefix, maxCount = 5) {
  if (!prefix || prefix.length < 1) return [];
  if (!dictionaries) return [];
  
  const dict = dictionaries[state.dictionaryLanguage];
  if (!dict) return [];
  
  const lowerPrefix = prefix.toLowerCase();
  const suggestions = [];
  
  for (const word of dict) {
    if (word.toLowerCase().startsWith(lowerPrefix) && word.toLowerCase() !== lowerPrefix) {
      suggestions.push(word);
      if (suggestions.length >= maxCount) break;
    }
  }
  
  return suggestions;
}

/**
 * Updates the autocomplete suggestions display based on current text and cursor position.
 * Clears suggestions if no dictionary is selected or no word is being typed.
 * Renders suggestion buttons with the matched prefix highlighted.
 * Attaches click handlers to each suggestion button for insertion.
 * @param {string} text - Full text content of the output field
 * @param {number} cursorPos - Current cursor position in the output field
 */
function updateAutocomplete(text, cursorPos) {
  const container = document.getElementById('keyboard-autocomplete');
  if (!container) return;
  
  // Clear if no dictionary selected
  if (state.dictionaryLanguage === 'none') {
    container.innerHTML = '';
    container.style.display = 'none';
    return;
  }
  
  const currentWord = getLastWord(text, cursorPos);
  const suggestions = getSuggestions(currentWord);
  
  if (suggestions.length === 0) {
    container.innerHTML = '';
    container.style.display = 'none';
    return;
  }
  
  container.style.display = 'flex';
  container.innerHTML = suggestions.map(word => {
    // Highlight the matched prefix
    const matchLen = currentWord.length;
    const prefix = word.substring(0, matchLen);
    const suffix = word.substring(matchLen);
    return `<button class="autocomplete-suggestion" data-word="${word}" data-prefix-len="${matchLen}"><span class="autocomplete-match">${prefix}</span>${suffix}</button>`;
  }).join('');
  
  // Attach click handlers
  container.querySelectorAll('.autocomplete-suggestion').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      applySuggestion(btn.dataset.word, parseInt(btn.dataset.prefixLen, 10));
    });
  });
}

/**
 * Applies a selected autocomplete suggestion by replacing the typed prefix with the full word.
 * Inserts the word followed by a space, updates cursor position, and clears the autocomplete display.
 * @param {string} word - The complete word to insert
 * @param {number} prefixLen - Length of the already-typed prefix to replace
 */
function applySuggestion(word, prefixLen) {
  const targetEl = document.getElementById('keyboard-output');
  if (!targetEl) return;
  
  const cursorPos = targetEl.selectionStart;
  const before = targetEl.value.substring(0, cursorPos - prefixLen);
  const after = targetEl.value.substring(cursorPos);
  
  // Insert the word (replacing the prefix already typed) plus a space
  targetEl.value = before + word + ' ' + after;
  state.output = targetEl.value;
  
  const newPos = before.length + word.length + 1;
  targetEl.setSelectionRange(newPos, newPos);
  targetEl.focus();
  
  // Clear autocomplete
  const container = document.getElementById('keyboard-autocomplete');
  if (container) {
    container.innerHTML = '';
    container.style.display = 'none';
  }
}

/**
 * Handles the backspace action on the output field.
 * If text is selected, deletes the selection. Otherwise, deletes one character before the cursor.
 * Updates state.output and triggers autocomplete refresh.
 */
function handleBackspace() {
  // Always use the internal keyboard output field
  const targetEl = document.getElementById('keyboard-output');
  if (!targetEl) return;
  
  const start = targetEl.selectionStart;
  const end = targetEl.selectionEnd;
  
  if (start !== end) {
    const before = targetEl.value.substring(0, start);
    const after = targetEl.value.substring(end);
    targetEl.value = before + after;
    targetEl.setSelectionRange(start, start);
    targetEl.focus();
    updateAutocomplete(targetEl.value, start);
  } else if (start > 0) {
    const before = targetEl.value.substring(0, start - 1);
    const after = targetEl.value.substring(start);
    targetEl.value = before + after;
    targetEl.setSelectionRange(start - 1, start - 1);
    updateAutocomplete(targetEl.value, start - 1);
  }
  state.output = targetEl.value;
  targetEl.focus();
}

/**
 * Handles the delete (forward-delete) action on the output field.
 * If text is selected, deletes the selection. Otherwise, deletes one character after the cursor.
 * Updates state.output and triggers autocomplete refresh.
 */
function handleDelete() {
  // Always use the internal keyboard output field
  const targetEl = document.getElementById('keyboard-output');
  if (!targetEl) return;
  
  const start = targetEl.selectionStart;
  const end = targetEl.selectionEnd;
  
  if (start !== end) {
    const before = targetEl.value.substring(0, start);
    const after = targetEl.value.substring(end);
    targetEl.value = before + after;
    targetEl.setSelectionRange(start, start);
  } else if (start < targetEl.value.length) {
    const before = targetEl.value.substring(0, start);
    const after = targetEl.value.substring(start + 1);
    targetEl.value = before + after;
    targetEl.setSelectionRange(start, start);
  }
  state.output = targetEl.value;
  targetEl.focus();
  updateAutocomplete(targetEl.value, targetEl.selectionStart);
}

/**
 * Handles the Enter key action.
 * Inserts a newline character only if the output field is multiline (textarea).
 * Clears autocomplete suggestions in all cases (word is considered complete).
 */
function handleEnter() {
  // Allow Enter for multiline output (textarea) - the output adapts to external field type
  if (state.isMultilineField) {
    addToOutput('\n');
  }
  // Clear autocomplete after Enter (word is complete)
  const container = document.getElementById('keyboard-autocomplete');
  if (container) {
    container.innerHTML = '';
    container.style.display = 'none';
  }
}

/**
 * Handles the "End" action — finishes keyboard input and sends text to the external field.
 * If an external field is active, writes the output text and cursor position back to it,
 * dispatches an 'input' event, and focuses the field.
 * If no external field, copies text to clipboard as a fallback.
 * Closes the keyboard panel after completion.
 */
function handleEnd() {
  const outputEl = document.getElementById('keyboard-output');
  if (!outputEl) return;
  
  const text = outputEl.value;
  const cursorPos = outputEl.selectionStart || 0;
  
  // Sync text and cursor back to external field
  if (state.activeExternalField) {
    state.activeExternalField.value = text;
    state.activeExternalField.setSelectionRange(cursorPos, cursorPos);
    state.activeExternalField.dispatchEvent(new Event('input', { bubbles: true }));
    state.activeExternalField.focus();
  } else {
    // No external field - copy to clipboard as fallback
    navigator.clipboard.writeText(text).then(() => {
      clearOutput();
    });
  }
  
  // Close the keyboard panel
  setKeyboardVisible(false);
}

/**
 * Copies the output field text to the clipboard.
 * Shows a brief "Copied!" confirmation on the copy button for 1.5 seconds.
 * Restores focus and cursor position to the output field after copying.
 */
function copyOutput() {
  const outputEl = document.getElementById('keyboard-output');
  const text = outputEl ? outputEl.value : state.output;
  const cursorPos = outputEl ? outputEl.selectionStart : 0;
  
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById('btn-copy-output');
    if (btn) {
      const original = btn.textContent;
      btn.textContent = kt('keyboard.copied', 'Copied!');
      setTimeout(() => { btn.textContent = original; }, 1500);
    }
    // Restore focus and cursor position
    if (outputEl) {
      outputEl.focus();
      outputEl.setSelectionRange(cursorPos, cursorPos);
    }
  });
}

/**
 * Toggles the keyboard panel visibility between shown and hidden.
 */
function toggleKeyboard() {
  setKeyboardVisible(!state.keyboardVisible);
}

/**
 * Sets the keyboard panel visibility state.
 * When opening (visible=true), syncs the output field with the external field's current text and cursor.
 * Toggles CSS classes on the panel and toggle button to show/hide.
 * @param {boolean} visible - Whether to show (true) or hide (false) the keyboard panel
 */
function setKeyboardVisible(visible) {
  state.keyboardVisible = visible;
  if (visible) ensureDictionaries();
  const panel = document.getElementById('keyboard-panel');
  const toggleBtn = document.getElementById('keyboard-toggle-btn');
  
  // Sync text and cursor from external field when opening
  if (visible && state.activeExternalField) {
    state.output = state.activeExternalField.value || '';
    state.externalCursorPos = state.activeExternalField.selectionStart || 0;
    renderOutputField();
  }
  
  if (panel) {
    panel.classList.toggle('keyboard-panel-hidden', !visible);
  }
  if (toggleBtn) {
    toggleBtn.classList.toggle('keyboard-toggle-active', visible);
  }
}

/**
 * Changes the keyboard panel position (top, bottom, left, right, fullscreen).
 * Updates CSS classes, highlights the active position button, and restores cursor position.
 * @param {string} position - Position identifier: 'top', 'bottom', 'left', 'right', or 'fullscreen'
 */
function setKeyboardPosition(position) {
  // Save cursor position before changing position
  const output = document.getElementById('keyboard-output');
  const cursorPos = output ? output.selectionStart : 0;
  
  state.keyboardPosition = position;
  const panel = document.getElementById('keyboard-panel');
  if (panel) {
    var isStandalone = window.location.pathname.indexOf('keyboard') !== -1;
    var inlineClass = isStandalone ? ' keyboard-panel-inline' : '';
    const hiddenClass = state.keyboardVisible ? '' : ' keyboard-panel-hidden';
    panel.className = `keyboard-panel keyboard-position-${position}${inlineClass}${hiddenClass}`;
  }
  
  // Update active button state
  ['top', 'bottom', 'left', 'right', 'fullscreen'].forEach(pos => {
    const btn = document.getElementById(`pos-${pos}`);
    if (btn) {
      btn.classList.toggle('btn-primary', pos === position);
      btn.classList.toggle('btn-outline', pos !== position);
    }
  });
  
  // Restore focus and cursor position
  if (output) {
    output.focus();
    output.setSelectionRange(cursorPos, cursorPos);
  }
}

/**
 * Makes the keyboard toggle button (⌨) draggable via mouse and touch.
 * Tracks drag start position and prevents click events when the button has been moved.
 * Uses a `hasMoved` flag with a 5px threshold to distinguish clicks from drags.
 * Clamps button position within viewport bounds.
 * Saves custom position to `state.floatingButtonPos`.
 */
function setupToggleButtonDrag() {
  const btn = document.getElementById('keyboard-toggle-btn');
  if (!btn) return;
  
  let isDragging = false;
  let hasMoved = false;
  let startX, startY, initialX, initialY;
  
  btn.addEventListener('mousedown', startDrag);
  btn.addEventListener('touchstart', startDrag, { passive: false });
  
  function startDrag(e) {
    if (e.type === 'touchstart') {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    } else {
      startX = e.clientX;
      startY = e.clientY;
    }
    
    const rect = btn.getBoundingClientRect();
    initialX = rect.left;
    initialY = rect.top;
    isDragging = true;
    hasMoved = false;
    
    document.addEventListener('mousemove', onDrag);
    document.addEventListener('mouseup', endDrag);
    document.addEventListener('touchmove', onDrag, { passive: false });
    document.addEventListener('touchend', endDrag);
  }
  
  function onDrag(e) {
    if (!isDragging) return;
    e.preventDefault();
    
    let currentX, currentY;
    if (e.type === 'touchmove') {
      currentX = e.touches[0].clientX;
      currentY = e.touches[0].clientY;
    } else {
      currentX = e.clientX;
      currentY = e.clientY;
    }
    
    const deltaX = currentX - startX;
    const deltaY = currentY - startY;
    
    if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
      hasMoved = true;
    }
    
    const newX = Math.max(0, Math.min(window.innerWidth - btn.offsetWidth, initialX + deltaX));
    const newY = Math.max(0, Math.min(window.innerHeight - btn.offsetHeight, initialY + deltaY));
    
    btn.style.left = newX + 'px';
    btn.style.top = newY + 'px';
    btn.style.right = 'auto';
    btn.style.bottom = 'auto';
    
    state.floatingButtonPos = { x: newX, y: newY };
  }
  
  function endDrag(e) {
    isDragging = false;
    document.removeEventListener('mousemove', onDrag);
    document.removeEventListener('mouseup', endDrag);
    document.removeEventListener('touchmove', onDrag);
    document.removeEventListener('touchend', endDrag);
    
    if (hasMoved) {
      e.preventDefault();
      e.stopPropagation();
    }
  }
  
  // Prevent click from firing after drag
  btn.addEventListener('click', (e) => {
    if (hasMoved) {
      e.preventDefault();
      e.stopPropagation();
      hasMoved = false;
    }
  }, true);
}

/**
 * Clears all text from the output field and resets state.output.
 * Focuses the now-empty output field.
 */
function clearOutput() {
  state.output = '';
  const outputEl = document.getElementById('keyboard-output');
  if (outputEl) {
    outputEl.value = '';
    outputEl.focus();
  }
}

/**
 * Hides the variants/Unicode info popup and clears the stored original character reference.
 */
function hideVariantsPopup() {
  const popup = document.getElementById('variants-popup');
  if (popup) {
    popup.style.display = 'none';
  }
  // Clear the original character reference
  state.popupOriginalChar = null;
}

/**
 * Shows a variants popup when the user selects a single character in the output field.
 * Displays Unicode info (codepoint, hex, decimal, name) and accented variants if available.
 * Variant buttons insert the variant at cursor position without closing the popup.
 * Includes a close button that restores focus to the output field.
 * @param {string} char - The selected character
 * @param {HTMLElement} targetEl - The output field element (input or textarea)
 */
function showSelectionVariantsPopup(char, targetEl) {
  const code = char.codePointAt(0);
  
  // Store original character for variant navigation
  state.popupOriginalChar = char;
  
  const popup = document.getElementById('variants-popup');
  if (!popup) return;
  
  popup.innerHTML = '';
  
  // Add close button
  const closeBtn = document.createElement('button');
  closeBtn.className = 'variants-popup-close';
  closeBtn.innerHTML = '×';
  closeBtn.title = kt('keyboard.close', 'Close');
  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    hideVariantsPopup();
    targetEl.focus();
  });
  popup.appendChild(closeBtn);
  
  // Unicode info section
  const infoSection = document.createElement('div');
  infoSection.className = 'unicode-info-section';
  
  const hexCode = code.toString(16).toUpperCase().padStart(4, '0');
  const charName = getUnicodeName(code);
  
  const charDisplay = document.createElement('div');
  charDisplay.className = 'unicode-info-char';
  charDisplay.textContent = char;
  charDisplay.title = kt('keyboard.char_selected', 'Character selected in output');
  infoSection.appendChild(charDisplay);
  
  const details = document.createElement('div');
  details.className = 'unicode-info-details';
  details.innerHTML = `
    <div class="unicode-info-row"><span class="info-label">U+</span><span class="info-value">${hexCode}</span></div>
    <div class="unicode-info-row"><span class="info-label">Hex:</span><span class="info-value">0x${hexCode}</span></div>
    <div class="unicode-info-row"><span class="info-label">Dec:</span><span class="info-value">${code}</span></div>
    <div class="unicode-info-row unicode-info-name"><span class="info-value">${charName}</span></div>
  `;
  infoSection.appendChild(details);
  popup.appendChild(infoSection);
  
  // Variants section - show if character has variants
  const variants = accentedVariants[char] || [];
  if (variants.length > 0) {
    const variantsSection = document.createElement('div');
    variantsSection.className = 'variants-section';
    
    const variantsTitle = document.createElement('div');
    variantsTitle.className = 'variants-title';
    variantsTitle.textContent = kt('keyboard.variants', 'Variants');
    variantsSection.appendChild(variantsTitle);
    
    const grid = document.createElement('div');
    grid.className = 'variants-grid';
    
    variants.forEach(v => {
      const vCode = v.codePointAt(0);
      const vHex = vCode.toString(16).toUpperCase().padStart(4, '0');
      
      const btn = document.createElement('button');
      btn.className = 'variant-key';
      btn.dataset.char = v;
      btn.title = `U+${vHex}`;
      btn.textContent = v;
      
      // Click inserts the variant character at cursor position (keeps popup open)
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const start = targetEl.selectionStart;
        const end = targetEl.selectionEnd;
        const before = targetEl.value.substring(0, start);
        const after = targetEl.value.substring(end);
        targetEl.value = before + v + after;
        state.output = targetEl.value;
        const newPos = start + v.length;
        targetEl.setSelectionRange(newPos, newPos);
        // Keep popup open for multiple insertions - don't hide or change focus
      });
      
      grid.appendChild(btn);
    });
    
    variantsSection.appendChild(grid);
    popup.appendChild(variantsSection);
  }
  
  // Position popup near the output field
  popup.style.display = 'block';
  const rect = targetEl.getBoundingClientRect();
  positionPopupNearElement(popup, rect);
}

/**
 * Shows a skin tone selection popup for an emoji that supports skin tone modifiers.
 * Displays the default (unmodified) emoji plus all 5 skin tone variants.
 * Each variant button inserts the emoji+modifier combination into the output.
 * Triggered by long-press on emoji keys with the 'has-skin-tones' class.
 * @param {HTMLElement} keyBtn - The keyboard key button element that was long-pressed
 */
function showSkinTonePopup(keyBtn) {
  const char = keyBtn.dataset.char;
  const code = parseInt(keyBtn.dataset.code);
  
  if (!supportsSkinTone(code)) return;
  
  const popup = document.getElementById('variants-popup');
  if (!popup) return;
  
  popup.innerHTML = '';
  
  // Add close button
  const closeBtn = document.createElement('button');
  closeBtn.className = 'variants-popup-close';
  closeBtn.innerHTML = '×';
  closeBtn.title = kt('keyboard.close', 'Close');
  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    hideVariantsPopup();
  });
  popup.appendChild(closeBtn);
  
  const title = document.createElement('div');
  title.className = 'variants-title';
  title.textContent = ktf('keyboard.skin_tones_for', {char: char}, 'Skin tones for ' + char);
  popup.appendChild(title);
  
  const grid = document.createElement('div');
  grid.className = 'variants-grid';
  
  // Add default (no skin tone)
  const defaultBtn = document.createElement('button');
  defaultBtn.className = 'variant-key';
  defaultBtn.dataset.char = char;
  defaultBtn.title = kt('keyboard.default', 'Default');
  const defaultSpan = document.createElement('span');
  defaultSpan.className = 'key-char';
  defaultSpan.textContent = char;
  defaultBtn.appendChild(defaultSpan);
  grid.appendChild(defaultBtn);
  
  // Add each skin tone variant
  SKIN_TONES.forEach(tone => {
    const combined = char + tone.char;
    const btn = document.createElement('button');
    btn.className = 'variant-key';
    btn.dataset.char = combined;
    btn.title = tone.name;
    
    const charSpan = document.createElement('span');
    charSpan.className = 'key-char';
    charSpan.textContent = combined;
    btn.appendChild(charSpan);
    
    grid.appendChild(btn);
  });
  
  popup.appendChild(grid);
  
  // Position popup near the key using fixed positioning
  const rect = keyBtn.getBoundingClientRect();
  positionPopupNearElement(popup, rect);
}

/**
 * Sets up tracking of the currently focused external text field.
 * On focusin: records the active field reference and its type (multiline or single-line).
 * On focusout: clears the reference only if focus moved to a non-text, non-keyboard element,
 * and the keyboard is not currently visible (to prevent clearing during keyboard use).
 * Uses requestAnimationFrame to defer the focusout check for reliable DOM state.
 */
function setupExternalFieldTracking() {
  document.addEventListener('focusin', (e) => {
    if (isValidTextField(e.target) && !e.target.closest('#keyboard-container')) {
      state.activeExternalField = e.target;
      state.isMultilineField = e.target.tagName === 'TEXTAREA';
      updateFloatingButtonVisibility();
      updateEnterButtonVisibility();
    }
  });
  
  document.addEventListener('focusout', (e) => {
    // Only clear if focus is leaving to something that's not a valid field or keyboard
    // Use requestAnimationFrame to ensure we check after DOM updates
    requestAnimationFrame(() => {
      // Never clear while keyboard is visible - user is actively using it
      if (state.keyboardVisible) {
        return;
      }
      
      const activeEl = document.activeElement;
      const isKeyboardElement = activeEl && activeEl.closest('#keyboard-container');
      const isValidField = isValidTextField(activeEl) && !activeEl.closest('#keyboard-container');
      
      // Also check if the click target was inside the keyboard container
      const clickedKeyboard = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('#keyboard-container');
      
      if (!isKeyboardElement && !isValidField && !clickedKeyboard) {
        state.activeExternalField = null;
        state.isMultilineField = false;
        updateFloatingButtonVisibility();
        updateEnterButtonVisibility();
      }
    });
  });
}

/**
 * Builds a reverse mapping from Latin keyboard keys to Unicode characters for the current block.
 * Maps single-letter transliterations to their corresponding Unicode characters,
 * enabling physical keyboard input for non-Latin scripts.
 * Only uses the first match for each Latin key to avoid ambiguity.
 * @returns {Object} Map of lowercase Latin letters to {code, char, translit} objects
 */
function buildKeyMap() {
  const block = unicodeBlocks[state.currentBlock];
  if (!block) return {};
  
  const keyMap = {};
  const blockTranslit = transliterations[state.currentBlock];
  
  if (blockTranslit) {
    // Map single-letter transliterations to their Unicode characters
    for (const [codePoint, translit] of Object.entries(blockTranslit)) {
      if (translit.length === 1) {
        const lowerTranslit = translit.toLowerCase();
        const code = parseInt(codePoint);
        const char = String.fromCodePoint(code);
        // Only use the first match for each key
        if (!keyMap[lowerTranslit]) {
          keyMap[lowerTranslit] = { code, char, translit };
        }
      }
    }
  }
  
  return keyMap;
}

/**
 * Sets up a keydown listener that intercepts physical keyboard input when the keyboard panel is open.
 * For non-Basic Latin blocks, maps physical key presses to Unicode characters via transliteration.
 * Respects shift state for case conversion. Does not intercept modifier keys, navigation keys,
 * or Basic Latin block (where normal typing is allowed).
 * Issue: Calls buildKeyMap() on every keydown event — this could be cached and rebuilt only
 * when the block or transliteration data changes, for better performance.
 */
function setupPhysicalKeyboardListener() {
  document.addEventListener('keydown', (e) => {
    // Only intercept if keyboard panel is visible and output field is focused
    if (!state.keyboardVisible) return;
    
    const outputEl = document.getElementById('keyboard-output');
    if (!outputEl || document.activeElement !== outputEl) return;
    
    // Don't intercept special keys
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Control' || e.key === 'Meta' || e.key === 'Alt' || e.key === 'Shift') return;
    if (e.key === 'Backspace' || e.key === 'Delete' || e.key === 'Enter') return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') return;
    if (e.key === 'Home' || e.key === 'End' || e.key === 'Tab' || e.key === 'Escape') return;
    
    // For Basic Latin, let normal typing happen
    if (state.currentBlock === 'Basic Latin') return;
    
    // For non-Latin blocks, check if there's a mapping
    const keyMap = buildKeyMap();
    const lowerKey = e.key.toLowerCase();
    
    if (keyMap[lowerKey]) {
      e.preventDefault();
      const mapped = keyMap[lowerKey];
      // Apply shift state
      let charToInsert = mapped.char;
      if (shouldShowUppercase()) {
        charToInsert = charToInsert.toUpperCase();
      }
      addToOutput(charToInsert, isLetter(charToInsert));
    }
  });
}

/**
 * Sets up a keydown listener for the Control key to toggle the keyboard panel.
 * Only activates if there's an active valid text field (or the currently focused element is valid).
 * Prevents default to avoid browser Ctrl behavior when toggling.
 * Issue: Intercepting bare Ctrl key press may conflict with keyboard shortcuts (e.g., Ctrl+C).
 * Only intercepts non-repeat presses to avoid rapid toggling while held down.
 */
function setupControlKeyListener() {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Control' && !e.repeat) {
      // Only toggle if there's an active valid field
      if (state.activeExternalField || isValidTextField(document.activeElement)) {
        if (!state.activeExternalField && isValidTextField(document.activeElement)) {
          state.activeExternalField = document.activeElement;
          state.isMultilineField = document.activeElement.tagName === 'TEXTAREA';
        }
        toggleKeyboard();
        e.preventDefault();
      }
    }
  });
}

/**
 * Determines whether letters should be displayed in uppercase.
 * Combines the interface shift state (lowercase/uppercase/capslock) with the physical Shift key.
 * When physical Shift is held, inverts the current state (e.g., if in lowercase mode, shows uppercase).
 * @returns {boolean} True if letters should display as uppercase
 */
function shouldShowUppercase() {
  if (state.physicalShiftPressed) {
    // Physical shift inverts the current state
    return state.shiftState === 'lowercase';
  }
  return state.shiftState !== 'lowercase';
}

/**
 * Sets up listeners for physical Shift and CapsLock keys.
 * CapsLock: Syncs the interface shift state to the actual CapsLock state (using getModifierState,
 * inverted because it returns state before processing). Triggers UI update and grid re-render.
 * Shift: Sets/clears `physicalShiftPressed` flag on keydown/keyup, which inverts case display
 * temporarily. Re-renders the character grid on each state change.
 */
function setupPhysicalShiftListener() {
  // CapsLock syncs interface to actual CapsLock state
  document.addEventListener('keydown', (e) => {
    if (e.key === 'CapsLock') {
      // Use getModifierState to get actual CapsLock state after this keypress
      // Note: getModifierState returns state BEFORE the key is processed,
      // so we invert it to get the new state
      const willBeCapsLock = !e.getModifierState('CapsLock');
      state.shiftState = willBeCapsLock ? 'capslock' : 'lowercase';
      updateShiftUI();
      renderCharacterGrid();
    }
  });
  
  // Shift key held down - temporary case inversion
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Shift' && !e.repeat) {
      state.physicalShiftPressed = true;
      renderCharacterGrid();
    }
  });
  
  document.addEventListener('keyup', (e) => {
    if (e.key === 'Shift') {
      state.physicalShiftPressed = false;
      renderCharacterGrid();
    }
  });
}

/**
 * Updates the visibility of the floating toggle button (⌨).
 * Shows the button only when an external text field is active.
 * Displays "CTRL" label on devices with physical keyboards (as a hint for the Ctrl shortcut).
 * Hides the keyboard panel if there's no valid field and the keyboard was visible.
 */
function updateFloatingButtonVisibility() {
  const btn = document.getElementById('keyboard-toggle-btn');
  if (!btn) return;
  
  const hasValidField = state.activeExternalField !== null;
  btn.style.display = hasValidField ? '' : 'none';
  
  // Update CTRL label visibility based on device type
  const ctrlSpan = btn.querySelector('.keyboard-toggle-ctrl');
  if (ctrlSpan) {
    ctrlSpan.textContent = state.hasPhysicalKeyboard ? 'CTRL' : '';
  }
  
  if (!hasValidField && state.keyboardVisible) {
    setKeyboardVisible(false);
  }
}

/**
 * Updates the Enter button visibility based on the current field type.
 * Shows the Enter button only for multiline fields (textarea); hides it for single-line inputs
 * since newlines are not allowed in single-line inputs.
 */
function updateEnterButtonVisibility() {
  const enterBtn = document.getElementById('btn-enter');
  if (!enterBtn) return;
  
  // Hide Enter button for single-line inputs
  enterBtn.style.display = state.isMultilineField ? '' : 'none';
}

/**
 * Returns a human-readable name for a Unicode codepoint.
 * Uses a multi-tiered lookup strategy:
 * 1. Latin Extended-A/B and Latin-1 Supplement — hardcoded map (~100 entries)
 * 2. Common symbols and punctuation — hardcoded map (~55 entries)
 * 3. Basic Latin letters — generated from codepoint ("LATIN CAPITAL/SMALL LETTER X")
 * 4. Digits — generated from array ("DIGIT ZERO" through "DIGIT NINE")
 * 5. Greek, Cyrillic, Hebrew, Arabic, Hiragana, Katakana — uses transliteration data
 * 6. Fallback — uses Unicode character properties (\p{Letter}, \p{Number}, etc.) with block name
 *
 * Issue: Large inline lookup tables (~270 lines) recreated on every call. These should be
 * module-level constants for performance. The `unicodeNames` cache object at the top of the file
 * is declared but never used — names are not cached between calls.
 * @param {number} codePoint - Unicode codepoint
 * @returns {string} Human-readable character name
 */
function getUnicodeName(codePoint) {
  // Extended Latin character names (Latin Extended-A, Latin Extended-B, Latin-1 Supplement)
  const latinExtended = {
    // Latin-1 Supplement (accented letters)
    0x00C0: 'LATIN CAPITAL LETTER A WITH GRAVE',
    0x00C1: 'LATIN CAPITAL LETTER A WITH ACUTE',
    0x00C2: 'LATIN CAPITAL LETTER A WITH CIRCUMFLEX',
    0x00C3: 'LATIN CAPITAL LETTER A WITH TILDE',
    0x00C4: 'LATIN CAPITAL LETTER A WITH DIAERESIS',
    0x00C5: 'LATIN CAPITAL LETTER A WITH RING ABOVE',
    0x00C6: 'LATIN CAPITAL LETTER AE',
    0x00C7: 'LATIN CAPITAL LETTER C WITH CEDILLA',
    0x00C8: 'LATIN CAPITAL LETTER E WITH GRAVE',
    0x00C9: 'LATIN CAPITAL LETTER E WITH ACUTE',
    0x00CA: 'LATIN CAPITAL LETTER E WITH CIRCUMFLEX',
    0x00CB: 'LATIN CAPITAL LETTER E WITH DIAERESIS',
    0x00CC: 'LATIN CAPITAL LETTER I WITH GRAVE',
    0x00CD: 'LATIN CAPITAL LETTER I WITH ACUTE',
    0x00CE: 'LATIN CAPITAL LETTER I WITH CIRCUMFLEX',
    0x00CF: 'LATIN CAPITAL LETTER I WITH DIAERESIS',
    0x00D0: 'LATIN CAPITAL LETTER ETH',
    0x00D1: 'LATIN CAPITAL LETTER N WITH TILDE',
    0x00D2: 'LATIN CAPITAL LETTER O WITH GRAVE',
    0x00D3: 'LATIN CAPITAL LETTER O WITH ACUTE',
    0x00D4: 'LATIN CAPITAL LETTER O WITH CIRCUMFLEX',
    0x00D5: 'LATIN CAPITAL LETTER O WITH TILDE',
    0x00D6: 'LATIN CAPITAL LETTER O WITH DIAERESIS',
    0x00D8: 'LATIN CAPITAL LETTER O WITH STROKE',
    0x00D9: 'LATIN CAPITAL LETTER U WITH GRAVE',
    0x00DA: 'LATIN CAPITAL LETTER U WITH ACUTE',
    0x00DB: 'LATIN CAPITAL LETTER U WITH CIRCUMFLEX',
    0x00DC: 'LATIN CAPITAL LETTER U WITH DIAERESIS',
    0x00DD: 'LATIN CAPITAL LETTER Y WITH ACUTE',
    0x00DE: 'LATIN CAPITAL LETTER THORN',
    0x00DF: 'LATIN SMALL LETTER SHARP S',
    0x00E0: 'LATIN SMALL LETTER A WITH GRAVE',
    0x00E1: 'LATIN SMALL LETTER A WITH ACUTE',
    0x00E2: 'LATIN SMALL LETTER A WITH CIRCUMFLEX',
    0x00E3: 'LATIN SMALL LETTER A WITH TILDE',
    0x00E4: 'LATIN SMALL LETTER A WITH DIAERESIS',
    0x00E5: 'LATIN SMALL LETTER A WITH RING ABOVE',
    0x00E6: 'LATIN SMALL LETTER AE',
    0x00E7: 'LATIN SMALL LETTER C WITH CEDILLA',
    0x00E8: 'LATIN SMALL LETTER E WITH GRAVE',
    0x00E9: 'LATIN SMALL LETTER E WITH ACUTE',
    0x00EA: 'LATIN SMALL LETTER E WITH CIRCUMFLEX',
    0x00EB: 'LATIN SMALL LETTER E WITH DIAERESIS',
    0x00EC: 'LATIN SMALL LETTER I WITH GRAVE',
    0x00ED: 'LATIN SMALL LETTER I WITH ACUTE',
    0x00EE: 'LATIN SMALL LETTER I WITH CIRCUMFLEX',
    0x00EF: 'LATIN SMALL LETTER I WITH DIAERESIS',
    0x00F0: 'LATIN SMALL LETTER ETH',
    0x00F1: 'LATIN SMALL LETTER N WITH TILDE',
    0x00F2: 'LATIN SMALL LETTER O WITH GRAVE',
    0x00F3: 'LATIN SMALL LETTER O WITH ACUTE',
    0x00F4: 'LATIN SMALL LETTER O WITH CIRCUMFLEX',
    0x00F5: 'LATIN SMALL LETTER O WITH TILDE',
    0x00F6: 'LATIN SMALL LETTER O WITH DIAERESIS',
    0x00F8: 'LATIN SMALL LETTER O WITH STROKE',
    0x00F9: 'LATIN SMALL LETTER U WITH GRAVE',
    0x00FA: 'LATIN SMALL LETTER U WITH ACUTE',
    0x00FB: 'LATIN SMALL LETTER U WITH CIRCUMFLEX',
    0x00FC: 'LATIN SMALL LETTER U WITH DIAERESIS',
    0x00FD: 'LATIN SMALL LETTER Y WITH ACUTE',
    0x00FE: 'LATIN SMALL LETTER THORN',
    0x00FF: 'LATIN SMALL LETTER Y WITH DIAERESIS',
    // Latin Extended-A
    0x0100: 'LATIN CAPITAL LETTER A WITH MACRON',
    0x0101: 'LATIN SMALL LETTER A WITH MACRON',
    0x0102: 'LATIN CAPITAL LETTER A WITH BREVE',
    0x0103: 'LATIN SMALL LETTER A WITH BREVE',
    0x0104: 'LATIN CAPITAL LETTER A WITH OGONEK',
    0x0105: 'LATIN SMALL LETTER A WITH OGONEK',
    0x0106: 'LATIN CAPITAL LETTER C WITH ACUTE',
    0x0107: 'LATIN SMALL LETTER C WITH ACUTE',
    0x010C: 'LATIN CAPITAL LETTER C WITH CARON',
    0x010D: 'LATIN SMALL LETTER C WITH CARON',
    0x010E: 'LATIN CAPITAL LETTER D WITH CARON',
    0x010F: 'LATIN SMALL LETTER D WITH CARON',
    0x0110: 'LATIN CAPITAL LETTER D WITH STROKE',
    0x0111: 'LATIN SMALL LETTER D WITH STROKE',
    0x0112: 'LATIN CAPITAL LETTER E WITH MACRON',
    0x0113: 'LATIN SMALL LETTER E WITH MACRON',
    0x0118: 'LATIN CAPITAL LETTER E WITH OGONEK',
    0x0119: 'LATIN SMALL LETTER E WITH OGONEK',
    0x011A: 'LATIN CAPITAL LETTER E WITH CARON',
    0x011B: 'LATIN SMALL LETTER E WITH CARON',
    0x0141: 'LATIN CAPITAL LETTER L WITH STROKE',
    0x0142: 'LATIN SMALL LETTER L WITH STROKE',
    0x0143: 'LATIN CAPITAL LETTER N WITH ACUTE',
    0x0144: 'LATIN SMALL LETTER N WITH ACUTE',
    0x0147: 'LATIN CAPITAL LETTER N WITH CARON',
    0x0148: 'LATIN SMALL LETTER N WITH CARON',
    0x0150: 'LATIN CAPITAL LETTER O WITH DOUBLE ACUTE',
    0x0151: 'LATIN SMALL LETTER O WITH DOUBLE ACUTE',
    0x0152: 'LATIN CAPITAL LIGATURE OE',
    0x0153: 'LATIN SMALL LIGATURE OE',
    0x0158: 'LATIN CAPITAL LETTER R WITH CARON',
    0x0159: 'LATIN SMALL LETTER R WITH CARON',
    0x015A: 'LATIN CAPITAL LETTER S WITH ACUTE',
    0x015B: 'LATIN SMALL LETTER S WITH ACUTE',
    0x0160: 'LATIN CAPITAL LETTER S WITH CARON',
    0x0161: 'LATIN SMALL LETTER S WITH CARON',
    0x0164: 'LATIN CAPITAL LETTER T WITH CARON',
    0x0165: 'LATIN SMALL LETTER T WITH CARON',
    0x016E: 'LATIN CAPITAL LETTER U WITH RING ABOVE',
    0x016F: 'LATIN SMALL LETTER U WITH RING ABOVE',
    0x0170: 'LATIN CAPITAL LETTER U WITH DOUBLE ACUTE',
    0x0171: 'LATIN SMALL LETTER U WITH DOUBLE ACUTE',
    0x0178: 'LATIN CAPITAL LETTER Y WITH DIAERESIS',
    0x0179: 'LATIN CAPITAL LETTER Z WITH ACUTE',
    0x017A: 'LATIN SMALL LETTER Z WITH ACUTE',
    0x017B: 'LATIN CAPITAL LETTER Z WITH DOT ABOVE',
    0x017C: 'LATIN SMALL LETTER Z WITH DOT ABOVE',
    0x017D: 'LATIN CAPITAL LETTER Z WITH CARON',
    0x017E: 'LATIN SMALL LETTER Z WITH CARON'
  };
  
  if (latinExtended[codePoint]) return latinExtended[codePoint];
  
  // Common symbols and punctuation
  const commonNames = {
    0x0020: 'SPACE',
    0x0021: 'EXCLAMATION MARK',
    0x0022: 'QUOTATION MARK',
    0x0023: 'NUMBER SIGN',
    0x0024: 'DOLLAR SIGN',
    0x0025: 'PERCENT SIGN',
    0x0026: 'AMPERSAND',
    0x0027: 'APOSTROPHE',
    0x0028: 'LEFT PARENTHESIS',
    0x0029: 'RIGHT PARENTHESIS',
    0x002A: 'ASTERISK',
    0x002B: 'PLUS SIGN',
    0x002C: 'COMMA',
    0x002D: 'HYPHEN-MINUS',
    0x002E: 'FULL STOP',
    0x002F: 'SOLIDUS',
    0x003A: 'COLON',
    0x003B: 'SEMICOLON',
    0x003C: 'LESS-THAN SIGN',
    0x003D: 'EQUALS SIGN',
    0x003E: 'GREATER-THAN SIGN',
    0x003F: 'QUESTION MARK',
    0x0040: 'COMMERCIAL AT',
    0x005B: 'LEFT SQUARE BRACKET',
    0x005C: 'REVERSE SOLIDUS',
    0x005D: 'RIGHT SQUARE BRACKET',
    0x005E: 'CIRCUMFLEX ACCENT',
    0x005F: 'LOW LINE',
    0x0060: 'GRAVE ACCENT',
    0x007B: 'LEFT CURLY BRACKET',
    0x007C: 'VERTICAL LINE',
    0x007D: 'RIGHT CURLY BRACKET',
    0x007E: 'TILDE',
    0x00A1: 'INVERTED EXCLAMATION MARK',
    0x00A2: 'CENT SIGN',
    0x00A3: 'POUND SIGN',
    0x00A4: 'CURRENCY SIGN',
    0x00A5: 'YEN SIGN',
    0x00A7: 'SECTION SIGN',
    0x00A9: 'COPYRIGHT SIGN',
    0x00AB: 'LEFT-POINTING DOUBLE ANGLE QUOTATION MARK',
    0x00AE: 'REGISTERED SIGN',
    0x00B0: 'DEGREE SIGN',
    0x00B1: 'PLUS-MINUS SIGN',
    0x00B2: 'SUPERSCRIPT TWO',
    0x00B3: 'SUPERSCRIPT THREE',
    0x00B5: 'MICRO SIGN',
    0x00B6: 'PILCROW SIGN',
    0x00B7: 'MIDDLE DOT',
    0x00B9: 'SUPERSCRIPT ONE',
    0x00BB: 'RIGHT-POINTING DOUBLE ANGLE QUOTATION MARK',
    0x00BF: 'INVERTED QUESTION MARK',
    0x00D7: 'MULTIPLICATION SIGN',
    0x00F7: 'DIVISION SIGN'
  };
  
  if (commonNames[codePoint]) return commonNames[codePoint];
  
  // Basic Latin letters
  if (codePoint >= 0x0041 && codePoint <= 0x005A) {
    return 'LATIN CAPITAL LETTER ' + String.fromCodePoint(codePoint);
  }
  if (codePoint >= 0x0061 && codePoint <= 0x007A) {
    return 'LATIN SMALL LETTER ' + String.fromCodePoint(codePoint).toUpperCase();
  }
  if (codePoint >= 0x0030 && codePoint <= 0x0039) {
    const digitNames = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];
    return 'DIGIT ' + digitNames[codePoint - 0x0030];
  }
  
  // Greek letters
  if (codePoint >= 0x0391 && codePoint <= 0x03C9) {
    const translit = getTransliteration(state.currentBlock, codePoint);
    if (translit) return 'GREEK ' + (codePoint < 0x03B1 ? 'CAPITAL' : 'SMALL') + ' LETTER ' + translit.toUpperCase();
  }
  
  // Cyrillic letters
  if (codePoint >= 0x0400 && codePoint <= 0x04FF) {
    const isCapital = codePoint < 0x0430 || (codePoint >= 0x0400 && codePoint <= 0x040F);
    const translit = getTransliteration(state.currentBlock, codePoint);
    if (translit) return 'CYRILLIC ' + (isCapital ? 'CAPITAL' : 'SMALL') + ' LETTER ' + translit.toUpperCase();
    return 'CYRILLIC ' + (isCapital ? 'CAPITAL' : 'SMALL') + ' LETTER';
  }
  
  // Hebrew letters
  if (codePoint >= 0x05D0 && codePoint <= 0x05EA) {
    const hebrewNames = {
      0x05D0: 'ALEF', 0x05D1: 'BET', 0x05D2: 'GIMEL', 0x05D3: 'DALET',
      0x05D4: 'HE', 0x05D5: 'VAV', 0x05D6: 'ZAYIN', 0x05D7: 'HET',
      0x05D8: 'TET', 0x05D9: 'YOD', 0x05DA: 'FINAL KAF', 0x05DB: 'KAF',
      0x05DC: 'LAMED', 0x05DD: 'FINAL MEM', 0x05DE: 'MEM', 0x05DF: 'FINAL NUN',
      0x05E0: 'NUN', 0x05E1: 'SAMEKH', 0x05E2: 'AYIN', 0x05E3: 'FINAL PE',
      0x05E4: 'PE', 0x05E5: 'FINAL TSADI', 0x05E6: 'TSADI', 0x05E7: 'QOF',
      0x05E8: 'RESH', 0x05E9: 'SHIN', 0x05EA: 'TAV'
    };
    if (hebrewNames[codePoint]) return 'HEBREW LETTER ' + hebrewNames[codePoint];
  }
  
  // Arabic letters (basic)
  if (codePoint >= 0x0621 && codePoint <= 0x064A) {
    const translit = getTransliteration(state.currentBlock, codePoint);
    if (translit) return 'ARABIC LETTER ' + translit.toUpperCase();
  }
  
  // Hiragana
  if (codePoint >= 0x3041 && codePoint <= 0x3096) {
    const translit = getTransliteration(state.currentBlock, codePoint);
    if (translit) return 'HIRAGANA LETTER ' + translit.toUpperCase();
    return 'HIRAGANA LETTER';
  }
  
  // Katakana
  if (codePoint >= 0x30A1 && codePoint <= 0x30FA) {
    const translit = getTransliteration(state.currentBlock, codePoint);
    if (translit) return 'KATAKANA LETTER ' + translit.toUpperCase();
    return 'KATAKANA LETTER';
  }
  
  // Generate descriptive name based on character properties
  const char = String.fromCodePoint(codePoint);
  const hexCode = codePoint.toString(16).toUpperCase().padStart(4, '0');
  
  // Check if it's a letter
  if (/\p{Letter}/u.test(char)) {
    const blockName = state.currentBlock ? state.currentBlock.toUpperCase() : 'UNICODE';
    return blockName + ' LETTER (U+' + hexCode + ')';
  }
  
  // Check if it's a number
  if (/\p{Number}/u.test(char)) {
    const blockName = state.currentBlock ? state.currentBlock.toUpperCase() : 'UNICODE';
    return blockName + ' DIGIT (U+' + hexCode + ')';
  }
  
  // Check if it's punctuation
  if (/\p{Punctuation}/u.test(char)) {
    const blockName = state.currentBlock ? state.currentBlock.toUpperCase() : 'UNICODE';
    return blockName + ' PUNCTUATION (U+' + hexCode + ')';
  }
  
  // Check if it's a symbol
  if (/\p{Symbol}/u.test(char)) {
    const blockName = state.currentBlock ? state.currentBlock.toUpperCase() : 'UNICODE';
    return blockName + ' SYMBOL (U+' + hexCode + ')';
  }
  
  // Default: show block name with code point
  const blockName = state.currentBlock ? state.currentBlock.toUpperCase() : 'UNICODE';
  return blockName + ' (U+' + hexCode + ')';
}

/**
 * Shows a Unicode info popup on long-press of a keyboard key.
 * Displays: large character preview (clickable to insert), codepoint (U+, hex, decimal), character name.
 * If the character has accented variants, shows them in a grid below the info section.
 * Positioned near the pressed key using fixed positioning.
 * @param {HTMLElement} keyBtn - The keyboard key button that was long-pressed
 */
function showUnicodeInfoPopup(keyBtn) {
  const char = keyBtn.dataset.char;
  // Use actual displayed character's code point, not stored base code
  const code = char.codePointAt(0);
  const baseChar = keyBtn.dataset.baseChar || char;
  const variants = accentedVariants[baseChar];
  
  // Store the original character that opened this popup
  state.popupOriginalChar = char;
  
  const popup = document.getElementById('variants-popup');
  if (!popup) return;
  
  popup.innerHTML = '';
  
  // Add close button
  const closeBtn = document.createElement('button');
  closeBtn.className = 'variants-popup-close';
  closeBtn.innerHTML = '×';
  closeBtn.title = kt('keyboard.close', 'Close');
  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    hideVariantsPopup();
  });
  popup.appendChild(closeBtn);
  
  // Unicode info section
  const infoSection = document.createElement('div');
  infoSection.className = 'unicode-info-section';
  
  const hexCode = code.toString(16).toUpperCase().padStart(4, '0');
  const charName = getUnicodeName(code);
  
  const charDisplay = document.createElement('div');
  charDisplay.className = 'unicode-info-char';
  charDisplay.textContent = char;
  charDisplay.title = kt('keyboard.click_to_insert', 'Click to insert');
  charDisplay.addEventListener('click', () => {
    addToOutput(char, isLetter(char));
    hideVariantsPopup();
  });
  infoSection.appendChild(charDisplay);
  
  const details = document.createElement('div');
  details.className = 'unicode-info-details';
  details.innerHTML = `
    <div class="unicode-info-row"><span class="info-label">U+</span><span class="info-value">${hexCode}</span></div>
    <div class="unicode-info-row"><span class="info-label">Hex:</span><span class="info-value">0x${hexCode}</span></div>
    <div class="unicode-info-row"><span class="info-label">Dec:</span><span class="info-value">${code}</span></div>
    <div class="unicode-info-row unicode-info-name"><span class="info-value">${charName}</span></div>
  `;
  infoSection.appendChild(details);
  
  popup.appendChild(infoSection);
  
  // Variants section (if any)
  if (variants && variants.length > 0) {
    const variantsSection = document.createElement('div');
    variantsSection.className = 'variants-section';
    
    const variantsTitle = document.createElement('div');
    variantsTitle.className = 'variants-title';
    variantsTitle.textContent = kt('keyboard.variants', 'Variants');
    variantsSection.appendChild(variantsTitle);
    
    const grid = document.createElement('div');
    grid.className = 'variants-grid';
    
    variants.forEach(v => {
      const vCode = v.codePointAt(0);
      const vHex = vCode.toString(16).toUpperCase().padStart(4, '0');
      
      const btn = document.createElement('button');
      btn.className = 'variant-key';
      btn.dataset.char = v;
      btn.title = `U+${vHex}`;
      
      const charSpan = document.createElement('span');
      charSpan.className = 'key-char';
      charSpan.textContent = v;
      btn.appendChild(charSpan);
      
      grid.appendChild(btn);
    });
    
    variantsSection.appendChild(grid);
    popup.appendChild(variantsSection);
  }
  
  // Position popup near the key using fixed positioning
  const rect = keyBtn.getBoundingClientRect();
  positionPopupNearElement(popup, rect);
}

/**
 * Shows a Unicode info popup for a specific character (used when long-pressing a variant key).
 * Displays the character's Unicode info and the original character's full variant set
 * (excluding the currently displayed character). This allows navigating between related variants.
 * Maintains the popup's current position and adjusts to keep it within the viewport.
 * @param {string} char - The character to display info for
 */
function showUnicodeInfoPopupForChar(char) {
  const code = char.codePointAt(0);
  
  // Use the original character's variants, not the current variant's
  const originalChar = state.popupOriginalChar || char;
  const originalVariants = accentedVariants[originalChar] || [];
  
  // Build the list: original char first, then all variants (excluding current char)
  const allChars = [originalChar, ...originalVariants.filter(v => v !== originalChar)];
  
  const popup = document.getElementById('variants-popup');
  if (!popup) return;
  
  popup.innerHTML = '';
  
  // Add close button
  const closeBtn = document.createElement('button');
  closeBtn.className = 'variants-popup-close';
  closeBtn.innerHTML = '×';
  closeBtn.title = kt('keyboard.close', 'Close');
  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    hideVariantsPopup();
  });
  popup.appendChild(closeBtn);
  
  // Unicode info section for current character
  const infoSection = document.createElement('div');
  infoSection.className = 'unicode-info-section';
  
  const hexCode = code.toString(16).toUpperCase().padStart(4, '0');
  const charName = getUnicodeName(code);
  
  const charDisplay = document.createElement('div');
  charDisplay.className = 'unicode-info-char';
  charDisplay.textContent = char;
  charDisplay.title = kt('keyboard.click_to_insert', 'Click to insert');
  charDisplay.addEventListener('click', () => {
    addToOutput(char, isLetter(char));
    hideVariantsPopup();
  });
  infoSection.appendChild(charDisplay);
  
  const details = document.createElement('div');
  details.className = 'unicode-info-details';
  details.innerHTML = `
    <div class="unicode-info-row"><span class="info-label">U+</span><span class="info-value">${hexCode}</span></div>
    <div class="unicode-info-row"><span class="info-label">Hex:</span><span class="info-value">0x${hexCode}</span></div>
    <div class="unicode-info-row"><span class="info-label">Dec:</span><span class="info-value">${code}</span></div>
    <div class="unicode-info-row unicode-info-name"><span class="info-value">${charName}</span></div>
  `;
  infoSection.appendChild(details);
  
  popup.appendChild(infoSection);
  
  // Variants section - always show if original had variants
  if (allChars.length > 1) {
    const variantsSection = document.createElement('div');
    variantsSection.className = 'variants-section';
    
    const variantsTitle = document.createElement('div');
    variantsTitle.className = 'variants-title';
    variantsTitle.textContent = kt('keyboard.variants', 'Variants');
    variantsSection.appendChild(variantsTitle);
    
    const grid = document.createElement('div');
    grid.className = 'variants-grid';
    
    allChars.forEach(v => {
      // Skip the current character being displayed
      if (v === char) return;
      
      const vCode = v.codePointAt(0);
      const vHex = vCode.toString(16).toUpperCase().padStart(4, '0');
      
      const btn = document.createElement('button');
      btn.className = 'variant-key';
      btn.dataset.char = v;
      btn.title = `U+${vHex}`;
      
      const charSpan = document.createElement('span');
      charSpan.className = 'key-char';
      charSpan.textContent = v;
      btn.appendChild(charSpan);
      
      grid.appendChild(btn);
    });
    
    variantsSection.appendChild(grid);
    popup.appendChild(variantsSection);
  }
  
  // Recalculate popup position after content change
  popup.style.position = 'fixed';
  popup.style.display = 'block';
  
  // Get popup dimensions and recalculate position
  const popupRect = popup.getBoundingClientRect();
  let top = parseFloat(popup.style.top) || 100;
  let left = parseFloat(popup.style.left) || 100;
  
  // Ensure popup stays within viewport
  if (left + popupRect.width > window.innerWidth - 10) {
    left = window.innerWidth - popupRect.width - 10;
  }
  if (left < 10) left = 10;
  
  if (top + popupRect.height > window.innerHeight - 10) {
    top = window.innerHeight - popupRect.height - 10;
  }
  if (top < 10) top = 10;
  
  popup.style.top = `${top}px`;
  popup.style.left = `${left}px`;
}

/**
 * Positions a popup element near a reference element using fixed positioning.
 * Tries to place the popup below the element; if insufficient vertical space, places it above.
 * Clamps horizontally and vertically to stay within viewport bounds (10px margin).
 * @param {HTMLElement} popup - The popup element to position
 * @param {DOMRect} rect - Bounding rectangle of the reference element
 */
function positionPopupNearElement(popup, rect) {
  popup.style.position = 'fixed';
  popup.style.display = 'block';
  
  // Try to position below the key first
  let top = rect.bottom + 5;
  let left = rect.left;
  
  // Get popup dimensions after it's visible
  const popupRect = popup.getBoundingClientRect();
  
  // Ensure popup stays within viewport horizontally
  if (left + popupRect.width > window.innerWidth - 10) {
    left = window.innerWidth - popupRect.width - 10;
  }
  if (left < 10) {
    left = 10;
  }
  
  // Ensure popup stays within viewport vertically
  // If not enough space below, position above the key
  if (top + popupRect.height > window.innerHeight - 10) {
    top = rect.top - popupRect.height - 5;
  }
  if (top < 10) {
    top = 10;
  }
  
  popup.style.left = `${left}px`;
  popup.style.top = `${top}px`;
}
