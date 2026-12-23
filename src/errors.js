export function readableError(value, fallback = 'Request failed.') {
  if (value == null || value === '') return fallback;
  if (typeof value === 'string') {
    const text = value.trim();
    return text && text !== '[object Object]' ? text : fallback;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value instanceof Error) return readableError(value.message, fallback);
  if (typeof value === 'object') {
    if (typeof value.message === 'string' && value.message.trim()) return value.message.trim();
    if (typeof value.error === 'string' && value.error.trim()) return value.error.trim();
    if (value.error && typeof value.error === 'object') return readableError(value.error, fallback);
    if (value.message && typeof value.message === 'object') return readableError(value.message, fallback);
    try {
      const json = JSON.stringify(value);
      if (json && json !== '{}' && json !== '[]') return json;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export const USERNAME_RULE = 'Username must be 3 to 16 letters, numbers, or underscores.';
export const COUNTRY_REQUIRED = 'Select a country to continue.';
export const LEADERBOARD_UNAVAILABLE = 'Leaderboard is unavailable until Upstash Redis or Vercel KV is connected.';
export const ADMIN_UNAVAILABLE = 'Admin panel is unavailable until Upstash Redis or Vercel KV is connected.';

export function cleanUsername(value) {
  const username = String(value || '').trim();
  return /^[A-Za-z0-9_]{3,16}$/.test(username) ? username : '';
}
