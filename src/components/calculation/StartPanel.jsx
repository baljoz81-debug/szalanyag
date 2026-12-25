// Üres kalkuláció: kezdőlépések, vagy a már felvitt darabok átvétele
import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useProductsStore from '../../store/productsStore';
import useCalculationStore from '../../store/calculationStore';
import { isMeaningfulRow } from '../../utils/rows';
import { setPendingImportFile } from '../../utils/pendingImport';
import { SAMPLE_CUT_LOSS, SAMPLE_PROJECT_NAME, SAMPLE_ROWS } from '../../utils/sampleProject';
import Icon from '../ui/Icon';

function StartCard({ icon, title, text, primary, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-start text-left bg-panel border rounded-panel p-6 transition-all hover:-translate-y-0.5 hover:border-accent hover:bg-panel-hover ${
        primary ? 'border-accent/60' : 'border-border-subtle'
      }`}
    >
      <span
        className={`inline-flex items-center justify-center w-12 h-12 rounded-lg mb-4 ${
          primary ? 'bg-accent text-app-bg' : 'bg-accent/10 text-accent'
        }`}
      >
        <Icon name={icon} size={24} />
      </span>
      <span className="block font-heading text-lg text-text-primary mb-1">{title}</span>
      <span className="block font-body text-sm text-text-secondary">{text}</span>
    </button>
  );
}

function StartPanel() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const productRows = useProductsStore((s) => s.rows);
  const waitingRows = productRows.filter(isMeaningfulRow);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingImportFile(file);
    navigate('/szabott');
  };

  const handleSample = () => {
    const calc = useCalculationStore.getState();
    useProductsStore.getState().replaceRows(SAMPLE_ROWS);
    calc.setRows(SAMPLE_ROWS);
    calc.setCutLossOverride(SAMPLE_CUT_LOSS);
    if (!calc.projectName) calc.setProjectName(SAMPLE_PROJECT_NAME);
  };

  if (waitingRows.length > 0) {
    return (
      <div className="bg-panel border border-accent/60 rounded-panel p-8 text-center">
        <h1 className="font-heading text-2xl text-text-primary mb-2">
          {waitingRows.length} sor vár kalkulációra
        </h1>
        <p className="font-body text-text-secondary mb-6">
          A felvitt darabokból egy kattintással elkészül az anyagszükséglet és a szabási terv.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => useCalculationStore.getState().setRows(waitingRows)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent text-white rounded font-body text-sm font-medium hover:bg-accent-hover transition-colors"
          >
            Kalkuláció indítása
            <Icon name="arrow" size={16} />
          </button>
          <button
            type="button"
            onClick={() => navigate('/szabott')}
            className="px-5 py-2.5 border border-border-subtle text-text-primary rounded font-body text-sm hover:bg-panel-hover transition-colors"
          >
            Darabok szerkesztése
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-6 md:py-12">
      <div className="text-center mb-8">
        <h1 className="font-heading text-2xl text-text-primary mb-2">Mennyi szálanyag kell?</h1>
        <p className="font-body text-text-secondary max-w-xl mx-auto">
          Add meg a levágandó darabokat, és megkapod a szükséges szálak számát, a szabási tervet
          és a maradékot.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <StartCard
          primary
          icon="upload"
          title="Fájl betöltése"
          text="Anyaglista vagy szabásjegyzék Excel-, CSV- vagy PDF-fájlból."
          onClick={() => fileInputRef.current?.click()}
        />
        <StartCard
          icon="pencil"
          title="Kézi felvitel"
          text="Darabok beírása táblázatba: méret, hossz, darabszám."
          onClick={() => navigate('/szabott')}
        />
        <StartCard
          icon="sample"
          title="Mintaprojekt"
          text="Nézd meg kész példán, hogyan működik a kalkuláció."
          onClick={handleSample}
        />
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv,.pdf"
        aria-label="Fájl betöltése"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}

export default StartPanel;
