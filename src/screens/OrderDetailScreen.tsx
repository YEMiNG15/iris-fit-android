import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  OrderButton, OrderLines, OrderScreenHeader, formatOrderDate, orderStyles,
} from '../components/OrderScreenParts';
import { formatPriceCents } from '../data/catalog';
import type { SimulatedOrder } from '../orders/orderLogic';
import { COLORS, LAYOUT } from '../theme/tokens';

type OrderDetailScreenProps = {
  order: SimulatedOrder;
  isNewOrder: boolean;
  onBack: () => void;
  onBrowseShop: () => void;
  onOpenOrders: () => void;
};

export default function OrderDetailScreen({
  order, isNewOrder, onBack, onBrowseShop, onOpenOrders,
}: OrderDetailScreenProps) {
  return (
    <View style={orderStyles.screen}>
      <OrderScreenHeader title="订单详情" onBack={onBack} />
      <ScrollView style={orderStyles.scroll} contentContainerStyle={orderStyles.content}>
        <View style={styles.receiptSummary}>
          <Text accessibilityRole="header" style={styles.status}>
            {isNewOrder ? '模拟下单成功' : '模拟订单'}
          </Text>
          <Text style={styles.summaryLabel}>商品合计（{order.totalQuantity} 件）</Text>
          <Text style={styles.summaryAmount}>{formatPriceCents(order.totalCents)}</Text>
          <Text style={styles.summaryLabel}>此订单仅保存在本机。</Text>
        </View>

        <View style={[orderStyles.panel, styles.receiptMeta]}>
          <Text style={orderStyles.supporting}>订单编号</Text>
          <Text selectable style={styles.orderId}>{order.id}</Text>
          <Text style={orderStyles.supporting}>下单时间</Text>
          <Text style={orderStyles.lineName}>{formatOrderDate(order.createdAt)}</Text>
          <Text style={orderStyles.supporting}>下单身份</Text>
          <Text style={orderStyles.lineName}>{order.profileName || '访客'}</Text>
        </View>

        <Text accessibilityRole="header" style={orderStyles.heading}>商品明细</Text>
        <OrderLines lines={order.lines} />
      </ScrollView>
      {isNewOrder && (
        <View style={styles.actions}>
          <View style={styles.action}>
            <OrderButton label="查看我的订单" onPress={onOpenOrders} />
          </View>
          <View style={styles.action}>
            <OrderButton label="继续逛商城" onPress={onBrowseShop} secondary />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  receiptSummary: {
    backgroundColor: COLORS.darkStageBg,
    borderRadius: LAYOUT.radiusCard,
    padding: 20,
    gap: 7,
  },
  status: {
    color: COLORS.darkAccent,
    fontSize: 20,
    fontWeight: '800',
  },
  summaryLabel: {
    color: COLORS.darkTextSecondary,
    fontSize: 14,
  },
  summaryAmount: {
    color: COLORS.darkTextPrimary,
    fontSize: 30,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  receiptMeta: {
    padding: 16,
    gap: 6,
  },
  orderId: {
    color: COLORS.lightTextPrimary,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.lightCardBorder,
    backgroundColor: COLORS.lightCardBg,
  },
  action: {
    flexGrow: 1,
    flexBasis: 142,
  },
});
