import { handleApi, sendApiError } from '../lib/player-api.js';

function requestUrl(req) {
  const host = req.headers.host || 'localhost';
  const url = new URL(req.url || '/', `https://${host}`);
  const routed = req.query?.bfpath;
  if (typeof routed === 'string' && routed) {
    url.pathname = `/api/${routed.replace(/^\/+/, '')}`;
  } else if (Array.isArray(routed) && routed.length) {
    url.pathname = `/api/${routed.join('/')}`;
  } else if (!url.pathname.startsWith('/api/')) {
    const parts = Array.isArray(req.query?.path) ? req.query.path : [];
    if (parts.length) url.pathname = `/api/${parts.join('/')}`;
  }
  return url;
}

export default async function handler(req, res) {
  try {
    await handleApi(req, res, requestUrl(req));
  } catch (err) {
    sendApiError(res, err);
  }
}
