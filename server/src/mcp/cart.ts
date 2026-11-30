/**
 * Normalises Instamart's `get_cart` payload into the bill shape the UI renders.
 *
 * The live response is not the shape a client wants: money is sometimes a
 * string ("0"), the total arrives as `cartTotalAmount`, and fees live in a
 * `billBreakdown.lineItems` list keyed by human labels. Mapping it here keeps
 * that messiness out of both the route handlers and the screens.
 */

export type CartLine = {
  skuId: string;
  name: string;
  brand: string;
  unit: string;
  qty: number;
  price: number;
  lineTotal: number;
};

export type CartBill = {
  items: CartLine[];
  subtotal: number;
  mrpTotal: number;
  savings: number;
  deliveryFee: number;
  handlingFee: number;
  total: number;
  etaMinutes: number;
  raw?: unknown;
};

/** Reads a rupee number from a number or a string like "₹1,234.50". */
function rupees(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') {
    const n = Number(value.replace(/[^\d.]/g, ''));
    return Number.isFinite(n) ? n : 0;
  }
  if (value && typeof value === 'object') {
    return rupees((value as { value?: unknown }).value);
  }
  return 0;
}

/** Pulls the first array found under any of the usual keys. */
function list(value: unknown, keys: string[]): Record<string, unknown>[] {
  if (Array.isArray(value)) return value as Record<string, unknown>[];
  if (!value || typeof value !== 'object') return [];
  const obj = value as Record<string, unknown>;
  for (const key of keys) {
    const hit = obj[key];
    if (Array.isArray(hit)) return hit as Record<string, unknown>[];
    if (hit && typeof hit === 'object') {
      const nested = (hit as Record<string, unknown>).items;
      if (Array.isArray(nested)) return nested as Record<string, unknown>[];
    }
  }
  return [];
}

/** Sums fee lines whose label matches `pattern`. */
function fee(lines: Record<string, unknown>[], pattern: RegExp): number {
  return lines
    .filter((l) => pattern.test(String(l.label ?? l.name ?? '')))
    .reduce((sum, l) => sum + rupees(l.value ?? l.amount), 0);
}

export function normalizeCart(data: unknown): CartBill {
  const root = (data ?? {}) as Record<string, unknown>;
  const rawItems = list(data, ['items', 'cartItems', 'products', 'lineItems']);
  const breakdown = (root.billBreakdown ?? {}) as Record<string, unknown>;
  const lines = list(breakdown, ['lineItems', 'lines', 'breakdown']);

  const items: CartLine[] = rawItems.map((row, index) => {
    const priceObj = row.price as { offerPrice?: number; mrp?: number } | number | undefined;
    const unitPrice =
      priceObj && typeof priceObj === 'object'
        ? rupees(priceObj.offerPrice ?? priceObj.mrp)
        : rupees(priceObj ?? row.offerPrice ?? row.unitPrice);
    const qtyRaw = row.quantity ?? row.qty ?? row.count ?? 1;
    const qty =
      qtyRaw && typeof qtyRaw === 'object'
        ? rupees((qtyRaw as { value?: unknown }).value) || 1
        : rupees(qtyRaw) || 1;
    return {
      skuId: String(row.skuId ?? row.id ?? `line-${index}`),
      name: String(row.displayName ?? row.name ?? row.title ?? 'Item'),
      brand: String(row.brandName ?? row.brand ?? ''),
      unit: String(
        row.quantityDescription ??
          row.unit ??
          (typeof row.quantity === 'string' ? row.quantity : ''),
      ),
      qty,
      price: unitPrice,
      lineTotal: unitPrice * qty,
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const mrpTotal = rawItems.reduce((sum, row) => {
    const priceObj = row.price as { mrp?: number } | number | undefined;
    const mrp =
      priceObj && typeof priceObj === 'object' ? rupees(priceObj.mrp) : rupees(priceObj);
    return sum + mrp;
  }, 0);

  const deliveryFee = fee(lines, /delivery/i);
  const handlingFee = fee(lines, /handling|platform|packing/i);
  const toPay = rupees((breakdown as { toPay?: unknown }).toPay);
  const declared = rupees(root.cartTotalAmount ?? root.total ?? root.totalAmount);
  const total = declared || toPay || subtotal + deliveryFee + handlingFee;

  const eta = root.etaMinutes ?? root.deliveryTime ?? root.eta;
  const etaMinutes = eta ? rupees(eta) || 12 : 12;

  return {
    items,
    subtotal,
    mrpTotal: mrpTotal || subtotal,
    savings: Math.max(0, (mrpTotal || subtotal) - subtotal),
    deliveryFee,
    handlingFee,
    total,
    etaMinutes,
    raw: data,
  };
}
