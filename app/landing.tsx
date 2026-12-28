import { Text } from '@/components/Texto';
import { Boton } from '@/components/ui';
import { appTheme } from '@/constants/appTheme';
import { router } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PUEDES = [
  ['Ver cada moneda por separado', 'Euros, dólares y pesos, cada uno con su saldo.'],
  ['Repartir el gasto antes de hacerlo', 'Los presupuestos te dicen cuánto te queda.'],
  ['Lograr metas en familia', 'Todos ven cuánto falta y quién hace qué.'],
];

export default function LandingScreen() {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <ScrollView style={styles.todo} contentContainerStyle={styles.dentro}>
      <View style={[styles.banda, { paddingTop: top + 28 }]}>
        <View style={styles.centro}>
          <Text style={styles.nombre}>FinanceHom</Text>
          <Text style={styles.frase} accessibilityRole="header">Las cuentas de tu hogar, en un solo sitio.</Text>
        </View>
      </View>
      <View style={[styles.centro, styles.cuerpo, { paddingBottom: bottom + 24 }]}>
        {PUEDES.map(([que, como]) => (
          <View key={que}>
            <Text style={styles.que}>{que}</Text>
            <Text style={styles.como}>{como}</Text>
          </View>
        ))}
        <View style={styles.botones}>
          <Boton titulo="Iniciar Sesión" onPress={() => router.push('/auth/login')} />
          <Boton secundario titulo="Crear una cuenta" onPress={() => router.push('/auth/register')} />
        </View>
        <Text style={styles.autor}>Desarrollado por Alejandro Ricardo .R</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  todo: { flex: 1, backgroundColor: appTheme.colors.background },
  dentro: { flexGrow: 1 },
  banda: { flexGrow: 1, justifyContent: 'flex-end', minHeight: 300, backgroundColor: appTheme.colors.primary, paddingHorizontal: 24, paddingBottom: 32, borderBottomWidth: 6, borderBottomColor: appTheme.colors.sol },
  centro: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  nombre: { fontSize: 22, fontWeight: '700', color: '#FFFFFF', marginBottom: 20 },
  frase: { fontSize: 40, lineHeight: 46, fontWeight: '700', letterSpacing: -0.6, color: '#FFFFFF' },
  cuerpo: { padding: 24, gap: 18 },
  que: { fontSize: 17, lineHeight: 23, fontWeight: '600', color: appTheme.colors.text },
  como: { fontSize: 15, lineHeight: 21, color: appTheme.colors.textSecondary },
  botones: { gap: 12, marginTop: 8 },
  autor: { fontSize: 14, color: appTheme.colors.textSecondary, textAlign: 'center' },
});
