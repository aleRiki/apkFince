import { appTheme } from '@/constants/appTheme';
import { useAccounts } from '@/hooks/useAccounts';
import { useEnvio } from '@/hooks/useEnvio';
import { Marca, NOMBRE_MARCA, datosTarjeta, marcaDe, problemaTarjeta, soloCifras } from '@/lib/tarjeta';
import { AvisoCarga } from '@/components/AvisoCarga';
import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '@/components/Texto';
import { Modal } from '@/components/Hoja';

interface AddCardModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (tarjeta: { number: string; marca: Marca | null }, accountId: number) => Promise<void>;
}

export default function AddCardModal({ visible, onClose, onSubmit }: AddCardModalProps) {
    const [cardNumber, setCardNumber] = useState('');
    const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
    const { enviando: loading, enviar } = useEnvio();
    const [showAccountPicker, setShowAccountPicker] = useState(false);
    const { accounts, error: errorCuentas, refetch } = useAccounts();

    // La cuenta puede acabar de crearse en la pantalla de debajo.
    useEffect(() => {
        if (visible) void refetch();
    }, [visible, refetch]);

    const selectedAccount = accounts.find(acc => acc.id === String(selectedAccountId));

    const marca = marcaDe(soloCifras(cardNumber));

    const handleSubmit = () => {
        const problema = problemaTarjeta(cardNumber) ?? (selectedAccountId ? null : 'Elige la cuenta de la tarjeta.');
        if (problema || !selectedAccountId) {
            alert(problema);
            return;
        }

        enviar(async () => {
            await onSubmit(datosTarjeta(cardNumber), selectedAccountId);
            handleClose();
        });
    };

    const handleClose = () => {
        setCardNumber('');
        setSelectedAccountId(null);
        setShowAccountPicker(false);
        onClose();
    };

    return (
        <Modal
            visible={visible}
            onRequestClose={handleClose}
        >
            <View style={styles.overlay}>
                <View style={styles.container}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Agregar Tarjeta</Text>
                        <TouchableOpacity onPress={handleClose} style={styles.closeButton} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={12}>
                            <Feather name="x" size={24} color={appTheme.colors.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.content}>
                        <AvisoCarga motivo={errorCuentas} onReintentar={refetch} />
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Número de Tarjeta</Text>
                            <TextInput
                                style={styles.input}
                                testID="tarjeta-numero"
                                placeholder="Ej: 4111 1111 1111 1111"
                                value={cardNumber}
                                onChangeText={setCardNumber}
                                keyboardType="numeric"
                                placeholderTextColor={appTheme.colors.textSecondary}
                            />
                            <Text style={styles.ayuda}>
                                {marca ? `${NOMBRE_MARCA[marca]}. ` : ''}Solo se guardan las cuatro últimas cifras.
                            </Text>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Cuenta Asociada</Text>
                            <TouchableOpacity
                                style={styles.picker}
                                onPress={() => setShowAccountPicker(!showAccountPicker)}
                            >
                                <Text style={selectedAccount ? styles.pickerTextSelected : styles.pickerTextPlaceholder}>
                                    {selectedAccount ? selectedAccount.name : 'Selecciona una cuenta'}
                                </Text>
                                <Feather
                                    name={showAccountPicker ? "chevron-up" : "chevron-down"}
                                    size={20}
                                    color={appTheme.colors.textSecondary}
                                />
                            </TouchableOpacity>

                            {showAccountPicker && (
                                <View style={styles.accountList}>
                                    <ScrollView
                                        style={styles.accountScrollView}
                                        nestedScrollEnabled={true}
                                        showsVerticalScrollIndicator={true}
                                    >
                                        {accounts.length > 0 ? (
                                            accounts.map(account => (
                                                <TouchableOpacity
                                                    key={account.id}
                                                    style={styles.accountItem}
                                                    onPress={() => {
                                                        setSelectedAccountId(Number(account.id));
                                                        setShowAccountPicker(false);
                                                    }}
                                                    activeOpacity={0.7}
                                                >
                                                    <View style={styles.accountInfo}>
                                                        <Text style={styles.accountName}>{account.name}</Text>
                                                        <Text style={styles.accountBank}>{account.bank}</Text>
                                                    </View>
                                                    {selectedAccountId === Number(account.id) && (
                                                        <Feather name="check" size={20} color={appTheme.colors.primary} />
                                                    )}
                                                </TouchableOpacity>
                                            ))
                                        ) : (
                                            <View style={styles.emptyAccounts}>
                                                <Feather name="inbox" size={32} color={appTheme.colors.textSecondary} />
                                                <Text style={styles.emptyAccountsText}>No hay cuentas disponibles</Text>
                                                <Text style={styles.emptyAccountsSubtext}>Crea una cuenta primero</Text>
                                            </View>
                                        )}
                                    </ScrollView>
                                </View>
                            )}
                        </View>
                    </ScrollView>

                    <View style={styles.footer}>
                        <TouchableOpacity
                            style={styles.cancelButton}
                            onPress={handleClose}
                            disabled={loading}
                        >
                            <Text style={styles.cancelButtonText}>Cancelar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            testID="tarjeta-guardar"
                            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                            onPress={handleSubmit}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#FFF" />
                            ) : (
                                <Text style={styles.submitButtonText}>Agregar</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    ayuda: {
        fontSize: 14,
        color: appTheme.colors.textSecondary,
        marginTop: 8,
    },
    overlay: {
        flex: 1,
        backgroundColor: 'transparent',
        justifyContent: 'flex-end',
    },
    container: {
        backgroundColor: appTheme.colors.background,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: '80%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: appTheme.colors.linea,
    },
    title: {
        fontSize: 22,
        fontWeight: '700',
        color: appTheme.colors.text,
    },
    closeButton: {
        padding: 4,
    },
    content: {
        padding: 20,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 15,
        fontWeight: '600',
        color: appTheme.colors.text,
        marginBottom: 8,
    },
    input: {
        backgroundColor: appTheme.colors.backgroundCard,
        borderRadius: 12,
        padding: 16,
        fontSize: 16,
        color: appTheme.colors.text,
        borderWidth: 1.5,
        borderColor: appTheme.colors.borde,
    },
    picker: {
        backgroundColor: appTheme.colors.backgroundCard,
        borderRadius: 12,
        padding: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: appTheme.colors.borde,
    },
    pickerTextPlaceholder: {
        fontSize: 16,
        color: appTheme.colors.textSecondary,
    },
    pickerTextSelected: {
        fontSize: 16,
        color: appTheme.colors.text,
    },
    accountList: {
        marginTop: 8,
        backgroundColor: appTheme.colors.backgroundCard,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: appTheme.colors.borde,
        maxHeight: 200,
        zIndex: 1000,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    accountScrollView: {
        maxHeight: 200,
    },
    accountItem: {
        padding: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: appTheme.colors.linea,
    },
    accountInfo: {
        flex: 1,
    },
    accountName: {
        fontSize: 16,
        fontWeight: '600',
        color: appTheme.colors.text,
    },
    accountBank: {
        fontSize: 14,
        color: appTheme.colors.textSecondary,
        marginTop: 2,
    },
    emptyAccounts: {
        padding: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyAccountsText: {
        fontSize: 14,
        fontWeight: '600',
        color: appTheme.colors.textSecondary,
        marginTop: 12,
    },
    emptyAccountsSubtext: {
        fontSize: 13,
        color: appTheme.colors.textSecondary,
        marginTop: 4,
    },
    footer: {
        flexDirection: 'row',
        padding: 20,
        gap: 12,
        borderTopWidth: 1,
        borderTopColor: appTheme.colors.linea,
    },
    cancelButton: {
        flex: 1,
        padding: 16,
        borderRadius: 14,
        backgroundColor: appTheme.colors.backgroundCard,
        alignItems: 'center',
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: appTheme.colors.text,
    },
    submitButton: {
        flex: 1,
        padding: 16,
        borderRadius: 14,
        backgroundColor: appTheme.colors.primary,
        alignItems: 'center',
    },
    submitButtonDisabled: {
        opacity: 0.5,
    },
    submitButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#FFF',
    },
});
