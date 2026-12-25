// Összesítő kártyák: anyagfajták, szálak, kihasználtság (körgyűrű), maradék
import Icon from '../ui/Icon';
import { utilizationColor } from '../../utils/utilization';
import { calculateWaste } from '../../utils/binPacking';

const formatMeters = (mm) =>
  (mm / 1000).toLocaleString('hu-HU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function Card({ visual, label, value, unit, subtext, valueClass = 'text-text-primary' }) {
  return (
    <div className="flex items-center gap-3 bg-panel border border-border-subtle rounded-panel px-3 py-3 md:px-4 min-w-0">
      {visual}
      <div className="min-w-0">
        <div className="font-body text-xs text-text-secondary">{label}</div>
        <div className={`font-heading text-2xl font-bold leading-tight tabular-nums ${valueClass}`}>
          {value}
          {unit && <span className="text-sm font-normal text-text-secondary ml-1">{unit}</span>}
        </div>
        <div className="font-body text-xs text-text-secondary min-h-4">{subtext}</div>
      </div>
    </div>
  );
}

const IconBadge = ({ name }) => (
  <span className="hidden sm:flex items-center justify-center w-11 h-11 rounded-lg bg-accent/10 text-accent shrink-0">
    <Icon name={name} size={22} />
  </span>
);

function UtilizationRing({ value }) {
  const RADIUS = 18;
  const length = 2 * Math.PI * RADIUS;
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" className="shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="22" cy="22" r={RADIUS} fill="none" strokeWidth="6" className="stroke-input-bg" />
      <circle
        cx="22"
        cy="22"
        r={RADIUS}
        fill="none"
        strokeWidth="6"
        stroke="currentColor"
        strokeDasharray={`${length * value} ${length}`}
        className={`${utilizationColor(value)} transition-all duration-500`}
      />
    </svg>
  );
}

function SummaryCards({ groups, summary }) {
  const { remainder, kerf } = calculateWaste(groups);
  const hasBars = summary.totalBars > 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Card
        visual={<IconBadge name="layers" />}
        label="Anyagfajták"
        value={summary.materialTypeCount}
        unit="db"
      />
      <Card
        visual={<IconBadge name="bars" />}
        label="Teljes szálak"
        value={summary.totalFullBars}
        unit="db"
        subtext={summary.totalPartialGroups > 0 ? `+ ${summary.totalPartialGroups} db részleges` : null}
      />
      <Card
        visual={<UtilizationRing value={hasBars ? summary.avgUtilization : 0} />}
        label="Átl. kihasználtság"
        value={hasBars ? Math.round(summary.avgUtilization * 100) : '—'}
        unit={hasBars ? '%' : null}
        valueClass={hasBars ? utilizationColor(summary.avgUtilization) : 'text-text-secondary'}
      />
      <Card
        visual={<IconBadge name="scissors" />}
        label="Összes maradék"
        value={formatMeters(remainder)}
        unit="m"
        subtext={kerf > 0 ? `+ ${formatMeters(kerf)} m vágási veszteség` : null}
      />
    </div>
  );
}

export default SummaryCards;
