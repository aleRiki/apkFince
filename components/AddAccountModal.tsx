import { appTheme } from '@/constants/appTheme';
import { useEnvio } from '@/hooks/useEnvio';
import { AVISO_IMPORTE, leerImporte } from '@/lib/importe';
import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '@/components/Texto';
import { Modal } from '@/components/Hoja';
import BankListModal from './BankListModal';

interface AddAccountModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (accountData: {
        name: string;
        type: string;
        balance: number;
        typeAccount: string;
        bankId: number;
    }) => Promise<void>;
}

const CURRENCY_TYPES = [
    { id: 'USD', name: 'USD', simbolo: '$' },
    { id: 'EUR', name: 'EUR', simbolo: '€' },
    { id: 'CUP', name: 'CUP', simbolo: '$' },
];

// Los únicos tipos que admite la API.
const ACCOUNT_TYPES = [
    { id: 'personal', name: 'Personal', icon: 'user' },
    { id: 'familiar', name: 'Familiar', icon: 'users' },
];

export default function AddAccountModal({
    visible,
    onClose,
    onSubmit,
}: AddAccountModalProps) {
    const [name, setName] = useState('');
    const [balance, setBalance] = useState('');
    const [selectedCurrency, setSelectedCurrency] = useState('CUP');
    const [selectedAccountType, setSelectedAccountType] = useState('personal');
    const [selectedBank, setSelectedBank] = useState<any>(null);
    const { enviando, enviar } = useEnvio();
    const [bankListVisible, setBankListVisible] = useState(false);

    useEffect(() => {
        if (visible) {
            // Reset form when modal opens
            setName('');
            setBalance('');
            setSelectedCurrency('CUP');
            setSelectedAccountType('personal');
            setSelectedBank(null);
        }
    }, [visible]);

    const handleSubmit = () => {
        const numBalance = leerImporte(balance);

        if (!name.trim()) {
            alert('Por favor ingresa un nombre para la cuenta');
            return;
        }

        if (numBalance === null) {
            alert(AVISO_IMPORTE);
            return;
        }

        if (!selectedBank) {
            alert('Por favor selecciona un banco');
            return;
        }

        enviar(async () => {
            await onSubmit({
                name: name.trim(),
                type: selectedCurrency,
                balance: numBalance,
                typeAccount: selectedAccountType,
                bankId: selectedBank.id,
            });
            onClose();
        });
    };

    return (
        <Modal
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.content}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Agregar Cuenta</Text>
                        <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={12}>
                            <Feather name="x" size={24} color={appTheme.colors.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        <View style={styles.form}>
                            {/* Name Input */}
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Nombre de la Cuenta</Text>
                                <TextInput
                                    style={styles.input}
                                    testID="cuenta-nombre"
                                    placeholder="Ej. Cuenta Ahorros Principal"
                                    placeholderTextColor={appTheme.colors.textSecondary}
                                    value={name}
                                    onChangeText={setName}
                                />
                            </View>

                            {/* Balance Input */}
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Saldo Inicial</Text>
                                <TextInput
                                    style={styles.input}
                                    testID="cuenta-saldo"
                                    placeholder="0,00"
                                    placeholderTextColor={appTheme.colors.textSecondary}
                                    keyboardType="numeric"
                                    value={balance}
                                    onChangeText={setBalance}
                                />
                            </View>

                            {/* Currency Selection */}
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Tipo de Moneda</Text>
                                <View style={styles.optionsRow}>
                                    {CURRENCY_TYPES.map((currency) => (
                                        <TouchableOpacity
                                            key={currency.id}
                                            style={[
                                                styles.optionCard,
                                                selectedCurrency === currency.id && { borderColor: appTheme.colors.primary },
                                            ]}
                                            onPress={() => setSelectedCurrency(currency.id)}
                                        >
                                            <View
                                                style={[
                                                    styles.optionIcon,
                                                    { backgroundColor: appTheme.colors.suave },
                                                    selectedCurrency === currency.id && { backgroundColor: appTheme.colors.primary },
                                                ]}
                                            >
                                                <Text style={{ fontSize: 18, fontWeight: '700', color: selectedCurrency === currency.id ? '#FFF' : appTheme.colors.primary }}>{currency.simbolo}</Text>
                                            </View>
                                            <Text
                                                style={[
                                                    styles.optionName,
                                                    selectedCurrency === currency.id && { color: appTheme.colors.primary },
                                                ]}
                                            >
                                                {currency.name}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            {/* Account Type Selection */}
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Tipo de Cuenta</Text>
                                <View style={styles.optionsColumn}>
                                    {ACCOUNT_TYPES.map((type) => (
                                        <TouchableOpacity
                                            key={type.id}
                                            style={[
                                                styles.typeCard,
                                                selectedAccountType === type.id && styles.typeCardSelected,
                                            ]}
                                            onPress={() => setSelectedAccountType(type.id)}
                                        >
                                            <View
                                                style={[
                                                    styles.typeIcon,
                                                    selectedAccountType === type.id && styles.typeIconSelected,
                                                ]}
                                            >
                                                <Feather
                                                    name={type.icon as any}
                                                    size={20}
                                                    color={
                                                        selectedAccountType === type.id
                                                            ? '#FFF'
                                                            : appTheme.colors.primary
                                                    }
                                                />
                                            </View>
                                            <Text
                                                style={[
                                                    styles.typeName,
                                                    selectedAccountType === type.id && styles.typeNameSelected,
                                                ]}
                                            >
                                                {type.name}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            {/* Bank Selection */}
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Banco</Text>
                                <TouchableOpacity
                                    testID="cuenta-banco"
                                    style={styles.selectButton}
                                    onPress={() => setBankListVisible(true)}
                                >
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                                        <View style={styles.bankIcon}>
                                            <Feather name="briefcase" size={20} color={appTheme.colors.primary} />
                                        </View>
                                        <View>
                                            <Text style={styles.selectButtonText}>
                                                {selectedBank ? selectedBank.name : 'Seleccionar Banco'}
                                            </Text>
                                            {selectedBank && (
                                                <Text style={styles.selectButtonSubtext}>{selectedBank.address}</Text>
                                            )}
                                        </View>
                                    </View>
                                    <Feather name="chevron-down" size={20} color={appTheme.colors.textSecondary} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    </ScrollView>

                    <TouchableOpacity
                        testID="cuenta-guardar"
                        style={[styles.submitButton, enviando && { opacity: 0.7 }]}
                        onPress={handleSubmit}
                        disabled={enviando}
                    >
                        <Text style={styles.submitButtonText}>{enviando ? 'Guardando…' : 'Crear Cuenta'}</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <BankListModal
                visible={bankListVisible}
                onClose={() => setBankListVisible(false)}
                onSelectBank={setSelectedBank}
            />
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'transparent',
        justifyContent: 'flex-end',
    },
    content: {
        backgroundColor: appTheme.colors.background,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingTop: 24,
        paddingHorizontal: 20,
        paddingBottom: 40,
        maxHeight: '90%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    title: {
        fontSize: 22,
        fontWeight: '700',
        color: appTheme.colors.text,
    },
    form: {
        gap: 20,
        marginBottom: 20,
    },
    inputGroup: {
        gap: 8,
    },
    label: {
        fontSize: 15,
        color: appTheme.colors.text,
        fontWeight: '600',
    },
    input: {
        backgroundColor: appTheme.colors.backgroundCard,
        borderRadius: 12,
        padding: 16,
        color: appTheme.colors.text,
        fontSize: 16,
        borderWidth: 1.5,
        borderColor: appTheme.colors.borde,
    },
    optionsRow: {
        flexDirection: 'row',
        gap: 12,
    },
    optionCard: {
        flex: 1,
        backgroundColor: appTheme.colors.backgroundCard,
        borderRadius: 12,
        padding: 12,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    optionIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 6,
    },
    optionName: {
        fontSize: 14,
        fontWeight: '600',
        color: appTheme.colors.text,
    },
    optionsColumn: {
        gap: 8,
    },
    typeCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: appTheme.colors.backgroundCard,
        borderRadius: 12,
        padding: 12,
        borderWidth: 2,
        borderColor: 'transparent',
    },
    typeCardSelected: {
        borderColor: appTheme.colors.primary,
        backgroundColor: `${appTheme.colors.primary}10`,
    },
    typeIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: `${appTheme.colors.primary}20`,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    typeIconSelected: {
        backgroundColor: appTheme.colors.primary,
    },
    typeName: {
        fontSize: 15,
        fontWeight: '600',
        color: appTheme.colors.text,
    },
    typeNameSelected: {
        color: appTheme.colors.primary,
    },
    submitButton: {
        backgroundColor: appTheme.colors.primary,
        padding: 16,
        borderRadius: 14,
        alignItems: 'center',
    },
    submitButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '700',
    },
    selectButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: appTheme.colors.backgroundCard,
        borderRadius: 12,
        padding: 16,
        borderWidth: 1.5,
        borderColor: appTheme.colors.borde,
    },
    selectButtonText: {
        color: appTheme.colors.text,
        fontSize: 16,
        fontWeight: '500',
    },
    selectButtonSubtext: {
        color: appTheme.colors.textSecondary,
        fontSize: 13,
    },
    bankIcon: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: appTheme.colors.suave,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
