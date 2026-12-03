import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { PRODUCTS_CATALOG } from './productsCatalog.js';
import { db } from '../server/db.js';

test('Product catalog contains exactly 60 fully formed products', () => {
  assert.strictEqual(PRODUCTS_CATALOG.length, 60, 'Must have at least 60 products');
});

test('Product catalog contains 10 products across all 6 main categories', () => {
  const expectedCategories = ['smartphones', 'audio', 'keyboards', 'timepieces', 'workspace', 'smart-home'];
  
  for (const catSlug of expectedCategories) {
    const prods = PRODUCTS_CATALOG.filter((p) => p.categorySlug === catSlug);
    assert.strictEqual(prods.length, 10, `Category ${catSlug} must contain exactly 10 products`);
  }
});

test('All 60 products have real photograph URLs (HTTPS or existing local asset)', () => {
  for (const prod of PRODUCTS_CATALOG) {
    const isRemote = prod.image.startsWith('https://');
    const isLocalAsset = prod.image.startsWith('/assets/');
    assert.ok(
      Boolean(prod.image) && (isRemote || isLocalAsset),
      `Product ${prod.id} must have an HTTPS URL or local /assets/ image path`
    );
    if (isLocalAsset) {
      const localPath = path.join(process.cwd(), 'public', prod.image.replace(/^\//, ''));
      assert.ok(fs.existsSync(localPath), `Local asset missing for ${prod.id}: ${localPath}`);
    }
    assert.ok(prod.pricePaise > 0, `Product ${prod.id} price must be > 0`);
    assert.ok(prod.seller && prod.seller.storeName, `Product ${prod.id} must have verified seller`);
    assert.ok(prod.stock > 0, `Product ${prod.id} stock must be positive`);
    assert.ok(prod.specs && Object.keys(prod.specs).length > 0, `Product ${prod.id} must have specifications`);
  }
});

test('Database engine returns all 60 products with filter support', async () => {
  const allProds = await db.getProducts({ categorySlug: 'all' });
  assert.strictEqual(allProds.length, 60);

  const audioProds = await db.getProducts({ categorySlug: 'audio' });
  assert.strictEqual(audioProds.length, 10);

  const searchProds = await db.getProducts({ search: 'titanium' });
  assert.ok(searchProds.length > 0);
});
