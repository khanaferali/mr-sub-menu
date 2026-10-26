import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const catalog = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const source = readFileSync(new URL('../src/data/menu.ts',import.meta.url),'utf8').replace("import catalog from './catalog.json';",`const catalog = ${JSON.stringify(catalog)};`);
const compiled = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const { getMenu,formatPrice,halfSaladPrice } = await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'));
test('editable catalog has unique IDs, valid cents and category references',()=>{
  assert.equal(new Set(catalog.categories.map(c=>c.id)).size,catalog.categories.length);
  assert.equal(new Set(catalog.items.map(i=>i.id)).size,catalog.items.length);
  for(const item of catalog.items){ assert.ok(Number.isInteger(item.price)&&item.price>=0); assert.ok(catalog.categories.some(c=>c.id===item.categoryId)); }
});
test('initial menus match and delivery overrides do not mutate dine-in',()=>{
  assert.deepEqual(getMenu('delivery'),getMenu('dine-in'));
  const first = catalog.items[0];
  const delivery = getMenu('delivery',{items:{[first.id]:{price:999,description:'Delivery description',order:-1}}});
  const changed = delivery.flatMap(c=>c.items).find(i=>i.id===first.id);
  assert.equal(changed.price,999); assert.equal(changed.description,'Delivery description');
  assert.equal(getMenu('dine-in').flatMap(c=>c.items).find(i=>i.id===first.id).price,first.price);
});
test('hidden categories and individual items are excluded, order can differ',()=>{
  const first = catalog.items[0]; const hiddenCategory=catalog.categories[1].id;
  const menu=getMenu('delivery',{items:{[first.id]:{hidden:true}},categories:{[hiddenCategory]:{hidden:true},sauces:{order:-1}}});
  assert.equal(menu[0].id,'sauces'); assert.ok(!menu.some(c=>c.id===hiddenCategory));
  assert.ok(!menu.flatMap(c=>c.items).some(i=>i.id===first.id));
});
test('USD cents retain exact two decimal places',()=>{assert.equal(formatPrice(622),'$6.22');assert.equal(formatPrice(700),'$7.00');});

test('half salad prices add fifty cents and round to a whole cent',()=>{assert.equal(halfSaladPrice(800),450);assert.equal(halfSaladPrice(550),325);assert.equal(halfSaladPrice(433),267);});
