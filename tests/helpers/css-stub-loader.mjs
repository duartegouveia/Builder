/**
 * Node module-resolution hook that turns any `*.css` import into an empty
 * module. `client/src/material.js` does `import './styles.css'` (and
 * `./css/material.css`), which `node --test` cannot load. Registering this hook
 * via `module.register()` before dynamically importing material.js lets the real
 * hub wiring run under jsdom without a CSS loader.
 */
export async function resolve(specifier, context, nextResolve) {
  if (specifier.endsWith('.css')) {
    return { url: 'data:text/javascript,export default {}', shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
