import { StyleSheet, Text, View } from 'react-native';

import { formatPriceCents } from '../data/catalog';
import { COLORS, LAYOUT } from '../theme/tokens';
import type { ProductVariant } from '../types/catalog';
import { Pressable } from './pressable';

type ProductVariantOptionsProps = {
  variants: readonly ProductVariant[];
  selectedId?: string;
  onSelect: (variantId: string) => void;
  isAtLimit?: (variantId: string) => boolean;
};

export default function ProductVariantOptions({ variants, selectedId, onSelect, isAtLimit }: ProductVariantOptionsProps) {
  return (
    <View style={styles.list}>
      {variants.map((variant) => {
        const selected = selectedId === variant.id;
        const status = variant.available === false ? '暂不可购' : isAtLimit?.(variant.id) ? '已达购物车上限' : null;
        return (
          <Pressable
            key={variant.id}
            accessibilityRole="radio"
            accessibilityLabel={[variant.label, variant.packSpec, formatPriceCents(variant.priceCents), status]
              .filter(Boolean).join('，')}
            accessibilityState={{ checked: selected, disabled: status !== null }}
            disabled={status !== null}
            onPress={() => onSelect(variant.id)}
            style={[styles.option, selected && styles.selected, status !== null && styles.disabled]}
          >
            <View style={styles.copy}>
              <Text style={styles.label}>{variant.label}</Text>
              {variant.packSpec && variant.packSpec !== variant.label && (
                <Text style={styles.detail}>{variant.packSpec}</Text>
              )}
            </View>
            <View style={styles.amount}>
              <Text style={styles.price}>{formatPriceCents(variant.priceCents)}</Text>
              {status && <Text style={styles.detail}>{status}</Text>}
              {selected && <Text style={styles.selectedText}>已选</Text>}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
  option: {
    minHeight: LAYOUT.minTouchTarget, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    flexWrap: 'wrap', columnGap: 12, rowGap: 5, borderRadius: LAYOUT.radiusButton, borderWidth: 1,
    borderColor: COLORS.lightCardBorder, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: COLORS.lightCardBg,
  },
  selected: { borderColor: COLORS.lightAccentWarm, backgroundColor: COLORS.lightAccentSoft },
  disabled: { backgroundColor: COLORS.lightSurfaceMuted },
  copy: { flexGrow: 1, flexShrink: 1, gap: 4 },
  amount: { alignItems: 'flex-end', gap: 3 },
  label: { fontSize: 15, fontWeight: '700', color: COLORS.lightTextPrimary },
  detail: { fontSize: 13, color: COLORS.lightTextSecondary },
  price: { fontSize: 15, fontWeight: '800', color: COLORS.lightTextPrimary },
  selectedText: { fontSize: 13, fontWeight: '700', color: COLORS.lightAccentWarm },
});
