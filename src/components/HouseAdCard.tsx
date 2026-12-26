import React, { useEffect, useState } from 'react';
import { HouseAdItem, openHouseAd, recordHouseAdShown } from '../lib/appServices';

interface HouseAdCardProps {
  item: HouseAdItem;
  placement: string;
}

const DotMatrixFallbackIcon: React.FC = () => (
  <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center flex-shrink-0">
    <div className="grid grid-cols-3 gap-1">
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`w-1.5 h-1.5 rounded-full ${idx % 2 === 0 ? 'bg-blue-400' : 'bg-slate-400'}`}
        />
      ))}
    </div>
  </div>
);

export const DOT_WIDGETS_PACKAGE = 'com.dotwidgets.pro';
export const DOT_WIDGETS_URL = 'https://play.google.com/store/apps/details?id=com.dotwidgets.pro&hl=en_IN';

export const HouseAdCard: React.FC<HouseAdCardProps> = ({ item, placement }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    void recordHouseAdShown(item.package, placement);
  }, [item.package, placement]);

  const handleOpen = () => {
    void openHouseAd(item.package || DOT_WIDGETS_PACKAGE, placement);
  };

  return (
    <button
      type="button"
      onClick={handleOpen}
      className="w-full p-2.5 rounded-2xl bg-slate-900/90 border border-amber-400/45 flex items-center gap-2.5 text-left active:scale-[0.98] transition-transform cursor-pointer"
    >
      {item.icon_url && !imgFailed ? (
        <img
          src={item.icon_url}
          alt={item.title}
          onError={() => setImgFailed(true)}
          className="w-10 h-10 rounded-xl object-cover flex-shrink-0 border border-white/15"
        />
      ) : (
        <DotMatrixFallbackIcon />
      )}

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-[8px] font-black uppercase tracking-wider text-amber-300">
            Our App
          </span>
          <p className="font-black text-white text-xs truncate">{item.title}</p>
        </div>
        {item.text && (
          <p className="text-[10px] text-slate-300 mt-0.5 line-clamp-1 leading-snug">{item.text}</p>
        )}
      </div>

      <span className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-sky-400 to-blue-600 text-white text-[11px] font-black tracking-wide flex-shrink-0 shadow">
        {item.cta || 'Install'}
      </span>
    </button>
  );
};

/** Compact floating Dot Widgets app icon button shown on screens — opens Google Play directly */
export const DotWidgetsPromoBadge: React.FC<{ placement: string; bottomOffsetPx?: number }> = ({
  placement,
  bottomOffsetPx = 0,
}) => (
  <button
    type="button"
    onClick={() => void openHouseAd(DOT_WIDGETS_PACKAGE, placement)}
    aria-label="Get Dot Widgets on Google Play"
    className="fixed right-2.5 z-[90] flex items-center gap-1.5 rounded-full pl-1 pr-2.5 py-1 active:scale-95 transition-transform"
    style={{
      bottom: `${Math.max(10, bottomOffsetPx + 10)}px`,
      background: 'linear-gradient(180deg, rgba(30,18,56,0.92) 0%, rgba(14,8,28,0.96) 100%)',
      border: '1.5px solid rgba(245,196,67,0.75)',
      boxShadow: '0 4px 14px rgba(0,0,0,0.55)',
    }}
  >
    <div className="w-6 h-6 rounded-full bg-slate-900 border border-sky-400/70 flex items-center justify-center flex-shrink-0">
      <div className="grid grid-cols-3 gap-[2px]">
        {Array.from({ length: 9 }).map((_, idx) => (
          <span
            key={idx}
            className={`w-[3px] h-[3px] rounded-full ${idx % 2 === 0 ? 'bg-sky-300' : 'bg-white/70'}`}
          />
        ))}
      </div>
    </div>
    <span className="text-[9px] font-black uppercase tracking-wider text-amber-200 leading-none">
      Dot Widgets
    </span>
  </button>
);
