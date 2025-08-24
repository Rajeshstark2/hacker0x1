import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';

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
  const [loading, setLoading] = useState(false);
  const { user, fetchWithAuth } = useAuth();

  const fetchCubes = async () => {
    if (!user || !fetchWithAuth) {
      setCubes(0);
      return;
    }

    setLoading(true);
    try {
      const res = await fetchWithAuth('/api/cubes/user-cubes');
      const data = await res.json();
      setCubes(data.cubes || 0);
    } catch (error) {
      console.error('Error fetching cubes:', error);
      // Fallback to user.cubes from AuthContext
      setCubes(user.cubes || 0);
    } finally {
      setLoading(false);
    }
  };

  // Sync with user data from AuthContext
  useEffect(() => {
    if (user) {
      setCubes(user.cubes || 0);
    } else {
      setCubes(0);
    }
  }, [user?.cubes]);

  // Initial fetch when user becomes available
  useEffect(() => {
    if (user && fetchWithAuth) {
      fetchCubes();
    }
  }, [user?._id]);

  return (
    <CubesContext.Provider value={{ cubes, refreshCubes: fetchCubes, loading }}>
      {children}
    </CubesContext.Provider>
  );
};