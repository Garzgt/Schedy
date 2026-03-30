// Returns error string or null
export const validators = {
  required: (val, label = 'This field') =>
    !val || String(val).trim() === '' ? `${label} is required.` : null,

  minLength: (val, min, label = 'This field') =>
    val && val.length < min ? `${label} must be at least ${min} characters.` : null,

  maxLength: (val, max, label = 'This field') =>
    val && val.length > max ? `${label} must be at most ${max} characters.` : null,

  email: (val) =>
    val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) ? 'Enter a valid email address.' : null,

  positiveNumber: (val, label = 'This field') =>
    val !== '' && (isNaN(val) || Number(val) <= 0) ? `${label} must be a positive number.` : null,

  nonNegative: (val, label = 'This field') =>
    val !== '' && (isNaN(val) || Number(val) < 0) ? `${label} must be 0 or greater.` : null,

  timeRange: (start, end) =>
    start && end && start >= end ? 'End time must be after start time.' : null,

  hexColor: (val) =>
    val && !/^#[0-9A-Fa-f]{6}$/.test(val) ? 'Enter a valid hex color (e.g. #FF0000).' : null,
};

// Run multiple validators and return first error found
export function validate(val, rules) {
  for (const rule of rules) {
    const error = rule(val);
    if (error) return error;
  }
  return null;
}