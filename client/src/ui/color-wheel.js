import { hslToHex, hexToHsl, generateHarmony, hslFromWheelXY, wheelXYFromHsl } from '../core/color-harmony.js';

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

  function render() {
    drawWheel();
    drawHandles();
  }

  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * size,
      y: ((clientY - rect.top) / rect.height) * size
    };
  }

  function hitTest(mx, my) {
    for (let i = handles.length - 1; i >= 0; i--) {
      const dx = mx - handles[i].x, dy = my - handles[i].y;
      if (dx * dx + dy * dy < 15 * 15) return i;
    }
    return -1;
  }

  function clampToWheel(x, y) {
    const dx = x - cx, dy = y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= radius) return { x, y };
    return { x: cx + (dx / dist) * radius, y: cy + (dy / dist) * radius };
  }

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

  function onDown(e) {
    e.preventDefault();
    const pos = getCanvasPos(e);
    dragging = hitTest(pos.x, pos.y);
  }

  function onMove(e) {
    if (dragging < 0) return;
    e.preventDefault();
    const pos = getCanvasPos(e);
    updateFromDrag(dragging, pos.x, pos.y);
  }

  function onUp() { dragging = -1; }

  canvas.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: false });
  window.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onUp);

  function setColors(hexArray) {
    colors = [...hexArray];
    handles = colors.map(hex => {
      const hsl = hexToHsl(hex);
      const pos = wheelXYFromHsl(hsl.h, hsl.s, cx, cy, radius);
      return { ...pos, hsl, hex };
    });
    render();
  }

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

  function getColors() { return [...colors]; }
  function getStrategy() { return strategy; }
  function getIsCustom() { return isCustom; }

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
