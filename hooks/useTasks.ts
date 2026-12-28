import { api, mensajeDe } from '@/services/api';
import { useCallback, useEffect, useState } from 'react';

export interface Task {
  id: string;
  title: string;
  description: string;
  type: string;
  isCompleted: boolean;
  spentAmount: number;
  presupuesto: {
    id: number;
    name: string;
    presupuesto: number;
    card?: { id: number; number: string; balance: string };
  };
  createdAt?: string;
  users: any[];
}

export const useTasks = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get('/api/v1/taskt');
      setTasks(data);
    } catch (err) {
      setError(mensajeDe(err, 'No se pudieron cargar los datos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  // Si falla, lo cuenta quien llama. La lista se relee siempre: con la red cortada no se sabe si llegó a guardarse.
  const createTask = (title: string, type: string, presupuestoId: number, userIds: number[] = []) =>
    api.post('/api/v1/taskt', {
      title,
      description: type,
      type,
      presupuestoId,
      isCompleted: false,
      userIds
    }).finally(() => { void fetchTasks(); });

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return {
    tasks,
    loading,
    error,
    fetchTasks,
    createTask
  };
};
