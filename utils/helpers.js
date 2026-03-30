// Generate initials from full name e.g. "A. HERRERA" -> "AH"
export function getInitials(name = '') {
  return name
    .split(' ')
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

// Truncate text to max length
export function truncate(str, max = 40) {
  if (!str) return '';
  return str.length > max ? str.slice(0, max) + '…' : str;
}

// Generate unique ID (lightweight, for keys only — not DB IDs)
export function uid() {
  return Math.random().toString(36).slice(2, 9);
}

// Deep clone plain object
export function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// Check if value is empty (null, undefined, '', [], {})
export function isEmpty(val) {
  if (val === null || val === undefined || val === '') return true;
  if (Array.isArray(val)) return val.length === 0;
  if (typeof val === 'object') return Object.keys(val).length === 0;
  return false;
}

// Group array of objects by key
export function groupBy(arr, key) {
  return arr.reduce((acc, item) => {
    const group = item[key];
    if (!acc[group]) acc[group] = [];
    acc[group].push(item);
    return acc;
  }, {});
}

// Sort array of objects by key ascending
export function sortBy(arr, key) {
  return [...arr].sort((a, b) => {
    if (a[key] < b[key]) return -1;
    if (a[key] > b[key]) return 1;
    return 0;
  });
}