// mobile/src/components/modules/auth/LoginScreen.tsx
// Pantalla de Login móvil alineada al Login Web (#050811 / #090d16) con logos dinámicos de Arkora y Diaconía

import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { APP_VERSION_NAME } from '../../../config/server';
import { useMobileAuth } from '../../../context/AuthContext';
import { arkoraApi } from '../../../services/arkoraApi';
import type { SystemConfig } from '../../../types/mobile.types';
import { COLORS, RADII, TOUCH_TARGET_MIN } from '../../../theme/tokens';
import { ScannerModal } from '../../ScannerModal';
import { MButton, MInput, mobileToast } from '../../ui/MobilePrimitives';

type BrandingInfo = SystemConfig['institucion'];

export function LoginScreen() {
  const { signIn, serverUrl, updateServerUrl } = useMobileAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [branding, setBranding] = useState<BrandingInfo | null>(null);
  const [showServerBox, setShowServerBox] = useState(false);
  const [serverDraft, setServerDraft] = useState(serverUrl);
  const [testingConn, setTestingConn] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  const loadBranding = useCallback(async () => {
    const res = await arkoraApi.getPublicBranding();
    if (res.success && res.data) {
      setBranding(res.data);
    }
  }, []);

  useEffect(() => {
    void loadBranding();
  }, [loadBranding, serverUrl]);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      mobileToast.error('Ingrese correo y contraseña');
      return;
    }

    setSubmitting(true);
    try {
      const res = await signIn(email.trim(), password);
      if (!res.ok) {
        mobileToast.error(res.error ?? 'Credenciales incorrectas');
      } else {
        mobileToast.success('¡Bienvenido a Arkora Móvil!');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAndTestServer = async () => {
    setTestingConn(true);
    try {
      const saved = await updateServerUrl(serverDraft);
      setServerDraft(saved);
      const ping = await arkoraApi.testServerConnection();
      if (ping.success) {
        await loadBranding();
        mobileToast.success(`Conectado a ${saved}`);
        setShowServerBox(false);
      } else {
        mobileToast.error(ping.error.message);
      }
    } finally {
      setTestingConn(false);
    }
  };

  const logoSistema = branding?.logoSistema ?? null;
  const logoInstitucion = branding?.logoInformes ?? null;
  const nombreInst = branding?.nombre || 'Diaconía FRIF - IFD';
  const deptoInst = branding?.departamento || 'Sistema Arkora TI';

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Tarjeta maestra oscura inspirada en el Login Web */}
        <View style={styles.loginCard}>
          {/* Cabecera visual: Logos configurados de Arkora y Diaconía */}
          <View style={styles.brandSection}>
            <View style={styles.logosRow}>
              <View style={styles.logoFrame}>
                {logoSistema ? (
                  <Image
                    source={{ uri: logoSistema }}
                    style={styles.logoImg}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={styles.fallbackBadge}>
                    <Text style={styles.fallbackLetter}>A</Text>
                  </View>
                )}
              </View>

              {logoInstitucion ? (
                <View style={styles.logoFrameWide}>
                  <Image
                    source={{ uri: logoInstitucion }}
                    style={styles.logoImg}
                    resizeMode="contain"
                  />
                </View>
              ) : null}
            </View>

            <Text style={styles.brandTitle}>Arkora</Text>
            <Text style={styles.instName}>{nombreInst}</Text>
            <Text style={styles.instSub} numberOfLines={1}>
              {deptoInst}
            </Text>
          </View>

          {/* Formulario */}
          <View style={styles.formSection}>
            <View style={styles.darkField}>
              <Text style={styles.darkLabel}>CORREO ELECTRÓNICO / USUARIO</Text>
              <View style={styles.darkInputBox}>
                <Ionicons name="mail-outline" size={17} color="#94a3b8" />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  style={styles.darkInput}
                />
              </View>
            </View>

            <View style={styles.darkField}>
              <Text style={styles.darkLabel}>CONTRASEÑA</Text>
              <View style={styles.darkInputBox}>
                <Ionicons name="lock-closed-outline" size={17} color="#94a3b8" />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.darkInput}
                />
                <Pressable onPress={() => setShowPass((p) => !p)} hitSlop={10}>
                  <Ionicons
                    name={showPass ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color="#94a3b8"
                  />
                </Pressable>
              </View>
            </View>

            <MButton
              title="Iniciar Sesión"
              icon="arrow-forward-outline"
              loading={submitting}
              onPress={() => void handleLogin()}
            />
          </View>
        </View>

        {/* Configuración del servidor local */}
        <View style={styles.serverCard}>
          <Pressable
            onPress={() => setShowServerBox((prev) => !prev)}
            style={styles.serverHeader}
          >
            <View style={styles.serverHeaderLeft}>
              <Ionicons name="server-outline" size={16} color="#60a5fa" />
              <Text style={styles.serverLabel} numberOfLines={1}>
                Servidor: {serverUrl}
              </Text>
            </View>
            <Text style={styles.serverToggle}>
              {showServerBox ? 'Cerrar' : 'Cambiar'}
            </Text>
          </Pressable>

          {showServerBox && (
            <View style={styles.serverForm}>
              <MInput
                label="Dirección del Servidor Arkora (Red Local / Dominio)"
                value={serverDraft}
                onChangeText={setServerDraft}
                autoCapitalize="none"
                keyboardType="url"
              />
              <View style={styles.serverActions}>
                <MButton
                  title="Escanear QR"
                  variant="outline"
                  compact
                  icon="qr-code-outline"
                  onPress={() => setScannerOpen(true)}
                  style={{ flex: 1 }}
                />
                <MButton
                  title="Guardar y Probar"
                  compact
                  icon="checkmark-circle-outline"
                  loading={testingConn}
                  onPress={() => void handleSaveAndTestServer()}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          )}
        </View>

        <Text style={styles.footerVersion}>Arkora Móvil v{APP_VERSION_NAME} · Android</Text>
      </ScrollView>

      <ScannerModal
        visible={scannerOpen}
        title="Escanear QR del Servidor Arkora"
        onClose={() => setScannerOpen(false)}
        onScanned={(code) => {
          setScannerOpen(false);
          void (async () => {
            const updated = await updateServerUrl(code);
            setServerDraft(updated);
            await loadBranding();
            mobileToast.success(`Servidor configurado: ${updated}`);
          })();
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#050811',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 18,
    gap: 14,
  },
  loginCard: {
    backgroundColor: '#090d16',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
    elevation: 8,
  },
  brandSection: {
    backgroundColor: '#0c162b',
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    gap: 4,
  },
  logosRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 6,
  },
  logoFrame: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoFrameWide: {
    height: 56,
    minWidth: 110,
    maxWidth: 170,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  fallbackBadge: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackLetter: {
    color: '#ffffff',
    fontSize: 26,
    fontWeight: '900',
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  instName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#93c5fd',
    textTransform: 'uppercase',
  },
  instSub: {
    fontSize: 11,
    color: '#94a3b8',
  },
  formSection: {
    padding: 18,
    gap: 14,
  },
  darkField: {
    gap: 6,
  },
  darkLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#cbd5e1',
    letterSpacing: 0.4,
  },
  darkInputBox: {
    minHeight: TOUCH_TARGET_MIN,
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.28)',
    borderRadius: RADII.control,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  darkInput: {
    flex: 1,
    fontSize: 14,
    color: '#f8fafc',
    paddingVertical: 8,
  },
  serverCard: {
    backgroundColor: '#0f172a',
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 12,
    gap: 10,
  },
  serverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  serverHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  serverLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#e2e8f0',
    flex: 1,
  },
  serverToggle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#60a5fa',
  },
  serverForm: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.control,
    padding: 10,
    gap: 10,
  },
  serverActions: {
    flexDirection: 'row',
    gap: 8,
  },
  footerVersion: {
    textAlign: 'center',
    fontSize: 11,
    color: '#64748b',
  },
});
