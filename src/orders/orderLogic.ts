import type { CartSummary } from '../cart/cartLogic';
import { MAX_CART_TOTAL_CENTS, MAX_ITEM_QUANTITY } from '../commerceRules';

export const MAX_PROFILE_NAME_LENGTH = 24;

export type OrderLine = {
  readonly productId: string;
  readonly productName: string;
  readonly quantity: number;
  readonly unitPriceCents: number;
  readonly subtotalCents: number;
};

export type CheckoutQuote = {
  readonly lines: readonly OrderLine[];
  readonly totalQuantity: number;
  readonly totalCents: number;
};

export type SimulatedOrder = CheckoutQuote & {
  readonly id: string;
  readonly createdAt: number;
  readonly profileName: string;
};

export function createCheckoutQuote(summary: CartSummary): CheckoutQuote {
  return {
    lines: summary.lines.map(({ product, quantity, subtotalCents }) => ({
      productId: product.id,
      productName: product.name,
      quantity,
      unitPriceCents: product.priceCents,
      subtotalCents,
    })),
    totalQuantity: summary.totalQuantity,
    totalCents: summary.totalCents,
  };
}

export function equalCheckoutQuotes(left: CheckoutQuote, right: CheckoutQuote): boolean {
  return left.totalCents === right.totalCents
    && left.totalQuantity === right.totalQuantity
    && left.lines.length === right.lines.length
    && left.lines.every((line, index) => {
      const other = right.lines[index];
      return line.productId === other.productId
        && line.productName === other.productName
        && line.quantity === other.quantity
        && line.unitPriceCents === other.unitPriceCents
        && line.subtotalCents === other.subtotalCents;
    });
}

export function normalizeProfileName(name: string): string | null {
  const trimmed = name.trim();
  return trimmed.length <= MAX_PROFILE_NAME_LENGTH && !/[\u0000-\u001f\u007f]/u.test(trimmed)
    ? trimmed
    : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isOrderLine(value: unknown): value is OrderLine {
  if (!isRecord(value)) return false;
  return typeof value.productId === 'string' && value.productId.length > 0
    && typeof value.productName === 'string' && value.productName.length > 0
    && typeof value.quantity === 'number' && Number.isInteger(value.quantity)
    && value.quantity >= 1 && value.quantity <= MAX_ITEM_QUANTITY
    && typeof value.unitPriceCents === 'number' && Number.isSafeInteger(value.unitPriceCents)
    && value.unitPriceCents >= 0
    && value.subtotalCents === value.unitPriceCents * value.quantity;
}

export function isSimulatedOrder(value: unknown): value is SimulatedOrder {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || value.id.length === 0
    || typeof value.createdAt !== 'number' || !Number.isSafeInteger(value.createdAt)
    || value.createdAt < 0 || value.createdAt > 8.64e15
    || typeof value.profileName !== 'string' || normalizeProfileName(value.profileName) !== value.profileName
    || !Array.isArray(value.lines) || value.lines.length === 0 || !value.lines.every(isOrderLine)) {
    return false;
  }

  let quantity = 0;
  let cents = 0;
  const productIds = new Set<string>();
  for (const line of value.lines) {
    if (productIds.has(line.productId)) return false;
    productIds.add(line.productId);
    quantity += line.quantity;
    cents += line.subtotalCents;
  }
  return quantity === value.totalQuantity && cents === value.totalCents && cents <= MAX_CART_TOTAL_CENTS;
}
