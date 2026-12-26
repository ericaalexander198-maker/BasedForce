// Passwords, Gmail addresses and the emailed verification codes. No outside packages.
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import tls from 'node:tls';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
export const PASSWORD_RULE = 'Password must be 8 to 128 characters.';
export const CODE_MS = 10 * 60 * 1000;
const MAX_CODE_TRIES = 5;

export function validPassword(value) {
  return typeof value === 'string' && value.length >= 8 && value.length <= 128;
}

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${(await derive(password, salt, 64)).toString('hex')}`;
}

export async function checkPassword(password, stored) {
  const [salt, hex] = String(stored || '').split(':');
  if (!salt || !hex || typeof password !== 'string' || password.length > 128) return false;
  const expected = Buffer.from(hex, 'hex');
  const actual = await derive(password, salt, 64);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// One Gmail box counts once: dots and +tags all reach the same inbox.
export function cleanGmail(value) {
  const match = /^([a-z0-9._%+-]{1,64})@(gmail|googlemail)\.com$/.exec(String(value || '').trim().toLowerCase());
  if (!match) return '';
  const name = match[1].split('+')[0].replace(/\./g, '');
  return name ? `${name}@gmail.com` : '';
}

const hashCode = (code) => createHash('sha256').update(String(code)).digest('hex');

export function createCode(store, key) {
  const now = Date.now();
  Object.entries(store.codes).forEach(([id, entry]) => { if (entry.expires < now) delete store.codes[id]; });
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  store.codes[key] = { hash: hashCode(code), expires: now + CODE_MS, tries: 0 };
  return code;
}

// A code works once, for a short time, with only a few guesses.
export function useCode(store, key, code) {
  const entry = store.codes[key];
  if (!entry || entry.expires < Date.now()) return false;
  entry.tries += 1;
  if (entry.tries > MAX_CODE_TRIES) {
    delete store.codes[key];
    return false;
  }
  if (entry.hash !== hashCode(String(code || '').trim())) return false;
  delete store.codes[key];
  return true;
}

export function mailReady() {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

// Sends one plain message through Gmail's mail server.
export function sendMail({ to, subject, text }, options = {}) {
  const user = String(process.env.GMAIL_USER || '').trim();
  const pass = String(process.env.GMAIL_APP_PASSWORD || '').replace(/\s/g, '');
  const host = options.host || 'smtp.gmail.com';
  const message = [
    `From: BasedForce <${user}>`, `To: <${to}>`, `Subject: ${subject}`, `Date: ${new Date().toUTCString()}`,
    'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', '', text.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..'), '.',
  ].join('\r\n');
  const steps = [
    [220, 'EHLO basedforce'],
    [250, 'AUTH LOGIN'],
    [334, Buffer.from(user).toString('base64')],
    [334, Buffer.from(pass).toString('base64')],
    [235, `MAIL FROM:<${user}>`],
    [250, `RCPT TO:<${to}>`],
    [250, 'DATA'],
    [354, message],
    [250, 'QUIT'],
  ];
  return new Promise((resolve, reject) => {
    const socket = tls.connect({ host, port: options.port || 465, servername: host, ca: options.ca });
    let buffer = '';
    let step = 0;
    const fail = (reason) => { socket.destroy(); reject(new Error(reason)); };
    socket.setTimeout(10_000, () => fail('Mail server timed out.'));
    socket.on('error', (err) => fail(err.message));
    socket.on('close', () => { if (step < steps.length) reject(new Error('Mail server closed the connection.')); });
    socket.on('data', (chunk) => {
      buffer += chunk;
      // A reply ends with "NNN text"; lines with "NNN-text" mean more is coming.
      const reply = /(?:^|\r\n)(\d{3}) [^\r\n]*\r\n$/.exec(buffer);
      if (!reply || step >= steps.length) return;
      buffer = '';
      const [expected, line] = steps[step];
      if (Number(reply[1]) !== expected) {
        fail(`Mail server refused (${reply[1]}).`);
        return;
      }
      socket.write(`${line}\r\n`);
      step += 1;
      if (step === steps.length) {
        socket.end();
        resolve();
      }
    });
  });
}
