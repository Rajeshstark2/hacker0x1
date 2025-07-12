import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';

// CubeIcon SVG (copied from Premium.tsx for consistency)
const CubeIcon = ({ className = '', size = 32 }) => (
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

function useQuery() {
  return new URLSearchParams(useLocation().search);
}

const PurchaseCubesSuccess: React.FC = () => {
  const query = useQuery();
  const orderId = query.get('order_id');
  const amount = query.get('amount');
  const packageName = query.get('packageName');
  const navigate = useNavigate();
  const { updateCubeBalance, fetchWithAuth } = useAuth();

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [cubes, setCubes] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const verify = async () => {
      if (!orderId) {
        setError('Missing order ID.');
        setLoading(false);
        return;
      }
      try {
        const res = await fetchWithAuth(`/api/cubes/verify-order?order_id=${orderId}&amount=${amount || ''}&packageName=${packageName || ''}`);
        const data = await res.json();
        if (data.success) {
          setSuccess(true);
          setCubes(data.cubes);
          updateCubeBalance(data.cubes);
        } else {
          setError('Payment not successful. Status: ' + (data.status || 'Unknown'));
        }
      } catch (err) {
        setError('Error verifying payment.');
      } finally {
        setLoading(false);
      }
    };
    verify();
    // eslint-disable-next-line
  }, [orderId, amount, packageName]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center pt-20">
      <div className="max-w-lg w-full mx-auto p-8 rounded-xl glass-card border border-primary/20 text-center">
        {loading ? (
          <>
            <div className="text-2xl text-primary mb-4">Verifying your payment...</div>
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          </>
        ) : error ? (
          <>
            <div className="text-2xl text-red-400 mb-4">Payment Failed</div>
            <div className="text-muted-foreground mb-4">{error}</div>
            <Button onClick={() => navigate('/premium')} className="bg-primary hover:bg-primary/90">Try Again</Button>
          </>
        ) : success ? (
          <>
            <div className="flex flex-col items-center mb-6">
              <CubeIcon size={48} />
              <div className="text-3xl font-bold text-primary mt-4 mb-2">Payment Successful!</div>
              <div className="text-lg text-muted-foreground mb-2">You have received</div>
              <div className="flex items-center justify-center gap-2 text-4xl font-bold text-[#80FF00] mb-4">
                <CubeIcon size={32} />
                {amount}
                <span className="text-lg font-normal ml-2">Cubes</span>
              </div>
              {packageName && <div className="text-md text-muted-foreground mb-2">({packageName})</div>}
              {typeof cubes === 'number' && (
                <div className="text-md text-primary mb-2">Your new balance: <span className="font-mono">{cubes}</span> cubes</div>
              )}
            </div>
            <Button onClick={() => navigate('/dashboard')} className="w-full mb-2">Go to Dashboard</Button>
            <Button variant="outline" onClick={() => navigate('/premium')} className="w-full">Buy More Cubes</Button>
          </>
        ) : null}
      </div>
    </div>
  );
};

export default PurchaseCubesSuccess; 