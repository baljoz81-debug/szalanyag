// Automatikus mentés: a darabok és a kalkuláció megőrzése a böngészőben,
// hogy frissítés vagy bezárás után is megmaradjanak.
// (A beállításokat a settingsStore külön menti.)
import { create } from 'zustand';
import useProductsStore from '../store/productsStore';
import useCalculationStore from '../store/calculationStore';
import { loadFromStorage, saveToStorage } from './localStorage';
import { isMeaningfulRow } from './rows';

export const AUTOSAVE_KEY = 'szalanyag_project';
const SAVE_DELAY_MS = 300;

// ok: false, ha a legutóbbi mentés nem sikerült (pl. megtelt vagy tiltott tárhely)
export const useAutosaveStatus = create(() => ({ ok: true }));

function saveNow() {
  const { rows: productRows } = useProductsStore.getState();
  const {
    rows, projectName, cutLossOverride, setCountOverride, barLengthOverrides,
  } = useCalculationStore.getState();

  const ok = saveToStorage(AUTOSAVE_KEY, {
    products: { rows: productRows.filter(isMeaningfulRow) },
    calculation: { rows, projectName, cutLossOverride, setCountOverride, barLengthOverrides },
  });
  if (useAutosaveStatus.getState().ok !== ok) useAutosaveStatus.setState({ ok });
}

function restore() {
  const saved = loadFromStorage(AUTOSAVE_KEY);
  if (!saved || typeof saved !== 'object') return;
  if (Array.isArray(saved.products?.rows)) {
    useProductsStore.getState().replaceRows(saved.products.rows.filter(isMeaningfulRow));
  }
  if (saved.calculation) useCalculationStore.getState().hydrate(saved.calculation);
}

/** Visszatölti a legutóbbi állapotot, majd minden változást elment. */
export function initAutosave() {
  restore();

  let timer = null;
  const flush = () => {
    if (timer === null) return;
    clearTimeout(timer);
    timer = null;
    saveNow();
  };
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(flush, SAVE_DELAY_MS);
  };

  useProductsStore.subscribe(schedule);
  useCalculationStore.subscribe(schedule);
  // Bezárás vagy háttérbe kerülés előtt a függő mentés azonnal lefut
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
}
