// Level check-in on Base: calls checkIn(level) on our own contract (contracts/BasedForceCheckIn.sol).
// It sends 0 ETH, so the player pays only gas. While the address is empty the check-in is off
// and nothing is ever sent. Paste the deployed, verified contract address here to turn it on.
export const CHECK_IN_CONTRACT = '';
const CHECK_IN_SELECTOR = '0xe95a644f'; // checkIn(uint256)

export function needsLevelCheckIn(save, level) {
  if (!CHECK_IN_CONTRACT) return false;
  return level > 1 && level > save.highestCleared && !save.chainCheckins?.[level];
}

// Hashes already sent but not yet confirmed: a retry waits on them instead of paying gas twice.
const sent = new Map();

export async function sendLevelCheckIn(provider, from, level) {
  // Read the chain again right before sending so nothing goes out on another network.
  if (Number(await provider.request({ method: 'eth_chainId' })) !== 8453) {
    throw new Error('Switch your wallet to Base and try again.');
  }
  const key = `${from}:${level}`;
  const hash = sent.get(key) || await provider.request({
    method: 'eth_sendTransaction',
    params: [{ from, to: CHECK_IN_CONTRACT, value: '0x0', data: CHECK_IN_SELECTOR + level.toString(16).padStart(64, '0') }],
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
