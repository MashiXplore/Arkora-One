// mobile/src/components/modules/ordenes/OrdenesScreen.tsx
// Módulo móvil de Órdenes de Servicio: Flujo desacoplado, Barra de Prioridad, Observaciones dinámicas, Cierre directo y PDF

import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useMobileAuth } from '../../../context/AuthContext';
import {
  useMobileDashboardSummary,
  useMobileEquipos,
  useMobileFuncionarios,
  useMobileOrdenes,
  useMobileUsersList,
} from '../../../hooks/useMobileQueries';
import { arkoraApi } from '../../../services/arkoraApi';
import { COLORS, RADII } from '../../../theme/tokens';
import type {
  EstadoOrden,
  OrdenEntity,
  Prioridad,
  TipoServicio,
} from '../../../types/mobile.types';
import { shareOrdenPdf } from '../../../utils/mobilePdf';
import {
  MBadge,
  MButton,
  MInput,
  MObservationList,
  MPriorityBar,
  MSelect,
  MSheetModal,
  mobileToast,
} from '../../ui/MobilePrimitives';

const METRICS_KEY = 'arkora_metrics_visible_ordenes';
const CUSTOM_TIPOS_KEY = 'arkora_custom_tipos_servicio';

const BASE_TIPOS: { value: string; label: string; baseEnum: TipoServicio }[] = [
  { value: 'reparacion', label: 'Reparación', baseEnum: 'reparacion' },
  { value: 'mantenimiento_preventivo', label: 'Mant. Preventivo', baseEnum: 'mantenimiento_preventivo' },
  { value: 'mantenimiento_correctivo', label: 'Mant. Correctivo', baseEnum: 'mantenimiento_correctivo' },
  { value: 'diagnostico', label: 'Diagnóstico', baseEnum: 'diagnostico' },
  { value: 'instalacion', label: 'Instalación', baseEnum: 'instalacion' },
];

export function OrdenesScreen() {
  const qc = useQueryClient();
  const { user, can, systemConfig, mobileConfig } = useMobileAuth();

  const [showMetrics, setShowMetrics] = useState(false);
  const [search, setSearch] = useState('');
  const [tabFilter, setTabFilter] = useState<'todas' | 'mias' | EstadoOrden>('todas');
  const [customTipos, setCustomTipos] = useState<string[]>([]);

  const [detailOrder, setDetailOrder] = useState<OrdenEntity | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  // Campos de creación siguiendo exactamente las reglas de OrdenCreateModal
  const [funcionarioId, setFuncionarioId] = useState('');
  const [equipoId, setEquipoId] = useState('');
  const [tecnicoId, setTecnicoId] = useState('');
  const [tipoSelected, setTipoSelected] = useState('reparacion');
  const [prioridad, setPrioridad] = useState<Prioridad>('media');
  const [diagnostico, setDiagnostico] = useState('');
  const [observaciones, setObservaciones] = useState<string[]>([]);
  const [cerrarDirecto, setCerrarDirecto] = useState(false);
  const [solucionDirecta, setSolucionDirecta] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void AsyncStorage.getItem(METRICS_KEY).then((v) => {
      if (v === 'true') setShowMetrics(true);
    });
    void AsyncStorage.getItem(CUSTOM_TIPOS_KEY).then((raw) => {
      if (raw) {
        try {
          setCustomTipos(JSON.parse(raw) as string[]);
        } catch {
          // ignore
        }
      }
    });
  }, []);

  const toggleMetrics = () => {
    const next = !showMetrics;
    setShowMetrics(next);
    void AsyncStorage.setItem(METRICS_KEY, String(next));
  };

  const estadoParam: EstadoOrden | '' =
    tabFilter === 'todas' || tabFilter === 'mias' ? '' : tabFilter;
  const tecnicoParam = tabFilter === 'mias' && user ? user.userId : undefined;

  const { data: listRes, isLoading, isRefetching, refetch } = useMobileOrdenes({
    search,
    estado: estadoParam,
    id_tecnico: tecnicoParam,
  });
  const { data: summary } = useMobileDashboardSummary();
  const { data: funcsRes } = useMobileFuncionarios({ search: '' });
  const { data: equiposRes } = useMobileEquipos({ search: '', estadoOperativo: '' });
  const { data: usersRes } = useMobileUsersList();

  const ordenes = listRes?.success ? listRes.data : [];
  const funcionarios = funcsRes?.success ? funcsRes.data : [];
  const equipos = equiposRes?.success ? equiposRes.data : [];
  const users = usersRes?.success ? usersRes.data : [];

  const selectedFuncObj = funcionarios.find((f) => String(f.id) === funcionarioId);
  const selectedEquipoObj = equipos.find((e) => String(e.id) === equipoId);

  const allTipoOptions = [
    ...BASE_TIPOS.map((t) => ({ value: t.value, label: t.label })),
    ...customTipos.map((ct) => ({ value: `custom:${ct}`, label: ct })),
  ];

  const openCreateModal = () => {
    setFuncionarioId('');
    setEquipoId('');
    setTecnicoId(user ? String(user.userId) : '');
    setTipoSelected('reparacion');
    setPrioridad('media');
    setDiagnostico('');
    setObservaciones([]);
    setCerrarDirecto(false);
    setSolucionDirecta('');
    setFormOpen(true);
  };

  const handleCreateOrden = async () => {
    if (!funcionarioId || !equipoId) {
      mobileToast.error('Seleccione funcionario y código de equipo');
      return;
    }
    if (cerrarDirecto && !solucionDirecta.trim()) {
      mobileToast.error('Ingrese la Solución Aplicada para cerrar el servicio');
      return;
    }

    const isCustom = tipoSelected.startsWith('custom:');
    const baseTipo: TipoServicio = isCustom
      ? 'reparacion'
      : (tipoSelected as TipoServicio);
    const customLabel = isCustom ? tipoSelected.replace(/^custom:/, '') : undefined;

    setSaving(true);
    try {
      const res = await arkoraApi.createOrden({
        id_funcionario: Number(funcionarioId),
        id_equipo: Number(equipoId),
        id_recepcion: user?.userId ?? 1,
        id_tecnico: tecnicoId ? Number(tecnicoId) : null,
        tipo_servicio: baseTipo,
        prioridad,
        estado: cerrarDirecto ? 'finalizado' : 'creado',
        diagnostico_inicial: diagnostico.trim() || null,
        especificaciones: {
          observaciones_lista: observaciones,
          ...(customLabel ? { tipo_servicio_custom: customLabel } : {}),
          ...(cerrarDirecto ? { solucion_aplicada: solucionDirecta.trim() } : {}),
        },
      });

      if (res.success) {
        mobileToast.success(
          cerrarDirecto ? 'Orden creada y finalizada' : 'Orden de servicio creada'
        );
        setFormOpen(false);
        void qc.invalidateQueries({ queryKey: ['mobile-ordenes'] });
        void qc.invalidateQueries({ queryKey: ['mobile-equipos'] });
        void qc.invalidateQueries({ queryKey: ['mobile-dashboard'] });
      } else {
        mobileToast.error(res.error.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleChangeStatus = async (orden: OrdenEntity, nextEstado: EstadoOrden) => {
    const res = await arkoraApi.updateOrden(orden.id, { estado: nextEstado });
    if (res.success) {
      mobileToast.success(`Estado cambiado a ${nextEstado.replace('_', ' ')}`);
      setDetailOrder(res.data);
      void qc.invalidateQueries({ queryKey: ['mobile-ordenes'] });
      void qc.invalidateQueries({ queryKey: ['mobile-equipos'] });
      void qc.invalidateQueries({ queryKey: ['mobile-dashboard'] });
    } else {
      mobileToast.error(res.error.message);
    }
  };

  const handleDeleteOrden = (orden: OrdenEntity) => {
    Alert.alert('Eliminar Orden', `¿Eliminar la orden ${orden.numero_orden}?`, [
      { text: 'No', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            const out = await arkoraApi.deleteOrden(orden.id);
            if (out.success) {
              mobileToast.success('Orden eliminada');
              setDetailOrder(null);
              void qc.invalidateQueries({ queryKey: ['mobile-ordenes'] });
            } else {
              mobileToast.error(out.error.message);
            }
          })();
        },
      },
    ]);
  };

  const ordMetrics = summary?.ordenes;

  return (
    <View style={styles.container}>
      <View style={styles.topActions}>
        <MButton
          title={showMetrics ? 'Ocultar Métricas' : 'Métricas'}
          variant="outline"
          compact
          icon={showMetrics ? 'eye-off-outline' : 'bar-chart-outline'}
          onPress={toggleMetrics}
        />
        {can('work-orders', 'create') && (
          <MButton
            title="Crear Orden"
            compact
            icon="add"
            onPress={openCreateModal}
          />
        )}
      </View>

      {showMetrics && ordMetrics && (
        <View style={styles.metricsCard}>
          <View style={styles.metricsRow}>
            <View style={styles.metricItem}>
              <Text style={[styles.metricNum, { color: COLORS.primary }]}>
                {ordMetrics.creados}
              </Text>
              <Text style={styles.metricSub}>Creadas</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={[styles.metricNum, { color: COLORS.warning }]}>
                {ordMetrics.enProceso}
              </Text>
              <Text style={styles.metricSub}>En Proceso</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={[styles.metricNum, { color: COLORS.success }]}>
                {ordMetrics.finalizados}
              </Text>
              <Text style={styles.metricSub}>Finalizadas</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={[styles.metricNum, { color: COLORS.purple }]}>
                {ordMetrics.entregados}
              </Text>
              <Text style={styles.metricSub}>Entregadas</Text>
            </View>
          </View>
        </View>
      )}

      {/* Búsqueda + Pestañas rápidas */}
      <View style={styles.filterBox}>
        <View style={styles.searchRow}>
          <Ionicons name="search" size={16} color={COLORS.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.searchInput}
          />
          {Boolean(search) && (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={17} color={COLORS.textMuted} />
            </Pressable>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[
              { id: 'todas' as const, label: 'Todas' },
              { id: 'mias' as const, label: 'Mis Asignadas' },
              { id: 'creado' as const, label: 'Creado' },
              { id: 'en_proceso' as const, label: 'En Proceso' },
              { id: 'finalizado' as const, label: 'Finalizado' },
              { id: 'entregado' as const, label: 'Entregado' },
            ].map((t) => {
              const active = tabFilter === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setTabFilter(t.id)}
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
      </View>

      <FlatList
        data={ordenes}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 24, gap: 8 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching || isLoading}
            onRefresh={() => void refetch()}
            colors={[COLORS.primary]}
          />
        }
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => setDetailOrder(item)}>
            <View style={styles.cardHeader}>
              <Text style={styles.orderCode}>
                {item.numero_orden} · {item.equipo.numero_etiqueta}
              </Text>
              <MBadge
                label={item.estado.replace('_', ' ').toUpperCase()}
                variant={
                  item.estado === 'finalizado' || item.estado === 'entregado'
                    ? 'success'
                    : item.estado === 'en_proceso'
                    ? 'warning'
                    : item.estado === 'cancelado'
                    ? 'danger'
                    : 'info'
                }
              />
            </View>
            <Text style={styles.cardSub}>
              {item.equipo.tipo_equipo.nombre} · {item.equipo.marca.nombre}{' '}
              {item.equipo.modelo.nombre}
            </Text>
            <Text style={styles.cardCustodian}>
              Solicitante: {item.funcionario.nombre} · Prioridad: {item.prioridad.toUpperCase()}
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>No hay órdenes para mostrar</Text>
            </View>
          ) : undefined
        }
      />

      {/* Detalle de la Orden + Acciones de Estado y PDF */}
      <MSheetModal
        visible={Boolean(detailOrder)}
        title={detailOrder ? `Orden ${detailOrder.numero_orden}` : 'Orden'}
        icon="construct-outline"
        onClose={() => setDetailOrder(null)}
        footer={
          detailOrder ? (
            <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'space-between' }}>
              {can('work-orders', 'delete') ? (
                <MButton
                  title="Eliminar"
                  variant="danger"
                  compact
                  icon="trash-outline"
                  onPress={() => handleDeleteOrden(detailOrder)}
                />
              ) : (
                <View />
              )}
              {mobileConfig.permitirCompartirPdf && (
                <MButton
                  title="Compartir PDF"
                  compact
                  icon="share-social-outline"
                  onPress={() => void shareOrdenPdf(detailOrder, systemConfig)}
                />
              )}
            </View>
          ) : undefined
        }
      >
        {detailOrder && (
          <View style={{ gap: 10 }}>
            <View style={styles.detailCard}>
              <Text style={styles.detailSectionTitle}>ACTIVO Y FUNCIONARIO</Text>
              <Text style={styles.detailStrong}>
                {detailOrder.equipo.numero_etiqueta} — {detailOrder.equipo.tipo_equipo.nombre} ·{' '}
                {detailOrder.equipo.marca.nombre}
              </Text>
              <Text style={styles.detailStrong}>Modelo: {detailOrder.equipo.modelo.nombre}</Text>
              <Text style={styles.detailLine}>
                Funcionario: {detailOrder.funcionario.nombre} (
                {detailOrder.funcionario.agencia?.nombre ?? '—'})
              </Text>
            </View>

            <View style={styles.detailCard}>
              <Text style={styles.detailSectionTitle}>DIAGNÓSTICO Y ATENCIÓN</Text>
              <Text style={styles.detailLine}>
                Servicio: {detailOrder.tipo_servicio} · Prioridad:{' '}
                {detailOrder.prioridad.toUpperCase()}
              </Text>
              <Text style={styles.detailLine}>
                Técnico: {detailOrder.tecnico?.name ?? 'Sin asignar'}
              </Text>
              <Text style={styles.detailStrong}>
                {detailOrder.diagnostico_inicial || 'Sin diagnóstico inicial'}
              </Text>
            </View>

            {can('work-orders', 'update') && (
              <View style={styles.detailCard}>
                <Text style={styles.detailSectionTitle}>CAMBIAR ESTADO DE ATENCIÓN</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                  {(
                    ['en_proceso', 'finalizado', 'entregado', 'cancelado'] as EstadoOrden[]
                  ).map((st) => (
                    <MButton
                      key={st}
                      title={st.replace('_', ' ').toUpperCase()}
                      compact
                      variant={detailOrder.estado === st ? 'primary' : 'outline'}
                      onPress={() => void handleChangeStatus(detailOrder, st)}
                    />
                  ))}
                </View>
              </View>
            )}
          </View>
        )}
      </MSheetModal>

      {/* Modal Crear Orden (Cumple Reglas 12 y 13 AGENTS.md) */}
      <MSheetModal
        visible={formOpen}
        title="Nueva Orden de Servicio"
        icon="send-outline"
        onClose={() => setFormOpen(false)}
        footer={
          <View style={styles.orderFooter}>
            <View style={styles.switchRow}>
              <Switch
                value={cerrarDirecto}
                onValueChange={setCerrarDirecto}
                trackColor={{ false: COLORS.controlBorder, true: COLORS.success }}
              />
              <Text style={styles.switchLabel}>Cerrar servicio</Text>
            </View>
            <MButton
              title="Crear Orden"
              compact
              icon="paper-plane-outline"
              loading={saving}
              onPress={() => void handleCreateOrden()}
            />
          </View>
        }
      >
        {/* 1. Selectores minimalistas desacoplados con resumen sin truncar */}
        <MSelect
          label="Funcionario Solicitante *"
          value={funcionarioId}
          options={funcionarios.map((f) => ({
            value: String(f.id),
            label: f.nombre, // Dato único: solo nombre
          }))}
          onChange={setFuncionarioId}
        />

        {selectedFuncObj && (
          <View style={styles.summaryPreview}>
            <Text style={styles.summaryPreviewText}>
              {selectedFuncObj.cargo?.nombre} · {selectedFuncObj.agencia?.nombre}
            </Text>
          </View>
        )}

        <MSelect
          label="Equipo Institucional *"
          value={equipoId}
          options={equipos.map((eq) => ({
            value: String(eq.id),
            label: eq.numero_etiqueta, // Dato único: solo código de etiqueta
          }))}
          onChange={setEquipoId}
        />

        {selectedEquipoObj && (
          <View style={styles.summaryPreview}>
            <Text style={styles.summaryPreviewText}>
              Tipo y Marca: {selectedEquipoObj.tipo_equipo?.nombre} ·{' '}
              {selectedEquipoObj.marca?.nombre}
            </Text>
            <Text style={styles.summaryModelFull}>
              Modelo: {selectedEquipoObj.modelo?.nombre}
            </Text>
          </View>
        )}

        {/* 2. Tipo de Servicio sin X + botón '+' y Barra segmentada de Prioridad */}
        <MSelect
          label="Tipo de Servicio *"
          value={tipoSelected}
          clearable={false}
          options={allTipoOptions}
          onChange={setTipoSelected}
          quickAddTitle="Agregar"
          onQuickAdd={async (nuevoTipo) => {
            const next = [...customTipos, nuevoTipo];
            setCustomTipos(next);
            await AsyncStorage.setItem(CUSTOM_TIPOS_KEY, JSON.stringify(next));
            setTipoSelected(`custom:${nuevoTipo}`);
          }}
        />

        <MPriorityBar value={prioridad} onChange={setPrioridad} />

        <MSelect
          label="Técnico Asignado"
          value={tecnicoId}
          options={users.map((u) => ({
            value: String(u.id),
            label: u.name,
          }))}
          onChange={setTecnicoId}
        />

        {/* 3. Diagnóstico, Lista Dinámica de Observaciones y Cierre Directo */}
        <MInput
          label="Diagnóstico / Motivo de Ingreso"
          value={diagnostico}
          onChangeText={setDiagnostico}
          multiline
        />

        <MObservationList
          label="Observaciones"
          items={observaciones}
          onChange={setObservaciones}
        />

        {cerrarDirecto && (
          <MInput
            label="Solución Aplicada *"
            value={solucionDirecta}
            onChangeText={setSolucionDirecta}
            multiline
          />
        )}
      </MSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.canvas },
  topActions: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricsCard: {
    marginHorizontal: 12,
    marginBottom: 8,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
  },
  metricsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  metricItem: { alignItems: 'center' },
  metricNum: { fontSize: 17, fontWeight: '800' },
  metricSub: { fontSize: 10, color: COLORS.textSecondary, fontWeight: '600' },
  filterBox: { paddingHorizontal: 12, paddingBottom: 8, gap: 8 },
  searchRow: {
    minHeight: 42,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.controlBorder,
    borderRadius: RADII.control,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADII.control,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryTint },
  chipText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  chipTextActive: { color: COLORS.primary, fontWeight: '700' },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderCode: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  cardSub: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  cardCustodian: { fontSize: 12, color: COLORS.textSecondary },
  emptyWrap: { padding: 32, alignItems: 'center' },
  emptyText: { fontSize: 13, color: COLORS.textSecondary },
  detailCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 5,
  },
  detailSectionTitle: { fontSize: 10, fontWeight: '800', color: COLORS.textSecondary },
  detailStrong: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  detailLine: { fontSize: 12, color: COLORS.textSecondary },
  summaryPreview: {
    backgroundColor: COLORS.primaryTint,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    borderRadius: RADII.control,
    padding: 8,
    gap: 2,
  },
  summaryPreviewText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  summaryModelFull: { fontSize: 13, color: COLORS.textPrimary, fontWeight: '700' },
  orderFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  switchLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
});
