import React from 'react';
import { useCubes } from '../context/CubesContext';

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

const CubesDisplay: React.FC = () => {
  const { cubes, loading } = useCubes();
  return (
    <div className="flex items-center gap-2 font-mono text-green-400 text-lg">
      <CubeIcon size={20} />
      {loading ? <span>...</span> : <span>{cubes ?? 0}</span>}
    </div>
  );
};

export default CubesDisplay;
export { CubeIcon }; 