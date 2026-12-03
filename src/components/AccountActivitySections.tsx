import { StyleSheet, Text, View } from 'react-native';

import { formatPriceCents } from '../data/catalog';
import type { SimulatedOrder } from '../orders/orderLogic';
import { ACCOUNT_COLORS, LAYOUT } from '../theme/tokens';
import AppLineIcon, { type AppLineIconName } from './AppLineIcon';
import { formatOrderDate } from './OrderScreenParts';
import { Pressable } from './pressable';

export type AccountActivitySectionsProps = {
  favoriteCount: number;
  triedCount: number;
  browsedCount: number;
  orderCount: number;
  latestOrder?: SimulatedOrder;
  addressCount: number;
  onOpenFavorites: () => void;
  onOpenTryOnHistory: () => void;
  onOpenBrowseHistory: () => void;
  onOpenOrders: () => void;
  onOpenLatestOrder: () => void;
  onBrowseShop: () => void;
  onOpenAddresses: () => void;
  onOpenPrivacy: () => void;
  onOpenAbout: () => void;
  commerceReady: boolean;
  disabled: boolean;
  signedIn: boolean;
};

export default function AccountActivitySections({
  favoriteCount, triedCount, browsedCount, orderCount, latestOrder, addressCount,
  onOpenFavorites, onOpenTryOnHistory, onOpenBrowseHistory, onOpenOrders, onOpenLatestOrder, onBrowseShop,
  onOpenAddresses, onOpenPrivacy, onOpenAbout, commerceReady, disabled, signedIn,
}: AccountActivitySectionsProps) {
  return (
    <View style={styles.sections}>
      <View style={[styles.card, styles.shortcuts]}>
        <Shortcut
          icon="heart" title="我的收藏" count={favoriteCount} unit="款"
          disabled={disabled || !commerceReady} onPress={onOpenFavorites}
        />
        <Shortcut
          icon="try-on" title="我的试戴" count={triedCount} unit="条"
          divided disabled={disabled} onPress={onOpenTryOnHistory}
        />
        <Shortcut
          icon="history" title="最近浏览" count={browsedCount} unit="条"
          divided disabled={disabled} onPress={onOpenBrowseHistory}
        />
      </View>

      {commerceReady && (
        <View>
          <View style={styles.headingRow}>
            <Text accessibilityRole="header" style={styles.heading}>我的订单</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={orderCount > 0 ? `全部订单，共 ${orderCount} 笔模拟订单` : '全部订单'}
              accessibilityState={{ disabled }}
              disabled={disabled}
              onPress={onOpenOrders}
              style={[styles.headingAction, disabled && styles.disabled]}
            >
              <Text style={styles.headingLink}>全部订单</Text>
              <AppLineIcon name="chevron-right" color={ACCOUNT_COLORS.mutedText} size={14} />
            </Pressable>
          </View>
          {latestOrder ? (
            <LatestOrderCard order={latestOrder} disabled={disabled} onPress={onOpenLatestOrder} />
          ) : (
            <View style={[styles.card, styles.emptyOrder]}>
              <AppLineIcon name="bag" color={ACCOUNT_COLORS.accentText} size={24} />
              <Text style={styles.secondary}>暂无模拟订单</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled }}
                disabled={disabled}
                onPress={onBrowseShop}
                style={[styles.browseAction, disabled && styles.disabled]}
              >
                <Text style={styles.browseLabel}>去逛商城</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      <View style={styles.services}>
        <Text accessibilityRole="header" style={styles.heading}>更多服务</Text>
        <View style={styles.card}>
          <ServiceRow
            icon="pin"
            title="收货地址"
            detail={commerceReady && addressCount > 0 ? `${addressCount} 条常用地址` : undefined}
            disabled={disabled || !commerceReady}
            onPress={onOpenAddresses}
          />
          <ServiceRow icon="shield" title="隐私与数据" divided disabled={disabled} onPress={onOpenPrivacy} />
          <ServiceRow icon="info" title="关于应用" divided disabled={disabled} onPress={onOpenAbout} />
        </View>
        <View style={styles.privacyLine}>
          <AppLineIcon name="shield" color={ACCOUNT_COLORS.mutedText} size={15} />
          <Text style={styles.secondary}>
            {signedIn ? '此账号的购物资料保存在当前设备' : '访客资料保存在当前设备'}
          </Text>
        </View>
      </View>
    </View>
  );
}

function Shortcut({ icon, title, count, unit, divided, disabled, onPress }: {
  icon: AppLineIconName;
  title: string;
  count: number;
  unit: '款' | '条';
  divided?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const detail = count > 0 ? `${count} ${unit}` : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${title}，${detail}` : title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.shortcut, divided && styles.shortcutDivider, disabled && styles.disabled]}
    >
      <AppLineIcon name={icon} color={ACCOUNT_COLORS.accentText} size={25} />
      <Text style={styles.shortcutLabel}>{title}</Text>
      {detail && <Text style={styles.shortcutCount}>{detail}</Text>}
    </Pressable>
  );
}

function LatestOrderCard({ order, onPress, disabled }: {
  order: SimulatedOrder;
  onPress: () => void;
  disabled: boolean;
}) {
  const name = order.lines[0]?.productName ?? '模拟订单';
  const productSummary = order.lines.length > 1 ? `${name} 等 ${order.lines.length} 款` : name;
  const date = formatOrderDate(order.createdAt);
  const amount = formatPriceCents(order.totalCents);
  const cancelled = order.cancelledAt !== undefined;
  const status = cancelled ? '已取消' : '已提交';
  const quantity = `共 ${order.totalQuantity} 件`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`查看最近订单，${status}，${productSummary}，${date}，${quantity}，商品合计 ${amount}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.card, styles.latestOrder, disabled && styles.disabled]}
    >
      <View style={styles.orderIdentity}>
        <AppLineIcon name="bag" color={ACCOUNT_COLORS.accentText} size={23} />
        <Text style={styles.orderTitle} numberOfLines={2}>{productSummary}</Text>
        <AppLineIcon name="chevron-right" color={ACCOUNT_COLORS.mutedText} size={16} />
      </View>
      <View style={styles.orderDetails}>
        <View style={styles.orderMetadata}>
          <Text style={styles.secondary}>{date}</Text>
          <Text style={[styles.orderStatus, cancelled && styles.cancelled]}>{status}</Text>
        </View>
        <Text style={styles.orderAmount}>{amount}</Text>
      </View>
    </Pressable>
  );
}

function ServiceRow({ icon, title, detail, divided, disabled, onPress }: {
  icon: AppLineIconName;
  title: string;
  detail?: string;
  divided?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <View>
      {divided && <View style={styles.serviceDivider} />}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={detail ? `${title}，${detail}` : title}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={[styles.serviceRow, disabled && styles.disabled]}
      >
        <AppLineIcon name={icon} color={ACCOUNT_COLORS.accentText} size={22} />
        <Text style={styles.serviceName}>{title}</Text>
        {detail && <Text style={styles.serviceHint}>{detail}</Text>}
        <AppLineIcon name="chevron-right" color={ACCOUNT_COLORS.mutedText} size={16} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  sections: { gap: 18 },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: ACCOUNT_COLORS.outline,
    backgroundColor: ACCOUNT_COLORS.surface,
  },
  shortcuts: { flexDirection: 'row', paddingVertical: 12 },
  shortcut: {
    flex: 1,
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  shortcutDivider: {
    borderStartWidth: StyleSheet.hairlineWidth,
    borderStartColor: ACCOUNT_COLORS.outline,
  },
  shortcutLabel: { color: ACCOUNT_COLORS.ink, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  shortcutCount: { color: ACCOUNT_COLORS.mutedText, fontSize: 12, textAlign: 'center' },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heading: { color: ACCOUNT_COLORS.ink, fontSize: 17, fontWeight: '800', flexShrink: 1 },
  headingAction: {
    minHeight: LAYOUT.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    paddingHorizontal: 2,
    flexShrink: 1,
  },
  headingLink: { color: ACCOUNT_COLORS.mutedText, fontSize: 13, flexShrink: 1 },
  secondary: { color: ACCOUNT_COLORS.mutedText, fontSize: 13, lineHeight: 19, flexShrink: 1 },
  emptyOrder: { alignItems: 'center', gap: 3, paddingTop: 15, paddingBottom: 6, paddingHorizontal: 12 },
  browseAction: { justifyContent: 'center', minHeight: LAYOUT.minTouchTarget, paddingHorizontal: 9 },
  browseLabel: {
    color: ACCOUNT_COLORS.accentText,
    fontSize: 13,
    fontWeight: '700',
    backgroundColor: ACCOUNT_COLORS.soft,
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 10,
    textAlign: 'center',
  },
  latestOrder: { padding: 14, gap: 11 },
  orderIdentity: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  orderTitle: { flex: 1, fontSize: 15, fontWeight: '700', color: ACCOUNT_COLORS.ink },
  orderDetails: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  orderMetadata: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, flexShrink: 1 },
  orderStatus: {
    color: ACCOUNT_COLORS.accentText,
    backgroundColor: ACCOUNT_COLORS.soft,
    borderRadius: 8,
    overflow: 'hidden',
    paddingHorizontal: 7,
    paddingVertical: 2,
    fontSize: 12,
    fontWeight: '700',
  },
  cancelled: { color: ACCOUNT_COLORS.mutedText, backgroundColor: ACCOUNT_COLORS.background },
  orderAmount: { color: ACCOUNT_COLORS.ink, fontWeight: '800', fontSize: 15, flexShrink: 1 },
  services: { gap: 9 },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  serviceName: { color: ACCOUNT_COLORS.ink, fontSize: 15, fontWeight: '700', flex: 1 },
  serviceHint: { color: ACCOUNT_COLORS.mutedText, fontSize: 13, flexShrink: 1 },
  serviceDivider: { marginStart: 45, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: ACCOUNT_COLORS.outline },
  privacyLine: { flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', paddingTop: 2 },
  disabled: { opacity: 0.6 },
});
