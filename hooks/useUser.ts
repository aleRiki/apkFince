import { useAuth } from '@/contexts/AuthContext';
import { api, mensajeDe } from '@/services/api';
import { useEffect, useState } from 'react';

interface UserData {
  id: number;
  name: string;
  email: string;
  role: string;
  deletedAt: string | null;
}

interface UpdateUserData {
  name?: string;
  email?: string;
  role?: string;
  /** La API la pide para cambiar el correo. */
  passwordActual?: string;
}

export const useUser = () => {
  const { user, updateUser } = useAuth();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchUserData = async () => {
    if (!user?.id) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await api.get(`/api/v1/users/${user.id}`);
      
      if (!data) {
        throw new Error('Empty response from server');
      }
      
      setUserData(data);
      // Update auth context with complete user data including role
      updateUser({
        id: data.id.toString(),
        name: data.name,
        email: data.email,
        role: data.role,
      });
    } catch (err) {
      setError(mensajeDe(err, 'No se pudieron cargar tus datos.'));
    } finally {
      setLoading(false);
    }
  };

  const updateUserData = async (updates: UpdateUserData) => {
    if (!user?.id) {
      throw new Error('No user ID available');
    }
    await api.patch(`/api/v1/users/${user.id}`, updates);
    await fetchUserData();
    return true;
  };

  useEffect(() => {
    fetchUserData();
  }, [user?.id]);

  return {
    userData,
    loading,
    error,
    refetch: fetchUserData,
    updateUserData,
  };
};
