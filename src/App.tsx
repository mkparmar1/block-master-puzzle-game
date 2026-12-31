/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { HomeScreen } from './screens/HomeScreen';
import { GameScreen } from './screens/GameScreen';
import { GameOverScreen } from './screens/GameOverScreen';
import { LevelSelectionScreen } from './screens/LevelSelectionScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { LeaderboardScreen } from './screens/LeaderboardScreen';
import { DailyChallengeScreen } from './screens/DailyChallengeScreen';
import { TutorialScreen } from './screens/TutorialScreen';
import { QuestsScreen } from './screens/QuestsScreen';
import { JourneyScreen } from './screens/JourneyScreen';
import { ModesScreen } from './screens/ModesScreen';
import { PuzzlesScreen } from './screens/PuzzlesScreen';
import { ArrowScreen } from './screens/ArrowScreen';
import { TrafficScreen } from './screens/TrafficScreen';
import { OrbScreen } from './screens/OrbScreen';
import { RingScreen } from './screens/RingScreen';
import { RopeScreen } from './screens/RopeScreen';
import { CampaignLevel } from './lib/campaignLevels';
import { useGameStore } from './store/useGameStore';
import { initMusicLifecycle, syncMusicState } from './lib/backgroundMusic';
import { useThemeStore } from './store/useThemeStore';
import { usePlayerStore } from './store/usePlayerStore';
import { AnimatePresence, motion } from 'motion/react';
import { App as CapApp } from '@capacitor/app';
import { runTopBackHandler } from './lib/backHandlers';
import {
  UpdateStateSnapshot,
  completeFlexibleUpdate,
  consumePendingDeeplink,
  getRemoteSwitches,
  getUpdateState,
  logScreenView,
  onBannerHeightChanged,
  onConsentStatusUpdated,
  onDeepLinkReceived,
  onRemoteSwitchesUpdated,
  onUpdateStateUpdated,
  setBannerPlacement,
  startFlexibleUpdate,
} from './lib/appServices';

type Screen = 'tutorial' | 'home' | 'level-selection' | 'game' | 'settings' | 'leaderboard' | 'daily' | 'quests' | 'journey' | 'modes' | 'puzzles' | 'arrow' | 'traffic' | 'orbs' | 'rings' | 'ropes';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  // Temple Arrows can open from Home or More Modes; Back returns to where it was opened
  const [arrowReturn, setArrowReturn] = useState<Screen>('home');
  const [trafficReturn, setTrafficReturn] = useState<Screen>('modes');
  // Remote Config arrow_mode_enabled: off hides the entry cards only, so a level in progress can finish
  const [arrowEnabled, setArrowEnabled] = useState(true);
  useEffect(() => {
    let unsub: (() => void) | undefined;
    void getRemoteSwitches().then((sw) => setArrowEnabled(sw.arrow_mode_enabled !== false));
    void onRemoteSwitchesUpdated((sw) => setArrowEnabled(sw.arrow_mode_enabled !== false)).then((fn) => { unsub = fn; });
    return () => unsub?.();
  }, []);
  const [isSplashVisible, setIsSplashVisible] = useState(true);
  const [bannerHeightDp, setBannerHeightDp] = useState(0);
  const [updateState, setUpdateState] = useState<UpdateStateSnapshot | null>(null);
  const [dismissedRecommendedUpdate, setDismissedRecommendedUpdate] = useState(false);
  const { isGameOver, resetGame, musicEnabled, musicVolume } = useGameStore();
  const { applyCurrentTheme } = useThemeStore();
  const { hasSeenTutorial, markTutorialSeen } = usePlayerStore();

  // Handle Splash Screen Timer (fast startup to get players to the board quickly)
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsSplashVisible(false);
    }, 550);
    return () => clearTimeout(timer);
  }, []);

  // Apply saved theme on mount
  useEffect(() => {
    applyCurrentTheme();
  }, [applyCurrentTheme]);

  // Background music lifecycle & settings sync
  useEffect(() => {
    return initMusicLifecycle();
  }, []);

  useEffect(() => {
    syncMusicState(musicEnabled, musicVolume);
  }, [musicEnabled, musicVolume]);

  // Screens end just above the bottom banner (with a small gap), so the ad never covers the board or controls
  const screenBottomPx = bannerHeightDp > 0 ? bannerHeightDp + 8 : 0;

  // Log screen views and update banner placement (every screen except the tutorial; hidden on Game Over)
  useEffect(() => {
    if (!isSplashVisible) {
      void logScreenView(currentScreen);
    }
    const placement = !isSplashVisible && !isGameOver ? currentScreen : '';
    void setBannerPlacement(placement).then(setBannerHeightDp);
  }, [isSplashVisible, currentScreen, isGameOver]);

  useEffect(() => {
    let unsubBanner: (() => void) | undefined;
    let unsubConsent: (() => void) | undefined;
    let unsubSwitches: (() => void) | undefined;
    const refreshPlacement = () => {
      if (!isSplashVisible) {
        const placement = !isGameOver ? currentScreen : '';
        void setBannerPlacement(placement).then(setBannerHeightDp);
      }
    };
    void onBannerHeightChanged(setBannerHeightDp).then((fn) => {
      unsubBanner = fn;
    });
    void onConsentStatusUpdated(refreshPlacement).then((fn) => {
      unsubConsent = fn;
    });
    void onRemoteSwitchesUpdated(refreshPlacement).then((fn) => {
      unsubSwitches = fn;
    });
    return () => {
      unsubBanner?.();
      unsubConsent?.();
      unsubSwitches?.();
    };
  }, [isSplashVisible, currentScreen, isGameOver]);

  // Native Android ad containers stay cached across orientation changes.
  // Refresh banner placement whenever the viewport is resized.
  useEffect(() => {
    let resizeTimer: number | undefined;
    const refreshBannerPlacement = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!isSplashVisible) {
          const placement = !isGameOver ? currentScreen : '';
          void setBannerPlacement(placement).then(setBannerHeightDp);
        }
      }, 150);
    };
    window.addEventListener('resize', refreshBannerPlacement);
    window.addEventListener('orientationchange', refreshBannerPlacement);
    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', refreshBannerPlacement);
      window.removeEventListener('orientationchange', refreshBannerPlacement);
    };
  }, [isSplashVisible, currentScreen, isGameOver]);

  // Show tutorial on first launch
  useEffect(() => {
    if (!hasSeenTutorial) {
      setCurrentScreen('tutorial');
    }
  }, [hasSeenTutorial]);

  // Handle notification deep links: continue active game or jump straight into a mode
  useEffect(() => {
    const navigateFromDeeplink = (link: string) => {
      const normalized = link.trim().toLowerCase();
      const store = useGameStore.getState();

      if (normalized === 'continue' || normalized === 'game' || normalized === 'play') {
        const hasSavedRun =
          !store.isGameOver &&
          !store.isDailyChallenge &&
          !store.journeyLevel &&
          store.grid.some((row) => row.some((cell) => cell !== null));
        if (!hasSavedRun) {
          store.startGame(8, 'medium', false, 'classic');
        }
        setCurrentScreen('game');
        return;
      }

      if (normalized === 'tide') {
        store.startGame(8, 'medium', false, 'tide');
        setCurrentScreen('game');
        return;
      }
      if (normalized === 'sudoku') {
        store.startGame(9, 'medium', false, 'sudoku');
        setCurrentScreen('game');
        return;
      }
      if (normalized === 'bomb_rush' || normalized === 'bomb') {
        store.startGame(8, 'medium', false, 'bomb');
        setCurrentScreen('game');
        return;
      }
      if (normalized === 'zen') {
        store.startGame(8, 'medium', false, 'zen');
        setCurrentScreen('game');
        return;
      }

      const validScreens: Screen[] = [
        'home',
        'level-selection',
        'settings',
        'leaderboard',
        'daily',
        'quests',
        'journey',
        'modes',
        'puzzles',
      ];
      if (validScreens.includes(normalized as Screen)) {
        resetGame();
        setCurrentScreen(normalized as Screen);
        return;
      }

      // Default fallback for any other notification tap: continue or start game
      setCurrentScreen('game');
    };

    if (!isSplashVisible) {
      void consumePendingDeeplink().then((link) => {
        if (link) navigateFromDeeplink(link);
      });
    }

    let unsub: (() => void) | undefined;
    void onDeepLinkReceived(navigateFromDeeplink).then((fn) => {
      unsub = fn;
    });
    return () => {
      unsub?.();
    };
  }, [isSplashVisible, resetGame]);

  // Prevent double-finger scroll on mobile
  useEffect(() => {
    const preventDefault = (e: TouchEvent) => {
      if (e.touches.length > 1) e.preventDefault();
    };
    document.addEventListener('touchstart', preventDefault, { passive: false });
    return () => document.removeEventListener('touchstart', preventDefault);
  }, []);

  useEffect(() => {
    void getUpdateState().then(setUpdateState);
    let unsub: (() => void) | undefined;
    void onUpdateStateUpdated(setUpdateState).then((fn) => {
      unsub = fn;
    });
    return () => {
      unsub?.();
    };
  }, []);

  // Hardware Back Button Handler (Android)
  useEffect(() => {
    let sub: any;
    
    const initListener = async () => {
      try {
        if (!CapApp) return;
        sub = await CapApp.addListener('backButton', () => {
          if (updateState?.mode === 'required') {
            return;
          }
          // An open panel (modal, pause menu) closes first
          if (runTopBackHandler()) {
            return;
          }
          if (isGameOver) {
            resetGame();
            setCurrentScreen('home');
          } else if (currentScreen !== 'home') {
            setCurrentScreen('home');
          } else {
            CapApp.exitApp();
          }
        });
      } catch (e) {
        console.warn('Capacitor App listener failed:', e);
      }
    };

    initListener();

    return () => {
      if (sub && typeof sub.remove === 'function') {
        sub.remove();
      } else if (sub && sub.then) {
        sub.then((h: any) => h.remove());
      }
    };
  }, [currentScreen, isGameOver, resetGame, updateState?.mode]);

  const handleTutorialComplete = () => {
    markTutorialSeen();
    setCurrentScreen('home');
  };

  const handleGoToSelection = () => setCurrentScreen('level-selection');
  const handleStartGame = () => setCurrentScreen('game');
  const handleHome = () => setCurrentScreen('home');
  const handleSettings = () => setCurrentScreen('settings');
  const handleLeaderboard = () => setCurrentScreen('leaderboard');
  const handleDaily = () => setCurrentScreen('daily');
  const handleQuests = () => setCurrentScreen('quests');
  const handleJourney = () => setCurrentScreen('journey');
  const handleRestart = () => resetGame();

  const handleStartJourneyLevel = (level: CampaignLevel) => {
    useGameStore.getState().startGame(level.gridSize, level.difficulty, false);
    useGameStore.getState().setJourneyLevel(level); 
    setCurrentScreen('game');
  };

  return (
    <div className="h-full w-full overflow-hidden text-slate-100 selection:bg-amber-500/30 relative" style={{ background: '#0C0518' }}>

      {/* Screen content — only mount after splash has dismissed to prevent double-flash */}
      <AnimatePresence>
        {!isSplashVisible && currentScreen === 'tutorial' && (
          <motion.div key="tutorial" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518' }}>
            <TutorialScreen onComplete={handleTutorialComplete} />
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'home' && (
          <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <HomeScreen
              onContinue={() => setCurrentScreen('game')}
              onQuickPlay={() => {
                useGameStore.getState().startGame(8, 'medium');
                setCurrentScreen('game');
              }}
              onStart={handleGoToSelection}
              onModes={() => setCurrentScreen('modes')}
              onArrows={arrowEnabled ? () => { setArrowReturn('home'); setCurrentScreen('arrow'); } : undefined}
              onTide={() => {
                useGameStore.getState().startGame(8, 'medium', false, 'tide');
                setCurrentScreen('game');
              }}
              onSudoku={() => {
                useGameStore.getState().startGame(9, 'medium', false, 'sudoku');
                setCurrentScreen('game');
              }}
              onSettings={handleSettings}
              onLeaderboard={handleLeaderboard}
              onDaily={handleDaily}
              onQuests={handleQuests}
              onJourney={handleJourney}
              onGuide={() => setCurrentScreen('tutorial')}
            />
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'level-selection' && (
          <motion.div key="selection" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.22 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <LevelSelectionScreen onBack={() => setCurrentScreen('modes')} onStart={handleStartGame} />
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'modes' && (
          <motion.div key="modes" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.22 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <ModesScreen
              onBack={handleHome}
              onBlockSudoku={() => {
                useGameStore.getState().startGame(9, 'medium', false, 'sudoku');
                setCurrentScreen('game');
              }}
              onZen={() => {
                useGameStore.getState().startGame(8, 'medium', false, 'zen');
                setCurrentScreen('game');
              }}
              onTide={() => {
                useGameStore.getState().startGame(8, 'medium', false, 'tide');
                setCurrentScreen('game');
              }}
              onBombRush={() => {
                useGameStore.getState().startGame(8, 'medium', false, 'bomb');
                setCurrentScreen('game');
              }}
              onPuzzles={() => setCurrentScreen('puzzles')}
              onArrows={arrowEnabled ? () => { setArrowReturn('modes'); setCurrentScreen('arrow'); } : undefined}
              onTraffic={() => { setTrafficReturn('modes'); setCurrentScreen('traffic'); }}
              onOrbs={() => setCurrentScreen('orbs')}
              onRings={() => setCurrentScreen('rings')}
              onRopes={() => setCurrentScreen('ropes')}
              onCustom={handleGoToSelection}
            />
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'arrow' && (
          <motion.div key="arrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <ArrowScreen onBack={() => setCurrentScreen(arrowReturn)} />
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'traffic' && (
          <motion.div key="traffic" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <TrafficScreen onBack={() => setCurrentScreen(trafficReturn)} />
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'orbs' && (
          <motion.div key="orbs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <OrbScreen onBack={() => setCurrentScreen('modes')} />
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'rings' && (
          <motion.div key="rings" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <RingScreen onBack={() => setCurrentScreen('modes')} />
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'ropes' && (
          <motion.div key="ropes" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <RopeScreen onBack={() => setCurrentScreen('modes')} />
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'puzzles' && (
          <motion.div key="puzzles" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.22 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <PuzzlesScreen
              onBack={() => setCurrentScreen('modes')}
              onSelectPuzzle={(puzzle) => {
                useGameStore.getState().startPuzzle(puzzle);
                setCurrentScreen('game');
              }}
            />
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'game' && (
          <motion.div key="game" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <GameScreen onHome={handleHome} />
            {isGameOver && (
              <GameOverScreen
                onRestart={handleRestart}
                onHome={() => {
                  resetGame();
                  handleHome();
                }}
              />
            )}
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'settings' && (
          <motion.div key="settings" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.22 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <SettingsScreen onBack={handleHome} />
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'leaderboard' && (
          <motion.div key="leaderboard" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.22 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <LeaderboardScreen onBack={handleHome} />
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'daily' && (
          <motion.div key="daily" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.22 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <DailyChallengeScreen onBack={handleHome} onStart={handleStartGame} />
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'quests' && (
          <motion.div key="quests" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} transition={{ duration: 0.22 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <QuestsScreen onBack={handleHome} />
          </motion.div>
        )}
        {!isSplashVisible && currentScreen === 'journey' && (
          <motion.div key="journey" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.22 }} className="absolute inset-0 screen-transition" style={{ background: '#0C0518', bottom: screenBottomPx }}>
            <JourneyScreen onBack={handleHome} onSelectLevel={handleStartJourneyLevel} />
          </motion.div>
        )}
      </AnimatePresence>


      {/* Dismissible Recommended Update Prompt */}
      {!isSplashVisible &&
        updateState?.mode === 'recommended' &&
        !dismissedRecommendedUpdate && (
          <div className="fixed inset-x-4 bottom-6 z-[9990] mx-auto max-w-md rounded-2xl bg-slate-900/95 border border-blue-500/40 p-4 shadow-2xl backdrop-blur-xl">
            <p className="text-sm font-black text-white">Update Available</p>
            <p className="text-xs text-slate-300 mt-1">
              {updateState.downloaded
                ? 'An update is downloaded and ready to install.'
                : 'A newer version of Block Master Puzzle is available on Google Play.'}
            </p>
            <div className="flex gap-2 mt-3 justify-end">
              <button
                type="button"
                onClick={() => setDismissedRecommendedUpdate(true)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
              >
                Later
              </button>
              <button
                type="button"
                onClick={() =>
                  updateState.downloaded
                    ? void completeFlexibleUpdate()
                    : void startFlexibleUpdate()
                }
                className="px-4 py-1.5 rounded-xl bg-blue-500 text-white text-xs font-black"
              >
                {updateState.downloaded ? 'Restart to Update' : 'Update'}
              </button>
            </div>
          </div>
        )}

      {/* Blocking Force Update Screen */}
      {!isSplashVisible && updateState?.mode === 'required' && (
        <div className="fixed inset-0 z-[9998] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-6">
          <div className="w-full max-w-sm rounded-[2rem] bg-slate-900 border border-slate-700 p-7 text-center shadow-2xl">
            <div className="text-5xl mb-4">🚀</div>
            <h2 className="text-2xl font-black text-white tracking-tight mb-2">Update Required</h2>
            <p className="text-sm text-slate-300 mb-6">
              Please update Block Master Puzzle to the latest version to continue playing.
            </p>
            <button
              type="button"
              onClick={() =>
                updateState.downloaded
                  ? void completeFlexibleUpdate()
                  : void startFlexibleUpdate()
              }
              className="w-full py-3.5 rounded-2xl bg-blue-500 hover:bg-blue-400 text-white font-black text-sm tracking-wide shadow-lg"
            >
              {updateState.downloaded ? 'RESTART TO INSTALL UPDATE' : 'UPDATE NOW'}
            </button>
          </div>
        </div>
      )}

      {/* Splash Screen — rendered on top of everything, screens are hidden until this exits */}
      <AnimatePresence>
        {isSplashVisible && (
          <motion.div
            key="splash"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden"
            style={{ background: '#0C0518' }}
          >
            <img
              src="/assets/bg/golden-palace.jpg"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none select-none"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: 'radial-gradient(circle at 50% 48%, rgba(12,5,24,0.22) 0%, rgba(12,5,24,0.62) 100%)' }}
            />
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: [0.6, 1.08, 1], opacity: 1 }}
              transition={{ duration: 0.9, times: [0, 0.7, 1], ease: "easeOut" }}
              className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl p-1.5 border-2 border-amber-400 shadow-[0_0_40px_rgba(245,196,67,0.45)] bg-[#0C0518] relative z-10 overflow-hidden"
            >
               <img src="/logo.jpg" alt="Logo" className="w-full h-full object-cover rounded-2xl" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="mt-7 text-center relative z-10"
            >
               <h1 className="text-3xl font-black tracking-[0.14em] mb-2 uppercase">
                 <span className="text-amber-300">BLOCK</span>
                 <span className="text-white">MASTER</span>
               </h1>
               <div className="w-16 h-1 bg-gradient-to-r from-amber-400 to-yellow-200 mx-auto rounded-full animate-pulse" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
