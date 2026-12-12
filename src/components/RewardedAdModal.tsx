/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useBackHandler } from '../lib/backHandlers';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Sparkles, Video } from 'lucide-react';
import { IconCloseX3D, IconVideoAd3D } from '../assets/GameIconsPack';

interface RewardedAdModalProps {
  isOpen: boolean;
  title: string;
  subtitle: string;
  rewardLabel: string;
  busy?: boolean;
  onWatchAd: () => void;
  onDismiss: () => void;
}

export const RewardedAdModal: React.FC<RewardedAdModalProps> = ({
  isOpen,
  title,
  subtitle,
  rewardLabel,
  busy = false,
  onWatchAd,
  onDismiss,
}) => {
  useBackHandler(isOpen, onDismiss);
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[190] bg-black/80 backdrop-blur-md flex items-center justify-center p-5"
        >
          <motion.div
            initial={{ scale: 0.86, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 12 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
            className="aztlan-card-gold w-full max-w-sm rounded-[2.2rem] p-6 text-center relative overflow-hidden"
          >
            {/* Subtle tiny close icon */}
            <button
              type="button"
              onClick={onDismiss}
              disabled={busy}
              aria-label="Close reward prompt"
              className="absolute top-4 right-4 w-7 h-7 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-slate-400 hover:text-white disabled:opacity-40"
            >
              <IconCloseX3D size={22} />
            </button>

            {/* Animated Glowing Video / Spark Badge */}
            <div className="flex justify-center mb-4 mt-1">
              <motion.div
                animate={{ scale: [1, 1.09, 1], rotate: [0, -4, 4, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="w-20 h-20 rounded-full flex items-center justify-center relative"
                style={{
                  background: 'radial-gradient(circle, rgba(52,211,153,0.35) 0%, rgba(245,196,67,0.18) 70%)',
                  border: '2px solid #F5C443',
                  boxShadow: '0 0 32px rgba(52, 211, 153, 0.45)',
                }}
              >
                <Video size={34} className="text-amber-300 drop-shadow-[0_0_10px_rgba(245,196,67,0.8)]" />
                <span className="absolute -bottom-1.5 px-2.5 py-0.5 rounded-full bg-emerald-400 text-[#06281E] text-[9px] font-black uppercase tracking-wider shadow-md flex items-center gap-1">
                  <Sparkles size={9} />
                  FREE
                </span>
              </motion.div>
            </div>

            <h2 className="text-2xl font-black italic text-amber-300 tracking-tight uppercase mb-1.5">
              {title}
            </h2>
            <p className="text-xs font-semibold text-slate-300 leading-relaxed mb-5 px-2">
              {subtitle}
            </p>

            {/* HUGE Animated Highlighted Watch Ad Primary CTA */}
            <motion.button
              type="button"
              whileTap={!busy ? { scale: 0.96 } : {}}
              disabled={busy}
              onClick={onWatchAd}
              className="aztlan-watch-ad-btn w-full py-4.5 px-5 rounded-full font-black text-base tracking-wide uppercase flex items-center justify-center gap-3 mb-3 disabled:opacity-65"
            >
              <span className="w-8 h-8 rounded-full bg-[#06281E]/20 border border-[#06281E]/30 flex items-center justify-center flex-shrink-0">
                <IconVideoAd3D size={22} />
              </span>
              <span>{busy ? 'LOADING AD...' : rewardLabel}</span>
            </motion.button>

            {/* Small low-key secondary skip button */}
            <button
              type="button"
              onClick={onDismiss}
              disabled={busy}
              className="mt-1 px-4 py-1.5 rounded-full text-[11px] font-bold text-slate-400/75 hover:text-slate-200 transition-colors disabled:opacity-40"
            >
              No thanks, skip
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
