import { appTheme, formatCurrency } from '@/constants/appTheme';
import { Budget, BudgetUpdateData } from '@/types/budget';
import { useEnvio } from '@/hooks/useEnvio';
import { AVISO_IMPORTE, leerImporte, numero } from '@/lib/importe';
import { descuentoHasta, usadoDe } from '@/lib/presupuesto';
import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '@/components/Texto';
import { Modal } from '@/components/Hoja';

interface EditBudgetProgressModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (budgetId: number, data: BudgetUpdateData) => Promise<void>;
    budget: Budget | null;
}

export default function EditBudgetProgressModal({ visible, onClose, onSubmit, budget }: EditBudgetProgressModalProps) {
    const [progress, setProgress] = useState('');
    const [montoGastado, setMontoGastado] = useState('');
    const { enviando, enviar } = useEnvio();
    const porcentajeCumplido = /^\d{1,3}$/.test(progress.trim()) && Number(progress) <= 100 ? Number(progress) : null;
    const importe = leerImporte(montoGastado);
    const descuento = budget && importe !== null ? descuentoHasta(budget, importe) : null;

    useEffect(() => {
        if (visible && budget) {
            setProgress(budget.porcentajeCumplido?.toString() || '0');
            setMontoGastado(numero(usadoDe(budget)));
        }
    }, [visible, budget]);

    const handleSubmit = () => {
        if (!budget?.id) return;
        const { id } = budget;
        if (importe === null) {
            alert(progress.trim() ? 'El porcentaje debe ser un número entero entre 0 y 100' : AVISO_IMPORTE);
            return;
        }
        if (descuento !== null && descuento < 0) {
            alert('El progreso no puede bajar: ese dinero ya se descontó de la tarjeta.');
            return;
        }
        if (importe > budget.presupuesto && descuento !== 0) {
            alert('El importe supera el presupuesto.');
            return;
        }
        enviar(async () => {
            await onSubmit(id, { usado: importe });
            onClose();
        });
    };

    // Manda el importe; el porcentaje es una forma rápida de escribirlo.
    const handleProgressChange = (text: string) => {
        setProgress(text);
        if (!budget) return;
        const valido = /^\d{1,3}$/.test(text.trim()) && Number(text) <= 100;
        // El mismo porcentaje no es un avance aunque lo gastado no cuadre justo con él.
        const mismo = Number(text) === (budget.porcentajeCumplido ?? 0);
        setMontoGastado(!valido ? '' : numero(mismo ? usadoDe(budget) : (Number(text) / 100) * budget.presupuesto));
    };

    const handleMontoChange = (text: string) => {
        setMontoGastado(text);
        if (!budget) return;
        const monto = leerImporte(text);
        setProgress(monto === null ? '' : Math.round((monto / budget.presupuesto) * 100).toString());
    };

    return (
        <Modal
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.content}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Actualizar Progreso</Text>
                        <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={12}>
                            <Feather name="x" size={24} color={appTheme.colors.text} />
                        </TouchableOpacity>
                    </View>

                    {budget && (
                        <View style={styles.budgetInfo}>
                            <Text style={styles.budgetName}>{budget.name}</Text>
                            <Text style={styles.budgetDescription}>{budget.description}</Text>
                        </View>
                    )}

                    <View style={styles.form}>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Monto gastado (€)</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="0,00"
                                placeholderTextColor={appTheme.colors.textSecondary}
                                keyboardType="numeric"
                                value={montoGastado}
                                onChangeText={handleMontoChange}
                            />
                            {budget && (
                                <Text style={styles.budgetLimit}>
                                    de {formatCurrency(budget.presupuesto)} presupuestado
                                </Text>
                            )}
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Porcentaje cumplido (%)</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="0-100"
                                placeholderTextColor={appTheme.colors.textSecondary}
                                keyboardType="numeric"
                                value={progress}
                                onChangeText={handleProgressChange}
                            />
                        </View>

                        <View style={styles.quickActions}>
                            <Text style={styles.quickActionsLabel}>Acceso rápido:</Text>
                            <View style={styles.quickButtons}>
                                {[0, 25, 50, 75, 100].map(value => (
                                    <TouchableOpacity
                                        key={value}
                                        style={[
                                            styles.quickButton,
                                            progress === value.toString() && styles.quickButtonActive
                                        ]}
                                        onPress={() => handleProgressChange(value.toString())}
                                    >
                                        <Text style={[
                                            styles.quickButtonText,
                                            progress === value.toString() && styles.quickButtonTextActive
                                        ]}>
                                            {value}%
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        {/* Preview bar */}
                        <View style={styles.previewContainer}>
                            <Text style={styles.previewLabel}>Vista previa:</Text>
                            <View style={styles.previewBar}>
                                <View
                                    style={[
                                        styles.previewFill,
                                        { width: `${Math.min(Math.max(porcentajeCumplido ?? 0, 0), 100)}%` }
                                    ]}
                                />
                            </View>
                        </View>
                    </View>

                    {descuento !== null && (
                        <Text style={styles.descuento} accessibilityLiveRegion="polite">
                            {descuento < 0 && budget
                                ? `Ya se descontaron ${numero(usadoDe(budget))} de la tarjeta: el progreso no puede bajar.`
                                : descuento > 0
                                ? `Se descontarán ${numero(descuento)} de la tarjeta.`
                                : 'No se descontará nada de la tarjeta.'}
                        </Text>
                    )}

                    <TouchableOpacity
                        style={[styles.submitButton, enviando && { opacity: 0.7 }]}
                        onPress={handleSubmit}
                        disabled={enviando}
                    >
                        <Text style={styles.submitButtonText}>{enviando ? 'Guardando…' : 'Actualizar Progreso'}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    descuento: {
        fontSize: 15,
        fontWeight: '600',
        color: appTheme.colors.text,
        textAlign: 'center',
        marginBottom: 16,
    },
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
    budgetInfo: {
        backgroundColor: appTheme.colors.backgroundCard,
        padding: 16,
        borderRadius: 12,
        marginBottom: 20,
    },
    budgetName: {
        fontSize: 16,
        fontWeight: '700',
        color: appTheme.colors.text,
        marginBottom: 4,
    },
    budgetDescription: {
        fontSize: 14,
        color: appTheme.colors.textSecondary,
    },
    form: {
        gap: 20,
        marginBottom: 24,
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
    budgetLimit: {
        fontSize: 13,
        color: appTheme.colors.textSecondary,
        marginTop: 4,
    },
    quickActions: {
        gap: 8,
    },
    quickActionsLabel: {
        fontSize: 14,
        color: appTheme.colors.textSecondary,
        fontWeight: '600',
    },
    quickButtons: {
        flexDirection: 'row',
        gap: 8,
        flexWrap: 'wrap',
    },
    quickButton: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 10,
        backgroundColor: appTheme.colors.backgroundCard,
        borderWidth: 1.5,
        borderColor: appTheme.colors.borde,
    },
    quickButtonActive: {
        backgroundColor: appTheme.colors.primary,
        borderColor: appTheme.colors.primary,
    },
    quickButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: appTheme.colors.text,
    },
    quickButtonTextActive: {
        color: '#FFF',
    },
    previewContainer: {
        gap: 8,
    },
    previewLabel: {
        fontSize: 14,
        color: appTheme.colors.textSecondary,
        fontWeight: '600',
    },
    previewBar: {
        height: 8,
        backgroundColor: appTheme.colors.linea,
        borderRadius: 4,
        overflow: 'hidden',
    },
    previewFill: {
        height: '100%',
        backgroundColor: appTheme.colors.primary,
        borderRadius: 4,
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
