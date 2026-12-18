/**
 * Picks the Instamart SKU a cook would actually buy for a grocery query.
 * Shared by the verdict endpoint and the shop-list bulk cart so both resolve
 * products the same way: Instamart nests sku + price under `variations[]`,
 * and a raw search for "beetroot" can return a face cream first.
 */

export type LiveProduct = Record<string, unknown>;

/** A chosen Instamart SKU, ready for `update_cart`. */
export type PickedSku = { skuId: string; spinId: string; name: string; unit: string; price: number };

/** Finds a product array inside whichever envelope Instamart returns. */
export function productList(data: unknown): LiveProduct[] {
  if (Array.isArray(data)) return data as LiveProduct[];
  if (!data || typeof data !== 'object') return [];
  const obj = data as Record<string, unknown>;
  for (const key of ['products', 'items', 'results', 'skus', 'data']) {
    const value = obj[key];
    if (Array.isArray(value)) return value as LiveProduct[];
    if (value && typeof value === 'object') {
      const nested = (value as Record<string, unknown>).products;
      if (Array.isArray(nested)) return nested as LiveProduct[];
    }
  }
  return [];
}

/** Words that indicate a cosmetic or snack, not the ingredient a recipe needs. */
const NOT_INGREDIENT = /(cream|serum|shampoo|soap|chips|snack|namkeen|powder|juice|drink|biscuit|cookie|cake|face|skin|hair|lotion|gel|mask|wash|spray)/;
const FRESH = /(fresh|vegetable|veggie|organic|farm|loose)/;

/**
 * Scores every product/variation against the query and returns the best match,
 * or null when nothing scores positively (better an estimate than nonsense).
 */
export function bestVariant(products: LiveProduct[], query: string): PickedSku | null {
  const q = query.toLowerCase().trim();
  if (!q) return null;
  let best: { score: number; pick: PickedSku } | null = null;

  for (const product of products) {
    const variants = Array.isArray(product.variations)
      ? (product.variations as Record<string, unknown>[])
      : [product];

    for (const variant of variants) {
      const name = String(
        variant.displayName ?? product.displayName ?? product.name ?? product.title ?? '',
      );
      const lower = name.toLowerCase();
      if (!lower) continue;

      // Out of stock lowers the score rather than disqualifying a correct SKU.
      const available =
        variant.isInStockAndAvailable !== false &&
        variant.variantInStock !== false &&
        product.isAvail !== false;

      const skuId = String(variant.skuId ?? variant.spinId ?? product.skuId ?? product.id ?? '');
      // update_cart requires the spinId that only search_products returns.
      const spinId = String(variant.spinId ?? product.spinId ?? variant.skuId ?? '');
      if (!skuId || !spinId) continue;

      const priceObj = variant.price ?? product.price;
      const price =
        priceObj && typeof priceObj === 'object'
          ? Number(
              (priceObj as { offerPrice?: number; mrp?: number }).offerPrice ??
                (priceObj as { mrp?: number }).mrp ??
                0,
            )
          : Number(priceObj ?? 0);
      if (!Number.isFinite(price) || price <= 0) continue;

      let score = 0;
      if (lower.includes(q)) score += 4;
      if (lower.startsWith(q)) score += 2;
      if (FRESH.test(lower)) score += 1;
      if (NOT_INGREDIENT.test(lower)) score -= 5;
      if (price <= 150) score += 1;
      if (!available) score -= 2;

      if (!best || score > best.score || (score === best.score && price < best.pick.price)) {
        best = {
          score,
          pick: {
            skuId,
            spinId,
            name,
            unit: String(variant.quantityDescription ?? variant.unit ?? ''),
            price: Math.round(price),
          },
        };
      }
    }
  }

  return best && best.score > 0 ? best.pick : null;
}
