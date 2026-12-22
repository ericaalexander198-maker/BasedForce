import { handleApi, sendApiError } from '../lib/player-api.js';

export default async function handler(req, res) {
  try {
    const host = req.headers.host || 'localhost';
    const url = new URL(req.url || '/', `https://${host}`);
    if (!url.pathname.startsWith('/api/')) {
      const parts = Array.isArray(req.query?.path) ? req.query.path : [];
      url.pathname = `/api/${parts.join('/')}`;
    }
    await handleApi(req, res, url);
  } catch (err) {
    sendApiError(res, err);
  }
}
