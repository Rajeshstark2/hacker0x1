import React from 'react';
import CubeTransactionHistory from '../components/CubeTransactionHistory';

const Billing: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#181f2a] pt-24 px-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-green-400 mb-8 text-center font-mono">Billing & Cube Transaction History</h1>
        <CubeTransactionHistory />
      </div>
    </div>
  );
};

export default Billing; 