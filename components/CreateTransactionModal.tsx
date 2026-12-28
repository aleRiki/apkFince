import { appTheme } from '@/constants/appTheme';
import { useEnvio } from '@/hooks/useEnvio';
import { AVISO_IMPORTE, leerImporte } from '@/lib/importe';
import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '@/components/Texto';
import { Modal } from '@/components/Hoja';

interface CreateTransactionModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (transaction: any) => Promise<void>;
}

const CATEGORIES = [
    { label: 'Alquiler', value: 'rent', icon: 'home' },
    { label: 'Comida', value: 'food_groceries', icon: 'shopping-cart' },
    { label: 'Entretenimiento', value: 'entertainment', icon: 'film' },
    { label: 'Transporte', value: 'transportation', icon: 'truck' },
    { label: 'Electricidad', value: 'utilities_electricity', icon: 'zap' },
    { label: 'Teléfono', value: 'utilities_phone', icon: 'phone' },
    { label: 'Internet', value: 'utilities_internet', icon: 'wifi' },
    { label: 'Deudas', value: 'debt_payment', icon: 'credit-card' },
    { label: 'Salud', value: 'health_care', icon: 'heart' },
    { label: 'Compras', value: 'shopping', icon: 'shopping-bag' },
    { label: 'Otros', value: 'other_expense', icon: 'more-horizontal' },
];

export default function CreateTransactionModal({ visible, onClose, onSubmit }: CreateTransactionModalProps) {
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('shopping');
    const { enviando: loading, enviar } = useEnvio();

    const handleSubmit = () => {
        if (!amount || !description) return;
        const importe = leerImporte(amount);
        if (!importe) {
            alert(AVISO_IMPORTE);
            return;
        }

        enviar(async () => {
            await onSubmit({
                transactionType: 'withdraw',
                amount: importe,
                description,
                cardId: 13, // Default as per requirement
                category,
            });
            setAmount('');
            setDescription('');
            setCategory('shopping');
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
                        <Text style={styles.title}>Nuevo Gasto</Text>
                        <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={12}>
                            <Feather name="x" size={24} color={appTheme.colors.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        <View style={styles.form}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Monto (€)</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="0.00"
                                    placeholderTextColor={appTheme.colors.textSecondary}
                                    keyboardType="numeric"
                                    value={amount}
                                    onChangeText={setAmount}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Descripción</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ej: Compra semanal"
                                    placeholderTextColor={appTheme.colors.textSecondary}
                                    value={description}
                                    onChangeText={setDescription}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Categoría</Text>
                                <View style={styles.categoriesGrid}>
                                    {CATEGORIES.map((cat) => (
                                        <TouchableOpacity
                                            key={cat.value}
                                            style={[
                                                styles.categoryItem,
                                                category === cat.value && styles.selectedCategory,
                                            ]}
                                            onPress={() => setCategory(cat.value)}
                                        >
                                            <Feather
                                                name={cat.icon as any}
                                                size={20}
                                                color={category === cat.value ? '#FFF' : appTheme.colors.textSecondary}
                                            />
                                            <Text
                                                style={[
                                                    styles.categoryLabel,
                                                    category === cat.value && styles.selectedCategoryLabel,
                                                ]}
                                            >
                                                {cat.label}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            <TouchableOpacity
                                style={styles.submitButton}
                                onPress={handleSubmit}
                                disabled={loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#FFF" />
                                ) : (
                                    <Text style={styles.submitButtonText}>Guardar Gasto</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </View>
            </View>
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
        padding: 24,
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
    categoriesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    categoryItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 20,
        backgroundColor: appTheme.colors.backgroundCard,
        gap: 6,
        borderWidth: 1.5,
        borderColor: appTheme.colors.borde,
    },
    selectedCategory: {
        backgroundColor: appTheme.colors.primary,
        borderColor: appTheme.colors.primary,
    },
    categoryLabel: {
        fontSize: 13,
        color: appTheme.colors.textSecondary,
    },
    selectedCategoryLabel: {
        color: '#FFF',
        fontWeight: '600',
    },
    submitButton: {
        backgroundColor: appTheme.colors.primary,
        padding: 16,
        borderRadius: 14,
        alignItems: 'center',
        marginTop: 12,
    },
    submitButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '700',
    },
});
