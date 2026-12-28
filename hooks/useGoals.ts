import { api, mensajeDe } from '@/services/api';
import { Goal, GoalCreateData, GoalUpdateData } from '@/types/goal';
import { useCallback, useEffect, useState } from 'react';

export const useGoals = () => {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchGoals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get('/api/v1/metas');
      setGoals(data);
    } catch (err) {
      setError(mensajeDe(err, 'No se pudieron cargar los datos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  // Si falla, lo cuenta quien llama. La lista se relee siempre: con la red cortada no se sabe si llegó a guardarse.
  const createGoal = (goalData: GoalCreateData) =>
    api.post('/api/v1/metas', goalData).finally(() => { void fetchGoals(); });

  const updateGoal = (id: number, goalData: GoalUpdateData) =>
    api.patch(`/api/v1/metas/${id}`, goalData).finally(() => { void fetchGoals(); });

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  return {
    goals,
    loading,
    error,
    fetchGoals,
    createGoal,
    updateGoal
  };
};
