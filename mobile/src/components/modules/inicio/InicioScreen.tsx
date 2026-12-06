// mobile/src/components/modules/inicio/InicioScreen.tsx
// Pantalla principal de Inicio con KPIs reales en vivo, acceso rápido de escáner y órdenes recientes

import React from 'react';
import {
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMobileAuth } from '../../../context/AuthContext';
import { useMobileDashboardSummary, useMobileOrdenes } from '../../../hooks/useMobileQueries';
import { COLORS, PROGRESS_BAR_HEIGHT, RADII } from '../../../theme/tokens';
import { MBadge, MButton } from '../../ui/MobilePrimitives';

export interface InicioScreenProps {
  onNavigateTab: (tab: string, scannedTag?: string) => void;
  onOpenGlobalScanner: () => void;
}

export function InicioScreen({
  onNavigateTab,
  onOpenGlobalScanner,
}: InicioScreenProps) {
  const { user, mobileConfig, serverUrl } = useMobileAuth();
  const { data: summary, isRefetching, refetch } = useMobileDashboardSummary();
  const { data: recentOrdersRes, refetch: refetchOrders } = useMobileOrdenes({
    search: '',
    estado: '',
  });

  const recentOrders = recentOrdersRes?.success ? recentOrdersRes.data.slice(0, 5) : [];
  const eqTotal = summary?.equipos?.total ?? 0;
  const eqOperativos = summary?.equipos?.operativos ?? 0;
  const pctOperativo = eqTotal > 0 ? Math.round((eqOperativos / eqTotal) * 100) : 0;

  const ordActivas =
    (summary?.ordenes?.creados ?? 0) + (summary?.ordenes?.enProceso ?? 0);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => {
            void refetch();
            void refetchOrders();
          }}
          colors={[COLORS.primary]}
        />
      }
    >
      {/* Bienvenida compacta */}
      <View style={styles.welcomeCard}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.welcomeName}>{user?.name}</Text>
          <Text style={styles.welcomeRole}>
            Rol: {user?.role} · {serverUrl.replace(/^https?:\/\//, '')}
          </Text>
        </View>
        {mobileConfig.modulos.escanerQr && (
          <MButton
            title="Escanear"
            compact
            icon="qr-code-outline"
            onPress={onOpenGlobalScanner}
          />
        )}
      </View>

      {/* Aviso operativo administrable desde Web / Android */}
      {Boolean(mobileConfig.avisoOperativo) && (
        <View style={styles.noticeBanner}>
          <Ionicons name="megaphone-outline" size={18} color={COLORS.primary} />
          <Text style={styles.noticeText}>{mobileConfig.avisoOperativo}</Text>
        </View>
      )}

      {/* Aviso de actualización APK disponible */}
      {summary?.updateInfo?.actualizacionDisponible &&
        summary.updateInfo.versionActualServidor && (
          <View style={styles.updateBanner}>
            <View style={{ flex: 1 }}>
              <Text style={styles.updateTitle}>
                Nueva versión v{summary.updateInfo.versionActualServidor.version_nombre} disponible
              </Text>
            </View>
            <MButton
              title="Descargar APK"
              compact
              variant="outline"
              icon="download-outline"
              onPress={() => {
                void Linking.openURL(`${serverUrl}/api/v1/app-movil/descargar`);
              }}
            />
          </View>
        )}

      {/* Tarjetas KPI reales 2x2 */}
      <View style={styles.kpiGrid}>
        <Pressable
          style={styles.kpiCard}
          onPress={() => mobileConfig.modulos.equipos && onNavigateTab('equipos')}
        >
          <View style={styles.kpiTop}>
            <Text style={styles.kpiLabel}>EQUIPOS TI</Text>
            <Ionicons name="laptop-outline" size={18} color={COLORS.primary} />
          </View>
          <Text style={[styles.kpiValue, { color: COLORS.primary }]}>{eqTotal}</Text>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${pctOperativo}%`, backgroundColor: COLORS.success },
              ]}
            />
          </View>
          <Text style={styles.kpiSub}>{pctOperativo}% operativos ({eqOperativos})</Text>
        </Pressable>

        <Pressable
          style={styles.kpiCard}
          onPress={() => mobileConfig.modulos.funcionarios && onNavigateTab('funcionarios')}
        >
          <View style={styles.kpiTop}>
            <Text style={styles.kpiLabel}>FUNCIONARIOS</Text>
            <Ionicons name="people-outline" size={18} color={COLORS.success} />
          </View>
          <Text style={[styles.kpiValue, { color: COLORS.success }]}>
            {summary?.funcionarios?.total ?? 0}
          </Text>
          <Text style={styles.kpiSub}>
            {summary?.funcionarios?.totalAgencias ?? 0} agencias activas
          </Text>
        </Pressable>

        <Pressable
          style={styles.kpiCard}
          onPress={() => mobileConfig.modulos.ordenes && onNavigateTab('ordenes')}
        >
          <View style={styles.kpiTop}>
            <Text style={styles.kpiLabel}>ÓRDENES ACTIVAS</Text>
            <Ionicons name="construct-outline" size={18} color={COLORS.warning} />
          </View>
          <Text style={[styles.kpiValue, { color: COLORS.warning }]}>{ordActivas}</Text>
          <Text style={styles.kpiSub}>
            Total registradas: {summary?.ordenes?.total ?? 0}
          </Text>
        </Pressable>

        <Pressable
          style={styles.kpiCard}
          onPress={() => mobileConfig.modulos.informes && onNavigateTab('informes')}
        >
          <View style={styles.kpiTop}>
            <Text style={styles.kpiLabel}>INFORMES TI</Text>
            <Ionicons name="document-text-outline" size={18} color={COLORS.purple} />
          </View>
          <Text style={[styles.kpiValue, { color: COLORS.purple }]}>
            {summary?.informes?.total ?? 0}
          </Text>
          <Text style={styles.kpiSub}>Con exportación PDF</Text>
        </Pressable>
      </View>

      {/* Últimas órdenes de servicio */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Últimas Órdenes de Servicio</Text>
          {mobileConfig.modulos.ordenes && (
            <Pressable onPress={() => onNavigateTab('ordenes')}>
              <Text style={styles.linkText}>Ver todas</Text>
            </Pressable>
          )}
        </View>

        {recentOrders.length === 0 ? (
          <Text style={styles.emptyText}>No hay órdenes registradas</Text>
        ) : (
          recentOrders.map((ord) => (
            <Pressable
              key={ord.id}
              onPress={() => mobileConfig.modulos.ordenes && onNavigateTab('ordenes')}
              style={styles.orderRow}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.orderCode}>
                  {ord.numero_orden} · {ord.equipo.numero_etiqueta}
                </Text>
                <Text style={styles.orderMeta} numberOfLines={1}>
                  {ord.funcionario.nombre} · {ord.equipo.marca.nombre} {ord.equipo.modelo.nombre}
                </Text>
              </View>
              <MBadge
                label={ord.estado.replace('_', ' ').toUpperCase()}
                variant={
                  ord.estado === 'finalizado' || ord.estado === 'entregado'
                    ? 'success'
                    : ord.estado === 'en_proceso'
                    ? 'warning'
                    : 'info'
                }
              />
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  content: {
    padding: 12,
    gap: 12,
  },
  welcomeCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  welcomeName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  welcomeRole: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  noticeBanner: {
    backgroundColor: COLORS.primaryTint,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    borderRadius: RADII.card,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  updateBanner: {
    backgroundColor: COLORS.warningTint,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: RADII.card,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  updateTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kpiCard: {
    width: '48.6%',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 6,
  },
  kpiTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  kpiSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  progressTrack: {
    height: PROGRESS_BAR_HEIGHT,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.sidebar,
    overflow: 'hidden',
  },
  progressFill: {
    height: PROGRESS_BAR_HEIGHT,
    borderRadius: RADII.pill,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  emptyText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    paddingVertical: 10,
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  orderCode: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  orderMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});
