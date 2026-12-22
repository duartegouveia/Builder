import '../relation-builder.js';
import { startSheetSession } from './sheet-session.js';

const id = location.hash.slice(1);
const frame = window.frameElement;
const notify = (detail) => {
  frame?.dispatchEvent(new CustomEvent('sheet-step', { detail }));
  window.dispatchEvent(new CustomEvent('sheet-step', { detail }));
};
window.sheetDemo = () => session.showDemo();
const session = startSheetSession(id, notify);
window.addEventListener('pagehide', session.dispose, { once: true });
