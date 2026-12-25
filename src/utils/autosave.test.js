import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('automatikus mentés', () => {
  let storage;
  let listeners;

  // Friss modulok = az oldal újratöltése
  const loadApp = async () => {
    vi.resetModules();
    const autosave = await import('./autosave.js');
    const products = (await import('../store/productsStore.js')).default;
    const calculation = (await import('../store/calculationStore.js')).default;
    autosave.initAutosave();
    return { ...autosave, products, calculation };
  };

  beforeEach(() => {
    vi.useFakeTimers();
    storage = {};
    listeners = {};
    vi.stubGlobal('localStorage', {
      getItem: (k) => storage[k] ?? null,
      setItem: (k, v) => { storage[k] = v; },
    });
    vi.stubGlobal('window', { addEventListener: (name, fn) => { listeners[name] = fn; } });
    vi.stubGlobal('document', { addEventListener: () => {}, visibilityState: 'visible' });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const row = { id: 'a', quality: 'S235', type: 'L', size: '40x5', cutLength: 100, quantity: 2 };

  it('újratöltés után visszaállítja a darabokat és a kalkulációt', async () => {
    const first = await loadApp();
    first.products.getState().replaceRows([row]);
    first.calculation.getState().hydrate({
      rows: [{ ...row, solution: { kind: 'skip' } }],
      projectName: 'Csarnok', cutLossOverride: 3, barLengthOverrides: { 'S235|L|40x5': 5000 },
    });
    vi.runAllTimers();

    const second = await loadApp();
    expect(second.products.getState().rows).toEqual([row]);
    expect(second.calculation.getState()).toMatchObject({
      rows: [{ ...row, solution: { kind: 'skip' } }],
      projectName: 'Csarnok', cutLossOverride: 3, barLengthOverrides: { 'S235|L|40x5': 5000 },
    });
  });

  it('bezáráskor a még függő mentést is kiírja', async () => {
    const app = await loadApp();
    app.products.getState().replaceRows([row]);
    listeners.pagehide();
    expect(JSON.parse(storage[app.AUTOSAVE_KEY]).products.rows).toEqual([row]);
  });

  it('jelzi, ha a mentés nem sikerül', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const app = await loadApp();
    localStorage.setItem = () => { throw new Error('quota'); };
    app.products.getState().replaceRows([row]);
    vi.runAllTimers();
    expect(app.useAutosaveStatus.getState().ok).toBe(false);
  });

  it('sérült mentésnél üres projekttel indul', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    storage.szalanyag_project = '{hibás';
    const app = await loadApp();
    expect(app.calculation.getState().rows).toEqual([]);
  });
});
