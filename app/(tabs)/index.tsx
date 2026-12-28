import { AvisoCarga } from '@/components/AvisoCarga';
import { useBanda } from '@/components/Banda';
import { Bloque, Boton, Cargando, Fila, Medidor, Pagina, Seccion, TarjetaBanco, Vacio } from '@/components/ui';
import { appTheme, formatCurrency } from '@/constants/appTheme';
import { useAccounts } from '@/hooks/useAccounts';
import { useBudgets } from '@/hooks/useBudgets';
import { useCards } from '@/hooks/useCards';
import { useMovimientos } from '@/hooks/useMovimientos';
import { nombreCategoria } from '@/lib/analisis';
import { cuando, formatear, porMoneda, saldos } from '@/lib/moneda';
import { usadoDe } from '@/lib/presupuesto';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

const EN: Record<string, string> = { EUR: 'en euros', USD: 'en dólares', CUP: 'en pesos cubanos' };

export default function HomeScreen() {
  const { accounts, loading: cargandoCuentas, error: errorCuentas, refetch: verCuentas } = useAccounts();
  const { cards, loading: cargandoTarjetas, error: errorTarjetas, refetch: verTarjetas } = useCards();
  const { budgets, loading: cargandoPlanes, error: errorPlanes, fetchBudgets } = useBudgets();
  const { movimientos, loading: cargandoMovimientos, error: errorMovimientos, refetch: verMovimientos } = useMovimientos();

  const refrescar = useCallback(
    () => Promise.all([verCuentas(), verTarjetas(), fetchBudgets(), verMovimientos()]),
    [verCuentas, verTarjetas, fetchBudgets, verMovimientos],
  );
  // En otra sección se puede haber gastado o ingresado.
  useFocusEffect(useCallback(() => { void refrescar(); }, [refrescar]));

  const porTipo = porMoneda(accounts);
  const esperando = cargandoCuentas && accounts.length === 0;
  useBanda('index', esperando || errorCuentas ? null : { rotulo: `Tienes ${EN[porTipo[0]?.[0] ?? 'EUR'] ?? ''}`.trim(), ...saldos(porTipo) });

  const aviso = errorCuentas ?? errorTarjetas ?? errorPlanes ?? errorMovimientos;
  const abiertos = budgets.filter((b) => usadoDe(b) < b.presupuesto);

  return (
    <Pagina alRefrescar={refrescar}>
      {aviso ? <AvisoCarga motivo={aviso} onReintentar={refrescar} /> : null}

      <Seccion titulo="Tus tarjetas" accion={<Boton compacto secundario titulo="Ver cuentas" onPress={() => router.navigate('/(tabs)/accounts')} />}>
        {cards.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tira} contentContainerStyle={styles.tiraDentro}>
            {cards.map((c) => <TarjetaBanco key={c.id} tarjeta={c} style={styles.tarjeta} />)}
          </ScrollView>
        ) : cargandoTarjetas ? <Cargando /> : errorTarjetas ? null : <Vacio>Aún no tienes tarjetas. Añade una desde Cuentas.</Vacio>}
      </Seccion>

      <Seccion titulo="Lo que te queda por gastar" accion={<Boton compacto secundario titulo="Ver planes" onPress={() => router.navigate('/(tabs)/budgets')} />}>
        {abiertos.length > 0 ? (
          <Bloque>
            {abiertos.slice(0, 4).map((b, i) => (
              <Fila key={b.id} primera={i === 0} titulo={b.name} valor={formatCurrency(b.presupuesto - usadoDe(b))}>
                <Medidor valor={usadoDe(b) / b.presupuesto} etiqueta={`Gastado de ${b.name}`} />
              </Fila>
            ))}
          </Bloque>
        ) : cargandoPlanes && budgets.length === 0 ? <Cargando /> : errorPlanes ? null
          : <Vacio>{budgets.length ? 'Ya has gastado todos tus presupuestos.' : 'Aún no tienes presupuestos. Crea uno desde Planes.'}</Vacio>}
      </Seccion>

      <Seccion titulo="Últimos movimientos">
        {movimientos.length > 0 ? (
          <Bloque>
            {movimientos.slice(0, 10).map((m, i) => (
              <Fila
                key={m.id}
                primera={i === 0}
                titulo={m.descripcion ?? nombreCategoria(m.categoria)}
                nota={[cuando(m.fecha), m.cuenta].filter(Boolean).join(', ')}
                valor={`${m.tipo === 'ingreso' ? '+' : '−'}${formatear(m.amount, m.moneda)}`}
                color={m.tipo === 'ingreso' ? appTheme.colors.ingreso : undefined}
              />
            ))}
          </Bloque>
        ) : cargandoMovimientos ? <Cargando /> : errorMovimientos ? null : <Vacio>Todavía no hay movimientos.</Vacio>}
      </Seccion>
    </Pagina>
  );
}

const styles = StyleSheet.create({
  tira: { marginHorizontal: -20 },
  tiraDentro: { paddingHorizontal: 20, gap: 12 },
  tarjeta: { width: 268 },
});
