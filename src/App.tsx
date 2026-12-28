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
import { FeedBagIcon, ItemIcon } from './components/CropArt';
import { FarmScene3D } from './components/FarmScene3D';
import { FeedMillsModal } from './components/FeedMillsModal';
import { MarketView } from './components/MarketDrawer';
import { PenManageModal } from './components/PenManageModal';
import { TitleScreen } from './components/TitleScreen';
import {
  ANIMAL_FEED_MAP,
  ANIMAL_MAP,
  createInitialSaveState,
  createPlotsForGrid,
  CROP_MAP,
  CROPS,
  DECORATION_MAP,
  DECORATIONS,
  FARM_ASSETS,
  FEED_MILL_MAP,
  generateOrder,
  getAnimalBuyCost,
  getFieldGridSize,
  getNextPenUpgradePlayerLevel,
  getPenDurationMs,
  getPenMaxCapacity,
  getPenUnlockCost,
  getPenUnlockLevel,
  getPenUpgradeCost,
  getPenYield,
  getSellPrice,
  ITEM_NAMES,
  makePenKey,
  MAX_PEN_UPGRADE_LEVEL,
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
  MillId,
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
  const [focusedMillId, setFocusedMillId] = useState<MillId | null>(null);
  const [focusedPen, setFocusedPen] = useState<{ animalId: AnimalId; penIndex: PenIndex } | null>(null);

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
  const pendingPenUnlockRef = useRef<{ key: string; at: number } | null>(null);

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
      const ttl = tone === 'warn' ? 2600 : 1200;
      setPopups((prev) => {
        const filtered =
          tone === 'warn'
            ? prev.filter(
                (item) =>
                  item.tone !== 'warn' ||
                  Math.abs(item.worldX - worldPos[0]) > 0.6 ||
                  Math.abs(item.worldZ - worldPos[2]) > 0.6
              )
            : prev;
        return [...filtered, entry];
      });
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((item) => item.id !== id));
      }, ttl);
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
        if (focusedPen) setFocusedPen(null);
        else if (profileOpen) setProfileOpen(false);
        else if (openModal) setOpenModal(null);
        else if (decorateActive) {
          setDecorateActive(false);
          setDecorateRemoveMode(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, decorateActive, openModal, profileOpen, focusedPen]);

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

        const feedMills = prev.feedMills.map((mill) => {
          if (!mill.crafting) return mill;
          const def = FEED_MILL_MAP[mill.millId];
          const nextProgress = mill.progressMs + tickMs;
          if (nextProgress >= mill.durationMs) {
            return {
              ...mill,
              crafting: false,
              progressMs: 0,
              readyCount: mill.readyCount + def.outputQty,
            };
          }
          return {
            ...mill,
            progressMs: nextProgress,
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
          feedMills,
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
    setFocusedMillId(null);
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
            pushWorldPopup(`پێویستت بە ${plot.unlockCost} سکە هەیە`, 'warn', worldPos);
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
              pushWorldPopup('سەرەتا تۆوێک هەڵبژێرە', 'warn', worldPos);
              soundEngine.playError();
            }
            return prev;
          }
          const cropId = selectedTool.replace('seed:', '') as CropId;
          const crop = CROP_MAP[cropId];
          if (prev.level < crop.unlockLevel) {
            if (canReportError()) {
              pushWorldPopup(`ئاستی ${crop.unlockLevel} پێویستە`, 'warn', worldPos);
              soundEngine.playError();
            }
            return prev;
          }
          if (prev.coins < crop.seedCost) {
            if (canReportError()) {
              pushWorldPopup(`سکەکانت بەش ناکەن بۆ ${crop.name}`, 'warn', worldPos);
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
        const durationMs = getPenDurationMs(animalId, group.length);
        const feedDef = ANIMAL_FEED_MAP[animalId];
        const feedStock = prev.feedInventory[feedDef.feedId] ?? 0;

        if (feedStock < 1) {
          soundEngine.playError();
          const msg =
            prev.level < feedDef.unlockLevel
              ? `${feedDef.name} لە ئاستی ${feedDef.unlockLevel} دەکرێتەوە`
              : `عەلەفی ${feedDef.feedName}ت نییە! بچۆ بۆ ${feedDef.name}`;
          if (worldPos) {
            pushWorldPopup(msg, 'warn', worldPos);
          } else {
            pushModalFeedback(msg, animalId);
          }
          return prev;
        }

        soundEngine.playWater();
        if (worldPos) {
          pushWorldPopup(`عەلەف درا (-١ کیسە)`, 'green', worldPos);
        } else {
          pushModalFeedback(`عەلەفی ${feedDef.feedName} درا!`, animalId);
        }

        const animals = prev.animals.map((pen) =>
          pen.animalId === animalId && pen.penIndex === penIndex
            ? { ...pen, fed: true, progressMs: 0, durationMs }
            : pen
        );
        return {
          ...prev,
          feedInventory: {
            ...prev.feedInventory,
            [feedDef.feedId]: feedStock - 1,
          },
          animals,
        };
      });
    },
    [pushWorldPopup, pushModalFeedback, showNotice]
  );

  const handleStartCraftMill = useCallback(
    (millId: MillId, worldPos?: [number, number, number]) => {
      setState((prev) => {
        const def = FEED_MILL_MAP[millId];
        if (prev.level < def.unlockLevel) {
          soundEngine.playError();
          const msg = `${def.name} لە ئاستی ${def.unlockLevel} دەکرێتەوە`;
          if (worldPos) {
            pushWorldPopup(msg, 'warn', worldPos);
          } else {
            pushModalFeedback(msg, millId);
          }
          return prev;
        }
        const idx = prev.feedMills.findIndex((m) => m.millId === millId);
        if (idx === -1) return prev;
        const mill = prev.feedMills[idx];
        if (mill.crafting) {
          const msg = `${def.name} ئێستا لە کاردایە`;
          if (worldPos) {
            pushWorldPopup(msg, 'warn', worldPos);
          } else {
            pushModalFeedback(msg, millId);
          }
          return prev;
        }

        const recipeEntries = Object.entries(def.ingredients) as [CropId, number][];
        const missing = recipeEntries.find(
          ([cropId, need]) => (prev.inventory[cropId] ?? 0) < need
        );
        if (missing) {
          const [cropId, need] = missing;
          soundEngine.playError();
          const msg = `پێویستت بە ${need} ${CROP_MAP[cropId].name} هەیە`;
          if (worldPos) {
            pushWorldPopup(msg, 'warn', worldPos);
          } else {
            pushModalFeedback(msg, millId);
          }
          return prev;
        }

        const newInv = { ...prev.inventory };
        for (const [cropId, need] of recipeEntries) {
          newInv[cropId] = (newInv[cropId] ?? 0) - need;
        }

        const feedMills = [...prev.feedMills];
        feedMills[idx] = {
          ...mill,
          crafting: true,
          progressMs: 0,
          durationMs: def.craftSeconds * 1000,
        };

        soundEngine.playPlant();
        if (worldPos) {
          pushWorldPopup('دەستی پێکرد!', 'green', worldPos);
        } else {
          pushModalFeedback('تێکەڵکردن دەستی پێکرد!', millId);
        }

        return {
          ...prev,
          inventory: newInv,
          feedMills,
        };
      });
    },
    [pushWorldPopup, pushModalFeedback, showNotice]
  );

  const handleCollectMill = useCallback(
    (millId: MillId, worldPos?: [number, number, number]) => {
      setState((prev) => {
        const def = FEED_MILL_MAP[millId];
        const idx = prev.feedMills.findIndex((m) => m.millId === millId);
        if (idx === -1) return prev;
        const mill = prev.feedMills[idx];
        if (mill.readyCount <= 0) return prev;

        const qty = mill.readyCount;
        const { xp, level, leveledUp } = addXpWithLevelUp(
          prev.xp,
          prev.level,
          def.xp
        );

        const feedMills = [...prev.feedMills];
        feedMills[idx] = {
          ...mill,
          readyCount: 0,
        };

        soundEngine.playHarvest();
        if (leveledUp) {
          soundEngine.playLevelUp();
          showNotice(`پیرۆزە! گەیشتیتە ئاستی ${level}!`);
        }

        if (worldPos) {
          pushWorldPopup(`+${qty} ${def.feedName}`, 'gold', worldPos);
        } else {
          pushModalFeedback(`+${qty} کیسە ${def.feedName}`, millId);
        }

        return {
          ...prev,
          xp,
          level,
          feedInventory: {
            ...prev.feedInventory,
            [def.feedId]: (prev.feedInventory[def.feedId] ?? 0) + qty,
          },
          feedMills,
        };
      });
    },
    [pushWorldPopup, pushModalFeedback, showNotice]
  );

  const handleMillClick = useCallback(
    (millId: MillId, worldPos: [number, number, number]) => {
      const def = FEED_MILL_MAP[millId];
      if (state.level < def.unlockLevel) {
        soundEngine.playError();
        pushWorldPopup(`${def.name} لە ئاستی ${def.unlockLevel} دەکرێتەوە`, 'warn', worldPos);
        return;
      }
      const mill = state.feedMills.find((m) => m.millId === millId);
      if (mill && mill.readyCount > 0) {
        handleCollectMill(millId, worldPos);
        return;
      }
      setDecorateActive(false);
      setProfileOpen(false);
      setFocusedMillId(millId);
      setOpenModal('mills');
    },
    [state.level, state.feedMills, handleCollectMill, pushWorldPopup]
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
          const msg = `${def.penName} برسییە · سەرەتا عەلەف بدە`;
          if (worldPos) {
            pushWorldPopup(msg, 'warn', worldPos);
          } else {
            pushModalFeedback(msg, animalId);
          }
          soundEngine.playError();
          return prev;
        }
        if (lead.progressMs < durationMs) {
          const left = Math.max(1, Math.ceil((durationMs - lead.progressMs) / 1000));
          const msg = `${def.name} ئامادە نییە · ${left} چرکە ماوە`;
          if (worldPos) {
            pushWorldPopup(msg, 'warn', worldPos);
          } else {
            pushModalFeedback(msg, animalId);
          }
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
          showNotice(`پیرۆزە! گەیشتیتە ئاستی ${level}!`);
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
        const reqLevel = getPenUnlockLevel(animalId, penIndex);
        if (prev.level < reqLevel) {
          soundEngine.playError();
          const msg = `قەفەزی ${penIndex + 1}ی ${def.name} لە ئاستی ${reqLevel} دەکرێتەوە`;
          if (worldPos) {
            pushWorldPopup(msg, 'warn', worldPos);
          } else {
            pushModalFeedback(msg, animalId);
          }
          return prev;
        }
        const penKey = makePenKey(animalId, penIndex);
        if (prev.unlockedPens.includes(penKey)) return prev;

        const cost = getPenUnlockCost(animalId, penIndex);
        if (prev.coins < cost) {
          soundEngine.playError();
          pendingPenUnlockRef.current = null;
          const msg = `پێویستت بە ${cost.toLocaleString('en-US')} سکە هەیە بۆ کردنەوەی قەفەزەکە`;
          if (worldPos) {
            pushWorldPopup(msg, 'warn', worldPos);
          } else {
            pushModalFeedback(msg, animalId);
          }
          return prev;
        }

        if (worldPos) {
          const now = Date.now();
          const pending = pendingPenUnlockRef.current;
          if (!pending || pending.key !== penKey || now - pending.at > 4000) {
            pendingPenUnlockRef.current = { key: penKey, at: now };
            pushWorldPopup(
              `کردنەوەی قەفەز: ${cost.toLocaleString('en-US')} سکە · دووبارە کلیک بکە`,
              'warn',
              worldPos
            );
            return prev;
          }
          pendingPenUnlockRef.current = null;
        }

        const durationMs = getPenDurationMs(animalId, 1);
        soundEngine.playUnlock();
        const label = penIndex === 0 ? 'قەفەزی ١' : 'قەفەزی ٢';
        if (worldPos) {
          pushWorldPopup(`${label} کرایەوە! (-${cost.toLocaleString('en-US')})`, 'green', worldPos);
        } else {
          pushModalFeedback(`${label} کرایەوە!`, animalId);
        }

        return {
          ...prev,
          coins: prev.coins - cost,
          unlockedPens: [...prev.unlockedPens, penKey],
          penLevels: {
            ...prev.penLevels,
            [penKey]: prev.penLevels[penKey] ?? 0,
          },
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

  const handleUpgradePen = useCallback(
    (animalId: AnimalId, penIndex: PenIndex, worldPos?: [number, number, number]) => {
      setState((prev) => {
        const def = ANIMAL_MAP[animalId];
        const penKey = makePenKey(animalId, penIndex);
        const isUnlocked =
          prev.unlockedPens.includes(penKey) ||
          prev.animals.some((a) => a.animalId === animalId && a.penIndex === penIndex);
        if (!isUnlocked) {
          soundEngine.playError();
          const msg = 'سەرەتا ئەم قەفەزە بکەرەوە';
          if (worldPos) pushWorldPopup(msg, 'warn', worldPos);
          else pushModalFeedback(msg, animalId);
          return prev;
        }
        const currentLvl = Math.max(
          0,
          Math.min(MAX_PEN_UPGRADE_LEVEL, prev.penLevels[penKey] ?? 0)
        );
        if (currentLvl >= MAX_PEN_UPGRADE_LEVEL) {
          soundEngine.playError();
          const msg = 'گەیشتووەتە بەرزترین ئاست (٦ ئاژەڵ)';
          if (worldPos) pushWorldPopup(msg, 'warn', worldPos);
          else pushModalFeedback(msg, animalId);
          return prev;
        }
        const reqPlayerLvl = getNextPenUpgradePlayerLevel(animalId, penIndex, currentLvl);
        if (reqPlayerLvl !== null && prev.level < reqPlayerLvl) {
          soundEngine.playError();
          const msg = `بەرزکردنەوەی داهاتوو لە ئاستی ${reqPlayerLvl} دەکرێتەوە`;
          if (worldPos) pushWorldPopup(msg, 'warn', worldPos);
          else pushModalFeedback(msg, animalId);
          return prev;
        }
        const cost = getPenUpgradeCost(animalId, currentLvl);
        if (prev.coins < cost) {
          soundEngine.playError();
          const msg = `پێویستت بە ${cost.toLocaleString('en-US')} سکە هەیە`;
          if (worldPos) pushWorldPopup(msg, 'warn', worldPos);
          else pushModalFeedback(msg, animalId);
          return prev;
        }
        const nextLvl = currentLvl + 1;
        const nextCap = getPenMaxCapacity(nextLvl);
        soundEngine.playUnlock();
        const msg = `ئاستی ${nextLvl}! (${nextCap} جێگە)`;
        if (worldPos) pushWorldPopup(msg, 'green', worldPos);
        else pushModalFeedback(msg, animalId);
        return {
          ...prev,
          coins: prev.coins - cost,
          penLevels: {
            ...prev.penLevels,
            [penKey]: nextLvl,
          },
        };
      });
    },
    [pushWorldPopup, pushModalFeedback]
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
        const maxCap = getPenMaxCapacity(state.penLevels[penKey] ?? 0);
        pushWorldPopup(`${def.penName} ${penIndex + 1} (${group.length}/${maxCap}) · ${left} چرکە ماوە`, 'warn', worldPos);
      }
    },
    [state.animals, state.unlockedPens, state.penLevels, handleFeedPen, handleCollectPen, handleUnlockPen, pushWorldPopup]
  );

  const handlePenIconClick = useCallback(
    (animalId: AnimalId, penIndex: PenIndex) => {
      setDecorateActive(false);
      setProfileOpen(false);
      setOpenModal(null);
      setFocusedPen({ animalId, penIndex });
    },
    []
  );

  const handlePlaceDecoration = useCallback(
    (kind: DecorationKind, x: number, z: number, rotY: number) => {
      setState((prev) => {
        const def = DECORATION_MAP[kind];
        if (prev.coins < def.cost) {
          soundEngine.playError();
          pushWorldPopup(`سکەکانت بەش ناکەن بۆ ${def.name}`, 'warn', [x, 1.4, z]);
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
    (animalId: AnimalId, preferredPenIndex?: PenIndex, worldPos?: [number, number, number]) => {
      setState((prev) => {
        const def = ANIMAL_MAP[animalId];
        if (prev.level < def.unlockLevel) {
          soundEngine.playError();
          const msg = `ئەم ئاژەڵە لە ئاستی ${def.unlockLevel} دەکرێتەوە`;
          if (worldPos) pushWorldPopup(msg, 'warn', worldPos);
          else showNotice(msg);
          return prev;
        }
        const p0Key = makePenKey(animalId, 0);
        const p1Key = makePenKey(animalId, 1);
        const p0Cap = getPenMaxCapacity(prev.penLevels[p0Key] ?? 0);
        const p1Cap = getPenMaxCapacity(prev.penLevels[p1Key] ?? 0);

        // Pick target pen slot (explicitly chosen pen OR auto-find an unlocked pen with space)
        let targetPen: PenIndex = preferredPenIndex ?? 0;
        if (preferredPenIndex === undefined) {
          const p0Unlocked = prev.unlockedPens.includes(p0Key);
          const p1Unlocked = prev.unlockedPens.includes(p1Key);
          const p0Count = prev.animals.filter((a) => a.animalId === animalId && a.penIndex === 0).length;
          const p1Count = prev.animals.filter((a) => a.animalId === animalId && a.penIndex === 1).length;
          if (!p0Unlocked) {
            targetPen = 0;
          } else if (p0Count < p0Cap) {
            targetPen = 0;
          } else if (p1Unlocked && p1Count < p1Cap) {
            targetPen = 1;
          } else {
            const pen1ReqLevel = getPenUnlockLevel(animalId, 1);
            const p0Lvl = prev.penLevels[p0Key] ?? 0;
            const p0NextPlayerLvl = getNextPenUpgradePlayerLevel(animalId, 0, p0Lvl);
            soundEngine.playError();
            if (p0Lvl < MAX_PEN_UPGRADE_LEVEL && p0NextPlayerLvl !== null && prev.level >= p0NextPlayerLvl) {
              showNotice(`قەفەزی ١ پڕە (${p0Count}/${p0Cap})! قەفەزەکە بەرزبکەرەوە بۆ +١ ${def.name}`);
            } else if (!p1Unlocked && prev.level < pen1ReqLevel) {
              showNotice(
                p0NextPlayerLvl !== null
                  ? `قەفەز پڕە (${p0Count}/${p0Cap})! بەرزکردنەوە لە ئاستی ${p0NextPlayerLvl} · قەفەزی ٢ لە ئاستی ${pen1ReqLevel}`
                  : `قەفەزی ١ پڕە (${p0Count}/${p0Cap})! قەفەزی ٢ لە ئاستی ${pen1ReqLevel} دەکرێتەوە`
              );
            } else {
              showNotice(`قەفەزەکان پڕن! سەرەتا قەفەزێک بەرزبکەرەوە یان قەفەزی ٢ بکەرەوە`);
            }
            return prev;
          }
        }

        const targetReqLevel = getPenUnlockLevel(animalId, targetPen);
        if (prev.level < targetReqLevel) {
          soundEngine.playError();
          const msg = `قەفەزی ${targetPen + 1}ی ${def.name} لە ئاستی ${targetReqLevel} دەکرێتەوە`;
          if (worldPos) pushWorldPopup(msg, 'warn', worldPos);
          else showNotice(msg);
          return prev;
        }

        const penKey = makePenKey(animalId, targetPen);
        const penLvl = prev.penLevels[penKey] ?? 0;
        const maxCap = getPenMaxCapacity(penLvl);
        const existing = prev.animals.filter(
          (a) => a.animalId === animalId && a.penIndex === targetPen
        );
        if (existing.length >= maxCap) {
          const nextReqLvl = getNextPenUpgradePlayerLevel(animalId, targetPen, penLvl);
          soundEngine.playError();
          const msg =
            nextReqLvl === null
              ? `بەرزترین ئاست (${maxCap}/${maxCap})`
              : prev.level < nextReqLvl
                ? `قەفەز پڕە! بەرزکردنەوە لە ئاستی ${nextReqLvl}`
                : `قەفەز پڕە! سەرەتا بەرزبکەرەوە`;
          if (worldPos) pushWorldPopup(msg, 'warn', worldPos);
          else showNotice(msg);
          return prev;
        }
        const isUnlockingPen = !prev.unlockedPens.includes(penKey) && existing.length === 0;
        const buyCost = isUnlockingPen
          ? getPenUnlockCost(animalId, targetPen)
          : getAnimalBuyCost(animalId, existing.length);

        if (prev.coins < buyCost) {
          soundEngine.playError();
          const msg = `پێویستت بە ${buyCost.toLocaleString('en-US')} سکە هەیە`;
          if (worldPos) pushWorldPopup(msg, 'warn', worldPos);
          else showNotice(msg);
          return prev;
        }

        const newCount = existing.length + 1;
        const newDurationMs = getPenDurationMs(animalId, newCount);
        const leadFed = existing[0]?.fed ?? false;
        const leadProgress = Math.min(existing[0]?.progressMs ?? 0, newDurationMs);

        soundEngine.playUnlock();
        const successMsg =
          existing.length === 0
            ? `${def.penName} ${targetPen + 1} کرایەوە!`
            : `+١ ${def.name} (${newCount}/${maxCap})`;
        if (worldPos) pushWorldPopup(successMsg, 'green', worldPos);
        else showNotice(successMsg);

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
          pushWorldPopup(
            `پێویستت بە ${(cost - prev.coins).toLocaleString('en-US')} دیناری ترە`,
            'warn',
            worldPos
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

  const readyMillsCount = useMemo(
    () => state.feedMills.filter((m) => m.readyCount > 0).length,
    [state.feedMills]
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
        onPenIconClick={handlePenIconClick}
        onMillClick={handleMillClick}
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
          className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-2xl bg-gradient-to-b from-[#498C2B] to-[#2B591A] border-2 border-[#16310D] text-[#FFFDF5] text-xs sm:text-sm font-display font-bold shadow-[0_5px_0_rgba(22,49,13,0.55)] whitespace-nowrap animate-toast-pop"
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
                    className={`shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border-2 cursor-pointer anime-btn-pop ${
                      active
                        ? 'bg-gradient-to-b from-[#EDFFD6] to-[#D4F5A8] border-[#357E18] shadow-[0_4px_0_#265C11] -translate-y-1 scale-[1.03]'
                        : locked
                          ? 'bg-[#EFECE3]/88 border-[#CFC6B4] opacity-75'
                          : 'bg-[#FFF9EB]/95 border-[#D6C7AA] hover:border-[#7EC057] hover:bg-white shadow-[0_3px_0_rgba(92,66,38,0.28)]'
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
                className={`relative shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#E7FBC9] to-[#C8EA9B] hover:from-[#F0FFD9] hover:to-[#D4F2AA] border-2 border-[#35681C] shadow-[0_3px_0_#244911] cursor-pointer anime-btn-pop ${
                  readyAnimalsCount > 0 ? 'anime-shine' : ''
                }`}
              >
                <img
                  src={FARM_ASSETS.chicken}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover border-2 border-[#35681C] shrink-0"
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

              {/* Feed Mills quick button */}
              <button
                type="button"
                onClick={() => {
                  setDecorateActive(false);
                  setProfileOpen(false);
                  setFocusedMillId(null);
                  setOpenModal('mills');
                }}
                className={`relative shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#FFF2D4] to-[#EBD09B] hover:from-[#FFF8E4] hover:to-[#F2DBAC] border-2 border-[#85581A] shadow-[0_3px_0_#5C3B0E] cursor-pointer anime-btn-pop ${
                  readyMillsCount > 0 ? 'anime-shine' : ''
                }`}
              >
                <span className="w-7 h-7 rounded-full bg-[#FFF9EB] border-2 border-[#85581A] flex items-center justify-center shrink-0">
                  <FeedBagIcon feedId="chicken_feed" className="w-6 h-6" />
                </span>
                <span className="text-right leading-tight">
                  <span className="block text-xs font-display font-bold text-[#3B2608] whitespace-nowrap">
                    عەلەف
                  </span>
                  <span className="block text-[10px] font-semibold text-[#6E4A16] tabular-nums whitespace-nowrap">
                    {readyMillsCount > 0 ? `${readyMillsCount} ئامادە` : '٤ ئامێر'}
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
                className={`relative shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#FFEA94] to-[#FFCD45] hover:from-[#FFF0AB] hover:to-[#FFD65C] border-2 border-[#8A5A08] shadow-[0_3px_0_#5C3A03] cursor-pointer anime-btn-pop ${
                  readyOrdersCount > 0 ? 'anime-shine' : ''
                }`}
              >
                <span className="w-7 h-7 rounded-full bg-[#FFF8DD] border-2 border-[#8A5A08] flex items-center justify-center shrink-0">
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
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-b from-[#FFF4D4] to-[#F7D779] border-2 border-[#C28B1D] text-[#5C3A02] text-xs font-display font-bold shadow-[0_3px_0_#8C610B] cursor-pointer whitespace-nowrap anime-btn-pop ${
                  readyCropsCount > 0 ? 'anime-shine animate-ready' : ''
                }`}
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
                    ['mills', 'ئامێر'],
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
          onClick={() => {
            setOpenModal(null);
            setFocusedMillId(null);
          }}
        >
          <div
            className="w-full max-w-5xl max-h-[88vh] flex flex-col bg-[#F5F0E3] border-2 border-[#8F704A] rounded-3xl shadow-[0_14px_38px_rgba(14,24,10,0.45)] overflow-hidden animate-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#FAF7F0] border-b border-[#DCD3C0]">
              <h2 className="font-display text-lg font-bold text-[#1E2A1A]">
                {openModal === 'market'
                  ? 'بازاڕ و پێشخستنەکان'
                  : openModal === 'mills'
                    ? 'ئامێرەکانی دروستکردنی عەلەف'
                    : 'بەخێوکردنی ئاژەڵەکان'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setOpenModal(null);
                  setFocusedMillId(null);
                }}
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
                  penLevels={state.penLevels}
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
              ) : openModal === 'mills' ? (
                <FeedMillsModal
                  feedMills={state.feedMills}
                  feedInventory={state.feedInventory}
                  inventory={state.inventory}
                  level={state.level}
                  focusedMillId={focusedMillId}
                  feedbacks={modalFeedbacks}
                  onStartCraft={(millId) => handleStartCraftMill(millId)}
                  onCollectMill={(millId) => handleCollectMill(millId)}
                  onJumpToCrop={(cropId) => {
                    const crop = CROP_MAP[cropId];
                    setSelectedTool(`seed:${cropId}`);
                    setOpenModal(null);
                    setFocusedMillId(null);
                    switchCamera('fields');
                    soundEngine.playUnlock();
                    showNotice(`تۆوی ${crop.name} هەڵبژێردرا · کلیک لەسەر زەویی بەتاڵ بکە`);
                  }}
                />
              ) : (
                <AnimalsYard
                  animals={state.animals}
                  unlockedPens={state.unlockedPens}
                  penLevels={state.penLevels}
                  coins={state.coins}
                  level={state.level}
                  basketLevel={state.upgrades.harvest_basket}
                  feedInventory={state.feedInventory}
                  feedbacks={modalFeedbacks}
                  onFeedPen={(animalId, penIndex) => handleFeedPen(animalId, penIndex)}
                  onCollectPen={(animalId, penIndex) => handleCollectPen(animalId, penIndex)}
                  onBuyAnimal={(animalId, penIndex) => handleBuyAnimal(animalId, penIndex)}
                  onUnlockPen={(animalId, penIndex) => handleUnlockPen(animalId, penIndex)}
                  onUpgradePen={(animalId, penIndex) => handleUpgradePen(animalId, penIndex)}
                  onOpenMill={(millId) => {
                    setFocusedMillId(millId);
                    setOpenModal('mills');
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Focused Pen Upgrade & Buy Modal (opened by clicking the corner animal logo sign) */}
      {focusedPen && (
        <PenManageModal
          animalId={focusedPen.animalId}
          penIndex={focusedPen.penIndex}
          animals={state.animals}
          unlockedPens={state.unlockedPens}
          penLevels={state.penLevels}
          coins={state.coins}
          level={state.level}
          feedbacks={modalFeedbacks}
          onClose={() => setFocusedPen(null)}
          onUnlockPen={(animalId, penIndex) => handleUnlockPen(animalId, penIndex)}
          onUpgradePen={(animalId, penIndex) => handleUpgradePen(animalId, penIndex)}
          onBuyAnimal={(animalId, penIndex) => handleBuyAnimal(animalId, penIndex)}
          onOpenAllAnimals={() => {
            setFocusedPen(null);
            setOpenModal('animals');
          }}
        />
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
