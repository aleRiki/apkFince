import { appTheme, formatCurrency } from '@/constants/appTheme';
import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Alert, Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/Texto';

export interface Task {
    id: string;
    title: string;
    description: string;
    type: string;
    isCompleted: boolean;
    spentAmount: number;
    presupuesto: {
        id: number;
        name: string;
        presupuesto: number;
    };
    createdAt?: string;
    users: any[];
}

interface TaskItemProps {
    task: Task;
    onToggleComplete: (id: string) => void;
    onPress?: (id: string) => void;
    primera?: boolean;
}

const TIPOS: Record<string, string> = { 'compras': 'Compras', 'pagos de servicios': 'Pagos y servicios', 'personal': 'Personal', 'hogar': 'Hogar' };

export const TaskItem: React.FC<TaskItemProps> = ({ task, onToggleComplete, onPress, primera }) => {
    const tipo = TIPOS[task.type?.toLowerCase()] ?? task.type ?? 'Otro';
    const personas = task.users?.length ?? 0;
    const nota = [tipo, task.presupuesto?.name, personas > 1 ? `${personas} personas` : null].filter(Boolean).join(', ');

    const compartir = async () => {
        try {
            await Share.share({
                title: 'Compartir tarea',
                message: `Tarea: ${task.title}\nTipo: ${tipo}\nPresupuesto: ${task.presupuesto?.name ?? 'ninguno'}\n${task.isCompleted ? 'Terminada' : 'Por hacer'}`,
            });
        } catch {
            Alert.alert('Error', 'No se pudo compartir la tarea');
        }
    };

    return (
        <View style={[styles.fila, !primera && styles.separada]}>
            <TouchableOpacity
                style={styles.boton}
                disabled={task.isCompleted}
                onPress={() => onToggleComplete(task.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: task.isCompleted }}
                accessibilityLabel={`Terminar ${task.title}`}
            >
                <View style={[styles.marca, task.isCompleted && styles.hecha]}>
                    {task.isCompleted && <Feather name="check" size={16} color="#FFFFFF" />}
                </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.centro} onPress={() => onPress?.(task.id)} accessibilityRole="button">
                <Text style={[styles.titulo, task.isCompleted && styles.tituloHecho]}>{task.title}</Text>
                <Text style={styles.nota}>{nota}</Text>
            </TouchableOpacity>
            {task.isCompleted
                ? (task.spentAmount > 0 ? <Text style={styles.importe}>{formatCurrency(Number(task.spentAmount))}</Text> : null)
                : (
                    <TouchableOpacity style={styles.boton} onPress={compartir} accessibilityRole="button" accessibilityLabel={`Compartir ${task.title}`}>
                        <Feather name="share-2" size={20} color={appTheme.colors.primary} />
                    </TouchableOpacity>
                )}
        </View>
    );
};

const styles = StyleSheet.create({
    fila: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingHorizontal: 8, paddingVertical: 8, gap: 4 },
    separada: { borderTopWidth: 1, borderTopColor: appTheme.colors.linea },
    boton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    marca: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: appTheme.colors.borde, alignItems: 'center', justifyContent: 'center' },
    hecha: { backgroundColor: appTheme.colors.success, borderColor: appTheme.colors.success },
    centro: { flex: 1, minHeight: 44, justifyContent: 'center' },
    titulo: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: appTheme.colors.text },
    tituloHecho: { textDecorationLine: 'line-through', color: appTheme.colors.textSecondary },
    nota: { fontSize: 14, lineHeight: 20, color: appTheme.colors.textSecondary },
    importe: { fontSize: 16, fontWeight: '700', color: appTheme.colors.text, paddingRight: 8 },
});
