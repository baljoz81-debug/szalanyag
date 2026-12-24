import { describe, it, expect, vi } from 'vitest';

vi.mock('pdfjs-dist/legacy/build/pdf.mjs', () => ({ GlobalWorkerOptions: {}, getDocument: vi.fn() }));
const { extractPagesAsTable } = await import('./pdfImport.js');
const { importRows, applyMapping } = await import('./excelImport.js');

const makeDoc = (pages) => ({
  getPage: async (n) => ({
    getViewport: () => ({ width: 600, height: 800 }),
    getTextContent: async () => ({
      items: pages[n - 1].flatMap((line, r) => line.map((str, c) => ({
        str, width: 30, transform: [1, 0, 0, 1, 50 + c * 100, 700 - r * 30],
      }))),
    }),
  }),
});

describe('többoldalas PDF', () => {
  it('oldalankénti fejlécnél is megőrzi a minőséget és a típust', async () => {
    const header = ['Minőség', 'Típus', 'Méret', 'Hossz', 'Db'];
    const doc = makeDoc([
      [header, ['S355', 'Laposacél', '40x5', '1000', '2']],
      [header, ['DC01', 'Csövek', '60x3', '2 500', '4']],
    ]);
    const { allRows } = await extractPagesAsTable(doc, [1, 2], ['Laposacél', 'Csövek']);
    const { dataRows, mapping, detectedType } = importRows(allRows, 'x.pdf', []);
    const { rows } = applyMapping(dataRows, mapping, detectedType);
    expect(rows.map(({ quality, type, size, cutLength, quantity }) =>
      [quality, type, size, cutLength, quantity])).toEqual([
      ['S355', 'Laposacél', '40x5', 1000, 2],
      ['DC01', 'Csövek', '60x3', 2500, 4],
    ]);
  });
});
