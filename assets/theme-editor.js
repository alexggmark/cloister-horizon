/** Opens the cart drawer while its section is selected in the theme editor. */
document.addEventListener('shopify:section:select', (event) => {
  const drawer =
    event.target instanceof Element ? event.target.querySelector('cart-drawer-component') : null;
  if (drawer && 'open' in drawer && typeof drawer.open === 'function') drawer.open();
});

document.addEventListener('shopify:section:deselect', (event) => {
  const drawer =
    event.target instanceof Element ? event.target.querySelector('cart-drawer-component') : null;
  if (drawer && 'close' in drawer && typeof drawer.close === 'function') drawer.close();
});
