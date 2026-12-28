import { appTheme } from '@/constants/appTheme';
import { mensajeDe } from '@/services/api';
import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '@/components/Texto';
import { Modal } from '@/components/Hoja';

interface EditProfileModalProps {
    visible: boolean;
    onClose: () => void;
    userData: {
        name: string;
        email: string;
        role: string;
    };
    onSave: (data: { name: string; email: string; role: string; passwordActual?: string }) => Promise<boolean>;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
    visible,
    onClose,
    userData,
    onSave,
}) => {
    const [name, setName] = useState(userData.name);
    const [email, setEmail] = useState(userData.email);
    const [role, setRole] = useState(userData.role);
    const [clave, setClave] = useState('');
    const [loading, setLoading] = useState(false);
    const cambiaCorreo = email.trim().toLowerCase() !== userData.email.toLowerCase();

    React.useEffect(() => {
        if (visible) {
            setName(userData.name);
            setEmail(userData.email);
            setRole(userData.role);
            setClave('');
        }
    }, [visible, userData]);

    const handleSave = async () => {
        if (!name.trim() || !email.trim()) {
            alert('El nombre y el correo son obligatorios');
            return;
        }

        // Basic email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email.trim())) {
            alert('Escribe un correo válido');
            return;
        }

        if (cambiaCorreo && !clave) {
            alert('Escribe tu contraseña actual para cambiar el correo');
            return;
        }

        setLoading(true);
        try {
            const success = await onSave({
                name: name.trim(),
                email: email.trim(),
                role: role.trim(),
                ...(cambiaCorreo && { passwordActual: clave }),
            });

            if (success) {
                alert('Perfil actualizado correctamente');
                onClose();
            }
        } catch (error) {
            alert(mensajeDe(error, 'No se pudo actualizar el perfil'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.modalContainer}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Editar Perfil</Text>
                        <TouchableOpacity onPress={onClose} disabled={loading} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={12}>
                            <Feather name="x" size={24} color={appTheme.colors.text} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.form}>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Nombre</Text>
                            <TextInput
                                style={styles.input}
                                accessibilityLabel="Nombre"
                                value={name}
                                onChangeText={setName}
                                placeholder="Ingresa tu nombre"
                                placeholderTextColor={appTheme.colors.textSecondary}
                                editable={!loading}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Email</Text>
                            <TextInput
                                style={styles.input}
                                accessibilityLabel="Correo electrónico"
                                value={email}
                                onChangeText={setEmail}
                                placeholder="Ingresa tu email"
                                placeholderTextColor={appTheme.colors.textSecondary}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                editable={!loading}
                            />
                        </View>

                        {cambiaCorreo && (
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Contraseña actual</Text>
                                <TextInput
                                    style={styles.input}
                                    accessibilityLabel="Contraseña actual"
                                    value={clave}
                                    onChangeText={setClave}
                                    placeholder="Necesaria para cambiar el correo"
                                    placeholderTextColor={appTheme.colors.textSecondary}
                                    secureTextEntry
                                    autoCapitalize="none"
                                    editable={!loading}
                                />
                            </View>
                        )}

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Rol</Text>
                            <TextInput
                                style={styles.input}
                                value={role}
                                onChangeText={setRole}
                                placeholder="Ingresa tu rol"
                                placeholderTextColor={appTheme.colors.textSecondary}
                                editable={!loading}
                            />
                        </View>
                    </View>

                    <View style={styles.buttonContainer}>
                        <TouchableOpacity
                            style={[styles.button, styles.cancelButton]}
                            onPress={onClose}
                            disabled={loading}
                        >
                            <Text style={styles.cancelButtonText}>Cancelar</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.button, styles.saveButton, loading && styles.disabledButton]}
                            onPress={handleSave}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.saveButtonText}>Guardar</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'transparent',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: appTheme.colors.background,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingTop: 20,
        paddingHorizontal: 20,
        paddingBottom: 40,
        maxHeight: '80%',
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
        fontWeight: '600',
        color: appTheme.colors.text,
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
    buttonContainer: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 24,
    },
    button: {
        flex: 1,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButton: {
        backgroundColor: appTheme.colors.linea,
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: appTheme.colors.text,
    },
    saveButton: {
        backgroundColor: appTheme.colors.primary,
    },
    saveButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#fff',
    },
    disabledButton: {
        opacity: 0.5,
    },
});
