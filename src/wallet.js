export const BASE_CHAIN_ID = 8453;
export const BASE_CHAIN_HEX = '0x2105';

const BASE_CHAIN_PARAMS = {
  chainId: BASE_CHAIN_HEX,
  chainName: 'Base',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: ['https://mainnet.base.org'],
  blockExplorerUrls: ['https://basescan.org'],
};

function injected() {
  const eth = window.ethereum;
  if (!eth || typeof eth.request !== 'function') return null;
  return eth;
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
    return parseChainId(await eth.request({ method: 'eth_chainId' }));
  } catch {
    return parseChainId(eth.chainId);
  }
}

export async function switchToBase() {
  const eth = injected();
  if (!eth) {
    return { ok: false, reason: 'No injected browser wallet found. You can still play with the local test balance.' };
  }
  try {
    await eth.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: BASE_CHAIN_HEX }],
    });
    const chainId = await readChainId();
    if (!isBaseChain(chainId)) {
      return { ok: false, reason: 'Wallet is still not on Base. Switch to Base (chain 8453) to finish login.' };
    }
    return { ok: true, chainId };
  } catch (err) {
    const code = err && (err.code || err?.data?.originalError?.code);
    if (code === 4902) {
      try {
        await eth.request({
          method: 'wallet_addEthereumChain',
          params: [BASE_CHAIN_PARAMS],
        });
        const chainId = await readChainId();
        if (!isBaseChain(chainId)) {
          return { ok: false, reason: 'Base was added, but the wallet is not on Base yet. Switch to Base to finish login.' };
        }
        return { ok: true, chainId };
      } catch (addErr) {
        return { ok: false, reason: addErr && addErr.message ? addErr.message : 'Could not add the Base network.' };
      }
    }
    return { ok: false, reason: err && err.message ? err.message : 'Switch to Base was cancelled.' };
  }
}

async function requestAccounts(eth) {
  const accounts = await eth.request({ method: 'eth_requestAccounts' });
  return accounts && accounts[0] ? accounts[0] : null;
}

async function silentAccounts(eth) {
  try {
    const accounts = await eth.request({ method: 'eth_accounts' });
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
      reason: 'No injected browser wallet found. You can still play with the local test balance.',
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
    return { ok: false, reason: err && err.message ? err.message : 'Wallet request was cancelled.' };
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

export function shortAddress(address) {
  if (!address) return '';
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
