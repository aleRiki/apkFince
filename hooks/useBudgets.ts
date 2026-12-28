import { api, mensajeDe } from '@/services/api';
import { Budget, BudgetCreateData, BudgetUpdateData } from '@/types/budget';
import { useCallback, useEffect, useState } from 'react';

export const useBudgets = () => {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBudgets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get('/api/v1/presupuesto');
      setBudgets(data);
    } catch (err) {
      setError(mensajeDe(err, 'No se pudieron cargar los datos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  // Si falla, lo cuenta quien llama. La lista se relee siempre: con la red cortada no se sabe si llegó a guardarse.
  const createBudget = (budgetData: BudgetCreateData) =>
    api.post('/api/v1/presupuesto', budgetData).finally(() => { void fetchBudgets(); });

  const updateBudget = (id: number, budgetData: BudgetUpdateData) =>
    api.patch(`/api/v1/presupuesto/${id}`, budgetData).finally(() => { void fetchBudgets(); });

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  return {
    budgets,
    loading,
    error,
    fetchBudgets,
    createBudget,
    updateBudget,
  };
};
