import { AvisoCarga } from '@/components/AvisoCarga';
import { useBanda } from '@/components/Banda';
import { Bloque, Cargando, Fila, Medidor, Nota, Pagina, Partes, Seccion, Vacio } from '@/components/ui';
import { Text } from '@/components/Texto';
import { appTheme, formatCurrency } from '@/constants/appTheme';
import { SECCIONES } from '@/constants/secciones';
import { useBudgets } from '@/hooks/useBudgets';
import { useGoals } from '@/hooks/useGoals';
import { useMovimientos } from '@/hooks/useMovimientos';
import { dentro, meses, nombrePeriodo, porCategoria, rango, totales, type Periodo } from '@/lib/analisis';
import { formatear, porMoneda } from '@/lib/moneda';
import { usadoDe } from '@/lib/presupuesto';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

const { colors } = appTheme;
const TINTE = SECCIONES.analytics.color;
const PERIODOS = [['mes', 'Mes'], ['trimestre', 'Trimestre'], ['anio', 'Año']] as const;
const ALTO = 120;
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Lo que entró y salió en los seis últimos meses. Pulsar uno enseña sus cifras. */
function SeisMeses({ datos, moneda }: { datos: ReturnType<typeof meses>; moneda: string }) {
  const [elegido, setElegido] = useState(datos.length - 1);
  const tope = Math.max(...datos.flatMap((d) => [d.ingresos, d.gastos]), 1);
  const alto = (n: number) => (n > 0 ? Math.max(3, (n / tope) * ALTO) : 0);
  const d = datos[elegido];
  return (
    <Bloque style={styles.grafica}>
      <View>
        <Text style={styles.mes}>{mayuscula(d.nombre)}</Text>
        <View style={styles.leyenda}>
          <View style={styles.serie}><View style={[styles.punto, { backgroundColor: colors.barraIngreso }]} /><Text style={styles.cifra}>{`Entró ${formatear(d.ingresos, moneda)}`}</Text></View>
          <View style={styles.serie}><View style={[styles.punto, { backgroundColor: colors.gasto }]} /><Text style={styles.cifra}>{`Salió ${formatear(d.gastos, moneda)}`}</Text></View>
        </View>
      </View>
      <View style={styles.columnas}>
        {datos.map((m, i) => (
          <TouchableOpacity
            key={m.nombre}
            style={styles.columna}
            onPress={() => setElegido(i)}
            accessibilityRole="button"
            accessibilityState={{ selected: i === elegido }}
            accessibilityLabel={`${m.nombre}: entró ${formatear(m.ingresos, moneda)}, salió ${formatear(m.gastos, moneda)}`}
          >
            <View style={[styles.par, i !== elegido && { opacity: 0.55 }]}>
              <View style={[styles.barra, { height: alto(m.ingresos), backgroundColor: colors.barraIngreso }]} />
              <View style={[styles.barra, { height: alto(m.gastos), backgroundColor: colors.gasto }]} />
            </View>
            <Text style={[styles.pie, i === elegido && styles.pieElegido]}>{m.mes}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </Bloque>
  );
}

function Categorias({ lista, total, moneda, color }: { lista: [string, number][]; total: number; moneda: string; color: string }) {
  return (
    <Bloque>
      {lista.map(([nombre, importe], i) => (
        <Fila key={nombre} primera={i === 0} titulo={nombre} valor={formatear(importe, moneda)}>
          <Medidor valor={importe / total} etiqueta={`Parte de ${nombre}`} color={color} />
        </Fila>
      ))}
    </Bloque>
  );
}

export default function AnalyticsScreen() {
  const { movimientos, loading, error: errorMovimientos, refetch } = useMovimientos();
  const { budgets, error: errorPlanes, fetchBudgets } = useBudgets();
  const { goals, error: errorMetas, fetchGoals } = useGoals();
  const [periodo, setPeriodo] = useState<Periodo>('mes');
  const [fecha, setFecha] = useState(() => new Date());
  const [elegida, setElegida] = useState<string | null>(null);

  const refrescar = useCallback(() => Promise.all([refetch(), fetchBudgets(), fetchGoals()]), [refetch, fetchBudgets, fetchGoals]);
  useFocusEffect(useCallback(() => { void refrescar(); }, [refrescar]));

  // Cada moneda se mira aparte: sumarlas daría una cifra que no existe.
  const monedas = porMoneda(movimientos.map((m) => ({ currency: m.moneda, balance: 0 }))).map(([m]) => m);
  const moneda = elegida && monedas.includes(elegida) ? elegida : monedas[0] ?? 'EUR';
  const suyos = movimientos.filter((m) => m.moneda === moneda);
  const actual = rango(periodo, fecha);
  const lista = dentro(suyos, actual);
  const { ingresos, gastos } = totales(lista);
  const antes = totales(dentro(suyos, rango(periodo, fecha, -1)));
  const nombre = nombrePeriodo(periodo, actual.inicio);
  const queda = ingresos - gastos;
  const salidas = porCategoria(lista, 'gasto');
  const entradas = porCategoria(lista, 'ingreso');

  useBanda('analytics', loading || errorMovimientos ? null : {
    rotulo: queda < 0 ? `Gastado de más en ${nombre}` : `Ahorrado en ${nombre}`,
    cifra: formatear(Math.abs(queda), moneda),
    nota: `Entró ${formatear(ingresos, moneda)} y salió ${formatear(gastos, moneda)}`,
  });

  const comparado = (ahora: number, anterior: number) => {
    const d = ahora - anterior;
    return Math.abs(d) < 0.005 ? 'Igual que en el periodo anterior' : `${formatear(Math.abs(d), moneda)} ${d > 0 ? 'más' : 'menos'} que en el periodo anterior`;
  };
  const mayor = Math.max(ingresos, gastos, 1);
  const aviso = errorMovimientos ?? errorPlanes ?? errorMetas;
  const mover = (lado: 1 | -1) => setFecha(rango(periodo, fecha, lado).inicio);

  return (
    <Pagina alRefrescar={refrescar}>
      {aviso ? <AvisoCarga motivo={aviso} onReintentar={refrescar} /> : null}

      <View style={{ gap: 12 }}>
        {monedas.length > 1 ? <Partes opciones={monedas.map((m) => [m, m] as const)} valor={moneda} onCambio={setElegida} color={TINTE} /> : null}
        <Partes opciones={PERIODOS} valor={periodo} onCambio={setPeriodo} color={TINTE} />
        <View style={styles.fechas}>
          <TouchableOpacity style={styles.flecha} onPress={() => mover(-1)} accessibilityRole="button" accessibilityLabel="Periodo anterior"><Feather name="chevron-left" size={24} color={colors.text} /></TouchableOpacity>
          <Text style={styles.periodo}>{mayuscula(nombre)}</Text>
          <TouchableOpacity style={styles.flecha} onPress={() => mover(1)} accessibilityRole="button" accessibilityLabel="Periodo siguiente"><Feather name="chevron-right" size={24} color={colors.text} /></TouchableOpacity>
        </View>
      </View>

      {loading ? <Cargando /> : errorMovimientos ? null : (
        <>
          <Seccion titulo="Lo que entra y lo que sale">
            <Bloque>
              <Fila primera titulo="Entró" nota={comparado(ingresos, antes.ingresos)} valor={formatear(ingresos, moneda)}>
                <Medidor valor={ingresos / mayor} etiqueta="Lo que entró" color={colors.barraIngreso} />
              </Fila>
              <Fila titulo="Salió" nota={comparado(gastos, antes.gastos)} valor={formatear(gastos, moneda)}>
                <Medidor valor={gastos / mayor} etiqueta="Lo que salió" color={colors.gasto} />
              </Fila>
            </Bloque>
          </Seccion>

          <Seccion titulo="En qué se va">
            {salidas.length ? <Categorias lista={salidas} total={gastos} moneda={moneda} color={colors.gasto} /> : <Vacio>{`No hay gastos en ${nombre}.`}</Vacio>}
          </Seccion>

          {entradas.length ? <Seccion titulo="De dónde viene"><Categorias lista={entradas} total={ingresos} moneda={moneda} color={colors.barraIngreso} /></Seccion> : null}

          <Seccion titulo="Los seis últimos meses"><SeisMeses datos={meses(suyos)} moneda={moneda} /></Seccion>
        </>
      )}

      {budgets.length ? (
        <Seccion titulo="Cómo van tus presupuestos">
          <Bloque>
            {budgets.map((b, i) => (
              <Fila key={b.id} primera={i === 0} titulo={b.name} valor={formatCurrency(usadoDe(b))}>
                <Medidor valor={usadoDe(b) / b.presupuesto} etiqueta={`Gastado de ${b.name}`} color={usadoDe(b) > b.presupuesto ? colors.gasto : undefined} />
                <Nota>{`de ${formatCurrency(b.presupuesto)}`}</Nota>
              </Fila>
            ))}
          </Bloque>
        </Seccion>
      ) : null}

      {goals.length ? (
        <Seccion titulo="Cómo van tus metas">
          <Bloque>
            {goals.map((g, i) => (
              <Fila key={g.id} primera={i === 0} titulo={g.name} valor={`${g.progreso || 0}%`}>
                <Medidor valor={(g.progreso || 0) / 100} etiqueta={`Progreso de ${g.name}`} color={(g.progreso || 0) >= 100 ? colors.success : undefined} />
              </Fila>
            ))}
          </Bloque>
        </Seccion>
      ) : null}

      <Bloque>
        <Fila primera titulo="Tasas de cambio" nota="Cuánto vale hoy cada moneda" onPress={() => router.navigate('/(tabs)/tasacambio')} valor={<Feather name="chevron-right" size={22} color={colors.textSecondary} />} />
      </Bloque>
    </Pagina>
  );
}

const styles = StyleSheet.create({
  fechas: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  flecha: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  periodo: { flexShrink: 1, fontSize: 17, fontWeight: '600', color: colors.text, textAlign: 'center' },
  grafica: { padding: 16, gap: 18 },
  mes: { fontSize: 17, fontWeight: '600', color: colors.text },
  leyenda: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4, marginTop: 4 },
  serie: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  punto: { width: 10, height: 10, borderRadius: 5 },
  cifra: { fontSize: 14, color: colors.text },
  columnas: { flexDirection: 'row' },
  columna: { flex: 1, alignItems: 'center', gap: 8 },
  par: { height: ALTO, flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  barra: { width: 14, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  pie: { fontSize: 14, color: colors.textSecondary },
  pieElegido: { fontWeight: '700', color: colors.text },
});
