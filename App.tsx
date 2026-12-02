import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { AccessibilityInfo, BackHandler, Keyboard, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CartProvider, useCart, type CartAddResult } from './src/cart/CartContext';
import { CatalogProvider, useCatalog } from './src/catalog/CatalogContext';
import BottomTabBar from './src/components/BottomTabBar';
import MorphToast from './src/components/MorphToast';
import { PressableProvider } from './src/components/pressable';
import { getProductById } from './src/data/catalog';
import {
  activeScreen,
  activeScreenKey,
  getReturnPath,
  goBack,
  openCart,
  pushScreen,
  removeUnavailableScreens,
  selectTab,
  startNavigation,
  updateFromScreen,
  viewTryOnProduct,
  type AppTab,
  type TryOnSource,
} from './src/navigation';
import { createCheckoutQuote, type CheckoutQuote } from './src/orders/orderLogic';
import AccountScreen from './src/screens/AccountScreen';
import CartScreen from './src/screens/CartScreen';
import CheckoutScreen from './src/screens/CheckoutScreen';
import OrderDetailScreen from './src/screens/OrderDetailScreen';
import OrderHistoryScreen from './src/screens/OrderHistoryScreen';
import ProductDetailScreen from './src/screens/ProductDetailScreen';
import ShopHomeScreen from './src/screens/ShopHomeScreen';
import TryOnScreen from './src/screens/TryOnScreen';
import {
  getDetailEnterAnimation,
  getTabEnterAnimation,
  useAppReducedMotion,
} from './src/theme/motion';
import { COLORS, SPRINGS } from './src/theme/tokens';
import { resolveInitialTryOnMode } from './src/tryOnMode';
import { usePhotoRecovery } from './src/tryOn/usePhotoRecovery';
import { useTryOnSettings } from './src/tryOn/useTryOnSettings';
import type { Product } from './src/types/catalog';

type ToastState = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  announceMessage?: boolean;
};

function IrisFitShell() {
  const reducedMotion = useAppReducedMotion();
  const { catalog, productsById, hydrated: catalogHydrated } = useCatalog();
  const {
    summary, hydrated, addItem, profileName, orders, commerceStatus, commerceSaving, isCommerceSaving,
    retryCommerceStorage, saveProfileName, submitSimulatedOrder,
  } = useCart();
  const [navigation, setNavigation] = useState(startNavigation);
  const { lastMode, setLastMode, livePreferences, updateRenderMode, updateDelegate } = useTryOnSettings();
  const markUserAction = usePhotoRecovery(setNavigation);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const checkoutBusyRef = useRef(false);

  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const screen = activeScreen(navigation);
  const screenKey = activeScreenKey(navigation);
  const top = navigation.stack.at(-1);
  const cartScreenKey = top?.screen === 'cart' ? top.key : 'cart';
  const shownTab = screen === 'shop' || screen === 'cart' || screen === 'account' ? screen : null;
  const shownTabRef = useRef(shownTab);
  shownTabRef.current = shownTab;
  const hasUnavailableScreen = catalogHydrated && catalog !== null && navigation.stack.some(
    (entry) => 'productId' in entry && !getProductById(productsById, entry.productId),
  );

  const clearToast = useCallback(() => {
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (nextToast: ToastState) => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
      setToast(nextToast);
      noticeTimerRef.current = setTimeout(() => {
        noticeTimerRef.current = null;
        setToast(null);
      }, 3200);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!hasUnavailableScreen) return;
    setNavigation((current) => removeUnavailableScreens(
      current, (id) => !!getProductById(productsById, id),
    ));
    if (top && 'productId' in top && !getProductById(productsById, top.productId)) {
      showToast({ message: '该商品已从云端下架，已返回上一页。' });
    }
  }, [hasUnavailableScreen, productsById, top, showToast]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'shop' || screen === 'tryon') return false;
      if (screen === 'checkout' && checkoutBusyRef.current) return true;
      if (screen === 'account' && isCommerceSaving()) return true;
      clearToast();
      setNavigation((current) => updateFromScreen(current, screenKey, goBack));
      return true;
    });
    return () => subscription.remove();
  }, [screen, screenKey, clearToast, isCommerceSaving]);

  function openProductDetail(origin: number | AppTab, productId: string) {
    markUserAction();
    clearToast();
    setNavigation((current) => updateFromScreen(current, origin, (previous) => pushScreen(previous, {
      screen: 'detail', productId,
    })));
  }

  function enterTryOn(origin: number | AppTab, selectedProduct: Product, source: TryOnSource) {
    markUserAction();
    clearToast();
    setNavigation((current) => updateFromScreen(current, origin, (previous) => pushScreen(previous, {
      screen: 'tryon', productId: selectedProduct.id, source,
    })));
  }

  function openTab(tab: AppTab) {
    if (isCommerceSaving()) return;
    Keyboard.dismiss();
    markUserAction();
    clearToast();
    setNavigation((current) => selectTab(current, tab));
  }

  function returnToPreviousScreen(origin: number) {
    if (checkoutBusyRef.current) return;
    clearToast();
    setNavigation((current) => updateFromScreen(current, origin, goBack));
  }

  function showCart(origin: number | AppTab) {
    markUserAction();
    clearToast();
    setNavigation((current) => updateFromScreen(current, origin, openCart));
  }

  function showTryOnProduct(origin: number, productId: string) {
    clearToast();
    setNavigation((current) => updateFromScreen(
      current, origin, (previous) => viewTryOnProduct(previous, productId),
    ));
  }

  function openCheckout() {
    if (!hydrated || !catalog || isCommerceSaving() || summary.lines.length === 0) return;
    markUserAction();
    clearToast();
    setCheckoutNotice(null);
    setNavigation((current) => updateFromScreen(current, cartScreenKey, (previous) => pushScreen(previous, {
      screen: 'checkout',
      quote: createCheckoutQuote(summary),
      excludedCount: summary.unavailableItems.length,
    })));
  }

  function openOrders(origin: number | 'account') {
    if (isCommerceSaving()) return;
    Keyboard.dismiss();
    markUserAction();
    clearToast();
    setNavigation((current) => updateFromScreen(current, origin, (previous) => pushScreen(
      origin === 'account' ? previous : selectTab(previous, 'account'),
      { screen: 'orders' },
    )));
  }

  function openOrder(origin: number, orderId: string) {
    setNavigation((current) => updateFromScreen(current, origin, (previous) => pushScreen(previous, {
      screen: 'order', orderId, isNewOrder: false,
    })));
  }

  async function confirmCheckout(origin: number, quote: CheckoutQuote) {
    if (checkoutBusyRef.current) return;
    checkoutBusyRef.current = true;
    setCheckoutBusy(true);
    setCheckoutNotice(null);
    try {
      const result = await submitSimulatedOrder(quote);
      switch (result.status) {
        case 'placed':
          setNavigation((current) => updateFromScreen(current, origin, (previous) => pushScreen(goBack(previous), {
            screen: 'order', orderId: result.order.id, isNewOrder: true,
          })));
          AccessibilityInfo.announceForAccessibility('模拟下单成功');
          break;
        case 'changed':
          setNavigation((current) => updateFromScreen(current, origin, (previous) => pushScreen(goBack(previous), {
            screen: 'checkout', quote: result.quote, excludedCount: result.excludedCount,
          })));
          setCheckoutNotice('商品或金额有变动，请重新核对后确认。');
          break;
        case 'empty':
          setNavigation((current) => updateFromScreen(current, origin, goBack));
          showToast({ message: '购物车里没有可结算的商品。' });
          break;
        case 'unavailable':
          setCheckoutNotice('暂时无法核对购物车，请返回后重试。');
          break;
        case 'busy':
          setCheckoutNotice('本机资料正在保存，请稍后再确认。');
          break;
        case 'save-failed':
          setCheckoutNotice('订单保存失败，购物车已保留。请重试。');
          break;
      }
    } catch {
      setCheckoutNotice('订单保存失败，购物车已保留。请重试。');
    } finally {
      checkoutBusyRef.current = false;
      setCheckoutBusy(false);
    }
  }

  function handleAddToCart(selectedProduct: Product): CartAddResult {
    const result = addItem(selectedProduct.id);
    if (result !== 'added') {
      if (result === 'unavailable') showToast({ message: '该商品暂不可加购。' });
      if (result === 'loading') showToast({ message: '本机购物车暂未就绪，请稍后重试。' });
      return result;
    }
    const message = `已加入购物车：${selectedProduct.name}`;
    showToast({
      message,
      actionLabel: '去购物车',
      onAction: () => showCart(screenKey),
      announceMessage: false,
    });
    AccessibilityInfo.announceForAccessibility(message);
    return result;
  }

  const tryOnProduct = top?.screen === 'tryon'
    ? getProductById(productsById, top.productId)
    : undefined;
  const orderHistory = navigation.stack.find((entry) => entry.screen === 'orders');
  const visibleOrder = top?.screen === 'order' ? orders.find((order) => order.id === top.orderId) : undefined;

  return (
    <PressableProvider
      disableAnimations={reducedMotion}
      defaultPressAnimation={{
        scale: 0.97,
        opacity: 0.94,
        useSpring: true,
        ...SPRINGS.snappy,
      }}
      defaultFeedback={{ haptic: true, hapticType: 'light' }}
    >
      <View style={styles.container}>
        <ScreenLayer active={shownTab === 'shop'} tab>
          <ShopHomeScreen
            onSelectProduct={(selectedProduct) => openProductDetail('shop', selectedProduct.id)}
            onNotify={(message) => {
              if (shownTabRef.current === 'shop') showToast({ message });
            }}
          />
        </ScreenLayer>
        <ScreenLayer active={shownTab === 'cart'} tab>
          <CartScreen
            onOpenProductDetail={(productId) => openProductDetail(cartScreenKey, productId)}
            onTryOn={(selectedProduct) => enterTryOn(cartScreenKey, selectedProduct, 'cart')}
            onBrowseShop={() => openTab('shop')}
            onCheckout={openCheckout}
          />
        </ScreenLayer>
        <ScreenLayer active={shownTab === 'account'} tab>
          <AccountScreen
            profileName={profileName}
            orderCount={orders.length}
            storageStatus={commerceStatus}
            onRetry={retryCommerceStorage}
            onSaveProfileName={saveProfileName}
            onOpenOrders={() => openOrders('account')}
          />
        </ScreenLayer>
        {navigation.stack.map((entry, index) => {
          if (entry.screen !== 'detail') return null;
          const detailProduct = getProductById(productsById, entry.productId);
          if (!detailProduct) return null;
          const previous = navigation.stack[index - 1]?.screen ?? navigation.tab;

          return (
            <ScreenLayer
              key={entry.key}
              active={entry === top}
              entering={getDetailEnterAnimation(reducedMotion)}
            >
              <ProductDetailScreen
                product={detailProduct}
                cartCount={summary.totalQuantity}
                backLabel={previous === 'cart' ? '返回购物车' : '返回商城'}
                onBack={() => returnToPreviousScreen(entry.key)}
                onTryOn={(selectedProduct) => enterTryOn(entry.key, selectedProduct, 'detail')}
                onAddToCart={handleAddToCart}
                onOpenCart={() => showCart(entry.key)}
              />
            </ScreenLayer>
          );
        })}
        {top?.screen === 'tryon' && tryOnProduct && (
          <ScreenLayer key={top.key} active entering={getTabEnterAnimation(reducedMotion)}>
            <TryOnScreen
              product={tryOnProduct}
              source={top.source}
              returnPath={getReturnPath(navigation)}
              initialMode={resolveInitialTryOnMode(lastMode, !!(top.recoveredPhoto || top.recoveryNotice))}
              onModeChange={setLastMode}
              liveRenderMode={livePreferences.renderMode}
              onLiveRenderModeChange={updateRenderMode}
              liveDelegate={livePreferences.delegatePreference}
              onLiveDelegateChange={updateDelegate}
              recoveredPhoto={top.recoveredPhoto}
              recoveryNotice={top.recoveryNotice}
              onBack={() => returnToPreviousScreen(top.key)}
              onCameraOpenChange={setCameraOpen}
              onOpenProductDetail={(productId) => showTryOnProduct(top.key, productId)}
              onAddToCart={handleAddToCart}
            />
          </ScreenLayer>
        )}
        {top?.screen === 'checkout' && (
          <ScreenLayer key={top.key} active>
            <CheckoutScreen
              quote={top.quote}
              excludedCount={top.excludedCount}
              profileName={profileName}
              busy={checkoutBusy}
              notice={checkoutNotice}
              onBack={() => returnToPreviousScreen(top.key)}
              onConfirm={() => void confirmCheckout(top.key, top.quote)}
            />
          </ScreenLayer>
        )}
        {orderHistory && (
          <ScreenLayer key={orderHistory.key} active={orderHistory === top}>
            <OrderHistoryScreen
              orders={orders}
              storageStatus={commerceStatus}
              onRetry={retryCommerceStorage}
              onBack={() => returnToPreviousScreen(orderHistory.key)}
              onOpenOrder={(id) => openOrder(orderHistory.key, id)}
              onBrowseShop={() => openTab('shop')}
            />
          </ScreenLayer>
        )}
        {top?.screen === 'order' && visibleOrder && (
          <ScreenLayer key={top.key} active>
            <OrderDetailScreen
              order={visibleOrder}
              isNewOrder={top.isNewOrder}
              onBack={() => returnToPreviousScreen(top.key)}
              onBrowseShop={() => openTab('shop')}
              onOpenOrders={() => openOrders(top.key)}
            />
          </ScreenLayer>
        )}

        <MorphToast
          visible={toast !== null}
          message={toast?.message ?? ''}
          actionLabel={toast?.actionLabel}
          onAction={toast?.onAction}
          onDismiss={clearToast}
          suppressed={cameraOpen}
          announceMessage={toast?.announceMessage}
        />

        {shownTab && (
          <BottomTabBar
            activeTab={shownTab}
            cartCount={summary.totalQuantity}
            disabled={commerceSaving}
            onSelectTab={openTab}
          />
        )}
        <StatusBar style="dark" />
      </View>
    </PressableProvider>
  );
}

type ScreenLayerProps = {
  active: boolean;
  tab?: boolean;
  entering?: ComponentProps<typeof Animated.View>['entering'];
  children: ReactNode;
};

function ScreenLayer({ active, tab, entering, children }: ScreenLayerProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[styles.layer, {
        paddingTop: insets.top,
        paddingRight: insets.right,
        paddingBottom: tab ? 0 : insets.bottom,
        paddingLeft: insets.left,
      }, !active && styles.inactiveLayer]}
      pointerEvents={active ? 'auto' : 'none'}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!active}
    >
      <Animated.View style={styles.screenStage} entering={entering}>
        {children}
      </Animated.View>
    </View>
  );
}

function ShopWithCart() {
  const { productsById, hydrated } = useCatalog();
  return (
    <CartProvider productsById={productsById} catalogHydrated={hydrated}>
      <IrisFitShell />
    </CartProvider>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <CatalogProvider>
          <ShopWithCart />
        </CatalogProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.lightBg,
  },
  layer: {
    ...StyleSheet.absoluteFill,
  },
  inactiveLayer: {
    opacity: 0,
  },
  screenStage: {
    flex: 1,
  },
});
