import { appTheme } from '@/constants/appTheme';
import { leerImporte } from '@/lib/importe';
import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '@/components/Texto';
import { Modal } from '@/components/Hoja';

interface EditBudgetModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (newLimit: number) => void;
    currentBudget: {
        name: string;
        budget: number;
    } | null;
}

export default function EditBudgetModal({ visible, onClose, onSubmit, currentBudget }: EditBudgetModalProps) {
    const [limit, setLimit] = useState('');

    useEffect(() => {
        if (currentBudget) {
            setLimit(currentBudget.budget.toString());
        }
    }, [currentBudget]);

    const handleSubmit = () => {
        const newLimit = leerImporte(limit);
        if (newLimit) {
            onSubmit(newLimit);
            onClose();
        }
    };

    if (!currentBudget) return null;

    return (
        <Modal
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.content}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Editar Presupuesto</Text>
                        <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={12}>
                            <Feather name="x" size={24} color={appTheme.colors.text} />
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.subtitle}>
                        Define el límite mensual para <Text style={styles.highlight}>{currentBudget.name}</Text>
                    </Text>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Límite (€)</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="0.00"
                            placeholderTextColor={appTheme.colors.textSecondary}
                            keyboardType="numeric"
                            value={limit}
                            onChangeText={setLimit}
                            autoFocus
                        />
                    </View>

                    <TouchableOpacity
                        style={styles.submitButton}
                        onPress={handleSubmit}
                    >
                        <Text style={styles.submitButtonText}>Guardar Cambios</Text>
                    </TouchableOpacity>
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
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 22,
        fontWeight: '700',
        color: appTheme.colors.text,
    },
    subtitle: {
        fontSize: 16,
        color: appTheme.colors.textSecondary,
        marginBottom: 24,
    },
    highlight: {
        color: appTheme.colors.primary,
        fontWeight: '700',
    },
    inputGroup: {
        gap: 8,
        marginBottom: 24,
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
        fontSize: 24,
        fontWeight: '700',
        borderWidth: 1.5,
        borderColor: appTheme.colors.borde,
        textAlign: 'center',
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
});
