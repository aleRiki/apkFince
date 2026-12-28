import { AboutModal } from '@/components/AboutModal';
import { AvisoCarga } from '@/components/AvisoCarga';
import { useBanda } from '@/components/Banda';
import CambiarClaveModal from '@/components/CambiarClaveModal';
import { EditProfileModal } from '@/components/EditProfileModal';
import { HelpSupportModal } from '@/components/HelpSupportModal';
import { Bloque, Boton, Fila, Pagina, Seccion } from '@/components/ui';
import { appTheme } from '@/constants/appTheme';
import { useAuth } from '@/contexts/AuthContext';
import { useUser } from '@/hooks/useUser';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

const Flecha = <Feather name="chevron-right" size={22} color={appTheme.colors.textSecondary} />;

export default function SettingsScreen() {
  const { user, logout, cambiarClave } = useAuth();
  const { userData, error, refetch, updateUserData } = useUser();
  const { t, i18n } = useTranslation();
  const [abierto, setAbierto] = useState<'perfil' | 'clave' | 'ayuda' | 'acerca' | null>(null);
  const cerrar = () => setAbierto(null);
  const nombre = userData?.name ?? user?.name;
  useBanda('settings', nombre ? { rotulo: 'Has entrado como', cifra: nombre, nota: userData?.email ?? user?.email ?? '' } : null);

  const handleCambiarClave = async (actual: string, nueva: string) => {
    const resultado = await cambiarClave(actual, nueva);
    if (resultado.success) alert('Contraseña cambiada');
    return resultado;
  };

  return (
    <>
      <Pagina alRefrescar={refetch}>
        {error ? <AvisoCarga motivo={error} onReintentar={refetch} /> : null}
        <Seccion titulo="Tu cuenta">
          <Bloque>
            {userData ? <Fila primera titulo="Editar perfil" nota="Nombre y correo" etiqueta="Editar perfil" onPress={() => setAbierto('perfil')} valor={Flecha} /> : null}
            <Fila primera={!userData} titulo="Cambiar contraseña" nota="Cierra la sesión en tus otros dispositivos" onPress={() => setAbierto('clave')} valor={Flecha} />
            <Fila titulo="Bancos" nota="Añade o quita bancos y cuentas" onPress={() => router.navigate('/(tabs)/sumbank')} valor={Flecha} />
          </Bloque>
        </Seccion>

        <Seccion titulo="La aplicación">
          <Bloque>
            <Fila primera titulo={t('settings.language')} nota={i18n.language === 'es' ? 'Pulsa para cambiar a inglés' : 'Press to switch to Spanish'} valor={i18n.language === 'es' ? 'Español' : 'English'} onPress={() => { void i18n.changeLanguage(i18n.language === 'es' ? 'en' : 'es'); }} />
            <Fila titulo={t('settings.help')} onPress={() => setAbierto('ayuda')} valor={Flecha} />
            <Fila titulo={t('settings.about')} nota={`${t('settings.version')} 1.0.0`} onPress={() => setAbierto('acerca')} valor={Flecha} />
          </Bloque>
        </Seccion>

        {/* Al salir, las pestañas llevan solas al acceso. */}
        <Boton secundario titulo="Cerrar sesión" onPress={() => { void logout(); }} />
      </Pagina>

      {userData && (
        <EditProfileModal visible={abierto === 'perfil'} onClose={cerrar} userData={{ name: userData.name, email: userData.email, role: userData.role }} onSave={updateUserData} />
      )}
      <CambiarClaveModal visible={abierto === 'clave'} onClose={cerrar} onCambiar={handleCambiarClave} />
      <HelpSupportModal visible={abierto === 'ayuda'} onClose={cerrar} />
      <AboutModal visible={abierto === 'acerca'} onClose={cerrar} />
    </>
  );
}
