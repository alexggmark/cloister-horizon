/**
 * @typedef {{ sections: Record<string, string>, item_count?: number }} CartResponse
 */

/**
 * @param {string} url
 * @param {FormData | Record<string, unknown>} body
 * @param {string[]} sections - Section ids to render in the same request.
 * @returns {Promise<CartResponse>}
 */
async function post(url, body, sections) {
  const isForm = body instanceof FormData;
  if (isForm) {
    body.set('sections', sections.join(','));
    body.set('sections_url', location.pathname);
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: isForm
      ? { Accept: 'application/json' }
      : { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: isForm ? body : JSON.stringify({ ...body, sections, sections_url: location.pathname }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.description || data.message || response.statusText);
  return data;
}

/**
 * @param {FormData} formData - A product form's data (`id`, `quantity`, properties).
 * @param {string[]} sections
 */
export function addToCart(formData, sections) {
  return post(`${Theme.routes.cart_add_url}.js`, formData, sections);
}

/**
 * @param {string} key - The line item key.
 * @param {number} quantity - 0 removes the line.
 * @param {string[]} sections
 */
export function changeLine(key, quantity, sections) {
  return post(`${Theme.routes.cart_change_url}.js`, { id: key, quantity }, sections);
}
