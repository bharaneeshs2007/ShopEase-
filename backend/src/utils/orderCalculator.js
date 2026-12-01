export const FREE_SHIPPING_THRESHOLD = 999;
export const STANDARD_SHIPPING_FEE = 99;
export const TAX_RATE = 0.08;

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

/**
 * Shared order/cart pricing calculation so cart previews and persisted orders match down to the cent.
 */
export function calculateOrderTotals(items = []) {
  let itemCount = 0;
  let subtotalRaw = 0;
  let originalSubtotalRaw = 0;

  for (const item of items) {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const price = Math.max(0, Number(item.price) || 0);
    const orig = Number(item.originalPrice) > price ? Number(item.originalPrice) : price;

    itemCount += qty;
    subtotalRaw += price * qty;
    originalSubtotalRaw += orig * qty;
  }

  const subtotal = round2(subtotalRaw);
  const originalSubtotal = round2(originalSubtotalRaw);
  const discountSavings = round2(Math.max(0, originalSubtotal - subtotal));
  const shippingPrice =
    subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const taxPrice = round2(subtotal * TAX_RATE);
  const totalPrice = round2(subtotal + shippingPrice + taxPrice);

  return {
    itemCount,
    subtotal,
    originalSubtotal,
    discountSavings,
    shippingPrice,
    taxPrice,
    totalPrice,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    amountToFreeShipping: subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : round2(FREE_SHIPPING_THRESHOLD - subtotal),
  };
}
