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

/** Small in-flow personal app banner shown only on the Home screen — opens Dot Widgets on Google Play */
export const DotWidgetsHomeBanner: React.FC = () => (
  <button
    type="button"
    onClick={() => void openHouseAd(DOT_WIDGETS_PACKAGE, 'home_banner')}
    aria-label="Get Dot Widgets on Google Play"
    className="w-full flex items-center gap-2.5 rounded-2xl px-2.5 py-1.5 text-left active:scale-[0.98] transition-transform"
    style={{
      background: 'linear-gradient(180deg, rgba(44,20,76,0.92) 0%, rgba(22,8,44,0.96) 100%)',
      border: '1.5px solid rgba(245,196,67,0.65)',
      boxShadow: '0 3px 0 #120524, 0 6px 14px rgba(0,0,0,0.45)',
    }}
  >
    <div className="w-8 h-8 rounded-xl bg-slate-900 border border-sky-400/70 flex items-center justify-center flex-shrink-0">
      <div className="grid grid-cols-3 gap-[2.5px]">
        {Array.from({ length: 9 }).map((_, idx) => (
          <span
            key={idx}
            className={`w-[3.5px] h-[3.5px] rounded-full ${idx % 2 === 0 ? 'bg-sky-300' : 'bg-white/75'}`}
          />
        ))}
      </div>
    </div>
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1.5">
        <span className="px-1 py-[1px] rounded bg-amber-400/20 border border-amber-300/40 text-[8px] font-black uppercase text-amber-200 leading-none">
          APP
        </span>
        <span className="text-xs font-black text-white truncate leading-tight">Dot Widgets</span>
      </div>
      <p className="text-[10px] font-semibold text-slate-300 truncate leading-tight mt-0.5">
        Clean minimalist widgets for your home screen
      </p>
    </div>
    <span
      className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider text-white flex-shrink-0"
      style={{
        background: 'linear-gradient(180deg, #38BDF8 0%, #2563EB 100%)',
        boxShadow: '0 2px 0 #1E3A8A',
      }}
    >
      GET
    </span>
  </button>
);
