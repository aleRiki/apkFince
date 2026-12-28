import { api, mensajeDe } from '@/services/api';
import { useCallback, useEffect, useState } from 'react';

export interface Bank {
  id: number;
  name: string;
  address: string;
}

export const useBanks = () => {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBanks = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.get('/api/v1/bank');
      
      const banksList = Array.isArray(data) ? data : (data.banks || []);
      setBanks(banksList);
      setError(null);
    } catch (err) {
      setError(mensajeDe(err, 'No se pudieron cargar los datos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBanks();
  }, [fetchBanks]);

  const addBank = (bankData: { name: string; address: string }) =>
    api.post('/api/v1/bank', bankData).finally(() => { void fetchBanks(); });

  return { banks, loading, error, addBank, refetch: fetchBanks };
};
