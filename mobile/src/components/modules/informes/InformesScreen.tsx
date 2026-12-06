// mobile/src/components/modules/informes/InformesScreen.tsx
// Módulo móvil completo de Informes Técnicos vinculados a Órdenes de Servicio + Exportación PDF

import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useMobileAuth } from '../../../context/AuthContext';
import { useMobileInformes, useMobileOrdenes } from '../../../hooks/useMobileQueries';
import { arkoraApi } from '../../../services/arkoraApi';
import { COLORS, RADII } from '../../../theme/tokens';
import type { InformeEntity } from '../../../types/mobile.types';
import { shareInformePdf } from '../../../utils/mobilePdf';
import {
  MBadge,
  MButton,
  MInput,
  MSelect,
  MSheetModal,
  mobileToast,
} from '../../ui/MobilePrimitives';

const TIPOS_INFORME_BASE = [
  { value: 'Informe Técnico de Soporte', label: 'Informe Técnico de Soporte' },
  { value: 'Dictamen de Baja Técnica', label: 'Dictamen de Baja Técnica' },
  { value: 'Informe de Mantenimiento', label: 'Informe de Mantenimiento' },
  { value: 'Conformidad de Reparación', label: 'Conformidad de Reparación' },
];

export function InformesScreen() {
  const qc = useQueryClient();
  const { user, can, systemConfig, mobileConfig } = useMobileAuth();

  const [search, setSearch] = useState('');
  const [detailItem, setDetailItem] = useState<InformeEntity | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InformeEntity | null>(null);

  const [ordenId, setOrdenId] = useState('');
  const [tipoInforme, setTipoInforme] = useState(TIPOS_INFORME_BASE[0].value);
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [diagnosticoFinal, setDiagnosticoFinal] = useState('');
  const [solucionAplicada, setSolucionAplicada] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: listRes, isLoading, isRefetching, refetch } = useMobileInformes(search);
  const { data: ordersRes } = useMobileOrdenes({ search: '', estado: '' });

  const informes = listRes?.success ? listRes.data : [];
  const availableOrders = (ordersRes?.success ? ordersRes.data : []).filter(
    (o) => !o.informe
  );

  const openCreate = () => {
    setEditingItem(null);
    setOrdenId(availableOrders[0] ? String(availableOrders[0].id) : '');
    setTipoInforme(TIPOS_INFORME_BASE[0].value);
    setTitulo('');
    setDescripcion('');
    setDiagnosticoFinal('');
    setSolucionAplicada('');
    setFormOpen(true);
  };

  const openEdit = (inf: InformeEntity) => {
    setDetailItem(null);
    setEditingItem(inf);
    setOrdenId(String(inf.orden_id));
    setTipoInforme(inf.tipo_informe);
    setTitulo(inf.titulo);
    setDescripcion(inf.descripcion ?? '');
    setDiagnosticoFinal(inf.diagnostico_final ?? '');
    setSolucionAplicada(inf.solucion_aplicada ?? '');
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!titulo.trim()) {
      mobileToast.error('Ingrese el título del informe');
      return;
    }
    if (!editingItem && !ordenId) {
      mobileToast.error('Seleccione una orden de servicio disponible');
      return;
    }

    setSaving(true);
    try {
      const selectedOrd = availableOrders.find((o) => String(o.id) === ordenId);
      const res = editingItem
        ? await arkoraApi.updateInforme(editingItem.id, {
            tipo_informe: tipoInforme,
            titulo: titulo.trim(),
            descripcion: descripcion.trim() || null,
            diagnostico_final: diagnosticoFinal.trim() || null,
            solucion_aplicada: solucionAplicada.trim() || null,
          })
        : await arkoraApi.createInforme({
            orden_id: Number(ordenId),
            user_id: user?.userId ?? 1,
            agencia_id: selectedOrd?.funcionario.agencia?.id ?? null,
            tipo_informe: tipoInforme,
            titulo: titulo.trim(),
            descripcion: descripcion.trim() || null,
            diagnostico_final: diagnosticoFinal.trim() || null,
            solucion_aplicada: solucionAplicada.trim() || null,
          });

      if (res.success) {
        mobileToast.success(editingItem ? 'Informe actualizado' : 'Informe técnico creado');
        setFormOpen(false);
        void qc.invalidateQueries({ queryKey: ['mobile-informes'] });
        void qc.invalidateQueries({ queryKey: ['mobile-ordenes'] });
        void qc.invalidateQueries({ queryKey: ['mobile-dashboard'] });
      } else {
        mobileToast.error(res.error.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (inf: InformeEntity) => {
    Alert.alert('Eliminar Informe', `¿Eliminar el informe "${inf.titulo}"?`, [
      { text: 'No', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            const out = await arkoraApi.deleteInforme(inf.id);
            if (out.success) {
              mobileToast.success('Informe eliminado');
              setDetailItem(null);
              void qc.invalidateQueries({ queryKey: ['mobile-informes'] });
              void qc.invalidateQueries({ queryKey: ['mobile-ordenes'] });
            } else {
              mobileToast.error(out.error.message);
            }
          })();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topActions}>
        <Text style={styles.countLabel}>{informes.length} informes registrados</Text>
        {can('work-orders', 'create') && (
          <MButton
            title="Nuevo Informe"
            compact
            icon="document-attach-outline"
            onPress={openCreate}
          />
        )}
      </View>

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
      </View>

      <FlatList
        data={informes}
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
              <Text style={styles.infCode}>
                INF-{String(item.id).padStart(4, '0')} · {item.orden.numero_orden}
              </Text>
              <MBadge label={item.tipo_informe} variant="purple" />
            </View>
            <Text style={styles.titleText}>{item.titulo}</Text>
            <Text style={styles.metaText}>
              Activo: {item.orden.equipo.numero_etiqueta} · {item.orden.funcionario.nombre}
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>No se encontraron informes técnicos</Text>
            </View>
          ) : undefined
        }
      />

      {/* Detalle del Informe */}
      <MSheetModal
        visible={Boolean(detailItem)}
        title={
          detailItem ? `INF-${String(detailItem.id).padStart(4, '0')}` : 'Informe Técnico'
        }
        icon="document-text-outline"
        onClose={() => setDetailItem(null)}
        footer={
          detailItem ? (
            <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
              {can('work-orders', 'delete') && (
                <MButton
                  title="Eliminar"
                  variant="danger"
                  compact
                  icon="trash-outline"
                  onPress={() => handleDelete(detailItem)}
                />
              )}
              {can('work-orders', 'update') && (
                <MButton
                  title="Editar"
                  variant="outline"
                  compact
                  icon="create-outline"
                  onPress={() => openEdit(detailItem)}
                />
              )}
              {mobileConfig.permitirCompartirPdf && (
                <MButton
                  title="Exportar PDF"
                  compact
                  icon="share-social-outline"
                  onPress={() => void shareInformePdf(detailItem, systemConfig)}
                />
              )}
            </View>
          ) : undefined
        }
      >
        {detailItem && (
          <View style={{ gap: 10 }}>
            <View style={styles.detailCard}>
              <Text style={styles.detailStrong}>{detailItem.titulo}</Text>
              <Text style={styles.detailLine}>
                Orden: {detailItem.orden.numero_orden} · Activo:{' '}
                {detailItem.orden.equipo.numero_etiqueta}
              </Text>
              <Text style={styles.detailLine}>
                Solicitante: {detailItem.orden.funcionario.nombre} · Autor:{' '}
                {detailItem.tecnico.name}
              </Text>
            </View>

            <View style={styles.detailCard}>
              <Text style={styles.detailSectionTitle}>DIAGNÓSTICO FINAL</Text>
              <Text style={styles.detailLine}>
                {detailItem.diagnostico_final || 'Sin diagnóstico registrado'}
              </Text>
            </View>

            <View style={styles.detailCard}>
              <Text style={styles.detailSectionTitle}>SOLUCIÓN APLICADA</Text>
              <Text style={styles.detailLine}>
                {detailItem.solucion_aplicada || 'Sin solución registrada'}
              </Text>
            </View>
          </View>
        )}
      </MSheetModal>

      {/* Crear / Editar Informe */}
      <MSheetModal
        visible={formOpen}
        title={editingItem ? 'Editar Informe Técnico' : 'Nuevo Informe Técnico'}
        icon="document-attach-outline"
        onClose={() => setFormOpen(false)}
        footer={
          <MButton
            title={editingItem ? 'Guardar Cambios' : 'Emitir Informe'}
            icon="checkmark-circle-outline"
            loading={saving}
            onPress={() => void handleSave()}
          />
        }
      >
        {!editingItem && (
          <MSelect
            label="Orden de Servicio Asociada *"
            value={ordenId}
            clearable={false}
            options={availableOrders.map((o) => ({
              value: String(o.id),
              label: `${o.numero_orden} · ${o.equipo.numero_etiqueta}`,
            }))}
            onChange={setOrdenId}
          />
        )}

        <MSelect
          label="Tipo de Informe *"
          value={tipoInforme}
          clearable={false}
          options={TIPOS_INFORME_BASE}
          onChange={setTipoInforme}
        />

        <MInput label="Título del Informe *" value={titulo} onChangeText={setTitulo} />

        <MInput
          label="Antecedentes / Descripción"
          value={descripcion}
          onChangeText={setDescripcion}
          multiline
        />

        <MInput
          label="Diagnóstico Técnico Final"
          value={diagnosticoFinal}
          onChangeText={setDiagnosticoFinal}
          multiline
        />

        <MInput
          label="Solución Aplicada y Conclusión"
          value={solucionAplicada}
          onChangeText={setSolucionAplicada}
          multiline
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
  countLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  filterBox: { paddingHorizontal: 12, paddingBottom: 8 },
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
    gap: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  infCode: { fontSize: 13, fontWeight: '800', color: COLORS.purple, flex: 1 },
  titleText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  metaText: { fontSize: 12, color: COLORS.textSecondary },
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
});
