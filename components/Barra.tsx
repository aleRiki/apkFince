import { useColorAnimado } from '@/components/Banda';
import { Text } from '@/components/Texto';
import { appTheme } from '@/constants/appTheme';
import { movimientoReducido } from '@/constants/movimiento';
import { enBarra, SECCIONES, seccionDe } from '@/constants/secciones';
import { Feather } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PESTANAS = Object.entries(SECCIONES).filter(([, s]) => !s.padre);

export function Barra({ state, navigation }: Pick<BottomTabBarProps, 'state' | 'navigation'>) {
  const ruta = state.routes[state.index].name;
  const marcada = enBarra(ruta);
  const indice = Math.max(0, PESTANAS.findIndex(([r]) => r === marcada));
  const [ancho, setAncho] = useState(0);
  const lugar = useRef(new Animated.Value(indice)).current;
  const margen = useSafeAreaInsets().bottom;
  const color = useColorAnimado(seccionDe(ruta).color);

  useEffect(() => {
    if (movimientoReducido()) lugar.setValue(indice);
    else Animated.spring(lugar, { toValue: indice, stiffness: 420, damping: 36, mass: 1, useNativeDriver: true }).start();
  }, [indice, lugar]);

  const ir = (nombre: string) => {
    const destino = state.routes.find((r) => r.name === nombre);
    const evento = navigation.emit({ type: 'tabPress', target: destino?.key ?? nombre, canPreventDefault: true });
    if (nombre !== ruta && !evento.defaultPrevented) navigation.navigate(nombre);
  };

  return (
    <View style={[styles.barra, { paddingBottom: Math.max(8, margen) }]}>
      <View style={styles.centro} accessibilityRole="tablist" onLayout={(e) => setAncho(e.nativeEvent.layout.width / PESTANAS.length)}>
        {ancho > 0 && (
          <Animated.View style={[styles.marca, { width: ancho, transform: [{ translateX: Animated.multiply(lugar, ancho) }] }]}>
            <Animated.View style={[styles.relleno, { backgroundColor: color }]} />
          </Animated.View>
        )}
        {PESTANAS.map(([nombre, s]) => {
          const actual = nombre === marcada;
          const tinta = actual ? '#FFFFFF' : appTheme.colors.textSecondary;
          return (
            <Pressable key={nombre} accessibilityRole="tab" accessibilityLabel={s.nombre} accessibilityState={{ selected: actual }} style={styles.pestana} onPress={() => ir(nombre)}>
              <Feather name={s.icono!} size={22} color={tinta} />
              <Text style={[styles.nombre, { color: tinta }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>{s.nombre}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: { backgroundColor: '#FFFFFF', paddingTop: 8, paddingHorizontal: 8 },
  centro: { flexDirection: 'row', width: '100%', maxWidth: 680, alignSelf: 'center' },
  marca: { position: 'absolute', top: 0, bottom: 0, left: 0 },
  relleno: { flex: 1, borderRadius: 14 },
  pestana: { flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 3 },
  nombre: { fontSize: 13, fontWeight: '600' },
});
