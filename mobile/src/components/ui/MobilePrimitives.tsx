// mobile/src/components/ui/MobilePrimitives.tsx
// Componentes atómicos corporativos Fluent Enterprise para Android (48dp táctiles, Cero ejemplos)

import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, PROGRESS_BAR_HEIGHT, RADII, TOUCH_TARGET_MIN } from '../../theme/tokens';
import type { Prioridad } from '../../types/mobile.types';

/* ------------------------- TOAST GLOBAL ------------------------- */
type ToastKind = 'success' | 'error' | 'info';
let globalToastListener: ((msg: string, kind: ToastKind) => void) | null = null;

export const mobileToast = {
  success(msg: string) {
    globalToastListener?.(msg, 'success');
  },
  error(msg: string) {
    globalToastListener?.(msg, 'error');
  },
  info(msg: string) {
    globalToastListener?.(msg, 'info');
  },
};

export function MToastHost() {
  const [toast, setToast] = useState<{ msg: string; kind: ToastKind } | null>(null);

  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    globalToastListener = (msg, kind) => {
      setToast({ msg, kind });
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setToast(null), 3200);
    };
    return () => {
      globalToastListener = null;
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!toast) return null;

  const bg =
    toast.kind === 'success'
      ? COLORS.success
      : toast.kind === 'error'
      ? COLORS.danger
      : COLORS.primary;

  const iconName =
    toast.kind === 'success'
      ? 'checkmark-circle'
      : toast.kind === 'error'
      ? 'alert-circle'
      : 'information-circle';

  return (
    <View style={[styles.toastBanner, { backgroundColor: bg }]} pointerEvents="none">
      <Ionicons name={iconName} size={18} color={COLORS.white} />
      <Text style={styles.toastText}>{toast.msg}</Text>
    </View>
  );
}

/* ------------------------- BUTTON ------------------------- */
export interface MButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'danger' | 'success';
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  style?: ViewStyle;
}

export function MButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  compact = false,
  style,
}: MButtonProps) {
  const isOutline = variant === 'outline';
  const bg =
    variant === 'primary'
      ? COLORS.primary
      : variant === 'danger'
      ? COLORS.danger
      : variant === 'success'
      ? COLORS.success
      : COLORS.surface;
  const fg = isOutline ? COLORS.textPrimary : COLORS.white;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.buttonBase,
        compact ? styles.buttonCompact : styles.buttonStandard,
        {
          backgroundColor: bg,
          borderColor: isOutline ? COLORS.controlBorder : bg,
          opacity: disabled || loading ? 0.55 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <>
          {icon && (
            <Ionicons
              name={icon}
              size={compact ? 15 : 17}
              color={isOutline ? COLORS.primary : fg}
            />
          )}
          <Text style={[styles.buttonText, compact && styles.buttonTextCompact, { color: fg }]}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

/* ------------------------- INPUT ------------------------- */
export interface MInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  editable?: boolean;
  rightElement?: React.ReactNode;
}

export function MInput({
  label,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = 'default',
  multiline = false,
  autoCapitalize = 'sentences',
  editable = true,
  rightElement,
}: MInputProps) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.inputWrap, multiline && styles.inputWrapMultiline]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          multiline={multiline}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCapitalize === 'sentences'}
          editable={editable}
          style={[styles.textInput, multiline && styles.textInputMultiline]}
        />
        {rightElement}
      </View>
    </View>
  );
}

/* ------------------------- BADGE ------------------------- */
export type BadgeVariant = 'info' | 'success' | 'warning' | 'danger' | 'neutral' | 'purple';

export function MBadge({
  label,
  variant = 'neutral',
}: {
  label: string;
  variant?: BadgeVariant;
}) {
  const palette: Record<BadgeVariant, { bg: string; border: string; text: string }> = {
    info: { bg: COLORS.primaryTint, border: COLORS.primaryBorder, text: COLORS.primary },
    success: { bg: COLORS.successTint, border: COLORS.successBorder, text: COLORS.success },
    warning: { bg: COLORS.warningTint, border: COLORS.warningBorder, text: COLORS.warning },
    danger: { bg: COLORS.dangerTint, border: COLORS.dangerBorder, text: COLORS.danger },
    purple: { bg: COLORS.purpleTint, border: COLORS.purpleBorder, text: COLORS.purple },
    neutral: { bg: COLORS.sidebar, border: COLORS.border, text: COLORS.textSecondary },
  };
  const current = palette[variant];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: current.bg, borderColor: current.border },
      ]}
    >
      <Text style={[styles.badgeText, { color: current.text }]}>{label}</Text>
    </View>
  );
}

/* ------------------------- SELECT (Dato Único + Alta Rápida '+') ------------------------- */
export interface SelectOptionItem {
  value: string;
  label: string;
}

export interface MSelectProps {
  label: string;
  value: string;
  options: SelectOptionItem[];
  onChange: (val: string) => void;
  clearable?: boolean;
  onQuickAdd?: (nombreNuevo: string) => Promise<void> | void;
  quickAddTitle?: string;
}

export function MSelect({
  label,
  value,
  options,
  onChange,
  clearable = true,
  onQuickAdd,
  quickAddTitle = 'Nuevo Registro',
}: MSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [addingInline, setAddingInline] = useState(false);
  const [newName, setNewName] = useState('');
  const [savingAdd, setSavingAdd] = useState(false);

  const selectedLabel = options.find((o) => o.value === value)?.label ?? 'Seleccionar';
  const filtered = options.filter((o) =>
    o.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  const handleQuickAddSave = async () => {
    const clean = newName.trim();
    if (!clean || !onQuickAdd) return;
    setSavingAdd(true);
    try {
      await onQuickAdd(clean);
      setNewName('');
      setAddingInline(false);
    } finally {
      setSavingAdd(false);
    }
  };

  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.selectRow}>
        <Pressable style={styles.selectTrigger} onPress={() => setOpen(true)}>
          <Text
            style={[
              styles.selectValue,
              !value && { color: COLORS.textMuted },
            ]}
            numberOfLines={1}
          >
            {value ? selectedLabel : 'Seleccionar'}
          </Text>
          <View style={styles.selectIcons}>
            {clearable && Boolean(value) && (
              <Pressable
                onPress={() => onChange('')}
                hitSlop={8}
                style={{ marginRight: 6 }}
              >
                <Ionicons name="close-circle" size={17} color={COLORS.textMuted} />
              </Pressable>
            )}
            <Ionicons name="chevron-down" size={16} color={COLORS.textSecondary} />
          </View>
        </Pressable>

        {onQuickAdd && (
          <Pressable
            onPress={() => setAddingInline((prev) => !prev)}
            style={styles.quickAddBtn}
          >
            <Ionicons name="add" size={20} color={COLORS.primary} />
          </Pressable>
        )}
      </View>

      {addingInline && onQuickAdd && (
        <View style={styles.inlineAddBox}>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            style={styles.inlineAddInput}
          />
          <MButton
            title={quickAddTitle}
            compact
            icon="checkmark"
            loading={savingAdd}
            onPress={handleQuickAddSave}
          />
        </View>
      )}

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.pickerSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <Pressable onPress={() => setOpen(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={COLORS.textSecondary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.searchInput}
              />
            </View>

            <FlatList
              data={filtered}
              keyExtractor={(item) => item.value}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const active = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                      setQuery('');
                    }}
                    style={[
                      styles.optionItem,
                      active && { backgroundColor: COLORS.primaryTint },
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        active && { color: COLORS.primary, fontWeight: '700' },
                      ]}
                    >
                      {item.label}
                    </Text>
                    {active && (
                      <Ionicons name="checkmark" size={18} color={COLORS.primary} />
                    )}
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>Sin resultados</Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* ------------------------- SHEET MODAL (Cabecera Directa Sin Botón Cancelar) ------------------------- */
export function MSheetModal({
  visible,
  title,
  icon = 'document-text-outline',
  onClose,
  footer,
  children,
}: {
  visible: boolean;
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(16, insets.bottom + 12);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={[styles.fullSheet, { maxHeight: '90%', marginTop: Math.max(24, insets.top) }]}>
          <View style={styles.sheetHeader}>
            <View style={styles.sheetHeaderLeft}>
              <View style={styles.sheetIconBadge}>
                <Ionicons name={icon} size={17} color={COLORS.primary} />
              </View>
              <Text style={styles.sheetTitle} numberOfLines={1}>
                {title}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.sheetBody}
            contentContainerStyle={{
              padding: 14,
              gap: 12,
              paddingBottom: footer ? 18 : bottomPad,
            }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>

          {footer && (
            <View style={[styles.sheetFooter, { paddingBottom: bottomPad }]}>
              {footer}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

/* ------------------------- BARRA INTERACTIVA DE PRIORIDAD (Regla 13.2) ------------------------- */
const PRIORITY_STEPS: {
  value: Prioridad;
  label: string;
  step: number;
  color: string;
}[] = [
  { value: 'baja', label: 'Baja', step: 1, color: COLORS.success },
  { value: 'media', label: 'Media', step: 2, color: COLORS.primary },
  { value: 'alta', label: 'Alta', step: 3, color: COLORS.warning },
  { value: 'urgente', label: 'Urgente', step: 4, color: COLORS.danger },
];

export function MPriorityBar({
  value,
  onChange,
}: {
  value: Prioridad;
  onChange: (val: Prioridad) => void;
}) {
  const current = PRIORITY_STEPS.find((p) => p.value === value) ?? PRIORITY_STEPS[1];

  return (
    <View style={styles.fieldGroup}>
      <View style={styles.priorityHeader}>
        <Text style={styles.fieldLabel}>Prioridad Operativa</Text>
        <Text style={[styles.priorityActiveLabel, { color: current.color }]}>
          {current.label}
        </Text>
      </View>

      <View style={styles.priorityTrack}>
        <View
          style={[
            styles.priorityFill,
            {
              width: `${(current.step / 4) * 100}%`,
              backgroundColor: current.color,
            },
          ]}
        />
      </View>

      <View style={styles.priorityButtonsRow}>
        {PRIORITY_STEPS.map((item) => {
          const active = item.value === value;
          return (
            <Pressable
              key={item.value}
              onPress={() => onChange(item.value)}
              style={[
                styles.priorityChip,
                active && {
                  borderColor: item.color,
                  backgroundColor: `${item.color}18`,
                },
              ]}
            >
              <Text
                style={[
                  styles.priorityChipText,
                  active && { color: item.color, fontWeight: '700' },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/* ------------------------- LISTA DINÁMICA DE OBSERVACIONES (Regla 13.3) ------------------------- */
export function MObservationList({
  label = 'Observaciones',
  items,
  onChange,
}: {
  label?: string;
  items: string[];
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');

  const handleAdd = () => {
    const clean = draft.trim();
    if (!clean) return;
    onChange([...items, clean]);
    setDraft('');
  };

  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.obsInputRow}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={handleAdd}
          style={[styles.textInput, styles.obsInputBox]}
        />
        <MButton title="Agregar" compact icon="add" variant="outline" onPress={handleAdd} />
      </View>

      {items.length > 0 && (
        <View style={styles.obsListBox}>
          {items.map((obs, idx) => (
            <View key={`${idx}-${obs}`} style={styles.obsRow}>
              <Text style={styles.obsText}>{obs}</Text>
              <Pressable
                onPress={() => onChange(items.filter((_, i) => i !== idx))}
                hitSlop={8}
              >
                <Ionicons name="close" size={18} color={COLORS.danger} />
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  toastBanner: {
    position: 'absolute',
    top: 48,
    left: 16,
    right: 16,
    zIndex: 9999,
    borderRadius: RADII.card,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    elevation: 6,
  },
  toastText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  buttonBase: {
    borderRadius: RADII.control,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  buttonStandard: {
    minHeight: TOUCH_TARGET_MIN,
    paddingHorizontal: 14,
  },
  buttonCompact: {
    minHeight: 38,
    paddingHorizontal: 10,
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  buttonTextCompact: {
    fontSize: 12,
  },
  fieldGroup: {
    gap: 5,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  inputWrap: {
    minHeight: TOUCH_TARGET_MIN,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.controlBorder,
    borderRadius: RADII.control,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputWrapMultiline: {
    minHeight: 84,
    alignItems: 'flex-start',
    paddingVertical: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    paddingVertical: 6,
  },
  textInputMultiline: {
    minHeight: 68,
    textAlignVertical: 'top',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.control,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  selectTrigger: {
    flex: 1,
    minHeight: TOUCH_TARGET_MIN,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.controlBorder,
    borderRadius: RADII.control,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectValue: {
    fontSize: 14,
    color: COLORS.textPrimary,
    flex: 1,
  },
  selectIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quickAddBtn: {
    width: TOUCH_TARGET_MIN,
    height: TOUCH_TARGET_MIN,
    borderRadius: RADII.control,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    backgroundColor: COLORS.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineAddBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  inlineAddInput: {
    flex: 1,
    minHeight: 38,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADII.control,
    paddingHorizontal: 10,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20,21,21,0.55)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    maxHeight: '80%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    paddingBottom: 20,
  },
  fullSheet: {
    maxHeight: '92%',
    backgroundColor: COLORS.canvas,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    overflow: 'hidden',
  },
  sheetHeader: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  sheetIconBadge: {
    width: 30,
    height: 30,
    borderRadius: RADII.card,
    backgroundColor: COLORS.primaryTint,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: RADII.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: {
    backgroundColor: COLORS.canvas,
  },
  sheetFooter: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  searchBox: {
    margin: 12,
    minHeight: 42,
    borderRadius: RADII.control,
    borderWidth: 1,
    borderColor: COLORS.controlBorder,
    backgroundColor: COLORS.canvas,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  optionItem: {
    minHeight: TOUCH_TARGET_MIN,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    flex: 1,
  },
  emptyBox: {
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  priorityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priorityActiveLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  priorityTrack: {
    height: PROGRESS_BAR_HEIGHT,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.sidebar,
    overflow: 'hidden',
  },
  priorityFill: {
    height: PROGRESS_BAR_HEIGHT,
    borderRadius: RADII.pill,
  },
  priorityButtonsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  priorityChip: {
    flex: 1,
    minHeight: 38,
    borderRadius: RADII.control,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priorityChipText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  obsInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  obsInputBox: {
    minHeight: 40,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.controlBorder,
    borderRadius: RADII.control,
    paddingHorizontal: 10,
  },
  obsListBox: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.control,
    backgroundColor: COLORS.surface,
    padding: 6,
    gap: 5,
  },
  obsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: COLORS.canvas,
    borderRadius: RADII.control,
  },
  obsText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
});
