import { Banda, ProveedorBanda, useColorAnimado } from '@/components/Banda';
import { Barra } from '@/components/Barra';
import { curva, useMovimientoReducido } from '@/constants/movimiento';
import { fondoDe, SECCIONES, seccionDe, transicion, vecina } from '@/constants/secciones';
import { useAuth } from '@/contexts/AuthContext';
import { Redirect, router, Tabs, useSegments } from 'expo-router';
import React, { useMemo } from 'react';
import { Animated, PanResponder, StyleSheet } from 'react-native';

const TRANSICION = { sceneStyleInterpolator: transicion, transitionSpec: { animation: 'timing' as const, config: { duration: 380, easing: curva } } };

function Secciones() {
  const seccion = (useSegments() as string[])[1] ?? 'index';
  const reducido = useMovimientoReducido();
  const fondo = useColorAnimado(fondoDe(seccionDe(seccion).color));

  // Deslizar el dedo pasa a la sección de al lado. Lo que ya se desliza solo (las tarjetas) se queda el gesto.
  const gesto = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 2.5,
    onPanResponderRelease: (_, g) => {
      const destino = Math.abs(g.dx) > 56 ? vecina(seccion, g.dx < 0 ? 1 : -1) : null;
      if (destino) router.navigate(`/(tabs)/${destino === 'index' ? '' : destino}` as any);
    },
  }), [seccion]);

  return (
    <Animated.View style={[styles.todo, { backgroundColor: fondo }]}>
      <Banda seccion={seccion} />
      <Animated.View style={styles.todo} {...gesto.panHandlers}>
        <Tabs
          tabBar={(props) => <Barra {...props} />}
          screenOptions={{ headerShown: false, sceneStyle: styles.escena, ...(reducido ? { animation: 'none' as const } : TRANSICION) }}
        >
          {Object.keys(SECCIONES).map((ruta) => <Tabs.Screen key={ruta} name={ruta} />)}
        </Tabs>
      </Animated.View>
    </Animated.View>
  );
}

export default function TabLayout() {
  const { isAuthenticated } = useAuth();
  // Vale para salir y para una sesión caducada: el acceso explica el motivo.
  if (!isAuthenticated) return <Redirect href='/auth/login' />;
  return <ProveedorBanda><Secciones /></ProveedorBanda>;
}

const styles = StyleSheet.create({
  todo: { flex: 1 },
  escena: { backgroundColor: 'transparent' },
});
