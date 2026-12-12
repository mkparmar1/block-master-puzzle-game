import React from 'react';

export interface SpriteIconProps {
  size?: number;
  className?: string;
}

/* ============================================================================
 * 1. TOP HUD & CONTROLS (6)
 * ============================================================================ */
export const IconHome3D: React.FC<SpriteIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M5 15L16 5L27 15V26C27 27.1 26.1 28 25 28H7C5.9 28 5 27.1 5 26V15Z" fill="#FEF3C7" stroke="#92400E" strokeWidth="2" />
    <path d="M3 16L16 4L29 16" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="13" y="18" width="6" height="10" rx="1.5" fill="#F59E0B" stroke="#78350F" strokeWidth="1.5" />
  </svg>
);

export const IconPause3D: React.FC<SpriteIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <rect x="7" y="6" width="6.5" height="20" rx="3" fill="#FFFFFF" stroke="#991B1B" strokeWidth="1.8" />
    <rect x="18.5" y="6" width="6.5" height="20" rx="3" fill="#FFFFFF" stroke="#991B1B" strokeWidth="1.8" />
  </svg>
);

export const IconGear3D: React.FC<SpriteIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <circle cx="16" cy="16" r="9.5" fill="#FDE047" stroke="#92400E" strokeWidth="2" />
    <path d="M16 3.5V7.5M16 24.5V28.5M3.5 16H7.5M24.5 16H28.5M7.2 7.2L10 10M22 22L24.8 24.8M24.8 7.2L22 10M10 22L7.2 24.8" stroke="#FACC15" strokeWidth="3.2" strokeLinecap="round" />
    <circle cx="16" cy="16" r="4.2" fill="#1E1B4B" stroke="#FFFFFF" strokeWidth="1.5" />
  </svg>
);

export const IconSound3D: React.FC<SpriteIconProps & { muted?: boolean }> = ({ size = 22, muted = false, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M5 12H11L18 6V26L11 20H5V12Z" fill={muted ? '#94A3B8' : '#38BDF8'} stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
    {muted ? (
      <path d="M22 11L28 21M28 11L22 21" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
    ) : (
      <>
        <path d="M22 11.5C23.8 13.5 23.8 18.5 22 20.5" stroke="#BAE6FD" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M25.5 8.5C28.8 12.2 28.8 19.8 25.5 23.5" stroke="#7DD3FC" strokeWidth="2.4" strokeLinecap="round" />
      </>
    )}
  </svg>
);

export const IconRestart3D: React.FC<SpriteIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M25 16A9 9 0 1 1 22.3 9.6" stroke="#FACC15" strokeWidth="3.4" strokeLinecap="round" />
    <polygon points="26,5 27,13 19,11" fill="#FDE047" stroke="#92400E" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
);

export const IconUndo3D: React.FC<SpriteIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M9 12H20C23.8 12 26.5 14.7 26.5 18.5C26.5 22.3 23.8 25 20 25H13" stroke="#FB923C" strokeWidth="3.4" strokeLinecap="round" />
    <polygon points="4,12 12,6 12,18" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
);

/* ============================================================================
 * 2. CURRENCIES & STATS (5)
 * ============================================================================ */
export const IconCrown3D: React.FC<SpriteIconProps> = ({ size = 24, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M4 23L6 10L12.5 15.5L16 7L19.5 15.5L26 10L28 23H4Z" fill="#FACC15" stroke="#92400E" strokeWidth="2" strokeLinejoin="round" />
    <rect x="5" y="23" width="22" height="4" rx="1.5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.6" />
    <circle cx="16" cy="7" r="2" fill="#EF4444" />
  </svg>
);

export const IconTrophy3D: React.FC<SpriteIconProps> = ({ size = 24, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M9 6H23V14C23 18 20 21 16 21C12 21 9 18 9 14V6Z" fill="#FACC15" stroke="#92400E" strokeWidth="2" />
    <path d="M9 8H5C5 13 7 15 9 15M23 8H27C27 13 25 15 23 15" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
    <rect x="14" y="21" width="4" height="4" fill="#D97706" />
    <rect x="10" y="25" width="12" height="3.5" rx="1.5" fill="#B45309" />
  </svg>
);

export const IconStarCoin3D: React.FC<SpriteIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <circle cx="16" cy="16" r="13.5" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
    <circle cx="16" cy="15" r="10.2" fill="#FDE047" />
    <path d="M16 9L17.8 13L22 13.5L18.9 16.4L19.7 20.6L16 18.5L12.3 20.6L13.1 16.4L10 13.5L14.2 13L16 9Z" fill="#FFFBEB" />
  </svg>
);

export const IconBolt3D: React.FC<SpriteIconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <polygon points="18,3 7,18 15,18 13,29 25,14 17,14" fill="#FDE047" stroke="#92400E" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const IconXpShield3D: React.FC<SpriteIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M16 3L27 7.5V16C27 22.5 22.2 27.5 16 30C9.8 27.5 5 22.5 5 16V7.5L16 3Z" fill="#7C3AED" stroke="#FACC15" strokeWidth="2" />
    <text x="16" y="20" textAnchor="middle" fill="#FEF08A" fontSize="10" fontWeight="900">XP</text>
  </svg>
);

/* ============================================================================
 * 3. HOME BUTTONS & EVENTS (6)
 * ============================================================================ */
export const IconPlay3D: React.FC<SpriteIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <polygon points="8,5 27,16 8,27" fill="#FFFFFF" stroke="#7F1D1D" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const IconMap3D: React.FC<SpriteIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <polygon points="4,8 12,5 20,8 28,5 28,24 20,27 12,24 4,27" fill="#FDE68A" stroke="#92400E" strokeWidth="2" strokeLinejoin="round" />
    <path d="M12 5V24M20 8V27" stroke="#B45309" strokeWidth="1.6" />
    <circle cx="16" cy="15" r="2.8" fill="#EF4444" />
  </svg>
);

export const IconCalendar3D: React.FC<SpriteIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <rect x="5" y="7" width="22" height="20" rx="4" fill="#FFFBEB" stroke="#92400E" strokeWidth="2" />
    <rect x="5" y="7" width="22" height="6" rx="3" fill="#EF4444" />
    <path d="M16 15L17.6 18.2L21 18.7L18.5 21.1L19.1 24.5L16 22.9L12.9 24.5L13.5 21.1L11 18.7L14.4 18.2L16 15Z" fill="#F59E0B" />
  </svg>
);

export const IconGift3D: React.FC<SpriteIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <rect x="6" y="13" width="20" height="14" rx="3" fill="#F43F5E" stroke="#881337" strokeWidth="2" />
    <rect x="4.5" y="10" width="23" height="5" rx="2" fill="#FB7185" stroke="#881337" strokeWidth="1.8" />
    <rect x="14" y="10" width="4" height="17" fill="#FACC15" />
    <circle cx="13" cy="7.5" r="2.5" stroke="#FACC15" strokeWidth="2" />
    <circle cx="19" cy="7.5" r="2.5" stroke="#FACC15" strokeWidth="2" />
  </svg>
);

export const IconShop3D: React.FC<SpriteIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <rect x="5" y="13" width="22" height="14" rx="2.5" fill="#FDE68A" stroke="#92400E" strokeWidth="1.8" />
    <path d="M4 13L7 6H25L28 13H4Z" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1.8" strokeLinejoin="round" />
    <rect x="10" y="6" width="4" height="7" fill="#FFFFFF" />
    <rect x="18" y="6" width="4" height="7" fill="#FFFFFF" />
  </svg>
);

export const IconSpinWheel3D: React.FC<SpriteIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <circle cx="16" cy="16" r="12" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
    <path d="M16 16L16 4A12 12 0 0 1 28 16Z" fill="#EF4444" />
    <path d="M16 16L28 16A12 12 0 0 1 16 28Z" fill="#3B82F6" />
    <path d="M16 16L16 28A12 12 0 0 1 4 16Z" fill="#22C55E" />
    <path d="M16 16L4 16A12 12 0 0 1 16 4Z" fill="#FACC15" />
    <circle cx="16" cy="16" r="3.5" fill="#FFFBEB" stroke="#78350F" strokeWidth="1.6" />
  </svg>
);

/* ============================================================================
 * 4. MODAL & STATUS BADGES (7)
 * ============================================================================ */
export const IconCheck3D: React.FC<SpriteIconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <circle cx="16" cy="16" r="13" fill="#10B981" stroke="#064E3B" strokeWidth="2" />
    <polyline points="10,16.5 14.5,21 22.5,11.5" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconCloseX3D: React.FC<SpriteIconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <circle cx="16" cy="16" r="13" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2" />
    <path d="M11 11L21 21M21 11L11 21" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
  </svg>
);

export const IconLock3D: React.FC<SpriteIconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M10 14V10C10 6.7 12.7 4 16 4C19.3 4 22 6.7 22 10V14" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
    <rect x="7" y="13" width="18" height="14" rx="4" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
    <circle cx="16" cy="20" r="2.2" fill="#78350F" />
  </svg>
);

export const IconHintBulb3D: React.FC<SpriteIconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M16 4C10.5 4 7 8 7 12.5C7 15.8 9 18 11 20V23H21V20C23 18 25 15.8 25 12.5C25 8 21.5 4 16 4Z" fill="#FDE047" stroke="#92400E" strokeWidth="2" />
    <rect x="12" y="23" width="8" height="4" rx="1.5" fill="#94A3B8" stroke="#334155" strokeWidth="1.5" />
  </svg>
);

export const IconFlame3D: React.FC<SpriteIconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M16 3C16 3 25 11 25 19C25 24.5 21 28 16 28C11 28 7 24.5 7 19C7 14 10.5 10 12.5 8.5C12.5 11.5 14.5 13 14.5 13C14.5 13 13 8 16 3Z" fill="#F97316" stroke="#7C2D12" strokeWidth="2" strokeLinejoin="round" />
    <path d="M16 16C16 16 20 19.5 20 22.5C20 25 18 26.5 16 26.5C14 26.5 12 25 12 22.5C12 19.5 16 16 16 16Z" fill="#FEF08A" />
  </svg>
);

export const IconVideoAd3D: React.FC<SpriteIconProps> = ({ size = 22, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <rect x="4" y="7" width="24" height="18" rx="4" fill="#10B981" stroke="#064E3B" strokeWidth="2" />
    <polygon points="13,11 22,16 13,21" fill="#FFFFFF" />
  </svg>
);

export const IconShare3D: React.FC<SpriteIconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <line x1="10" y1="16" x2="22" y2="9" stroke="#93C5FD" strokeWidth="2.5" />
    <line x1="10" y1="16" x2="22" y2="23" stroke="#93C5FD" strokeWidth="2.5" />
    <circle cx="9" cy="16" r="4" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="1.8" />
    <circle cx="23" cy="8" r="4" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="1.8" />
    <circle cx="23" cy="24" r="4" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="1.8" />
  </svg>
);

/* ============================================================================
 * 5. 6 DISTINCT RANK BADGE SHIELDS (Novice -> Grandmaster)
 * ============================================================================ */
export const RankBadgeShield: React.FC<SpriteIconProps & { level?: number }> = ({
  size = 36,
  level = 1,
  className,
}) => {
  const tier =
    level >= 15
      ? { name: 'Grandmaster', outer: '#B91C1C', inner: '#FACC15', gem: '#FEF08A', wings: true }
      : level >= 10
      ? { name: 'Master', outer: '#7C3AED', inner: '#F59E0B', gem: '#FDE047', wings: true }
      : level >= 7
      ? { name: 'Pro', outer: '#1D4ED8', inner: '#38BDF8', gem: '#BAE6FD', wings: false }
      : level >= 4
      ? { name: 'Explorer', outer: '#047857', inner: '#34D399', gem: '#A7F3D0', wings: false }
      : level >= 2
      ? { name: 'Apprentice', outer: '#0F766E', inner: '#2DD4BF', gem: '#99F6E4', wings: false }
      : { name: 'Novice', outer: '#475569', inner: '#94A3B8', gem: '#E2E8F0', wings: false };

  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" className={className} aria-label={tier.name}>
      {tier.wings && (
        <>
          <path d="M6 16L13 13L11 22L5 20Z" fill="#FACC15" stroke="#92400E" strokeWidth="1.2" />
          <path d="M38 16L31 13L33 22L39 20Z" fill="#FACC15" stroke="#92400E" strokeWidth="1.2" />
        </>
      )}
      <path d="M22 4L35 9.5V20C35 28.8 29.2 35.5 22 39C14.8 35.5 9 28.8 9 20V9.5L22 4Z" fill={tier.outer} stroke="#FACC15" strokeWidth="2.2" />
      <path d="M22 7.5L32 11.8V20C32 26.8 27.6 32 22 35C16.4 32 12 26.8 12 20V11.8L22 7.5Z" fill={tier.inner} opacity="0.35" />
      <path d="M22 12L24.8 17.8L31 18.7L26.5 23L27.6 29.2L22 26.2L16.4 29.2L17.5 23L13 18.7L19.2 17.8L22 12Z" fill={tier.gem} stroke="#78350F" strokeWidth="1.3" />
    </svg>
  );
};
