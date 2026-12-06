// mobile/src/components/ScannerModal.tsx
// Escáner nativo de cámara (QR y Código de Barras) para localizar etiquetas de equipos (05-03654) o servidor LAN

import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII } from '../theme/tokens';
import { MButton } from './ui/MobilePrimitives';

export interface ScannerModalProps {
  visible: boolean;
  title?: string;
  onClose: () => void;
  onScanned: (code: string) => void;
}

export function ScannerModal({
  visible,
  title = 'Escanear Código de Activo',
  onClose,
  onScanned,
}: ScannerModalProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [locked, setLocked] = useState(false);

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Ionicons name="qr-code-outline" size={20} color={COLORS.white} />
            <Text style={styles.headerTitle}>{title}</Text>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={COLORS.white} />
          </Pressable>
        </View>

        {!permission?.granted ? (
          <View style={styles.permCard}>
            <Ionicons name="camera-outline" size={44} color={COLORS.primary} />
            <Text style={styles.permTitle}>Permiso de Cámara Requerido</Text>
            <MButton
              title="Autorizar Cámara"
              icon="camera"
              onPress={() => {
                void requestPermission();
              }}
            />
          </View>
        ) : (
          <View style={styles.cameraContainer}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{
                barcodeTypes: ['qr', 'code128', 'code39', 'ean13', 'ean8', 'pdf417'],
              }}
              onBarcodeScanned={(event) => {
                if (locked || !event.data) return;
                setLocked(true);
                const raw = event.data.trim();
                onScanned(raw);
                setTimeout(() => setLocked(false), 1500);
              }}
            />
            <View style={styles.reticleOverlay} pointerEvents="none">
              <View style={styles.reticleBox} />
              <Text style={styles.reticleLabel}>
                Apunte al código QR o etiqueta del equipo
              </Text>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#141515',
  },
  header: {
    paddingTop: 44,
    paddingBottom: 14,
    paddingHorizontal: 16,
    backgroundColor: '#1f2120',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
  closeBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permCard: {
    margin: 24,
    padding: 24,
    borderRadius: RADII.card,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    gap: 14,
  },
  permTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  reticleOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  reticleBox: {
    width: 240,
    height: 240,
    borderRadius: 12,
    borderWidth: 2.5,
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(0,120,212,0.08)',
  },
  reticleLabel: {
    color: COLORS.white,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    fontSize: 12,
    fontWeight: '600',
  },
});
