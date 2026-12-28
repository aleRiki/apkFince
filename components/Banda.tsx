import { Text } from '@/components/Texto';
import { appTheme } from '@/constants/appTheme';
import { curva, movimientoReducido } from '@/constants/movimiento';
import { SECCIONES, seccionDe } from '@/constants/secciones';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Contenido { rotulo: string; cifra: string; nota?: string }
const Publicar = createContext<(seccion: string, c: Contenido) => void>(() => {});
const Publicado = createContext<Record<string, Contenido>>({});

export function ProveedorBanda({ children }: { children: React.ReactNode }) {
  const [todo, setTodo] = useState<Record<string, Contenido>>({});
  const publicar = useMemo(() => (seccion: string, c: Contenido) => setTodo((t) => ({ ...t, [seccion]: c })), []);
  return <Publicar.Provider value={publicar}><Publicado.Provider value={todo}>{children}</Publicado.Provider></Publicar.Provider>;
}

/** La cifra de una pantalla en la cabecera común. Con `null` (cargando) se queda la que hubiera. */
export function useBanda(seccion: string, contenido: Contenido | null) {
  const publicar = useContext(Publicar);
  const { rotulo, cifra, nota } = contenido ?? {};
  useEffect(() => {
    if (rotulo !== undefined && cifra !== undefined) publicar(seccion, { rotulo, cifra, nota });
  }, [publicar, seccion, rotulo, cifra, nota]);
}

/** Pasa de un color a otro en vez de saltar. */
export function useColorAnimado(color: string) {
  const ref = useRef({ color, de: color, paso: new Animated.Value(1) });
  if (ref.current.color !== color) ref.current = { color, de: ref.current.color, paso: new Animated.Value(movimientoReducido() ? 1 : 0) };
  const { de, paso } = ref.current;
  useEffect(() => {
    Animated.timing(paso, { toValue: 1, duration: 450, easing: curva, useNativeDriver: false }).start();
  }, [paso]);
  return useMemo(() => paso.interpolate({ inputRange: [0, 1], outputRange: [de, color] }), [paso, de, color]);
}

/** Lo que cambia entra desde abajo; la primera vez aparece ya puesto. */
export function Cambia({ clave, children }: { clave: string; children: React.ReactNode }) {
  const paso = useRef(new Animated.Value(1)).current;
  const anterior = useRef(clave);
  useEffect(() => {
    if (anterior.current === clave) return;
    anterior.current = clave;
    if (movimientoReducido()) return;
    paso.setValue(0);
    Animated.timing(paso, { toValue: 1, duration: 320, easing: curva, useNativeDriver: true }).start();
  }, [clave, paso]);
  return <Animated.View style={{ opacity: paso, transform: [{ translateY: paso.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>{children}</Animated.View>;
}

export function Banda({ seccion }: { seccion: string }) {
  const { nombre, color, padre } = seccionDe(seccion);
  const contenido = useContext(Publicado)[seccion];
  const margen = useSafeAreaInsets().top;
  return (
    <Animated.View style={[styles.banda, { backgroundColor: useColorAnimado(color), paddingTop: margen + 12 }]}>
      <View style={styles.centro}>
        <View style={styles.titulo}>
          {padre ? (
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Volver a ${SECCIONES[padre].nombre}`} style={styles.volver} onPress={() => router.navigate(`/(tabs)/${padre}` as any)}>
              <Feather name="arrow-left" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          ) : null}
          <Text style={styles.nombre} accessibilityRole="header">{nombre}</Text>
        </View>
        <Cambia clave={seccion}>
          <View style={styles.principal} accessibilityLiveRegion="polite">
            <Text style={styles.rotulo}>{contenido?.rotulo ?? ' '}</Text>
            <Text style={styles.cifra} numberOfLines={1} adjustsFontSizeToFit>{contenido?.cifra ?? ' '}</Text>
            <Text style={styles.rotulo}>{contenido?.nota || ' '}</Text>
          </View>
        </Cambia>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banda: { paddingHorizontal: 20, paddingBottom: 18, borderBottomWidth: 6, borderBottomColor: appTheme.colors.sol },
  centro: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  titulo: { flexDirection: 'row', alignItems: 'center', minHeight: 32 },
  volver: { width: 44, height: 44, marginLeft: -10, marginVertical: -6, alignItems: 'center', justifyContent: 'center' },
  nombre: { fontSize: 17, fontWeight: '600', color: '#FFFFFF' },
  principal: { marginTop: 6 },
  rotulo: { fontSize: 15, lineHeight: 20, color: '#FFFFFF' },
  cifra: { fontSize: 38, lineHeight: 46, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.6 },
});
