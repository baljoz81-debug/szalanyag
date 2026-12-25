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

// Pontos pozíciójú oldal: [szöveg, x, y, szélesség]
const makePositionedDoc = (pages) => ({
  getPage: async (n) => ({
    getViewport: () => ({ width: 600, height: 800 }),
    getTextContent: async () => ({
      items: pages[n - 1].map(([str, x, y, width]) => ({ str, width, transform: [10, 0, 0, 10, x, y] })),
    }),
  }),
});

const partsPage = [
  ['90-es Dob váz Teljes anyaglista', 200, 790, 150],
  ['Rajzszám', 45, 770, 36], ['Megnevezés', 150, 770, 46], ['Szelvény', 400, 770, 35], ['Db.', 500, 770, 13],
  ['DO-1', 45, 750, 30], ['Bölcs', 150, 750, 19.8], ['ő', 169.6, 750, 4.7], ['oldal merevít', 176.4, 750, 50],
  ['ő', 226.3, 750, 4.7], ['Lemez', 400, 750, 25], ['4', 500, 750, 5],
  // Kéttagú sorok: korábban ezek „címként" felülírták a fejlécet
  ['Hatlapú anya', 150, 730, 60], ['2', 500, 730, 5],
  ['Alátét', 150, 710, 30], ['3', 500, 710, 5],
];

const acceptancePage = [
  ['90-es Dob váz Átvételi lap', 200, 790, 150],
  ['S.sz.', 45, 770, 18], ['Megnevezés', 75, 770, 46], ['Felület', 274, 770, 24], ['Db', 388, 770, 10], ['DB', 415, 770, 11],
  ['Alváz', 75, 740, 20], ['3052 x 2000 x 210', 274, 740, 67],
  ['1*', 50, 728, 8], ['DO-2', 75, 728, 59], ['horganyzott', 274, 728, 42], ['1', 391, 728, 5],
];

describe('dob anyaglista jellegű PDF', () => {
  it('a széttördelt „ő" nem hoz létre új oszlopot, és a fejléc megmarad', async () => {
    const { allRows } = await extractPagesAsTable(makePositionedDoc([partsPage]), [1]);
    expect(allRows.slice(1)).toEqual([
      ['Rajzszám', 'Megnevezés', 'Szelvény', 'Db.'],
      ['DO-1', 'Bölcső oldal merevítő', 'Lemez', '4'],
      ['', 'Hatlapú anya', '', '2'],
      ['', 'Alátét', '', '3'],
    ].map((row) => expect.arrayContaining(row)));
  });

  it('az átvételi lapot és az idegen elrendezésű oldalt kihagyja, és jelzi', async () => {
    const drawing = [['Készül:', 25, 700, 38], ['Ø20 Köracél', 150, 650, 60]];
    const doc = makePositionedDoc([drawing, partsPage, acceptancePage, drawing]);
    const { allRows, skippedPages } = await extractPagesAsTable(doc, [1, 2, 3, 4]);
    expect(skippedPages).toEqual([1, 3, 4]);
    expect(allRows.flat().join(' ')).not.toMatch(/Alváz|DO-2|Készül/);
  });

  it('az azonos felépítésű, fejléc nélküli folytatóoldalt megtartja', async () => {
    const next = [
      ['DO-9', 45, 750, 30], ['Véglap', 150, 750, 30], ['Lemez', 400, 750, 25], ['7', 500, 750, 5],
    ];
    const first = partsPage.filter(([, , y]) => y !== 790);
    const { allRows, skippedPages } = await extractPagesAsTable(makePositionedDoc([first, next]), [1, 2]);
    expect(skippedPages).toEqual([]);
    expect([...allRows.at(-1)]).toEqual(['DO-9', 'Véglap', 'Lemez', '7']);
  });
});
