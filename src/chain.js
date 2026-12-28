// Base Sepolia testnet only. Never point the game at Base mainnet.
export const BASE_SEPOLIA_CHAIN_ID = 84532;
export const BASE_SEPOLIA_CHAIN_ID_HEX = '0x14a34';
export const BASE_SEPOLIA_RPC = 'https://sepolia.base.org';
export const BASE_SEPOLIA_EXPLORER = 'https://sepolia.basescan.org';
export const BASE_MAINNET_CHAIN_ID = 8453;

export const BLUST_NAME = 'BLUST';
export const BLUST_SYMBOL = 'BLUST';
export const BLUST_DECIMALS = 18;
export const BLUST_TOTAL_SUPPLY = 1_000_000_000;

export function basescanAddressUrl(address) {
  return `${BASE_SEPOLIA_EXPLORER}/address/${address}`;
}

export function basescanTokenUrl(address) {
  return `${BASE_SEPOLIA_EXPLORER}/token/${address}`;
}

export function isAddress(value) {
  return /^0x[a-fA-F0-9]{40}$/.test(String(value || ''));
}

export function shortAddress(value) {
  const address = String(value || '');
  if (!isAddress(address)) return '';
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
