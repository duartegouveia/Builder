import { getAssociationEntity, getAssociationForeignKey } from './associations.js';

export function numericType(type) {
  return ['number', 'int', 'float', 'range'].includes(type);
}

function family(type) {
  if (numericType(type) || type === 'id') return 'numeric';
  if (['string', 'textarea', 'select', 'radio'].includes(type)) return 'text';
  return type;
}

export function compatibleTypes(left, right) {
  return !!left && !!right && family(left) === family(right);
}

export function scalar(value) {
  return value && typeof value === 'object' && Object.hasOwn(value, 'value') ? value.value : value;
}

// A tagged composite key prevents delimiter collisions and keeps null, '' and 0 distinct.
export function searchKey(cell) {
  const value = scalar(cell);
  if (value == null) return null;
  if (Array.isArray(value?.items)) {
    return ['links', value.items.map(row => [getAssociationEntity(row, value), searchKey(getAssociationForeignKey(row, value))])];
  }
  if (typeof value === 'object') return ['object', value];
  return String(value);
}

export function sameKey(a, b) {
  const left = searchKey(a), right = searchKey(b);
  return left === right || (Array.isArray(left) && Array.isArray(right) && JSON.stringify(left) === JSON.stringify(right));
}
