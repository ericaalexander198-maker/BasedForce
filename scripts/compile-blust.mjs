import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const solc = require('solc');
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = path.join(ROOT, '..', 'contracts', 'BLUST.sol');
const OUT_DIR = path.join(ROOT, '..', 'artifacts');
const OUT_FILE = path.join(OUT_DIR, 'BLUST.json');

const source = await readFile(SOURCE, 'utf8');
const input = {
  language: 'Solidity',
  sources: { 'BLUST.sol': { content: source } },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));
const errors = (output.errors || []).filter((item) => item.severity === 'error');
if (errors.length) {
  console.error(errors.map((item) => item.formattedMessage).join('\n'));
  process.exit(1);
}

const compiled = output.contracts['BLUST.sol'].BLUST;
const artifact = {
  contractName: 'BLUST',
  sourceName: 'contracts/BLUST.sol',
  abi: compiled.abi,
  bytecode: `0x${compiled.evm.bytecode.object}`,
};

await mkdir(OUT_DIR, { recursive: true });
await writeFile(OUT_FILE, `${JSON.stringify(artifact, null, 2)}\n`);
console.log(`Compiled BLUST to ${path.relative(process.cwd(), OUT_FILE)}`);
