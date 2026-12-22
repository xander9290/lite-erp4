/** Takes the amount from the locations in the given order; null when together they do not reach it. */
export function takeFrom<T extends { quantity: bigint }>(amount: bigint, sources: T[]): { source: T; quantity: bigint }[] | null {
  const parts: { source: T; quantity: bigint }[] = [];
  for (const source of sources) {
    const taken = source.quantity < amount ? source.quantity : amount;
    if (taken <= 0n) continue;
    source.quantity -= taken; amount -= taken;
    parts.push({ source, quantity: taken });
  }
  return amount > 0n ? null : parts;
}
