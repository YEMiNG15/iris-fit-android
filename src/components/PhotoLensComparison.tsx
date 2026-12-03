import { useState } from 'react';
import { FlatList, Modal, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, LAYOUT, SPRINGS } from '../theme/tokens';
import { MAX_COMPARISON_PRODUCTS } from '../tryOn/photoComparison';
import type { Product } from '../types/catalog';
import { Pressable } from './pressable';

export type PhotoComparisonLayout = 'parallel' | 'original';
const layouts = [
  { id: 'parallel', label: '并排对比' },
  { id: 'original', label: '原图对比' },
] as const;

type PhotoLensComparisonProps = {
  products: readonly Product[];
  selectedProducts: readonly Product[];
  favoriteIds: readonly string[];
  activeProductId: string | null;
  pendingProductId: string | null;
  layout: PhotoComparisonLayout;
  showProductTabs: boolean;
  onChangeLayout: (layout: PhotoComparisonLayout) => void;
  onSelect: (productId: string) => void;
  onToggle: (productId: string) => void;
};

export default function PhotoLensComparison({
  products, selectedProducts, favoriteIds, activeProductId, pendingProductId,
  layout, showProductTabs, onChangeLayout, onSelect, onToggle,
}: PhotoLensComparisonProps) {
  const insets = useSafeAreaInsets();
  const [editing, setEditing] = useState(false);
  const selectedIds = selectedProducts.map(product => product.id);
  const hasComparison = selectedIds.length > 1;
  const baseId = selectedIds[0];
  const full = selectedIds.length >= MAX_COMPARISON_PRODUCTS;
  const choices = editing
    ? [...products].sort((a, b) =>
        Number(b.id === baseId) - Number(a.id === baseId)
        || Number(favoriteIds.includes(b.id)) - Number(favoriteIds.includes(a.id)))
    : [];

  return (
    <View style={hasComparison ? styles.panel : undefined}>
      <View style={styles.heading}>
        {hasComparison && <Text accessibilityRole="header" style={styles.title}>对比款式</Text>}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hasComparison ? '编辑对比款式' : '添加款式对比'}
          onPress={() => setEditing(true)}
          style={[styles.edit, !hasComparison && styles.add]}
        >
          <Text style={styles.editText}>{hasComparison ? '编辑款式' : '+ 添加款式对比'}</Text>
        </Pressable>
      </View>
      {hasComparison && (
        <View style={[styles.layouts, showProductTabs && styles.layoutsBeforeTabs]} accessibilityRole="tablist">
          {layouts.map(({ id, label }) => (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: layout === id }}
              onPress={() => onChangeLayout(id)}
              style={[styles.layoutButton, layout === id && styles.layoutSelected]}
            >
              <Text style={[styles.layoutLabel, layout === id && styles.layoutLabelSelected]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {hasComparison && showProductTabs && <View style={styles.swatches} accessibilityRole="tablist">
        {selectedProducts.map(product => {
          const active = product.id === activeProductId;
          const pending = product.id === pendingProductId;
          return (
            <Pressable
              key={product.id}
              accessibilityRole="tab"
              accessibilityLabel={product.name}
              accessibilityState={{ selected: active, busy: pending }}
              feedback={{ haptic: true, hapticType: 'selection' }}
              pressAnimation={{ scale: 0.96, useSpring: true, ...SPRINGS.snappy }}
              onPress={() => onSelect(product.id)}
              style={[styles.swatch, active && styles.swatchActive, pending && styles.swatchPending]}
            >
              <View style={[styles.color, { backgroundColor: product.swatchHex, borderColor: product.ringHex }]} />
              <Text numberOfLines={2} style={[styles.swatchText, active && styles.swatchTextActive]}>
                {product.name}
              </Text>
            </Pressable>
          );
        })}
      </View>}

      {editing && (
        <Modal transparent animationType="fade" onRequestClose={() => setEditing(false)}>
          <View style={styles.modal}>
            <View style={[styles.sheet, { paddingBottom: Math.max(18, insets.bottom) }]} accessibilityViewIsModal>
              <View style={styles.sheetHeading}>
                <View style={styles.sheetIntro}>
                  <Text accessibilityRole="header" style={styles.sheetTitle}>选择对比款式</Text>
                  <Text accessibilityLiveRegion="polite" style={styles.meta}>
                    {full
                      ? '已选满，移除一款后可继续添加'
                      : `已选 ${selectedIds.length} / ${MAX_COMPARISON_PRODUCTS} 款`}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setEditing(false)}
                  style={styles.done}
                >
                  <Text style={styles.doneText}>完成</Text>
                </Pressable>
              </View>
              <FlatList
                data={choices}
                keyExtractor={product => product.id}
                style={styles.list}
                renderItem={({ item }) => {
                  const base = item.id === baseId;
                  const checked = selectedIds.includes(item.id);
                  const disabled = base || (full && !checked);
                  return (
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityLabel={base ? `${item.name}，初始款式` : item.name}
                      accessibilityState={{ checked, disabled }}
                      disabled={disabled}
                      onPress={() => onToggle(item.id)}
                      style={[styles.option, disabled && !base && styles.optionDisabled]}
                    >
                      <View style={[styles.color, { backgroundColor: item.swatchHex, borderColor: item.ringHex }]} />
                      <View style={styles.optionCopy}>
                        <Text style={styles.optionName}>{item.name}</Text>
                        <Text style={styles.meta}>
                          {base ? '初始款式' : favoriteIds.includes(item.id) ? `${item.toneLabel} · 已收藏` : item.toneLabel}
                        </Text>
                      </View>
                      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                        {checked && <Text style={styles.checkmark}>✓</Text>}
                      </View>
                    </Pressable>
                  );
                }}
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.lightCardBorder,
    paddingHorizontal: 10,
    paddingBottom: 10,
    backgroundColor: COLORS.lightCardBg,
  },
  heading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 2,
  },
  title: { flexShrink: 1, color: COLORS.lightTextPrimary, fontSize: 15, fontWeight: '800' },
  edit: {
    minHeight: LAYOUT.minTouchTarget, minWidth: LAYOUT.minTouchTarget, paddingHorizontal: 4,
    alignItems: 'center', justifyContent: 'center',
  },
  add: { paddingHorizontal: 12 },
  editText: { color: COLORS.lightAccentWarm, fontSize: 13, fontWeight: '700' },
  layouts: { flexDirection: 'row', gap: 5, padding: 3, backgroundColor: COLORS.lightBg, borderRadius: 11 },
  layoutsBeforeTabs: { marginBottom: 8 },
  layoutButton: {
    flex: 1, minHeight: LAYOUT.minTouchTarget, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'transparent', borderRadius: 8, paddingHorizontal: 4, paddingVertical: 6,
  },
  layoutSelected: { backgroundColor: COLORS.lightCardBg, borderColor: COLORS.lightCardBorder },
  layoutLabel: { color: COLORS.lightTextSecondary, textAlign: 'center', fontSize: 14, fontWeight: '700' },
  layoutLabelSelected: { color: COLORS.lightAccentWarm },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  swatch: {
    flex: 1, flexBasis: '27%', minHeight: LAYOUT.minTouchTarget,
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, borderWidth: 1,
    borderColor: COLORS.lightCardBorder, backgroundColor: COLORS.lightBg,
  },
  swatchActive: { backgroundColor: COLORS.darkStageBg, borderColor: COLORS.darkStageBg },
  swatchPending: { borderColor: COLORS.lightAccentWarm },
  swatchText: { flex: 1, color: COLORS.lightTextPrimary, fontSize: 13, fontWeight: '700' },
  swatchTextActive: { color: COLORS.darkAccent },
  color: { width: 16, height: 16, borderRadius: 8, borderWidth: 1 },
  modal: {
    flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.52)', justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '78%', paddingHorizontal: 18, paddingTop: 14,
    backgroundColor: COLORS.lightCardBg, borderTopLeftRadius: 24, borderTopRightRadius: 24,
  },
  sheetHeading: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.lightCardBorder,
  },
  sheetIntro: { flex: 1, gap: 4 },
  sheetTitle: { color: COLORS.lightTextPrimary, fontSize: 21, fontWeight: '800' },
  meta: { color: COLORS.lightTextSecondary, fontSize: 13 },
  done: {
    minHeight: LAYOUT.minTouchTarget, minWidth: LAYOUT.minTouchTarget,
    paddingHorizontal: 14, justifyContent: 'center', borderRadius: 10, backgroundColor: COLORS.darkStageBg,
  },
  doneText: { color: COLORS.darkTextPrimary, fontWeight: '800', fontSize: 14, textAlign: 'center' },
  list: { flexGrow: 0, flexShrink: 1 },
  option: {
    flexDirection: 'row', alignItems: 'center', minHeight: 60, gap: 12, paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.lightCardBorder,
  },
  optionCopy: { flex: 1, gap: 3 },
  optionDisabled: { opacity: 0.5 },
  optionName: { color: COLORS.lightTextPrimary, fontSize: 15, fontWeight: '700' },
  checkbox: {
    justifyContent: 'center', alignItems: 'center',
    width: 22, height: 22, borderRadius: 5, borderWidth: 1, borderColor: COLORS.lightTextSecondary,
  },
  checkboxChecked: { backgroundColor: COLORS.darkStageBg, borderColor: COLORS.darkStageBg },
  checkmark: { color: COLORS.darkAccent, fontSize: 14, fontWeight: '800' },
});
