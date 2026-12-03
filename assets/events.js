export const ThemeEvents = {
  cartUpdate: 'theme:cart-update',
  quantityChange: 'theme:quantity-change',
};

/**
 * Fired on `document` after the cart changes. `sections` holds freshly rendered section HTML,
 * keyed by section id, for listeners to swap in.
 */
export class CartUpdateEvent extends Event {
  /**
   * @param {{ sections: Record<string, string>, itemCount?: number, openDrawer?: boolean }} detail
   */
  constructor(detail) {
    super(ThemeEvents.cartUpdate);
    this.detail = detail;
  }
}

/** Bubbles from a quantity selector when its value changes. */
export class QuantityChangeEvent extends Event {
  /** @param {{ quantity: number, key?: string }} detail - `key` is the cart line's, when in the cart. */
  constructor(detail) {
    super(ThemeEvents.quantityChange, { bubbles: true });
    this.detail = detail;
  }
}
