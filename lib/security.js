// Admin password and abuse limits. The password lives only in the ADMIN_PASSWORD
// environment variable, never in this (public) repository.
import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (value) => createHash('sha256').update(String(value)).digest();

export function adminPasswordSet() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function passwordMatches(value) {
  return adminPasswordSet() && timingSafeEqual(digest(value), digest(process.env.ADMIN_PASSWORD));
}

export function clientIp(req) {
  return String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
}

// Counts events per key inside a time window. Returns false once the limit is passed.
export function allow(store, key, max, windowMs) {
  const now = Date.now();
  const entry = store.limits[key];
  if (!entry || entry.until < now) {
    store.limits[key] = { count: 1, until: now + windowMs };
    return true;
  }
  entry.count += 1;
  return entry.count <= max;
}
