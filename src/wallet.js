// Personal Ethereum wallets live only in this browser. The private key is never sent to the server.
import { Wallet, formatUnits, getAddress } from 'ethers';
import {
  BASE_SEPOLIA_CHAIN_ID,
  BASE_SEPOLIA_RPC,
  BLUST_DECIMALS,
  isAddress,
} from './chain.js';
import blust from './blust.json';

const PREFIX = 'basedforce.wallet.v1.';
const BALANCE_OF = '0x70a08231';

export function walletStorageKey(username) {
  return PREFIX + String(username || '').trim().toLowerCase();
}

function readRecord(username) {
  try {
    const raw = JSON.parse(localStorage.getItem(walletStorageKey(username)) || 'null');
    if (!raw || typeof raw.privateKey !== 'string' || typeof raw.address !== 'string') return null;
    const wallet = new Wallet(raw.privateKey);
    if (wallet.address.toLowerCase() !== raw.address.toLowerCase()) return null;
    return { address: wallet.address, privateKey: wallet.privateKey };
  } catch {
    return null;
  }
}

export function loadDeviceWallet(username) {
  if (!username) return null;
  return readRecord(username);
}

export function publicDeviceWallet(username) {
  const wallet = loadDeviceWallet(username);
  return wallet ? { address: wallet.address, hasKey: true } : { address: '', hasKey: false };
}

// Creates a wallet on this device the first time this username signs in here.
export function ensureDeviceWallet(username) {
  const existing = loadDeviceWallet(username);
  if (existing) return existing;
  const created = Wallet.createRandom();
  const record = { address: created.address, privateKey: created.privateKey };
  localStorage.setItem(walletStorageKey(username), JSON.stringify(record));
  return record;
}

export function checksumAddress(value) {
  if (!isAddress(value)) return '';
  try {
    return getAddress(value);
  } catch {
    return '';
  }
}

export function tokenDeployed() {
  return Boolean(blust.deployed && isAddress(blust.address) && Number(blust.chainId) === BASE_SEPOLIA_CHAIN_ID);
}

export function tokenAddress() {
  return tokenDeployed() ? checksumAddress(blust.address) : '';
}

async function rpc(method, params) {
  const response = await fetch(BASE_SEPOLIA_RPC, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  const data = await response.json();
  if (data.error) throw new Error(data.error.message || 'Base Sepolia request failed.');
  return data.result;
}

export async function readBaseSepoliaChainId() {
  const hex = await rpc('eth_chainId', []);
  return Number.parseInt(hex, 16);
}

export async function readEthBalance(address) {
  if (!isAddress(address)) return null;
  const hex = await rpc('eth_getBalance', [address, 'latest']);
  return formatUnits(hex, 18);
}

export async function readBlustBalance(address) {
  const token = tokenAddress();
  if (!token || !isAddress(address)) return null;
  const data = BALANCE_OF + address.slice(2).toLowerCase().padStart(64, '0');
  const hex = await rpc('eth_call', [{ to: token, data }, 'latest']);
  return formatUnits(hex, BLUST_DECIMALS);
}

export function deploymentInfo() {
  return {
    chainId: BASE_SEPOLIA_CHAIN_ID,
    network: 'Base Sepolia',
    deployed: tokenDeployed(),
    address: tokenAddress(),
    deployer: isAddress(blust.deployer) ? checksumAddress(blust.deployer) : '',
    txHash: typeof blust.txHash === 'string' ? blust.txHash : '',
  };
}
