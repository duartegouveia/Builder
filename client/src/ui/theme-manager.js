import { VISUAL_THEMES, VISUAL_STYLES, FONT_SCALE_STEPS, FONT_SCALE_DEFAULT } from '../core/constants.js';
import { HARMONY_STRATEGIES, COLOR_ROLE_LABELS } from '../core/color-harmony.js';
import { createColorWheel } from './color-wheel.js';
import { escapeHtml } from '../core/utils.js';

/**
 * Initialises the entire theme management UI: dark/light toggle, visual style picker,
 * visual theme picker (with grouped accordion), color-wheel custom palette panel,
 * and font-scale increase/decrease buttons.
 *
 * All user preferences are persisted to `localStorage` under keys prefixed with
 * `relation_`. CSS custom properties (`--palette-*`, `--font-*`, `data-theme`,
 * `data-visual-style`, `data-visual-theme`) are set on `document.documentElement`
 * so that the rest of the app inherits theme changes via CSS variable cascading.
 *
 * The function is called once at app startup and attaches DOM event listeners for
 * interactive controls. It also listens for the custom `languageChanged` window
 * event to re-render labels when the UI language changes.
 *
 * Pattern: imperative DOM construction with closure-scoped state (no framework).
 *
 * @returns {void}
 */
export function initThemeManager() {
  const t = window.t || function(k) { return k; };

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    const savedTheme = localStorage.getItem('relation_theme') || 'light';
    if (savedTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      themeToggle.textContent = '🌙';
    }
    themeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      if (current === 'dark') {
        document.documentElement.removeAttribute('data-theme');
        themeToggle.textContent = '☀️';
        localStorage.setItem('relation_theme', 'light');
      } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        themeToggle.textContent = '🌙';
        localStorage.setItem('relation_theme', 'dark');
      }
    });
  }

  const stylePicker = document.getElementById('visual-style-picker');
  if (stylePicker) {
    const savedStyle = localStorage.getItem('relation_visual_style') || 'default';
    if (savedStyle && savedStyle !== 'default') {
      document.documentElement.setAttribute('data-visual-style', savedStyle);
    }
    const lang = window.currentLang || 'pt';
    const styleSelect = document.createElement('select');
    styleSelect.setAttribute('data-testid', 'select-visual-style');
    styleSelect.style.cssText = 'padding: 4px 8px; border-radius: 6px; border: 1px solid var(--border, #ccc); background: var(--background, #fff); color: var(--foreground, #333); font-size: 13px; cursor: pointer;';
    VISUAL_STYLES.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.label[lang] || s.label.en || s.id;
      if (s.id === savedStyle) opt.selected = true;
      styleSelect.appendChild(opt);
    });
    styleSelect.addEventListener('change', () => {
      const val = styleSelect.value;
      if (val === 'default') {
        document.documentElement.removeAttribute('data-visual-style');
      } else {
        document.documentElement.setAttribute('data-visual-style', val);
      }
      localStorage.setItem('relation_visual_style', val);
    });
    stylePicker.appendChild(styleSelect);
    window.addEventListener('languageChanged', () => {
      const curLang = window.currentLang || 'pt';
      VISUAL_STYLES.forEach((s, i) => {
        if (styleSelect.options[i]) {
          styleSelect.options[i].textContent = s.label[curLang] || s.label.en || s.id;
        }
      });
    });
  }

  const themePicker = document.getElementById('visual-theme-picker');
  if (themePicker) {
    let currentThemeId = localStorage.getItem('relation_visual_theme') || 'default';
    const expandedGroups = {};

    /**
     * Finds the group name that contains a theme with the given id.
     * Iterates through all VISUAL_THEMES groups and their nested themes.
     *
     * @param {string} id - The theme id to search for.
     * @returns {string|null} The group name, or null if not found.
     */
    function findGroupForTheme(id) {
      for (const g of VISUAL_THEMES) {
        for (const th of g.themes) {
          if (th.id === id) return g.group;
        }
      }
      return null;
    }

    /**
     * Collapses all accordion groups in the theme picker, then expands only
     * the group that contains the currently active theme.
     *
     * @returns {void}
     */
    function collapseAllExpandOnlyCurrent() {
      VISUAL_THEMES.forEach(g => { expandedGroups[g.group] = false; });
      const activeGroup = findGroupForTheme(currentThemeId);
      if (activeGroup) expandedGroups[activeGroup] = true;
    }

    collapseAllExpandOnlyCurrent();

    /**
     * Resolves a theme object by its id. Handles the special `'custom'` id by
     * reading the custom palette from localStorage. For built-in themes, searches
     * through all VISUAL_THEMES groups.
     *
     * @param {string} id - Theme id to look up.
     * @returns {Object|null} Theme object with `{id, label, colors, strategy}`, or null.
     */
    function findThemeById(id) {
      if (id === 'custom') {
        const cp = getCustomPalette();
        if (cp && cp.colors) {
          const lang = window.currentLang || 'pt';
          const customLabels = { pt: 'Customizado', en: 'Custom', es: 'Personalizado', fr: 'Personnalisé', it: 'Personalizzato', de: 'Benutzerdefiniert' };
          return { id: 'custom', label: customLabels, colors: cp.colors, strategy: cp.strategy || 'custom' };
        }
        return null;
      }
      for (const g of VISUAL_THEMES) {
        for (const th of g.themes) {
          if (th.id === id) return th;
        }
      }
      return null;
    }

    /**
     * Returns the localised display label for a theme object.
     *
     * @param {Object} th - Theme object with a `label` map keyed by language code.
     * @returns {string} The label in the current language, falling back to English then id.
     */
    function getThemeLabel(th) {
      const lang = window.currentLang || 'pt';
      return th.label[lang] || th.label.en || th.id;
    }

    /**
     * Returns the localised display label for a theme group.
     *
     * @param {Object} g - Group object with a `groupLabel` map keyed by language code.
     * @returns {string} The label in the current language, falling back to English then group key.
     */
    function getGroupLabel(g) {
      const lang = window.currentLang || 'pt';
      return g.groupLabel[lang] || g.groupLabel.en || g.group;
    }

    /**
     * Applies an array of 5 hex colour values to CSS custom properties
     * `--palette-1` through `--palette-5` on the document root element.
     *
     * @param {string[]} colors - Array of 5 hex colour strings.
     * @returns {void}
     */
    function applyCustomPaletteColors(colors) {
      const root = document.documentElement;
      colors.forEach((hex, i) => {
        root.style.setProperty('--palette-' + (i + 1), hex);
      });
    }

    /**
     * Removes the `--palette-1` through `--palette-5` CSS custom properties
     * from the document root, reverting to default/theme-defined values.
     *
     * @returns {void}
     */
    function clearCustomPaletteColors() {
      const root = document.documentElement;
      for (let i = 1; i <= 5; i++) {
        root.style.removeProperty('--palette-' + i);
      }
    }

    /**
     * Reads and parses the custom palette object from localStorage.
     * Returns null on parse failure or if no custom palette is stored.
     *
     * @returns {Object|null} Parsed palette `{colors, strategy, fonts}` or null.
     */
    function getCustomPalette() {
      try { return JSON.parse(localStorage.getItem('relation_custom_palette')); } catch { return null; }
    }

    /**
     * Applies a visual theme by id. For `'custom'`, reads palette from localStorage
     * and sets CSS custom properties directly. For built-in themes, sets the
     * `data-visual-theme` attribute. Persists the choice to localStorage and
     * re-renders the picker UI.
     *
     * @param {string} id - Theme id to apply (`'default'`, `'custom'`, or a built-in id).
     * @returns {void}
     */
    function applyTheme(id) {
      currentThemeId = id;
      if (id === 'custom') {
        document.documentElement.removeAttribute('data-visual-theme');
        const custom = getCustomPalette();
        if (custom && custom.colors) {
          applyCustomPaletteColors(custom.colors);
          if (custom.fonts) {
            Object.entries(custom.fonts).forEach(([k, v]) => {
              if (v) document.documentElement.style.setProperty(k, v);
            });
          }
        }
      } else {
        clearCustomPaletteColors();
        if (id === 'default') {
          document.documentElement.removeAttribute('data-visual-theme');
        } else {
          document.documentElement.setAttribute('data-visual-theme', id);
        }
      }
      localStorage.setItem('relation_visual_theme', id);
      collapseAllExpandOnlyCurrent();
      renderPicker();
    }

    /**
     * Renders (or re-renders) the full theme picker dropdown UI.
     * Builds the display button showing the active theme's colour swatches and label,
     * the dropdown with custom palette option (if saved), and all built-in theme
     * groups as an accordion. Attaches click, keydown and accessibility handlers.
     *
     * Pattern: full DOM rebuild on each call — previous content is cleared via innerHTML.
     *
     * @returns {void}
     */
    function renderPicker() {
      themePicker.innerHTML = '';
      const th = findThemeById(currentThemeId);
      const displayBtn = document.createElement('button');
      displayBtn.className = 'theme-picker-display';
      displayBtn.setAttribute('data-testid', 'button-theme-picker');
      displayBtn.setAttribute('aria-haspopup', 'listbox');
      displayBtn.setAttribute('aria-expanded', 'false');
      displayBtn.type = 'button';
      let swatchHtml = '';
      if (th && th.colors && th.colors.length) {
        swatchHtml = '<span class="theme-picker-swatches">' + th.colors.map(c => '<span class="theme-picker-swatch" style="background:' + c + '"></span>').join('') + '</span>';
      } else {
        swatchHtml = '<span class="theme-picker-icon">🎨</span>';
      }
      displayBtn.innerHTML = swatchHtml + '<span class="theme-picker-label">' + escapeHtml(th ? getThemeLabel(th) : 'Default') + '</span>';
      themePicker.appendChild(displayBtn);

      const dropdown = document.createElement('div');
      dropdown.className = 'theme-picker-dropdown';
      dropdown.setAttribute('role', 'listbox');
      dropdown.setAttribute('aria-label', 'Visual theme');
      dropdown.style.display = 'none';
      themePicker.appendChild(dropdown);

      const customPalette = getCustomPalette();
      if (customPalette && customPalette.colors) {
        const customSection = document.createElement('div');
        customSection.className = 'theme-picker-group';
        const customOpt = document.createElement('div');
        customOpt.className = 'theme-picker-option' + (currentThemeId === 'custom' ? ' active' : '');
        customOpt.setAttribute('data-testid', 'theme-option-custom');
        customOpt.setAttribute('role', 'option');
        customOpt.setAttribute('aria-selected', currentThemeId === 'custom' ? 'true' : 'false');
        customOpt.setAttribute('tabindex', '0');
        const customLang = window.currentLang || 'pt';
        const customLabels = { pt: 'Customizado', en: 'Custom', es: 'Personalizado', fr: 'Personnalisé', it: 'Personalizzato', de: 'Benutzerdefiniert' };
        let customInner = '<span class="theme-picker-swatches">';
        customPalette.colors.forEach(c => { customInner += '<span class="theme-picker-swatch" style="background:' + c + '"></span>'; });
        customInner += '</span>';
        customInner += '<span>' + escapeHtml(customLabels[customLang] || customLabels.en) + '</span>';
        if (currentThemeId === 'custom') customInner += '<span class="theme-picker-check">✓</span>';
        customOpt.innerHTML = customInner;
        customOpt.addEventListener('click', (e) => {
          e.stopPropagation();
          applyTheme('custom');
          dropdown.style.display = 'none';
        });
        customSection.appendChild(customOpt);
        dropdown.appendChild(customSection);
      }

      VISUAL_THEMES.forEach(group => {
        const section = document.createElement('div');
        section.className = 'theme-picker-group';

        const header = document.createElement('div');
        header.className = 'theme-picker-group-header';
        const arrow = document.createElement('span');
        arrow.className = 'theme-picker-arrow';
        arrow.textContent = expandedGroups[group.group] ? '▾' : '▸';
        header.appendChild(arrow);
        const groupTitle = document.createElement('span');
        groupTitle.textContent = getGroupLabel(group);
        header.appendChild(groupTitle);
        section.appendChild(header);

        const body = document.createElement('div');
        body.className = 'theme-picker-group-body';
        body.style.display = expandedGroups[group.group] ? 'block' : 'none';

        group.themes.forEach(theme => {
          const opt = document.createElement('div');
          opt.className = 'theme-picker-option' + (theme.id === currentThemeId ? ' active' : '');
          opt.setAttribute('data-testid', 'theme-option-' + theme.id);
          opt.setAttribute('role', 'option');
          opt.setAttribute('aria-selected', theme.id === currentThemeId ? 'true' : 'false');
          opt.setAttribute('tabindex', '0');
          let inner = '';
          if (theme.colors && theme.colors.length) {
            inner += '<span class="theme-picker-swatches">';
            theme.colors.forEach(c => { inner += '<span class="theme-picker-swatch" style="background:' + c + '"></span>'; });
            inner += '</span>';
          }
          inner += '<span>' + escapeHtml(getThemeLabel(theme)) + '</span>';
          if (theme.id === currentThemeId) {
            inner += '<span class="theme-picker-check">✓</span>';
          }
          opt.innerHTML = inner;
          opt.addEventListener('click', (e) => {
            e.stopPropagation();
            applyTheme(theme.id);
            dropdown.style.display = 'none';
          });
          body.appendChild(opt);
        });

        section.appendChild(body);
        header.addEventListener('click', (e) => {
          e.stopPropagation();
          expandedGroups[group.group] = !expandedGroups[group.group];
          arrow.textContent = expandedGroups[group.group] ? '▾' : '▸';
          body.style.display = expandedGroups[group.group] ? 'block' : 'none';
        });
        dropdown.appendChild(section);
      });

      displayBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = dropdown.style.display !== 'none';
        if (!isOpen) {
          collapseAllExpandOnlyCurrent();
          dropdown.querySelectorAll('.theme-picker-group').forEach(section => {
            const groupHeader = section.querySelector('.theme-picker-group-header');
            const groupBody = section.querySelector('.theme-picker-group-body');
            const groupArrow = section.querySelector('.theme-picker-arrow');
            if (groupHeader && groupBody && groupArrow) {
              const groupKey = Array.from(dropdown.children).indexOf(section);
              const groupName = VISUAL_THEMES[groupKey] ? VISUAL_THEMES[groupKey].group : null;
              if (groupName !== null) {
                groupBody.style.display = expandedGroups[groupName] ? 'block' : 'none';
                groupArrow.textContent = expandedGroups[groupName] ? '▾' : '▸';
              }
            }
          });
        }
        dropdown.style.display = isOpen ? 'none' : 'block';
        displayBtn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
      });

      displayBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          dropdown.style.display = 'none';
          displayBtn.setAttribute('aria-expanded', 'false');
        }
      });

      dropdown.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          dropdown.style.display = 'none';
          displayBtn.setAttribute('aria-expanded', 'false');
          displayBtn.focus();
        }
        if (e.key === 'Enter' || e.key === ' ') {
          const focused = document.activeElement;
          if (focused && focused.classList.contains('theme-picker-option')) {
            e.preventDefault();
            focused.click();
          }
        }
      });
    }

    renderPicker();
    if (currentThemeId === 'custom') {
      const cp = getCustomPalette();
      if (cp && cp.colors) {
        applyCustomPaletteColors(cp.colors);
        if (cp.fonts) {
          Object.entries(cp.fonts).forEach(([k, v]) => {
            if (v) document.documentElement.style.setProperty(k, v);
          });
        }
      }
    } else if (currentThemeId && currentThemeId !== 'default') {
      document.documentElement.setAttribute('data-visual-theme', currentThemeId);
    }

    document.addEventListener('click', (e) => {
      if (!themePicker.contains(e.target)) {
        const dd = themePicker.querySelector('.theme-picker-dropdown');
        if (dd) dd.style.display = 'none';
      }
    });

    window.addEventListener('languageChanged', renderPicker);

    const cwToggle = document.getElementById('color-wheel-toggle');
    if (cwToggle) {
      let cwPanel = null;
      let cwInstance = null;
      let cwCurrentColors = ['#2563eb', '#0d9488', '#f59e0b', '#8b5cf6', '#ec4899'];
      let cwCurrentStrategy = 'analogous';
      let cwCurrentFonts = { '--font-sans': '', '--font-mono': '', '--font-display': '' };

      const savedCustom = getCustomPalette();
      if (savedCustom) {
        if (savedCustom.colors) cwCurrentColors = savedCustom.colors;
        if (savedCustom.strategy) cwCurrentStrategy = savedCustom.strategy;
        if (savedCustom.fonts) cwCurrentFonts = { ...cwCurrentFonts, ...savedCustom.fonts };
      }

      /**
       * Closes and removes the colour-wheel custom palette panel from the DOM.
       * Also destroys the colour-wheel instance to clean up canvas listeners.
       *
       * @returns {void}
       */
      function closeCwPanel() {
        if (cwPanel) {
          if (cwInstance) { cwInstance.destroy(); cwInstance = null; }
          cwPanel.remove();
          cwPanel = null;
        }
      }

      /**
       * Applies palette colours to CSS custom properties in real time (live preview)
       * without persisting to localStorage. Used during colour-wheel interaction.
       *
       * @param {string[]} colors - Array of hex colour strings.
       * @returns {void}
       */
      function applyColorsLive(colors) {
        const root = document.documentElement;
        colors.forEach((hex, i) => { root.style.setProperty('--palette-' + (i + 1), hex); });
      }

      /**
       * Opens the colour-wheel custom palette panel. If already open, closes it (toggle).
       * Builds the full panel UI: harmony strategy selector, colour-wheel canvas,
       * 5 colour swatches with hex inputs and native colour pickers, font family
       * selectors for text/code/display, and Apply/Reset action buttons.
       *
       * The panel is appended to `document.body` and positioned via CSS class `cw-panel`.
       * Colour changes are applied live via `applyColorsLive` and persisted on Apply.
       *
       * @returns {void}
       */
      function openCwPanel() {
        if (cwPanel) { closeCwPanel(); return; }
        const lang = window.currentLang || 'pt';
        cwPanel = document.createElement('div');
        cwPanel.className = 'cw-panel';
        const titleLabels = { pt: 'Paleta de Cores', en: 'Color Palette', es: 'Paleta de Colores', fr: 'Palette de Couleurs', it: 'Tavolozza Colori', de: 'Farbpalette' };
        cwPanel.innerHTML = '<div class="cw-panel-title">' + (titleLabels[lang] || titleLabels.en) + '</div>';

        const harmonySection = document.createElement('div');
        harmonySection.className = 'cw-section';
        const harmonyLabel = document.createElement('div');
        harmonyLabel.className = 'cw-section-label';
        const harmLabelTexts = { pt: 'Harmonia', en: 'Harmony', es: 'Armonía', fr: 'Harmonie', it: 'Armonia', de: 'Harmonie' };
        harmonyLabel.textContent = harmLabelTexts[lang] || harmLabelTexts.en;
        harmonySection.appendChild(harmonyLabel);

        const harmSelect = document.createElement('select');
        harmSelect.className = 'cw-harmony-select';
        harmSelect.setAttribute('data-testid', 'select-harmony');
        HARMONY_STRATEGIES.forEach(s => {
          const opt = document.createElement('option');
          opt.value = s.id;
          opt.textContent = s.label[lang] || s.label.en;
          if (s.id === cwCurrentStrategy) opt.selected = true;
          harmSelect.appendChild(opt);
        });
        harmonySection.appendChild(harmSelect);

        const wheelContainer = document.createElement('div');
        wheelContainer.setAttribute('data-testid', 'color-wheel-container');
        harmonySection.appendChild(wheelContainer);

        const colorsRow = document.createElement('div');
        colorsRow.className = 'cw-colors-row';
        const hexInputs = [];
        const swatchEls = [];
        for (let i = 0; i < 5; i++) {
          const item = document.createElement('div');
          item.className = 'cw-color-item';
          const swatch = document.createElement('div');
          swatch.className = 'cw-color-swatch';
          swatch.style.background = cwCurrentColors[i];
          const colorInput = document.createElement('input');
          colorInput.type = 'color';
          colorInput.value = cwCurrentColors[i];
          colorInput.setAttribute('data-testid', 'input-color-' + i);
          swatch.appendChild(colorInput);
          item.appendChild(swatch);

          const hexInput = document.createElement('input');
          hexInput.type = 'text';
          hexInput.className = 'cw-color-hex';
          hexInput.value = cwCurrentColors[i];
          hexInput.setAttribute('data-testid', 'input-hex-' + i);
          item.appendChild(hexInput);

          const roleLabel = document.createElement('div');
          roleLabel.className = 'cw-color-role';
          const rl = COLOR_ROLE_LABELS[i];
          roleLabel.textContent = rl ? (rl[lang] || rl.en) : '';
          item.appendChild(roleLabel);
          colorsRow.appendChild(item);
          hexInputs.push(hexInput);
          swatchEls.push(swatch);

          colorInput.addEventListener('input', () => {
            cwCurrentColors[i] = colorInput.value;
            hexInput.value = colorInput.value;
            swatch.style.background = colorInput.value;
            applyColorsLive(cwCurrentColors);
            if (cwInstance) cwInstance.setColors(cwCurrentColors);
          });

          hexInput.addEventListener('change', () => {
            let val = hexInput.value.trim();
            if (val.length === 6 && !val.startsWith('#')) val = '#' + val;
            if (/^#[0-9a-fA-F]{6}$/.test(val)) {
              cwCurrentColors[i] = val;
              colorInput.value = val;
              swatch.style.background = val;
              applyColorsLive(cwCurrentColors);
              if (cwInstance) cwInstance.setColors(cwCurrentColors);
            } else {
              hexInput.value = cwCurrentColors[i];
            }
          });
        }
        harmonySection.appendChild(colorsRow);
        cwPanel.appendChild(harmonySection);

        const fontSection = document.createElement('div');
        fontSection.className = 'cw-section';
        const fontLabel = document.createElement('div');
        fontLabel.className = 'cw-section-label';
        const fontLabelTexts = { pt: 'Fontes', en: 'Fonts', es: 'Fuentes', fr: 'Polices', it: 'Caratteri', de: 'Schriften' };
        fontLabel.textContent = fontLabelTexts[lang] || fontLabelTexts.en;
        fontSection.appendChild(fontLabel);

        const fontOptions = [
          { value: '', label: 'Default (system-ui)' },
          { value: 'Inter, system-ui, sans-serif', label: 'Inter' },
          { value: 'Georgia, serif', label: 'Georgia' },
          { value: '"Segoe UI", Tahoma, sans-serif', label: 'Segoe UI' },
          { value: 'Verdana, sans-serif', label: 'Verdana' },
          { value: '"Trebuchet MS", sans-serif', label: 'Trebuchet MS' },
          { value: '"Palatino Linotype", serif', label: 'Palatino' },
          { value: '"Courier New", monospace', label: 'Courier New' },
          { value: 'Consolas, monospace', label: 'Consolas' },
          { value: '"Lucida Console", monospace', label: 'Lucida Console' },
        ];

        const fontEntries = [
          { key: '--font-sans', label: { pt: 'Texto', en: 'Text', es: 'Texto', fr: 'Texte', it: 'Testo', de: 'Text' } },
          { key: '--font-mono', label: { pt: 'Código', en: 'Code', es: 'Código', fr: 'Code', it: 'Codice', de: 'Code' } },
          { key: '--font-display', label: { pt: 'Display', en: 'Display', es: 'Display', fr: 'Display', it: 'Display', de: 'Display' } },
        ];

        fontEntries.forEach(entry => {
          const row = document.createElement('div');
          row.className = 'cw-font-row';
          const lbl = document.createElement('span');
          lbl.className = 'cw-font-label';
          lbl.textContent = entry.label[lang] || entry.label.en;
          row.appendChild(lbl);
          const sel = document.createElement('select');
          sel.className = 'cw-font-select';
          sel.setAttribute('data-testid', 'select-font-' + entry.key);
          fontOptions.forEach(fo => {
            const opt = document.createElement('option');
            opt.value = fo.value;
            opt.textContent = fo.label;
            if (fo.value === (cwCurrentFonts[entry.key] || '')) opt.selected = true;
            sel.appendChild(opt);
          });
          sel.addEventListener('change', () => {
            cwCurrentFonts[entry.key] = sel.value;
            if (sel.value) {
              document.documentElement.style.setProperty(entry.key, sel.value);
            } else {
              document.documentElement.style.removeProperty(entry.key);
            }
          });
          row.appendChild(sel);
          fontSection.appendChild(row);
        });
        cwPanel.appendChild(fontSection);

        const actions = document.createElement('div');
        actions.className = 'cw-actions';
        const applyLabels = { pt: 'Aplicar', en: 'Apply', es: 'Aplicar', fr: 'Appliquer', it: 'Applica', de: 'Anwenden' };
        const resetLabels = { pt: 'Fechar', en: 'Close', es: 'Cerrar', fr: 'Fermer', it: 'Chiudi', de: 'Schließen' };

        const resetBtn = document.createElement('button');
        resetBtn.className = 'cw-btn';
        resetBtn.textContent = resetLabels[lang] || resetLabels.en;
        resetBtn.setAttribute('data-testid', 'button-cw-reset');
        resetBtn.addEventListener('click', () => {
          localStorage.removeItem('relation_custom_palette');
          clearCustomPaletteColors();
          Object.keys(cwCurrentFonts).forEach(k => document.documentElement.style.removeProperty(k));
          cwCurrentFonts = { '--font-sans': '', '--font-mono': '', '--font-display': '' };
          const prevId = currentThemeId === 'custom' ? 'default' : currentThemeId;
          applyTheme(prevId);
          closeCwPanel();
        });
        actions.appendChild(resetBtn);

        const applyBtn = document.createElement('button');
        applyBtn.className = 'cw-btn cw-btn-primary';
        applyBtn.textContent = applyLabels[lang] || applyLabels.en;
        applyBtn.setAttribute('data-testid', 'button-cw-apply');
        applyBtn.addEventListener('click', () => {
          const data = { colors: [...cwCurrentColors], strategy: cwCurrentStrategy, fonts: { ...cwCurrentFonts } };
          localStorage.setItem('relation_custom_palette', JSON.stringify(data));
          applyTheme('custom');
          closeCwPanel();
        });
        actions.appendChild(applyBtn);
        cwPanel.appendChild(actions);

        document.body.appendChild(cwPanel);

        /**
         * Synchronises all 5 colour swatch elements, hex text inputs, and native
         * colour picker inputs with the given colours array.
         *
         * @param {string[]} colors - Array of 5 hex colour strings.
         * @returns {void}
         */
        function syncUI(colors) {
          for (let i = 0; i < 5; i++) {
            hexInputs[i].value = colors[i];
            swatchEls[i].style.background = colors[i];
            const ci = swatchEls[i].querySelector('input[type="color"]');
            if (ci) ci.value = colors[i];
          }
        }

        cwInstance = createColorWheel(wheelContainer, {
          size: 200,
          colors: cwCurrentColors,
          strategy: cwCurrentStrategy,
          onChange: (colors, isCustom) => {
            cwCurrentColors = [...colors];
            syncUI(colors);
            applyColorsLive(colors);
          }
        });

        harmSelect.addEventListener('change', () => {
          cwCurrentStrategy = harmSelect.value;
          if (cwInstance) {
            cwInstance.setStrategy(cwCurrentStrategy);
            cwCurrentColors = cwInstance.getColors();
            syncUI(cwCurrentColors);
            applyColorsLive(cwCurrentColors);
          }
        });
      }

      cwToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        openCwPanel();
      });

      document.addEventListener('click', (e) => {
        if (cwPanel && !cwPanel.contains(e.target) && e.target !== cwToggle) {
          closeCwPanel();
        }
      });
    }
  }

  const fontDecreaseBtn = document.getElementById('font-decrease');
  const fontIncreaseBtn = document.getElementById('font-increase');
  const fontScaleDisplay = document.getElementById('font-scale-display');
  if (fontDecreaseBtn && fontIncreaseBtn && fontScaleDisplay) {
    const savedScale = parseInt(localStorage.getItem('relation_font_scale') || String(FONT_SCALE_DEFAULT), 10);
    let scaleIndex = FONT_SCALE_STEPS.indexOf(savedScale);
    if (scaleIndex === -1) scaleIndex = FONT_SCALE_STEPS.indexOf(FONT_SCALE_DEFAULT);
    /**
     * Applies the current font scale percentage to the document root element's
     * `fontSize` CSS property (as a rem value), updates the display label with
     * the percentage, visually disables the decrease/increase buttons at their
     * respective boundary indices, and persists the chosen scale to localStorage.
     *
     * Relies on the closure-scoped `scaleIndex` to index into `FONT_SCALE_STEPS`.
     *
     * @returns {void}
     */
    const applyFontScale = () => {
      const pct = FONT_SCALE_STEPS[scaleIndex];
      document.documentElement.style.fontSize = (pct / 100) + 'rem';
      fontScaleDisplay.textContent = pct + '%';
      fontDecreaseBtn.style.opacity = scaleIndex === 0 ? '0.4' : '1';
      fontDecreaseBtn.style.cursor = scaleIndex === 0 ? 'not-allowed' : 'pointer';
      fontIncreaseBtn.style.opacity = scaleIndex === FONT_SCALE_STEPS.length - 1 ? '0.4' : '1';
      fontIncreaseBtn.style.cursor = scaleIndex === FONT_SCALE_STEPS.length - 1 ? 'not-allowed' : 'pointer';
      localStorage.setItem('relation_font_scale', String(pct));
    };
    applyFontScale();
    fontDecreaseBtn.addEventListener('click', () => {
      if (scaleIndex > 0) { scaleIndex--; applyFontScale(); }
    });
    fontIncreaseBtn.addEventListener('click', () => {
      if (scaleIndex < FONT_SCALE_STEPS.length - 1) { scaleIndex++; applyFontScale(); }
    });
    fontDecreaseBtn.title = t('relation.common.font_decrease');
    fontIncreaseBtn.title = t('relation.common.font_increase');
    window.addEventListener('languageChanged', () => {
      fontDecreaseBtn.title = t('relation.common.font_decrease');
      fontIncreaseBtn.title = t('relation.common.font_increase');
    });
  }

}
