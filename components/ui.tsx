import { Text } from '@/components/Texto';
import { appTheme } from '@/constants/appTheme';
import { curva, movimientoReducido, useMovimientoReducido } from '@/constants/movimiento';
import { formatear, monedaDe } from '@/lib/moneda';
import { NOMBRE_MARCA, type Marca } from '@/lib/tarjeta';
import { Feather } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View, type StyleProp, type ViewStyle } from 'react-native';

const { colors } = appTheme;

/** El cuerpo de una sección. En tableta no se estira de lado a lado. */
export function Pagina({ children, alRefrescar }: { children: React.ReactNode; alRefrescar?: () => Promise<unknown> }) {
  const [refrescando, setRefrescando] = useState(false);
  const refrescar = async () => { setRefrescando(true); await alRefrescar?.(); setRefrescando(false); };
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.pagina}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={alRefrescar ? <RefreshControl refreshing={refrescando} onRefresh={refrescar} tintColor={colors.primary} colors={[colors.primary]} /> : undefined}
    >
      {children}
    </ScrollView>
  );
}

export function Seccion({ titulo, accion, children }: { titulo?: string; accion?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={styles.seccion}>
      {titulo || accion ? (
        <View style={styles.cabecera}>
          {titulo ? <Text style={styles.titulo} accessibilityRole="header">{titulo}</Text> : null}
          {accion}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export const Bloque = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[styles.bloque, style]}>{children}</View>;

interface FilaProps {
  titulo: string;
  nota?: string;
  valor?: React.ReactNode;
  color?: string;
  primera?: boolean;
  onPress?: () => void;
  etiqueta?: string;
  testID?: string;
  children?: React.ReactNode;
}

/** Una línea de un bloque: qué es a la izquierda, cuánto a la derecha y, si hace falta, algo debajo. */
export function Fila({ titulo, nota, valor, color, primera, onPress, etiqueta, testID, children }: FilaProps) {
  const dentro = (
    <>
      <View style={styles.linea}>
        <View style={styles.izquierda}>
          <Text style={[styles.filaTitulo, color ? { color } : null]}>{titulo}</Text>
          {nota ? <Text style={styles.nota}>{nota}</Text> : null}
        </View>
        {typeof valor === 'string' ? <Text style={[styles.valor, color ? { color } : null]}>{valor}</Text> : valor}
      </View>
      {children ? <View style={styles.debajo}>{children}</View> : null}
    </>
  );
  const estilo = [styles.fila, !primera && styles.separada];
  return onPress
    ? <TouchableOpacity testID={testID} style={estilo} onPress={onPress} activeOpacity={0.6} accessibilityRole="button" accessibilityLabel={etiqueta}>{dentro}</TouchableOpacity>
    : <View testID={testID} style={estilo}>{dentro}</View>;
}

/** `valor` va de 0 a 1. Crece al aparecer y al cambiar. */
export function Medidor({ valor, etiqueta, color = colors.barra, alto = 10 }: { valor: number; etiqueta: string; color?: string; alto?: number }) {
  const meta = Math.min(1, Math.max(0, Number.isFinite(valor) ? valor : 0));
  const reducido = useMovimientoReducido();
  const paso = useRef(new Animated.Value(reducido ? meta : 0)).current;
  useEffect(() => {
    if (movimientoReducido()) paso.setValue(meta);
    else Animated.timing(paso, { toValue: meta, duration: 600, easing: curva, useNativeDriver: false }).start();
  }, [meta, paso]);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={etiqueta} accessibilityValue={{ min: 0, max: 100, now: Math.round(meta * 100) }} style={[styles.carril, { height: alto, borderRadius: alto / 2 }]}>
      <Animated.View testID="medidor-relleno" style={{ height: '100%', borderRadius: alto / 2, backgroundColor: color, width: paso.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
    </View>
  );
}

/** Las partes de una pantalla, con la marca que se desliza a la elegida. */
export function Partes<T extends string>({ opciones, valor, onCambio, color = colors.primary }: { opciones: readonly (readonly [T, string])[]; valor: T; onCambio: (v: T) => void; color?: string }) {
  const indice = Math.max(0, opciones.findIndex(([id]) => id === valor));
  const [ancho, setAncho] = useState(0);
  const lugar = useRef(new Animated.Value(indice)).current;
  useEffect(() => {
    if (movimientoReducido()) lugar.setValue(indice);
    else Animated.timing(lugar, { toValue: indice, duration: 280, easing: curva, useNativeDriver: true }).start();
  }, [indice, lugar]);
  return (
    <View style={styles.partes}>
      <View style={styles.partesFila} onLayout={(e) => setAncho(e.nativeEvent.layout.width / opciones.length)}>
        {ancho > 0 && <Animated.View style={[styles.partesMarca, { width: ancho, backgroundColor: color, transform: [{ translateX: Animated.multiply(lugar, ancho) }] }]} />}
        {opciones.map(([id, nombre]) => (
          <TouchableOpacity key={id} style={styles.parte} onPress={() => onCambio(id)} accessibilityRole="button" accessibilityState={{ selected: id === valor }}>
            <Text style={[styles.parteTexto, ancho > 0 && ancho < 100 && styles.parteEstrecha, id === valor && { color: '#FFFFFF' }]} numberOfLines={1}>{nombre}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export function Boton({ titulo, onPress, secundario, ocupado, testID, compacto, color = colors.primary }: { titulo: string; onPress: () => void; secundario?: boolean; ocupado?: boolean; testID?: string; compacto?: boolean; color?: string }) {
  return (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!ocupado, busy: !!ocupado }}
      disabled={ocupado}
      onPress={onPress}
      style={[styles.boton, compacto && styles.botonCompacto, secundario ? { borderWidth: 1.5, borderColor: colors.borde } : { backgroundColor: color }, ocupado && { opacity: 0.6 }]}
    >
      {ocupado ? <ActivityIndicator color={secundario ? color : '#FFFFFF'} /> : <Text style={[styles.botonTexto, compacto && { fontSize: 15 }, { color: secundario ? colors.text : '#FFFFFF' }]}>{titulo}</Text>}
    </TouchableOpacity>
  );
}

/** Letra pequeña bajo una fila o un medidor. */
export const Nota = ({ children }: { children: string }) => <Text style={styles.nota}>{children}</Text>;

/** Una lista sin nada que enseñar: por qué, o qué hacer. */
export const Vacio = ({ children }: { children: string }) => <Bloque style={{ padding: 20 }}><Text style={styles.vacio}>{children}</Text></Bloque>;
export const Cargando = () => <ActivityIndicator accessibilityLabel="Cargando" color={colors.primary} style={{ padding: 24 }} />;

export interface DatosTarjetaBanco { id: number; number: string; marca?: string | null; balance?: string | number; account?: { id: number; name: string; type?: string; balance?: string | number } }

function MarcaTarjeta({ marca }: { marca?: string | null }) {
  if (marca === 'mastercard') {
    return (
      <View accessible accessibilityLabel="Mastercard" style={{ flexDirection: 'row' }}>
        <View style={[styles.circulo, { backgroundColor: '#EB001B' }]} />
        <View style={[styles.circulo, { backgroundColor: '#F79E1B', marginLeft: -8 }]} />
      </View>
    );
  }
  const nombre = NOMBRE_MARCA[marca as Marca];
  return nombre ? <Text style={[styles.marcaTexto, marca === 'visa' && { fontSize: 20, fontStyle: 'italic' }]}>{marca === 'visa' ? 'VISA' : nombre}</Text> : null;
}

export function TarjetaBanco({ tarjeta, onPress, onBorrar, style }: { tarjeta: DatosTarjetaBanco; onPress?: () => void; onBorrar?: () => void; style?: StyleProp<ViewStyle> }) {
  const moneda = monedaDe(tarjeta.account);
  const final = String(tarjeta.number ?? '').slice(-4);
  return (
    <View style={style}>
      <TouchableOpacity
        testID={`tarjeta-${tarjeta.id}`}
        disabled={!onPress}
        onPress={onPress}
        activeOpacity={0.85}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityHint={onPress ? 'Registra un ingreso en esta tarjeta' : undefined}
        style={[styles.tarjeta, { backgroundColor: appTheme.tarjetas[moneda] ?? appTheme.tarjetas.OTRA }]}
      >
        <View style={styles.linea}>
          <Text style={[styles.tarjetaTexto, { flexShrink: 1 }]} numberOfLines={1}>{tarjeta.account?.name ?? 'Tarjeta'}</Text>
          <MarcaTarjeta marca={tarjeta.marca} />
        </View>
        <Text style={styles.tarjetaCifra} numberOfLines={1} adjustsFontSizeToFit>{formatear(Number(tarjeta.balance ?? tarjeta.account?.balance ?? 0), moneda)}</Text>
        <Text style={styles.tarjetaTexto}>{`Termina en ${final}`}</Text>
      </TouchableOpacity>
      {onBorrar ? (
        <TouchableOpacity onPress={onBorrar} style={styles.borrar} accessibilityRole="button" accessibilityLabel={`Eliminar la tarjeta que termina en ${final}`}>
          <Feather name="trash-2" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pagina: { padding: 20, paddingBottom: 32, gap: 26, width: '100%', maxWidth: 720, alignSelf: 'center' },
  seccion: { gap: 12 },
  cabecera: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titulo: { fontSize: 20, lineHeight: 26, fontWeight: '700', color: colors.text },
  bloque: { backgroundColor: colors.backgroundCard, borderRadius: 18, overflow: 'hidden' },
  fila: { minHeight: 64, paddingHorizontal: 16, paddingVertical: 12, justifyContent: 'center' },
  debajo: { marginTop: 10, gap: 6 },
  separada: { borderTopWidth: 1, borderTopColor: colors.linea },
  linea: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  izquierda: { flex: 1, minWidth: 0 },
  filaTitulo: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: colors.text },
  nota: { fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  valor: { fontSize: 17, fontWeight: '700', color: colors.text, textAlign: 'right' },
  carril: { backgroundColor: colors.carril, overflow: 'hidden' },
  partes: { backgroundColor: colors.backgroundCard, borderRadius: 14, padding: 4 },
  partesFila: { flexDirection: 'row' },
  partesMarca: { position: 'absolute', top: 0, bottom: 0, left: 0, borderRadius: 10 },
  parte: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  parteTexto: { fontSize: 15, fontWeight: '600', color: colors.text },
  parteEstrecha: { fontSize: 13 },
  boton: { minHeight: 52, borderRadius: 14, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  botonCompacto: { minHeight: 44, paddingHorizontal: 16, borderRadius: 12 },
  botonTexto: { fontSize: 16, fontWeight: '700' },
  vacio: { fontSize: 16, lineHeight: 23, color: colors.textSecondary },
  tarjeta: { minHeight: 164, borderRadius: 18, padding: 18, justifyContent: 'space-between' },
  tarjetaTexto: { fontSize: 16, color: '#FFFFFF' },
  tarjetaCifra: { fontSize: 28, lineHeight: 36, fontWeight: '700', color: '#FFFFFF' },
  marcaTexto: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
  circulo: { width: 24, height: 24, borderRadius: 12 },
  borrar: { position: 'absolute', right: 8, bottom: 6, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
