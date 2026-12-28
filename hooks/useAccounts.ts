import { useAutoRefresh } from '@/hooks/useAutoRefresh';
import { monedaDe } from '@/lib/moneda';
import { api, mensajeDe } from '@/services/api';
import { useCallback, useEffect, useState } from 'react';

export interface Account {
  id: string;
  type: string;
  name: string;
  bank: string;
  balance: number;
  currency: string;
}

// Colors for different currencies
export const useAccounts = () => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAccounts = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.get('/api/v1/accounts');
      
      // Ensure data is an array, or extract it if nested
      const accountsList = Array.isArray(data) ? data : (data.accounts || []);
      
      // Transform backend data to match AccountCard interface
      const transformedAccounts: Account[] = accountsList.map((acc: any) => {
        return {
          id: String(acc.id),
          type: acc.type || 'ahorros',
          name: acc.name,
          bank: acc.bank?.name || 'Banco',
          balance: parseFloat(acc.balance) || 0,
          currency: monedaDe({ type: acc.type, name: `${acc.name} ${acc.address ?? ''}` }),
        };
      });
      
      setAccounts(transformedAccounts);
      setError(null);
    } catch (err) {
      setError(mensajeDe(err, 'No se pudieron cargar los datos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  useAutoRefresh(fetchAccounts, 30000);

  return { accounts, loading, error, refetch: fetchAccounts };
};
