import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { OrderButton, OrderScreenHeader, formatOrderDate, orderStyles } from '../components/OrderScreenParts';
import { Pressable } from '../components/pressable';
import { formatPriceCents } from '../data/catalog';
import type { SimulatedOrder } from '../orders/orderLogic';
import { COLORS, LAYOUT } from '../theme/tokens';

type OrderHistoryScreenProps = {
  orders: readonly SimulatedOrder[];
  storageStatus: 'loading' | 'ready' | 'error';
  onRetry: () => void;
  onBack: () => void;
  onOpenOrder: (orderId: string) => void;
  onBrowseShop: () => void;
};

type OrderFilter = 'all' | 'placed' | 'cancelled';
const filters: ReadonlyArray<{ id: OrderFilter; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'placed', label: '已提交' },
  { id: 'cancelled', label: '已取消' },
];

export default function OrderHistoryScreen({
  orders, storageStatus, onRetry, onBack, onOpenOrder, onBrowseShop,
}: OrderHistoryScreenProps) {
  const [filter, setFilter] = useState<OrderFilter>('all');
  const visibleOrders = filter === 'all' ? orders : orders.filter((order) => (
    (order.cancelledAt !== undefined) === (filter === 'cancelled')
  ));

  return (
    <View style={orderStyles.screen}>
      <OrderScreenHeader title="我的订单" onBack={onBack} />
      {storageStatus === 'ready' && orders.length > 0 && (
        <View style={styles.filters}>
          {filters.map(({ id, label }) => (
            <Pressable
              key={id} accessibilityRole="button" accessibilityState={{ selected: filter === id }}
              onPress={() => setFilter(id)} style={[styles.filter, filter === id && styles.activeFilter]}
            >
              <Text style={[styles.filterLabel, filter === id && styles.activeFilterLabel]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <FlatList
        data={storageStatus === 'ready' ? visibleOrders : []}
        keyExtractor={(order) => order.id}
        contentContainerStyle={[
          orderStyles.content,
          (storageStatus !== 'ready' || visibleOrders.length === 0) && orderStyles.empty,
        ]}
        renderItem={({ item: order }) => {
          const date = formatOrderDate(order.createdAt);
          const firstProduct = order.lines[0]?.productName ?? '模拟订单';
          const productSummary = order.lines.length > 1
            ? `${firstProduct} 等 ${order.lines.length} 款`
            : firstProduct;
          const amount = formatPriceCents(order.totalCents);
          const summary = `共 ${order.totalQuantity} 件`;
          const cancelled = order.cancelledAt !== undefined;
          const status = cancelled ? '已取消' : '已提交';
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`模拟订单 ${order.id}，${status}，${date}，${productSummary}，${summary}，商品合计 ${amount}`}
              onPress={() => onOpenOrder(order.id)}
              style={[orderStyles.panel, styles.orderCard]}
            >
              <View style={styles.cardHeading}>
                <Text style={orderStyles.supporting}>{date}</Text>
                <Text style={[styles.orderKind, cancelled && orderStyles.supporting]}>{status}</Text>
              </View>
              <Text style={styles.productName} numberOfLines={2}>{productSummary}</Text>
              <Text style={orderStyles.supporting}>订单号 {order.id}</Text>
              <View style={styles.cardTotal}>
                <Text style={orderStyles.supporting}>{summary}</Text>
                <Text style={orderStyles.lineSubtotal}>{amount}</Text>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContent}>
            {storageStatus === 'loading' ? (
              <Text accessibilityLiveRegion="polite" style={[orderStyles.supporting, orderStyles.centered]}>
                正在读取本机订单…
              </Text>
            ) : storageStatus === 'error' ? (
              <>
                <Text accessibilityRole="header" style={[orderStyles.heading, orderStyles.centered]}>
                  暂时无法读取订单
                </Text>
                <OrderButton label="重新读取" onPress={onRetry} />
              </>
            ) : filter === 'all' ? (
              <>
                <Text accessibilityRole="header" style={[orderStyles.heading, orderStyles.centered]}>
                  还没有订单
                </Text>
                <Text style={[orderStyles.supporting, orderStyles.centered]}>
                  模拟下单后，可以在这里查看订单详情。
                </Text>
                <OrderButton label="去逛商城" onPress={onBrowseShop} />
              </>
            ) : (
              <>
                <Text accessibilityRole="header" style={[orderStyles.heading, orderStyles.centered]}>
                  {filter === 'placed' ? '没有已提交的订单' : '没有已取消的订单'}
                </Text>
                <OrderButton label="查看全部订单" onPress={() => setFilter('all')} />
              </>
            )}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  filter: {
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: LAYOUT.minTouchTarget,
    minWidth: LAYOUT.minTouchTarget,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: LAYOUT.radiusButton,
    backgroundColor: COLORS.lightAccentSoft,
  },
  activeFilter: {
    backgroundColor: COLORS.darkStageBg,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.lightTextPrimary,
  },
  activeFilterLabel: {
    color: COLORS.darkTextPrimary,
  },
  orderCard: {
    padding: 16,
    gap: 12,
  },
  cardHeading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  orderKind: {
    color: COLORS.lightAccentWarm,
    fontSize: 14,
    fontWeight: '700',
  },
  productName: {
    color: COLORS.lightTextPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  cardTotal: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 8,
  },
  emptyContent: {
    width: '100%',
    maxWidth: 320,
    alignSelf: 'center',
    gap: 12,
  },
});
