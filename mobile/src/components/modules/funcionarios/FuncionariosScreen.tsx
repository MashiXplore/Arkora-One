// mobile/src/components/modules/funcionarios/FuncionariosScreen.tsx
// Módulo móvil completo de Funcionarios: Búsqueda, Contacto en 1 toque, Equipos Asignados y Alta/Edición

import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  StyleSheet,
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
  useMobileFuncionariosCatalogs,
  useSaveFuncionarioMutation,
} from '../../../hooks/useMobileQueries';
import { arkoraApi } from '../../../services/arkoraApi';
import { COLORS, RADII } from '../../../theme/tokens';
import type { FuncionarioEntity } from '../../../types/mobile.types';
import {
  MBadge,
  MButton,
  MInput,
  MSelect,
  MSheetModal,
  mobileToast,
} from '../../ui/MobilePrimitives';

const METRICS_KEY = 'arkora_metrics_visible_funcionarios';

export function FuncionariosScreen() {
  const qc = useQueryClient();
  const { can } = useMobileAuth();

  const [showMetrics, setShowMetrics] = useState(false);
  const [search, setSearch] = useState('');
  const [agenciaFilter, setAgenciaFilter] = useState('');

  const [detailItem, setDetailItem] = useState<FuncionarioEntity | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FuncionarioEntity | null>(null);

  const [nombre, setNombre] = useState('');
  const [cargoId, setCargoId] = useState('');
  const [agenciaId, setAgenciaId] = useState('');
  const [depto, setDepto] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');

  useEffect(() => {
    void AsyncStorage.getItem(METRICS_KEY).then((v) => {
      if (v === 'true') setShowMetrics(true);
    });
  }, []);

  const toggleMetrics = () => {
    const next = !showMetrics;
    setShowMetrics(next);
    void AsyncStorage.setItem(METRICS_KEY, String(next));
  };

  const { data: listRes, isLoading, isRefetching, refetch } = useMobileFuncionarios({
    search,
    agenciaId: agenciaFilter ? Number(agenciaFilter) : undefined,
  });
  const { data: catalogs } = useMobileFuncionariosCatalogs();
  const { data: summary } = useMobileDashboardSummary();
  const { data: assignedEqRes } = useMobileEquipos({
    search: '',
    estadoOperativo: '',
    funcionarioId: detailItem?.id,
  });

  const saveMutation = useSaveFuncionarioMutation();

  const funcionarios = listRes?.success ? listRes.data : [];
  const assignedEquipos =
    detailItem && assignedEqRes?.success ? assignedEqRes.data : [];

  const openCreate = () => {
    setEditingItem(null);
    setNombre('');
    setCargoId(catalogs?.cargos[0] ? String(catalogs.cargos[0].id) : '');
    setAgenciaId(catalogs?.agencias[0] ? String(catalogs.agencias[0].id) : '');
    setDepto('');
    setTelefono('');
    setCorreo('');
    setFormOpen(true);
  };

  const openEdit = (fn: FuncionarioEntity) => {
    setDetailItem(null);
    setEditingItem(fn);
    setNombre(fn.nombre);
    setCargoId(String(fn.cargoId));
    setAgenciaId(String(fn.agenciaId));
    setDepto(fn.departamento_area ?? '');
    setTelefono(fn.telefono ?? '');
    setCorreo(fn.correo ?? '');
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!nombre.trim() || !cargoId || !agenciaId) {
      mobileToast.error('Complete nombre, cargo y agencia');
      return;
    }

    const res = await saveMutation.mutateAsync({
      id: editingItem?.id,
      payload: {
        nombre: nombre.trim(),
        cargoId: Number(cargoId),
        agenciaId: Number(agenciaId),
        departamento_area: depto.trim() || null,
        telefono: telefono.trim() || null,
        correo: correo.trim() || null,
        estado: true,
      },
    });

    if (res.success) {
      mobileToast.success(editingItem ? 'Funcionario actualizado' : 'Funcionario creado');
      setFormOpen(false);
    } else {
      mobileToast.error(res.error.message);
    }
  };

  const handleDelete = (fn: FuncionarioEntity) => {
    Alert.alert('Eliminar Funcionario', `¿Eliminar a "${fn.nombre}"?`, [
      { text: 'No', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            const out = await arkoraApi.deleteFuncionario(fn.id);
            if (out.success) {
              mobileToast.success('Funcionario eliminado');
              setDetailItem(null);
              void qc.invalidateQueries({ queryKey: ['mobile-funcionarios'] });
            } else {
              mobileToast.error(out.error.message);
            }
          })();
        },
      },
    ]);
  };

  const fnMetrics = summary?.funcionarios;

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
        {can('funcionarios', 'create') && (
          <MButton
            title="Nuevo Funcionario"
            compact
            icon="person-add-outline"
            onPress={openCreate}
          />
        )}
      </View>

      {showMetrics && fnMetrics && (
        <View style={styles.metricsCard}>
          <View style={styles.metricsRow}>
            <View style={styles.metricItem}>
              <Text style={styles.metricNum}>{fnMetrics.active}</Text>
              <Text style={styles.metricSub}>Activos</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={[styles.metricNum, { color: COLORS.primary }]}>
                {fnMetrics.totalAgencias}
              </Text>
              <Text style={styles.metricSub}>Agencias</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={[styles.metricNum, { color: COLORS.purple }]}>
                {fnMetrics.totalCargos}
              </Text>
              <Text style={styles.metricSub}>Cargos</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={[styles.metricNum, { color: COLORS.warning }]}>
                {fnMetrics.totalSucursales}
              </Text>
              <Text style={styles.metricSub}>Sucursales</Text>
            </View>
          </View>
        </View>
      )}

      <View style={styles.filterBox}>
        <View style={styles.searchRow}>
          <Ionicons name="search" size={16} color={COLORS.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            style={styles.searchInput}
          />
          {Boolean(search) && (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={17} color={COLORS.textMuted} />
            </Pressable>
          )}
        </View>

        <MSelect
          label="Filtrar por Agencia"
          value={agenciaFilter}
          options={(catalogs?.agencias ?? []).map((a) => ({
            value: String(a.id),
            label: a.nombre,
          }))}
          onChange={setAgenciaFilter}
        />
      </View>

      <FlatList
        data={funcionarios}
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
          <Pressable style={styles.card} onPress={() => setDetailItem(item)}>
            <View style={styles.cardHeader}>
              <Text style={styles.nameText}>{item.nombre}</Text>
              <MBadge
                label={item.estado ? 'Activo' : 'Inactivo'}
                variant={item.estado ? 'success' : 'neutral'}
              />
            </View>
            <Text style={styles.metaText}>
              {item.cargo?.nombre} · {item.agencia?.nombre}
            </Text>

            <View style={styles.contactActions}>
              {item.telefono ? (
                <Pressable
                  onPress={() => void Linking.openURL(`tel:${item.telefono}`)}
                  style={styles.contactPill}
                >
                  <Ionicons name="call-outline" size={14} color={COLORS.success} />
                  <Text style={[styles.contactPillText, { color: COLORS.success }]}>
                    {item.telefono}
                  </Text>
                </Pressable>
              ) : null}
              {item.correo ? (
                <Pressable
                  onPress={() => void Linking.openURL(`mailto:${item.correo}`)}
                  style={styles.contactPill}
                >
                  <Ionicons name="mail-outline" size={14} color={COLORS.primary} />
                  <Text
                    style={[styles.contactPillText, { color: COLORS.primary }]}
                    numberOfLines={1}
                  >
                    {item.correo}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>No se encontraron funcionarios</Text>
            </View>
          ) : undefined
        }
      />

      {/* Ficha Detalle del Funcionario */}
      <MSheetModal
        visible={Boolean(detailItem)}
        title={detailItem?.nombre ?? 'Funcionario'}
        icon="person-outline"
        onClose={() => setDetailItem(null)}
        footer={
          detailItem && (can('funcionarios', 'update') || can('funcionarios', 'delete')) ? (
            <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
              {can('funcionarios', 'delete') && (
                <MButton
                  title="Eliminar"
                  variant="danger"
                  compact
                  icon="trash-outline"
                  onPress={() => handleDelete(detailItem)}
                />
              )}
              {can('funcionarios', 'update') && (
                <MButton
                  title="Editar"
                  compact
                  icon="create-outline"
                  onPress={() => openEdit(detailItem)}
                />
              )}
            </View>
          ) : undefined
        }
      >
        {detailItem && (
          <View style={{ gap: 10 }}>
            <View style={styles.detailCard}>
              <Text style={styles.detailSectionTitle}>UBICACIÓN Y CARGO</Text>
              <Text style={styles.detailStrong}>{detailItem.cargo?.nombre}</Text>
              <Text style={styles.detailLine}>
                Agencia: {detailItem.agencia?.nombre}
                {detailItem.agencia?.sucursal?.nombre
                  ? ` (${detailItem.agencia.sucursal.nombre})`
                  : ''}
              </Text>
              {detailItem.departamento_area ? (
                <Text style={styles.detailLine}>Área: {detailItem.departamento_area}</Text>
              ) : null}
              {detailItem.correo ? (
                <Text style={styles.detailLine}>Correo: {detailItem.correo}</Text>
              ) : null}
              {detailItem.telefono ? (
                <Text style={styles.detailLine}>Teléfono: {detailItem.telefono}</Text>
              ) : null}
            </View>

            <View style={styles.detailCard}>
              <Text style={styles.detailSectionTitle}>
                EQUIPOS ASIGNADOS ({assignedEquipos.length})
              </Text>
              {assignedEquipos.length === 0 ? (
                <Text style={styles.detailLine}>No tiene activos informáticos asignados</Text>
              ) : (
                assignedEquipos.map((eq) => (
                  <View key={eq.id} style={styles.eqRow}>
                    <Text style={{ fontWeight: '800', color: COLORS.primary, fontSize: 13 }}>
                      {eq.numero_etiqueta}
                    </Text>
                    <Text style={{ fontSize: 12, color: COLORS.textPrimary }}>
                      {eq.tipo_equipo?.nombre} · {eq.marca?.nombre} {eq.modelo?.nombre}
                    </Text>
                  </View>
                ))
              )}
            </View>
          </View>
        )}
      </MSheetModal>

      {/* Modal Crear / Editar Funcionario */}
      <MSheetModal
        visible={formOpen}
        title={editingItem ? 'Editar Funcionario' : 'Nuevo Funcionario'}
        icon="person-add-outline"
        onClose={() => setFormOpen(false)}
        footer={
          <MButton
            title={editingItem ? 'Guardar Cambios' : 'Registrar Funcionario'}
            icon="checkmark-circle-outline"
            loading={saveMutation.isPending}
            onPress={handleSave}
          />
        }
      >
        <MInput
          label="Nombre Completo *"
          value={nombre}
          onChangeText={setNombre}
          autoCapitalize="words"
        />

        <MSelect
          label="Cargo *"
          value={cargoId}
          clearable={false}
          options={(catalogs?.cargos ?? []).map((c) => ({
            value: String(c.id),
            label: c.nombre,
          }))}
          onChange={setCargoId}
          quickAddTitle="Crear Cargo"
          onQuickAdd={
            can('funcionarios', 'create')
              ? async (nuevo) => {
                  const res = await arkoraApi.createCargo(nuevo);
                  if (res.success) {
                    await qc.invalidateQueries({ queryKey: ['mobile-funcionarios-catalogs'] });
                    setCargoId(String(res.data.id));
                    mobileToast.success('Cargo creado');
                  } else {
                    mobileToast.error(res.error.message);
                  }
                }
              : undefined
          }
        />

        <MSelect
          label="Agencia *"
          value={agenciaId}
          clearable={false}
          options={(catalogs?.agencias ?? []).map((a) => ({
            value: String(a.id),
            label: a.nombre,
          }))}
          onChange={setAgenciaId}
          quickAddTitle="Crear Agencia"
          onQuickAdd={
            can('funcionarios', 'create')
              ? async (nuevo) => {
                  const res = await arkoraApi.createAgencia(
                    nuevo,
                    catalogs?.sucursales[0]?.id ?? null
                  );
                  if (res.success) {
                    await qc.invalidateQueries({ queryKey: ['mobile-funcionarios-catalogs'] });
                    setAgenciaId(String(res.data.id));
                    mobileToast.success('Agencia creada');
                  } else {
                    mobileToast.error(res.error.message);
                  }
                }
              : undefined
          }
        />

        <MInput
          label="Departamento / Área"
          value={depto}
          onChangeText={setDepto}
        />

        <MInput
          label="Teléfono"
          value={telefono}
          onChangeText={setTelefono}
          keyboardType="phone-pad"
        />

        <MInput
          label="Correo Institucional"
          value={correo}
          onChangeText={setCorreo}
          autoCapitalize="none"
          keyboardType="email-address"
        />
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
  metricNum: { fontSize: 17, fontWeight: '800', color: COLORS.success },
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
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 5,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  nameText: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary, flex: 1 },
  metaText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  contactActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  contactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: RADII.control,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxWidth: '100%',
  },
  contactPillText: { fontSize: 11, fontWeight: '700' },
  emptyWrap: { padding: 32, alignItems: 'center' },
  emptyText: { fontSize: 13, color: COLORS.textSecondary },
  detailCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 4,
  },
  detailSectionTitle: { fontSize: 10, fontWeight: '800', color: COLORS.textSecondary },
  detailStrong: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  detailLine: { fontSize: 13, color: COLORS.textSecondary },
  eqRow: {
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 2,
  },
});
