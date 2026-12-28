import { Acceso, Enlace, ErrorAcceso } from '@/components/Acceso';
import { Campo } from '@/components/Campo';
import { Boton } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { useEnvio } from '@/hooks/useEnvio';
import { router } from 'expo-router';
import React, { useState } from 'react';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { enviando: loading, enviar } = useEnvio();
  const [error, setError] = useState('');
  const { login, aviso } = useAuth();

  const handleLogin = () => {
    if (!email || !password) {
      setError('Por favor completa todos los campos');
      return;
    }
    setError('');
    enviar(async () => {
      const result = await login(email, password);
      if (result.success) router.replace('/(tabs)');
      else setError(result.error || 'Error al iniciar sesión');
    });
  };

  return (
    <Acceso titulo="Entra en tu cuenta" tinte="#002A8F">
      <Campo etiqueta="Correo electrónico" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Campo etiqueta="Contraseña" secreto value={password} onChangeText={setPassword} autoCapitalize="none" autoComplete="current-password" />
      <ErrorAcceso>{error || aviso}</ErrorAcceso>
      <Boton titulo="Iniciar Sesión" ocupado={loading} onPress={handleLogin} />
      <Enlace pregunta="¿No tienes cuenta?" accion="Crea una" onPress={() => router.push('/auth/register')} />
    </Acceso>
  );
}
