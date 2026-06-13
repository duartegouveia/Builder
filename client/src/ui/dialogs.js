/**
 * @file ui/dialogs.js — Generic modal/notification + QR utilities
 *
 * Self-contained, dependency-free UI helpers extracted from the Relation
 * Builder God object. These functions operate purely on the DOM (and a
 * couple of CSS classes shipped in styles.css) and hold no module-level
 * state, so they need no dependency injection.
 *
 * Exposed helpers:
 * - showConfirmDialog — modal Confirm/Cancel dialog
 * - showToast — transient toast notification
 * - showGenericDialog — generic titled modal with arbitrary HTML body
 * - renderQrToCanvas / generateQrMatrix — simplified QR rendering
 */

/**
 * Displays a modal confirmation dialog with Confirm/Cancel buttons.
 * Creates an overlay with programmatic DOM construction. Auto-focuses the confirm button.
 * @param {string} message - The confirmation message text
 * @param {Function} onConfirm - Callback invoked when user clicks confirm
 * @param {object} [options] - Dialog options
 * @param {string} [options.confirmText='Confirmar'] - Confirm button label
 * @param {string} [options.cancelText='Cancelar'] - Cancel button label
 * @param {string} [options.type='danger'] - Button style type (maps to btn-{type} CSS class)
 */
export function showConfirmDialog(message, onConfirm, options = {}) {
  const { confirmText = 'Confirmar', cancelText = 'Cancelar', type = 'danger' } = options;
  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog';
  const msg = document.createElement('p');
  msg.className = 'confirm-dialog-message';
  msg.textContent = message;
  dialog.appendChild(msg);
  const btnRow = document.createElement('div');
  btnRow.className = 'confirm-dialog-buttons';
  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'btn btn-outline';
  cancelBtn.textContent = cancelText;
  cancelBtn.addEventListener('click', () => overlay.remove());
  const confirmBtn = document.createElement('button');
  confirmBtn.className = `btn btn-${type}`;
  confirmBtn.textContent = confirmText;
  confirmBtn.addEventListener('click', () => { overlay.remove(); onConfirm(); });
  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(confirmBtn);
  dialog.appendChild(btnRow);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  confirmBtn.focus();
}

/**
 * Shows a temporary toast notification message. Creates a toast container if needed.
 * Toasts auto-dismiss after duration and can be manually closed via the ✕ button.
 * @param {string} message - Toast message text
 * @param {string} [type='info'] - Toast type ('info', 'success', 'error', 'warning')
 * @param {number} [duration=3000] - Auto-dismiss duration in milliseconds
 * @param {object} [options] - Optional action button config
 * @param {string} [options.actionLabel] - Label for an inline action button (e.g. "Undo")
 * @param {Function} [options.onAction] - Callback invoked when the action button is clicked; the toast is dismissed afterward
 */
export function showToast(message, type = 'info', duration = 3000, options = {}) {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  const msgSpan = document.createElement('span');
  msgSpan.textContent = message;
  toast.appendChild(msgSpan);

  if (options && options.actionLabel && typeof options.onAction === 'function') {
    const actionBtn = document.createElement('button');
    actionBtn.className = 'toast-action';
    actionBtn.textContent = options.actionLabel;
    actionBtn.addEventListener('click', () => {
      options.onAction();
      removeToast(toast);
    });
    toast.appendChild(actionBtn);
  }

  const closeBtn = document.createElement('button');
  closeBtn.className = 'toast-close';
  closeBtn.textContent = '\u2715';
  closeBtn.addEventListener('click', () => removeToast(toast));
  toast.appendChild(closeBtn);

  container.appendChild(toast);

  const timer = setTimeout(() => removeToast(toast), duration);

  function removeToast(el) {
    clearTimeout(timer);
    el.classList.add('toast-fade-out');
    el.addEventListener('animationend', () => el.remove());
  }
}

/**
 * Shows a generic modal dialog with a title and HTML content.
 * Supports close via button click or clicking outside the dialog.
 * @param {string} title - Dialog title (rendered as HTML inside an h3)
 * @param {string} contentHtml - HTML content for the dialog body
 */
export function showGenericDialog(title, contentHtml) {
  const overlay = document.createElement('div');
  overlay.className = 'generic-dialog-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;';
  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--card-bg,#fff);border-radius:8px;padding:20px;max-width:500px;width:90%;max-height:80vh;overflow:auto;box-shadow:0 4px 20px rgba(0,0,0,0.3);';
  dialog.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;"><h3 style="margin:0;">' + title + '</h3><button style="background:none;border:none;font-size:20px;cursor:pointer;color:var(--text);">✕</button></div><div>' + contentHtml + '</div>';
  dialog.querySelector('button').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
}

/**
 * Renders a QR code matrix onto an HTML canvas element.
 * Uses generateQrMatrix for matrix generation, then draws filled rectangles for dark modules.
 * @param {HTMLCanvasElement} canvas - Target canvas element
 * @param {string} data - Data to encode in the QR code
 * @param {number} size - Canvas size in pixels (square)
 */
export function renderQrToCanvas(canvas, data, size) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const modules = generateQrMatrix(data);
  const cellSize = size / modules.length;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#000000';
  for (let r = 0; r < modules.length; r++) {
    for (let c = 0; c < modules[r].length; c++) {
      if (modules[r][c]) {
        ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
      }
    }
  }
}

/**
 * Generates a simplified QR-like matrix from input data.
 * Places finder patterns at corners and fills data bits in a zigzag pattern.
 * Matrix size scales from 21 to 41 based on data length.
 * @param {*} data - Data to encode (converted to string)
 * @returns {boolean[][]} 2D boolean matrix where true = dark module
 * @note This is a simplified QR implementation — not standards-compliant
 */
export function generateQrMatrix(data) {
  const str = String(data);
  const size = Math.max(21, Math.min(21 + Math.ceil(str.length / 10) * 4, 41));
  const matrix = Array.from({ length: size }, () => Array(size).fill(false));
  function setFinderPattern(row, col) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isEdge = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        if (row + r < size && col + c < size) {
          matrix[row + r][col + c] = isEdge || isInner;
        }
      }
    }
  }
  setFinderPattern(0, 0);
  setFinderPattern(0, size - 7);
  setFinderPattern(size - 7, 0);
  let bitIdx = 0;
  const bits = [];
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    for (let b = 7; b >= 0; b--) bits.push((code >> b) & 1);
  }
  for (let c = size - 1; c >= 1; c -= 2) {
    if (c === 6) c = 5;
    for (let r = 0; r < size; r++) {
      for (let dc = 0; dc < 2; dc++) {
        const col = c - dc;
        if (col < 0 || col >= size) continue;
        if (matrix[r][col]) continue;
        if (r < 9 && col < 9) continue;
        if (r < 9 && col >= size - 8) continue;
        if (r >= size - 8 && col < 9) continue;
        if (bitIdx < bits.length) {
          matrix[r][col] = bits[bitIdx] === 1;
          bitIdx++;
        } else {
          matrix[r][col] = (r + col) % 2 === 0;
        }
      }
    }
  }
  return matrix;
}
