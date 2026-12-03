// Sets up a development store (the one in .env.public): the PLAN.md §1A metafield and metaobject
// definitions, the design's colours, gradient images, its 14 sample products (the Field Jacket with
// every metafield filled), category collections, pages, menus and mega menu promos. Safe to run again.
// Needs: npx shopify store auth --store <store> --scopes <SCOPES below>
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

export const SCOPES =
  'read_products,write_products,read_metaobject_definitions,write_metaobject_definitions,' +
  'read_metaobjects,write_metaobjects,read_locations,read_inventory,write_inventory,read_publications,write_publications,' +
  'read_files,write_files,read_online_store_navigation,write_online_store_navigation,' +
  'read_online_store_pages,write_online_store_pages';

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

  const colours = Object.fromEntries(
    COLOURS.map(([label, color, family]) => [
      label,
      upsert(COLOUR_TYPE, label.toLowerCase(), {
        label,
        color,
        color_taxonomy_reference: JSON.stringify([taxonomyValue(family)]),
        pattern_taxonomy_reference: SOLID_PATTERN,
      }),
    ]),
  );

  return { sizeChart, careGuide, features, reviews, colours };
}

const IMAGE_DIR = new URL('../design/images/gradient-backgrounds/web/', import.meta.url);
const IMAGE_NUMBERS = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const LOGO_PATH = new URL('../design/images/cloister-gothic-white.svg', import.meta.url);
const VIEWS = ['front', 'back', 'detail', 'worn'];
const OUTERWEAR_TYPES = ['Jackets', 'Coats', 'Overshirts', 'Gilets', 'Raincoats'];
const CATEGORIES = {
  coats: COATS_AND_JACKETS,
  vests: 'gid://shopify/TaxonomyCategory/aa-1-10-6',
  sweaters: 'gid://shopify/TaxonomyCategory/aa-1-13-12',
  tees: 'gid://shopify/TaxonomyCategory/aa-1-13-8',
  totes: 'gid://shopify/TaxonomyCategory/lb-13',
};

/**
 * The design's products (collections2.html, index11.html): title, type, category, colours, sizes,
 * price, compare-at price, tags, first image (the one the design shows), description.
 */
const PRODUCTS = [
  [
    'Field Jacket',
    'Jackets',
    'coats',
    ['Crimson', 'Rose', 'Chalk', 'Black'],
    ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    180,
    220,
    ['best-seller'],
    11,
    'Waxed cotton, built to soften with every wear. A four-pocket field jacket with a corduroy collar and brass hardware, made to be rewaxed and repaired for decades.',
  ],
  [
    'Wool Overcoat',
    'Coats',
    'coats',
    ['Black', 'Chalk'],
    ['S', 'M', 'L', 'XL', 'XXL'],
    260,
    null,
    [],
    12,
    'A single-breasted overcoat in heavy Shetland wool, long enough to cover a jacket and cut to sit easily over a knit.',
  ],
  [
    'Chore Coat',
    'Jackets',
    'coats',
    ['Chalk', 'Crimson'],
    ['XS', 'S', 'M', 'L'],
    145,
    175,
    [],
    13,
    'A French-style work jacket in washed cotton drill, with three patch pockets and corozo buttons.',
  ],
  [
    'Wool Overshirt',
    'Overshirts',
    'coats',
    ['Crimson', 'Black'],
    ['S', 'M', 'L', 'XL'],
    120,
    null,
    [],
    14,
    'Brushed wool flannel with two flap pockets. Wear it as a shirt in autumn and a light jacket in spring.',
  ],
  [
    'Quilted Gilet',
    'Gilets',
    'vests',
    ['Black', 'Rose'],
    ['XS', 'S', 'M', 'L', 'XL'],
    95,
    null,
    [],
    15,
    'Diamond-quilted and lightly padded, with a cord collar. Layers under a coat or over a knit.',
  ],
  [
    'Wax Parka',
    'Coats',
    'coats',
    ['Black'],
    ['M', 'L', 'XL', 'XXL'],
    240,
    null,
    ['new'],
    16,
    'Our heaviest waxed cotton, cut long with a storm hood, a two-way zip and a tartan lining.',
  ],
  [
    'Rain Shell',
    'Raincoats',
    'coats',
    ['Rose', 'Chalk', 'Black'],
    ['XS', 'S', 'M', 'L'],
    130,
    null,
    ['new'],
    17,
    'A seam-sealed shell that packs into its own pocket. Fully waterproof, and light enough to forget about.',
  ],
  [
    'Cord Overshirt',
    'Overshirts',
    'coats',
    ['Chalk', 'Crimson'],
    ['S', 'M', 'L', 'XL'],
    110,
    null,
    [],
    18,
    'Eight-wale corduroy with a soft, broken-in hand. Two chest pockets and a curved hem.',
  ],
  [
    'Fleece Gilet',
    'Gilets',
    'vests',
    ['Rose', 'Chalk'],
    ['XS', 'S', 'M', 'L', 'XL'],
    75,
    95,
    [],
    20,
    'Recycled pile fleece with a nylon yoke and a zipped chest pocket.',
  ],
  [
    'Duffle Coat',
    'Coats',
    'coats',
    ['Chalk', 'Black'],
    ['M', 'L', 'XL'],
    280,
    null,
    [],
    11,
    'Double-faced wool with horn toggles, a deep hood and bound seams throughout.',
  ],
  [
    'Packable Raincoat',
    'Raincoats',
    'coats',
    ['Black', 'Rose'],
    ['S', 'M', 'L', 'XL', 'XXL'],
    90,
    null,
    [],
    12,
    'A lightweight raincoat that folds into its own hood. Taped seams and a two-way zip.',
  ],
  [
    'Merino Crew',
    'Knitwear',
    'sweaters',
    ['Chalk', 'Black', 'Crimson'],
    ['XS', 'S', 'M', 'L', 'XL'],
    95,
    null,
    [],
    12,
    'Fine-gauge extra-fine merino. Warm without bulk, and soft enough to wear next to the skin.',
  ],
  [
    'Heavyweight Tee',
    'Essentials',
    'tees',
    ['Chalk', 'Black', 'Rose'],
    ['XS', 'S', 'M', 'L', 'XL'],
    40,
    null,
    [],
    16,
    'A 300gsm organic cotton tee with a boxy cut and a ribbed collar that holds its shape.',
  ],
  [
    'Canvas Tote',
    'Accessories',
    'totes',
    ['Chalk'],
    null,
    35,
    null,
    [],
    20,
    'Heavy cotton canvas with leather handles and an inside pocket. Big enough for a laptop.',
  ],
];

const handleize = (title) => title.toLowerCase().replaceAll(' ', '-');
const imagesFor = (first, count) => {
  const start = IMAGE_NUMBERS.indexOf(first);
  return [0, 3, 5, 7]
    .slice(0, count)
    .map((step) => IMAGE_NUMBERS[(start + step) % IMAGE_NUMBERS.length]);
};

/** Uploads each gradient image to Files once (reused on later runs): number → CDN URL and file id. */
/**
 * Uploads an image to Files once (matched by filename) and waits until Shopify has processed it.
 * @param {URL} path
 * @param {string} filename
 * @param {string} mimeType
 * @returns {Promise<{ url: string, id: string }>}
 */
async function uploadImage(path, filename, mimeType) {
  const { files } = gql(
    `query ($q: String!) {
      files(first: 1, query: $q) { nodes { id ... on MediaImage { image { url } } } }
    }`,
    { q: `filename:${filename}` },
  );
  if (files.nodes[0]?.image?.url) {
    console.log(`image ${filename}: exists`);
    return { url: files.nodes[0].image.url, id: files.nodes[0].id };
  }

  const bytes = readFileSync(path);
  const { stagedUploadsCreate: staged } = gql(
    `mutation ($input: [StagedUploadInput!]!) {
      stagedUploadsCreate(input: $input) {
        stagedTargets { url resourceUrl parameters { name value } }
        userErrors { field message }
      }
    }`,
    {
      input: [
        {
          filename,
          mimeType,
          resource: 'IMAGE',
          httpMethod: 'POST',
          fileSize: String(bytes.length),
        },
      ],
    },
  );
  check(staged, `upload ${filename}`);
  const target = staged.stagedTargets[0];
  const form = new FormData();
  for (const { name, value } of target.parameters) form.append(name, value);
  form.append('file', new Blob([bytes], { type: mimeType }), filename);
  const response = await fetch(target.url, { method: 'POST', body: form });
  if (!response.ok) throw new Error(`upload ${filename}: HTTP ${response.status}`);

  const { fileCreate: created } = gql(
    `mutation ($files: [FileCreateInput!]!) {
      fileCreate(files: $files) { files { id } userErrors { field message code } }
    }`,
    { files: [{ originalSource: target.resourceUrl, contentType: 'IMAGE', filename }] },
  );
  check(created, `file ${filename}`);
  const id = created.files[0].id;
  for (let attempt = 0; attempt < 30; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const { node } = gql(
      `query ($id: ID!) { node(id: $id) { ... on MediaImage { fileStatus image { url } } } }`,
      { id },
    );
    if (node.fileStatus === 'FAILED') throw new Error(`file ${filename}: processing failed`);
    if (node.image?.url) {
      console.log(`image ${filename}: uploaded`);
      return { url: node.image.url, id };
    }
  }
  throw new Error(`file ${filename}: not ready after 60s`);
}

async function uploadImages() {
  const urls = {};
  const fileIds = {};
  for (const number of IMAGE_NUMBERS) {
    const filename = `cloister-gradient-${number}.jpg`;
    const { url, id } = await uploadImage(
      new URL(`${number}.jpg`, IMAGE_DIR),
      filename,
      'image/jpeg',
    );
    urls[number] = url;
    fileIds[number] = id;
  }
  // The header logo; config/settings_data.json points the Logo setting at it.
  await uploadImage(LOGO_PATH, 'cloister-gothic-white.svg', 'image/svg+xml');
  return { urls, fileIds };
}

/** @param {ReturnType<typeof sampleMetaobjects>} refs */
function fieldJacketMetafields(refs) {
  const metafield = (namespace, key, type, value) => ({ namespace, key, type, value });
  return [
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
  ];
}

/**
 * @param {(typeof PRODUCTS)[number]} spec
 * @param {{ refs: ReturnType<typeof sampleMetaobjects>, images: Record<number, string>, locationId: string, publicationId?: string }} context
 */
function saveProduct(spec, { refs, images, locationId, publicationId }) {
  const [title, type, category, colourNames, sizes, price, compareAt, tags, firstImage, text] =
    spec;
  const handle = handleize(title);
  const colourIds = colourNames.map((name) => refs.colours[name]);
  const { productByIdentifier: existing } = gql(
    `query ($handle: String!) {
      productByIdentifier(identifier: { handle: $handle }) { id mediaCount { count } }
    }`,
    { handle },
  );

  // A filename of its own per product: with the same source URL, Shopify would reuse one file
  // across products, and the last product's alt text would win.
  const media = imagesFor(firstImage, sizes ? 4 : 3).map((number, index) => ({
    originalSource: images[number],
    alt: `${title}, ${VIEWS[index]}`,
    contentType: 'IMAGE',
    filename: `${handle}-${index + 1}.jpg`,
  }));
  const fields = {
    title,
    handle,
    status: 'ACTIVE',
    vendor: 'Cloister Horizon',
    productType: type,
    category: CATEGORIES[category],
    tags,
    descriptionHtml: `<p>${text}</p>`,
    metafields: handle === 'field-jacket' ? fieldJacketMetafields(refs) : [],
  };
  const selection = 'product { id options { id name optionValues { id linkedMetafieldValue } } }';

  let payload;
  if (existing) {
    // Once the colour option is linked, productSet refuses to run (it would drop the linked
    // metafield), so update fields and metafields only; variants and stock stay as they are.
    const needsMedia = existing.mediaCount.count === 0;
    ({ productUpdate: payload } = gql(
      `mutation ($product: ProductUpdateInput!, $media: [CreateMediaInput!]) {
        productUpdate(product: $product, media: $media) { ${selection} userErrors { field message } }
      }`,
      {
        product: { ...fields, id: existing.id },
        media: needsMedia
          ? media.map(({ originalSource, alt, filename }) => ({
              originalSource: `${originalSource}&copy=${filename}`,
              alt,
              mediaContentType: 'IMAGE',
            }))
          : null,
      },
    ));
  } else {
    const options = [
      {
        name: 'Colour',
        linkedMetafield: { namespace: 'shopify', key: 'color-pattern', values: colourIds },
      },
    ];
    if (sizes) options.push({ name: 'Size', values: sizes.map((name) => ({ name })) });
    const variants = colourIds.flatMap((colour) =>
      (sizes ?? [null]).map((size) => ({
        optionValues: [
          { optionName: 'Colour', linkedMetafieldValue: colour },
          ...(size ? [{ optionName: 'Size', name: size }] : []),
        ],
        price: price.toFixed(2),
        compareAtPrice: compareAt ? compareAt.toFixed(2) : null,
        inventoryPolicy: 'DENY',
        inventoryItem: { tracked: true },
        // The Field Jacket's XXL is sold out in every colour, as in the design.
        inventoryQuantities: [
          {
            locationId,
            name: 'available',
            quantity: handle === 'field-jacket' && size === 'XXL' ? 0 : 10,
          },
        ],
      })),
    );
    ({ productSet: payload } = gql(
      `mutation ($input: ProductSetInput!, $handle: String!) {
        productSet(input: $input, identifier: { handle: $handle }, synchronous: true) {
          ${selection}
          userErrors { field message code }
        }
      }`,
      { input: { ...fields, productOptions: options, variants, files: media }, handle },
    ));
  }
  check(payload, `product ${handle}`);
  const productId = payload.product.id;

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
  check(relinked, `colour swatches ${handle}`);

  if (publicationId) publish(productId, publicationId, handle);
  console.log(`product ${handle}: ${existing ? 'updated' : 'created'}`);
}

/**
 * @param {string} id
 * @param {string} publicationId
 * @param {string} label
 */
function publish(id, publicationId, label) {
  const { publishablePublish: published } = gql(
    `mutation ($id: ID!, $input: [PublicationInput!]!) {
      publishablePublish(id: $id, input: $input) { userErrors { field message } }
    }`,
    { id, input: [{ publicationId }] },
  );
  check(published, `publish ${label}`);
}

const typeCondition = (...values) => ({
  productType: { relation: 'EQUALS', matchType: 'ANY', values },
});
const tagCondition = (tag) => ({
  productTag: { relation: 'TAGGED_WITH', matchType: 'ANY', values: [tag] },
});

/** Handle, title, image, description, inclusion condition (smart collections fill themselves). */
const COLLECTIONS = [
  [
    'new-in',
    'New in',
    17,
    'This week’s drop: new pieces, made to be worn for years.',
    tagCondition('new'),
  ],
  [
    'outerwear',
    'Outerwear',
    19,
    'Waxed jackets, wool coats and weatherproof shells, cut for layering and backed by free repairs for life.',
    typeCondition(...OUTERWEAR_TYPES),
  ],
  [
    'knitwear',
    'Knitwear',
    12,
    'Merino, lambswool and undyed wool, knitted to last.',
    typeCondition('Knitwear'),
  ],
  [
    'shirts-tees',
    'Shirts & tees',
    16,
    'Heavyweight tees and everyday shirts in organic cotton.',
    typeCondition('Essentials'),
  ],
  [
    'trousers',
    'Trousers',
    14,
    'Chinos, work trousers and cords, with free hemming.',
    typeCondition('Trousers'),
  ],
  [
    'accessories',
    'Accessories',
    20,
    'Bags, hats, scarves and everything to look after them.',
    typeCondition('Accessories'),
  ],
  [
    'sale',
    'Sale',
    13,
    'Last chance on past-season pieces.',
    { variantCompareAtPrice: { relation: 'IS_SET' } },
  ],
  [
    'bestsellers',
    'Bestsellers',
    11,
    'The pieces our customers come back for.',
    tagCondition('best-seller'),
  ],
];

/**
 * @param {(typeof COLLECTIONS)[number]} spec
 * @param {Record<number, string>} images
 * @param {string} [publicationId]
 * @returns {string} The collection's id.
 */
function saveCollection([handle, title, image, text, condition], images, publicationId) {
  const { collectionByIdentifier: existing } = gql(
    'query ($handle: String!) { collectionByIdentifier(identifier: { handle: $handle }) { id } }',
    { handle },
  );
  if (existing) {
    console.log(`collection ${handle}: exists`);
    return existing.id;
  }
  const { collectionCreate: payload } = gql(
    `mutation ($collection: CollectionCreateInput!) {
      collectionCreate(collection: $collection) { collection { id } userErrors { field message } }
    }`,
    {
      collection: {
        title,
        handle,
        descriptionHtml: `<p>${text}</p>`,
        image: { src: images[image], altText: '' },
        sources: [{ source: { title, inclusion: { matchType: 'ALL', conditions: [condition] } } }],
      },
    },
  );
  check(payload, `collection ${handle}`);
  if (publicationId) publish(payload.collection.id, publicationId, handle);
  console.log(`collection ${handle}: created`);
  return payload.collection.id;
}

/** Handle, title, body: the pages the menus and product accordion link to. */
const PAGES = [
  [
    'about',
    'About',
    'We make outerwear and knitwear to be worn for decades, and we repair it for free for as long as you own it.',
  ],
  [
    'repairs',
    'Repairs',
    'Torn, worn through or missing a stud? Send it back and we’ll fix it for free, for as long as you own it. We’ll rewax waxed cotton once a year, on us.',
  ],
  [
    'delivery-returns',
    'Delivery & returns',
    'Free UK delivery on orders over £100, otherwise £5. Dispatched within 1–2 working days. International delivery from £15. Return unworn items within 30 days for a full refund.',
  ],
  ['stockists', 'Stockists', 'Find our pieces in independent shops across the UK and Europe.'],
];

/** @returns {Record<string, string>} Page handle → id, including pages that already existed. */
function savePages() {
  const { pages } = gql('{ pages(first: 100) { nodes { id handle } } }');
  const ids = Object.fromEntries(pages.nodes.map((page) => [page.handle, page.id]));
  for (const [handle, title, text] of PAGES) {
    if (ids[handle]) {
      console.log(`page ${handle}: exists`);
      continue;
    }
    const { pageCreate: payload } = gql(
      `mutation ($page: PageCreateInput!) {
        pageCreate(page: $page) { page { id } userErrors { field message code } }
      }`,
      { page: { title, handle, body: `<p>${text}</p>`, isPublished: true } },
    );
    check(payload, `page ${handle}`);
    ids[handle] = payload.page.id;
    console.log(`page ${handle}: created`);
  }
  return ids;
}

/**
 * The design's menus (index11.html). Each mega menu category holds its "Shop by type" and
 * "Featured" links as one list of 12; links with no page of their own go to the category.
 * @param {{ collections: Record<string, string>, pages: Record<string, string>, products: Record<string, string>, blog: string }} to
 */
function menus(to) {
  const collection = (handle) => ({ type: 'COLLECTION', resourceId: to.collections[handle] });
  const page = (handle) => ({ type: 'PAGE', resourceId: to.pages[handle] });
  const product = (handle) => ({ type: 'PRODUCT', resourceId: to.products[handle] });
  const url = (address) => ({ type: 'HTTP', url: address });
  const sizeGuide = url('/products/field-jacket#SizeChart');
  /**
   * @param {string} title
   * @param {object} target
   * @param {(string | [string, object] | object)[]} [items] - Plain titles link to this item's target.
   */
  const item = (title, target, items) => ({
    title,
    ...target,
    ...(items && {
      items: items.map((child) =>
        typeof child === 'string'
          ? { title: child, ...target }
          : Array.isArray(child)
            ? item(child[0], child[1])
            : child,
      ),
    }),
  });

  const shop = [
    item('New in', collection('new-in'), [
      'All new arrivals',
      ['Outerwear', collection('outerwear')],
      ['Knitwear', collection('knitwear')],
      ['Shirts & tees', collection('shirts-tees')],
      ['Trousers', collection('trousers')],
      ['Accessories', collection('accessories')],
      "This week's drop",
      'Back in stock',
      ['The winter edit', collection('outerwear')],
      ['Bestsellers', collection('bestsellers')],
      ['Gift guide', collection('accessories')],
      'Coming soon',
    ]),
    item('Outerwear', collection('outerwear'), [
      'Field jackets',
      'Overshirts',
      'Parkas',
      'Gilets',
      'Raincoats',
      'Chore coats',
      ['The Field Jacket', product('field-jacket')],
      'Waxed cotton',
      'Wool coats',
      ['Rewax service', page('repairs')],
      ['Care guide', page('repairs')],
      ['Size guide', sizeGuide],
    ]),
    item('Knitwear', collection('knitwear'), [
      'Crew necks',
      'Roll necks',
      'Cardigans',
      'Zip necks',
      'Knitted vests',
      'Hats & scarves',
      ['The Merino Crew', product('merino-crew')],
      'Lambswool',
      'Fisherman knits',
      'Undyed wool',
      'Knit care',
      ['Size guide', sizeGuide],
    ]),
    item('Shirts & tees', collection('shirts-tees'), [
      'Heavyweight tees',
      'Long-sleeve tees',
      'Oxford shirts',
      'Flannel shirts',
      'Polos',
      'Sweatshirts',
      ['The Heavyweight Tee', product('heavyweight-tee')],
      'Tee 3-packs',
      'Organic cotton',
      'Garment-dyed',
      'Fit guide',
      ['Size guide', sizeGuide],
    ]),
    item('Trousers', collection('trousers'), [
      'Chinos',
      'Work trousers',
      'Jeans',
      'Cords',
      'Shorts',
      'Joggers',
      'Tapered fit',
      'Relaxed fit',
      'Selvedge denim',
      'Free hemming',
      'Fit guide',
      ['Size guide', sizeGuide],
    ]),
    item('Accessories', collection('accessories'), [
      'Bags & totes',
      'Hats',
      'Scarves',
      'Socks',
      'Belts',
      'Wax & care',
      ['The Canvas Tote', product('canvas-tote')],
      ['Gift cards', product('gift-card')],
      'Gift guide',
      'Under £50',
      'Care kits',
      'Bundles',
    ]),
    item('Sale', collection('sale'), [
      ['Outerwear', collection('outerwear')],
      ['Knitwear', collection('knitwear')],
      ['Shirts & tees', collection('shirts-tees')],
      ['Trousers', collection('trousers')],
      ['Accessories', collection('accessories')],
      'All sale',
      'Last chance',
      'Final sizes',
      'Under £50',
      'Seconds',
      'Ex-sample',
      ['Sale terms', page('delivery-returns')],
    ]),
  ];

  return {
    'main-menu': [
      'Main menu',
      [
        item('Shop', { type: 'CATALOG' }, shop),
        item('Collections', { type: 'COLLECTIONS' }),
        item('Journal', { type: 'BLOG', resourceId: to.blog }),
        item('About', page('about')),
      ],
    ],
    'footer-shop': [
      'Shop',
      [
        item('New in', collection('new-in')),
        item('Bestsellers', collection('bestsellers')),
        item('Collections', { type: 'COLLECTIONS' }),
        item('Sale', collection('sale')),
      ],
    ],
    'footer-help': [
      'Help',
      [
        item('Shipping', page('delivery-returns')),
        item('Returns', page('delivery-returns')),
        item('Size guide', sizeGuide),
        item('Contact', page('contact')),
      ],
    ],
    'footer-company': [
      'Company',
      [
        item('About', page('about')),
        item('Journal', { type: 'BLOG', resourceId: to.blog }),
        item('Stockists', page('stockists')),
        item('Instagram', url('https://www.instagram.com/')),
      ],
    ],
    'collection-links': [
      'Collection links',
      [
        item('Shop all', { type: 'CATALOG' }),
        item('New in', collection('new-in')),
        item('Bestsellers', collection('bestsellers')),
        item('Sale', collection('sale')),
      ],
    ],
    'footer-legal': [
      'Legal',
      [
        item('Privacy', url('/policies/privacy-policy')),
        item('Terms', url('/policies/terms-of-service')),
      ],
    ],
  };
}

/** Creates each menu, or replaces the items of one that exists (main-menu is Shopify's default). */
function saveMenus(definitions) {
  const { menus: existing } = gql('{ menus(first: 50) { nodes { id handle } } }');
  const ids = Object.fromEntries(existing.nodes.map((menu) => [menu.handle, menu.id]));
  for (const [handle, [title, items]] of Object.entries(definitions)) {
    if (ids[handle]) {
      const { menuUpdate: payload } = gql(
        `mutation ($id: ID!, $title: String!, $handle: String, $items: [MenuItemUpdateInput!]!) {
          menuUpdate(id: $id, title: $title, handle: $handle, items: $items) {
            menu { id }
            userErrors { field message code }
          }
        }`,
        { id: ids[handle], title, handle, items },
      );
      check(payload, `menu ${handle}`);
      console.log(`menu ${handle}: updated`);
    } else {
      const { menuCreate: payload } = gql(
        `mutation ($title: String!, $handle: String!, $items: [MenuItemCreateInput!]!) {
          menuCreate(title: $title, handle: $handle, items: $items) {
            menu { id }
            userErrors { field message code }
          }
        }`,
        { title, handle, items },
      );
      check(payload, `menu ${handle}`);
      console.log(`menu ${handle}: created`);
    }
  }
}

/**
 * The design's two promo cards in the Shop mega menu.
 * @param {Record<number, string>} fileIds
 */
function megaMenuPromos(fileIds) {
  const promos = [
    [
      'winter-edit',
      'The winter edit',
      'Waxed jackets, wool coats and heavy knits.',
      15,
      '/collections/outerwear',
      1,
    ],
    [
      'repairs-for-life',
      'Repairs for life',
      'Send it back and we’ll fix it, free.',
      19,
      '/pages/repairs',
      2,
    ],
  ];
  for (const [handle, title, text, image, address, position] of promos) {
    upsert('mega_menu_promo', handle, {
      title,
      text,
      image: fileIds[image],
      // Link fields only accept absolute URLs.
      link: JSON.stringify({ text: title, url: `https://${store}${address}` }),
      menu_item: 'Shop',
      position: String(position),
    });
  }
}

/** Handle, title, tag, date, gradient image, summary, body: the homepage journal's three posts. */
const ARTICLES = [
  {
    handle: 'how-to-rewax-a-jacket',
    title: 'How to rewax a jacket',
    tag: 'Care',
    date: '2026-11-28',
    image: 14,
    summary: 'Twenty minutes, one tin of wax, and another five years of wear.',
    body: `<p>Waxed cotton keeps out the rain because every thread is coated. Over a year of wear, the wax creases, rubs thin at the elbows and cuffs, and slowly washes out. When the fabric looks pale and dry, or water darkens it instead of beading, it's time to rewax.</p>
<p>It takes about twenty minutes, and it's the single best thing you can do to make a jacket last.</p>
<h2>What you'll need</h2>
<ul>
<li>A tin of fabric wax (one tin does two or three jackets)</li>
<li>A soft cloth or an old sponge</li>
<li>A bowl of hot water to warm the tin</li>
<li>A hairdryer, for working wax into seams</li>
<li>Somewhere warm to hang the jacket overnight</li>
</ul>
<h2>Step by step</h2>
<ol>
<li><strong>Clean it first.</strong> Brush off dried mud and wipe the jacket with a cold, damp cloth. Never use soap or a washing machine: both strip the wax.</li>
<li><strong>Warm the wax.</strong> Stand the open tin in hot water for ten minutes until the wax is soft, like butter left out on a warm day.</li>
<li><strong>Work it in.</strong> Rub the wax into the cotton in small circles, one panel at a time. Thin, even coats are better than thick ones.</li>
<li><strong>Do the seams.</strong> Go over the seams, collar and pocket edges with the hairdryer so the wax sinks in where water gets through first.</li>
<li><strong>Let it dry.</strong> Hang the jacket somewhere warm overnight, away from direct heat. It'll feel slightly tacky for a day or two.</li>
</ol>
<h2>How often</h2>
<p>Once a year is right for most people. If you wear it every day through a wet winter, or work outdoors in it, rewax in spring and autumn.</p>
<blockquote>The creases and darker patches are part of it. A well-worn waxed jacket should look like it has been somewhere.</blockquote>
<h2>Or let us do it</h2>
<p>Every jacket we make can come back to us for a free rewax, for as long as you own it. Bring it to the London shop or send it to the workshop, and we'll clean, rewax and check the stitching before it comes home.</p>`,
  },
  {
    handle: 'a-week-in-the-porto-workshop',
    title: 'A week in the Porto workshop',
    tag: 'Makers',
    date: '2026-11-14',
    image: 17,
    summary: 'Meet the team that sews every one of our shirts.',
    body: `<p>Six people, two floors and a lot of coffee. We spent a week with the family that makes every one of our shirts, in a converted textile warehouse twenty minutes from the centre of Porto.</p>
<h2>Small batches, by hand</h2>
<p>The workshop was started by Ana's grandmother in 1974. It still works the way it did then: each shirt is cut, sewn and finished by the same small team, in batches of forty or fifty at a time.</p>
<p>That pace is the point. It means the team can stop a batch when something isn't right, and it means we only make what we expect to sell.</p>
<h2>What makes a shirt last</h2>
<ul>
<li>Single-needle seams, sewn at twelve stitches per inch</li>
<li>Collars cut and pressed by hand, with a softer interlining</li>
<li>Corozo buttons, sewn with a shank so they don't pull loose</li>
<li>Extra fabric left in every seam, so the shirt can be let out or repaired</li>
</ul>
<blockquote>We don't make many shirts. We make shirts that people keep for ten years. — Ana, workshop owner</blockquote>
<h2>The people</h2>
<p>Ana runs the cutting table. Her brother Rui sets up the machines and does every collar. Marta, Inês and Sofia sew, and Paulo presses, checks and packs every piece before it leaves.</p>
<p>Between them, they have more than a hundred years of experience. Every shirt you buy from us has passed through each of their hands.</p>
<h2>Visiting</h2>
<p>We go back four times a year to plan new fabrics and check the first pieces of each batch. If you're ever in Porto, ask us: the workshop opens its doors on the first Saturday of every month.</p>`,
  },
  {
    handle: 'repairs-now-in-store',
    title: 'Repairs, now in-store',
    tag: 'News',
    date: '2026-11-02',
    image: 19,
    summary: 'Bring anything we’ve made to our London shop and we’ll fix it while you wait.',
    body: `<p>Our London shop now has a repair bench. Bring in anything we've made, however old, and we'll fix it, usually while you wait. Repairs are free, for as long as you own the piece.</p>
<h2>What we can fix</h2>
<ul>
<li>Broken zips and lost buttons</li>
<li>Torn pockets, seams and linings</li>
<li>Worn cuffs and collars</li>
<li>Small rips and holes in the main fabric</li>
<li>Rewaxing for waxed cotton jackets</li>
</ul>
<p>Bigger jobs, like replacing a whole panel or a lining, still go to the workshop. We'll tell you how long it will take before we start, and post it back to you for free.</p>
<h2>How it works</h2>
<ol>
<li>Bring the piece to the shop. There's no need to book.</li>
<li>We'll look it over with you and agree what to fix.</li>
<li>Most repairs take under an hour. Have a coffee next door, or come back later.</li>
</ol>
<h2>Why we do it</h2>
<p>The most sustainable jacket is the one you already own. A repair keeps it out of landfill and saves the water, energy and transport that go into a new one.</p>
<blockquote>Rips, broken zips, worn cuffs: send it back and we'll fix it, free, for life.</blockquote>
<p>The repair bench is open Tuesday to Saturday, 10am to 6pm. Can't get to London? Our postal repair service is still free, and still works the same way.</p>`,
  },
];

/**
 * @param {string} blogId
 * @param {Record<number, string>} images
 */
function saveArticles(blogId, images) {
  const { blog } = gql(
    'query ($id: ID!) { blog(id: $id) { articles(first: 50) { nodes { id handle image { url } } } } }',
    { id: blogId },
  );
  const existing = new Map(blog.articles.nodes.map((article) => [article.handle, article]));
  for (const { handle, title, tag, date, image, summary, body } of ARTICLES) {
    const found = existing.get(handle);
    const article = {
      handle,
      title,
      tags: [tag],
      summary: `<p>${summary}</p>`,
      body,
      isPublished: true,
      publishDate: `${date}T09:00:00Z`,
      author: { name: 'Cloister Horizon' },
      // Only when missing, so re-runs don't replace an image set in the admin.
      ...(found?.image ? {} : { image: { url: images[image], altText: '' } }),
    };
    if (found) {
      const { articleUpdate: payload } = gql(
        `mutation ($id: ID!, $article: ArticleUpdateInput!) {
          articleUpdate(id: $id, article: $article) { article { id } userErrors { field message code } }
        }`,
        { id: found.id, article },
      );
      check(payload, `article ${handle}`);
      console.log(`article ${handle}: updated`);
    } else {
      const { articleCreate: payload } = gql(
        `mutation ($article: ArticleCreateInput!) {
          articleCreate(article: $article) { article { id } userErrors { field message code } }
        }`,
        { article: { ...article, blogId } },
      );
      check(payload, `article ${handle}`);
      console.log(`article ${handle}: created`);
    }
  }
}

const ids = metaobjectDefinitions();
metafieldDefinitions(ids);
const refs = sampleMetaobjects();
const { urls: images, fileIds } = await uploadImages();
// `location` without an id is the shop's primary location, which the Online Store sells from.
const { location, publications, blogs } = gql(
  '{ location { id } publications(first: 20) { nodes { id name } } blogs(first: 1) { nodes { id } } }',
);
const publicationId = publications.nodes.find((node) => node.name === 'Online Store')?.id;
for (const spec of PRODUCTS) {
  saveProduct(spec, { refs, images, locationId: location.id, publicationId });
}
const collections = Object.fromEntries(
  COLLECTIONS.map((spec) => [spec[0], saveCollection(spec, images, publicationId)]),
);
const pages = savePages();
const { products: catalogue } = gql('{ products(first: 100) { nodes { id handle } } }');
const products = Object.fromEntries(catalogue.nodes.map((node) => [node.handle, node.id]));
saveMenus(menus({ collections, pages, products, blog: blogs.nodes[0]?.id }));
megaMenuPromos(fileIds);
if (blogs.nodes[0]) saveArticles(blogs.nodes[0].id, images);
console.log(`Done: https://${store}`);
