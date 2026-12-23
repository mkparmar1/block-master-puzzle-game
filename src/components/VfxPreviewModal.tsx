import React, { useState } from 'react';
import { X } from 'lucide-react';
import { CanvasVfxLayer, vfxPool } from './CanvasVfxLayer';
import { RowColSweepFx } from './BoardFx';
import { FloatingScoreText, NewRecordBanner, PlaceRipple } from './ParticleEffect';
import { animationDirector } from '../lib/animationDirector';
import { playEffectAudio } from '../lib/effectsRegistry';
import { useGameStore } from '../store/useGameStore';

interface VfxPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Development-only VFX Preview Lab.
 * Never mounted or exposed in production builds (gated by import.meta.env.DEV).
 */
export const VfxPreviewModal: React.FC<VfxPreviewModalProps> = ({ isOpen, onClose }) => {
  const { soundEnabled, soundVolume, hapticEnabled } = useGameStore();
  const [durationScale, setDurationScale] = useState(1);
  const [intensity, setIntensity] = useState(1);
  const [particleScale, setParticleScale] = useState(1);
  const [sweep, setSweep] = useState<{ rows: number[]; cols: number[] } | null>(null);
  const [scorePop, setScorePop] = useState<{ id: number; points: number } | null>(null);
  const [showRecord, setShowRecord] = useState(false);
  const [ripple, setRipple] = useState(false);

  if (!isOpen) return null;

  const applyTuning = (d: number, i: number, p: number) => {
    animationDirector.tuning = { durationScale: d, intensity: i, particleCountScale: p };
  };

  const previewRect = {
    left: window.innerWidth / 2 - 140,
    top: 150,
    width: 280,
    height: 280,
  };

  const triggerPlacement = () => {
    applyTuning(durationScale, intensity, particleScale);
    setRipple(false);
    setTimeout(() => setRipple(true), 10);
    setTimeout(() => setRipple(false), 320);
    animationDirector.playBlockPlaced(
      previewRect.left + 140,
      previewRect.top + 140,
      '#FFD740',
      soundEnabled,
      soundVolume,
      hapticEnabled
    );
  };

  const triggerClear = (rows: number[], cols: number[], points: number, combo = 1) => {
    applyTuning(durationScale, intensity, particleScale);
    setSweep({ rows, cols });
    setTimeout(() => setSweep(null), Math.round(450 * durationScale));
    setScorePop({ id: Date.now(), points });
    const isMulti = rows.length + cols.length >= 2;
    playEffectAudio(isMulti ? 'line_multi' : 'line_single', soundEnabled, soundVolume, combo);
    if (combo > 1) playEffectAudio('combo', soundEnabled, soundVolume, combo);
    const colors = ['#FF5252', '#448AFF', '#FFD740', '#69F0AE', '#E040FB'];
    const cells: { x: number; y: number; color: string }[] = [];
    const cellW = previewRect.width / 8;
    rows.forEach((r) => {
      for (let c = 0; c < 8; c++) {
        cells.push({
          x: previewRect.left + (c + 0.5) * cellW,
          y: previewRect.top + (r + 0.5) * cellW,
          color: colors[(r + c) % colors.length],
        });
      }
    });
    cols.forEach((c) => {
      for (let r = 0; r < 8; r++) {
        cells.push({
          x: previewRect.left + (c + 0.5) * cellW,
          y: previewRect.top + (r + 0.5) * cellW,
          color: colors[(r + c) % colors.length],
        });
      }
    });
    cells.forEach((cell) => {
      vfxPool.emitDissolve(cell.x, cell.y, cell.color, Math.max(2, Math.round(3 * particleScale)), durationScale);
      if (isMulti) {
        vfxPool.emitShatter(cell.x, cell.y, cell.color, Math.max(2, Math.round(4 * particleScale)), durationScale);
      }
    });
  };

  return (
    <div className="fixed inset-0 z-[220] bg-black/85 flex items-center justify-center p-4">
      <CanvasVfxLayer />
      {sweep && <RowColSweepFx rect={previewRect} size={8} rows={sweep.rows} cols={sweep.cols} />}
      <PlaceRipple show={ripple} x={previewRect.left + 140} y={previewRect.top + 140} color="#FFD740" />
      {scorePop && (
        <FloatingScoreText
          key={scorePop.id}
          points={scorePop.points}
          x={previewRect.left + 140}
          y={previewRect.top + 120}
          onDone={() => setScorePop(null)}
        />
      )}
      <NewRecordBanner show={showRecord} />

      <div className="aztlan-card-gold w-full max-w-md rounded-3xl p-5 space-y-4 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-amber-300">DEV VFX PREVIEW LAB</p>
            <p className="text-[11px] text-amber-100/70">Not included in production builds</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white"
            aria-label="Close VFX Lab"
          >
            <X size={16} />
          </button>
        </div>

        {/* Adjustable parameters */}
        <div className="space-y-2.5 text-xs text-amber-100">
          <label className="block">
            <span className="flex justify-between font-bold">
              <span>Duration Scale</span>
              <span>{durationScale.toFixed(2)}x</span>
            </span>
            <input type="range" min="0.5" max="2" step="0.1" value={durationScale} onChange={(e) => setDurationScale(Number(e.target.value))} className="w-full" />
          </label>
          <label className="block">
            <span className="flex justify-between font-bold">
              <span>Intensity</span>
              <span>{intensity.toFixed(2)}x</span>
            </span>
            <input type="range" min="0" max="2" step="0.1" value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} className="w-full" />
          </label>
          <label className="block">
            <span className="flex justify-between font-bold">
              <span>Particle Count Scale</span>
              <span>{particleScale.toFixed(2)}x</span>
            </span>
            <input type="range" min="0.5" max="2" step="0.1" value={particleScale} onChange={(e) => setParticleScale(Number(e.target.value))} className="w-full" />
          </label>
        </div>

        {/* Individual triggers */}
        <div className="grid grid-cols-2 gap-2 text-xs font-black">
          <button type="button" onClick={triggerPlacement} className="aztlan-card p-2.5 rounded-xl text-amber-200">
            Block Placement
          </button>
          <button type="button" onClick={() => triggerClear([3], [], 100)} className="aztlan-card p-2.5 rounded-xl text-cyan-200">
            Single Row Clear
          </button>
          <button type="button" onClick={() => triggerClear([], [4], 100)} className="aztlan-card p-2.5 rounded-xl text-sky-200">
            Single Col Clear
          </button>
          <button type="button" onClick={() => triggerClear([2, 5], [], 400, 2)} className="aztlan-card p-2.5 rounded-xl text-emerald-200">
            Double Clear + Shatter
          </button>
          <button type="button" onClick={() => triggerClear([1, 4], [3], 900, 3)} className="aztlan-card p-2.5 rounded-xl text-purple-200">
            Triple Clear + Combo
          </button>
          <button
            type="button"
            onClick={() => {
              setShowRecord(true);
              playEffectAudio('new_record', soundEnabled, soundVolume, 4);
              setTimeout(() => setShowRecord(false), 1400);
            }}
            className="aztlan-card p-2.5 rounded-xl text-yellow-300"
          >
            New Best Score
          </button>
          <button
            type="button"
            onClick={() => playEffectAudio('invalid', soundEnabled, soundVolume)}
            className="aztlan-card p-2.5 rounded-xl text-rose-300"
          >
            Invalid Placement
          </button>
          <button
            type="button"
            onClick={() => animationDirector.playGameOver(soundEnabled, soundVolume, hapticEnabled)}
            className="aztlan-card p-2.5 rounded-xl text-slate-300"
          >
            Game Over Cue
          </button>
        </div>
      </div>
    </div>
  );
};
