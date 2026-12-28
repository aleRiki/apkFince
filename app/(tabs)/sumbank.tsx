import { AvisoCarga } from '@/components/AvisoCarga';
import { useBanda } from '@/components/Banda';
import { Campo, Opciones } from '@/components/Campo';
import { Bloque, Boton, Cargando, Fila, Pagina, Seccion, Vacio } from '@/components/ui';
import { appTheme } from '@/constants/appTheme';
import { useAccounts } from '@/hooks/useAccounts';
import { useBanks } from '@/hooks/useBanks';
import { useEnvio } from '@/hooks/useEnvio';
import { confirmar } from '@/lib/confirmar';
import { AVISO_IMPORTE, leerImporte } from '@/lib/importe';
import { formatear } from '@/lib/moneda';
import { api, mensajeDe } from '@/services/api';
import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

const MONEDAS = [['USD', 'USD'], ['EUR', 'EUR'], ['CUP', 'CUP']] as const;
const TIPOS = [['personal', 'Personal'], ['familiar', 'Familiar']] as const;

const Borrar = ({ que, onPress }: { que: string; onPress: () => void }) => (
  <TouchableOpacity onPress={onPress} style={styles.borrar} accessibilityRole="button" accessibilityLabel={`Eliminar ${que}`}>
    <Feather name="trash-2" size={20} color={appTheme.colors.error} />
  </TouchableOpacity>
);

export default function BankManagementScreen() {
  const { banks, loading: banksLoading, error: banksError, addBank, refetch: refetchBanks } = useBanks();
  const { accounts, loading: accLoading, error: accError, refetch: refetchAccounts } = useAccounts();
  const [showBankForm, setShowBankForm] = useState(false);
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [newBank, setNewBank] = useState({ name: '', address: '' });
  const [newAccount, setNewAccount] = useState({ name: '', type: 'USD', balance: '0', typeAccount: 'personal', bankId: 0 });
  const { enviando: actionLoading, enviar } = useEnvio();

  useBanda('sumbank', banksError || accError || (banksLoading && !banks.length) ? null : {
    rotulo: 'Tu dinero está en', cifra: `${banks.length} ${banks.length === 1 ? 'banco' : 'bancos'}`, nota: `con ${accounts.length} ${accounts.length === 1 ? 'cuenta' : 'cuentas'}`,
  });

  const handleCreateBank = async () => {
    if (!newBank.name || !newBank.address) { alert('Completa todos los campos'); return; }
    await enviar(async () => {
      await addBank(newBank);
      setNewBank({ name: '', address: '' });
      setShowBankForm(false);
      alert('Banco creado correctamente');
    });
  };

  const handleCreateAccount = async () => {
    if (!newAccount.name || !newAccount.bankId) { alert('Completa todos los campos'); return; }
    const balance = leerImporte(newAccount.balance);
    if (balance === null) { alert(AVISO_IMPORTE); return; }
    await enviar(async () => {
      await api.post('/api/v1/accounts', {
        name: newAccount.name,
        type: newAccount.type,
        balance,
        typeAccount: newAccount.typeAccount,
        bankId: newAccount.bankId,
      });
      setNewAccount({ name: '', type: 'USD', balance: '0', typeAccount: 'personal', bankId: 0 });
      setShowAccountForm(false);
      void refetchAccounts();
      alert('Cuenta creada correctamente');
    });
  };

  const borrar = (que: string, detalle: string, ruta: string, releer: () => Promise<unknown>) =>
    confirmar(`Eliminar ${que}`, detalle, async () => {
      try {
        await api.delete(ruta);
        await releer();
      } catch (error) {
        alert(mensajeDe(error, 'No se pudo eliminar'));
      }
    });

  return (
    <Pagina alRefrescar={() => Promise.all([refetchBanks(), refetchAccounts()])}>
      <View style={styles.botones}>
        <Boton compacto secundario={!showBankForm} titulo="Nuevo Banco" onPress={() => { setShowBankForm(!showBankForm); setShowAccountForm(false); }} />
        <Boton compacto secundario={!showAccountForm} titulo="Nueva Cuenta" onPress={() => { setShowAccountForm(!showAccountForm); setShowBankForm(false); }} />
      </View>

      {showBankForm && (
        <Bloque style={styles.formulario}>
          <Campo etiqueta="Nombre del banco" value={newBank.name} onChangeText={(t) => setNewBank({ ...newBank, name: t })} />
          <Campo etiqueta="Dirección" value={newBank.address} onChangeText={(t) => setNewBank({ ...newBank, address: t })} />
          <Boton titulo="Crear Banco" ocupado={actionLoading} onPress={handleCreateBank} />
        </Bloque>
      )}

      {showAccountForm && (
        <Bloque style={styles.formulario}>
          <Campo etiqueta="Nombre de la cuenta" value={newAccount.name} onChangeText={(t) => setNewAccount({ ...newAccount, name: t })} />
          <Opciones etiqueta="Moneda" opciones={MONEDAS} valor={newAccount.type} onCambio={(type) => setNewAccount({ ...newAccount, type })} />
          <Campo etiqueta="Saldo" testID="banco-cuenta-saldo" keyboardType="decimal-pad" value={newAccount.balance} onChangeText={(t) => setNewAccount({ ...newAccount, balance: t })} />
          <Opciones etiqueta="Tipo" opciones={TIPOS} valor={newAccount.typeAccount} onCambio={(typeAccount) => setNewAccount({ ...newAccount, typeAccount })} />
          {banks.length ? <Opciones etiqueta="Banco" opciones={banks.map((b) => [b.id, b.name] as const)} valor={newAccount.bankId} onCambio={(bankId) => setNewAccount({ ...newAccount, bankId })} />
            : banksError ? null : <Vacio>Crea antes un banco para poder elegirlo.</Vacio>}
          <Boton titulo="Crear Cuenta" ocupado={actionLoading} onPress={handleCreateAccount} />
        </Bloque>
      )}

      <Seccion titulo="Bancos">
        {banksError ? <AvisoCarga motivo={banksError} onReintentar={refetchBanks} /> : banks.length > 0 ? (
          <Bloque>
            {banks.map((b, i) => (
              <Fila key={b.id} primera={i === 0} titulo={b.name} nota={b.address} valor={<Borrar que={`el banco ${b.name}`} onPress={() => borrar('banco', `Vas a eliminar ${b.name}.`, `/api/v1/bank/${b.id}`, refetchBanks)} />} />
            ))}
          </Bloque>
        ) : banksLoading ? <Cargando /> : <Vacio>No hay bancos registrados</Vacio>}
      </Seccion>

      <Seccion titulo="Cuentas">
        {accError ? <AvisoCarga motivo={accError} onReintentar={refetchAccounts} /> : accounts.length > 0 ? (
          <Bloque>
            {accounts.map((c, i) => (
              <Fila key={c.id} primera={i === 0} titulo={c.name} nota={`${formatear(c.balance, c.currency)} en ${c.bank}`} valor={<Borrar que={`la cuenta ${c.name}`} onPress={() => borrar('cuenta', `Vas a eliminar ${c.name}, con ${formatear(c.balance, c.currency)}.`, `/api/v1/accounts/${c.id}`, refetchAccounts)} />} />
            ))}
          </Bloque>
        ) : accLoading ? <Cargando /> : <Vacio>No hay cuentas registradas</Vacio>}
      </Seccion>
    </Pagina>
  );
}

const styles = StyleSheet.create({
  botones: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  formulario: { padding: 16, gap: 16 },
  borrar: { width: 44, height: 44, marginRight: -8, alignItems: 'center', justifyContent: 'center' },
});
