export const ThemeEvents = {
  cartUpdate: 'theme:cart-update',
  drawerOpen: 'theme:drawer-open',
  headerPanelOpen: 'theme:header-panel-open',
  quantityChange: 'theme:quantity-change',
  variantUpdate: 'theme:variant-update',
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

/** Fired on `document` when the phone menu opens, so header panels can close. */
export class DrawerOpenEvent extends Event {
  constructor() {
    super(ThemeEvents.drawerOpen);
  }
}

/** Fired on `document` when a header panel (mega menu or search) opens, so the phone menu can close. */
export class HeaderPanelOpenEvent extends Event {
  constructor() {
    super(ThemeEvents.headerPanelOpen);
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

/** Fired on `document` after a variant picker has swapped in the new variant's markup. */
export class VariantUpdateEvent extends Event {
  /** @param {{ sectionId: string, variantId: number | null, mediaId: number | null }} detail */
  constructor(detail) {
    super(ThemeEvents.variantUpdate);
    this.detail = detail;
  }
}
