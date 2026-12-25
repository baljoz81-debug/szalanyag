// F4 — Projekt mentés/betöltés vezérlő. A Navbar használja.
// Egy <input type="file"> rejtve, két gomb, és egy felülírás-megerősítő modal.
import { useEffect, useRef, useState } from 'react';
import useSettingsStore from '../../store/settingsStore';
import useProductsStore from '../../store/productsStore';
import useCalculationStore from '../../store/calculationStore';
import {
  buildProjectJson,
  downloadProjectJson,
  isSameSettings,
  parseProjectJson,
  readFileAsText,
} from '../../utils/projectExport';
import { useAutosaveStatus } from '../../utils/autosave';
import { isMeaningfulRow } from '../../utils/rows';

// A projekt adatai; a store-ok immutable-ek, ezért elég a
// referenciákat összevetni a legutóbbi mentéssel/betöltéssel.
function getProjectSnapshot() {
  const { rows: productRows } = useProductsStore.getState();
  const {
    rows, projectName, cutLossOverride, setCountOverride, barLengthOverrides,
  } = useCalculationStore.getState();
  return [productRows, rows, projectName, cutLossOverride, setCountOverride, barLengthOverrides];
}

function hasProjectData() {
  return useProductsStore.getState().rows.some(isMeaningfulRow)
    || useCalculationStore.getState().rows.length > 0;
}

function ConfirmOverwriteDialog({ projectName, losesData, losesSettings, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
      <div className="bg-panel border border-border-subtle rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
        <h3 className="font-heading text-lg text-text-primary mb-2">
          Projekt betöltése
        </h3>
        <p className="font-body text-sm text-text-secondary mb-4">
          {projectName ? <>A <strong>„{projectName}"</strong> projekt</> : 'A projekt'} betöltése
          felülírja a következőket:
        </p>
        <ul className="font-body text-sm text-text-primary list-disc ml-5 mb-4 space-y-1">
          {losesData && <li>darabok és kalkuláció</li>}
          {losesSettings && (
            <li>Beállítások: szálhosszak, anyagminőségek, alapértelmezett értékek</li>
          )}
        </ul>
        <p className="font-body text-sm text-text-secondary mb-4">Biztosan folytatod?</p>
        <div className="flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-text-secondary font-body text-sm hover:text-text-primary transition-colors"
          >
            Mégse
          </button>
          <button
            onClick={onConfirm}
            className="px-5 py-2 bg-accent text-white rounded font-body text-sm hover:bg-accent-hover transition-colors"
          >
            Betöltés
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmNewDialog({ onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
      <div className="bg-panel border border-border-subtle rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
        <h3 className="font-heading text-lg text-text-primary mb-2">Új projekt</h3>
        <p className="font-body text-sm text-text-secondary mb-4">
          A darabok és a kalkuláció törlődnek, a beállítások megmaradnak. Ha később még kell
          a mostani projekt, előbb mentsd fájlba.
        </p>
        <div className="flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-text-secondary font-body text-sm hover:text-text-primary transition-colors"
          >
            Mégse
          </button>
          <button
            onClick={onConfirm}
            className="px-5 py-2 bg-accent text-white rounded font-body text-sm hover:bg-accent-hover transition-colors"
          >
            Törlés és új projekt
          </button>
        </div>
      </div>
    </div>
  );
}

function Toast({ kind, message }) {
  if (!message) return null;
  const cls =
    kind === 'error'
      ? 'border-danger text-danger'
      : 'border-accent text-accent';
  return (
    <div
      className={`fixed top-16 right-4 z-[70] bg-panel border ${cls} rounded px-3 py-2 font-body text-sm shadow-lg max-w-sm`}
      role="status"
    >
      {message}
    </div>
  );
}

function ProjectIO() {
  const fileInputRef = useRef(null);
  const [pending, setPending] = useState(null); // { data, warnings, losesData, losesSettings }
  const [toast, setToast] = useState(null);     // { kind, message }

  const [confirmNew, setConfirmNew] = useState(false);
  const autosaveOk = useAutosaveStatus((s) => s.ok);

  // Bezárás előtt csak akkor figyelmeztetünk, ha az automatikus mentés nem
  // működik, és az adat fájlba sincs elmentve
  const savedSnapshot = useRef(null);
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (useAutosaveStatus.getState().ok) return;
      const saved = savedSnapshot.current;
      const isSaved = saved && getProjectSnapshot().every((v, i) => v === saved[i]);
      if (hasProjectData() && !isSaved) e.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  const showToast = (kind, message, ms = 3000) => {
    setToast({ kind, message });
    if (ms > 0) {
      setTimeout(() => {
        setToast((t) => (t && t.message === message ? null : t));
      }, ms);
    }
  };

  const handleSave = () => {
    const settings = useSettingsStore.getState();
    const products = useProductsStore.getState();
    const calculation = useCalculationStore.getState();
    const payload = buildProjectJson({ settings, products, calculation });
    const filename = downloadProjectJson(payload, { projectName: payload.projectName });
    savedSnapshot.current = getProjectSnapshot();
    showToast('success', `Mentve: ${filename}`);
  };

  const startNewProject = () => {
    useProductsStore.getState().replaceRows([]);
    useCalculationStore.getState().hydrate();
    setConfirmNew(false);
  };

  const handleNewClick = () => {
    if (hasProjectData()) setConfirmNew(true);
    else startNewProject();
  };

  const handleLoadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // ugyanaz a fájl újra kiválasztható legyen
    if (!file) return;

    let text;
    try {
      text = await readFileAsText(file);
    } catch (err) {
      showToast('error', err.message || 'A fájl beolvasása sikertelen.');
      return;
    }

    const result = parseProjectJson(text);
    if (!result.ok) {
      showToast('error', result.error, 5000);
      return;
    }

    const losesData = hasProjectData();
    const losesSettings = !isSameSettings(useSettingsStore.getState(), result.data.settings);

    if (losesData || losesSettings) {
      setPending({ ...result, losesData, losesSettings });
    } else {
      applyLoad(result);
    }
  };

  const applyLoad = ({ data, warnings }) => {
    useSettingsStore.getState().replaceSettings(data.settings);
    useProductsStore.getState().replaceRows(data.products.rows);
    useCalculationStore.getState().hydrate({
      rows: data.calculation.rows,
      projectName: data.projectName,
      cutLossOverride: data.calculation.cutLossOverride,
      setCountOverride: data.calculation.setCountOverride,
      barLengthOverrides: data.calculation.barLengthOverrides,
    });
    savedSnapshot.current = getProjectSnapshot();
    setPending(null);
    const name = data.projectName ? `„${data.projectName}"` : 'projekt';
    const warn = warnings && warnings.length > 0 ? ` (${warnings[0]})` : '';
    showToast('success', `Betöltve: ${name}${warn}`, 4000);
  };

  return (
    <>
      <div className="flex items-center gap-2">
        {!autosaveOk && (
          <span
            role="alert"
            className="font-body text-xs text-danger max-w-36 leading-tight"
            title="A böngésző tárhelye megtelt vagy le van tiltva"
          >
            Nincs automatikus mentés, ments fájlba!
          </span>
        )}
        <button
          onClick={handleNewClick}
          className="px-3 py-1.5 text-text-secondary hover:text-text-primary font-body text-sm border border-border-subtle rounded hover:border-text-secondary transition-colors"
          title="Új, üres projekt kezdése"
        >
          Új
        </button>
        <button
          onClick={handleSave}
          className="px-3 py-1.5 text-text-secondary hover:text-text-primary font-body text-sm border border-border-subtle rounded hover:border-text-secondary transition-colors"
          title="Az aktuális projekt mentése fájlba (a böngésző magától is megőrzi)"
        >
          Mentés
        </button>
        <button
          onClick={handleLoadClick}
          className="px-3 py-1.5 text-text-secondary hover:text-text-primary font-body text-sm border border-border-subtle rounded hover:border-text-secondary transition-colors"
          title="Korábban mentett projekt betöltése JSON fájlból"
        >
          Betöltés
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      {confirmNew && (
        <ConfirmNewDialog onConfirm={startNewProject} onCancel={() => setConfirmNew(false)} />
      )}

      {pending && (
        <ConfirmOverwriteDialog
          projectName={pending.data.projectName}
          losesData={pending.losesData}
          losesSettings={pending.losesSettings}
          onConfirm={() => applyLoad(pending)}
          onCancel={() => setPending(null)}
        />
      )}

      <Toast kind={toast?.kind} message={toast?.message} />
    </>
  );
}

export default ProjectIO;
