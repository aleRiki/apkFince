import { appTheme } from '@/constants/appTheme';
import { useEnvio } from '@/hooks/useEnvio';
import { problemaClave, REGLAS_CLAVE } from '@/lib/clave';
import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

interface CambiarClaveModalProps {
    visible: boolean;
    onClose: () => void;
    onCambiar: (actual: string, nueva: string) => Promise<{ success: boolean; error?: string }>;
}

const VACIO = { actual: '', nueva: '', repetida: '' };
const CAMPOS = [
    { id: 'actual', etiqueta: 'Contraseña actual', autoComplete: 'current-password' },
    { id: 'nueva', etiqueta: 'Contraseña nueva', autoComplete: 'new-password' },
    { id: 'repetida', etiqueta: 'Repite la contraseña nueva', autoComplete: 'new-password' },
] as const;

export default function CambiarClaveModal({ visible, onClose, onCambiar }: CambiarClaveModalProps) {
    const [datos, setDatos] = useState(VACIO);
    const [error, setError] = useState('');
    const { enviando, enviar } = useEnvio();

    // Las contraseñas no se quedan en memoria al cerrar.
    useEffect(() => {
        setDatos(VACIO);
        setError('');
    }, [visible]);

    const guardar = () => {
        const { actual, nueva, repetida } = datos;
        const problema = !actual ? 'Escribe tu contraseña actual.'
            : problemaClave(nueva)
            ?? (nueva !== repetida ? 'Las contraseñas nuevas no coinciden.'
            : nueva.trim() === actual.trim() ? 'La contraseña nueva debe ser distinta de la actual.' : null);
        setError(problema ?? '');
        if (problema) return;
        enviar(async () => {
            const resultado = await onCambiar(actual, nueva);
            if (resultado.success) onClose();
            else setError(resultado.error ?? 'No se pudo cambiar la contraseña.');
        });
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.overlay}>
                <View style={styles.content}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Cambiar contraseña</Text>
                        <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" style={styles.cerrar}>
                            <Feather name="x" size={24} color={appTheme.colors.text} />
                        </TouchableOpacity>
                    </View>
                    <ScrollView keyboardShouldPersistTaps="handled">
                        {CAMPOS.map(({ id, etiqueta, autoComplete }) => (
                            <View key={id} style={styles.campo}>
                                <Text style={styles.label}>{etiqueta}</Text>
                                <TextInput
                                    style={styles.input}
                                    accessibilityLabel={etiqueta}
                                    value={datos[id]}
                                    onChangeText={(texto) => setDatos((d) => ({ ...d, [id]: texto }))}
                                    secureTextEntry
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    autoComplete={autoComplete}
                                />
                            </View>
                        ))}
                        <Text style={styles.reglas}>{REGLAS_CLAVE}</Text>
                        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
                        <TouchableOpacity
                            style={[styles.boton, enviando && { opacity: 0.7 }]}
                            onPress={guardar}
                            disabled={enviando}
                            accessibilityRole="button"
                            accessibilityLabel="Cambiar contraseña"
                        >
                            <Text style={styles.botonTexto}>{enviando ? 'Guardando…' : 'Cambiar contraseña'}</Text>
                        </TouchableOpacity>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    content: { backgroundColor: appTheme.colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    title: { fontSize: 20, fontWeight: '700', color: appTheme.colors.text },
    cerrar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    campo: { marginBottom: 16 },
    label: { fontSize: 14, fontWeight: '600', color: appTheme.colors.text, marginBottom: 8 },
    input: { backgroundColor: appTheme.colors.backgroundCard, borderRadius: 12, padding: 14, fontSize: 16, color: appTheme.colors.text },
    reglas: { fontSize: 13, color: appTheme.colors.textSecondary, marginBottom: 16 },
    error: { fontSize: 14, color: appTheme.colors.error, marginBottom: 16 },
    boton: { backgroundColor: appTheme.colors.primary, borderRadius: 12, padding: 16, alignItems: 'center' },
    botonTexto: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});
