import { it, expect } from 'vitest';
import { calculatePacking, calculateWaste } from './binPacking.js';

it('calculateWaste: külön összegzi a szálvégeket és a vágási veszteséget', () => {
  const { groups } = calculatePacking({
    rows: [{ id: '1', quality: 'S235', type: 'L', size: '40x5', cutLength: 2000, quantity: 3 }],
    barLengths: [{ type: 'L', length: 6000 }],
    cutLoss: 5,
    setCount: 1,
  });
  // 1. szál: 2 × 2000 + 5 mm vágás; 2. szál: 1 × 2000
  expect(calculateWaste(groups)).toEqual({ remainder: 1995 + 4000, kerf: 5 });
});
