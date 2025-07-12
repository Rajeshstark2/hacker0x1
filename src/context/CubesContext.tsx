import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface CubesContextType {
  cubes: number | null;
  refreshCubes: () => Promise<void>;
  loading: boolean;
}

const CubesContext = createContext<CubesContextType>({
  cubes: null,
  refreshCubes: async () => {},
  loading: false,
});

export const useCubes = () => useContext(CubesContext);

export const CubesProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [cubes, setCubes] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchCubes = async () => {
    setLoading(true);
    try {
      // Try to get auth context safely
      const authContext = (window as any).__AUTH_CONTEXT__;
      if (!authContext?.fetchWithAuth) {
        setCubes(0);
        setLoading(false);
        return;
      }

      const res = await authContext.fetchWithAuth('/api/cubes/user-cubes');
      const data = await res.json();
      setCubes(data.cubes || 0);
    } catch (error) {
      console.error('Error fetching cubes:', error);
      setCubes(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Set default state without trying to fetch
      setCubes(0);
      setLoading(false);
  }, []);

  return (
    <CubesContext.Provider value={{ cubes, refreshCubes: fetchCubes, loading }}>
      {children}
    </CubesContext.Provider>
  );
}; 