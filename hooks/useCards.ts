import { api, mensajeDe } from '@/services/api';
import { Marca } from '@/lib/tarjeta';
import { useCallback, useEffect, useState } from 'react';

export interface Card {
  id: number;
  number: string;
  balance?: string;
  account: {
    id: number;
    name: string;
    type?: string;
  };
}

export const useCards = () => {
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCards = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.get('/api/v1/card');
      
      const cardsList = Array.isArray(data) ? data : (data.cards || []);
      setCards(cardsList);
      setError(null);
    } catch (err) {
      setError(mensajeDe(err, 'No se pudieron cargar los datos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  // El número completo no debe llegar aquí: ver `datosTarjeta`.
  const addCard = (cardData: { number: string; marca: Marca | null; account: number }) =>
    api.post('/api/v1/card', cardData).finally(() => { void fetchCards(); });

  return { cards, loading, error, addCard, refetch: fetchCards };
};
