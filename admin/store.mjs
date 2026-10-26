import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import path from 'node:path';
export const revision = text => createHash('sha256').update(text).digest('hex');
export function validateCatalog(data) {
  const fail = message => { throw new Error(message); };
  if (!data || data.currency !== 'USD' || !Array.isArray(data.categories) || !Array.isArray(data.items)) fail('Invalid menu data.');
  if (data.categories.length > 100 || data.items.length > 3000) fail('Menu is too large.');
  const ids = new Set();
  for (const row of [...data.categories, ...data.items]) {
    if (!row || typeof row.id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(row.id) || ids.has(row.id)) fail('Invalid or duplicate ID.');
    ids.add(row.id);
    if (typeof row.name !== 'string' || !row.name.trim() || row.name.length > 200) fail('Every item and category needs a name (up to 200 characters).');
    if (!Number.isSafeInteger(row.order) || row.order < 0) fail('Invalid display order.');
    if (row.hidden !== undefined && typeof row.hidden !== 'boolean') fail('Invalid visibility.');
  }
  const cats = new Set(data.categories.map(c => c.id));
  for (const item of data.items) {
    if (!cats.has(item.categoryId)) fail('Every item must belong to a category.');
    if (!Number.isSafeInteger(item.price) || item.price < 0 || item.price > 10000000) fail('Price must be a positive amount or zero.');
    if (item.halfPortion !== undefined && typeof item.halfPortion !== 'boolean') fail('Invalid half portion availability.');
    if ((item.halfPortion || item.halfPrice != null) && (!Number.isSafeInteger(item.halfPrice) || item.halfPrice < 0 || item.halfPrice > 10000000)) fail('Half portion needs a valid price.');
    if (typeof item.description !== 'string' || item.description.length > 5000) fail('Description must be at most 5000 characters.');
    if (item.nameAr !== undefined && (typeof item.nameAr !== 'string' || item.nameAr.length > 200)) fail('Invalid Arabic name.');
    if (item.image !== null && (typeof item.image !== 'string' || !/^\/images\/[a-zA-Z0-9._/-]+$/.test(item.image) || item.image.includes('..'))) fail('Image must be a local /images/ path.');
  }
  return data;
}
export function createStore(root) {
  const file = path.join(root, 'src/data/catalog.json');
  return {
    async read() { const text = await readFile(file, 'utf8'); return { catalog: JSON.parse(text), revision: revision(text) }; },
    async save(catalog, expected) {
      validateCatalog(catalog);
      const previous = await readFile(file, 'utf8');
      if (revision(previous) !== expected) { const error = new Error('The menu changed in another tab or editor. Reload before saving.'); error.status = 409; throw error; }
      const folder = path.join(root, '.admin-backups');
      await mkdir(folder, { recursive: true });
      await writeFile(path.join(folder, Date.now() + '-' + revision(previous).slice(0,8) + '.json'), previous, { flag: 'wx' });
      const text = JSON.stringify(catalog, null, 2) + '\n';
      const temp = file + '.admin-tmp';
      await writeFile(temp, text);
      await rename(temp, file);
      return { revision: revision(text) };
    }
  };
}
