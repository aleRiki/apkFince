import { api, ApiError, mensajeDe } from '@/services/api';
import React, { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';

interface User {
  id: string;
  name: string;
  email: string;
  role?: string;
}

type Resultado = { success: boolean; error?: string };

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  /** Por qué se cerró la sesión, si no la cerró la persona. */
  aviso: string | null;
  login: (email: string, password: string) => Promise<Resultado>;
  register: (name: string, email: string, password: string) => Promise<Resultado>;
  cambiarClave: (actual: string, nueva: string) => Promise<Resultado>;
  logout: () => void;
  /** Actualiza los datos de quien tiene la sesión; de otra persona o sin sesión, no hace nada. */
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Datos de la persona que van dentro del token, o `null` si no se puede leer. */
function leerToken(token: unknown): User | null {
  try {
    const base64 = String(token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = atob(base64).split('').map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
    const { id, name, email, role } = JSON.parse(decodeURIComponent(bytes));
    return id ? { id: String(id), name: name || 'Usuario', email, role } : null;
  } catch {
    return null;
  }
}

/** Entrar o registrarse no mueve dinero: no hace falta el aviso de «comprueba si se guardó». */
const fallo = (error: unknown): Resultado => ({
  success: false,
  error: error instanceof ApiError && error.type === 'NETWORK' ? 'No hay conexión con el servidor. Inténtalo de nuevo.'
    : error instanceof ApiError && error.type === 'TIMEOUT' ? 'El servidor tarda demasiado en responder. Inténtalo de nuevo.'
    : mensajeDe(error, 'Algo ha fallado. Inténtalo de nuevo.'),
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // Cambia al entrar y al salir: una respuesta de antes ya no debe tocar la sesión.
  const turno = useRef(0);

  useEffect(() => api.alCaducar(() => {
    turno.current++;
    setUser(null);
    setAviso('Tu sesión ha caducado. Vuelve a entrar.');
  }), []);

  const login = async (email: string, password: string): Promise<Resultado> => {
    const mio = ++turno.current;
    try {
      const { token } = await api.post('/api/v1/auth/login', { email, password });
      if (mio !== turno.current) return { success: false };
      const persona = leerToken(token);
      if (!persona) return { success: false, error: 'El servidor no devolvió una sesión válida.' };
      api.setToken(token);
      setUser(persona);
      setAviso(null);
      return { success: true };
    } catch (error) {
      return fallo(error);
    }
  };

  const register = async (name: string, email: string, password: string): Promise<Resultado> => {
    try {
      await api.post('/api/v1/auth/register', { name, email, password });
    } catch (error) {
      return fallo(error);
    }
    // La API no abre sesión al registrar: hay que entrar.
    const entrada = await login(email, password);
    return entrada.success ? entrada : { success: false, error: `Tu cuenta está creada, pero no se pudo entrar. ${entrada.error}` };
  };

  const logout = () => {
    turno.current++;
    setUser(null);
    setAviso(null);
    api.setToken(null);
  };

  const cambiarClave = async (actual: string, nueva: string): Promise<Resultado> => {
    if (!user) return { success: false, error: 'Vuelve a entrar para cambiar la contraseña.' };
    const mio = turno.current;
    try {
      await api.patch(`/api/v1/users/${user.id}`, { password: nueva, passwordActual: actual });
    } catch (error) {
      return { success: false, error: mensajeDe(error, 'No se pudo cambiar la contraseña.') };
    }
    if (mio !== turno.current) return { success: true };
    // El cambio cierra todas las sesiones abiertas, también esta: se suelta ya para que
    // una petición de fondo con el token viejo no se tome por una sesión caducada.
    api.setToken(null);
    if (!(await login(user.email, nueva)).success && turno.current === mio + 1) {
      logout();
      setAviso('Contraseña cambiada. Entra con la nueva.');
    }
    return { success: true };
  };

  const updateUser = (datos: User) => setUser((actual) => (actual?.id === datos.id ? datos : actual));

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, aviso, login, register, cambiarClave, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
