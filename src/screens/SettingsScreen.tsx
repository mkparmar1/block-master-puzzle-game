/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Music, Volume2, VolumeX, Vibrate, RotateCcw, Info, Star, Volume1, Zap, Bug, ShieldCheck, Mail, ExternalLink, Grid, X, FileText } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import {
  AdsStateSnapshot,
  AppInfo,
  ConsentStatusSnapshot,
  HouseAdsStateSnapshot,
  forceDebugNotification,
  forceDebugReview,
  forceTestCrash,
  getAdsState,
  getAppInfo,
  getConsentStatus,
  getHouseAdsState,
  onAdsStateUpdated,
  onConsentStatusUpdated,
  onRemoteSwitchesUpdated,
  openRateAppWithVerification,
  openPrivacyPolicy,
  sendFeedback,
  setDebugUpdateMode,
  setForceHouseAds,
  setForceTestAds,
  showPrivacyOptionsForm,
} from '../lib/appServices';
import { HouseAdCard } from '../components/HouseAdCard';
import { useGameStore } from '../store/useGameStore';
import { RankBadgeShield } from '../assets/GameIconsPack';
import { usePlayerStore, getRankForXP, getNextRank, RANKS } from '../store/usePlayerStore';
import { AztlanBackdrop, TempleIconBtn, WoodBannerHeader } from '../components/AztlanBackdrop';
import { useBackHandler } from '../lib/backHandlers';
import { VfxPreviewModal } from '../components/VfxPreviewModal';

// Local utility for tailwind class merging
function cn(...classes: any[]) {
  return classes.filter(Boolean).filter(c => typeof c === 'string').join(' ');
}

interface SettingsScreenProps {
  onBack: () => void;
}

const SectionHeader: React.FC<{ icon: React.ReactNode; title: string }> = ({ icon, title }) => (
  <div className="flex items-center gap-2.5 mb-3">
    <span className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-300/90 flex items-center gap-1.5 whitespace-nowrap">
      {icon} {title}
    </span>
    <div className="h-px flex-1 bg-amber-400/25" />
  </div>
);

const ToggleRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  sublabel?: string;
  checked: boolean;
  onChange: () => void;
  color?: string;
}> = ({ icon, label, sublabel, checked, onChange, color = 'text-amber-300' }) => (
  <motion.div
    whileTap={{ scale: 0.98 }}
    className="aztlan-card-gold flex items-center justify-between p-4 rounded-2xl transition-all duration-300"
  >
    <div className="flex items-center gap-4">
      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center bg-amber-400/15 border border-amber-400/40 shadow-inner', color)}>
        {icon}
      </div>
      <div>
        <p className="font-bold text-white text-sm tracking-wide">{label}</p>
        {sublabel && <p className="text-xs text-amber-100/70 mt-0.5">{sublabel}</p>}
      </div>
    </div>
    <button
      onClick={onChange}
      className={cn(
        'px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider transition-all border',
        checked
          ? 'text-white border-emerald-200/70 shadow-[0_0_12px_rgba(34,197,94,0.45)]'
          : 'bg-[#120624] text-slate-400 border-white/15',
      )}
      style={
        checked
          ? { background: 'linear-gradient(180deg, #4ADE80 0%, #16A34A 100%)', boxShadow: '0 2px 0 #14532D' }
          : undefined
      }
    >
      {checked ? 'ON' : 'OFF'}
    </button>
  </motion.div>
);

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack }) => {
  const { soundEnabled, hapticEnabled, toggleSound, toggleHaptic, resetProgress, soundVolume, setSoundVolume, musicEnabled, toggleMusic, musicVolume, setMusicVolume } = useGameStore();
  const { xp, resetPlayer, highestLevel, rateBonusClaimed, claimRateBonus } = usePlayerStore();
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [consentStatus, setConsentStatus] = useState<ConsentStatusSnapshot | null>(null);
  const [adsState, setAdsState] = useState<AdsStateSnapshot | null>(null);
  const [houseAdsState, setHouseAdsState] = useState<HouseAdsStateSnapshot | null>(null);
  const [showMoreApps, setShowMoreApps] = useState(false);
  const [rateHint, setRateHint] = useState<string | null>(null);
  const [showVfxLab, setShowVfxLab] = useState(false);

  useEffect(() => {
    void getAppInfo().then(setAppInfo);
    void getConsentStatus().then(setConsentStatus);
    void getAdsState().then(setAdsState);
    void getHouseAdsState().then(setHouseAdsState);
    let removeConsentListener: (() => void) | undefined;
    let removeAdsListener: (() => void) | undefined;
    let removeSwitchesListener: (() => void) | undefined;
    void onConsentStatusUpdated(setConsentStatus).then((unsub) => {
      removeConsentListener = unsub;
    });
    void onAdsStateUpdated(setAdsState).then((unsub) => {
      removeAdsListener = unsub;
    });
    void onRemoteSwitchesUpdated(() => {
      void getHouseAdsState().then(setHouseAdsState);
    }).then((unsub) => {
      removeSwitchesListener = unsub;
    });
    return () => {
      removeConsentListener?.();
      removeAdsListener?.();
      removeSwitchesListener?.();
    };
  }, []);

  const rank = getRankForXP(xp);
  const nextRank = getNextRank(xp);
  useBackHandler(true, onBack);

  const handleReset = () => {
    if (showResetConfirm) {
      resetProgress();
      resetPlayer();
      setShowResetConfirm(false);
    } else {
      setShowResetConfirm(true);
      setTimeout(() => setShowResetConfirm(false), 8000);
    }
  };

  return (
    <AztlanBackdrop>
      <div className="screen-scroll safe-area-inset">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md mx-auto relative z-10 px-5 pt-5 pb-safe">

          {/* Header */}
          <WoodBannerHeader title="SETTINGS" onBack={onBack} />

        {/* Player Progression Card */}
        <div className="aztlan-card-gold relative p-5 rounded-3xl mb-8 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-purple-500/15 pointer-events-none" />
          
          <div className="flex items-center gap-4 mb-5 relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-[#120624] border border-amber-400/60 shadow-inner flex items-center justify-center relative">
              <RankBadgeShield size={44} level={highestLevel} />
              <div className="absolute inset-0 bg-amber-400/20 blur-xl rounded-full" />
            </div>
            <div>
              <p className="font-black text-2xl tracking-tight text-white drop-shadow-[0_2px_8px_rgba(245,196,67,0.35)]">{rank.title}</p>
              <div className="flex items-center gap-1.5 mt-1">
                <Star size={12} className="text-amber-300 fill-amber-300" />
                <p className="text-amber-300 font-bold text-xs tracking-wider">
                  LV.{highestLevel} · {xp.toLocaleString()} XP
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10">
             <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-amber-200/75 mb-2 px-1">
                <span>Progress</span>
                <span className="text-amber-300">
                  {nextRank ? `${(nextRank.minXP - xp).toLocaleString()} to next` : 'MAX RANK'}
                </span>
             </div>
            <div className="h-3.5 w-full bg-[#120624] rounded-full border border-amber-400/35 shadow-inner overflow-hidden relative">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: nextRank ? `${Math.min(100, ((xp - rank.minXP) / (nextRank.minXP - rank.minXP)) * 100)}%` : '100%' }}
                transition={{ duration: 1.5, ease: 'easeOut', delay: 0.2 }}
                className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-400 relative shadow-[0_0_12px_rgba(245,196,67,0.65)]"
              >
                <div className="absolute inset-0 w-full h-full" style={{
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)',
                  animation: 'glow-sweep 2.5s infinite ease-in-out'
                }} />
              </motion.div>
            </div>
          </div>
        </div>

        {/* Audio & Feel Section */}
        <div className="mb-8">
          <SectionHeader icon={<Volume2 size={12} />} title="Audio & Feel" />
          <div className="flex flex-col gap-3">
            <ToggleRow icon={soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />} label="Sound Effects"
              sublabel="Block place, clear, and UI sounds" checked={soundEnabled} onChange={toggleSound} color="text-amber-300" />
            
            <AnimatePresence>
              {soundEnabled && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="aztlan-card-gold flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 mt-1">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-amber-300 bg-amber-400/15 border border-amber-400/40 shadow-inner flex-shrink-0">
                      <Volume1 size={18} />
                    </div>
                    <div className="flex-1 pr-2">
                      <div className="flex justify-between items-center mb-2">
                         <p className="font-bold text-white text-sm tracking-wide">Volume</p>
                         <p className="text-xs font-black text-amber-300">{Math.round(soundVolume * 100)}%</p>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={soundVolume}
                        onChange={(e) => setSoundVolume(parseFloat(e.target.value))}
                        className="w-full h-1.5 rounded-full appearance-none cursor-pointer outline-none"
                        style={{ background: `linear-gradient(to right, #F59E0B ${soundVolume * 100}%, #120624 ${soundVolume * 100}%)`, accentColor: '#FDE047' }}
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <ToggleRow icon={<Music size={18} />} label="Background Music"
              sublabel="Relaxing Aztec temple soundtrack" checked={musicEnabled} onChange={toggleMusic} color="text-amber-300" />

            <AnimatePresence>
              {musicEnabled && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="aztlan-card-gold flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 mt-1">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-amber-300 bg-amber-400/15 border border-amber-400/40 shadow-inner flex-shrink-0">
                      <Music size={18} />
                    </div>
                    <div className="flex-1 pr-2">
                      <div className="flex justify-between items-center mb-2">
                        <p className="font-bold text-white text-sm tracking-wide">Music Volume</p>
                        <p className="text-xs font-black text-amber-300">{Math.round(musicVolume * 100)}%</p>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={musicVolume}
                        onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                        className="w-full h-1.5 rounded-full appearance-none cursor-pointer outline-none"
                        style={{ background: `linear-gradient(to right, #F59E0B ${musicVolume * 100}%, #120624 ${musicVolume * 100}%)`, accentColor: '#FDE047' }}
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <ToggleRow icon={<Vibrate size={18} />} label="Haptic Feedback"
              sublabel="Vibration on block place & clear" checked={hapticEnabled} onChange={toggleHaptic} color="text-emerald-300" />
          </div>
        </div>

        {/* Privacy Options (shown only when required by UMP) */}
        {consentStatus?.privacyOptionsRequired && (
          <div className="mb-8">
            <SectionHeader icon={<ShieldCheck size={12} />} title="Privacy" />
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => void showPrivacyOptionsForm().then(setConsentStatus)}
              className="aztlan-card-gold w-full flex items-center justify-between p-4 rounded-2xl transition-all duration-300"
            >
              <div className="flex items-center gap-4 text-left">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-400/15 border border-amber-400/40 shadow-inner text-amber-300">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <p className="font-bold text-white text-sm tracking-wide">Privacy options</p>
                  <p className="text-xs text-amber-100/70 mt-0.5">Manage ad and analytics consent</p>
                </div>
              </div>
              <span className="text-xs font-black text-amber-300">Manage</span>
            </motion.button>
          </div>
        )}

        {/* Support & Feedback Section */}
        <div className="mb-8">
          <SectionHeader icon={<Star size={12} />} title="Support" />
          <div className="flex flex-col gap-3">
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setRateHint(null);
                void openRateAppWithVerification((completed) => {
                  if (completed) {
                    claimRateBonus(50);
                  } else {
                    setRateHint('Complete your rating on Google Play, then return to claim +50 ★');
                    setTimeout(() => setRateHint(null), 4500);
                  }
                });
              }}
              className="aztlan-card-gold w-full flex items-center justify-between p-4 rounded-2xl transition-all duration-300 border border-amber-400/50"
            >
              <div className="flex items-center gap-4 text-left">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-400/20 border border-amber-400/60 shadow-inner text-amber-300">
                  <Star size={18} fill="currentColor" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-white text-sm tracking-wide">Rate &amp; Review</p>
                    <span className="text-[10px] tracking-tight text-amber-300">★★★★★</span>
                  </div>
                  <p className="text-xs text-amber-100/75 mt-0.5">
                    {rateHint ?? (rateBonusClaimed ? 'Thank you for supporting Block Master!' : 'Love the game? Leave a review on Google Play')}
                  </p>
                </div>
              </div>
              {rateBonusClaimed ? (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 flex-shrink-0">
                  Thank You ✓
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-gradient-to-r from-amber-400 to-orange-500 text-[#1A0B2E] shadow-md flex-shrink-0">
                  +50 ★
                </span>
              )}
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => void sendFeedback()}
              className="aztlan-card-gold w-full flex items-center justify-between p-4 rounded-2xl transition-all duration-300"
            >
              <div className="flex items-center gap-4 text-left">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-400/15 border border-amber-400/40 shadow-inner text-cyan-300">
                  <Mail size={18} />
                </div>
                <div>
                  <p className="font-bold text-white text-sm tracking-wide">Send feedback</p>
                  <p className="text-xs text-amber-100/70 mt-0.5">mkparmar.131@gmail.com</p>
                </div>
              </div>
              <ExternalLink size={16} className="text-amber-300/80" />
            </motion.button>

            {houseAdsState && houseAdsState.apps.length > 0 && (
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowMoreApps(true)}
                className="aztlan-card-gold w-full flex items-center justify-between p-4 rounded-2xl transition-all duration-300"
              >
                <div className="flex items-center gap-4 text-left">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-400/15 border border-amber-400/40 shadow-inner text-purple-300">
                    <Grid size={18} />
                  </div>
                  <div>
                    <p className="font-bold text-white text-sm tracking-wide">More apps</p>
                    <p className="text-xs text-amber-100/70 mt-0.5">
                      {houseAdsState.apps.map((a) => a.title).join(', ')}
                    </p>
                  </div>
                </div>
                <ExternalLink size={16} className="text-amber-300/80" />
              </motion.button>
            )}

            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => void openPrivacyPolicy()}
              className="aztlan-card-gold w-full flex items-center justify-between p-4 rounded-2xl transition-all duration-300"
            >
              <div className="flex items-center gap-4 text-left">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-400/15 border border-amber-400/40 shadow-inner text-emerald-300">
                  <FileText size={18} />
                </div>
                <div>
                  <p className="font-bold text-white text-sm tracking-wide">Privacy policy</p>
                  <p className="text-xs text-amber-100/70 mt-0.5">Data, ads &amp; consent disclosures</p>
                </div>
              </div>
              <ExternalLink size={16} className="text-amber-300/80" />
            </motion.button>
          </div>
        </div>

        {/* Data Section */}
        <div className="mb-8">
          <SectionHeader icon={<RotateCcw size={12} />} title="Reset Data" />
          <motion.button 
            whileTap={{ scale: 0.97 }} 
            onClick={handleReset}
            className={cn(
              'w-full p-4 rounded-2xl font-black tracking-wide text-sm transition-all',
              showResetConfirm
                ? 'game-btn-play text-white'
                : 'aztlan-card-gold text-rose-300'
            )}
          >
            {showResetConfirm ? '⚠️ Tap again to confirm reset' : 'RESET ALL PROGRESS'}
          </motion.button>
        </div>

        {/* Dev-only VFX Preview Lab (stripped in production builds) */}
        {import.meta.env.DEV && (
          <div className="mb-8">
            <button
              type="button"
              onClick={() => setShowVfxLab(true)}
              className="aztlan-card-gold w-full p-3.5 rounded-2xl font-black text-xs uppercase tracking-wider text-amber-300"
            >
              Open Dev VFX Preview Lab
            </button>
            <VfxPreviewModal isOpen={showVfxLab} onClose={() => setShowVfxLab(false)} />
          </div>
        )}

        {/* Debug-only tools (never visible in release builds) */}
        {appInfo?.isDebug && Capacitor.isNativePlatform() && (
          <div className="mb-8 flex flex-col gap-3">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-400 flex items-center gap-2 drop-shadow-md">
              <Bug size={12} /> Debug Tools
            </p>
            <ToggleRow
              icon={<Zap size={18} />}
              label="Force Test Ads"
              sublabel="Override Remote Config & caps with Google test ads"
              checked={Boolean(adsState?.forceTestAds)}
              onChange={() => void setForceTestAds(!adsState?.forceTestAds).then(setAdsState)}
              color="text-amber-400"
            />
            <ToggleRow
              icon={<Grid size={18} />}
              label="Force House Ads"
              sublabel="Show house ad card on Game Over in debug builds"
              checked={Boolean(houseAdsState?.forceHouseAds)}
              onChange={() =>
                void setForceHouseAds(!houseAdsState?.forceHouseAds).then(setHouseAdsState)
              }
              color="text-indigo-400"
            />
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => void forceDebugNotification()}
              className="w-full p-4 rounded-2xl border font-black tracking-wide text-sm transition-all backdrop-blur-md bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
            >
              TEST DAILY NOTIFICATION (DEBUG ONLY)
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => void forceDebugReview()}
              className="w-full p-4 rounded-2xl border font-black tracking-wide text-sm transition-all backdrop-blur-md bg-blue-500/15 border-blue-500/40 text-blue-300"
            >
              TEST IN-APP REVIEW (FAKE REVIEW MANAGER)
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => void setDebugUpdateMode('recommended')}
              className="w-full p-4 rounded-2xl border font-black tracking-wide text-sm transition-all backdrop-blur-md bg-indigo-500/15 border-indigo-500/40 text-indigo-300"
            >
              PREVIEW RECOMMENDED UPDATE PROMPT
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => void setDebugUpdateMode('required')}
              className="w-full p-4 rounded-2xl border font-black tracking-wide text-sm transition-all backdrop-blur-md bg-rose-500/15 border-rose-500/40 text-rose-300"
            >
              PREVIEW FORCE UPDATE SCREEN
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => void forceTestCrash()}
              className="w-full p-4 rounded-2xl border font-black tracking-wide text-sm transition-all backdrop-blur-md bg-amber-500/15 border-amber-500/40 text-amber-300"
            >
              FORCE TEST CRASH (DEBUG ONLY)
            </motion.button>
          </div>
        )}

        {/* About */}
        <div className="flex items-center justify-center gap-2 pt-2 opacity-50">
          <Info size={12} className="text-slate-300" />
          <p className="text-[10px] font-bold tracking-widest uppercase text-slate-300">
            {appInfo
              ? `Block Master v${appInfo.versionName} (${appInfo.versionCode})`
              : 'Block Master'}
          </p>
        </div>

      </motion.div>

      <AnimatePresence>
        {showMoreApps && houseAdsState && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-950/75 backdrop-blur-md"
            onClick={() => setShowMoreApps(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="aztlan-card-gold w-full max-w-md rounded-3xl p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-black text-amber-300 tracking-tight uppercase">More Apps</h2>
                <button
                  type="button"
                  onClick={() => setShowMoreApps(false)}
                  className="p-2 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-200"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="flex flex-col gap-3">
                {houseAdsState.apps.map((app) => (
                  <HouseAdCard key={app.package} item={app} placement="settings_more_apps" />
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </AztlanBackdrop>
  );
};

