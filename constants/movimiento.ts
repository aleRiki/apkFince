import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, Easing } from 'react-native';

let reducido = false;
const oyentes = new Set<() => void>();
const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };

export const movimientoReducido = () => reducido;
export function alternarReducido(valor: boolean) {
  reducido = valor;
  oyentes.forEach((f) => f());
}
/** `true` si el teléfono pide reducir el movimiento. */
export const useMovimientoReducido = () => useSyncExternalStore(suscribir, movimientoReducido, movimientoReducido);

/** Lo llama la raíz de la app una vez. */
export function escucharMovimiento() {
  AccessibilityInfo.isReduceMotionEnabled().then(alternarReducido, () => {});
  const s = AccessibilityInfo.addEventListener('reduceMotionChanged', alternarReducido);
  return () => s.remove();
}

/** La misma curva que la web: arranca rápido y frena suave. */
export const curva = Easing.bezier(0.3, 0.7, 0.2, 1);
