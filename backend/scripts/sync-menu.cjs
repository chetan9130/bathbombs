// Replace local menu memberships only after verifying every product and price.
const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');
const url = new URL(require('dotenv').parse(fs.readFileSync('.env.local')).DATABASE_URL);
if (url.hostname !== '127.0.0.1' || url.port !== '55432') throw Error('Expected local catalog');
const db = new Client({ connectionString: url.href });
async function sync(dir) {
  await db.connect();
  try {
    await db.query('BEGIN');
    const products = new Map(
      (await db.query('SELECT id, price FROM products')).rows.map((x) => [x.id, +x.price]),
    );
    let total = 0;
    for (const file of fs.readdirSync(dir).filter((f) => f.startsWith('refcol-'))) {
      const { c, a } = JSON.parse(fs.readFileSync(path.join(dir, file)));
      if (
        !a.length ||
        new Set(a.map((x) => x[0])).size !== a.length ||
        a.some(([slug, price]) => products.get(slug) !== price)
      ) {
        throw Error('Check reference products in ' + file);
      }
      const { rows } = await db.query('SELECT id FROM collections WHERE slug=$1', [c.slug]);
      if (!rows.length) throw Error('Missing collection ' + c.slug);
      const id = rows[0].id;
      await db.query(
        'UPDATE collections SET name=$2, description=$3, "bannerImage"=coalesce($4,"bannerImage"), "updatedAt"=now() WHERE id=$1',
        [id, c.name, c.description, c.bannerImage],
      );
      await db.query('DELETE FROM product_collections WHERE "collectionId"=$1', [id]);
      await db.query(
        'INSERT INTO product_collections ("collectionId","productId","sortOrder") SELECT $1,slug,position FROM unnest($2::text[]) WITH ORDINALITY AS p(slug,position)',
        [id, a.map((x) => x[0])],
      );
      total++;
    }

    // Reference URLs returned 404. Preserve only menu entries with verified catalog products.
    const menu = fs.readFileSync('../frontend/src/data/approvedCollectionsData.ts', 'utf8');
    const local = JSON.parse(menu.slice(menu.indexOf('= {') + 2, menu.indexOf('};') + 1));
    for (const slug of ['christmas-candles-1', 'cereal-bowl-jewelry-wax-melts', 'smiley-cash-soaps']) {
      const meta = local[slug];
      const ids = meta.productHandles.filter((k) => products.has(k));
      await db.query(
        'INSERT INTO collections (id,slug,name,"updatedAt") VALUES ($1,$1,$2,now()) ON CONFLICT (slug) DO NOTHING',
        [slug, meta.title],
      );
      await db.query('DELETE FROM product_collections WHERE "collectionId"=$1', [slug]);
      await db.query(
        'INSERT INTO product_collections ("collectionId","productId","sortOrder") SELECT $1,k,i FROM unnest($2::text[]) WITH ORDINALITY AS p(k,i)',
        [slug, ids],
      );
    }
    await db.query('COMMIT');
    console.log('Collections updated', total);
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    await db.end();
  }
}
sync(process.argv[2]).catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
