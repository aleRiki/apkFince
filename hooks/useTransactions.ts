import { api, mensajeDe } from '@/services/api';
import { useEffect, useState } from 'react';

export interface Transaction {
  id: number;
  transactionType: 'deposit' | 'withdrawal';
  amount: number;
  description: string;
  cardId: number;
  card?: {
    id: number;
    number: string;
    account: {
      id: number;
      name: string;
    };
  };
  createdAt: string;
}

interface CreateTransactionData {
  transactionType: 'deposit' | 'withdrawal';
  amount: number;
  description: string;
  cardId: number;
}

export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const data = await api.get('/api/v1/transaction');
      setTransactions(data);
      setError(null);
    } catch (err) {
      setError(mensajeDe(err, 'No se pudieron cargar los datos.'));
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  const createTransaction = (transactionData: CreateTransactionData) =>
    api.post('/api/v1/transaction', transactionData).finally(() => { void fetchTransactions(); });

  useEffect(() => {
    fetchTransactions();
  }, []);

  return {
    transactions,
    loading,
    error,
    createTransaction,
    refetch: fetchTransactions,
  };
}
