import { ImpactFeedbackStyle, impactAsync } from 'expo-haptics';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { normalizeProfileName, type CheckoutQuote, type SimulatedOrder } from '../orders/orderLogic';
import type { Product } from '../types/catalog';
import {
  EMPTY_COMMERCE_SNAPSHOT,
  prepareSimulatedCheckout,
  type CommerceSnapshot,
  type SubmitSimulatedOrderResult,
} from './cartCommerce';
import {
  type CartItemRecord,
  type CartSummary,
  clearCartItems,
  removeCartItem,
  setCartItemQuantity,
  summarizeCart,
  tryAddCartItem,
} from './cartLogic';
import { createCartStorage } from './cartStorage';

export type CartAddResult = 'added' | 'limit' | 'unavailable' | 'loading';
export type CommerceStatus = 'loading' | 'ready' | 'error';

type CartContextValue = CommerceSnapshot & {
  summary: CartSummary;
  hydrated: boolean;
  commerceStatus: CommerceStatus;
  commerceSaving: boolean;
  isCommerceSaving: () => boolean;
  addItem: (productId: string) => CartAddResult;
  incrementItem: (productId: string) => CartAddResult;
  decrementItem: (productId: string) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  retryCommerceStorage: () => void;
  saveProfileName: (name: string) => Promise<boolean>;
  submitSimulatedOrder: (quote: CheckoutQuote) => Promise<SubmitSimulatedOrderResult>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children, productsById, catalogHydrated }: {
  children: ReactNode;
  productsById: Readonly<Record<string, Product>>;
  catalogHydrated: boolean;
}) {
  const [snapshot, setSnapshot] = useState(EMPTY_COMMERCE_SNAPSHOT);
  const [commerceStatus, setCommerceStatus] = useState<CommerceStatus>('loading');
  const [commerceSaving, setCommerceSaving] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const snapshotRef = useRef(snapshot);
  const commerceStatusRef = useRef<CommerceStatus>('loading');
  const productsByIdRef = useRef(productsById);
  const catalogHydratedRef = useRef(catalogHydrated);
  const committingRef = useRef(false);
  const storage = useMemo(() => createCartStorage(), []);
  const isCommerceSaving = useCallback(() => committingRef.current, []);

  productsByIdRef.current = productsById;
  catalogHydratedRef.current = catalogHydrated;

  const publish = useCallback((next: CommerceSnapshot) => {
    snapshotRef.current = next;
    setSnapshot(next);
  }, []);

  const updateStatus = useCallback((status: CommerceStatus) => {
    commerceStatusRef.current = status;
    setCommerceStatus(status);
  }, []);

  useEffect(() => {
    let active = true;
    void storage.load().then((persisted) => {
      if (!active) return;
      publish(persisted);
      updateStatus('ready');
    }).catch(() => {
      if (active) updateStatus('error');
    });
    return () => { active = false; };
  }, [loadAttempt, publish, storage, updateStatus]);

  const retryCommerceStorage = useCallback(() => {
    if (commerceStatusRef.current !== 'error') return;
    updateStatus('loading');
    setLoadAttempt(attempt => attempt + 1);
  }, [updateStatus]);

  const applyMutation = useCallback(
    (
      op: (prev: readonly CartItemRecord[]) => CartItemRecord[],
      hapticStyle: ImpactFeedbackStyle = ImpactFeedbackStyle.Light,
    ) => {
      if (commerceStatusRef.current !== 'ready' || committingRef.current) return;
      const current = snapshotRef.current;
      const items = op(current.items);
      if (items.length === current.items.length
        && items.every((item, index) => item === current.items[index])) return;
      const next = { ...current, items };
      publish(next);
      storage.enqueueCartUpdate(next);
      void impactAsync(hapticStyle).catch(() => {});
    },
    [publish, storage],
  );

  const addQuantity = useCallback((productId: string, hapticStyle: ImpactFeedbackStyle): CartAddResult => {
    if (commerceStatusRef.current !== 'ready' || !catalogHydratedRef.current || committingRef.current) {
      return 'loading';
    }
    const result = tryAddCartItem(snapshotRef.current.items, productId, productsByIdRef.current);
    if (result.status === 'added') applyMutation(() => result.items, hapticStyle);
    return result.status;
  }, [applyMutation]);

  const addItem = useCallback(
    (productId: string) => addQuantity(productId, ImpactFeedbackStyle.Medium),
    [addQuantity],
  );

  const incrementItem = useCallback(
    (productId: string) => addQuantity(productId, ImpactFeedbackStyle.Light),
    [addQuantity],
  );

  const decrementItem = useCallback((productId: string) => {
    applyMutation((prev) => {
      const current = prev.find((item) => item.productId === productId);
      if (!current) return [...prev];
      return setCartItemQuantity(prev, productId, current.quantity - 1, productsByIdRef.current);
    });
  }, [applyMutation]);

  const removeItem = useCallback((productId: string) => {
    applyMutation((prev) => removeCartItem(prev, productId));
  }, [applyMutation]);

  const clearCart = useCallback(() => {
    applyMutation(() => clearCartItems());
  }, [applyMutation]);

  // The same lock covers all changes until both the cart and order are on disk.
  const commit = useCallback(async (next: CommerceSnapshot): Promise<boolean> => {
    committingRef.current = true;
    setCommerceSaving(true);
    try {
      await storage.commit(next);
      publish(next);
      return true;
    } catch {
      return false;
    } finally {
      committingRef.current = false;
      setCommerceSaving(false);
    }
  }, [publish, storage]);

  const saveProfileName = useCallback(async (name: string): Promise<boolean> => {
    const profileName = normalizeProfileName(name);
    if (profileName === null || commerceStatusRef.current !== 'ready' || committingRef.current) return false;
    const current = snapshotRef.current;
    if (profileName === current.profileName) return true;
    return commit({ ...current, profileName });
  }, [commit]);

  const submitSimulatedOrder = useCallback(async (quote: CheckoutQuote): Promise<SubmitSimulatedOrderResult> => {
    if (committingRef.current) return { status: 'busy' };
    if (commerceStatusRef.current !== 'ready' || !catalogHydratedRef.current) return { status: 'unavailable' };
    const current = snapshotRef.current;
    const latestSummary = summarizeCart(current.items, productsByIdRef.current);
    const prepared = prepareSimulatedCheckout(current, latestSummary, quote, Date.now());
    if (prepared.status !== 'prepared') return prepared;
    const saved = await commit(prepared.snapshot);
    return saved ? { status: 'placed', order: prepared.order } : { status: 'save-failed' };
  }, [commit]);

  const summary = useMemo(() => summarizeCart(snapshot.items, productsById), [snapshot.items, productsById]);
  const hydrated = commerceStatus === 'ready' && catalogHydrated;

  const value = useMemo<CartContextValue>(() => ({
    ...snapshot,
    summary,
    hydrated,
    commerceStatus,
    commerceSaving,
    isCommerceSaving,
    addItem,
    incrementItem,
    decrementItem,
    removeItem,
    clearCart,
    retryCommerceStorage,
    saveProfileName,
    submitSimulatedOrder,
  }), [
    snapshot, summary, hydrated, commerceStatus, commerceSaving, isCommerceSaving, addItem, incrementItem,
    decrementItem, removeItem, clearCart, retryCommerceStorage, saveProfileName, submitSimulatedOrder,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
