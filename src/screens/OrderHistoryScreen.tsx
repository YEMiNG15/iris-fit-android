import { FlatList, StyleSheet, Text, View } from 'react-native';

import { OrderButton, OrderScreenHeader, formatOrderDate, orderStyles } from '../components/OrderScreenParts';
import { Pressable } from '../components/pressable';
import { formatPriceCents } from '../data/catalog';
import type { SimulatedOrder } from '../orders/orderLogic';
import { COLORS } from '../theme/tokens';

type OrderHistoryScreenProps = {
  orders: readonly SimulatedOrder[];
  storageStatus: 'loading' | 'ready' | 'error';
  onRetry: () => void;
  onBack: () => void;
  onOpenOrder: (orderId: string) => void;
  onBrowseShop: () => void;
};

export default function OrderHistoryScreen({
  orders, storageStatus, onRetry, onBack, onOpenOrder, onBrowseShop,
}: OrderHistoryScreenProps) {
  return (
    <View style={orderStyles.screen}>
      <OrderScreenHeader title="我的订单" onBack={onBack} />
      <FlatList
        data={storageStatus === 'ready' ? orders : []}
        keyExtractor={(order) => order.id}
        contentContainerStyle={[
          orderStyles.content,
          (storageStatus !== 'ready' || orders.length === 0) && orderStyles.empty,
        ]}
        renderItem={({ item: order }) => {
          const date = formatOrderDate(order.createdAt);
          const firstProduct = order.lines[0]?.productName ?? '模拟订单';
          const productSummary = order.lines.length > 1
            ? `${firstProduct} 等 ${order.lines.length} 款`
            : firstProduct;
          const amount = formatPriceCents(order.totalCents);
          const summary = `共 ${order.totalQuantity} 件`;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${date}，${productSummary}，${summary}，商品合计 ${amount}，查看订单详情`}
              onPress={() => onOpenOrder(order.id)}
              style={[orderStyles.panel, styles.orderCard]}
            >
              <View style={styles.cardHeading}>
                <Text style={orderStyles.supporting}>{date}</Text>
                <Text style={styles.orderKind}>模拟订单</Text>
              </View>
              <Text style={styles.productName} numberOfLines={2}>{productSummary}</Text>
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
            ) : (
              <>
                <Text accessibilityRole="header" style={[orderStyles.heading, orderStyles.centered]}>
                  还没有订单
                </Text>
                <Text style={[orderStyles.supporting, orderStyles.centered]}>
                  模拟下单后，可以在这里查看订单详情。
                </Text>
                <OrderButton label="去逛商城" onPress={onBrowseShop} />
              </>
            )}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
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
