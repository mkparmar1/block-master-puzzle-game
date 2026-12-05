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

export const HouseAdCard: React.FC<HouseAdCardProps> = ({ item, placement }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    void recordHouseAdShown(item.package, placement);
  }, [item.package, placement]);

  return (
    <div className="w-full p-3 rounded-2xl bg-slate-800/80 border border-slate-700/70 flex items-center gap-3 text-left">
      {item.icon_url && !imgFailed ? (
        <img
          src={item.icon_url}
          alt={item.title}
          onError={() => setImgFailed(true)}
          className="w-10 h-10 rounded-xl object-cover flex-shrink-0 border border-white/10"
        />
      ) : (
        <DotMatrixFallbackIcon />
      )}

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded bg-slate-700 text-[9px] font-bold uppercase tracking-wider text-slate-300">
            More Apps
          </span>
          <p className="font-bold text-white text-xs truncate">{item.title}</p>
        </div>
        {item.text && (
          <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2 leading-snug">{item.text}</p>
        )}
      </div>

      <button
        type="button"
        onClick={() => void openHouseAd(item.package, placement)}
        className="px-3 py-1.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white text-xs font-black tracking-wide flex-shrink-0 transition-colors"
      >
        {item.cta || 'Install'}
      </button>
    </div>
  );
};
