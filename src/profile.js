export const BASE_CHAIN_ID = 8453;

export function cleanXHandle(value) {
  const handle = String(value || '').trim().replace(/^@/, '');
  return /^[A-Za-z0-9_]{1,15}$/.test(handle) ? handle : '';
}

export function cleanWalletAddress(value) {
  const address = String(value || '').trim();
  return /^0x[a-fA-F0-9]{40}$/.test(address) ? address.toLowerCase() : '';
}

export function hasRewardProfile(profile, walletConnected = false) {
  return Boolean(
    cleanXHandle(profile?.xHandle)
    && walletConnected
    && cleanWalletAddress(profile?.wallet)
    && Number(profile?.walletChainId) === BASE_CHAIN_ID,
  );
}
