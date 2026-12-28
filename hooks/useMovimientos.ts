import { leerMovimientos, type Movimiento } from '@/lib/analisis';
import { api, mensajeDe } from '@/services/api';
import { useCallback, useEffect, useState } from 'react';

export function useMovimientos() {
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    try {
      setMovimientos(leerMovimientos(await api.get('/api/v1/transaction')));
      setError(null);
    } catch (err) {
      setError(mensajeDe(err, 'No se pudieron cargar los datos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refetch(); }, [refetch]);

  return { movimientos, loading, error, refetch };
}
