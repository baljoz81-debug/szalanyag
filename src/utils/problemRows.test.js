import { describe, it, expect } from 'vitest';
import { collectProblemRows } from './problemRows.js';
import { calculatePackingWithSolutions } from './binPacking.js';

const statusOf = (row, barLength) => {
  const rows = [{ id: 'a', quality: 'S235', type: 'L', size: '40', quantity: 1, ...row }];
  const { errors } = calculatePackingWithSolutions({ rows, barLengths: [{ type: 'L', length: barLength }] });
  return collectProblemRows(rows, errors).map((i) => i.status);
};
const split = { cutLength: 8000, solution: { kind: 'split', parts: [6000, 2000] } };

describe('collectProblemRows', () => {
  it('az elférő toldás megoldott', () => expect(statusOf(split, 6000)).toEqual(['resolved']));
  it('a rövidebb szálba nem férő toldás újra kezeletlen', () => expect(statusOf(split, 5000)).toEqual(['unresolved']));
  it('megoldás nélküli túl hosszú darab kezeletlen', () => expect(statusOf({ cutLength: 8000 }, 6000)).toEqual(['unresolved']));
  it('a kihagyott sor megoldott', () => expect(statusOf({ cutLength: 8000, solution: { kind: 'skip' } }, 6000)).toEqual(['resolved']));
  it('a problémamentes sor nem szerepel', () => expect(statusOf({ cutLength: 1000 }, 6000)).toEqual([]));
});
