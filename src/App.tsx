import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Home,
  Lock,
  RotateCcw,
  RotateCw,
  Star,
  Store,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  Wheat,
  X,
} from 'lucide-react';
import { AnimalsYard } from './components/AnimalsYard';
import { AnimatedCoinCounter, AnimatedCoinIcon } from './components/AnimatedCoinBadge';
import { ItemIcon } from './components/CropArt';
import { FarmScene3D } from './components/FarmScene3D';
import { MarketView } from './components/MarketDrawer';
import { TitleScreen } from './components/TitleScreen';
import {
  ANIMAL_MAP,
  createInitialSaveState,
  createPlotsForGrid,
  CROP_MAP,
  CROPS,
  DECORATION_MAP,
  DECORATIONS,
  FARM_ASSETS,
  generateOrder,
  getAnimalBuyCost,
  getFieldGridSize,
  getPenDurationMs,
  getPenFeedCost,
  getPenMaxCapacity,
  getPenUnlockCost,
  getPenYield,
  getSellPrice,
  ITEM_NAMES,
  makePenKey,
  UPGRADES,
  xpForNextLevel,
} from './game/catalog';
import { soundEngine } from './game/sound';
import {
  clearFarmState,
  hasSavedGame,
  loadFarmState,
  saveFarmState,
} from './game/storage';
import {
  AnimalId,
  CameraPreset,
  CropId,
  DecorationKind,
  FarmSaveState,
  FloatingFeedback,
  GameScreen,
  ItemId,
  OpenModal,
  PenIndex,
  ToolMode,
  UpgradeId,
  WorldPopup,
} from './game/types';

function addXpWithLevelUp(
  currentXp: number,
  currentLevel: number,
  amount: number
): { xp: number; level: number; leveledUp: boolean } {
  let xp = currentXp + amount;
  let level = currentLevel;
  let leveledUp = false;
  while (xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
    leveledUp = true;
  }
  return { xp, level, leveledUp };
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [saveExists, setSaveExists] = useState<boolean>(() => hasSavedGame());
  const [state, setState] = useState<FarmSaveState>(() => loadFarmState());
  const [selectedTool, setSelectedTool] = useState<ToolMode>('seed:wheat');
  const [openModal, setOpenModal] = useState<OpenModal>(null);

  // 3D Customize / Decorate state
  const [decorateActive, setDecorateActive] = useState(false);
  const [decorateKind, setDecorateKind] = useState<DecorationKind | null>('flower_patch');
  const [decorateRemoveMode, setDecorateRemoveMode] = useState(false);
  const [decorateRotation, setDecorateRotation] = useState(0);

  // 3D Camera preset glide state
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [cameraTrigger, setCameraTrigger] = useState(0);

  // Feedbacks
  const [popups, setPopups] = useState<WorldPopup[]>([]);
  const [modalFeedbacks, setModalFeedbacks] = useState<FloatingFeedback[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const noticeTimerRef = useRef<number | null>(null);
  const lastSwipeSoundRef = useRef<number>(0);
  const lastSwipeErrorRef = useRef<number>(0);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 3000);
  }, []);

  const pushWorldPopup = useCallback(
    (
      text: string,
      tone: WorldPopup['tone'],
      worldPos: [number, number, number]
    ) => {
      const id = `wp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const entry: WorldPopup = {
        id,
        worldX: worldPos[0],
        worldY: worldPos[1],
        worldZ: worldPos[2],
        text,
        tone,
        createdAt: Date.now(),
      };
      setPopups((prev) => [...prev, entry]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((item) => item.id !== id));
      }, 1200);
    },
    []
  );

  const pushModalFeedback = useCallback(
    (text: string, penId: string) => {
      const id = `mf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setModalFeedbacks((prev) => [
        ...prev,
        { id, penId, text, tone: 'gold', createdAt: Date.now() },
      ]);
      window.setTimeout(() => {
        setModalFeedbacks((prev) => prev.filter((i) => i.id !== id));
      }, 1200);
    },
    []
  );

  const switchCamera = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraTrigger((t) => t + 1);
  }, []);

  // Keyboard shortcuts: R rotates decoration preview, Escape exits decorate/modal
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') {
        if (decorateActive) {
          setDecorateRotation((prev) => prev + Math.PI / 4);
        }
      } else if (e.key === 'Escape') {
        if (profileOpen) setProfileOpen(false);
        else if (openModal) setOpenModal(null);
        else if (decorateActive) {
          setDecorateActive(false);
          setDecorateRemoveMode(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, decorateActive, openModal, profileOpen]);

  useEffect(() => {
    soundEngine.setMuted(state.muted);
  }, [state.muted]);

  // Save to localStorage
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const timer = window.setTimeout(() => {
      saveFarmState(state);
      setSaveExists(true);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [state, screen]);

  // Main live simulation loop
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const tickMs = 200;

    const interval = window.setInterval(() => {
      setState((prev) => {
        // Always eternal bright spring
        const weather = 'sunny' as const;
        const weatherRemainingMs = prev.weatherRemainingMs;
        const dayElapsedMs = 18_000;
        const day = prev.day;

        const plots = prev.plots.map((plot) => {
          if (!plot.unlocked || !plot.cropId) return plot;
          if (plot.progressMs >= plot.durationMs) return plot;

          return {
            ...plot,
            progressMs: Math.min(plot.durationMs, plot.progressMs + tickMs),
          };
        });

        const animals = prev.animals.map((pen) => {
          // Animals only produce AFTER they have been fed!
          if (!pen.fed || pen.progressMs >= pen.durationMs) return pen;
          return {
            ...pen,
            progressMs: Math.min(pen.durationMs, pen.progressMs + tickMs),
          };
        });

        return {
          ...prev,
          day,
          dayElapsedMs,
          weather,
          weatherRemainingMs,
          plots,
          animals,
        };
      });
    }, tickMs);

    return () => window.clearInterval(interval);
  }, [screen]);

  const handleStartGame = () => {
    setScreen('PLAYING');
    soundEngine.playUnlock();
  };

  const handleResetGame = () => {
    clearFarmState();
    const fresh = createInitialSaveState();
    setState(fresh);
    saveFarmState(fresh);
    setSaveExists(true);
    setSelectedTool('seed:wheat');
    setOpenModal(null);
    setDecorateActive(false);
    setConfirmResetOpen(false);
    setScreen('PLAYING');
    switchCamera('overview');
    soundEngine.playUnlock();
    showNotice('کێڵگەیەکی نوێ دەستی پێکرد!');
  };

  const handlePlotClick = useCallback(
    (
      plotId: number,
      worldPos: [number, number, number],
      swipeMode?: 'plant' | 'harvest'
    ) => {
      const canPlaySwipeSound = () => {
        if (!swipeMode) return true;
        const now = performance.now();
        if (now - lastSwipeSoundRef.current < 75) return false;
        lastSwipeSoundRef.current = now;
        return true;
      };
      const canReportError = () => {
        if (!swipeMode) return true;
        const now = performance.now();
        if (now - lastSwipeErrorRef.current < 1400) return false;
        lastSwipeErrorRef.current = now;
        return true;
      };

      setState((prev) => {
        const idx = prev.plots.findIndex((p) => p.id === plotId);
        if (idx === -1) return prev;
        const plot = prev.plots[idx];

        if (!plot.unlocked) {
          if (swipeMode) return prev;
          if (prev.coins < plot.unlockCost) {
            soundEngine.playError();
            showNotice(`پێویستت بە ${plot.unlockCost} سکە هەیە`);
            return prev;
          }
          soundEngine.playUnlock();
          const plots = [...prev.plots];
          plots[idx] = { ...plot, unlocked: true };
          pushWorldPopup('کرایەوە!', 'green', worldPos);
          return { ...prev, coins: prev.coins - plot.unlockCost, plots };
        }

        if (
          (!swipeMode || swipeMode === 'harvest') &&
          plot.cropId &&
          plot.progressMs >= plot.durationMs
        ) {
          const crop = CROP_MAP[plot.cropId];
          const doubleChance = prev.upgrades.soil_quality * 0.22;
          const bonusYield = Math.random() < doubleChance ? 2 : 1;
          const { xp, level, leveledUp } = addXpWithLevelUp(
            prev.xp,
            prev.level,
            crop.xp * bonusYield
          );

          if (canPlaySwipeSound()) soundEngine.playHarvest();
          if (leveledUp) {
            soundEngine.playLevelUp();
            showNotice(`پیرۆزە! گەیشتیتە ئاستی ${level}`);
          }
          pushWorldPopup(
            bonusYield === 2 ? `+٢ ${crop.name}` : `+١ ${crop.name}`,
            'gold',
            worldPos
          );

          const plots = [...prev.plots];
          plots[idx] = {
            ...plot,
            cropId: null,
            progressMs: 0,
            durationMs: 0,
            watered: false,
          };

          return {
            ...prev,
            xp,
            level,
            totalHarvested: prev.totalHarvested + bonusYield,
            inventory: {
              ...prev.inventory,
              [crop.id]: prev.inventory[crop.id] + bonusYield,
            },
            plots,
          };
        }

        if ((!swipeMode || swipeMode === 'plant') && !plot.cropId) {
          if (!selectedTool.startsWith('seed:')) {
            if (canReportError()) {
              showNotice('سەرەتا تۆوێک هەڵبژێرە');
              soundEngine.playError();
            }
            return prev;
          }
          const cropId = selectedTool.replace('seed:', '') as CropId;
          const crop = CROP_MAP[cropId];
          if (prev.level < crop.unlockLevel) {
            if (canReportError()) {
              showNotice(`ئەم تۆوە لە ئاستی ${crop.unlockLevel} دەکرێتەوە`);
              soundEngine.playError();
            }
            return prev;
          }
          if (prev.coins < crop.seedCost) {
            if (canReportError()) {
              showNotice(`سکەکانت بەش ناکەن بۆ ${crop.name}`);
              soundEngine.playError();
            }
            return prev;
          }

          if (canPlaySwipeSound()) soundEngine.playPlant();
          pushWorldPopup(`-${crop.seedCost} سکە`, 'neutral', worldPos);
          const plots = [...prev.plots];
          plots[idx] = {
            ...plot,
            cropId,
            progressMs: 0,
            durationMs: crop.growSeconds * 1000,
            watered: true,
          };

          return { ...prev, coins: prev.coins - crop.seedCost, plots };
        }

        return prev;
      });
    },
    [selectedTool, pushWorldPopup, showNotice]
  );

  const handleFeedPen = useCallback(
    (animalId: AnimalId, penIndex: PenIndex, worldPos?: [number, number, number]) => {
      setState((prev) => {
        const group = prev.animals.filter(
          (a) => a.animalId === animalId && a.penIndex === penIndex
        );
        if (group.length === 0) return prev;
        if (group[0].fed) return prev;

        const def = ANIMAL_MAP[animalId];
        const feedCost = getPenFeedCost(animalId, group.length);
        if (prev.coins < feedCost) {
          soundEngine.playError();
          showNotice(`پێویستت بە ${feedCost} سکە هەیە بۆ خواردنی ${def.name}`);
          return prev;
        }

        const durationMs = getPenDurationMs(animalId, group.length);
        soundEngine.playWater();
        if (worldPos) {
          pushWorldPopup(`خواردن درا · -${feedCost}`, 'gold', worldPos);
        } else {
          pushModalFeedback('خواردن درا!', animalId);
        }

        const animals = prev.animals.map((pen) =>
          pen.animalId === animalId && pen.penIndex === penIndex
            ? { ...pen, fed: true, progressMs: 0, durationMs }
            : pen
        );
        return { ...prev, coins: prev.coins - feedCost, animals };
      });
    },
    [pushWorldPopup, pushModalFeedback, showNotice]
  );

  const handleCollectPen = useCallback(
    (animalId: AnimalId, penIndex: PenIndex, worldPos?: [number, number, number]) => {
      setState((prev) => {
        const group = prev.animals.filter(
          (a) => a.animalId === animalId && a.penIndex === penIndex
        );
        if (group.length === 0) return prev;
        const lead = group[0];
        const def = ANIMAL_MAP[animalId];
        const durationMs = getPenDurationMs(animalId, group.length);

        if (!lead.fed) {
          showNotice(`${def.penName} برسییە · سەرەتا خواردن بدە`);
          soundEngine.playError();
          return prev;
        }
        if (lead.progressMs < durationMs) {
          const left = Math.max(1, Math.ceil((durationMs - lead.progressMs) / 1000));
          showNotice(`${def.name} هێشتا ئامادە نییە · ${left} چرکە ماوە`);
          return prev;
        }

        const yieldQty = getPenYield(group.length);
        const { xp, level, leveledUp } = addXpWithLevelUp(
          prev.xp,
          prev.level,
          def.xp * yieldQty
        );

        soundEngine.playAnimal();
        if (leveledUp) {
          soundEngine.playLevelUp();
          const newCap = getPenMaxCapacity(level);
          showNotice(`پیرۆزە! گەیشتیتە ئاستی ${level} · هەر قەفەزێک ئێستا ${newCap} ئاژەڵ دەگرێت!`);
        }
        if (worldPos) {
          pushWorldPopup(`+${yieldQty} ${def.productName}`, 'gold', worldPos);
        } else {
          pushModalFeedback(`+${yieldQty} ${def.productName}`, animalId);
        }

        const animals = prev.animals.map((pen) =>
          pen.animalId === animalId && pen.penIndex === penIndex
            ? { ...pen, fed: false, progressMs: 0, durationMs }
            : pen
        );

        return {
          ...prev,
          xp,
          level,
          inventory: {
            ...prev.inventory,
            [def.productId]: prev.inventory[def.productId] + yieldQty,
          },
          animals,
        };
      });
    },
    [pushWorldPopup, pushModalFeedback, showNotice]
  );

  const handleUnlockPen = useCallback(
    (animalId: AnimalId, penIndex: PenIndex, worldPos?: [number, number, number]) => {
      setState((prev) => {
        const def = ANIMAL_MAP[animalId];
        if (prev.level < def.unlockLevel) {
          soundEngine.playError();
          showNotice(`ئەم ئاژەڵە لە ئاستی ${def.unlockLevel} دەکرێتەوە`);
          return prev;
        }
        const penKey = makePenKey(animalId, penIndex);
        if (prev.unlockedPens.includes(penKey)) return prev;

        const cost = getPenUnlockCost(animalId, penIndex);
        if (prev.coins < cost) {
          soundEngine.playError();
          showNotice(`پێویستت بە ${cost} سکە هەیە بۆ کردنەوەی قەفەزی ${penIndex + 1}ی ${def.name}`);
          return prev;
        }

        const durationMs = getPenDurationMs(animalId, 1);
        soundEngine.playUnlock();
        const label = penIndex === 0 ? 'قەفەزی ١' : 'قەفەزی ٢';
        if (worldPos) {
          pushWorldPopup(`${label} کرایەوە!`, 'green', worldPos);
        } else {
          pushModalFeedback(`${label} کرایەوە!`, animalId);
        }
        showNotice(`${label}ی ${def.name} کرایەوە و ١ ${def.name}ی تێدا دانرا!`);

        return {
          ...prev,
          coins: prev.coins - cost,
          unlockedPens: [...prev.unlockedPens, penKey],
          animals: [
            ...prev.animals,
            {
              instanceId: `${animalId}_p${penIndex}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
              animalId,
              penIndex,
              progressMs: 0,
              durationMs,
              fed: false,
            },
          ],
        };
      });
    },
    [pushWorldPopup, pushModalFeedback, showNotice]
  );

  const handlePenClick = useCallback(
    (animalId: AnimalId, penIndex: PenIndex, worldPos: [number, number, number]) => {
      const penKey = makePenKey(animalId, penIndex);
      const isUnlocked =
        state.unlockedPens.includes(penKey) ||
        state.animals.some((a) => a.animalId === animalId && a.penIndex === penIndex);

      if (!isUnlocked) {
        handleUnlockPen(animalId, penIndex, worldPos);
        return;
      }

      const group = state.animals.filter(
        (a) => a.animalId === animalId && a.penIndex === penIndex
      );
      if (group.length === 0) {
        setDecorateActive(false);
        setOpenModal('animals');
        return;
      }
      const lead = group[0];
      const durationMs = getPenDurationMs(animalId, group.length);
      if (!lead.fed) {
        handleFeedPen(animalId, penIndex, worldPos);
      } else if (lead.progressMs >= durationMs) {
        handleCollectPen(animalId, penIndex, worldPos);
      } else {
        const def = ANIMAL_MAP[animalId];
        const left = Math.max(1, Math.ceil((durationMs - lead.progressMs) / 1000));
        const maxCap = getPenMaxCapacity(state.level);
        showNotice(`${def.penName} ${penIndex + 1} (${group.length}/${maxCap}) · ${left} چرکە ماوە`);
      }
    },
    [state.animals, state.unlockedPens, state.level, handleFeedPen, handleCollectPen, handleUnlockPen, showNotice]
  );

  const handlePlaceDecoration = useCallback(
    (kind: DecorationKind, x: number, z: number, rotY: number) => {
      setState((prev) => {
        const def = DECORATION_MAP[kind];
        if (prev.coins < def.cost) {
          soundEngine.playError();
          showNotice(`سکەکانت بەش ناکەن بۆ ${def.name}`);
          return prev;
        }
        soundEngine.playPlant();
        pushWorldPopup(`-${def.cost} سکە`, 'neutral', [x, 1.4, z]);
        return {
          ...prev,
          coins: prev.coins - def.cost,
          decorations: [
            ...prev.decorations,
            {
              id: `dec_${Date.now()}_${Math.floor(Math.random() * 999)}`,
              kind,
              x,
              z,
              rotationY: rotY,
            },
          ],
        };
      });
    },
    [pushWorldPopup, showNotice]
  );

  const handleRemoveDecoration = useCallback(
    (decId: string) => {
      setState((prev) => {
        const target = prev.decorations.find((d) => d.id === decId);
        if (!target) return prev;
        const refund = Math.round(DECORATION_MAP[target.kind].cost * 0.5);
        soundEngine.playCoin();
        pushWorldPopup(`+${refund} سکە`, 'gold', [target.x, 1.4, target.z]);
        return {
          ...prev,
          coins: prev.coins + refund,
          decorations: prev.decorations.filter((d) => d.id !== decId),
        };
      });
    },
    [pushWorldPopup]
  );

  const handleHarvestAll = () => {
    setState((prev) => {
      let count = 0;
      let earnedXp = 0;
      const newInv = { ...prev.inventory };
      const doubleChance = prev.upgrades.soil_quality * 0.22;

      const plots = prev.plots.map((p) => {
        if (p.unlocked && p.cropId && p.progressMs >= p.durationMs) {
          const crop = CROP_MAP[p.cropId];
          const qty = Math.random() < doubleChance ? 2 : 1;
          newInv[crop.id] += qty;
          count += qty;
          earnedXp += crop.xp * qty;
          return {
            ...p,
            cropId: null,
            progressMs: 0,
            durationMs: 0,
            watered: false,
          };
        }
        return p;
      });

      if (count === 0) {
        showNotice('هیچ بەرهەمێک ئامادەی دروێنە نییە');
        return prev;
      }

      const { xp, level, leveledUp } = addXpWithLevelUp(
        prev.xp,
        prev.level,
        earnedXp
      );
      soundEngine.playHarvest();
      if (leveledUp) {
        soundEngine.playLevelUp();
        showNotice(`پیرۆزە! گەیشتیتە ئاستی ${level}`);
      } else {
        showNotice(`${count} بەرهەم دروێنە کران!`);
      }

      return {
        ...prev,
        xp,
        level,
        totalHarvested: prev.totalHarvested + count,
        inventory: newInv,
        plots,
      };
    });
  };

  const handleBuyAnimal = useCallback(
    (animalId: AnimalId, preferredPenIndex?: PenIndex) => {
      setState((prev) => {
        const def = ANIMAL_MAP[animalId];
        if (prev.level < def.unlockLevel) {
          soundEngine.playError();
          showNotice(`ئەم ئاژەڵە لە ئاستی ${def.unlockLevel} دەکرێتەوە`);
          return prev;
        }
        const maxCap = getPenMaxCapacity(prev.level);

        // Pick target pen slot (explicitly chosen pen OR auto-find an unlocked pen with space)
        let targetPen: PenIndex = preferredPenIndex ?? 0;
        if (preferredPenIndex === undefined) {
          const p0Key = makePenKey(animalId, 0);
          const p1Key = makePenKey(animalId, 1);
          const p0Unlocked = prev.unlockedPens.includes(p0Key);
          const p1Unlocked = prev.unlockedPens.includes(p1Key);
          const p0Count = prev.animals.filter((a) => a.animalId === animalId && a.penIndex === 0).length;
          const p1Count = prev.animals.filter((a) => a.animalId === animalId && a.penIndex === 1).length;
          if (!p0Unlocked) {
            targetPen = 0;
          } else if (p0Count < maxCap) {
            targetPen = 0;
          } else if (p1Unlocked && p1Count < maxCap) {
            targetPen = 1;
          } else {
            soundEngine.playError();
            showNotice(`قەفەزەکان پڕن (${maxCap}/${maxCap})! بگە بە ئاستی ${prev.level + 1} یان قەفەزی ٢ بکەرەوە`);
            return prev;
          }
        }

        const existing = prev.animals.filter(
          (a) => a.animalId === animalId && a.penIndex === targetPen
        );
        if (existing.length >= maxCap) {
          soundEngine.playError();
          showNotice(`ئەم قەفەزە پڕە (${existing.length}/${maxCap})! بگە بە ئاستی ${prev.level + 1} بۆ +١ ${def.name}`);
          return prev;
        }

        const penKey = makePenKey(animalId, targetPen);
        const isUnlockingPen = !prev.unlockedPens.includes(penKey) && existing.length === 0;
        const buyCost = isUnlockingPen
          ? getPenUnlockCost(animalId, targetPen)
          : getAnimalBuyCost(animalId, existing.length);

        if (prev.coins < buyCost) {
          soundEngine.playError();
          showNotice(`پێویستت بە ${buyCost} سکە هەیە بۆ کڕینی ${def.name}`);
          return prev;
        }

        const newCount = existing.length + 1;
        const newDurationMs = getPenDurationMs(animalId, newCount);
        const leadFed = existing[0]?.fed ?? false;
        const leadProgress = Math.min(existing[0]?.progressMs ?? 0, newDurationMs);

        soundEngine.playUnlock();
        showNotice(
          existing.length === 0
            ? `${def.penName} ${targetPen + 1} کرایەوە!`
            : `${def.name}ێکی زیادە کڕدرا (${newCount}/${maxCap})`
        );

        const updatedAnimals = prev.animals.map((pen) =>
          pen.animalId === animalId && pen.penIndex === targetPen
            ? { ...pen, durationMs: newDurationMs, progressMs: Math.min(pen.progressMs, newDurationMs) }
            : pen
        );
        const nextUnlocked = prev.unlockedPens.includes(penKey)
          ? prev.unlockedPens
          : [...prev.unlockedPens, penKey];

        return {
          ...prev,
          coins: prev.coins - buyCost,
          unlockedPens: nextUnlocked,
          animals: [
            ...updatedAnimals,
            {
              instanceId: `${animalId}_p${targetPen}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
              animalId,
              penIndex: targetPen,
              progressMs: leadFed ? leadProgress : 0,
              durationMs: newDurationMs,
              fed: leadFed,
            },
          ],
        };
      });
    },
    [showNotice]
  );

  const handleSellOne = useCallback((itemId: ItemId) => {
    setState((prev) => {
      if (prev.inventory[itemId] <= 0) return prev;
      const price = getSellPrice(itemId, prev.upgrades.harvest_basket);
      soundEngine.playCoin();
      return {
        ...prev,
        coins: prev.coins + price,
        totalEarned: prev.totalEarned + price,
        inventory: { ...prev.inventory, [itemId]: prev.inventory[itemId] - 1 },
      };
    });
  }, []);

  const handleSellAllItem = useCallback(
    (itemId: ItemId) => {
      setState((prev) => {
        const qty = prev.inventory[itemId];
        if (qty <= 0) return prev;
        const price = getSellPrice(itemId, prev.upgrades.harvest_basket) * qty;
        soundEngine.playCoin();
        showNotice(`${qty} ${ITEM_NAMES[itemId]} فرۆشرا · +${price} سکە`);
        return {
          ...prev,
          coins: prev.coins + price,
          totalEarned: prev.totalEarned + price,
          inventory: { ...prev.inventory, [itemId]: 0 },
        };
      });
    },
    [showNotice]
  );

  const handleSellEverything = useCallback(() => {
    setState((prev) => {
      let total = 0;
      const newInv = { ...prev.inventory };
      (Object.keys(newInv) as ItemId[]).forEach((id) => {
        const qty = newInv[id];
        if (qty > 0) {
          total += getSellPrice(id, prev.upgrades.harvest_basket) * qty;
          newInv[id] = 0;
        }
      });
      if (total === 0) return prev;
      soundEngine.playCoin();
      showNotice(`هەموو بەرهەمەکان فرۆشران · +${total} سکە`);
      return {
        ...prev,
        coins: prev.coins + total,
        totalEarned: prev.totalEarned + total,
        inventory: newInv,
      };
    });
  }, [showNotice]);

  const handleFulfillOrder = useCallback(
    (orderId: string) => {
      setState((prev) => {
        const order = prev.orders.find((o) => o.id === orderId);
        if (!order) return prev;
        const can = Object.entries(order.items).every(
          ([id, qty]) => prev.inventory[id as ItemId] >= (qty ?? 0)
        );
        if (!can) {
          soundEngine.playError();
          return prev;
        }

        const newInv = { ...prev.inventory };
        Object.entries(order.items).forEach(([id, qty]) => {
          newInv[id as ItemId] -= qty ?? 0;
        });

        const { xp, level, leveledUp } = addXpWithLevelUp(
          prev.xp,
          prev.level,
          order.bonusXp
        );

        const nextOrder = generateOrder(
          level,
          prev.orders.map((o) => o.id)
        );
        const orders = prev.orders.map((o) => (o.id === orderId ? nextOrder : o));

        soundEngine.playCoin();
        if (leveledUp) {
          soundEngine.playLevelUp();
          showNotice(`پیرۆزە! گەیشتیتە ئاستی ${level}`);
        } else {
          showNotice(`داواکارییەکە نێردرا · +${order.bonusCoins} سکە`);
        }

        return {
          ...prev,
          coins: prev.coins + order.bonusCoins,
          totalEarned: prev.totalEarned + order.bonusCoins,
          xp,
          level,
          inventory: newInv,
          orders,
        };
      });
    },
    [showNotice]
  );

  const handleBuyUpgrade = useCallback(
    (upgradeId: UpgradeId) => {
      setState((prev) => {
        const def = UPGRADES.find((u) => u.id === upgradeId);
        if (!def) return prev;
        const currentLvl = prev.upgrades[upgradeId];
        if (currentLvl >= def.maxLevel) return prev;
        const cost = def.costs[currentLvl];
        if (prev.coins < cost) {
          soundEngine.playError();
          showNotice(`پێویستت بە ${cost} سکە هەیە`);
          return prev;
        }

        soundEngine.playUpgrade();
        const nextLevel = currentLvl + 1;

        if (upgradeId === 'field_size') {
          const oldSize = getFieldGridSize(currentLvl);
          const newSize = getFieldGridSize(nextLevel);
          const expandedPlots = createPlotsForGrid(newSize);
          for (let i = 0; i < prev.plots.length; i++) {
            const p = prev.plots[i];
            const r = Math.floor(i / oldSize);
            const c = i % oldSize;
            if (r < newSize && c < newSize) {
              const targetIdx = r * newSize + c;
              expandedPlots[targetIdx] = {
                ...p,
                id: targetIdx,
                unlocked: true,
                unlockCost: 0,
              };
            }
          }
          soundEngine.playLevelUp();
          showNotice(
            `کێڵگەکە گەورە کرا بۆ ${newSize}×${newSize} (${newSize * newSize} خانە)!`
          );
          return {
            ...prev,
            coins: prev.coins - cost,
            plots: expandedPlots,
            upgrades: {
              ...prev.upgrades,
              field_size: nextLevel,
            },
          };
        }

        showNotice(`${def.name} گەیشتە ئاستی ${nextLevel}!`);
        return {
          ...prev,
          coins: prev.coins - cost,
          upgrades: {
            ...prev.upgrades,
            [upgradeId]: nextLevel,
          },
        };
      });
    },
    [showNotice]
  );

  const handleExpandField = useCallback(
    (worldPos: [number, number, number]) => {
      setState((prev) => {
        const def = UPGRADES.find((u) => u.id === 'field_size');
        if (!def) return prev;
        const currentLvl = prev.upgrades.field_size;
        if (currentLvl >= def.maxLevel) return prev;
        const cost = def.costs[currentLvl];
        if (prev.coins < cost) {
          soundEngine.playError();
          showNotice(
            `پێویستت بە ${(cost - prev.coins).toLocaleString('en-US')} دیناری ترە بۆ گەورەکردنی کێڵگە`
          );
          return prev;
        }
        const nextLevel = currentLvl + 1;
        const oldSize = getFieldGridSize(currentLvl);
        const newSize = getFieldGridSize(nextLevel);
        const expandedPlots = createPlotsForGrid(newSize);
        const sizeDelta = newSize - oldSize;
        for (let i = 0; i < prev.plots.length; i++) {
          const p = prev.plots[i];
          const r = Math.floor(i / oldSize);
          const c = i % oldSize;
          const targetCol = c + sizeDelta;
          if (r < newSize && targetCol >= 0 && targetCol < newSize) {
            const targetIdx = r * newSize + targetCol;
            expandedPlots[targetIdx] = {
              ...p,
              id: targetIdx,
              unlocked: true,
              unlockCost: 0,
            };
          }
        }
        soundEngine.playUpgrade();
        soundEngine.playLevelUp();
        pushWorldPopup(`${newSize}×${newSize}!`, 'gold', worldPos);
        showNotice(
          `کێڵگەکە گەورە کرا بۆ ${newSize}×${newSize} (${newSize * newSize} خانە)!`
        );
        return {
          ...prev,
          coins: prev.coins - cost,
          plots: expandedPlots,
          upgrades: {
            ...prev.upgrades,
            field_size: nextLevel,
          },
        };
      });
    },
    [pushWorldPopup, showNotice]
  );

  const readyCropsCount = useMemo(
    () =>
      state.plots.filter(
        (p) => p.unlocked && p.cropId && p.progressMs >= p.durationMs
      ).length,
    [state.plots]
  );

  const readyAnimalsCount = useMemo(() => {
    const readyPens = new Set<string>();
    for (const a of state.animals) {
      if (a.fed && a.progressMs >= a.durationMs) {
        readyPens.add(`${a.animalId}:${a.penIndex}`);
      }
    }
    return readyPens.size;
  }, [state.animals]);

  const readyOrdersCount = useMemo(
    () =>
      state.orders.filter((order) =>
        Object.entries(order.items).every(
          ([id, needed]) => state.inventory[id as ItemId] >= (needed ?? 0)
        )
      ).length,
    [state.orders, state.inventory]
  );

  const nextLevelXp = xpForNextLevel(state.level);
  const xpPercent = Math.min(100, Math.round((state.xp / nextLevelXp) * 100));

  if (screen === 'TITLE_MENU') {
    return (
      <TitleScreen
        hasSave={saveExists}
        savedDay={state.day}
        savedLevel={state.level}
        savedCoins={state.coins}
        onStart={handleStartGame}
        onResetAndStart={handleResetGame}
      />
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#9FD0F0]">
      {/* Full-viewport 3D Hay Day World */}
      <FarmScene3D
        state={state}
        selectedTool={selectedTool}
        decorateKind={decorateActive && !decorateRemoveMode ? decorateKind : null}
        decorateRemoveMode={decorateActive && decorateRemoveMode}
        decorateRotation={decorateRotation}
        cameraPreset={cameraPreset}
        cameraTrigger={cameraTrigger}
        popups={popups}
        onPlotClick={handlePlotClick}
        onPenClick={handlePenClick}
        onBarnClick={() => {
          setDecorateActive(false);
          setOpenModal('market');
        }}
        onPlaceDecoration={handlePlaceDecoration}
        onRemoveDecoration={handleRemoveDecoration}
        onExpandField={handleExpandField}
      />

      {/* Top Floating HUD blended directly into the 3D game screen (no separating bar) */}
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-30">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 pt-2.5 sm:pt-3.5 flex items-start justify-between gap-2 sm:gap-3">
          {/* Unified Floating Farmer Profile + Golden Dinar Medallion */}
          <div className="pointer-events-auto flex items-center min-w-0 rounded-full bg-[#1C2E15]/46 border border-white/30 shadow-[0_4px_14px_rgba(14,24,10,0.34)] p-1 gap-1 sm:gap-1.5">
            {/* Farmer Profile Trigger */}
            <button
              type="button"
              onClick={() => {
                setDecorateActive(false);
                setProfileOpen(true);
              }}
              aria-label="پرۆفایلی جووتیار"
              className="group relative flex items-center gap-2 sm:gap-2.5 pl-2.5 pr-0.5 py-0.5 rounded-full hover:bg-white/12 transition-colors cursor-pointer shrink-0"
            >
              {/* Circular farmer portrait with star level badge */}
              <span className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full shrink-0">
                <img
                  src={FARM_ASSETS.farmerAvatar}
                  alt="وێنەی جووتیار"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover object-top border-2 border-[#FFE6A3] bg-[#DCECC8] shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
                />
                <span className="absolute -bottom-1 -left-1 min-w-[20px] h-5 px-1 rounded-full bg-[#FFD44D] border-2 border-[#6B4006] text-[#2F1B02] text-[10px] font-display font-bold flex items-center justify-center gap-0.5 tabular-nums shadow">
                  <Star className="w-2.5 h-2.5 fill-[#B86E05] text-[#B86E05]" />
                  {state.level}
                </span>
              </span>

              {/* Farm Name + Level XP bar */}
              <span className="flex flex-col items-start min-w-0 leading-tight">
                <span className="font-display text-sm sm:text-[15px] font-bold text-[#FFFDF5] whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                  کێڵگەی بەهار
                </span>
                <span className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold text-[#EEF5E4] tabular-nums whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">
                  <span>ئاستی {state.level}</span>
                  <span className="w-12 sm:w-16 h-2 rounded-full bg-black/35 border border-white/30 overflow-hidden inline-block">
                    <span
                      className="block h-full bg-[#6CD943] transition-all duration-300"
                      style={{ width: `${xpPercent}%` }}
                    />
                  </span>
                </span>
              </span>
            </button>

            <span aria-hidden="true" className="w-px h-7 bg-white/25 shrink-0" />

            {/* Integrated Animated Anime Golden Dinar Counter */}
            <AnimatedCoinCounter
              coins={state.coins}
              onClick={() => {
                setDecorateActive(false);
                setProfileOpen(false);
                setOpenModal('market');
              }}
            />
          </div>

          {/* Right actions: Audio, Reset floating directly over game world */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0 mt-1">
            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, muted: !prev.muted }))}
              className="w-9 h-9 rounded-full bg-[#1C2E15]/46 hover:bg-[#1C2E15]/64 border border-white/30 text-[#FFFDF5] shadow-[0_3px_10px_rgba(14,24,10,0.3)] flex items-center justify-center cursor-pointer transition-colors"
              aria-label={state.muted ? 'کردنەوەی دەنگ' : 'بێدەنگکردن'}
            >
              {state.muted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="hidden md:inline-flex items-center px-3 py-1.5 rounded-full bg-[#1C2E15]/46 hover:bg-[#1C2E15]/64 border border-white/30 text-[#FFFDF5] shadow-[0_3px_10px_rgba(14,24,10,0.3)] text-xs font-display font-bold whitespace-nowrap cursor-pointer transition-colors"
            >
              سەرلەنوێ
            </button>
          </div>
        </div>
      </header>

      {/* Transient toast notice */}
      {notice && (
        <div
          role="status"
          className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl bg-[#2D591E] border-2 border-[#18330F] text-[#FFF9EC] text-xs sm:text-sm font-display font-bold shadow-[0_4px_0_rgba(24,51,15,0.45)] whitespace-nowrap"
        >
          {notice}
        </div>
      )}

      {/* Decorate mode helper banner */}
      {decorateActive && (
        <div className="pointer-events-none absolute top-[68px] left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-lg bg-[#2D591E] border-2 border-[#18330F] text-[#FFF9EC] text-xs font-bold shadow whitespace-nowrap">
          {decorateRemoveMode
            ? 'کلیک لەسەر هەر دیکۆرێک بکە بۆ سڕینەوە (٥٠٪ی نرخەکە دەگەڕێتەوە)'
            : 'کلیک لەسەر زەویی سەوز بکە بۆ دانانی دیکۆر · R بۆ سووڕاندن'}
        </div>
      )}

      {/* Always-Visible Horizontal Bottom Produce Dock (Scrolls Left/Right, Never Collapses) */}
      <div className="pointer-events-auto absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-30 w-[min(97vw,1080px)]">
        <div className="rounded-2xl bg-[#1C2E15]/48 border border-white/30 shadow-[0_6px_18px_rgba(14,24,10,0.36)] px-2 sm:px-2.5 py-2">
          {decorateActive ? (
            <div className="flex items-center gap-2 overflow-x-auto hud-scroll pb-0.5">
              {DECORATIONS.map((dec) => {
                const active = !decorateRemoveMode && decorateKind === dec.id;
                return (
                  <button
                    key={dec.id}
                    type="button"
                    onClick={() => {
                      setDecorateRemoveMode(false);
                      setDecorateKind(dec.id);
                    }}
                    className={`shrink-0 px-3 py-1.5 rounded-xl border text-right transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#E5F0D8] border-[#3E6B2E] text-[#1E2A1A]'
                        : 'bg-[#FFF9EB]/95 border-[#DCD3C0] text-[#354530] hover:border-[#8FA37C]'
                    }`}
                  >
                    <div className="text-xs font-bold whitespace-nowrap">{dec.name}</div>
                    <div className="text-[11px] text-[#6B5A3A] tabular-nums whitespace-nowrap">
                      {dec.cost} دینار
                    </div>
                  </button>
                );
              })}
              <span aria-hidden="true" className="w-px h-8 bg-white/25 shrink-0 mx-0.5" />
              <button
                type="button"
                onClick={() => setDecorateRotation((r) => r + Math.PI / 4)}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAE3D2] hover:bg-[#DDD3BC] text-[#1E2A1A] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5" />
                سووڕاندن
              </button>
              <button
                type="button"
                onClick={() => setDecorateRemoveMode((m) => !m)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  decorateRemoveMode
                    ? 'bg-[#A62135] text-white'
                    : 'bg-[#EAE3D2] hover:bg-[#DDD3BC] text-[#1E2A1A]'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                سڕینەوە
              </button>
              <button
                type="button"
                onClick={() => {
                  setDecorateActive(false);
                  setDecorateRemoveMode(false);
                }}
                className="shrink-0 px-4 py-1.5 rounded-xl bg-[#3E6B2E] hover:bg-[#2E5221] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                تەواو
              </button>
            </div>
          ) : (
            <div
              onWheel={(e) => {
                if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                  e.currentTarget.scrollLeft -= e.deltaY;
                }
              }}
              className="flex items-center gap-2 overflow-x-auto hud-scroll pb-1 pt-0.5 scroll-smooth"
            >
              {/* Produce / Crop Seed items (scroll left & right horizontally) */}
              {CROPS.map((crop) => {
                const locked = state.level < crop.unlockLevel;
                const active = selectedTool === `seed:${crop.id}`;
                return (
                  <button
                    key={crop.id}
                    type="button"
                    onClick={() => {
                      if (locked) {
                        showNotice(
                          `تۆوی ${crop.name} لە ئاستی ${crop.unlockLevel} دەکرێتەوە`
                        );
                        soundEngine.playError();
                        return;
                      }
                      setSelectedTool(`seed:${crop.id}`);
                    }}
                    className={`shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border-2 transition-transform duration-100 cursor-pointer active:translate-y-[1px] ${
                      active
                        ? 'bg-[#E5F7CE] border-[#3F8A1F] shadow-[0_2px_0_#2C6314] -translate-y-0.5'
                        : locked
                          ? 'bg-[#EFECE3]/88 border-[#CFC6B4] opacity-75'
                          : 'bg-[#FFF9EB]/95 border-[#D6C7AA] hover:border-[#8DB46C] hover:bg-white shadow-[0_2px_0_rgba(92,66,38,0.22)]'
                    }`}
                  >
                    <span className="w-8 h-8 flex items-center justify-center shrink-0">
                      {locked ? (
                        <Lock className="w-4 h-4 text-[#7D7563]" />
                      ) : (
                        <ItemIcon itemId={crop.id} className="w-8 h-8" />
                      )}
                    </span>
                    <span className="text-right leading-tight">
                      <span className="block text-xs font-display font-bold text-[#1E2A1A] whitespace-nowrap">
                        {crop.name}
                      </span>
                      <span className="block text-[10px] font-semibold text-[#52614B] tabular-nums whitespace-nowrap">
                        {locked ? `ئاستی ${crop.unlockLevel}` : `${crop.seedCost} دینار`}
                      </span>
                    </span>
                  </button>
                );
              })}

              <span aria-hidden="true" className="w-px h-9 bg-white/30 shrink-0 mx-0.5" />

              {/* Animals quick button */}
              <button
                type="button"
                onClick={() => {
                  setDecorateActive(false);
                  setProfileOpen(false);
                  setOpenModal('animals');
                }}
                className="relative shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#DDF2BE] hover:bg-[#CCE9A2] border-2 border-[#3C6E21] shadow-[0_2px_0_#2D5418] active:translate-y-[1px] transition-colors cursor-pointer"
              >
                <img
                  src={FARM_ASSETS.chicken}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover border border-[#3C6E21] shrink-0"
                />
                <span className="text-right leading-tight">
                  <span className="block text-xs font-display font-bold text-[#1D3B0F] whitespace-nowrap">
                    ئاژەڵەکان
                  </span>
                  <span className="block text-[10px] font-semibold text-[#2F5919] tabular-nums whitespace-nowrap">
                    {readyAnimalsCount > 0 ? `${readyAnimalsCount} ئامادە` : `${state.animals.length} ئاژەڵ`}
                  </span>
                </span>
              </button>

              {/* Market quick button */}
              <button
                type="button"
                onClick={() => {
                  setDecorateActive(false);
                  setProfileOpen(false);
                  setOpenModal('market');
                }}
                className="relative shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#FFE082] hover:bg-[#FFD452] border-2 border-[#8A5A08] shadow-[0_2px_0_#6B4404] active:translate-y-[1px] transition-colors cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full bg-[#FFF5CF] border border-[#8A5A08] flex items-center justify-center shrink-0">
                  <Store className="w-4 h-4 text-[#8A5A08]" />
                </span>
                <span className="text-right leading-tight">
                  <span className="block text-xs font-display font-bold text-[#331F04] whitespace-nowrap">
                    بازاڕ
                  </span>
                  <span className="block text-[10px] font-semibold text-[#664104] tabular-nums whitespace-nowrap">
                    {readyOrdersCount > 0 ? `${readyOrdersCount} داواکاری` : 'کڕین و فرۆشتن'}
                  </span>
                </span>
              </button>

              <span aria-hidden="true" className="w-px h-9 bg-white/30 shrink-0 mx-0.5" />

              {/* Quick action */}
              <button
                type="button"
                onClick={handleHarvestAll}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FBF0D1]/95 hover:bg-[#F5E2AD] border-2 border-[#D4AD4E] text-[#6E4804] text-xs font-display font-bold shadow-[0_2px_0_rgba(110,72,4,0.28)] active:translate-y-[1px] cursor-pointer whitespace-nowrap"
              >
                <Wheat className="w-4 h-4" />
                دروێنە{readyCropsCount > 0 ? ` (${readyCropsCount})` : ''}
              </button>

              <span aria-hidden="true" className="w-px h-9 bg-white/30 shrink-0 mx-0.5" />

              {/* Camera presets */}
              <div className="shrink-0 flex items-center gap-1 bg-black/25 p-1 rounded-xl border border-white/20">
                {(
                  [
                    ['overview', 'گشتی'],
                    ['fields', 'کێڵگە'],
                    ['pasture', 'ئاژەڵ'],
                    ['market', 'بازاڕ'],
                  ] as [CameraPreset, string][]
                ).map(([preset, label]) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => switchCamera(preset)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-display font-bold cursor-pointer whitespace-nowrap transition-colors ${
                      cameraPreset === preset
                        ? 'bg-[#FFF9EB] text-[#1E2A1A] shadow-sm'
                        : 'text-[#EEF5E4] hover:bg-white/15'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Market / Animals Modal */}
      {openModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#172113]/60"
          onClick={() => setOpenModal(null)}
        >
          <div
            className="w-full max-w-5xl max-h-[88vh] flex flex-col bg-[#F1ECE0] border border-[#C9BFA9] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#FAF7F0] border-b border-[#DCD3C0]">
              <h2 className="font-display text-lg font-bold text-[#1E2A1A]">
                {openModal === 'market' ? 'بازاڕ و پێشخستنەکان' : 'بەخێوکردنی ئاژەڵەکان'}
              </h2>
              <button
                type="button"
                onClick={() => setOpenModal(null)}
                className="p-1.5 rounded-lg text-[#52614B] hover:bg-[#EAE3D2] cursor-pointer"
                aria-label="داخستن"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {openModal === 'market' ? (
                <MarketView
                  coins={state.coins}
                  level={state.level}
                  inventory={state.inventory}
                  animals={state.animals}
                  unlockedPens={state.unlockedPens}
                  orders={state.orders}
                  upgrades={state.upgrades}
                  onSellOne={handleSellOne}
                  onSellAllItem={handleSellAllItem}
                  onSellEverything={handleSellEverything}
                  onFulfillOrder={handleFulfillOrder}
                  onBuyUpgrade={handleBuyUpgrade}
                  onBuyAnimal={handleBuyAnimal}
                  onSelectSeed={(cropId) => {
                    const crop = CROP_MAP[cropId];
                    setSelectedTool(`seed:${cropId}`);
                    setOpenModal(null);
                    switchCamera('fields');
                    soundEngine.playUnlock();
                    showNotice(`تۆوی ${crop.name} هەڵبژێردرا · کلیک لەسەر زەویی بەتاڵ بکە`);
                  }}
                />
              ) : (
                <AnimalsYard
                  animals={state.animals}
                  unlockedPens={state.unlockedPens}
                  coins={state.coins}
                  level={state.level}
                  basketLevel={state.upgrades.harvest_basket}
                  feedbacks={modalFeedbacks}
                  onFeedPen={(animalId, penIndex) => handleFeedPen(animalId, penIndex)}
                  onCollectPen={(animalId, penIndex) => handleCollectPen(animalId, penIndex)}
                  onBuyAnimal={(animalId, penIndex) => handleBuyAnimal(animalId, penIndex)}
                  onUnlockPen={(animalId, penIndex) => handleUnlockPen(animalId, penIndex)}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Farmer Profile Modal */}
      {profileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172113]/60"
          onClick={() => setProfileOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-[#FAF4E6] border-2 border-[#7D5632] rounded-2xl p-5 space-y-4 shadow-[0_8px_0_rgba(88,58,28,0.38)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative w-16 h-16 shrink-0">
                  <img
                    src={FARM_ASSETS.farmerAvatar}
                    alt="وێنەی جووتیار"
                    className="w-16 h-16 rounded-full object-cover object-top border-2 border-[#5C3A1E] bg-[#DCECC8]"
                  />
                  <span className="absolute -bottom-1 -left-1 min-w-[24px] h-6 px-1.5 rounded-full bg-[#FFD44D] border-2 border-[#7A4B07] text-[#2F1B02] text-[11px] font-display font-bold flex items-center justify-center gap-0.5 tabular-nums shadow">
                    <Star className="w-3 h-3 fill-[#B86E05] text-[#B86E05]" />
                    {state.level}
                  </span>
                </div>
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-bold text-[#2B591E]">
                    پرۆفایلی جووتیار
                  </h2>
                  <div className="text-xs text-[#5C442B] tabular-nums">
                    ئاستی {state.level} · {state.xp}/{nextLevelXp} XP
                  </div>
                  <div className="w-32 h-2.5 rounded-full bg-[#E6D9BE] border border-[#9E815B] overflow-hidden">
                    <div
                      className="h-full bg-[#4EA331]"
                      style={{ width: `${xpPercent}%` }}
                    />
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="p-1.5 rounded-lg text-[#5C442B] hover:bg-[#EAE0CB] cursor-pointer"
                aria-label="داخستن"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="bg-gradient-to-b from-[#FFF9D6] via-[#FFE99C] to-[#F7CA48] border-2 border-[#9B6208] rounded-xl p-2.5 flex flex-col items-center justify-center gap-1.5 shadow-[0_2px_0_rgba(122,69,4,0.28)]">
                <AnimatedCoinIcon size="lg" />
                <div className="font-display text-base font-extrabold text-[#3B2002] tabular-nums leading-none">
                  {state.coins.toLocaleString('en-US')}
                </div>
                <div className="text-[11px] text-[#6E4004] font-bold">دیناری ئاڵتوونی</div>
              </div>
              <div className="bg-[#E9F3DC] border border-[#7FA15B] rounded-xl p-2.5">
                <div className="text-[11px] text-[#35591C] font-semibold">کۆی داهات</div>
                <div className="font-display text-base font-bold text-[#1F3A0E] tabular-nums">
                  {state.totalEarned}
                </div>
              </div>
              <div className="bg-[#F5EBD6] border border-[#C9B38D] rounded-xl p-2.5">
                <div className="text-[11px] text-[#664B2C] font-semibold">دروێنەکان</div>
                <div className="font-display text-base font-bold text-[#2E1E10] tabular-nums">
                  {state.totalHarvested}
                </div>
              </div>
              <div className="bg-[#F5EBD6] border border-[#C9B38D] rounded-xl p-2.5">
                <div className="text-[11px] text-[#664B2C] font-semibold">ئاژەڵەکان</div>
                <div className="font-display text-base font-bold text-[#2E1E10] tabular-nums">
                  {state.animals.length}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#5C442B] bg-[#EFE5D1] border border-[#D4C3A3] rounded-xl px-3 py-2 tabular-nums">
              <span>
                کێڵگە: {getFieldGridSize(state.upgrades.field_size)}×{getFieldGridSize(state.upgrades.field_size)} ({state.plots.length} خانە)
              </span>
              <span className="inline-flex items-center gap-1 font-semibold">
                <Sun className="w-3.5 h-3.5 text-[#E09B14]" />
                بەهاری سەوز
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setScreen('TITLE_MENU');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#EAE0CB] hover:bg-[#DDD0B5] text-[#3A2918] text-xs font-bold cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                سەرەتا
              </button>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="flex-1 py-2 rounded-lg bg-[#3E6B2E] hover:bg-[#2E5221] text-white text-xs font-display font-bold border-b-2 border-[#234018] cursor-pointer"
              >
                باشە
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset confirmation modal */}
      {confirmResetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B2616]/60"
        >
          <div className="w-full max-w-sm bg-[#FAF7F0] border border-[#DCD3C0] rounded-2xl p-6 space-y-5 shadow-xl">
            <div className="space-y-2">
              <h2 className="font-display text-xl font-bold text-[#1E2A1A]">
                دەستپێکردنەوەی کێڵگە
              </h2>
              <p className="text-sm text-[#52614B] leading-relaxed">
                ئایا دڵنیایت دەتەوێت هەموو پێشکەوتنەکانت بسڕیتەوە و کێڵگەیەکی نوێ دەست پێ بکەیت؟
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#EAE3D2] hover:bg-[#DDD3BC] text-[#1E2A1A] text-sm font-semibold cursor-pointer"
              >
                پاشگەزبوونەوە
              </button>
              <button
                type="button"
                onClick={handleResetGame}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A62135] hover:bg-[#8A1829] text-white text-sm font-semibold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                سەرلەنوێ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
