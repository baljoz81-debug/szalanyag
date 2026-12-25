// Navigációs sáv — a munkafolyamat két lépése + beállítások + projektműveletek
import { NavLink } from 'react-router-dom';
import useProductsStore from '../../store/productsStore';
import useCalculationStore from '../../store/calculationStore';
import { isMeaningfulRow } from '../../utils/rows';
import Icon from '../ui/Icon';
import ProjectIO from './ProjectIO';

function StepLink({ to, end, number, done, children }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex items-center gap-2 rounded-full pl-1.5 pr-3 py-1 font-body text-sm border transition-colors ${
          isActive
            ? 'border-accent bg-accent/10 text-accent font-semibold'
            : 'border-transparent text-text-secondary hover:text-text-primary hover:bg-panel-hover'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-heading font-bold ${
              isActive
                ? 'bg-accent text-app-bg'
                : done
                  ? 'bg-status-green/20 text-status-green'
                  : 'bg-input-bg text-text-secondary'
            }`}
          >
            {done && !isActive ? <Icon name="check" size={14} /> : number}
          </span>
          {children}
        </>
      )}
    </NavLink>
  );
}

function Navbar() {
  const hasProducts = useProductsStore((s) => s.rows.some(isMeaningfulRow));
  const hasCalculation = useCalculationStore((s) => s.rows.length > 0);

  return (
    <nav className="sticky top-0 z-50 min-h-14 md:h-14 bg-panel border-b border-border-subtle flex flex-wrap md:flex-nowrap items-center px-4 md:px-8 py-2 md:py-0 gap-x-4 gap-y-2">
      <span className="hidden lg:block font-heading text-accent font-bold text-lg tracking-tight whitespace-nowrap">
        SZÁLANYAG SZÁMÍTÓ
      </span>

      <div className="flex items-center gap-1 lg:mx-auto">
        <StepLink to="/szabott" number={1} done={hasProducts}>Darabok</StepLink>
        <span className="text-text-secondary" aria-hidden="true">→</span>
        <StepLink to="/" end number={2} done={hasCalculation}>Kalkuláció</StepLink>
      </div>

      <div className="flex items-center gap-4 ml-auto lg:ml-0">
        <NavLink
          to="/beallitasok"
          className={({ isActive }) =>
            `font-body text-sm transition-colors ${
              isActive ? 'text-accent font-semibold' : 'text-text-secondary hover:text-text-primary'
            }`
          }
        >
          Beállítások
        </NavLink>
        <ProjectIO />
      </div>
    </nav>
  );
}

export default Navbar;
