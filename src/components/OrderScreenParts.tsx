import type { ComponentRef, Ref } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { formatPriceCents } from '../data/catalog';
import type { DeliveryAddress, OrderLine } from '../orders/orderLogic';
import { COLORS, LAYOUT } from '../theme/tokens';
import { Pressable } from './pressable';

export function OrderScreenHeader({ title, onBack, disabled }: {
  title: string;
  onBack: () => void;
  disabled?: boolean;
}) {
  return (
    <View style={orderStyles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="返回"
        onPress={onBack}
        accessibilityState={{ disabled }}
        disabled={disabled}
        style={orderStyles.back}
      >
        <Text style={[orderStyles.backText, disabled && orderStyles.disabled]}>‹ 返回</Text>
      </Pressable>
      <Text accessibilityRole="header" style={orderStyles.headerTitle}>{title}</Text>
    </View>
  );
}

export function OrderButton({ label, onPress, secondary, disabled, busy }: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  busy?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={[
        orderStyles.button,
        secondary && orderStyles.secondaryButton,
        (disabled || busy) && orderStyles.inactiveButton,
      ]}
    >
      <Text style={[
        orderStyles.buttonLabel,
        secondary && orderStyles.secondaryLabel,
        (disabled || busy) && orderStyles.inactiveButtonLabel,
      ]}>{label}</Text>
    </Pressable>
  );
}

export function OrderLines({ lines }: { lines: readonly OrderLine[] }) {
  return (
    <View style={orderStyles.panel}>
      {lines.map((line, index) => {
        const details = line.variantLabel && line.packSpec && line.variantLabel !== line.packSpec
          ? `${line.variantLabel} · ${line.packSpec}`
          : line.variantLabel ?? line.packSpec;
        return (
          <View key={JSON.stringify([line.productId, line.variantId])} style={[orderStyles.line, index > 0 && orderStyles.divider]}>
            <View style={orderStyles.lineInfo}>
              <Text style={orderStyles.lineName}>{line.productName}</Text>
              {details && <Text style={orderStyles.supporting}>{details}</Text>}
              <Text style={orderStyles.supporting}>
                {formatPriceCents(line.unitPriceCents)} × {line.quantity}
              </Text>
            </View>
            <Text style={orderStyles.lineSubtotal}>{formatPriceCents(line.subtotalCents)}</Text>
          </View>
        );
      })}
    </View>
  );
}

export function formatOrderDate(timestamp: number) {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${hours}:${minutes}`;
}

export function OrderAddress({ address }: { address: DeliveryAddress }) {
  return (
    <View style={orderStyles.addressCopy}>
      <View style={orderStyles.addressContact}>
        <Text style={[orderStyles.lineName, orderStyles.addressName]}>{address.recipient}</Text>
        <Text style={orderStyles.supporting}>{address.phone}</Text>
      </View>
      <Text style={orderStyles.supporting}>{address.detail}</Text>
    </View>
  );
}

export function OrderInput({ label, error, inputRef, style, ...props }: TextInputProps & {
  label: string;
  error?: string;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
}) {
  return (
    <View style={orderStyles.field}>
      <Text style={orderStyles.lineName}>{label}</Text>
      <TextInput
        ref={inputRef}
        accessibilityLabel={label}
        placeholderTextColor={COLORS.lightTextSecondary}
        {...props}
        style={[orderStyles.input, props.multiline && orderStyles.multilineInput, error && orderStyles.inputError, style]}
      />
      {error && <Text accessibilityLiveRegion="polite" style={orderStyles.feedback}>{error}</Text>}
    </View>
  );
}

export const orderStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.lightBg,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 24,
    gap: 16,
  },
  header: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 4,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.lightCardBorder,
  },
  back: {
    minHeight: LAYOUT.minTouchTarget,
    minWidth: LAYOUT.minTouchTarget,
    justifyContent: 'center',
  },
  backText: {
    color: COLORS.lightTextSecondary,
    fontSize: 15,
    fontWeight: '700',
  },
  headerTitle: {
    color: COLORS.lightTextPrimary,
    fontSize: 20,
    fontWeight: '800',
    flex: 1,
    paddingVertical: 4,
  },
  heading: {
    color: COLORS.lightTextPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  supporting: {
    color: COLORS.lightTextSecondary,
    fontSize: 14,
  },
  panel: {
    borderWidth: 1,
    borderColor: COLORS.lightCardBorder,
    borderRadius: LAYOUT.radiusCard,
    backgroundColor: COLORS.lightCardBg,
    overflow: 'hidden',
  },
  field: {
    gap: 6,
  },
  input: {
    minHeight: LAYOUT.minTouchTarget,
    borderWidth: 1,
    borderColor: COLORS.lightCardBorder,
    borderRadius: LAYOUT.radiusButton,
    backgroundColor: COLORS.lightCardBg,
    color: COLORS.lightTextPrimary,
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  multilineInput: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: COLORS.dangerText,
  },
  addressCopy: {
    gap: 6,
  },
  addressContact: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: 8,
  },
  addressName: {
    flexShrink: 1,
  },
  line: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    columnGap: 16,
    rowGap: 8,
    padding: 16,
  },
  lineInfo: {
    flexBasis: 140,
    flexGrow: 1,
    flexShrink: 1,
    gap: 4,
  },
  lineName: {
    color: COLORS.lightTextPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  lineSubtotal: {
    color: COLORS.lightTextPrimary,
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.lightCardBorder,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: LAYOUT.minTouchTarget,
    borderRadius: LAYOUT.radiusButton,
    backgroundColor: COLORS.darkStageBg,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  buttonLabel: {
    color: COLORS.darkTextPrimary,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  secondaryButton: {
    backgroundColor: COLORS.lightAccentSoft,
  },
  secondaryLabel: {
    color: COLORS.lightTextPrimary,
  },
  inactiveButton: {
    backgroundColor: COLORS.lightSurfaceMuted,
  },
  inactiveButtonLabel: {
    color: COLORS.lightTextSecondary,
  },
  disabled: {
    opacity: 0.56,
  },
  empty: {
    flexGrow: 1,
    alignItems: 'stretch',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
  },
  centered: {
    textAlign: 'center',
  },
  feedback: {
    color: COLORS.dangerText,
    fontSize: 14,
  },
});
