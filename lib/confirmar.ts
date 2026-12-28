import { Alert, Platform } from 'react-native';

/** Pregunta antes de borrar. `Alert` no hace nada en la versión web, y allí el botón parecía roto. */
export function confirmar(titulo: string, detalle: string, si: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${titulo}\n\n${detalle}`)) si();
    return;
  }
  Alert.alert(titulo, detalle, [{ text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar', style: 'destructive', onPress: si }]);
}
