import {
  ANIMAL_MAP,
  CROP_MAP,
  createInitialFeedInventory,
  createInitialFeedMills,
  createInitialSaveState,
  createPlotsForGrid,
  FEED_MILLS,
  getFieldGridSize,
  getPenUnlockLevel,
  INITIAL_DECORATIONS,
  makePenKey,
  MAX_PEN_UPGRADE_LEVEL,
} from './catalog';
import {
  AnimalId,
  AnimalPenState,
  FarmPlotState,
  FarmSaveState,
  FeedMillState,
  PenIndex,
  PenKey,
  PlacedDecoration,
} from './types';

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
    const mergedUpgrades = {
      ...base.upgrades,
      ...(parsed.upgrades ?? {}),
    };
    const gridSize = getFieldGridSize(mergedUpgrades.field_size ?? 0);
    const expectedCount = gridSize * gridSize;

    let plots: FarmPlotState[];
    if (parsed.plots.length === expectedCount) {
      plots = parsed.plots.map((p, idx) => ({
        ...p,
        cropId: p.cropId && p.cropId in CROP_MAP ? p.cropId : null,
        id: idx,
        unlocked: true,
        unlockCost: 0,
      }));
    } else {
      plots = createPlotsForGrid(gridSize);
      const oldSize = Math.round(Math.sqrt(parsed.plots.length)) || 4;
      for (let i = 0; i < parsed.plots.length; i++) {
        const old = parsed.plots[i];
        if (!old || !old.cropId || !(old.cropId in CROP_MAP)) continue;
        const r = Math.floor(i / oldSize);
        const c = i % oldSize;
        if (r < gridSize && c < gridSize) {
          const newIdx = r * gridSize + c;
          plots[newIdx] = {
            ...plots[newIdx],
            cropId: old.cropId,
            progressMs: old.progressMs,
            durationMs: old.durationMs,
            watered: old.watered,
            waterBonusMs: old.waterBonusMs ?? 0,
          };
        }
      }
    }

    // Relocate legacy starter decorations that would sit inside the crop field OR expanded animal yard
    const relocatedById = new Map<string, PlacedDecoration>(
      INITIAL_DECORATIONS.map((d) => [d.id, d])
    );
    const safeIds = new Set([
      'dec_hay_1',
      'dec_hay_2',
      'dec_lantern_1',
      'dec_lantern_2',
      'dec_apple_1',
      'dec_apple_2',
      'dec_flower_1',
      'dec_wind_1',
    ]);
    const decorations = Array.isArray(parsed.decorations)
      ? parsed.decorations
          .filter((d) => d.id !== 'dec_well_1')
          .map((d) => {
            if (safeIds.has(d.id) && relocatedById.has(d.id)) {
              const target = relocatedById.get(d.id)!;
              const inFieldZone =
                d.x > -15.2 && d.x < 0.0 && d.z > -5.1 && d.z < 10.2;
              const inOldYardOverlap =
                (d.id === 'dec_lantern_2' && d.x > 2.0 && d.x < 20.0 && d.z > -3.0 && d.z < 11.0) ||
                (d.id === 'dec_apple_2' && d.x < 19.0 && d.z < -3.0 && d.z > -9.0) ||
                (d.id === 'dec_apple_1' && d.x < -15.0 && d.z < 9.5);
              if (inFieldZone || inOldYardOverlap) {
                return { ...target };
              }
            }
            return d;
          })
      : base.decorations;

    const currentLevel = Math.max(1, Number(parsed.level) || 1);

    const validAnimals: AnimalPenState[] = Array.isArray(parsed.animals)
      ? parsed.animals
          .filter((a) => {
            if (!a || typeof a.animalId !== 'string' || !(a.animalId in ANIMAL_MAP)) {
              return false;
            }
            const pi: PenIndex = a.penIndex === 1 ? 1 : 0;
            return currentLevel >= getPenUnlockLevel(a.animalId as AnimalId, pi);
          })
          .map((a) => {
            const penIndex: PenIndex = a.penIndex === 1 ? 1 : 0;
            return {
              ...a,
              animalId: a.animalId as AnimalId,
              penIndex,
              fed: Boolean(a.fed),
            };
          })
      : base.animals;

    const unlockedSet = new Set<PenKey>();
    if (Array.isArray(parsed.unlockedPens)) {
      parsed.unlockedPens.forEach((pk) => {
        if (typeof pk !== 'string') return;
        const [aid, idxStr] = pk.split(':');
        if (aid in ANIMAL_MAP && (idxStr === '0' || idxStr === '1')) {
          const pi: PenIndex = idxStr === '1' ? 1 : 0;
          if (currentLevel >= getPenUnlockLevel(aid as AnimalId, pi)) {
            unlockedSet.add(makePenKey(aid as AnimalId, pi));
          }
        }
      });
    }
    validAnimals.forEach((a) => unlockedSet.add(makePenKey(a.animalId, a.penIndex)));

    const penLevels: Partial<Record<PenKey, number>> = {};
    const savedPenLevels =
      parsed.penLevels && typeof parsed.penLevels === 'object' ? parsed.penLevels : {};
    unlockedSet.forEach((pk) => {
      const rawLvl = Number((savedPenLevels as Record<string, unknown>)[pk]);
      const clamped = Number.isFinite(rawLvl)
        ? Math.max(0, Math.min(MAX_PEN_UPGRADE_LEVEL, Math.floor(rawLvl)))
        : 0;
      const countInPen = validAnimals.filter((a) => makePenKey(a.animalId, a.penIndex) === pk).length;
      const minNeeded = Math.min(MAX_PEN_UPGRADE_LEVEL, Math.max(0, countInPen - 1));
      const finalLvl = Math.max(clamped, minNeeded);
      if (finalLvl > 0) penLevels[pk] = finalLvl;
    });

    const mergedInv = {
      ...base.inventory,
      ...(parsed.inventory ?? {}),
    };

    const mergedFeedInv = {
      ...createInitialFeedInventory(),
      ...(parsed.feedInventory ?? {}),
    };

    const defaultMills = createInitialFeedMills();
    const savedMills = Array.isArray(parsed.feedMills) ? parsed.feedMills : [];
    const mergedFeedMills: FeedMillState[] = FEED_MILLS.map((def, idx) => {
      const found = savedMills.find((m) => m && m.millId === def.id);
      if (!found) return defaultMills[idx];
      return {
        millId: def.id,
        crafting: Boolean(found.crafting),
        progressMs: Math.max(0, Number(found.progressMs) || 0),
        durationMs: Number(found.durationMs) > 0 ? Number(found.durationMs) : def.craftSeconds * 1000,
        readyCount: Math.max(0, Math.floor(Number(found.readyCount) || 0)),
      };
    });

    const validOrders = Array.isArray(parsed.orders)
      ? parsed.orders.filter(
          (o) =>
            o &&
            o.items &&
            Object.keys(o.items).every((k) => k in mergedInv)
        )
      : [];

    return {
      ...base,
      ...parsed,
      inventory: mergedInv,
      feedInventory: mergedFeedInv,
      feedMills: mergedFeedMills,
      upgrades: mergedUpgrades,
      plots,
      animals: validAnimals,
      unlockedPens: Array.from(unlockedSet),
      penLevels,
      orders: validOrders.length > 0 ? validOrders : base.orders,
      decorations,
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
