// Level check-in on Base: a 0 ETH transaction carrying a short note. The player pays only gas.
// No contract is deployed. To use one later, change CHECK_IN_TARGET.
export const CHECK_IN_TARGET = '0x000000000000000000000000000000000000dEaD';

export function needsLevelCheckIn(save, level) {
  return level > 1 && level > save.highestCleared && !save.chainCheckins?.[level];
}

// Hashes already sent but not yet confirmed: a retry waits on them instead of paying gas twice.
const sent = new Map();

function noteHex(text) {
  return `0x${Array.from(new TextEncoder().encode(text), (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export async function sendLevelCheckIn(provider, from, level) {
  // Read the chain again right before sending so nothing goes out on another network.
  if (Number(await provider.request({ method: 'eth_chainId' })) !== 8453) {
    throw new Error('Switch your wallet to Base and try again.');
  }
  const key = `${from}:${level}`;
  const hash = sent.get(key) || await provider.request({
    method: 'eth_sendTransaction',
    params: [{ from, to: CHECK_IN_TARGET, value: '0x0', data: noteHex(`BasedForce check-in: level ${level}`) }],
  });
  sent.set(key, hash);
  for (let attempt = 0; attempt < 45; attempt += 1) {
    const receipt = await provider.request({ method: 'eth_getTransactionReceipt', params: [hash] });
    if (receipt) {
      sent.delete(key);
      if (Number(receipt.status) !== 1) throw new Error('The check-in transaction failed. Try again.');
      return hash;
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error('Base has not confirmed the check-in yet. Press the button again in a moment.');
}
