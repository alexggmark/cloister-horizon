// Creates the PLAN.md §1A metafield and metaobject definitions, and a sample "Field Jacket" with
// every product metafield filled, on the store in .env.public. Safe to run again.
// Needs: npx shopify store auth --store <store> --scopes <SCOPES below>
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

export const SCOPES =
  'read_products,write_products,read_metaobject_definitions,write_metaobject_definitions,' +
  'read_metaobjects,write_metaobjects,read_locations,read_inventory,write_inventory,read_publications,write_publications';

const env = Object.fromEntries(
  readFileSync(new URL('../.env.public', import.meta.url), 'utf8')
    .split('\n')
    .filter((line) => line.includes('='))
    .map((line) => line.split('=').map((part) => part.trim())),
);
const store = process.env.STORE ?? env.store;

/**
 * @param {string} query
 * @param {Record<string, unknown>} [variables]
 */
function gql(query, variables = {}) {
  const args = [
    'shopify',
    'store',
    'execute',
    '-s',
    store,
    '--no-input',
    '-j',
    '--allow-mutations',
  ];
  args.push('-q', query, '-v', JSON.stringify(variables));
  try {
    const stdout = execFileSync('npx', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 16 * 1024 * 1024,
    });
    return JSON.parse(stdout);
  } catch (error) {
    // The CLI prints the data on stdout and progress or error lines (one JSON object each) on stderr.
    const lines = `${error.stderr ?? ''}`
      .split('\n')
      .filter((line) => line.startsWith('{') && !line.includes('"type":"progress"'));
    throw new Error(lines.join('\n') || error.stdout || error.message, { cause: error });
  }
}

/** @param {{ userErrors?: { field?: string[], message: string, code?: string }[] }} payload */
function check(payload, label) {
  const errors = (payload.userErrors ?? []).filter((e) => e.code !== 'TAKEN');
  if (errors.length) throw new Error(`${label}: ${JSON.stringify(errors)}`);
}

const PUBLIC = { storefront: 'PUBLIC_READ' };

// Shopify's standard Color metaobject: option values linked to it get native swatches.
const COLOUR_TYPE = 'shopify--color-pattern';
const COATS_AND_JACKETS = 'gid://shopify/TaxonomyCategory/aa-1-10-2';
const taxonomyValue = (id) => `gid://shopify/TaxonomyValue/${id}`;
const SOLID_PATTERN = taxonomyValue(2874);

/** Name, hex (from the design), Shopify colour family (taxonomy value id). */
const COLOURS = [
  ['Crimson', '#d3142c', 13],
  ['Rose', '#e46aa8', 11],
  ['Chalk', '#ece6df', 3],
  ['Black', '#0d0e10', 1],
];
const richText = (...paragraphs) =>
  JSON.stringify({
    type: 'root',
    children: paragraphs.map((value) => ({
      type: 'paragraph',
      children: [{ type: 'text', value }],
    })),
  });

function metaobjectDefinitions() {
  const { metaobjectDefinitions: existing } = gql(
    '{ metaobjectDefinitions(first: 50) { nodes { id type } } }',
  );
  const ids = Object.fromEntries(existing.nodes.map((node) => [node.type, node.id]));
  const ref = (type) => [{ name: 'metaobject_definition_id', value: ids[type] }];
  const rating = [
    { name: 'scale_min', value: '1.0' },
    { name: 'scale_max', value: '5.0' },
  ];

  /** @type {[string, string, string, object[]][]} type, name, display field, fields */
  const definitions = [
    [
      'size_chart_row',
      'Size chart row',
      'size',
      [
        { key: 'size', name: 'Size', type: 'single_line_text_field', required: true },
        { key: 'values', name: 'Values', type: 'list.single_line_text_field', required: true },
      ],
    ],
    [
      'size_chart',
      'Size chart',
      'name',
      [
        { key: 'name', name: 'Name', type: 'single_line_text_field', required: true },
        {
          key: 'unit',
          name: 'Unit',
          type: 'single_line_text_field',
          required: true,
          validations: [{ name: 'choices', value: JSON.stringify(['cm', 'in']) }],
        },
        { key: 'columns', name: 'Columns', type: 'list.single_line_text_field', required: true },
        {
          key: 'rows',
          name: 'Rows',
          type: 'list.metaobject_reference',
          required: true,
          validations: () => ref('size_chart_row'),
        },
        { key: 'note', name: 'Note', type: 'multi_line_text_field' },
      ],
    ],
    [
      'care_guide',
      'Care guide',
      'name',
      [
        { key: 'name', name: 'Name', type: 'single_line_text_field', required: true },
        { key: 'instructions', name: 'Instructions', type: 'rich_text_field', required: true },
        { key: 'rewax_interval', name: 'Rewax interval', type: 'single_line_text_field' },
      ],
    ],
    [
      'product_feature',
      'Product feature',
      'title',
      [
        { key: 'title', name: 'Title', type: 'single_line_text_field', required: true },
        { key: 'text', name: 'Text', type: 'multi_line_text_field', required: true },
        { key: 'image', name: 'Image', type: 'file_reference' },
      ],
    ],
    [
      'customer_review',
      'Customer review',
      'title',
      [
        { key: 'title', name: 'Title', type: 'single_line_text_field', required: true },
        { key: 'body', name: 'Body', type: 'multi_line_text_field', required: true },
        { key: 'rating', name: 'Rating', type: 'rating', required: true, validations: rating },
        { key: 'author', name: 'Author', type: 'single_line_text_field', required: true },
        { key: 'verified', name: 'Verified buyer', type: 'boolean' },
        { key: 'variant_label', name: 'Variant', type: 'single_line_text_field' },
        { key: 'product', name: 'Product', type: 'product_reference' },
      ],
    ],
    [
      'mega_menu_promo',
      'Mega menu promo',
      'title',
      [
        { key: 'title', name: 'Title', type: 'single_line_text_field', required: true },
        { key: 'text', name: 'Text', type: 'single_line_text_field' },
        { key: 'image', name: 'Image', type: 'file_reference' },
        { key: 'link', name: 'Link', type: 'link', required: true },
        { key: 'menu_item', name: 'Menu item', type: 'single_line_text_field', required: true },
        { key: 'position', name: 'Position', type: 'number_integer' },
      ],
    ],
  ];

  for (const [type, name, displayNameKey, fields] of definitions) {
    if (ids[type]) {
      console.log(`metaobject definition ${type}: exists`);
      continue;
    }
    const fieldDefinitions = fields.map((field) => ({
      ...field,
      validations:
        typeof field.validations === 'function' ? field.validations() : field.validations,
    }));
    const { metaobjectDefinitionCreate: payload } = gql(
      `mutation ($definition: MetaobjectDefinitionCreateInput!) {
        metaobjectDefinitionCreate(definition: $definition) {
          metaobjectDefinition { id type }
          userErrors { field message code }
        }
      }`,
      { definition: { type, name, displayNameKey, access: PUBLIC, fieldDefinitions } },
    );
    check(payload, `metaobject definition ${type}`);
    ids[type] = payload.metaobjectDefinition.id;
    console.log(`metaobject definition ${type}: created`);
  }

  if (ids[COLOUR_TYPE]) {
    console.log(`metaobject definition ${COLOUR_TYPE}: exists`);
  } else {
    const { standardMetaobjectDefinitionEnable: payload } = gql(
      `mutation ($type: String!) {
        standardMetaobjectDefinitionEnable(type: $type) {
          metaobjectDefinition { id }
          userErrors { field message code }
        }
      }`,
      { type: COLOUR_TYPE },
    );
    check(payload, `metaobject definition ${COLOUR_TYPE}`);
    console.log(`metaobject definition ${COLOUR_TYPE}: enabled`);
  }
  return ids;
}

/** @param {Record<string, string>} ids */
function metafieldDefinitions(ids) {
  const ref = (type) => [{ name: 'metaobject_definition_id', value: ids[type] }];
  const definitions = [
    {
      ownerType: 'PRODUCT',
      key: 'highlights',
      name: 'Highlights',
      type: 'list.single_line_text_field',
      validations: [
        { name: 'list.max', value: '5' },
        { name: 'max', value: '80' },
      ],
    },
    {
      ownerType: 'PRODUCT',
      key: 'size_note',
      name: 'Size note',
      type: 'single_line_text_field',
      validations: [{ name: 'max', value: '120' }],
    },
    { ownerType: 'PRODUCT', key: 'fit_note', name: 'Fit note', type: 'multi_line_text_field' },
    {
      ownerType: 'PRODUCT',
      key: 'size_chart',
      name: 'Size chart',
      type: 'metaobject_reference',
      validations: ref('size_chart'),
    },
    { ownerType: 'PRODUCT', key: 'details', name: 'Details', type: 'rich_text_field' },
    { ownerType: 'PRODUCT', key: 'materials', name: 'Materials', type: 'rich_text_field' },
    {
      ownerType: 'PRODUCT',
      key: 'care_guide',
      name: 'Care guide',
      type: 'metaobject_reference',
      validations: ref('care_guide'),
    },
    {
      ownerType: 'PRODUCT',
      key: 'features',
      name: 'Features',
      type: 'list.metaobject_reference',
      validations: [...ref('product_feature'), { name: 'list.max', value: '8' }],
    },
    {
      ownerType: 'PRODUCT',
      key: 'featured_reviews',
      name: 'Featured reviews',
      type: 'list.metaobject_reference',
      validations: [...ref('customer_review'), { name: 'list.max', value: '6' }],
    },
    {
      ownerType: 'PRODUCT',
      key: 'pairs_with',
      name: 'Pairs with',
      type: 'list.product_reference',
      validations: [{ name: 'list.max', value: '8' }],
    },
    {
      ownerType: 'COLLECTION',
      key: 'subheading',
      name: 'Subheading',
      type: 'single_line_text_field',
    },
  ];

  for (const definition of definitions) {
    const { metafieldDefinitionCreate: payload } = gql(
      `mutation ($definition: MetafieldDefinitionInput!) {
        metafieldDefinitionCreate(definition: $definition) {
          createdDefinition { id }
          userErrors { field message code }
        }
      }`,
      { definition: { ...definition, namespace: 'custom', access: PUBLIC } },
    );
    check(payload, `metafield custom.${definition.key}`);
    console.log(
      `metafield custom.${definition.key}: ${payload.createdDefinition ? 'created' : 'exists'}`,
    );
  }

  for (const key of ['rating', 'rating_count']) {
    const { standardMetafieldDefinitionEnable: payload } = gql(
      `mutation ($key: String!) {
        standardMetafieldDefinitionEnable(ownerType: PRODUCT, namespace: "reviews", key: $key) {
          createdDefinition { id }
          userErrors { field message code }
        }
      }`,
      { key },
    );
    check(payload, `metafield reviews.${key}`);
    console.log(`metafield reviews.${key}: ${payload.createdDefinition ? 'enabled' : 'exists'}`);
  }
}

/**
 * @param {string} type
 * @param {string} handle
 * @param {Record<string, string>} fields
 */
function upsert(type, handle, fields) {
  const { metaobjectUpsert: payload } = gql(
    `mutation ($handle: MetaobjectHandleInput!, $metaobject: MetaobjectUpsertInput!) {
      metaobjectUpsert(handle: $handle, metaobject: $metaobject) {
        metaobject { id }
        userErrors { field message code }
      }
    }`,
    {
      handle: { type, handle },
      metaobject: { fields: Object.entries(fields).map(([key, value]) => ({ key, value })) },
    },
  );
  check(payload, `${type} ${handle}`);
  console.log(`${type} ${handle}: saved`);
  return payload.metaobject.id;
}

function sampleMetaobjects() {
  const sizes = [
    ['XS', '104', '70', '62'],
    ['S', '110', '72', '63'],
    ['M', '116', '74', '64'],
    ['L', '122', '76', '65'],
    ['XL', '128', '78', '66'],
    ['XXL', '134', '80', '67'],
  ];
  const rows = sizes.map(([size, ...values]) =>
    upsert('size_chart_row', `outerwear-regular-${size.toLowerCase()}`, {
      size,
      values: JSON.stringify(values),
    }),
  );
  const sizeChart = upsert('size_chart', 'outerwear-regular', {
    name: 'Outerwear — regular fit',
    unit: 'cm',
    columns: JSON.stringify(['Chest', 'Length', 'Sleeve']),
    rows: JSON.stringify(rows),
    note: 'Measure around the fullest part of your chest, under your arms.',
  });

  const careGuide = upsert('care_guide', 'waxed-cotton', {
    name: 'Waxed cotton',
    instructions: richText(
      "Sponge clean with cold water. Don't wash or dry clean: it strips the wax.",
      "Rewax once a year, or send it to us and we'll do it.",
    ),
    rewax_interval: 'Once a year',
  });

  const features = [
    [
      'Waxed cotton',
      'Shrugs off rain and wind, and takes on creases and character the more you wear it.',
    ],
    ['Corduroy collar', 'Soft against your neck, and lined with the same cord inside the cuffs.'],
    ['Brass hardware', 'Press studs and a two-way zip that age to a warm patina, not rust.'],
    ['Four pockets', 'Two bellows chest pockets, two hand-warmers, and a hidden one inside.'],
  ].map(([title, text]) =>
    upsert('product_feature', `field-jacket-${title.toLowerCase().replaceAll(' ', '-')}`, {
      title,
      text,
    }),
  );

  const reviews = [
    [
      'Better every year',
      'Three winters in and it looks better than the day it arrived. The wax has creased in all the right places.',
      'Sam R.',
      'Crimson, M',
    ],
    [
      'Room for a jumper',
      'I sized up after reading the guide, but true to size fits a chunky knit underneath easily.',
      'Priya K.',
      'Rose, S',
    ],
    [
      'They actually fixed it',
      'Tore a pocket on a fence. Sent it back and it came home mended and rewaxed in two weeks, free.',
      'Tom H.',
      'Black, L',
    ],
  ].map(([title, body, author, variant], index) =>
    upsert('customer_review', `field-jacket-review-${index + 1}`, {
      title,
      body,
      author,
      rating: JSON.stringify({ value: '5.0', scale_min: '1.0', scale_max: '5.0' }),
      verified: 'true',
      variant_label: variant,
    }),
  );

  const colours = COLOURS.map(([label, color, family]) =>
    upsert(COLOUR_TYPE, label.toLowerCase(), {
      label,
      color,
      color_taxonomy_reference: JSON.stringify([taxonomyValue(family)]),
      pattern_taxonomy_reference: SOLID_PATTERN,
    }),
  );

  return { sizeChart, careGuide, features, reviews, colours };
}

/** @param {ReturnType<typeof sampleMetaobjects>} refs */
function sampleProduct(refs) {
  // `location` without an id is the shop's primary location, which the Online Store sells from.
  const {
    location,
    publications,
    productByIdentifier: existing,
  } = gql(
    `{
      location { id }
      publications(first: 20) { nodes { id name } }
      productByIdentifier(identifier: { handle: "field-jacket" }) { id }
    }`,
  );
  const locationId = location.id;
  const colours = refs.colours;
  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const metafield = (namespace, key, type, value) => ({ namespace, key, type, value });

  const input = {
    title: 'Field Jacket',
    handle: 'field-jacket',
    status: 'ACTIVE',
    vendor: 'Cloister Horizon',
    productType: 'Outerwear',
    category: COATS_AND_JACKETS,
    tags: ['best-seller'],
    descriptionHtml:
      '<p>Waxed cotton, built to soften with every wear. A four-pocket field jacket with a corduroy collar and brass hardware, made to be rewaxed and repaired for decades.</p>',
    productOptions: [
      {
        name: 'Colour',
        linkedMetafield: { namespace: 'shopify', key: 'color-pattern', values: colours },
      },
      { name: 'Size', values: sizes.map((name) => ({ name })) },
    ],
    variants: colours.flatMap((colour) =>
      sizes.map((size) => ({
        optionValues: [
          { optionName: 'Colour', linkedMetafieldValue: colour },
          { optionName: 'Size', name: size },
        ],
        price: '180.00',
        compareAtPrice: '220.00',
        inventoryPolicy: 'DENY',
        inventoryItem: { tracked: true },
        inventoryQuantities: [{ locationId, name: 'available', quantity: size === 'XXL' ? 0 : 10 }],
      })),
    ),
    metafields: [
      metafield(
        'custom',
        'highlights',
        'list.single_line_text_field',
        JSON.stringify([
          'Waxed British cotton, rain and wind resistant',
          'Corduroy collar and cuff linings',
          'Solid brass studs and two-way zip',
        ]),
      ),
      metafield(
        'custom',
        'size_note',
        'single_line_text_field',
        'Fits true to size, with room for a knit underneath. XXL is sold out.',
      ),
      metafield(
        'custom',
        'fit_note',
        'multi_line_text_field',
        'Regular fit, hip length. Our model is 183cm and wears a Medium. Between sizes? Size down for a closer fit.',
      ),
      metafield('custom', 'size_chart', 'metaobject_reference', refs.sizeChart),
      metafield(
        'custom',
        'details',
        'rich_text_field',
        richText(
          '8oz waxed cotton, rewaxable',
          'Four bellows pockets with brass press studs',
          'Two-way brass zip',
          'Regular fit, hip length',
        ),
      ),
      metafield(
        'custom',
        'materials',
        'rich_text_field',
        richText('Outer: 100% organic cotton, waxed in Scotland. Lining: 100% cotton check.'),
      ),
      metafield('custom', 'care_guide', 'metaobject_reference', refs.careGuide),
      metafield('custom', 'features', 'list.metaobject_reference', JSON.stringify(refs.features)),
      metafield(
        'custom',
        'featured_reviews',
        'list.metaobject_reference',
        JSON.stringify(refs.reviews),
      ),
      metafield(
        'reviews',
        'rating',
        'rating',
        JSON.stringify({ value: '4.9', scale_min: '1.0', scale_max: '5.0' }),
      ),
      metafield('reviews', 'rating_count', 'number_integer', '214'),
    ],
  };
  const selection = 'product { id options { id name optionValues { id linkedMetafieldValue } } }';
  let payload;
  if (existing) {
    // Once the colour option is linked, productSet refuses to run (it would drop the linked
    // metafield), so update the product's fields and metafields only; variants and stock stay.
    const product = { ...input, id: existing.id };
    delete product.productOptions;
    delete product.variants;
    ({ productUpdate: payload } = gql(
      `mutation ($product: ProductUpdateInput!) {
        productUpdate(product: $product) { ${selection} userErrors { field message } }
      }`,
      { product },
    ));
  } else {
    ({ productSet: payload } = gql(
      `mutation ($input: ProductSetInput!) {
        productSet(input: $input, identifier: { handle: "field-jacket" }, synchronous: true) {
          ${selection}
          userErrors { field message code }
        }
      }`,
      { input },
    ));
  }
  check(payload, 'product field-jacket');
  const productId = payload.product.id;
  console.log(`product field-jacket: saved (${productId})`);

  // productSet links the colours but leaves the option values without a swatch; re-linking each
  // value with productOptionUpdate copies the metaobject's colour onto it.
  const colourOption = payload.product.options.find((option) => option.name === 'Colour');
  const { productOptionUpdate: relinked } = gql(
    `mutation ($productId: ID!, $option: OptionUpdateInput!, $values: [OptionValueUpdateInput!]) {
      productOptionUpdate(productId: $productId, option: $option, optionValuesToUpdate: $values) {
        userErrors { field message code }
      }
    }`,
    {
      productId,
      option: { id: colourOption.id },
      values: colourOption.optionValues.map(({ id, linkedMetafieldValue }) => ({
        id,
        linkedMetafieldValue,
      })),
    },
  );
  check(relinked, 'colour swatches');
  console.log('product field-jacket: colour swatches set');

  const onlineStore = publications.nodes.find((node) => node.name === 'Online Store');
  if (onlineStore) {
    const { publishablePublish: published } = gql(
      `mutation ($id: ID!, $input: [PublicationInput!]!) {
        publishablePublish(id: $id, input: $input) { userErrors { field message } }
      }`,
      { id: productId, input: [{ publicationId: onlineStore.id }] },
    );
    check(published, 'publish field-jacket');
    console.log('product field-jacket: published to Online Store');
  }
}

const ids = metaobjectDefinitions();
metafieldDefinitions(ids);
sampleProduct(sampleMetaobjects());
console.log(`Done: https://${store}/products/field-jacket`);
