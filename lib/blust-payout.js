// Server-side BLUST payouts on Base Sepolia. The deployer key is read from the environment and never logged.
import { Contract, JsonRpcProvider, Wallet, formatEther, formatUnits, parseUnits } from 'ethers';
import { BASE_SEPOLIA_CHAIN_ID, isAddress } from '../src/chain.js';
import deployment from '../src/blust.json' with { type: 'json' };

const TOKEN = '0x14504f44F2cEb9A67038E3FDBe19399071a59871';
const DEPLOYER = '0xf785015F9fC70b6B25e0AEbeB31dDDeEB02E8b4b';
const RPC = process.env.BASE_SEPOLIA_RPC || 'https://base-sepolia-rpc.publicnode.com';
const KEY_NAMES = ['BASE_SEPOLIA_DEPLOYER_KEY', 'DEPLOYER_PRIVATE_KEY', 'BASE_SEPOLIA_PRIVATE_KEY'];
const ERC20 = [
  'function balanceOf(address) view returns (uint256)',
  'function transfer(address to, uint256 value) returns (bool)',
  'function decimals() view returns (uint8)',
];

function readKey() {
  for (const name of KEY_NAMES) {
    const value = String(process.env[name] || '').trim();
    if (value) return value.startsWith('0x') ? value : `0x${value}`;
  }
  return '';
}

export function tokenAddress() {
  return TOKEN;
}

export function deployerAddress() {
  return DEPLOYER;
}

export function payoutReady() {
  return Boolean(readKey());
}

function provider() {
  return new JsonRpcProvider(RPC, BASE_SEPOLIA_CHAIN_ID, { staticNetwork: true });
}

async function assertSepolia(rpc) {
  const network = await rpc.getNetwork();
  if (Number(network.chainId) !== BASE_SEPOLIA_CHAIN_ID) {
    const error = new Error('BLUST payouts run on Base Sepolia only.');
    error.status = 503;
    throw error;
  }
}

export async function readTokenBalance(address) {
  if (!isAddress(address)) return 0;
  const rpc = provider();
  await assertSepolia(rpc);
  const token = new Contract(TOKEN, ERC20, rpc);
  return Number(formatUnits(await token.balanceOf(address), 18));
}

export async function payoutClaim(to, amount) {
  if (!isAddress(to)) {
    const error = new Error('Create a wallet before claiming $BLUST.');
    error.status = 400;
    throw error;
  }
  const value = Number(amount);
  if (!(value > 0)) {
    const error = new Error('There is no $BLUST to claim.');
    error.status = 400;
    throw error;
  }
  const key = readKey();
  if (!key || !/^0x[a-fA-F0-9]{64}$/.test(key)) {
    const error = new Error('Claim is unavailable until BASE_SEPOLIA_DEPLOYER_KEY is set on the server.');
    error.status = 503;
    throw error;
  }

  const rpc = provider();
  await assertSepolia(rpc);
  const wallet = new Wallet(key, rpc);
  if (wallet.address.toLowerCase() !== DEPLOYER.toLowerCase()) {
    const error = new Error('The server deployer key does not match the BLUST deployer.');
    error.status = 503;
    throw error;
  }
  if (String(deployment.address || '').toLowerCase() !== TOKEN.toLowerCase()) {
    const error = new Error('The game is not pointing at the live BLUST contract.');
    error.status = 503;
    throw error;
  }

  const token = new Contract(TOKEN, ERC20, wallet);
  const [tokenBalance, ethBalance] = await Promise.all([
    token.balanceOf(wallet.address),
    rpc.getBalance(wallet.address),
  ]);
  const needed = parseUnits(value.toFixed(2), 18);
  if (tokenBalance === 0n) {
    const error = new Error('The deployer has no BLUST to pay this claim.');
    error.status = 409;
    throw error;
  }
  if (tokenBalance < needed) {
    const error = new Error('The deployer does not have enough BLUST to pay this claim.');
    error.status = 409;
    throw error;
  }
  try {
    const gas = await token.transfer.estimateGas(to, needed);
    const fee = await rpc.getFeeData();
    const price = fee.maxFeePerGas || fee.gasPrice || 0n;
    if (ethBalance === 0n || (price > 0n && ethBalance < gas * price)) {
      const error = new Error('The deployer does not have enough Base Sepolia ETH to pay the claim fee.');
      error.status = 409;
      throw error;
    }
  } catch (err) {
    if (err && err.status) throw err;
    if (ethBalance === 0n) {
      const error = new Error('The deployer does not have enough Base Sepolia ETH to pay the claim fee.');
      error.status = 409;
      throw error;
    }
  }

  let tx;
  try {
    tx = await token.transfer(to, needed);
  } catch (err) {
    const message = String(err && err.shortMessage ? err.shortMessage : err && err.message ? err.message : '');
    if (/insufficient funds/i.test(message)) {
      const error = new Error('The deployer does not have enough Base Sepolia ETH to pay the claim fee.');
      error.status = 409;
      throw error;
    }
    const error = new Error('The BLUST claim transfer failed.');
    error.status = 502;
    throw error;
  }
  const receipt = await tx.wait();
  if (!receipt || receipt.status !== 1) {
    const error = new Error('The BLUST claim transfer failed.');
    error.status = 502;
    throw error;
  }
  return {
    txHash: receipt.hash,
    amount: value,
    to,
    deployerBlust: Number(formatUnits(await token.balanceOf(wallet.address), 18)),
    deployerEth: Number(formatEther(await rpc.getBalance(wallet.address))),
  };
}

export async function verifySpendTransfer({ txHash, from, amount }) {
  if (!/^0x[a-fA-F0-9]{64}$/.test(String(txHash || ''))) {
    const error = new Error('The shop payment transaction is missing.');
    error.status = 400;
    throw error;
  }
  const rpc = provider();
  await assertSepolia(rpc);
  const receipt = await rpc.getTransactionReceipt(txHash);
  if (!receipt || receipt.status !== 1) {
    const error = new Error('The shop payment was not confirmed on Base Sepolia.');
    error.status = 409;
    throw error;
  }
  const tx = await rpc.getTransaction(txHash);
  if (!tx || String(tx.to || '').toLowerCase() !== TOKEN.toLowerCase()) {
    const error = new Error('The shop payment was not a BLUST transfer.');
    error.status = 400;
    throw error;
  }
  if (String(tx.from || '').toLowerCase() !== String(from || '').toLowerCase()) {
    const error = new Error('The shop payment did not come from your wallet.');
    error.status = 400;
    throw error;
  }
  const token = new Contract(TOKEN, ERC20, rpc);
  const parsed = token.interface.parseTransaction({ data: tx.data, value: tx.value });
  if (!parsed || parsed.name !== 'transfer') {
    const error = new Error('The shop payment was not a BLUST transfer.');
    error.status = 400;
    throw error;
  }
  const paidTo = String(parsed.args[0] || '').toLowerCase();
  const paid = Number(formatUnits(parsed.args[1], 18));
  if (paidTo !== DEPLOYER.toLowerCase()) {
    const error = new Error('Shop payments must send BLUST to the game treasury.');
    error.status = 400;
    throw error;
  }
  if (Math.abs(paid - Number(amount)) > 0.000001) {
    const error = new Error('The shop payment amount does not match the item price.');
    error.status = 400;
    throw error;
  }
  return { txHash, amount: paid };
}
