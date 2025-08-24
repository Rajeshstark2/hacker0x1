import React from 'react';
import { LockClosedIcon as Lock } from '@heroicons/react/24/outline';

// CubeIcon definition
const CubeIcon = ({ className = '', size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <g filter="url(#glow)">
      <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" stroke="#80FF00" strokeWidth="2" fill="#101c11"/>
      <path d="M12 22V12" stroke="#80FF00" strokeWidth="2"/>
      <path d="M21 7L12 12L3 7" stroke="#80FF00" strokeWidth="2"/>
    </g>
    <defs>
      <filter id="glow" x="-10" y="-10" width="44" height="44" filterUnits="userSpaceOnUse">
        <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#80FF00"/>
      </filter>
    </defs>
  </svg>
);

interface UnlockModalProps {
  open: boolean;
  onClose: () => void;
  onUnlock: () => void;
  name: string;
  cubeCost: number;
}

const UnlockModal: React.FC<UnlockModalProps> = ({ open, onClose, onUnlock, name, cubeCost }) => {
  if (!open) return null;
  return (
    // Overlay: fully transparent
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-lg" onClick={onClose}>
      {/* Modal Card: pure glassmorphism, no background color */}
      <div
        className="relative w-full max-w-md mx-auto p-8 rounded-xl flex flex-col items-center text-center border border-white/10  backdrop-blur-2xl transition-all duration-300"
        onClick={e => e.stopPropagation()}
      >
        <Lock className="mx-auto mb-2 h-8 w-8 text-[#80FF00]" fill="none" />
        <h2 className="text-2xl font-bold text-[#80FF00] mb-2">Unlock</h2>
        <div className="font-bold text-lg text-white mb-4">Module: {name}</div>
        <div className="text-md text-blue-200 mb-8">
          By clicking the Unlock button below, you will spend
          <span className="inline-flex items-center ml-2 px-2 py-1 rounded bg-[#232b39] text-[#80FF00] font-bold cursor-pointer transition-transform hover:scale-110 hover:shadow-[0_0_8px_#80FF00]" tabIndex={0}>
            <CubeIcon size={18} className="mr-1" />
            {cubeCost}
          </span>
          and gain access to this module.
        </div>
        <button
         className="w-full py-3 mt-2 rounded border-[#80FF00] bg-[#80FF00] text-black font-bold text-lg transition-all flex items-center justify-center gap-2 shadow-[0_0_8px_#80FF00]"
          onClick={onUnlock}
        >
          Unlock for {cubeCost}
          <CubeIcon size={20} />
        </button>
        <button
          className="absolute top-2 right-2 text-gray-400 hover:text-white text-xl font-bold bg-transparent border-none cursor-pointer"
          onClick={onClose}
          aria-label="Close"
        >
          ×
        </button>
      </div>
    </div>
  );
};

export default UnlockModal; 