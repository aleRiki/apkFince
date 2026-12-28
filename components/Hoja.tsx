import { appTheme } from '@/constants/appTheme';
import { curva, movimientoReducido, useMovimientoReducido } from '@/constants/movimiento';
import React, { useEffect, useRef } from 'react';
import { Animated, Modal as ModalNativo, StyleSheet, View, type ModalProps } from 'react-native';

function Sube({ children }: { children: React.ReactNode }) {
  const paso = useRef(new Animated.Value(movimientoReducido() ? 0 : 1)).current;
  useEffect(() => {
    Animated.timing(paso, { toValue: 0, duration: 320, easing: curva, useNativeDriver: true }).start();
  }, [paso]);
  return <Animated.View style={[styles.hoja, { transform: [{ translateY: paso.interpolate({ inputRange: [0, 1], outputRange: [0, 420] }) }] }]}>{children}</Animated.View>;
}

/** Los formularios se abren igual en toda la app: el fondo se oscurece y la hoja sube. */
export function Modal({ children, ...props }: Omit<ModalProps, 'animationType' | 'transparent'>) {
  return (
    <ModalNativo {...props} transparent animationType={useMovimientoReducido() ? 'none' : 'fade'}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: appTheme.colors.velo }]} />
      <Sube>{children}</Sube>
    </ModalNativo>
  );
}

const styles = StyleSheet.create({ hoja: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' } });
