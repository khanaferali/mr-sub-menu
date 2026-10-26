import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,readdir,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createStore,validateCatalog} from '../admin/store.mjs';
const data=()=>({currency:'USD',categories:[{id:'cat',name:'Food',order:0}],items:[{id:'one',name:'Sub',categoryId:'cat',price:400,description:'Chicken',image:null,order:0}]});
test('rejects invalid prices, orphan items and duplicate IDs',()=>{for(const update of [d=>d.items[0].price=-1,d=>d.items[0].price=1.5,d=>d.items[0].categoryId='missing',d=>d.items[0].id='cat']){const d=data();update(d);assert.throws(()=>validateCatalog(d));}});
test('saves, preserves backup, and rejects stale writes',async()=>{const root=await mkdtemp(path.join(os.tmpdir(),'mrsub-admin-'));try{await mkdir(path.join(root,'src/data'),{recursive:true});const original=JSON.stringify(data());await writeFile(path.join(root,'src/data/catalog.json'),original);const store=createStore(root);const initial=await store.read();initial.catalog.items[0].price=800;await store.save(initial.catalog,initial.revision);assert.equal((await store.read()).catalog.items[0].price,800);const backups=await readdir(path.join(root,'.admin-backups'));assert.equal(await readFile(path.join(root,'.admin-backups',backups[0]),'utf8'),original);await assert.rejects(store.save(data(),initial.revision),/changed/);}finally{await rm(root,{recursive:true,force:true});}});
