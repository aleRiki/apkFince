import {
  BricolageGrotesque_700Bold,
} from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { HankenGrotesk_400Regular } from '@expo-google-fonts/hanken-grotesk/400Regular';
import { HankenGrotesk_500Medium } from '@expo-google-fonts/hanken-grotesk/500Medium';
import { HankenGrotesk_600SemiBold } from '@expo-google-fonts/hanken-grotesk/600SemiBold';
import { HankenGrotesk_700Bold } from '@expo-google-fonts/hanken-grotesk/700Bold';
import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import 'react-native-reanimated';

import { appTheme } from '@/constants/appTheme';
import { escucharMovimiento, useMovimientoReducido } from '@/constants/movimiento';
import { AuthProvider } from '@/contexts/AuthContext';
import '@/i18n';

void SplashScreen.preventAutoHideAsync().catch(() => {});

const { colors } = appTheme;
const tema = { ...DefaultTheme, colors: { ...DefaultTheme.colors, primary: colors.primary, background: colors.background, card: colors.backgroundCard, text: colors.text, border: colors.linea } };

export default function RootLayout() {
  const [fuentes, falloFuentes] = useFonts({
    BricolageGrotesque_700Bold, HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold,
  });
  const lista = fuentes || !!falloFuentes;
  const reducido = useMovimientoReducido();

  useEffect(escucharMovimiento, []);
  useEffect(() => { if (lista) void SplashScreen.hideAsync().catch(() => {}); }, [lista]);

  // Sin las letras cargadas el texto cambiaría de forma a la vista. Si fallan, se sigue con las del teléfono.
  if (!lista) return null;

  return (
    <AuthProvider>
      <ThemeProvider value={tema}>
        <Stack screenOptions={{ headerShown: false, animation: reducido ? 'none' : 'slide_from_right', animationDuration: 300 }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="landing" options={{ animation: reducido ? 'none' : 'fade' }} />
          <Stack.Screen name="auth" />
          <Stack.Screen name="(tabs)" options={{ animation: reducido ? 'none' : 'fade' }} />
        </Stack>
        <StatusBar style="light" />
      </ThemeProvider>
    </AuthProvider>
  );
}
