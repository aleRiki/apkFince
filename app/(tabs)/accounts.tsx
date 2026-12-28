import AddAccountModal from '@/components/AddAccountModal';
import AddCardModal from '@/components/AddCardModal';
import { AvisoCarga } from '@/components/AvisoCarga';
import { useBanda } from '@/components/Banda';
import DepositModal from '@/components/DepositModal';
import { Bloque, Boton, Cargando, Fila, Pagina, Partes, Seccion, TarjetaBanco, Vacio } from '@/components/ui';
import { useAccounts } from '@/hooks/useAccounts';
import { useCards } from '@/hooks/useCards';
import { confirmar } from '@/lib/confirmar';
import { formatear, porMoneda, saldos } from '@/lib/moneda';
import { Marca } from '@/lib/tarjeta';
import { api, mensajeDe } from '@/services/api';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';

const VISTAS = [['cuentas', 'Cuentas'], ['tarjetas', 'Tarjetas']] as const;

export default function AccountsScreen() {
  const [vista, setVista] = useState<'cuentas' | 'tarjetas'>('cuentas');
  const [formulario, setFormulario] = useState<'cuenta' | 'tarjeta' | null>(null);
  const [ingresarEn, setIngresarEn] = useState<any>(null);
  const [ingresoVisible, setIngresoVisible] = useState(false);
  const { accounts, loading: cargandoCuentas, error: errorCuentas, refetch: refetchAccounts } = useAccounts();
  const { cards, loading: cargandoTarjetas, error: errorTarjetas, addCard, refetch: refetchCards } = useCards();

  const refrescar = useCallback(() => Promise.all([refetchCards(), refetchAccounts()]), [refetchCards, refetchAccounts]);
  // Un presupuesto o una tarea pueden haber cobrado de la tarjeta mientras se estaba en otra pantalla.
  useFocusEffect(useCallback(() => { void refrescar(); }, [refrescar]));

  useBanda('accounts', (cargandoCuentas && accounts.length === 0) || errorCuentas ? null : {
    rotulo: accounts.length === 1 ? 'Tienes en tu cuenta' : `Tienes en tus ${accounts.length} cuentas`, ...saldos(porMoneda(accounts)),
  });

  // Si algo falla, el error llega al formulario: lo explica y se queda abierto con lo escrito.
  const handleAddCard = async (tarjeta: { number: string; marca: Marca | null }, accountId: number) => {
    await addCard({ ...tarjeta, account: accountId });
  };

  const handleAddAccount = async (accountData: object) => {
    await api.post('/api/v1/accounts', accountData);
    void refetchAccounts();
    alert('Cuenta creada exitosamente');
  };

  const handleDeposit = async (depositData: object) => {
    await api.post('/api/v1/transaction', depositData);
    void refrescar();
    alert('Ingreso registrado exitosamente');
  };

  const borrarTarjeta = (tarjeta: any) =>
    confirmar('Eliminar tarjeta', `Vas a eliminar la tarjeta que termina en ${String(tarjeta.number).slice(-4)}.`, async () => {
      try {
        await api.delete(`/api/v1/card/${tarjeta.id}`);
        await refetchCards();
      } catch (error) {
        alert(mensajeDe(error, 'No se pudo eliminar la tarjeta'));
      }
    });

  return (
    <>
      <Pagina alRefrescar={refrescar}>
        <Partes opciones={VISTAS} valor={vista} onCambio={setVista} color="#0046C7" />

        {vista === 'cuentas' ? (
          <Seccion titulo="En cada banco" accion={<Boton compacto testID="nueva-cuenta" titulo="Añadir cuenta" color="#0046C7" onPress={() => setFormulario('cuenta')} />}>
            {errorCuentas ? <AvisoCarga motivo={errorCuentas} onReintentar={refrescar} /> : null}
            {accounts.length > 0 ? (
              <Bloque>
                {accounts.map((c, i) => <Fila key={c.id} primera={i === 0} titulo={c.name} nota={c.bank} valor={formatear(c.balance, c.currency)} />)}
              </Bloque>
            ) : cargandoCuentas ? <Cargando /> : errorCuentas ? null : <Vacio>Aún no tienes cuentas. Añade la primera para ver tu saldo.</Vacio>}
          </Seccion>
        ) : (
          <Seccion titulo="Pulsa una para ingresar" accion={<Boton compacto testID="nueva-tarjeta" titulo="Añadir tarjeta" color="#0046C7" onPress={() => setFormulario('tarjeta')} />}>
            {errorTarjetas ? <AvisoCarga motivo={errorTarjetas} onReintentar={refrescar} /> : null}
            {cards.length > 0 ? cards.map((c) => (
              <TarjetaBanco key={c.id} tarjeta={c} onPress={() => { setIngresarEn(c); setIngresoVisible(true); }} onBorrar={() => borrarTarjeta(c)} />
            )) : cargandoTarjetas ? <Cargando /> : errorTarjetas ? null : <Vacio>Aún no tienes tarjetas. Añade una y elige su cuenta.</Vacio>}
          </Seccion>
        )}
      </Pagina>

      <AddAccountModal visible={formulario === 'cuenta'} onClose={() => setFormulario(null)} onSubmit={handleAddAccount} />
      <AddCardModal visible={formulario === 'tarjeta'} onClose={() => setFormulario(null)} onSubmit={handleAddCard} />
      <DepositModal
        visible={ingresoVisible}
        onClose={() => setIngresoVisible(false)}
        onSubmit={handleDeposit}
        cardId={ingresarEn?.id || 0}
        cardName={ingresarEn ? `Tarjeta que termina en ${String(ingresarEn.number).slice(-4)}` : ''}
      />
    </>
  );
}
