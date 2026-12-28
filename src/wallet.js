// Personal Ethereum wallets live only in this browser. The private key is never sent to the server.
import { Contract, JsonRpcProvider, Wallet, formatUnits, getAddress, parseUnits } from 'ethers';
import {
  BASE_SEPOLIA_CHAIN_ID,
  BASE_SEPOLIA_RPC,
  BLUST_DECIMALS,
  isAddress,
} from './chain.js';
import blust from './blust.json';
import abi from './blust-abi.json';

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

const RPCS = [BASE_SEPOLIA_RPC, 'https://base-sepolia-rpc.publicnode.com'];

async function rpc(method, params) {
  let lastError = null;
  for (const url of RPCS) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error.message || 'Base Sepolia request failed.');
      return data.result;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('Base Sepolia request failed.');
}

function sepoliaProvider() {
  return new JsonRpcProvider(RPCS[1], BASE_SEPOLIA_CHAIN_ID, { staticNetwork: true });
}

async function assertClientSepolia(provider) {
  const network = await provider.getNetwork();
  if (Number(network.chainId) !== BASE_SEPOLIA_CHAIN_ID) {
    throw new Error('BLUST transfers run on Base Sepolia only.');
  }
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

export async function sendBlust(username, to, amount) {
  const record = loadDeviceWallet(username);
  if (!record) throw new Error('This device does not hold the wallet key. Sign in on the device that created this wallet.');
  const dest = checksumAddress(to);
  if (!dest) throw new Error('Enter a valid Base Sepolia address.');
  const value = Number(amount);
  if (!(value > 0)) throw new Error('Enter a $BLUST amount greater than zero.');
  const token = tokenAddress();
  if (!token) throw new Error('BLUST is not available on Base Sepolia.');
  const provider = sepoliaProvider();
  await assertClientSepolia(provider);
  const wallet = new Wallet(record.privateKey, provider);
  const contract = new Contract(token, abi, wallet);
  const needed = parseUnits(value.toFixed(2), BLUST_DECIMALS);
  const [tokenBalance, ethBalance] = await Promise.all([
    contract.balanceOf(wallet.address),
    provider.getBalance(wallet.address),
  ]);
  if (tokenBalance < needed) throw new Error('Your wallet does not have enough $BLUST.');
  if (ethBalance === 0n) throw new Error('Your wallet does not have enough Base Sepolia ETH to pay the transfer fee.');
  let tx;
  try {
    tx = await contract.transfer(dest, needed);
  } catch (err) {
    const message = String(err && err.shortMessage ? err.shortMessage : err && err.message ? err.message : '');
    if (/insufficient funds/i.test(message)) throw new Error('Your wallet does not have enough Base Sepolia ETH to pay the transfer fee.');
    throw new Error('The $BLUST transfer failed.');
  }
  const receipt = await tx.wait();
  if (!receipt || receipt.status !== 1) throw new Error('The $BLUST transfer failed.');
  return receipt.hash;
}
