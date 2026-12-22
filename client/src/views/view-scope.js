/** A nested instance can precede the owning view in document order. */
export function ownedElement(container, selector) {
  const boundary = '.relation-instance, .relation-container';
  const owner = container.closest?.(boundary);
  const first = container.querySelector(selector);
  if (!first || first.closest?.(boundary) === owner) return first;
  return Array.from(container.querySelectorAll(selector))
    .find(el => el.closest?.(boundary) === owner) || null;
}
