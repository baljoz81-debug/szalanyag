import { describe, it, expect } from 'vitest';
import { applyMapping, mapColumnsByHeader, parseSheet, parseWorkbook } from './excelImport.js';
import { PRODUCTS_HEADER } from './productsExport.js';

const MAPPING = { size: 0, cutLength: 1, quantity: 2 };
const importLength = (raw) => {
  const { rows, warnings } = applyMapping([['40x5', raw, 1]], MAPPING);
  return { value: rows[0].cutLength, warned: warnings.length > 0 };
};

describe('számok értelmezése importkor', () => {
  it.each([
    ['6 000', 6000], ['6\u00a0000', 6000], ['6\u202f000', 6000], ['1 250,5', 1251],
    ['1.250,4', 1250], ['1,250.4', 1250], ['1500,4', 1500], ['1500.4', 1500],
    ['6000', 6000], ['6000 mm', 6000], ['12 500 mm', 12500],
  ])('%s → %i, figyelmeztetés nélkül', (raw, value) => {
    expect(importLength(raw)).toEqual({ value, warned: false });
  });

  it.each([['1.500', 1500], ['1,500', 1500], ['1000/2', 1000], ['1000 2', 1000]])(
    'a kétértelmű %s → %i, figyelmeztetéssel', (raw, value) => {
      expect(importLength(raw)).toEqual({ value, warned: true });
    });

  it('a valódi szám-cellát nem értelmezi ezres tagolásként', () => {
    expect(importLength(1.234)).toEqual({ value: 1, warned: false });
    expect(importLength(1500.4)).toEqual({ value: 1500, warned: false });
  });

  it.each(['0', 0, 0.4, '-5', 'abc'])('érvénytelen: %s', (raw) => {
    expect(importLength(raw)).toEqual({ value: '', warned: true });
  });
});

describe('fejléc felismerés', () => {
  it('az app saját exportjának minden oszlopát felismeri', () => {
    expect(mapColumnsByHeader(PRODUCTS_HEADER))
      .toEqual({ quality: 0, type: 1, size: 2, cutLength: 3, quantity: 4 });
  });

  it('az Anyagtípus típus, az Anyag minőség', () => {
    expect(mapColumnsByHeader(['Anyagtípus', 'Anyag', 'Méret'])).toEqual({ type: 0, quality: 1, size: 2 });
  });

  it('a Rajzszám és a Sorszám továbbra sem darabszám', () => {
    expect(mapColumnsByHeader(['Rajzszám', 'Sorszám', 'Szám'])).toEqual({});
  });
});

it.each([['Acél S235', 'S235'], ['Acél', 'S235'], ['Acél C45', 'C45'], ['Acélöntvény', 'Acélöntvény'], ['S355', 'S355']])(
  'anyagminőség egységesítése: %s → %s', (raw, expected) => {
    const { rows } = applyMapping([[raw, '40x5', 1000, 1]], { quality: 0, size: 1, cutLength: 2, quantity: 3 });
    expect(rows[0].quality).toBe(expected);
  });

describe('CSV', () => {
  const read = (bytes) => {
    const { wb, sheetNames } = parseWorkbook(new Uint8Array(bytes).buffer, 'lista.CSV');
    return parseSheet(wb, sheetNames[0]);
  };

  it('UTF-8, BOM nélkül és BOM-mal', () => {
    const text = 'Típus;Hossz\nCső;1.500\n';
    const expected = [['Típus', 'Hossz'], ['Cső', '1.500']];
    expect(read(new TextEncoder().encode(text))).toEqual(expected);
    expect(read(new TextEncoder().encode(`\ufeff${text}`))).toEqual(expected);
  });

  it('windows-1250', () => {
    // "Cső;1\n" — az ő kódja 0xF5
    expect(read([0x43, 0x73, 0xf5, 0x3b, 0x31, 0x0a])).toEqual([['Cső', '1']]);
  });
});

it('nagy importnál is egyediek a sorazonosítók', () => {
  const { rows } = applyMapping(Array.from({ length: 20000 }, () => ['40x5', 1000, 1]), MAPPING);
  expect(new Set(rows.map((r) => r.id)).size).toBe(20000);
});
