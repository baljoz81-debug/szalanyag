import { describe, it, expect, vi } from 'vitest';

vi.mock('./pdfFonts.js', () => ({ ensureRobotoRegistered: vi.fn() }));
const { drawBar, layoutPiecesSummary } = await import('./cuttingPlanPdf.js');

// A végső képen látható fehér rések szélessége a rajzolási sorrend figyelembevételével
function visibleGaps(cutLoss, lengths) {
  const rects = [];
  let fill;
  const noop = () => {};
  const doc = {
    setFillColor: (r) => { fill = r; },
    rect: (x, _y, w, _h, mode) => { if (mode === 'F') rects.push({ x, w, fill }); },
    setFont: noop, setFontSize: noop, setTextColor: noop, setDrawColor: noop,
    setLineWidth: noop, line: noop, text: noop, getTextWidth: () => 6,
  };
  drawBar(doc, 0, 0, 273, 7, 6000, lengths.map((length) => ({ length })), cutLoss);
  return rects
    .map((r, i) => ({ ...r, covered: rects.slice(i + 1).some((o) => o.x < r.x + r.w && o.x + o.w > r.x) }))
    .filter((r) => r.fill === 255 && !r.covered)
    .map((r) => r.w);
}

describe('drawBar — darabhatárok', () => {
  it('3 mm veszteségnél legalább 0,9 mm-es rés látszik', () => {
    expect(visibleGaps(3, [1000, 1000, 1000])).toEqual([0.9, 0.9]);
  });
  it('0 mm veszteségnél is van vékony határ', () => {
    expect(visibleGaps(0, [1000, 1000, 1000])).toEqual([0.3, 0.3]);
  });
  it('keskeny darabokat nem takar el', () => {
    const [gap] = visibleGaps(3, [20, 20]);
    expect(gap).toBeLessThanOrEqual((20 * 273) / 6000 / 2);
  });
});

describe('layoutPiecesSummary — tördelés', () => {
  const doc = { setFont: () => {}, setFontSize: () => {}, getTextWidth: (s) => s.length * 2 };
  const pieces = Array.from({ length: 40 }, (_, i) => ({ length: 100 + i }));

  it('sok eltérő hossz több sorba kerül, egyik sem lóg ki, és semmi sem vész el', () => {
    const lines = layoutPiecesSummary(doc, pieces, 100);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.flat()).toHaveLength(40);
    for (const { x, lenW, xW, cntStr } of lines.flat()) {
      expect(x + lenW + xW + cntStr.length * 2).toBeLessThanOrEqual(100);
    }
  });

  it('kevés darab egy sorban marad', () => {
    expect(layoutPiecesSummary(doc, pieces.slice(0, 2), 100)).toHaveLength(1);
  });
});
