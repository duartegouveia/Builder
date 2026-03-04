import { hslToHex, hexToHsl, generateHarmony, hslFromWheelXY, wheelXYFromHsl } from '../core/color-harmony.js';

/**
 * Creates an interactive HSL color wheel with draggable handles on an HTML canvas.
 *
 * The wheel displays a full 360° hue ring with saturation increasing from center to edge.
 * Five color handles are rendered on the wheel; dragging the primary handle (index 0)
 * recalculates all handles using the selected harmony strategy, while dragging any
 * secondary handle switches to custom mode (no automatic harmony recalculation).
 *
 * Pattern: Factory function returning a public API object (revealing module pattern).
 * Canvas is drawn at 2× resolution for retina/HiDPI display clarity.
 *
 * @param {HTMLElement} container - DOM element to append the color wheel into.
 * @param {Object} [options={}] - Configuration options.
 * @param {number} [options.size=200] - Pixel size (width and height) of the wheel.
 * @param {Function} [options.onChange] - Callback invoked with `(colors: string[], isCustom: boolean)` on color changes.
 * @param {string} [options.strategy='analogous'] - Initial harmony strategy name (e.g., 'analogous', 'complementary', 'triadic').
 * @param {string[]} [options.colors] - Initial array of 5 hex color strings.
 * @returns {{ setColors: Function, setStrategy: Function, getColors: Function, getStrategy: Function, getIsCustom: Function, destroy: Function, render: Function }}
 */
export function createColorWheel(container, options = {}) {
  const size = options.size || 200;
  const radius = size / 2 - 10;
  const cx = size / 2;
  const cy = size / 2;
  const onChange = options.onChange || (() => {});

  let strategy = options.strategy || 'analogous';
  let colors = options.colors || ['#2563eb', '#0d9488', '#f59e0b', '#8b5cf6', '#ec4899'];
  let handles = colors.map(hex => {
    const hsl = hexToHsl(hex);
    const pos = wheelXYFromHsl(hsl.h, hsl.s, cx, cy, radius);
    return { ...pos, hsl, hex };
  });
  let dragging = -1;
  let isCustom = false;

  const wrapper = document.createElement('div');
  wrapper.className = 'cw-wrapper';
  wrapper.style.cssText = `position:relative;width:${size}px;height:${size}px;`;

  const canvas = document.createElement('canvas');
  canvas.width = size * 2;
  canvas.height = size * 2;
  canvas.style.cssText = `width:${size}px;height:${size}px;cursor:crosshair;`;
  wrapper.appendChild(canvas);
  container.appendChild(wrapper);

  const ctx = canvas.getContext('2d');

  /**
   * Draws the HSL color wheel onto the canvas at 2× scale.
   *
   * Iterates through 360 degrees of hue and for each degree sweeps radially
   * from center to edge, drawing small filled rectangles colored by HSL values.
   * Saturation maps linearly from 0 (center) to 100% (edge); lightness is fixed at 50%.
   * A subtle circular border is drawn around the wheel perimeter.
   *
   * Note: Uses a pixel-filling approach (3×3 rects at 2px radial steps) rather than
   * a single conic gradient, which ensures consistent rendering across browsers but
   * is more CPU-intensive. For larger wheel sizes, performance could be a concern.
   */
  function drawWheel() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = 2;
    const sCx = cx * scale, sCy = cy * scale, sR = radius * scale;

    for (let angle = 0; angle < 360; angle += 1) {
      for (let r = 0; r <= sR; r += 2) {
        const rad = (angle * Math.PI) / 180;
        const x = sCx + Math.cos(rad) * r;
        const y = sCy + Math.sin(rad) * r;
        const sat = r / sR;
        ctx.fillStyle = `hsl(${angle}, ${sat * 100}%, 50%)`;
        ctx.fillRect(x - 1, y - 1, 3, 3);
      }
    }

    ctx.beginPath();
    ctx.arc(sCx, sCy, sR + 1, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  /**
   * Draws the draggable color handles and connecting lines on top of the wheel.
   *
   * Lines are drawn from the primary handle (index 0) to each secondary handle
   * to visualize the harmony relationship. Each handle is rendered as a filled
   * circle with a white border and outer shadow, displaying its 1-based index
   * number. The primary handle is drawn slightly larger (radius 14 vs 10) with
   * a thicker border (3px vs 2px) to distinguish it visually.
   *
   * Rendering uses 2× scale coordinates matching the canvas resolution.
   */
  function drawHandles() {
    const scale = 2;
    ctx.save();

    for (let i = 1; i < handles.length; i++) {
      ctx.beginPath();
      ctx.moveTo(handles[0].x * scale, handles[0].y * scale);
      ctx.lineTo(handles[i].x * scale, handles[i].y * scale);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    handles.forEach((h, i) => {
      const sx = h.x * scale, sy = h.y * scale;
      const r = i === 0 ? 14 : 10;
      const bw = i === 0 ? 3 : 2;

      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fillStyle = h.hex;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = bw;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(sx, sy, r + bw, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = `bold ${10 * scale}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), sx, sy);
    });

    ctx.restore();
  }

  /**
   * Full render pass: redraws the wheel background and all handles.
   */
  function render() {
    drawWheel();
    drawHandles();
  }

  /**
   * Converts a mouse or touch event to canvas-local coordinates.
   *
   * Supports both MouseEvent and TouchEvent by checking for `e.touches`.
   * Normalizes coordinates to the logical canvas size (not the 2× physical size).
   *
   * @param {MouseEvent|TouchEvent} e - The input event.
   * @returns {{ x: number, y: number }} Coordinates in logical canvas space.
   */
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * size,
      y: ((clientY - rect.top) / rect.height) * size
    };
  }

  /**
   * Tests which handle (if any) is under the given coordinates.
   *
   * Iterates handles in reverse order so that top-most (last-drawn) handles
   * take priority. Uses a 15px hit radius for comfortable touch/click targeting.
   *
   * @param {number} mx - X coordinate in logical canvas space.
   * @param {number} my - Y coordinate in logical canvas space.
   * @returns {number} Index of the hit handle, or -1 if none.
   */
  function hitTest(mx, my) {
    for (let i = handles.length - 1; i >= 0; i--) {
      const dx = mx - handles[i].x, dy = my - handles[i].y;
      if (dx * dx + dy * dy < 15 * 15) return i;
    }
    return -1;
  }

  /**
   * Clamps a point to the wheel's circular boundary.
   *
   * If the point is within the wheel radius, returns it unchanged.
   * Otherwise, projects it onto the wheel's circumference along the
   * line from center to the point.
   *
   * @param {number} x - X coordinate.
   * @param {number} y - Y coordinate.
   * @returns {{ x: number, y: number }} Clamped coordinates.
   */
  function clampToWheel(x, y) {
    const dx = x - cx, dy = y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= radius) return { x, y };
    return { x: cx + (dx / dist) * radius, y: cy + (dy / dist) * radius };
  }

  /**
   * Updates a handle's position and color from a drag interaction.
   *
   * Clamps the position to the wheel boundary, converts to HSL, and updates
   * the handle's data. If the primary handle (index 0) is dragged and mode is
   * not custom, all 5 handles are recalculated using the current harmony strategy.
   * Dragging any non-primary handle sets `isCustom = true`, disabling automatic
   * harmony recalculation for subsequent primary handle drags.
   *
   * Triggers a full re-render and invokes the `onChange` callback.
   *
   * @param {number} idx - Index of the handle being dragged.
   * @param {number} mx - New X position in logical canvas space.
   * @param {number} my - New Y position in logical canvas space.
   */
  function updateFromDrag(idx, mx, my) {
    const pos = clampToWheel(mx, my);
    const hsl = hslFromWheelXY(pos.x, pos.y, cx, cy, radius);
    handles[idx] = { x: pos.x, y: pos.y, hsl, hex: hslToHex(hsl.h, hsl.s, hsl.l) };

    if (idx === 0 && !isCustom) {
      const newColors = generateHarmony(hsl.h, hsl.s, hsl.l, strategy);
      for (let i = 0; i < 5; i++) {
        const c = newColors[i];
        const p = wheelXYFromHsl(c.h, c.s, cx, cy, radius);
        handles[i] = { x: p.x, y: p.y, hsl: { h: c.h, s: c.s, l: c.l }, hex: c.hex };
      }
    } else if (idx !== 0) {
      isCustom = true;
    }

    colors = handles.map(h => h.hex);
    render();
    onChange(colors, isCustom);
  }

  /**
   * Handles mousedown/touchstart: identifies which handle was clicked and begins drag.
   * Calls `preventDefault()` to suppress default touch scrolling behavior.
   *
   * @param {MouseEvent|TouchEvent} e - The pointer-down event.
   */
  function onDown(e) {
    e.preventDefault();
    const pos = getCanvasPos(e);
    dragging = hitTest(pos.x, pos.y);
  }

  /**
   * Handles mousemove/touchmove: updates the dragged handle's position if active.
   * No-ops if no handle is currently being dragged (`dragging < 0`).
   *
   * @param {MouseEvent|TouchEvent} e - The pointer-move event.
   */
  function onMove(e) {
    if (dragging < 0) return;
    e.preventDefault();
    const pos = getCanvasPos(e);
    updateFromDrag(dragging, pos.x, pos.y);
  }

  /**
   * Handles mouseup/touchend: ends the current drag operation.
   */
  function onUp() { dragging = -1; }

  canvas.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: false });
  window.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onUp);

  /**
   * Replaces the current colors with a new set of hex values and re-renders.
   *
   * Each hex color is converted to HSL and positioned on the wheel.
   * Does not change the `isCustom` flag or harmony strategy.
   *
   * @param {string[]} hexArray - Array of hex color strings (should contain 5 elements).
   */
  function setColors(hexArray) {
    colors = [...hexArray];
    handles = colors.map(hex => {
      const hsl = hexToHsl(hex);
      const pos = wheelXYFromHsl(hsl.h, hsl.s, cx, cy, radius);
      return { ...pos, hsl, hex };
    });
    render();
  }

  /**
   * Changes the harmony strategy and recalculates all handles from the primary handle's HSL.
   *
   * Resets `isCustom` to false, regenerates the 5-color harmony from the current
   * primary handle position, updates all handle positions, and invokes `onChange`.
   *
   * @param {string} s - Harmony strategy name (e.g., 'analogous', 'complementary', 'triadic', 'split-complementary', 'tetradic').
   */
  function setStrategy(s) {
    strategy = s;
    isCustom = false;
    const base = handles[0].hsl;
    const newColors = generateHarmony(base.h, base.s, base.l, strategy);
    for (let i = 0; i < 5; i++) {
      const c = newColors[i];
      const p = wheelXYFromHsl(c.h, c.s, cx, cy, radius);
      handles[i] = { x: p.x, y: p.y, hsl: { h: c.h, s: c.s, l: c.l }, hex: c.hex };
    }
    colors = handles.map(h => h.hex);
    render();
    onChange(colors, false);
  }

  /**
   * Returns a copy of the current 5-color hex array.
   * @returns {string[]}
   */
  function getColors() { return [...colors]; }

  /**
   * Returns the current harmony strategy name.
   * @returns {string}
   */
  function getStrategy() { return strategy; }

  /**
   * Returns whether the user has manually moved a secondary handle,
   * breaking the automatic harmony relationship.
   * @returns {boolean}
   */
  function getIsCustom() { return isCustom; }

  /**
   * Removes all event listeners and detaches the wheel DOM element.
   * Should be called when the color wheel is no longer needed to prevent memory leaks
   * from the window-level mousemove/mouseup/touchmove/touchend listeners.
   */
  function destroy() {
    canvas.removeEventListener('mousedown', onDown);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    canvas.removeEventListener('touchstart', onDown);
    window.removeEventListener('touchmove', onMove);
    window.removeEventListener('touchend', onUp);
    wrapper.remove();
  }

  render();

  return { setColors, setStrategy, getColors, getStrategy, getIsCustom, destroy, render };
}
