// mobile/src/components/modules/equipos/EquiposScreen.tsx
// Módulo móvil completo de Equipos TI: Búsqueda, Escáner de Etiquetas, Foto comprimida y Alta Rápida (+)

import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useMobileAuth } from '../../../context/AuthContext';
import {
  useMobileDashboardSummary,
  useMobileEquipos,
  useMobileEquiposCatalogs,
  useMobileFuncionarios,
  useMobileOrdenes,
  useSaveEquipoMutation,
} from '../../../hooks/useMobileQueries';
import { arkoraApi } from '../../../services/arkoraApi';
import { COLORS, PROGRESS_BAR_HEIGHT, RADII } from '../../../theme/tokens';
import type { EquipoEntity, EstadoOperativoType } from '../../../types/mobile.types';
import { ScannerModal } from '../../ScannerModal';
import {
  MBadge,
  MButton,
  MInput,
  MSelect,
  MSheetModal,
  mobileToast,
} from '../../ui/MobilePrimitives';

const METRICS_KEY = 'arkora_metrics_visible_equipos';

const ESTADO_OPTIONS: { value: EstadoOperativoType; label: string }[] = [
  { value: 'operativo', label: 'Operativo' },
  { value: 'en_mantenimiento', label: 'En Mantenimiento' },
  { value: 'de_baja', label: 'De Baja' },
  { value: 'en_desuso', label: 'En Desuso' },
];

function getEstadoBadge(estado: EstadoOperativoType) {
  switch (estado) {
    case 'operativo':
      return { label: 'Operativo', variant: 'success' as const };
    case 'en_mantenimiento':
      return { label: 'En Mantenimiento', variant: 'warning' as const };
    case 'de_baja':
      return { label: 'De Baja', variant: 'danger' as const };
    default:
      return { label: 'En Desuso', variant: 'neutral' as const };
  }
}

export function EquiposScreen({
  externalScanTag,
  onClearExternalScan,
}: {
  externalScanTag?: string;
  onClearExternalScan?: () => void;
}) {
  const qc = useQueryClient();
  const { can, mobileConfig } = useMobileAuth();

  const [showMetrics, setShowMetrics] = useState(false);
  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState<EstadoOperativoType | ''>('');

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanForForm, setScanForForm] = useState(false);

  const [detailItem, setDetailItem] = useState<EquipoEntity | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EquipoEntity | null>(null);

  // Campos formulario
  const [etiqueta, setEtiqueta] = useState('');
  const [serie, setSerie] = useState('');
  const [estadoOp, setEstadoOp] = useState<EstadoOperativoType>('operativo');
  const [tipoId, setTipoId] = useState('');
  const [marcaId, setMarcaId] = useState('');
  const [modeloId, setModeloId] = useState('');
  const [funcionarioId, setFuncionarioId] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [imagenBase64, setImagenBase64] = useState<string | null>(null);

  useEffect(() => {
    void AsyncStorage.getItem(METRICS_KEY).then((v) => {
      if (v === 'true') setShowMetrics(true);
    });
  }, []);

  useEffect(() => {
    if (externalScanTag) {
      setSearch(externalScanTag);
      onClearExternalScan?.();
    }
  }, [externalScanTag, onClearExternalScan]);

  const toggleMetrics = () => {
    const next = !showMetrics;
    setShowMetrics(next);
    void AsyncStorage.setItem(METRICS_KEY, String(next));
  };

  const { data: listRes, isLoading, isRefetching, refetch } = useMobileEquipos({
    search,
    estadoOperativo: estadoFilter,
  });
  const { data: summary } = useMobileDashboardSummary();
  const { data: catalogs } = useMobileEquiposCatalogs();
  const { data: funcsRes } = useMobileFuncionarios({ search: '' });
  const { data: detailOrdersRes } = useMobileOrdenes({
    search: '',
    estado: '',
    id_equipo: detailItem?.id,
  });

  const saveMutation = useSaveEquipoMutation();

  const equipos = listRes?.success ? listRes.data : [];
  const funcionarios = funcsRes?.success ? funcsRes.data : [];
  const detailOrders =
    detailItem && detailOrdersRes?.success ? detailOrdersRes.data.slice(0, 6) : [];

  const openCreateForm = () => {
    setEditingItem(null);
    setEtiqueta('');
    setSerie('');
    setEstadoOp('operativo');
    setTipoId(catalogs?.tipos[0] ? String(catalogs.tipos[0].id) : '');
    setMarcaId(catalogs?.marcas[0] ? String(catalogs.marcas[0].id) : '');
    setModeloId('');
    setFuncionarioId('');
    setObservaciones('');
    setImagenBase64(null);
    setFormOpen(true);
  };

  const openEditForm = (eq: EquipoEntity) => {
    setDetailItem(null);
    setEditingItem(eq);
    setEtiqueta(eq.numero_etiqueta);
    setSerie(eq.numero_serie ?? '');
    setEstadoOp(eq.estado_operativo);
    setTipoId(String(eq.tipo_equipo_id));
    setMarcaId(String(eq.marca_id));
    setModeloId(String(eq.modelo_id));
    setFuncionarioId(eq.funcionario_id ? String(eq.funcionario_id) : '');
    setObservaciones(eq.observaciones ?? '');
    setImagenBase64(eq.imagen ?? null);
    setFormOpen(true);
  };

  const handleTakePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      mobileToast.error('Autorice el acceso a la cámara');
      return;
    }

    const picked = await ImagePicker.launchCameraAsync({
      quality: 0.7,
      allowsEditing: false,
    });
    if (picked.canceled || !picked.assets[0]) return;

    const compressed = await ImageManipulator.manipulateAsync(
      picked.assets[0].uri,
      [{ resize: { width: 860 } }],
      { compress: 0.62, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );

    if (compressed.base64) {
      setImagenBase64(`data:image/jpeg;base64,${compressed.base64}`);
      mobileToast.success('Fotografía comprimida lista');
    }
  };

  const handleSaveEquipo = async () => {
    if (!etiqueta.trim() || !tipoId || !marcaId || !modeloId) {
      mobileToast.error('Complete etiqueta, tipo, marca y modelo');
      return;
    }

    const res = await saveMutation.mutateAsync({
      id: editingItem?.id,
      payload: {
        numero_etiqueta: etiqueta.trim(),
        numero_serie: serie.trim() || null,
        estado_operativo: estadoOp,
        tipo_equipo_id: Number(tipoId),
        marca_id: Number(marcaId),
        modelo_id: Number(modeloId),
        funcionario_id: funcionarioId ? Number(funcionarioId) : null,
        observaciones: observaciones.trim() || null,
        imagen: imagenBase64,
      },
    });

    if (res.success) {
      mobileToast.success(editingItem ? 'Equipo actualizado' : 'Equipo registrado');
      setFormOpen(false);
    } else {
      mobileToast.error(res.error.message);
    }
  };

  const handleDeleteEquipo = (eq: EquipoEntity) => {
    Alert.alert(
      'Eliminar Equipo',
      `¿Eliminar el activo "${eq.numero_etiqueta}"?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              const out = await arkoraApi.deleteEquipo(eq.id);
              if (out.success) {
                mobileToast.success('Equipo eliminado');
                setDetailItem(null);
                void qc.invalidateQueries({ queryKey: ['mobile-equipos'] });
              } else {
                mobileToast.error(out.error.message);
              }
            })();
          },
        },
      ]
    );
  };

  const filteredModelos = (catalogs?.modelos ?? []).filter(
    (m) => !marcaId || m.marcaId === Number(marcaId)
  );

  const eqMetrics = summary?.equipos;
  const totalEq = eqMetrics?.total ?? 0;

  return (
    <View style={styles.container}>
      {/* Cabecera compacta: Métricas + Escáner + Nuevo */}
      <View style={styles.topActions}>
        <MButton
          title={showMetrics ? 'Ocultar Métricas' : 'Métricas'}
          variant="outline"
          compact
          icon={showMetrics ? 'eye-off-outline' : 'bar-chart-outline'}
          onPress={toggleMetrics}
        />
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {mobileConfig.modulos.escanerQr && (
            <MButton
              title="Escanear"
              variant="outline"
              compact
              icon="qr-code-outline"
              onPress={() => {
                setScanForForm(false);
                setScannerOpen(true);
              }}
            />
          )}
          {can('inventory', 'create') && (
            <MButton
              title="Nuevo Equipo"
              compact
              icon="add"
              onPress={openCreateForm}
            />
          )}
        </View>
      </View>

      {showMetrics && eqMetrics && (
        <View style={styles.metricsCard}>
          <View style={styles.metricsRow}>
            <View style={styles.metricItem}>
              <Text style={styles.metricNum}>{eqMetrics.operativos}</Text>
              <Text style={styles.metricSub}>Operativos</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={[styles.metricNum, { color: COLORS.warning }]}>
                {eqMetrics.enMantenimiento}
              </Text>
              <Text style={styles.metricSub}>En Mant.</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={[styles.metricNum, { color: COLORS.purple }]}>
                {eqMetrics.asignados}
              </Text>
              <Text style={styles.metricSub}>Asignados</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={[styles.metricNum, { color: COLORS.danger }]}>
                {eqMetrics.deBaja}
              </Text>
              <Text style={styles.metricSub}>De Baja</Text>
            </View>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${totalEq > 0 ? Math.round((eqMetrics.operativos / totalEq) * 100) : 0}%`,
                  backgroundColor: COLORS.success,
                },
              ]}
            />
          </View>
        </View>
      )}

      {/* Buscador y Chips de Estado */}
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

        <View style={styles.chipsRow}>
          {[
            { value: '' as const, label: 'Todos' },
            { value: 'operativo' as const, label: 'Operativos' },
            { value: 'en_mantenimiento' as const, label: 'En Mant.' },
            { value: 'de_baja' as const, label: 'De Baja' },
          ].map((c) => {
            const active = estadoFilter === c.value;
            return (
              <Pressable
                key={c.label}
                onPress={() => setEstadoFilter(c.value)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlatList
        data={equipos}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 24, gap: 8 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching || isLoading}
            onRefresh={() => void refetch()}
            colors={[COLORS.primary]}
          />
        }
        renderItem={({ item }) => {
          const badge = getEstadoBadge(item.estado_operativo);
          return (
            <Pressable style={styles.card} onPress={() => setDetailItem(item)}>
              <View style={styles.cardHeader}>
                <Text style={styles.tagCode}>{item.numero_etiqueta}</Text>
                <MBadge label={badge.label} variant={badge.variant} />
              </View>
              <Text style={styles.cardTypeBrand}>
                {item.tipo_equipo?.nombre} · {item.marca?.nombre}
              </Text>
              <Text style={styles.cardModel}>{item.modelo?.nombre}</Text>
              <View style={styles.cardFooter}>
                <Ionicons name="person-outline" size={13} color={COLORS.textSecondary} />
                <Text style={styles.cardCustodian}>
                  {item.funcionario?.nombre ?? 'Sin asignar (Stock TI)'}
                  {item.funcionario?.agencia?.nombre
                    ? ` · ${item.funcionario.agencia.nombre}`
                    : ''}
                </Text>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>No se encontraron equipos</Text>
            </View>
          ) : undefined
        }
      />

      {/* Ficha Detalle del Equipo */}
      <MSheetModal
        visible={Boolean(detailItem)}
        title={detailItem ? `Activo ${detailItem.numero_etiqueta}` : 'Detalle'}
        icon="laptop-outline"
        onClose={() => setDetailItem(null)}
        footer={
          detailItem && (can('inventory', 'update') || can('inventory', 'delete')) ? (
            <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
              {can('inventory', 'delete') && (
                <MButton
                  title="Eliminar"
                  variant="danger"
                  compact
                  icon="trash-outline"
                  onPress={() => handleDeleteEquipo(detailItem)}
                />
              )}
              {can('inventory', 'update') && (
                <MButton
                  title="Editar Equipo"
                  compact
                  icon="create-outline"
                  onPress={() => openEditForm(detailItem)}
                />
              )}
            </View>
          ) : undefined
        }
      >
        {detailItem && (
          <View style={{ gap: 10 }}>
            {detailItem.imagen ? (
              <Image source={{ uri: detailItem.imagen }} style={styles.detailPhoto} />
            ) : null}

            <View style={styles.detailCard}>
              <Text style={styles.detailSectionTitle}>IDENTIFICACIÓN Y MODELO</Text>
              <Text style={styles.detailLine}>
                Tipo y Marca: {detailItem.tipo_equipo?.nombre} · {detailItem.marca?.nombre}
              </Text>
              <Text style={styles.detailModelFull}>Modelo: {detailItem.modelo?.nombre}</Text>
              <Text style={styles.detailLine}>
                Serie: {detailItem.numero_serie || 'S/N'}
              </Text>
              {detailItem.observaciones ? (
                <Text style={styles.detailLine}>Notas: {detailItem.observaciones}</Text>
              ) : null}
            </View>

            <View style={styles.detailCard}>
              <Text style={styles.detailSectionTitle}>CUSTODIO ACTUAL</Text>
              <Text style={styles.detailModelFull}>
                {detailItem.funcionario?.nombre ?? 'Sin funcionario asignado'}
              </Text>
              {detailItem.funcionario && (
                <Text style={styles.detailLine}>
                  {detailItem.funcionario.cargo?.nombre ?? '—'} ·{' '}
                  {detailItem.funcionario.agencia?.nombre ?? '—'}
                </Text>
              )}
            </View>

            <View style={styles.detailCard}>
              <Text style={styles.detailSectionTitle}>
                HISTORIAL DE ÓRDENES ({detailOrders.length})
              </Text>
              {detailOrders.length === 0 ? (
                <Text style={styles.detailLine}>Sin órdenes registradas para este activo</Text>
              ) : (
                detailOrders.map((o) => (
                  <View key={o.id} style={styles.miniOrderRow}>
                    <Text style={{ fontWeight: '700', color: COLORS.primary, fontSize: 12 }}>
                      {o.numero_orden} ({o.estado})
                    </Text>
                    <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>
                      {o.diagnostico_inicial || o.tipo_servicio}
                    </Text>
                  </View>
                ))
              )}
            </View>
          </View>
        )}
      </MSheetModal>

      {/* Modal Crear / Editar Equipo */}
      <MSheetModal
        visible={formOpen}
        title={editingItem ? `Editar ${editingItem.numero_etiqueta}` : 'Nuevo Equipo TI'}
        icon="hardware-chip-outline"
        onClose={() => setFormOpen(false)}
        footer={
          <MButton
            title={editingItem ? 'Guardar Cambios' : 'Registrar Equipo'}
            icon="checkmark-circle-outline"
            loading={saveMutation.isPending}
            onPress={handleSaveEquipo}
          />
        }
      >
        <MInput
          label="Código de Etiqueta / Activo *"
          value={etiqueta}
          onChangeText={setEtiqueta}
          autoCapitalize="characters"
          rightElement={
            mobileConfig.modulos.escanerQr ? (
              <Pressable
                onPress={() => {
                  setScanForForm(true);
                  setScannerOpen(true);
                }}
                hitSlop={8}
              >
                <Ionicons name="qr-code-outline" size={20} color={COLORS.primary} />
              </Pressable>
            ) : undefined
          }
        />

        <MInput
          label="Número de Serie"
          value={serie}
          onChangeText={setSerie}
          autoCapitalize="characters"
        />

        <MSelect
          label="Estado Operativo *"
          value={estadoOp}
          clearable={false}
          options={ESTADO_OPTIONS}
          onChange={(v) => setEstadoOp(v as EstadoOperativoType)}
        />

        <MSelect
          label="Tipo de Equipo *"
          value={tipoId}
          clearable={false}
          options={(catalogs?.tipos ?? []).map((t) => ({
            value: String(t.id),
            label: t.nombre,
          }))}
          onChange={setTipoId}
          quickAddTitle="Crear Tipo"
          onQuickAdd={
            can('inventory', 'create')
              ? async (nuevoNombre) => {
                  const res = await arkoraApi.createTipoEquipo(nuevoNombre);
                  if (res.success) {
                    await qc.invalidateQueries({ queryKey: ['mobile-equipos-catalogs'] });
                    setTipoId(String(res.data.id));
                    mobileToast.success('Tipo creado');
                  } else {
                    mobileToast.error(res.error.message);
                  }
                }
              : undefined
          }
        />

        <MSelect
          label="Marca *"
          value={marcaId}
          clearable={false}
          options={(catalogs?.marcas ?? []).map((m) => ({
            value: String(m.id),
            label: m.nombre,
          }))}
          onChange={(val) => {
            setMarcaId(val);
            setModeloId('');
          }}
          quickAddTitle="Crear Marca"
          onQuickAdd={
            can('inventory', 'create')
              ? async (nuevoNombre) => {
                  const res = await arkoraApi.createMarca(nuevoNombre);
                  if (res.success) {
                    await qc.invalidateQueries({ queryKey: ['mobile-equipos-catalogs'] });
                    setMarcaId(String(res.data.id));
                    setModeloId('');
                    mobileToast.success('Marca creada');
                  } else {
                    mobileToast.error(res.error.message);
                  }
                }
              : undefined
          }
        />

        <MSelect
          label="Modelo *"
          value={modeloId}
          clearable={false}
          options={filteredModelos.map((m) => ({
            value: String(m.id),
            label: m.nombre,
          }))}
          onChange={setModeloId}
          quickAddTitle="Crear Modelo"
          onQuickAdd={
            can('inventory', 'create') && marcaId
              ? async (nuevoNombre) => {
                  const res = await arkoraApi.createModelo({
                    nombre: nuevoNombre,
                    marcaId: Number(marcaId),
                    tipo_equipo_id: tipoId ? Number(tipoId) : null,
                  });
                  if (res.success) {
                    await qc.invalidateQueries({ queryKey: ['mobile-equipos-catalogs'] });
                    setModeloId(String(res.data.id));
                    mobileToast.success('Modelo creado');
                  } else {
                    mobileToast.error(res.error.message);
                  }
                }
              : undefined
          }
        />

        {/* Dato único en selector de Funcionario: solo nombre (Regla 13.1) */}
        <MSelect
          label="Funcionario Custodio"
          value={funcionarioId}
          options={funcionarios.map((f) => ({
            value: String(f.id),
            label: f.nombre,
          }))}
          onChange={setFuncionarioId}
        />

        <MInput
          label="Observaciones"
          value={observaciones}
          onChangeText={setObservaciones}
          multiline
        />

        {mobileConfig.permitirFotosCamara && (
          <View style={{ gap: 8 }}>
            <MButton
              title={imagenBase64 ? 'Cambiar Fotografía' : 'Tomar Fotografía con Cámara'}
              variant="outline"
              compact
              icon="camera-outline"
              onPress={() => void handleTakePhoto()}
            />
            {imagenBase64 && (
              <Image source={{ uri: imagenBase64 }} style={styles.previewPhoto} />
            )}
          </View>
        )}
      </MSheetModal>

      <ScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={(code) => {
          setScannerOpen(false);
          if (scanForForm) {
            setEtiqueta(code);
          } else {
            setSearch(code);
          }
          mobileToast.info(`Código detectado: ${code}`);
        }}
      />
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
    gap: 8,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  metricItem: { alignItems: 'center' },
  metricNum: { fontSize: 17, fontWeight: '800', color: COLORS.success },
  metricSub: { fontSize: 10, color: COLORS.textSecondary, fontWeight: '600' },
  progressTrack: {
    height: PROGRESS_BAR_HEIGHT,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.sidebar,
    overflow: 'hidden',
  },
  progressFill: { height: PROGRESS_BAR_HEIGHT, borderRadius: RADII.pill },
  filterBox: {
    paddingHorizontal: 12,
    paddingBottom: 8,
    gap: 8,
  },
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
  chipsRow: { flexDirection: 'row', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.control,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryTint,
  },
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
  tagCode: { fontSize: 15, fontWeight: '800', color: COLORS.primary },
  cardTypeBrand: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  cardModel: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  cardCustodian: { fontSize: 12, color: COLORS.textSecondary, flex: 1 },
  emptyWrap: { padding: 32, alignItems: 'center' },
  emptyText: { fontSize: 13, color: COLORS.textSecondary },
  detailPhoto: {
    width: '100%',
    height: 180,
    borderRadius: RADII.card,
    backgroundColor: COLORS.sidebar,
  },
  previewPhoto: {
    width: '100%',
    height: 140,
    borderRadius: RADII.card,
  },
  detailCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 4,
  },
  detailSectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  detailLine: { fontSize: 13, color: COLORS.textSecondary },
  detailModelFull: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  miniOrderRow: {
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 2,
  },
});
