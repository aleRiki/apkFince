import { Acceso, Enlace, ErrorAcceso } from '@/components/Acceso';
import { Campo } from '@/components/Campo';
import { Boton, Nota } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { useEnvio } from '@/hooks/useEnvio';
import { problemaClave, REGLAS_CLAVE } from '@/lib/clave';
import { router } from 'expo-router';
import React, { useState } from 'react';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const { enviando: loading, enviar } = useEnvio();
  const [error, setError] = useState('');
  const { register } = useAuth();

  const handleRegister = () => {
    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Por favor completa todos los campos');
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    const problema = problemaClave(password);
    if (problema) {
      setError(problema);
      return;
    }

    setError('');
    enviar(async () => {
      const result = await register(name.trim(), email.trim(), password);
      if (result.success) router.replace('/(tabs)');
      else setError(result.error || 'Error al crear la cuenta');
    });
  };

  // Se puede llegar aquí sin pasar por ninguna otra pantalla, y entonces no hay adónde volver.
  const volver = () => (router.canGoBack() ? router.back() : router.replace('/auth/login'));

  return (
    <Acceso titulo="Crea tu cuenta" tinte="#0046C7" onVolver={volver}>
      <Campo etiqueta="Nombre completo" testID="registro-nombre" value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" />
      <Campo etiqueta="Correo electrónico" testID="registro-correo" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Campo etiqueta="Contraseña" secreto testID="registro-clave" value={password} onChangeText={setPassword} autoCapitalize="none" autoComplete="new-password" />
      <Campo etiqueta="Repite la contraseña" secreto testID="registro-repetir" value={confirmPassword} onChangeText={setConfirmPassword} autoCapitalize="none" autoComplete="new-password" />
      <Nota>{REGLAS_CLAVE}</Nota>
      <ErrorAcceso>{error}</ErrorAcceso>
      <Boton titulo="Crear cuenta" testID="registro-enviar" ocupado={loading} onPress={handleRegister} />
      <Enlace pregunta="¿Ya tienes cuenta?" accion="Entra" onPress={() => router.replace('/auth/login')} />
    </Acceso>
  );
}
