import { appTheme } from '@/constants/appTheme';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/Texto';

/** Por qué falta algo en pantalla. Sin él, una lista vacía parece que no tiene nada. */
export function AvisoCarga({ motivo, onReintentar }: { motivo: string | null; onReintentar?: () => void }) {
  if (!motivo) return null;
  return (
    <View style={styles.caja} accessibilityRole="alert">
      <Text style={styles.texto}>{motivo}</Text>
      {onReintentar && (
        <TouchableOpacity onPress={onReintentar} accessibilityRole="button" style={styles.boton}>
          <Text style={styles.botonTexto}>Reintentar</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  caja: { borderWidth: 1, borderColor: appTheme.colors.error, borderRadius: 12, padding: 12, marginBottom: 16, gap: 8 },
  texto: { color: appTheme.colors.text, fontSize: 14, lineHeight: 20 },
  boton: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  botonTexto: { color: appTheme.colors.primary, fontSize: 14, fontWeight: '600' },
});
