import { Text } from '@/components/Texto';
import { appTheme } from '@/constants/appTheme';
import { Feather } from '@expo/vector-icons';
import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Entrar y registrarse, con el mismo lenguaje que las secciones y que la web. */
export function Acceso({ titulo, tinte, onVolver, children }: { titulo: string; tinte: string; onVolver?: () => void; children: React.ReactNode }) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.todo}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingBottom: bottom + 24 }}>
        <View style={[styles.banda, { backgroundColor: tinte, paddingTop: top + 16 }]}>
          <View style={styles.centro}>
            <View style={styles.marca}>
              {onVolver ? (
                <TouchableOpacity onPress={onVolver} style={styles.volver} accessibilityRole="button" accessibilityLabel="Volver"><Feather name="arrow-left" size={24} color="#FFFFFF" /></TouchableOpacity>
              ) : null}
              <Text style={styles.nombre}>FinanceHom</Text>
            </View>
            <Text style={styles.frase}>Las cuentas de tu hogar, en un solo sitio.</Text>
          </View>
        </View>
        <View style={[styles.centro, styles.cuerpo]}>
          <Text style={styles.titulo} accessibilityRole="header">{titulo}</Text>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export const ErrorAcceso = ({ children }: { children?: string | null }) =>
  children ? <View style={styles.error}><Text style={styles.errorTexto} accessibilityRole="alert">{children}</Text></View> : null;

export const Enlace = ({ pregunta, accion, onPress }: { pregunta: string; accion: string; onPress: () => void }) => (
  <TouchableOpacity onPress={onPress} style={styles.enlace} accessibilityRole="link">
    <Text style={styles.pregunta}>{pregunta} <Text style={styles.accion}>{accion}</Text></Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  todo: { flex: 1, backgroundColor: appTheme.colors.background },
  banda: { paddingHorizontal: 24, paddingBottom: 28, borderBottomWidth: 6, borderBottomColor: appTheme.colors.sol },
  centro: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  marca: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  volver: { width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' },
  nombre: { fontSize: 22, fontWeight: '700', color: '#FFFFFF' },
  frase: { marginTop: 20, fontSize: 32, lineHeight: 38, fontWeight: '700', color: '#FFFFFF' },
  cuerpo: { padding: 24, gap: 18, maxWidth: 528 },
  titulo: { fontSize: 24, lineHeight: 30, fontWeight: '700', color: appTheme.colors.text },
  error: { borderRadius: 12, padding: 14, backgroundColor: appTheme.colors.suaveError },
  errorTexto: { fontSize: 15, lineHeight: 21, color: appTheme.colors.error },
  enlace: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  pregunta: { fontSize: 16, color: appTheme.colors.text, textAlign: 'center' },
  accion: { fontWeight: '700', color: appTheme.colors.primary },
});
