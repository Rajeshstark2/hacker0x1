import React from 'react';
import CubeTransactionHistory from '../components/CubeTransactionHistory';

const Billing: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#1A1A1A] pt-24 px-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-cyber-green mb-8 text-center font-mono section-header">Billing & Cube Transaction History</h1>
        <CubeTransactionHistory />
      </div>
    </div>
  );
};

export default Billing; 