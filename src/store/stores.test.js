import { describe, it, expect, beforeEach, vi } from 'vitest';
import useCalculationStore from './calculationStore.js';
import useProductsStore from './productsStore.js';
import { isSameSettings } from '../utils/projectExport.js';

describe('settingsStore — alaptípusok', () => {
  let storage;
  const loadStore = async () => {
    vi.resetModules();
    return (await import('./settingsStore.js')).default;
  };
  const types = (store) => store.getState().barLengths.map((b) => b.type);

  beforeEach(() => {
    storage = {};
    vi.stubGlobal('localStorage', {
      getItem: (k) => storage[k] ?? null,
      setItem: (k, v) => { storage[k] = v; },
    });
  });

  it('a törölt alaptípus újratöltés után sem jön vissza', async () => {
    const store = await loadStore();
    store.getState().removeBarLength(store.getState().barLengths.find((b) => b.type === 'Csövek').id);
    expect(types(await loadStore())).not.toContain('Csövek');
  });

  it('régi mentésnél egyszer pótol, utána a törlés végleges', async () => {
    storage.szalanyag_settings = JSON.stringify({
      barLengths: [{ id: '7', type: 'Egyéb / alapértelmezett', length: 6000, deletable: false }],
    });
    const store = await loadStore();
    expect(types(store)).toContain('Csövek');
    store.getState().removeBarLength(store.getState().barLengths.find((b) => b.type === 'Csövek').id);
    expect(types(await loadStore())).not.toContain('Csövek');
  });
});

describe('calculationStore', () => {
  const row = { quality: 'S235', type: 'L', size: '40', cutLength: 100, quantity: 1 };

  it('felülíráskor törli, hozzáfűzéskor megtartja az átírt szálhosszakat', () => {
    const store = useCalculationStore;
    store.getState().setRows([row]);
    store.getState().setBarLengthOverride('S235|L|40', 5000);
    store.getState().appendRows([row]);
    expect(store.getState().barLengthOverrides).toEqual({ 'S235|L|40': 5000 });
    store.getState().setRows([row]);
    expect(store.getState().barLengthOverrides).toEqual({});
  });
});

it('projektbetöltéskor javítja az ismétlődő sorazonosítókat', () => {
  useProductsStore.getState().replaceRows([{ id: 'a', size: '1' }, { id: 'a', size: '2' }]);
  const ids = useProductsStore.getState().rows.map((r) => r.id);
  expect(ids[0]).toBe('a');
  expect(new Set(ids).size).toBe(2);
});

it('isSameSettings: csak a tartalom számít, az id nem', () => {
  const make = (id, length) => ({
    barLengths: [{ id, type: 'L', length }], materialQualities: [], defaultCutLoss: 0, defaultSetCount: 1,
  });
  expect(isSameSettings(make('1', 6000), make('2', 6000))).toBe(true);
  expect(isSameSettings(make('1', 6000), make('1', 5000))).toBe(false);
});
