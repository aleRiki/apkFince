import { Text, TextInput } from '@/components/Texto';
import { appTheme } from '@/constants/appTheme';
import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View, type TextInputProps } from 'react-native';

const { colors } = appTheme;

/** Un campo con su nombre siempre a la vista, no solo mientras está vacío. */
export function Campo({ etiqueta, secreto, style, ...props }: TextInputProps & { etiqueta: string; secreto?: boolean }) {
  const [oculto, setOculto] = useState(true);
  const [activo, setActivo] = useState(false);
  return (
    <View style={styles.grupo}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <View style={[styles.caja, activo && styles.activa]}>
        <TextInput
          accessibilityLabel={etiqueta}
          placeholderTextColor={colors.textSecondary}
          {...props}
          style={[styles.entrada, style]}
          secureTextEntry={secreto && oculto}
          onFocus={(e) => { setActivo(true); props.onFocus?.(e); }}
          onBlur={(e) => { setActivo(false); props.onBlur?.(e); }}
        />
        {secreto ? (
          <TouchableOpacity onPress={() => setOculto(!oculto)} style={styles.ver} accessibilityRole="button" accessibilityLabel={`${oculto ? 'Ver' : 'Ocultar'} ${etiqueta.toLowerCase()}`}>
            <Text style={styles.verTexto}>{oculto ? 'Ver' : 'Ocultar'}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

/** Elegir una entre pocas. */
export function Opciones<T extends string | number>({ etiqueta, opciones, valor, onCambio }: { etiqueta: string; opciones: readonly (readonly [T, string])[]; valor: T; onCambio: (v: T) => void }) {
  return (
    <View style={styles.grupo}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <View style={styles.opciones}>
        {opciones.map(([id, nombre]) => (
          <TouchableOpacity key={id} onPress={() => onCambio(id)} accessibilityRole="radio" accessibilityState={{ checked: id === valor }} style={[styles.opcion, id === valor && styles.elegida]}>
            <Text style={[styles.opcionTexto, id === valor && { color: '#FFFFFF' }]}>{nombre}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 6 },
  etiqueta: { fontSize: 15, fontWeight: '600', color: colors.text },
  caja: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1.5, borderColor: colors.borde },
  activa: { borderColor: colors.primary },
  entrada: { flex: 1, minWidth: 0, minHeight: 50, paddingHorizontal: 14, fontSize: 16, color: colors.text },
  ver: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' },
  verTexto: { fontSize: 15, fontWeight: '600', color: colors.primary },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opcion: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 12, borderWidth: 1.5, borderColor: colors.borde, backgroundColor: '#FFFFFF' },
  elegida: { backgroundColor: colors.primary, borderColor: colors.primary },
  opcionTexto: { fontSize: 15, fontWeight: '600', color: colors.text },
});
