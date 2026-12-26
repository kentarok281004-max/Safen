import { createInitialSaveState } from './catalog';
import { FarmSaveState } from './types';

const STORAGE_KEY = 'kelgey_bahar_save_v1';

export function hasSavedGame(): boolean {
  try {
    return Boolean(localStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
}

export function loadFarmState(): FarmSaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSaveState();
    const parsed = JSON.parse(raw) as Partial<FarmSaveState>;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.plots)) {
      return createInitialSaveState();
    }
    const base = createInitialSaveState();
    return {
      ...base,
      ...parsed,
      inventory: {
        ...base.inventory,
        ...(parsed.inventory ?? {}),
      },
      upgrades: {
        ...base.upgrades,
        ...(parsed.upgrades ?? {}),
      },
      plots: parsed.plots.length === 16 ? parsed.plots : base.plots,
      animals: Array.isArray(parsed.animals)
        ? parsed.animals.map((a) => ({
            ...a,
            fed: Boolean(a.fed),
          }))
        : base.animals,
      orders:
        Array.isArray(parsed.orders) && parsed.orders.length > 0
          ? parsed.orders
          : base.orders,
      decorations: Array.isArray(parsed.decorations)
        ? parsed.decorations
        : base.decorations,
      weather: 'sunny',
      dayElapsedMs: 18_000,
    };
  } catch {
    return createInitialSaveState();
  }
}

export function saveFarmState(state: FarmSaveState): void {
  try {
    const payload: FarmSaveState = {
      ...state,
      lastSavedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function clearFarmState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors silently
  }
}
