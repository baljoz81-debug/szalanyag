// Kalkulációs főoldal Zustand store — P13
// A productsStore-ból átvett sorok másolatát tárolja, override-okkal együtt.
// Nem persistál localStorage-ba — az F4 fázis fogja JSON exportként/importként kezelni.
import { create } from 'zustand';
import { createId, ensureUniqueIds } from '../utils/id';

const isMeaningfulRow = (r) =>
  !!(r && (r.quality || r.type || r.size || r.cutLength || r.quantity));

const cloneRow = (r) => ({
  id: createId(),
  quality:   r.quality ?? '',
  type:      r.type ?? '',
  size:      r.size ?? '',
  cutLength: r.cutLength ?? '',
  quantity:  r.quantity ?? '',
  solution:  null, // P21: { kind: 'split', parts: [n] } | { kind: 'customBar', barLength: n } | { kind: 'skip' }
});

const useCalculationStore = create((set, get) => ({
  // Átvett sorok (csak érdemi sorokat tartunk meg, üres placeholdert nem)
  rows: [],

  // Override-ok: null = a settingsStore default-ját használja
  cutLossOverride:  null,
  setCountOverride: null,

  // Anyag-csoportonkénti szálhossz override (P17): { [groupKey]: number }
  barLengthOverrides: {},

  // Projekt megnevezés — exportokban jelenik meg (filename slug + fejléc)
  projectName: '',

  // ────────────── rows ──────────────

  setRows: (newRows) => {
    const meaningful = (newRows ?? []).filter(isMeaningfulRow).map(cloneRow);
    // Új adatkészlet: a korábbi anyagokhoz átírt szálhosszak nem érvényesek rá
    set({ rows: meaningful, barLengthOverrides: {} });
  },

  appendRows: (newRows) => {
    const meaningful = (newRows ?? []).filter(isMeaningfulRow).map(cloneRow);
    if (meaningful.length === 0) return;
    set((state) => ({ rows: [...state.rows, ...meaningful] }));
  },

  clearRows: () => set({ rows: [], barLengthOverrides: {} }),

  // ────────────── override-ok ──────────────

  // null érték → reset a settings defaultra
  setCutLossOverride:  (value) => set({ cutLossOverride:  value }),
  setSetCountOverride: (value) => set({ setCountOverride: value }),

  setBarLengthOverride: (groupKey, value) =>
    set((state) => {
      const next = { ...state.barLengthOverrides };
      if (value == null) delete next[groupKey];
      else next[groupKey] = value;
      return { barLengthOverrides: next };
    }),

  resetBarLengthOverrides: () => set({ barLengthOverrides: {} }),

  setProjectName: (name) => set({ projectName: name ?? '' }),

  // F4 — projekt-betöltés: minden mezőt egyszerre felülír, megtartja az ID-ket
  // és a solution mezőt (a setRows ezt elveszítené).
  hydrate: ({ rows, projectName, cutLossOverride, setCountOverride, barLengthOverrides } = {}) => {
    const safeRows = Array.isArray(rows) ? ensureUniqueIds(rows.filter(isMeaningfulRow)).map((r) => ({
      id: r.id,
      quality:   r.quality ?? '',
      type:      r.type ?? '',
      size:      r.size ?? '',
      cutLength: r.cutLength ?? '',
      quantity:  r.quantity ?? '',
      solution:  r.solution ?? null,
    })) : [];
    set({
      rows: safeRows,
      projectName: typeof projectName === 'string' ? projectName : '',
      cutLossOverride:  cutLossOverride  ?? null,
      setCountOverride: setCountOverride ?? null,
      barLengthOverrides: barLengthOverrides && typeof barLengthOverrides === 'object'
        ? { ...barLengthOverrides }
        : {},
    });
  },

  // ────────────── P21: probléma-megoldások ──────────────

  setRowSolution: (rowId, solution) =>
    set((state) => ({
      rows: state.rows.map((r) =>
        r.id === rowId ? { ...r, solution } : r,
      ),
    })),

  clearRowSolution: (rowId) =>
    set((state) => ({
      rows: state.rows.map((r) =>
        r.id === rowId ? { ...r, solution: null } : r,
      ),
    })),

  // ────────────── selectorok ──────────────

  hasData: () => get().rows.length > 0,
}));

export default useCalculationStore;
