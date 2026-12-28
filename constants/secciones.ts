import type { Feather } from '@expo/vector-icons';
import type { Animated } from 'react-native';

export interface Seccion {
  nombre: string;
  color: string;
  icono?: keyof typeof Feather.glyphMap;
  /** La sección de la barra a la que pertenece y a la que se vuelve. */
  padre?: string;
}

/** Por nombre de ruta y en orden: de él sale el lado por el que entra cada una. */
export const SECCIONES: Record<string, Seccion> = {
  index: { nombre: 'Inicio', color: '#002A8F', icono: 'home' },
  accounts: { nombre: 'Cuentas', color: '#0046C7', icono: 'credit-card' },
  budgets: { nombre: 'Planes', color: '#002A8F', icono: 'target' },
  analytics: { nombre: 'Análisis', color: '#0072B1', icono: 'bar-chart-2' },
  tasacambio: { nombre: 'Tasas de cambio', color: '#0046C7', padre: 'analytics' },
  settings: { nombre: 'Ajustes', color: '#0B1F4D', icono: 'sliders' },
  sumbank: { nombre: 'Bancos', color: '#C8102E', padre: 'settings' },
};
export const seccionDe = (ruta: string) => SECCIONES[ruta] ?? SECCIONES.index;
/** La ruta que se marca en la barra. */
export const enBarra = (ruta: string) => SECCIONES[ruta]?.padre ?? ruta;

/** El color de la sección al 7 % sobre blanco. */
export const fondoDe = (hex: string) =>
  `#${[1, 3, 5].map((i) => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * 0.07).toString(16).padStart(2, '0')).join('')}`;

/** La que sale se apaga en la primera mitad y la que entra aparece en la segunda: nunca se leen dos a la vez. */
export const transicion = ({ current }: { current: { progress: Animated.Value } }) => ({
  sceneStyle: {
    opacity: current.progress.interpolate({ inputRange: [-1, -0.5, 0, 0.5, 1], outputRange: [0, 0, 1, 0, 0] }),
    transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-56, 0, 56] }) }],
  },
});

const PESTANAS = Object.keys(SECCIONES).filter((r) => !SECCIONES[r].padre);
/** La sección a un lado (-1 o 1). Desde Bancos o Tasas solo se vuelve. */
export function vecina(ruta: string, lado: 1 | -1): string | null {
  const { padre } = seccionDe(ruta);
  if (padre) return lado < 0 ? padre : null;
  return PESTANAS[PESTANAS.indexOf(ruta) + lado] ?? null;
}
