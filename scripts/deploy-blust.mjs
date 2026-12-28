// Deploys BLUST on Base Sepolia only (chain id 84532). Never uses Base mainnet.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ContractFactory, JsonRpcProvider, Wallet, formatEther } from 'ethers';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ARTIFACT = path.join(ROOT, '..', 'artifacts', 'BLUST.json');
const DEPLOYMENT = path.join(ROOT, '..', 'src', 'blust.json');
const CHAIN_ID = 84532;
const RPC = process.env.BASE_SEPOLIA_RPC || 'https://sepolia.base.org';
const KEY_NAMES = [
  'BASE_SEPOLIA_DEPLOYER_KEY',
  'DEPLOYER_PRIVATE_KEY',
  'BASE_SEPOLIA_PRIVATE_KEY',
  'PRIVATE_KEY',
];

function readDeployerKey() {
  for (const name of KEY_NAMES) {
    const value = String(process.env[name] || '').trim();
    if (value) return { name, value };
  }
  return null;
}

function waiting(message) {
  console.log(message);
  console.log('Live deploy is waiting on a Base Sepolia wallet with test ETH.');
  console.log('The BLUST contract and this script are ready. No key was created.');
}

const found = readDeployerKey();
if (!found) {
  waiting('No funded deployer key is available as an environment secret.');
  process.exit(0);
}

let key = found.value;
if (!key.startsWith('0x')) key = `0x${key}`;
if (!/^0x[a-fA-F0-9]{64}$/.test(key)) {
  waiting(`The ${found.name} environment value is not a valid deployer key.`);
  process.exit(1);
}

const provider = new JsonRpcProvider(RPC, CHAIN_ID, { staticNetwork: true });
const network = await provider.getNetwork();
if (Number(network.chainId) !== CHAIN_ID) {
  console.error(`Refusing to deploy: RPC chain id is ${network.chainId}, expected Base Sepolia ${CHAIN_ID}.`);
  process.exit(1);
}

const wallet = new Wallet(key, provider);
const balance = await provider.getBalance(wallet.address);
if (balance === 0n) {
  waiting(`Deployer ${wallet.address} has 0 test ETH on Base Sepolia.`);
  process.exit(0);
}

const artifact = JSON.parse(await readFile(ARTIFACT, 'utf8'));
const factory = new ContractFactory(artifact.abi, artifact.bytecode, wallet);
console.log(`Deploying BLUST on Base Sepolia from ${wallet.address} (${formatEther(balance)} test ETH).`);
const contract = await factory.deploy();
const tx = contract.deploymentTransaction();
await contract.waitForDeployment();
const address = await contract.getAddress();
const receipt = await tx.wait();

const deployment = {
  chainId: CHAIN_ID,
  network: 'Base Sepolia',
  name: 'BLUST',
  symbol: 'BLUST',
  decimals: 18,
  totalSupply: '1000000000',
  address,
  deployer: wallet.address,
  txHash: receipt.hash,
  deployed: true,
};
await writeFile(DEPLOYMENT, `${JSON.stringify(deployment, null, 2)}\n`);

console.log(`Contract: ${address}`);
console.log(`Deployer: ${wallet.address}`);
console.log(`Transaction: ${receipt.hash}`);
console.log(`Basescan: https://sepolia.basescan.org/address/${address}`);
console.log(`Token: https://sepolia.basescan.org/token/${address}`);
