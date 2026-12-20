export async function connectInjectedWallet() {
  const eth = window.ethereum;
  if (!eth || typeof eth.request !== 'function') {
    return { ok: false, reason: 'No injected browser wallet found. You can still play with the local test balance.' };
  }
  try {
    const accounts = await eth.request({ method: 'eth_requestAccounts' });
    const address = accounts && accounts[0];
    if (!address) return { ok: false, reason: 'Wallet returned no account.' };
    return { ok: true, address };
  } catch (err) {
    return { ok: false, reason: err && err.message ? err.message : 'Wallet request was cancelled.' };
  }
}

export function shortAddress(address) {
  if (!address) return '';
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
