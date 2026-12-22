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

export const STORAGE_LOGIN_ERROR = 'Login cannot save the session until Vercel KV, Upstash Redis, or Vercel Blob is connected.';
