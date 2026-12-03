const BUTTONS = '.button, .button-secondary';

/**
 * Moves the hover circle's origin to where the pointer crosses the button's edge,
 * with a radius that reaches the farthest corner.
 * @param {PointerEvent} event
 */
function setOrigin(event) {
  if (event.pointerType !== 'mouse' || !(event.target instanceof HTMLElement)) return;
  if (!event.target.matches(BUTTONS)) return;

  const button = event.target;
  const rect = button.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));

  button.style.setProperty('--hover-x', `${x}px`);
  button.style.setProperty('--hover-y', `${y}px`);
  button.style.setProperty('--hover-r', `${radius}px`);
}

document.addEventListener('pointerenter', setOrigin, true);
document.addEventListener('pointerleave', setOrigin, true);
document.addEventListener('focusin', (event) => {
  if (
    event.target instanceof HTMLElement &&
    event.target.matches(`:is(${BUTTONS}):focus-visible`)
  ) {
    for (const property of ['--hover-x', '--hover-y', '--hover-r'])
      event.target.style.removeProperty(property);
  }
});
