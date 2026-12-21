// Load the audited snapshot into a new local storefront only.
const fs = require('node:fs'),
  path = require('node:path'),
  { pipeline } = require('node:stream/promises');
const { Client } = require('pg'),
  copy = require('pg-copy-streams').from;
const dir = process.argv[2],
  read = (k) => JSON.parse(fs.readFileSync(path.join(dir, k)));
const url = new URL(require('dotenv').parse(fs.readFileSync('.env.local')).DATABASE_URL);
if (url.hostname !== '127.0.0.1' || url.port !== '55432') throw Error('Local catalog only');
const db = new Client({ connectionString: url.href });
const tables = {
  categories: 'id name slug updatedAt',
  collections: 'id name slug bannerImage updatedAt',
  products:
    'id slug name description price compareAtPrice categoryId imageUrl stock status badge isBestSeller isNew surpriseType ringSizes jewelryTypes scentNotes createdAt updatedAt',
  product_images: 'id productId url sortOrder isPrimary',
  product_collections: 'productId collectionId sortOrder',
  product_options: 'id productId name',
  product_option_values: 'id optionId value sortOrder',
  product_variants: 'id productId title price compareAtPrice stock scent ringSize updatedAt',
};
const rows = {},
  files = {},
  counts = {};
function flush(k) {
  if (rows[k]) fs.appendFileSync(files[k], rows[k]);
  rows[k] = '';
}
function add(k, ...fields) {
  if (!files[k]) {
    files[k] = path.join(dir, k + '.copy');
    fs.writeFileSync(files[k], '');
    rows[k] = '';
    counts[k] = 0;
  }
  rows[k] +=
    fields.map((v) => (v == null ? '' : '"' + String(v).replaceAll('"', '""') + '"')).join(',') + '\n';
  counts[k]++;
  if (rows[k].length > 512000) flush(k);
}
const arr = (a) => '{' + (a || []).map((x) => JSON.stringify(String(x))).join(',') + '}';
const now = new Date().toISOString(),
  products = new Map(),
  cats = new Set(),
  cols = new Map(),
  details = new Map();
for (let i = 0; i < 1450; i += 20)
  for (let [slug, v, imgs] of read('live' + i)) details.set(slug, { v, imgs });
for (let c of read('collections')) cols.set(c.handle, c);
const original = new Map(read('db').map((x) => [x.id, x.handle])),
  links = new Map(read('co').map((x) => [original.get(x.id), x.cols]));
const names = new Map(read('names').map((x) => [x.id, [x.a, x.b, x.c]]));
for (let n = 1; n <= 575; n++)
  for (let x of read(n + '.json')) {
    let k = x.slug,
      c = x.categoryId;
    if (products.has(k) || !k || !Number.isFinite(x.price) || x.price < 0)
      throw Error('Invalid product ' + k);
    products.set(k, x);
    if (c && !cats.has(c)) {
      cats.add(c);
      add('categories', c, x.categoryName || c, c.replace(/^cat-/, ''), now);
    }
    add(
      'products',
      k,
      k,
      x.name,
      x.description,
      x.price,
      x.compareAtPrice,
      c,
      x.imageUrl,
      x.stock,
      x.price === 0 ? 'DRAFT' : x.status,
      x.badge,
      x.isBestSeller,
      x.isNew,
      x.surpriseType,
      arr(x.ringSizes),
      arr(x.jewelryTypes),
      arr(x.scentNotes),
      x.createdAt,
      now,
    );
    const images = [...new Set([x.imageUrl, ...(details.get(k)?.imgs || []), ...x.images].filter(Boolean))];
    images.forEach((u, i) => add('product_images', k + ':' + i, k, u, i, i === 0));
    const handles = new Set(links.get(k) || []);
    for (let col of x.collections) {
      handles.add(col.slug);
      if (!cols.has(col.slug)) cols.set(col.slug, { title: col.name });
    }
    for (let h of handles)
      if (h) {
        if (!cols.has(h)) cols.set(h, { title: h });
        add('product_collections', k, h, products.size);
      }
  }
for (let [h, c] of cols) if (h) add('collections', h, c.title || h, h, c.image_url, now);
if (products.size !== 57481 || details.size !== 1450) throw Error('Incomplete reference snapshot');
let total = 0;
function variants(k, options, source) {
  let x = products.get(k),
    live = details.get(k)?.v;
  const opts = [...options],
    values = [new Set(), new Set(), new Set()];
  let variants = live?.length
    ? live
    : source.map(([id, a, b, c]) => ({
        title: [a, b, c].filter(Boolean).join(' / '),
        price: x.price,
        compareAtPrice: x.compareAtPrice,
        stock: x.stock,
      }));
  variants.forEach((v, i) => {
    let parts = v.title?.split(' / ') || [];
    parts.slice(0, 3).forEach((p, j) => {
      if (p && p !== 'Default Title') values[j].add(p);
    });
    let scent = v.scent || parts[opts.findIndex((o) => /scent|fragrance/i.test(o))];
    add(
      'product_variants',
      v.variantId || k + '::' + source[i][0],
      k,
      v.title,
      v.price,
      v.compareAtPrice,
      v.stock,
      scent,
      v.ringSize,
      now,
    );
  });
  values.forEach((set, j) => {
    if (!set.size) return;
    let id = k + ':' + j;
    add('product_options', id, k, opts[j] || 'Option ' + (j + 1));
    let i = 0;
    for (let val of set) add('product_option_values', id + ':' + i, id, val, i++);
  });
}
for (let i = 0; i < original.size; i += 500)
  for (let x of read('variants' + i)) {
    total += x.variants.length;
    variants(original.get(x.id), names.get(x.id), x.variants);
  }
const known = new Set(original.values());
for (let k of details.keys()) if (!known.has(k)) variants(k, [], []);
if (total !== 1547749) throw Error('Incomplete variant snapshot');
console.log(counts);
async function load() {
  await db.connect();
  try {
    await db.query('BEGIN');
    if ((await db.query('SELECT 1 FROM products LIMIT 1')).rowCount) throw Error('Target already populated');
    for (let [t, fields] of Object.entries(tables)) {
      flush(t);
      const sql =
        'COPY ' +
        t +
        ' (' +
        fields
          .split(' ')
          .map((f) => '"' + f + '"')
          .join(',') +
        ') FROM STDIN CSV';
      await pipeline(fs.createReadStream(files[t]), db.query(copy(sql)));
      console.log(t);
    }
    await db.query('COMMIT');
    await db.query('ANALYZE');
  } catch (e) {
    await db.query('ROLLBACK');
    throw e;
  } finally {
    await db.end();
  }
}
load().catch((e) => {
  console.error(e.message, e.detail, e.where?.slice(0, 120));
  process.exitCode = 1;
});
