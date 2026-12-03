export const ThemeEvents = {
  cartUpdate: 'theme:cart-update',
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
