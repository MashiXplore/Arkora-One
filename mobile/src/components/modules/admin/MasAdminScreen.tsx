// mobile/src/components/modules/admin/MasAdminScreen.tsx
// Panel de Perfil y Administración Móvil (Usuarios, Dispositivos Conectados, Módulos de la App y Catálogos)

import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { APP_VERSION_NAME } from '../../../config/server';
import { useMobileAuth } from '../../../context/AuthContext';
import {
  useMobileDispositivosList,
  useMobileRolesList,
  useMobileUsersList,
} from '../../../hooks/useMobileQueries';
import { arkoraApi } from '../../../services/arkoraApi';
import { COLORS, RADII } from '../../../theme/tokens';
import type { MobileModulosConfig } from '../../../types/mobile.types';
import {
  MBadge,
  MButton,
  MInput,
  MSelect,
  MSheetModal,
  mobileToast,
} from '../../ui/MobilePrimitives';

export function MasAdminScreen() {
  const qc = useQueryClient();
  const {
    user,
    isAdmin,
    serverUrl,
    mobileConfig,
    signOut,
    refreshRemoteConfigs,
  } = useMobileAuth();

  const [adminTab, setAdminTab] = useState<'perfil' | 'usuarios' | 'dispositivos' | 'modulos'>(
    'perfil'
  );

  // Nuevo Usuario (Rol Admin)
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRoleId, setNewRoleId] = useState('');
  const [savingUser, setSavingUser] = useState(false);

  // Configuración móvil editable desde Android
  const [avisoDraft, setAvisoDraft] = useState(mobileConfig.avisoOperativo);
  const [savingCfg, setSavingCfg] = useState(false);

  const { data: usersRes } = useMobileUsersList();
  const { data: rolesRes } = useMobileRolesList();
  const { data: dispRes } = useMobileDispositivosList();

  const users = usersRes?.success ? usersRes.data : [];
  const roles = rolesRes?.success ? rolesRes.data : [];
  const dispositivos = dispRes?.success ? dispRes.data : [];

  const handleCreateUser = async () => {
    if (!newName.trim() || !newUsername.trim() || !newEmail.trim() || !newPassword || !newRoleId) {
      mobileToast.error('Complete todos los campos del usuario');
      return;
    }

    setSavingUser(true);
    try {
      const res = await arkoraApi.createUser({
        name: newName.trim(),
        username: newUsername.trim(),
        email: newEmail.trim(),
        password: newPassword,
        roleId: Number(newRoleId),
      });
      if (res.success) {
        mobileToast.success('Usuario registrado');
        setUserModalOpen(false);
        void qc.invalidateQueries({ queryKey: ['mobile-users'] });
      } else {
        mobileToast.error(res.error.message);
      }
    } finally {
      setSavingUser(false);
    }
  };

  const handleToggleUserActive = async (id: number, nextActive: boolean) => {
    const res = await arkoraApi.updateUser(id, { isActive: nextActive });
    if (res.success) {
      mobileToast.success(nextActive ? 'Usuario activado' : 'Usuario desactivado');
      void qc.invalidateQueries({ queryKey: ['mobile-users'] });
    } else {
      mobileToast.error(res.error.message);
    }
  };

  const handleToggleDeviceRevoke = async (id: number, nextRevocado: boolean) => {
    const res = await arkoraApi.revocarDispositivo(id, nextRevocado);
    if (res.success) {
      mobileToast.success(nextRevocado ? 'Dispositivo revocado' : 'Dispositivo habilitado');
      void qc.invalidateQueries({ queryKey: ['mobile-dispositivos'] });
    } else {
      mobileToast.error(res.error.message);
    }
  };

  const handleToggleMobileModule = async (key: keyof MobileModulosConfig) => {
    setSavingCfg(true);
    try {
      const nextCfg = {
        ...mobileConfig,
        avisoOperativo: avisoDraft,
        modulos: {
          ...mobileConfig.modulos,
          [key]: !mobileConfig.modulos[key],
        },
      };
      const res = await arkoraApi.saveMobileAppConfig(nextCfg);
      if (res.success) {
        await refreshRemoteConfigs();
        mobileToast.success('Módulos actualizados');
      } else {
        mobileToast.error(res.error.message);
      }
    } finally {
      setSavingCfg(false);
    }
  };

  const handleSaveAviso = async () => {
    setSavingCfg(true);
    try {
      const res = await arkoraApi.saveMobileAppConfig({
        ...mobileConfig,
        avisoOperativo: avisoDraft.trim(),
      });
      if (res.success) {
        await refreshRemoteConfigs();
        mobileToast.success('Aviso operativo actualizado');
      } else {
        mobileToast.error(res.error.message);
      }
    } finally {
      setSavingCfg(false);
    }
  };

  const showAdminSections = isAdmin && mobileConfig.modulos.administracion;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Selector de sub-pestaña si es Administrador */}
      {showAdminSections && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[
              { id: 'perfil' as const, label: 'Mi Cuenta' },
              { id: 'usuarios' as const, label: 'Usuarios TI' },
              { id: 'dispositivos' as const, label: 'Dispositivos' },
              { id: 'modulos' as const, label: 'Config. Móvil' },
            ].map((t) => {
              const active = adminTab === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setAdminTab(t.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      )}

      {adminTab === 'perfil' && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>CUENTA ACTIVA</Text>
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.metaText}>{user?.email}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginVertical: 4 }}>
            <MBadge label={user?.role ?? 'Usuario'} variant="info" />
            <MBadge label={`Arkora Móvil v${APP_VERSION_NAME}`} variant="success" />
          </View>
          <Text style={styles.metaText}>Servidor conectado: {serverUrl}</Text>

          <View style={{ gap: 8, marginTop: 10 }}>
            <MButton
              title="Cerrar Sesión en este Celular"
              variant="outline"
              icon="log-out-outline"
              onPress={() => void signOut(false)}
            />
            <MButton
              title="Cerrar Sesión en Todos mis Dispositivos"
              variant="danger"
              icon="shield-outline"
              onPress={() => void signOut(true)}
            />
          </View>
        </View>
      )}

      {showAdminSections && adminTab === 'usuarios' && (
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>USUARIOS DEL SISTEMA ({users.length})</Text>
            <MButton
              title="Nuevo Usuario"
              compact
              icon="person-add-outline"
              onPress={() => {
                setNewName('');
                setNewUsername('');
                setNewEmail('');
                setNewPassword('');
                setNewRoleId(roles[0] ? String(roles[0].id) : '1');
                setUserModalOpen(true);
              }}
            />
          </View>

          {users.map((u) => (
            <View key={u.id} style={styles.itemRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.itemTitle}>{u.name}</Text>
                <Text style={styles.metaText}>
                  {u.role?.name ?? 'Rol'} · {u.email}
                </Text>
              </View>
              <Switch
                value={u.isActive}
                onValueChange={(val) => void handleToggleUserActive(u.id, val)}
                trackColor={{ false: COLORS.controlBorder, true: COLORS.success }}
              />
            </View>
          ))}
        </View>
      )}

      {showAdminSections && adminTab === 'dispositivos' && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            DISPOSITIVOS ANDROID CONECTADOS ({dispositivos.length})
          </Text>

          {dispositivos.map((d) => (
            <View key={d.id} style={styles.itemRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.itemTitle}>
                  {d.marca_modelo || d.nombre_equipo || 'Android'}
                </Text>
                <Text style={styles.metaText}>
                  {d.usuario?.name} · IP: {d.ip_ultimo || 'LAN'}
                </Text>
              </View>
              <MButton
                title={d.revocado ? 'Habilitar' : 'Revocar'}
                compact
                variant={d.revocado ? 'outline' : 'danger'}
                onPress={() => void handleToggleDeviceRevoke(d.id, !d.revocado)}
              />
            </View>
          ))}
        </View>
      )}

      {showAdminSections && adminTab === 'modulos' && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>ADMINISTRAR MÓDULOS DE LA APP ANDROID</Text>
          {(
            [
              { key: 'equipos', label: 'Módulo Equipos' },
              { key: 'funcionarios', label: 'Módulo Funcionarios' },
              { key: 'ordenes', label: 'Órdenes de Servicio' },
              { key: 'informes', label: 'Informes Técnicos' },
              { key: 'escanerQr', label: 'Escáner de Cámara QR' },
            ] as { key: keyof MobileModulosConfig; label: string }[]
          ).map((m) => (
            <View key={m.key} style={styles.itemRow}>
              <Text style={styles.itemTitle}>{m.label}</Text>
              <Switch
                disabled={savingCfg}
                value={mobileConfig.modulos[m.key]}
                onValueChange={() => void handleToggleMobileModule(m.key)}
                trackColor={{ false: COLORS.controlBorder, true: COLORS.primary }}
              />
            </View>
          ))}

          <View style={{ marginTop: 8, gap: 8 }}>
            <MInput
              label="Aviso Operativo en Pantalla de Inicio"
              value={avisoDraft}
              onChangeText={setAvisoDraft}
            />
            <MButton
              title="Guardar Aviso Operativo"
              compact
              icon="checkmark-circle-outline"
              loading={savingCfg}
              onPress={() => void handleSaveAviso()}
            />
          </View>
        </View>
      )}

      {/* Modal Nuevo Usuario */}
      <MSheetModal
        visible={userModalOpen}
        title="Registrar Usuario"
        icon="person-add-outline"
        onClose={() => setUserModalOpen(false)}
        footer={
          <MButton
            title="Crear Usuario"
            icon="checkmark-circle-outline"
            loading={savingUser}
            onPress={() => void handleCreateUser()}
          />
        }
      >
        <MInput label="Nombre Completo *" value={newName} onChangeText={setNewName} />
        <MInput
          label="Nombre de Usuario *"
          value={newUsername}
          onChangeText={setNewUsername}
          autoCapitalize="none"
        />
        <MInput
          label="Correo Institucional *"
          value={newEmail}
          onChangeText={setNewEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <MInput
          label="Contraseña Inicial *"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          autoCapitalize="none"
        />
        <MSelect
          label="Rol *"
          value={newRoleId}
          clearable={false}
          options={roles.map((r) => ({ value: String(r.id), label: r.name }))}
          onChange={setNewRoleId}
        />
      </MSheetModal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.canvas },
  content: { padding: 12, gap: 12 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.control,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryTint },
  chipText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '700' },
  chipTextActive: { color: COLORS.primary },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 11, fontWeight: '800', color: COLORS.textSecondary },
  userName: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  metaText: { fontSize: 12, color: COLORS.textSecondary },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  itemTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
});
