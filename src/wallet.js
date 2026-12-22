import { readableError } from './errors.js';

export const BASE_CHAIN_ID = 8453;
export const BASE_CHAIN_HEX = '0x2105';

const ALLOWED_METHODS = new Set([
  'eth_requestAccounts',
  'eth_accounts',
  'eth_chainId',
  'wallet_switchEthereumChain',
  'personal_sign',
]);

function injected() {
  const eth = window.ethereum;
  if (!eth || typeof eth.request !== 'function') return null;
  return eth;
}

function request(eth, method, params) {
  if (!ALLOWED_METHODS.has(method)) {
    return Promise.reject(new Error(`Blocked wallet method: ${method}`));
  }
  return eth.request(params ? { method, params } : { method });
}

export function hasInjectedWallet() {
  return Boolean(injected());
}

export function parseChainId(value) {
  if (value == null) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const text = String(value).trim();
  if (!text) return null;
  if (text.startsWith('0x') || text.startsWith('0X')) return Number.parseInt(text, 16);
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

export function isBaseChain(chainId) {
  return parseChainId(chainId) === BASE_CHAIN_ID;
}

export async function readChainId() {
  const eth = injected();
  if (!eth) return null;
  try {
    return parseChainId(await request(eth, 'eth_chainId'));
  } catch {
    return parseChainId(eth.chainId);
  }
}

export async function switchToBase() {
  const eth = injected();
  if (!eth) {
    return { ok: false, reason: 'No injected browser wallet found. Sign in with a Base wallet to play.' };
  }
  try {
    await request(eth, 'wallet_switchEthereumChain', [{ chainId: BASE_CHAIN_HEX }]);
    const chainId = await readChainId();
    if (!isBaseChain(chainId)) {
      return { ok: false, reason: 'Wallet is still not on Base. Switch to Base (chain 8453) to finish login.' };
    }
    return { ok: true, chainId };
  } catch (err) {
    const code = err && (err.code || err?.data?.originalError?.code);
    if (code === 4902) {
      return {
        ok: false,
        reason: 'This wallet does not have Base added. Add the Base network in the wallet, then switch to Base (chain 8453). Login will not add a network or send a transaction.',
      };
    }
    return { ok: false, reason: readableError(err && (err.message || err), 'Switch to Base was cancelled.') };
  }
}

async function requestAccounts(eth) {
  const accounts = await request(eth, 'eth_requestAccounts');
  return accounts && accounts[0] ? accounts[0] : null;
}

async function silentAccounts(eth) {
  try {
    const accounts = await request(eth, 'eth_accounts');
    return accounts && accounts[0] ? accounts[0] : null;
  } catch {
    return null;
  }
}

export async function connectInjectedWallet() {
  return loginWithBase({ prompt: true });
}

export async function loginWithBase({ prompt = true } = {}) {
  const eth = injected();
  if (!eth) {
    return {
      ok: false,
      reason: 'No injected browser wallet found. Sign in with a Base wallet to play.',
      missingWallet: true,
    };
  }
  try {
    const address = prompt ? await requestAccounts(eth) : await silentAccounts(eth);
    if (!address) {
      return { ok: false, reason: prompt ? 'Wallet returned no account.' : 'No saved wallet session.', silent: !prompt };
    }
    const chainId = await readChainId();
    if (!isBaseChain(chainId)) {
      return {
        ok: false,
        needsSwitch: true,
        address,
        chainId,
        reason: 'Wallet is connected, but it is not on Base. Switch to Base (chain 8453) to finish login.',
      };
    }
    return { ok: true, address, chainId: BASE_CHAIN_ID };
  } catch (err) {
    return { ok: false, reason: readableError(err && (err.message || err), 'Wallet request was cancelled.') };
  }
}

export function watchWallet(handlers = {}) {
  const eth = injected();
  if (!eth || typeof eth.on !== 'function') return () => {};
  const onAccounts = (accounts) => handlers.onAccounts?.(accounts || []);
  const onChain = (chainId) => handlers.onChain?.(parseChainId(chainId));
  eth.on('accountsChanged', onAccounts);
  eth.on('chainChanged', onChain);
  return () => {
    if (typeof eth.removeListener === 'function') {
      eth.removeListener('accountsChanged', onAccounts);
      eth.removeListener('chainChanged', onChain);
    }
  };
}

export async function signLoginMessage(address, message) {
  const eth = injected();
  if (!eth) throw new Error('No injected browser wallet found.');
  return request(eth, 'personal_sign', [message, address]);
}

export function shortAddress(address) {
  if (!address) return '';
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
