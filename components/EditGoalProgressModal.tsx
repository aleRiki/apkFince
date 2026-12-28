import { appTheme, formatCurrency } from '@/constants/appTheme';
import { Goal, GoalUpdateData } from '@/types/goal';
import { useEnvio } from '@/hooks/useEnvio';
import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '@/components/Texto';
import { Modal } from '@/components/Hoja';

interface EditGoalProgressModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (goalId: number, data: GoalUpdateData) => Promise<void>;
    goal: Goal | null;
}

export default function EditGoalProgressModal({ visible, onClose, onSubmit, goal }: EditGoalProgressModalProps) {
    const [progress, setProgress] = useState('');

    useEffect(() => {
        if (visible && goal) {
            setProgress(goal.progreso?.toString() || '0');
        }
    }, [visible, goal]);

    const { enviando, enviar } = useEnvio();

    const handleSubmit = () => {
        const progreso = /^\d{1,3}$/.test(progress.trim()) ? Number(progress) : NaN;

        if (isNaN(progreso) || progreso < 0 || progreso > 100) {
            alert('El progreso debe ser un número entero entre 0 y 100');
            return;
        }

        if (goal?.id) {
            const data: GoalUpdateData = { progreso };
            if (progreso >= 100) {
                data.completed = true;
            }
            enviar(async () => {
                await onSubmit(goal.id!, data);
                onClose();
            });
        }
    };

    const quickSetProgress = (value: number) => {
        setProgress(value.toString());
    };

    return (
        <Modal
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.content}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Actualizar Meta</Text>
                        <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={12}>
                            <Feather name="x" size={24} color={appTheme.colors.text} />
                        </TouchableOpacity>
                    </View>

                    {goal && (
                        <View style={styles.goalInfo}>
                            <Text style={styles.goalName}>{goal.name}</Text>
                            <Text style={styles.goalDescription}>{goal.description}</Text>
                            {goal.type && (
                      <View style={styles.typeBadge}>
                        <Feather
                          name={goal.type === 'ahorro' ? 'trending-up' : 'trending-down'}
                          size={14}
                          color={goal.type === 'ahorro' ? appTheme.colors.success : appTheme.colors.error}
                        />
                        <Text style={[styles.typeText, { color: goal.type === 'ahorro' ? appTheme.colors.success : appTheme.colors.error }]}>
                          {goal.type === 'ahorro' ? 'Ahorro' : 'Gasto'}
                        </Text>
                      </View>
                    )}
                    {goal.amount > 0 && (
                      <View style={styles.amountBadge}>
                        <Feather name="dollar-sign" size={14} color={appTheme.colors.primary} />
                        <Text style={styles.amountText}>Objetivo: {formatCurrency(goal.amount)}</Text>
                      </View>
                    )}
                    {goal.presupuesto && (
                      <View style={styles.budgetBadge}>
                        <Feather name="briefcase" size={12} color={appTheme.colors.primary} />
                        <Text style={styles.budgetName}>
                          {goal.presupuesto.name}: {formatCurrency(goal.presupuesto.presupuesto)}
                        </Text>
                      </View>
                    )}
                    {goal.card && (
                      <View style={styles.budgetBadge}>
                        <Feather name="credit-card" size={12} color={appTheme.colors.primary} />
                        <Text style={styles.budgetName}>
                          Tarjeta **** {goal.card.number?.slice(-4)}
                        </Text>
                      </View>
                    )}
                        </View>
                    )}

                    <View style={styles.form}>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Progreso de la meta (%)</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="0-100"
                                placeholderTextColor={appTheme.colors.textSecondary}
                                keyboardType="numeric"
                                value={progress}
                                onChangeText={setProgress}
                            />
                            <Text style={styles.helperText}>
                                Indica qué tan cerca estás de completar esta meta
                            </Text>
                        </View>

                        <View style={styles.quickActions}>
                            <Text style={styles.quickActionsLabel}>Marcar como:</Text>
                            <View style={styles.quickButtons}>
                                {[0, 25, 50, 75, 100].map(value => (
                                    <TouchableOpacity
                                        key={value}
                                        style={[
                                            styles.quickButton,
                                            progress === value.toString() && styles.quickButtonActive
                                        ]}
                                        onPress={() => quickSetProgress(value)}
                                    >
                                        <Text style={[
                                            styles.quickButtonText,
                                            progress === value.toString() && styles.quickButtonTextActive
                                        ]}>
                                            {value === 100 ? 'Completado' : `${value}%`}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        {/* Preview bar */}
                        <View style={styles.previewContainer}>
                            <Text style={styles.previewLabel}>Estado actual:</Text>
                            <View style={styles.previewBar}>
                                <View
                                    style={[
                                        styles.previewFill,
                                        {
                                            width: `${Math.min(Math.max(parseInt(progress) || 0, 0), 100)}%`,
                                            backgroundColor: parseInt(progress) >= 100 ? appTheme.colors.success : appTheme.colors.primary
                                        }
                                    ]}
                                />
                            </View>
                            <Text style={styles.previewStatus}>
                                {parseInt(progress) >= 100 ? '✅ ¡Meta alcanzada!' :
                                    parseInt(progress) > 0 ? '🚀 En progreso' : '⏳ Pendiente'}
                            </Text>
                        </View>
                    </View>

                    <TouchableOpacity
                        style={[
                            styles.submitButton,
                            parseInt(progress) >= 100 && styles.submitButtonSuccess
                        ]}
                        onPress={handleSubmit}
                        disabled={enviando}
                    >
                        <Text style={styles.submitButtonText}>
                            {parseInt(progress) >= 100 ? 'Marcar Completada' : 'Guardar Progreso'}
                        </Text>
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
    goalInfo: {
        backgroundColor: appTheme.colors.backgroundCard,
        padding: 16,
        borderRadius: 12,
        marginBottom: 20,
    },
    goalName: {
        fontSize: 16,
        fontWeight: '700',
        color: appTheme.colors.text,
        marginBottom: 4,
    },
    goalDescription: {
        fontSize: 14,
        color: appTheme.colors.textSecondary,
        marginBottom: 8,
    },
    typeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: appTheme.colors.suave,
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        marginBottom: 6,
    },
    typeText: {
        fontSize: 13,
        fontWeight: '600',
        textTransform: 'capitalize',
    },
    amountBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: appTheme.colors.suave,
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        marginBottom: 6,
    },
    amountText: {
        fontSize: 13,
        color: appTheme.colors.primary,
        fontWeight: '600',
    },
    budgetBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: appTheme.colors.suave,
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        marginBottom: 6,
    },
    budgetName: {
        fontSize: 13,
        color: appTheme.colors.primary,
        fontWeight: '600',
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
    helperText: {
        fontSize: 13,
        color: appTheme.colors.textSecondary,
        fontStyle: 'italic',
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
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        backgroundColor: appTheme.colors.backgroundCard,
        borderWidth: 1.5,
        borderColor: appTheme.colors.borde,
        minWidth: 45,
        alignItems: 'center',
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
    previewStatus: {
        fontSize: 14,
        color: appTheme.colors.text,
        fontWeight: '600',
        textAlign: 'center',
        marginTop: 4,
    },
    submitButton: {
        backgroundColor: appTheme.colors.primary,
        padding: 16,
        borderRadius: 14,
        alignItems: 'center',
    },
    submitButtonSuccess: {
        backgroundColor: appTheme.colors.success,
    },
    submitButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '700',
    },
});
