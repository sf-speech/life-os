/**
 * Generate a collision-resistant local unique ID with an optional semantic prefix.
 * @param {string} [prefix]
 * @returns {string}
 */
export function createId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
