// Kis szabási sávok a méret sorában: az első néhány eltérő szabási minta,
// arányosan. A részletes rajz a CuttingPlanBar-ban van.
import { groupIdenticalBars } from '../../utils/cuttingPlanGroups';

const MAX_PATTERNS = 3;
const BAR_HEIGHT = 7;
const BAR_GAP = 3;
const VIEW_WIDTH = 1000;

function MiniCuttingBars({ bars, barLength, cutLoss = 0 }) {
  if (!(barLength > 0) || bars.length === 0) return null;

  const patterns = groupIdenticalBars(bars);
  const visible = patterns.slice(0, MAX_PATTERNS);
  const height = visible.length * (BAR_HEIGHT + BAR_GAP) - BAR_GAP;
  const scale = VIEW_WIDTH / barLength;

  return (
    <span className="flex items-center gap-2 w-52">
      <svg
        viewBox={`0 0 ${VIEW_WIDTH} ${height}`}
        preserveAspectRatio="none"
        style={{ height }}
        className="block w-0 flex-1"
        aria-hidden="true"
      >
        {visible.map((pattern, row) => {
          const y = row * (BAR_HEIGHT + BAR_GAP);
          const pieces = pattern.representative.pieces;
          const starts = pieces.map((_, i) =>
            pieces.slice(0, i).reduce((sum, p) => sum + Number(p.length) + cutLoss, 0));
          return (
            <g key={pattern.signature}>
              <rect x="0" y={y} width={VIEW_WIDTH} height={BAR_HEIGHT} fill="#444444" />
              {pieces.map((piece, i) => (
                <rect
                  key={i}
                  x={starts[i] * scale}
                  y={y}
                  width={Number(piece.length) * scale}
                  height={BAR_HEIGHT}
                  fill="#3b82f6"
                  stroke="#2a2a2a"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </g>
          );
        })}
      </svg>
      <span className="w-8 shrink-0 text-left text-xs text-text-secondary tabular-nums">
        {patterns.length > MAX_PATTERNS ? `+${patterns.length - MAX_PATTERNS}` : ''}
      </span>
    </span>
  );
}

export default MiniCuttingBars;
