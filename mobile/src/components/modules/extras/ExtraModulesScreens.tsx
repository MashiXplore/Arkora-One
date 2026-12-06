// mobile/src/components/modules/extras/ExtraModulesScreens.tsx
// Pantallas móviles para Incidencias, Visitas a Agencias, Agente Arkora, Bitácora Técnica y Reportes

import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useMobileAuth } from '../../../context/AuthContext';
import { useMobileEquipos, useMobileFuncionarios } from '../../../hooks/useMobileQueries';
import { arkoraApi } from '../../../services/arkoraApi';
import { COLORS, PROGRESS_BAR_HEIGHT, RADII } from '../../../theme/tokens';
import type {
  CategoriaIncidencia,
  EstadoIncidencia,
  IncidenciaEntity,
  SeveridadIncidencia,
} from '../../../types/mobile.types';
import {
  MBadge,
  MButton,
  MInput,
  MSelect,
  MSheetModal,
  mobileToast,
} from '../../ui/MobilePrimitives';

/* ==================== 1. INCIDENCIAS ==================== */
export function IncidenciasScreen() {
  const qc = useQueryClient();
  const { can } = useMobileAuth();
  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState<EstadoIncidencia | ''>('');
  const [detail, setDetail] = useState<IncidenciaEntity | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoria, setCategoria] = useState<CategoriaIncidencia>('hardware');
  const [severidad, setSeveridad] = useState<SeveridadIncidencia>('media');
  const [equipoId, setEquipoId] = useState('');
  const [funcionarioId, setFuncionarioId] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: res, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['mobile-incidencias', search, estadoFilter],
    queryFn: () => arkoraApi.getIncidencias(search || undefined, estadoFilter),
  });
  const { data: eqRes } = useMobileEquipos({ search: '', estadoOperativo: '' });
  const { data: fnRes } = useMobileFuncionarios({ search: '' });

  const items = res?.success ? res.data : [];
  const equipos = eqRes?.success ? eqRes.data : [];
  const funcionarios = fnRes?.success ? fnRes.data : [];

  const handleCreate = async () => {
    if (!titulo.trim()) {
      mobileToast.error('Ingrese el título de la incidencia');
      return;
    }
    setSaving(true);
    try {
      const out = await arkoraApi.createIncidencia({
        titulo: titulo.trim(),
        descripcion: descripcion.trim() || null,
        categoria,
        severidad,
        equipo_id: equipoId ? Number(equipoId) : null,
        funcionario_id: funcionarioId ? Number(funcionarioId) : null,
      });
      if (out.success) {
        mobileToast.success('Incidencia reportada');
        setCreateOpen(false);
        void qc.invalidateQueries({ queryKey: ['mobile-incidencias'] });
      } else {
        mobileToast.error(out.error.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleEstado = async (item: IncidenciaEntity, estado: EstadoIncidencia) => {
    const out = await arkoraApi.updateIncidencia(item.id, { estado });
    if (out.success) {
      mobileToast.success(`Estado: ${estado}`);
      setDetail(out.data);
      void qc.invalidateQueries({ queryKey: ['mobile-incidencias'] });
    } else {
      mobileToast.error(out.error.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.countTxt}>{items.length} incidencias</Text>
        {can('incidents', 'create') && (
          <MButton
            title="Reportar Falla"
            compact
            icon="alert-circle-outline"
            onPress={() => {
              setTitulo('');
              setDescripcion('');
              setCategoria('hardware');
              setSeveridad('media');
              setEquipoId('');
              setFuncionarioId('');
              setCreateOpen(true);
            }}
          />
        )}
      </View>

      <View style={styles.filterPad}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color={COLORS.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            style={styles.searchInput}
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[
              { id: '' as const, label: 'Todas' },
              { id: 'abierta' as const, label: 'Abiertas' },
              { id: 'en_analisis' as const, label: 'En Análisis' },
              { id: 'resuelta' as const, label: 'Resueltas' },
            ].map((t) => {
              const active = estadoFilter === t.id;
              return (
                <Pressable
                  key={t.label}
                  onPress={() => setEstadoFilter(t.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipTxt, active && styles.chipTxtActive]}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>

      <FlatList
        data={items}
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
          <Pressable style={styles.card} onPress={() => setDetail(item)}>
            <View style={styles.rowBetween}>
              <Text style={styles.codeWarning}>{item.codigo}</Text>
              <MBadge
                label={item.estado.replace('_', ' ').toUpperCase()}
                variant={
                  item.estado === 'resuelta' || item.estado === 'cerrada'
                    ? 'success'
                    : item.severidad === 'critica' || item.severidad === 'alta'
                    ? 'danger'
                    : 'warning'
                }
              />
            </View>
            <Text style={styles.cardTitle}>{item.titulo}</Text>
            <Text style={styles.cardMeta}>
              {item.categoria.toUpperCase()} · Severidad {item.severidad.toUpperCase()}
              {item.equipo ? ` · ${item.equipo.numero_etiqueta}` : ''}
            </Text>
          </Pressable>
        )}
      />

      <MSheetModal
        visible={Boolean(detail)}
        title={detail ? `Incidencia ${detail.codigo}` : 'Incidencia'}
        icon="alert-circle-outline"
        onClose={() => setDetail(null)}
      >
        {detail && (
          <View style={{ gap: 10 }}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{detail.titulo}</Text>
              <Text style={styles.cardMeta}>
                {detail.descripcion || 'Sin descripción adicional'}
              </Text>
              {detail.funcionario && (
                <Text style={styles.cardMeta}>Reportado por: {detail.funcionario.nombre}</Text>
              )}
            </View>
            {can('incidents', 'update') && (
              <View style={styles.card}>
                <Text style={styles.sectionCap}>ACTUALIZAR ESTADO</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                  {(['abierta', 'en_analisis', 'resuelta', 'cerrada'] as EstadoIncidencia[]).map(
                    (st) => (
                      <MButton
                        key={st}
                        title={st.replace('_', ' ').toUpperCase()}
                        compact
                        variant={detail.estado === st ? 'primary' : 'outline'}
                        onPress={() => void handleEstado(detail, st)}
                      />
                    )
                  )}
                </View>
              </View>
            )}
          </View>
        )}
      </MSheetModal>

      <MSheetModal
        visible={createOpen}
        title="Reportar Incidencia"
        icon="alert-circle-outline"
        onClose={() => setCreateOpen(false)}
        footer={
          <MButton
            title="Registrar Incidencia"
            icon="checkmark-circle-outline"
            loading={saving}
            onPress={() => void handleCreate()}
          />
        }
      >
        <MInput label="Título *" value={titulo} onChangeText={setTitulo} />
        <MSelect
          label="Categoría *"
          value={categoria}
          clearable={false}
          options={[
            { value: 'hardware', label: 'Hardware' },
            { value: 'software', label: 'Software' },
            { value: 'red', label: 'Red / Conectividad' },
            { value: 'periferico', label: 'Periférico' },
            { value: 'otro', label: 'Otro' },
          ]}
          onChange={(v) => setCategoria(v as CategoriaIncidencia)}
        />
        <MSelect
          label="Severidad *"
          value={severidad}
          clearable={false}
          options={[
            { value: 'baja', label: 'Baja' },
            { value: 'media', label: 'Media' },
            { value: 'alta', label: 'Alta' },
            { value: 'critica', label: 'Crítica' },
          ]}
          onChange={(v) => setSeveridad(v as SeveridadIncidencia)}
        />
        <MSelect
          label="Equipo Afectado"
          value={equipoId}
          options={equipos.map((e) => ({ value: String(e.id), label: e.numero_etiqueta }))}
          onChange={setEquipoId}
        />
        <MSelect
          label="Funcionario Reportante"
          value={funcionarioId}
          options={funcionarios.map((f) => ({ value: String(f.id), label: f.nombre }))}
          onChange={setFuncionarioId}
        />
        <MInput
          label="Descripción del Problema"
          value={descripcion}
          onChangeText={setDescripcion}
          multiline
        />
      </MSheetModal>
    </View>
  );
}

/* ==================== 2. VISITAS A AGENCIAS ==================== */
export function VisitasScreen() {
  const [search, setSearch] = useState('');
  const { data: res, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['mobile-visitas', search],
    queryFn: () => arkoraApi.getVisitas(search || undefined),
  });
  const visitas = res?.success ? res.data : [];

  return (
    <View style={styles.container}>
      <View style={styles.filterPad}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color={COLORS.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            style={styles.searchInput}
          />
        </View>
      </View>

      <FlatList
        data={visitas}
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
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.codePrimary}>{item.codigo}</Text>
              <MBadge
                label={item.estado.toUpperCase()}
                variant={
                  item.estado === 'cerrado'
                    ? 'success'
                    : item.estado === 'emitido'
                    ? 'info'
                    : 'warning'
                }
              />
            </View>
            <Text style={styles.cardTitle}>{item.agencia?.nombre}</Text>
            <Text style={styles.cardMeta}>
              {item.referencia || 'Visita técnica de soporte'}
            </Text>
            <Text style={styles.cardMeta}>
              Fecha: {new Date(item.fecha_visita).toLocaleDateString('es-BO')} ·{' '}
              {item._count?.equipos ?? 0} equipos · {item._count?.anexos ?? 0} anexos
            </Text>
          </View>
        )}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyBox}>
              <Text style={styles.cardMeta}>No hay visitas registradas</Text>
            </View>
          ) : undefined
        }
      />
    </View>
  );
}

/* ==================== 3. AGENTE ARKORA (TELEMETRÍA) ==================== */
export function AgenteArkoraScreen() {
  const [search, setSearch] = useState('');
  const { data: res, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['mobile-agente-arkora', search],
    queryFn: () => arkoraApi.getAgenteArkora(search || undefined),
  });

  const payload = res?.success ? res.data : null;
  const items = payload?.telemetrias ?? [];

  return (
    <View style={styles.container}>
      {payload?.metrics && (
        <View style={styles.metricsRowCard}>
          <View style={styles.metricCol}>
            <Text style={[styles.metricBig, { color: COLORS.primary }]}>
              {payload.metrics.totalEquiposAuditados}
            </Text>
            <Text style={styles.metricSmall}>Auditados</Text>
          </View>
          <View style={styles.metricCol}>
            <Text style={[styles.metricBig, { color: COLORS.success }]}>
              {payload.metrics.cumplimientoOptimo}
            </Text>
            <Text style={styles.metricSmall}>Óptimos</Text>
          </View>
          <View style={styles.metricCol}>
            <Text style={[styles.metricBig, { color: COLORS.danger }]}>
              {payload.metrics.conAlertas}
            </Text>
            <Text style={styles.metricSmall}>Alertas</Text>
          </View>
        </View>
      )}

      <View style={styles.filterPad}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color={COLORS.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            style={styles.searchInput}
          />
        </View>
      </View>

      <FlatList
        data={items}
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
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.codePrimary}>
                {item.equipo?.numero_etiqueta || item.asset_tag_detectado || item.hostname}
              </Text>
              <MBadge
                label={item.cumplimiento_ok ? 'Óptimo' : 'Con Alertas'}
                variant={item.cumplimiento_ok ? 'success' : 'warning'}
              />
            </View>
            <Text style={styles.cardTitle}>{item.hostname}</Text>
            <Text style={styles.cardMeta}>
              {item.sistema_operativo} · {item.ram_total_gb} GB RAM · IP {item.ip_local || '—'}
            </Text>
            {item.cpu_modelo && <Text style={styles.cardMeta}>{item.cpu_modelo}</Text>}
          </View>
        )}
      />
    </View>
  );
}

/* ==================== 4. BITÁCORA TÉCNICA ==================== */
export function BitacoraScreen() {
  const qc = useQueryClient();
  const { can } = useMobileAuth();
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [tipoEvento, setTipoEvento] = useState('observacion');
  const [descripcion, setDescripcion] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: res, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['mobile-bitacora', search],
    queryFn: () => arkoraApi.getBitacora(search || undefined),
  });
  const items = res?.success ? res.data : [];

  const handleSave = async () => {
    if (!titulo.trim()) {
      mobileToast.error('Ingrese el título del registro');
      return;
    }
    setSaving(true);
    try {
      const out = await arkoraApi.createBitacora({
        tipo_evento: tipoEvento,
        titulo: titulo.trim(),
        descripcion: descripcion.trim() || null,
      });
      if (out.success) {
        mobileToast.success('Registro agregado a bitácora');
        setCreateOpen(false);
        void qc.invalidateQueries({ queryKey: ['mobile-bitacora'] });
      } else {
        mobileToast.error(out.error.message);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.countTxt}>{items.length} registros</Text>
        {can('bitacora', 'create') && (
          <MButton
            title="Nuevo Registro"
            compact
            icon="add"
            onPress={() => {
              setTitulo('');
              setDescripcion('');
              setCreateOpen(true);
            }}
          />
        )}
      </View>

      <View style={styles.filterPad}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color={COLORS.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            style={styles.searchInput}
          />
        </View>
      </View>

      <FlatList
        data={items}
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
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.codePurple}>{item.codigo}</Text>
              <MBadge label={item.tipo_evento.replace('_', ' ').toUpperCase()} variant="info" />
            </View>
            <Text style={styles.cardTitle}>{item.titulo}</Text>
            <Text style={styles.cardMeta}>
              {item.descripcion || item.observaciones || 'Sin detalle'}
            </Text>
          </View>
        )}
      />

      <MSheetModal
        visible={createOpen}
        title="Nuevo Registro en Bitácora"
        icon="journal-outline"
        onClose={() => setCreateOpen(false)}
        footer={
          <MButton
            title="Guardar Registro"
            icon="checkmark-circle-outline"
            loading={saving}
            onPress={() => void handleSave()}
          />
        }
      >
        <MSelect
          label="Tipo de Evento *"
          value={tipoEvento}
          clearable={false}
          options={[
            { value: 'observacion', label: 'Observación Técnica' },
            { value: 'laboratorio', label: 'Ingreso a Laboratorio' },
            { value: 'prestamo', label: 'Préstamo Temporal' },
            { value: 'cambio_repuesto', label: 'Cambio de Repuesto' },
            { value: 'trasvase_pieza', label: 'Trasvase de Pieza' },
          ]}
          onChange={setTipoEvento}
        />
        <MInput label="Título *" value={titulo} onChangeText={setTitulo} />
        <MInput
          label="Descripción"
          value={descripcion}
          onChangeText={setDescripcion}
          multiline
        />
      </MSheetModal>
    </View>
  );
}

/* ==================== 5. REPORTES EJECUTIVOS ==================== */
export function ReportesScreen() {
  const { data: res, isRefetching, refetch } = useQuery({
    queryKey: ['mobile-reports-metrics'],
    queryFn: () => arkoraApi.getReportsMetrics(),
  });
  const m = res?.success ? res.data : null;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 12, gap: 10 }}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => void refetch()}
          colors={[COLORS.primary]}
        />
      }
    >
      {m && (
        <>
          <View style={styles.card}>
            <Text style={styles.sectionCap}>TASA DE OPERATIVIDAD DE EQUIPOS</Text>
            <Text style={[styles.metricBig, { color: COLORS.success }]}>
              {m.tasaOperatividad}%
            </Text>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${m.tasaOperatividad}%`, backgroundColor: COLORS.success },
                ]}
              />
            </View>
            <Text style={styles.cardMeta}>
              {m.equiposOperativos} operativos · {m.equiposEnMantenimiento} en mantenimiento ·{' '}
              {m.equiposDeBaja} de baja
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionCap}>ASIGNACIÓN DE ACTIVOS</Text>
            <Text style={[styles.metricBig, { color: COLORS.primary }]}>
              {m.tasaAsignacion}%
            </Text>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${m.tasaAsignacion}%`, backgroundColor: COLORS.primary },
                ]}
              />
            </View>
            <Text style={styles.cardMeta}>
              {m.totalAsignados} asignados · {m.totalEnStock} en stock TI ·{' '}
              {m.totalFuncionarios} funcionarios
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionCap}>CUMPLIMIENTO SLA ÓRDENES</Text>
            <Text style={[styles.metricBig, { color: COLORS.purple }]}>
              {m.cumplimientoSLA}%
            </Text>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${m.cumplimientoSLA}%`, backgroundColor: COLORS.purple },
                ]}
              />
            </View>
            <Text style={styles.cardMeta}>
              {m.ordenesFinalizadas} finalizadas de {m.totalOrdenes} órdenes · {m.totalInformes}{' '}
              informes técnicos emitidos
            </Text>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.canvas },
  topRow: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  countTxt: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  filterPad: { paddingHorizontal: 12, paddingTop: 6, paddingBottom: 8, gap: 8 },
  searchBox: {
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
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.control,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryTint },
  chipTxt: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  chipTxtActive: { color: COLORS.primary, fontWeight: '700' },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 4,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  codePrimary: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  codeWarning: { fontSize: 13, fontWeight: '800', color: COLORS.warning },
  codePurple: { fontSize: 13, fontWeight: '800', color: COLORS.purple },
  cardTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  cardMeta: { fontSize: 12, color: COLORS.textSecondary },
  sectionCap: { fontSize: 10, fontWeight: '800', color: COLORS.textSecondary },
  emptyBox: { padding: 30, alignItems: 'center' },
  metricsRowCard: {
    margin: 12,
    marginBottom: 4,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  metricCol: { alignItems: 'center' },
  metricBig: { fontSize: 20, fontWeight: '800' },
  metricSmall: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '600' },
  progressTrack: {
    height: PROGRESS_BAR_HEIGHT,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.sidebar,
    overflow: 'hidden',
    marginVertical: 4,
  },
  progressFill: { height: PROGRESS_BAR_HEIGHT, borderRadius: RADII.pill },
});
